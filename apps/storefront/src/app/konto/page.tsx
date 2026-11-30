import React, { Suspense } from "react"
import type { Metadata } from "next"
import { AccountClient } from "@/components/account/AccountClient"

export const metadata: Metadata = {
  title: "Konto klienta",
  description: "Logowanie, rejestracja, adresy dostawy oraz historia zamówień.",
}

export default function AccountPage() {
  return (
    <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-10 sm:py-12 space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight text-neutral-950">Konto klienta</h1>
        <p className="text-sm text-neutral-600">
          Zarządzaj danymi profilu, zapisanymi adresami oraz historią zamówień w Medusa v2.
        </p>
      </div>
      <Suspense fallback={<p className="text-sm text-neutral-600">Ładowanie panelu klienta...</p>}>
        <AccountClient />
      </Suspense>
    </div>
  )
}
