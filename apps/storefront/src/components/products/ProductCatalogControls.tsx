"use client"

import React, { useState } from "react"
import { useRouter } from "next/navigation"
import type { ProductSortOption, StoreProductCategory } from "@/modules/products/types"
import { buildCatalogQueryString } from "@/modules/products/utils"

interface ProductCatalogControlsProps {
  categories: StoreProductCategory[]
  initialQuery?: string
  initialCategory?: string
  initialSort?: ProductSortOption
  totalCount: number
  currentPage: number
  totalPages: number
}

export function ProductCatalogControls({
  categories,
  initialQuery = "",
  initialCategory = "",
  initialSort = "newest",
  totalCount,
  currentPage,
  totalPages,
}: ProductCatalogControlsProps) {
  const router = useRouter()
  const [query, setQuery] = useState(initialQuery)

  const navigateWith = (overrides: {
    q?: string
    categoryHandle?: string
    sort?: ProductSortOption
    page?: number
  }) => {
    const qs = buildCatalogQueryString({
      q: overrides.q !== undefined ? overrides.q : query,
      categoryHandle:
        overrides.categoryHandle !== undefined ? overrides.categoryHandle : initialCategory,
      sort: overrides.sort !== undefined ? overrides.sort : initialSort,
      page: overrides.page !== undefined ? overrides.page : 1,
    })
    router.push(`/produkty${qs}`)
  }

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    navigateWith({ q: query, page: 1 })
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-neutral-200">
        <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-2 flex-1 max-w-xl">
          <div className="flex-1">
            <label htmlFor="catalog-search" className="block text-xs font-medium text-neutral-600 mb-1">
              Wyszukiwanie
            </label>
            <input
              id="catalog-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Nazwa produktu lub słowo kluczowe..."
              className="w-full h-10 px-3 text-sm bg-white border border-neutral-300 rounded focus:outline-none focus:border-neutral-950"
            />
          </div>
          <button
            type="submit"
            className="sm:self-end h-10 px-5 text-xs font-medium bg-neutral-950 text-white hover:bg-neutral-800 rounded transition-colors whitespace-nowrap shrink-0"
          >
            Filtruj
          </button>
        </form>

        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label htmlFor="catalog-category" className="block text-xs font-medium text-neutral-600 mb-1">
              Kategoria
            </label>
            <select
              id="catalog-category"
              value={initialCategory}
              onChange={(e) => navigateWith({ categoryHandle: e.target.value, page: 1 })}
              className="h-10 px-3 text-sm bg-white border border-neutral-300 rounded focus:outline-none focus:border-neutral-950"
            >
              <option value="">Wszystkie kategorie</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.handle}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="catalog-sort" className="block text-xs font-medium text-neutral-600 mb-1">
              Sortowanie
            </label>
            <select
              id="catalog-sort"
              value={initialSort}
              onChange={(e) =>
                navigateWith({ sort: e.target.value as ProductSortOption, page: 1 })
              }
              className="h-10 px-3 text-sm bg-white border border-neutral-300 rounded focus:outline-none focus:border-neutral-950"
            >
              <option value="newest">Najnowsze</option>
              <option value="price_asc">Cena: od najniższej</option>
              <option value="price_desc">Cena: od najwyższej</option>
              <option value="title_asc">Nazwa: A–Z</option>
            </select>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between text-xs text-neutral-500">
        <p className="tabular-nums">
          Liczba produktów: <strong className="text-neutral-900">{totalCount}</strong>
        </p>
        {totalPages > 1 && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => navigateWith({ page: currentPage - 1 })}
              className="px-3 py-1.5 border border-neutral-300 rounded disabled:opacity-40 hover:bg-neutral-100"
            >
              Poprzednia
            </button>
            <span className="tabular-nums">
              Strona {currentPage} z {totalPages}
            </span>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => navigateWith({ page: currentPage + 1 })}
              className="px-3 py-1.5 border border-neutral-300 rounded disabled:opacity-40 hover:bg-neutral-100"
            >
              Następna
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
