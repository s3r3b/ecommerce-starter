import assert from "node:assert/strict"
import test from "node:test"
import { hashVerificationToken, verifyEmailToken } from "../../src/modules/account-verification/token"

function createRepository(expiresAt: Date) {
  const record = {
    tokenHash: hashVerificationToken("valid-token"),
    expiresAt,
    verifiedAt: null as Date | null,
  }

  return {
    record,
    repository: {
      async consume(tokenHash: string, now: Date) {
        if (
          tokenHash !== record.tokenHash ||
          record.verifiedAt ||
          record.expiresAt.getTime() <= now.getTime()
        ) {
          return false
        }
        record.tokenHash = ""
        record.verifiedAt = now
        return true
      },
      async isExpired(tokenHash: string, now: Date) {
        return (
          tokenHash === record.tokenHash && record.expiresAt.getTime() <= now.getTime()
        )
      },
    },
  }
}

test("verification atomically consumes a valid token and preserves verified status", async () => {
  const now = new Date("2026-12-01T12:00:00.000Z")
  const { record, repository } = createRepository(new Date(now.getTime() + 60_000))

  assert.equal(await verifyEmailToken("valid-token", repository, now), "verified")
  assert.equal(record.tokenHash, "")
  assert.equal(record.verifiedAt?.getTime(), now.getTime())
  assert.equal(await verifyEmailToken("valid-token", repository, now), "invalid")
  assert.ok(record.verifiedAt)
})

test("verification rejects invalid and expired tokens", async () => {
  const now = new Date("2026-12-01T12:00:00.000Z")
  const invalid = createRepository(new Date(now.getTime() + 60_000))
  const expired = createRepository(new Date(now.getTime() - 1))

  assert.equal(await verifyEmailToken("different-token", invalid.repository, now), "invalid")
  assert.equal(await verifyEmailToken("valid-token", expired.repository, now), "expired")
})

test("two simultaneous requests can consume a token only once", async () => {
  const now = new Date("2026-12-01T12:00:00.000Z")
  const { repository } = createRepository(new Date(now.getTime() + 60_000))

  const results = await Promise.all([
    verifyEmailToken("valid-token", repository, now),
    verifyEmailToken("valid-token", repository, now),
  ])

  assert.deepEqual(results.sort(), ["invalid", "verified"])
})
