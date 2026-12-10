// ENERGIA I SZTUCZNE TERMINY (etap 2c) – czyste funkcje, łatwe do testowania.

// Dzieli zadania według aktualnej energii (1–5):
//   teraz   – pasują do energii (albo nie mają ustawionej energii),
//   pozniej – wymagają więcej energii, niż masz teraz.
// energia = null → wszystko „teraz”.
export function podzielWgEnergii(zadania, energia) {
  if (!energia) return { teraz: zadania, pozniej: [] };
  const teraz = [];
  const pozniej = [];
  for (const z of zadania) (z.energia && z.energia > energia ? pozniej : teraz).push(z);
  return { teraz, pozniej };
}

// Sztuczny termin wewnętrzny zapisujemy jako "RRRR-MM-DDTHH:MM" (czas lokalny).
// Zwraca liczbę minut do terminu (ujemna, gdy minął) albo null.
export function minutyDoTerminu(termin, teraz = new Date()) {
  if (!termin) return null;
  const cel = new Date(termin); // bez strefy → czas lokalny
  if (Number.isNaN(cel.getTime())) return null;
  return Math.round((cel - teraz) / 60000);
}

// Krótki opis odliczania: „za 2 dni 3 godz.”, „za 1 godz. 15 min”, „za 40 min”, „teraz”,
// a po terminie spokojnie: „termin minął”.
export function opisOdliczania(minuty) {
  if (minuty === null) return '';
  if (minuty < 0) return 'termin minął';
  if (minuty < 1) return 'teraz';
  const dni = Math.floor(minuty / 1440);
  const godz = Math.floor((minuty % 1440) / 60);
  const min = minuty % 60;
  if (dni) return `za ${dni} ${dni === 1 ? 'dzień' : 'dni'}${godz ? ` ${godz} godz.` : ''}`;
  if (godz) return `za ${godz} godz.${min ? ` ${min} min` : ''}`;
  return `za ${min} min`;
}

// Najbliższy nadchodzący termin wewnętrzny spośród nieukończonych zadań
// (w ciągu `okienkoMin` minut, domyślnie 2 doby). Zwraca { zadanie, minuty } albo null.
export function najblizszyTermin(zadania, teraz = new Date(), okienkoMin = 2 * 1440) {
  let najlepszy = null;
  for (const z of zadania) {
    if (z.ukonczone) continue;
    const m = minutyDoTerminu(z.terminWewnetrzny, teraz);
    if (m === null || m < 0 || m > okienkoMin) continue;
    if (!najlepszy || m < najlepszy.minuty) najlepszy = { zadanie: z, minuty: m };
  }
  return najlepszy;
}
