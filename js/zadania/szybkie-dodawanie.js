// SZYBKIE DODAWANIE PO POLSKU – zamienia jedno zdanie na zadanie.
//
// Przykład: rozpoznaj("jutro o 10 dentysta !1 #Firma", { dzis: "2026-12-10", listy })
//   → { tytul: "dentysta", data: "2026-12-11", godzina: "10:00", priorytet: 3,
//       listaId: "l-...", powtarzanie: null, rozpoznane: ["jutro", "o 10", "!1", "#Firma"] }
//
// Rozpoznaje:
//   daty:        dziś, jutro, pojutrze, za 3 dni, za tydzień, za 2 tygodnie,
//                w piątek / we wtorek / w pt, 12.01, 12.01.2027, 12 stycznia
//   godziny:     o 10, o 10:30, o 9.15, 14:00
//   priorytet:   !1 = wysoki, !2 = średni, !3 = niski
//   lista:       #Firma (tylko istniejąca lista; inaczej tekst zostaje w tytule)
//   powtarzanie: codziennie, w dni robocze, co tydzień, co miesiąc
//   zlecenie:    $ (etap 4) – po zrobieniu trafia na listę „Do faktury”
//
// Czysta funkcja (bez zapisu i wyglądu) – łatwa do testowania i rozbudowy.
// Nowa reguła = nowy wpis w tablicy REGULY poniżej.

import { dodajDni, zTekstu, naTekst } from './daty.js';
import { nastepnaData } from './model.js';

// Granice słowa działające z polskimi literami (zwykłe \b nie rozumie „ś”, „ą” itd.)
const P = '(?<![\\p{L}\\d])';   // przed: nie litera i nie cyfra
const K = '(?![\\p{L}\\d])';    // po: nie litera i nie cyfra
const wzor = (tekst) => new RegExp(P + tekst + K, 'iu');

// Dni tygodnia: numer jak w Date.getDay() (0 = niedziela).
const DNI_TYGODNIA = [
  [1, 'poniedziałek|pon|pn'],
  [2, 'wtorek|wt'],
  [3, 'środę|środa|śr|sr'],
  [4, 'czwartek|czw'],
  [5, 'piątek|pt|piatek'],
  [6, 'sobotę|sobota|sob'],
  [0, 'niedzielę|niedziela|niedz|nd']
];

// Miesiące w dopełniaczu („12 stycznia”).
const MIESIACE = ['stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca',
  'lipca', 'sierpnia', 'września', 'października', 'listopada', 'grudnia'];

// Data z dnia i miesiąca; bez roku → najbliższa przyszła (12.01 w grudniu = styczeń przyszłego roku).
function dataZDniaIMiesiaca(dzien, miesiac, rok, dzis) {
  const d = Number(dzien);
  const m = Number(miesiac);
  if (m < 1 || m > 12 || d < 1 || d > 31) return null;
  let r = rok ? Number(rok.length === 2 ? `20${rok}` : rok) : zTekstu(dzis).getFullYear();
  let data = new Date(r, m - 1, d);
  if (data.getMonth() !== m - 1) return null; // np. 31.02
  if (!rok && naTekst(data) < dzis) data = new Date(r + 1, m - 1, d);
  return naTekst(data);
}

function godzina(h, min = '0') {
  const hh = Number(h);
  const mm = Number(min);
  if (hh > 23 || mm > 59) return null;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

// REGUŁY – każda: wzór i funkcja, która z dopasowania ustawia pola wyniku.
// Zwrócenie false = „to jednak nie to”, fragment zostaje w tytule.
const REGULY = [
  // --- powtarzanie (przed datami, żeby „w dni robocze” nie zostało wzięte za dzień tygodnia) ---
  { wzor: wzor('(codziennie|co\\s+dzień|co\\s+dzien|każdego\\s+dnia)'), ustaw: (w) => { w.powtarzanie = 'codziennie'; } },
  { wzor: wzor('(w\\s+)?dni\\s+robocze'), ustaw: (w) => { w.powtarzanie = 'dni-robocze'; } },
  { wzor: wzor('co\\s+tydzień|co\\s+tydzien'), ustaw: (w) => { w.powtarzanie = 'co-tydzien'; } },
  { wzor: wzor('co\\s+miesiąc|co\\s+miesiac'), ustaw: (w) => { w.powtarzanie = 'co-miesiac'; } },

  // --- daty słowne ---
  { wzor: wzor('(dziś|dzis|dzisiaj)'), ustaw: (w, m, { dzis }) => { w.data = dzis; } },
  { wzor: wzor('pojutrze'), ustaw: (w, m, { dzis }) => { w.data = dodajDni(dzis, 2); } },
  { wzor: wzor('jutro'), ustaw: (w, m, { dzis }) => { w.data = dodajDni(dzis, 1); } },
  {
    wzor: wzor('za\\s+(\\d{1,3})\\s+(dzień|dzien|dni)'),
    ustaw: (w, m, { dzis }) => { w.data = dodajDni(dzis, Number(m[1])); }
  },
  {
    wzor: wzor('za\\s+(\\d{1,2}\\s+)?(tydzień|tydzien|tygodnie|tygodni)'),
    ustaw: (w, m, { dzis }) => { w.data = dodajDni(dzis, 7 * Number(m[1] || 1)); }
  },
  {
    // „w piątek”, „we wtorek”, „w pt” – najbliższy taki dzień PO dzisiejszym
    wzor: wzor(`(w|we)\\s+(${DNI_TYGODNIA.map(([, n]) => n).join('|')})`),
    ustaw: (w, m, { dzis }) => {
      const slowo = m[2].toLowerCase();
      const [numer] = DNI_TYGODNIA.find(([, n]) => n.split('|').includes(slowo));
      let data = dodajDni(dzis, 1);
      while (zTekstu(data).getDay() !== numer) data = dodajDni(data, 1);
      w.data = data;
    }
  },
  {
    // „12 stycznia”, „3 maja 2027”
    wzor: wzor(`(\\d{1,2})\\s+(${MIESIACE.join('|')})(\\s+(\\d{4}))?`),
    ustaw: (w, m, { dzis }) => {
      const data = dataZDniaIMiesiaca(m[1], MIESIACE.indexOf(m[2].toLowerCase()) + 1, m[4], dzis);
      if (!data) return false;
      w.data = data;
    }
  },

  // --- godziny (przed datą liczbową, żeby „o 9.15” było godziną, a nie datą) ---
  {
    wzor: wzor('o\\s+(\\d{1,2})(?:[:.](\\d{2}))?'),
    ustaw: (w, m) => { const g = godzina(m[1], m[2]); if (!g) return false; w.godzina = g; }
  },
  {
    wzor: wzor('(\\d{1,2}):(\\d{2})'),
    ustaw: (w, m) => { const g = godzina(m[1], m[2]); if (!g) return false; w.godzina = g; }
  },

  // --- data liczbowa: 12.01, 12.01.2027, 12.01.27 ---
  {
    wzor: wzor('(\\d{1,2})\\.(\\d{1,2})(?:\\.(\\d{4}|\\d{2}))?'),
    ustaw: (w, m, { dzis }) => {
      const data = dataZDniaIMiesiaca(m[1], m[2], m[3], dzis);
      if (!data) return false;
      w.data = data;
    }
  },

  // --- priorytet: !1 wysoki, !2 średni, !3 niski ---
  { wzor: new RegExp(P + '!([123])' + K, 'u'), ustaw: (w, m) => { w.priorytet = 4 - Number(m[1]); } },

  // --- ETAP 4: zlecenie do zafakturowania: sam znak $ ---
  { wzor: new RegExp(P + '\\$' + K, 'u'), ustaw: (w) => { w.zlecenie = true; } }
];

// Małe litery bez polskich znaków – do porównywania nazw list („#zakupy” pasuje do „Zakupy”).
function uprosc(tekst) {
  return tekst.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ł/g, 'l');
}

// Szuka „#Nazwa listy” – dopasowuje najdłuższą istniejącą nazwę (może mieć spacje).
function znajdzListe(tekst, listy) {
  const indeks = tekst.indexOf('#');
  if (indeks === -1) return null;
  const reszta = uprosc(tekst.slice(indeks + 1));
  const pasujace = listy
    .filter((l) => {
      const nazwa = uprosc(l.nazwa);
      return reszta.startsWith(nazwa) && !/[\p{L}\d]/u.test(reszta.charAt(nazwa.length));
    })
    .sort((a, b) => b.nazwa.length - a.nazwa.length);
  if (!pasujace.length) return null;
  const lista = pasujace[0];
  return { lista, fragment: tekst.slice(indeks, indeks + 1 + lista.nazwa.length) };
}

export function rozpoznaj(tekstWejsciowy, { dzis, listy = [] }) {
  let tekst = ` ${tekstWejsciowy} `;
  const wynik = {
    tytul: '', data: null, godzina: null, priorytet: 0,
    listaId: null, powtarzanie: null, zlecenie: false, rozpoznane: []
  };

  // Lista (#Firma)
  const znaleziona = znajdzListe(tekst, listy);
  if (znaleziona) {
    wynik.listaId = znaleziona.lista.id;
    wynik.rozpoznane.push(znaleziona.fragment);
    tekst = tekst.replace(znaleziona.fragment, ' ');
  }

  // Pozostałe reguły – każda najwyżej raz, pierwsze dopasowanie wygrywa
  for (const regula of REGULY) {
    const m = tekst.match(regula.wzor);
    if (!m) continue;
    const kopia = { ...wynik };
    if (regula.ustaw(kopia, m, { dzis }) === false) continue;
    // Nie nadpisujemy już rozpoznanej daty/godziny drugim dopasowaniem
    if ((kopia.data !== wynik.data && wynik.data) || (kopia.godzina !== wynik.godzina && wynik.godzina)) continue;
    Object.assign(wynik, kopia);
    wynik.rozpoznane.push(m[0].trim());
    tekst = tekst.replace(m[0], ' ');
  }

  // Zadanie cykliczne bez daty startuje dziś (dni robocze: najbliższy dzień roboczy)
  if (wynik.powtarzanie && !wynik.data) {
    wynik.data = dzis;
    if (wynik.powtarzanie === 'dni-robocze' && [0, 6].includes(zTekstu(dzis).getDay())) {
      wynik.data = nastepnaData(dzis, 'dni-robocze');
    }
  }

  wynik.tytul = tekst.replace(/\s+/g, ' ').trim() || tekstWejsciowy.trim();
  return wynik;
}
