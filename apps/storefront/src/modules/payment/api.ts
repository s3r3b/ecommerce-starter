import { medusaSdk, safeMedusaCall, type MedusaResult } from "@/lib/medusa-client"
import type { StoreCart, StorePaymentCollection } from "@/modules/cart/types"

export interface PaymentProviderDescriptor {
  id: string
  label: string
  description: string
  isStripe: boolean
  isSandboxOnly: boolean
}

const KNOWN_PAYMENT_PROVIDERS: Record<string, Omit<PaymentProviderDescriptor, "id">> = {
  pp_stripe_stripe: {
    label: "Karta płatnicza / BLIK (Stripe Test Mode)",
    description: "Bezpieczna bramka testowa Stripe. Użyj karty testowej 4242 4242 4242 4242.",
    isStripe: true,
    isSandboxOnly: true,
  },
  pp_system_default: {
    label: "Płatność standardowa / testowy przelew (Medusa System)",
    description: "Natywny dostawca płatności Medusa v2 do testów zamówienia lub płatności przy odbiorze.",
    isStripe: false,
    isSandboxOnly: true,
  },
}

export function getStripePublishableKey(
  env: Record<string, string | undefined> = process.env
): string | undefined {
  const key = env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY?.trim()
  return key && key.length > 0 ? key : undefined
}

export function describePaymentProvider(providerId: string): PaymentProviderDescriptor {
  const known = KNOWN_PAYMENT_PROVIDERS[providerId]
  if (known) {
    return { id: providerId, ...known }
  }
  return {
    id: providerId,
    label: `Dostawca płatności (${providerId})`,
    description: "Skonfigurowany dostawca płatności Medusa v2.",
    isStripe: providerId.includes("stripe"),
    isSandboxOnly: false,
  }
}

export async function listPaymentProviders(
  regionId: string
): Promise<MedusaResult<PaymentProviderDescriptor[]>> {
  return safeMedusaCall(async () => {
    const response = await medusaSdk.store.payment.listPaymentProviders({
      region_id: regionId,
    })
    const providers = (response.payment_providers || []) as Array<{ id: string }>
    return providers.map((p) => describePaymentProvider(p.id))
  })
}

export async function initiateCartPaymentSession(
  cart: StoreCart,
  providerId: string
): Promise<MedusaResult<StorePaymentCollection>> {
  return safeMedusaCall(async () => {
    const response = await medusaSdk.store.payment.initiatePaymentSession(
      cart as never,
      { provider_id: providerId }
    )
    return response.payment_collection as unknown as StorePaymentCollection
  })
}
