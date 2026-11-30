import { medusaSdk, safeMedusaCall, type MedusaResult } from "@/lib/medusa-client"
import { storefrontConfig } from "@/config"
import type {
  ProductFilterParams,
  StoreProduct,
  StoreProductCategory,
  StoreProductCollection,
} from "./types"
import { sortProducts } from "./utils"

export interface PaginatedProductsResult {
  products: StoreProduct[]
  count: number
  page: number
  limit: number
  totalPages: number
}

export async function listCategories(): Promise<MedusaResult<StoreProductCategory[]>> {
  return safeMedusaCall(async () => {
    const response = await medusaSdk.store.category.list({
      limit: 50,
      fields: "id,name,handle,description",
    })
    return (response.product_categories || []) as unknown as StoreProductCategory[]
  })
}

export async function getCategoryByHandle(
  handle: string
): Promise<MedusaResult<StoreProductCategory | null>> {
  return safeMedusaCall(async () => {
    const response = await medusaSdk.store.category.list({
      handle,
      limit: 1,
      fields: "id,name,handle,description",
    })
    const categories = (response.product_categories || []) as unknown as StoreProductCategory[]
    return categories[0] || null
  })
}

export async function listCollections(): Promise<MedusaResult<StoreProductCollection[]>> {
  return safeMedusaCall(async () => {
    const response = await medusaSdk.store.collection.list({ limit: 50 })
    return (response.collections || []) as unknown as StoreProductCollection[]
  })
}

export async function listProducts(
  params: ProductFilterParams & { regionId?: string } = {}
): Promise<MedusaResult<PaginatedProductsResult>> {
  const limit = params.limit ?? storefrontConfig.features.commerce.itemsPerPage
  const page = Math.max(1, params.page ?? 1)
  const offset = (page - 1) * limit

  return safeMedusaCall(async () => {
    let categoryId: string | undefined
    if (params.categoryHandle) {
      const catRes = await medusaSdk.store.category.list({
        handle: params.categoryHandle,
        limit: 1,
      })
      categoryId = catRes.product_categories?.[0]?.id
    }

    let collectionId: string | undefined
    if (params.collectionHandle) {
      const colRes = await medusaSdk.store.collection.list({
        handle: params.collectionHandle,
        limit: 1,
      })
      collectionId = colRes.collections?.[0]?.id
    }

    const query: Record<string, unknown> = {
      limit,
      offset,
      fields:
        "*variants.calculated_price,+variants.inventory_quantity,+variants.manage_inventory,+variants.allow_backorder,*categories,*collection,*images",
    }

    if (params.regionId) query.region_id = params.regionId
    if (params.q?.trim()) query.q = params.q.trim()
    if (categoryId) query.category_id = [categoryId]
    if (collectionId) query.collection_id = [collectionId]

    const response = await medusaSdk.store.product.list(query as never)
    const rawProducts = (response.products || []) as unknown as StoreProduct[]
    const sorted = sortProducts(rawProducts, params.sort || "newest")
    const count = typeof response.count === "number" ? response.count : sorted.length

    return {
      products: sorted,
      count,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(count / limit)),
    }
  })
}

export async function getProductByHandle(
  handle: string,
  regionId?: string
): Promise<MedusaResult<StoreProduct | null>> {
  return safeMedusaCall(async () => {
    const query: Record<string, unknown> = {
      handle,
      limit: 1,
      fields:
        "*variants.calculated_price,+variants.inventory_quantity,+variants.manage_inventory,+variants.allow_backorder,*categories,*collection,*images,*options,*options.values",
    }
    if (regionId) query.region_id = regionId

    const response = await medusaSdk.store.product.list(query as never)
    const products = (response.products || []) as unknown as StoreProduct[]
    return products[0] || null
  })
}
