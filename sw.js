// Service worker – pozwala aplikacji działać bez internetu (offline).
//
// Jak to działa:
// 1. Przy instalacji zapisuje w pamięci przeglądarki wszystkie pliki aplikacji.
// 2. Przy każdym otwarciu najpierw podaje pliki z pamięci (szybko, także offline),
//    a w tle pobiera nowsze wersje z internetu.
//
// WAŻNE: po każdej zmianie plików aplikacji zwiększ numer WERSJA,
// wtedy telefon pobierze nową wersję.

const WERSJA = 'v17';
const NAZWA_PAMIECI = `asystent-adhd-${WERSJA}`;

// Lista plików potrzebnych do działania offline (ścieżki względne – działa też na GitHub Pages).
const PLIKI = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/style.css',
  './css/motyw.css',
  './js/app.js',
  './js/ui.js',
  './js/storage/adapter.js',
  './js/storage/indexeddb.js',
  './js/storage/backup.js',
  './js/views/dzis.js',
  './js/views/zadania.js',
  './js/views/zadanie.js',
  './js/zadania/kolejka.js',
  './js/zadania/szybkie-dodawanie.js',
  './js/zadania/listy.js',
  './js/zadania/okno-listy.js',
  './js/zadania/daty.js',
  './js/zadania/model.js',
  './js/zadania/magazyn-zadan.js',
  './js/zadania/lista-zadan.js',
  './js/zadania/okno-odhaczenia.js',
  './js/glos.js',
  './js/views/skupienie.js',
  './js/skupienie/czas.js',
  './js/zadania/energia-terminy.js',
  './js/zadania/energia-teraz.js',
  './js/views/kalendarz.js',
  './js/kalendarz/siatka.js',
  './js/kalendarz/plan-dnia.js',
  './js/kalendarz/okno-nowego.js',
  './js/kalendarz/przeciaganie.js',
  './js/kalendarz/ics.js',
  './js/kalendarz/eksport-ics.js',
  './js/views/wiecej.js',
  './js/views/sprawy.js',
  './js/sprawy/model-spraw.js',
  './js/sprawy/magazyn-spraw.js',
  './js/sprawy/karta-spraw.js',
  './js/parking/model-parkingu.js',
  './js/parking/parking.js',
  './js/parking/udostepnione.js',
  './js/wiadomosci/linki.js',
  './js/wiadomosci/magazyn-wiadomosci.js',
  './js/views/wiadomosc.js',
  './js/ai/adapter.js',
  './js/ai/konfiguracja.js',
  './js/ai/odpowiedzi.js',
  './js/ai/serwer.js',
  './js/kontakty/model-kontaktow.js',
  './js/kontakty/magazyn-kontaktow.js',
  './js/kontakty/okno-kontaktow.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png'
];

// Instalacja: zapisujemy pliki w pamięci.
self.addEventListener('install', (zdarzenie) => {
  zdarzenie.waitUntil(
    caches.open(NAZWA_PAMIECI)
      // cache: 'reload' – pobieramy prosto z serwera, z pominięciem pamięci podręcznej
      // przeglądarki (GitHub Pages trzyma pliki do 10 min – bez tego nowa wersja
      // mogłaby zapisać stare pliki).
      .then((pamiec) => pamiec.addAll(PLIKI.map((plik) => new Request(plik, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

// Aktywacja: usuwamy stare wersje pamięci.
self.addEventListener('activate', (zdarzenie) => {
  zdarzenie.waitUntil(
    caches.keys()
      .then((nazwy) => Promise.all(
        nazwy.filter((n) => n !== NAZWA_PAMIECI).map((n) => caches.delete(n))
      ))
      .then(() => self.clients.claim())
  );
});

// Pobieranie plików: najpierw z pamięci, w tle odświeżamy z internetu.
self.addEventListener('fetch', (zdarzenie) => {
  const zadanie = zdarzenie.request;
  // Obsługujemy tylko zwykłe pobieranie plików z naszej strony.
  if (zadanie.method !== 'GET' || new URL(zadanie.url).origin !== self.location.origin) return;

  zdarzenie.respondWith(
    caches.open(NAZWA_PAMIECI).then(async (pamiec) => {
      const zPamieci = await pamiec.match(zadanie, { ignoreSearch: true });
      const zSieci = fetch(zadanie)
        .then((odpowiedz) => {
          if (odpowiedz.ok) pamiec.put(zadanie, odpowiedz.clone());
          return odpowiedz;
        })
        .catch(() => zPamieci); // brak internetu – zostajemy przy wersji z pamięci
      return zPamieci || zSieci;
    })
  );
});
