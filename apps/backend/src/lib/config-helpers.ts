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
  templates?: {
    orderConfirmation: string
    orderStatus: string
    shipment: string
    customerWelcome: string
    passwordReset: string
    newsletter: string
  }
}

const EPHEMERAL_DEV_JWT = crypto.randomBytes(32).toString("hex")
const EPHEMERAL_DEV_COOKIE = crypto.randomBytes(32).toString("hex")

const WEAK_PLACEHOLDER_PATTERNS = [
  "CHANGE_ME",
  "medusa_dev_password",
  "medusa_dev_redis_password",
]

function containsWeakSecret(value: string | undefined): boolean {
  if (!value) return true
  const trimmed = value.trim()
  if (!trimmed) return true
  return WEAK_PLACEHOLDER_PATTERNS.some((pattern) => trimmed.includes(pattern))
}

function hasRedisPassword(url: string): boolean {
  try {
    const parsed = new URL(url)
    return Boolean(parsed.password && !containsWeakSecret(parsed.password))
  } catch {
    return false
  }
}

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
 * Validates database and Redis credentials in production so the backend refuses to start
 * with placeholder passwords, default dev passwords, or unauthenticated Redis.
 */
export function assertProductionDatabaseAndRedisSecurity(env: NodeJS.ProcessEnv): void {
  if (env.NODE_ENV !== "production") {
    return
  }

  const databaseUrl = env.DATABASE_URL?.trim()
  if (!databaseUrl || containsWeakSecret(databaseUrl)) {
    throw new Error(
      "DATABASE_URL must be set with a strong non-default password in production."
    )
  }

  const pgPassword = env.POSTGRES_PASSWORD?.trim()
  if (pgPassword !== undefined && containsWeakSecret(pgPassword)) {
    throw new Error(
      "POSTGRES_PASSWORD must not use CHANGE_ME or default development passwords in production."
    )
  }

  const redisConfig = getRedisConfig(env)
  if (redisConfig.enabled) {
    const redisUrls = [
      redisConfig.sessionRedisUrl,
      redisConfig.eventsRedisUrl,
      redisConfig.workflowRedisUrl,
      redisConfig.cacheRedisUrl,
      redisConfig.lockingRedisUrl,
    ].filter((u): u is string => Boolean(u))

    for (const url of redisUrls) {
      if (!hasRedisPassword(url)) {
        throw new Error(
          "Redis URLs in production must include a strong password (configure REDIS_PASSWORD and redis://:<password>@host:6379)."
        )
      }
    }
  }
}

/**
 * Resolves HTTP security and CORS configuration for Medusa v2.
 * In production, requires explicit, distinct JWT_SECRET and COOKIE_SECRET.
 */
export function getBackendHttpConfig(env: NodeJS.ProcessEnv): BackendHttpConfig {
  const isProduction = env.NODE_ENV === "production"

  const jwtSecret = env.JWT_SECRET?.trim()
  const cookieSecret = env.COOKIE_SECRET?.trim()

  if (isProduction && (!jwtSecret || containsWeakSecret(jwtSecret) || jwtSecret.length < 32)) {
    throw new Error("JWT_SECRET must be set to a strong secret (>= 32 chars) in production.")
  }
  if (isProduction && (!cookieSecret || containsWeakSecret(cookieSecret) || cookieSecret.length < 32)) {
    throw new Error("COOKIE_SECRET must be set to a strong secret (>= 32 chars) in production.")
  }
  if (isProduction && jwtSecret === cookieSecret) {
    throw new Error("JWT_SECRET and COOKIE_SECRET must be distinct values in production.")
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
 * In production, forbids @medusajs/medusa/notification-local (which only logs)
 * and requires SendGrid credentials plus real SENDGRID_TEMPLATE_* IDs.
 */
export function getNotificationConfig(env: NodeJS.ProcessEnv): NotificationProviderConfig {
  const isProduction = env.NODE_ENV === "production"
  const requested = env.NOTIFICATION_PROVIDER?.trim().toLowerCase()
  const apiKey = env.SENDGRID_API_KEY?.trim()
  const from = env.SENDGRID_FROM?.trim()

  if (isProduction && requested === "local") {
    throw new Error(
      "NOTIFICATION_PROVIDER=local is not allowed in production. Configure SendGrid with real credentials and template IDs."
    )
  }

  const shouldUseSendGrid =
    isProduction || requested === "sendgrid" || (Boolean(apiKey) && Boolean(from) && requested !== "local")

  if (shouldUseSendGrid) {
    if (!apiKey || containsWeakSecret(apiKey) || !from || containsWeakSecret(from)) {
      throw new Error(
        "SENDGRID_API_KEY and SENDGRID_FROM are required when SendGrid notifications are enabled."
      )
    }

    const templates = {
      orderConfirmation: env.SENDGRID_TEMPLATE_ORDER_CONFIRMATION?.trim() || "",
      orderStatus: env.SENDGRID_TEMPLATE_ORDER_STATUS?.trim() || "",
      shipment: env.SENDGRID_TEMPLATE_SHIPMENT?.trim() || "",
      customerWelcome: env.SENDGRID_TEMPLATE_CUSTOMER_WELCOME?.trim() || "",
      passwordReset: env.SENDGRID_TEMPLATE_PASSWORD_RESET?.trim() || "",
      newsletter: env.SENDGRID_TEMPLATE_NEWSLETTER?.trim() || "",
    }

    if (isProduction) {
      const missingTemplates = Object.entries(templates)
        .filter(([, value]) => !value || containsWeakSecret(value))
        .map(([key]) => key)
      if (missingTemplates.length > 0) {
        throw new Error(
          `Missing production SendGrid template IDs (${missingTemplates.join(", ")}). Set all SENDGRID_TEMPLATE_* env variables.`
        )
      }
    }

    return {
      mode: "sendgrid",
      apiKey,
      from,
      templates,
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
