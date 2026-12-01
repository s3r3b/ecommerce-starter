import { NextResponse } from "next/server"
import { z } from "zod"
import { isSameOriginRequest, mapMedusaFailureStatus, medusaServerFetch } from "@/lib/server-auth"

const UnsubscribeSchema = z.object({
  token: z.string().trim().min(16, "Brak lub nieprawidłowy token rezygnacji."),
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

  const parsed = UnsubscribeSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { message: parsed.error.issues[0]?.message || "Nieprawidłowy token rezygnacji." },
      { status: 400 }
    )
  }

  const res = await medusaServerFetch<{ unsubscribed: boolean; email: string }>(
    "/store/newsletter/unsubscribe",
    {
      method: "POST",
      body: { token: parsed.data.token },
    }
  )

  if (!res.ok) {
    return NextResponse.json(
      { message: res.message, reason: res.reason },
      { status: mapMedusaFailureStatus(res) }
    )
  }

  return NextResponse.json(res.data, { status: 200 })
}
