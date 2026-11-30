import { NextResponse } from "next/server"
import { z } from "zod"
import { isSameOriginRequest, mapMedusaFailureStatus, medusaServerFetch } from "@/lib/server-auth"

const RequestResetSchema = z.object({
  email: z.string().trim().email("Podaj poprawny adres e-mail."),
})

const ConfirmResetSchema = z.object({
  token: z.string().trim().min(10, "Brak lub nieprawidłowy token resetu hasła."),
  password: z.string().min(6, "Nowe hasło musi mieć minimum 6 znaków."),
})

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

  const parsed = RequestResetSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { message: parsed.error.issues[0]?.message || "Podaj poprawny adres e-mail." },
      { status: 400 }
    )
  }

  const res = await medusaServerFetch<unknown>("/auth/customer/emailpass/reset-password", {
    method: "POST",
    body: { identifier: parsed.data.email },
    includePublishableKey: false,
  })

  if (!res.ok) {
    return NextResponse.json(
      { message: res.message, reason: res.reason },
      { status: mapMedusaFailureStatus(res) }
    )
  }

  return NextResponse.json(
    {
      requested: true,
      message:
        "Jeśli konto istnieje w systemie, instrukcja resetowania hasła została wysłana na podany adres e-mail.",
    },
    { status: 200 }
  )
}

export async function PATCH(req: Request) {
  if (!isSameOriginRequest(req)) {
    return NextResponse.json({ message: "Nieprawidłowe źródło żądania." }, { status: 403 })
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ message: "Nieprawidłowy format JSON." }, { status: 400 })
  }

  const parsed = ConfirmResetSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { message: parsed.error.issues[0]?.message || "Nieprawidłowe dane resetu hasła." },
      { status: 400 }
    )
  }

  const res = await medusaServerFetch<unknown>("/auth/customer/emailpass/update", {
    method: "POST",
    token: parsed.data.token,
    body: { password: parsed.data.password },
    includePublishableKey: false,
  })

  if (!res.ok) {
    return NextResponse.json(
      { message: res.message, reason: res.reason },
      { status: mapMedusaFailureStatus(res) }
    )
  }

  return NextResponse.json(
    {
      updated: true,
      message: "Hasło zostało zmienione. Możesz zalogować się nowymi danymi.",
    },
    { status: 200 }
  )
}
