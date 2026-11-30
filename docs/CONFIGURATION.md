# System konfiguracji storefrontu i backendu

Wszystkie publiczne ustawienia sklepu są zcentralizowane w katalogu `apps/storefront/src/config/` i walidowane podczas startu za pomocą schematów Zod (`schema.ts`).

## Pliki konfiguracyjne storefrontu (publiczne)

### 1. `store.config.ts`
- `storeName`, `companyName`, `logoText`, `logoImageUrl`, `faviconUrl`, `description`
- `domain` — odczytywany z `NEXT_PUBLIC_SITE_URL`
- `locale`, `defaultCountryCode`, `defaultCurrencyCode` — domyślnie `pl-PL`, `pl`, `pln`
- `contact` — `email`, `phone`, `addressLine1`, `postalCode`, `city`, `country`, `taxIdLabel`
- `seo` — `titleTemplate`, `defaultTitle`, `defaultDescription`

### 2. `theme.config.ts`, `navigation.config.ts`, `features.config.ts`
- Kolory (`#RRGGBB`), fonty, układ kontenera, linki nagłówka/stopki/prawne oraz przełączniki sekcji (`hero`, `categories`, `featuredProducts`, `promoSection`, `newsletter`) i funkcji commerce.

## Sesje klientów i BFF Auth (Storefront)

Autoryzacja klientów (`/konto`) wykorzystuje server-side Route Handlers Next.js (`/api/auth/session`, `/api/auth/password-reset`, `/api/account/*`), które zapisują JWT z Medusy wyłącznie w ciasteczku **`HttpOnly`** (`_ecommerce_starter_auth`) z walidacją pochodzenia żądania (`Origin`/`Host`). Tokeny JWT nigdy nie są zapisywane w `localStorage` ani `sessionStorage`, a sesja jest zachowana po odświeżeniu przeglądarki.

## Redis (Medusa v2.23.1)

Konfiguracja w `apps/backend/src/lib/config-helpers.ts` oraz `apps/backend/medusa-config.ts`:
- **Lokalny development bez Redis**: pozostaw `REDIS_URL` puste — Medusa działa w trybie in-memory bez dodatkowego serwera.
- **Produkcja / Docker Compose**: ustaw `REDIS_URL` (np. `redis://redis:6379`). Automatycznie włącza to:
  - `projectConfig.redisUrl` (sesje Express/Medusa),
  - `@medusajs/medusa/event-bus-redis`,
  - `@medusajs/medusa/workflow-engine-redis`,
  - `@medusajs/medusa/caching` + `@medusajs/medusa/caching-redis` (z `featureFlags.caching: true`),
  - `@medusajs/medusa/locking` + `@medusajs/medusa/locking-redis`.
- Dla osobnych instancji Redis możesz opcjonalnie nadpisać: `EVENTS_REDIS_URL`, `WORKFLOW_REDIS_URL`, `CACHE_REDIS_URL`, `LOCKING_REDIS_URL`.

## Powiadomienia e-mail (Medusa Notification Module)

- **Development (`NOTIFICATION_PROVIDER=local`)**: domyślny lokalny provider `@medusajs/medusa/notification-local` — loguje zdarzenia bez wymaganych zewnętrznych kluczy API.
- **Produkcja (`NOTIFICATION_PROVIDER=sendgrid`)**: `@medusajs/medusa/notification-sendgrid` z wymaganymi zmiennymi `SENDGRID_API_KEY` i `SENDGRID_FROM`.
- Szablony w `apps/backend/src/emails/templates.ts` używają neutralnego brandingu (`STORE_NAME`, `SUPPORT_EMAIL`, `NEXT_PUBLIC_SITE_URL`) dla zdarzeń: potwierdzenie zamówienia (`order.placed`), aktualizacja statusu (`order.completed`, `order.canceled`), nadanie przesyłki (`shipment.created`), rejestracja klienta (`customer.created`), reset hasła (`auth.password_reset`) oraz zapis do newslettera (`POST /store/newsletter`).

## Płatności Stripe i podatki PL

- Backend używa `STRIPE_API_KEY` oraz `STRIPE_WEBHOOK_SECRET`; storefront używa wyłącznie spójnej zmiennej publicznej `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`.
- Przy zmianie metody dostawy w checkoutcie inicjalizowana płatność jest resetowana, aby uniknąć rozbieżności kwoty `PaymentIntent`.
- Parametry VAT w `apps/backend/src/lib/config-helpers.ts`: `MEDUSA_TAX_RATE_PL=23`, `MEDUSA_TAX_INCLUSIVE=true`.
