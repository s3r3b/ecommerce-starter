import React from "react"
import type { Metadata } from "next"
import Link from "next/link"
import { retrieveOrder } from "@/modules/cart/api"
import { formatDatePL, formatPrice } from "@/lib/format"
import { BackendStatusNotice } from "@/components/common/BackendStatusNotice"
import { getMedusaBackendUrl } from "@/lib/medusa-client"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Potwierdzenie zamówienia",
}

export default async function OrderConfirmationPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const orderRes = await retrieveOrder(id)

  if (!orderRes.ok) {
    return (
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-12">
        <BackendStatusNotice message={orderRes.message} backendUrl={getMedusaBackendUrl()} />
      </div>
    )
  }

  const order = orderRes.data
  const currency = order.currency_code || "pln"

  return (
    <div className="mx-auto max-w-[820px] px-4 sm:px-6 py-10 sm:py-14 space-y-8">
      <div className="border border-neutral-200 bg-neutral-50 p-6 sm:p-8 space-y-2">
        <p className="text-xs uppercase tracking-widest text-neutral-500">Zamówienie przyjęte</p>
        <h1 className="text-2xl sm:text-3xl font-semibold text-neutral-950">
          Zamówienie #{order.display_id ?? order.id.slice(-6)}
        </h1>
        <p className="text-sm text-neutral-600">
          Data złożenia: {formatDatePL(order.created_at)} · E-mail: {order.email || "—"}
        </p>
      </div>

      <div className="border border-neutral-200 bg-white p-6 space-y-4">
        <h2 className="text-base font-semibold text-neutral-950">Pozycje zamówienia</h2>
        <ul className="divide-y divide-neutral-200 text-sm">
          {(order.items || []).map((item) => (
            <li key={item.id} className="py-3 flex justify-between gap-4">
              <span>
                {item.title} × <span className="tabular-nums">{item.quantity}</span>
              </span>
              <span className="font-medium tabular-nums">
                {formatPrice(item.total ?? item.unit_price * item.quantity, currency)}
              </span>
            </li>
          ))}
        </ul>

        <dl className="pt-4 border-t border-neutral-200 space-y-2 text-sm">
          <div className="flex justify-between">
            <dt className="text-neutral-600">Produkty</dt>
            <dd className="tabular-nums">{formatPrice(order.subtotal, currency)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-neutral-600">Dostawa</dt>
            <dd className="tabular-nums">{formatPrice(order.shipping_total ?? 0, currency)}</dd>
          </div>
          <div className="flex justify-between pt-2 border-t border-neutral-200 text-base font-semibold text-neutral-950">
            <dt>Razem</dt>
            <dd className="tabular-nums">{formatPrice(order.total, currency)}</dd>
          </div>
        </dl>
      </div>

      <div className="flex items-center gap-4">
        <Link
          href="/produkty"
          className="inline-flex items-center justify-center h-11 px-6 text-xs font-medium bg-neutral-950 text-white hover:bg-neutral-800 rounded transition-colors"
        >
          Kontynuuj zakupy
        </Link>
        <Link
          href="/konto"
          className="inline-flex items-center justify-center h-11 px-6 text-xs font-medium border border-neutral-300 hover:border-neutral-950 rounded transition-colors"
        >
          Przejdź do konta
        </Link>
      </div>
    </div>
  )
}
