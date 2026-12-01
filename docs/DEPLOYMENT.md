# Wdrożenie produkcyjne (Deployment)

## 1. Przygotowanie serwera

- Docker Engine + Docker Compose v2
- Otwarte porty `80` i `443` (ruch HTTP/HTTPS przez Nginx lub Traefik)
- Skonfigurowane rekordy DNS (`sklepklienta.pl` → storefront, `api.sklepklienta.pl` → backend)

## 2. Zmienne środowiskowe produkcji

Wygeneruj bazowy `.env` poleceniem `bash infrastructure/scripts/init-client.sh "<Nazwa>" "<slug>" "https://sklepklienta.pl"`, a następnie uzupełnij:
- `NODE_ENV=production`
- `COMPOSE_PROJECT_NAME=<unikalny-slug-klienta>` (pozwala utrzymywać wiele odizolowanych instancji na jednym hoście)
- `POSTGRES_PASSWORD`, `REDIS_PASSWORD`, `JWT_SECRET`, `COOKIE_SECRET`, `MEDUSA_ADMIN_PASSWORD` (unikalne, wygenerowane kryptograficznie)
- `STORE_CORS=https://sklepklienta.pl,https://www.sklepklienta.pl`
- `ADMIN_CORS=https://api.sklepklienta.pl`
- `AUTH_CORS=https://sklepklienta.pl,https://api.sklepklienta.pl`
- `NEXT_PUBLIC_MEDUSA_BACKEND_URL=https://api.sklepklienta.pl`
- `NEXT_PUBLIC_SITE_URL=https://sklepklienta.pl`
- `NOTIFICATION_PROVIDER=sendgrid`, `SENDGRID_API_KEY`, `SENDGRID_FROM`, wszystkie 6 identyfikatorów `SENDGRID_TEMPLATE_*` (oraz opcjonalnie `SENDGRID_MARKETING_LIST_ID`)
- `STORE_NAME`, `SUPPORT_EMAIL`

## 3. Izolacja sieciowa i uruchomienie

Bazowy `docker-compose.yml` nie wystawia portów PostgreSQL (`5432`) ani Redis (`6379`) na zewnątrz — ruch odbywa się wyłącznie w prywatnej sieci Dockera, Redis wymaga hasła `REDIS_PASSWORD`, a oba kontenery aplikacyjne pracują jako użytkownicy non-root (`medusa`, `nextjs`).

```bash
docker compose up -d --build
docker compose exec backend npx medusa exec ./src/scripts/seed.ts
docker compose exec backend pnpm create-admin
```

## 4. Reverse Proxy i SSL (Nginx + Certbot)

1. Użyj szablonu `infrastructure/nginx/default.conf`, podstawiając domeny klienta.
2. Wygeneruj certyfikaty TLS:
   ```bash
   certbot --nginx -d sklepklienta.pl -d www.sklepklienta.pl -d api.sklepklienta.pl
   ```

## 5. Backupy bazy danych PostgreSQL

Uruchamiaj regularnie (np. przez `cron` codziennie o 03:00):
```bash
bash infrastructure/scripts/backup-db.sh
```
Kopie zapisywane są w katalogu `./backups/*.sql.gz` (wykluczonym w `.gitignore`). W produkcji szyfruj kopie (np. `age` lub `gpg`) i przesyłaj poza serwer (S3 / Backblaze B2).

## 6. Monitoring, CI i aktualizacje

- Healthcheck backendu: `GET https://api.sklepklienta.pl/health` oraz `GET https://api.sklepklienta.pl/store/health`
- Healthcheck storefrontu: `GET https://sklepklienta.pl/api/health`
- Automatyczna weryfikacja zmian: `.github/workflows/ci.yml`
