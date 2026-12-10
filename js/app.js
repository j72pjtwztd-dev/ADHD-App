// GŁÓWNY PLIK APLIKACJI
// - przełącza widoki (Dziś, Zadania, Kalendarz, Więcej, …) według adresu (#dzis itd.),
//   adres może mieć parametr po ukośniku, np. #zadania/jutro → widok „zadania”, parametr „jutro”,
// - włącza tryb offline (service worker).

import * as dzis from './views/dzis.js';
import * as zadania from './views/zadania.js';
import * as zadanie from './views/zadanie.js';
import * as skupienie from './views/skupienie.js';
import * as kalendarz from './views/kalendarz.js';
import * as wiecej from './views/wiecej.js';
import * as sprawy from './views/sprawy.js';
import * as wiadomosc from './views/wiadomosc.js';
import { wlaczParking } from './parking/parking.js';
import { przyjmijUdostepnione } from './parking/udostepnione.js';
import { pokazKomunikat } from './ui.js';

// Mapa: nazwa w adresie → widok. Nowy ekran = nowy plik w views/ + jedna linijka tutaj.
const WIDOKI = { dzis, zadania, zadanie, skupienie, kalendarz, wiecej, sprawy, wiadomosc };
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

// ETAP 5: pływający przycisk 💭 „Parking myśli” na każdym ekranie
wlaczParking();
// ETAP 5: tekst przekazany przez „Udostępnij” (Android / Chrome) → Skrzynka
przyjmijUdostepnione()
  .catch((blad) => console.warn('Nie udało się przyjąć udostępnionego tekstu:', blad))
  .finally(pokazWidok);

// Tryb offline – rejestrujemy service worker (plik sw.js).
// AKTUALIZACJE: aplikacja sama sprawdza, czy jest nowa wersja (przy starcie i po powrocie
// do aplikacji). Gdy nowa wersja się zainstaluje, pokazujemy „Nowa wersja – Odśwież”.
if ('serviceWorker' in navigator) {
  // Czy strona już działała pod service workerem – przy pierwszej instalacji nie ma czego odświeżać
  const bylaStaraWersja = Boolean(navigator.serviceWorker.controller);

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!bylaStaraWersja) return;
    pokazKomunikat('Jest nowa wersja aplikacji', { etykieta: 'Odśwież', wykonaj: () => location.reload() }, true);
  });

  window.addEventListener('load', async () => {
    try {
      const rejestracja = await navigator.serviceWorker.register('./sw.js');
      // iPhone często „usypia” aplikację zamiast ją zamykać – sprawdzamy przy każdym powrocie
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') rejestracja.update().catch(() => {});
      });
    } catch (blad) {
      console.warn('Nie udało się włączyć trybu offline:', blad);
    }
  });
}
