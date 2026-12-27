/**
 * Ajutoarele probei de măsură a degajărilor (feliile 10.9↑g-11 și g-12, ADR 0032 §5 a): documentul scanării (A, gaura
 * 30 × 30 pe interior cu dog-bone, colțul V = (40; 40); C, un pătrat 20 × 20 cu colțul în (c; c), rotit cu θ în jurul lui,
 * pe exterior, cu intrări de rază ρ) și materialul măsurat pe programul exportat, cu oracolul `test/oracles/degajariMasura.ts`.
 */
import assert from 'node:assert/strict';
import { incarca } from '../../src/model/incarcare.ts';
import type { Document } from '../../src/model/document.ts';
import { programDinDocument, REGIM_IMPLICIT } from '../../src/cam/job.ts';
import { calculeazaExport } from '../../src/ui/actiuniExportCalcul.ts';
import { textProgram } from '../../src/post/octeti.ts';
import { centreleSubFata, inPlus, materialIntre, TOL_MASURA } from '../oracles/degajariMasura.ts';

type Liber = Record<string, unknown>;
const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
export const MARJA = 1;
const op = (v: Liber): Liber => ({ sens: 'urcare', urechi: null, rampa: null, intrari: null, colturi: null, ...v });

export function document(dA: number, dC: number, rho: number, c: number, teta: number, colturi: boolean): Document {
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
export async function material(dA: number, dC: number, rho: number, c: number, teta: number): Promise<number | null> {
  const d = document(dA, dC, rho, c, teta, true);
  const j = programDinDocument(d, REGIM_IMPLICIT, 0, false);
  assert.ok(j.ok, j.ok ? '' : j.motiv);
  if (!j.ok || j.avertismente.some((a) => a.includes('prea aproape de altă buclă'))) return null;
  const cu = await centre(d), fara = await centre(document(dA, dC, rho, c, teta, false));
  const deg = inPlus(cu.get(1) ?? [], fara.get(1) ?? []);
  assert.ok(deg.length > 0, `Ø${dA} / Ø${dC}, ρ = ${rho}, θ = ${teta}, c = ${c}: drumul degajării`);
  return materialIntre(deg, dA, cu.get(2) ?? [], dC).material;
}
