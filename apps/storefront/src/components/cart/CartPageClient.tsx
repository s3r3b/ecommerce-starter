"use client"

import React, { useState } from "react"
import Link from "next/link"
import { Minus, Plus, Trash2 } from "lucide-react"
import { useCart } from "@/components/providers/StorefrontProviders"
import { applyPromoCode } from "@/modules/cart/api"
import { formatPrice, sanitizeImageUrl } from "@/lib/format"
import { storefrontConfig } from "@/config"
import { BackendStatusNotice } from "@/components/common/BackendStatusNotice"
import { getMedusaBackendUrl } from "@/lib/medusa-client"

export function CartPageClient() {
  const {
    cart,
    isLoading,
    isMutating,
    error,
    backendReachable,
    updateQuantity,
    removeItem,
    setCartState,
  } = useCart()

  const [promoCode, setPromoCode] = useState("")
  const [promoMessage, setPromoMessage] = useState<string | null>(null)
  const [promoError, setPromoError] = useState<string | null>(null)

  if (!backendReachable) {
    return (
      <BackendStatusNotice
        message={error || "Koszyk wymaga połączenia z działającym backendem Medusa v2."}
        backendUrl={getMedusaBackendUrl()}
      />
    )
  }

  if (isLoading) {
    return <p className="text-sm text-neutral-600 py-10">Ładowanie koszyka z Medusa API...</p>
  }

  const items = cart?.items || []
  const currency = cart?.currency_code || "pln"

  const handleApplyPromo = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!cart || !promoCode.trim()) return
    setPromoError(null)
    setPromoMessage(null)

    const res = await applyPromoCode(cart.id, promoCode)
    if (!res.ok) {
      setPromoError(res.message)
      return
    }
    setCartState(res.data)
    setPromoMessage(`Zastosowano kod rabatowy ${promoCode.trim().toUpperCase()}.`)
    setPromoCode("")
  }

  if (items.length === 0) {
    return (
      <div className="border border-neutral-200 bg-neutral-50 p-10 text-center space-y-4">
        <h2 className="text-lg font-medium text-neutral-950">Twój koszyk jest pusty</h2>
        <p className="text-sm text-neutral-600">
          Dodaj produkty z katalogu, aby przejść do wyboru dostawy i płatności.
        </p>
        <Link
          href="/produkty"
          className="inline-flex items-center justify-center h-11 px-6 text-xs font-medium bg-neutral-950 text-white hover:bg-neutral-800 rounded transition-colors"
        >
          Przejdź do produktów
        </Link>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
      <div className="lg:col-span-8 border border-neutral-200 bg-white divide-y divide-neutral-200">
        {items.map((item) => (
          <div key={item.id} className="p-5 flex flex-col sm:flex-row sm:items-center gap-5">
            <div className="w-24 h-24 bg-neutral-100 border border-neutral-200 shrink-0 overflow-hidden">
              <img
                src={sanitizeImageUrl(item.thumbnail)}
                alt={item.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>

            <div className="flex-1 min-w-0 space-y-1">
              <h2 className="text-base font-medium text-neutral-950">{item.title}</h2>
              {item.variant_title && (
                <p className="text-xs text-neutral-500">Wariant: {item.variant_title}</p>
              )}
              <p className="text-xs text-neutral-500 tabular-nums">
                Cena jednostkowa: {formatPrice(item.unit_price, currency)}
              </p>
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-5">
              <div className="inline-flex items-center border border-neutral-300 rounded">
                <button
                  type="button"
                  disabled={isMutating}
                  onClick={() => void updateQuantity(item.id, item.quantity - 1)}
                  aria-label={`Zmniejsz ilość ${item.title}`}
                  className="w-9 h-9 inline-flex items-center justify-center text-neutral-700 hover:bg-neutral-100"
                >
                  <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <span className="px-3 text-sm font-medium tabular-nums">{item.quantity}</span>
                <button
                  type="button"
                  disabled={isMutating}
                  onClick={() => void updateQuantity(item.id, item.quantity + 1)}
                  aria-label={`Zwiększ ilość ${item.title}`}
                  className="w-9 h-9 inline-flex items-center justify-center text-neutral-700 hover:bg-neutral-100"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>

              <p className="text-sm font-semibold text-neutral-950 tabular-nums w-24 text-right">
                {formatPrice(item.total ?? item.unit_price * item.quantity, currency)}
              </p>

              <button
                type="button"
                disabled={isMutating}
                onClick={() => void removeItem(item.id)}
                aria-label={`Usuń ${item.title}`}
                className="p-2 text-neutral-500 hover:text-neutral-950"
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <aside className="lg:col-span-4 border border-neutral-200 bg-neutral-50 p-6 space-y-5">
        <h2 className="text-base font-semibold text-neutral-950">Podsumowanie koszyka</h2>

        {storefrontConfig.features.commerce.enablePromoCodes && (
          <form onSubmit={handleApplyPromo} className="space-y-2">
            <label htmlFor="promo-code-input" className="block text-xs font-medium text-neutral-700">
              Kod rabatowy
            </label>
            <div className="flex gap-2">
              <input
                id="promo-code-input"
                type="text"
                value={promoCode}
                onChange={(e) => setPromoCode(e.target.value)}
                placeholder="np. TEST10"
                className="flex-1 h-10 px-3 text-sm bg-white border border-neutral-300 rounded focus:outline-none focus:border-neutral-950"
              />
              <button
                type="submit"
                disabled={isMutating}
                className="h-10 px-4 text-xs font-medium border border-neutral-950 text-neutral-950 hover:bg-neutral-950 hover:text-white rounded transition-colors whitespace-nowrap shrink-0"
              >
                Zastosuj
              </button>
            </div>
            {promoError && (
              <p className="text-xs text-red-700" role="alert">
                {promoError}
              </p>
            )}
            {promoMessage && (
              <p className="text-xs text-neutral-700" role="status">
                {promoMessage}
              </p>
            )}
          </form>
        )}

        <dl className="space-y-2.5 text-sm border-t border-neutral-200 pt-4">
          <div className="flex justify-between">
            <dt className="text-neutral-600">Produkty</dt>
            <dd className="font-medium tabular-nums">{formatPrice(cart?.subtotal, currency)}</dd>
          </div>
          {typeof cart?.discount_total === "number" && cart.discount_total > 0 && (
            <div className="flex justify-between">
              <dt className="text-neutral-600">Rabat</dt>
              <dd className="font-medium tabular-nums">-{formatPrice(cart.discount_total, currency)}</dd>
            </div>
          )}
          <div className="flex justify-between">
            <dt className="text-neutral-600">Dostawa</dt>
            <dd className="text-neutral-600 tabular-nums">
              {typeof cart?.shipping_total === "number" && cart.shipping_total > 0
                ? formatPrice(cart.shipping_total, currency)
                : "Wybór w checkout"}
            </dd>
          </div>
          <div className="flex justify-between pt-3 border-t border-neutral-200 text-base font-semibold text-neutral-950">
            <dt>Razem</dt>
            <dd className="tabular-nums">{formatPrice(cart?.total, currency)}</dd>
          </div>
        </dl>

        <Link
          href="/checkout"
          className="w-full inline-flex items-center justify-center h-11 px-6 text-xs font-medium bg-neutral-950 text-white hover:bg-neutral-800 rounded transition-colors"
        >
          Przejdź do zamówienia
        </Link>
      </aside>
    </div>
  )
}
