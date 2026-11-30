import crypto from "node:crypto"

export interface TaxConfig {
  countryCode: string
  defaultRate: number
  isTaxInclusive: boolean
}

export interface BackendHttpConfig {
  storeCors: string
  adminCors: string
  authCors: string
  jwtSecret: string
  cookieSecret: string
}

export interface StripeProviderOptions {
  apiKey: string
  webhookSecret?: string
  automaticPaymentMethods: boolean
}

export interface RedisInfrastructureConfig {
  enabled: boolean
  sessionRedisUrl?: string
  eventsRedisUrl?: string
  workflowRedisUrl?: string
  cacheRedisUrl?: string
  lockingRedisUrl?: string
}

export interface NotificationProviderConfig {
  mode: "sendgrid" | "local"
  apiKey?: string
  from?: string
}

const EPHEMERAL_DEV_JWT = crypto.randomBytes(32).toString("hex")
const EPHEMERAL_DEV_COOKIE = crypto.randomBytes(32).toString("hex")

/**
 * Normalizes comma-separated CORS origins and rejects unsafe wildcards.
 */
export function normalizeCorsOrigins(rawValue: string | undefined, fallback: string[]): string {
  const source = (rawValue || "")
    .split(",")
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0 && entry !== "*")

  const list = source.length > 0 ? source : fallback
  return Array.from(new Set(list)).join(",")
}

/**
 * Resolves HTTP security and CORS configuration for Medusa v2.
 * In production, requires explicit JWT_SECRET and COOKIE_SECRET.
 */
export function getBackendHttpConfig(env: NodeJS.ProcessEnv): BackendHttpConfig {
  const isProduction = env.NODE_ENV === "production"

  const jwtSecret = env.JWT_SECRET?.trim()
  const cookieSecret = env.COOKIE_SECRET?.trim()

  if (isProduction && (!jwtSecret || jwtSecret.startsWith("CHANGE_ME"))) {
    throw new Error("JWT_SECRET must be set to a strong secret in production.")
  }
  if (isProduction && (!cookieSecret || cookieSecret.startsWith("CHANGE_ME"))) {
    throw new Error("COOKIE_SECRET must be set to a strong secret in production.")
  }

  return {
    storeCors: normalizeCorsOrigins(env.STORE_CORS, ["http://localhost:3000"]),
    adminCors: normalizeCorsOrigins(env.ADMIN_CORS, ["http://localhost:9000", "http://localhost:5173"]),
    authCors: normalizeCorsOrigins(env.AUTH_CORS, ["http://localhost:3000", "http://localhost:9000"]),
    jwtSecret: jwtSecret || EPHEMERAL_DEV_JWT,
    cookieSecret: cookieSecret || EPHEMERAL_DEV_COOKIE,
  }
}

/**
 * Resolves Redis configuration for Medusa v2.23.1 session store, Event Bus,
 * Workflow Engine, Caching, and Locking. Falls back cleanly to in-memory
 * modules during lightweight local development when REDIS_URL is omitted.
 */
export function getRedisConfig(env: NodeJS.ProcessEnv): RedisInfrastructureConfig {
  const baseUrl = env.REDIS_URL?.trim() || undefined
  const eventsRedisUrl = env.EVENTS_REDIS_URL?.trim() || baseUrl
  const workflowRedisUrl = env.WORKFLOW_REDIS_URL?.trim() || baseUrl
  const cacheRedisUrl = env.CACHE_REDIS_URL?.trim() || baseUrl
  const lockingRedisUrl = env.LOCKING_REDIS_URL?.trim() || baseUrl

  const enabled = Boolean(
    baseUrl || eventsRedisUrl || workflowRedisUrl || cacheRedisUrl || lockingRedisUrl
  )

  return {
    enabled,
    sessionRedisUrl: baseUrl,
    eventsRedisUrl,
    workflowRedisUrl,
    cacheRedisUrl,
    lockingRedisUrl,
  }
}

/**
 * Resolves transactional notification provider for Medusa v2 Notification Module.
 * Uses SendGrid when SENDGRID_API_KEY & SENDGRID_FROM are configured; otherwise uses
 * @medusajs/medusa/notification-local so development works without production credentials.
 */
export function getNotificationConfig(env: NodeJS.ProcessEnv): NotificationProviderConfig {
  const requested = env.NOTIFICATION_PROVIDER?.trim().toLowerCase()
  const apiKey = env.SENDGRID_API_KEY?.trim()
  const from = env.SENDGRID_FROM?.trim()

  if (requested === "sendgrid" || (apiKey && from && requested !== "local")) {
    if (!apiKey || !from) {
      throw new Error(
        "SENDGRID_API_KEY and SENDGRID_FROM are required when NOTIFICATION_PROVIDER=sendgrid."
      )
    }
    return {
      mode: "sendgrid",
      apiKey,
      from,
    }
  }

  return {
    mode: "local",
  }
}

/**
 * Builds Stripe provider configuration only when a valid secret key is present.
 * Never ships fallback keys in source code.
 */
export function getStripeProviderOptions(env: NodeJS.ProcessEnv): StripeProviderOptions | null {
  const apiKey = env.STRIPE_API_KEY?.trim()
  if (!apiKey || apiKey.startsWith("CHANGE_ME")) {
    return null
  }

  if (env.NODE_ENV === "development" && apiKey.startsWith("sk_live_")) {
    throw new Error("Refusing live Stripe key in development mode. Use a Stripe test key (sk_test_...).")
  }

  const webhookSecret = env.STRIPE_WEBHOOK_SECRET?.trim()
  return {
    apiKey,
    ...(webhookSecret ? { webhookSecret } : {}),
    automaticPaymentMethods: true,
  }
}

/**
 * Explicit regional tax parameters for Poland.
 * Note: Regional setup in Medusa does not automatically certify legal/fiscal compliance;
 * rates and tax-inclusive pricing must be verified per client jurisdiction.
 */
export function getPolishTaxConfig(env: NodeJS.ProcessEnv): TaxConfig {
  const rawRate = Number(env.MEDUSA_TAX_RATE_PL ?? 23)
  const validRate = Number.isFinite(rawRate) && rawRate >= 0 && rawRate <= 100 ? rawRate : 23
  const isTaxInclusive = env.MEDUSA_TAX_INCLUSIVE !== "false"

  return {
    countryCode: "pl",
    defaultRate: validRate,
    isTaxInclusive,
  }
}
