// GŁÓWNY PLIK APLIKACJI
// - przełącza widoki (Dziś, Zadania, Kalendarz, Więcej) według adresu (#dzis itd.),
//   adres może mieć parametr po ukośniku, np. #zadania/jutro → widok „zadania”, parametr „jutro”,
// - włącza tryb offline (service worker).

import * as dzis from './views/dzis.js';
import * as zadania from './views/zadania.js';
import * as zadanie from './views/zadanie.js';
import * as skupienie from './views/skupienie.js';
import * as kalendarz from './views/kalendarz.js';
import * as wiecej from './views/wiecej.js';

// Mapa: nazwa w adresie → widok. Nowy ekran = nowy plik w views/ + jedna linijka tutaj.
const WIDOKI = { dzis, zadania, zadanie, skupienie, kalendarz, wiecej };
const DOMYSLNY = 'dzis';

async function pokazWidok() {
  let [trasa, parametr] = location.hash.slice(1).split('/');
  // Stary adres #skrzynka (z etapu 0) prowadzi teraz do listy Skrzynka
  if (trasa === 'skrzynka') { trasa = 'zadania'; parametr = 'skrzynka'; }
  trasa = trasa || DOMYSLNY;
  const widok = WIDOKI[trasa] || WIDOKI[DOMYSLNY];
  // Widok może wskazać inną zakładkę do podświetlenia (np. szczegóły zadania → „Zadania”)
  const nazwa = widok.zakladka || (WIDOKI[trasa] ? trasa : DOMYSLNY);

  // Zaznacz aktywną pozycję w dolnym pasku
  document.querySelectorAll('.pasek a').forEach((a) => {
    if (a.dataset.trasa === nazwa) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });

  const kontener = document.getElementById('widok');
  kontener.innerHTML = '';
  document.title = `${widok.tytul} – Asystent`;
  await widok.pokaz(kontener, parametr);
  window.scrollTo(0, 0);
}

window.addEventListener('hashchange', pokazWidok);
pokazWidok();

// Tryb offline – rejestrujemy service worker (plik sw.js).
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch((blad) => {
      console.warn('Nie udało się włączyć trybu offline:', blad);
    });
  });
}
