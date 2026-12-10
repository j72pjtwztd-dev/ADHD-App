// PARKING MYŚLI (etap 5) – czyste funkcje, bez zapisu i bez ekranu (łatwe do testów).
//
// Myśl trafia do Skrzynki jako zwykłe zadanie:
// - tytuł = pierwsza linijka (skrócona do MAKS_TYTUL znaków),
// - gdy tekst jest dłuższy (np. przekazany mail), cały tekst ląduje w notatkach.

export const MAKS_TYTUL = 80;

// Zwraca { tytul, notatki } albo null, gdy tekst jest pusty.
export function zadanieZMysli(tekst) {
  const czysty = String(tekst ?? '').trim();
  if (!czysty) return null;
  let tytul = czysty.split('\n')[0].trim();
  if (tytul.length > MAKS_TYTUL) tytul = `${tytul.slice(0, MAKS_TYTUL - 1).trimEnd()}…`;
  return { tytul, notatki: tytul === czysty ? '' : czysty };
}

// Tekst przekazany przez „Udostępnij” (adres ?title=…&text=…&url=…).
// Łączy niepuste pola w kolejnych linijkach, bez powtórzeń. Pusty → ''.
export function tekstZUdostepnienia(parametry) {
  const czesci = ['title', 'text', 'url']
    .map((nazwa) => (parametry.get(nazwa) || '').trim())
    .filter(Boolean);
  return [...new Set(czesci)].join('\n');
}
