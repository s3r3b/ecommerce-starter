# Instrukcja uruchomienia nowego sklepu dla klienta

## 1. Utworzenie nowego repozytorium z szablonu

### Opcja A: GitHub Template Repository (zalecana)
1. W ustawieniach repozytorium `ECOMMERCE-STARTER` na GitHub zaznacz opcję **Template repository**.
2. Dla nowego klienta kliknij **Use this template → Create a new repository** (np. `client-nazwa-shop`).
3. Sklonuj nowe repozytorium lokalnie:
   ```bash
   git clone git@github.com:twoja-org/client-nazwa-shop.git
   cd client-nazwa-shop
   ```

### Opcja B: Strategia aktualizacji przez `upstream`
Aby móc pobierać poprawki bezpieczeństwa i nowe funkcje ze startera do wdrożonych już sklepów klientów:
```bash
git remote add upstream git@github.com:twoja-org/ECOMMERCE-STARTER.git
git fetch upstream --tags
# Wybieraj konkretne tagi lub commity zamiast ślepego merge całych plików konfiguracyjnych klienta:
git checkout -b chore/sync-starter-v1.1.0
git merge v1.1.0 --no-commit
# Zachowaj własne pliki w apps/storefront/src/config/ oraz własne zasoby w public/
```

Zalecane tagowanie startera:
- `v1.0.0` — Pierwsza stabilna wersja
- `v1.1.0` — Nowe funkcje kompatybilne wstecznie
- `v1.2.0` — Ulepszenia i poprawki
- `v2.0.0` — Przełomowa zmiana architektury

## 2. Inicjalizacja instancji klienta

Uruchom skrypt przygotowujący unikalne sekrety i nazwę bazy danych:
```bash
bash infrastructure/scripts/init-client.sh "Nazwa Sklepu Klienta" "client-slug" "https://sklepklienta.pl"
```

Pamiętaj: każdy klient otrzymuje **osobną instancję aplikacji oraz osobną bazę danych PostgreSQL**.

## 3. Zmiana brandingu i konfiguracji storefrontu

Edytuj wyłącznie 4 pliki konfiguracyjne w `apps/storefront/src/config/`:
1. `store.config.ts` — nazwa sklepu, firma, adres, NIP, e-mail, telefon, domena, SEO.
2. `theme.config.ts` — paleta kolorów (hex), fonty, promień zaokrągleń, szerokość kontenera.
3. `navigation.config.ts` — pozycje menu głównego, kolumny stopki i linki prawne.
4. `features.config.ts` — widoczność sekcji strony głównej, baner promocyjny, newsletter, wyszukiwarka.

Podmień logo oraz pliki graficzne w `apps/storefront/public/images/`.

## 4. Konfiguracja backendu, produktów, płatności i dostaw

1. Uruchom kontenery (`docker compose up -d --build`), wykonaj migracje i seed lub dodaj docelową ofertę ręcznie.
2. Zaloguj się do **Medusa Admin Dashboard** (`https://api.sklepklienta.pl/app`):
   - **Settings → Regions**: zweryfikuj region Polska (`PLN`), stawki VAT oraz włączonych dostawców płatności (`pp_stripe_stripe`).
   - **Settings → Locations & Shipping**: skonfiguruj magazyny, strefy oraz stawki metod dostawy.
   - **Products & Categories**: dodaj docelowe produkty, zdjęcia, warianty, ceny w PLN oraz stany magazynowe.
   - **Settings → Publishable API Keys**: skopiuj klucz do `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY`.
3. Dla płatności produkcyjnych Stripe ustaw w środowisku produkcyjnym klucze `sk_live_...`, `whsec_...` oraz `pk_live_...` (nigdy w repozytorium Git).
