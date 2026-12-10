// WIADOMOŚCI (etap 5) – budowanie linków mailto: / sms: / WhatsApp. Czyste funkcje.
//
// Aplikacja NIGDY nie wysyła sama. Link tylko otwiera Mail, Wiadomości albo WhatsApp
// z gotową treścią – użytkownik sprawdza i sam stuka „Wyślij”.

export const KANALY = {
  mail: { nazwa: 'E-mail', ikona: '📧', aplikacja: 'Mail', pole: 'Adres e-mail' },
  sms: { nazwa: 'SMS', ikona: '💬', aplikacja: 'Wiadomości', pole: 'Numer telefonu' },
  whatsapp: { nazwa: 'WhatsApp', ikona: '🟢', aplikacja: 'WhatsApp', pole: 'Numer telefonu' }
};

// Zostawia w numerze tylko cyfry i „+” na początku („+48 600-100-200” → „+48600100200”).
export function oczyscNumer(numer) {
  const tekst = String(numer ?? '').trim();
  const cyfry = tekst.replace(/\D/g, '');
  return tekst.startsWith('+') ? `+${cyfry}` : cyfry;
}

// WhatsApp chce numer z kierunkowym kraju, bez „+” i zer na początku.
// 9 cyfr bez kierunkowego = numer polski → dopisujemy 48.
export function numerWhatsApp(numer) {
  let cyfry = oczyscNumer(numer).replace('+', '');
  if (cyfry.startsWith('00')) cyfry = cyfry.slice(2);
  if (cyfry.length === 9) cyfry = `48${cyfry}`;
  return cyfry;
}

// Sprawdza odbiorcę. Pusty jest dozwolony (wybierzesz go w Mailu / Wiadomościach / WhatsAppie).
// Zwraca '' gdy dobrze, inaczej krótki opis problemu.
export function bladOdbiorcy(kanal, odbiorca) {
  const tekst = String(odbiorca ?? '').trim();
  if (!tekst) return '';
  if (kanal === 'mail') return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(tekst) ? '' : 'To nie wygląda na adres e-mail.';
  const cyfry = oczyscNumer(tekst).replace('+', '');
  return cyfry.length >= 9 && cyfry.length <= 15 ? '' : 'Numer powinien mieć co najmniej 9 cyfr.';
}

// Kodowanie treści do linku. Mail lubi końce linii \r\n.
function zakoduj(tekst, dlaMaila = false) {
  const t = String(tekst ?? '');
  return encodeURIComponent(dlaMaila ? t.replace(/\r?\n/g, '\r\n') : t);
}

// Główna funkcja: { kanal, odbiorca, temat, tresc } → gotowy link.
export function linkWiadomosci({ kanal, odbiorca = '', temat = '', tresc = '' }) {
  if (kanal === 'mail') {
    const adres = encodeURIComponent(String(odbiorca).trim()).replaceAll('%40', '@');
    const czesci = [];
    if (temat.trim()) czesci.push(`subject=${zakoduj(temat.trim(), true)}`);
    if (tresc) czesci.push(`body=${zakoduj(tresc, true)}`);
    return `mailto:${adres}${czesci.length ? `?${czesci.join('&')}` : ''}`;
  }
  if (kanal === 'sms') {
    // „?&body=” działa i na iPhonie, i na Androidzie
    return `sms:${oczyscNumer(odbiorca)}?&body=${zakoduj(tresc)}`;
  }
  if (kanal === 'whatsapp') {
    // Bez numeru WhatsApp sam zapyta, do kogo wysłać
    return `https://wa.me/${numerWhatsApp(odbiorca)}?text=${zakoduj(tresc)}`;
  }
  throw new Error(`Nieznany kanał: ${kanal}`);
}

// Ostatni odbiorcy (podpowiedzi w polu „Do”): nowy na początek, bez powtórzeń, maks. 5.
export function dopiszOdbiorce(lista = [], odbiorca, maks = 5) {
  const tekst = String(odbiorca ?? '').trim();
  if (!tekst) return lista;
  return [tekst, ...lista.filter((o) => o !== tekst)].slice(0, maks);
}
