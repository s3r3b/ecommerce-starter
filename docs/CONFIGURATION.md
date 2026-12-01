# System konfiguracji storefrontu i backendu

Wszystkie publiczne ustawienia sklepu są zcentralizowane w katalogu `apps/storefront/src/config/` i walidowane podczas startu za pomocą schematów Zod (`schema.ts`).

## Pliki konfiguracyjne storefrontu (publiczne)

- `store.config.ts` (`storeName`, `companyName`, `domain`, `locale`, `contact`, `seo`)
- `theme.config.ts` (`colors`, `typography`, `layout`)
- `navigation.config.ts` (`headerLinks`, `footerColumns`, `legalLinks`)
- `features.config.ts` (`sections`, `commerce`, `promoBanner`)

## Bezpieczeństwo startowe (Fail-Fast w produkcji)

Backend w `apps/backend/src/lib/config-helpers.ts` blokuje uruchomienie w trybie `NODE_ENV=production`, jeśli:
- `DATABASE_URL` lub `POSTGRES_PASSWORD` są puste lub zawierają wartości placeholderowe (`CHANGE_ME`, `medusa_dev_password`),
- `JWT_SECRET` lub `COOKIE_SECRET` są słabe albo mają **identyczną** wartość,
- skonfigurowany jest Redis bez silnego hasła uwierzytelniania (`REDIS_PASSWORD`),
- ustawiono `NOTIFICATION_PROVIDER=local` lub brakuje kluczy SendGrid / zmiennych szablonów `SENDGRID_TEMPLATE_*`.

## Redis (Medusa v2.23.1)

- **Lokalny development bez Redis**: pozostaw `REDIS_URL` puste — Medusa działa w trybie in-memory.
- **Produkcja / Docker Compose**: ustaw `REDIS_PASSWORD` oraz `REDIS_URL=redis://:<haslo>@redis:6379`. Włącza to `projectConfig.redisUrl`, `event-bus-redis`, `workflow-engine-redis`, `caching-redis` (`featureFlags.caching: true`) oraz `locking-redis`.

## Powiadomienia e-mail i moduł Newsletter (PostgreSQL)

- **Development**: `NOTIFICATION_PROVIDER=local` loguje zdarzenia bez kluczy zewnętrznych.
- **Produkcja**: wymagany `NOTIFICATION_PROVIDER=sendgrid`, `SENDGRID_API_KEY`, `SENDGRID_FROM` oraz realne ID dynamicznych szablonów:
  - `SENDGRID_TEMPLATE_ORDER_CONFIRMATION`
  - `SENDGRID_TEMPLATE_ORDER_STATUS`
  - `SENDGRID_TEMPLATE_SHIPMENT`
  - `SENDGRID_TEMPLATE_CUSTOMER_WELCOME`
  - `SENDGRID_TEMPLATE_PASSWORD_RESET`
  - `SENDGRID_TEMPLATE_NEWSLETTER`
- **Moduł Newsletter**: subskrypcje z formularza w stopce wymagają wyraźnej zgody, zapisują się trwale w tabeli PostgreSQL `newsletter_subscription` (ze znacznikiem `consented_at` oraz unikalnym `unsubscribe_token`), wysyłają potwierdzenie z linkiem do `/newsletter/wypisz?token=...` i opcjonalnie synchronizują kontakty z SendGrid Marketing (`SENDGRID_MARKETING_LIST_ID`).

## Podatki VAT i model cen brutto/netto (`MEDUSA_TAX_INCLUSIVE`)

Podczas `seed.ts`:
- `MEDUSA_TAX_INCLUSIVE` (`true` / `false`) tworzy lub aktualizuje rekordy `PricePreference` w module wyceny Medusy dla regionu `Polska` oraz waluty `pln`, dzięki czemu ceny kalkulowane są realnie jako brutto lub netto.
- `MEDUSA_TAX_RATE_PL` tworzy stawkę bazową VAT PL oraz aktualizuje ją przez `updateTaxRatesWorkflow`, gdy wartość zmiennej zmieni się pomiędzy uruchomieniami seeda.
