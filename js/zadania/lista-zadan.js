// WYGLĄD LISTY ZADAŃ – wspólny dla ekranów „Dziś” i „Zadania”.
//
// Użycie: pokazListeZadan(element, zadania, { poZmianie })
//   element   – gdzie wstawić listę,
//   zadania   – już przefiltrowane i posortowane,
//   poZmianie – funkcja wołana po odhaczeniu/usunięciu/cofnięciu (odświeża ekran).

import { bezpiecznyTekst, pokazKomunikat } from '../ui.js';
import { opisDaty } from './daty.js';
import { czyZalegle } from './model.js';
import { odhaczZadanie, odznaczZadanie, usunZadanie } from './magazyn-zadan.js';

// Znaczniki priorytetu (kolor ustawia CSS przez klasę prio-1..3).
const NAZWY_PRIORYTETU = { 1: 'niski', 2: 'średni', 3: 'wysoki' };

function wierszZadania(z) {
  const termin = [opisDaty(z.data), z.godzina].filter(Boolean).join(', ');
  const zalegle = czyZalegle(z) ? ' zalegle' : '';
  const prio = z.priorytet ? `<span class="prio prio-${z.priorytet}">priorytet ${NAZWY_PRIORYTETU[z.priorytet]}</span>` : '';
  return `
    <li class="zadanie${z.ukonczone ? ' zrobione' : ''} prio-ramka-${z.priorytet}" data-id="${bezpiecznyTekst(z.id)}">
      <button class="odhacz" data-akcja="odhacz"
        aria-label="${z.ukonczone ? 'Przywróć' : 'Odhacz'}: ${bezpiecznyTekst(z.tytul)}"
        aria-pressed="${z.ukonczone}">${z.ukonczone ? '✓' : ''}</button>
      <div class="tresc">
        <span class="tytul">${bezpiecznyTekst(z.tytul)}</span>
        ${termin || prio ? `<span class="szczegoly${zalegle}">${bezpiecznyTekst(termin)} ${prio}</span>` : ''}
      </div>
      <button class="usun" data-akcja="usun" aria-label="Usuń: ${bezpiecznyTekst(z.tytul)}">🗑</button>
    </li>`;
}

export function pokazListeZadan(element, zadania, { poZmianie, pustyTekst = 'Nic tu nie ma. Spokojnie.' } = {}) {
  if (zadania.length === 0) {
    element.innerHTML = `<p class="pusto">${bezpiecznyTekst(pustyTekst)}</p>`;
    return;
  }
  element.innerHTML = `<ul class="zadania">${zadania.map(wierszZadania).join('')}</ul>`;

  // Jedno nasłuchiwanie na całą listę – sprawdzamy, który przycisk kliknięto.
  element.onclick = async (zdarzenie) => {
    const przycisk = zdarzenie.target.closest('button[data-akcja]');
    if (!przycisk) return;
    const id = przycisk.closest('.zadanie').dataset.id;
    const zadanie = zadania.find((z) => z.id === id);
    if (!zadanie) return;

    let cofnij;
    let tekst;
    if (przycisk.dataset.akcja === 'odhacz') {
      if (zadanie.ukonczone) {
        cofnij = await odznaczZadanie(id);
        tekst = 'Przywrócono zadanie';
      } else {
        cofnij = await odhaczZadanie(id);
        tekst = 'Zrobione 👍';
      }
    } else {
      cofnij = await usunZadanie(id);
      tekst = 'Usunięto zadanie';
    }
    await poZmianie?.();

    // Komunikat z przyciskiem „Cofnij”
    pokazKomunikat(tekst, {
      etykieta: 'Cofnij',
      wykonaj: async () => { await cofnij(); await poZmianie?.(); }
    });
  };
}
