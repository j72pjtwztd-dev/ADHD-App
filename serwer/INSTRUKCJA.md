# Serwer AI – instrukcja krok po kroku

Serwer to mały program w chmurze Cloudflare. Aplikacja wysyła do niego tekst, a on pyta Claude'a (AI) i odsyła wynik. Dzięki temu klucz do AI nigdy nie trafia do aplikacji ani do telefonu.

Czas: ok. 20–30 minut. Potrzebujesz: komputera (Mac), karty płatniczej (tylko do Anthropic).

> Nazwy przycisków w panelach mogą się trochę różnić – szukaj podobnych słów.

---

## Krok 1. Konto Anthropic i klucz API (płatne, na doładowanie)

1. Wejdź na **https://console.anthropic.com** i załóż konto (może przekierować na platform.claude.com – to to samo).
2. Doładuj konto: menu **Billing** (Rozliczenia) → **Buy credits** → wpisz kwotę (najmniejsza to zwykle 5 USD) → zapłać kartą.
   - Zostaw **wyłączone** automatyczne doładowanie (auto-reload) – wtedy nigdy nie wydasz więcej, niż wpłaciłeś.
3. Ustaw limit miesięczny: menu **Limits** → **Spend limit** → np. 5 USD miesięcznie.
4. Utwórz klucz: menu **API Keys** → **Create Key** → nazwa „asystent-adhd” → **Create**.
5. **Skopiuj klucz** (zaczyna się od `sk-ant-…`) i wklej go na chwilę do notatki. Pokazuje się tylko raz.
   - Nikomu go nie wysyłaj i nie wklejaj w aplikacji ani w czacie.

## Krok 2. Konto Cloudflare (darmowe)

1. Wejdź na **https://dash.cloudflare.com/sign-up** i załóż konto (e-mail + hasło), potwierdź e-mail.
2. Plan darmowy wystarczy (100 000 zapytań dziennie za darmo).

## Krok 3. Utworzenie serwera (Workera)

1. W panelu Cloudflare po lewej: **Compute (Workers)** → **Workers & Pages** → **Create** (Utwórz).
2. Wybierz **Start with Hello World!** (Zacznij od Hello World).
3. Nazwa: `asystent-adhd-ai` → **Deploy** (Wdróż).
4. Po chwili zobaczysz adres serwera, np. `https://asystent-adhd-ai.TWOJA-NAZWA.workers.dev` – **zapisz go**, wpiszesz go w aplikacji.
5. Kliknij **Edit code** (Edytuj kod).
6. Otwórz plik z kodem serwera: **https://github.com/j72pjtwztd-dev/ADHD-App/blob/main/serwer/worker.js** → przycisk **Copy raw file** (ikonka kopiowania nad kodem).
7. W edytorze Cloudflare zaznacz cały stary kod (Cmd+A), usuń i wklej nowy (Cmd+V).
8. Kliknij **Deploy** (Wdróż) w prawym górnym rogu.

Sprawdzenie: otwórz adres serwera w Safari. Powinieneś zobaczyć `{"ok":true,...}`.

## Krok 4. Sekrety (klucz i Twój token)

1. Wróć do Workera → zakładka **Settings** (Ustawienia) → **Variables and Secrets** → **Add**.
2. Pierwszy sekret:
   - Type: **Secret**
   - Name: `ANTHROPIC_API_KEY`
   - Value: klucz `sk-ant-…` z kroku 1 → **Save / Deploy**.
3. Drugi sekret – Twój własny token (hasło dla aplikacji):
   - Wymyśl długie hasło, min. 20 znaków, np. cztery losowe słowa i liczba: `rower-kawa-most-zegar-4817`.
   - Type: **Secret**, Name: `TOKEN_APLIKACJI`, Value: to hasło → **Save / Deploy**.
   - Zapisz je w notatce – wpiszesz je raz w aplikacji.
4. Usuń klucz `sk-ant-…` z notatki – jest już bezpiecznie w Cloudflare.

## Krok 5 (opcjonalnie, 3 min). Dokładny limit dzienny

Serwer ma limit 100 zapytań AI na dobę. Bez tego kroku limit działa „mniej więcej”. Prawdziwą ochroną kosztów i tak jest limit z kroku 1.3.

1. W panelu po lewej: **Storage & Databases** → **KV** → **Create** → nazwa `limity-ai` → **Add**.
2. Wróć do Workera → **Settings** → **Bindings** → **Add** → **KV namespace**.
3. Variable name: `LIMITY`, KV namespace: `limity-ai` → **Save / Deploy**.
4. (Opcjonalnie) inny limit: **Variables and Secrets** → **Add** → Type **Text**, Name `LIMIT_DZIENNY`, Value np. `50`.

## Krok 6. Podłączenie aplikacji

W aplikacji: **Więcej** → **✨ Serwer AI** → wpisz adres serwera i token → **Sprawdź połączenie**.
(Ten ekran pojawi się po scaleniu PR z podłączeniem aplikacji.)

---

## Ile to kosztuje (orientacyjnie)

- **Cloudflare:** 0 zł (plan darmowy).
- **Anthropic (model Claude Opus 5.5, 4 USD / 20 USD za milion tokenów wejścia / wyjścia):**
  - streszczenie długiego maila: ok. 1–2 centy USD (ok. 5–8 gr),
  - krótka wiadomość SMS / mail: ok. 1 cent USD (ok. 4 gr),
  - 10 użyć dziennie: ok. **4–6 zł miesięcznie**.
- Doładowanie 5 USD wystarczy na kilka–kilkanaście tygodni zwykłego używania. Do kwoty może dojść VAT.

## Bezpieczeństwo – w skrócie

- Klucz Anthropic jest tylko w Cloudflare (sekret). Nie ma go w kodzie ani w aplikacji.
- Serwer odpowiada tylko z Twojej strony (github.io) i tylko z poprawnym tokenem.
- Serwer niczego nie wysyła do ludzi. Mail, SMS i WhatsApp zawsze wysyłasz sam, po zatwierdzeniu.
- Gdy token wycieknie: zmień `TOKEN_APLIKACJI` w Cloudflare i wpisz nowy w aplikacji.
- Gdy klucz wycieknie: w console.anthropic.com → API Keys usuń go i utwórz nowy.

## Gdy coś nie działa

- **„Serwer nie jest jeszcze skonfigurowany”** – brakuje sekretu z kroku 4 (sprawdź nazwy liter po literze).
- **„Zły token”** – token w aplikacji różni się od `TOKEN_APLIKACJI`.
- **„Brak środków na koncie Anthropic”** – doładuj konto (krok 1.2).
- **„Dzienny limit wyczerpany”** – poczekaj do jutra albo podnieś `LIMIT_DZIENNY`.
- Szczegóły błędów: Worker → zakładka **Logs** (Dzienniki) → **Begin log stream**.

---

## Dla programisty: API serwera

Każde zapytanie POST: nagłówki `Content-Type: application/json` i `Authorization: Bearer <TOKEN_APLIKACJI>`. Błąd zawsze ma postać `{ "blad": "tekst po polsku" }` (kody 400, 401, 403, 429, 500, 502).

| Adres | Wejście | Wyjście |
|---|---|---|
| `GET /` | – | `{ ok: true, nazwa }` (bez tokenu, bez kosztów) |
| `POST /streszczenie` | `{ tekst }` (do 30 000 znaków) | `{ punkty: [3 × tekst], oczekiwania, termin }` (`termin` może być pusty) |
| `POST /wiadomosc` | `{ sens, kanal: "mail"\|"sms"\|"whatsapp", odbiorca?, podpis? }` (sens do 4000 znaków) | `{ kanal, temat, tresc }` (`temat` pusty dla SMS/WhatsApp) |

Testy: `node --test "testy/*.test.js"` (plik `testy/serwer.test.js`, bez prawdziwego API).
