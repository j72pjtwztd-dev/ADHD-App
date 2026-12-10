// Testy trybu „Jedna rzecz”. Uruchomienie: node --test "testy/*.test.js"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatujCzas, resztaPaska, nastepnyKrok, dodajCzasPracy, porownanieCzasu } from '../js/skupienie/czas.js';

test('formatujCzas', () => {
  assert.equal(formatujCzas(0), '00:00');
  assert.equal(formatujCzas(65), '01:05');
  assert.equal(formatujCzas(3725), '1:02:05');
});

test('resztaPaska kurczy się i nie schodzi poniżej zera', () => {
  assert.equal(resztaPaska(0, 1000), 1);
  assert.equal(resztaPaska(250, 1000), 0.75);
  assert.equal(resztaPaska(5000, 1000), 0);
});

test('nastepnyKrok: podzadanie, potem pierwszy ruch', () => {
  const z = { pierwszyRuch: 'weź telefon', podzadania: [{ id: 'a', tytul: 'A', zrobione: true }, { id: 'b', tytul: 'B', zrobione: false }] };
  assert.deepEqual(nastepnyKrok(z), { tekst: 'B', podzadanieId: 'b' });
  assert.deepEqual(nastepnyKrok({ ...z, podzadania: [] }), { tekst: 'weź telefon', podzadanieId: null });
  assert.equal(nastepnyKrok({ podzadania: [] }), null);
});

test('dodajCzasPracy sumuje minuty i pomija krótkie zajrzenia', () => {
  assert.equal(dodajCzasPracy({}, 10).czasFaktycznyMin, undefined);
  assert.equal(dodajCzasPracy({}, 40).czasFaktycznyMin, 1);
  assert.equal(dodajCzasPracy({ czasFaktycznyMin: 10 }, 15 * 60).czasFaktycznyMin, 25);
});

test('porownanieCzasu', () => {
  assert.equal(porownanieCzasu(20, null), '');
  assert.equal(porownanieCzasu(null, 15), '15 min');
  assert.equal(porownanieCzasu(20, 30), '30 min (szacunek 20 min, +50%)');
  assert.equal(porownanieCzasu(20, 10), '10 min (szacunek 20 min, -50%)');
});
