import assert from "node:assert/strict"
import test from "node:test"
import { buildCustomerEmailVerificationEmail } from "../../src/emails/templates"
import { sendResendEmail } from "../../src/lib/resend-email"

test("verification email links to the storefront account page", () => {
  const email = buildCustomerEmailVerificationEmail(
    {
      email: "customer@example.com",
      firstName: "<Jan>",
      token: "verification-token",
    },
    {
      storeName: "Sklep",
      storeUrl: "http://localhost:3000",
      supportEmail: "support@example.com",
    }
  )

  assert.match(email.text, /\/konto\?verify_token=verification-token/)
  assert.match(email.html, /&lt;Jan&gt;/)
  assert.match(email.subject, /Potwierdź adres e-mail/)
})

test("sendResendEmail sends the configured sender and message", async () => {
  const originalFetch = globalThis.fetch
  const originalApiKey = process.env.RESEND_API_KEY
  const originalFrom = process.env.RESEND_FROM
  process.env.RESEND_API_KEY = "test-resend-key"
  process.env.RESEND_FROM = "no-reply@example.com"

  globalThis.fetch = async (input, init) => {
    assert.equal(String(input), "https://api.resend.com/emails")
    assert.equal(new Headers(init?.headers).get("authorization"), "Bearer test-resend-key")
    assert.deepEqual(JSON.parse(String(init?.body)), {
      from: "no-reply@example.com",
      to: ["customer@example.com"],
      subject: "Confirm your email",
      html: "<p>Confirm</p>",
      text: "Confirm",
    })
    return new Response(null, { status: 200 })
  }

  try {
    await sendResendEmail({
      to: "customer@example.com",
      subject: "Confirm your email",
      html: "<p>Confirm</p>",
      text: "Confirm",
    })
  } finally {
    globalThis.fetch = originalFetch
    if (originalApiKey === undefined) delete process.env.RESEND_API_KEY
    else process.env.RESEND_API_KEY = originalApiKey
    if (originalFrom === undefined) delete process.env.RESEND_FROM
    else process.env.RESEND_FROM = originalFrom
  }
})

test("sendResendEmail fails closed when sender configuration is missing", async () => {
  const originalFetch = globalThis.fetch
  const originalApiKey = process.env.RESEND_API_KEY
  const originalFrom = process.env.RESEND_FROM
  process.env.RESEND_API_KEY = "test-resend-key"
  delete process.env.RESEND_FROM
  globalThis.fetch = async () => {
    throw new Error("Resend must not be called without a configured sender")
  }

  try {
    await assert.rejects(
      sendResendEmail({
        to: "customer@example.com",
        subject: "Confirm your email",
        html: "<p>Confirm</p>",
        text: "Confirm",
      }),
      /Set RESEND_API_KEY and RESEND_FROM/
    )
  } finally {
    globalThis.fetch = originalFetch
    if (originalApiKey === undefined) delete process.env.RESEND_API_KEY
    else process.env.RESEND_API_KEY = originalApiKey
    if (originalFrom === undefined) delete process.env.RESEND_FROM
    else process.env.RESEND_FROM = originalFrom
  }
})
