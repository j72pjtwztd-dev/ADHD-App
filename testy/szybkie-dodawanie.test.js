// Testy szybkiego dodawania. Uruchomienie: node --test "testy/*.test.js"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rozpoznaj } from '../js/zadania/szybkie-dodawanie.js';

const DZIS = '2026-12-10'; // czwartek
const LISTY = [{ id: 'l-firma', nazwa: 'Firma' }, { id: 'l-dom', nazwa: 'Dom i ogród' }];
const r = (tekst) => rozpoznaj(tekst, { dzis: DZIS, listy: LISTY });

test('przykład ze specyfikacji: jutro o 10 dentysta !1 #Firma', () => {
  const w = r('jutro o 10 dentysta !1 #Firma');
  assert.equal(w.tytul, 'dentysta');
  assert.equal(w.data, '2026-12-11');
  assert.equal(w.godzina, '10:00');
  assert.equal(w.priorytet, 3);
  assert.equal(w.listaId, 'l-firma');
});

test('dni tygodnia: najbliższy po dzisiejszym', () => {
  assert.equal(r('w piątek faktura').data, '2026-12-11');
  assert.equal(r('we wtorek serwis').data, '2026-12-15');
  assert.equal(r('w czwartek spotkanie').data, '2026-12-17'); // dziś czwartek → za tydzień
  assert.equal(r('w środę x').data, '2026-12-16');
  assert.equal(r('w pt x').tytul, 'x');
});

test('daty liczbowe i słowne', () => {
  assert.equal(r('12.01 przegląd auta').data, '2027-01-12'); // bez roku, w przeszłości → przyszły rok
  assert.equal(r('20.12 wigilia firmowa').data, '2026-12-20');
  assert.equal(r('5.03.2027 ZUS').data, '2027-03-05');
  assert.equal(r('3 maja grill').data, '2027-05-03');
  assert.equal(r('31.02 nic').data, null); // zła data zostaje w tytule
  assert.equal(r('31.02 nic').tytul, '31.02 nic');
});

test('za N dni / tygodni, dziś, pojutrze', () => {
  assert.equal(r('za 3 dni oddzwonić').data, '2026-12-13');
  assert.equal(r('za tydzień x').data, '2026-12-17');
  assert.equal(r('za 2 tygodnie x').data, '2026-12-24');
  assert.equal(r('dzisiaj x').data, DZIS);
  assert.equal(r('pojutrze x').data, '2026-12-12');
  assert.equal(r('za 1 dzień x').data, '2026-12-11');
});

test('godziny', () => {
  assert.equal(r('o 9.15 telefon').godzina, '09:15');
  assert.equal(r('o 9.15 telefon').data, null);
  assert.equal(r('spotkanie 14:30').godzina, '14:30');
  assert.equal(r('o 25 x').godzina, null);
});

test('powtarzanie', () => {
  const w = r('codziennie suplementy');
  assert.equal(w.powtarzanie, 'codziennie');
  assert.equal(w.data, DZIS);
  assert.equal(w.tytul, 'suplementy');
  assert.equal(r('co tydzień w piątek raport').powtarzanie, 'co-tydzien');
  assert.equal(r('co tydzień w piątek raport').data, '2026-12-11');
  assert.equal(r('w dni robocze mail').powtarzanie, 'dni-robocze');
  assert.equal(r('w dni robocze mail').tytul, 'mail');
  assert.equal(rozpoznaj('dni robocze x', { dzis: '2026-12-12' }).data, '2026-12-14'); // sobota → pn
  assert.equal(r('co miesiąc czynsz').powtarzanie, 'co-miesiac');
});

test('listy: wielkość liter, polskie znaki, spacje, nieistniejąca', () => {
  assert.equal(r('kosić #dom i ogród').listaId, 'l-dom');
  assert.equal(r('kosić #dom i ogród').tytul, 'kosić');
  assert.equal(r('x #firma').listaId, 'l-firma');
  const w = r('x #Nieznana');
  assert.equal(w.listaId, null);
  assert.equal(w.tytul, 'x #Nieznana');
});

test('polskie litery w słowach nie są mylone (granice słów)', () => {
  assert.equal(r('dziśmy coś').data, null);         // „dziś” w środku słowa
  assert.equal(r('wtorkowy raport').data, null);
  assert.equal(r('kupić 2 mleka').tytul, 'kupić 2 mleka');
  assert.equal(r('!4 x').priorytet, 0);
});

test('pusty tytuł po rozpoznaniu → zostaje oryginał', () => {
  assert.equal(r('jutro').tytul, 'jutro');
});
