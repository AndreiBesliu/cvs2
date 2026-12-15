import { test } from 'node:test';
import assert from 'node:assert/strict';
import { felPlataDin, linkFactura, plataDinEveniment, plataTinuta } from '../../shared/plati.ts';

/**
 * Plățile eșuate și ultimele plăți (ADR 0400 §E 13, felia 29.A↑f-9), partea pură: copia facturii din evenimentul semnat
 * (felul, suma plătită sau datorată, moneda, clipa, modul, clientul), copia ținută citită cu îngăduință, linkul facturii.
 */

const factura = (o: Record<string, unknown> = {}) => ({
  id: 'in_1', object: 'invoice', amount_paid: 1999, amount_due: 1999, currency: 'eur', customer: 'cus_om', created: 1_700_000_000, ...o,
});

test('felul plății din felul evenimentului; altceva, nimic', () => {
  assert.equal(felPlataDin('invoice.paid'), 'platita');
  assert.equal(felPlataDin('invoice.payment_failed'), 'esuata');
  for (const f of ['invoice.created', 'invoice.finalized', 'customer.subscription.updated', 'price.created', '']) assert.equal(felPlataDin(f), null, f);
});

test('copia facturii: plătită cu suma plătită, eșuată cu suma datorată; moneda mică; clipa evenimentului în ms; clientul', () => {
  assert.deepEqual(plataDinEveniment('invoice.paid', factura({ amount_paid: 1999, amount_due: 0 }), 1_765_000_000, false),
    { id: 'in_1', fel: 'platita', suma: 1999, moneda: 'eur', la: 1_765_000_000_000, live: false, client: 'cus_om' });
  assert.deepEqual(plataDinEveniment('invoice.payment_failed', factura({ amount_paid: 0, amount_due: 4999, currency: 'EUR' }), 1_765_000_001, true),
    { id: 'in_1', fel: 'esuata', suma: 4999, moneda: 'eur', la: 1_765_000_001_000, live: true, client: 'cus_om' });
  assert.equal(plataDinEveniment('invoice.paid', factura(), undefined, false)?.la, 1_700_000_000_000, 'fără `created` pe eveniment, cel al facturii');
  assert.equal(plataDinEveniment('invoice.paid', factura({ customer: { id: 'cus_ob' } }), 1, false)?.client, 'cus_ob');
  assert.equal(plataDinEveniment('invoice.paid', factura({ customer: null }), 1, false)?.client, null);
  assert.equal(plataDinEveniment('invoice.paid', factura({ amount_paid: 0 }), 1, false)?.suma, 0, 'o factură de 0 (o probă) e tot o plată');
});

test('o factură care nu se poate citi nu face copie', () => {
  for (const [fel, o, c] of [
    ['invoice.created', factura(), 1], ['invoice.paid', factura({ id: 'sub_1' }), 1], ['invoice.paid', factura({ id: 'in_x/y' }), 1],
    ['invoice.paid', factura({ amount_paid: -1 }), 1], ['invoice.paid', factura({ amount_paid: 1.5 }), 1], ['invoice.paid', factura({ amount_paid: '19' }), 1],
    ['invoice.payment_failed', factura({ amount_due: null }), 1], ['invoice.paid', factura({ currency: 'euro' }), 1], ['invoice.paid', factura({ currency: 3 }), 1],
    ['invoice.paid', factura({ created: undefined }), undefined], ['invoice.paid', factura({ created: 0 }), 'acum'], ['invoice.paid', null, 1],
  ] as const) assert.equal(plataDinEveniment(fel, o, c, false), null, JSON.stringify([fel, o, c]));
});

test('copia ținută: citită cu îngăduință (un cont stricat devine null); o formă stricată e sărită', () => {
  const bun = { fel: 'esuata', suma: 4999, moneda: 'eur', la: 5, live: false, uid: 'om' };
  assert.deepEqual(plataTinuta('in_1', bun), { id: 'in_1', ...bun });
  assert.equal(plataTinuta('in_1', { ...bun, uid: 'a/b' })?.uid, null);
  assert.equal(plataTinuta('in_1', { ...bun, uid: null })?.uid, null);
  for (const x of [{ ...bun, fel: 'alta' }, { ...bun, suma: -1 }, { ...bun, moneda: 'EUR' }, { ...bun, la: 'ieri' }, { ...bun, live: 1 }, null]) {
    assert.equal(plataTinuta('in_1', x), null, JSON.stringify(x));
  }
  assert.equal(plataTinuta('sub_1', bun), null);
});

test('linkul facturii în panoul Stripe, în modul ei', () => {
  assert.equal(linkFactura({ id: 'in_1', live: false }), 'https://dashboard.stripe.com/test/invoices/in_1');
  assert.equal(linkFactura({ id: 'in_1', live: true }), 'https://dashboard.stripe.com/invoices/in_1');
});
