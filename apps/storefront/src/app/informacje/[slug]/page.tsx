import React from "react"
import { notFound } from "next/navigation"
import { storefrontConfig } from "@/config"

const INFO_PAGES: Record<string, { title: string; body: string[] }> = {
  regulamin: {
    title: "Regulamin sklepu",
    body: [
      `Niniejsza strona stanowi szablon regulaminu dla sklepu ${storefrontConfig.store.storeName}, prowadzonego przez ${storefrontConfig.store.companyName}.`,
      "Przed uruchomieniem produkcyjnym dla klienta uzupełnij treść dokumentu o zapisy prawne właściwe dla wybranej działalności gospodarczej oraz procedury reklamacji i zwrotów.",
    ],
  },
  prywatnosc: {
    title: "Polityka prywatności",
    body: [
      `Administrator danych osobowych: ${storefrontConfig.store.companyName}, ${storefrontConfig.store.contact.addressLine1}, ${storefrontConfig.store.contact.postalCode} ${storefrontConfig.store.contact.city}.`,
      `Kontakt w sprawach ochrony danych: ${storefrontConfig.store.contact.email}.`,
    ],
  },
  dostawa: {
    title: "Dostawa i płatności",
    body: [
      "Metody dostawy oraz stawki w walucie PLN są pobierane dynamicznie z modułu Fulfillment w Medusa v2.",
      "Płatności elektroniczne obsługiwane są w architekturze modularnej (domyślnie Stripe w trybie testowym z możliwością podłączenia kolejnych dostawców).",
    ],
  },
}

export default async function InfoPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const doc = INFO_PAGES[slug]
  if (!doc) notFound()

  return (
    <div className="mx-auto max-w-[820px] px-4 sm:px-6 py-10 sm:py-14 space-y-6">
      <h1 className="text-3xl font-semibold tracking-tight text-neutral-950">{doc.title}</h1>
      <div className="space-y-4 text-sm text-neutral-700 leading-relaxed">
        {doc.body.map((paragraph, idx) => (
          <p key={idx}>{paragraph}</p>
        ))}
      </div>
    </div>
  )
}
