import { NextResponse } from "next/server"
import { z } from "zod"
import { isSameOriginRequest, mapMedusaFailureStatus, medusaServerFetch } from "@/lib/server-auth"

const NewsletterSchema = z.object({
  email: z.string().trim().email("Podaj poprawny adres e-mail."),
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

  const parsed = NewsletterSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { message: parsed.error.issues[0]?.message || "Podaj poprawny adres e-mail." },
      { status: 400 }
    )
  }

  const res = await medusaServerFetch<{ subscribed: boolean; email: string }>("/store/newsletter", {
    method: "POST",
    body: { email: parsed.data.email },
  })

  if (!res.ok) {
    return NextResponse.json(
      { message: res.message, reason: res.reason },
      { status: mapMedusaFailureStatus(res) }
    )
  }

  return NextResponse.json(res.data, { status: 200 })
}
