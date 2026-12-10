// Widok „Dziś” – ekran startowy: zadania na dziś i zaległe.
// Przycisk „🎯 Jedna rzecz” otwiera tryb skupienia z pierwszym zadaniem z listy.

import { dzisiajSlownie } from '../ui.js';
import { zadaniaListy } from '../zadania/model.js';
import { wczytajZadania } from '../zadania/magazyn-zadan.js';
import { pokazListeZadan } from '../zadania/lista-zadan.js';
import { wczytajListy } from '../zadania/listy.js';

export const tytul = 'Dziś';

export async function pokaz(kontener) {
  kontener.innerHTML = `
    <h1>Dzień dobry</h1>
    <p class="podtytul">${dzisiajSlownie()}</p>
    <a class="przycisk glowny szeroki" id="jedna-rzecz" href="#skupienie">🎯 Jedna rzecz – zacznij od pierwszego</a>
    <div id="lista"></div>
    <p><a class="przycisk szeroki" href="#zadania/dzis">＋ Dodaj zadanie na dziś</a></p>
  `;

  const miejsceListy = kontener.querySelector('#lista');
  const listy = await wczytajListy();
  async function odswiez() {
    const zadania = zadaniaListy('dzis', await wczytajZadania());
    kontener.querySelector('#jedna-rzecz').hidden = zadania.length === 0;
    pokazListeZadan(miejsceListy, zadania, {
      poZmianie: odswiez,
      listy,
      pustyTekst: 'Na dziś nic nie zaplanowano. Możesz odpocząć albo dodać jedną rzecz.'
    });
  }
  await odswiez();
}
