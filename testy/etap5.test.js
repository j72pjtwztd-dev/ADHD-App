// Testy etapu 5: parking myśli, udostępnianie, linki wiadomości, odpowiedzi AI.
// Uruchomienie: node --test "testy/*.test.js"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { zadanieZMysli, tekstZUdostepnienia, MAKS_TYTUL } from '../js/parking/model-parkingu.js';
import { linkWiadomosci, numerWhatsApp, oczyscNumer, bladOdbiorcy, dopiszOdbiorce } from '../js/wiadomosci/linki.js';
import { sprawdzStreszczenie, sprawdzWiadomosc, streszczenieJakoTekst, opisBledu, BladAI } from '../js/ai/odpowiedzi.js';
import { normalizujAdres } from '../js/ai/konfiguracja.js';

test('parking: krótka myśl = sam tytuł', () => {
  assert.deepEqual(zadanieZMysli('  kupić baterie  '), { tytul: 'kupić baterie', notatki: '' });
  assert.equal(zadanieZMysli('   '), null);
});

test('parking: długi tekst → skrócony tytuł, całość w notatkach', () => {
  const dlugi = 'a'.repeat(200);
  const z = zadanieZMysli(dlugi);
  assert.equal(z.tytul.length, MAKS_TYTUL);
  assert.ok(z.tytul.endsWith('…'));
  assert.equal(z.notatki, dlugi);
  const mail = 'Oferta na łazienkę\nDzień dobry, proszę o wycenę…';
  assert.deepEqual(zadanieZMysli(mail), { tytul: 'Oferta na łazienkę', notatki: mail });
});

test('udostępnianie: łączy title/text/url bez powtórzeń', () => {
  assert.equal(tekstZUdostepnienia(new URLSearchParams('title=Mail&text=Tre%C5%9B%C4%87&url=https%3A%2F%2Fx.pl')), 'Mail\nTreść\nhttps://x.pl');
  assert.equal(tekstZUdostepnienia(new URLSearchParams('title=A&text=A')), 'A');
  assert.equal(tekstZUdostepnienia(new URLSearchParams('')), '');
});

test('numery telefonów', () => {
  assert.equal(oczyscNumer('+48 600-100-200'), '+48600100200');
  assert.equal(numerWhatsApp('600 100 200'), '48600100200');
  assert.equal(numerWhatsApp('+48 600 100 200'), '48600100200');
  assert.equal(numerWhatsApp('0049 151 1234567'), '491511234567');
});

test('linki: mail, SMS, WhatsApp z polskimi znakami i nowymi liniami', () => {
  assert.equal(
    linkWiadomosci({ kanal: 'mail', odbiorca: 'jan@firma.pl', temat: 'Wycena', tresc: 'Dzień dobry\nPozdrawiam' }),
    'mailto:jan@firma.pl?subject=Wycena&body=Dzie%C5%84%20dobry%0D%0APozdrawiam'
  );
  assert.equal(linkWiadomosci({ kanal: 'mail', tresc: '' }), 'mailto:');
  assert.equal(linkWiadomosci({ kanal: 'sms', odbiorca: '600 100 200', tresc: 'Będę o 10' }), 'sms:600100200?&body=B%C4%99d%C4%99%20o%2010');
  assert.equal(linkWiadomosci({ kanal: 'whatsapp', odbiorca: '600100200', tresc: 'Hej & cześć' }), 'https://wa.me/48600100200?text=Hej%20%26%20cze%C5%9B%C4%87');
  assert.equal(linkWiadomosci({ kanal: 'whatsapp', tresc: 'x' }), 'https://wa.me/?text=x');
});

test('sprawdzanie odbiorcy – pusty dozwolony', () => {
  assert.equal(bladOdbiorcy('mail', ''), '');
  assert.equal(bladOdbiorcy('mail', 'jan@firma.pl'), '');
  assert.notEqual(bladOdbiorcy('mail', 'jan'), '');
  assert.equal(bladOdbiorcy('sms', '+48 600 100 200'), '');
  assert.notEqual(bladOdbiorcy('whatsapp', '123'), '');
});

test('ostatni odbiorcy: nowy na górze, bez powtórzeń, maks. 5', () => {
  assert.deepEqual(dopiszOdbiorce(['a', 'b'], 'b'), ['b', 'a']);
  assert.deepEqual(dopiszOdbiorce(['1', '2', '3', '4', '5'], '6'), ['6', '1', '2', '3', '4']);
  assert.deepEqual(dopiszOdbiorce(['a'], '  '), ['a']);
});

test('AI: odpowiedź streszczenia jest prostowana', () => {
  assert.deepEqual(
    sprawdzStreszczenie({ punkty: [' a ', '', 'b', 'c', 'd'], oczekiwania: 'wycena', termin: 'piątek' }),
    { punkty: ['a', 'b', 'c'], oczekiwania: 'wycena', termin: 'piątek' }
  );
  assert.throws(() => sprawdzStreszczenie({}), BladAI);
  assert.equal(
    streszczenieJakoTekst({ punkty: ['a'], oczekiwania: 'x', termin: '' }),
    '✨ Streszczenie:\n• a\n👉 Czego się ode mnie oczekuje: x'
  );
});

test('AI: wiadomość z serwera {tresc, temat} → {tekst, temat}', () => {
  assert.deepEqual(sprawdzWiadomosc({ kanal: 'mail', temat: 'T', tresc: ' Treść ' }), { tekst: 'Treść', temat: 'T' });
  assert.throws(() => sprawdzWiadomosc({ tresc: '' }), BladAI);
});

test('AI: opis błędu – najpierw tekst serwera, potem nasz', () => {
  assert.equal(opisBledu(new BladAI('blad-serwera', 'Limit zapytań')), 'Limit zapytań');
  assert.match(opisBledu(new BladAI('wymaga-serwera')), /serwera AI/);
});

test('AI: adres serwera tylko https (http tylko localhost)', () => {
  assert.equal(normalizujAdres(' https://a.workers.dev/ '), 'https://a.workers.dev');
  assert.equal(normalizujAdres('http://a.workers.dev'), '');
  assert.equal(normalizujAdres('http://localhost:8787'), 'http://localhost:8787');
  assert.equal(normalizujAdres(''), '');
});
