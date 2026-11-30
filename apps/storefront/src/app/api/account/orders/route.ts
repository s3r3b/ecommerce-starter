import { NextResponse } from "next/server"
import {
  mapMedusaFailureStatus,
  medusaServerFetch,
  parseAuthTokenFromCookieHeader,
} from "@/lib/server-auth"

export async function GET(req: Request) {
  const token = parseAuthTokenFromCookieHeader(req.headers.get("cookie"))
  if (!token) {
    return NextResponse.json({ message: "Brak aktywnej sesji klienta." }, { status: 401 })
  }

  const res = await medusaServerFetch<{ orders?: unknown[] }>(
    "/store/orders?limit=25&order=-created_at",
    {
      method: "GET",
      token,
    }
  )

  if (!res.ok) {
    return NextResponse.json(
      { message: res.message, reason: res.reason },
      { status: mapMedusaFailureStatus(res) }
    )
  }

  return NextResponse.json({ orders: res.data.orders || [] }, { status: 200 })
}
