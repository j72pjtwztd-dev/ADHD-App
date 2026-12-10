// SPRAWDZANIE ODPOWIEDZI SERWERA AI – czyste funkcje (łatwe do testów).
// Serwer może się pomylić albo zwrócić coś niepełnego – tu to prostujemy,
// żeby ekran zawsze dostał ten sam kształt danych.

// Błąd AI z krótkim kodem, który ekran zamienia na zrozumiały tekst.
// `opis` = tekst błędu od serwera (po polsku) – ma pierwszeństwo przed naszym.
export class BladAI extends Error {
  constructor(kod, opis = '') {
    super(opis || kod);
    this.kod = kod;
    this.opis = opis;
  }
}

// Teksty błędów dla użytkownika (krótko, bez technicznych słów).
export const OPISY_BLEDOW = {
  'wymaga-serwera': 'To wymaga serwera AI (Więcej → ✨ Serwer AI).',
  'brak-internetu': 'Brak połączenia z serwerem AI. Sprawdź internet.',
  'zly-token': 'Serwer AI nie przyjął tokenu. Sprawdź go w „Więcej”.',
  'za-dlugo': 'Serwer AI nie odpowiedział na czas. Spróbuj jeszcze raz.',
  'zla-odpowiedz': 'Serwer AI odpowiedział w niezrozumiały sposób.',
  'blad-serwera': 'Serwer AI zgłosił błąd. Spróbuj za chwilę.'
};

export function opisBledu(blad) {
  return blad?.opis || OPISY_BLEDOW[blad?.kod] || OPISY_BLEDOW['blad-serwera'];
}

// Streszczenie: { punkty: [maks. 3 teksty], oczekiwania: tekst, termin: tekst albo '' }.
export function sprawdzStreszczenie(odp) {
  const punkty = Array.isArray(odp?.punkty)
    ? odp.punkty.map((p) => String(p ?? '').trim()).filter(Boolean).slice(0, 3)
    : [];
  const oczekiwania = String(odp?.oczekiwania ?? '').trim();
  if (!punkty.length && !oczekiwania) throw new BladAI('zla-odpowiedz');
  return { punkty, oczekiwania, termin: String(odp?.termin ?? '').trim() };
}

// Zredagowana wiadomość: serwer zwraca { tresc, temat } → my { tekst, temat }
// (temat tylko dla maila, może być '').
export function sprawdzWiadomosc(odp) {
  const tekst = String(odp?.tresc ?? '').trim();
  if (!tekst) throw new BladAI('zla-odpowiedz');
  return { tekst, temat: String(odp?.temat ?? '').trim() };
}

// Streszczenie jako zwykły tekst (np. do wstawienia w notatki).
export function streszczenieJakoTekst({ punkty, oczekiwania, termin }) {
  const linie = ['✨ Streszczenie:', ...punkty.map((p) => `• ${p}`)];
  if (oczekiwania) linie.push(`👉 Czego się ode mnie oczekuje: ${oczekiwania}`);
  if (termin) linie.push(`⏰ Termin: ${termin}`);
  return linie.join('\n');
}
