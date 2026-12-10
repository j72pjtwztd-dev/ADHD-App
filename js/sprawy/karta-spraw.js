// KARTA „📌 SPRAWY” NA EKRANIE DZIŚ (etap 4) – krótkie podsumowanie:
// ile obietnic czeka, najbliższa płatność i ile zleceń czeka na fakturę.
// Pokazuje tylko to, co jest. Gdy nic nie czeka – mały link, żeby dało się wejść.

import { bezpiecznyTekst } from '../ui.js';
import { otwarteObietnice, opisObietnicy, bliskiePlatnosci, opisTerminu, kwotaSlownie, doZafakturowania } from './model-spraw.js';
import { wczytajObietnice, wczytajPlatnosci } from './magazyn-spraw.js';

// Zwraca HTML karty. `zadania` – już wczytane zadania (do listy faktur).
export async function kartaSpraw(zadania) {
  const obietnice = otwarteObietnice(await wczytajObietnice());
  const platnosci = bliskiePlatnosci(await wczytajPlatnosci());
  const faktury = doZafakturowania(zadania);

  const linijki = [];
  if (obietnice.length) {
    const najstarsza = obietnice[0];
    linijki.push(`<a href="#sprawy/obiecalem">📞 Obiecane: ${obietnice.length}
      <span class="podtytul">– najdłużej czeka „${bezpiecznyTekst(najstarsza.tekst)}” (${opisObietnicy(najstarsza.obiecano)})</span></a>`);
  }
  if (platnosci.length) {
    const p = platnosci[0];
    const reszta = platnosci.length > 1 ? ` i jeszcze ${platnosci.length - 1}` : '';
    linijki.push(`<a href="#sprawy/platnosci">💳 ${bezpiecznyTekst(p.nazwa)}${p.kwota ? ` ${kwotaSlownie(p.kwota)}` : ''}
      <span class="podtytul">– ${opisTerminu(p.termin)}${reszta}</span></a>`);
  }
  if (faktury.length) {
    linijki.push(`<a href="#sprawy/faktury">🧾 Do faktury: ${faktury.length}</a>`);
  }

  if (!linijki.length) {
    return '<p class="sprawy-pusto"><a href="#sprawy">📌 Sprawy: obietnice, płatności, faktury</a></p>';
  }
  return `<div class="karta sprawy-karta"><h2>📌 Sprawy</h2>${linijki.join('')}</div>`;
}
