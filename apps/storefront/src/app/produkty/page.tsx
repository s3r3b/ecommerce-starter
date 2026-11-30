import React from "react"
import type { Metadata } from "next"
import { getDefaultRegion } from "@/modules/regions/api"
import { listCategories, listProducts } from "@/modules/products/api"
import type { ProductSortOption } from "@/modules/products/types"
import { getMedusaBackendUrl } from "@/lib/medusa-client"
import { ProductCard } from "@/components/products/ProductCard"
import { ProductCatalogControls } from "@/components/products/ProductCatalogControls"
import { BackendStatusNotice } from "@/components/common/BackendStatusNotice"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Produkty",
  description: "Pełny katalog produktów pobierany bezpośrednio z Medusa v2 Store API.",
}

interface ProductsPageProps {
  searchParams: Promise<{
    q?: string
    kategoria?: string
    kolekcja?: string
    sort?: ProductSortOption
    strona?: string
  }>
}

export default async function ProductsPage({ searchParams }: ProductsPageProps) {
  const sp = await searchParams
  const page = Math.max(1, Number(sp.strona || "1") || 1)
  const sort = sp.sort || "newest"

  const regionRes = await getDefaultRegion()
  const regionId = regionRes.ok ? regionRes.data?.id : undefined

  const [productsRes, categoriesRes] = await Promise.all([
    listProducts({
      q: sp.q,
      categoryHandle: sp.kategoria,
      collectionHandle: sp.kolekcja,
      sort,
      page,
      regionId,
    }),
    listCategories(),
  ])

  const categories = categoriesRes.ok ? categoriesRes.data : []

  return (
    <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-10 sm:py-12 space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight text-neutral-950">Katalog produktów</h1>
        <p className="text-sm text-neutral-600">
          Filtrowanie, sortowanie i wyszukiwanie w czasie rzeczywistym przez Medusa Store API.
        </p>
      </div>

      <ProductCatalogControls
        categories={categories}
        initialQuery={sp.q || ""}
        initialCategory={sp.kategoria || ""}
        initialSort={sort}
        totalCount={productsRes.ok ? productsRes.data.count : 0}
        currentPage={productsRes.ok ? productsRes.data.page : 1}
        totalPages={productsRes.ok ? productsRes.data.totalPages : 1}
      />

      {!productsRes.ok ? (
        <BackendStatusNotice message={productsRes.message} backendUrl={getMedusaBackendUrl()} />
      ) : productsRes.data.products.length === 0 ? (
        <div className="p-10 border border-neutral-200 bg-neutral-50 text-center text-sm text-neutral-600">
          Brak produktów spełniających wybrane kryteria wyszukiwania.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {productsRes.data.products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  )
}
