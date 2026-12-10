// POBRANIE PLIKU .ics – przekazanie do Kalendarza Apple.
//
// - iPhone / iPad: okno „Udostępnij” z plikiem (tam „Zapisz w Plikach” albo od razu Kalendarz,
//   jeśli system go zaproponuje; stuknięcie w zapisany plik → „Dodaj wszystko”),
// - Mac i inne: zwykłe pobranie pliku (dwuklik otwiera Kalendarz).
// Bez serwera nie da się dodać wydarzeń „po cichu” – zawsze decyduje użytkownik.

import { plikIcs } from './ics.js';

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

// Eksportuje zadania do pliku .ics. Zwraca liczbę wydarzeń (0 = nic do eksportu).
export async function eksportujDoKalendarza(zadania, nazwa) {
  const zDatami = zadania.filter((z) => z.data);
  if (!zDatami.length) return 0;
  const plik = new File([plikIcs(zDatami)], nazwaPliku(nazwa), { type: 'text/calendar' });

  if (toIOS() && navigator.canShare?.({ files: [plik] })) {
    try {
      await navigator.share({ files: [plik], title: plik.name });
      return zDatami.length;
    } catch (blad) {
      if (blad.name === 'AbortError') return zDatami.length; // użytkownik zamknął okno – to nie błąd
      // inny problem – próbujemy zwykłego pobrania
    }
  }
  pobierz(plik);
  return zDatami.length;
}
