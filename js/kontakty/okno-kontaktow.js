// OKNO „WYBIERZ KONTAKT” – używane w „Napisz wiadomość” i w „Obiecałem”.
//
// Użycie: const kontakt = await wybierzKontakt()   // { imie, telefon, email } albo null
//
// Co jest w okienku:
// - szukanie w „Moich kontaktach” (lista w aplikacji),
// - „📱 Z kontaktów telefonu” – TYLKO gdy przeglądarka na to pozwala (Android/Chrome,
//   w Safari po włączeniu eksperymentalnej opcji „Contact Picker API”),
// - „➕ Nowy kontakt” – imię + telefon/e-mail. Pola mają autouzupełnianie, więc iPhone
//   może podpowiedzieć „Autouzupełnij kontakt” nad klawiaturą.

import { bezpiecznyTekst, pokazKomunikat } from '../ui.js';
import { szukajKontaktow, utworzKontakt, zKontaktuTelefonu } from './model-kontaktow.js';
import { wczytajKontakty, zapiszKontakt, usunKontakt } from './magazyn-kontaktow.js';

// Czy przeglądarka daje systemowy wybór kontaktu (Contact Picker API).
export const czyKontaktyTelefonu = Boolean(globalThis.navigator?.contacts?.select);

export function wybierzKontakt() {
  return new Promise((zakoncz) => {
    let wybrany = null;
    const okno = document.createElement('dialog');
    okno.className = 'okno okno-kontaktow';
    okno.innerHTML = `
      <h2>👤 Wybierz kontakt</h2>
      <label class="ukryte" for="szukaj-kontaktu">Szukaj</label>
      <input id="szukaj-kontaktu" class="pole-szukania" type="search" placeholder="Szukaj: imię albo numer" autocomplete="off">
      <ul class="lista-kontaktow" id="lista-kontaktow"></ul>
      ${czyKontaktyTelefonu ? '<button type="button" class="przycisk szeroki" id="z-telefonu">📱 Z kontaktów telefonu</button>' : ''}
      <details class="nowy-kontakt">
        <summary class="przycisk szeroki">➕ Nowy kontakt</summary>
        <form id="form-kontaktu">
          <label class="pole">Imię i nazwisko
            <input name="imie" autocomplete="name" required>
          </label>
          <label class="pole">Telefon
            <input name="telefon" type="tel" inputmode="tel" autocomplete="tel">
          </label>
          <label class="pole">E-mail
            <input name="email" type="email" inputmode="email" autocomplete="email">
          </label>
          <button class="przycisk glowny szeroki">Zapisz i wybierz</button>
        </form>
      </details>
      <div class="przyciski">
        <button type="button" class="przycisk" id="zamknij-kontakty">Anuluj</button>
      </div>
    `;
    const el = (s) => okno.querySelector(s);

    async function pokazListe() {
      const kontakty = szukajKontaktow(await wczytajKontakty(), el('#szukaj-kontaktu').value);
      el('#lista-kontaktow').innerHTML = kontakty.length === 0
        ? '<li class="pusto">Brak kontaktów. Dodaj pierwszy niżej ⬇️</li>'
        : kontakty.map((k) => `
          <li class="kontakt" data-id="${bezpiecznyTekst(k.id)}">
            <button type="button" class="wybierz">
              <strong>${bezpiecznyTekst(k.imie)}</strong>
              <span class="podtytul">${bezpiecznyTekst([k.telefon, k.email].filter(Boolean).join(' · '))}</span>
            </button>
            <button type="button" class="usun" aria-label="Usuń kontakt ${bezpiecznyTekst(k.imie)}">✕</button>
          </li>`).join('');
      el('#lista-kontaktow').kontakty = kontakty;
    }

    function wybierz(kontakt) {
      wybrany = kontakt;
      okno.close();
    }

    el('#szukaj-kontaktu').addEventListener('input', pokazListe);

    el('#lista-kontaktow').addEventListener('click', async (e) => {
      const wiersz = e.target.closest('.kontakt');
      if (!wiersz) return;
      const kontakt = el('#lista-kontaktow').kontakty.find((k) => k.id === wiersz.dataset.id);
      if (e.target.closest('.wybierz')) return wybierz(kontakt);
      if (e.target.closest('.usun') && confirm(`Usunąć ${kontakt.imie} z Moich kontaktów?`)) {
        await usunKontakt(kontakt.id);
        await pokazListe();
      }
    });

    // Systemowy wybór kontaktu – wybrany kontakt zapisujemy też w „Moich kontaktach”
    el('#z-telefonu')?.addEventListener('click', async () => {
      try {
        const [wynik] = await navigator.contacts.select(['name', 'tel', 'email'], { multiple: false });
        const kontakt = zKontaktuTelefonu(wynik);
        if (!kontakt) { if (wynik) pokazKomunikat('Ten kontakt nie ma numeru ani maila.'); return; }
        wybierz(await zapiszKontakt(kontakt));
      } catch {
        pokazKomunikat('Nie udało się otworzyć kontaktów.');
      }
    });

    el('#form-kontaktu').addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = e.target.elements;
      const kontakt = utworzKontakt({ imie: f.imie.value, telefon: f.telefon.value, email: f.email.value });
      if (!kontakt) { pokazKomunikat('Wpisz imię i telefon albo e-mail.'); return; }
      wybierz(await zapiszKontakt(kontakt));
    });

    el('#zamknij-kontakty').addEventListener('click', () => okno.close());
    okno.addEventListener('close', () => { okno.remove(); zakoncz(wybrany); });

    document.body.append(okno);
    okno.showModal();
    pokazListe();
  });
}
