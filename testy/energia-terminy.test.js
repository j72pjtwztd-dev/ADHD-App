// Testy energii i sztucznych terminów. Uruchomienie: node --test "testy/*.test.js"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { podzielWgEnergii, minutyDoTerminu, opisOdliczania, najblizszyTermin } from '../js/zadania/energia-terminy.js';

test('podzielWgEnergii', () => {
  const z = [{ id: 'a', energia: 1 }, { id: 'b', energia: 4 }, { id: 'c', energia: null }];
  assert.deepEqual(podzielWgEnergii(z, null).pozniej, []);
  const w = podzielWgEnergii(z, 2);
  assert.deepEqual(w.teraz.map((x) => x.id), ['a', 'c']);
  assert.deepEqual(w.pozniej.map((x) => x.id), ['b']);
});

test('minutyDoTerminu i opisOdliczania', () => {
  const teraz = new Date(2026, 11, 10, 12, 0);
  assert.equal(minutyDoTerminu('2026-12-10T13:15', teraz), 75);
  assert.equal(minutyDoTerminu(null, teraz), null);
  assert.equal(opisOdliczania(75), 'za 1 godz. 15 min');
  assert.equal(opisOdliczania(40), 'za 40 min');
  assert.equal(opisOdliczania(1440 + 180), 'za 1 dzień 3 godz.');
  assert.equal(opisOdliczania(3 * 1440), 'za 3 dni');
  assert.equal(opisOdliczania(-5), 'termin minął');
});

test('najblizszyTermin pomija minione, odległe i ukończone', () => {
  const teraz = new Date(2026, 11, 10, 12, 0);
  const z = [
    { id: 'minal', terminWewnetrzny: '2026-12-10T11:00' },
    { id: 'daleko', terminWewnetrzny: '2026-12-20T11:00' },
    { id: 'zrobione', terminWewnetrzny: '2026-12-10T12:30', ukonczone: true },
    { id: 'jutro', terminWewnetrzny: '2026-12-11T09:00' },
    { id: 'zaraz', terminWewnetrzny: '2026-12-10T14:00' }
  ];
  assert.equal(najblizszyTermin(z, teraz).zadanie.id, 'zaraz');
  assert.equal(najblizszyTermin([], teraz), null);
});

import { utworzZadanie, nastepneWystapienie } from '../js/zadania/model.js';

test('zadanie cykliczne przesuwa sztuczny termin razem z datą', () => {
  const z = utworzZadanie({ data: '2026-12-10', powtarzanie: 'co-tydzien', terminWewnetrzny: '2026-12-09T18:00' });
  assert.equal(nastepneWystapienie(z, '2026-12-10').terminWewnetrzny, '2026-12-16T18:00');
  const bez = utworzZadanie({ data: '2026-12-10', powtarzanie: 'codziennie' });
  assert.equal(nastepneWystapienie(bez, '2026-12-10').terminWewnetrzny, null);
});
