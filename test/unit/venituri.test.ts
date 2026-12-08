import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CATALOG_PORNIRE, type Abonament, type StareStripe } from '../../shared/abonamente.ts';
import { sumeVenituri } from '../../shared/venituri.ts';

/**
 * Sumele filei Venituri (ADR 0400 §E 13, felia 29.A↑f-1), pe hârtie, pe catalogul de pornire (Hobby 9,99 / 99,99, Pro 19,99 /
 * 199, Atelier 49,99 / 499, în cenți): MRR doar din abonamentele active (și cele anulate la capăt, plătite până atunci), cu
 * anualul împărțit la 12; ARPU = MRR / plătitori; proba, plata eșuată și cele încheiate, numărate, dar în afara MRR-ului;
 * un nivel din afara catalogului, numărat separat, fără preț.
 */

const ab = (nivel: string, perioada: 'luna' | 'an', stare: StareStripe, anulatLaCapat = false): Abonament => ({
  nivel, perioada, stare, perioadaDe: 0, perioadaPana: 1, anulatLaCapat,
});

test('fără abonamente: totul zero, fără împărțire la zero', () => {
  const s = sumeVenituri([], CATALOG_PORNIRE);
  assert.deepEqual([s.mrr, s.arpu, s.platitori, s.inProba, s.esuate, s.incheiate, s.necunoscute, s.anulateLaCapat], [0, 0, 0, 0, 0, 0, 0, 0]);
  assert.deepEqual(Object.keys(s.peNivel), ['hobby', 'pro', 'atelier']);
  assert.deepEqual(s.peNivel['pro'], { activi: 0, inProba: 0, esuate: 0, anulateLaCapat: 0, lunar: 0, anual: 0, mrr: 0 });
});

test('MRR și ARPU pe hârtie: lunarul întreg, anualul / 12, rotunjite o singură dată, la capăt', () => {
  const s = sumeVenituri([
    ab('hobby', 'luna', 'active'), //   999
    ab('pro', 'an', 'active'), //       19900 / 12 = 1658,33…
    ab('pro', 'an', 'active', true), // anulat la capăt: plătit până atunci, tot în MRR
    ab('atelier', 'luna', 'active'), // 4999
  ], CATALOG_PORNIRE);
  // 999 + 19900 / 12 × 2 + 4999 = 5998 + 3316,67 = 9314,67 → 9315
  assert.equal(s.mrr, 9315);
  assert.equal(s.platitori, 4);
  // 9314,67 / 4 = 2328,67 → 2329
  assert.equal(s.arpu, 2329);
  assert.equal(s.anulateLaCapat, 1);
  assert.deepEqual(s.peNivel['pro'], { activi: 2, inProba: 0, esuate: 0, anulateLaCapat: 1, lunar: 0, anual: 2, mrr: 3317 });
  assert.deepEqual(s.peNivel['hobby'], { activi: 1, inProba: 0, esuate: 0, anulateLaCapat: 0, lunar: 1, anual: 0, mrr: 999 });
});

test('ARPU din MRR-ul exact, nu din cel rotunjit (o singură rotunjire)', () => {
  // Două Hobby anuale: 9999 × 2 / 12 = 1666,5 → MRR 1667; ARPU 833,25 → 833 (din 1667 / 2 ar ieși 834).
  const s = sumeVenituri([ab('hobby', 'an', 'active'), ab('hobby', 'an', 'active')], CATALOG_PORNIRE);
  assert.deepEqual([s.mrr, s.arpu], [1667, 833]);
});

test('proba, plata eșuată și cele încheiate: numărate, dar fără bani în MRR', () => {
  const s = sumeVenituri([
    ab('hobby', 'luna', 'trialing'),
    ab('hobby', 'luna', 'past_due'),
    ab('pro', 'an', 'unpaid'),
    ab('pro', 'luna', 'canceled'),
    ab('pro', 'luna', 'incomplete'),
    ab('pro', 'luna', 'incomplete_expired'),
    ab('pro', 'luna', 'paused'),
    ab('pro', 'luna', 'altceva'),
  ], CATALOG_PORNIRE);
  assert.deepEqual([s.mrr, s.arpu, s.platitori], [0, 0, 0]);
  assert.equal(s.inProba, 1);
  // Plata eșuată: cu grația (past_due) și fără (unpaid).
  assert.equal(s.esuate, 2);
  assert.equal(s.incheiate, 5);
  assert.deepEqual(s.peNivel['hobby'], { activi: 0, inProba: 1, esuate: 1, anulateLaCapat: 0, lunar: 0, anual: 0, mrr: 0 });
  assert.deepEqual(s.peNivel['pro'], { activi: 0, inProba: 0, esuate: 1, anulateLaCapat: 0, lunar: 0, anual: 0, mrr: 0 });
});

test('un nivel din afara catalogului (scos, sau fără catalog): numărat separat, fără preț și fără rând de nivel', () => {
  const s = sumeVenituri([ab('vechi', 'luna', 'active'), ab('hobby', 'luna', 'active')], CATALOG_PORNIRE);
  assert.equal(s.necunoscute, 1);
  assert.deepEqual([s.mrr, s.platitori, s.arpu], [999, 1, 999]);
  assert.equal(s.peNivel['vechi'], undefined);
  const fara = sumeVenituri([ab('hobby', 'luna', 'active')], null);
  assert.deepEqual([fara.mrr, fara.platitori, fara.necunoscute], [0, 0, 1]);
  assert.deepEqual(Object.keys(fara.peNivel), []);
});

test('ordinea abonamentelor nu schimbă sumele', () => {
  const lista = [ab('hobby', 'an', 'active'), ab('pro', 'luna', 'active'), ab('atelier', 'an', 'past_due'), ab('pro', 'an', 'active')];
  assert.deepEqual(sumeVenituri(lista, CATALOG_PORNIRE), sumeVenituri([...lista].reverse(), CATALOG_PORNIRE));
});
