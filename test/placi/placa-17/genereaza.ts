/**
 * Placa etapei 17 (placa 17; `docs/etape/placa-17.md`), partea texturii (ADR 0307, felia 17.A↑e), cu frezele owner-ului (Ø6:
 * plată, bilă, V90). MDF 18, foaia 200 × 150, zero XY în colțul stânga-jos, Z0 pe fața de sus. Trei texturi, câte o piesă:
 * - **A, textura regulată** (ținta din propunerea de simplitate: „10 perioade pe 100,0 ±0,3; adâncimea 1,00 ±0,1”): un dreptunghi
 *   de 100 × 30 cu colțul în (20, 100); bila, adâncă de 1, pasul 1,5; rândurile la 0°, la 5; scobiturile de 10, fără
 *   suprapunere, toate adânci de 1, în arc; „Centrul pe desen”, deci exact 10 scobituri pe fiecare rând de 100;
 * - **B, textura rolului** (valorile implicite ale rolului „textură” din Tăierea, cu bila Ø6): un dreptunghi de 80 × 40 cu
 *   colțul în (20, 20); rândurile la 0°, la 4; scobiturile între 12 și 24, suprapunerea cel mult 3, adâncimea între 0,5 și 1, în
 *   arc; „Înăuntru”; sămânța din id-ul piesei;
 * - **C, textura în V** (V90): un cerc Ø50 cu centrul în (155, 50); rândurile la 45°, la 3; scobiturile între 8 și 16,
 *   suprapunerea cel mult 2, adâncimea între 0,5 și 1, în V; „Înăuntru”; sămânța 7.
 * Ordinea tăierii e de mână (ADR 0133: rangurile 0–2): A, B (T2), apoi C (T3); două fișiere.
 * Ghilotina, burghiele multiple și laserul (restul etapei 17) își pun părțile pe aceeași foaie, în feliile lor.
 *
 * Totul pe drumul aplicației: ușa documentului (`incarca`, la versiunea curentă) și calculul exportului (`calculeazaExportul`,
 * câte un fișier pe freză, GRBL 1.1), cu numele de bază `placa-17` (`cuBaza`). Rulat direct (`node test/placi/placa-17/genereaza.ts`),
 * rescrie fișierele de aur; `test/unit/placa17.aur.test.ts` cere ca exportul de acum să fie identic, octet cu octet, iar
 * `test/unit/placa17.test.ts` prezice cotele cu oracolul simulării.
 */
import { writeFileSync } from 'node:fs';
// Dicționarele de bază (rezumatul exportului; programele nu le folosesc), ca în probele unitare.
import '../../unit/limbi.ts';
import { calculeazaExportul } from '../../../src/jobs/calculCam.ts';
import type { ParametriExport } from '../../../src/jobs/protocolCam.ts';
import { VERSIUNE_SCHEMA, type Document } from '../../../src/model/document.ts';
import { incarca } from '../../../src/model/incarcare.ts';
import { pasLateralTextura, samantaDin, texturaImplicita } from '../../../src/model/texturaDoc.ts';
import { cuBaza } from '../../../src/post/numeFisier.ts';

export const FOAIA = { latime: 200, inaltime: 150, grosime: 18 } as const;
export const MATERIAL = 'MDF 18';

export const FREZA_BILA = { numar: 2, nume: 'freza bila 6', diametru: 6, forma: { tip: 'bila' } } as const;
export const FREZA_V90 = { numar: 3, nume: 'freza V90', diametru: 6, forma: { tip: 'v', unghi: 90 } } as const;

/** A: dreptunghiul (colțul, mărimea), adâncimea, pasul, distanța dintre rânduri și lungimea scobiturilor. */
export const REGULATA = { x: 20, y: 100, latime: 100, inaltime: 30, adancime: 1, pas: 1.5, pasLateral: 5, lungime: 10 } as const;
/** B: dreptunghiul, cu valorile rolului (adâncimea 1, cel mult pasul). */
export const ROL = { x: 20, y: 20, latime: 80, inaltime: 40, adancime: 1, pas: 1.5 } as const;
/** C: cercul (centrul, raza) și valorile texturii în V. */
export const IN_V = {
  cx: 155, cy: 50, raza: 25, adancime: 1, pas: 1.5, pasLateral: 3, unghi: 45, lungimeMin: 8, lungimeMax: 16, suprapunere: 2, adancimeMin: 0.5,
  samanta: 7,
} as const;

/** Parametrii exportului: ca în fereastra lui, cu câte un fișier pe freză. */
export const PARAMETRI: ParametriExport = { origine: 'stanga-jos', z0: 'sus', strategieScula: 'fisiere-separate' };
export const BAZA = 'placa-17';

type Liber = Record<string, unknown>;
const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 } as const;
const fara = { urechi: null, rampa: null, intrari: null, colturi: null } as const;
const piesa = (id: string, nume: string, forma: Liber, operatie: Liber): Liber => ({
  id, nume, radacina: { tip: 'grup', id: `g${id}`, matrice: { ...I }, copii: [{ tip: 'element', id: `${id}1`, matrice: { ...I }, forma }] },
  operatii: [{ noduri: [`${id}1`], latura: 'interior', sens: 'urcare', ...fara, tip: 'textura', ...operatie }],
});

/** Documentul plăcii, deschis de ușa aplicației. */
export function documentPlaca17(): Document {
  const A = REGULATA, B = ROL, C = IN_V;
  const piese: Liber[] = [
    piesa('a', 'Textura regulată', { tip: 'dreptunghi', latime: A.latime, inaltime: A.inaltime, razaColt: 0 }, {
      id: 'regulata', rang: 0, scula: { ...FREZA_BILA }, adancime: A.adancime, pas: A.pas, pasLateral: A.pasLateral,
      textura: {
        unghi: 0, lungimeMin: A.lungime, lungimeMax: A.lungime, suprapunere: 0, adancimeMin: A.adancime, samanta: 1, forma: 'arc', margine: 'centru',
      },
    }),
    piesa('b', 'Textura rolului', { tip: 'dreptunghi', latime: B.latime, inaltime: B.inaltime, razaColt: 0 }, {
      id: 'rol', rang: 1, scula: { ...FREZA_BILA }, adancime: B.adancime, pas: B.pas, pasLateral: pasLateralTextura(FREZA_BILA.diametru),
      textura: { ...texturaImplicita(FREZA_BILA.diametru, B.adancime, samantaDin('b')) },
    }),
    piesa('c', 'Textura în V', { tip: 'cerc', raza: C.raza }, {
      id: 'inv', rang: 2, scula: { ...FREZA_V90 }, adancime: C.adancime, pas: C.pas, pasLateral: C.pasLateral,
      textura: {
        unghi: C.unghi, lungimeMin: C.lungimeMin, lungimeMax: C.lungimeMax, suprapunere: C.suprapunere, adancimeMin: C.adancimeMin, samanta: C.samanta,
        forma: 'v', margine: 'inauntru',
      },
    }),
  ];
  const instante = [
    { id: 'ia', piesa: 'a', x: A.x, y: A.y, rotire: 0 },
    { id: 'ib', piesa: 'b', x: B.x, y: B.y, rotire: 0 },
    { id: 'ic', piesa: 'c', x: C.cx, y: C.cy, rotire: 0 },
  ];
  const u = incarca({
    schema: VERSIUNE_SCHEMA, rev: 0, piese,
    foi: [{ id: 'f1', material: MATERIAL, stoc: { ...FOAIA }, instante }],
  });
  if (!u.ok) throw new Error(`documentul plăcii 17 nu trece de ușă: ${u.motiv}`);
  return u.doc;
}

/** Fișierele plăcii: numele (cu baza `placa-17`) și textul, în ordinea programului. */
export async function fisierePlaca17(): Promise<{ readonly nume: string; readonly text: string }[]> {
  const r = await calculeazaExportul(documentPlaca17(), PARAMETRI);
  if (!r.ok) throw new Error(`placa 17: ${r.motiv}`);
  return r.fisiere.map((f) => ({ nume: cuBaza(f.nume, PARAMETRI.origine, BAZA), text: f.text }));
}

if (import.meta.main) {
  for (const f of await fisierePlaca17()) {
    writeFileSync(new URL(f.nume, import.meta.url), f.text);
    console.log(`${f.nume}  ${f.text.split('\n').length} linii`);
  }
}
