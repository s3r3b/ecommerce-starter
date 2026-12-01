import React, { Suspense } from "react"
import type { Metadata } from "next"
import { NewsletterUnsubscribeClient } from "@/components/newsletter/NewsletterUnsubscribeClient"

export const metadata: Metadata = {
  title: "Wypisanie z newslettera",
  description: "Zarządzanie zgodą i rezygnacja z subskrypcji newslettera.",
}

export default function NewsletterUnsubscribePage() {
  return (
    <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-12 space-y-6">
      <div className="max-w-lg mx-auto space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight text-neutral-950">
          Rezygnacja z newslettera
        </h1>
        <p className="text-sm text-neutral-600">
          Wycofaj zgodę na otrzymywanie wiadomości marketingowych z naszego sklepu.
        </p>
      </div>
      <Suspense fallback={<p className="text-sm text-neutral-600 text-center">Ładowanie...</p>}>
        <NewsletterUnsubscribeClient />
      </Suspense>
    </div>
  )
}
