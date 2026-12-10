// GŁÓWNY PLIK APLIKACJI
// - przełącza widoki (Dziś, Skrzynka, Kalendarz, Więcej) według adresu (#dzis itd.),
// - włącza tryb offline (service worker).

import * as dzis from './views/dzis.js';
import * as skrzynka from './views/skrzynka.js';
import * as kalendarz from './views/kalendarz.js';
import * as wiecej from './views/wiecej.js';

// Mapa: nazwa w adresie → widok. Nowy ekran = nowy plik w views/ + jedna linijka tutaj.
const WIDOKI = { dzis, skrzynka, kalendarz, wiecej };
const DOMYSLNY = 'dzis';

async function pokazWidok() {
  const trasa = location.hash.slice(1) || DOMYSLNY;
  const widok = WIDOKI[trasa] || WIDOKI[DOMYSLNY];
  const nazwa = WIDOKI[trasa] ? trasa : DOMYSLNY;

  // Zaznacz aktywną pozycję w dolnym pasku
  document.querySelectorAll('.pasek a').forEach((a) => {
    if (a.dataset.trasa === nazwa) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });

  const kontener = document.getElementById('widok');
  kontener.innerHTML = '';
  document.title = `${widok.tytul} – Asystent`;
  await widok.pokaz(kontener);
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
