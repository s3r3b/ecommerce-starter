import React from "react"
import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { getDefaultRegion } from "@/modules/regions/api"
import { getCategoryByHandle, listProducts } from "@/modules/products/api"
import { getMedusaBackendUrl } from "@/lib/medusa-client"
import { ProductCard } from "@/components/products/ProductCard"
import { BackendStatusNotice } from "@/components/common/BackendStatusNotice"

export const dynamic = "force-dynamic"

interface CategoryDetailProps {
  params: Promise<{ handle: string }>
}

export async function generateMetadata({ params }: CategoryDetailProps): Promise<Metadata> {
  const { handle } = await params
  const res = await getCategoryByHandle(handle)
  if (!res.ok || !res.data) return { title: "Kategoria" }
  return {
    title: res.data.name,
    description: res.data.description || `Produkty w kategorii ${res.data.name}`,
  }
}

export default async function CategoryDetailPage({ params }: CategoryDetailProps) {
  const { handle } = await params
  const [categoryRes, regionRes] = await Promise.all([
    getCategoryByHandle(handle),
    getDefaultRegion(),
  ])

  if (!categoryRes.ok) {
    return (
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-12">
        <BackendStatusNotice message={categoryRes.message} backendUrl={getMedusaBackendUrl()} />
      </div>
    )
  }

  if (!categoryRes.data) {
    notFound()
  }

  const regionId = regionRes.ok ? regionRes.data?.id : undefined
  const productsRes = await listProducts({ categoryHandle: handle, regionId, limit: 24 })

  return (
    <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-10 sm:py-12 space-y-8">
      <nav aria-label="Ścieżka nawigacyjna" className="text-xs text-neutral-500 flex items-center gap-2">
        <Link href="/" className="hover:text-neutral-950">
          Strona główna
        </Link>
        <span aria-hidden="true">/</span>
        <Link href="/kategorie" className="hover:text-neutral-950">
          Kategorie
        </Link>
        <span aria-hidden="true">/</span>
        <span className="text-neutral-950">{categoryRes.data.name}</span>
      </nav>

      <div className="space-y-2 border-b border-neutral-200 pb-6">
        <h1 className="text-3xl font-semibold tracking-tight text-neutral-950">
          {categoryRes.data.name}
        </h1>
        {categoryRes.data.description && (
          <p className="text-sm text-neutral-600 max-w-2xl">{categoryRes.data.description}</p>
        )}
      </div>

      {!productsRes.ok ? (
        <BackendStatusNotice message={productsRes.message} backendUrl={getMedusaBackendUrl()} />
      ) : productsRes.data.products.length === 0 ? (
        <div className="p-10 border border-neutral-200 bg-neutral-50 text-sm text-neutral-600">
          W tej kategorii nie ma jeszcze przypisanych produktów.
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
