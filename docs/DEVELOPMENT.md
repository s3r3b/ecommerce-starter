# Praca deweloperska i testowanie

## Polecenia monorepo

```bash
# Instalacja wszystkich zależności
pnpm install

# Synchronizacja plików środowiskowych
pnpm setup

# Równoległe uruchomienie backendu (9000) i storefrontu (3000)
pnpm dev:all

# Oddzielne uruchomienie
pnpm dev:backend
pnpm dev:storefront

# Sprawdzenie typów oraz lint
pnpm typecheck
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
Wymagają działającego PostgreSQL (oraz opcjonalnie Redis), zseedowanego backendu Medusa (`localhost:9000`) i storefrontu (`localhost:3000`):
```bash
pnpm test:e2e
```

## Rozszerzanie backendu Medusa v2

- **Własne endpointy API**: `apps/backend/src/api/store/...` (np. `/store/health`, `/store/validate-checkout`, `/store/newsletter`) lub `apps/backend/src/api/admin/...`
- **Workflows**: `apps/backend/src/workflows/...`
- **Subskrybenci zdarzeń**: `apps/backend/src/subscribers/...` (`order-placed`, `order-status-updated`, `shipment-created`, `customer-created`, `password-reset`)
- **Szablony powiadomień e-mail**: `apps/backend/src/emails/templates.ts`
- **Moduły domenowe**: `apps/backend/src/modules/...` (rejestrowane w `apps/backend/medusa-config.ts`)
