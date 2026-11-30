import test from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import path from "node:path"

const BACKEND_ROOT = path.resolve(process.cwd(), "apps/backend")

test("backend package.json declares Medusa v2 core packages without hardcoded admin passwords", () => {
  const pkgPath = path.join(BACKEND_ROOT, "package.json")
  const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"))
  assert.ok(pkg.dependencies["@medusajs/medusa"])
  assert.ok(pkg.dependencies["@medusajs/framework"])
  assert.equal(pkg.scripts.seed, "medusa exec ./src/scripts/seed.ts")
  assert.equal(pkg.scripts["db:migrate"], "medusa db:migrate")
  assert.doesNotMatch(pkg.scripts["create-admin"], /admin123456/)
})

test("medusa-config.ts registers Redis, Notification, Payment, and Fulfillment modules without hardcoded secrets", () => {
  const configSource = fs.readFileSync(path.join(BACKEND_ROOT, "medusa-config.ts"), "utf8")
  assert.match(configSource, /@medusajs\/medusa\/event-bus-redis/)
  assert.match(configSource, /@medusajs\/medusa\/workflow-engine-redis/)
  assert.match(configSource, /@medusajs\/medusa\/caching-redis/)
  assert.match(configSource, /@medusajs\/medusa\/locking-redis/)
  assert.match(configSource, /@medusajs\/medusa\/notification/)
  assert.match(configSource, /@medusajs\/medusa\/notification-local/)
  assert.match(configSource, /@medusajs\/medusa\/notification-sendgrid/)
  assert.match(configSource, /@medusajs\/medusa\/payment-stripe/)
  assert.match(configSource, /@medusajs\/medusa\/fulfillment-manual/)
  assert.doesNotMatch(configSource, /sk_test_|sk_live_|whsec_|SG\./)
})

test("transactional email subscribers cover order, status, shipment, customer, and password reset events", () => {
  const subscribersDir = path.join(BACKEND_ROOT, "src/subscribers")
  const files = fs.readdirSync(subscribersDir)
  assert.ok(files.includes("order-placed.ts"))
  assert.ok(files.includes("order-status-updated.ts"))
  assert.ok(files.includes("shipment-created.ts"))
  assert.ok(files.includes("customer-created.ts"))
  assert.ok(files.includes("password-reset.ts"))
})

test("seed.ts seeds Poland region, PLN currency, categories, collections, products, and promo code", () => {
  const seedSource = fs.readFileSync(path.join(BACKEND_ROOT, "src/scripts/seed.ts"), "utf8")
  assert.match(seedSource, /currency_code:\s*"pln"/)
  assert.match(seedSource, /countries:\s*\["pl"\]/)
  assert.match(seedSource, /TEST CATEGORY 1/)
  assert.match(seedSource, /TEST CATEGORY 3/)
  assert.match(seedSource, /TEST COLLECTION 1/)
  assert.match(seedSource, /TEST COLLECTION 2/)
  assert.match(seedSource, /TEST PRODUCT 1/)
  assert.match(seedSource, /TEST10/)
})
