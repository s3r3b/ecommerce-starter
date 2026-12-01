"use client"

import React, { useState } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"

export function NewsletterUnsubscribeClient() {
  const searchParams = useSearchParams()
  const token = searchParams.get("token")?.trim() || ""

  const [status, setStatus] = useState<"idle" | "submitting" | "done" | "error">("idle")
  const [message, setMessage] = useState<string | null>(null)
  const [unsubscribedEmail, setUnsubscribedEmail] = useState<string | null>(null)

  const handleConfirm = async () => {
    if (!token) {
      setStatus("error")
      setMessage("Brak tokenu rezygnacji w adresie URL.")
      return
    }

    setStatus("submitting")
    setMessage(null)

    try {
      const response = await fetch("/api/newsletter/unsubscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      })

      const data = (await response.json().catch(() => null)) as {
        unsubscribed?: boolean
        email?: string
        message?: string
      } | null

      if (!response.ok || !data?.unsubscribed) {
        setStatus("error")
        setMessage(
          data?.message || "Nie udało się wypisać z newslettera. Sprawdź ważność linku lub połączenie z backendem."
        )
        return
      }

      setStatus("done")
      setUnsubscribedEmail(data.email || null)
      setMessage("Twoja zgoda na otrzymywanie newslettera została wycofana.")
    } catch {
      setStatus("error")
      setMessage("Brak połączenia z serwerem podczas wycofywania zgody.")
    }
  }

  return (
    <div className="max-w-lg mx-auto border border-neutral-200 bg-white p-6 sm:p-8 space-y-5">
      {!token ? (
        <div className="space-y-3">
          <p className="text-sm text-red-700" role="alert">
            Brak poprawnego tokenu rezygnacji z newslettera. Skorzystaj z linku znajdującego się w wiadomości e-mail.
          </p>
          <Link
            href="/"
            className="inline-flex items-center justify-center h-10 px-5 text-xs font-medium bg-neutral-950 text-white hover:bg-neutral-800 rounded"
          >
            Wróć na stronę główną
          </Link>
        </div>
      ) : status === "done" ? (
        <div className="space-y-4">
          <p className="text-sm text-neutral-800" role="status">
            {message}
            {unsubscribedEmail ? ` (${unsubscribedEmail})` : ""}
          </p>
          <Link
            href="/"
            className="inline-flex items-center justify-center h-10 px-5 text-xs font-medium bg-neutral-950 text-white hover:bg-neutral-800 rounded"
          >
            Przejdź do sklepu
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          <p className="text-sm text-neutral-700 leading-relaxed">
            Kliknij poniższy przycisk, aby trwale wypisać swój adres e-mail z listy subskrybentów newslettera.
          </p>
          {status === "error" && message && (
            <p className="text-xs text-red-700" role="alert">
              {message}
            </p>
          )}
          <button
            type="button"
            disabled={status === "submitting"}
            onClick={() => void handleConfirm()}
            className="h-11 px-6 text-xs font-medium bg-neutral-950 text-white hover:bg-neutral-800 disabled:bg-neutral-400 rounded transition-colors"
          >
            {status === "submitting" ? "Przetwarzanie..." : "Potwierdź wypisanie z newslettera"}
          </button>
        </div>
      )}
    </div>
  )
}
