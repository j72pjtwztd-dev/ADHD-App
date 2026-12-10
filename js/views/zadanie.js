// Widok „Szczegóły zadania” – adres #zadanie/<id>.
// Wszystkie pola zapisują się same po zmianie (bez przycisku „Zapisz” – mniej do pamiętania).

import { bezpiecznyTekst, pokazKomunikat } from '../ui.js';
import { POWTARZANIE, PRIORYTETY, SKRZYNKA, noweId, godzinaWyjscia } from '../zadania/model.js';
import { wczytajZadanie, zapiszPola, odznaczZadanie, usunZadanie } from '../zadania/magazyn-zadan.js';
import { odhaczZPotwierdzeniem } from '../zadania/okno-odhaczenia.js';
import { porownanieCzasu } from '../skupienie/czas.js';
import { wczytajListy } from '../zadania/listy.js';
import { eksportujDoKalendarza } from '../kalendarz/eksport-ics.js';
import { wczytajKwote } from '../sprawy/model-spraw.js';
import { opisDaty } from '../zadania/daty.js';
import { ai } from '../ai/adapter.js';
import { opisBledu, streszczenieJakoTekst } from '../ai/odpowiedzi.js';

// Od ilu znaków notatki uznajemy za „długi tekst” wart streszczenia.
const DLUGI_TEKST = 300;

export const tytul = 'Zadanie';
export const zakladka = 'zadania'; // podświetlona pozycja w dolnym pasku

// Wraca do poprzedniego ekranu (albo do Zadań, jeśli weszliśmy z linku).
function wroc() {
  if (history.length > 1) history.back();
  else location.hash = '#zadania';
}

export async function pokaz(kontener, parametr) {
  const id = decodeURIComponent(parametr || '');
  const z = await wczytajZadanie(id);
  if (!z) {
    kontener.innerHTML = `
      <h1>Nie ma takiego zadania</h1>
      <p>Mogło zostać usunięte.</p>
      <a class="przycisk szeroki" href="#zadania">Wróć do zadań</a>`;
    return;
  }
  const listy = await wczytajListy();

  const opcja = (wartosc, nazwa, wybrana) =>
    `<option value="${bezpiecznyTekst(wartosc)}" ${wybrana ? 'selected' : ''}>${bezpiecznyTekst(nazwa)}</option>`;

  kontener.innerHTML = `
    <div class="naglowek-listy">
      <button class="przycisk" id="wroc">← Wróć</button>
      ${z.ukonczone ? '' : `<a class="przycisk glowny" href="#skupienie/${encodeURIComponent(z.id)}">🎯 Jedna rzecz</a>`}
    </div>

    <form class="szczegoly-zadania" autocomplete="off">
      <label class="ukryte" for="tytul">Tytuł</label>
      <input id="tytul" name="tytul" class="pole-tytulu" value="${bezpiecznyTekst(z.tytul)}" required>

      <!-- ETAP 2: pierwszy fizyczny ruch – coś, co da się zrobić rękami w 2 minuty -->
      <label class="pole wyroznione">👉 Pierwszy fizyczny ruch (do 2 minut)
        <input name="pierwszyRuch" value="${bezpiecznyTekst(z.pierwszyRuch || '')}" placeholder="np. otwórz Gmaila i wpisz adres klienta" enterkeyhint="done">
      </label>

      <label class="pole">Notatki
        <textarea name="notatki" rows="3" placeholder="Szczegóły, adres, telefon…">${bezpiecznyTekst(z.notatki)}</textarea>
      </label>
      <!-- ETAP 5: streszczenie długiego tekstu (np. przekazanego maila) – tylko z serwerem AI -->
      <div id="streszczenie" class="streszczenie" hidden>
        <button type="button" class="przycisk" id="strescz">✨ Streść: 3 punkty + czego ode mnie chcą</button>
        <p class="podtytul" id="strescz-info"></p>
        <div id="strescz-wynik"></div>
      </div>

      <div class="rzad">
        <label class="pole">Data
          <input type="date" name="data" value="${z.data || ''}">
        </label>
        <label class="pole">Godzina
          <input type="time" name="godzina" value="${z.godzina || ''}">
        </label>
      </div>

      <label class="pole">Ile to potrwa (minuty)
        <input type="number" name="czasMin" min="0" step="5" inputmode="numeric" value="${z.czasMin ?? ''}" placeholder="np. 30">
      </label>
      <!-- ETAP 3: dojazd do klienta → alarm wyjścia (w Kalendarzu Apple po eksporcie .ics) -->
      <label class="pole">🚗 Dojazd (minuty)
        <input type="number" name="dojazdMin" min="0" step="5" inputmode="numeric" value="${z.dojazdMin ?? ''}" placeholder="np. 25">
      </label>
      <p class="podtytul" id="wyjscie"></p>
      <!-- ETAP 2c: sztuczny termin wewnętrzny – wcześniejszy niż prawdziwy, z odliczaniem -->
      <label class="pole">⏳ Mój termin (wcześniej niż prawdziwy)
        <input type="datetime-local" name="terminWewnetrzny" value="${bezpiecznyTekst(z.terminWewnetrzny || '')}">
      </label>
      ${z.czasFaktycznyMin ? `<p class="podtytul">⏱ Faktycznie: ${bezpiecznyTekst(porownanieCzasu(z.czasMin, z.czasFaktycznyMin))}</p>` : ''}

      <fieldset class="segmenty">
        <legend>Priorytet</legend>
        ${Object.entries(PRIORYTETY).map(([wartosc, nazwa]) => `
          <label class="segment prio-ramka-${wartosc}">
            <input type="radio" name="priorytet" value="${wartosc}" ${Number(wartosc) === z.priorytet ? 'checked' : ''}>
            <span>${nazwa}</span>
          </label>`).join('')}
      </fieldset>

      <!-- ETAP 2: energia potrzebna do zadania i wersja na słaby dzień -->
      <fieldset class="segmenty szesc">
        <legend>⚡ Ile energii wymaga (1 mało – 5 dużo)</legend>
        ${['', 1, 2, 3, 4, 5].map((wartosc) => `
          <label class="segment">
            <input type="radio" name="energia" value="${wartosc}" ${(z.energia ?? '') === wartosc ? 'checked' : ''}>
            <span>${wartosc || '–'}</span>
          </label>`).join('')}
      </fieldset>

      <label class="pole">Wersja minimum (na słaby dzień)
        <input name="wersjaMinimum" value="${bezpiecznyTekst(z.wersjaMinimum || '')}" placeholder="np. tylko krótki SMS: „Odezwę się jutro”" enterkeyhint="done">
      </label>

      <!-- ETAP 4: zlecenie dla klienta → po „Zrobione” trafia na listę „Do faktury” -->
      <label class="pole-wyboru">
        <input type="checkbox" name="zlecenie" ${z.zlecenie ? 'checked' : ''}>
        <span>🧾 To zlecenie – po zrobieniu trafi na listę „Do faktury”</span>
      </label>
      <label class="pole" id="pole-kwoty" ${z.zlecenie ? '' : 'hidden'}>Kwota do faktury (zł, opcjonalnie)
        <input name="kwotaZlecenia" inputmode="decimal" value="${z.kwotaZlecenia ?? ''}" placeholder="np. 800">
      </label>
      ${z.fakturaWystawiona ? `<p class="podtytul">🧾 Faktura wystawiona: ${bezpiecznyTekst(opisDaty(z.fakturaWystawiona))}</p>` : ''}

      <label class="pole">Lista
        <select name="listaId">
          ${opcja(SKRZYNKA, '📥 Skrzynka', z.listaId === SKRZYNKA)}
          ${listy.map((l) => opcja(l.id, l.nazwa, z.listaId === l.id)).join('')}
        </select>
      </label>

      <label class="pole">Powtarzanie
        <select name="powtarzanie">
          ${opcja('', 'Nie powtarza się', !z.powtarzanie)}
          ${Object.entries(POWTARZANIE).map(([k, nazwa]) => opcja(k, nazwa, z.powtarzanie === k)).join('')}
        </select>
      </label>
    </form>

    <h2>Podzadania</h2>
    <div id="podzadania"></div>
    <form class="dodaj" id="dodaj-podzadanie" autocomplete="off">
      <label for="nowe-podzadanie" class="ukryte">Nowe podzadanie</label>
      <input id="nowe-podzadanie" name="tytul" placeholder="Dodaj krok…" enterkeyhint="done">
      <button class="przycisk" aria-label="Dodaj krok">＋</button>
    </form>

    <button class="przycisk szeroki" id="do-kalendarza">📅 Dodaj do Kalendarza Apple</button>
    <button class="przycisk glowny szeroki" id="odhacz">${z.ukonczone ? '↩︎ Przywróć zadanie' : '✓ Odhacz'}</button>
    <button class="przycisk szeroki" id="usun">🗑 Usuń zadanie</button>
  `;

  kontener.querySelector('#wroc').addEventListener('click', wroc);

  // --- Zapis pól po każdej zmianie ---
  const formularz = kontener.querySelector('.szczegoly-zadania');
  formularz.addEventListener('submit', (e) => e.preventDefault()); // Enter w tytule nic nie wysyła
  formularz.addEventListener('change', async () => {
    const f = formularz.elements;
    const tytulZadania = f.tytul.value.trim();
    if (!tytulZadania) { f.tytul.value = z.tytul; return; } // pusty tytuł – wracamy do starego
    const czas = parseInt(f.czasMin.value, 10);
    const dojazd = parseInt(f.dojazdMin.value, 10);
    Object.assign(z, {
      tytul: tytulZadania,
      pierwszyRuch: f.pierwszyRuch.value.trim(),
      energia: Number(f.energia.value) || null,
      wersjaMinimum: f.wersjaMinimum.value.trim(),
      notatki: f.notatki.value,
      data: f.data.value || null,
      godzina: f.godzina.value || null,
      terminWewnetrzny: f.terminWewnetrzny.value || null,
      czasMin: Number.isFinite(czas) && czas > 0 ? czas : null,
      dojazdMin: Number.isFinite(dojazd) && dojazd > 0 ? dojazd : null,
      priorytet: Number(f.priorytet.value),
      listaId: f.listaId.value,
      powtarzanie: f.powtarzanie.value || null,
      zlecenie: f.zlecenie.checked,
      kwotaZlecenia: wczytajKwote(f.kwotaZlecenia.value)
    });
    kontener.querySelector('#pole-kwoty').hidden = !z.zlecenie;
    await zapiszPola(z.id, z);
    pokazWyjscie();
  });

  // Podpowiedź „wyjdź o …” pod polem dojazdu
  function pokazWyjscie() {
    const wyjscie = godzinaWyjscia(z);
    const el = kontener.querySelector('#wyjscie');
    if (!el) return; // ekran już zamknięty (zmiana zapisana przy wyjściu)
    el.textContent = wyjscie ? `🚗 Wyjdź o ${wyjscie}` : (z.dojazdMin && !z.godzina ? 'Ustaw godzinę, żeby policzyć wyjście.' : '');
    el.hidden = !el.textContent;
  }
  pokazWyjscie();

  // --- ✨ Streszczenie długich notatek (etap 5, wymaga serwera AI) ---
  const blokStreszczenia = kontener.querySelector('#streszczenie');
  const przyciskStreszczenia = kontener.querySelector('#strescz');
  function pokazStreszczenie() {
    blokStreszczenia.hidden = formularz.elements.notatki.value.trim().length < DLUGI_TEKST;
    przyciskStreszczenia.disabled = !ai.dostepne();
    kontener.querySelector('#strescz-info').textContent = ai.dostepne() ? '' : 'Wymaga serwera AI (Więcej → ✨ Serwer AI).';
  }
  pokazStreszczenie();
  formularz.elements.notatki.addEventListener('input', pokazStreszczenie);

  przyciskStreszczenia.addEventListener('click', async () => {
    const wynikEl = kontener.querySelector('#strescz-wynik');
    przyciskStreszczenia.disabled = true;
    przyciskStreszczenia.textContent = '✨ Czytam…';
    try {
      const wynik = await ai.streszczenie(formularz.elements.notatki.value);
      wynikEl.innerHTML = `
        <div class="karta">
          <ul>${wynik.punkty.map((p) => `<li>${bezpiecznyTekst(p)}</li>`).join('')}</ul>
          ${wynik.oczekiwania ? `<p><strong>👉 Czego się ode mnie oczekuje:</strong> ${bezpiecznyTekst(wynik.oczekiwania)}</p>` : ''}
          ${wynik.termin ? `<p><strong>⏰ Termin:</strong> ${bezpiecznyTekst(wynik.termin)}</p>` : ''}
          <button type="button" class="przycisk szeroki" id="dopisz-streszczenie">Dopisz na górę notatek</button>
        </div>`;
      wynikEl.querySelector('#dopisz-streszczenie').addEventListener('click', () => {
        const pole = formularz.elements.notatki;
        pole.value = `${streszczenieJakoTekst(wynik)}\n\n${pole.value}`;
        formularz.dispatchEvent(new Event('change')); // zapis jak przy zwykłej zmianie
        wynikEl.innerHTML = '';
        pokazKomunikat('Dopisano streszczenie');
      });
    } catch (blad) {
      pokazKomunikat(opisBledu(blad));
    } finally {
      przyciskStreszczenia.disabled = !ai.dostepne();
      przyciskStreszczenia.textContent = '✨ Streść: 3 punkty + czego ode mnie chcą';
    }
  });

  // --- Eksport tego zadania do Kalendarza Apple (.ics, z alarmami) ---
  kontener.querySelector('#do-kalendarza').addEventListener('click', async () => {
    if (!z.data) { pokazKomunikat('Najpierw ustaw datę zadania.'); return; }
    try {
      await eksportujDoKalendarza([z], z.tytul);
    } catch (blad) {
      console.error(blad);
      pokazKomunikat('Nie udało się przygotować pliku.');
    }
  });

  // --- Podzadania ---
  const miejscePodzadan = kontener.querySelector('#podzadania');
  function pokazPodzadania() {
    miejscePodzadan.innerHTML = z.podzadania.length === 0 ? '' : `
      <ul class="zadania">
        ${z.podzadania.map((p) => `
          <li class="zadanie podzadanie${p.zrobione ? ' zrobione' : ''}" data-id="${bezpiecznyTekst(p.id)}">
            <button class="odhacz" data-akcja="odhacz" aria-pressed="${p.zrobione}"
              aria-label="${p.zrobione ? 'Odznacz' : 'Odhacz'}: ${bezpiecznyTekst(p.tytul)}">${p.zrobione ? '✓' : ''}</button>
            <span class="tresc"><span class="tytul">${bezpiecznyTekst(p.tytul)}</span></span>
            <button class="usun" data-akcja="usun" aria-label="Usuń krok: ${bezpiecznyTekst(p.tytul)}">✕</button>
          </li>`).join('')}
      </ul>`;
  }
  async function zapiszPodzadania() {
    await zapiszPola(z.id, { podzadania: z.podzadania });
    pokazPodzadania();
  }

  miejscePodzadan.addEventListener('click', async (e) => {
    const przycisk = e.target.closest('button[data-akcja]');
    if (!przycisk) return;
    const idP = przycisk.closest('.podzadanie').dataset.id;
    if (przycisk.dataset.akcja === 'odhacz') {
      z.podzadania = z.podzadania.map((p) => (p.id === idP ? { ...p, zrobione: !p.zrobione } : p));
    } else {
      z.podzadania = z.podzadania.filter((p) => p.id !== idP);
    }
    await zapiszPodzadania();
  });

  const formPodzadania = kontener.querySelector('#dodaj-podzadanie');
  formPodzadania.addEventListener('submit', async (e) => {
    e.preventDefault();
    const pole = formPodzadania.elements.tytul;
    const tekst = pole.value.trim();
    if (!tekst) return;
    pole.value = '';
    pole.focus();
    z.podzadania = [...z.podzadania, { id: noweId('p'), tytul: tekst, zrobione: false }];
    await zapiszPodzadania();
  });
  pokazPodzadania();

  // --- Odhaczenie / przywrócenie całego zadania ---
  kontener.querySelector('#odhacz').addEventListener('click', async () => {
    let cofnij;
    let tekst;
    if (z.ukonczone) {
      cofnij = await odznaczZadanie(z.id);
      tekst = 'Przywrócono zadanie';
    } else {
      // Najpierw „Jak poszło?” – Anuluj nic nie zmienia
      const wynik = await odhaczZPotwierdzeniem(z);
      if (!wynik) return;
      ({ cofnij, tekst } = wynik);
    }
    wroc();
    pokazKomunikat(tekst, { etykieta: 'Cofnij', wykonaj: async () => { await cofnij(); window.dispatchEvent(new HashChangeEvent('hashchange')); } });
  });

  // --- Usunięcie ---
  kontener.querySelector('#usun').addEventListener('click', async () => {
    const cofnij = await usunZadanie(z.id);
    wroc();
    pokazKomunikat('Usunięto zadanie', { etykieta: 'Cofnij', wykonaj: async () => { await cofnij(); window.dispatchEvent(new HashChangeEvent('hashchange')); } });
  });
}
