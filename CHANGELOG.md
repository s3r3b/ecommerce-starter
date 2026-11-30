# Changelog

Wszystkie istotne zmiany w repozytorium bazowym `ECOMMERCE-STARTER` są dokumentowane zgodnie z Semantic Versioning (`MAJOR.MINOR.PATCH`).

## [1.0.0] - 2026-11-30

### Dodano
- Monorepo `apps/storefront` (Next.js 15 App Router, React 19, TypeScript, Tailwind CSS v4) oraz `apps/backend` (Medusa.js v2.23.1, PostgreSQL).
- Pełna integracja z Medusa Store API przez `@medusajs/js-sdk` (produkty, warianty, stany magazynowe, kategorie, kolekcje, koszyk, kody rabatowe, checkout, dostawy, płatności, konto klienta i historia zamówień).
- Centralny system konfiguracji klienta (`store.config.ts`, `theme.config.ts`, `navigation.config.ts`, `features.config.ts`) z walidacją Zod.
- Powtarzalny skrypt seed dla regionu Polska (`pl`), waluty `PLN`, jawnie konfigurowalnej stawki podatkowej, 3 kategorii, 2 kolekcji, 6 neutralnych produktów z wariantami, metod dostawy oraz kodu `TEST10`.
- Integracja Stripe w trybie testowym (`@medusajs/medusa/payment-stripe` + `@stripe/react-stripe-js`) oraz natywny dostawca testowy Medusa (`pp_system_default`).
- Infrastruktura Docker (`docker-compose.yml`, Dockerfile dla backendu i frontendu, szablon Nginx, skrypty automatyzacji).
- Testy jednostkowe (`node:test`), strukturalne backendu oraz testy E2E Playwright.

## Planowana konwencja kolejnych wydań

- `v1.1.0` — Nowe funkcje (np. dodatkowi dostawcy płatności lub dostaw) bez łamania kompatybilności wstecznej konfiguracji.
- `v1.2.0` — Ulepszenia wydajności, dostępności oraz dodatkowe opcje w `features.config.ts`.
- `v2.0.0` — Większe zmiany architektoniczne lub aktualizacje głównych wersji frameworków.
