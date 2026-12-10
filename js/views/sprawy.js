// Widok „Sprawy” (etap 4) – trzy krótkie listy rzeczy, które łatwo wylatują z głowy:
//   #sprawy/obiecalem – komu obiecałem oddzwonić / odpisać (licznik dni),
//   #sprawy/platnosci – płatności, także cykliczne (kwota, termin, „Zapłacone”),
//   #sprawy/faktury   – zakończone zlecenia, na które trzeba wystawić fakturę.
// Wejście: karta „📌 Sprawy” na ekranie Dziś albo „Więcej”.
// Ton spokojny: liczymy dni, ale bez wyrzutów i bez czerwonych alarmów.

import { bezpiecznyTekst, pokazKomunikat } from '../ui.js';
import { dzisTekst, opisDaty } from '../zadania/daty.js';
import {
  opisObietnicy, otwarteObietnice, zrobioneWTygodniu, numerDoLinku,
  POWTARZANIE_PLATNOSCI, doZaplaty, opisTerminu, sumaDoKoncaMiesiaca, kwotaSlownie, wczytajKwote,
  doZafakturowania, ostatnioZafakturowane, dzienZakonczenia, dniOd, dniSlownie
} from '../sprawy/model-spraw.js';
import {
  wczytajObietnice, dodajObietnice, zalatwObietnice, usunObietnice,
  wczytajPlatnosci, dodajPlatnosc, zaplacPlatnosc, usunPlatnosc
} from '../sprawy/magazyn-spraw.js';
import { wczytajZadania, zapiszPola, dodajZadanie, usunZadanie } from '../zadania/magazyn-zadan.js';
import { wybierzKontakt } from '../kontakty/okno-kontaktow.js';

export const tytul = 'Sprawy';
export const zakladka = 'dzis'; // wchodzimy z ekranu Dziś

const SEKCJE = {
  obiecalem: { ikona: '📞', nazwa: 'Obiecałem', krotko: 'Obiecałem', pokaz: pokazObietnice },
  platnosci: { ikona: '💳', nazwa: 'Płatności', krotko: 'Płatności', pokaz: pokazPlatnosci },
  faktury: { ikona: '🧾', nazwa: 'Do faktury', krotko: 'Faktury', pokaz: pokazFaktury }
};

export async function pokaz(kontener, parametr) {
  const klucz = SEKCJE[parametr] ? parametr : 'obiecalem';
  const sekcja = SEKCJE[klucz];
  kontener.innerHTML = `
    <h1>${sekcja.ikona} ${sekcja.nazwa}</h1>
    <nav class="chipy" aria-label="Rodzaj spraw">
      ${Object.entries(SEKCJE).map(([k, s]) => `
        <a class="chip" href="#sprawy/${k}" ${k === klucz ? 'aria-current="page"' : ''}>
          <span aria-hidden="true">${s.ikona}</span> ${s.krotko}</a>`).join('')}
    </nav>
    <div id="sekcja"></div>`;
  await sekcja.pokaz(kontener.querySelector('#sekcja'));
}

// Komunikat z „Cofnij”, po którym odświeżamy listę.
function zCofnij(tekst, cofnij, odswiez) {
  pokazKomunikat(tekst, { etykieta: 'Cofnij', wykonaj: async () => { await cofnij(); await odswiez(); } });
}

// Jeden wiersz listy (ten sam wygląd co zadania). `przycisk` – etykieta kółka po lewej.
function wiersz({ id, tytul, szczegoly = [], przycisk, link = null, klasa = '' }) {
  const tresc = `<span class="tytul">${bezpiecznyTekst(tytul)}</span>
    ${szczegoly.length ? `<span class="szczegoly">${szczegoly.join(' · ')}</span>` : ''}`;
  return `
    <li class="zadanie ${klasa}" data-id="${bezpiecznyTekst(id)}">
      <button class="odhacz" data-akcja="gotowe" aria-label="${bezpiecznyTekst(przycisk)}: ${bezpiecznyTekst(tytul)}"></button>
      ${link ? `<a class="tresc" href="${link}">${tresc}</a>` : `<span class="tresc">${tresc}</span>`}
      <button class="usun" data-akcja="usun" aria-label="Usuń: ${bezpiecznyTekst(tytul)}">🗑</button>
    </li>`;
}

// Obsługa kliknięć w liście: { gotowe(id), usun(id) }.
function obsluzListe(element, akcje) {
  element.onclick = async (e) => {
    const przycisk = e.target.closest('button[data-akcja]');
    if (!przycisk) return;
    const id = przycisk.closest('.zadanie').dataset.id;
    await akcje[przycisk.dataset.akcja]?.(id);
  };
}

// ===================== 📞 OBIECAŁEM =====================

async function pokazObietnice(miejsce) {
  miejsce.innerHTML = `
    <p class="podtytul">Komu obiecałeś oddzwonić, odpisać, coś wysłać. Licznik pokazuje, od kiedy czeka.</p>
    <form class="dodaj-sprawe" autocomplete="off">
      <div class="dodaj">
        <label for="obietnica" class="ukryte">Co obiecałeś</label>
        <input id="obietnica" name="tekst" placeholder="np. oddzwonić do Kowalskiego" enterkeyhint="done" required>
        <button class="przycisk glowny" aria-label="Dodaj">＋</button>
      </div>
      <div class="rzad-odbiorcy">
        <label class="pole">📞 Telefon (opcjonalnie – wtedy jest przycisk „Zadzwoń”)
          <input name="telefon" type="tel" inputmode="tel" autocomplete="tel" placeholder="np. 600 100 200">
        </label>
        <button type="button" class="przycisk" id="kontakt-obietnicy" aria-label="Wybierz z Moich kontaktów">👤</button>
      </div>
    </form>
    <div id="lista"></div>
    <p class="podtytul" id="postep"></p>`;

  const lista = miejsce.querySelector('#lista');

  async function odswiez() {
    const wszystkie = await wczytajObietnice();
    const otwarte = otwarteObietnice(wszystkie);
    const ileZrobionych = zrobioneWTygodniu(wszystkie);
    miejsce.querySelector('#postep').textContent = ileZrobionych ? `✓ Załatwione w ostatnim tygodniu: ${ileZrobionych}` : '';

    lista.innerHTML = otwarte.length === 0
      ? '<p class="pusto">Nikt na nic nie czeka. Spokojnie.</p>'
      : `<ul class="zadania">${otwarte.map((o) => {
        const numer = numerDoLinku(o.telefon);
        return wiersz({
          id: o.id,
          tytul: o.tekst,
          przycisk: 'Załatwione',
          szczegoly: [
            `<span class="licznik-dni">⏱ ${opisObietnicy(o.obiecano)}</span>`,
            numer && `<a href="tel:${numer}">📞 Zadzwoń</a>`,
            numer && `<a href="sms:${numer}">💬 SMS</a>`
          ].filter(Boolean)
        });
      }).join('')}</ul>`;
  }

  obsluzListe(lista, {
    gotowe: async (id) => { const c = await zalatwObietnice(id); await odswiez(); zCofnij('Załatwione 👍', c, odswiez); },
    usun: async (id) => { const c = await usunObietnice(id); await odswiez(); zCofnij('Usunięto', c, odswiez); }
  });

  const form = miejsce.querySelector('form');
  // 👤 Telefon z „Moich kontaktów” (etap 5); gdy pole „co” puste – podpowiadamy treść z imieniem
  form.querySelector('#kontakt-obietnicy').addEventListener('click', async () => {
    const kontakt = await wybierzKontakt();
    if (!kontakt || kontakt.bezOdbiorcy) return;
    if (!kontakt.telefon) { pokazKomunikat(`${kontakt.imie} nie ma numeru telefonu.`); return; }
    form.elements.telefon.value = kontakt.telefon;
    if (!form.elements.tekst.value.trim()) form.elements.tekst.value = `oddzwonić: ${kontakt.imie}`;
  });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const tekst = form.elements.tekst.value.trim();
    if (!tekst) return;
    await dodajObietnice({ tekst, telefon: form.elements.telefon.value.trim() });
    form.reset();
    form.elements.tekst.focus();
    await odswiez();
  });

  await odswiez();
}

// ===================== 💳 PŁATNOŚCI =====================

async function pokazPlatnosci(miejsce) {
  const opcje = Object.entries(POWTARZANIE_PLATNOSCI).map(([k, n]) => `<option value="${k}">${n}</option>`).join('');
  miejsce.innerHTML = `
    <p class="plan-krotko" id="suma" hidden></p>
    <div id="lista"></div>
    <details class="karta nowa-platnosc" id="nowa">
      <summary>＋ Nowa płatność</summary>
      <form autocomplete="off">
        <label class="pole">Za co
          <input name="nazwa" placeholder="np. czynsz, ZUS, leasing" required enterkeyhint="next">
        </label>
        <div class="rzad">
          <label class="pole">Kwota (zł)
            <input name="kwota" inputmode="decimal" placeholder="np. 1200">
          </label>
          <label class="pole">Termin
            <input name="termin" type="date" required value="${dzisTekst()}">
          </label>
        </div>
        <label class="pole">Powtarzanie
          <select name="powtarzanie">
            <option value="">Jednorazowo</option>
            ${opcje}
          </select>
        </label>
        <button class="przycisk glowny szeroki">Dodaj płatność</button>
      </form>
    </details>`;

  const lista = miejsce.querySelector('#lista');

  async function odswiez() {
    const wszystkie = await wczytajPlatnosci();
    const otwarte = doZaplaty(wszystkie);
    const dzis = dzisTekst();

    // Suma do końca miesiąca – żeby wiedzieć, ile musi być na koncie
    const suma = sumaDoKoncaMiesiaca(wszystkie);
    const miejsceSumy = miejsce.querySelector('#suma');
    miejsceSumy.hidden = !suma;
    const miesiac = new Date().toLocaleDateString('pl-PL', { month: 'long' });
    miejsceSumy.textContent = `💰 Do zapłaty do końca miesiąca (${miesiac}): ${kwotaSlownie(suma)}`;

    // Bez płatności – formularz od razu otwarty
    if (otwarte.length === 0) miejsce.querySelector('#nowa').open = true;

    lista.innerHTML = otwarte.length === 0
      ? '<p class="pusto">Nie ma nic do zapłacenia.</p>'
      : `<ul class="zadania">${otwarte.map((p) => wiersz({
        id: p.id,
        tytul: p.nazwa,
        przycisk: 'Zapłacone',
        klasa: p.termin < dzis ? 'po-terminie' : '',
        szczegoly: [
          p.kwota && `<strong>${kwotaSlownie(p.kwota)}</strong>`,
          `<span class="${p.termin < dzis ? 'zalegle' : ''}">${opisDaty(p.termin)} (${opisTerminu(p.termin)})</span>`,
          p.powtarzanie && `🔁 ${POWTARZANIE_PLATNOSCI[p.powtarzanie]}`
        ].filter(Boolean)
      })).join('')}</ul>`;
  }

  obsluzListe(lista, {
    gotowe: async (id) => {
      const cofnij = await zaplacPlatnosc(id);
      await odswiez();
      const p = (await wczytajPlatnosci()).find((x) => x.id === id);
      zCofnij(p && !p.zaplacona ? `Zapłacone 👍 Następny termin: ${opisDaty(p.termin)}` : 'Zapłacone 👍', cofnij, odswiez);
    },
    usun: async (id) => { const c = await usunPlatnosc(id); await odswiez(); zCofnij('Usunięto płatność', c, odswiez); }
  });

  const form = miejsce.querySelector('form');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = form.elements;
    const nazwa = f.nazwa.value.trim();
    if (!nazwa || !f.termin.value) return;
    await dodajPlatnosc({ nazwa, kwota: wczytajKwote(f.kwota.value), termin: f.termin.value, powtarzanie: f.powtarzanie.value || null });
    form.reset();
    f.termin.value = dzisTekst();
    pokazKomunikat(`Dodano: ${nazwa}`);
    await odswiez();
  });

  await odswiez();
}

// ===================== 🧾 DO FAKTURY =====================

async function pokazFaktury(miejsce) {
  miejsce.innerHTML = `
    <p class="podtytul">Zakończone zlecenia czekające na fakturę. Zadanie staje się zleceniem po zaznaczeniu „🧾 To zlecenie” w szczegółach albo znaku <strong>$</strong> w szybkim dodawaniu.</p>
    <p class="plan-krotko" id="suma" hidden></p>
    <div id="lista"></div>
    <form class="dodaj" id="reczne" autocomplete="off">
      <label for="reczne-tytul" class="ukryte">Zlecenie spoza aplikacji</label>
      <input id="reczne-tytul" name="tytul" placeholder="Dopisz zlecenie, np. Nowak – montaż" enterkeyhint="done">
      <input name="kwota" class="pole-kwoty" inputmode="decimal" placeholder="zł" aria-label="Kwota (opcjonalnie)">
      <button class="przycisk" aria-label="Dopisz">＋</button>
    </form>
    <details class="pozniej" id="wystawione" hidden>
      <summary></summary>
      <div id="lista-wystawionych"></div>
    </details>`;

  const lista = miejsce.querySelector('#lista');
  const listaWystawionych = miejsce.querySelector('#lista-wystawionych');

  async function odswiez() {
    const zadania = await wczytajZadania();
    const czekajace = doZafakturowania(zadania);
    const wystawione = ostatnioZafakturowane(zadania);

    const suma = czekajace.reduce((s, z) => s + (z.kwotaZlecenia || 0), 0);
    const miejsceSumy = miejsce.querySelector('#suma');
    miejsceSumy.hidden = !suma;
    miejsceSumy.textContent = `💰 Razem do zafakturowania: ${kwotaSlownie(suma)}`;

    lista.innerHTML = czekajace.length === 0
      ? '<p class="pusto">Wszystko zafakturowane. Dobra robota.</p>'
      : `<ul class="zadania">${czekajace.map((z) => {
        const dzien = dzienZakonczenia(z);
        const dni = dzien ? dniOd(dzien) : 0;
        return wiersz({
          id: z.id,
          tytul: z.tytul,
          przycisk: 'Faktura wystawiona',
          link: `#zadanie/${encodeURIComponent(z.id)}`,
          szczegoly: [
            z.kwotaZlecenia && `<strong>${kwotaSlownie(z.kwotaZlecenia)}</strong>`,
            dzien && `<span class="licznik-dni">zakończone ${dni === 0 ? 'dziś' : `${dniSlownie(dni)} temu`}</span>`
          ].filter(Boolean)
        });
      }).join('')}</ul>`;

    // Ostatnio wystawione – zwinięte, z możliwością cofnięcia pomyłki
    miejsce.querySelector('#wystawione').hidden = wystawione.length === 0;
    miejsce.querySelector('#wystawione summary').textContent = `Wystawione w ostatnich 30 dniach (${wystawione.length})`;
    listaWystawionych.innerHTML = `<ul class="zadania">${wystawione.map((z) => `
      <li class="zadanie zrobione" data-id="${bezpiecznyTekst(z.id)}">
        <button class="odhacz" data-akcja="przywroc" aria-label="Jednak bez faktury: ${bezpiecznyTekst(z.tytul)}">✓</button>
        <a class="tresc" href="#zadanie/${encodeURIComponent(z.id)}">
          <span class="tytul">${bezpiecznyTekst(z.tytul)}</span>
          <span class="szczegoly">faktura ${bezpiecznyTekst(opisDaty(z.fakturaWystawiona))}${z.kwotaZlecenia ? ` · ${kwotaSlownie(z.kwotaZlecenia)}` : ''}</span>
        </a>
      </li>`).join('')}</ul>`;
  }

  obsluzListe(lista, {
    gotowe: async (id) => {
      await zapiszPola(id, { fakturaWystawiona: dzisTekst() });
      await odswiez();
      zCofnij('Faktura odnotowana 👍', () => zapiszPola(id, { fakturaWystawiona: null }), odswiez);
    },
    // Usunięcie z listy = zlecenie bez faktury (zadanie zostaje w „Ukończonych”)
    usun: async (id) => {
      await zapiszPola(id, { zlecenie: false });
      await odswiez();
      zCofnij('Usunięto z listy do faktury', () => zapiszPola(id, { zlecenie: true }), odswiez);
    }
  });

  obsluzListe(listaWystawionych, {
    przywroc: async (id) => {
      await zapiszPola(id, { fakturaWystawiona: null });
      await odswiez();
    }
  });

  // Zlecenie zrobione „poza aplikacją” – dopisujemy jako zakończone zadanie-zlecenie
  const form = miejsce.querySelector('#reczne');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const tytul = form.elements.tytul.value.trim();
    if (!tytul) return;
    const nowe = await dodajZadanie({
      tytul, zlecenie: true, kwotaZlecenia: wczytajKwote(form.elements.kwota.value),
      ukonczone: true, ukonczonoO: new Date().toISOString()
    });
    form.reset();
    await odswiez();
    zCofnij(`Dopisano: ${tytul}`, () => usunZadanie(nowe.id), odswiez);
  });

  await odswiez();
}
