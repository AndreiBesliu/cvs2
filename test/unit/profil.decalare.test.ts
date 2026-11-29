/**
 * Roundover cu decalare (ADR 0306 §5, cu precizarea din 29.11; felia 16.B↑a, documentul v33): pe un profil pe o parte cu freza
 * profilată, câmpul `decalare` (mm, cu semn) mută drumul frezei față de cel al marginii profilate (16.A↑f-4): centrul stă la
 * r(0) + decalare de desen, spre deșeu. Pe hârtie, secțiunea marginii: la distanța ρ de centrul frezei, adâncimea e d − h(ρ),
 * dar nu sub fața plăcii.
 *
 * - spre piesă (negativ): fundul plat al siluetei lasă pe piesă un umăr plat, lat cât decalarea, la adâncimea d;
 * - spre deșeu (pozitiv): arcul taie desenul la înălțimea h(r(0) + decalare) peste fund, iar muchia de sus se retrage mai puțin;
 * - limitele: spre piesă mai puțin de r(0) (centrul rămâne de partea deșeului), spre deșeu mai puțin de r(d) − r(0), retragerea
 *   muchiei la adâncimea d (altfel freza rămâne toată în deșeu; la înălțimea plină a profilului, R − r(0));
 * - doar pe o parte și doar cu freza profilată; în rest, refuzul cu motiv; fără câmp, programul de azi.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { incarca } from '../../src/model/incarcare.ts';
import { programDinDocument, REGIM_IMPLICIT } from '../../src/cam/job.ts';
import { fundProfil, retragereMuchie } from '../../src/model/profilMargine.ts';
import { campNou, compacteaza, valoare } from '../../src/sim/camp.ts';
import { ruleaza } from '../../src/sim/nucleu.ts';
import { pregatesteProgram } from '../../src/sim/program.ts';
import { VERSIUNE_SCHEMA, type Document } from '../../src/model/document.ts';
import type { Program } from '../../src/ir/ir.ts';

type Liber = Record<string, unknown>;
type Pct = readonly [number, number];
const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const scula = (numar: number, diametru: number, forma?: Liber): Liber => ({ numar, nume: `freza ${numar}`, diametru, ...(forma ? { forma } : {}) });
const op = (v: Liber): Liber => ({
  id: 'o', tip: 'profil', noduri: ['e'], scula: scula(1, 8), latura: 'exterior', sens: 'urcare', adancime: 1, pas: 3,
  urechi: null, rampa: null, intrari: null, colturi: null, ...v,
});
function doc(operatii: readonly Liber[], forma: Liber = { tip: 'dreptunghi', latime: 60, inaltime: 40, razaColt: 0 }): Liber {
  return {
    schema: VERSIUNE_SCHEMA, rev: 0,
    piese: [{
      id: 'p',
      radacina: { tip: 'grup', id: 'g', matrice: { ...I }, copii: [{ tip: 'element', id: 'e', forma, matrice: { ...I, e: 20, f: 20 } }] },
      operatii: [...operatii],
    }],
    foi: [{ id: 'f1', stoc: { latime: 100, inaltime: 80, grosime: 18 }, instante: [{ id: 'i', piesa: 'p', x: 0, y: 0, rotire: 0 }] }],
  };
}
const deschis = (d: Liber): Document => {
  const r = incarca(d);
  if (!r.ok) assert.fail(r.motiv);
  return r.doc;
};
function program(d: Liber): Program {
  const r = programDinDocument(deschis(d), REGIM_IMPLICIT);
  if (!r.ok) assert.fail(r.motiv);
  return r.program;
}
const motiv = (d: Liber): string => {
  const r = programDinDocument(deschis(d), REGIM_IMPLICIT);
  return r.ok ? '' : r.motiv;
};

/** Pe Ø8 (R = 4): rotunjirea cu fundul plat până la 1,5 (aceeași ca în proba marginii profilate). */
const RUND: readonly Pct[] = [[0, 0], [1.5, 0], [2.2, 0.3], [3, 0.9], [3.6, 1.8], [4, 3]];
const P = (puncte: readonly Pct[]): Liber => ({ tip: 'profil', puncte: puncte.map(([r, h]) => [r, h]) });

/** h(x) pe hârtie: interpolarea liniară a siluetei, la distanța x de axă (x ≤ R). */
function h(puncte: readonly Pct[], x: number): number {
  for (let k = 0; k + 1 < puncte.length; k++) {
    const [r0, h0] = puncte[k]!, [r1, h1] = puncte[k + 1]!;
    if (x <= r1) return h0 + ((h1 - h0) * (x - r0)) / (r1 - r0);
  }
  return puncte[puncte.length - 1]![1];
}

test('documentul: `decalare` e a operației, un număr; versiunea curentă o ține, iar un număr care nu e număr se refuză la ușă', () => {
  const d = deschis(doc([op({ scula: scula(1, 8, P(RUND)), adancime: 2, decalare: -0.5 })]));
  assert.equal(d.piese[0]!.operatii[0]!.decalare, -0.5);
  assert.equal(incarca(doc([op({ decalare: 'unu' })])).ok, false);
  assert.equal(incarca(doc([op({ decalare: Number.NaN })])).ok, false);
});

test('drumul: al frezei plate de diametru 2·(r(0) + decalare), mișcare cu mișcare, spre piesă și spre deșeu, pe exterior și interior', () => {
  const r0 = fundProfil(RUND);
  for (const decalare of [-1.4, -0.5, 0.75, 2]) {
    for (const latura of ['exterior', 'interior']) {
      const plata = program(doc([op({ scula: scula(1, 2 * (r0 + decalare)), latura, adancime: 2, pas: 1 })]));
      const p = program(doc([op({ scula: scula(1, 8, P(RUND)), latura, adancime: 2, pas: 1, decalare })]));
      assert.deepEqual(p.miscari, plata.miscari, `decalare ${decalare}, ${latura}`);
    }
  }
  // Decalarea 0 e drumul de azi, octet cu octet.
  assert.deepEqual(program(doc([op({ scula: scula(1, 8, P(RUND)), adancime: 2, decalare: 0 })])).miscari,
    program(doc([op({ scula: scula(1, 8, P(RUND)), adancime: 2 })])).miscari);
});

/** Secțiunea marginii simulate la x = 50, sub latura de jos a dreptunghiului (y = 20; piesa e deasupra): z și y pe fiecare celulă. */
function sectiune(adancime: number, decalare: number): ReadonlyArray<readonly [number, number]> {
  const p = program(doc([op({ scula: scula(1, 8, P(RUND)), adancime, pas: 1, decalare })]));
  const s = pregatesteProgram(p, 0);
  if (!s.ok) assert.fail(s.motiv);
  const celula = 0.01, y0 = 10;
  const F = campNou({ x0: 49.5, y0, latime: 1, inaltime: 16, celula, sus: 0 });
  ruleaza(F, s.scula, s.mutari);
  compacteaza(F);
  const rez: Array<readonly [number, number]> = [];
  for (let j = 0; j < 1600; j++) rez.push([y0 + (j + 0.5) * celula, valoare(F, 50, j)]);
  return rez;
}

test('pe hârtie: secțiunea simulată, celulă cu celulă; spre piesă umărul plat la adâncimea d, spre deșeu arcul taie desenul mai sus', () => {
  const r0 = fundProfil(RUND);
  const cazuri: ReadonlyArray<readonly [string, number, number]> = [
    ['spre piesă 0,8, la 2', 2, -0.8],
    ['spre piesă aproape cât fundul plat (1,4 din 1,5), la 3', 3, -1.4],
    ['spre deșeu 0,6, la 2', 2, 0.6],
  ];
  for (const [nume, d, decalare] of cazuri) {
    const yc = 20 - (r0 + decalare);
    let muchie = -Infinity;
    const umar: number[] = [];
    for (const [y, z] of sectiune(d, decalare)) {
      const rho = Math.abs(y - yc);
      const hartie = rho <= 4 ? Math.min(0, -d + h(RUND, rho)) : 0;
      assert.ok(Math.abs(z - hartie) <= 1e-5, `${nume}: la y = ${y.toFixed(3)} (ρ = ${rho.toFixed(3)}), z = ${z}, pe hârtie ${hartie}`);
      if (y > 20 && z < -1e-9) muchie = Math.max(muchie, y);
      // În piesă, între desen și decalare: umărul (doar spre piesă).
      if (decalare < 0 && y > 20.01 && y < 20 - decalare - 0.01) umar.push(z);
    }
    if (decalare < 0) {
      // Umărul: plat, la adâncimea d, pe toată lățimea decalării.
      assert.ok(umar.length >= Math.floor(-decalare * 100) - 3, `${nume}: umărul are ${umar.length} celule`);
      for (const z of umar) assert.ok(Math.abs(z + d) <= 1e-5, `${nume}: umărul la z = ${z}, nu la −${d}`);
    }
    // Muchia de sus: retrasă cu r(d) − r(0) − decalare în piesă (cu o celulă pe margine).
    const asteptat = retragereMuchie(RUND, d) - decalare;
    assert.ok(Math.abs(muchie - 20 - asteptat) <= 0.011, `${nume}: muchia la ${(muchie - 20).toFixed(3)} în piesă, pe hârtie ${asteptat.toFixed(3)}`);
  }
  // Spre deșeu, la desen, arcul e la înălțimea h(r(0) + decalare) peste fund: 0,6 → h(2,1) = 0,3 · 0,6 / 0,7 ≈ 0,2571.
  const laDesen = sectiune(2, 0.6).find(([y]) => Math.abs(y - 20.005) < 1e-9)![1];
  assert.ok(Math.abs(laDesen - (-2 + h(RUND, 1.5 + 0.6 + 0.005))) <= 1e-5, `la desen z = ${laDesen}`);
});

test('refuzurile: spre piesă peste fundul plat, spre deșeu cât să rateze piesa, pe linie, cu altă freză decât profilată; motivul numește freza', () => {
  const cazuri: ReadonlyArray<readonly [string, Liber, RegExp]> = [
    ['spre piesă cât r(0)', op({ scula: scula(1, 8, P(RUND)), adancime: 2, decalare: -1.5 }), /decalarea spre piesă rămâne sub fundul plat al siluetei, 1\.5 mm/],
    ['spre piesă peste r(0)', op({ scula: scula(1, 8, P(RUND)), adancime: 2, decalare: -1.6 }), /decalarea spre piesă rămâne sub fundul plat al siluetei, 1\.5 mm \(e 1\.6 mm\)/],
    // La 2 mm, freza ajunge la r(2) = 3,6 + 0,4 · 0,2 / 1,2 = 3,6667 de axă: spre deșeu, decalarea rămâne sub 3,6667 − 1,5 = 2,1667.
    ['spre deșeu, la 2 mm, peste r(2) − r(0)', op({ scula: scula(1, 8, P(RUND)), adancime: 2, decalare: 2.17 }), /spre deșeu, la adâncimea 2 mm, decalarea rămâne sub 2\.167 mm \(e 2\.17 mm\)/],
    ['spre deșeu, la înălțimea plină, cât R − r(0)', op({ scula: scula(1, 8, P(RUND)), adancime: 3, decalare: 2.5 }), /spre deșeu, la adâncimea 3 mm, decalarea rămâne sub 2\.5 mm/],
    ['pe linie', op({ scula: scula(1, 8, P(RUND)), latura: 'pe-linie', adancime: 2, decalare: 0.5 }), /decalarea e doar a marginii profilate/],
    ['cu freza plată', op({ scula: scula(1, 6), adancime: 2, decalare: 0.5 }), /decalarea e doar a marginii profilate/],
    ['cu bila', op({ scula: scula(1, 6, { tip: 'bila' }), adancime: 4, decalare: 0.5 }), /decalarea e doar a marginii profilate/],
    ['în buzunar', op({ tip: 'buzunar', latura: 'interior', pasLateral: 2, scula: scula(1, 6), adancime: 2, decalare: 0.5 }), /decalarea e doar a marginii profilate/],
  ];
  for (const [nume, o, re] of cazuri) assert.match(motiv(doc([o])), re, nume);
  assert.match(motiv(doc([op({ scula: scula(1, 8, P(RUND)), adancime: 2, decalare: -1.6 })])), /freza profilată \(T1\)/);
  // Chiar sub limite, primite: spre piesă chiar sub fundul plat, spre deșeu chiar sub r(d) − r(0).
  assert.equal(motiv(doc([op({ scula: scula(1, 8, P(RUND)), adancime: 2, decalare: -1.49 })])), '');
  assert.equal(motiv(doc([op({ scula: scula(1, 8, P(RUND)), adancime: 2, decalare: 2.16 })])), '');
  assert.equal(motiv(doc([op({ scula: scula(1, 8, P(RUND)), adancime: 3, decalare: 2.49 })])), '');
});
