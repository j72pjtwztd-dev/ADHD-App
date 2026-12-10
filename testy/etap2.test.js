// Testy funkcji ADHD z etapu 2. Uruchomienie: node --test "testy/*.test.js"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { utworzZadanie, zapiszWynik, nastepneWystapienie } from '../js/zadania/model.js';

test('nowe zadanie ma puste pola etapu 2', () => {
  const z = utworzZadanie({ tytul: 'x' });
  assert.equal(z.pierwszyRuch, '');
  assert.equal(z.energia, null);
  assert.equal(z.wersjaMinimum, '');
  assert.equal(z.stanWykonania, null);
  assert.deepEqual(z.postepy, []);
});

test('„zrobione” odhacza zadanie i zapisuje postęp', () => {
  const z = zapiszWynik(utworzZadanie({ tytul: 'x' }), 'zrobione', '2026-12-10T10:00:00Z');
  assert.equal(z.ukonczone, true);
  assert.equal(z.ukonczonoO, '2026-12-10T10:00:00Z');
  assert.deepEqual(z.postepy, [{ kiedy: '2026-12-10T10:00:00Z', wynik: 'zrobione' }]);
});

test('„częściowo” i „zaplanowane” zostawiają zadanie na liście', () => {
  let z = utworzZadanie({ tytul: 'x' });
  z = zapiszWynik(z, 'zaplanowane', 'a');
  z = zapiszWynik(z, 'czesciowo', 'b');
  assert.equal(z.ukonczone, false);
  assert.equal(z.stanWykonania, 'czesciowo');
  assert.equal(z.postepy.length, 2);
});

test('stare zadanie bez pola postepy też działa', () => {
  const stare = { id: 'z-1', tytul: 'stare', ukonczone: false };
  assert.equal(zapiszWynik(stare, 'czesciowo', 'a').postepy.length, 1);
});

test('następne wystąpienie zadania cyklicznego zaczyna bez historii', () => {
  let z = utworzZadanie({ tytul: 'x', data: '2026-12-10', powtarzanie: 'codziennie' });
  z = zapiszWynik(z, 'czesciowo', 'a');
  const n = nastepneWystapienie(z, '2026-12-10');
  assert.equal(n.stanWykonania, null);
  assert.deepEqual(n.postepy, []);
  assert.equal(n.pierwszyRuch, '');
});
