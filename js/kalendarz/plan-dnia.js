// REALNY PLAN DNIA – „ile naprawdę zajmie to, co wpisałem na dziś?”
// Suma szacowanego czasu + 50% bufora (zawsze wychodzi dłużej, niż się wydaje).
// Czyste funkcje – bez wyglądu i zapisu.

export const BUFOR = 0.5;            // +50% na przerwy, dojazdy, rozpraszacze
export const DOMYSLNY_CZAS_MIN = 30; // zadanie bez szacunku liczymy jako 30 min
export const DOSTEPNE_MIN = 8 * 60;  // ile czasu na zadania ma zwykły dzień (8 godzin)

// Liczy plan dla zadań jednego dnia (nieukończonych).
// Zwraca { liczba, sumaMin, zBuforemMin, bezSzacunku, przeladowany, nadmiarMin }.
export function planDnia(zadania, dostepneMin = DOSTEPNE_MIN) {
  const otwarte = zadania.filter((z) => !z.ukonczone);
  const bezSzacunku = otwarte.filter((z) => !z.czasMin).length;
  const sumaMin = otwarte.reduce((suma, z) => suma + (z.czasMin || DOMYSLNY_CZAS_MIN) + (z.dojazdMin || 0), 0);
  const zBuforemMin = Math.round(sumaMin * (1 + BUFOR));
  return {
    liczba: otwarte.length,
    sumaMin,
    zBuforemMin,
    bezSzacunku,
    przeladowany: zBuforemMin > dostepneMin,
    nadmiarMin: Math.max(0, zBuforemMin - dostepneMin)
  };
}

// Minuty → „2 godz. 15 min”, „45 min”.
export function opisMinut(minuty) {
  const g = Math.floor(minuty / 60);
  const m = minuty % 60;
  if (!g) return `${m} min`;
  return m ? `${g} godz. ${m} min` : `${g} godz.`;
}

// Jedno zdanie dla człowieka – spokojnie, bez wyrzutów.
export function opisPlanu(plan) {
  if (!plan.liczba) return 'Nic nie zaplanowano.';
  const podstawa = `Realnie ok. ${opisMinut(plan.zBuforemMin)} (${opisMinut(plan.sumaMin)} + 50% zapasu).`;
  if (!plan.przeladowany) return podstawa;
  return `${podstawa} To więcej niż jeden dzień – przenieś coś na inny dzień (ok. ${opisMinut(plan.nadmiarMin)}).`;
}
