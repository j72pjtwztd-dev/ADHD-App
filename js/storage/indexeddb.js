// Zapis danych w IndexedDB – lokalnej bazie danych przeglądarki.
//
// Dane zostają na tym urządzeniu (iPhone, iPad lub Mac osobno).
// To jest jeden z "magazynów" dla adaptera (patrz adapter.js).
// Każdy magazyn ma te same 4 funkcje: pobierz, zapisz, pobierzWszystko, zastapWszystko.
// Dzięki temu później dopiszemy magazyn "serwer" bez zmiany reszty aplikacji.

const NAZWA_BAZY = 'asystent-adhd';
const WERSJA_BAZY = 1;
const TABELA = 'kolekcje'; // jedna tabela: klucz = nazwa kolekcji, wartość = dane

// Otwiera bazę (tworzy ją przy pierwszym uruchomieniu).
function otworzBaze() {
  return new Promise((ok, blad) => {
    const prosba = indexedDB.open(NAZWA_BAZY, WERSJA_BAZY);
    prosba.onupgradeneeded = () => {
      const baza = prosba.result;
      if (!baza.objectStoreNames.contains(TABELA)) baza.createObjectStore(TABELA);
    };
    prosba.onsuccess = () => ok(prosba.result);
    prosba.onerror = () => blad(prosba.error);
  });
}

// Pomocnik: wykonuje jedną operację na tabeli i zwraca wynik.
async function operacja(tryb, dzialanie) {
  const baza = await otworzBaze();
  return new Promise((ok, blad) => {
    const transakcja = baza.transaction(TABELA, tryb);
    const tabela = transakcja.objectStore(TABELA);
    const wynik = dzialanie(tabela);
    transakcja.oncomplete = () => { baza.close(); ok(wynik?.result); };
    transakcja.onerror = () => { baza.close(); blad(transakcja.error); };
  });
}

export const magazynIndexedDB = {
  nazwa: 'Na tym urządzeniu',

  // Zwraca dane jednej kolekcji (np. "zadania") albo undefined, jeśli ich nie ma.
  pobierz(kolekcja) {
    return operacja('readonly', (t) => t.get(kolekcja));
  },

  // Zapisuje całą kolekcję.
  zapisz(kolekcja, wartosc) {
    return operacja('readwrite', (t) => { t.put(wartosc, kolekcja); });
  },

  // Zwraca wszystkie kolekcje jako jeden obiekt: { zadania: [...], listy: [...], ... }
  async pobierzWszystko() {
    const baza = await otworzBaze();
    return new Promise((ok, blad) => {
      const wynik = {};
      const transakcja = baza.transaction(TABELA, 'readonly');
      const kursor = transakcja.objectStore(TABELA).openCursor();
      kursor.onsuccess = () => {
        const k = kursor.result;
        if (k) { wynik[k.key] = k.value; k.continue(); }
      };
      transakcja.oncomplete = () => { baza.close(); ok(wynik); };
      transakcja.onerror = () => { baza.close(); blad(transakcja.error); };
    });
  },

  // Usuwa wszystko i wpisuje podane kolekcje (używane przy imporcie kopii).
  zastapWszystko(dane) {
    return operacja('readwrite', (t) => {
      t.clear();
      for (const [kolekcja, wartosc] of Object.entries(dane)) t.put(wartosc, kolekcja);
    });
  }
};
