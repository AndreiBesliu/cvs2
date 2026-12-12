import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CAPABILITATI } from '../../shared/capabilitati.ts';
import { contDin, planAfisat } from '../../src/admin/utilizatori/date.ts';
import { dreptScurt, numarPePlan, pePlan, stareAbonament } from '../../src/admin/utilizatori/vedere.ts';

/**
 * Fila Utilizatori cu abonamentele (ADR 0400 §G 22, felia 29.A↑f-5), partea pură: abonamentul ținut de webhook în
 * `conturi/{uid}.abonament`, starea lui pe rând (ca în sumele veniturilor: activ, anulat la capăt, în probă, plata eșuată,
 * încheiat), planul „Abonament” cât dreptul calculat de server îl dă și nu s-a terminat, cu ordinea serverului: personal,
 * dezactivat, abonament, apoi planul ținut.
 */

const ts = (iso: string) => ({ toDate: () => new Date(iso) });
const ZI = 86_400_000;
const ACUM = Date.parse('2026-12-12T10:00:00.000Z');
const PANA = ACUM + 20 * ZI;
const abonament = (d: Record<string, unknown> = {}) => ({
  nivel: 'pro', perioada: 'luna', stare: 'active', perioadaDe: ACUM - 10 * ZI, perioadaPana: PANA, anulatLaCapat: false, ...d,
});
const dreptAb = (pana = PANA + ZI, nivel = 'pro') => ({ plan: 'abonament', capabilitati: [...CAPABILITATI], pana, calculatLa: ACUM - ZI, zileOffline: 7, nivel });
const dreptPers = { plan: 'personal', capabilitati: [...CAPABILITATI], pana: null, calculatLa: ACUM, zileOffline: 7 };

test('abonamentul citit: nivelul, perioada, starea, capetele perioadei (în ms), anularea la capăt; stricat sau lipsă: null', () => {
  const c = contDin('ana', { plan: 'gratuit', abonament: abonament(), drept: dreptAb() });
  assert.deepEqual(c.abonament, { nivel: 'pro', perioada: 'luna', stare: 'active', perioadaDe: ACUM - 10 * ZI, perioadaPana: PANA, anulatLaCapat: false });
  assert.equal(contDin('x', {}).abonament, null);
  assert.equal(contDin('x', { abonament: { ...abonament(), nivel: 'PRO!' } }).abonament, null, 'un nivel care nu e un id');
  assert.equal(contDin('x', { abonament: { ...abonament(), perioadaPana: 'mâine' } }).abonament, null);
  assert.equal(contDin('x', { abonament: { ...abonament(), stare: 'nou' } }).abonament?.stare, 'altceva', 'o stare necunoscută nu ține');
});

test('starea pe rând, ca în sumele veniturilor: activ, anulat la capăt, în probă, plata eșuată (cu grația și după), încheiat', () => {
  const st = (d: Record<string, unknown>) => stareAbonament(contDin('a', { abonament: abonament(d) }).abonament!);
  assert.equal(st({}), 'activ');
  assert.equal(st({ anulatLaCapat: true }), 'anulat-la-capat');
  assert.equal(st({ stare: 'trialing' }), 'proba');
  assert.equal(st({ stare: 'past_due' }), 'esuat');
  assert.equal(st({ stare: 'unpaid' }), 'esuat');
  for (const stare of ['canceled', 'incomplete', 'incomplete_expired', 'paused', 'nou']) assert.equal(st({ stare }), 'incheiat', stare);
});

test('planul „Abonament”: cât dreptul serverului e abonament și nu s-a terminat; după capătul lui, planul ținut', () => {
  const ana = contDin('ana', { plan: 'gratuit', abonament: abonament(), drept: dreptAb() });
  assert.equal(planAfisat(ana, ACUM), 'abonament');
  assert.equal(planAfisat(ana, PANA + ZI - 1), 'abonament');
  assert.equal(planAfisat(ana, PANA + ZI), 'gratuit', 'la capătul dreptului, planul ținut (ca pe server)');
  const bob = contDin('bob', { plan: 'proba', probaPana: ts('2026-11-01T00:00:00Z'), abonament: abonament(), drept: dreptAb() });
  assert.equal(planAfisat(bob, ACUM), 'abonament', 'peste o probă trecută');
  assert.equal(planAfisat(bob, PANA + 2 * ZI), 'expirat');
  // Un abonament ținut, dar dreptul de la server nu e abonament (încheiat, nivel scos din catalog): planul ținut.
  assert.equal(planAfisat(contDin('c', { plan: 'gratuit', abonament: abonament({ stare: 'canceled' }), drept: { ...dreptPers, plan: 'gratuit' } }), ACUM), 'gratuit');
  // Dreptul fără abonament ținut (nicio citire nu-l poate face așa, dar pagina nu ghicește): tot dreptul serverului decide.
  assert.equal(planAfisat(contDin('d', { plan: 'gratuit', drept: dreptAb() }), ACUM), 'abonament');
});

test('ordinea serverului: personalul și dezactivatul peste abonament', () => {
  assert.equal(planAfisat(contDin('p', { plan: 'gratuit', abonament: abonament(), drept: dreptPers }), ACUM), 'personal');
  assert.equal(planAfisat(contDin('z', { plan: 'dezactivat', abonament: abonament(), drept: dreptAb() }), ACUM), 'dezactivat');
});

test('filtrul „Abonament”: numărul și conturile lui; dreptul pe scurt spune starea și capătul', () => {
  const conturi = [
    contDin('ana', { plan: 'gratuit', abonament: abonament(), drept: dreptAb() }),
    contDin('bob', { plan: 'gratuit', abonament: abonament({ stare: 'past_due' }), drept: dreptAb(ACUM + ZI) }),
    contDin('cora', { plan: 'gratuit' }),
  ];
  assert.equal(numarPePlan(conturi, ACUM).abonament, 2);
  assert.deepEqual(pePlan(conturi, 'abonament', ACUM).map((c) => c.uid), ['ana', 'bob']);
  assert.deepEqual(pePlan(conturi, 'gratuit', ACUM).map((c) => c.uid), ['cora']);
  assert.deepEqual(dreptScurt(conturi[0]!, ACUM), { fel: 'abonament', nivel: 'pro', stare: 'activ', pana: new Date(PANA + ZI) });
  assert.deepEqual(dreptScurt(conturi[1]!, ACUM), { fel: 'abonament', nivel: 'pro', stare: 'esuat', pana: new Date(ACUM + ZI) });
  // Nivelul e al dreptului (cel calculat de server), nu al abonamentului ținut.
  assert.equal((dreptScurt(contDin('e', { plan: 'gratuit', abonament: abonament(), drept: dreptAb(PANA, 'atelier') }), ACUM) as { nivel: string }).nivel, 'atelier');
  // Abonament în drept, fără abonament ținut: starea necunoscută.
  assert.deepEqual(dreptScurt(contDin('d', { plan: 'gratuit', drept: dreptAb() }), ACUM), { fel: 'abonament', nivel: 'pro', stare: null, pana: new Date(PANA + ZI) });
});
