// OKNO „NOWE ZADANIE” z kalendarza – po stuknięciu w godzinę (albo w dzień).
// Pyta tylko o to, co trzeba: co i ile potrwa. Data i godzina są już znane.
//
// Użycie: const wynik = await oknoNowego({ data, godzina })   // godzina może być null
//   wynik: { tytul, czasMin } albo null (anulowano)

import { bezpiecznyTekst } from '../ui.js';
import { opisDaty } from '../zadania/daty.js';

const CZASY = [15, 30, 45, 60, 90, 120];

export function oknoNowego({ data, godzina = null }) {
  return new Promise((zakoncz) => {
    const okno = document.createElement('dialog');
    okno.className = 'okno';
    const kiedy = [opisDaty(data), godzina].filter(Boolean).join(', ');

    okno.innerHTML = `
      <form method="dialog">
        <h2>Nowe zadanie</h2>
        <p class="podtytul">📅 ${bezpiecznyTekst(kiedy)}</p>
        <label class="pole">Co?
          <input name="tytul" required maxlength="200" placeholder="np. Klient Kowalski – pomiar" enterkeyhint="done">
        </label>
        <label class="pole">Ile potrwa
          <select name="czasMin">
            ${CZASY.map((m) => `<option value="${m}" ${m === 30 ? 'selected' : ''}>${m} min</option>`).join('')}
          </select>
        </label>
        <div class="przyciski">
          <button class="przycisk" value="anuluj" formnovalidate>Anuluj</button>
          <button class="przycisk glowny" value="dodaj">Dodaj</button>
        </div>
      </form>
    `;

    okno.addEventListener('close', () => {
      const f = okno.querySelector('form').elements;
      const tytul = f.tytul.value.trim();
      okno.remove();
      if (okno.returnValue === 'dodaj' && tytul) zakoncz({ tytul, czasMin: Number(f.czasMin.value) });
      else zakoncz(null);
    });

    document.body.append(okno);
    okno.showModal();
    okno.querySelector('input[name="tytul"]').focus();
  });
}
