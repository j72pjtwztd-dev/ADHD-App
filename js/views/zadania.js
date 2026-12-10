// Widok „Zadania” – Skrzynka, listy inteligentne (Dziś, Jutro, 7 dni, Wszystkie, Ukończone)
// i własne listy z kolorami.
// Adres: #zadania/<id listy>, np. #zadania/jutro albo #zadania/l-abc. Bez id → Skrzynka.

import { bezpiecznyTekst, pokazKomunikat } from '../ui.js';
import { dzisTekst, opisDaty } from '../zadania/daty.js';
import { LISTY_INTELIGENTNE, znajdzListeInteligentna, zadaniaListy, porownaj, POWTARZANIE, PRIORYTETY } from '../zadania/model.js';
import { wczytajZadania, dodajZadanie } from '../zadania/magazyn-zadan.js';
import { wczytajListy, dodajListe, zmienListe, usunListe } from '../zadania/listy.js';
import { pokazListeZadan } from '../zadania/lista-zadan.js';
import { oknoListy } from '../zadania/okno-listy.js';
import { rozpoznaj } from '../zadania/szybkie-dodawanie.js';
import { dyktuj } from '../glos.js';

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
        <input id="nowe" name="tytul" placeholder="np. jutro o 10 dentysta !1 #Firma" enterkeyhint="done">
        <button type="button" class="przycisk" id="mikrofon" aria-label="Dyktuj głosem" aria-pressed="false">🎤</button>
        <button class="przycisk glowny" aria-label="Dodaj">＋</button>
      </form>
      <p class="podglad" id="podglad" aria-live="polite"></p>` : ''}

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

  // Podgląd: co aplikacja rozpoznała w wpisanym zdaniu (data, godzina, priorytet, lista...)
  function podglad(w) {
    const lista = wlasne.find((l) => l.id === w.listaId);
    return [
      w.data && `📅 ${opisDaty(w.data)}`,
      w.godzina && `⏰ ${w.godzina}`,
      w.powtarzanie && `🔁 ${POWTARZANIE[w.powtarzanie]}`,
      w.priorytet && `❗ ${PRIORYTETY[w.priorytet]}`,
      w.zlecenie && '🧾 zlecenie',
      lista && `<span class="kropka" style="background:${bezpiecznyTekst(lista.kolor)}"></span>${bezpiecznyTekst(lista.nazwa)}`
    ].filter(Boolean).map((t) => `<span class="znacznik">${t}</span>`).join('');
  }

  // Dodawanie zadania – szybkie dodawanie po polsku
  const formularz = kontener.querySelector('.dodaj');
  const miejscePodgladu = kontener.querySelector('#podglad');
  const rozpoznajWpis = (tekst) => rozpoznaj(tekst, { dzis: dzisTekst(), listy: wlasne });

  formularz?.elements.tytul.addEventListener('input', (e) => {
    const tekst = e.target.value.trim();
    miejscePodgladu.innerHTML = tekst ? podglad(rozpoznajWpis(tekst)) : '';
  });

  formularz?.addEventListener('submit', async (zdarzenie) => {
    zdarzenie.preventDefault();
    const pole = formularz.elements.tytul;
    const tekst = pole.value.trim();
    if (!tekst) return;
    // Czyścimy pole od razu – można wpisywać następne, zanim zapis się skończy
    pole.value = '';
    miejscePodgladu.innerHTML = '';
    pole.focus();

    // Domyślne pola tej listy (np. na „Dziś” – dzisiejsza data), nadpisane tym, co rozpoznano
    const w = rozpoznajWpis(tekst);
    const pola = { ...lista.nowe(), tytul: w.tytul };
    for (const klucz of ['data', 'godzina', 'listaId', 'powtarzanie']) if (w[klucz]) pola[klucz] = w[klucz];
    if (w.priorytet) pola.priorytet = w.priorytet;
    if (w.zlecenie) pola.zlecenie = true;

    const nowe = await dodajZadanie(pola);
    await odswiez();

    // Jeśli zadanie nie pasuje do oglądanej listy, mówimy gdzie trafiło
    if (!lista.zadania([nowe]).length) {
      const cel = wlasne.find((l) => l.id === nowe.listaId)?.nazwa || (nowe.data ? opisDaty(nowe.data) : 'Skrzynka');
      pokazKomunikat(`Dodano: ${nowe.tytul} → ${cel}`);
    }
  });

  // Dyktowanie głosem (etap 2). Tekst trafia do pola – zadanie dodajesz sam przyciskiem ＋,
  // więc zawsze widzisz i możesz poprawić to, co aplikacja usłyszała.
  const mikrofon = kontener.querySelector('#mikrofon');
  let zatrzymaj = null;
  mikrofon?.addEventListener('click', () => {
    const pole = formularz.elements.tytul;
    if (zatrzymaj) { zatrzymaj(); return; } // drugie stuknięcie kończy nagrywanie
    const poczatek = pole.value.trim();
    mikrofon.setAttribute('aria-pressed', 'true');
    mikrofon.textContent = '⏹';
    zatrzymaj = dyktuj({
      naTekst: (tekst) => {
        pole.value = [poczatek, tekst].filter(Boolean).join(' ');
        pole.dispatchEvent(new Event('input')); // odśwież podgląd rozpoznanych pól
      },
      naKoniec: () => {
        zatrzymaj = null;
        mikrofon.setAttribute('aria-pressed', 'false');
        mikrofon.textContent = '🎤';
      },
      naBlad: (kod) => {
        if (kod === 'no-speech' || kod === 'aborted') return; // cisza – nic się nie stało
        // Brak rozpoznawania w tej przeglądarce → mikrofon na klawiaturze iPhone'a
        pole.focus();
        pokazKomunikat('Stuknij 🎤 na klawiaturze i mów');
      }
    });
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
