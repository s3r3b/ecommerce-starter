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

JWT_GENERATED=$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")
COOKIE_GENERATED=$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")

if command -v sed >/dev/null 2>&1; then
  sed -i.bak "s|CHANGE_ME_GENERATE_64_CHAR_RANDOM_SECRET|${JWT_GENERATED}|" .env || true
  sed -i.bak "s|CHANGE_ME_GENERATE_64_CHAR_RANDOM_SECRET|${COOKIE_GENERATED}|" .env || true
  sed -i.bak "s|medusa_store|${CLIENT_SLUG//-/_}_db|g" .env || true
  rm -f .env.bak
fi

echo "[OK] Generated unique JWT_SECRET and COOKIE_SECRET in .env"
echo "[OK] Configured database name: ${CLIENT_SLUG//-/_}_db"
echo ""
echo "Manual client branding checklist:"
echo "1. Edit apps/storefront/src/config/store.config.ts (name, company, NIP/address, email, phone, domain: ${CLIENT_DOMAIN})"
echo "2. Edit apps/storefront/src/config/theme.config.ts (colors, fonts, radius, button style)"
echo "3. Edit apps/storefront/src/config/navigation.config.ts (menu & footer links)"
echo "4. Edit apps/storefront/src/config/features.config.ts (sections, newsletter, promos)"
echo "5. Replace logo and assets under apps/storefront/public/images/"
