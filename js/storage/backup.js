// KOPIA ZAPASOWA – eksport i import wszystkich danych jako plik JSON.
//
// Plik kopii wygląda tak:
// {
//   "aplikacja": "asystent-adhd",
//   "wersjaKopii": 1,
//   "utworzono": "2026-12-10T16:00:00.000Z",
//   "dane": { "zadania": [...], "listy": [...], "ustawienia": {...} }
// }

import { dane } from './adapter.js';

const ZNACZNIK_APLIKACJI = 'asystent-adhd';
const WERSJA_KOPII = 1;

// Tworzy plik kopii i pobiera go na urządzenie (na iPhonie: okno „Zapisz w Plikach”).
export async function eksportujKopie() {
  const kopia = {
    aplikacja: ZNACZNIK_APLIKACJI,
    wersjaKopii: WERSJA_KOPII,
    utworzono: new Date().toISOString(),
    dane: await dane.pobierzWszystko()
  };

  const tekst = JSON.stringify(kopia, null, 2);
  const plik = new Blob([tekst], { type: 'application/json' });
  const nazwa = `asystent-kopia-${new Date().toISOString().slice(0, 10)}.json`;

  // Pobranie pliku przez tymczasowy link
  const adres = URL.createObjectURL(plik);
  const link = document.createElement('a');
  link.href = adres;
  link.download = nazwa;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(adres), 1000);
  return nazwa;
}

// Sprawdza plik kopii i zwraca dane albo rzuca błąd z prostym opisem.
export function sprawdzKopie(tekst) {
  let kopia;
  try {
    kopia = JSON.parse(tekst);
  } catch {
    throw new Error('To nie jest plik kopii (zły format).');
  }
  if (kopia?.aplikacja !== ZNACZNIK_APLIKACJI || typeof kopia.dane !== 'object' || kopia.dane === null) {
    throw new Error('Ten plik nie jest kopią tej aplikacji.');
  }
  if (kopia.wersjaKopii > WERSJA_KOPII) {
    throw new Error('Kopia pochodzi z nowszej wersji aplikacji. Najpierw zaktualizuj aplikację.');
  }
  return kopia;
}

// Wczytuje kopię z wybranego pliku i ZASTĘPUJE obecne dane.
export async function importujKopie(plik) {
  const tekst = await plik.text();
  const kopia = sprawdzKopie(tekst);
  await dane.zastapWszystko(kopia.dane);
  return kopia;
}
