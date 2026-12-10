// Widok „Zadania” – Skrzynka i listy inteligentne (Dziś, Jutro, 7 dni, Wszystkie, Ukończone).
// Adres: #zadania/<id listy>, np. #zadania/jutro. Bez id → Skrzynka.

import { bezpiecznyTekst } from '../ui.js';
import { dzisTekst } from '../zadania/daty.js';
import { LISTY_INTELIGENTNE, znajdzListeInteligentna, zadaniaListy } from '../zadania/model.js';
import { wczytajZadania, dodajZadanie } from '../zadania/magazyn-zadan.js';
import { pokazListeZadan } from '../zadania/lista-zadan.js';

export const tytul = 'Zadania';

export async function pokaz(kontener, parametr) {
  const lista = znajdzListeInteligentna(parametr) || LISTY_INTELIGENTNE[0];

  // Wybór listy – poziomy pasek „chipsów”, aktywna lista wyróżniona
  const wybor = LISTY_INTELIGENTNE.map((l) => `
    <a class="chip" href="#zadania/${l.id}" ${l.id === lista.id ? 'aria-current="page"' : ''}>
      <span aria-hidden="true">${l.ikona}</span> ${bezpiecznyTekst(l.nazwa)}
    </a>`).join('');

  kontener.innerHTML = `
    <h1>${lista.ikona} ${bezpiecznyTekst(lista.nazwa)}</h1>
    <nav class="chipy" aria-label="Listy">${wybor}</nav>

    ${lista.dataNowego ? `
      <form class="dodaj" autocomplete="off">
        <label for="nowe" class="ukryte">Nowe zadanie</label>
        <input id="nowe" name="tytul" placeholder="Dodaj zadanie…" enterkeyhint="done">
        <button class="przycisk glowny" aria-label="Dodaj">＋</button>
      </form>` : ''}

    <div id="lista"></div>
  `;

  const miejsceListy = kontener.querySelector('#lista');

  // Odświeża tylko listę (bez przebudowy całego ekranu – pole wpisywania zostaje)
  async function odswiez() {
    const zadania = await wczytajZadania();
    pokazListeZadan(miejsceListy, zadaniaListy(lista.id, zadania), {
      poZmianie: odswiez,
      pustyTekst: lista.id === 'ukonczone' ? 'Jeszcze nic nie odhaczono.' : 'Nic tu nie ma. Spokojnie.'
    });
  }

  const formularz = kontener.querySelector('.dodaj');
  formularz?.addEventListener('submit', async (zdarzenie) => {
    zdarzenie.preventDefault();
    const pole = formularz.elements.tytul;
    const tytulZadania = pole.value.trim();
    if (!tytulZadania) return;
    // Czyścimy pole od razu – można wpisywać następne, zanim zapis się skończy
    pole.value = '';
    pole.focus();
    await dodajZadanie({ tytul: tytulZadania, data: lista.dataNowego(dzisTekst()) });
    await odswiez();
  });

  await odswiez();
}
