/**
 * Șanțul lat exact cât freza (ADR 0153 §5; recenziile lui 3.Bt-13, felia 3.Bt-14): o coroană de 6,000 mm cu Ø6 dă la R o regiune
 * de grosime zero, pe care offsetul o refuză; refuzul spune acum șanțul și ce e de făcut, pe inele și pe liniile paralele.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { E, F, PLONJARE, refuzul } from './ajutor-canale.ts';
import type { Caz, Varfuri } from './ajutor-buzunar-legare.ts';

test('inelul lat exact cât freza (R20 / R14 cu Ø6, R20 / R17 cu Ø3): refuzul spune șanțul și ce e de făcut, pe inele și pe linii', () => {
  // Recenziile lui 3.Bt-13: refuzul era al offsetului („inelul la 3.000 mm … se atinge singur (și la a doua încercare)”).
  const A = { tip: 'A', bulge: 1 };
  const cerc = (r: number): Varfuri => [[25 + r, 25, A], [25 - r, 25, A]];
  for (const [re, ri, d] of [[20, 14, 6], [20, 17, 3]] as const) {
    const c: Caz = { nume: `inel ${re} / ${ri}`, varfuri: cerc(re), insule: [], cercuri: [[25, 25, ri]], e: E, f: F, foaie: [300, 300], elice: 3 };
    for (const o of [{ diametru: d }, { diametru: d, paralel: 0 }]) {
      const m = refuzul(c, PLONJARE, o);
      assert.match(m, new RegExp(`lat exact cât freza \\(Ø${d}\\)`), m);
      assert.match(m, /lărgește-l în desen/, m);
      assert.match(m, /freză mai mică/, m);
      assert.doesNotMatch(m, /se atinge singur/, m);
    }
  }
});
