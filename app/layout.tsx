/**
 * AI Studio Preview Adapter:
 * Re-exports the canonical storefront App Router layout from apps/storefront/src/app/layout.tsx
 * so root `next dev` / `next build` works on port 3000 without duplicating storefront code.
 * Production Docker & standalone monorepo builds run directly inside apps/storefront.
 */
export { default, metadata } from "../apps/storefront/src/app/layout"
