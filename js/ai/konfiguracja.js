// KONFIGURACJA SERWERA AI – adres Workera (Cloudflare) i token dostępu.
//
// Klucz API Anthropic NIGDY nie trafia do aplikacji – leży tylko na serwerze.
// Aplikacja zna jedynie adres serwera i własny token (hasło do NASZEGO serwera),
// które użytkownik wpisuje raz w „Więcej → ✨ Serwer AI”.
//
// Zapis: localStorage tego urządzenia, celowo POZA adapterem danych –
// to ustawienie urządzenia, nie dane użytkownika, więc nie trafia do kopii
// zapasowej JSON (plik kopii można komuś przesłać, token nie powinien w nim być).

const KLUCZ = 'asystent-serwerAI';

// „https://moj-worker.workers.dev/” → „https://moj-worker.workers.dev”.
// Zwraca '' gdy adres jest pusty albo nie zaczyna się od https:// (http:// tylko dla localhost – testy).
export function normalizujAdres(adres) {
  const tekst = String(adres ?? '').trim().replace(/\/+$/, '');
  if (!tekst) return '';
  if (/^https:\/\/[^\s/]+/.test(tekst)) return tekst;
  if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?/.test(tekst)) return tekst;
  return '';
}

// { adres, token } albo null, gdy serwer nie jest ustawiony.
export function wczytajKonfiguracje() {
  try {
    const k = JSON.parse(globalThis.localStorage?.getItem(KLUCZ) || 'null');
    return k?.adres ? k : null;
  } catch {
    return null;
  }
}

// Zapisuje (albo czyści, gdy adres pusty). Zwraca zapisaną konfigurację albo null.
export function zapiszKonfiguracje({ adres, token }) {
  const czystyAdres = normalizujAdres(adres);
  if (!czystyAdres) {
    globalThis.localStorage?.removeItem(KLUCZ);
    return null;
  }
  const k = { adres: czystyAdres, token: String(token ?? '').trim() };
  globalThis.localStorage?.setItem(KLUCZ, JSON.stringify(k));
  return k;
}
