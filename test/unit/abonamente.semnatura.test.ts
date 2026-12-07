import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { TOLERANTA_SEMNATURA_S, verificaSemnatura } from '../../functions/src/abonamente/semnatura.ts';

/**
 * Semnătura webhook-ului Stripe (ADR 0400 §B 5, felia 29.A↑c): antetul `Stripe-Signature` (`t=…,v1=…`), HMAC-SHA256 cu
 * secretul endpoint-ului peste `<t>.<corpul brut>`, cel puțin un `v1` bun, timpul în toleranță; `v0` și alte scheme se
 * ignoră. Valoarea de referință e calculată separat, în Python (`hmac.new(b'whsec_proba123', b'1798765432.{"id":"evt_1"}',
 * hashlib.sha256)`), nu cu funcția probată.
 */

const SECRET = 'whsec_proba123';
const CORP = '{"id":"evt_1"}';
const T = 1798765432;
const REF = 'e9188fdfd1b75bc4dbc18a853bcbd2521c56f997b924c49acde85763491a3efe';
const acum = T * 1000 + 10_000;

test('semnătura de referință (calculată în Python) trece; corpul ca Buffer, la fel', () => {
  assert.deepEqual(verificaSemnatura(CORP, `t=${T},v1=${REF}`, SECRET, acum), { ok: true });
  assert.deepEqual(verificaSemnatura(Buffer.from(CORP), `t=${T},v1=${REF}`, SECRET, acum), { ok: true });
});

test('un v1 bun printre altele trece; v0 singur și alte scheme nu', () => {
  assert.equal(verificaSemnatura(CORP, `t=${T},v1=${'0'.repeat(64)},v1=${REF}`, SECRET, acum).ok, true);
  assert.deepEqual(verificaSemnatura(CORP, `t=${T},v0=${REF}`, SECRET, acum), { ok: false, motiv: 'fara-semnatura' });
  assert.deepEqual(verificaSemnatura(CORP, `t=${T},v2=${REF}`, SECRET, acum), { ok: false, motiv: 'fara-semnatura' });
});

test('corpul schimbat, alt secret, semnătura stricată: refuz', () => {
  assert.deepEqual(verificaSemnatura(`${CORP} `, `t=${T},v1=${REF}`, SECRET, acum), { ok: false, motiv: 'semnatura' });
  assert.deepEqual(verificaSemnatura(CORP, `t=${T},v1=${REF}`, 'whsec_alta', acum), { ok: false, motiv: 'semnatura' });
  assert.deepEqual(verificaSemnatura(CORP, `t=${T},v1=${REF.slice(0, 63)}`, SECRET, acum), { ok: false, motiv: 'semnatura' });
  assert.deepEqual(verificaSemnatura(CORP, `t=${T},v1=zz${REF.slice(2)}`, SECRET, acum), { ok: false, motiv: 'semnatura' });
});

test('timpul semnăturii: în toleranță (5 minute) în ambele sensuri, în afara ei refuz', () => {
  assert.equal(TOLERANTA_SEMNATURA_S, 300);
  assert.equal(verificaSemnatura(CORP, `t=${T},v1=${REF}`, SECRET, (T + 300) * 1000).ok, true);
  assert.deepEqual(verificaSemnatura(CORP, `t=${T},v1=${REF}`, SECRET, (T + 301) * 1000), { ok: false, motiv: 'timp' });
  assert.equal(verificaSemnatura(CORP, `t=${T},v1=${REF}`, SECRET, (T - 300) * 1000).ok, true);
  assert.deepEqual(verificaSemnatura(CORP, `t=${T},v1=${REF}`, SECRET, (T - 301) * 1000), { ok: false, motiv: 'timp' });
});

test('antetul lipsă sau stricat: refuz, fără excepție', () => {
  assert.deepEqual(verificaSemnatura(CORP, undefined, SECRET, acum), { ok: false, motiv: 'antet' });
  assert.deepEqual(verificaSemnatura(CORP, '', SECRET, acum), { ok: false, motiv: 'antet' });
  assert.deepEqual(verificaSemnatura(CORP, `v1=${REF}`, SECRET, acum), { ok: false, motiv: 'antet' });
  assert.deepEqual(verificaSemnatura(CORP, `t=abc,v1=${REF}`, SECRET, acum), { ok: false, motiv: 'antet' });
  assert.deepEqual(verificaSemnatura(CORP, `t=${T}.5,v1=${REF}`, SECRET, acum), { ok: false, motiv: 'antet' });
  assert.deepEqual(verificaSemnatura(CORP, `t=${T},v1=${REF}`, '', acum), { ok: false, motiv: 'secret' });
});

test('un corp oarecare, semnat cu aceeași rețetă, trece (fără să copieze implementarea)', () => {
  const corp = JSON.stringify({ id: 'evt_2', type: 'invoice.paid', data: { object: { subscription: 'sub_1' } } });
  const v1 = createHmac('sha256', SECRET).update(`${T}.${corp}`, 'utf8').digest('hex');
  assert.equal(verificaSemnatura(corp, `t=${T},v1=${v1}`, SECRET, acum).ok, true);
  assert.equal(verificaSemnatura(corp, `t=${T + 1},v1=${v1}`, SECRET, acum).ok, false, 'timpul face parte din ce se semnează');
});
