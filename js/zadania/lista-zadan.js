// WYGLĄD LISTY ZADAŃ – wspólny dla ekranów „Dziś” i „Zadania”.
//
// Użycie: pokazListeZadan(element, zadania, { poZmianie, listy })
//   element   – gdzie wstawić listę,
//   zadania   – już przefiltrowane i posortowane,
//   poZmianie – funkcja wołana po odhaczeniu/usunięciu/cofnięciu (odświeża ekran),
//   listy     – własne listy (do pokazania kolorowej kropki i nazwy listy).
// Stuknięcie w tytuł otwiera szczegóły zadania (#zadanie/<id>).

import { bezpiecznyTekst, pokazKomunikat } from '../ui.js';
import { opisDaty } from './daty.js';
import { czyZalegle, postepPodzadan, NISKA_ENERGIA, godzinaWyjscia } from './model.js';
import { minutyDoTerminu, opisOdliczania } from './energia-terminy.js';
import { odznaczZadanie, usunZadanie } from './magazyn-zadan.js';
import { odhaczZPotwierdzeniem } from './okno-odhaczenia.js';

// Znaczniki priorytetu (kolor ustawia CSS przez klasę prio-1..3).
const NAZWY_PRIORYTETU = { 1: 'niski', 2: 'średni', 3: 'wysoki' };
// Znacznik stanu po „Jak poszło?” (zadanie zostało na liście)
const NAZWY_STANU = { czesciowo: '⏳ w toku', zaplanowane: '📝 zaplanowane' };

// Linijka pod tytułem: przy niskiej energii – wersja minimum (jeśli jest), inaczej pierwszy ruch.
function linijkaKroku(z, energia) {
  if (z.ukonczone) return '';
  if (energia && energia <= NISKA_ENERGIA && z.wersjaMinimum) {
    return `<span class="pierwszy-ruch">🪶 Minimum: ${bezpiecznyTekst(z.wersjaMinimum)}</span>`;
  }
  return z.pierwszyRuch ? `<span class="pierwszy-ruch">👉 ${bezpiecznyTekst(z.pierwszyRuch)}</span>` : '';
}

function wierszZadania(z, listy, energia) {
  const doTerminu = z.ukonczone ? null : minutyDoTerminu(z.terminWewnetrzny);
  const termin = [opisDaty(z.data), z.godzina].filter(Boolean).join(', ');
  const zalegle = czyZalegle(z) ? ' zalegle' : '';
  const lista = listy.find((l) => l.id === z.listaId);
  const postep = postepPodzadan(z);

  // Drobne informacje pod tytułem – tylko te, które są
  const znaczniki = [
    termin && `<span class="${zalegle}">${bezpiecznyTekst(termin)}</span>`,
    !z.ukonczone && godzinaWyjscia(z) && `<span class="wyjscie">🚗 wyjdź ${godzinaWyjscia(z)}</span>`,
    z.powtarzanie && '<span aria-label="powtarza się">🔁</span>',
    z.zlecenie && '<span aria-label="zlecenie do faktury">🧾</span>',
    postep && `<span aria-label="podzadania">☑︎ ${postep.zrobione}/${postep.wszystkie}</span>`,
    doTerminu !== null && `<span class="termin-wewn">⏳ ${opisOdliczania(doTerminu)}</span>`,
    z.stanWykonania && !z.ukonczone && `<span>${NAZWY_STANU[z.stanWykonania] || ''}</span>`,
    z.energia && `<span aria-label="energia ${z.energia} na 5">⚡${z.energia}</span>`,
    z.priorytet && `<span class="prio prio-${z.priorytet}">priorytet ${NAZWY_PRIORYTETU[z.priorytet]}</span>`,
    lista && `<span><span class="kropka" style="background:${bezpiecznyTekst(lista.kolor)}"></span>${bezpiecznyTekst(lista.nazwa)}</span>`
  ].filter(Boolean);

  return `
    <li class="zadanie${z.ukonczone ? ' zrobione' : ''} prio-ramka-${z.priorytet}" data-id="${bezpiecznyTekst(z.id)}">
      <button class="odhacz" data-akcja="odhacz"
        aria-label="${z.ukonczone ? 'Przywróć' : 'Odhacz'}: ${bezpiecznyTekst(z.tytul)}"
        aria-pressed="${z.ukonczone}">${z.ukonczone ? '✓' : ''}</button>
      <a class="tresc" href="#zadanie/${encodeURIComponent(z.id)}">
        <span class="tytul">${bezpiecznyTekst(z.tytul)}</span>
        ${linijkaKroku(z, energia)}
        ${znaczniki.length ? `<span class="szczegoly">${znaczniki.join(' · ')}</span>` : ''}
      </a>
      <button class="usun" data-akcja="usun" aria-label="Usuń: ${bezpiecznyTekst(z.tytul)}">🗑</button>
    </li>`;
}

// energia (opcjonalnie) – „moja energia teraz”; przy 1–2 pokazujemy wersje minimum.
export function pokazListeZadan(element, zadania, { poZmianie, listy = [], energia = null, pustyTekst = 'Nic tu nie ma. Spokojnie.' } = {}) {
  if (zadania.length === 0) {
    element.innerHTML = `<p class="pusto">${bezpiecznyTekst(pustyTekst)}</p>`;
    return;
  }
  element.innerHTML = `<ul class="zadania">${zadania.map((z) => wierszZadania(z, listy, energia)).join('')}</ul>`;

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
        // Najpierw pytamy „Jak poszło?” – Anuluj nic nie zmienia
        const wynik = await odhaczZPotwierdzeniem(zadanie);
        if (!wynik) return;
        ({ cofnij, tekst } = wynik);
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
