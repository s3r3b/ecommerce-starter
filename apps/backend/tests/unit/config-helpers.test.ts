import test from "node:test"
import assert from "node:assert/strict"
import {
  getBackendHttpConfig,
  getNotificationConfig,
  getPolishTaxConfig,
  getRedisConfig,
  getStripeProviderOptions,
  normalizeCorsOrigins,
} from "../../src/lib/config-helpers"
import {
  buildCustomerWelcomeEmail,
  buildOrderConfirmationEmail,
  buildOrderStatusUpdateEmail,
  buildPasswordResetEmail,
  buildShipmentNotificationEmail,
} from "../../src/emails/templates"

test("normalizeCorsOrigins strips wildcards and deduplicates origins", () => {
  const result = normalizeCorsOrigins("http://localhost:3000, *, http://localhost:3000, https://shop.pl", [
    "http://localhost:3000",
  ])
  assert.equal(result, "http://localhost:3000,https://shop.pl")
})

test("getBackendHttpConfig throws in production when JWT_SECRET or COOKIE_SECRET is missing", () => {
  assert.throws(
    () =>
      getBackendHttpConfig({
        NODE_ENV: "production",
        JWT_SECRET: "CHANGE_ME_GENERATE_64_CHAR_RANDOM_SECRET",
        COOKIE_SECRET: "valid_cookie_secret_value_1234567890",
      } as NodeJS.ProcessEnv),
    /JWT_SECRET/
  )
})

test("getRedisConfig enables all Redis modules from REDIS_URL with per-service overrides", () => {
  const disabled = getRedisConfig({ NODE_ENV: "development" } as NodeJS.ProcessEnv)
  assert.equal(disabled.enabled, false)

  const enabled = getRedisConfig({
    NODE_ENV: "production",
    REDIS_URL: "redis://redis:6379",
    CACHE_REDIS_URL: "redis://redis:6379/1",
  } as NodeJS.ProcessEnv)
  assert.equal(enabled.enabled, true)
  assert.equal(enabled.sessionRedisUrl, "redis://redis:6379")
  assert.equal(enabled.eventsRedisUrl, "redis://redis:6379")
  assert.equal(enabled.cacheRedisUrl, "redis://redis:6379/1")
})

test("getNotificationConfig defaults to local provider in dev and requires SendGrid credentials when selected", () => {
  assert.equal(
    getNotificationConfig({ NODE_ENV: "development" } as NodeJS.ProcessEnv).mode,
    "local"
  )
  assert.throws(
    () =>
      getNotificationConfig({
        NODE_ENV: "production",
        NOTIFICATION_PROVIDER: "sendgrid",
      } as NodeJS.ProcessEnv),
    /SENDGRID_API_KEY/
  )
  const sg = getNotificationConfig({
    NODE_ENV: "production",
    SENDGRID_API_KEY: "SG.test",
    SENDGRID_FROM: "no-reply@example.com",
  } as NodeJS.ProcessEnv)
  assert.equal(sg.mode, "sendgrid")
})

test("getStripeProviderOptions rejects sk_live_ keys in development", () => {
  assert.throws(
    () =>
      getStripeProviderOptions({
        NODE_ENV: "development",
        STRIPE_API_KEY: "sk_live_123456789",
      } as NodeJS.ProcessEnv),
    /Refusing live Stripe key/
  )
})

test("getStripeProviderOptions returns null when key is unset", () => {
  assert.equal(getStripeProviderOptions({ NODE_ENV: "development" } as NodeJS.ProcessEnv), null)
})

test("getPolishTaxConfig parses explicit VAT rate and tax-inclusive flag", () => {
  const tax = getPolishTaxConfig({
    NODE_ENV: "development",
    MEDUSA_TAX_RATE_PL: "8",
    MEDUSA_TAX_INCLUSIVE: "false",
  } as NodeJS.ProcessEnv)
  assert.deepEqual(tax, {
    countryCode: "pl",
    defaultRate: 8,
    isTaxInclusive: false,
  })
})

test("transactional email templates render neutral TEST STORE HTML and escape XSS input", () => {
  const orderMail = buildOrderConfirmationEmail({
    orderId: "order_123",
    displayId: 42,
    totalFormatted: "149.00 PLN",
  })
  assert.match(orderMail.subject, /TEST STORE.*#42/)
  assert.match(orderMail.html, /149\.00 PLN/)

  const statusMail = buildOrderStatusUpdateEmail({
    orderId: "order_123",
    displayId: 42,
    statusLabel: "Zrealizowane",
  })
  assert.match(statusMail.html, /Zrealizowane/)

  const shipmentMail = buildShipmentNotificationEmail({
    fulfillmentId: "ful_1",
    trackingNumbers: ["PL12345"],
  })
  assert.match(shipmentMail.html, /PL12345/)

  const welcomeMail = buildCustomerWelcomeEmail({
    email: "jan@example.com",
    firstName: "<script>alert(1)</script>",
  })
  assert.doesNotMatch(welcomeMail.html, /<script>alert/)
  assert.match(welcomeMail.html, /&lt;script&gt;/)

  const resetMail = buildPasswordResetEmail({
    email: "jan@example.com",
    resetToken: "tok_abc",
  })
  assert.match(resetMail.html, /reset_token=tok_abc/)
})
