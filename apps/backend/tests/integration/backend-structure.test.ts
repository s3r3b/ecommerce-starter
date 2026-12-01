import test from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const TEST_DIR = path.dirname(fileURLToPath(import.meta.url))
const BACKEND_ROOT = path.resolve(TEST_DIR, "../..")
const REPO_ROOT = path.resolve(BACKEND_ROOT, "../..")

test("backend package.json declares Medusa v2 core packages without hardcoded admin passwords", () => {
  const pkgPath = path.join(BACKEND_ROOT, "package.json")
  const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"))
  assert.ok(pkg.dependencies["@medusajs/medusa"])
  assert.ok(pkg.dependencies["@medusajs/framework"])
  assert.equal(pkg.scripts.seed, "medusa exec ./src/scripts/seed.ts")
  assert.equal(pkg.scripts["db:migrate"], "medusa db:migrate")
  assert.doesNotMatch(pkg.scripts["create-admin"], /admin123456/)
})

test("medusa-config.ts registers Redis, Notification, Newsletter, Payment, and Fulfillment modules with production guards", () => {
  const configSource = fs.readFileSync(path.join(BACKEND_ROOT, "medusa-config.ts"), "utf8")
  assert.match(configSource, /assertProductionDatabaseAndRedisSecurity/)
  assert.match(configSource, /@medusajs\/medusa\/event-bus-redis/)
  assert.match(configSource, /@medusajs\/medusa\/workflow-engine-redis/)
  assert.match(configSource, /@medusajs\/medusa\/caching-redis/)
  assert.match(configSource, /@medusajs\/medusa\/locking-redis/)
  assert.match(configSource, /@medusajs\/medusa\/notification/)
  assert.match(configSource, /@medusajs\/medusa\/notification-local/)
  assert.match(configSource, /@medusajs\/medusa\/notification-sendgrid/)
  assert.match(configSource, /\.\/src\/modules\/newsletter/)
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

test("newsletter module provides PostgreSQL model, migration, service, and unsubscribe API route", () => {
  assert.ok(fs.existsSync(path.join(BACKEND_ROOT, "src/modules/newsletter/models/subscription.ts")))
  assert.ok(fs.existsSync(path.join(BACKEND_ROOT, "src/modules/newsletter/service.ts")))
  assert.ok(
    fs.existsSync(
      path.join(
        BACKEND_ROOT,
        "src/modules/newsletter/migrations/Migration202612010001_create_newsletter_subscription.ts"
      )
    )
  )
  assert.ok(fs.existsSync(path.join(BACKEND_ROOT, "src/api/store/newsletter/unsubscribe/route.ts")))
})

test("seed.ts seeds Poland region, PLN currency, VAT PricePreferences, tax rate updates, products, and promo code", () => {
  const seedSource = fs.readFileSync(path.join(BACKEND_ROOT, "src/scripts/seed.ts"), "utf8")
  assert.match(seedSource, /currency_code:\s*"pln"/)
  assert.match(seedSource, /countries:\s*\["pl"\]/)
  assert.match(seedSource, /createPricePreferencesWorkflow/)
  assert.match(seedSource, /updatePricePreferencesWorkflow/)
  assert.match(seedSource, /updateTaxRatesWorkflow/)
  assert.match(seedSource, /TEST CATEGORY 1/)
  assert.match(seedSource, /TEST COLLECTION 1/)
  assert.match(seedSource, /TEST PRODUCT 1/)
  assert.match(seedSource, /TEST10/)
})

test("production Dockerfiles and compose enforce non-root runtime, isolated DB/Redis ports, and frozen-lockfile", () => {
  const composeSource = fs.readFileSync(path.join(REPO_ROOT, "docker-compose.yml"), "utf8")
  assert.doesNotMatch(composeSource, /medusa_dev_password/)
  assert.doesNotMatch(composeSource, /5432:5432/)
  assert.doesNotMatch(composeSource, /6379:6379/)
  assert.doesNotMatch(composeSource, /container_name:/)
  assert.match(composeSource, /--requirepass/)

  const backendDockerfile = fs.readFileSync(
    path.join(REPO_ROOT, "infrastructure/docker/backend.Dockerfile"),
    "utf8"
  )
  assert.match(backendDockerfile, /--frozen-lockfile/)
  assert.match(backendDockerfile, /USER medusa/)

  const initScript = fs.readFileSync(
    path.join(REPO_ROOT, "infrastructure/scripts/init-client.sh"),
    "utf8"
  )
  assert.match(initScript, /setEnvKey\(content, "JWT_SECRET", jwtSecret\)/)
  assert.match(initScript, /setEnvKey\(content, "COOKIE_SECRET", cookieSecret\)/)
})
