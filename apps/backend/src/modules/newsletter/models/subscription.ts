import { model } from "@medusajs/framework/utils"

export const NewsletterSubscription = model.define("newsletter_subscription", {
  id: model.id().primaryKey(),
  email: model.text().unique(),
  status: model.enum(["subscribed", "unsubscribed"]).default("subscribed"),
  consent_given: model.boolean().default(true),
  consented_at: model.dateTime(),
  unsubscribed_at: model.dateTime().nullable(),
  unsubscribe_token: model.text().unique(),
  source: model.text().default("storefront_footer"),
})

export default NewsletterSubscription
