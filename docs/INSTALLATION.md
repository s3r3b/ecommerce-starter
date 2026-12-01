# Instalacja i konfiguracja środowiska

## 1. Wymagania systemowe

- **Node.js** `>= 22.0.0`
- **pnpm** `9.15.0` (`corepack enable && corepack prepare pnpm@9.15.0 --activate`)
- **PostgreSQL** `16.x` (lokalnie lub przez Docker)
- **Redis** `7.x` (w Docker Compose automatyczny z wymuszonym hasłem `REDIS_PASSWORD`; w trybie lokalnym opcjonalny, gdy `REDIS_URL` jest puste)
- **Docker** i **Docker Compose v2** (zalecane do pełnego uruchomienia stosu)

## 2. Uruchomienie lokalne z Docker Compose (dev override)

1. Wygeneruj izolowane sekrety i unikalną bazę dla instancji:
   ```bash
   bash infrastructure/scripts/init-client.sh "Sklep Testowy" "sklep-testowy" "http://localhost:3000"
   ```
   Skrypt ustawia oddzielne `JWT_SECRET`, `COOKIE_SECRET`, `POSTGRES_PASSWORD`, `REDIS_PASSWORD`, `MEDUSA_ADMIN_PASSWORD` oraz `COMPOSE_PROJECT_NAME`.
2. Uruchom stos lokalny (z portami PostgreSQL i Redis bindowanymi wyłącznie na `127.0.0.1`):
   ```bash
   docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d --build
   ```
3. Wykonaj seed demonstracyjny oraz utwórz konto administratora:
   ```bash
   docker compose exec backend npx medusa exec ./src/scripts/seed.ts
   docker compose exec backend pnpm create-admin
   ```
   *(Kontener backendu wykonuje migracje `medusa db:migrate` automatycznie podczas startu jako użytkownik non-root `medusa`.)*
4. Pobierz wygenerowany token `Publishable API Key` z logów seeda (lub z Medusa Admin → Settings → Publishable API Keys), wpisz go do `.env` jako `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY` i przebuduj `storefront`:
   ```bash
   docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d --build storefront
   ```

## 3. Uruchomienie produkcyjne z Docker Compose

Na serwerze produkcyjnym używaj wyłącznie `docker-compose.yml` (bez `docker-compose.dev.yml`):
- PostgreSQL i Redis **nie publikują portów** na interfejsach hosta i komunikują się wyłącznie w prywatnej sieci kontenerowej.
- Wymagane jest ustawienie silnych haseł (`POSTGRES_PASSWORD`, `REDIS_PASSWORD`), rozdzielnych sekretów (`JWT_SECRET`, `COOKIE_SECRET`) oraz konfiguracji SendGrid (`NOTIFICATION_PROVIDER=sendgrid`, `SENDGRID_API_KEY`, `SENDGRID_FROM` i wszystkich zmiennych `SENDGRID_TEMPLATE_*`).

## 4. Uruchomienie lokalne bez Dockera (Node.js + lokalny PostgreSQL)

1. Upewnij się, że lokalna usługa PostgreSQL działa i utwórz bazę z `.env`.
2. Zainstaluj zależności z lockfile oraz zsynchronizuj zmienne:
   ```bash
   pnpm install --frozen-lockfile
   pnpm setup
   ```
3. Wykonaj migracje, seed i utwórz użytkownika administratora:
   ```bash
   pnpm --filter @ecommerce-starter/backend db:migrate
   pnpm seed
   pnpm --filter @ecommerce-starter/backend create-admin
   ```
4. Wpisz `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY` do `apps/storefront/.env.local` i uruchom serwery:
   ```bash
   pnpm dev:all
   ```

## 5. Adapter podglądu root `/app` vs monorepo `apps/storefront`

Katalog główny `/app` pełni rolę lekkiego adaptera dla środowisk uruchamiających `next dev` w katalogu głównym i wyłącznie re-eksportuje strony oraz trasy API z `apps/storefront/src/app`. Produkcja i Docker Compose budują bezpośrednio `apps/storefront` oraz `apps/backend`.
