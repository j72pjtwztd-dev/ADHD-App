// Widok „Dziś” – ekran startowy: zadania na dziś i zaległe.
// - „🎯 Jedna rzecz” otwiera tryb skupienia z pierwszym zadaniem z listy,
// - najbliższy sztuczny termin z odliczaniem (etap 2c),
// - „Moja energia teraz” 1–5: zadania wymagające więcej energii chowają się
//   pod „Na lepszy moment”, a przy 1–2 widać wersje minimum (etap 2c),
// - karta „📌 Sprawy”: obietnice, najbliższa płatność, zlecenia do faktury (etap 4).

import { dzisiajSlownie, bezpiecznyTekst } from '../ui.js';
import { zadaniaListy, NISKA_ENERGIA } from '../zadania/model.js';
import { dzisTekst } from '../zadania/daty.js';
import { wczytajZadania } from '../zadania/magazyn-zadan.js';
import { pokazListeZadan } from '../zadania/lista-zadan.js';
import { wczytajListy } from '../zadania/listy.js';
import { podzielWgEnergii, najblizszyTermin, opisOdliczania, minutyDoTerminu } from '../zadania/energia-terminy.js';
import { wczytajEnergie, zapiszEnergie } from '../zadania/energia-teraz.js';
import { planDnia, opisPlanu } from '../kalendarz/plan-dnia.js';
import { kartaSpraw } from '../sprawy/karta-spraw.js';

export const tytul = 'Dziś';

// Odliczanie odświeżamy co 30 s; przy wyjściu z ekranu zatrzymujemy.
let licznikOdliczania;

export async function pokaz(kontener) {
  clearInterval(licznikOdliczania);
  kontener.innerHTML = `
    <h1>Dzień dobry</h1>
    <p class="podtytul">${dzisiajSlownie()}</p>
    <!-- ETAP 3: realny plan dnia (suma czasu + 50% zapasu) -->
    <p class="plan-krotko" id="plan-dnia" hidden></p>

    <a class="karta odliczanie" id="odliczanie" hidden></a>
    <!-- ETAP 4: obietnice, płatności, faktury (tylko gdy coś czeka) -->
    <div id="sprawy"></div>

    <fieldset class="segmenty szesc energia-teraz">
      <legend>⚡ Moja energia teraz</legend>
      ${['', 1, 2, 3, 4, 5].map((w) => `
        <label class="segment">
          <input type="radio" name="energia" value="${w}">
          <span>${w || 'Wszystko'}</span>
        </label>`).join('')}
    </fieldset>
    <p class="podtytul" id="opis-energii"></p>

    <a class="przycisk glowny szeroki" id="jedna-rzecz" href="#skupienie">🎯 Jedna rzecz – zacznij</a>
    <div id="lista"></div>
    <details class="pozniej" id="pozniej" hidden>
      <summary></summary>
      <div id="lista-pozniej"></div>
    </details>
    <p><a class="przycisk szeroki" href="#zadania/dzis">＋ Dodaj zadanie na dziś</a></p>
  `;

  const el = (s) => kontener.querySelector(s);
  const listy = await wczytajListy();
  let energia = await wczytajEnergie();
  el(`.energia-teraz input[value="${energia || ''}"]`).checked = true;

  // Wybór energii – zapis na dziś i odświeżenie listy
  el('.energia-teraz').addEventListener('change', async (e) => {
    energia = Number(e.target.value) || null;
    await zapiszEnergie(energia);
    await odswiez();
  });

  // Karta z najbliższym sztucznym terminem (do 2 dób naprzód)
  let wszystkie = [];
  function pokazOdliczanie() {
    const karta = el('#odliczanie');
    if (!karta) return clearInterval(licznikOdliczania); // ekran już zamknięty
    const t = najblizszyTermin(wszystkie);
    karta.hidden = !t;
    if (!t) return;
    karta.href = `#zadanie/${encodeURIComponent(t.zadanie.id)}`;
    karta.innerHTML = `
      <span class="podtytul">⏳ Twój termin</span>
      <strong>${bezpiecznyTekst(t.zadanie.tytul)}</strong>
      <span class="odliczanie-czas">${opisOdliczania(minutyDoTerminu(t.zadanie.terminWewnetrzny))}</span>`;
  }

  async function odswiez() {
    wszystkie = await wczytajZadania();
    const zadania = zadaniaListy('dzis', wszystkie);
    const { teraz, pozniej } = podzielWgEnergii(zadania, energia);

    // Realny plan dnia – liczony z wszystkich zadań na dziś (także zaległych)
    const plan = planDnia(zadania);
    const miejscePlanu = el('#plan-dnia');
    miejscePlanu.hidden = plan.liczba === 0;
    miejscePlanu.classList.toggle('ostrzezenie', plan.przeladowany);
    miejscePlanu.innerHTML = `${plan.przeladowany ? '⚠️' : '🧭'} ${bezpiecznyTekst(opisPlanu(plan))} <a href="#kalendarz/dzien-${dzisTekst()}">Plan w kalendarzu</a>`;

    el('#jedna-rzecz').hidden = teraz.length === 0;
    el('#jedna-rzecz').href = teraz[0] ? `#skupienie/${encodeURIComponent(teraz[0].id)}` : '#skupienie';
    el('#opis-energii').textContent = energia && energia <= NISKA_ENERGIA
      ? 'Słabszy moment – wystarczy wersja minimum. To też się liczy.'
      : '';

    pokazListeZadan(el('#lista'), teraz, {
      poZmianie: odswiez,
      listy,
      energia,
      pustyTekst: pozniej.length
        ? 'Reszta wymaga więcej energii. Możesz odpocząć albo zajrzeć niżej.'
        : 'Na dziś nic nie zaplanowano. Możesz odpocząć albo dodać jedną rzecz.'
    });

    el('#pozniej').hidden = pozniej.length === 0;
    el('#pozniej summary').textContent = `Na lepszy moment (${pozniej.length})`;
    pokazListeZadan(el('#lista-pozniej'), pozniej, { poZmianie: odswiez, listy });

    pokazOdliczanie();
    el('#sprawy').innerHTML = await kartaSpraw(wszystkie);
  }

  await odswiez();
  licznikOdliczania = setInterval(pokazOdliczanie, 30000);
}
