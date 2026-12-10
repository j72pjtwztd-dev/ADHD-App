// Testy logiki zadań. Uruchomienie: node --test "testy/*.test.js"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dodajDni, opisDaty } from '../js/zadania/daty.js';
import {
  utworzZadanie, zadaniaListy, nastepnaData, nastepneWystapienie, postepPodzadan
} from '../js/zadania/model.js';

const DZIS = '2026-12-10';

test('dodajDni przechodzi przez koniec miesiąca i roku', () => {
  assert.equal(dodajDni('2026-12-31', 1), '2027-01-01');
  assert.equal(dodajDni('2026-03-01', -1), '2026-02-28');
});

test('opisDaty: Dziś / Jutro / Wczoraj', () => {
  assert.equal(opisDaty('2026-12-10', DZIS), 'Dziś');
  assert.equal(opisDaty('2026-12-11', DZIS), 'Jutro');
  assert.equal(opisDaty('2026-12-09', DZIS), 'Wczoraj');
});

test('listy inteligentne filtrują poprawnie', () => {
  const z = [
    utworzZadanie({ tytul: 'bez daty' }),
    utworzZadanie({ tytul: 'zalegle', data: '2026-12-01' }),
    utworzZadanie({ tytul: 'dzis', data: DZIS }),
    utworzZadanie({ tytul: 'jutro', data: '2026-12-11', listaId: 'firma' }),
    utworzZadanie({ tytul: 'za 6 dni', data: '2026-12-16' }),
    utworzZadanie({ tytul: 'za 7 dni', data: '2026-12-17' }),
    utworzZadanie({ tytul: 'zrobione', data: DZIS, ukonczone: true, ukonczonoO: '2026-12-10T10:00:00Z' })
  ];
  const tytuly = (id) => zadaniaListy(id, z, DZIS).map((x) => x.tytul);
  assert.deepEqual(tytuly('skrzynka'), ['zalegle', 'dzis', 'za 6 dni', 'za 7 dni', 'bez daty']);
  assert.deepEqual(tytuly('dzis'), ['zalegle', 'dzis']);
  assert.deepEqual(tytuly('jutro'), ['jutro']);
  assert.deepEqual(tytuly('tydzien'), ['zalegle', 'dzis', 'jutro', 'za 6 dni']);
  assert.equal(tytuly('wszystkie').length, 6);
  assert.deepEqual(tytuly('ukonczone'), ['zrobione']);
});

test('sortowanie: godzina, potem priorytet', () => {
  const z = [
    utworzZadanie({ tytul: 'b', data: DZIS, priorytet: 1 }),
    utworzZadanie({ tytul: 'a', data: DZIS, priorytet: 3 }),
    utworzZadanie({ tytul: 'o 9', data: DZIS, godzina: '09:00' })
  ];
  assert.deepEqual(zadaniaListy('dzis', z, DZIS).map((x) => x.tytul), ['o 9', 'a', 'b']);
});

// --- Powtarzanie (etap 1b) ---
test('nastepnaData: codziennie, co tydzień', () => {
  assert.equal(nastepnaData('2026-12-31', 'codziennie'), '2027-01-01');
  assert.equal(nastepnaData('2026-12-10', 'co-tydzien'), '2026-12-17');
});

test('nastepnaData: dni robocze pomijają weekend', () => {
  assert.equal(nastepnaData('2026-12-10', 'dni-robocze'), '2026-12-11'); // czw → pt
  assert.equal(nastepnaData('2026-12-11', 'dni-robocze'), '2026-12-14'); // pt → pn
  assert.equal(nastepnaData('2026-12-12', 'dni-robocze'), '2026-12-14'); // sob → pn
});

test('nastepnaData: co miesiąc, koniec miesiąca', () => {
  assert.equal(nastepnaData('2026-12-10', 'co-miesiac'), '2027-01-10');
  assert.equal(nastepnaData('2027-01-31', 'co-miesiac'), '2027-02-28');
  assert.equal(nastepnaData('2028-01-31', 'co-miesiac'), '2028-02-29'); // rok przestępny
});

test('nastepneWystapienie: nowe id, odznaczone podzadania, bez zaległości', () => {
  const z = utworzZadanie({
    tytul: 'Faktura', data: '2026-12-01', powtarzanie: 'co-tydzien', ukonczone: true,
    podzadania: [{ id: 'p1', tytul: 'krok', zrobione: true }]
  });
  const n = nastepneWystapienie(z, DZIS);
  assert.notEqual(n.id, z.id);
  assert.equal(n.data, '2026-12-15'); // 01 → 08 (przeszłość) → 15
  assert.equal(n.ukonczone, false);
  assert.equal(n.podzadania[0].zrobione, false);
  assert.equal(z.podzadania[0].zrobione, true); // oryginał bez zmian
  assert.equal(nastepneWystapienie(utworzZadanie({ tytul: 'raz' }), DZIS), null);
  // bez daty – liczymy od dziś
  assert.equal(nastepneWystapienie(utworzZadanie({ powtarzanie: 'codziennie' }), DZIS).data, '2026-12-11');
});

test('postepPodzadan', () => {
  assert.equal(postepPodzadan(utworzZadanie()), null);
  assert.deepEqual(postepPodzadan(utworzZadanie({ podzadania: [{ zrobione: true }, { zrobione: false }] })), { zrobione: 1, wszystkie: 2 });
});
