import { test } from 'node:test';
import assert from 'node:assert/strict';
import { verificari, type DateDiagnoza } from '../../src/admin/diagnoza/verificari.ts';
import type { DiagnozaStripe } from '../../shared/stripeDiagnoza.ts';

/**
 * Diagnoza Stripe în fila Diagnoză (ADR 0400 §E 14, felia 29.A↑f-3): webhook-ul primit în ultimele 24 h, refuzurile din
 * ultimele 24 h pe motiv, cheia de test sau live față de instanță. Pure, din documentul scris de webhook.
 */

const ACUM = Date.UTC(2026, 12 - 1, 8, 12, 0);
const ORA = 3_600_000;
const bun: DateDiagnoza = {
  instanta: 'test', proiect: 'cncvectorstudio-test', build: 'abc123def456', appCheck: 'recaptcha', rol: 'owner',
  nerezolvate: { ok: true, valoare: 0 }, marcaje: { ok: true, valoare: {} }, amprenta: { ok: true, valoare: null }, acum: ACUM,
};
const cu = (s: DiagnozaStripe | null, d: Partial<DateDiagnoza> = {}) => {
  const v = verificari({ ...bun, ...d, stripe: { ok: true, valoare: s } });
  return (id: string) => v.find((x) => x.id === id);
};
const ev = (la: number, live = false) => ({ la, fel: 'invoice.paid', rezultat: 'scris', live });

test('fără documentul stripe citit (rolul fără drept, o sondă nefăcută): nicio verificare Stripe', () => {
  assert.equal(verificari(bun).some((v) => v.id.startsWith('stripe:')), false);
});

test('webhook-ul: un eveniment în ultimele 24 h e bine; mai vechi, atenție; niciunul încă, informație', () => {
  assert.equal(cu({ ultimul: ev(ACUM - 23 * ORA), refuzuri: {} })('stripe:webhook')?.stare, 'bine');
  const vechi = cu({ ultimul: ev(ACUM - 25 * ORA), refuzuri: {} })('stripe:webhook');
  assert.equal(vechi?.stare, 'atentie');
  assert.deepEqual(vechi?.masura, { cheie: 'admin.diag.stripe.webhook.vechi', param: { ore: 25 } });
  assert.equal(cu(null)('stripe:webhook')?.stare, 'info');
  assert.equal(cu({ ultimul: null, refuzuri: {} })('stripe:webhook')?.masura.cheie, 'admin.diag.stripe.webhook.niciunul');
});

test('refuzurile: unul în ultimele 24 h dă atenție, cu motivele în ordinea lor; unul mai vechi nu contează', () => {
  const r = cu({ ultimul: ev(ACUM), refuzuri: { 'produs-necunoscut': ACUM - ORA, semnatura: ACUM - 2 * ORA, 'fara-cont': ACUM - 30 * ORA } })('stripe:refuzuri');
  assert.equal(r?.stare, 'atentie');
  assert.deepEqual(r?.masura, { cheie: 'admin.diag.stripe.refuzuri.cate', param: { n: 2, motive: 'semnatura, produs-necunoscut' } });
  const bine = cu({ ultimul: ev(ACUM), refuzuri: { semnatura: ACUM - 25 * ORA } })('stripe:refuzuri');
  assert.equal(bine?.stare, 'bine');
  assert.equal(cu(null)('stripe:refuzuri')?.stare, 'bine');
  // Neconfigurat: secretul webhook-ului lipsește; e eșec, nu doar atenție.
  assert.equal(cu({ ultimul: null, refuzuri: { neconfigurat: ACUM - ORA } })('stripe:refuzuri')?.stare, 'esec');
});

test('cheia: modul ultimului eveniment față de instanță; live pe test, sau test pe live, e eșec', () => {
  assert.equal(cu({ ultimul: ev(ACUM, false), refuzuri: {} })('stripe:cheie')?.stare, 'bine');
  assert.equal(cu({ ultimul: ev(ACUM, true), refuzuri: {} })('stripe:cheie')?.stare, 'esec');
  assert.equal(cu({ ultimul: ev(ACUM, true), refuzuri: {} }, { instanta: 'live', proiect: 'cncvectorstudio' })('stripe:cheie')?.stare, 'bine');
  assert.equal(cu({ ultimul: ev(ACUM, false), refuzuri: {} }, { instanta: 'live', proiect: 'cncvectorstudio' })('stripe:cheie')?.stare, 'esec');
  assert.equal(cu({ ultimul: ev(ACUM, false), refuzuri: {} }, { instanta: 'local', proiect: 'demo-cncvs2' })('stripe:cheie')?.stare, 'bine');
  assert.equal(cu(null)('stripe:cheie')?.stare, 'info');
});

test('documentul necitit: o singură verificare, eșec, cu motivul', () => {
  const v = verificari({ ...bun, stripe: { ok: false, motiv: 'permission-denied' } }).filter((x) => x.id.startsWith('stripe:'));
  assert.deepEqual(v.map((x) => [x.id, x.stare]), [['stripe:webhook', 'esec']]);
});
