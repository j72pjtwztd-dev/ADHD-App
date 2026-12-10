// ADAPTER AI – jedyne miejsce, przez które aplikacja korzysta z AI (jak storage/adapter.js dla danych).
//
// Ekrany wołają tylko:
//   ai.dostepne()                       → true, gdy serwer AI jest ustawiony
//   ai.streszczenie(tekst)              → { punkty: [3 teksty], oczekiwania, termin }
//   ai.zredagujWiadomosc({ tresc, kanal, odbiorca }) → { tekst, temat }
//   ai.sprawdzPolaczenie()              → true albo błąd BladAI
//
// Bez serwera każda funkcja rzuca BladAI('wymaga-serwera'), a przyciski ✨ są wyłączone.
// Serwer podłączamy w „Więcej → ✨ Serwer AI” (adres Workera + token) – bez zmian w kodzie.
// Klucz API Anthropic jest TYLKO na serwerze.

import { wczytajKonfiguracje } from './konfiguracja.js';
import { zapytaj } from './serwer.js';
import { BladAI, sprawdzStreszczenie, sprawdzWiadomosc } from './odpowiedzi.js';

// Konfiguracja albo błąd „wymaga serwera”.
function konfiguracja() {
  const k = wczytajKonfiguracje();
  if (!k) throw new BladAI('wymaga-serwera');
  return k;
}

export const ai = {
  dostepne() {
    return Boolean(wczytajKonfiguracje());
  },

  async streszczenie(tekst) {
    const odp = await zapytaj(konfiguracja(), 'streszczenie', { tekst: String(tekst ?? '') });
    return sprawdzStreszczenie(odp);
  },

  // `tresc` = to, co użytkownik napisał/podyktował (sens) – serwer robi z tego gotową wiadomość.
  async zredagujWiadomosc({ tresc, kanal, odbiorca = '' }) {
    const odp = await zapytaj(konfiguracja(), 'wiadomosc', { sens: tresc, kanal, odbiorca });
    return sprawdzWiadomosc(odp);
  },

  async sprawdzPolaczenie() {
    const odp = await zapytaj(konfiguracja(), '');
    if (!odp?.ok) throw new BladAI('zla-odpowiedz');
    return true;
  }
};
