// Widok „Kalendarz” (etap 3) – miesiąc, tydzień, dzień.
//
// Adres: #kalendarz/<widok>-<data>, np. #kalendarz/tydzien-2026-12-10.
//   widok: miesiac | tydzien | dzien. Bez parametru – ostatnio używany widok i dziś.
//
// - stuknięcie w pustą godzinę (tydzień/dzień) tworzy zadanie na tę godzinę,
// - stuknięcie w dzień w miesiącu otwiera ten dzień,
// - obok kalendarza (na telefonie pod nim) – zadania bez daty,
// - realny plan dnia: suma czasu + 50% zapasu, ostrzeżenie przy przeładowaniu,
// - przeciąganie zadań między dniami i godzinami (etap 3b, js/kalendarz/przeciaganie.js).
// Logika (siatki, rozkład, plan) jest w js/kalendarz/ – tu tylko wygląd.

import { bezpiecznyTekst, pokazKomunikat } from '../ui.js';
import { dzisTekst, zTekstu, opisDaty } from '../zadania/daty.js';
import { porownaj, godzinaWyjscia } from '../zadania/model.js';
import { wczytajZadania, dodajZadanie, wczytajZadanie, zapiszPola } from '../zadania/magazyn-zadan.js';
import { wczytajListy } from '../zadania/listy.js';
import { dniTygodnia, tygodnieMiesiaca, przesun, zadaniaDnia, rozlozWDniu, zMinut, celUpuszczenia } from '../kalendarz/siatka.js';
import { wlaczPrzeciaganie } from '../kalendarz/przeciaganie.js';
import { planDnia, opisPlanu, opisMinut, DOMYSLNY_CZAS_MIN } from '../kalendarz/plan-dnia.js';
import { oknoNowego } from '../kalendarz/okno-nowego.js';
import { zadaniaDoEksportu } from '../kalendarz/ics.js';
import { eksportujDoKalendarza } from '../kalendarz/eksport-ics.js';

export const tytul = 'Kalendarz';

const WIDOKI = { miesiac: 'Miesiąc', tydzien: 'Tydzień', dzien: 'Dzień' };
const WYS_GODZINY = 48;      // wysokość jednej godziny w siatce (px) – musi pasować do CSS
const KROK_MIN = 30;         // stuknięcie w siatkę zaokrągla do pełnych pół godzin
const GODZINA_STARTU = 7;    // bez zadań siatka otwiera się przewinięta do 7:00

// Ostatnio wybrany widok – pamiętamy do zamknięcia aplikacji.
let ostatniWidok = 'tydzien';

// "tydzien-2026-12-10" → { widok: "tydzien", data: "2026-12-10" }
function czytajParametr(parametr = '') {
  const [widok, ...reszta] = parametr.split('-');
  const data = reszta.join('-');
  return {
    widok: WIDOKI[widok] ? widok : ostatniWidok,
    data: /^\d{4}-\d{2}-\d{2}$/.test(data) ? data : dzisTekst()
  };
}
const adres = (widok, data) => `#kalendarz/${widok}-${data}`;

// Nagłówek okresu, np. „grudzień 2026”, „7–13 gru”, „czwartek, 10 grudnia”.
function tytulOkresu(widok, data) {
  const d = zTekstu(data);
  if (widok === 'miesiac') return d.toLocaleDateString('pl-PL', { month: 'long', year: 'numeric' });
  if (widok === 'dzien') return d.toLocaleDateString('pl-PL', { weekday: 'long', day: 'numeric', month: 'long' });
  const dni = dniTygodnia(data);
  const opis = (t) => zTekstu(t).toLocaleDateString('pl-PL', { day: 'numeric', month: 'short' });
  return `${opis(dni[0])} – ${opis(dni[6])}`;
}

// Kolor zadania = kolor jego listy (albo kolor aplikacji).
function kolorZadania(z, listy) {
  return listy.find((l) => l.id === z.listaId)?.kolor || 'var(--akcent)';
}

// Krótki „kafelek” zadania (cały dzień, miesiąc, bez daty).
function kafelek(z, listy) {
  return `<a class="kafelek${z.ukonczone ? ' zrobione' : ''}" href="#zadanie/${encodeURIComponent(z.id)}"
    data-id="${bezpiecznyTekst(z.id)}" style="--kolor:${bezpiecznyTekst(kolorZadania(z, listy))}">
    ${z.godzina ? `<span class="godz">${z.godzina}</span> ` : ''}${bezpiecznyTekst(z.tytul)}</a>`;
}

// --- WIDOK MIESIĄCA ---
function htmlMiesiaca(data, zadania, listy) {
  const dzis = dzisTekst();
  const miesiac = zTekstu(data).getMonth();
  const naglowki = ['pn', 'wt', 'śr', 'cz', 'pt', 'so', 'nd'].map((n) => `<div class="km-naglowek">${n}</div>`).join('');
  const komorki = tygodnieMiesiaca(data).flat().map((dzien) => {
    const doPokazania = zadaniaDnia(zadania, dzien).sort(porownaj);
    const plan = planDnia(doPokazania);
    const klasy = [
      'km-dzien',
      zTekstu(dzien).getMonth() !== miesiac && 'inny-miesiac',
      dzien === dzis && 'dzis',
      plan.przeladowany && 'przeladowany'
    ].filter(Boolean).join(' ');
    const widoczne = doPokazania.slice(0, 3);
    const reszta = doPokazania.length - widoczne.length;
    return `
      <div class="${klasy}" data-data="${dzien}">
        <a class="km-numer" href="${adres('dzien', dzien)}" aria-label="${zTekstu(dzien).toLocaleDateString('pl-PL', { weekday: 'long', day: 'numeric', month: 'long' })}">
          ${zTekstu(dzien).getDate()}${plan.przeladowany ? ' <span aria-label="przeładowany dzień">⚠️</span>' : ''}</a>
        ${widoczne.map((z) => kafelek(z, listy)).join('')}
        ${reszta > 0 ? `<a class="km-wiecej" href="${adres('dzien', dzien)}">+${reszta}</a>` : ''}
      </div>`;
  }).join('');
  return `<div class="kal-miesiac">${naglowki}${komorki}</div>`;
}

// --- SIATKA GODZIN (tydzień i dzień) ---
function htmlSiatki(dni, zadania, listy, widok) {
  const dzis = dzisTekst();
  const etykietyGodzin = Array.from({ length: 24 }, (_, g) => `<div class="sc-godzina">${g}:00</div>`).join('');

  const naglowki = dni.map((dzien) => {
    const plan = planDnia(zadaniaDnia(zadania, dzien));
    const d = zTekstu(dzien);
    return `<a class="sc-dzien${dzien === dzis ? ' dzis' : ''}" href="${adres('dzien', dzien)}">
      <span>${d.toLocaleDateString('pl-PL', { weekday: 'short' })}</span>
      <strong>${d.getDate()}</strong>
      ${plan.przeladowany ? '<span class="ostrzezenie" aria-label="przeładowany dzień">⚠️</span>' : ''}</a>`;
  }).join('');

  // Zadania z datą, ale bez godziny – pasek „cały dzień” nad siatką
  const caleDni = dni.map((dzien) => `
    <div class="sc-caly-dzien" data-data="${dzien}">
      ${zadaniaDnia(zadania, dzien).filter((z) => !z.godzina).sort(porownaj).map((z) => kafelek(z, listy)).join('')}
    </div>`).join('');

  const kolumny = dni.map((dzien) => {
    const bloki = rozlozWDniu(zadaniaDnia(zadania, dzien), DOMYSLNY_CZAS_MIN).map((b) => {
      const z = b.zadanie;
      const gora = (b.start / 60) * WYS_GODZINY;
      const wysokosc = Math.max(22, ((b.koniec - b.start) / 60) * WYS_GODZINY - 2);
      // Dojazd – zakreskowany pasek przed zadaniem (od wyjścia do początku)
      const dojazd = z.dojazdMin && !z.ukonczone
        ? `<div class="dojazd" aria-hidden="true" style="top:${gora - (Math.min(z.dojazdMin, b.start) / 60) * WYS_GODZINY}px;height:${(Math.min(z.dojazdMin, b.start) / 60) * WYS_GODZINY}px;left:${(b.tor / b.torow) * 100}%;width:${100 / b.torow}%">🚗 ${godzinaWyjscia(z)}</div>`
        : '';
      return dojazd + `<a class="blok${z.ukonczone ? ' zrobione' : ''}" href="#zadanie/${encodeURIComponent(z.id)}"
        data-id="${bezpiecznyTekst(z.id)}"
        style="top:${gora}px;height:${wysokosc}px;left:${(b.tor / b.torow) * 100}%;width:${100 / b.torow}%;--kolor:${bezpiecznyTekst(kolorZadania(z, listy))}">
        <span class="godz">${z.godzina}–${zMinut(b.koniec)}</span> ${bezpiecznyTekst(z.tytul)}</a>`;
    }).join('');
    // Czerwona linia „teraz” w dzisiejszej kolumnie
    const teraz = new Date();
    const liniaTeraz = dzien === dzis
      ? `<div class="sc-teraz" style="top:${((teraz.getHours() * 60 + teraz.getMinutes()) / 60) * WYS_GODZINY}px"></div>`
      : '';
    return `<div class="sc-kolumna" data-data="${dzien}" role="button" tabindex="-1"
      aria-label="Stuknij w godzinę, żeby dodać zadanie">${bloki}${liniaTeraz}</div>`;
  }).join('');

  return `
    <div class="kal-siatka ${widok}" style="--dni:${dni.length};--wys-godziny:${WYS_GODZINY}px">
      ${widok === 'tydzien' ? `<div class="sc-wiersz"><div class="sc-rog"></div>${naglowki}</div>` : ''}
      <div class="sc-wiersz"><div class="sc-rog">cały<br>dzień</div>${caleDni}</div>
      <div class="sc-przewijane">
        <div class="sc-wiersz">
          <div class="sc-godziny">${etykietyGodzin}</div>
          ${kolumny}
        </div>
      </div>
    </div>`;
}

// --- KARTA „REALNY PLAN DNIA” (widok dnia) ---
function htmlPlanu(zadaniaTegoDnia) {
  const plan = planDnia(zadaniaTegoDnia);
  if (!plan.liczba) return '';
  return `
    <div class="karta plan-dnia${plan.przeladowany ? ' przeladowany' : ''}">
      <strong>${plan.przeladowany ? '⚠️ Za dużo na jeden dzień' : '🧭 Realny plan dnia'}</strong>
      <p>${bezpiecznyTekst(opisPlanu(plan))}</p>
      ${plan.bezSzacunku ? `<p class="podtytul">${plan.bezSzacunku} zad. bez szacunku czasu – liczę po ${DOMYSLNY_CZAS_MIN} min.</p>` : ''}
    </div>`;
}

// --- ZADANIA BEZ DATY ---
function htmlBezDaty(zadania, listy) {
  const bezDaty = zadania.filter((z) => !z.ukonczone && !z.data).sort(porownaj);
  return `
    <details class="bez-daty" open>
      <summary>Bez daty (${bezDaty.length})</summary>
      <div class="bez-daty-lista">
        ${bezDaty.length ? bezDaty.map((z) => kafelek(z, listy)).join('') : '<p class="pusto">Wszystko ma swój dzień.</p>'}
      </div>
    </details>`;
}

export async function pokaz(kontener, parametr) {
  const { widok, data } = czytajParametr(parametr);
  ostatniWidok = widok;

  kontener.innerHTML = `
    <div class="kal">
      <h1 class="ukryte">Kalendarz</h1>
      <nav class="chipy kal-widoki" aria-label="Widok kalendarza">
        ${Object.entries(WIDOKI).map(([w, nazwa]) =>
          `<a class="chip" href="${adres(w, data)}" ${w === widok ? 'aria-current="page"' : ''}>${nazwa}</a>`).join('')}
      </nav>
      <div class="kal-nawigacja">
        <a class="przycisk" href="${adres(widok, przesun(data, widok, -1))}" aria-label="Poprzedni okres">‹</a>
        <h2 class="kal-tytul">${bezpiecznyTekst(tytulOkresu(widok, data))}</h2>
        <a class="przycisk" href="${adres(widok, dzisTekst())}">Dziś</a>
        <a class="przycisk" href="${adres(widok, przesun(data, widok, 1))}" aria-label="Następny okres">›</a>
      </div>
      <div class="kal-uklad">
        <section class="kal-glowny" id="kal-glowny"></section>
        <aside>
          <div id="kal-bez-daty"></div>
          <button class="przycisk szeroki" id="eksport-ics">📤 Wszystko do Kalendarza Apple</button>
        </aside>
      </div>
    </div>`;

  const glowny = kontener.querySelector('#kal-glowny');
  const boczny = kontener.querySelector('#kal-bez-daty');
  const listy = await wczytajListy();

  async function odswiez() {
    const zadania = await wczytajZadania();
    // Zapamiętujemy przewinięcie siatki, żeby po dodaniu zadania nie skakała na górę
    const stareScroll = glowny.querySelector('.sc-przewijane')?.scrollTop;
    if (widok === 'miesiac') {
      glowny.innerHTML = htmlMiesiaca(data, zadania, listy);
    } else {
      const dni = widok === 'tydzien' ? dniTygodnia(data) : [data];
      glowny.innerHTML = (widok === 'dzien' ? htmlPlanu(zadaniaDnia(zadania, data)) : '') + htmlSiatki(dni, zadania, listy, widok);
    }
    boczny.innerHTML = htmlBezDaty(zadania, listy);
    const przewijane = glowny.querySelector('.sc-przewijane');
    if (przewijane && stareScroll !== undefined) przewijane.scrollTop = stareScroll;
  }

  await odswiez();

  // Siatka otwiera się na najwcześniejszym z: pierwsze zadanie z godziną w widocznych dniach,
  // godzina przed „teraz” (jeśli widać dziś). Bez żadnego z nich – na 7:00.
  const przewijane = glowny.querySelector('.sc-przewijane');
  if (przewijane) {
    const dni = widok === 'tydzien' ? dniTygodnia(data) : [data];
    const zadania = await wczytajZadania();
    const kandydaci = zadania
      .filter((z) => dni.includes(z.data) && z.godzina)
      .map((z) => Number(z.godzina.slice(0, 2)));
    if (dni.includes(dzisTekst())) kandydaci.push(new Date().getHours() - 1);
    const start = kandydaci.length ? Math.max(0, Math.min(...kandydaci)) : GODZINA_STARTU;
    przewijane.scrollTop = start * WYS_GODZINY;
  }

  // Stuknięcia w puste miejsca:
  // - godzina w siatce → nowe zadanie na tę godzinę (zaokrąglone do pół godziny),
  // - pasek „cały dzień” → nowe zadanie na ten dzień bez godziny,
  // - dzień w miesiącu → otwiera widok tego dnia.
  // Stuknięcie w samo zadanie otwiera jego szczegóły (to zwykły link).
  glowny.addEventListener('click', async (e) => {
    const cel = e.target;
    if (cel.classList.contains('km-dzien')) { location.hash = adres('dzien', cel.dataset.data); return; }

    let nowe = null;
    if (cel.classList.contains('sc-kolumna')) {
      const y = e.clientY - cel.getBoundingClientRect().top;
      const minuty = Math.floor(((y / WYS_GODZINY) * 60) / KROK_MIN) * KROK_MIN;
      nowe = { data: cel.dataset.data, godzina: zMinut(minuty) };
    } else if (cel.classList.contains('sc-caly-dzien')) {
      nowe = { data: cel.dataset.data, godzina: null };
    }
    if (!nowe) return;

    const wynik = await oknoNowego(nowe);
    if (!wynik) return;
    await dodajZadanie({ ...nowe, ...wynik });
    await odswiez();
    pokazKomunikat(`Dodano: ${wynik.tytul} (${[nowe.godzina, opisMinut(wynik.czasMin)].filter(Boolean).join(', ')})`);
  });

  // Eksport całości: wszystkie nieukończone zadania z datą, z alarmami
  kontener.querySelector('#eksport-ics').addEventListener('click', async () => {
    try {
      const liczba = await eksportujDoKalendarza(zadaniaDoEksportu(await wczytajZadania()), `zadania ${dzisTekst()}`);
      if (!liczba) pokazKomunikat('Nie ma zadań z datą do eksportu.');
    } catch (blad) {
      console.error(blad);
      pokazKomunikat('Nie udało się przygotować pliku.');
    }
  });

  // Przeciąganie: upuszczone zadanie dostaje nową datę/godzinę; „Cofnij” przywraca poprzednie
  wlaczPrzeciaganie({
    wysGodziny: WYS_GODZINY,
    naUpuszczenie: async (id, cel) => {
      const z = await wczytajZadanie(id);
      if (!z) return;
      const nowe = celUpuszczenia({ ...cel, staraGodzina: z.godzina });
      if (nowe.data === z.data && nowe.godzina === z.godzina) return; // nic się nie zmieniło
      const przed = await zapiszPola(id, nowe);
      await odswiez();
      const gdzie = nowe.data ? [opisDaty(nowe.data), nowe.godzina].filter(Boolean).join(', ') : 'bez daty';
      pokazKomunikat(`Przeniesiono: ${gdzie}`, {
        etykieta: 'Cofnij',
        wykonaj: async () => { await zapiszPola(id, { data: przed.data, godzina: przed.godzina }); await odswiez(); }
      });
    }
  });
}
