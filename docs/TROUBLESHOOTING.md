# Rozwiązywanie problemów (Troubleshooting)

## Storefront wyświetla komunikat „Połączenie z backendem Medusa v2 nie jest aktywne”
1. Sprawdź, czy backend Medusa działa pod `http://localhost:9000/health` (lub `/store/health`).
2. Zweryfikuj zmienną `NEXT_PUBLIC_MEDUSA_BACKEND_URL` (w przeglądarce) oraz `MEDUSA_BACKEND_URL` (po stronie SSR i BFF Next.js).
3. Jeśli uruchamiasz w Docker Compose, upewnij się, że kontenery `postgres`, `redis` oraz `backend` mają status `healthy`.

## Store API zwraca błąd 400 / „Publishable API key is required”
1. Uruchom seed backendu (`pnpm seed`), który tworzy klucz `Storefront Publishable Key` i wiąże go z kanałem sprzedaży `Default Sales Channel`.
2. Skopiuj token `pk_...` do `.env` jako `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY` i zrestartuj storefront.

## Brak metod dostawy w checkoutcie
1. Upewnij się, że zapisano adres dostawy w kroku 01 checkoutu (z kodem kraju `pl`).
2. W Medusa Admin (`Settings → Locations & Shipping`) sprawdź, czy magazyn ma przypisaną strefę dostawy `Polska` oraz aktywne opcje wysyłki.

## Płatność Stripe nie wyświetla formularza karty lub nie aktywuje się po dodaniu klucza
1. Sprawdź, czy w `.env` ustawiono zarówno `STRIPE_API_KEY=sk_test_...` (backend), jak i `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...` (storefront).
2. Jeśli klucz `STRIPE_API_KEY` został dodany po wcześniejszym uruchomieniu seeda, uruchom ponownie `pnpm seed` — skrypt zaktualizuje region `Polska` o dostawcę `pp_stripe_stripe`.
3. Dla webhooków Stripe upewnij się, że endpoint wskazuje `/hooks/payment/stripe_stripe` i ustawiono `STRIPE_WEBHOOK_SECRET`.

## Sesja logowania klienta znika po odświeżeniu lub logowanie zwraca 403
1. Sprawdź, czy przeglądarka zezwala na ciasteczka pierwszej strony (`_ecommerce_starter_auth`).
2. Jeśli aplikacja działa za reverse proxy (Nginx), przekaż nagłówki `Host` oraz `X-Forwarded-Proto` (`https`), aby walidacja `Origin` i flagi cookie działały poprawnie.

## Błędy CORS przy logowaniu lub dodawaniu do koszyka
Upewnij się, że dokładny adres origin storefrontu (np. `http://localhost:3000` lub `https://sklepklienta.pl`) znajduje się na liście `STORE_CORS` oraz `AUTH_CORS` w pliku `.env` backendu.
