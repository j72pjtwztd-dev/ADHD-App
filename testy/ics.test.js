// Testy eksportu .ics i alarmu wyjścia (etap 3c). Uruchomienie: node --test "testy/*.test.js"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { plikIcs, wydarzenie, tekstIcs, zawin, zadaniaDoEksportu } from '../js/kalendarz/ics.js';
import { godzinaWyjscia, utworzZadanie } from '../js/zadania/model.js';

const TERAZ = new Date('2026-12-10T12:00:00Z');

test('godzina wyjścia = godzina − dojazd', () => {
  assert.equal(godzinaWyjscia({ godzina: '10:00', dojazdMin: 25 }), '09:35');
  assert.equal(godzinaWyjscia({ godzina: '00:10', dojazdMin: 30 }), '00:00');
  assert.equal(godzinaWyjscia({ godzina: null, dojazdMin: 30 }), null);
  assert.equal(godzinaWyjscia({ godzina: '10:00', dojazdMin: null }), null);
});

test('zadanie z godziną i dojazdem → wydarzenie z dwoma alarmami', () => {
  const z = utworzZadanie({ id: 'z-1', tytul: 'Klient, pomiar', data: '2026-12-11', godzina: '10:00', czasMin: 60, dojazdMin: 25 });
  const linie = wydarzenie(z, TERAZ);
  assert.ok(linie.includes('DTSTART:20261211T100000'));
  assert.ok(linie.includes('DURATION:PT60M'));
  assert.ok(linie.includes('SUMMARY:Klient\\, pomiar'));
  assert.ok(linie.includes('TRIGGER:-PT35M'));
  assert.ok(linie.includes('TRIGGER:-PT25M'));
  assert.ok(linie.some((l) => l.includes('wyjdź o 09:35')));
});

test('zadanie całodniowe i cykliczne', () => {
  const z = utworzZadanie({ id: 'z-2', tytul: 'Faktury', data: '2026-12-31', powtarzanie: 'dni-robocze' });
  const linie = wydarzenie(z, TERAZ);
  assert.ok(linie.includes('DTSTART;VALUE=DATE:20261231'));
  assert.ok(linie.includes('DTEND;VALUE=DATE:20270101'));
  assert.ok(linie.includes('RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR'));
  assert.ok(linie.includes('TRIGGER:PT9H'));
});

test('plik: nagłówek, CRLF, bez zadań bez daty i ukończonych', () => {
  const zadania = [
    utworzZadanie({ id: 'a', tytul: 'A', data: '2026-12-11' }),
    utworzZadanie({ id: 'b', tytul: 'B', data: null }),
    utworzZadanie({ id: 'c', tytul: 'C', data: '2026-12-11', ukonczone: true })
  ];
  const tekst = plikIcs(zadaniaDoEksportu(zadania), TERAZ);
  assert.ok(tekst.startsWith('BEGIN:VCALENDAR\r\nVERSION:2.0\r\n'));
  assert.ok(tekst.endsWith('END:VCALENDAR\r\n'));
  assert.equal(tekst.match(/BEGIN:VEVENT/g).length, 1);
});

test('uciekanie tekstu i zawijanie długich linii (bajty UTF-8)', () => {
  assert.equal(tekstIcs('a;b,c\nd\\e'), 'a\;b\\,c\\nd\\\\e');
  const dluga = `SUMMARY:${'ż'.repeat(60)}`; // „ż” = 2 bajty
  const zawinieta = zawin(dluga);
  for (const linia of zawinieta.split('\r\n')) assert.ok(new TextEncoder().encode(linia).length <= 75);
  assert.equal(zawinieta.split('\r\n').map((l, i) => (i ? l.slice(1) : l)).join(''), dluga);
});
