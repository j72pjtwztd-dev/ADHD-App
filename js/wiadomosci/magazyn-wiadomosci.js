// ZAPIS SZKICU WIADOMOŚCI i ostatnich odbiorców (etap 5) – przez adapter, kolekcja „ustawienia”:
//   { szkicWiadomosci: { kanal, odbiorca, nazwaOdbiorcy, temat, tresc },
//     ostatniOdbiorcy: { mail: [...], sms: [...], whatsapp: [...] } }
// Szkic zostaje po przejściu do Maila/WhatsAppa i powrocie – nic nie ginie.

import { dane, KOLEKCJE } from '../storage/adapter.js';
import { poKolei } from '../zadania/kolejka.js';
import { dopiszOdbiorce } from './linki.js';

const PUSTY_SZKIC = { kanal: 'sms', odbiorca: '', nazwaOdbiorcy: '', temat: '', tresc: '' };

export async function wczytajSzkic() {
  const u = await dane.pobierz(KOLEKCJE.ustawienia, {});
  return { ...PUSTY_SZKIC, ...(u.szkicWiadomosci || {}) };
}

export async function wczytajOdbiorcow() {
  const u = await dane.pobierz(KOLEKCJE.ustawienia, {});
  return u.ostatniOdbiorcy || {};
}

function zmienUstawienia(zmiana) {
  return poKolei(async () => {
    const u = await dane.pobierz(KOLEKCJE.ustawienia, {});
    zmiana(u);
    await dane.zapisz(KOLEKCJE.ustawienia, u);
  });
}

// szkic = null → czyści szkic
export function zapiszSzkic(szkic) {
  return zmienUstawienia((u) => { u.szkicWiadomosci = szkic; });
}

export function zapamietajOdbiorce(kanal, odbiorca) {
  return zmienUstawienia((u) => {
    u.ostatniOdbiorcy = u.ostatniOdbiorcy || {};
    u.ostatniOdbiorcy[kanal] = dopiszOdbiorce(u.ostatniOdbiorcy[kanal], odbiorca);
  });
}
