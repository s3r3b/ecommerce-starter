import { NextResponse } from "next/server"
import { z } from "zod"
import {
  isSameOriginRequest,
  mapMedusaFailureStatus,
  medusaServerFetch,
  parseAuthTokenFromCookieHeader,
} from "@/lib/server-auth"

const UpdateProfileSchema = z.object({
  first_name: z.string().trim().min(1, "Imię jest wymagane.").optional(),
  last_name: z.string().trim().min(1, "Nazwisko jest wymagane.").optional(),
  phone: z.string().trim().optional(),
  company_name: z.string().trim().optional(),
})

export async function PATCH(req: Request) {
  if (!isSameOriginRequest(req)) {
    return NextResponse.json({ message: "Nieprawidłowe źródło żądania." }, { status: 403 })
  }

  const token = parseAuthTokenFromCookieHeader(req.headers.get("cookie"))
  if (!token) {
    return NextResponse.json({ message: "Sesja wygasła. Zaloguj się ponownie." }, { status: 401 })
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ message: "Nieprawidłowy format JSON." }, { status: 400 })
  }

  const parsed = UpdateProfileSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { message: parsed.error.issues[0]?.message || "Nieprawidłowe dane profilu." },
      { status: 400 }
    )
  }

  const res = await medusaServerFetch<{ customer: unknown }>("/store/customers/me", {
    method: "POST",
    token,
    body: parsed.data,
  })

  if (!res.ok) {
    return NextResponse.json(
      { message: res.message, reason: res.reason },
      { status: mapMedusaFailureStatus(res) }
    )
  }

  return NextResponse.json({ customer: res.data.customer }, { status: 200 })
}
