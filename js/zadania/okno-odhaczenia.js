// OKIENKO PRZY ODHACZANIU (etap 2) – „Jak poszło?”
// Pomaga odróżnić „zrobione naprawdę” od „odegrane w głowie”.
//
// Użycie: const wynik = await odhaczZPotwierdzeniem(zadanie)
//   wynik: null (anulowano) albo { tekst, cofnij, wynik }
//     tekst  – komunikat do pokazania (bez wyrzutów),
//     cofnij – funkcja cofająca zmianę,
//     wynik  – "zrobione" | "czesciowo" | "zaplanowane".

import { bezpiecznyTekst } from '../ui.js';
import { opisDaty } from './daty.js';
import { WYNIKI } from './model.js';
import { odhaczZadanie } from './magazyn-zadan.js';

// Pyta o wynik. Zwraca klucz z WYNIKI albo null.
function zapytajOWynik(zadanie) {
  return new Promise((zakoncz) => {
    const okno = document.createElement('dialog');
    okno.className = 'okno';
    okno.innerHTML = `
      <form method="dialog">
        <h2>Jak poszło?</h2>
        <p class="podtytul">${bezpiecznyTekst(zadanie.tytul)}</p>
        ${Object.entries(WYNIKI).map(([klucz, opis], i) => `
          <button class="przycisk szeroki${i === 0 ? ' glowny' : ''}" value="${klucz}">${opis}</button>`).join('')}
        <button class="przycisk szeroki" value="anuluj">Anuluj</button>
      </form>`;
    okno.addEventListener('close', () => {
      okno.remove();
      zakoncz(WYNIKI[okno.returnValue] ? okno.returnValue : null);
    });
    document.body.append(okno);
    okno.showModal();
  });
}

// Komunikaty po odpowiedzi – spokojne, bez oceniania.
function komunikat(wynik, nastepne, zadanie) {
  // ETAP 4: zakończone zlecenie trafia na listę „Do faktury” – mówimy o tym
  if (wynik === 'zrobione' && zadanie.zlecenie) return 'Zrobione 👍 Zlecenie czeka na fakturę (📌 Sprawy).';
  if (wynik === 'zrobione') return nastepne ? `Zrobione 👍 Następne: ${opisDaty(nastepne.data)}` : 'Zrobione 👍';
  if (wynik === 'czesciowo') return 'Dobry krok. Zadanie zostaje na liście.';
  return 'Plan to też krok. Zadanie zostaje na liście.';
}

export async function odhaczZPotwierdzeniem(zadanie) {
  const wynik = await zapytajOWynik(zadanie);
  if (!wynik) return null;
  const { cofnij, nastepne } = await odhaczZadanie(zadanie.id, wynik);
  return { tekst: komunikat(wynik, nastepne, zadanie), cofnij, wynik };
}
