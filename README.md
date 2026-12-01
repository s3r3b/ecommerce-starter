# ECOMMERCE-STARTER (v1.0.0)

Uniwersalna, powtarzalna platforma startowa e-commerce oparta o **Next.js App Router** (`apps/storefront`) oraz **Medusa.js v2.23.1** + **PostgreSQL 16** + **Redis 7** (`apps/backend`), przygotowana do wielokrotnego wdrażania dla kolejnych klientów.

## Architektura monorepo

```text
ECOMMERCE-STARTER/
├── apps/
│   ├── storefront/          # Next.js 15 App Router + TypeScript + Tailwind CSS + BFF Auth Cookies + @medusajs/js-sdk
│   └── backend/             # Medusa.js v2.23.1 + PostgreSQL + Redis + Newsletter Module + SendGrid/Local + Medusa Admin
├── infrastructure/
│   ├── docker/              # Dockerfile dla backendu (non-root, .medusa/server) i storefrontu (standalone)
│   ├── nginx/               # Szablon reverse proxy Nginx
│   └── scripts/             # setup.sh, init-client.sh (unikalne sekrety), backup-db.sh
├── .github/workflows/       # Potok CI (typecheck, lint, unit/integration testy, build, PostgreSQL+Redis smoke)
├── docs/                    # Kompletna dokumentacja instalacji, konfiguracji i wdrożeń
├── app/                     # Adapter podglądu Root Next.js (re-eksportuje apps/storefront; wykluczony z Dockera)
├── docker-compose.yml       # Produkcja (brak otwartych portów Postgres/Redis, uwierzytelniony Redis)
├── docker-compose.dev.yml   # Nadpisanie lokalne (porty DB/Redis wyłącznie na 127.0.0.1)
├── pnpm-workspace.yaml
└── .env.example
```

## Szybki start (Docker Compose — tryb lokalny z dev override)

```bash
bash infrastructure/scripts/init-client.sh "Sklep Klienta" "sklep-klienta" "http://localhost:3000"
docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d --build
docker compose exec backend npx medusa exec ./src/scripts/seed.ts
docker compose exec backend pnpm create-admin
```

Następnie skopiuj wygenerowany przez seed `Publishable API Key` do `.env` jako `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY` i zrestartuj `storefront`:

```bash
docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d --build storefront
```

W produkcji uruchamiaj wyłącznie bazowy `docker-compose.yml` (`docker compose up -d --build`) bez otwierania portów PostgreSQL i Redis na zewnątrz.

- Storefront: `http://localhost:3000`
- Medusa Store/Admin API: `http://localhost:9000`
- Panel administracyjny Medusa Admin: `http://localhost:9000/app`

## Dokumentacja

- [Instalacja i wymagania](docs/INSTALLATION.md)
- [Praca deweloperska](docs/DEVELOPMENT.md)
- [Uruchomienie nowego sklepu dla klienta](docs/CLIENT-SETUP.md)
- [System konfiguracji storefrontu, Redis, E-mail, VAT i Newsletter](docs/CONFIGURATION.md)
- [Wdrożenie produkcyjne, SSL, Redis, backupy i monitoring](docs/DEPLOYMENT.md)
- [Rozwiązywanie problemów](docs/TROUBLESHOOTING.md)
- [Historia wersji (CHANGELOG)](CHANGELOG.md)
