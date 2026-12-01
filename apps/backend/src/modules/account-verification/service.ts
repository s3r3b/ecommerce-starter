import crypto from "node:crypto"
import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, MedusaService } from "@medusajs/framework/utils"
import VerificationIpRateLimit from "./models/ip-rate-limit"
import CustomerEmailVerification from "./models/verification"
import { getAccountRetryAfterSeconds, getIpRateLimitDecision } from "./rate-limit"
import { verifyEmailToken } from "./token"

const VERIFICATION_TTL_MS = 24 * 60 * 60 * 1000
const IP_RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000
const IP_RATE_LIMIT_RETENTION_MS = 24 * IP_RATE_LIMIT_WINDOW_MS

export type VerificationStatus = "verified" | "pending" | "invalid" | "expired"

export class AccountVerificationModuleService extends MedusaService({
  CustomerEmailVerification,
  VerificationIpRateLimit,
}) {
  async getStatus(customerId: string): Promise<{ verified: boolean }> {
    const records = await this.listCustomerEmailVerifications({ customer_id: customerId })
    return { verified: Boolean(records[0]?.verified_at) }
  }

  async issue(
    customerId: string,
    email: string,
    scope: MedusaContainer,
    clientIp: string
  ): Promise<
    | { verified: true }
    | { verified: false; token: string }
    | { verified: false; retryAfterSeconds: number }
  > {
    const now = new Date()
    const token = crypto.randomBytes(32).toString("base64url")
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex")
    const secret = process.env.COOKIE_SECRET || process.env.JWT_SECRET
    if (!secret) {
      throw new Error("COOKIE_SECRET or JWT_SECRET is required for verification rate limiting.")
    }
    const ipHash = crypto.createHmac("sha256", secret).update(clientIp).digest("hex")
    const connection = scope.resolve(ContainerRegistrationKeys.PG_CONNECTION)

    return connection.transaction(async (transaction) => {
      await transaction("customer").select("id").where({ id: customerId }).forUpdate().first()

      const existing = await transaction("customer_email_verification")
        .where({ customer_id: customerId })
        .whereNull("deleted_at")
        .forUpdate()
        .first()

      if (existing?.verified_at) {
        return { verified: true as const }
      }

      if (existing?.last_sent_at) {
        const retryAfterSeconds = getAccountRetryAfterSeconds(
          new Date(existing.last_sent_at),
          now
        )
        if (retryAfterSeconds !== null) {
          return {
            verified: false as const,
            retryAfterSeconds,
          }
        }
      }

      await transaction("customer_email_verification_ip_rate_limit")
        .insert({
          id: `cvirl_${crypto.randomBytes(16).toString("hex")}`,
          ip_hash: ipHash,
          window_started_at: now,
          request_count: 0,
        })
        .onConflict("ip_hash")
        .ignore()

      const ipRecord = await transaction("customer_email_verification_ip_rate_limit")
        .where({ ip_hash: ipHash })
        .forUpdate()
        .first()
      const windowStartedAt = new Date(ipRecord.window_started_at)
      const rateLimit = getIpRateLimitDecision(ipRecord.request_count, windowStartedAt, now)

      if (!rateLimit.allowed) {
        return { verified: false as const, retryAfterSeconds: rateLimit.retryAfterSeconds }
      }

      await transaction("customer_email_verification_ip_rate_limit")
        .where({ ip_hash: ipHash })
        .update({
          window_started_at: rateLimit.windowStartedAt,
          request_count: rateLimit.requestCount,
          updated_at: now,
        })

      await transaction("customer_email_verification_ip_rate_limit")
        .where("window_started_at", "<", new Date(now.getTime() - IP_RATE_LIMIT_RETENTION_MS))
        .delete()

      const values = {
        email: email.trim().toLowerCase(),
        token_hash: tokenHash,
        expires_at: new Date(now.getTime() + VERIFICATION_TTL_MS),
        verified_at: null,
        last_sent_at: now,
        updated_at: now,
      }

      if (existing) {
        await transaction("customer_email_verification")
          .where({ id: existing.id })
          .update(values)
      } else {
        await transaction("customer_email_verification").insert({
          id: `cev_${crypto.randomBytes(16).toString("hex")}`,
          customer_id: customerId,
          ...values,
        })
      }

      return { verified: false as const, token }
    })
  }

  async verify(token: string, scope: MedusaContainer): Promise<VerificationStatus> {
    const connection = scope.resolve(ContainerRegistrationKeys.PG_CONNECTION)
    return verifyEmailToken(token, {
      consume: async (tokenHash, now) => {
        const consumed = await connection("customer_email_verification")
          .where({ token_hash: tokenHash })
          .whereNull("deleted_at")
          .whereNull("verified_at")
          .where("expires_at", ">", now)
          .update({ token_hash: null, verified_at: now, updated_at: now })
          .returning("id")
        return consumed.length > 0
      },
      isExpired: async (tokenHash, now) => {
        const expired = await connection("customer_email_verification")
          .where({ token_hash: tokenHash })
          .whereNull("deleted_at")
          .where("expires_at", "<=", now)
          .first()
        return Boolean(expired)
      },
    })
  }
}

export default AccountVerificationModuleService
