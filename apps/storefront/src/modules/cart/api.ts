import { medusaSdk, safeMedusaCall, type MedusaResult } from "@/lib/medusa-client"
import type { StoreCart, StoreCartAddress, StoreOrder } from "./types"

export const CART_COOKIE_NAME = "_ecommerce_starter_cart_id"

const CART_FIELDS =
  "+items.*,+items.variant.*,+items.product.*,region.*,shipping_address.*,billing_address.*,shipping_methods.*,payment_collection.*,payment_collection.payment_sessions.*,promotions.*"

export function getStoredCartId(): string | null {
  if (typeof document === "undefined") return null
  const match = document.cookie.match(new RegExp(`(?:^|; )${CART_COOKIE_NAME}=([^;]*)`))
  return match ? decodeURIComponent(match[1]) : null
}

export function setStoredCartId(cartId: string): void {
  if (typeof document === "undefined") return
  document.cookie = `${CART_COOKIE_NAME}=${encodeURIComponent(cartId)}; path=/; max-age=${60 * 60 * 24 * 30}; SameSite=Lax`
}

export function clearStoredCartId(): void {
  if (typeof document === "undefined") return
  document.cookie = `${CART_COOKIE_NAME}=; path=/; max-age=0; SameSite=Lax`
}

export async function createCart(regionId?: string): Promise<MedusaResult<StoreCart>> {
  return safeMedusaCall(async () => {
    const response = await medusaSdk.store.cart.create(
      regionId ? { region_id: regionId } : {},
      { fields: CART_FIELDS }
    )
    const cart = response.cart as unknown as StoreCart
    setStoredCartId(cart.id)
    return cart
  })
}

export async function retrieveCart(cartId: string): Promise<MedusaResult<StoreCart>> {
  return safeMedusaCall(async () => {
    const response = await medusaSdk.store.cart.retrieve(cartId, { fields: CART_FIELDS })
    return response.cart as unknown as StoreCart
  })
}

export async function addCartLineItem(
  cartId: string,
  variantId: string,
  quantity: number
): Promise<MedusaResult<StoreCart>> {
  return safeMedusaCall(async () => {
    const response = await medusaSdk.store.cart.createLineItem(
      cartId,
      { variant_id: variantId, quantity },
      { fields: CART_FIELDS }
    )
    return response.cart as unknown as StoreCart
  })
}

export async function updateCartLineItem(
  cartId: string,
  lineItemId: string,
  quantity: number
): Promise<MedusaResult<StoreCart>> {
  return safeMedusaCall(async () => {
    const response = await medusaSdk.store.cart.updateLineItem(
      cartId,
      lineItemId,
      { quantity },
      { fields: CART_FIELDS }
    )
    return response.cart as unknown as StoreCart
  })
}

export async function deleteCartLineItem(
  cartId: string,
  lineItemId: string
): Promise<MedusaResult<StoreCart | null>> {
  return safeMedusaCall(async () => {
    const response = await medusaSdk.store.cart.deleteLineItem(cartId, lineItemId)
    if (response.parent) {
      return response.parent as unknown as StoreCart
    }
    const refreshed = await medusaSdk.store.cart.retrieve(cartId, { fields: CART_FIELDS })
    return refreshed.cart as unknown as StoreCart
  })
}

export async function updateCartDetails(
  cartId: string,
  payload: {
    email?: string
    shipping_address?: StoreCartAddress
    billing_address?: StoreCartAddress
    promo_codes?: string[]
  }
): Promise<MedusaResult<StoreCart>> {
  return safeMedusaCall(async () => {
    const response = await medusaSdk.store.cart.update(cartId, payload as never, {
      fields: CART_FIELDS,
    })
    return response.cart as unknown as StoreCart
  })
}

export async function applyPromoCode(
  cartId: string,
  code: string
): Promise<MedusaResult<StoreCart>> {
  return updateCartDetails(cartId, { promo_codes: [code.trim().toUpperCase()] })
}

export async function addShippingMethodToCart(
  cartId: string,
  optionId: string
): Promise<MedusaResult<StoreCart>> {
  return safeMedusaCall(async () => {
    const response = await medusaSdk.store.cart.addShippingMethod(
      cartId,
      { option_id: optionId },
      { fields: CART_FIELDS }
    )
    return response.cart as unknown as StoreCart
  })
}

export async function completeCartOrder(
  cartId: string
): Promise<
  MedusaResult<
    | { completed: true; order: StoreOrder }
    | { completed: false; cart: StoreCart; errorMessage: string }
  >
> {
  return safeMedusaCall(async () => {
    const response = await medusaSdk.store.cart.complete(cartId)
    if (response.type === "order" && response.order) {
      clearStoredCartId()
      return {
        completed: true as const,
        order: response.order as unknown as StoreOrder,
      }
    }
    return {
      completed: false as const,
      cart: response.cart as unknown as StoreCart,
      errorMessage:
        (response as { error?: { message?: string } }).error?.message ||
        "Płatność wymaga potwierdzenia lub nie została ukończona.",
    }
  })
}

export async function retrieveOrder(orderId: string): Promise<MedusaResult<StoreOrder>> {
  return safeMedusaCall(async () => {
    const response = await medusaSdk.store.order.retrieve(orderId)
    return response.order as unknown as StoreOrder
  })
}
