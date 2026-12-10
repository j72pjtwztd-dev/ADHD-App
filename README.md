# Asystent ADHD

Osobista aplikacja (PWA) dla osoby z ADHD: zadania, kalendarz i asystent.
Działa na iPhonie, iPadzie i Macu – instalowana z Safari, działa też bez internetu.

Pełna specyfikacja: plik „04 Specyfikacja aplikacji ADHD” w projekcie.

## Co już działa

**Etap 0 – szkielet**
- Ekrany: Dziś, Zadania, Kalendarz, Więcej.
- Tryb offline i instalacja na ekranie początkowym.
- Osobny moduł zapisu danych (teraz w przeglądarce, później własny serwer).
- Kopia zapasowa: zapis i wczytanie pliku JSON (ekran „Więcej”).

**Etap 1a – podstawy zadań**
- Zakładka „Zadania”: Skrzynka i listy Dziś, Jutro, Następne 7 dni, Wszystkie, Ukończone.
- Dodawanie zadania, odhaczanie, usuwanie, przycisk „Cofnij”.
- Ekran „Dziś” pokazuje zadania na dziś i zaległe.

**Etap 1b – szczegóły zadania i własne listy**
- Stuknięcie w zadanie otwiera szczegóły: notatki, data, godzina, czas trwania, priorytet, lista, powtarzanie, podzadania (zapis automatyczny).
- Własne listy z kolorami („＋ Lista”, ✏️ edycja; usunięcie listy przenosi zadania do Skrzynki).
- Powtarzanie: codziennie, dni robocze, co tydzień, co miesiąc. Odhaczenie tworzy następne wystąpienie (Cofnij usuwa je z powrotem).

**Etap 1c – szybkie dodawanie po polsku**
- Wpisz jedno zdanie, np. „jutro o 10 dentysta !1 #Firma”. Pod polem widać, co rozpoznano.
- Daty: dziś, jutro, pojutrze, za 3 dni, za tydzień, w piątek, 12.01, 12 stycznia.
- Godziny: o 10, o 10:30, 14:00. Priorytet: !1 wysoki, !2 średni, !3 niski.
- Lista: #Nazwa (istniejąca lista). Powtarzanie: codziennie, w dni robocze, co tydzień, co miesiąc.

**Etap 2a – zadanie „do ruszenia”**
- Pole „👉 Pierwszy fizyczny ruch (do 2 minut)” w szczegółach – widać go pod tytułem na liście.
- Energia 1–5 (⚡) i „wersja minimum” na słaby dzień.
- Odhaczanie pyta „Jak poszło?”: Zrobione – naprawdę / Częściowo / Tylko zaplanowane. Tylko „Zrobione” kończy zadanie, pozostałe zapisują postęp (znacznik ⏳ w toku / 📝 zaplanowane).
- 🎤 w szybkim dodawaniu – dyktowanie po polsku (bez AI). Gdy przeglądarka nie ma rozpoznawania mowy, aplikacja podpowiada mikrofon na klawiaturze iPhone'a.

**Etap 2b – tryb „🎯 Jedna rzecz”**
- Przycisk na ekranie „Dziś” (pierwsze zadanie) i w szczegółach zadania.
- Pełny ekran bez paska: tytuł, jeden następny krok (podzadanie albo pierwszy ruch), timer z kurczącym się paskiem czasu.
- Bez szacunku czasu – wybór 5 / 15 / 25 min. Ekran nie gaśnie w trakcie (jeśli Safari pozwala).
- Czas pracy dopisuje się do zadania. W szczegółach: „⏱ Faktycznie: 30 min (szacunek 20 min, +50%)”.

**Etap 2c – energia i sztuczne terminy**
- „⏳ Mój termin” w szczegółach – wcześniejszy niż prawdziwy. Na liście odliczanie („za 2 godz. 15 min”), na „Dziś” karta z najbliższym terminem (do 2 dób). Przy zadaniu cyklicznym termin przesuwa się razem z datą.
- „⚡ Moja energia teraz” na „Dziś” (pamiętana do końca dnia). Zadania wymagające więcej energii chowają się pod „Na lepszy moment”. Przy energii 1–2 zamiast pierwszego ruchu widać „🪶 Minimum”.

**Etap 4 – 📌 Sprawy: obietnice, płatności, faktury**
- Ekran „Sprawy” (#sprawy) – wejście z karty na ekranie „Dziś” albo z „Więcej”.
- 📞 Obiecałem: komu obiecałeś oddzwonić / odpisać. Licznik „od 3 dni”, najdłużej czekające na górze. Z numerem – „Zadzwoń” i „SMS” (wysyłasz sam).
- 💳 Płatności: kwota, termin, powtarzanie (tydzień, miesiąc, kwartał, rok). „Zapłacone” przesuwa termin, suma do końca miesiąca.
- 🧾 Do faktury: zadanie oznaczone jako zlecenie (w szczegółach albo znak `$` w szybkim dodawaniu) po „Zrobione” trafia na listę. Można też dopisać zlecenie ręcznie.

**Etap 5 – parking myśli, wiadomości, miejsce na AI (bez serwera)**
- 💭 Pływający przycisk na każdym ekranie: wpisz / podyktuj / wklej myśl → „Do Skrzynki”. Bez pytań, z „Cofnij”. Długi tekst: tytuł z pierwszej linijki, całość w notatkach.
- „Udostępnij” z innej aplikacji → Skrzynka (Android, Chrome). iPhone/iPad/Mac nie pokazują PWA w „Udostępnij” – zamiast tego skopiuj tekst i użyj „📋 Wklej” w 💭.
- ✉️ Napisz wiadomość (Więcej): e-mail / SMS / WhatsApp, odbiorca (podpowiedzi ostatnich), treść z dyktowaniem. „Otwórz w …” otwiera Mail / Wiadomości / WhatsApp z gotową treścią – wysyłasz sam. Szkic zostaje po powrocie.
- 👤 Moje kontakty: mała lista w aplikacji (imię, telefon, e-mail) – wybór w „Napisz wiadomość” i w „Obiecałem”, zarządzanie w „Więcej”. „📱 Z kontaktów telefonu” pojawia się tylko tam, gdzie przeglądarka na to pozwala. Pełne kontakty iPhone'a – dopiero w wersji natywnej.
- ✨ AI (redagowanie wiadomości, streszczenie długich notatek: 3 punkty + czego ode mnie chcą + termin) – przyciski wyłączone, dopóki w „Więcej → ✨ Serwer AI” nie wpiszesz adresu serwera i tokenu.

## Jak zbudowany jest kod

Zwykłe pliki HTML, CSS i JavaScript – **bez żadnego budowania i instalowania**.

```
index.html              – strona główna i dolny pasek nawigacji
manifest.webmanifest    – nazwa i ikona aplikacji (do instalacji)
sw.js                   – tryb offline (po zmianie plików zwiększ w nim WERSJA)
css/style.css           – wygląd (kolory na górze pliku)
js/app.js               – przełączanie ekranów
js/ui.js                – drobne pomocniki (komunikaty, daty)
js/views/*.js           – poszczególne ekrany (jeden plik = jeden ekran)
js/zadania/model.js     – jak wygląda zadanie, listy inteligentne, sortowanie (bez zapisu)
js/zadania/magazyn-zadan.js – dodaj / odhacz / usuń / cofnij (zapis przez adapter)
js/zadania/lista-zadan.js   – wygląd listy zadań (wspólny dla kilku ekranów)
js/zadania/daty.js      – pomocniki do dat („Dziś”, „Jutro”, +N dni)
js/zadania/listy.js     – własne listy (nazwa, kolor)
js/zadania/okno-listy.js – okno „Nowa lista / Edytuj listę”
js/zadania/kolejka.js   – zapisy po kolei (żeby szybkie zmiany się nie nadpisywały)
js/zadania/szybkie-dodawanie.js – rozpoznawanie zdania po polsku (nowa reguła = wpis w REGULY)
js/zadania/okno-odhaczenia.js – okienko „Jak poszło?” przy odhaczaniu (etap 2)
js/views/skupienie.js   – ekran „Jedna rzecz” (timer, pasek czasu)
js/skupienie/czas.js    – liczenie czasu, następny krok, porównanie z szacunkiem (bez wyglądu)
js/zadania/energia-terminy.js – energia i odliczanie do sztucznych terminów (bez wyglądu)
js/zadania/energia-teraz.js   – zapamiętana „energia teraz” (tylko na dziś)
js/views/sprawy.js      – ekran „Sprawy” (Obiecałem, Płatności, Do faktury)
js/sprawy/model-spraw.js   – obietnice, płatności, faktury – czyste funkcje (bez zapisu)
js/sprawy/magazyn-spraw.js – zapis obietnic i płatności (z „Cofnij”)
js/sprawy/karta-spraw.js   – karta „📌 Sprawy” na ekranie Dziś
js/glos.js              – dyktowanie głosem (rozpoznawanie mowy w przeglądarce, bez AI) + podlaczMikrofon()
js/parking/             – parking myśli 💭 (model-parkingu.js czysty, parking.js przycisk i okno, udostepnione.js „Udostępnij”)
js/views/wiadomosc.js   – ekran „Napisz wiadomość”
js/wiadomosci/linki.js  – linki mailto: / sms: / wa.me (czyste funkcje)
js/wiadomosci/magazyn-wiadomosci.js – szkic wiadomości i ostatni odbiorcy
js/ai/adapter.js        – JEDYNE wejście do AI (jak storage/adapter.js); bez serwera rzuca „wymaga serwera”
js/ai/serwer.js         – zapytania do serwera AI (Cloudflare Worker) + opis interfejsu
js/ai/konfiguracja.js   – adres i token serwera (localStorage, poza kopią zapasową)
js/ai/odpowiedzi.js     – sprawdzanie odpowiedzi i teksty błędów
js/kontakty/            – „Moje kontakty” (model-kontaktow.js czysty, magazyn-kontaktow.js zapis, okno-kontaktow.js wybór)
js/storage/adapter.js   – JEDYNE wejście do danych (tu podmienimy zapis na serwer)
js/storage/indexeddb.js – zapis na urządzeniu (baza przeglądarki)
js/storage/backup.js    – kopia zapasowa JSON
icons/                  – ikony aplikacji
testy/                  – testy logiki: `node --test "testy/*.test.js"`
```

## Serwer AI (Cloudflare Workers)

Funkcje AI (streszczenia, pisanie wiadomości) działają przez mały serwer w chmurze Cloudflare.
Kod serwera: `serwer/worker.js` (jeden plik do wklejenia w panelu Cloudflare).
Instrukcja krok po kroku (konto, klucz, wdrożenie, koszty): [serwer/INSTRUKCJA.md](serwer/INSTRUKCJA.md).
Klucz API Anthropic jest wyłącznie sekretem serwera – nigdy w kodzie aplikacji.

## Publikacja przez GitHub Pages (darmowa)

Repozytorium jest prywatne. GitHub Pages dla prywatnych repozytoriów wymaga płatnego planu
(GitHub Pro). Na darmowym planie trzeba zmienić repozytorium na publiczne – wtedy kod
będzie widoczny dla innych (dane z aplikacji nie – zostają na Twoim urządzeniu).

1. Wejdź na stronę repozytorium → **Settings** → **Pages**.
2. W „Source” wybierz **Deploy from a branch**.
3. Branch: **main**, folder: **/ (root)** → **Save**.
4. Po 1–2 minutach na górze pojawi się adres, np. `https://j72pjtwztd-dev.github.io/adhd-app/`.

## Instalacja na urządzeniu

- **iPhone / iPad:** otwórz adres w Safari → „Udostępnij” → „Do ekranu początkowego”.
- **Mac:** otwórz adres w Safari → menu „Plik” → „Dodaj do Docka”.

## Uruchomienie na komputerze (dla programisty)

```
python3 -m http.server 8000
```
i otwórz `http://localhost:8000`.
