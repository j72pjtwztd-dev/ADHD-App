// KALENDARZ – czyste funkcje (bez wyglądu i zapisu), łatwe do testowania.
// Daty jak w całej aplikacji: tekst "RRRR-MM-DD", godziny "GG:MM".

import { dodajDni, zTekstu, naTekst } from '../zadania/daty.js';

// Tydzień zaczyna się w poniedziałek (jak w Polsce).
export function poczatekTygodnia(data) {
  const dzienTygodnia = (zTekstu(data).getDay() + 6) % 7; // 0 = poniedziałek
  return dodajDni(data, -dzienTygodnia);
}

// 7 dni tygodnia, w którym leży `data` (od poniedziałku).
export function dniTygodnia(data) {
  const start = poczatekTygodnia(data);
  return Array.from({ length: 7 }, (_, i) => dodajDni(start, i));
}

// Siatka miesiąca: pełne tygodnie (pn–nd) od tygodnia z 1. dniem do tygodnia z ostatnim.
// Zwraca tablicę tygodni, każdy to 7 dat.
export function tygodnieMiesiaca(data) {
  const d = zTekstu(data);
  const pierwszy = naTekst(new Date(d.getFullYear(), d.getMonth(), 1));
  const ostatni = naTekst(new Date(d.getFullYear(), d.getMonth() + 1, 0));
  const tygodnie = [];
  let start = poczatekTygodnia(pierwszy);
  while (start <= ostatni) {
    tygodnie.push(dniTygodnia(start));
    start = dodajDni(start, 7);
  }
  return tygodnie;
}

// Przesunięcie okresu: o dzień, tydzień albo miesiąc (kierunek -1 lub +1).
export function przesun(data, widok, kierunek) {
  if (widok === 'dzien') return dodajDni(data, kierunek);
  if (widok === 'tydzien') return dodajDni(data, 7 * kierunek);
  // Miesiąc: zawsze 1. dzień, żeby 31.01 + miesiąc nie przeskoczyło do marca
  const d = zTekstu(data);
  return naTekst(new Date(d.getFullYear(), d.getMonth() + kierunek, 1));
}

// "GG:MM" → minuty od północy, i z powrotem.
export function naMinuty(godzina) {
  const [g, m] = godzina.split(':').map(Number);
  return g * 60 + m;
}
export function zMinut(minuty) {
  const m = Math.max(0, Math.min(24 * 60 - 1, Math.round(minuty)));
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

// Zadania jednego dnia (także ukończone – w kalendarzu widać, co się zrobiło).
export function zadaniaDnia(zadania, data) {
  return zadania.filter((z) => z.data === data);
}

// Rozkład zadań z godziną w kolumnie dnia: każde dostaje „tor” (kolumnę),
// żeby nachodzące na siebie zadania stały obok siebie, a nie jedno na drugim.
// Zwraca [{ zadanie, start, koniec, tor, torow }] (start/koniec w minutach).
export function rozlozWDniu(zadania, domyslnyCzasMin = 30) {
  const bloki = zadania
    .filter((z) => z.godzina)
    .map((z) => {
      const start = naMinuty(z.godzina);
      return { zadanie: z, start, koniec: Math.min(24 * 60, start + (z.czasMin || domyslnyCzasMin)) };
    })
    .sort((a, b) => a.start - b.start || b.koniec - a.koniec);

  // Grupy zadań, które na siebie nachodzą – w grupie dzielimy szerokość po równo
  let grupa = [];
  let koniecGrupy = -1;
  const zamknijGrupe = () => {
    const torow = Math.max(0, ...grupa.map((b) => b.tor)) + 1;
    grupa.forEach((b) => { b.torow = torow; });
    grupa = [];
  };
  for (const blok of bloki) {
    if (blok.start >= koniecGrupy && grupa.length) zamknijGrupe();
    // Pierwszy wolny tor (którego ostatnie zadanie już się skończyło)
    let tor = 0;
    while (grupa.some((b) => b.tor === tor && b.koniec > blok.start)) tor++;
    blok.tor = tor;
    grupa.push(blok);
    koniecGrupy = Math.max(koniecGrupy, blok.koniec);
  }
  if (grupa.length) zamknijGrupe();
  return bloki;
}

// Nowa data i godzina zadania po upuszczeniu go w kalendarzu.
//   rodzaj "godzina"    – dzień + godzina z miejsca upuszczenia, zaokrąglona do 15 min,
//   rodzaj "caly-dzien" – dzień bez godziny,
//   rodzaj "dzien"      – dzień z miesiąca, godzina zostaje (`staraGodzina`),
//   rodzaj "bez-daty"   – bez daty i godziny.
export function celUpuszczenia({ rodzaj, data, minuty = 0, staraGodzina = null }, krokMin = 15) {
  if (rodzaj === 'godzina') {
    const zaokraglone = Math.round(minuty / krokMin) * krokMin;
    return { data, godzina: zMinut(Math.min(24 * 60 - krokMin, Math.max(0, zaokraglone))) };
  }
  if (rodzaj === 'caly-dzien') return { data, godzina: null };
  if (rodzaj === 'dzien') return { data, godzina: staraGodzina };
  return { data: null, godzina: null };
}
