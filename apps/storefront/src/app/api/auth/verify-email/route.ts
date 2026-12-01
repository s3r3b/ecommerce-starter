import { NextResponse } from "next/server"
import { z } from "zod"
import {
  isSameOriginRequest,
  mapMedusaFailureStatus,
  medusaServerFetch,
} from "@/lib/server-auth"

const VerificationSchema = z.object({
  token: z.string().trim().min(1, "Link weryfikacyjny jest nieprawidłowy."),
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

  const parsed = VerificationSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { message: parsed.error.issues[0]?.message || "Link weryfikacyjny jest nieprawidłowy." },
      { status: 400 }
    )
  }

  const verificationRes = await medusaServerFetch<{ verified: boolean }>(
    "/store/account-verification/confirm",
    {
      method: "POST",
      body: { token: parsed.data.token },
    }
  )

  if (!verificationRes.ok) {
    return NextResponse.json(
      { message: verificationRes.message, reason: verificationRes.reason },
      { status: mapMedusaFailureStatus(verificationRes) }
    )
  }

  return NextResponse.json({ verified: verificationRes.data.verified }, { status: 200 })
}
