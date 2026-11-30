"use client"

import React, { useMemo, useState } from "react"
import { loadStripe } from "@stripe/stripe-js"
import { Elements, PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js"
import { getStripePublishableKey } from "@/modules/payment/api"

interface StripeInnerFormProps {
  onConfirmed: () => Promise<void>
  onError: (msg: string) => void
  submittingOrder: boolean
}

function StripeInnerForm({ onConfirmed, onError, submittingOrder }: StripeInnerFormProps) {
  const stripe = useStripe()
  const elements = useElements()
  const [confirming, setConfirming] = useState(false)

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!stripe || !elements) return

    setConfirming(true)
    const { error, paymentIntent } = await stripe.confirmPayment({
      elements,
      redirect: "if_required",
    })

    if (error) {
      setConfirming(false)
      onError(error.message || "Płatność kartą nie powiodła się. Sprawdź dane testowe i spróbuj ponownie.")
      return
    }

    if (paymentIntent && (paymentIntent.status === "succeeded" || paymentIntent.status === "requires_capture")) {
      await onConfirmed()
      setConfirming(false)
      return
    }

    setConfirming(false)
    onError("Płatność wymaga dodatkowej autoryzacji lub nie została zatwierdzona.")
  }

  return (
    <form onSubmit={handleConfirm} className="space-y-4">
      <div className="p-4 border border-neutral-200 bg-white rounded">
        <PaymentElement />
      </div>
      <button
        type="submit"
        disabled={!stripe || confirming || submittingOrder}
        className="w-full h-11 px-6 text-xs font-medium bg-neutral-950 text-white hover:bg-neutral-800 disabled:bg-neutral-400 rounded transition-colors"
      >
        {confirming || submittingOrder ? "Przetwarzanie płatności..." : "Zapłać i złóż zamówienie"}
      </button>
    </form>
  )
}

export function StripePaymentForm({
  clientSecret,
  onConfirmed,
  onError,
  submittingOrder,
}: {
  clientSecret: string
  onConfirmed: () => Promise<void>
  onError: (msg: string) => void
  submittingOrder: boolean
}) {
  const publishableKey = getStripePublishableKey()

  const stripePromise = useMemo(() => {
    if (!publishableKey) return null
    return loadStripe(publishableKey)
  }, [publishableKey])

  if (!stripePromise) {
    return (
      <div className="p-4 border border-neutral-300 bg-neutral-50 text-xs text-neutral-700 rounded space-y-1">
        <p className="font-medium text-neutral-950">Brak klucza NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY</p>
        <p>
          Dodaj testowy klucz Stripe (pk_test_...) do zmiennych środowiskowych lub wybierz metodę
          testową Medusa System, aby sfinalizować zamówienie.
        </p>
      </div>
    )
  }

  return (
    <Elements
      stripe={stripePromise}
      options={{
        clientSecret,
        appearance: {
          theme: "flat",
          variables: {
            colorPrimary: "#111111",
            colorBackground: "#ffffff",
            colorText: "#111111",
            borderRadius: "4px",
          },
        },
      }}
    >
      <StripeInnerForm
        onConfirmed={onConfirmed}
        onError={onError}
        submittingOrder={submittingOrder}
      />
    </Elements>
  )
}
