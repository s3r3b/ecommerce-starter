import React from "react"
import type { Metadata } from "next"
import { CartPageClient } from "@/components/cart/CartPageClient"

export const metadata: Metadata = {
  title: "Koszyk",
  description: "Zarządzanie zawartością koszyka oraz kodami rabatowymi.",
}

export default function CartPage() {
  return (
    <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-10 sm:py-12 space-y-8">
      <h1 className="text-3xl font-semibold tracking-tight text-neutral-950">Koszyk</h1>
      <CartPageClient />
    </div>
  )
}
