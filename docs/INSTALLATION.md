# Instalacja i konfiguracja środowiska

## 1. Wymagania systemowe

- **Node.js** `>= 22.0.0`
- **pnpm** `9.x` (`corepack enable && corepack prepare pnpm@9.15.0 --activate`)
- **PostgreSQL** `16.x` (lokalnie lub przez Docker)
- **Redis** `7.x` (w Docker Compose automatyczny; w trybie lokalnym opcjonalny — jeśli `REDIS_URL` jest puste, Medusa używa pamięciowych implementacji deweloperskich)
- **Docker** i **Docker Compose v2** (zalecane do pełnego uruchomienia stosu)

## 2. Uruchomienie z Docker Compose (zalecane)

1. Sklonuj repozytorium oraz utwórz plik środowiskowy:
   ```bash
   cp .env.example .env
   ```
2. Uzupełnij w `.env`:
   - `POSTGRES_PASSWORD`
   - `JWT_SECRET` (minimum 32 znaki losowe)
   - `COOKIE_SECRET` (minimum 32 znaki losowe)
   - `MEDUSA_ADMIN_PASSWORD` (wymagane przez skrypt `create-admin`)
   - `STRIPE_API_KEY` (`sk_test_...`), `STRIPE_WEBHOOK_SECRET` (`whsec_...`) oraz `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` (`pk_test_...`) jeśli testujesz Stripe.
3. Uruchom PostgreSQL, Redis, backend Medusa oraz storefront Next.js:
   ```bash
   docker compose up -d --build
   ```
4. Wykonaj seed demonstracyjny oraz utwórz konto administratora:
   ```bash
   docker compose exec backend npx medusa exec ./src/scripts/seed.ts
   docker compose exec backend pnpm create-admin
   ```
   *(Uwaga: kontener backendu wykonuje migracje `medusa db:migrate` automatycznie podczas startu.)*
5. Pobierz wygenerowany token `Publishable API Key` z logów seeda (lub z Medusa Admin → Settings → Publishable API Keys), wpisz go do `.env` jako `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY`, a następnie przebuduj kontener `storefront`:
   ```bash
   docker compose up -d --build storefront
   ```

## 3. Uruchomienie lokalne bez Dockera (Node.js + lokalny PostgreSQL)

1. Upewnij się, że lokalna usługa PostgreSQL działa i utwórz bazę danych `medusa_store`.
2. Zainstaluj zależności monorepo oraz przygotuj pliki `.env`:
   ```bash
   pnpm install
   pnpm setup
   ```
3. Ustaw prawidłowy `DATABASE_URL` oraz `MEDUSA_ADMIN_PASSWORD` w `.env` i `apps/backend/.env`.
4. Wykonaj migracje, seed i utwórz użytkownika administratora:
   ```bash
   pnpm --filter @ecommerce-starter/backend db:migrate
   pnpm seed
   pnpm --filter @ecommerce-starter/backend create-admin
   ```
5. Wpisz wygenerowany `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY` do `apps/storefront/.env.local`.
6. Uruchom backend i frontend równolegle:
   ```bash
   pnpm dev:all
   ```

## 4. Adapter podglądu root `/app` vs monorepo `apps/storefront`

Katalog główny `/app` pełni rolę lekkiego adaptera dla środowisk uruchamiających `next dev` w katalogu głównym i wyłącznie re-eksportuje strony oraz trasy API z `apps/storefront/src/app`. Produkcja i Docker Compose budują bezpośrednio `apps/storefront` (`storefront.Dockerfile`) oraz `apps/backend` (`backend.Dockerfile`). W środowiskach podglądu bez usług Docker, PostgreSQL i Redis storefront zachowuje jawną informację o braku połączenia z Medusa Store API zamiast generować fikcyjne dane produktów lub zamówień.
