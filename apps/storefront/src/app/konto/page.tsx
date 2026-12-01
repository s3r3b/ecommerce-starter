import React, { Suspense } from "react"
import type { Metadata } from "next"
import { AccountClient } from "@/components/account/AccountClient"

export const metadata: Metadata = {
  title: "Logowanie i konto klienta",
  description: "Zaloguj się, utwórz konto klienta, zarządzaj adresami dostawy oraz historią zamówień.",
}

export default function AccountPage() {
  return (
    <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-10 sm:py-14 space-y-8">
      <div className="max-w-2xl space-y-2 border-b border-neutral-200 pb-6">
        <p className="text-xs font-medium uppercase tracking-wider text-neutral-500">
          Strefa klienta
        </p>
        <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-neutral-950 text-balance">
          Logowanie i konto klienta
        </h1>
        <p className="text-sm sm:text-base text-neutral-600 leading-relaxed">
          Zaloguj się do swojego konta, utwórz nowy profil lub odzyskaj dostęp do zapisanych adresów i zamówień.
        </p>
      </div>
      <Suspense fallback={<p className="text-sm text-neutral-600">Ładowanie panelu logowania...</p>}>
        <AccountClient />
      </Suspense>
    </div>
  )
}
