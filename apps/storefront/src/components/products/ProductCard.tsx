import React from "react"
import Link from "next/link"
import type { StoreProduct } from "@/modules/products/types"
import { getProductLowestPrice } from "@/modules/products/utils"
import { formatPrice, sanitizeImageUrl } from "@/lib/format"

export function ProductCard({ product }: { product: StoreProduct }) {
  const { amount, currencyCode } = getProductLowestPrice(product)
  const imageSrc = sanitizeImageUrl(product.thumbnail || product.images?.[0]?.url)
  const categoryName = product.categories?.[0]?.name
  const collectionTitle = product.collection?.title

  return (
    <article className="group flex flex-col border border-neutral-200 bg-white transition-transform duration-200 hover:-translate-y-0.5">
      <Link
        href={`/produkty/${product.handle}`}
        className="block aspect-[4/3] bg-neutral-100 overflow-hidden border-b border-neutral-200"
      >
        <img
          src={imageSrc}
          alt={product.title}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
        />
      </Link>

      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div className="space-y-1.5">
          {(categoryName || collectionTitle) && (
            <p className="text-xs text-neutral-500">
              {[categoryName, collectionTitle].filter(Boolean).join(" · ")}
            </p>
          )}
          <h3 className="text-base font-medium text-neutral-950 leading-snug">
            <Link href={`/produkty/${product.handle}`} className="hover:underline">
              {product.title}
            </Link>
          </h3>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-neutral-100">
          <span className="text-sm font-semibold text-neutral-950 tabular-nums">
            {amount !== null ? formatPrice(amount, currencyCode) : "Cena w karcie produktu"}
          </span>
          <Link
            href={`/produkty/${product.handle}`}
            className="text-xs font-medium text-neutral-700 hover:text-neutral-950 whitespace-nowrap"
          >
            Szczegóły →
          </Link>
        </div>
      </div>
    </article>
  )
}
