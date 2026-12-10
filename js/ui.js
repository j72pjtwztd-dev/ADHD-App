// Drobne pomocniki do wyglądu, wspólne dla wszystkich widoków.

// Krótki komunikat na dole ekranu, znika sam po kilku sekundach.
let licznikKomunikatu;
export function pokazKomunikat(tekst) {
  const el = document.getElementById('komunikat');
  el.textContent = tekst;
  el.hidden = false;
  clearTimeout(licznikKomunikatu);
  licznikKomunikatu = setTimeout(() => { el.hidden = true; }, 3500);
}

// Zabezpiecza tekst przed wstawieniem do HTML (np. tytuł zadania wpisany przez użytkownika).
export function bezpiecznyTekst(tekst) {
  return String(tekst)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

// Dzisiejsza data po polsku, np. „środa, 10 grudnia”.
export function dzisiajSlownie() {
  return new Date().toLocaleDateString('pl-PL', { weekday: 'long', day: 'numeric', month: 'long' });
}
