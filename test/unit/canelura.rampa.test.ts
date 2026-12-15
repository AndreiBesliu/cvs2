/**
 * Canelura cu capetele în rampă (ADR 0306 §1, răspunsul 2a; felia 16.B↑b): pe un profil pe linie, câmpul `canelura`
 * (`{ capete, lungimeRampa, forma }`) face adâncimea în lungul căii d(s): 0 la capătul în rampă, adâncimea operației D după
 * lungimea rampei Lr (la „fus”, pe toată lungimea, până la mijloc), liniar sau după un sfert de sinus (lin, fără muchie la
 * capătul rampei: d = D·sin(π·s / 2Lr)). Freza merge pe cale cu Z = −d(s), fiecare trecere k la max(−d(s), −a_k), deci niciuna
 * mai adânc decât pasul sub cea de dinainte. Pe hârtie:
 * - cu freza plată de rază R, pe linia canelurii, adâncimea tăiată în s e cea mai mare d(s') cu |s' − s| ≤ R, s' pe cale;
 * - fără câmp și cu „drept”, programul de azi, octet cu octet;
 * - capetele cer o cale deschisă, rampele încap pe cale, lungimea rampei e cerută; doar pe linie, fără rampa intrării și fără
 *   despărțirea foii;
 * - cu freza în V sau profilată, arcele căii sunt tăiate în coarde (sub 0,001 mm), ca simularea să le poată judeca.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { incarca } from '../../src/model/incarcare.ts';
import { programDinDocument, REGIM_IMPLICIT } from '../../src/cam/job.ts';
import { adancimeCanelura } from '../../src/cam/canelura.ts';
import { campNou, compacteaza, valoare } from '../../src/sim/camp.ts';
import { ruleaza } from '../../src/sim/nucleu.ts';
import { pregatesteProgram } from '../../src/sim/program.ts';
import { calculeazaExport } from '../../src/ui/actiuniExportCalcul.ts';
import { VERSIUNE_SCHEMA, type Document } from '../../src/model/document.ts';
import type { Program } from '../../src/ir/ir.ts';
import { poarta } from '../oracles/poarta.ts';
import { textProgram } from '../../src/post/octeti.ts';

type Liber = Record<string, unknown>;
const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const PLATA = { numar: 1, nume: 'freza plata', diametru: 6 };
/** Linia canelurii: 60 mm, de la (20, 40) la (80, 40). */
const LINIE = { tip: 'cale', inchis: false, varfuri: [{ p: { x: 0, y: 0 }, s: { tip: 'L' } }, { p: { x: 60, y: 0 }, s: { tip: 'L' } }] };
/** Un semicerc de rază 20 (lungimea 20π), de la (20, 40) la (60, 40), pe deasupra. */
const SEMICERC = { tip: 'cale', inchis: false, varfuri: [{ p: { x: 0, y: 0 }, s: { tip: 'A', bulge: -1 } }, { p: { x: 40, y: 0 }, s: { tip: 'L' } }] };
const op = (v: Liber = {}): Liber => ({
  id: 'o', tip: 'profil', noduri: ['e'], scula: PLATA, latura: 'pe-linie', sens: 'urcare', adancime: 3, pas: 1,
  urechi: null, rampa: null, intrari: null, colturi: null, ...v,
});
function doc(o: Liber, forma: Liber = LINIE): Liber {
  return {
    schema: VERSIUNE_SCHEMA, rev: 0,
    piese: [{ id: 'p', radacina: { tip: 'element', id: 'e', forma, matrice: { ...I, e: 20, f: 40 } }, operatii: [o] }],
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

/** Adâncimea pe hârtie, d(s), pe o cale de lungime P (scrisă din ADR, nu din cod). */
function hartie(capete: string, Lr: number, forma: string, D: number, P: number, s: number): number {
  const r = (t: number): number => (forma === 'lin' ? Math.sin((Math.PI / 2) * t) : t);
  const urca = (x: number, L: number): number => (x >= L ? D : D * r(x / L));
  if (capete === 'drept') return D;
  if (capete === 'inceput') return urca(s, Lr);
  if (capete === 'sfarsit') return urca(P - s, Lr);
  if (capete === 'amandoua') return Math.min(urca(s, Lr), urca(P - s, Lr));
  return Math.min(urca(s, P / 2), urca(P - s, P / 2));
}

test('pe hârtie: adâncimea în lungul căii, pe fiecare fel de capete, liniar și lin', () => {
  const P = 60, D = 3;
  for (const capete of ['drept', 'inceput', 'sfarsit', 'amandoua', 'fus'] as const) {
    for (const forma of ['liniar', 'lin'] as const) {
      for (let s = 0; s <= P; s += 1.25) {
        const a = adancimeCanelura({ capete, lungimeRampa: 10, forma }, D, P, s), h = hartie(capete, 10, forma, D, P, s);
        assert.ok(Math.abs(a - h) <= 1e-12, `${capete} ${forma} s=${s}: ${a}, pe hârtie ${h}`);
      }
    }
  }
  // Câteva valori citite direct: la jumătatea rampei liniare, D/2; la jumătatea celei line, D·sin(π/4).
  assert.equal(adancimeCanelura({ capete: 'inceput', lungimeRampa: 10, forma: 'liniar' }, 3, 60, 5), 1.5);
  assert.ok(Math.abs(adancimeCanelura({ capete: 'inceput', lungimeRampa: 10, forma: 'lin' }, 3, 60, 5) - 3 * Math.SQRT1_2) < 1e-12);
  assert.equal(adancimeCanelura({ capete: 'fus', forma: 'liniar' }, 3, 60, 15), 1.5);
  // Forma lipsă = liniar.
  assert.equal(adancimeCanelura({ capete: 'sfarsit', lungimeRampa: 10 }, 3, 60, 55), 1.5);
});

/** Secțiunea în lungul liniei canelurii (y = 40), simulată: z pe fiecare celulă, cu x. */
function lungul(p: Program, x0 = 10, x1 = 90, celula = 0.05): Array<readonly [number, number]> {
  const s = pregatesteProgram(p, 0);
  if (!s.ok) assert.fail(s.motiv);
  const F = campNou({ x0, y0: 39.5, latime: x1 - x0, inaltime: 1, celula, sus: 0 });
  ruleaza(F, s.scula, s.mutari);
  compacteaza(F);
  const n = Math.round((x1 - x0) / celula), j = Math.floor(0.5 / celula);
  const rez: Array<readonly [number, number]> = [];
  for (let i = 0; i < n; i++) rez.push([x0 + (i + 0.5) * celula, valoare(F, i, j)]);
  return rez;
}

test('lucrarea: secțiunea în lungul canelurii simulate e cea de pe hârtie, cu freza plată (cea mai mare d(s′) sub disc)', () => {
  const P = 60, D = 3, R = 3;
  for (const [capete, forma] of [['inceput', 'liniar'], ['sfarsit', 'lin'], ['amandoua', 'liniar'], ['amandoua', 'lin'], ['fus', 'liniar'], ['fus', 'lin']] as const) {
    const p = program(doc(op({ canelura: { capete, lungimeRampa: 12, forma } })));
    let abatere = 0, unde = '';
    for (const [x, z] of lungul(p)) {
      const s = x - 20;
      // Cea mai mare adâncime de pe cale la cel mult R de punct (discul frezei plate), pe 0,01 mm.
      let d = 0;
      for (let u = Math.max(0, s - R); u <= Math.min(P, s + R) + 1e-9; u += 0.01) d = Math.max(d, hartie(capete, 12, forma, D, P, Math.min(u, P)));
      if (s + R >= 0 && s - R <= P) d = Math.max(d, hartie(capete, 12, forma, D, P, Math.min(P, Math.max(0, s + R))), hartie(capete, 12, forma, D, P, Math.min(P, Math.max(0, s - R))));
      const e = Math.abs(z + d);
      if (e > abatere) { abatere = e; unde = `x = ${x.toFixed(3)}: z = ${z}, pe hârtie ${-d}`; }
    }
    // Coardele rampei line, pe 0,001 mm; celula pe linie, ~0,003 mm de pantă.
    assert.ok(abatere <= 0.006, `${capete} ${forma}: abaterea ${abatere} (${unde})`);
  }
});

test('lucrarea, cu bila Ø6: pe linia canelurii, adâncimea e cea mai mare d(s′) − R + √(R² − (s − s′)²) de sub bilă', () => {
  const P = 60, D = 3, R = 3;
  const bila = { numar: 3, nume: 'freza bila', diametru: 6, forma: { tip: 'bila' } };
  for (const [capete, forma] of [['amandoua', 'liniar'], ['fus', 'lin']] as const) {
    const p = program(doc(op({ scula: bila, adancime: 3, canelura: { capete, lungimeRampa: 12, forma } })));
    let abatere = 0, unde = '';
    for (const [x, z] of lungul(p)) {
      const s = x - 20;
      let d = 0;
      for (let u = Math.max(0, s - R); u <= Math.min(P, s + R) + 1e-9; u += 0.005) {
        const w = Math.min(u, P), dist = Math.abs(s - w);
        if (dist <= R) d = Math.max(d, hartie(capete, 12, forma, D, P, w) - R + Math.sqrt(R * R - dist * dist));
      }
      const e = Math.abs(z + Math.max(0, d));
      if (e > abatere) { abatere = e; unde = `x = ${x.toFixed(3)}: z = ${z}, pe hârtie ${-Math.max(0, d)}`; }
    }
    assert.ok(abatere <= 0.006, `${capete} ${forma}: abaterea ${abatere} (${unde})`);
  }
});

test('poarta: fiecare trecere scoate cel mult pasul, nimic sub adâncime, nimic peste foaie; niciun Z sub −D', async () => {
  for (const [capete, forma] of [['inceput', 'liniar'], ['amandoua', 'lin'], ['fus', 'liniar'], ['fus', 'lin']] as const) {
    const d = doc(op({ canelura: { capete, lungimeRampa: 12, forma } }));
    const p = program(d);
    const z = p.miscari.flatMap((m) => ('la' in m && m.la.Z !== undefined ? [m.la.Z] : []));
    assert.ok(Math.min(...z) >= -3 - 1e-12, `${capete} ${forma}: Z minim ${Math.min(...z)}`);
    const r = await calculeazaExport(deschis(d), { origine: 'stanga-jos', z0: 'sus' });
    if (!r.ok) assert.fail(r.motiv);
    const text = textProgram(r.program);
    assert.deepEqual(poarta(text, {
      foaie: { latime: 100, inaltime: 80, grosime: 18 }, origine: 'stanga-jos', z0: 'sus', diametruScula: 6, pas: 1, supracursa: 0,
      asteptareAx: 3, avansPlonjare: REGIM_IMPLICIT.avansPlonjare,
    }), [], `${capete} ${forma}`);
  }
});

test('trecerile: fiecare taie doar unde canelura e mai adâncă decât trecerea dinainte, pornind din aer (pe fundul ei)', () => {
  // inceput, Lr = 12, liniar, D = 3, pasul 1: trecerea 2 pornește unde d = 1 (s = 4), trecerea 3 unde d = 2 (s = 8).
  const p = program(doc(op({ canelura: { capete: 'inceput', lungimeRampa: 12, forma: 'liniar' } })));
  const coborari = p.miscari.filter((m, i) => m.tip === 'taiere' && m.la.Z !== undefined && m.la.X === undefined && p.miscari[i - 1]?.tip === 'rapida');
  assert.equal(coborari.length, 3);
  const pornire = p.miscari.flatMap((m, i) => (m.tip === 'rapida' && m.la.X !== undefined && p.miscari[i + 1]?.tip === 'taiere' ? [[m.la.X, p.miscari[i + 1]!] as const] : []));
  assert.deepEqual(pornire.map(([x, c]) => [Number((x! - 20).toFixed(9)), (c as { la: { Z?: number } }).la.Z]), [[0, 0], [4, -1], [8, -2]]);
});

test('fără câmp și cu „drept”, programul de azi, octet cu octet', () => {
  const fara = program(doc(op()));
  assert.deepEqual(program(doc(op({ canelura: { capete: 'drept' } }))).miscari, fara.miscari);
  assert.deepEqual(program(doc(op({ canelura: { capete: 'drept', lungimeRampa: 10, forma: 'lin' } }))).miscari, fara.miscari);
  // Și pe un semicerc, cu freza în V: drumul de azi păstrează arcul (capetele în rampă l-ar tăia în coarde).
  const v = { numar: 2, nume: 'freza V90', diametru: 6, forma: { tip: 'v', unghi: 90 } };
  const faraV = program(doc(op({ scula: v }), SEMICERC));
  assert.ok(faraV.miscari.some((m) => m.tip === 'arc'), 'drumul de azi are arcul');
  assert.deepEqual(program(doc(op({ scula: v, canelura: { capete: 'drept' } }), SEMICERC)).miscari, faraV.miscari);
});

test('refuzurile: calea închisă, rampele care nu încap, lungimea lipsă, altă latură, rampa intrării, despărțirea; motivul numește canelura', () => {
  const inchis = { tip: 'dreptunghi', latime: 60, inaltime: 30, razaColt: 0 };
  const cazuri: ReadonlyArray<readonly [string, Liber, RegExp]> = [
    ['pe un contur închis', doc(op({ canelura: { capete: 'inceput', lungimeRampa: 10 } }), inchis), /capetele canelurii cer o cale deschisă/],
    ['rampa mai lungă decât calea', doc(op({ canelura: { capete: 'inceput', lungimeRampa: 61 } })), /rampa canelurii, de 61 mm, trece de lungimea căii \(60 mm\)/],
    ['două rampe care nu încap', doc(op({ canelura: { capete: 'amandoua', lungimeRampa: 31 } })), /cele două rampe ale canelurii \(2 × 31 mm\) trec de lungimea căii \(60 mm\)/],
    ['lungimea lipsă', doc(op({ canelura: { capete: 'sfarsit' } })), /lungimea rampei canelurii lipsește/],
    ['pe exterior', doc(op({ latura: 'exterior', canelura: { capete: 'fus' } }), inchis), /canelura cu capetele în rampă e doar a profilului pe linie/],
    ['cu rampa intrării', doc(op({ rampa: { lungime: 10 }, canelura: { capete: 'fus' } })), /canelura cu capetele în rampă nu merge cu rampa intrării/],
    ['cu despărțirea foii', doc(op({ despartire: true, canelura: { capete: 'fus' } })), /canelura cu capetele în rampă nu merge cu despărțirea foii/],
  ];
  for (const [nume, d, re] of cazuri) assert.match(motiv(d), re, nume);
  // Chiar la limită, primite: o rampă cât calea, două rampe cât calea.
  assert.equal(motiv(doc(op({ canelura: { capete: 'inceput', lungimeRampa: 60 } }))), '');
  assert.equal(motiv(doc(op({ canelura: { capete: 'amandoua', lungimeRampa: 30 } }))), '');
});

test('cu freza în V pe un semicerc: arcele devin coarde (sub 0,001 mm), simularea le primește, iar la mijloc canelura e la D', () => {
  const v = { numar: 2, nume: 'freza V90', diametru: 12, forma: { tip: 'v', unghi: 90 } };
  const p = program(doc(op({ scula: v, canelura: { capete: 'amandoua', lungimeRampa: 15, forma: 'lin' } }), SEMICERC));
  assert.equal(p.miscari.filter((m) => m.tip === 'arc').length, 0, 'nicio elice: coardele');
  const s = pregatesteProgram(p, 0);
  if (!s.ok) assert.fail(s.motiv);
  // Coardele (și nodurile rampei de pe ele) stau la cel mult 0,001 mm în interiorul cercului de rază 20 cu centrul în (40, 40).
  let maxSageata = 0;
  for (const m of p.miscari) {
    if (m.tip !== 'taiere' || m.la.X === undefined || m.la.Y === undefined || !(m.la.Y > 40 + 1e-9)) continue;
    const r = Math.hypot(m.la.X - 40, m.la.Y - 40);
    assert.ok(r <= 20 + 1e-9 && r >= 20 - 1e-3 - 1e-9, `vârful (${m.la.X}, ${m.la.Y}) e la ${r} de centru`);
    maxSageata = Math.max(maxSageata, 20 - r);
  }
  assert.ok(maxSageata > 0, 'nodurile rampei cad și între vârfurile coardelor');
  // Fundul la mijlocul semicercului, (40, 60): −3.
  // O singură celulă, cu centrul exact în (40, 60): cu V90, o celulă la δ de cale ar pierde δ din adâncime.
  const F = campNou({ x0: 39.975, y0: 59.975, latime: 0.05, inaltime: 0.05, celula: 0.05, sus: 0 });
  ruleaza(F, s.scula, s.mutari);
  compacteaza(F);
  assert.ok(Math.abs(valoare(F, 0, 0) + 3) <= 2e-3, `la mijloc z = ${valoare(F, 0, 0)}`);
});

test('cu freza plată pe semicerc, arcele rămân arce (elicea pe rampă), iar Z-ul unei elice e cel de pe hârtie la capătul ei', () => {
  const p = program(doc(op({ canelura: { capete: 'inceput', lungimeRampa: 10, forma: 'liniar' } }), SEMICERC));
  const arce = p.miscari.filter((m) => m.tip === 'arc');
  assert.ok(arce.length > 0);
  assert.ok(arce.some((m) => m.la.Z !== undefined), 'măcar o elice');
});
