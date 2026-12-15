/**
 * Partea ocolirii a plăcii 21 (ADR 0395, felia 21.D↑d; `docs/etape/placa-21.md`, „Partea a doua”): un jgheab îngust și adânc,
 * tăiat cu freze scoase scurt din mandrină. Modelul e un bloc de 60 × 40, înalt de 16, cu un jgheab pe Y, lat de 14 și adânc de
 * 14 (fundul la 2 deasupra bazei); vârful blocului e la fața plăcii (MDF 18), deci fundul jgheabului e la 14 sub față. Mandrina
 * din Setări e cea implicită (cilindru Ø32, înaltă de 20, marja 1; motorul Ø80), iar ambele freze ies din ea cu `LUNGIME` = 10.
 * Pe hârtie: fața plăcii e peste tot în jurul jgheabului, iar jgheabul (14) e mai îngust decât mandrina (34 cu marja), deci
 * mandrina nu coboară sub fața plăcii + marja: vârful frezei nu trece de L − marja = 9 sub față. Fără ocolire, programul ar duce
 * mandrina 5 mm în lemn; cu ocolirea, fundul jgheabului rămâne la 9, cu 5 mm de lemn lăsat.
 *
 * Totul pe drumul aplicației: forma `model` din rețea (ca după „Importă”, câmpul conservativ la 0,25), rolul „Model 3D”
 * (degroșarea cu plata Ø6, finisarea cu bila Ø6), apoi exportul cu mașina din Setări: întâi refuzul (atingerile pe model, fără
 * „Exportă oricum”), apoi „Ocolește (lasă lemn)”, adică exportul cerut din nou cu lista văzută (`ocolire`), câte un fișier pe
 * freză, GRBL 1.1, cu numele de bază `placa-21-ocolire`.
 *
 * Rulat direct (`node test/placi/placa-21/ocolire.ts`), rescrie fișierele de aur; `test/unit/placa21.aur.test.ts` cere ca exportul
 * de acum să fie identic, octet cu octet, iar `test/unit/placa21.ocolire.test.ts` prezice cotele cu oracolul simulării.
 */
import { writeFileSync } from 'node:fs';
// Dicționarele de bază (rezumatul exportului; programele nu le folosesc), ca în probele unitare.
import '../../unit/limbi.ts';
import { calculeazaExportul } from '../../../src/jobs/calculCam.ts';
import type { Coliziune, ParametriExport } from '../../../src/jobs/protocolCam.ts';
import { documentNou, type Document, type FormaModel, type Operatie, type Piesa, type Scula } from '../../../src/model/document.ts';
import { cheieCampModel } from '../../../src/model/finisare.ts';
import { incarca } from '../../../src/model/incarcare.ts';
import { MANDRINA_IMPLICITA, masinaColiziune } from '../../../src/model/mandrina.ts';
import { operatiiPentruRol } from '../../../src/model/rol.ts';
import { campConservativ } from '../../../src/model3d/camp.ts';
import { amprentaRetea, cutieRetea } from '../../../src/model3d/retea.ts';
import { cuBaza } from '../../../src/post/numeFisier.ts';
import type { ResurseRelief } from '../../../src/relief/resurse.ts';
import type { LocOcolit } from '../../../src/sim/ocolire.ts';
import { textProgram } from '../../../src/post/octeti.ts';

export const FOAIA_O = { latime: 80, inaltime: 60, grosime: 18 } as const;
export const MATERIAL_O = 'MDF 18';
/** Blocul (pe X și Y, înălțimea), jgheabul (lățimea, adâncimea, centrul pe X al blocului) și colțul blocului pe foaie. */
export const BLOC = { latime: 60, lungime: 40, inaltime: 16, x: 10, y: 10 } as const;
export const JGHEAB = { latime: 14, adancime: 14, centru: 30 } as const;
export const CELULA_O = 0.25;
/** Cât iese fiecare freză din mandrină, de la fața de jos a piuliței la vârf. */
export const LUNGIME = 10;
export const MANDRINA = MANDRINA_IMPLICITA;
export const MASINA = masinaColiziune(MANDRINA);

export const FREZA_DEGROSARE_O: Scula = { numar: 1, nume: 'freza plata 6', diametru: 6, lungimeLibera: LUNGIME };
export const FREZA_FINISARE_O: Scula = { numar: 2, nume: 'freza bila 6', diametru: 6, forma: { tip: 'bila' }, lungimeLibera: LUNGIME };
export const DEGROSARE_O = { pas: 3, pasLateral: 2.5, adaos: 0.5, unghi: 0 } as const;
export const FINISARE_O = { pas: 3, pasLateral: 1.5, unghi: 0 } as const;
export const PARAMETRI_O: ParametriExport = { origine: 'stanga-jos', z0: 'sus', strategieScula: 'fisiere-separate', masina: MASINA };
export const BAZA_O = 'placa-21-ocolire';

const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 } as const;

/** Un paralelipiped închis (12 triunghiuri, normalele în afară), de la (x0, y0, z0) la (x1, y1, z1). */
function cutie(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): number[] {
  const p = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]] as const;
  const fete = [[0, 2, 1], [0, 3, 2], [4, 5, 6], [4, 6, 7], [0, 1, 5], [0, 5, 4], [1, 2, 6], [1, 6, 5], [2, 3, 7], [2, 7, 6], [3, 0, 4], [3, 4, 7]];
  return fete.flatMap((f) => f.flatMap((k) => [...p[k]!]));
}

/** Rețeaua blocului cu jgheab, în coordonatele lui (colțul în (0, 0, 0)): stânga, dreapta și fundul, trei cutii lipite. */
export function reteaJgheab(): Float32Array {
  const { latime: W, lungime: L, inaltime: H } = BLOC, a = JGHEAB.centru - JGHEAB.latime / 2, b = JGHEAB.centru + JGHEAB.latime / 2;
  return Float32Array.from([...cutie(0, 0, 0, a, L, H), ...cutie(b, 0, 0, W, L, H), ...cutie(a, 0, 0, b, L, H - JGHEAB.adancime)]);
}

/** Documentul părții a doua: blocul pe foaia lui, cu rolul „Model 3D” și frezele scoase cu `LUNGIME`; resursele CAM-ului. */
export async function documentOcolire(): Promise<{ readonly doc: Document; readonly resurse: ResurseRelief }> {
  const T = reteaJgheab(), camp = campConservativ(T, {}, CELULA_O), cu = cutieRetea(T);
  const forma: FormaModel = {
    tip: 'model', retea: await amprentaRetea(T), fisier: 'jgheab-60x40x16.stl', triunghiuri: T.length / 9,
    cutie: { min: [...cu.min], max: [...cu.max] }, asezare: {}, celula: CELULA_O, marime: [...camp.marime],
  };
  const d0 = documentNou({ ...FOAIA_O });
  const foaie = d0.foi[0];
  if (!foaie) throw new Error('documentul nou n-are foaie');
  const fara: Piesa = {
    id: 'jgheab', nume: 'Jgheabul',
    radacina: { tip: 'grup', id: 'g', matrice: { ...I }, copii: [{ tip: 'element', id: 'm', matrice: { ...I }, forma }] },
    operatii: [],
  };
  const doc0: Document = { ...d0, piese: [fara], foi: [{ ...foaie, material: MATERIAL_O, instante: [{ id: 'i', piesa: fara.id, x: BLOC.x, y: BLOC.y, rotire: 0 }] }] };
  const ops = operatiiPentruRol(doc0, fara, 'relief3d');
  if (!ops || ops.length !== 2) throw new Error('rolul „Model 3D”');
  const [deg, fin] = ops as [Operatie, Operatie];
  const operatii: Operatie[] = [
    { ...deg, scula: { ...FREZA_DEGROSARE_O }, pas: DEGROSARE_O.pas, pasLateral: DEGROSARE_O.pasLateral, degrosare: { adaos: DEGROSARE_O.adaos, unghi: DEGROSARE_O.unghi } },
    { ...fin, scula: { ...FREZA_FINISARE_O }, pas: FINISARE_O.pas, pasLateral: FINISARE_O.pasLateral, finisare: { unghi: FINISARE_O.unghi } },
  ];
  const u = incarca(JSON.parse(JSON.stringify({ ...doc0, piese: [{ ...fara, operatii }] })));
  if (!u.ok) throw new Error(`documentul părții a doua nu trece de ușă: ${u.motiv}`);
  return { doc: u.doc, resurse: { [cheieCampModel(forma)]: { camp: { nx: camp.nx, ny: camp.ny, v: camp.v } } } };
}

/** Exportul părții a doua: refuzul cu mașina din Setări, apoi exportul ocolit pe lista văzută; fișierele, locurile, atingerile. */
export async function exportOcolire(): Promise<{
  readonly coliziuni: readonly Coliziune[]; readonly ocolite: readonly LocOcolit[];
  readonly fisiere: readonly { readonly nume: string; readonly text: string }[]; readonly program: string;
}> {
  const { doc, resurse } = await documentOcolire();
  const r = await calculeazaExportul(doc, PARAMETRI_O, resurse);
  if (r.ok || !('coliziuni' in r)) throw new Error(`placa 21, partea a doua: exportul fără ocolire ${r.ok ? 'a trecut' : r.motiv}`);
  const o = await calculeazaExportul(doc, { ...PARAMETRI_O, ocolire: r.coliziuni }, resurse);
  if (!o.ok) throw new Error(`placa 21, partea a doua, ocolirea: ${o.motiv}`);
  return {
    coliziuni: r.coliziuni, ocolite: o.ocolite ?? [], program: textProgram(o.program),
    fisiere: o.fisiere.map((f) => ({ nume: cuBaza(f.nume, PARAMETRI_O.origine, BAZA_O), text: textProgram(f) })),
  };
}

if (import.meta.main) {
  const e = await exportOcolire();
  for (const f of e.fisiere) {
    writeFileSync(new URL(f.nume, import.meta.url), f.text);
    console.log(`${f.nume}  ${f.text.split('\n').length} linii`);
  }
  console.log(`atingeri: ${e.coliziuni.length}; locuri ocolite: ${e.ocolite.length}, cel mult ${Math.max(...e.ocolite.map((l) => l.ridicare))} mm`);
}
