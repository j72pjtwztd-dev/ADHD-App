// MODEL „SPRAW” (etap 4) – czyste funkcje (bez zapisu, bez wyglądu), łatwe do testowania.
//
// Trzy rodzaje spraw:
//
// 1. OBIETNICA („Obiecałem”) – kolekcja „obietnice”:
//    { id: "o-...", tekst: "Oddzwonić do Kowalskiego", telefon: "600100200" | "",
//      obiecano: "2026-12-10", zrobiono: null | "2026-12-12" }
//
// 2. PŁATNOŚĆ – kolekcja „platnosci”:
//    { id: "p-...", nazwa: "Czynsz", kwota: 1200 | null, termin: "2026-12-15",
//      powtarzanie: null | "co-tydzien" | "co-miesiac" | "co-kwartal" | "co-rok",
//      dzien: 15,            // dzień miesiąca z pierwszego terminu (żeby 31 nie „zjechało” na 28 na stałe)
//      zaplacona: false,     // true tylko dla jednorazowej po zapłaceniu
//      historia: [{ termin, zaplacono, kwota }] }
//
// 3. ZLECENIE DO ZAFAKTUROWANIA – to zwykłe zadanie z polem zlecenie: true.
//    Po odhaczeniu („Zrobione”) samo trafia na listę „Do faktury”, aż oznaczysz
//    fakturaWystawiona: "RRRR-MM-DD". Pole kwotaZlecenia (zł) jest opcjonalne.

import { dzisTekst, dodajDni, zTekstu, naTekst } from '../zadania/daty.js';
import { noweId } from '../zadania/model.js';

// Ile pełnych dni minęło od daty "RRRR-MM-DD" do dziś (ujemne = w przyszłości).
export function dniOd(data, dzis = dzisTekst()) {
  return Math.round((zTekstu(dzis) - zTekstu(data)) / 86400000);
}

// Polska odmiana „dzień / dni”.
export function dniSlownie(n) {
  return n === 1 ? '1 dzień' : `${n} dni`;
}

// ===================== 1. OBIECAŁEM =====================

export function utworzObietnice({ tekst, telefon = '' }, dzis = dzisTekst()) {
  return { id: noweId('o'), tekst, telefon, obiecano: dzis, zrobiono: null };
}

// Licznik przy obietnicy – spokojnie, bez wyrzutów: „od dziś”, „od wczoraj”, „od 5 dni”.
export function opisObietnicy(obiecano, dzis = dzisTekst()) {
  const dni = dniOd(obiecano, dzis);
  if (dni <= 0) return 'od dziś';
  if (dni === 1) return 'od wczoraj';
  return `od ${dni} dni`;
}

// Otwarte obietnice – najdłużej czekające na górze.
export function otwarteObietnice(obietnice) {
  return obietnice.filter((o) => !o.zrobiono).sort((a, b) => (a.obiecano < b.obiecano ? -1 : 1));
}

// Ile obietnic załatwiono w ostatnich 7 dniach (licz postęp, nie zaległości).
export function zrobioneWTygodniu(obietnice, dzis = dzisTekst()) {
  const od = dodajDni(dzis, -6);
  return obietnice.filter((o) => o.zrobiono && o.zrobiono >= od).length;
}

// Numer telefonu do linku tel:/sms: – tylko cyfry i „+”.
export function numerDoLinku(telefon) {
  return String(telefon || '').replace(/[^\d+]/g, '');
}

// ===================== 2. PŁATNOŚCI =====================

export const POWTARZANIE_PLATNOSCI = {
  'co-tydzien': 'Co tydzień',
  'co-miesiac': 'Co miesiąc',
  'co-kwartal': 'Co kwartał',
  'co-rok': 'Co rok'
};

export function utworzPlatnosc({ nazwa, kwota = null, termin, powtarzanie = null }) {
  return {
    id: noweId('p'), nazwa, kwota, termin, powtarzanie,
    dzien: zTekstu(termin).getDate(),
    zaplacona: false,
    historia: []
  };
}

// Data przesunięta o `miesiace`, z dniem `dzien` (albo ostatnim dniem miesiąca, gdy krótszy).
// Np. 31.01 + 1 miesiąc → 28.02, a potem dalej 31.03 (bo pamiętamy dzien = 31).
function dodajMiesiace(tekst, miesiace, dzien) {
  const d = zTekstu(tekst);
  const rok = d.getFullYear();
  const miesiac = d.getMonth() + miesiace;
  const ostatni = new Date(rok, miesiac + 1, 0).getDate();
  return naTekst(new Date(rok, miesiac, Math.min(dzien, ostatni)));
}

// Następny termin płatności cyklicznej (albo null dla jednorazowej).
export function nastepnyTermin(platnosc, od = platnosc.termin) {
  const dzien = platnosc.dzien || zTekstu(platnosc.termin).getDate();
  switch (platnosc.powtarzanie) {
    case 'co-tydzien': return dodajDni(od, 7);
    case 'co-miesiac': return dodajMiesiace(od, 1, dzien);
    case 'co-kwartal': return dodajMiesiace(od, 3, dzien);
    case 'co-rok': return dodajMiesiace(od, 12, dzien);
    default: return null;
  }
}

// Oznacza bieżący termin jako zapłacony. Zwraca nową płatność (bez zapisu).
// Cykliczna przechodzi na następny termin – UWAGA: bez pomijania zaległych
// (inaczej niż przy zadaniach), bo niezapłacony rachunek to prawdziwy dług.
export function zaplac(platnosc, dzis = dzisTekst()) {
  const historia = [...(platnosc.historia || []), { termin: platnosc.termin, zaplacono: dzis, kwota: platnosc.kwota }];
  const nastepny = nastepnyTermin(platnosc);
  if (nastepny) return { ...platnosc, historia, termin: nastepny };
  return { ...platnosc, historia, zaplacona: true };
}

// Niezapłacone płatności – najbliższy termin na górze.
export function doZaplaty(platnosci) {
  return platnosci.filter((p) => !p.zaplacona).sort((a, b) => (a.termin < b.termin ? -1 : 1));
}

// Opis terminu: „dziś”, „jutro”, „za 5 dni”, „termin minął 2 dni temu”.
export function opisTerminu(termin, dzis = dzisTekst()) {
  const dni = -dniOd(termin, dzis);
  if (dni === 0) return 'dziś';
  if (dni === 1) return 'jutro';
  if (dni > 1) return `za ${dni} dni`;
  if (dni === -1) return 'termin minął wczoraj';
  return `termin minął ${-dni} dni temu`;
}

// Płatności „na teraz”: po terminie albo w ciągu `dni` dni.
export function bliskiePlatnosci(platnosci, dzis = dzisTekst(), dni = 7) {
  const granica = dodajDni(dzis, dni);
  return doZaplaty(platnosci).filter((p) => p.termin <= granica);
}

// Suma do zapłaty do końca bieżącego miesiąca (z zaległymi i kolejnymi wystąpieniami
// cyklicznych, np. czterema tygodniowymi). Płatności bez kwoty pomijamy.
export function sumaDoKoncaMiesiaca(platnosci, dzis = dzisTekst()) {
  const d = zTekstu(dzis);
  const koniec = naTekst(new Date(d.getFullYear(), d.getMonth() + 1, 0));
  let suma = 0;
  for (const p of doZaplaty(platnosci)) {
    if (!p.kwota) continue;
    let termin = p.termin;
    while (termin && termin <= koniec) {
      suma += p.kwota;
      termin = nastepnyTermin(p, termin);
    }
  }
  return Math.round(suma * 100) / 100;
}

// Kwota po polsku, np. „1 200,00 zł”.
export function kwotaSlownie(kwota) {
  if (kwota === null || kwota === undefined || kwota === '') return '';
  return new Intl.NumberFormat('pl-PL', { style: 'currency', currency: 'PLN' }).format(kwota);
}

// Kwota wpisana przez użytkownika: „1200”, „1 200,50”, „99.9 zł” → liczba albo null.
export function wczytajKwote(tekst) {
  const czysty = String(tekst || '').replace(/[^\d,.-]/g, '').replace(',', '.');
  const liczba = Number.parseFloat(czysty);
  return Number.isFinite(liczba) && liczba > 0 ? Math.round(liczba * 100) / 100 : null;
}

// ===================== 3. DO FAKTURY =====================

// Zakończone zlecenia bez wystawionej faktury – najdawniej zakończone na górze.
export function doZafakturowania(zadania) {
  return zadania
    .filter((z) => z.zlecenie && z.ukonczone && !z.fakturaWystawiona)
    .sort((a, b) => (a.ukonczonoO < b.ukonczonoO ? -1 : 1));
}

// Faktury wystawione w ostatnich 30 dniach (do podglądu i ewentualnego cofnięcia).
export function ostatnioZafakturowane(zadania, dzis = dzisTekst()) {
  const od = dodajDni(dzis, -30);
  return zadania
    .filter((z) => z.zlecenie && z.fakturaWystawiona && z.fakturaWystawiona >= od)
    .sort((a, b) => (a.fakturaWystawiona < b.fakturaWystawiona ? 1 : -1));
}

// Dzień zakończenia zlecenia ("RRRR-MM-DD", czas lokalny) z pola ukonczonoO (ISO).
export function dzienZakonczenia(zadanie) {
  return zadanie.ukonczonoO ? naTekst(new Date(zadanie.ukonczonoO)) : null;
}
