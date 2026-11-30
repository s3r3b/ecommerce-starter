import React from "react"
import type { Metadata } from "next"
import { CheckoutClient } from "@/components/checkout/CheckoutClient"

export const metadata: Metadata = {
  title: "Zamówienie",
  description: "Dane klienta, wybór dostawy oraz bezpieczna płatność testowa.",
}

export default function CheckoutPage() {
  return (
    <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-10 sm:py-12 space-y-8">
      <h1 className="text-3xl font-semibold tracking-tight text-neutral-950">Realizacja zamówienia</h1>
      <CheckoutClient />
    </div>
  )
}
