import assert from "node:assert/strict"
import test from "node:test"
import {
  getAccountRetryAfterSeconds,
  getIpRateLimitDecision,
} from "../../src/modules/account-verification/rate-limit"

test("per-account resend cooldown blocks requests until the interval expires", () => {
  const sentAt = new Date("2026-12-01T12:00:00.000Z")

  assert.equal(
    getAccountRetryAfterSeconds(sentAt, new Date("2026-12-01T12:00:30.500Z")),
    30
  )
  assert.equal(
    getAccountRetryAfterSeconds(sentAt, new Date("2026-12-01T12:01:00.000Z")),
    null
  )
})

test("per-IP limit blocks excess sends and resets after the window", () => {
  const windowStartedAt = new Date("2026-12-01T12:00:00.000Z")

  assert.deepEqual(
    getIpRateLimitDecision(4, windowStartedAt, new Date("2026-12-01T12:30:00.000Z")),
    { allowed: true, windowStartedAt, requestCount: 5 }
  )
  assert.deepEqual(
    getIpRateLimitDecision(5, windowStartedAt, new Date("2026-12-01T12:30:00.000Z")),
    { allowed: false, retryAfterSeconds: 1800 }
  )
  const nextWindow = new Date("2026-12-01T13:00:00.000Z")
  assert.deepEqual(getIpRateLimitDecision(5, windowStartedAt, nextWindow), {
    allowed: true,
    windowStartedAt: nextWindow,
    requestCount: 1,
  })
})
