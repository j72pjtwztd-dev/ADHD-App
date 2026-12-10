// Widok „Więcej” – wejście do „Spraw”, „Napisz wiadomość”, kopia zapasowa danych,
// eksport do Kalendarza, ustawienie serwera AI i instalacja.

import { eksportujKopie, importujKopie } from '../storage/backup.js';
import { dane } from '../storage/adapter.js';
import { pokazKomunikat, bezpiecznyTekst } from '../ui.js';
import { wczytajZadania } from '../zadania/magazyn-zadan.js';
import { zadaniaDoEksportu } from '../kalendarz/ics.js';
import { eksportujDoKalendarza } from '../kalendarz/eksport-ics.js';
import { dzisTekst } from '../zadania/daty.js';
import { wczytajKonfiguracje, zapiszKonfiguracje } from '../ai/konfiguracja.js';
import { ai } from '../ai/adapter.js';
import { opisBledu } from '../ai/odpowiedzi.js';
import { wybierzKontakt } from '../kontakty/okno-kontaktow.js';

export const tytul = 'Więcej';

export function pokaz(kontener) {
  const konfAI = wczytajKonfiguracje();
  kontener.innerHTML = `
    <h1>Więcej</h1>

    <!-- ETAP 4: obietnice, płatności, faktury -->
    <div class="karta">
      <h2>📌 Sprawy</h2>
      <a class="przycisk szeroki" href="#sprawy/obiecalem">📞 Obiecałem</a>
      <a class="przycisk szeroki" href="#sprawy/platnosci">💳 Płatności</a>
      <a class="przycisk szeroki" href="#sprawy/faktury">🧾 Do faktury</a>
    </div>

    <!-- ETAP 5: wiadomość do zatwierdzenia (wysyłasz zawsze sam) -->
    <div class="karta">
      <h2>✉️ Wiadomość</h2>
      <a class="przycisk szeroki" href="#wiadomosc">✉️ Napisz e-mail / SMS / WhatsApp</a>
      <button type="button" class="przycisk szeroki" id="moje-kontakty">👤 Moje kontakty</button>
    </div>

    <div class="karta">
      <h2>Kopia zapasowa</h2>
      <p>Zapisz wszystkie dane do pliku. Zrób to np. raz w tygodniu.</p>
      <button class="przycisk glowny szeroki" id="eksport">⬇️ Zapisz kopię</button>

      <p>Wczytaj kopię z pliku.
        <span class="ostrzezenie">Obecne dane zostaną zastąpione.</span></p>
      <button class="przycisk szeroki" id="import">⬆️ Wczytaj kopię</button>
      <input type="file" id="plik" accept="application/json,.json" hidden>

      <p class="podtytul">Dane są zapisane: ${bezpiecznyTekst(dane.nazwaMagazynu)}.</p>
    </div>

    <div class="karta">
      <h2>Kalendarz Apple</h2>
      <p>Wyślij zadania z datą do Kalendarza – z przypomnieniami (także „wyjdź teraz”, gdy wpiszesz dojazd).</p>
      <button class="przycisk szeroki" id="eksport-ics">📤 Wszystko do Kalendarza Apple</button>
      <p class="podtytul">Bez serwera aplikacja przygotowuje plik, a Kalendarz pyta, czy go dodać. Po zmianach wyślij ponownie.</p>
    </div>

    <!-- ETAP 5: serwer AI (Cloudflare Worker). Klucz API jest tylko na serwerze –
         tu wpisujesz jedynie adres serwera i własny token dostępu. -->
    <details class="karta serwer-ai">
      <summary><h2>✨ Serwer AI</h2></summary>
      <p class="podtytul" id="stan-ai"></p>
      <form id="form-ai" autocomplete="off">
        <label class="pole">Adres serwera
          <input name="adres" type="url" inputmode="url" placeholder="https://….workers.dev" value="${bezpiecznyTekst(konfAI?.adres || '')}">
        </label>
        <label class="pole">Token dostępu
          <input name="token" type="password" value="${bezpiecznyTekst(konfAI?.token || '')}">
        </label>
        <button class="przycisk glowny szeroki">Zapisz i sprawdź</button>
      </form>
      <p class="podtytul">Token zostaje tylko na tym urządzeniu (nie trafia do kopii zapasowej).</p>
    </details>

    <div class="karta">
      <h2>Zainstaluj aplikację</h2>
      <p><strong>iPhone / iPad:</strong> w Safari stuknij „Udostępnij” ⬆️, potem „Do ekranu początkowego”.</p>
      <p><strong>Mac:</strong> w Safari wybierz menu „Plik” → „Dodaj do Docka”.</p>
    </div>
  `;

  // Serwer AI: zapis adresu i tokenu, potem próba połączenia
  const stanAI = kontener.querySelector('#stan-ai');
  stanAI.textContent = konfAI ? 'Ustawiony.' : 'Nie ustawiony – funkcje ✨ są wyłączone.';
  kontener.querySelector('#form-ai').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target.elements;
    if (f.adres.value.trim() && !zapiszKonfiguracje({ adres: f.adres.value, token: f.token.value })) {
      stanAI.textContent = 'Adres musi zaczynać się od https://';
      return;
    }
    if (!f.adres.value.trim()) {
      zapiszKonfiguracje({ adres: '' });
      stanAI.textContent = 'Usunięto – funkcje ✨ są wyłączone.';
      return;
    }
    stanAI.textContent = 'Sprawdzam połączenie…';
    try {
      await ai.sprawdzPolaczenie();
      stanAI.textContent = '✅ Połączono z serwerem AI.';
    } catch (blad) {
      stanAI.textContent = `Zapisano, ale: ${opisBledu(blad)}`;
    }
  });

  // Moje kontakty – to samo okienko co przy wiadomości (dodawanie, usuwanie, szukanie)
  kontener.querySelector('#moje-kontakty').addEventListener('click', () => wybierzKontakt());

  // Eksport kopii
  kontener.querySelector('#eksport').addEventListener('click', async () => {
    try {
      const nazwa = await eksportujKopie();
      pokazKomunikat(`Zapisano kopię: ${nazwa}`);
    } catch (blad) {
      console.error(blad);
      pokazKomunikat('Nie udało się zapisać kopii.');
    }
  });

  // Eksport do Kalendarza Apple (.ics)
  kontener.querySelector('#eksport-ics').addEventListener('click', async () => {
    try {
      const liczba = await eksportujDoKalendarza(zadaniaDoEksportu(await wczytajZadania()), `zadania ${dzisTekst()}`);
      if (!liczba) pokazKomunikat('Nie ma zadań z datą do eksportu.');
    } catch (blad) {
      console.error(blad);
      pokazKomunikat('Nie udało się przygotować pliku.');
    }
  });

  // Import kopii: przycisk otwiera wybór pliku
  const poleWyboru = kontener.querySelector('#plik');
  kontener.querySelector('#import').addEventListener('click', () => poleWyboru.click());

  poleWyboru.addEventListener('change', async () => {
    const plik = poleWyboru.files[0];
    poleWyboru.value = ''; // pozwala wybrać ten sam plik ponownie
    if (!plik) return;
    if (!confirm('Wczytać kopię? Obecne dane zostaną zastąpione.')) return;
    try {
      const kopia = await importujKopie(plik);
      const data = new Date(kopia.utworzono).toLocaleString('pl-PL');
      pokazKomunikat(`Wczytano kopię z ${data}`);
    } catch (blad) {
      pokazKomunikat(blad.message || 'Nie udało się wczytać kopii.');
    }
  });
}
