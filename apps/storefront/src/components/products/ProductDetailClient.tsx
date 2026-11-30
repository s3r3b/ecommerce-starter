"use client"

import React, { useMemo, useState } from "react"
import Link from "next/link"
import { Minus, Plus } from "lucide-react"
import type { StoreProduct } from "@/modules/products/types"
import {
  getVariantPriceAmount,
  getVariantStockLabel,
  resolveVariantByOptions,
} from "@/modules/products/utils"
import { formatPrice, sanitizeImageUrl } from "@/lib/format"
import { useCart } from "@/components/providers/StorefrontProviders"

export function ProductDetailClient({ product }: { product: StoreProduct }) {
  const { addItem, isMutating, error } = useCart()

  const gallery = useMemo(() => {
    const urls = (product.images || []).map((img) => sanitizeImageUrl(img.url))
    if (urls.length === 0) {
      urls.push(sanitizeImageUrl(product.thumbnail))
    }
    return Array.from(new Set(urls))
  }, [product.images, product.thumbnail])

  const initialOptions = useMemo(() => {
    const map: Record<string, string> = {}
    for (const option of product.options || []) {
      const firstValue = option.values?.[0]?.value
      if (firstValue) map[option.title] = firstValue
    }
    return map
  }, [product.options])

  const [activeImage, setActiveImage] = useState(gallery[0])
  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>(initialOptions)
  const [quantity, setQuantity] = useState(1)
  const [addedFeedback, setAddedFeedback] = useState(false)

  const selectedVariant = useMemo(
    () => resolveVariantByOptions(product, selectedOptions),
    [product, selectedOptions]
  )

  const priceAmount = getVariantPriceAmount(selectedVariant)
  const currencyCode = selectedVariant?.calculated_price?.currency_code || "pln"
  const stock = getVariantStockLabel(selectedVariant)

  const handleAddToCart = async () => {
    if (!selectedVariant || !stock.available) return
    const ok = await addItem(selectedVariant.id, quantity)
    if (ok) {
      setAddedFeedback(true)
      setTimeout(() => setAddedFeedback(false), 2500)
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
      {/* Left: Gallery */}
      <div className="lg:col-span-7 space-y-4">
        <div className="aspect-[4/3] bg-neutral-100 border border-neutral-200 overflow-hidden">
          <img
            src={activeImage}
            alt={product.title}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
        {gallery.length > 1 && (
          <div className="grid grid-cols-4 sm:grid-cols-5 gap-3">
            {gallery.map((src, idx) => (
              <button
                key={src}
                type="button"
                onClick={() => setActiveImage(src)}
                aria-label={`Pokaż zdjęcie ${idx + 1}`}
                className={`aspect-[4/3] bg-neutral-100 border overflow-hidden transition-colors ${
                  activeImage === src ? "border-neutral-950" : "border-neutral-200 hover:border-neutral-400"
                }`}
              >
                <img
                  src={src}
                  alt={`${product.title} — miniatura ${idx + 1}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Right: Contiguous Purchase Module */}
      <div className="lg:col-span-5 lg:sticky lg:top-24 border border-neutral-200 bg-white p-6 sm:p-8 space-y-6">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500">
            {product.categories?.[0] && (
              <Link
                href={`/kategorie/${product.categories[0].handle}`}
                className="hover:text-neutral-950 underline-offset-2 hover:underline"
              >
                {product.categories[0].name}
              </Link>
            )}
            {product.categories?.[0] && selectedVariant?.sku && <span aria-hidden="true">·</span>}
            {selectedVariant?.sku && (
              <span className="font-mono tabular-nums">SKU: {selectedVariant.sku}</span>
            )}
          </div>

          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-neutral-950">
            {product.title}
          </h1>

          {product.subtitle && <p className="text-sm text-neutral-600">{product.subtitle}</p>}
        </div>

        <div className="pt-2 border-t border-neutral-200 flex items-baseline justify-between gap-4">
          <p className="text-2xl font-semibold text-neutral-950 tabular-nums">
            {formatPrice(priceAmount, currencyCode)}
          </p>
          <p
            className={`text-xs font-medium tabular-nums ${
              stock.available ? "text-neutral-700" : "text-red-700"
            }`}
          >
            {stock.label}
          </p>
        </div>

        {/* Variant Option Selectors */}
        {(product.options || []).length > 0 && (
          <div className="space-y-4">
            {(product.options || []).map((option) => (
              <div key={option.id} className="space-y-2">
                <p className="text-xs font-medium text-neutral-700">{option.title}</p>
                <div className="flex flex-wrap gap-2">
                  {(option.values || []).map((val) => {
                    const isSelected = selectedOptions[option.title] === val.value
                    return (
                      <button
                        key={val.id}
                        type="button"
                        onClick={() =>
                          setSelectedOptions((prev) => ({ ...prev, [option.title]: val.value }))
                        }
                        className={`px-3.5 py-2 text-xs font-medium border rounded transition-colors whitespace-nowrap ${
                          isSelected
                            ? "border-neutral-950 bg-neutral-950 text-white"
                            : "border-neutral-300 bg-white text-neutral-800 hover:border-neutral-950"
                        }`}
                      >
                        {val.value}
                      </button>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Quantity & Add to Cart */}
        <div className="space-y-3 pt-2">
          <div className="flex items-center gap-3">
            <div className="inline-flex items-center border border-neutral-300 rounded h-11">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Zmniejsz ilość"
                className="w-10 h-full inline-flex items-center justify-center text-neutral-700 hover:bg-neutral-100"
              >
                <Minus className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <span className="px-3 text-sm font-medium tabular-nums" data-testid="pdp-quantity">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(stock.maxQuantity || 1, q + 1))}
                aria-label="Zwiększ ilość"
                className="w-10 h-full inline-flex items-center justify-center text-neutral-700 hover:bg-neutral-100"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>

            <button
              type="button"
              disabled={!stock.available || isMutating || !selectedVariant}
              onClick={() => void handleAddToCart()}
              data-testid="add-to-cart-button"
              className="flex-1 h-11 px-6 text-xs font-medium bg-neutral-950 text-white hover:bg-neutral-800 disabled:bg-neutral-300 disabled:text-neutral-500 rounded transition-colors whitespace-nowrap"
            >
              {isMutating
                ? "Dodawanie..."
                : !stock.available
                  ? "Produkt niedostępny"
                  : addedFeedback
                    ? "Dodano do koszyka"
                    : "Dodaj do koszyka"}
            </button>
          </div>

          {error && (
            <p className="text-xs text-red-700" role="alert">
              {error}
            </p>
          )}
        </div>

        {product.description && (
          <div className="pt-4 border-t border-neutral-200 space-y-2">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-neutral-950">
              Opis produktu
            </h2>
            <p className="text-sm text-neutral-600 leading-relaxed">{product.description}</p>
          </div>
        )}
      </div>
    </div>
  )
}
