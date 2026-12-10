// Widok „✉️ Napisz wiadomość” (etap 5) – #wiadomosc
//
// 1. Wybierasz: e-mail / SMS / WhatsApp.
// 2. Wpisujesz albo dyktujesz sens wiadomości (i odbiorcę – można pominąć).
// 3. „Otwórz w …” – aplikacja otwiera Mail / Wiadomości / WhatsApp z gotową treścią.
//    WYSYŁASZ ZAWSZE SAM – aplikacja niczego nie wysyła za Ciebie.
// ✨ „Zredaguj z AI” działa dopiero z serwerem AI (Więcej → ✨ Serwer AI).

import { pokazKomunikat, bezpiecznyTekst } from '../ui.js';
import { podlaczMikrofon } from '../glos.js';
import { KANALY, linkWiadomosci, bladOdbiorcy } from '../wiadomosci/linki.js';
import { wczytajSzkic, zapiszSzkic, wczytajOdbiorcow, zapamietajOdbiorce } from '../wiadomosci/magazyn-wiadomosci.js';
import { ai } from '../ai/adapter.js';
import { opisBledu } from '../ai/odpowiedzi.js';

export const tytul = 'Napisz wiadomość';
export const zakladka = 'wiecej';

export async function pokaz(kontener) {
  const szkic = await wczytajSzkic();
  const odbiorcy = await wczytajOdbiorcow();
  const jestAI = ai.dostepne();

  kontener.innerHTML = `
    <div class="naglowek-listy">
      <h1>✉️ Napisz wiadomość</h1>
    </div>
    <p class="podtytul">Aplikacja przygotuje wiadomość – wyślesz ją sam.</p>

    <form class="formularz-wiadomosci" autocomplete="off">
      <fieldset class="segmenty trzy">
        <legend>Jak wysłać</legend>
        ${Object.entries(KANALY).map(([id, k]) => `
          <label class="segment">
            <input type="radio" name="kanal" value="${id}" ${szkic.kanal === id ? 'checked' : ''}>
            <span>${k.ikona} ${k.nazwa}</span>
          </label>`).join('')}
      </fieldset>

      <label class="pole"><span id="etykieta-odbiorcy"></span>
        <input name="odbiorca" list="podpowiedzi-odbiorcow" value="${bezpiecznyTekst(szkic.odbiorca)}">
      </label>
      <datalist id="podpowiedzi-odbiorcow"></datalist>
      <p class="podtytul ostrzezenie" id="blad-odbiorcy" hidden></p>

      <label class="pole" id="pole-tematu">Temat
        <input name="temat" value="${bezpiecznyTekst(szkic.temat)}" placeholder="np. Wycena – ul. Lipowa">
      </label>

      <label class="pole">Treść
        <textarea name="tresc" rows="7" placeholder="Napisz albo powiedz, o co chodzi…">${bezpiecznyTekst(szkic.tresc)}</textarea>
      </label>
      <div class="rzad-przyciskow">
        <button type="button" class="przycisk" id="mikrofon-wiad" aria-label="Dyktuj głosem" aria-pressed="false">🎤 Dyktuj</button>
        <button type="button" class="przycisk" id="ai-redaguj" ${jestAI ? '' : 'disabled'}>✨ Zredaguj z AI</button>
      </div>
      ${jestAI ? '' : '<p class="podtytul">✨ AI wymaga serwera – na razie piszesz sam.</p>'}

      <button class="przycisk glowny szeroki" id="otworz"></button>
      <button type="button" class="przycisk szeroki" id="wyczysc">🧹 Nowa wiadomość</button>
    </form>
  `;

  const f = kontener.querySelector('form');
  const el = (s) => kontener.querySelector(s);
  const pobierzSzkic = () => ({
    kanal: f.elements.kanal.value,
    odbiorca: f.elements.odbiorca.value.trim(),
    temat: f.elements.temat.value,
    tresc: f.elements.tresc.value
  });

  // Wygląd zależny od kanału: etykieta, klawiatura, temat tylko w mailu, podpowiedzi odbiorców
  function ustawKanal() {
    const kanal = f.elements.kanal.value;
    const k = KANALY[kanal];
    el('#etykieta-odbiorcy').textContent = `Do – ${k.pole.toLowerCase()} (możesz pominąć)`;
    f.elements.odbiorca.type = kanal === 'mail' ? 'email' : 'tel';
    f.elements.odbiorca.placeholder = kanal === 'mail' ? 'np. jan@firma.pl' : 'np. 600 100 200';
    el('#pole-tematu').hidden = kanal !== 'mail';
    el('#otworz').textContent = `${k.ikona} Otwórz w: ${k.aplikacja}`;
    el('#podpowiedzi-odbiorcow').innerHTML = (odbiorcy[kanal] || [])
      .map((o) => `<option value="${bezpiecznyTekst(o)}"></option>`).join('');
    el('#blad-odbiorcy').hidden = true;
  }
  ustawKanal();

  // Szkic zapisujemy na bieżąco (z małym opóźnieniem) – po powrocie z Maila wszystko jest na miejscu
  let licznikZapisu;
  f.addEventListener('input', () => {
    clearTimeout(licznikZapisu);
    licznikZapisu = setTimeout(() => zapiszSzkic(pobierzSzkic()), 400);
  });
  f.addEventListener('change', (e) => {
    if (e.target.name === 'kanal') { ustawKanal(); zapiszSzkic(pobierzSzkic()); }
  });

  podlaczMikrofon(el('#mikrofon-wiad'), f.elements.tresc, pokazKomunikat);

  // ✨ Redagowanie przez AI (tylko z serwerem). Zawsze z „Cofnij”.
  el('#ai-redaguj').addEventListener('click', async () => {
    const szkicTeraz = pobierzSzkic();
    if (!szkicTeraz.tresc.trim()) { pokazKomunikat('Najpierw napisz, o co chodzi.'); return; }
    const przycisk = el('#ai-redaguj');
    przycisk.disabled = true;
    przycisk.textContent = '✨ Piszę…';
    try {
      const wynik = await ai.zredagujWiadomosc(szkicTeraz);
      f.elements.tresc.value = wynik.tekst;
      if (szkicTeraz.kanal === 'mail' && wynik.temat && !szkicTeraz.temat.trim()) f.elements.temat.value = wynik.temat;
      await zapiszSzkic(pobierzSzkic());
      pokazKomunikat('✨ Gotowe – sprawdź treść', {
        etykieta: 'Cofnij',
        wykonaj: async () => {
          f.elements.tresc.value = szkicTeraz.tresc;
          f.elements.temat.value = szkicTeraz.temat;
          await zapiszSzkic(pobierzSzkic());
        }
      });
    } catch (blad) {
      pokazKomunikat(opisBledu(blad));
    } finally {
      przycisk.disabled = false;
      przycisk.textContent = '✨ Zredaguj z AI';
    }
  });

  // Otwórz w Mail / Wiadomościach / WhatsAppie – użytkownik sam stuka „Wyślij”
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const s = pobierzSzkic();
    const blad = bladOdbiorcy(s.kanal, s.odbiorca);
    el('#blad-odbiorcy').hidden = !blad;
    el('#blad-odbiorcy').textContent = blad;
    if (blad) { f.elements.odbiorca.focus(); return; }
    if (!s.tresc.trim()) { pokazKomunikat('Wiadomość jest pusta.'); f.elements.tresc.focus(); return; }
    await zapiszSzkic(s);
    if (s.odbiorca) await zapamietajOdbiorce(s.kanal, s.odbiorca);
    location.href = linkWiadomosci(s);
  });

  // Nowa wiadomość – czyści treść (z „Cofnij”), kanał zostaje
  el('#wyczysc').addEventListener('click', async () => {
    const poprzedni = pobierzSzkic();
    await zapiszSzkic({ kanal: poprzedni.kanal, odbiorca: '', temat: '', tresc: '' });
    await pokaz(kontener);
    pokazKomunikat('Wyczyszczono', {
      etykieta: 'Cofnij',
      wykonaj: async () => { await zapiszSzkic(poprzedni); await pokaz(kontener); }
    });
  });
}
