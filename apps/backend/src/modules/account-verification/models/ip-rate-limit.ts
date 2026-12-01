import { model } from "@medusajs/framework/utils"

export const VerificationIpRateLimit = model.define("customer_email_verification_ip_rate_limit", {
  id: model.id().primaryKey(),
  ip_hash: model.text().unique(),
  window_started_at: model.dateTime(),
  request_count: model.number(),
})

export default VerificationIpRateLimit
