// ZAPIS „SPRAW” (etap 4) – obietnice i płatności.
// Zapis zawsze przez adapter (storage/adapter.js) i kolejkę zmian (po kolei).
// Każda zmiana zwraca funkcję „cofnij” – do przycisku „Cofnij”.
// Zlecenia do faktury to zwykłe zadania – zapisują się przez magazyn-zadan.js.

import { dane, KOLEKCJE } from '../storage/adapter.js';
import { poKolei } from '../zadania/kolejka.js';
import { utworzObietnice, utworzPlatnosc, zaplac } from './model-spraw.js';
import { dzisTekst } from '../zadania/daty.js';

// --- Wspólne pomocniki dla jednej kolekcji (lista obiektów z polem id) ---

function wczytaj(kolekcja) {
  return dane.pobierz(kolekcja, []);
}

// Dodaje element. Zwraca funkcję cofającą.
async function dodaj(kolekcja, element) {
  await poKolei(async () => {
    const lista = await wczytaj(kolekcja);
    lista.push(element);
    await dane.zapisz(kolekcja, lista);
  });
  return () => usun(kolekcja, element.id);
}

// Zmienia element funkcją `zmiana`. Zwraca funkcję cofającą (przywraca stan sprzed zmiany).
async function zmien(kolekcja, id, zmiana) {
  const przed = await poKolei(async () => {
    const lista = await wczytaj(kolekcja);
    const i = lista.findIndex((e) => e.id === id);
    if (i === -1) return null;
    const stary = structuredClone(lista[i]);
    lista[i] = zmiana(lista[i]);
    await dane.zapisz(kolekcja, lista);
    return stary;
  });
  return () => przywroc(kolekcja, przed);
}

// Usuwa element. Zwraca funkcję cofającą.
async function usun(kolekcja, id) {
  const usuniety = await poKolei(async () => {
    const lista = await wczytaj(kolekcja);
    await dane.zapisz(kolekcja, lista.filter((e) => e.id !== id));
    return lista.find((e) => e.id === id);
  });
  return () => przywroc(kolekcja, usuniety);
}

// Wstawia element z powrotem dokładnie w takim stanie, jak był.
function przywroc(kolekcja, element) {
  if (!element) return Promise.resolve();
  return poKolei(async () => {
    const lista = await wczytaj(kolekcja);
    const i = lista.findIndex((e) => e.id === element.id);
    if (i === -1) lista.push(element);
    else lista[i] = element;
    await dane.zapisz(kolekcja, lista);
  });
}

// --- OBIECAŁEM ---

export const wczytajObietnice = () => wczytaj(KOLEKCJE.obietnice);
export const dodajObietnice = (pola) => dodaj(KOLEKCJE.obietnice, utworzObietnice(pola));
export const zalatwObietnice = (id) => zmien(KOLEKCJE.obietnice, id, (o) => ({ ...o, zrobiono: dzisTekst() }));
export const usunObietnice = (id) => usun(KOLEKCJE.obietnice, id);

// --- PŁATNOŚCI ---

export const wczytajPlatnosci = () => wczytaj(KOLEKCJE.platnosci);
export const dodajPlatnosc = (pola) => dodaj(KOLEKCJE.platnosci, utworzPlatnosc(pola));
export const zaplacPlatnosc = (id) => zmien(KOLEKCJE.platnosci, id, (p) => zaplac(p));
export const usunPlatnosc = (id) => usun(KOLEKCJE.platnosci, id);
