// PARKING MYŚLI (etap 5) – pływający przycisk 💭 na każdym ekranie.
// Stuknięcie → okienko z dużym polem → „Do Skrzynki”. Żadnych pytań o datę czy listę:
// myśl ma zniknąć z głowy w 5 sekund, uporządkujesz ją później w Skrzynce.

import { dodajZadanie, usunZadanie } from '../zadania/magazyn-zadan.js';
import { zadanieZMysli } from './model-parkingu.js';
import { pokazKomunikat } from '../ui.js';
import { podlaczMikrofon } from '../glos.js';

// Zapisuje myśl w Skrzynce i pokazuje „Cofnij”. `zrodlo`: 'parking' albo 'udostepnione'.
export async function zaparkuj(tekst, zrodlo = 'parking') {
  const pola = zadanieZMysli(tekst);
  if (!pola) return null;
  const nowe = await dodajZadanie({ ...pola, zrodlo });
  pokazKomunikat('💭 W Skrzynce', {
    etykieta: 'Cofnij',
    wykonaj: async () => { await usunZadanie(nowe.id); odswiezSkrzynke(); }
  });
  odswiezSkrzynke();
  return nowe;
}

// Gdy akurat patrzysz na listę zadań – pokaż nową myśl od razu.
function odswiezSkrzynke() {
  if (location.hash.startsWith('#zadania')) window.dispatchEvent(new HashChangeEvent('hashchange'));
}

function otworzOkno() {
  const okno = document.createElement('dialog');
  okno.className = 'okno okno-parkingu';
  const moznaWkleic = Boolean(navigator.clipboard?.readText);
  okno.innerHTML = `
    <form method="dialog">
      <h2>💭 Parking myśli</h2>
      <label class="ukryte" for="mysl">Co masz w głowie?</label>
      <textarea id="mysl" name="mysl" rows="4" placeholder="Co masz w głowie? Wpisz albo powiedz…"></textarea>
      <div class="rzad-przyciskow">
        <button type="button" class="przycisk" id="mysl-mikrofon" aria-label="Dyktuj głosem" aria-pressed="false">🎤</button>
        ${moznaWkleic ? '<button type="button" class="przycisk" id="mysl-wklej">📋 Wklej</button>' : ''}
      </div>
      <div class="przyciski">
        <button class="przycisk" value="anuluj" formnovalidate>Anuluj</button>
        <button class="przycisk glowny" value="zapisz">Do Skrzynki</button>
      </div>
    </form>
  `;
  const pole = okno.querySelector('textarea');

  podlaczMikrofon(okno.querySelector('#mysl-mikrofon'), pole, pokazKomunikat);

  // „Wklej” – np. tekst maila skopiowany w innej aplikacji (iPhone nie daje „Udostępnij” do PWA)
  okno.querySelector('#mysl-wklej')?.addEventListener('click', async () => {
    try {
      const tekst = await navigator.clipboard.readText();
      if (tekst) pole.value = [pole.value.trim(), tekst.trim()].filter(Boolean).join('\n');
      pole.focus();
    } catch {
      pole.focus();
      pokazKomunikat('Przytrzymaj pole i wybierz „Wklej”');
    }
  });

  // Cmd/Ctrl + Enter na Macu = zapisz
  pole.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); okno.close('zapisz'); }
  });

  okno.addEventListener('close', async () => {
    const tekst = pole.value;
    okno.remove();
    document.body.classList.remove('parking-otwarty');
    if (okno.returnValue === 'zapisz') await zaparkuj(tekst);
  });

  document.body.append(okno);
  document.body.classList.add('parking-otwarty');
  okno.showModal();
  pole.focus(); // na iPhonie od razu wysuwa się klawiatura (z mikrofonem)
}

// Wołane raz przy starcie aplikacji (app.js).
export function wlaczParking() {
  const przycisk = document.createElement('button');
  przycisk.type = 'button';
  przycisk.className = 'parking';
  przycisk.setAttribute('aria-label', 'Parking myśli – zapisz myśl do Skrzynki');
  przycisk.textContent = '💭';
  przycisk.addEventListener('click', otworzOkno);
  document.body.append(przycisk);
}
