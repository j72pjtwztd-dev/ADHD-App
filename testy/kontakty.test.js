// Testy „Moich kontaktów” (etap 5). Uruchomienie: node --test "testy/*.test.js"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { utworzKontakt, dopiszKontakt, szukajKontaktow, zKontaktuTelefonu } from '../js/kontakty/model-kontaktow.js';

test('kontakt wymaga imienia i telefonu albo maila', () => {
  assert.equal(utworzKontakt({ imie: 'Jan' }), null);
  assert.equal(utworzKontakt({ imie: '', telefon: '600100200' }), null);
  const k = utworzKontakt({ imie: ' Jan ', telefon: '600 100 200 ' });
  assert.equal(k.imie, 'Jan');
  assert.equal(k.telefon, '600 100 200');
  assert.ok(k.id);
});

test('dopisanie tego samego kontaktu uzupełnia, nie dubluje', () => {
  const jan = utworzKontakt({ imie: 'Jan Kowalski', telefon: '600100200' });
  let lista = dopiszKontakt([], jan);
  lista = dopiszKontakt(lista, utworzKontakt({ imie: 'jan kowalski', email: 'jan@x.pl' }));
  assert.equal(lista.length, 1);
  assert.equal(lista[0].telefon, '600100200');
  assert.equal(lista[0].email, 'jan@x.pl');
  // ten sam numer z +48 = ten sam kontakt
  lista = dopiszKontakt(lista, utworzKontakt({ imie: 'Janek', telefon: '+48 600 100 200' }));
  assert.equal(lista.length, 1);
  lista = dopiszKontakt(lista, utworzKontakt({ imie: 'Anna', telefon: '700' }));
  assert.equal(lista.length, 2);
});

test('szukanie: bez polskich znaków, po numerze, alfabetycznie', () => {
  const lista = [
    utworzKontakt({ imie: 'Łukasz Żak', telefon: '600 100 200' }),
    utworzKontakt({ imie: 'Anna Nowak', email: 'anna@firma.pl' })
  ];
  assert.deepEqual(szukajKontaktow(lista).map((k) => k.imie), ['Anna Nowak', 'Łukasz Żak']);
  assert.deepEqual(szukajKontaktow(lista, 'lukasz').map((k) => k.imie), ['Łukasz Żak']);
  assert.deepEqual(szukajKontaktow(lista, '100 2').map((k) => k.imie), ['Łukasz Żak']);
  assert.deepEqual(szukajKontaktow(lista, 'firma').map((k) => k.imie), ['Anna Nowak']);
});

test('kontakt z systemowego wyboru (Contact Picker)', () => {
  const k = zKontaktuTelefonu({ name: ['Ola'], tel: ['+48 500 000 000'], email: [] });
  assert.equal(k.imie, 'Ola');
  assert.equal(k.telefon, '+48 500 000 000');
  assert.equal(zKontaktuTelefonu({ name: ['Bez numeru'], tel: [], email: [] }), null);
  assert.equal(zKontaktuTelefonu(undefined), null);
});
