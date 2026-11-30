export interface StoreProductOptionValue {
  id: string
  value: string
  option_id?: string
}

export interface StoreProductOption {
  id: string
  title: string
  values?: StoreProductOptionValue[]
}

export interface StoreCalculatedPrice {
  calculated_amount?: number | null
  original_amount?: number | null
  currency_code?: string | null
}

export interface StoreProductVariant {
  id: string
  title: string
  sku?: string | null
  manage_inventory?: boolean
  allow_backorder?: boolean
  inventory_quantity?: number | null
  calculated_price?: StoreCalculatedPrice | null
  options?: Array<{
    id?: string
    option_id?: string
    value: string
    option?: { id: string; title: string }
  }>
}

export interface StoreProductCategory {
  id: string
  name: string
  handle: string
  description?: string | null
}

export interface StoreProductCollection {
  id: string
  title: string
  handle: string
}

export interface StoreProductImage {
  id: string
  url: string
}

export interface StoreProduct {
  id: string
  title: string
  handle: string
  subtitle?: string | null
  description?: string | null
  thumbnail?: string | null
  images?: StoreProductImage[]
  options?: StoreProductOption[]
  variants?: StoreProductVariant[]
  categories?: StoreProductCategory[]
  collection?: StoreProductCollection | null
  created_at?: string
}

export type ProductSortOption = "newest" | "price_asc" | "price_desc" | "title_asc"

export interface ProductFilterParams {
  q?: string
  categoryHandle?: string
  collectionHandle?: string
  sort?: ProductSortOption
  page?: number
  limit?: number
}
