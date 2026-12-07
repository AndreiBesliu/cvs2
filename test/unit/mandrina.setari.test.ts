/**
 * Mandrina și motorul mașinii (ADR 0392 §1, §4, felia 21.A↑b-3): ale mașinii, nu ale proiectului, ținute în browser
 * (`cncvs2.mandrina`), ca banca de burghie. Valorile de pornire (cilindru Ø32 × 20, motorul Ø80, marja 1) sunt doar de început;
 * conul e la alegere. Orice text stricat sau o valoare în afara marginilor dau valorile de pornire; mașina judecății
 * (`MasinaSim`) iese din ele fără nimic pierdut.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { citesteMandrina, CHEIE_MANDRINA, textMandrina } from '../../src/app/setariMandrina.ts';
import {
  eMandrinaImplicita, MANDRINA_IMPLICITA, MARGINI_MANDRINA, masinaColiziune, mandrinaDinDate, problemeMandrina, type SetariMandrina,
} from '../../src/model/mandrina.ts';
import type { MasinaSim } from '../../src/sim/coliziune.ts';

const CON: SetariMandrina = { ...MANDRINA_IMPLICITA, fel: 'con', jos: 12, sus: 32 };

test('valorile de pornire: cilindru Ø32 × 20, conul Ø22 jos și Ø32 sus, motorul Ø80, marja 1; cheia `cncvs2.mandrina`', () => {
  assert.deepEqual(MANDRINA_IMPLICITA, { fel: 'cilindru', diametru: 32, jos: 22, sus: 32, inaltime: 20, motor: 80, marja: 1 });
  assert.equal(CHEIE_MANDRINA, 'cncvs2.mandrina');
  assert.deepEqual(problemeMandrina(MANDRINA_IMPLICITA), []);
  assert.ok(eMandrinaImplicita(MANDRINA_IMPLICITA));
  assert.ok(!eMandrinaImplicita(CON));
  // Doar felul schimbat (conul cu diametrele de pornire) nu e implicit: „Înapoi la implicit” rămâne activ.
  assert.ok(!eMandrinaImplicita({ ...MANDRINA_IMPLICITA, fel: 'con' }));
});

test('marginile: diametrele 1–300, înălțimea 1–200, motorul 1–500, marja 0–10; fiecare problemă pe câmpul ei', () => {
  assert.deepEqual(MARGINI_MANDRINA, { diametru: [1, 300], inaltime: [1, 200], motor: [1, 500], marja: [0, 10] });
  const pe = (x: Partial<SetariMandrina>): string[] => problemeMandrina({ ...MANDRINA_IMPLICITA, ...x });
  assert.deepEqual(pe({ diametru: 1, inaltime: 1, motor: 1, marja: 0 }), []);
  assert.deepEqual(pe({ diametru: 300, jos: 300, sus: 300, inaltime: 200, motor: 500, marja: 10 }), []);
  assert.deepEqual(pe({ diametru: 0.5 }), ['diametru']);
  assert.deepEqual(pe({ diametru: 300.5 }), ['diametru']);
  assert.deepEqual(pe({ jos: 0 }), ['jos']);
  assert.deepEqual(pe({ sus: 301 }), ['sus']);
  assert.deepEqual(pe({ inaltime: 200.5 }), ['inaltime']);
  assert.deepEqual(pe({ motor: 0.9 }), ['motor']);
  assert.deepEqual(pe({ marja: -0.1 }), ['marja']);
  assert.deepEqual(pe({ marja: 10.1 }), ['marja']);
  assert.deepEqual(pe({ motor: Number.NaN, marja: Number.POSITIVE_INFINITY }), ['motor', 'marja']);
  // Conul poate fi mai lat jos decât sus (piulița cu guler): nicio problemă.
  assert.deepEqual(pe({ fel: 'con', jos: 32, sus: 12 }), []);
});

test('din date: forma bună, în margini, trece; altceva dă null', () => {
  assert.deepEqual(mandrinaDinDate({ ...CON, v: 1 }), CON);
  for (const x of [null, 1, 'x', [], {}, { ...CON, fel: 'sfera' }, { ...CON, motor: '80' }, { ...CON, marja: 11 }, { ...CON, jos: undefined }]) {
    assert.equal(mandrinaDinDate(x), null, JSON.stringify(x));
  }
});

test('ținute în browser: dus-întors exact, cu versiunea în text; un text stricat dă valorile de pornire', () => {
  assert.deepEqual(citesteMandrina(null), MANDRINA_IMPLICITA);
  const text = textMandrina(CON);
  assert.equal((JSON.parse(text) as { v: number }).v, 1);
  assert.deepEqual(citesteMandrina(text), CON);
  for (const t of ['nu e JSON', '[1]', 'null', '{}', JSON.stringify({ ...CON, inaltime: 0 })]) {
    assert.deepEqual(citesteMandrina(t), MANDRINA_IMPLICITA, t);
  }
});

test('mașina judecății: cilindrul cu diametrul lui, conul cu diametrele lui; motorul și marja la fel', () => {
  const cil: MasinaSim = masinaColiziune(MANDRINA_IMPLICITA);
  assert.deepEqual(cil, { mandrina: { fel: 'cilindru', diametru: 32, inaltime: 20 }, motor: 80, marja: 1 });
  const con: MasinaSim = masinaColiziune(CON);
  assert.deepEqual(con, { mandrina: { fel: 'con', jos: 12, sus: 32, inaltime: 20 }, motor: 80, marja: 1 });
});
