// Widok „Jedna rzecz” – adres #skupienie/<id> (bez id: pierwsze zadanie z „Dziś”).
// Pełny ekran (bez dolnego paska), jedno zadanie, jeden następny krok, timer
// z kurczącym się paskiem czasu. Czas pracy dopisuje się do zadania.

import { bezpiecznyTekst, pokazKomunikat } from '../ui.js';
import { zadaniaListy } from '../zadania/model.js';
import { wczytajZadania, wczytajZadanie, zapiszPola, dodajCzas } from '../zadania/magazyn-zadan.js';
import { odhaczZPotwierdzeniem } from '../zadania/okno-odhaczenia.js';
import { formatujCzas, resztaPaska, nastepnyKrok } from '../skupienie/czas.js';

export const tytul = 'Jedna rzecz';
export const zakladka = 'dzis';

// Do wyboru, gdy zadanie nie ma szacunku czasu
const CZASY_DO_WYBORU = [5, 15, 25];

// Jeden aktywny licznik na raz – sprzątamy go przy wyjściu z widoku.
let sprzatnij = () => {};

export async function pokaz(kontener, parametr) {
  sprzatnij();
  const id = decodeURIComponent(parametr || '');
  const z = id ? await wczytajZadanie(id) : zadaniaListy('dzis', await wczytajZadania())[0];

  if (!z) {
    kontener.innerHTML = `
      <h1>🎯 Jedna rzecz</h1>
      <p>Na dziś nie ma zadań. Wybierz jedno w zakładce Zadania i stuknij „🎯 Jedna rzecz”.</p>
      <a class="przycisk szeroki" href="#zadania">Do zadań</a>`;
    return;
  }

  // Ukrywamy dolny pasek – mniej rzeczy na ekranie
  document.body.classList.add('tryb-skupienia');

  // --- Stan licznika (liczymy z zegara, więc działa też po zablokowaniu ekranu) ---
  let planMs = (z.czasMin || 0) * 60000;
  let start = null;        // kiedy ruszył (ms) – null, gdy pauza
  let zebraneMs = 0;       // czas z poprzednich odcinków (przed pauzą)
  const uplynelo = () => zebraneMs + (start ? Date.now() - start : 0);

  kontener.innerHTML = `
    <div class="skupienie">
      <p class="podtytul">🎯 Jedna rzecz</p>
      <h1 class="skupienie-tytul">${bezpiecznyTekst(z.tytul)}</h1>

      <div class="karta krok" id="krok"></div>

      <div class="pasek-czasu" aria-hidden="true"><div class="wypelnienie" id="wypelnienie"></div></div>
      <p class="licznik" id="licznik" role="timer" aria-live="off"></p>

      <div id="wybor-czasu" class="wybor-czasu"></div>
      <button class="przycisk glowny szeroki" id="start">▶︎ Start</button>
      <button class="przycisk glowny szeroki" id="odhacz">✓ Odhacz</button>
      <button class="przycisk szeroki" id="zakoncz">Zakończ na teraz</button>
    </div>`;

  const el = (s) => kontener.querySelector(s);

  // --- Następny krok ---
  function pokazKrok() {
    const krok = nastepnyKrok(z);
    el('#krok').innerHTML = krok
      ? `<p class="podtytul">Następny krok</p>
         <p class="krok-tekst">👉 ${bezpiecznyTekst(krok.tekst)}</p>
         ${krok.podzadanieId ? '<button class="przycisk szeroki" id="krok-zrobiony">✓ Krok zrobiony</button>' : ''}`
      : `<p class="podtytul">Następny krok</p>
         <p class="krok-tekst">👉 Zrób cokolwiek rękami przez 2 minuty – otwórz, wyjmij, napisz pierwsze słowo.</p>`;
    el('#krok-zrobiony')?.addEventListener('click', async () => {
      z.podzadania = z.podzadania.map((p) => (p.id === krok.podzadanieId ? { ...p, zrobione: true } : p));
      await zapiszPola(z.id, { podzadania: z.podzadania });
      pokazKrok();
    });
  }
  pokazKrok();

  // --- Wybór długości, gdy zadanie nie ma szacunku ---
  function pokazWyborCzasu() {
    el('#wybor-czasu').innerHTML = planMs ? '' : `
      <p class="podtytul">Ile czasu dajesz sobie teraz?</p>
      <div class="przyciski-czasu">
        ${CZASY_DO_WYBORU.map((m) => `<button class="przycisk" data-minuty="${m}">${m} min</button>`).join('')}
      </div>`;
  }
  el('#wybor-czasu').addEventListener('click', (e) => {
    const m = Number(e.target.closest('[data-minuty]')?.dataset.minuty);
    if (!m) return;
    planMs = m * 60000;
    pokazWyborCzasu();
    wznow();
  });
  pokazWyborCzasu();

  // --- Odświeżanie licznika i paska ---
  function odswiezLicznik() {
    const ms = uplynelo();
    const reszta = resztaPaska(ms, planMs);
    el('#wypelnienie').style.width = `${reszta * 100}%`;
    el('#wypelnienie').classList.toggle('koniec', planMs > 0 && reszta === 0);
    let tekst;
    if (!planMs) tekst = start ? formatujCzas(ms / 1000) : 'Wybierz czas albo stuknij Start';
    else if (ms <= planMs) tekst = `Zostało ${formatujCzas((planMs - ms) / 1000)}`;
    else tekst = `Czas minął (+${formatujCzas((ms - planMs) / 1000)}). Możesz kończyć albo działać dalej.`;
    el('#licznik').textContent = tekst;
    el('#start').textContent = start ? '⏸ Pauza' : (zebraneMs ? '▶︎ Wznów' : '▶︎ Start');
  }

  // Ekran nie gaśnie w trakcie (jeśli przeglądarka to umie)
  let blokadaEkranu = null;
  async function nieWygaszaj(wlacz) {
    try {
      if (wlacz && navigator.wakeLock) blokadaEkranu = await navigator.wakeLock.request('screen');
      else { await blokadaEkranu?.release(); blokadaEkranu = null; }
    } catch { /* brak wsparcia – trudno */ }
  }

  function wznow() {
    if (start) return;
    start = Date.now();
    nieWygaszaj(true);
    odswiezLicznik();
  }
  function pauza() {
    if (!start) return;
    zebraneMs += Date.now() - start;
    start = null;
    nieWygaszaj(false);
    odswiezLicznik();
  }
  el('#start').addEventListener('click', () => (start ? pauza() : wznow()));

  const tik = setInterval(odswiezLicznik, 1000);
  const poPowrocie = () => { if (document.visibilityState === 'visible') { odswiezLicznik(); if (start) nieWygaszaj(true); } };
  document.addEventListener('visibilitychange', poPowrocie);
  odswiezLicznik();

  // Zapis czasu pracy: dopisujemy tylko to, czego jeszcze nie zapisano
  // (można zapisać kilka razy – np. przy „Odhacz”, a potem „Anuluj”).
  let zapisaneMs = 0;
  async function zapiszCzas() {
    pauza();
    const sekundy = Math.round((zebraneMs - zapisaneMs) / 1000);
    zapisaneMs = zebraneMs;
    if (sekundy >= 30) await dodajCzas(z.id, sekundy);
    return sekundy;
  }

  // Sprzątanie przy wyjściu z widoku (dowolną drogą, np. „wstecz”) – też zapisuje czas
  let posprzatane = false;
  const mojeSprzatanie = () => {
    if (posprzatane) return;
    posprzatane = true;
    clearInterval(tik);
    document.removeEventListener('visibilitychange', poPowrocie);
    document.body.classList.remove('tryb-skupienia');
    zapiszCzas();
  };
  sprzatnij = mojeSprzatanie;
  window.addEventListener('hashchange', mojeSprzatanie, { once: true });

  // Komunikat bez oceniania
  const opisCzasu = (s) => (s >= 30 ? ` Zapisano ${Math.max(1, Math.round(s / 60))} min pracy.` : '');

  el('#zakoncz').addEventListener('click', async () => {
    const s = await zapiszCzas();
    location.hash = '#dzis';
    pokazKomunikat(s >= 30 ? `Każda minuta się liczy.${opisCzasu(s)}` : 'W porządku. Wrócisz do tego, kiedy zechcesz.');
  });

  el('#odhacz').addEventListener('click', async () => {
    const bylAktywny = Boolean(start);
    const s = await zapiszCzas(); // najpierw czas – „Cofnij” go nie skasuje
    const wynik = await odhaczZPotwierdzeniem(z);
    if (!wynik) { if (bylAktywny) wznow(); return; } // Anuluj – wracamy do pracy
    location.hash = '#dzis';
    pokazKomunikat(`${wynik.tekst}${opisCzasu(s)}`, {
      etykieta: 'Cofnij',
      wykonaj: async () => { await wynik.cofnij(); window.dispatchEvent(new HashChangeEvent('hashchange')); }
    });
  });
}
