# Asystent ADHD

Osobista aplikacja (PWA) dla osoby z ADHD: zadania, kalendarz i asystent.
Działa na iPhonie, iPadzie i Macu – instalowana z Safari, działa też bez internetu.

Pełna specyfikacja: plik „04 Specyfikacja aplikacji ADHD” w projekcie.

## Etap 0 – szkielet (ten kod)

- Ekrany: Dziś, Skrzynka, Kalendarz, Więcej (na razie bez zadań).
- Tryb offline i instalacja na ekranie początkowym.
- Osobny moduł zapisu danych (teraz w przeglądarce, później własny serwer).
- Kopia zapasowa: zapis i wczytanie pliku JSON (ekran „Więcej”).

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
js/storage/adapter.js   – JEDYNE wejście do danych (tu podmienimy zapis na serwer)
js/storage/indexeddb.js – zapis na urządzeniu (baza przeglądarki)
js/storage/backup.js    – kopia zapasowa JSON
icons/                  – ikony aplikacji
```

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
