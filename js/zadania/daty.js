// POMOCNIKI DO DAT – daty zapisujemy jako tekst "RRRR-MM-DD" (czas lokalny, bez stref).
// Dzięki temu „dziś” to zawsze dziś na urządzeniu użytkownika.

// Zamienia obiekt Date na "RRRR-MM-DD".
export function naTekst(data) {
  const r = data.getFullYear();
  const m = String(data.getMonth() + 1).padStart(2, '0');
  const d = String(data.getDate()).padStart(2, '0');
  return `${r}-${m}-${d}`;
}

// Zamienia "RRRR-MM-DD" na obiekt Date (północ, czas lokalny).
export function zTekstu(tekst) {
  const [r, m, d] = tekst.split('-').map(Number);
  return new Date(r, m - 1, d);
}

// Dzisiejsza data jako "RRRR-MM-DD". Parametr `teraz` przydaje się w testach.
export function dzisTekst(teraz = new Date()) {
  return naTekst(teraz);
}

// Data przesunięta o podaną liczbę dni, np. dodajDni("2026-12-10", 1) → "2026-12-11".
export function dodajDni(tekst, dni) {
  const data = zTekstu(tekst);
  data.setDate(data.getDate() + dni);
  return naTekst(data);
}

// Krótki opis daty dla człowieka: „Dziś”, „Jutro”, „Wczoraj”, „pt, 12 gru”.
export function opisDaty(tekst, dzis = dzisTekst()) {
  if (!tekst) return '';
  if (tekst === dzis) return 'Dziś';
  if (tekst === dodajDni(dzis, 1)) return 'Jutro';
  if (tekst === dodajDni(dzis, -1)) return 'Wczoraj';
  return zTekstu(tekst).toLocaleDateString('pl-PL', { weekday: 'short', day: 'numeric', month: 'short' });
}
