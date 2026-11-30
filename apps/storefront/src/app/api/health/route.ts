import { NextResponse } from "next/server"
import { storefrontConfig } from "@/config"

export async function GET() {
  return NextResponse.json(
    {
      status: "ok",
      service: "ecommerce-starter-storefront",
      storeName: storefrontConfig.store.storeName,
      timestamp: new Date().toISOString(),
    },
    { status: 200 }
  )
}
