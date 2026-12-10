// OKNO „NOWA LISTA / EDYTUJ LISTĘ” – nazwa, kolor, ewentualnie usunięcie.
//
// Użycie: const wynik = await oknoListy(lista)   // lista = null → nowa lista
//   wynik: { akcja: 'zapisz', nazwa, kolor } | { akcja: 'usun' } | null (anulowano)

import { bezpiecznyTekst } from '../ui.js';
import { KOLORY } from './listy.js';

export function oknoListy(lista = null) {
  return new Promise((zakoncz) => {
    const okno = document.createElement('dialog');
    okno.className = 'okno';
    const kolorStartowy = lista?.kolor || KOLORY[0];

    okno.innerHTML = `
      <form method="dialog">
        <h2>${lista ? 'Edytuj listę' : 'Nowa lista'}</h2>
        <label class="pole">Nazwa
          <input name="nazwa" required maxlength="40" value="${bezpiecznyTekst(lista?.nazwa || '')}" placeholder="np. Firma">
        </label>
        <fieldset class="kolory">
          <legend>Kolor</legend>
          ${KOLORY.map((k, i) => `
            <label class="kolor" style="--kolor:${k}">
              <input type="radio" name="kolor" value="${k}" ${k === kolorStartowy ? 'checked' : ''}>
              <span class="ukryte">Kolor ${i + 1}</span>
            </label>`).join('')}
        </fieldset>
        <div class="przyciski">
          <button class="przycisk" value="anuluj" formnovalidate>Anuluj</button>
          <button class="przycisk glowny" value="zapisz">Zapisz</button>
        </div>
        ${lista ? '<button class="przycisk szeroki ostrzezenie" value="usun" formnovalidate>Usuń listę (zadania trafią do Skrzynki)</button>' : ''}
      </form>
    `;

    okno.addEventListener('close', () => {
      const formularz = okno.querySelector('form');
      const nazwa = formularz.elements.nazwa.value.trim();
      const kolor = formularz.elements.kolor.value;
      okno.remove();
      if (okno.returnValue === 'zapisz' && nazwa) zakoncz({ akcja: 'zapisz', nazwa, kolor });
      else if (okno.returnValue === 'usun') zakoncz({ akcja: 'usun' });
      else zakoncz(null);
    });

    document.body.append(okno);
    okno.showModal();
  });
}
