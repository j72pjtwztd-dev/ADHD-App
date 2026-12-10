// ADAPTER ZAPISU DANYCH – jedyne miejsce, przez które aplikacja zapisuje i czyta dane.
//
// Reszta aplikacji NIE wie, gdzie leżą dane. Woła tylko:
//   dane.pobierz('zadania')            → lista zadań
//   dane.zapisz('zadania', lista)      → zapis listy
//   dane.pobierzWszystko()             → wszystko (do kopii zapasowej)
//   dane.zastapWszystko(obiekt)        → wczytanie kopii zapasowej
//
// Teraz dane są w przeglądarce (IndexedDB).
// Docelowo: dopisujemy plik np. storage/serwer.js z tymi samymi funkcjami
// i zmieniamy tylko jedną linijkę poniżej (aktywnyMagazyn).

import { magazynIndexedDB } from './indexeddb.js';

// Kolekcje danych w aplikacji (na razie puste – wypełnią je kolejne etapy).
export const KOLEKCJE = {
  zadania: 'zadania',
  listy: 'listy',
  ustawienia: 'ustawienia',
  obietnice: 'obietnice',   // ETAP 4: lista „Obiecałem”
  platnosci: 'platnosci',   // ETAP 4: płatności (także cykliczne)
  kontakty: 'kontakty'      // ETAP 5: „Moje kontakty” (imię, telefon, e-mail)
};

// <-- TU zmienimy magazyn, gdy powstanie własny serwer.
const aktywnyMagazyn = magazynIndexedDB;

// Prośba do przeglądarki, żeby nie kasowała danych przy braku miejsca
// (ważne zwłaszcza na iPhonie). Jeśli się nie uda – nic się nie dzieje.
async function poprosOTrwalyZapis() {
  try {
    if (navigator.storage?.persist) await navigator.storage.persist();
  } catch { /* brak wsparcia – pomijamy */ }
}
poprosOTrwalyZapis();

export const dane = {
  nazwaMagazynu: aktywnyMagazyn.nazwa,

  // Zwraca dane kolekcji; jeśli ich jeszcze nie ma, zwraca wartość domyślną.
  async pobierz(kolekcja, domyslnie = []) {
    const wynik = await aktywnyMagazyn.pobierz(kolekcja);
    return wynik === undefined ? domyslnie : wynik;
  },

  zapisz(kolekcja, wartosc) {
    return aktywnyMagazyn.zapisz(kolekcja, wartosc);
  },

  pobierzWszystko() {
    return aktywnyMagazyn.pobierzWszystko();
  },

  zastapWszystko(obiekt) {
    return aktywnyMagazyn.zastapWszystko(obiekt);
  }
};
