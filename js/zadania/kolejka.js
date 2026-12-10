// KOLEJKA ZMIAN – każda zmiana danych to: wczytaj → zmień → zapisz.
// Gdyby dwie zmiany szły naraz (np. szybkie dodanie dwóch zadań), druga
// nadpisałaby pierwszą. Dlatego wykonujemy je po kolei, jedna po drugiej.
// Wspólna dla zadań i list.

let kolejka = Promise.resolve();

export function poKolei(dzialanie) {
  const wynik = kolejka.then(dzialanie);
  kolejka = wynik.catch(() => {}); // błąd jednej zmiany nie blokuje kolejnych
  return wynik;
}
