# Rozwiązywanie problemów (Troubleshooting)

## Backend odmawia startu w `NODE_ENV=production`
Sprawdź komunikaty błędów konfiguracji w `apps/backend/src/lib/config-helpers.ts`:
1. `DATABASE_URL` / `POSTGRES_PASSWORD` nie mogą zawierać `CHANGE_ME` ani `medusa_dev_password`.
2. `JWT_SECRET` i `COOKIE_SECRET` muszą mieć co najmniej 32 znaki i być **różne** (uruchom `bash infrastructure/scripts/init-client.sh`).
3. Jeśli skonfigurowano `REDIS_URL`, URL musi zawierać silne hasło (`REDIS_PASSWORD`).
4. W produkcji zabroniony jest `NOTIFICATION_PROVIDER=local` — wymagane są `SENDGRID_API_KEY`, `SENDGRID_FROM` i wszystkie 6 zmiennych `SENDGRID_TEMPLATE_*`.

## Storefront wyświetla komunikat „Połączenie z backendem Medusa v2 nie jest aktywne”
1. Sprawdź, czy backend Medusa działa pod `http://localhost:9000/health` (lub `/store/health`).
2. Zweryfikuj zmienną `NEXT_PUBLIC_MEDUSA_BACKEND_URL` (w przeglądarce) oraz `MEDUSA_BACKEND_URL` (po stronie SSR i BFF Next.js).
3. W Docker Compose upewnij się, że usługi `postgres`, `redis` oraz `backend` mają status `healthy`.

## Newsletter zwraca błąd bazy danych lub brakuje tabeli `newsletter_subscription`
1. Uruchom migracje backendu (`pnpm --filter @ecommerce-starter/backend db:migrate`), co wykona migrację z `apps/backend/src/modules/newsletter/migrations/`.
2. Upewnij się, że zaznaczono checkbox zgody w formularzu stopki.

## Store API zwraca błąd 400 / „Publishable API key is required”
1. Uruchom seed backendu (`pnpm seed`), który tworzy klucz `Storefront Publishable Key` i wiąże go z `Default Sales Channel`.
2. Skopiuj token `pk_...` do `.env` jako `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY` i zrestartuj storefront.

## Sesja logowania klienta znika po odświeżeniu lub logowanie zwraca 403
1. Sprawdź, czy przeglądarka zezwala na ciasteczka pierwszej strony (`_ecommerce_starter_auth`).
2. Jeśli aplikacja działa za reverse proxy (Nginx), przekaż nagłówki `Host` oraz `X-Forwarded-Proto` (`https`), aby walidacja `Origin` i flagi cookie działały poprawnie.
