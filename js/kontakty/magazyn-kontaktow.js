// ZAPIS „MOICH KONTAKTÓW” – przez adapter danych (kolekcja „kontakty”), więc są w kopii zapasowej
// i kiedyś zsynchronizują się z serwerem.

import { dane, KOLEKCJE } from '../storage/adapter.js';
import { poKolei } from '../zadania/kolejka.js';
import { dopiszKontakt } from './model-kontaktow.js';

export function wczytajKontakty() {
  return dane.pobierz(KOLEKCJE.kontakty, []);
}

// Dodaje (albo uzupełnia istniejący). Zwraca zapisany kontakt.
export function zapiszKontakt(kontakt) {
  return poKolei(async () => {
    const lista = dopiszKontakt(await wczytajKontakty(), kontakt);
    await dane.zapisz(KOLEKCJE.kontakty, lista);
    return lista.find((k) => k.id === kontakt.id) || lista.find((k) => k.imie === kontakt.imie) || kontakt;
  });
}

export function usunKontakt(id) {
  return poKolei(async () => {
    const lista = await wczytajKontakty();
    await dane.zapisz(KOLEKCJE.kontakty, lista.filter((k) => k.id !== id));
  });
}
