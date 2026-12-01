import crypto from "node:crypto"
import { MedusaService } from "@medusajs/framework/utils"
import NewsletterSubscription from "./models/subscription"

export interface SubscribeResult {
  id: string
  email: string
  status: "subscribed" | "unsubscribed"
  alreadySubscribed: boolean
  unsubscribeToken: string
}

export interface UnsubscribeResult {
  unsubscribed: boolean
  email?: string
}

export class NewsletterModuleService extends MedusaService({
  NewsletterSubscription,
}) {
  async subscribe(
    rawEmail: string,
    source = "storefront_footer"
  ): Promise<SubscribeResult> {
    const email = rawEmail.trim().toLowerCase()
    const existingList = await this.listNewsletterSubscriptions({ email })
    const existing = existingList[0]
    const now = new Date()

    if (existing) {
      if (existing.status === "subscribed") {
        return {
          id: existing.id,
          email: existing.email,
          status: "subscribed",
          alreadySubscribed: true,
          unsubscribeToken: existing.unsubscribe_token,
        }
      }

      const nextToken = crypto.randomBytes(24).toString("hex")
      const [updated] = await this.updateNewsletterSubscriptions([
        {
          id: existing.id,
          status: "subscribed",
          consent_given: true,
          consented_at: now,
          unsubscribed_at: null,
          unsubscribe_token: nextToken,
          source,
        },
      ])

      return {
        id: updated.id,
        email: updated.email,
        status: "subscribed",
        alreadySubscribed: false,
        unsubscribeToken: updated.unsubscribe_token,
      }
    }

    const unsubscribeToken = crypto.randomBytes(24).toString("hex")
    const created = await this.createNewsletterSubscriptions({
      email,
      status: "subscribed",
      consent_given: true,
      consented_at: now,
      unsubscribed_at: null,
      unsubscribe_token: unsubscribeToken,
      source,
    })

    return {
      id: created.id,
      email: created.email,
      status: "subscribed",
      alreadySubscribed: false,
      unsubscribeToken: created.unsubscribe_token,
    }
  }

  async unsubscribeByToken(rawToken: string): Promise<UnsubscribeResult> {
    const token = rawToken.trim()
    if (!token) {
      return { unsubscribed: false }
    }

    const matches = await this.listNewsletterSubscriptions({ unsubscribe_token: token })
    const record = matches[0]
    if (!record) {
      return { unsubscribed: false }
    }

    if (record.status === "unsubscribed") {
      return { unsubscribed: true, email: record.email }
    }

    await this.updateNewsletterSubscriptions([
      {
        id: record.id,
        status: "unsubscribed",
        unsubscribed_at: new Date(),
      },
    ])

    return { unsubscribed: true, email: record.email }
  }
}

export default NewsletterModuleService
