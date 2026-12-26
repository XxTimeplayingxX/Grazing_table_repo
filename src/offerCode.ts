import type { Offer } from './types';

export function getOfferDate(now = new Date()) {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'America/Guayaquil', year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(now);
}

export function nextOfferCode(offers: Pick<Offer, 'offer_code'>[], now = new Date()) {
  const prefix = `OFFER-${getOfferDate(now).replaceAll('-', '')}-`;
  let highest = 0;
  for (const { offer_code } of offers) {
    if (!offer_code?.startsWith(prefix)) continue;
    const sequence = offer_code.slice(prefix.length);
    if (/^\d{3,}$/.test(sequence) && Number.isSafeInteger(Number(sequence))) {
      highest = Math.max(highest, Number(sequence));
    }
  }
  return prefix + String(highest + 1).padStart(3, '0');
}
