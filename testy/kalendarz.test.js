// Testy kalendarza (etap 3). Uruchomienie: node --test "testy/*.test.js"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { poczatekTygodnia, dniTygodnia, tygodnieMiesiaca, przesun, naMinuty, zMinut, rozlozWDniu, celUpuszczenia } from '../js/kalendarz/siatka.js';
import { planDnia, opisMinut, opisPlanu } from '../js/kalendarz/plan-dnia.js';

test('tydzień zaczyna się w poniedziałek', () => {
  assert.equal(poczatekTygodnia('2026-12-10'), '2026-12-07'); // czwartek → poniedziałek
  assert.equal(poczatekTygodnia('2026-12-13'), '2026-12-07'); // niedziela należy do tego samego tygodnia
  assert.deepEqual(dniTygodnia('2026-12-07').slice(-1), ['2026-12-13']);
});

test('siatka miesiąca to pełne tygodnie', () => {
  const tygodnie = tygodnieMiesiaca('2026-12-10');
  assert.equal(tygodnie[0][0], '2026-11-30');
  assert.equal(tygodnie.at(-1)[6], '2027-01-03');
  assert.ok(tygodnie.every((t) => t.length === 7));
});

test('przesuwanie okresu', () => {
  assert.equal(przesun('2026-12-10', 'dzien', 1), '2026-12-11');
  assert.equal(przesun('2026-12-10', 'tydzien', -1), '2026-12-03');
  assert.equal(przesun('2027-01-31', 'miesiac', 1), '2027-02-01'); // bez przeskoku do marca
});

test('minuty i godziny', () => {
  assert.equal(naMinuty('09:30'), 570);
  assert.equal(zMinut(570), '09:30');
  assert.equal(zMinut(24 * 60 + 5), '23:59');
});

test('nachodzące zadania stają obok siebie', () => {
  const bloki = rozlozWDniu([
    { id: 'a', godzina: '10:00', czasMin: 60 },
    { id: 'b', godzina: '10:30', czasMin: 30 },
    { id: 'c', godzina: '12:00', czasMin: null },
    { id: 'd', godzina: null }
  ]);
  const po = Object.fromEntries(bloki.map((b) => [b.zadanie.id, b]));
  assert.equal(bloki.length, 3); // bez godziny – nie w siatce
  assert.deepEqual([po.a.tor, po.a.torow, po.b.tor, po.b.torow], [0, 2, 1, 2]);
  assert.deepEqual([po.c.tor, po.c.torow, po.c.koniec], [0, 1, 12 * 60 + 30]);
});

test('realny plan dnia: +50% i ostrzeżenie', () => {
  const plan = planDnia([
    { czasMin: 120 }, { czasMin: 60 }, { czasMin: null }, { czasMin: 600, ukonczone: true }
  ]);
  assert.deepEqual([plan.liczba, plan.sumaMin, plan.zBuforemMin, plan.bezSzacunku, plan.przeladowany], [3, 210, 315, 1, false]);
  const duzo = planDnia([{ czasMin: 300 }, { czasMin: 60 }]);
  assert.equal(duzo.przeladowany, true); // 360 min × 1,5 = 540 > 480
  assert.equal(duzo.nadmiarMin, 60);
  assert.match(opisPlanu(duzo), /przenieś/);
  assert.equal(opisMinut(135), '2 godz. 15 min');
});

test('upuszczenie zadania: godzina co 15 min, dzień, bez daty', () => {
  const D = '2026-12-11';
  assert.deepEqual(celUpuszczenia({ rodzaj: 'godzina', data: D, minuty: 9 * 60 + 8 }), { data: D, godzina: '09:15' });
  assert.deepEqual(celUpuszczenia({ rodzaj: 'godzina', data: D, minuty: -20 }), { data: D, godzina: '00:00' });
  assert.deepEqual(celUpuszczenia({ rodzaj: 'godzina', data: D, minuty: 24 * 60 }), { data: D, godzina: '23:45' });
  assert.deepEqual(celUpuszczenia({ rodzaj: 'dzien', data: D, staraGodzina: '10:00' }), { data: D, godzina: '10:00' });
  assert.deepEqual(celUpuszczenia({ rodzaj: 'caly-dzien', data: D }), { data: D, godzina: null });
  assert.deepEqual(celUpuszczenia({ rodzaj: 'bez-daty', data: null }), { data: null, godzina: null });
});
