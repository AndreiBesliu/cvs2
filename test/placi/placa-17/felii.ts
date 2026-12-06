/**
 * Placa etapei 17 (placa 17; `docs/etape/placa-17.md`), a doua bucată a laserului: feliile pe Z (ADR 0390 §5, felia 17.D↑d-3).
 * O bucată de placaj de 3 mm, 60 × 60, gravată și decupată pe laserul owner-ului, cu fișierele scrise de aplicație pentru
 * LightBurn (SVG) și RDWorks (DXF):
 * - **adâncitura**: un relief de 40 × 40 (celula 0,25), cu colțul în (10, 10), cu o pâlnie conică în mijloc: centrul în (30, 30)
 *   pe bucată, raza 15, adâncă de 1,5 (pe margine, la față); în afara ei, fața. Pe hârtie, adâncimea la distanța r de centru e
 *   d(r) = 1,5 · (1 − r / 15), iar cu pasul 0,25 felia k e discul d ≥ (k − ½) · 0,25, cu raza 15 · (1 − (k − ½) / 6): șase felii,
 *   cu diametrele 27,5, 22,5, 17,5, 12,5, 7,5 și 2,5. Rolul „finisarea reliefului”: feliile iau adâncimea finisării;
 * - **conturul**: pătratul de 50 × 50, de la (5, 5) la (55, 55), un profil exterior prin foaie: stratul Tăiere, ultimul.
 *
 * Totul pe drumul aplicației: stratul din grilă (`stratDinGrila`, ca un relief importat), rolul (`operatiiPentruRol`), ușa
 * documentului (`incarca`), feliile foii (`feliiLaserFoaie`, ca în workerul CAM) și exportul laserului (`exportaLaser`, fără
 * schimbări de strat), cu numele `placa-17-felii.svg` și `placa-17-felii.dxf`. Rulat direct (`node test/placi/placa-17/felii.ts`),
 * rescrie fișierele de aur; `test/unit/placa17.felii.test.ts` cere ca exportul de acum să fie identic, octet cu octet, și citește
 * fișierele cu un cititor al lui, față de valorile pe hârtie.
 */
import { writeFileSync } from 'node:fs';
import { feliiLaserFoaie } from '../../../src/cam/feliiLaser.ts';
import { exportaLaser, type FormatLaser } from '../../../src/io/laser.ts';
import { documentNou, type Document, type Piesa } from '../../../src/model/document.ts';
import { incarca } from '../../../src/model/incarcare.ts';
import { operatiiPentruRol } from '../../../src/model/rol.ts';
import type { ResurseRelief } from '../../../src/relief/resurse.ts';
import { stratDinGrila } from '../../../src/relief/strat.ts';

export const FOAIA_FELII = { latime: 60, inaltime: 60, grosime: 3 } as const;
export const MATERIAL_FELII = 'placaj 3';
/** Relieful: mărimea (mm), celula, colțul pe bucată. */
export const RELIEF_FELII = { latime: 40, inaltime: 40, celula: 0.25, x: 10, y: 10 } as const;
/** Pâlnia: centrul (în relief), raza, adâncimea în centru; pasul feliilor. */
export const PALNIE = { cx: 20, cy: 20, raza: 15, adancime: 1.5 } as const;
export const PAS_FELII = 0.25;
/** Conturul decupat (pe bucată). */
export const CONTUR_FELII = { x: 5, y: 5, latime: 50, inaltime: 50 } as const;

const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 } as const;

/** Înălțimea reliefului în (u, v): fața (adâncimea pâlniei) în afara ei, coborând liniar spre centru. */
export function inaltimeFelii(u: number, v: number): number {
  const r = Math.hypot(u - PALNIE.cx, v - PALNIE.cy);
  return PALNIE.adancime * Math.min(1, r / PALNIE.raza);
}

/** Raza feliei k pe hârtie: d(r) = A · (1 − r / R) ≥ (k − ½) · Δ. */
export function razaFelie(k: number): number {
  return PALNIE.raza * (1 - ((k - 0.5) * PAS_FELII) / PALNIE.adancime);
}

/** Documentul bucății și dalele reliefului (ce ar sta în baza `cncvs2-relief` a browserului). */
export async function documentFelii17(): Promise<{ readonly doc: Document; readonly resurse: ResurseRelief }> {
  const nx = Math.round(RELIEF_FELII.latime / RELIEF_FELII.celula), ny = Math.round(RELIEF_FELII.inaltime / RELIEF_FELII.celula);
  const valori = new Float64Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) valori[j * nx + i] = inaltimeFelii((i + 0.5) * RELIEF_FELII.celula, (j + 0.5) * RELIEF_FELII.celula);
  const s = await stratDinGrila(valori, nx, ny);
  const resurse: ResurseRelief = { [s.amprenta]: { text: s.text, octeti: Object.fromEntries(s.octeti) } };
  const d0 = documentNou({ ...FOAIA_FELII });
  const foaie = d0.foi[0];
  if (!foaie) throw new Error('documentul nou n-are foaie');
  const relief: Piesa = {
    id: 'palnie', nume: 'Pâlnia',
    radacina: {
      tip: 'grup', id: 'g', matrice: { ...I }, copii: [{
        tip: 'element', id: 'r', matrice: { ...I },
        forma: { tip: 'relief', nx, ny, celula: RELIEF_FELII.celula, straturi: [{ id: 's1', mod: 'aduna', vizibil: true, dale: s.amprenta }] },
      }],
    },
    operatii: [],
  };
  const C = CONTUR_FELII;
  const contur: Piesa = {
    id: 'contur', nume: 'Conturul',
    radacina: { tip: 'grup', id: 'gc', matrice: { ...I }, copii: [{ tip: 'element', id: 'c', matrice: { ...I }, forma: { tip: 'dreptunghi', latime: C.latime, inaltime: C.inaltime, razaColt: 0 } }] },
    operatii: [{
      id: 'taie', tip: 'profil', noduri: ['c'], scula: { numar: 1, nume: 'freza plata 6', diametru: 6 }, latura: 'exterior', sens: 'urcare',
      adancime: FOAIA_FELII.grosime, pas: FOAIA_FELII.grosime, urechi: null, rampa: null, intrari: null, colturi: null,
    }],
  };
  const instante = [
    { id: 'ir', piesa: relief.id, x: RELIEF_FELII.x, y: RELIEF_FELII.y, rotire: 0 },
    { id: 'ic', piesa: contur.id, x: C.x, y: C.y, rotire: 0 },
  ];
  const doc0: Document = { ...d0, piese: [relief, contur], foi: [{ ...foaie, material: MATERIAL_FELII, instante }] };
  const ops = operatiiPentruRol(doc0, relief, 'finisare');
  if (!ops || ops.length !== 1) throw new Error('rolul „finisarea reliefului”');
  const u = incarca(JSON.parse(JSON.stringify({ ...doc0, piese: [{ ...relief, operatii: ops }, contur] })));
  if (!u.ok) throw new Error(`documentul bucății cu felii nu trece de ușă: ${u.motiv}`);
  return { doc: u.doc, resurse };
}

export const FISIERE_FELII: readonly { readonly nume: string; readonly format: FormatLaser }[] = [
  { nume: 'placa-17-felii.svg', format: 'svg' }, { nume: 'placa-17-felii.dxf', format: 'dxf' },
];

/** Fișierele bucății cu felii: numele și textul, SVG-ul (LightBurn) și DXF-ul (RDWorks), cu pasul fișei. */
export async function fisiereFelii17(): Promise<{ readonly nume: string; readonly text: string; readonly entitati: number; readonly straturi: number }[]> {
  const { doc, resurse } = await documentFelii17();
  const f = feliiLaserFoaie(doc, resurse, PAS_FELII);
  if (!f.ok) throw new Error(`feliile bucății: ${f.motiv}`);
  return FISIERE_FELII.map(({ nume, format }) => {
    const x = exportaLaser(doc, 0, format, {}, f.elemente);
    return { nume, text: x.text, entitati: x.entitati, straturi: x.straturi };
  });
}

if (import.meta.main) {
  for (const f of await fisiereFelii17()) {
    writeFileSync(new URL(f.nume, import.meta.url), f.text);
    console.log(`${f.nume}  ${f.entitati} entități, ${f.straturi} straturi, ${f.text.split('\n').length} linii`);
  }
}
