// TRYB „JEDNA RZECZ” – czyste funkcje (bez wyglądu i zapisu), łatwe do testowania.

// Sekundy → "MM:SS" (albo "G:MM:SS" powyżej godziny).
export function formatujCzas(sekundy) {
  const s = Math.max(0, Math.floor(sekundy));
  const g = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = String(s % 60).padStart(2, '0');
  return g ? `${g}:${String(m).padStart(2, '0')}:${r}` : `${String(m).padStart(2, '0')}:${r}`;
}

// Ile paska zostało: 1 = pełny, 0 = pusty (czas minął).
export function resztaPaska(uplynieloMs, planMs) {
  if (!planMs) return 1;
  return Math.min(1, Math.max(0, 1 - uplynieloMs / planMs));
}

// Następny krok do pokazania: pierwsze niezrobione podzadanie,
// a jeśli ich nie ma – pierwszy fizyczny ruch. Zwraca { tekst, podzadanieId } albo null.
export function nastepnyKrok(zadanie) {
  const p = (zadanie.podzadania || []).find((x) => !x.zrobione);
  if (p) return { tekst: p.tytul, podzadanieId: p.id };
  if (zadanie.pierwszyRuch) return { tekst: zadanie.pierwszyRuch, podzadanieId: null };
  return null;
}

// Dolicza minuty pracy do zadania (zwraca nowe zadanie, bez zapisu).
// Krótsze niż pół minuty pomijamy – to było tylko zajrzenie.
export function dodajCzasPracy(zadanie, sekundy) {
  const minuty = Math.round(sekundy / 60);
  if (sekundy < 30) return zadanie;
  return { ...zadanie, czasFaktycznyMin: (zadanie.czasFaktycznyMin || 0) + Math.max(1, minuty) };
}

// Porównanie faktycznego czasu z szacunkiem – rzeczowo, bez oceniania.
// Np. „30 min (szacunek 20 min, +50%)”. Zwraca '' gdy nie ma faktycznego czasu.
export function porownanieCzasu(szacunekMin, faktycznieMin) {
  if (!faktycznieMin) return '';
  if (!szacunekMin) return `${faktycznieMin} min`;
  const roznica = Math.round(((faktycznieMin - szacunekMin) / szacunekMin) * 100);
  const znak = roznica > 0 ? '+' : '';
  return `${faktycznieMin} min (szacunek ${szacunekMin} min, ${znak}${roznica}%)`;
}
