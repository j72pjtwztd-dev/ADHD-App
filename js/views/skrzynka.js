// Widok „Skrzynka” – miejsce na wszystko, co wpada do głowy. Zadania dojdą w etapie 1.

export const tytul = 'Skrzynka';

export function pokaz(kontener) {
  kontener.innerHTML = `
    <h1>Skrzynka</h1>
    <p class="podtytul">Wszystko, co wpadnie Ci do głowy – w jednym miejscu.</p>
    <div class="karta">
      <p>Tu wkrótce dodasz zadanie jednym zdaniem, np. „jutro o 10 dentysta”.</p>
    </div>
  `;
}
