import React from "react"
import Link from "next/link"
import { storefrontConfig } from "@/config"
import { getDefaultRegion } from "@/modules/regions/api"
import { listCategories, listProducts } from "@/modules/products/api"
import { getMedusaBackendUrl } from "@/lib/medusa-client"
import { ProductCard } from "@/components/products/ProductCard"
import { BackendStatusNotice } from "@/components/common/BackendStatusNotice"

export const dynamic = "force-dynamic"

export default async function HomePage() {
  const { store, features } = storefrontConfig

  const regionRes = await getDefaultRegion()
  const regionId = regionRes.ok ? regionRes.data?.id : undefined

  const [productsRes, categoriesRes] = await Promise.all([
    listProducts({ limit: 6, regionId }),
    listCategories(),
  ])

  const backendOffline = !regionRes.ok || !productsRes.ok
  const products = productsRes.ok ? productsRes.data.products : []
  const categories = categoriesRes.ok ? categoriesRes.data : []

  return (
    <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-10 sm:py-14 space-y-16">
      {/* Section 1: Hero */}
      {features.sections.hero && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch border border-neutral-200 bg-neutral-50">
          <div className="lg:col-span-6 p-8 sm:p-12 flex flex-col justify-between gap-8">
            <div className="space-y-4">
              <p className="text-xs font-medium uppercase tracking-widest text-neutral-500">
                {store.storeName} · Polska (PLN)
              </p>
              <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight text-neutral-950 leading-[1.1] text-balance">
                Uniwersalny szablon sklepu e-commerce
              </h1>
              <p className="text-base text-neutral-600 leading-relaxed max-w-lg">
                {store.description}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/produkty"
                className="inline-flex items-center justify-center h-11 px-6 text-xs font-medium bg-neutral-950 text-white hover:bg-neutral-800 rounded transition-colors whitespace-nowrap"
              >
                Przeglądaj katalog
              </Link>
              <Link
                href="/kategorie"
                className="inline-flex items-center justify-center h-11 px-6 text-xs font-medium border border-neutral-300 bg-white text-neutral-950 hover:border-neutral-950 rounded transition-colors whitespace-nowrap"
              >
                Zobacz kategorie
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6 min-h-[260px] lg:min-h-[380px] bg-neutral-100 border-t lg:border-t-0 lg:border-l border-neutral-200 overflow-hidden">
            <img
              src="/images/hero-neutral.svg"
              alt={`${store.storeName} — wizualizacja główna`}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </section>
      )}

      {/* Honest Medusa Connection Status when backend is unavailable */}
      {backendOffline && (
        <BackendStatusNotice
          message={
            !regionRes.ok
              ? regionRes.message
              : !productsRes.ok
                ? productsRes.message
                : "Backend Medusa v2 jest aktualnie niedostępny."
          }
          backendUrl={getMedusaBackendUrl()}
        />
      )}

      {/* Section 2: Categories */}
      {features.sections.categories && categories.length > 0 && (
        <section className="space-y-6">
          <div className="flex items-baseline justify-between gap-4 border-b border-neutral-200 pb-3">
            <h2 className="text-xl font-semibold text-neutral-950">Kategorie</h2>
            <Link href="/kategorie" className="text-xs font-medium text-neutral-600 hover:text-neutral-950">
              Wszystkie kategorie →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {categories.slice(0, 3).map((cat) => (
              <Link
                key={cat.id}
                href={`/kategorie/${cat.handle}`}
                className="p-6 border border-neutral-200 bg-white hover:border-neutral-950 transition-colors space-y-2"
              >
                <h3 className="text-base font-medium text-neutral-950">{cat.name}</h3>
                {cat.description && (
                  <p className="text-sm text-neutral-600 line-clamp-2">{cat.description}</p>
                )}
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Section 3: Featured Products */}
      {features.sections.featuredProducts && !backendOffline && (
        <section className="space-y-6">
          <div className="flex items-baseline justify-between gap-4 border-b border-neutral-200 pb-3">
            <h2 className="text-xl font-semibold text-neutral-950">Polecane produkty</h2>
            <Link href="/produkty" className="text-xs font-medium text-neutral-600 hover:text-neutral-950">
              Pełny katalog →
            </Link>
          </div>

          {products.length === 0 ? (
            <div className="p-8 border border-neutral-200 bg-neutral-50 text-sm text-neutral-600">
              Połączono z backendem Medusa v2, ale katalog produktów jest pusty. Uruchom skrypt seed
              (`pnpm seed`), aby utworzyć produkty demonstracyjne.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </section>
      )}

      {/* Section 4: Promotional / Architectural Highlight */}
      {features.sections.promoSection && (
        <section className="border border-neutral-200 bg-neutral-950 text-white p-8 sm:p-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <p className="text-xs uppercase tracking-widest text-neutral-400">
              Konfiguracja promocyjna
            </p>
            <h2 className="text-2xl font-semibold">
              {features.promoBanner.code
                ? `Aktywny kod rabatowy: ${features.promoBanner.code}`
                : "Gotowy moduł promocji i kodów rabatowych"}
            </h2>
            <p className="text-sm text-neutral-300">
              Sekcja sterowana przez plik features.config.ts oraz moduł promocji Medusa v2.
            </p>
          </div>
          <Link
            href="/produkty"
            className="inline-flex items-center justify-center h-11 px-6 text-xs font-medium bg-white text-neutral-950 hover:bg-neutral-200 rounded transition-colors whitespace-nowrap shrink-0"
          >
            Sprawdź ofertę
          </Link>
        </section>
      )}
    </div>
  )
}
