import { model } from "@medusajs/framework/utils"

export const CustomerEmailVerification = model.define("customer_email_verification", {
  id: model.id().primaryKey(),
  customer_id: model.text().unique(),
  email: model.text(),
  token_hash: model.text().unique().nullable(),
  expires_at: model.dateTime(),
  verified_at: model.dateTime().nullable(),
  last_sent_at: model.dateTime(),
})

export default CustomerEmailVerification
