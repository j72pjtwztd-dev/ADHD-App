// Testy serwera AI (Cloudflare Worker) – bez prawdziwego API.
// Uruchomienie: node --test "testy/*.test.js"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker, {
  przygotujStreszczenie, przygotujWiadomosc, zapytajClaude, sprawdzLimit, rowneBezpiecznie,
} from '../serwer/worker.js';

const STRONA = 'https://j72pjtwztd-dev.github.io';
const env = { TOKEN_APLIKACJI: 'tajne-haslo-123', ANTHROPIC_API_KEY: 'sk-test', LIMIT_DZIENNY: '1000' };

function zapytanie(sciezka, { metoda = 'POST', origin = STRONA, token = env.TOKEN_APLIKACJI, cialo } = {}) {
  const headers = { 'content-type': 'application/json' };
  if (origin) headers.Origin = origin;
  if (token) headers.Authorization = `Bearer ${token}`;
  return new Request(`https://serwer.example.workers.dev${sciezka}`, {
    method: metoda, headers, body: cialo ? JSON.stringify(cialo) : undefined,
  });
}

// Podmiana globalnego fetch na udawane API Anthropic.
function udawajApi(odpowiedzJson, status = 200) {
  const wywolania = [];
  globalThis.fetch = async (url, opcje) => {
    wywolania.push({ url, cialo: JSON.parse(opcje.body), naglowki: opcje.headers });
    return new Response(JSON.stringify(odpowiedzJson), { status });
  };
  return wywolania;
}
const odpowiedzTekst = (obiekt) => ({ stop_reason: 'end_turn', content: [{ type: 'text', text: JSON.stringify(obiekt) }] });

test('GET / działa bez tokenu', async () => {
  const r = await worker.fetch(zapytanie('/', { metoda: 'GET', token: null }), env);
  assert.equal(r.status, 200);
  assert.equal((await r.json()).ok, true);
});

test('obca strona dostaje 403, nasza ma nagłówek CORS', async () => {
  const obca = await worker.fetch(zapytanie('/streszczenie', { origin: 'https://zla.strona' }), env);
  assert.equal(obca.status, 403);
  const preflight = await worker.fetch(zapytanie('/streszczenie', { metoda: 'OPTIONS' }), env);
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get('Access-Control-Allow-Origin'), STRONA);
});

test('zły lub brakujący token → 401', async () => {
  const zly = await worker.fetch(zapytanie('/streszczenie', { token: 'zle', cialo: { tekst: 'x' } }), env);
  assert.equal(zly.status, 401);
  const brak = await worker.fetch(zapytanie('/streszczenie', { token: null, cialo: { tekst: 'x' } }), env);
  assert.equal(brak.status, 401);
});

test('brak sekretów → czytelny błąd 500', async () => {
  const r = await worker.fetch(zapytanie('/streszczenie', { cialo: { tekst: 'x' } }), {});
  assert.equal(r.status, 500);
  assert.match((await r.json()).blad, /skonfigurowany/);
});

test('streszczenie: wysyła poprawne zapytanie i przycina do 3 punktów', async () => {
  const wyw = udawajApi(odpowiedzTekst({ punkty: ['a', 'b', 'c', 'd'], oczekiwania: 'Odpisz', termin: 'piątek' }));
  const r = await worker.fetch(zapytanie('/streszczenie', { cialo: { tekst: 'Długi mail od klienta…' } }), env);
  assert.equal(r.status, 200);
  assert.equal(r.headers.get('Access-Control-Allow-Origin'), STRONA);
  assert.deepEqual(await r.json(), { punkty: ['a', 'b', 'c'], oczekiwania: 'Odpisz', termin: 'piątek' });
  const { url, cialo, naglowki } = wyw[0];
  assert.equal(url, 'https://api.anthropic.com/v1/messages');
  assert.equal(naglowki['x-api-key'], 'sk-test');
  assert.equal(cialo.model, 'claude-opus-5-5');
  assert.equal(cialo.output_config.format.type, 'json_schema');
  assert.match(cialo.messages[0].content, /<tekst>\nDługi mail od klienta…\n<\/tekst>/);
});

test('wiadomość: SMS bez tematu, mail z tematem', async () => {
  udawajApi(odpowiedzTekst({ temat: 'Coś', tresc: 'Będę o 10.' }));
  const sms = await worker.fetch(zapytanie('/wiadomosc', { cialo: { sens: 'spóźnię się, będę o 10', kanal: 'sms' } }), env);
  assert.deepEqual(await sms.json(), { kanal: 'sms', temat: '', tresc: 'Będę o 10.' });
  udawajApi(odpowiedzTekst({ temat: 'Termin wizyty', tresc: 'Dzień dobry…' }));
  const mail = await worker.fetch(zapytanie('/wiadomosc', { cialo: { sens: 'przesuń wizytę', kanal: 'mail' } }), env);
  assert.equal((await mail.json()).temat, 'Termin wizyty');
});

test('walidacja danych wejściowych', () => {
  assert.ok(przygotujStreszczenie({}).blad);
  assert.ok(przygotujStreszczenie({ tekst: 'x'.repeat(30001) }).blad);
  assert.ok(przygotujWiadomosc({ sens: 'a', kanal: 'fax' }).blad);
  assert.ok(przygotujWiadomosc({ kanal: 'sms' }).blad);
  assert.equal(przygotujWiadomosc({ sens: 'a', kanal: 'whatsapp' }).blad, undefined);
});

test('błędy API zamieniane na proste komunikaty', async () => {
  const zadanie = przygotujStreszczenie({ tekst: 'abc' });
  const brakSrodkow = async () => new Response('{"error":{"message":"Your credit balance is too low"}}', { status: 400 });
  await assert.rejects(zapytajClaude('k', zadanie, brakSrodkow), (e) => /doładuj/.test(e.komunikat));
  const odmowa = async () => new Response(JSON.stringify({ stop_reason: 'refusal', content: [] }));
  await assert.rejects(zapytajClaude('k', zadanie, odmowa), (e) => /odmówiło/.test(e.komunikat));
});

test('limit dzienny z KV i w pamięci', async () => {
  const mapa = new Map();
  const kv = { get: async (k) => mapa.get(k) ?? null, put: async (k, v) => { mapa.set(k, v); } };
  const e = { LIMIT_DZIENNY: '2', LIMITY: kv };
  assert.equal((await sprawdzLimit(e, '2026-12-10')).ok, true);
  assert.equal((await sprawdzLimit(e, '2026-12-10')).ok, true);
  assert.equal((await sprawdzLimit(e, '2026-12-10')).ok, false);
  assert.equal((await sprawdzLimit(e, '2026-12-11')).ok, true); // nowy dzień
  const bezKv = { LIMIT_DZIENNY: '1' };
  assert.equal((await sprawdzLimit(bezKv, '2027-01-01')).ok, true);
  assert.equal((await sprawdzLimit(bezKv, '2027-01-01')).ok, false);
});

test('rowneBezpiecznie', () => {
  assert.equal(rowneBezpiecznie('abc', 'abc'), true);
  assert.equal(rowneBezpiecznie('abc', 'abd'), false);
  assert.equal(rowneBezpiecznie('', 'abc'), false);
});
