import React from "react"
import type { Metadata } from "next"
import Link from "next/link"
import { listCategories } from "@/modules/products/api"
import { getMedusaBackendUrl } from "@/lib/medusa-client"
import { BackendStatusNotice } from "@/components/common/BackendStatusNotice"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Kategorie",
  description: "Lista kategorii produktów sklepu pobierana z Medusa v2.",
}

export default async function CategoriesPage() {
  const categoriesRes = await listCategories()

  return (
    <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-10 sm:py-12 space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight text-neutral-950">Kategorie</h1>
        <p className="text-sm text-neutral-600">
          Przeglądaj produkty według kategorii skonfigurowanych w panelu Medusa Admin.
        </p>
      </div>

      {!categoriesRes.ok ? (
        <BackendStatusNotice message={categoriesRes.message} backendUrl={getMedusaBackendUrl()} />
      ) : categoriesRes.data.length === 0 ? (
        <div className="p-10 border border-neutral-200 bg-neutral-50 text-sm text-neutral-600">
          Brak kategorii w bazie danych Medusa. Uruchom seed lub dodaj kategorie w panelu administracyjnym.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {categoriesRes.data.map((category) => (
            <Link
              key={category.id}
              href={`/kategorie/${category.handle}`}
              className="p-6 border border-neutral-200 bg-white hover:border-neutral-950 transition-colors flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <h2 className="text-lg font-medium text-neutral-950">{category.name}</h2>
                {category.description && (
                  <p className="text-sm text-neutral-600 leading-relaxed">{category.description}</p>
                )}
              </div>
              <span className="text-xs font-medium text-neutral-950">Zobacz produkty →</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
