"use client"

import React, { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Menu, Search, ShoppingBag, X } from "lucide-react"
import { storefrontConfig } from "@/config"
import { useCart } from "@/components/providers/StorefrontProviders"

export function StoreHeader() {
  const router = useRouter()
  const { itemCount, setDrawerOpen } = useCart()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [bannerDismissed, setBannerDismissed] = useState(false)

  const { store, navigation, features } = storefrontConfig

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = searchQuery.trim()
    setSearchOpen(false)
    setMobileMenuOpen(false)
    router.push(trimmed ? `/produkty?q=${encodeURIComponent(trimmed)}` : "/produkty")
  }

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-neutral-200">
      {features.promoBanner.enabled && !bannerDismissed && (
        <div className="bg-neutral-950 text-white text-xs py-2 px-4">
          <div className="mx-auto max-w-[1200px] flex items-center justify-between gap-4">
            <p className="truncate">{features.promoBanner.text}</p>
            <button
              type="button"
              onClick={() => setBannerDismissed(true)}
              aria-label="Zamknij baner informacyjny"
              className="shrink-0 text-neutral-300 hover:text-white transition-colors"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element Brand Wordmark */}
        <Link
          href="/"
          className="text-base font-semibold tracking-wide text-neutral-950 whitespace-nowrap shrink-0"
        >
          {store.logoText}
        </Link>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav
          aria-label="Nawigacja główna"
          className="hidden md:flex items-center gap-6 text-sm text-neutral-600"
        >
          {navigation.headerLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="hover:text-neutral-950 transition-colors whitespace-nowrap shrink-0"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Zone 3: Search toggle + Primary Cart Drawer Action */}
        <div className="flex items-center gap-2 shrink-0">
          {features.commerce.enableSearch && (
            <button
              type="button"
              onClick={() => setSearchOpen((prev) => !prev)}
              aria-expanded={searchOpen}
              aria-label="Otwórz wyszukiwarkę produktów"
              className="inline-flex items-center justify-center w-10 h-10 text-neutral-700 hover:text-neutral-950 hover:bg-neutral-100 rounded transition-colors"
            >
              <Search className="w-4 h-4" aria-hidden="true" />
            </button>
          )}

          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label={`Otwórz koszyk (${itemCount} produktów)`}
            data-testid="cart-drawer-trigger"
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-neutral-950 text-white hover:bg-neutral-800 rounded transition-colors whitespace-nowrap shrink-0"
          >
            <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Koszyk</span>
            <span className="tabular-nums">({itemCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label="Menu nawigacyjne"
            className="md:hidden inline-flex items-center justify-center w-10 h-10 text-neutral-800 hover:bg-neutral-100 rounded transition-colors"
          >
            {mobileMenuOpen ? (
              <X className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Menu className="w-5 h-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Expandable Search Bar */}
      {searchOpen && features.commerce.enableSearch && (
        <div className="border-t border-neutral-200 bg-neutral-50 px-4 sm:px-6 py-3">
          <form
            onSubmit={handleSearchSubmit}
            className="mx-auto max-w-[1200px] flex items-center gap-3"
          >
            <label htmlFor="header-search-input" className="sr-only">
              Szukaj produktów
            </label>
            <input
              id="header-search-input"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Szukaj produktów po nazwie lub opisie..."
              className="flex-1 h-10 px-3 text-sm bg-white border border-neutral-300 rounded focus:outline-none focus:border-neutral-950"
            />
            <button
              type="submit"
              className="h-10 px-5 text-xs font-medium bg-neutral-950 text-white hover:bg-neutral-800 rounded transition-colors whitespace-nowrap shrink-0"
            >
              Szukaj
            </button>
          </form>
        </div>
      )}

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="Nawigacja mobilna"
          className="md:hidden border-t border-neutral-200 bg-white px-4 py-4 space-y-2"
        >
          {navigation.headerLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2.5 px-2 text-sm font-medium text-neutral-800 hover:bg-neutral-100 rounded"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  )
}
