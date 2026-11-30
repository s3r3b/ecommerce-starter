import { NextResponse } from "next/server"
import { z } from "zod"
import { AddressSchema } from "@/modules/checkout/validation"
import {
  isSameOriginRequest,
  mapMedusaFailureStatus,
  medusaServerFetch,
  parseAuthTokenFromCookieHeader,
} from "@/lib/server-auth"

const DeleteAddressSchema = z.object({
  addressId: z.string().trim().min(1, "Brak identyfikatora adresu."),
})

export async function POST(req: Request) {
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

  const parsed = AddressSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { message: parsed.error.issues[0]?.message || "Nieprawidłowe dane adresu." },
      { status: 400 }
    )
  }

  const res = await medusaServerFetch<{ customer: unknown }>("/store/customers/me/addresses", {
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

export async function DELETE(req: Request) {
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

  const parsed = DeleteAddressSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { message: parsed.error.issues[0]?.message || "Nieprawidłowe dane żądania." },
      { status: 400 }
    )
  }

  const res = await medusaServerFetch<unknown>(
    `/store/customers/me/addresses/${encodeURIComponent(parsed.data.addressId)}`,
    {
      method: "DELETE",
      token,
    }
  )

  if (!res.ok) {
    return NextResponse.json(
      { message: res.message, reason: res.reason },
      { status: mapMedusaFailureStatus(res) }
    )
  }

  return NextResponse.json({ deleted: true }, { status: 200 })
}
