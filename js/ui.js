// Drobne pomocniki do wyglądu, wspólne dla wszystkich widoków.

// Krótki komunikat na dole ekranu, znika sam po kilku sekundach.
// Opcjonalnie z przyciskiem akcji, np. { etykieta: 'Cofnij', wykonaj: () => ... }.
// naStale = true – komunikat nie znika sam (np. „Nowa wersja – Odśwież”).
let licznikKomunikatu;
export function pokazKomunikat(tekst, akcja = null, naStale = false) {
  const el = document.getElementById('komunikat');
  el.innerHTML = '';
  const napis = document.createElement('span');
  napis.textContent = tekst;
  el.append(napis);

  if (akcja) {
    const przycisk = document.createElement('button');
    przycisk.className = 'akcja-komunikatu';
    przycisk.textContent = akcja.etykieta;
    przycisk.addEventListener('click', async () => {
      el.hidden = true;
      await akcja.wykonaj();
    }, { once: true });
    el.append(przycisk);
  }

  el.hidden = false;
  clearTimeout(licznikKomunikatu);
  if (naStale) return;
  // Z przyciskiem „Cofnij” dajemy więcej czasu na reakcję
  licznikKomunikatu = setTimeout(() => { el.hidden = true; }, akcja ? 7000 : 3500);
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
