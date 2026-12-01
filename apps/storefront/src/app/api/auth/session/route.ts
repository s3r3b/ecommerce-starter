import { NextResponse } from "next/server"
import { z } from "zod"
import {
  buildAuthCookieHeader,
  buildClearAuthCookieHeader,
  isHttpsRequest,
  isSameOriginRequest,
  mapMedusaFailureStatus,
  medusaServerFetch,
  parseAuthTokenFromCookieHeader,
} from "@/lib/server-auth"

const SessionActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("login"),
    email: z.string().trim().email("Podaj poprawny adres e-mail."),
    password: z.string().min(6, "Hasło musi mieć minimum 6 znaków."),
  }),
  z.object({
    action: z.literal("resend-verification"),
    email: z.string().trim().email("Podaj poprawny adres e-mail."),
    password: z.string().min(6, "Hasło musi mieć minimum 6 znaków."),
  }),
  z.object({
    action: z.literal("register"),
    email: z.string().trim().email("Podaj poprawny adres e-mail."),
    password: z.string().min(6, "Hasło musi mieć minimum 6 znaków."),
    first_name: z.string().trim().min(1, "Podaj imię."),
    last_name: z.string().trim().min(1, "Podaj nazwisko."),
    phone: z.string().trim().optional(),
  }),
])

export async function GET(req: Request) {
  const token = parseAuthTokenFromCookieHeader(req.headers.get("cookie"))
  if (!token) {
    return NextResponse.json({ authenticated: false, customer: null }, { status: 200 })
  }

  const profileRes = await medusaServerFetch<{ customer: unknown }>("/store/customers/me", {
    method: "GET",
    token,
  })

  if (!profileRes.ok) {
    if (profileRes.status === 401 || profileRes.status === 403) {
      const res = NextResponse.json({ authenticated: false, customer: null }, { status: 200 })
      res.headers.set("Set-Cookie", buildClearAuthCookieHeader(isHttpsRequest(req)))
      return res
    }
    return NextResponse.json(
      { message: profileRes.message, reason: profileRes.reason },
      { status: mapMedusaFailureStatus(profileRes) }
    )
  }

  return NextResponse.json(
    { authenticated: true, customer: profileRes.data.customer },
    { status: 200 }
  )
}

export async function POST(req: Request) {
  if (!isSameOriginRequest(req)) {
    return NextResponse.json({ message: "Nieprawidłowe źródło żądania." }, { status: 403 })
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ message: "Nieprawidłowy format JSON." }, { status: 400 })
  }

  const parsed = SessionActionSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { message: parsed.error.issues[0]?.message || "Nieprawidłowe dane formularza." },
      { status: 400 }
    )
  }

  const secure = isHttpsRequest(req)
  const forwardedIp =
    req.headers.get("x-real-ip")?.trim() ||
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
  const verificationHeaders = forwardedIp ? { "x-client-ip": forwardedIp } : undefined

  if (parsed.data.action !== "register") {
    const authRes = await medusaServerFetch<{ token?: string; location?: string }>(
      "/auth/customer/emailpass",
      {
        method: "POST",
        body: {
          email: parsed.data.email,
          password: parsed.data.password,
        },
        includePublishableKey: false,
      }
    )

    if (!authRes.ok) {
      return NextResponse.json(
        { message: authRes.message, reason: authRes.reason },
        { status: mapMedusaFailureStatus(authRes) }
      )
    }

    const token = authRes.data.token
    if (!token) {
      return NextResponse.json(
        { message: "Wymagana dodatkowa weryfikacja logowania." },
        { status: 401 }
      )
    }

    const customerRes = await medusaServerFetch<{ customer: unknown }>("/store/customers/me", {
      method: "GET",
      token,
    })

    let customer: unknown
    if (!customerRes.ok) {
      if (customerRes.status === 401) {
        const createCustomerRes = await medusaServerFetch<{ customer: unknown }>("/store/customers", {
          method: "POST",
          token,
          body: { email: parsed.data.email },
        })

        if (!createCustomerRes.ok) {
          return NextResponse.json(
            { message: createCustomerRes.message, reason: createCustomerRes.reason },
            { status: mapMedusaFailureStatus(createCustomerRes) }
          )
        }
        customer = createCustomerRes.data.customer
      } else {
        return NextResponse.json(
          { message: customerRes.message, reason: customerRes.reason },
          { status: mapMedusaFailureStatus(customerRes) }
        )
      }
    } else {
      customer = customerRes.data.customer
    }

    const verificationStatus = await medusaServerFetch<{ verified: boolean }>(
      "/store/account-verification",
      { method: "GET", token, headers: verificationHeaders }
    )
    if (!verificationStatus.ok) {
      return NextResponse.json(
        { message: verificationStatus.message, reason: verificationStatus.reason },
        { status: mapMedusaFailureStatus(verificationStatus) }
      )
    }

    if (!verificationStatus.data.verified) {
      const emailRes = await medusaServerFetch<{ sent: boolean; verified: boolean }>(
        "/store/account-verification",
        { method: "POST", token, headers: verificationHeaders }
      )
      if (parsed.data.action === "resend-verification") {
        if (!emailRes.ok) {
          return NextResponse.json(
            { message: emailRes.message, reason: emailRes.reason },
            { status: mapMedusaFailureStatus(emailRes) }
          )
        }
        return NextResponse.json(
          {
            sent: emailRes.data.sent,
            message: emailRes.data.sent
              ? "Wysłaliśmy link weryfikacyjny na adres e-mail konta."
              : "Link weryfikacyjny został wysłany wcześniej. Sprawdź pocztę.",
          },
          { status: 200 }
        )
      }

      const message = !emailRes.ok
        ? emailRes.message
        : emailRes.data.sent
          ? "Potwierdź adres e-mail. Wysłaliśmy link weryfikacyjny."
          : "Link weryfikacyjny został wysłany wcześniej. Sprawdź pocztę lub spróbuj ponownie później."
      return NextResponse.json(
        { message, verificationRequired: true, emailSent: emailRes.ok && emailRes.data.sent },
        { status: 403 }
      )
    }

    if (parsed.data.action === "resend-verification") {
      return NextResponse.json(
        { message: "Adres e-mail jest już potwierdzony. Zaloguj się do konta." },
        { status: 409 }
      )
    }

    const response = NextResponse.json(
      { authenticated: true, customer },
      { status: 200 }
    )
    response.headers.set("Set-Cookie", buildAuthCookieHeader(token, secure))
    return response
  }

  // Registration flow: /auth/customer/emailpass/register -> /store/customers -> /auth/customer/emailpass
  const regAuthRes = await medusaServerFetch<{ token?: string }>(
    "/auth/customer/emailpass/register",
    {
      method: "POST",
      body: {
        email: parsed.data.email,
        password: parsed.data.password,
      },
      includePublishableKey: false,
    }
  )

  if (!regAuthRes.ok) {
    return NextResponse.json(
      { message: regAuthRes.message, reason: regAuthRes.reason },
      { status: mapMedusaFailureStatus(regAuthRes) }
    )
  }

  const regToken = regAuthRes.data.token
  if (!regToken) {
    return NextResponse.json(
      { message: "Nie udało się utworzyć tokenu rejestracji." },
      { status: 502 }
    )
  }

  const createCustomerRes = await medusaServerFetch<{ customer: unknown }>("/store/customers", {
    method: "POST",
    token: regToken,
    body: {
      email: parsed.data.email,
      first_name: parsed.data.first_name,
      last_name: parsed.data.last_name,
      ...(parsed.data.phone ? { phone: parsed.data.phone } : {}),
    },
  })

  if (!createCustomerRes.ok) {
    return NextResponse.json(
      { message: createCustomerRes.message, reason: createCustomerRes.reason },
      { status: mapMedusaFailureStatus(createCustomerRes) }
    )
  }

  const loginRes = await medusaServerFetch<{ token?: string }>("/auth/customer/emailpass", {
    method: "POST",
    body: {
      email: parsed.data.email,
      password: parsed.data.password,
    },
    includePublishableKey: false,
  })

  const finalToken = loginRes.ok && loginRes.data.token ? loginRes.data.token : regToken
  const verificationRes = await medusaServerFetch<{ sent: boolean; verified: boolean }>(
    "/store/account-verification",
    { method: "POST", token: finalToken, headers: verificationHeaders }
  )
  if (!verificationRes.ok) {
    return NextResponse.json(
      {
        authenticated: false,
        verificationRequired: true,
        emailSent: false,
        email: parsed.data.email,
        message:
          "Konto zostało utworzone, ale nie udało się wysłać wiadomości. Zaloguj się ponownie i użyj opcji ponownej wysyłki linku.",
      },
      { status: 201 }
    )
  }

  const message = verificationRes.data.sent
    ? "Konto utworzone. Kliknij link wysłany na podany adres e-mail, aby je aktywować."
    : "Konto utworzone i oczekuje na potwierdzenie. Link został już wysłany; sprawdź pocztę."
  return NextResponse.json(
    {
      authenticated: false,
      verificationRequired: true,
      emailSent: verificationRes.data.sent,
      email: parsed.data.email,
      message,
    },
    { status: 201 }
  )
}

export async function DELETE(req: Request) {
  if (!isSameOriginRequest(req)) {
    return NextResponse.json({ message: "Nieprawidłowe źródło żądania." }, { status: 403 })
  }

  const response = NextResponse.json({ authenticated: false, customer: null }, { status: 200 })
  response.headers.set("Set-Cookie", buildClearAuthCookieHeader(isHttpsRequest(req)))
  return response
}
