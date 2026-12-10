// „MOJA ENERGIA TERAZ” (etap 2c) – zapamiętana tylko na dziś, jutro zaczynasz od nowa.
// Zapis przez adapter, kolekcja „ustawienia”: { energiaTeraz: { wartosc: 3, dzien: "2026-12-10" } }

import { dane, KOLEKCJE } from '../storage/adapter.js';
import { dzisTekst } from './daty.js';
import { poKolei } from './kolejka.js';

export async function wczytajEnergie() {
  const u = await dane.pobierz(KOLEKCJE.ustawienia, {});
  const e = u.energiaTeraz;
  return e && e.dzien === dzisTekst() ? e.wartosc : null;
}

// wartosc: 1–5 albo null (bez filtrowania)
export function zapiszEnergie(wartosc) {
  return poKolei(async () => {
    const u = await dane.pobierz(KOLEKCJE.ustawienia, {});
    u.energiaTeraz = wartosc ? { wartosc, dzien: dzisTekst() } : null;
    await dane.zapisz(KOLEKCJE.ustawienia, u);
  });
}
