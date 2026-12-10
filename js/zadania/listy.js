// WŁASNE LISTY – np. „Firma”, „Dom”. Każda ma nazwę i kolor.
// Jedna lista: { id: "l-...", nazwa: "Firma", kolor: "#c8453a" }
// Zapis przez adapter, kolekcja „listy”.

import { dane, KOLEKCJE } from '../storage/adapter.js';
import { noweId } from './model.js';
import { poKolei } from './kolejka.js';
import { przeniesDoSkrzynki } from './magazyn-zadan.js';

// Spokojne kolory do wyboru (czytelne w trybie jasnym i ciemnym).
export const KOLORY = ['#c8453a', '#d49a1f', '#3f9a5a', '#2f8f9d', '#4a7fc1', '#8a5ac1', '#c15a96', '#7a7f87'];

export function wczytajListy() {
  return dane.pobierz(KOLEKCJE.listy, []);
}

export async function wczytajListe(id) {
  return (await wczytajListy()).find((l) => l.id === id);
}

export function dodajListe(nazwa, kolor = KOLORY[0]) {
  return poKolei(async () => {
    const listy = await wczytajListy();
    const nowa = { id: noweId('l'), nazwa, kolor };
    listy.push(nowa);
    await dane.zapisz(KOLEKCJE.listy, listy);
    return nowa;
  });
}

export function zmienListe(id, pola) {
  return poKolei(async () => {
    const listy = await wczytajListy();
    await dane.zapisz(KOLEKCJE.listy, listy.map((l) => (l.id === id ? { ...l, ...pola } : l)));
  });
}

// Usuwa listę. Zadania z niej NIE znikają – trafiają do Skrzynki.
export async function usunListe(id) {
  await przeniesDoSkrzynki(id);
  await poKolei(async () => {
    const listy = await wczytajListy();
    await dane.zapisz(KOLEKCJE.listy, listy.filter((l) => l.id !== id));
  });
}
