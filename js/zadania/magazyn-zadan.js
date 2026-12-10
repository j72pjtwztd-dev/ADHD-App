// OPERACJE NA ZADANIACH – dodawanie, odhaczanie, usuwanie, cofanie.
// Zapis zawsze przez adapter (storage/adapter.js), nigdy bezpośrednio do bazy.

import { dane, KOLEKCJE } from '../storage/adapter.js';
import { utworzZadanie, nastepneWystapienie, zapiszWynik } from './model.js';
import { poKolei } from './kolejka.js';
import { dodajCzasPracy } from '../skupienie/czas.js';

// Wszystkie zadania z magazynu.
export function wczytajZadania() {
  return dane.pobierz(KOLEKCJE.zadania, []);
}

function zapiszZadania(zadania) {
  return dane.zapisz(KOLEKCJE.zadania, zadania);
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

// Odhacza zadanie z wynikiem: "zrobione" (domyślnie), "czesciowo" albo "zaplanowane".
// Tylko „zrobione” naprawdę kończy zadanie (a przy cyklicznym tworzy następne wystąpienie);
// pozostałe wyniki zostawiają je na liście i zapisują postęp.
// Zwraca { cofnij, nastepne } – funkcję cofającą i ewentualne nowe zadanie.
export function odhaczZadanie(id, wynik = 'zrobione') {
  return poKolei(async () => {
    const zadania = await wczytajZadania();
    const indeks = zadania.findIndex((z) => z.id === id);
    if (indeks === -1) return { cofnij: async () => {}, nastepne: null };
    const przed = structuredClone(zadania[indeks]);
    zadania[indeks] = zapiszWynik(przed, wynik);

    const nastepne = wynik === 'zrobione' ? nastepneWystapienie(przed) : null;
    if (nastepne) zadania.push(nastepne);
    await zapiszZadania(zadania);

    // Cofnięcie: przywróć zadanie i usuń utworzone następne wystąpienie
    const cofnij = async () => {
      if (nastepne) await usunZadanie(nastepne.id);
      await przywrocZadanie(przed);
    };
    return { cofnij, nastepne };
  });
}

// Zapisuje zmienione pola zadania (np. z ekranu szczegółów).
export function zapiszPola(id, pola) {
  return zmienZadanie(id, (z) => ({ ...z, ...pola }));
}

// Dolicza czas pracy z trybu „Jedna rzecz” (w sekundach).
export function dodajCzas(id, sekundy) {
  return zmienZadanie(id, (z) => dodajCzasPracy(z, sekundy));
}

// Jedno zadanie po id (albo undefined).
export async function wczytajZadanie(id) {
  return (await wczytajZadania()).find((z) => z.id === id);
}

// Przenosi wszystkie zadania z danej listy do Skrzynki (gdy lista jest usuwana).
export function przeniesDoSkrzynki(listaId) {
  return poKolei(async () => {
    const zadania = await wczytajZadania();
    await zapiszZadania(zadania.map((z) => (z.listaId === listaId ? { ...z, listaId: 'skrzynka' } : z)));
  });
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
