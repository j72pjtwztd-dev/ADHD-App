// Widok „Dziś” – ekran startowy. W kolejnych etapach: jedna najważniejsza rzecz na dziś.

import { dzisiajSlownie } from '../ui.js';

export const tytul = 'Dziś';

export function pokaz(kontener) {
  kontener.innerHTML = `
    <h1>Dzień dobry</h1>
    <p class="podtytul">${dzisiajSlownie()}</p>

    <div class="karta">
      <h2>Twoja jedna rzecz</h2>
      <p>Wkrótce tu zobaczysz jedno najważniejsze zadanie na dziś.</p>
    </div>

    <p class="podtytul">Aplikacja działa też bez internetu.</p>
  `;
}
