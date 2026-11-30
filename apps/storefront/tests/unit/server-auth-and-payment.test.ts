import test from "node:test"
import assert from "node:assert/strict"
import {
  AUTH_COOKIE_NAME,
  buildAuthCookieHeader,
  buildClearAuthCookieHeader,
  isHttpsRequest,
  isSameOriginRequest,
  parseAuthTokenFromCookieHeader,
} from "../../src/lib/server-auth"
import { describePaymentProvider, getStripePublishableKey } from "../../src/modules/payment/api"

test("auth cookie helpers set HttpOnly, SameSite, and Partitioned flags cleanly", () => {
  const localCookie = buildAuthCookieHeader("jwt.token.value", false)
  assert.match(localCookie, new RegExp(`^${AUTH_COOKIE_NAME}=`))
  assert.match(localCookie, /HttpOnly/)
  assert.match(localCookie, /SameSite=Lax/)
  assert.doesNotMatch(localCookie, /Secure/)

  const httpsCookie = buildAuthCookieHeader("jwt.token.value", true)
  assert.match(httpsCookie, /HttpOnly/)
  assert.match(httpsCookie, /SameSite=None; Secure; Partitioned/)

  const cleared = buildClearAuthCookieHeader(true)
  assert.match(cleared, /Max-Age=0/)
  assert.match(cleared, /HttpOnly/)
})

test("parseAuthTokenFromCookieHeader extracts and decodes auth token safely", () => {
  const cookieHeader = `other=abc; ${AUTH_COOKIE_NAME}=header.payload%2Bsig; foo=bar`
  assert.equal(parseAuthTokenFromCookieHeader(cookieHeader), "header.payload+sig")
  assert.equal(parseAuthTokenFromCookieHeader("other=abc"), null)
  assert.equal(parseAuthTokenFromCookieHeader(null), null)
})

test("isHttpsRequest respects x-forwarded-proto and URL scheme", () => {
  const proxiedReq = new Request("http://localhost:3000/api/auth/session", {
    headers: { "x-forwarded-proto": "https" },
  })
  assert.equal(isHttpsRequest(proxiedReq), true)

  const localReq = new Request("http://localhost:3000/api/auth/session")
  assert.equal(isHttpsRequest(localReq), false)
})

test("isSameOriginRequest blocks cross-site origin/sec-fetch-site mutations", () => {
  const sameOriginReq = new Request("http://localhost:3000/api/auth/session", {
    method: "POST",
    headers: {
      host: "localhost:3000",
      origin: "http://localhost:3000",
      "sec-fetch-site": "same-origin",
    },
  })
  assert.equal(isSameOriginRequest(sameOriginReq), true)

  const crossOriginReq = new Request("http://localhost:3000/api/auth/session", {
    method: "POST",
    headers: {
      host: "localhost:3000",
      origin: "https://evil.example.com",
      "sec-fetch-site": "cross-site",
    },
  })
  assert.equal(isSameOriginRequest(crossOriginReq), false)
})

test("getStripePublishableKey reads NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY consistently", () => {
  assert.equal(
    getStripePublishableKey({ NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: " pk_test_123 " }),
    "pk_test_123"
  )
  assert.equal(getStripePublishableKey({ NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: "   " }), undefined)
  assert.equal(describePaymentProvider("pp_stripe_stripe").isStripe, true)
})
