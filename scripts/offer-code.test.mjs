import assert from 'node:assert/strict';
import test from 'node:test';
import { nextOfferCode } from '../src/offerCode.ts';

const today = new Date('2026-07-15T15:00:00Z');
const offers = (...codes) => codes.map(offer_code => ({ offer_code }));

test('inicia en 001 e ignora códigos mensuales, inválidos y de otras fechas', () => {
  const items = offers(null, 'OFFER-202607-099', 'OFFER-20260715-999x', 'OFFER-20260714-015');
  assert.equal(nextOfferCode(items, today), 'OFFER-20260715-001');
});

test('usa el mayor consecutivo aunque haya huecos y ofertas inactivas', () => {
  const items = [
    { offer_code: 'OFFER-20260715-003', is_active: false },
    { offer_code: 'OFFER-20260715-001', is_active: true },
  ];
  assert.equal(nextOfferCode(items, today), 'OFFER-20260715-004');
});

test('reinicia el consecutivo al cambiar el día en Ecuador continental', () => {
  const items = offers('OFFER-20260715-001');
  assert.equal(nextOfferCode(items, new Date('2026-07-16T04:59:59Z')), 'OFFER-20260715-002');
  assert.equal(nextOfferCode(items, new Date('2026-07-16T05:00:00Z')), 'OFFER-20260716-001');
});
