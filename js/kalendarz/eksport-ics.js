// PRZEKAZANIE PLIKU .ics DO KALENDARZA APPLE.
//
// Bez serwera przeglądarka nie może sama wpisać wydarzeń do Kalendarza – zawsze
// powstaje plik .ics, który trzeba otworzyć. Dlatego pokazujemy okienko z krokami:
// - iPhone / iPad: „Otwórz w Kalendarzu” (próba otwarcia od razu – Kalendarz pokazuje
//   „Dodaj wszystko”) albo „Pobierz plik” (potem stuknij go w Pobranych),
// - Mac: „Pobierz plik”, potem kliknij go dwa razy w Pobranych.
// Pełna, automatyczna synchronizacja = subskrypcja kalendarza z serwera (później).

import { plikIcs } from './ics.js';
import { bezpiecznyTekst } from '../ui.js';

// Czy to urządzenie dotykowe Apple (iPad udaje Maca, więc sprawdzamy też dotyk)
const toIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent)
  || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

// Bezpieczna nazwa pliku: same litery łacińskie, cyfry i myślniki (niektóre przeglądarki
// odrzucają nazwy ze znakami spoza ASCII i zapisują wtedy plik jako „download”).
export function nazwaPliku(tekst) {
  const czysta = tekst
    .toLowerCase()
    .replace(/ł/g, 'l')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '') // „ż” → „z”
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return `${czysta || 'zadania'}.ics`;
}

function pobierz(plik) {
  const adres = URL.createObjectURL(plik);
  const link = document.createElement('a');
  link.href = adres;
  link.download = plik.name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(adres), 1000);
}

// Próba otwarcia pliku od razu (iPhone/iPad): adres „data:” z typem text/calendar
// w nowym oknie Safari – iOS przekazuje go do Kalendarza. Nowe okno, żeby aplikacja
// z ekranu początkowego nie została „zasłonięta” bez przycisku powrotu.
function otworzOdRazu(tekst) {
  const okno = window.open(`data:text/calendar;charset=utf-8,${encodeURIComponent(tekst)}`, '_blank');
  return !!okno;
}

// Eksportuje zadania do Kalendarza Apple – pokazuje okienko z krokami.
// Zwraca liczbę wydarzeń (0 = nic do eksportu, okienko się nie pojawia).
export function eksportujDoKalendarza(zadania, nazwa) {
  const zDatami = zadania.filter((z) => z.data);
  if (!zDatami.length) return Promise.resolve(0);
  const tekst = plikIcs(zDatami);
  const plik = new File([tekst], nazwaPliku(nazwa), { type: 'text/calendar' });
  const ios = toIOS();

  return new Promise((zakoncz) => {
    const okno = document.createElement('dialog');
    okno.className = 'okno';
    okno.innerHTML = `
      <form method="dialog">
        <h2>📅 Do Kalendarza Apple</h2>
        <p>${zDatami.length === 1 ? `„${bezpiecznyTekst(zDatami[0].tytul)}”` : `${zDatami.length} zadań z datą`} – z przypomnieniami.</p>
        ${ios ? '<button class="przycisk glowny szeroki" value="otworz">📅 Otwórz w Kalendarzu</button>' : ''}
        <button class="przycisk ${ios ? '' : 'glowny '}szeroki" value="pobierz">⬇️ Pobierz plik</button>
        <p class="podtytul" id="kroki">${ios
          ? 'Jeśli „Otwórz” nie zadziała: pobierz plik, potem stuknij ⬇︎ w Safari (albo Pliki → Pobrane) → plik → „Dodaj wszystko”.'
          : 'Potem otwórz Pobrane (w Safari ⌥⌘L) i kliknij plik dwa razy – Kalendarz zapyta, do którego kalendarza dodać.'}</p>
        <p class="podtytul">Po zmianach w zadaniach wyślij je ponownie. Automatyczna synchronizacja będzie z serwerem.</p>
        <div class="przyciski"><button class="przycisk" value="zamknij">Zamknij</button></div>
      </form>`;

    okno.addEventListener('close', () => {
      okno.remove();
      zakoncz(zDatami.length);
    });
    // Przyciski działają bez zamykania okienka – można spróbować drugiego sposobu
    okno.addEventListener('click', (e) => {
      const przycisk = e.target.closest('button[value]');
      if (!przycisk || przycisk.value === 'zamknij') return;
      e.preventDefault();
      if (przycisk.value === 'otworz' && otworzOdRazu(tekst)) return;
      pobierz(plik);
      okno.querySelector('#kroki').classList.add('wyroznione-kroki');
    });

    document.body.append(okno);
    okno.showModal();
  });
}
