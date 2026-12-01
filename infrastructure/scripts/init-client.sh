#!/usr/bin/env bash
set -euo pipefail

# Bootstrap a new client project from ECOMMERCE-STARTER
# Usage: bash infrastructure/scripts/init-client.sh "Client Store Name" "client-slug" "https://client-domain.pl"

CLIENT_NAME="${1:-NEW CLIENT STORE}"
CLIENT_SLUG="${2:-new-client-store}"
CLIENT_DOMAIN="${3:-https://example.com}"

echo "=== Initializing client instance: ${CLIENT_NAME} (${CLIENT_SLUG}) ==="

if [ ! -f ".env" ]; then
  cp .env.example .env
fi

node -e '
const fs = require("fs");
const crypto = require("crypto");

const clientSlug = process.argv[1];
const clientDomain = process.argv[2];
const dbName = `${clientSlug.replace(/-/g, "_")}_db`;
const pgUser = "medusa";
const pgPort = process.env.POSTGRES_PORT || "5432";
const redisPort = process.env.REDIS_PORT || "6379";

const jwtSecret = crypto.randomBytes(32).toString("hex");
const cookieSecret = crypto.randomBytes(32).toString("hex");
const pgPassword = crypto.randomBytes(24).toString("hex");
const redisPassword = crypto.randomBytes(24).toString("hex");
const adminPassword = crypto.randomBytes(18).toString("hex");

if (jwtSecret === cookieSecret) {
  throw new Error("Generated identical secrets unexpectedly");
}

let content = fs.readFileSync(".env", "utf8");

function setEnvKey(src, key, value) {
  const regex = new RegExp(`^${key}=.*$`, "m");
  if (regex.test(src)) {
    return src.replace(regex, `${key}=${value}`);
  }
  return `${src.trimEnd()}\n${key}=${value}\n`;
}

content = setEnvKey(content, "COMPOSE_PROJECT_NAME", clientSlug);
content = setEnvKey(content, "POSTGRES_DB", dbName);
content = setEnvKey(content, "POSTGRES_PASSWORD", pgPassword);
content = setEnvKey(content, "DATABASE_URL", `postgres://${pgUser}:${pgPassword}@localhost:${pgPort}/${dbName}`);
content = setEnvKey(content, "REDIS_PASSWORD", redisPassword);
content = setEnvKey(content, "REDIS_URL", `redis://:${redisPassword}@localhost:${redisPort}`);
content = setEnvKey(content, "JWT_SECRET", jwtSecret);
content = setEnvKey(content, "COOKIE_SECRET", cookieSecret);
content = setEnvKey(content, "MEDUSA_ADMIN_PASSWORD", adminPassword);
content = setEnvKey(content, "NEXT_PUBLIC_SITE_URL", clientDomain);

fs.writeFileSync(".env", content, "utf8");
' "${CLIENT_SLUG}" "${CLIENT_DOMAIN}"

if [ -d "apps/backend" ] && [ -f "apps/backend/.env" ]; then
  cp .env apps/backend/.env
  echo "[OK] Synchronized apps/backend/.env"
fi

if [ -d "apps/storefront" ] && [ -f "apps/storefront/.env.local" ]; then
  cp .env apps/storefront/.env.local
  echo "[OK] Synchronized apps/storefront/.env.local"
fi

echo "[OK] Generated distinct JWT_SECRET, COOKIE_SECRET, POSTGRES_PASSWORD, REDIS_PASSWORD, and MEDUSA_ADMIN_PASSWORD in .env"
echo "[OK] Configured COMPOSE_PROJECT_NAME=${CLIENT_SLUG} and database name=${CLIENT_SLUG//-/_}_db"
echo ""
echo "Manual client branding checklist:"
echo "1. Edit apps/storefront/src/config/store.config.ts (name, company, NIP/address, email, phone, domain: ${CLIENT_DOMAIN})"
echo "2. Edit apps/storefront/src/config/theme.config.ts (colors, fonts, radius, button style)"
echo "3. Edit apps/storefront/src/config/navigation.config.ts (menu & footer links)"
echo "4. Edit apps/storefront/src/config/features.config.ts (sections, newsletter, promos)"
echo "5. Replace logo and assets under apps/storefront/public/images/"
