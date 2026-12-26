/**
 * Felia 10.9↑g-11 (ADR 0032 §5 a; a patra rundă pe pragul degajărilor față de o vecină): proba nu mai judecă o formulă, ci
 * MĂSOARĂ programul exportat (`test/oracles/degajariMasura.ts`, fără importuri din `src/`). O degajare păstrată (fără
 * avertismentul „prea aproape de altă buclă”) lasă cel puțin 1 mm de material (marja din ADR) între zona măturată de drumul
 * ei (centrele frezei din programul cu `colturi` care nu sunt în același program fără ele, sub fața de sus) și orice mișcare
 * de tăiere a vecinei, cu tot cu intrările și ieșirile ei.
 *
 * Scanarea recenzentului: A, gaura 30 × 30 pe interior cu dog-bone, colțul V = (40; 40); C, un pătrat 20 × 20 cu colțul în
 * (c; c), rotit cu θ în jurul lui, pe exterior, cu intrări de rază ρ. Freze diferite: cu freze egale, intrările vecinei rămân
 * limita scrisă în ADR 0032 (pragul D + 1, ca pe `main`), deci perechea aceea nu e în scanare.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { incarca } from '../../src/model/incarcare.ts';
import type { Document } from '../../src/model/document.ts';
import { programDinDocument, REGIM_IMPLICIT } from '../../src/cam/job.ts';
import { calculeazaExport } from '../../src/ui/actiuniExportCalcul.ts';
import { textProgram } from '../../src/post/octeti.ts';
import { centreleSubFata, inPlus, materialIntre, TOL_MASURA } from '../oracles/degajariMasura.ts';

type Liber = Record<string, unknown>;
const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const MARJA = 1;
const op = (v: Liber): Liber => ({ sens: 'urcare', urechi: null, rampa: null, intrari: null, colturi: null, ...v });

function document(dA: number, dC: number, rho: number, c: number, teta: number, colturi: boolean): Document {
  const r = (teta * Math.PI) / 180, co = Math.cos(r), si = Math.sin(r);
  const d = {
    schema: 47, rev: 0,
    piese: [{
      id: 'p',
      radacina: { tip: 'grup', id: 'g', matrice: { ...I }, copii: [
        { tip: 'element', id: 'a', forma: { tip: 'dreptunghi', latime: 30, inaltime: 30, razaColt: 0 }, matrice: { ...I, e: 10, f: 10 } },
        { tip: 'element', id: 'c', forma: { tip: 'dreptunghi', latime: 20, inaltime: 20, razaColt: 0 }, matrice: { a: co, b: si, c: -si, d: co, e: c, f: c } },
      ] },
      operatii: [
        op({ id: 'A', tip: 'profil', noduri: ['a'], scula: { numar: 1, nume: 'freza plata', diametru: dA }, latura: 'interior', adancime: 12, pas: 6,
          colturi: colturi ? { tip: 'dog-bone' } : null }),
        op({ id: 'C', tip: 'profil', noduri: ['c'], scula: { numar: 2, nume: 'freza plata', diametru: dC }, latura: 'exterior', adancime: 6, pas: 3,
          intrari: { raza: rho } }),
      ],
    }],
    foi: [{ id: 'f1', stoc: { latime: 160, inaltime: 160, grosime: 18 }, instante: [{ id: 'i', piesa: 'p', x: 0, y: 0, rotire: 0 }] }],
  };
  const x = incarca(d);
  if (!x.ok) assert.fail(x.motiv);
  return x.doc;
}

/** Centrele frezei sub fața de sus, pe T, ale programului exportat (prima sculă, T1, nu are `T1 M6`). */
async function centre(d: Document): Promise<ReturnType<typeof centreleSubFata>> {
  const r = await calculeazaExport(d, { origine: 'stanga-jos', z0: 'sus' });
  if (!r.ok) assert.fail(r.motiv);
  return centreleSubFata(textProgram(r.program), 1);
}

/** Materialul dintre degajarea colțului și vecină, sau null dacă degajarea e omisă. */
async function material(dA: number, dC: number, rho: number, c: number, teta: number): Promise<number | null> {
  const d = document(dA, dC, rho, c, teta, true);
  const j = programDinDocument(d, REGIM_IMPLICIT, 0, false);
  assert.ok(j.ok, j.ok ? '' : j.motiv);
  if (!j.ok || j.avertismente.some((a) => a.includes('prea aproape de altă buclă'))) return null;
  const cu = await centre(d), fara = await centre(document(dA, dC, rho, c, teta, false));
  const deg = inPlus(cu.get(1) ?? [], fara.get(1) ?? []);
  assert.ok(deg.length > 0, `Ø${dA} / Ø${dC}, ρ = ${rho}, θ = ${teta}, c = ${c}: drumul degajării`);
  return materialIntre(deg, dA, cu.get(2) ?? [], dC).material;
}

test('felia 10.9↑g-11: măsura, pe un program scris de mână (martorul ei, pe hârtie)', () => {
  // T1 Ø6 taie dreapta y = 0, x ∈ [0; 10], la z = −1. T2 Ø2: un arc trigonometric de la (3; 6) la (7; 6) în jurul lui
  // (5; 6), cu cel mai de jos punct (5; 4) la mijloc, la z = −1; apoi o mișcare de tăiere DEASUPRA feței (z = 0,5) pe y = 1,
  // care nu taie, și o coborâre în pantă de la (5; 1; 2) la (5; 9; −2), care intră sub față abia la y = 5 (partea de sus nu taie). Pe hârtie: 4 − 3 − 1 = 0 mm de material (arcul), nu 8 − 4 (doar capetele lui la y = 6), nici 1 − 4 (cu
  // mișcarea din aer).
  const text = [
    'G90 G21', 'G0 Z5', 'G0 X0 Y0', 'G1 Z-1 F100', 'G1 X10 Y0', 'G0 Z5',
    'T2 M6', 'G0 X3 Y6', 'G1 Z-1 F100', 'G3 X7 Y6 I2 J0', 'G1 Z0.5', 'G1 X3 Y1', 'G1 X9 Y1',
    'G0 Z2', 'G0 X5 Y1', 'G1 X5 Y9 Z-2', 'G0 Z5', 'M30',
  ].join('\n');
  const c = centreleSubFata(text, 1);
  const m = materialIntre(c.get(1) ?? [], 6, c.get(2) ?? [], 2);
  assert.ok(Math.abs(m.material) <= TOL_MASURA, `material ${m.material}`);
  assert.ok(m.b !== null && Math.abs(m.b[0] - 5) < 0.02 && Math.abs(m.b[1] - 4) < 0.02, `cel mai apropiat punct al lui T2: ${m.b}`);
  // `inPlus`: ce taie T1 în plus față de același program fără ultimii 4 mm ai dreptei (x ∈ (6; 10]).
  const fara = centreleSubFata(text.replace('G1 X10 Y0', 'G1 X6 Y0'), 1);
  const plus = inPlus(c.get(1) ?? [], fara.get(1) ?? []);
  assert.ok(plus.length > 0 && plus.every((q) => q[0] > 6), `în plus: ${plus.length}`);
  assert.ok(Math.abs(Math.min(...plus.map((q) => q[0])) - 6) < 0.02);
});

test('felia 10.9↑g-11: măsurat pe program, o degajare păstrată lasă ≥ 1 mm față de orice tăiere a vecinei (și intrările ei)', { timeout: 300_000 }, async () => {
  const rele: string[] = [];
  let pastrate = 0, omise = 0;
  for (const [dA, dC] of [[12, 1], [12, 3], [3, 12], [3, 1], [6, 3]] as const) {
    for (const rho of [3, 4, 5]) for (const teta of [0, 20, -20]) for (let c = 42; c <= 56; c += 1) {
      const m = await material(dA, dC, rho, c, teta);
      if (m === null) { omise++; continue; }
      pastrate++;
      if (m < MARJA - TOL_MASURA) rele.push(`Ø${dA} / Ø${dC}, ρ = ${rho}, θ = ${teta}°, c = ${c}: ${m.toFixed(3)} mm`);
    }
  }
  // Scanarea are cazuri de ambele părți ale pragului, pe fiecare pereche (altfel n-ar dovedi nimic).
  assert.ok(pastrate > 300 && omise > 50, `păstrate ${pastrate}, omise ${omise}`);
  assert.deepEqual(rele, []);
});

test('felia 10.9↑g-11: cazurile recenziilor, măsurate (pe g-10, degajarea rămânea, cu intrarea la mai puțin de 1 mm)', async () => {
  // Gaura Ø12 cu vecina Ø3 (ρ = 3, c = 44,95: 0,27 mm pe g-10), Ø1 (ρ = 5: −0,91); gaura Ø3 cu vecina Ø12 (ρ = 3, colțul la
  // 51,5: −2 mm). Acum degajarea se omite sau rămâne cu ≥ 1 mm.
  for (const [dA, dC, rho, c] of [[12, 3, 3, 44.95], [12, 3, 4, 45.2], [12, 1, 3, 45.2], [12, 1, 5, 46], [3, 12, 3, 51.5]] as const) {
    const m = await material(dA, dC, rho, c, 0);
    assert.ok(m === null || m >= MARJA - TOL_MASURA, `Ø${dA} / Ø${dC}, ρ = ${rho}, c = ${c}: ${m}`);
  }
});
