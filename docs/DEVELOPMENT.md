# Praca deweloperska i testowanie

## Polecenia monorepo

```bash
# Instalacja wszystkich zależności zgodnie z lockfile
pnpm install --frozen-lockfile

# Synchronizacja plików środowiskowych
pnpm setup

# Uruchomienie Docker dev (PostgreSQL i Redis bindowane tylko do 127.0.0.1)
docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d --build

# Sprawdzenie typów oraz lint
pnpm typecheck
pnpm --filter @ecommerce-starter/backend typecheck
pnpm lint

# Budowanie produkcyjne
pnpm build:backend
pnpm build:storefront
```

## Uruchamianie testów

### Testy jednostkowe (bez wymaganego PostgreSQL i Redis)
```bash
pnpm test
```

### Testy struktury i kontraktów backendu
```bash
pnpm test:backend
```

### Testy End-to-End (Playwright)
Wymagają działającego PostgreSQL, zseedowanego backendu Medusa (`localhost:9000`) i storefrontu (`localhost:3000`). Ustaw `MEDUSA_ADMIN_EMAIL` i `MEDUSA_ADMIN_PASSWORD`, aby zweryfikować zamówienie także w Admin API:
```bash
pnpm test:e2e
```

## Potok CI (GitHub Actions)

Workflow `.github/workflows/ci.yml` przy każdym pushu i pull requeście uruchamia:
1. `pnpm install --frozen-lockfile`
2. Typecheck storefrontu i backendu oraz ESLint
3. Testy jednostkowe i backendowe oraz buildy Next.js + Medusa v2
4. Smoke-test migracji i seeda na kontenerach PostgreSQL 16 + Redis 7
