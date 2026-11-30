#!/usr/bin/env bash
set -euo pipefail

echo "=== ECOMMERCE-STARTER: Environment Setup ==="

if [ ! -f ".env" ]; then
  cp .env.example .env
  echo "[OK] Created root .env from .env.example"
else
  echo "[SKIP] Root .env already exists"
fi

if [ -d "apps/backend" ] && [ ! -f "apps/backend/.env" ]; then
  cp .env apps/backend/.env
  echo "[OK] Synced apps/backend/.env"
fi

if [ -d "apps/storefront" ] && [ ! -f "apps/storefront/.env.local" ]; then
  cp .env apps/storefront/.env.local
  echo "[OK] Synced apps/storefront/.env.local"
fi

echo ""
echo "Next steps:"
echo "1. Review .env and set strong POSTGRES_PASSWORD, JWT_SECRET, COOKIE_SECRET, and Stripe test keys."
echo "2. Start PostgreSQL (e.g. 'docker compose up -d postgres')."
echo "3. Run migrations and seed: 'pnpm --filter @ecommerce-starter/backend db:migrate && pnpm seed'"
echo "4. Create admin user: 'pnpm --filter @ecommerce-starter/backend create-admin'"
echo "5. Copy the Publishable API Key from Medusa Admin or seed output into NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY."
echo "6. Start development servers: 'pnpm dev:all'"
