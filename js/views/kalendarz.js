// Widok „Kalendarz” – miesiąc, tydzień, dzień. Pojawi się w etapie 3.

export const tytul = 'Kalendarz';

export function pokaz(kontener) {
  kontener.innerHTML = `
    <h1>Kalendarz</h1>
    <div class="karta">
      <p>Kalendarz pojawi się w kolejnym etapie.</p>
    </div>
  `;
}
