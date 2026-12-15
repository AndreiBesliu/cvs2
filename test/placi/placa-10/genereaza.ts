/**
 * Placa etapei 10, partea traseelor (placa 10; ADR 0183, felia 10.5↑c; `docs/etape/placa-10.md`): traseul unei piese,
 * oglindit față de x = 150 și rotit cu 90°, pe lemn, cu freza plată Ø6 a owner-ului. MDF 18, foaia 300 × 200, zero XY în
 * colțul stânga-jos, Z0 pe fața de sus. O piesă în L (70 × 60, brațele late de 25) cu o gaură Ø12, nesimetrică, deci
 * oglindirea și rotirea se văd. Trei locuri, făcute în aplicație ca omul (ADR 0183 §1, prin piesă):
 * - **I, originalul**: colțul L-ului în (30, 110);
 * - **O, oglinda față de x = 150** (Oglindește orizontal, cu ancora pe x = 150): o piesă a ei, cu reflexia în rădăcină
 *   (ADR 0054), pusă în 270: x' = 300 − x;
 * - **R, rotit cu 90°** (Rotește 90°): aceeași piesă ca I, instanța în (180, 20) rotită cu 90°: (x, y) ↦ (180 − y, 20 + x).
 * Pe fiecare: profilul pe exterior al conturului și pe interior al găurii, adânc 2, dintr-o trecere, în urcare (cum îl pune
 * rolul), fără urechi, rampă sau intrări: un șanț de 6 mm, ușor de măsurat cu șublerul.
 *
 * Totul pe drumul aplicației: ușa documentului (`incarca`, la versiunea curentă) și calculul exportului (`calculeazaExportul`,
 * GRBL 1.1), cu numele de bază `placa-10` (`cuBaza`). Rulat direct (`node test/placi/placa-10/genereaza.ts`), rescrie fișierul
 * de aur; `test/unit/placa10.aur.test.ts` cere ca exportul de acum să fie identic, octet cu octet, iar `test/unit/placa10.test.ts`
 * prezice cotele cu oracolul simulării.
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

export const FOAIA = { latime: 300, inaltime: 200, grosime: 18 } as const;
export const MATERIAL = 'MDF 18';
export const FREZA = { numar: 1, nume: 'freza plata 6', diametru: 6 } as const;
/** Adâncimea șanțului și pasul (o trecere). */
export const ADANCIME = 2;

/** L-ul în coordonatele piesei: colțul în (0, 0), brațul de jos 70 × 25, cel din stânga 25 × 60. */
export const L = [[0, 0], [70, 0], [70, 25], [25, 25], [25, 60], [0, 60]] as const;
/** Gaura: centrul și raza, în coordonatele piesei. */
export const GAURA = { x: 12.5, y: 45, raza: 6 } as const;
/** Locurile: originalul, oglinda față de x = 150 (x' = 300 − x), rotitul cu 90° (x, y) ↦ (180 − y, 20 + x). */
export const ORIGINAL = { x: 30, y: 110 } as const;
export const AXA_OGLINZII = 150;
export const ROTIT = { x: 180, y: 20, rotire: 90 } as const;

/** Punctul din piesă dus în lume, pe fiecare loc (pe hârtie, fără matrice). */
export const IN_LUME = {
  original: (x: number, y: number): [number, number] => [ORIGINAL.x + x, ORIGINAL.y + y],
  oglinda: (x: number, y: number): [number, number] => [2 * AXA_OGLINZII - (ORIGINAL.x + x), ORIGINAL.y + y],
  rotit: (x: number, y: number): [number, number] => [ROTIT.x - y, ROTIT.y + x],
} as const;

/** Parametrii exportului: ca în fereastra lui, cu câte un fișier pe freză. */
export const PARAMETRI: ParametriExport = { origine: 'stanga-jos', z0: 'sus', strategieScula: 'fisiere-separate' };
export const BAZA = 'placa-10';

type Liber = Record<string, unknown>;
const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 } as const;
const fara = { urechi: null, rampa: null, intrari: null, colturi: null } as const;
const conturL: Liber = { tip: 'cale', inchis: true, varfuri: L.map(([x, y]) => ({ p: { x, y }, s: { tip: 'L' } })) };
const operatii = (): Liber[] => [
  { id: 'contur', tip: 'profil', noduri: ['l'], scula: { ...FREZA }, latura: 'exterior', sens: 'urcare', adancime: ADANCIME, pas: ADANCIME, ...fara },
  { id: 'gaura', tip: 'profil', noduri: ['g'], scula: { ...FREZA }, latura: 'interior', sens: 'urcare', adancime: ADANCIME, pas: ADANCIME, ...fara },
];
/** O piesă L cu gaura; `oglindita`: reflexia x ↦ −x în rădăcină (ADR 0054), ca după Oglindește orizontal. */
const piesa = (id: string, nume: string, oglindita: boolean): Liber => ({
  id, nume,
  radacina: {
    tip: 'grup', id: `g${id}`, matrice: oglindita ? { ...I, a: -1 } : { ...I },
    copii: [
      { tip: 'element', id: 'l', matrice: { ...I }, forma: conturL },
      { tip: 'element', id: 'g', matrice: { ...I, e: GAURA.x, f: GAURA.y }, forma: { tip: 'cerc', raza: GAURA.raza } },
    ],
  },
  operatii: operatii(),
});

/** Documentul plăcii, deschis de ușa aplicației. */
export function documentPlaca10(): Document {
  const instante = [
    { id: 'i', piesa: 'l', x: ORIGINAL.x, y: ORIGINAL.y, rotire: 0 },
    // Oglinda față de x = 150: x' = 300 − x = (300 − 30) − x_piesă, deci instanța în 270, cu reflexia în rădăcină.
    { id: 'o', piesa: 'lo', x: 2 * AXA_OGLINZII - ORIGINAL.x, y: ORIGINAL.y, rotire: 0 },
    { id: 'r', piesa: 'l', x: ROTIT.x, y: ROTIT.y, rotire: ROTIT.rotire },
  ];
  const u = incarca({
    schema: VERSIUNE_SCHEMA, rev: 0, piese: [piesa('l', 'L', false), piesa('lo', 'L oglindit', true)],
    foi: [{ id: 'f1', material: MATERIAL, stoc: { ...FOAIA }, instante }],
  });
  if (!u.ok) throw new Error(`documentul plăcii 10 nu trece de ușă: ${u.motiv}`);
  return u.doc;
}

/** Fișierele plăcii: numele (cu baza `placa-10`) și textul, în ordinea programului. */
export async function fisierePlaca10(): Promise<{ readonly nume: string; readonly text: string }[]> {
  const r = await calculeazaExportul(documentPlaca10(), PARAMETRI);
  if (!r.ok) throw new Error(`placa 10: ${r.motiv}`);
  return r.fisiere.map((f) => ({ nume: cuBaza(f.nume, PARAMETRI.origine, BAZA), text: textProgram(f) }));
}

if (import.meta.main) {
  for (const f of await fisierePlaca10()) {
    writeFileSync(new URL(f.nume, import.meta.url), f.text);
    console.log(`${f.nume}  ${f.text.split('\n').length} linii`);
  }
}
