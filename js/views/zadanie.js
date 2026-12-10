// Widok „Szczegóły zadania” – adres #zadanie/<id>.
// Wszystkie pola zapisują się same po zmianie (bez przycisku „Zapisz” – mniej do pamiętania).

import { bezpiecznyTekst, pokazKomunikat } from '../ui.js';
import { opisDaty } from '../zadania/daty.js';
import { POWTARZANIE, PRIORYTETY, SKRZYNKA, noweId } from '../zadania/model.js';
import { wczytajZadanie, zapiszPola, odhaczZadanie, odznaczZadanie, usunZadanie } from '../zadania/magazyn-zadan.js';
import { wczytajListy } from '../zadania/listy.js';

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
    </div>

    <form class="szczegoly-zadania" autocomplete="off">
      <label class="ukryte" for="tytul">Tytuł</label>
      <input id="tytul" name="tytul" class="pole-tytulu" value="${bezpiecznyTekst(z.tytul)}" required>

      <label class="pole">Notatki
        <textarea name="notatki" rows="3" placeholder="Szczegóły, adres, telefon…">${bezpiecznyTekst(z.notatki)}</textarea>
      </label>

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

      <fieldset class="segmenty">
        <legend>Priorytet</legend>
        ${Object.entries(PRIORYTETY).map(([wartosc, nazwa]) => `
          <label class="segment prio-ramka-${wartosc}">
            <input type="radio" name="priorytet" value="${wartosc}" ${Number(wartosc) === z.priorytet ? 'checked' : ''}>
            <span>${nazwa}</span>
          </label>`).join('')}
      </fieldset>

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

    <button class="przycisk glowny szeroki" id="odhacz">${z.ukonczone ? '↩︎ Przywróć zadanie' : '✓ Zrobione'}</button>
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
    Object.assign(z, {
      tytul: tytulZadania,
      notatki: f.notatki.value,
      data: f.data.value || null,
      godzina: f.godzina.value || null,
      czasMin: Number.isFinite(czas) && czas > 0 ? czas : null,
      priorytet: Number(f.priorytet.value),
      listaId: f.listaId.value,
      powtarzanie: f.powtarzanie.value || null
    });
    await zapiszPola(z.id, z);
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
      const wynik = await odhaczZadanie(z.id);
      cofnij = wynik.cofnij;
      tekst = wynik.nastepne ? `Zrobione 👍 Następne: ${opisDaty(wynik.nastepne.data)}` : 'Zrobione 👍';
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
