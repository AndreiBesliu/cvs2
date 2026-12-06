/**
 * Placa etapei 17 (placa 17; `docs/etape/placa-17.md`), partea laserului (ADR 0390 §6, felia 17.D↑c): o bucată de placaj de 3 mm,
 * 100 × 80, tăiată pe laserul owner-ului (Ruida, CO2), cu fișierele scrise de aplicație pentru LightBurn (SVG) și RDWorks (DXF).
 * O singură piesă, o etichetă de 60 × 40 cu colțul în (20, 20):
 * - **conturul** (profil exterior prin foaie) și **gaura** Ø20 cu centrul în (50, 40) (profil interior prin foaie): stratul Tăiere;
 * - **fanta**: o tăietură pe linie prin foaie, (65, 10) → (65, 30), care intră 10 în piesă din latura de jos (ADR 0390 §4: o cale
 *   deschisă care trece marginea piesei se taie înaintea conturului); stratul Tăiere;
 * - **marcajul**: dreptunghiul de 12 × 10 cu colțul în (25, 45), un profil pe linie de 0,3 (mai puțin adânc decât foaia): Marcare;
 * - **gravura**: pătratul de 10 × 10 cu colțul în (66, 42), un buzunar de 0,3: Gravare.
 * Laserul taie pe linia desenului (fără decalajul fasciculului: e setarea stratului în LightBurn), deci placa măsoară tăietura.
 *
 * Totul pe drumul aplicației: ușa documentului (`incarca`, la versiunea curentă) și exportul laserului (`exportaLaser`, fără
 * schimbări de strat), cu numele `placa-17-laser.svg` și `placa-17-laser.dxf`. Rulat direct (`node test/placi/placa-17/laser.ts`),
 * rescrie fișierele de aur; `test/unit/placa17.laser.test.ts` cere ca exportul de acum să fie identic, octet cu octet, și citește
 * fișierele cu un cititor al lui, față de valorile pe hârtie.
 */
import { writeFileSync } from 'node:fs';
import { exportaLaser, type FormatLaser } from '../../../src/io/laser.ts';
import { VERSIUNE_SCHEMA, type Document } from '../../../src/model/document.ts';
import { incarca } from '../../../src/model/incarcare.ts';

export const FOAIA_LASER = { latime: 100, inaltime: 80, grosime: 3 } as const;
export const MATERIAL_LASER = 'placaj 3';

/** Piesa (colțul, mărimea), gaura (centrul, raza), fanta (capetele), marcajul și gravura (colțul, mărimea), adâncimile. */
export const ETICHETA = {
  x: 20, y: 20, latime: 60, inaltime: 40,
  gaura: { cx: 50, cy: 40, raza: 10 },
  fanta: { x: 65, y0: 10, y1: 30 },
  marcaj: { x: 25, y: 45, latime: 12, inaltime: 10 },
  gravura: { x: 66, y: 42, latime: 10, inaltime: 10 },
  adancimeUsoara: 0.3,
} as const;

/** Freza din document: laserul n-o folosește, dar operațiile CNC o cer (buzunarul, pasul lateral cel mult D / 2). */
const SCULA = { numar: 1, nume: 'freza plata 6', diametru: 6 } as const;

type Liber = Record<string, unknown>;
const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 } as const;
const fara = { urechi: null, rampa: null, intrari: null, colturi: null } as const;
const L = { tip: 'L' } as const;
const op = (id: string, noduri: string[], extra: Liber): Liber => ({
  id, tip: 'profil', noduri, scula: { ...SCULA }, latura: 'exterior', sens: 'urcare', adancime: FOAIA_LASER.grosime, pas: FOAIA_LASER.grosime,
  ...fara, ...extra,
});

/** Documentul plăcii laserului, deschis de ușa aplicației. Coordonatele elementelor sunt în piesă (colțul ei, în (20, 20)). */
export function documentLaser17(): Document {
  const E = ETICHETA;
  const loc = (x: number, y: number): Liber => ({ ...I, e: x - E.x, f: y - E.y });
  const u = incarca({
    schema: VERSIUNE_SCHEMA, rev: 0,
    piese: [{
      id: 'e', nume: 'Eticheta',
      radacina: {
        tip: 'grup', id: 'ge', matrice: { ...I }, copii: [
          { tip: 'element', id: 'contur', matrice: { ...I }, forma: { tip: 'dreptunghi', latime: E.latime, inaltime: E.inaltime, razaColt: 0 } },
          { tip: 'element', id: 'gaura', matrice: loc(E.gaura.cx, E.gaura.cy), forma: { tip: 'cerc', raza: E.gaura.raza } },
          {
            tip: 'element', id: 'fanta', matrice: loc(0, 0),
            forma: { tip: 'cale', inchis: false, varfuri: [{ p: { x: E.fanta.x, y: E.fanta.y0 }, s: L }, { p: { x: E.fanta.x, y: E.fanta.y1 }, s: L }] },
          },
          {
            tip: 'element', id: 'marcaj', matrice: loc(E.marcaj.x, E.marcaj.y),
            forma: { tip: 'dreptunghi', latime: E.marcaj.latime, inaltime: E.marcaj.inaltime, razaColt: 0 },
          },
          {
            tip: 'element', id: 'gravura', matrice: loc(E.gravura.x, E.gravura.y),
            forma: { tip: 'dreptunghi', latime: E.gravura.latime, inaltime: E.gravura.inaltime, razaColt: 0 },
          },
        ],
      },
      operatii: [
        op('taie', ['contur'], {}),
        op('gaura', ['gaura'], { latura: 'interior' }),
        op('fanta', ['fanta'], { latura: 'pe-linie' }),
        op('marcaj', ['marcaj'], { latura: 'pe-linie', adancime: E.adancimeUsoara }),
        op('gravura', ['gravura'], { tip: 'buzunar', latura: 'interior', adancime: E.adancimeUsoara, pasLateral: 2.4 }),
      ],
    }],
    foi: [{ id: 'f1', material: MATERIAL_LASER, stoc: { ...FOAIA_LASER }, instante: [{ id: 'ie', piesa: 'e', x: E.x, y: E.y, rotire: 0 }] }],
  });
  if (!u.ok) throw new Error(`documentul plăcii laserului nu trece de ușă: ${u.motiv}`);
  return u.doc;
}

export const FISIERE_LASER: readonly { readonly nume: string; readonly format: FormatLaser }[] = [
  { nume: 'placa-17-laser.svg', format: 'svg' }, { nume: 'placa-17-laser.dxf', format: 'dxf' },
];

/** Fișierele laserului: numele și textul, SVG-ul (LightBurn) și DXF-ul (RDWorks). */
export function fisiereLaser17(): { readonly nume: string; readonly text: string; readonly entitati: number; readonly straturi: number }[] {
  const doc = documentLaser17();
  return FISIERE_LASER.map(({ nume, format }) => {
    const f = exportaLaser(doc, 0, format);
    return { nume, text: f.text, entitati: f.entitati, straturi: f.straturi };
  });
}

if (import.meta.main) {
  for (const f of fisiereLaser17()) {
    writeFileSync(new URL(f.nume, import.meta.url), f.text);
    console.log(`${f.nume}  ${f.entitati} entități, ${f.straturi} straturi, ${f.text.split('\n').length} linii`);
  }
}
