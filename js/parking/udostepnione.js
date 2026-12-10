// JEDNA SKRZYNKA – tekst przekazany przez „Udostępnij” z innej aplikacji (etap 5).
//
// manifest.webmanifest ma „share_target”: system otwiera aplikację z adresem
// ./?title=…&text=…&url=… – tu zamieniamy to w myśl w Skrzynce.
//
// UWAGA: iPhone/iPad/Mac (Safari) NIE pokazują aplikacji PWA w „Udostępnij”
// (WebKit tego nie obsługuje). Działa na Androidzie i w Chrome na komputerze.
// Na iPhonie zamiast tego: skopiuj tekst → 💭 → „📋 Wklej”.

import { tekstZUdostepnienia } from './model-parkingu.js';
import { zaparkuj } from './parking.js';

// Zwraca true, gdy coś przyjęto (wtedy adres zmienia się na Skrzynkę).
export async function przyjmijUdostepnione() {
  const tekst = tekstZUdostepnienia(new URLSearchParams(location.search));
  if (!tekst) return false;
  // Czyścimy adres, żeby odświeżenie strony nie dodało tego drugi raz
  history.replaceState(null, '', `${location.pathname}#zadania/skrzynka`);
  await zaparkuj(tekst, 'udostepnione');
  return true;
}
