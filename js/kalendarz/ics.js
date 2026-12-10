// EKSPORT DO KALENDARZA APPLE – plik .ics (format iCalendar, RFC 5545).
// Czyste funkcje: zadania → tekst pliku. Zapis/pobranie pliku jest w eksport-ics.js.
//
// Co trafia do kalendarza:
//   - zadanie z godziną → wydarzenie o tej godzinie, długość = czasMin (domyślnie 30 min),
//   - zadanie bez godziny → wydarzenie całodniowe,
//   - powtarzanie → reguła RRULE (Kalendarz sam pokaże kolejne terminy),
//   - ALARMY (VALARM) – bo aplikacja nie ma jeszcze własnych powiadomień (wymagają serwera):
//       z dojazdem: „za 10 min wychodzisz” i „wyjdź teraz” (godzina − dojazd),
//       bez dojazdu: 10 min przed,
//       całodniowe: o 9:00 tego dnia,
//       sztuczny termin („Mój termin”): alarm o tej godzinie.
// Czas zapisujemy jako „lokalny” (bez strefy) – Kalendarz uzna go za czas na urządzeniu.

import { dodajDni } from '../zadania/daty.js';
import { godzinaWyjscia } from '../zadania/model.js';

export const ZAPAS_PRZED_WYJSCIEM_MIN = 10; // pierwszy alarm: tyle minut przed wyjściem
const DOMYSLNY_CZAS_MIN = 30;

const RRULE = {
  'codziennie': 'FREQ=DAILY',
  'dni-robocze': 'FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR',
  'co-tydzien': 'FREQ=WEEKLY',
  'co-miesiac': 'FREQ=MONTHLY'
};

// Tekst w .ics: ukośnik, średnik, przecinek i nowa linia muszą być „uciekane”.
export function tekstIcs(tekst) {
  return String(tekst)
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

// Linie dłuższe niż 75 bajtów dzielimy (następna linia zaczyna się od spacji).
// Liczymy bajty UTF-8, żeby nie rozciąć polskiej litery na pół.
export function zawin(linia) {
  const kodowanie = new TextEncoder();
  const czesci = [];
  let biezaca = '';
  let bajty = 0;
  for (const znak of linia) {
    const dlugosc = kodowanie.encode(znak).length;
    const limit = czesci.length ? 74 : 75; // kolejne linie mają spację na początku
    if (bajty + dlugosc > limit) {
      czesci.push(biezaca);
      biezaca = '';
      bajty = 0;
    }
    biezaca += znak;
    bajty += dlugosc;
  }
  czesci.push(biezaca);
  return czesci.join('\r\n ');
}

// "2026-12-10" → "20261210", "2026-12-10" + "09:30" → "20261210T093000"
const dataIcs = (data) => data.replaceAll('-', '');
const dataCzasIcs = (data, godzina) => `${dataIcs(data)}T${godzina.replace(':', '')}00`;
// Date → czas UTC, np. "20261210T153000Z"
const utcIcs = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

function alarm(trigger, opis) {
  return ['BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${tekstIcs(opis)}`, trigger, 'END:VALARM'];
}

// Alarmy dla jednego zadania (tablica linii).
export function alarmyZadania(z) {
  const linie = [];
  if (z.godzina) {
    if (z.dojazdMin) {
      const wyjscie = godzinaWyjscia(z);
      linie.push(...alarm(`TRIGGER:-PT${z.dojazdMin + ZAPAS_PRZED_WYJSCIEM_MIN}M`,
        `🚗 Za ${ZAPAS_PRZED_WYJSCIEM_MIN} min wychodzisz (${wyjscie}): ${z.tytul}`));
      linie.push(...alarm(`TRIGGER:-PT${z.dojazdMin}M`, `🚗 Wyjdź teraz: ${z.tytul}`));
    } else {
      linie.push(...alarm('TRIGGER:-PT10M', `Za 10 min: ${z.tytul}`));
    }
  } else {
    linie.push(...alarm('TRIGGER:PT9H', z.tytul)); // całodniowe: 9:00 tego dnia
  }
  if (z.terminWewnetrzny) {
    const [data, godzina] = z.terminWewnetrzny.split('T');
    const kiedy = new Date(`${data}T${godzina}:00`); // czas lokalny → UTC
    if (!Number.isNaN(kiedy.getTime())) {
      linie.push(...alarm(`TRIGGER;VALUE=DATE-TIME:${utcIcs(kiedy)}`, `⏳ Twój termin: ${z.tytul}`));
    }
  }
  return linie;
}

// Jedno zadanie → wydarzenie (tablica linii) albo [] gdy zadanie nie ma daty.
export function wydarzenie(z, teraz = new Date()) {
  if (!z.data) return [];
  const opis = [
    z.pierwszyRuch && `👉 Pierwszy ruch: ${z.pierwszyRuch}`,
    z.dojazdMin && z.godzina && `🚗 Dojazd ${z.dojazdMin} min – wyjdź o ${godzinaWyjscia(z)}`,
    z.notatki
  ].filter(Boolean).join('\n');

  const linie = [
    'BEGIN:VEVENT',
    `UID:${z.id}@asystent-adhd`, // to samo id = to samo wydarzenie przy ponownym eksporcie
    `DTSTAMP:${utcIcs(teraz)}`,
    `SUMMARY:${tekstIcs(z.tytul)}`
  ];
  if (z.godzina) {
    linie.push(`DTSTART:${dataCzasIcs(z.data, z.godzina)}`, `DURATION:PT${z.czasMin || DOMYSLNY_CZAS_MIN}M`);
  } else {
    linie.push(`DTSTART;VALUE=DATE:${dataIcs(z.data)}`, `DTEND;VALUE=DATE:${dataIcs(dodajDni(z.data, 1))}`);
  }
  if (opis) linie.push(`DESCRIPTION:${tekstIcs(opis)}`);
  if (z.powtarzanie && RRULE[z.powtarzanie]) linie.push(`RRULE:${RRULE[z.powtarzanie]}`);
  linie.push(...alarmyZadania(z), 'END:VEVENT');
  return linie;
}

// Cały plik .ics dla listy zadań (pomija zadania bez daty).
export function plikIcs(zadania, teraz = new Date()) {
  const linie = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Asystent ADHD//PL',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    ...zadania.flatMap((z) => wydarzenie(z, teraz)),
    'END:VCALENDAR'
  ];
  return linie.map(zawin).join('\r\n') + '\r\n';
}

// Które zadania eksportować „całość”: nieukończone, z datą.
export function zadaniaDoEksportu(zadania) {
  return zadania.filter((z) => !z.ukonczone && z.data);
}
