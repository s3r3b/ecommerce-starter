import type { ProductFilterParams, ProductSortOption, StoreProduct, StoreProductVariant } from "./types"

export function getVariantPriceAmount(variant: StoreProductVariant | undefined): number | null {
  if (!variant?.calculated_price) return null
  const amount = variant.calculated_price.calculated_amount
  return typeof amount === "number" && Number.isFinite(amount) ? amount : null
}

export function getProductLowestPrice(product: StoreProduct): {
  amount: number | null
  currencyCode: string
} {
  const variants = product.variants || []
  let lowest: number | null = null
  let currencyCode = "pln"

  for (const variant of variants) {
    const amount = getVariantPriceAmount(variant)
    if (amount !== null && (lowest === null || amount < lowest)) {
      lowest = amount
      if (variant.calculated_price?.currency_code) {
        currencyCode = variant.calculated_price.currency_code
      }
    }
  }

  return { amount: lowest, currencyCode }
}

export function isVariantInStock(variant: StoreProductVariant | undefined): boolean {
  if (!variant) return false
  if (variant.manage_inventory === false) return true
  if (variant.allow_backorder === true) return true
  if (typeof variant.inventory_quantity === "number") {
    return variant.inventory_quantity > 0
  }
  return true
}

export function getVariantStockLabel(variant: StoreProductVariant | undefined): {
  available: boolean
  label: string
  maxQuantity: number
} {
  if (!variant) {
    return { available: false, label: "Niedostępny", maxQuantity: 0 }
  }
  if (variant.manage_inventory === false || variant.allow_backorder === true) {
    return { available: true, label: "Dostępny", maxQuantity: 99 }
  }
  if (typeof variant.inventory_quantity === "number") {
    if (variant.inventory_quantity <= 0) {
      return { available: false, label: "Brak w magazynie", maxQuantity: 0 }
    }
    if (variant.inventory_quantity <= 5) {
      return {
        available: true,
        label: `Ostatnie ${variant.inventory_quantity} szt.`,
        maxQuantity: variant.inventory_quantity,
      }
    }
    return {
      available: true,
      label: `W magazynie (${variant.inventory_quantity} szt.)`,
      maxQuantity: variant.inventory_quantity,
    }
  }
  return { available: true, label: "Dostępny", maxQuantity: 99 }
}

export function resolveVariantByOptions(
  product: StoreProduct,
  selectedOptions: Record<string, string>
): StoreProductVariant | undefined {
  const variants = product.variants || []
  if (variants.length === 0) return undefined

  const match = variants.find((variant) => {
    const opts = variant.options || []
    if (opts.length === 0) return false
    return opts.every((opt) => {
      const title = opt.option?.title || opt.option_id || ""
      if (!title) return true
      return selectedOptions[title] === opt.value
    })
  })

  return match || variants[0]
}

export function sortProducts(products: StoreProduct[], sort: ProductSortOption = "newest"): StoreProduct[] {
  const list = [...products]
  switch (sort) {
    case "price_asc":
      return list.sort((a, b) => {
        const pa = getProductLowestPrice(a).amount ?? Number.MAX_SAFE_INTEGER
        const pb = getProductLowestPrice(b).amount ?? Number.MAX_SAFE_INTEGER
        return pa - pb
      })
    case "price_desc":
      return list.sort((a, b) => {
        const pa = getProductLowestPrice(a).amount ?? -1
        const pb = getProductLowestPrice(b).amount ?? -1
        return pb - pa
      })
    case "title_asc":
      return list.sort((a, b) => a.title.localeCompare(b.title, "pl"))
    case "newest":
    default:
      return list.sort((a, b) => {
        const da = a.created_at ? new Date(a.created_at).getTime() : 0
        const db = b.created_at ? new Date(b.created_at).getTime() : 0
        return db - da
      })
  }
}

export function buildCatalogQueryString(params: ProductFilterParams): string {
  const sp = new URLSearchParams()
  if (params.q?.trim()) sp.set("q", params.q.trim())
  if (params.categoryHandle) sp.set("kategoria", params.categoryHandle)
  if (params.collectionHandle) sp.set("kolekcja", params.collectionHandle)
  if (params.sort && params.sort !== "newest") sp.set("sort", params.sort)
  if (params.page && params.page > 1) sp.set("strona", String(params.page))
  const str = sp.toString()
  return str ? `?${str}` : ""
}
