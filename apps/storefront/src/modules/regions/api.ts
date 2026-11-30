import { medusaSdk, safeMedusaCall, type MedusaResult } from "@/lib/medusa-client"
import { storefrontConfig } from "@/config"

export interface StoreRegion {
  id: string
  name: string
  currency_code: string
  countries?: Array<{ iso_2: string; display_name?: string; name?: string }>
  payment_providers?: Array<{ id: string }>
}

export async function listRegions(): Promise<MedusaResult<StoreRegion[]>> {
  return safeMedusaCall(async () => {
    const response = await medusaSdk.store.region.list()
    return (response.regions || []) as unknown as StoreRegion[]
  })
}

export async function getDefaultRegion(): Promise<MedusaResult<StoreRegion | null>> {
  const res = await listRegions()
  if (!res.ok) return res

  const targetCountry = storefrontConfig.store.defaultCountryCode.toLowerCase()
  const matched =
    res.data.find((region) =>
      region.countries?.some((c) => c.iso_2.toLowerCase() === targetCountry)
    ) || res.data[0] || null

  return { ok: true, data: matched }
}
