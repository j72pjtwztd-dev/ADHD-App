// Widok „✉️ Napisz wiadomość” (etap 5) – #wiadomosc
//
// 1. Wybierasz: e-mail / SMS / WhatsApp.
// 2. Wpisujesz albo dyktujesz sens wiadomości. Odbiorca: 👤 z „Moich kontaktów”, wpisany ręcznie
//    albo pominięty – wtedy wybierzesz osobę już w Wiadomościach / WhatsAppie.
// 3. „Otwórz w …” – aplikacja otwiera Mail / Wiadomości / WhatsApp z gotową treścią.
//    WYSYŁASZ ZAWSZE SAM – aplikacja niczego nie wysyła za Ciebie.
// ✨ „Zredaguj z AI” działa dopiero z serwerem AI (Więcej → ✨ Serwer AI).

import { pokazKomunikat, bezpiecznyTekst } from '../ui.js';
import { podlaczMikrofon } from '../glos.js';
import { KANALY, linkWiadomosci, bladOdbiorcy } from '../wiadomosci/linki.js';
import { wczytajSzkic, zapiszSzkic, wczytajOdbiorcow, zapamietajOdbiorce } from '../wiadomosci/magazyn-wiadomosci.js';
import { ai } from '../ai/adapter.js';
import { opisBledu } from '../ai/odpowiedzi.js';
import { wybierzKontakt } from '../kontakty/okno-kontaktow.js';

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

    <form class="formularz-wiadomosci">
      <fieldset class="segmenty trzy">
        <legend>Jak wysłać</legend>
        ${Object.entries(KANALY).map(([id, k]) => `
          <label class="segment">
            <input type="radio" name="kanal" value="${id}" ${szkic.kanal === id ? 'checked' : ''}>
            <span>${k.ikona} ${k.nazwa}</span>
          </label>`).join('')}
      </fieldset>

      <div class="rzad-odbiorcy">
        <label class="pole"><span id="etykieta-odbiorcy"></span>
          <input name="odbiorca" list="podpowiedzi-odbiorcow" value="${bezpiecznyTekst(szkic.odbiorca)}">
        </label>
        <button type="button" class="przycisk" id="wybierz-kontakt" aria-label="Wybierz z Moich kontaktów">👤</button>
      </div>
      <p class="podtytul" id="nazwa-odbiorcy">${szkic.nazwaOdbiorcy ? `→ ${bezpiecznyTekst(szkic.nazwaOdbiorcy)}` : ''}</p>
      <datalist id="podpowiedzi-odbiorcow"></datalist>
      <p class="podtytul ostrzezenie" id="blad-odbiorcy" hidden></p>

      <label class="pole" id="pole-tematu">Temat
        <input name="temat" autocomplete="off" value="${bezpiecznyTekst(szkic.temat)}" placeholder="np. Wycena – ul. Lipowa">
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
  let nazwaOdbiorcy = szkic.nazwaOdbiorcy || '';
  let wybranyKontakt = null; // kontakt z 👤 (do zmiany kanału)
  const pobierzSzkic = () => ({
    kanal: f.elements.kanal.value,
    nazwaOdbiorcy,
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
    // autouzupełnianie: iPhone może podpowiedzieć numer/mail z kontaktów nad klawiaturą
    f.elements.odbiorca.autocomplete = kanal === 'mail' ? 'email' : 'tel';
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
  f.addEventListener('input', (e) => {
    // Ręczna zmiana odbiorcy – nazwa z kontaktów już nie pasuje
    if (e.target.name === 'odbiorca' && nazwaOdbiorcy) { nazwaOdbiorcy = ''; wybranyKontakt = null; el('#nazwa-odbiorcy').textContent = ''; }
    clearTimeout(licznikZapisu);
    licznikZapisu = setTimeout(() => zapiszSzkic(pobierzSzkic()), 400);
  });
  f.addEventListener('change', (e) => {
    if (e.target.name !== 'kanal') return;
    ustawKanal();
    // Kontakt wybrany 👤 – podstawiamy jego numer albo mail dla nowego kanału
    if (wybranyKontakt) {
      f.elements.odbiorca.value = (f.elements.kanal.value === 'mail' ? wybranyKontakt.email : wybranyKontakt.telefon) || '';
      if (!f.elements.odbiorca.value) { nazwaOdbiorcy = ''; el('#nazwa-odbiorcy').textContent = ''; }
    }
    zapiszSzkic(pobierzSzkic());
  });

  podlaczMikrofon(el('#mikrofon-wiad'), f.elements.tresc, pokazKomunikat);

  // 👤 Wybór z „Moich kontaktów” – wpisuje numer albo mail, zależnie od kanału
  el('#wybierz-kontakt').addEventListener('click', async () => {
    const kontakt = await wybierzKontakt({ pozwolBezOdbiorcy: true });
    if (!kontakt) return;
    if (kontakt.bezOdbiorcy) {
      // Puste „Do” – Wiadomości / WhatsApp / Mail same pokażą listę kontaktów telefonu
      f.elements.odbiorca.value = '';
      wybranyKontakt = null;
      nazwaOdbiorcy = '';
      el('#nazwa-odbiorcy').textContent = '→ osobę wybierzesz po otwarciu';
      await zapiszSzkic(pobierzSzkic());
      return;
    }
    const kanal = f.elements.kanal.value;
    let adres = kanal === 'mail' ? kontakt.email : kontakt.telefon;
    if (!adres) {
      // Kontakt ma tylko drugi rodzaj adresu – przełączamy kanał, żeby nic nie wpisywać ręcznie
      const nowyKanal = kanal === 'mail' ? 'sms' : 'mail';
      f.elements.kanal.value = nowyKanal;
      ustawKanal();
      adres = nowyKanal === 'mail' ? kontakt.email : kontakt.telefon;
      pokazKomunikat(`${kontakt.imie} nie ma ${kanal === 'mail' ? 'maila' : 'numeru'} – zmieniono na ${KANALY[nowyKanal].nazwa}`);
    }
    f.elements.odbiorca.value = adres;
    wybranyKontakt = kontakt;
    nazwaOdbiorcy = kontakt.imie;
    el('#nazwa-odbiorcy').textContent = `→ ${kontakt.imie}`;
    el('#blad-odbiorcy').hidden = true;
    await zapiszSzkic(pobierzSzkic());
  });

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
    await zapiszSzkic({ kanal: poprzedni.kanal, odbiorca: '', nazwaOdbiorcy: '', temat: '', tresc: '' });
    await pokaz(kontener);
    pokazKomunikat('Wyczyszczono', {
      etykieta: 'Cofnij',
      wykonaj: async () => { await zapiszSzkic(poprzedni); await pokaz(kontener); }
    });
  });
}
