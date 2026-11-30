import { medusaSdk, safeMedusaCall, type MedusaResult } from "@/lib/medusa-client"

export interface StoreShippingOption {
  id: string
  name: string
  price_type: "flat" | "calculated"
  amount?: number | null
  calculated_price?: {
    calculated_amount?: number | null
    currency_code?: string | null
  } | null
  type?: {
    label?: string
    description?: string
    code?: string
  } | null
}

export function getShippingOptionPrice(option: StoreShippingOption): number | null {
  if (typeof option.calculated_price?.calculated_amount === "number") {
    return option.calculated_price.calculated_amount
  }
  if (typeof option.amount === "number") {
    return option.amount
  }
  return null
}

export async function listShippingOptionsForCart(
  cartId: string
): Promise<MedusaResult<StoreShippingOption[]>> {
  return safeMedusaCall(async () => {
    const response = await medusaSdk.store.fulfillment.listCartOptions({
      cart_id: cartId,
    })
    return (response.shipping_options || []) as unknown as StoreShippingOption[]
  })
}
