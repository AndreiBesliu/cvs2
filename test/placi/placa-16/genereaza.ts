/**
 * Placa etapei 16 (placa 16; ADR 0306; `docs/etape/placa-16.md`, felia 16.B↑f): operațiile noi ale etapei, pe lemn, cu
 * frezele owner-ului (Ø6: plată, bilă, V90). MDF 18, foaia 200 × 150, zero XY în colțul stânga-jos, Z0 pe fața de sus. Patru
 * părți, câte o piesă:
 * - **A, canelura cu capetele în rampă** (§1): o linie de 90 mm, de la (20, 120) la (110, 120); profil pe linie cu bila, adânc 3,
 *   pasul 1,5; capetele în rampă liniară de 20 mm, la amândouă;
 * - **B, încrucișările** (§2): două linii de 50 × 50 în X, la 90°, cu crucea în (155, 115); profil pe linie cu V90, adânc 2,
 *   jocul 1, rampa 5, liniar. Prima cale (de la (130, 90) la (180, 140)) trece deasupra, a doua (de la (130, 140) la (180, 90)),
 *   dedesubt;
 * - **C, teșirea** (§3): un cerc Ø50 cu centrul în (50, 55); peretele în V la 90° (45°), adânc 2,5, cu V90, inelele la 1 mm;
 *   fundul plat cu freza plată, pasul lateral 2,4;
 * - **D, perna ridicată** (§4): un dreptunghi de 50 × 30 cu colțul în (120, 25); înălțimea 3, din distanță, muchia un sfert de
 *   cerc convex cu raza 3, banda de 12 (2·D) coborâtă la 3 de jur împrejur; peretele cu bila (inelele la 0,5, pasul 1,5), banda cu
 *   freza plată (pasul lateral 2,4).
 * Ordinea tăierii e de mână (ADR 0133: rangurile 0–3): teșirea (T1 fundul, apoi T3), încrucișările (T3), perna (T1 banda,
 * apoi T2), canelura (T2); așa programul are patru fișiere (T1, T3, T1, T2), nu cinci, ca în ordinea automată.
 * Marginea cu decalare (§5) cere o freză de rotunjire, pe care owner-ul nu o are încă: rămâne în afara plăcii, cu întrebarea în
 * fișă.
 *
 * Totul pe drumul aplicației: ușa documentului (`incarca`, la versiunea curentă) și calculul exportului (`calculeazaExportul`,
 * câte un fișier pe freză, GRBL 1.1), cu numele de bază `placa-16` (`cuBaza`). Rulat direct (`node test/placi/placa-16/genereaza.ts`),
 * rescrie fișierele de aur; `test/unit/placa16.aur.test.ts` cere ca exportul de acum să fie identic, octet cu octet, iar
 * `test/unit/placa16.test.ts` prezice cotele cu oracolul simulării.
 */
import { writeFileSync } from 'node:fs';
// Dicționarele de bază (rezumatul exportului; programele nu le folosesc), ca în probele unitare.
import '../../unit/limbi.ts';
import { calculeazaExportul } from '../../../src/jobs/calculCam.ts';
import type { ParametriExport } from '../../../src/jobs/protocolCam.ts';
import { VERSIUNE_SCHEMA, type Document } from '../../../src/model/document.ts';
import { incarca } from '../../../src/model/incarcare.ts';
import { cuBaza } from '../../../src/post/numeFisier.ts';
import { textProgram } from '../../../src/post/octeti.ts';

export const FOAIA = { latime: 200, inaltime: 150, grosime: 18 } as const;
export const MATERIAL = 'MDF 18';

export const FREZA_PLATA = { numar: 1, nume: 'freza plata 6', diametru: 6 } as const;
export const FREZA_BILA = { numar: 2, nume: 'freza bila 6', diametru: 6, forma: { tip: 'bila' } } as const;
export const FREZA_V90 = { numar: 3, nume: 'freza V90', diametru: 6, forma: { tip: 'v', unghi: 90 } } as const;

/** A: linia canelurii (pe foaie), adâncimea, pasul și capetele. */
export const CANELURA = { x0: 20, x1: 110, y: 120, adancime: 3, pas: 1.5, lungimeRampa: 20 } as const;
/** B: pătratul celor două linii (colțul stânga-jos, latura), adâncimea, pasul, jocul și rampa. */
export const INCRUCISARI = { x: 130, y: 90, latura: 50, adancime: 2, pas: 2, joc: 1, lungimeRampa: 5 } as const;
/** C: cercul teșirii (centrul, raza), adâncimea, pasul și pașii laterali. */
export const TESIRE = { cx: 50, cy: 55, raza: 25, adancime: 2.5, pas: 2.5, pasLateral: 1, pasLateralFund: 2.4 } as const;
/** D: dreptunghiul pernei (colțul, mărimea), înălțimea, raza muchiei, banda, pasul și pașii laterali. */
export const PERNA = { x: 120, y: 25, latime: 50, inaltime: 30, h: 3, raza: 3, margine: 12, pas: 1.5, pasLateral: 0.5, pasLateralFund: 2.4 } as const;

/** Parametrii exportului: ca în fereastra lui, cu câte un fișier pe freză. */
export const PARAMETRI: ParametriExport = { origine: 'stanga-jos', z0: 'sus', strategieScula: 'fisiere-separate' };
export const BAZA = 'placa-16';

type Liber = Record<string, unknown>;
const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 } as const;
const linie = (x0: number, y0: number, x1: number, y1: number): Liber => ({
  tip: 'cale', inchis: false, varfuri: [{ p: { x: x0, y: y0 }, s: { tip: 'L' } }, { p: { x: x1, y: y1 }, s: { tip: 'L' } }],
});
const fara = { urechi: null, rampa: null, intrari: null, colturi: null } as const;
const piesa = (id: string, nume: string, elemente: readonly [string, Liber, number, number][], operatii: Liber[]): Liber => ({
  id, nume,
  radacina: { tip: 'grup', id: `g${id}`, matrice: { ...I }, copii: elemente.map(([e, forma, x, y]) => ({ tip: 'element', id: e, matrice: { ...I, e: x, f: y }, forma })) },
  operatii,
});

/** Documentul plăcii, deschis de ușa aplicației. */
export function documentPlaca16(): Document {
  const A = CANELURA, B = INCRUCISARI, C = TESIRE, D = PERNA;
  const piese: Liber[] = [
    piesa('a', 'Canelura cu capetele în rampă', [['a1', linie(0, 0, A.x1 - A.x0, 0), 0, 0]], [{
      id: 'canelura', tip: 'profil', rang: 3, noduri: ['a1'], scula: { ...FREZA_BILA }, latura: 'pe-linie', sens: 'urcare', adancime: A.adancime, pas: A.pas,
      ...fara, canelura: { capete: 'amandoua', lungimeRampa: A.lungimeRampa, forma: 'liniar' },
    }]),
    piesa('b', 'Încrucișările', [['b1', linie(0, 0, B.latura, B.latura), 0, 0], ['b2', linie(0, B.latura, B.latura, 0), 0, 0]], [{
      id: 'incrucisari', tip: 'profil', rang: 1, noduri: ['b1', 'b2'], scula: { ...FREZA_V90 }, latura: 'pe-linie', sens: 'urcare', adancime: B.adancime, pas: B.pas,
      ...fara, incrucisari: { joc: B.joc, lungimeRampa: B.lungimeRampa, forma: 'liniar' },
    }]),
    piesa('c', 'Teșirea', [['c1', { tip: 'cerc', raza: C.raza }, 0, 0]], [{
      id: 'tesire', tip: 'tesire', rang: 0, noduri: ['c1'], scula: { ...FREZA_V90 }, latura: 'interior', sens: 'urcare', adancime: C.adancime, pas: C.pas,
      pasLateral: C.pasLateral, ...fara, tesire: { sectiune: { fel: 'v', unghi: 90 } }, fundPlat: { scula: { ...FREZA_PLATA }, pasLateral: C.pasLateralFund },
    }]),
    piesa('d', 'Perna ridicată', [['d1', { tip: 'dreptunghi', latime: D.latime, inaltime: D.inaltime, razaColt: 0 }, 0, 0]], [{
      id: 'perna', tip: 'tesire', rang: 2, noduri: ['d1'], scula: { ...FREZA_BILA }, latura: 'interior', sens: 'urcare', adancime: D.h, pas: D.pas,
      pasLateral: D.pasLateral, ...fara, tesire: { sectiune: { fel: 'rotund', raza: D.raza, spre: 'convex' } },
      fundPlat: { scula: { ...FREZA_PLATA }, pasLateral: D.pasLateralFund }, perna: { sens: 'ridicat', inaltime: 'distanta', margine: D.margine },
    }]),
  ];
  const instante = [
    { id: 'ia', piesa: 'a', x: A.x0, y: A.y, rotire: 0 },
    { id: 'ib', piesa: 'b', x: B.x, y: B.y, rotire: 0 },
    { id: 'ic', piesa: 'c', x: C.cx, y: C.cy, rotire: 0 },
    { id: 'id', piesa: 'd', x: D.x, y: D.y, rotire: 0 },
  ];
  const u = incarca({
    schema: VERSIUNE_SCHEMA, rev: 0, piese,
    foi: [{ id: 'f1', material: MATERIAL, stoc: { ...FOAIA }, instante }],
  });
  if (!u.ok) throw new Error(`documentul plăcii 16 nu trece de ușă: ${u.motiv}`);
  return u.doc;
}

/** Fișierele plăcii: numele (cu baza `placa-16`) și textul, în ordinea programului. */
export async function fisierePlaca16(): Promise<{ readonly nume: string; readonly text: string }[]> {
  const r = await calculeazaExportul(documentPlaca16(), PARAMETRI);
  if (!r.ok) throw new Error(`placa 16: ${r.motiv}`);
  return r.fisiere.map((f) => ({ nume: cuBaza(f.nume, PARAMETRI.origine, BAZA), text: textProgram(f) }));
}

if (import.meta.main) {
  for (const f of await fisierePlaca16()) {
    writeFileSync(new URL(f.nume, import.meta.url), f.text);
    console.log(`${f.nume}  ${f.text.split('\n').length} linii`);
  }
}
