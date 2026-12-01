import crypto from "node:crypto"
import { MedusaService } from "@medusajs/framework/utils"
import CustomerEmailVerification from "./models/verification"

const VERIFICATION_TTL_MS = 24 * 60 * 60 * 1000
const RESEND_COOLDOWN_MS = 60 * 1000

export type VerificationStatus = "verified" | "pending" | "invalid" | "expired"

export class AccountVerificationModuleService extends MedusaService({
  CustomerEmailVerification,
}) {
  async getStatus(customerId: string): Promise<{ verified: boolean }> {
    const records = await this.listCustomerEmailVerifications({ customer_id: customerId })
    return { verified: Boolean(records[0]?.verified_at) }
  }

  async issue(customerId: string, email: string): Promise<
    | { verified: true }
    | { verified: false; token: string }
    | { verified: false; retryAfterSeconds: number }
  > {
    const records = await this.listCustomerEmailVerifications({ customer_id: customerId })
    const existing = records[0]
    if (existing?.verified_at) {
      return { verified: true }
    }

    const now = new Date()
    if (existing?.last_sent_at) {
      const elapsed = now.getTime() - new Date(existing.last_sent_at).getTime()
      if (elapsed < RESEND_COOLDOWN_MS) {
        return {
          verified: false,
          retryAfterSeconds: Math.ceil((RESEND_COOLDOWN_MS - elapsed) / 1000),
        }
      }
    }

    const token = crypto.randomBytes(32).toString("base64url")
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex")
    const values = {
      email: email.trim().toLowerCase(),
      token_hash: tokenHash,
      expires_at: new Date(now.getTime() + VERIFICATION_TTL_MS),
      verified_at: null,
      last_sent_at: new Date(0),
    }

    if (existing) {
      await this.updateCustomerEmailVerifications([{ id: existing.id, ...values }])
    } else {
      await this.createCustomerEmailVerifications({ customer_id: customerId, ...values })
    }

    return { verified: false, token }
  }

  async markSent(customerId: string): Promise<void> {
    const records = await this.listCustomerEmailVerifications({ customer_id: customerId })
    const existing = records[0]
    if (!existing || existing.verified_at) {
      return
    }

    await this.updateCustomerEmailVerifications([
      { id: existing.id, last_sent_at: new Date() },
    ])
  }

  async verify(token: string): Promise<VerificationStatus> {
    const tokenHash = crypto.createHash("sha256").update(token.trim()).digest("hex")
    const records = await this.listCustomerEmailVerifications({ token_hash: tokenHash })
    const record = records[0]

    if (!record) {
      return "invalid"
    }
    if (record.verified_at) {
      return "verified"
    }
    if (new Date(record.expires_at).getTime() <= Date.now()) {
      return "expired"
    }

    await this.updateCustomerEmailVerifications([{ id: record.id, verified_at: new Date() }])
    return "verified"
  }
}

export default AccountVerificationModuleService
