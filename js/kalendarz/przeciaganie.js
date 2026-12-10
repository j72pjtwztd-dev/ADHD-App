// PRZECIĄGANIE ZADAŃ W KALENDARZU – myszą (Mac) i palcem (iPhone, iPad).
//
// - Mysz: wciśnij na zadaniu i przesuń.
// - Palec: przytrzymaj zadanie ok. 0,4 s (lekko „podskoczy”), potem przesuń.
//   Zwykłe przesunięcie palcem dalej przewija ekran – dlatego przytrzymanie.
//
// Gdzie można upuścić (element z atrybutem data-data, „cel”):
//   .sc-kolumna    – dzień i godzina (siatka tygodnia/dnia), co 15 min,
//   .sc-caly-dzien – dzień bez godziny,
//   .km-dzien      – dzień w miesiącu (godzina zostaje ta sama),
//   .bez-daty      – zadanie traci datę i godzinę.
//
// Użycie: wlaczPrzeciaganie({ wysGodziny, naUpuszczenie: async (id, { rodzaj, data, minuty }) => ... })
//   rodzaj: "godzina" | "caly-dzien" | "dzien" | "bez-daty", minuty – od północy (tylko „godzina”).
// Nasłuchiwanie jest na całym dokumencie i rejestrowane raz – kolejne wywołania
// (każde otwarcie kalendarza) tylko podmieniają ustawienia.

const PRZYTRZYMANIE_MS = 400;  // jak długo przytrzymać palec, zanim zacznie się przeciąganie
const PROG_RUCHU_PX = 8;       // większy ruch przed przytrzymaniem = przewijanie, nie przeciąganie
const ZADANIA = '.blok, .kafelek';
const CELE = '.sc-kolumna, .sc-caly-dzien, .km-dzien, .bez-daty';

let ustawienia = null;   // { wysGodziny, naUpuszczenie } – z ostatnio otwartego kalendarza
let zarejestrowane = false;
let stan = null; // { id, element, startX, startY, przesuniecieY, aktywne, licznik, duch, cel }

// Zadanie, które można przeciągać – tylko wewnątrz kalendarza
const zadaniePod = (cel) => (cel.closest?.('.kal') ? cel.closest(ZADANIA) : null);

export function wlaczPrzeciaganie(nowe) {
  ustawienia = nowe;
  if (zarejestrowane) return;
  zarejestrowane = true;

  // Linki nie mogą mieć „natywnego” przeciągania przeglądarki (to inna funkcja)
  document.addEventListener('dragstart', (e) => { if (zadaniePod(e.target)) e.preventDefault(); });

  document.addEventListener('pointerdown', (e) => {
    const element = zadaniePod(e.target);
    if (!element || e.button > 0) return;
    const prostokat = element.getBoundingClientRect();
    stan = {
      id: element.dataset.id,
      element,
      startX: e.clientX,
      startY: e.clientY,
      przesuniecieY: e.clientY - prostokat.top, // gdzie złapano zadanie (od jego góry)
      aktywne: false,
      licznik: null,
      duch: null,
      cel: null
    };
    // Palec: przeciąganie dopiero po przytrzymaniu
    if (e.pointerType !== 'mouse') {
      stan.licznik = setTimeout(() => zacznij(e.clientX, e.clientY), PRZYTRZYMANIE_MS);
    }
  });

  function zacznij(x, y) {
    if (!stan) return;
    stan.aktywne = true;
    navigator.vibrate?.(15); // lekkie „pyknięcie” tam, gdzie telefon to obsługuje
    stan.element.classList.add('przenoszone');
    // „Duch” – kopia zadania, która jedzie za palcem/myszą
    const duch = stan.element.cloneNode(true);
    const prostokat = stan.element.getBoundingClientRect();
    duch.classList.add('duch');
    duch.style.cssText += `;position:fixed;left:${prostokat.left}px;top:0;width:${prostokat.width}px;height:${Math.min(prostokat.height, 80)}px;margin:0`;
    document.body.append(duch);
    stan.duch = duch;
    document.body.classList.add('przeciaganie');
    przesun(x, y);
  }

  function przesun(x, y) {
    stan.duch.style.transform = `translate(${x - stan.startX}px, ${y - stan.przesuniecieY}px)`;

    // Szukamy celu pod palcem (duch ma pointer-events: none, więc go „nie widać”)
    const pod = document.elementFromPoint(x, y)?.closest(CELE);
    if (stan.cel !== pod) {
      stan.cel?.classList.remove('cel-upuszczenia');
      pod?.classList.add('cel-upuszczenia');
      stan.cel = pod;
    }

    // Blisko górnej/dolnej krawędzi siatki godzin – przewijamy ją
    // (dopiero gdy zadanie naprawdę ruszyło, inaczej złapanie zadania przy krawędzi od razu przewija)
    const przewijane = pod?.closest('.sc-przewijane');
    if (przewijane && Math.abs(y - stan.startY) > 30) {
      const r = przewijane.getBoundingClientRect();
      if (y < r.top + 30) przewijane.scrollTop -= 12;
      else if (y > r.bottom - 30) przewijane.scrollTop += 12;
    }
  }

  function zakoncz() {
    if (!stan) return;
    clearTimeout(stan.licznik);
    stan.duch?.remove();
    stan.cel?.classList.remove('cel-upuszczenia');
    stan.element.classList.remove('przenoszone');
    document.body.classList.remove('przeciaganie');
    const poprzedni = stan;
    stan = null;
    return poprzedni;
  }

  // Ruch nasłuchujemy na całym dokumencie – palec może wyjechać poza zadanie
  document.addEventListener('pointermove', (e) => {
    if (!stan) return;
    const odleglosc = Math.hypot(e.clientX - stan.startX, e.clientY - stan.startY);
    if (!stan.aktywne) {
      if (e.pointerType === 'mouse' && odleglosc > PROG_RUCHU_PX) zacznij(e.clientX, e.clientY);
      // Palec ruszył się przed przytrzymaniem – to przewijanie, rezygnujemy
      else if (e.pointerType !== 'mouse' && odleglosc > PROG_RUCHU_PX) zakoncz();
      return;
    }
    przesun(e.clientX, e.clientY);
  });

  // Na iPhonie w trakcie przeciągania blokujemy przewijanie ekranu
  document.addEventListener('touchmove', (e) => { if (stan?.aktywne) e.preventDefault(); }, { passive: false });

  document.addEventListener('pointerup', async (e) => {
    const s = zakoncz();
    if (!s?.aktywne) return;
    // Po upuszczeniu przeglądarka wyśle jeszcze „kliknięcie” – nie otwieramy wtedy zadania
    blokujNastepnyKlik();
    if (!s.cel) return;

    const cel = s.cel;
    let rodzaj = 'bez-daty';
    let minuty = null;
    if (cel.classList.contains('sc-kolumna')) {
      rodzaj = 'godzina';
      // Góra zadania (nie miejsce złapania) wyznacza nową godzinę
      minuty = ((e.clientY - s.przesuniecieY - cel.getBoundingClientRect().top) / ustawienia.wysGodziny) * 60;
    } else if (cel.classList.contains('sc-caly-dzien')) rodzaj = 'caly-dzien';
    else if (cel.classList.contains('km-dzien')) rodzaj = 'dzien';

    await ustawienia.naUpuszczenie(s.id, { rodzaj, data: cel.dataset.data || null, minuty });
  });

  document.addEventListener('pointercancel', () => zakoncz());

  // iOS: przytrzymanie linku pokazuje menu podglądu – w trakcie przeciągania go nie chcemy
  document.addEventListener('contextmenu', (e) => { if (zadaniePod(e.target)) e.preventDefault(); });
}

// Jednorazowo zatrzymuje kliknięcie (to, które przychodzi zaraz po upuszczeniu).
function blokujNastepnyKlik() {
  const blokuj = (e) => { e.preventDefault(); e.stopPropagation(); };
  document.addEventListener('click', blokuj, { capture: true, once: true });
  setTimeout(() => document.removeEventListener('click', blokuj, { capture: true }), 300);
}
