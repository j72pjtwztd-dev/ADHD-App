// Widok „Zadania” – Skrzynka, listy inteligentne (Dziś, Jutro, 7 dni, Wszystkie, Ukończone)
// i własne listy z kolorami.
// Adres: #zadania/<id listy>, np. #zadania/jutro albo #zadania/l-abc. Bez id → Skrzynka.

import { bezpiecznyTekst, pokazKomunikat } from '../ui.js';
import { dzisTekst } from '../zadania/daty.js';
import { LISTY_INTELIGENTNE, znajdzListeInteligentna, zadaniaListy, porownaj } from '../zadania/model.js';
import { wczytajZadania, dodajZadanie } from '../zadania/magazyn-zadan.js';
import { wczytajListy, dodajListe, zmienListe, usunListe } from '../zadania/listy.js';
import { pokazListeZadan } from '../zadania/lista-zadan.js';
import { oknoListy } from '../zadania/okno-listy.js';

export const tytul = 'Zadania';

// Opis aktualnie oglądanej listy – wspólny kształt dla list inteligentnych i własnych.
function opisListy(parametr, wlasne) {
  const inteligentna = znajdzListeInteligentna(parametr);
  if (inteligentna) {
    return {
      id: inteligentna.id,
      naglowek: `${inteligentna.ikona} ${bezpiecznyTekst(inteligentna.nazwa)}`,
      zadania: (wszystkie) => zadaniaListy(inteligentna.id, wszystkie),
      nowe: inteligentna.dataNowego ? () => ({ data: inteligentna.dataNowego(dzisTekst()) }) : null
    };
  }
  const wlasna = wlasne.find((l) => l.id === parametr);
  if (wlasna) {
    return {
      id: wlasna.id,
      wlasna,
      naglowek: `<span class="kropka duza" style="background:${bezpiecznyTekst(wlasna.kolor)}"></span>${bezpiecznyTekst(wlasna.nazwa)}`,
      zadania: (wszystkie) => wszystkie.filter((z) => !z.ukonczone && z.listaId === wlasna.id).sort(porownaj),
      nowe: () => ({ listaId: wlasna.id })
    };
  }
  return opisListy('skrzynka', wlasne);
}

export async function pokaz(kontener, parametr) {
  const wlasne = await wczytajListy();
  const lista = opisListy(parametr, wlasne);

  // Pasek wyboru listy: inteligentne, potem własne, na końcu „＋ Lista”
  const chip = (id, tresc) =>
    `<a class="chip" href="#zadania/${encodeURIComponent(id)}" ${id === lista.id ? 'aria-current="page"' : ''}>${tresc}</a>`;
  const wybor = [
    ...LISTY_INTELIGENTNE.map((l) => chip(l.id, `<span aria-hidden="true">${l.ikona}</span> ${bezpiecznyTekst(l.nazwa)}`)),
    ...wlasne.map((l) => chip(l.id, `<span class="kropka" style="background:${bezpiecznyTekst(l.kolor)}"></span>${bezpiecznyTekst(l.nazwa)}`)),
    '<button class="chip" id="nowa-lista">＋ Lista</button>'
  ].join('');

  kontener.innerHTML = `
    <div class="naglowek-listy">
      <h1>${lista.naglowek}</h1>
      ${lista.wlasna ? '<button class="przycisk" id="edytuj-liste" aria-label="Edytuj listę">✏️</button>' : ''}
    </div>
    <nav class="chipy" aria-label="Listy">${wybor}</nav>

    ${lista.nowe ? `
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
    pokazListeZadan(miejsceListy, lista.zadania(zadania), {
      poZmianie: odswiez,
      listy: wlasne,
      pustyTekst: lista.id === 'ukonczone' ? 'Jeszcze nic nie odhaczono.' : 'Nic tu nie ma. Spokojnie.'
    });
  }

  // Dodawanie zadania
  const formularz = kontener.querySelector('.dodaj');
  formularz?.addEventListener('submit', async (zdarzenie) => {
    zdarzenie.preventDefault();
    const pole = formularz.elements.tytul;
    const tytulZadania = pole.value.trim();
    if (!tytulZadania) return;
    // Czyścimy pole od razu – można wpisywać następne, zanim zapis się skończy
    pole.value = '';
    pole.focus();
    await dodajZadanie({ tytul: tytulZadania, ...lista.nowe() });
    await odswiez();
  });

  // Nowa lista
  kontener.querySelector('#nowa-lista').addEventListener('click', async () => {
    const wynik = await oknoListy();
    if (wynik?.akcja !== 'zapisz') return;
    const nowa = await dodajListe(wynik.nazwa, wynik.kolor);
    location.hash = `#zadania/${nowa.id}`;
  });

  // Edycja / usunięcie własnej listy
  kontener.querySelector('#edytuj-liste')?.addEventListener('click', async () => {
    const wynik = await oknoListy(lista.wlasna);
    if (wynik?.akcja === 'zapisz') {
      await zmienListe(lista.wlasna.id, { nazwa: wynik.nazwa, kolor: wynik.kolor });
      await pokaz(kontener, lista.wlasna.id);
    } else if (wynik?.akcja === 'usun') {
      await usunListe(lista.wlasna.id);
      pokazKomunikat('Usunięto listę. Jej zadania są w Skrzynce.');
      location.hash = '#zadania/skrzynka';
    }
  });

  await odswiez();
}
