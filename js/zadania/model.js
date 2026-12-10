// MODEL ZADANIA – czyste funkcje (bez zapisu, bez wyglądu), łatwe do testowania.
//
// Jedno zadanie wygląda tak:
// {
//   id: "z-...",            // unikalny identyfikator
//   tytul: "Dentysta",
//   notatki: "",
//   data: "2026-12-11",     // albo null (bez daty)
//   godzina: "10:00",       // albo null
//   czasMin: 30,            // szacowany czas trwania w minutach, albo null
//   priorytet: 0,           // 0 brak, 1 niski, 2 średni, 3 wysoki
//   listaId: "skrzynka",    // "skrzynka" albo id własnej listy
//   podzadania: [],         // [{ id, tytul, zrobione }]
//   powtarzanie: null,      // null | "codziennie" | "dni-robocze" | "co-tydzien" | "co-miesiac"
//   ukonczone: false,
//   ukonczonoO: null,       // kiedy odhaczono (ISO), albo null
//   utworzono: "2026-12-10T16:00:00.000Z"
// }

import { dzisTekst, dodajDni, zTekstu, naTekst } from './daty.js';

export const SKRZYNKA = 'skrzynka';

// Nowy identyfikator – czas + losowa końcówka, wystarczy dla jednej osoby.
export function noweId(przedrostek = 'z') {
  return `${przedrostek}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

// Tworzy nowe zadanie z wartościami domyślnymi. `pola` nadpisują domyślne.
export function utworzZadanie(pola = {}) {
  return {
    id: noweId(),
    tytul: '',
    notatki: '',
    data: null,
    godzina: null,
    czasMin: null,
    priorytet: 0,
    listaId: SKRZYNKA,
    podzadania: [],
    powtarzanie: null,
    ukonczone: false,
    ukonczonoO: null,
    utworzono: new Date().toISOString(),
    ...pola
  };
}

// Kolejność na liście: najpierw z datą (wcześniejsze wyżej), potem godzina,
// potem wyższy priorytet, na końcu kolejność dodania.
export function porownaj(a, b) {
  if (a.data !== b.data) {
    if (!a.data) return 1;
    if (!b.data) return -1;
    return a.data < b.data ? -1 : 1;
  }
  if (a.godzina !== b.godzina) {
    if (!a.godzina) return 1;
    if (!b.godzina) return -1;
    return a.godzina < b.godzina ? -1 : 1;
  }
  if (a.priorytet !== b.priorytet) return b.priorytet - a.priorytet;
  return a.utworzono < b.utworzono ? -1 : 1;
}

// Czy zadanie jest zaległe (termin minął, nieodhaczone).
export function czyZalegle(zadanie, dzis = dzisTekst()) {
  return !zadanie.ukonczone && !!zadanie.data && zadanie.data < dzis;
}

// LISTY INTELIGENTNE – każda ma nazwę, ikonę, filtr i datę dla nowo dodanych zadań.
// `dzis` przekazujemy z zewnątrz, żeby testy mogły ustawić dowolny dzień.
export const LISTY_INTELIGENTNE = [
  {
    id: 'skrzynka', nazwa: 'Skrzynka', ikona: '📥',
    filtr: (z) => !z.ukonczone && z.listaId === SKRZYNKA,
    dataNowego: () => null
  },
  {
    id: 'dzis', nazwa: 'Dziś', ikona: '☀️',
    // Dziś + zaległe, żeby nic nie „zniknęło” po terminie
    filtr: (z, dzis) => !z.ukonczone && !!z.data && z.data <= dzis,
    dataNowego: (dzis) => dzis
  },
  {
    id: 'jutro', nazwa: 'Jutro', ikona: '🌅',
    filtr: (z, dzis) => !z.ukonczone && z.data === dodajDni(dzis, 1),
    dataNowego: (dzis) => dodajDni(dzis, 1)
  },
  {
    id: 'tydzien', nazwa: 'Następne 7 dni', ikona: '🗓️',
    filtr: (z, dzis) => !z.ukonczone && !!z.data && z.data <= dodajDni(dzis, 6),
    dataNowego: (dzis) => dzis
  },
  {
    id: 'wszystkie', nazwa: 'Wszystkie', ikona: '📋',
    filtr: (z) => !z.ukonczone,
    dataNowego: () => null
  },
  {
    id: 'ukonczone', nazwa: 'Ukończone', ikona: '✅',
    filtr: (z) => z.ukonczone,
    dataNowego: null // tu nie dodajemy nowych zadań
  }
];

export function znajdzListeInteligentna(id) {
  return LISTY_INTELIGENTNE.find((l) => l.id === id);
}

// Zadania widoczne na danej liście inteligentnej, już posortowane.
export function zadaniaListy(idListy, zadania, dzis = dzisTekst()) {
  const lista = znajdzListeInteligentna(idListy);
  if (!lista) return [];
  const wynik = zadania.filter((z) => lista.filtr(z, dzis));
  if (idListy === 'ukonczone') {
    // Ostatnio odhaczone na górze
    return wynik.sort((a, b) => (a.ukonczonoO < b.ukonczonoO ? 1 : -1));
  }
  return wynik.sort(porownaj);
}

// POWTARZANIE – dostępne rodzaje (klucz zapisywany w zadaniu → nazwa dla człowieka).
export const POWTARZANIE = {
  'codziennie': 'Codziennie',
  'dni-robocze': 'W dni robocze (pn–pt)',
  'co-tydzien': 'Co tydzień',
  'co-miesiac': 'Co miesiąc'
};

export const PRIORYTETY = { 0: 'Brak', 1: 'Niski', 2: 'Średni', 3: 'Wysoki' };

// Następna data dla zadania cyklicznego, licząc od daty `od` ("RRRR-MM-DD").
export function nastepnaData(od, rodzaj) {
  switch (rodzaj) {
    case 'codziennie':
      return dodajDni(od, 1);
    case 'dni-robocze': {
      // Następny dzień od poniedziałku do piątku (0 = niedziela, 6 = sobota)
      let data = dodajDni(od, 1);
      while ([0, 6].includes(zTekstu(data).getDay())) data = dodajDni(data, 1);
      return data;
    }
    case 'co-tydzien':
      return dodajDni(od, 7);
    case 'co-miesiac': {
      // Ten sam dzień w następnym miesiącu; 31.01 → 28/29.02 (ostatni dzień miesiąca)
      const d = zTekstu(od);
      const dzien = d.getDate();
      const ostatniDzien = new Date(d.getFullYear(), d.getMonth() + 2, 0).getDate();
      return naTekst(new Date(d.getFullYear(), d.getMonth() + 1, Math.min(dzien, ostatniDzien)));
    }
    default:
      return null;
  }
}

// Tworzy następne wystąpienie zadania cyklicznego (albo null, gdy zadanie się nie powtarza).
// Liczymy od terminu zadania; jeśli go nie ma – od dziś. Jeśli wyszłaby data
// w przeszłości (zadanie było zaległe), przesuwamy aż do dziś lub później –
// bez „długu” z zaległych powtórzeń.
export function nastepneWystapienie(zadanie, dzis = dzisTekst()) {
  if (!zadanie.powtarzanie) return null;
  let data = nastepnaData(zadanie.data || dzis, zadanie.powtarzanie);
  while (data < dzis) data = nastepnaData(data, zadanie.powtarzanie);
  return utworzZadanie({
    ...structuredClone(zadanie),
    id: noweId(),
    data,
    ukonczone: false,
    ukonczonoO: null,
    utworzono: new Date().toISOString(),
    podzadania: zadanie.podzadania.map((p) => ({ ...p, zrobione: false }))
  });
}

// Postęp podzadań, np. { zrobione: 2, wszystkie: 5 } – albo null, gdy ich nie ma.
export function postepPodzadan(zadanie) {
  const p = zadanie.podzadania || [];
  if (p.length === 0) return null;
  return { zrobione: p.filter((x) => x.zrobione).length, wszystkie: p.length };
}
