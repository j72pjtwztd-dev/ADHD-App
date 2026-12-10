// OPERACJE NA ZADANIACH – dodawanie, odhaczanie, usuwanie, cofanie.
// Zapis zawsze przez adapter (storage/adapter.js), nigdy bezpośrednio do bazy.

import { dane, KOLEKCJE } from '../storage/adapter.js';
import { utworzZadanie } from './model.js';

// Wszystkie zadania z magazynu.
export function wczytajZadania() {
  return dane.pobierz(KOLEKCJE.zadania, []);
}

function zapiszZadania(zadania) {
  return dane.zapisz(KOLEKCJE.zadania, zadania);
}

// KOLEJKA ZMIAN – każda zmiana to: wczytaj → zmień → zapisz.
// Gdyby dwie zmiany szły naraz (np. szybkie dodanie dwóch zadań), druga
// nadpisałaby pierwszą. Dlatego wykonujemy je po kolei, jedna po drugiej.
let kolejka = Promise.resolve();
function poKolei(dzialanie) {
  const wynik = kolejka.then(dzialanie);
  kolejka = wynik.catch(() => {}); // błąd jednej zmiany nie blokuje kolejnych
  return wynik;
}

// Zmienia jedno zadanie funkcją `zmiana` i zapisuje. Zwraca zadanie sprzed zmiany (do cofania).
function zmienZadanie(id, zmiana) {
  return poKolei(async () => {
    const zadania = await wczytajZadania();
    const indeks = zadania.findIndex((z) => z.id === id);
    if (indeks === -1) return null;
    const przed = structuredClone(zadania[indeks]);
    zadania[indeks] = zmiana(zadania[indeks]);
    await zapiszZadania(zadania);
    return przed;
  });
}

// Dodaje nowe zadanie i je zwraca.
export function dodajZadanie(pola) {
  return poKolei(async () => {
    const zadania = await wczytajZadania();
    const nowe = utworzZadanie(pola);
    zadania.push(nowe);
    await zapiszZadania(zadania);
    return nowe;
  });
}

// Odhacza zadanie. Zwraca funkcję, która cofa tę zmianę.
export async function odhaczZadanie(id) {
  const przed = await zmienZadanie(id, (z) => ({
    ...z, ukonczone: true, ukonczonoO: new Date().toISOString()
  }));
  return () => przywrocZadanie(przed);
}

// Przywraca zadanie jako nieukończone (np. z listy „Ukończone”).
export async function odznaczZadanie(id) {
  const przed = await zmienZadanie(id, (z) => ({ ...z, ukonczone: false, ukonczonoO: null }));
  return () => przywrocZadanie(przed);
}

// Usuwa zadanie. Zwraca funkcję, która je przywraca.
export async function usunZadanie(id) {
  const usuniete = await poKolei(async () => {
    const zadania = await wczytajZadania();
    await zapiszZadania(zadania.filter((z) => z.id !== id));
    return zadania.find((z) => z.id === id);
  });
  return () => przywrocZadanie(usuniete);
}

// Wstawia zadanie z powrotem w dokładnie takim stanie, jak było (używane przez „Cofnij”).
function przywrocZadanie(zadanie) {
  if (!zadanie) return Promise.resolve();
  return poKolei(async () => {
    const zadania = await wczytajZadania();
    const indeks = zadania.findIndex((z) => z.id === zadanie.id);
    if (indeks === -1) zadania.push(zadanie);
    else zadania[indeks] = zadanie;
    await zapiszZadania(zadania);
  });
}
