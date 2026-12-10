// POŁĄCZENIE Z SERWEREM AI (Cloudflare Worker) – zwykłe zapytania HTTP.
//
// UMOWA Z SERWEREM (interfejs Workera – serwer/INSTRUKCJA.md w repo):
//   POST: nagłówki  Authorization: Bearer <token>,  Content-Type: application/json
//   GET  <adres>/               → { "ok": true }            (bez tokenu – „Sprawdź połączenie”)
//   POST <adres>/streszczenie     { "tekst": "..." }
//                               → { "punkty": ["...", "...", "..."], "oczekiwania": "...", "termin": "" }
//   POST <adres>/wiadomosc        { "sens": "...", "kanal": "mail|sms|whatsapp", "odbiorca": "...", "podpis": "..." }
//                               → { "kanal": "...", "temat": "...", "tresc": "..." }   (temat "" dla SMS/WhatsApp)
//   Błąd: kod 400/401/403/429/500/502 i { "blad": "tekst po polsku" } – pokazujemy go użytkownikowi.

import { BladAI } from './odpowiedzi.js';

const CZAS_MS = 30000; // dłużej nie czekamy

// sciezka '' = GET <adres>/ ; z `dane` = POST z JSON-em.
export async function zapytaj({ adres, token }, sciezka, dane = null) {
  const przerwij = new AbortController();
  const licznik = setTimeout(() => przerwij.abort(), CZAS_MS);
  let odpowiedz;
  try {
    odpowiedz = await fetch(`${adres}/${sciezka}`, {
      method: dane ? 'POST' : 'GET',
      headers: dane ? { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } : {},
      body: dane ? JSON.stringify(dane) : undefined,
      signal: przerwij.signal
    });
  } catch (blad) {
    throw new BladAI(blad.name === 'AbortError' ? 'za-dlugo' : 'brak-internetu');
  } finally {
    clearTimeout(licznik);
  }

  let tresc = null;
  try { tresc = await odpowiedz.json(); } catch { /* brak JSON */ }
  if (!odpowiedz.ok) {
    const kod = odpowiedz.status === 401 || odpowiedz.status === 403 ? 'zly-token' : 'blad-serwera';
    throw new BladAI(kod, tresc?.blad || '');
  }
  if (!tresc) throw new BladAI('zla-odpowiedz');
  return tresc;
}
