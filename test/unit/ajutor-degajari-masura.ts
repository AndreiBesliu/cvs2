/**
 * Ajutoarele probei de măsură a degajărilor (feliile 10.9↑g-11…g-13, ADR 0032 §5 a): documentul scanării (A, gaura 30 × 30
 * pe interior cu dog-bone, colțul V = (40; 40); C, un pătrat 20 × 20 cu colțul în (c; c), rotit cu θ în jurul lui, pe
 * exterior, cu intrări de rază ρ) și materialul măsurat pe programul exportat, cu oracolul `test/oracles/degajariMasura.ts`.
 *
 * Scanarea (felia 10.9↑g-13, recenziile lui g-7…g-12: grila fixă era prea rară ca să fixeze √2): pe fiecare combinație
 * (frezele, ρ, θ), pragul aplicației (cel mai mic c la care degajarea colțului rămâne) se caută prin înjumătățire, apoi se
 * măsoară chiar deasupra lui, din ce în ce mai departe. Un prag prea mic (ρ · 1,3 în loc de ρ√2) lasă atunci, imediat
 * deasupra lui, sub 1 mm; un prag corect, cel puțin 1 mm. Combinațiile se împart pe părți (`ajutor-parti.ts`), câte un fișier
 * de probă pe parte (`cam.degajari.masura.scan.<n>.test.ts`).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { incarca } from '../../src/model/incarcare.ts';
import type { Document } from '../../src/model/document.ts';
import { programDinDocument, REGIM_IMPLICIT } from '../../src/cam/job.ts';
import { calculeazaExport } from '../../src/ui/actiuniExportCalcul.ts';
import { textProgram } from '../../src/post/octeti.ts';
import { centreleSubFata, inPlus, materialIntre, primaSculaDin } from '../oracles/degajariMasura.ts';
import { cazurilePartii, cereImpartirea } from './ajutor-parti.ts';

type Liber = Record<string, unknown>;
const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
/**
 * Marja din ADR 0032 §5 a. Eșantioanele doar măresc distanța măsurată față de cea adevărată, deci proba cere m ≥ 1 fără
 * toleranță (felia 10.9↑g-13; până atunci scădea toleranța, deci un material adevărat în [0,98; 1) trecea).
 */
export const MARJA = 1;
/** Numerele sculelor din document: A (gaura cu degajări) e T1, C (vecina cu intrări) e T2. */
const TA = 1, TC = 2;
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
        op({ id: 'A', tip: 'profil', noduri: ['a'], scula: { numar: TA, nume: 'freza plata', diametru: dA }, latura: 'interior', adancime: 12, pas: 6,
          colturi: colturi ? { tip: 'dog-bone' } : null }),
        op({ id: 'C', tip: 'profil', noduri: ['c'], scula: { numar: TC, nume: 'freza plata', diametru: dC }, latura: 'exterior', adancime: 6, pas: 3,
          intrari: { raza: rho } }),
      ],
    }],
    foi: [{ id: 'f1', stoc: { latime: 160, inaltime: 160, grosime: 18 }, instante: [{ id: 'i', piesa: 'p', x: 0, y: 0, rotire: 0 }] }],
  };
  const x = incarca(d);
  if (!x.ok) assert.fail(x.motiv);
  return x.doc;
}

/** Centrele frezei sub fața de sus, pe T, ale programului exportat; prima sculă se citește din program, după T. */
async function centre(d: Document): Promise<ReturnType<typeof centreleSubFata>> {
  const r = await calculeazaExport(d, { origine: 'stanga-jos', z0: 'sus' });
  if (!r.ok) assert.fail(r.motiv);
  const text = textProgram(r.program);
  return centreleSubFata(text, primaSculaDin(text));
}

/** Rămâne degajarea colțului (fără avertismentul „prea aproape de altă buclă”)? */
export function pastrata(dA: number, dC: number, rho: number, c: number, teta: number): boolean {
  const j = programDinDocument(document(dA, dC, rho, c, teta, true), REGIM_IMPLICIT, 0, false);
  assert.ok(j.ok, j.ok ? '' : j.motiv);
  return j.ok && !j.avertismente.some((a) => a.includes('prea aproape de altă buclă'));
}

/** Materialul dintre degajarea colțului și vecină, sau null dacă degajarea e omisă. */
export async function material(dA: number, dC: number, rho: number, c: number, teta: number): Promise<number | null> {
  if (!pastrata(dA, dC, rho, c, teta)) return null;
  const cu = await centre(document(dA, dC, rho, c, teta, true)), fara = await centre(document(dA, dC, rho, c, teta, false));
  const deg = inPlus(cu.get(TA) ?? [], fara.get(TA) ?? []);
  const vecina = cu.get(TC) ?? [];
  assert.ok(deg.length > 0, `Ø${dA} / Ø${dC}, ρ = ${rho}, θ = ${teta}, c = ${c}: drumul degajării`);
  // Fără centrele vecinei, măsura întoarce plafonul (5 mm) și ar trece în gol (felia 10.9↑g-14).
  assert.ok(vecina.length > 0, `Ø${dA} / Ø${dC}, ρ = ${rho}, θ = ${teta}, c = ${c}: ce taie vecina`);
  return materialIntre(deg, dA, vecina, dC).material;
}

/** O combinație a scanării: frezele gaurii și ale vecinei, raza intrărilor, rotirea vecinei. */
export type Combinatie = { readonly dA: number; readonly dC: number; readonly rho: number; readonly teta: number };
export const numeCombinatie = (k: Combinatie): string => `Ø${k.dA} / Ø${k.dC}, ρ = ${k.rho}, θ = ${k.teta}°`;

/**
 * Combinațiile: freze diferite (gaura mai groasă, mai subțire, freza vecinei Ø1) și egale, cu ρ de la 3 la 8 (cu ρ = 8 și o
 * freză subțire, pragul e departe de buclă, deci pantele mici ale lui √2 se văd), vecina dreaptă și rotită cu ±20°.
 */
export function combinatii(): Combinatie[] {
  const rez: Combinatie[] = [];
  const perechi = [[12, 1], [12, 3], [3, 12], [3, 1], [6, 3], [12, 12], [6, 6], [3, 3]] as const;
  for (const [dA, dC] of perechi) for (const rho of [3, 5, 6, 8]) for (const teta of [0, 20, -20]) rez.push({ dA, dC, rho, teta });
  return rez;
}

/** Câte părți are scanarea (câte fișiere `cam.degajari.masura.scan.<n>.test.ts`). */
export const PARTI_SCAN = 6;
/** Cât de sus deasupra pragului se măsoară (mm): deasă lângă el, apoi rară. */
const DEASUPRA = [0.005, 0.02, 0.05, 0.1, 0.2, 0.4, 0.8, 1.6, 3.2];

/** Pragul aplicației pe o combinație: cel mai mic c (la 0,002 mm) la care degajarea rămâne; null dacă nu e prag în [40,5; 80] (la 40, vecina atinge gaura: refuz). */
export function pragul(k: Combinatie): number | null {
  let lo = 40.5, hi = 80;
  if (pastrata(k.dA, k.dC, k.rho, lo, k.teta) || !pastrata(k.dA, k.dC, k.rho, hi, k.teta)) return null;
  while (hi - lo > 0.002) {
    const m = (lo + hi) / 2;
    if (pastrata(k.dA, k.dC, k.rho, m, k.teta)) hi = m; else lo = m;
  }
  return hi;
}

/** Înregistrează proba unei părți a scanării (apelată din fișierul ei). */
export function scanareaMasurii(parte: number): void {
  if (parte === 1) {
    test('felia 10.9↑g-13: scanarea măsurii, împărțirea: exact câte un fișier pe parte, toate combinațiile, fiecare o dată', () => {
      const toate = combinatii();
      cereImpartirea(import.meta.dirname, /^cam\.degajari\.masura\.scan\..*\.test\.ts$/, (n) => `cam.degajari.masura.scan.${n}.test.ts`, PARTI_SCAN, toate.map(numeCombinatie));
    });
  }
  test(`felia 10.9↑g-13: imediat deasupra pragului aplicației, o degajare păstrată lasă ≥ 1 mm măsurat pe program: partea ${parte} din ${PARTI_SCAN}`, { timeout: 300_000 }, async () => {
    const rele: string[] = [];
    const parteaMea = cazurilePartii(combinatii(), parte, PARTI_SCAN);
    assert.ok(parteaMea.length > 0);
    for (const k of parteaMea) {
      // Pe fiecare combinație, cazuri de ambele părți ale pragului: dedesubt, omisă; deasupra, păstrată și măsurată.
      const c0 = pragul(k);
      if (c0 === null) { rele.push(`${numeCombinatie(k)}: niciun prag în [40,5; 80]`); continue; }
      if (pastrata(k.dA, k.dC, k.rho, c0 - 0.004, k.teta)) rele.push(`${numeCombinatie(k)}: păstrată și sub prag (${c0})`);
      for (const h of DEASUPRA) {
        const m = await material(k.dA, k.dC, k.rho, c0 + h, k.teta);
        if (m === null) continue;
        if (m < MARJA) rele.push(`${numeCombinatie(k)}, c = ${(c0 + h).toFixed(3)} (pragul ${c0.toFixed(3)}): ${m.toFixed(3)} mm`);
      }
    }
    assert.deepEqual(rele, []);
  });
}
