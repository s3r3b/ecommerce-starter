# ECOMMERCE-STARTER (v1.0.0)

Uniwersalna, powtarzalna platforma startowa e-commerce oparta o **Next.js App Router** (`apps/storefront`) oraz **Medusa.js v2.23.1** + **PostgreSQL 16** + **Redis 7** (`apps/backend`), przygotowana do wielokrotnego wdrażania dla kolejnych klientów.

## Architektura monorepo

```text
ECOMMERCE-STARTER/
├── apps/
│   ├── storefront/          # Next.js 15 App Router + TypeScript + Tailwind CSS + BFF Auth Cookies + @medusajs/js-sdk
│   └── backend/             # Medusa.js v2.23.1 + PostgreSQL + Redis + Notifications + Stripe + Medusa Admin
├── infrastructure/
│   ├── docker/              # Dockerfile dla backendu (.medusa/server) i storefrontu (standalone)
│   ├── nginx/               # Szablon reverse proxy Nginx
│   └── scripts/             # setup.sh, init-client.sh, backup-db.sh
├── docs/                    # Kompletna dokumentacja instalacji, konfiguracji i wdrożeń
├── app/                     # Adapter podglądu Root Next.js (re-eksportuje apps/storefront; wykluczony z Dockera)
├── docker-compose.yml       # PostgreSQL 16 + Redis 7 + Medusa backend + Next.js storefront
├── pnpm-workspace.yaml
└── .env.example
```

## Szybki start (Docker Compose)

```bash
cp .env.example .env
# Uzupełnij POSTGRES_PASSWORD, JWT_SECRET, COOKIE_SECRET, MEDUSA_ADMIN_PASSWORD (oraz opcjonalnie Stripe i SendGrid)
docker compose up -d --build
docker compose exec backend npx medusa exec ./src/scripts/seed.ts
docker compose exec backend pnpm create-admin
```

Następnie skopiuj wygenerowany przez seed `Publishable API Key` do `.env` jako `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY` i zrestartuj `storefront`:

```bash
docker compose up -d --build storefront
```

- Storefront: `http://localhost:3000`
- Medusa Store/Admin API: `http://localhost:9000`
- Panel administracyjny Medusa Admin: `http://localhost:9000/app`
- Webhook Stripe: `POST http://localhost:9000/hooks/payment/stripe_stripe`

## Dokumentacja

- [Instalacja i wymagania](docs/INSTALLATION.md)
- [Praca deweloperska](docs/DEVELOPMENT.md)
- [Uruchomienie nowego sklepu dla klienta](docs/CLIENT-SETUP.md)
- [System konfiguracji storefrontu, Redis, E-mail i Stripe](docs/CONFIGURATION.md)
- [Wdrożenie produkcyjne, SSL, Redis, webhooki i backupy](docs/DEPLOYMENT.md)
- [Rozwiązywanie problemów](docs/TROUBLESHOOTING.md)
- [Historia wersji (CHANGELOG)](CHANGELOG.md)
