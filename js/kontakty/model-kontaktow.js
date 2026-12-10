// MOJE KONTAKTY – czyste funkcje (bez zapisu i ekranu).
//
// Aplikacja PWA na iPhonie NIE ma dostępu do kontaktów telefonu (Apple na to nie pozwala,
// poza eksperymentalną opcją Safari). Dlatego trzymamy małą własną listę: imię + telefon + e-mail.
// Pełny dostęp do kontaktów da dopiero wersja natywna (Capacitor).

import { noweId } from '../zadania/model.js';
import { oczyscNumer } from '../wiadomosci/linki.js';

// Nowy kontakt z poprawionymi polami. Bez imienia albo bez telefonu i maila → null.
export function utworzKontakt({ imie, telefon = '', email = '' }) {
  const k = {
    id: noweId('k'),
    imie: String(imie ?? '').trim(),
    telefon: String(telefon ?? '').trim(),
    email: String(email ?? '').trim()
  };
  if (!k.imie || (!k.telefon && !k.email)) return null;
  return k;
}

// Ten sam kontakt = to samo imię (bez wielkości liter) albo ten sam numer.
function tenSam(a, b) {
  const numerA = oczyscNumer(a.telefon).replace(/^\+48/, '');
  const numerB = oczyscNumer(b.telefon).replace(/^\+48/, '');
  return a.imie.toLowerCase() === b.imie.toLowerCase() || (numerA && numerA === numerB);
}

// Dodaje albo uzupełnia istniejący kontakt (puste pola nie kasują starych). Zwraca nową listę.
export function dopiszKontakt(kontakty, nowy) {
  const stary = kontakty.find((k) => tenSam(k, nowy));
  if (!stary) return [...kontakty, nowy];
  return kontakty.map((k) => (k === stary
    ? { ...k, imie: nowy.imie || k.imie, telefon: nowy.telefon || k.telefon, email: nowy.email || k.email }
    : k));
}

// Usuwa polskie znaki i wielkie litery – „Łukasz” znajdzie się po „lukasz”.
function doSzukania(tekst) {
  return String(tekst ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ł/g, 'l');
}

// Kontakty pasujące do wpisanego tekstu (imię, numer albo mail), alfabetycznie.
export function szukajKontaktow(kontakty, tekst = '') {
  const szukane = doSzukania(tekst).trim();
  const cyfry = szukane.replace(/\D/g, '');
  return kontakty
    .filter((k) => !szukane
      || doSzukania(k.imie).includes(szukane)
      || doSzukania(k.email).includes(szukane)
      || (cyfry.length >= 3 && k.telefon.replace(/\D/g, '').includes(cyfry)))
    .sort((a, b) => a.imie.localeCompare(b.imie, 'pl'));
}

// Wynik systemowego wyboru kontaktu (Contact Picker: { name:[], tel:[], email:[] }) → nasz kontakt.
export function zKontaktuTelefonu(wynik) {
  return utworzKontakt({
    imie: wynik?.name?.[0] || wynik?.tel?.[0] || wynik?.email?.[0] || '',
    telefon: wynik?.tel?.[0] || '',
    email: wynik?.email?.[0] || ''
  });
}
