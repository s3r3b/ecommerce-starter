"use client"

import React, { useEffect } from "react"
import Link from "next/link"
import { AnimatePresence, motion } from "motion/react"
import { Minus, Plus, Trash2, X } from "lucide-react"
import { useCart } from "@/components/providers/StorefrontProviders"
import { formatPrice, sanitizeImageUrl } from "@/lib/format"

export function CartDrawer() {
  const { cart, drawerOpen, setDrawerOpen, updateQuantity, removeItem, isMutating, error } =
    useCart()

  useEffect(() => {
    if (!drawerOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerOpen(false)
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [drawerOpen, setDrawerOpen])

  const items = cart?.items || []
  const currency = cart?.currency_code || "pln"

  return (
    <AnimatePresence>
      {drawerOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex justify-end bg-black/40"
          role="dialog"
          aria-modal="true"
          aria-label="Koszyk zakupowy"
        >
          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 30, stiffness: 320 }}
            className="w-full max-w-md bg-white h-full flex flex-col border-l border-neutral-200"
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200">
              <h2 className="text-base font-semibold text-neutral-950">
                Koszyk <span className="text-neutral-500 font-normal tabular-nums">({items.length})</span>
              </h2>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Zamknij koszyk"
                className="w-9 h-9 inline-flex items-center justify-center text-neutral-600 hover:text-neutral-950 hover:bg-neutral-100 rounded"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
              {error && (
                <div className="p-3 text-xs border border-red-300 bg-red-50 text-red-800 rounded" role="alert">
                  {error}
                </div>
              )}

              {items.length === 0 ? (
                <div className="py-12 text-center space-y-4">
                  <p className="text-sm text-neutral-600">Twój koszyk jest pusty.</p>
                  <Link
                    href="/produkty"
                    onClick={() => setDrawerOpen(false)}
                    className="inline-flex items-center justify-center px-5 py-2.5 text-xs font-medium bg-neutral-950 text-white hover:bg-neutral-800 rounded transition-colors"
                  >
                    Przeglądaj produkty
                  </Link>
                </div>
              ) : (
                <ul className="divide-y divide-neutral-200">
                  {items.map((item) => (
                    <li key={item.id} className="py-4 flex gap-4">
                      <div className="w-20 h-20 bg-neutral-100 border border-neutral-200 shrink-0 overflow-hidden">
                        <img
                          src={sanitizeImageUrl(item.thumbnail)}
                          alt={item.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-medium text-neutral-950 truncate">
                              {item.title}
                            </p>
                            {item.variant_title && (
                              <p className="text-xs text-neutral-500">{item.variant_title}</p>
                            )}
                          </div>
                          <button
                            type="button"
                            disabled={isMutating}
                            onClick={() => void removeItem(item.id)}
                            aria-label={`Usuń ${item.title} z koszyka`}
                            className="text-neutral-400 hover:text-neutral-950 p-1"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>

                        <div className="mt-3 flex items-center justify-between">
                          <div className="inline-flex items-center border border-neutral-300 rounded">
                            <button
                              type="button"
                              disabled={isMutating}
                              onClick={() => void updateQuantity(item.id, item.quantity - 1)}
                              aria-label={`Zmniejsz ilość ${item.title}`}
                              className="w-8 h-8 inline-flex items-center justify-center text-neutral-700 hover:bg-neutral-100"
                            >
                              <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                            <span className="px-2.5 text-xs font-medium tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              disabled={isMutating}
                              onClick={() => void updateQuantity(item.id, item.quantity + 1)}
                              aria-label={`Zwiększ ilość ${item.title}`}
                              className="w-8 h-8 inline-flex items-center justify-center text-neutral-700 hover:bg-neutral-100"
                            >
                              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>

                          <p className="text-sm font-medium text-neutral-950 tabular-nums">
                            {formatPrice(item.total ?? item.unit_price * item.quantity, currency)}
                          </p>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {items.length > 0 && (
              <div className="border-t border-neutral-200 px-6 py-5 bg-neutral-50 space-y-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-neutral-600">Suma częściowa</span>
                  <span className="font-semibold text-neutral-950 tabular-nums">
                    {formatPrice(cart?.subtotal ?? cart?.total, currency)}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <Link
                    href="/koszyk"
                    onClick={() => setDrawerOpen(false)}
                    className="inline-flex items-center justify-center h-11 px-4 text-xs font-medium border border-neutral-300 bg-white text-neutral-950 hover:bg-neutral-100 rounded transition-colors"
                  >
                    Zobacz koszyk
                  </Link>
                  <Link
                    href="/checkout"
                    onClick={() => setDrawerOpen(false)}
                    className="inline-flex items-center justify-center h-11 px-4 text-xs font-medium bg-neutral-950 text-white hover:bg-neutral-800 rounded transition-colors"
                  >
                    Przejdź do kasy
                  </Link>
                </div>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
