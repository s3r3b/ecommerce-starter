import assert from "node:assert/strict"
import test from "node:test"
import { POST } from "../../src/app/api/auth/session/route"

test("login completes an orphaned profile but requires email verification", async () => {
  const originalFetch = globalThis.fetch
  const originalBackendUrl = process.env.MEDUSA_BACKEND_URL
  const originalPublishableKey = process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY
  const calls: Array<{ url: URL; init?: RequestInit }> = []

  process.env.MEDUSA_BACKEND_URL = "http://medusa.test"
  process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY = "pk_test_storefront"
  globalThis.fetch = async (input, init) => {
    const url = new URL(input instanceof Request ? input.url : input.toString())
    calls.push({ url, init })

    if (url.pathname === "/auth/customer/emailpass") {
      return Response.json({ token: "customer-token" })
    }

    if (url.pathname === "/store/customers/me") {
      return Response.json({ message: "Unauthorized" }, { status: 401 })
    }

    if (url.pathname === "/store/customers" && init?.method === "POST") {
      return Response.json({
        customer: { id: "cus_recovered", email: "customer@example.com" },
      })
    }
    if (url.pathname === "/store/account-verification" && init?.method === "GET") {
      return Response.json({ verified: false })
    }
    if (url.pathname === "/store/account-verification" && init?.method === "POST") {
      return Response.json({ sent: true, verified: false })
    }

    return Response.json({ message: "Unexpected request" }, { status: 500 })
  }

  try {
    const request = new Request("http://localhost:3000/api/auth/session", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        host: "localhost:3000",
        origin: "http://localhost:3000",
      },
      body: JSON.stringify({
        action: "login",
        email: "customer@example.com",
        password: "correct-password",
      }),
    })

    const response = await POST(request)
    const body = await response.json()

    assert.equal(response.status, 403)
    assert.equal(body.verificationRequired, true)
    assert.match(body.message, /Potwierdź adres e-mail/)
    assert.equal(response.headers.get("set-cookie"), null)
    assert.deepEqual(
      calls.map(({ url }) => url.pathname),
      [
        "/auth/customer/emailpass",
        "/store/customers/me",
        "/store/customers",
        "/store/account-verification",
        "/store/account-verification",
      ]
    )

    const createCall = calls[2]
    assert.equal(createCall.init?.method, "POST")
    assert.equal(new Headers(createCall.init?.headers).get("authorization"), "Bearer customer-token")
    assert.equal(
      new Headers(createCall.init?.headers).get("x-publishable-api-key"),
      "pk_test_storefront"
    )
    assert.deepEqual(JSON.parse(String(createCall.init?.body)), {
      email: "customer@example.com",
    })
    const sendCall = calls[4]
    assert.equal(sendCall.init?.method, "POST")
    assert.equal(new Headers(sendCall.init?.headers).get("authorization"), "Bearer customer-token")
    assert.equal(
      new Headers(sendCall.init?.headers).get("x-publishable-api-key"),
      "pk_test_storefront"
    )
  } finally {
    globalThis.fetch = originalFetch
    if (originalBackendUrl === undefined) {
      delete process.env.MEDUSA_BACKEND_URL
    } else {
      process.env.MEDUSA_BACKEND_URL = originalBackendUrl
    }
    if (originalPublishableKey === undefined) {
      delete process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY
    } else {
      process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY = originalPublishableKey
    }
  }
})
