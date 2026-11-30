import React from "react"
import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { getDefaultRegion } from "@/modules/regions/api"
import { getProductByHandle } from "@/modules/products/api"
import { getMedusaBackendUrl } from "@/lib/medusa-client"
import { ProductDetailClient } from "@/components/products/ProductDetailClient"
import { BackendStatusNotice } from "@/components/common/BackendStatusNotice"

export const dynamic = "force-dynamic"

interface ProductPageProps {
  params: Promise<{ handle: string }>
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { handle } = await params
  const res = await getProductByHandle(handle)
  if (!res.ok || !res.data) {
    return { title: "Produkt" }
  }
  return {
    title: res.data.title,
    description: res.data.description || res.data.subtitle || res.data.title,
  }
}

export default async function ProductDetailPage({ params }: ProductPageProps) {
  const { handle } = await params
  const regionRes = await getDefaultRegion()
  const regionId = regionRes.ok ? regionRes.data?.id : undefined
  const productRes = await getProductByHandle(handle, regionId)

  if (!productRes.ok) {
    return (
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-12">
        <BackendStatusNotice message={productRes.message} backendUrl={getMedusaBackendUrl()} />
      </div>
    )
  }

  if (!productRes.data) {
    notFound()
  }

  return (
    <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-10 sm:py-12 space-y-8">
      <nav aria-label="Ścieżka nawigacyjna" className="text-xs text-neutral-500 flex items-center gap-2">
        <Link href="/" className="hover:text-neutral-950">
          Strona główna
        </Link>
        <span aria-hidden="true">/</span>
        <Link href="/produkty" className="hover:text-neutral-950">
          Produkty
        </Link>
        <span aria-hidden="true">/</span>
        <span className="text-neutral-950">{productRes.data.title}</span>
      </nav>

      <ProductDetailClient product={productRes.data} />
    </div>
  )
}
