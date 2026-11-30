# Wdrożenie produkcyjne (Deployment)

## 1. Przygotowanie serwera

- Docker Engine + Docker Compose v2
- Otwarte porty `80` i `443` (ruch HTTP/HTTPS przez Nginx lub Traefik)
- Skonfigurowane rekordy DNS:
  - `sklepklienta.pl` → IP serwera (storefront)
  - `api.sklepklienta.pl` → IP serwera (backend + Medusa Admin)

## 2. Zmienne środowiskowe produkcji

Ustaw w `.env` na serwerze (nigdy w Git):
- `NODE_ENV=production`
- `POSTGRES_PASSWORD=<silne_losowe_haslo>`
- `REDIS_URL=redis://redis:6379` (lub adres zarządzanego klastra Redis)
- `JWT_SECRET=<min_64_znaki_hex>`
- `COOKIE_SECRET=<min_64_znaki_hex>`
- `MEDUSA_ADMIN_EMAIL` oraz `MEDUSA_ADMIN_PASSWORD`
- `STORE_CORS=https://sklepklienta.pl,https://www.sklepklienta.pl`
- `ADMIN_CORS=https://api.sklepklienta.pl`
- `AUTH_CORS=https://sklepklienta.pl,https://api.sklepklienta.pl`
- `NEXT_PUBLIC_MEDUSA_BACKEND_URL=https://api.sklepklienta.pl`
- `NEXT_PUBLIC_SITE_URL=https://sklepklienta.pl`
- `NOTIFICATION_PROVIDER=sendgrid`, `SENDGRID_API_KEY`, `SENDGRID_FROM`, `STORE_NAME`, `SUPPORT_EMAIL`
- `STRIPE_API_KEY`, `STRIPE_WEBHOOK_SECRET`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`

## 3. Webhooki Stripe

W panelu Stripe Dashboard → Developers → Webhooks skonfiguruj endpoint produkcyjny:
- URL: `https://api.sklepklienta.pl/hooks/payment/stripe_stripe`
- Zdarzenia: `payment_intent.succeeded`, `payment_intent.payment_failed`, `payment_intent.amount_capturable_updated`, `charge.refunded`
- Skopiuj podpis (`whsec_...`) do `STRIPE_WEBHOOK_SECRET`.

## 4. Budowanie i uruchomienie

```bash
docker compose up -d --build
docker compose exec backend npx medusa exec ./src/scripts/seed.ts
docker compose exec backend pnpm create-admin
```

Kontener `backend` automatycznie wykonuje `npx medusa db:migrate` przed startem `.medusa/server`. Kontener `storefront` uruchamia skompilowany serwer Next.js `standalone` (`node apps/storefront/server.js`) po przejściu healthchecku backendu.

## 5. Reverse Proxy i SSL (Nginx + Certbot)

1. Użyj szablonu `infrastructure/nginx/default.conf`, podstawiając domeny klienta.
2. Wygeneruj certyfikaty TLS za pomocą Certbot:
   ```bash
   certbot --nginx -d sklepklienta.pl -d www.sklepklienta.pl -d api.sklepklienta.pl
   ```

## 6. Backupy bazy danych PostgreSQL

Uruchamiaj regularnie (np. przez `cron` codziennie o 03:00):
```bash
bash infrastructure/scripts/backup-db.sh
```
Kopie zapisywane są w katalogu `./backups/*.sql.gz` — zaleca się synchronizację poza serwer (np. S3 / Backblaze B2).

## 7. Monitoring i aktualizacje

- Healthcheck backendu: `GET https://api.sklepklienta.pl/health` oraz `GET https://api.sklepklienta.pl/store/health` (zwraca stan modułów Redis, Notification i Stripe).
- Healthcheck storefrontu: `GET https://sklepklienta.pl/api/health`
- Aktualizacja instancji:
  ```bash
  git pull origin main
  docker compose up -d --build
  ```
