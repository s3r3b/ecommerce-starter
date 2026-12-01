"use client"

import React, { useState } from "react"
import Link from "next/link"
import { storefrontConfig } from "@/config"

export function StoreFooter() {
  const { store, navigation, features } = storefrontConfig
  const [email, setEmail] = useState("")
  const [consent, setConsent] = useState(false)
  const [newsletterStatus, setNewsletterStatus] = useState<
    "idle" | "submitting" | "error" | "submitted"
  >("idle")
  const [newsletterMessage, setNewsletterMessage] = useState<string | null>(null)

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email.trim() || !email.includes("@")) {
      setNewsletterStatus("error")
      setNewsletterMessage("Podaj poprawny adres e-mail.")
      return
    }
    if (!consent) {
      setNewsletterStatus("error")
      setNewsletterMessage("Zaznacz wymaganą zgodę na otrzymywanie newslettera.")
      return
    }

    setNewsletterStatus("submitting")
    setNewsletterMessage(null)

    try {
      const response = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), consent: true }),
      })

      const data = (await response.json().catch(() => null)) as {
        subscribed?: boolean
        alreadySubscribed?: boolean
        message?: string
      } | null

      if (!response.ok || !data?.subscribed) {
        setNewsletterStatus("error")
        setNewsletterMessage(
          data?.message ||
            "Nie udało się zapisać do newslettera. Sprawdź połączenie z backendem Medusa."
        )
        return
      }

      setNewsletterStatus("submitted")
      setNewsletterMessage(
        data.alreadySubscribed
          ? "Ten adres e-mail jest już zapisany do newslettera."
          : "Zapisano do newslettera. Wysłano wiadomość z potwierdzeniem oraz linkiem rezygnacji."
      )
      setEmail("")
      setConsent(false)
    } catch {
      setNewsletterStatus("error")
      setNewsletterMessage("Brak połączenia z serwerem podczas zapisu do newslettera.")
    }
  }

  return (
    <footer className="border-t border-neutral-200 bg-neutral-50 text-neutral-800 mt-20">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          {/* Brand & Company Details */}
          <div className="md:col-span-4 space-y-3">
            <p className="text-base font-semibold tracking-tight text-neutral-950">
              {store.storeName}
            </p>
            <p className="text-sm text-neutral-600 leading-relaxed max-w-sm">
              {store.description}
            </p>
            <address className="not-italic text-xs text-neutral-500 space-y-1 pt-2">
              <p className="font-medium text-neutral-700">{store.companyName}</p>
              <p>
                {store.contact.addressLine1}, {store.contact.postalCode} {store.contact.city}
              </p>
              <p>
                {store.contact.email} · {store.contact.phone}
              </p>
              {store.contact.taxIdLabel && <p>{store.contact.taxIdLabel}</p>}
            </address>
          </div>

          {/* Navigation Columns */}
          <div className="md:col-span-4 grid grid-cols-2 gap-8">
            {navigation.footerColumns.map((column) => (
              <div key={column.title} className="space-y-3">
                <h2 className="text-xs font-semibold text-neutral-950 tracking-wide uppercase">
                  {column.title}
                </h2>
                <ul className="space-y-2 text-sm text-neutral-600">
                  {column.links.map((item) => (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        className="hover:text-neutral-950 transition-colors"
                      >
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          {/* Configurable Newsletter Section */}
          <div className="md:col-span-4 space-y-3">
            {features.sections.newsletter && (
              <>
                <h2 className="text-xs font-semibold text-neutral-950 tracking-wide uppercase">
                  Newsletter
                </h2>
                <p className="text-sm text-neutral-600">
                  Informacje o nowych produktach i aktualizacjach oferty.
                </p>
                <form onSubmit={handleNewsletterSubmit} className="space-y-2.5" noValidate>
                  <div className="flex gap-2">
                    <label htmlFor="footer-newsletter-email" className="sr-only">
                      Adres e-mail do newslettera
                    </label>
                    <input
                      id="footer-newsletter-email"
                      type="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value)
                        if (newsletterStatus !== "idle") {
                          setNewsletterStatus("idle")
                          setNewsletterMessage(null)
                        }
                      }}
                      placeholder="twoj@email.pl"
                      className="flex-1 h-10 px-3 text-sm bg-white border border-neutral-300 rounded focus:outline-none focus:border-neutral-950"
                    />
                    <button
                      type="submit"
                      disabled={newsletterStatus === "submitting"}
                      className="h-10 px-4 text-xs font-medium bg-neutral-950 text-white hover:bg-neutral-800 disabled:bg-neutral-400 rounded transition-colors whitespace-nowrap shrink-0"
                    >
                      {newsletterStatus === "submitting" ? "Wysyłanie..." : "Zapisz się"}
                    </button>
                  </div>
                  <label className="flex items-start gap-2 text-xs text-neutral-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={consent}
                      onChange={(e) => {
                        setConsent(e.target.checked)
                        if (newsletterStatus !== "idle") {
                          setNewsletterStatus("idle")
                          setNewsletterMessage(null)
                        }
                      }}
                      className="mt-0.5 w-3.5 h-3.5 accent-neutral-950 shrink-0"
                    />
                    <span>
                      Wyrażam zgodę na otrzymywanie newslettera zgodnie z{" "}
                      <Link href="/informacje/prywatnosc" className="underline hover:text-neutral-950">
                        polityką prywatności
                      </Link>
                      .
                    </span>
                  </label>
                </form>
                {newsletterStatus === "error" && newsletterMessage && (
                  <p className="text-xs text-red-700" role="alert">
                    {newsletterMessage}
                  </p>
                )}
                {newsletterStatus === "submitted" && newsletterMessage && (
                  <p className="text-xs text-neutral-700" role="status">
                    {newsletterMessage}
                  </p>
                )}
              </>
            )}
          </div>
        </div>

        {/* Bottom Legal Row */}
        <div className="mt-12 pt-6 border-t border-neutral-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-neutral-500">
          <p>
            © {new Date().getFullYear()} {store.companyName}. Wszelkie prawa zastrzeżone.
          </p>
          <div className="flex flex-wrap items-center gap-5">
            {navigation.legalLinks.map((legal) => (
              <Link key={legal.href} href={legal.href} className="hover:text-neutral-950">
                {legal.label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </footer>
  )
}
