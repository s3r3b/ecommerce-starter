import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { getNotificationConfig, getPolishTaxConfig, getRedisConfig } from "../../../lib/config-helpers"

export async function GET(_req: MedusaRequest, res: MedusaResponse) {
  const taxConfig = getPolishTaxConfig(process.env)
  const redisConfig = getRedisConfig(process.env)
  const notificationConfig = getNotificationConfig(process.env)

  res.status(200).json({
    status: "ok",
    service: "ecommerce-starter-medusa-v2",
    region: {
      defaultCountry: taxConfig.countryCode,
      defaultCurrency: "pln",
      configuredVatRate: taxConfig.defaultRate,
      taxInclusivePricing: taxConfig.isTaxInclusive,
    },
    infrastructure: {
      redisEnabled: redisConfig.enabled,
      notificationProvider: notificationConfig.mode,
      stripeConfigured: Boolean(process.env.STRIPE_API_KEY?.trim()),
    },
    timestamp: new Date().toISOString(),
  })
}
