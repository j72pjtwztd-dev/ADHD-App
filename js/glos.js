// DYKTOWANIE GŁOSEM (etap 2) – zamiana mowy na tekst w polu, BEZ AI.
//
// Używa rozpoznawania mowy wbudowanego w przeglądarkę (Web Speech API).
// Safari ma je pod nazwą webkitSpeechRecognition, ale w aplikacji dodanej
// do ekranu początkowego iPhone'a bywa niedostępne. Wtedy zostaje
// mikrofon na klawiaturze iPhone'a (dyktowanie systemowe) – działa zawsze.
//
// Użycie: const zatrzymaj = dyktuj({ naTekst, naKoniec, naBlad })
//   naTekst(tekst)  – wołane na bieżąco z rozpoznanym tekstem,
//   naKoniec()      – nagrywanie się skończyło,
//   naBlad(kod)     – nie udało się (np. 'brak-wsparcia', 'not-allowed').

const Rozpoznawanie = globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition;

// Czy przeglądarka w ogóle ma rozpoznawanie mowy.
export const czyMoznaDyktowac = Boolean(Rozpoznawanie);

export function dyktuj({ naTekst, naKoniec, naBlad }) {
  if (!Rozpoznawanie) {
    naBlad?.('brak-wsparcia');
    naKoniec?.();
    return () => {};
  }
  const r = new Rozpoznawanie();
  r.lang = 'pl-PL';
  r.interimResults = true;   // tekst pojawia się w trakcie mówienia
  r.continuous = false;      // jedno zdanie – kończy po chwili ciszy

  r.onresult = (zdarzenie) => {
    const tekst = Array.from(zdarzenie.results).map((w) => w[0].transcript).join('');
    naTekst?.(tekst);
  };
  r.onerror = (zdarzenie) => naBlad?.(zdarzenie.error);
  r.onend = () => naKoniec?.();

  try {
    r.start();
  } catch {
    naBlad?.('brak-wsparcia');
    naKoniec?.();
  }
  return () => r.stop();
}

// Podłącza przycisk 🎤 do pola tekstowego (etap 5: parking myśli, wiadomości).
// Pierwsze stuknięcie – nagrywanie, drugie – stop. Tekst dopisuje się do pola.
// Bez rozpoznawania mowy (np. aplikacja z ekranu początkowego iPhone'a)
// ustawia kursor w polu i podpowiada mikrofon na klawiaturze.
export function podlaczMikrofon(przycisk, pole, pokazKomunikat) {
  let zatrzymaj = null;
  przycisk.addEventListener('click', () => {
    if (zatrzymaj) { zatrzymaj(); return; }
    const poczatek = pole.value.trim();
    przycisk.setAttribute('aria-pressed', 'true');
    przycisk.textContent = '⏹';
    zatrzymaj = dyktuj({
      naTekst: (tekst) => {
        pole.value = [poczatek, tekst].filter(Boolean).join(' ');
        pole.dispatchEvent(new Event('input'));
      },
      naKoniec: () => {
        zatrzymaj = null;
        przycisk.setAttribute('aria-pressed', 'false');
        przycisk.textContent = '🎤';
      },
      naBlad: (kod) => {
        if (kod === 'no-speech' || kod === 'aborted') return;
        pole.focus();
        pokazKomunikat?.('Stuknij 🎤 na klawiaturze i mów');
      }
    });
  });
}
