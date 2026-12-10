// Testy etapu 4: Obiecałem, płatności, faktury. Uruchomienie: node --test "testy/*.test.js"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  dniOd, opisObietnicy, otwarteObietnice, zrobioneWTygodniu, numerDoLinku,
  utworzPlatnosc, nastepnyTermin, zaplac, doZaplaty, opisTerminu, bliskiePlatnosci,
  sumaDoKoncaMiesiaca, wczytajKwote, kwotaSlownie,
  doZafakturowania, ostatnioZafakturowane
} from '../js/sprawy/model-spraw.js';
import { utworzZadanie, nastepneWystapienie } from '../js/zadania/model.js';
import { rozpoznaj } from '../js/zadania/szybkie-dodawanie.js';

const DZIS = '2026-12-10';

test('licznik dni przy obietnicy – bez wyrzutów', () => {
  assert.equal(opisObietnicy('2026-12-10', DZIS), 'od dziś');
  assert.equal(opisObietnicy('2026-12-09', DZIS), 'od wczoraj');
  assert.equal(opisObietnicy('2026-12-05', DZIS), 'od 5 dni');
  assert.equal(dniOd('2026-11-30', DZIS), 10);
});

test('otwarte obietnice: najdłużej czekające na górze, załatwione znikają', () => {
  const lista = [
    { id: 'a', obiecano: '2026-12-09', zrobiono: null },
    { id: 'b', obiecano: '2026-12-01', zrobiono: null },
    { id: 'c', obiecano: '2026-11-01', zrobiono: '2026-12-08' }
  ];
  assert.deepEqual(otwarteObietnice(lista).map((o) => o.id), ['b', 'a']);
  assert.equal(zrobioneWTygodniu(lista, DZIS), 1);
  assert.equal(zrobioneWTygodniu(lista, '2026-12-20'), 0);
});

test('numer telefonu do linku', () => {
  assert.equal(numerDoLinku('+48 600-100 200'), '+48600100200');
  assert.equal(numerDoLinku(''), '');
});

test('płatność co miesiąc: 31.01 → 28.02 → 31.03 (dzień nie „zjeżdża”)', () => {
  const p = utworzPlatnosc({ nazwa: 'x', termin: '2027-01-31', powtarzanie: 'co-miesiac' });
  const luty = nastepnyTermin(p);
  assert.equal(luty, '2027-02-28');
  assert.equal(nastepnyTermin(p, luty), '2027-03-31');
});

test('płatność co kwartał, co rok, co tydzień', () => {
  assert.equal(nastepnyTermin(utworzPlatnosc({ nazwa: 'x', termin: '2026-11-30', powtarzanie: 'co-kwartal' })), '2027-02-28');
  assert.equal(nastepnyTermin(utworzPlatnosc({ nazwa: 'x', termin: '2028-02-29', powtarzanie: 'co-rok' })), '2029-02-28');
  assert.equal(nastepnyTermin(utworzPlatnosc({ nazwa: 'x', termin: '2026-12-10', powtarzanie: 'co-tydzien' })), '2026-12-17');
  assert.equal(nastepnyTermin(utworzPlatnosc({ nazwa: 'x', termin: '2026-12-10' })), null);
});

test('zapłacenie cyklicznej przesuwa termin i zapisuje historię', () => {
  const p = utworzPlatnosc({ nazwa: 'Czynsz', kwota: 1200, termin: '2026-12-15', powtarzanie: 'co-miesiac' });
  const po = zaplac(p, DZIS);
  assert.equal(po.termin, '2027-01-15');
  assert.equal(po.zaplacona, false);
  assert.deepEqual(po.historia, [{ termin: '2026-12-15', zaplacono: DZIS, kwota: 1200 }]);
});

test('zaległa cykliczna NIE pomija niezapłaconych miesięcy', () => {
  const p = utworzPlatnosc({ nazwa: 'x', termin: '2026-10-05', powtarzanie: 'co-miesiac' });
  assert.equal(zaplac(p, DZIS).termin, '2026-11-05');
});

test('jednorazowa po zapłaceniu znika z listy do zapłaty', () => {
  const p = zaplac(utworzPlatnosc({ nazwa: 'x', termin: DZIS }), DZIS);
  assert.equal(p.zaplacona, true);
  assert.deepEqual(doZaplaty([p]), []);
});

test('opis terminu płatności', () => {
  assert.equal(opisTerminu('2026-12-10', DZIS), 'dziś');
  assert.equal(opisTerminu('2026-12-11', DZIS), 'jutro');
  assert.equal(opisTerminu('2026-12-15', DZIS), 'za 5 dni');
  assert.equal(opisTerminu('2026-12-09', DZIS), 'termin minął wczoraj');
  assert.equal(opisTerminu('2026-12-07', DZIS), 'termin minął 3 dni temu');
});

test('bliskie płatności: zaległe i do 7 dni, posortowane', () => {
  const lista = [
    utworzPlatnosc({ nazwa: 'daleko', termin: '2026-12-30' }),
    utworzPlatnosc({ nazwa: 'zaległa', termin: '2026-12-01' }),
    utworzPlatnosc({ nazwa: 'blisko', termin: '2026-12-14' })
  ];
  assert.deepEqual(bliskiePlatnosci(lista, DZIS).map((p) => p.nazwa), ['zaległa', 'blisko']);
});

test('suma do końca miesiąca liczy kolejne wystąpienia tygodniowych', () => {
  const lista = [
    utworzPlatnosc({ nazwa: 'tydz', kwota: 100, termin: '2026-12-03', powtarzanie: 'co-tydzien' }), // 3,10,17,24,31
    utworzPlatnosc({ nazwa: 'mies', kwota: 50.5, termin: '2026-12-20', powtarzanie: 'co-miesiac' }),
    utworzPlatnosc({ nazwa: 'styczen', kwota: 999, termin: '2027-01-02' }),
    utworzPlatnosc({ nazwa: 'bez kwoty', termin: '2026-12-12' })
  ];
  assert.equal(sumaDoKoncaMiesiaca(lista, DZIS), 550.5);
});

test('wczytanie kwoty wpisanej po polsku', () => {
  assert.equal(wczytajKwote('1200'), 1200);
  assert.equal(wczytajKwote('1 200,50 zł'), 1200.5);
  assert.equal(wczytajKwote('99.9'), 99.9);
  assert.equal(wczytajKwote(''), null);
  assert.equal(wczytajKwote('abc'), null);
  assert.match(kwotaSlownie(1200), /1\s?200,00\szł/);
});

test('do faktury: tylko zakończone zlecenia bez faktury', () => {
  const zadania = [
    utworzZadanie({ id: 'a', zlecenie: true, ukonczone: true, ukonczonoO: '2026-12-09T10:00:00Z' }),
    utworzZadanie({ id: 'b', zlecenie: true, ukonczone: false }),
    utworzZadanie({ id: 'c', zlecenie: false, ukonczone: true, ukonczonoO: '2026-12-09T10:00:00Z' }),
    utworzZadanie({ id: 'd', zlecenie: true, ukonczone: true, ukonczonoO: '2026-12-01T10:00:00Z', fakturaWystawiona: '2026-12-05' }),
    utworzZadanie({ id: 'e', zlecenie: true, ukonczone: true, ukonczonoO: '2026-12-02T10:00:00Z' })
  ];
  assert.deepEqual(doZafakturowania(zadania).map((z) => z.id), ['e', 'a']);
  assert.deepEqual(ostatnioZafakturowane(zadania, DZIS).map((z) => z.id), ['d']);
  assert.deepEqual(ostatnioZafakturowane(zadania, '2027-02-01'), []);
});

test('następne wystąpienie cyklicznego zlecenia nie ma faktury', () => {
  const z = utworzZadanie({ tytul: 'Serwis', data: DZIS, powtarzanie: 'co-miesiac', zlecenie: true, fakturaWystawiona: DZIS });
  const n = nastepneWystapienie(z, DZIS);
  assert.equal(n.zlecenie, true);
  assert.equal(n.fakturaWystawiona, null);
});

test('szybkie dodawanie: $ oznacza zlecenie', () => {
  const w = rozpoznaj('jutro o 10 Nowak montaż $', { dzis: DZIS });
  assert.equal(w.zlecenie, true);
  assert.equal(w.tytul, 'Nowak montaż');
  assert.equal(rozpoznaj('Nowak montaż', { dzis: DZIS }).zlecenie, false);
});
