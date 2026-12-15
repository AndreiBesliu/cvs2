/**
 * Placa feliilor (placa 21; ADR 0394, felia 21.C↑d-2; `docs/etape/placa-21.md`): un model 3D mai înalt decât placa, tăiat în felii
 * lipite. Modelul e o cupolă (un elipsoid de rotație, tăiat la ecuator) cu raza bazei 20 și înălțimea 54, făcută aici ca rețea
 * închisă (calota și discul de jos); din foi de MDF 18, „Taie în felii…” după grosimea foii dă trei felii de câte 18 mm
 * ([0, 18], [18, 36], [36, 54]), câte una pe foaie. Cupola e îngustă ca placa să nu țină o zi: pe GRBL 1.1h din fabrică, toate
 * cele nouă fișiere țin ~3 h 30 min (o semisferă de rază 54 ținea ~13 h).
 *
 * Totul pe drumul aplicației: forma `model` din rețea (amprenta, cutia, câmpul conservativ la 0,25 mm, ca după „Importă”), rolul
 * „Model 3D” (`operatiiPentruRol`: întâi degroșarea, apoi finisarea), comenzile feliilor (`comenziFelii`, cu pielea implicită de
 * 0,5 mm și cu găurile de centrare Ø6), ușa documentului și calculul exportului fiecărei foi (`doarFoaia`, `calculeazaExportul`,
 * câte un fișier pe freză, GRBL 1.1), cu numele de bază `placa-21-felia-k`. Valorile scrise peste ale rolului:
 * - degroșarea: T1, freza plată Ø6, pasul 3, pasul lateral 2,5, adaosul 0,5, liniile la 0°;
 * - finisarea: T2, bila Ø6, pasul 3, pasul lateral 1,5 (creasta pe un plan, 3 − √(3² − 0,75²) = 0,095), liniile la 0°.
 * Conturul feliei (profil exterior prin foaie, cu urechi) și găurile de centrare le pune `comenziFelii`, cu plata degroșării.
 *
 * Rulat direct (`node test/placi/placa-21/genereaza.ts`), rescrie fișierele de aur; `test/unit/placa21.aur.test.ts` cere ca
 * exportul de acum să fie identic, octet cu octet, iar `test/unit/placa21.test.ts` prezice cotele cu oracolul simulării.
 */
import { writeFileSync } from 'node:fs';
// Dicționarele de bază (rezumatul exportului; programele nu le folosesc), ca în probele unitare.
import '../../unit/limbi.ts';
import { calculeazaExportul } from '../../../src/jobs/calculCam.ts';
import type { ParametriExport } from '../../../src/jobs/protocolCam.ts';
import { comenziFelii } from '../../../src/cam/feliiPiese.ts';
import { documentNou, type Document, type FormaModel, type Operatie, type Piesa, type Scula } from '../../../src/model/document.ts';
import { cheieCampModel } from '../../../src/model/finisare.ts';
import { doarFoaia } from '../../../src/model/foi.ts';
import { incarca } from '../../../src/model/incarcare.ts';
import { executa, istoricNou } from '../../../src/model/jurnal.ts';
import { operatiiPentruRol } from '../../../src/model/rol.ts';
import { campConservativ, type CampModel } from '../../../src/model3d/camp.ts';
import { amprentaRetea, cutieRetea } from '../../../src/model3d/retea.ts';
import { cuBaza } from '../../../src/post/numeFisier.ts';
import type { ResurseRelief } from '../../../src/relief/resurse.ts';
import { textProgram } from '../../../src/post/octeti.ts';

export const FOAIA = { latime: 90, inaltime: 90, grosime: 18 } as const;
export const MATERIAL = 'MDF 18';
/** Cupola (un elipsoid de rotație, tăiat la ecuator): raza bazei, înălțimea, rețeaua (inelele pe latitudine, segmentele pe cerc)
 * și locul colțului cutiei pe foaie. */
export const CUPOLA = { raza: 20, inaltime: 54, inele: 36, segmente: 96, x: 25, y: 25 } as const;
/** Celula câmpului conservativ (precizia aleasă în fereastra „Model 3D”). */
export const CELULA = 0.25;
/** Feliile: după grosimea foii; pielea implicită; găurile de centrare, pentru dibluri de 6. */
export const FELII = { grosime: 18, piele: 0.5, gauri: 6 } as const;

export const FREZA_DEGROSARE: Scula = { numar: 1, nume: 'freza plata 6', diametru: 6 };
export const FREZA_FINISARE: Scula = { numar: 2, nume: 'freza bila 6', diametru: 6, forma: { tip: 'bila' } };
export const DEGROSARE = { pas: 3, pasLateral: 2.5, adaos: 0.5, unghi: 0 } as const;
export const FINISARE = { pas: 3, pasLateral: 1.5, unghi: 0 } as const;
export const PARAMETRI: ParametriExport = { origine: 'stanga-jos', z0: 'sus', strategieScula: 'fisiere-separate' };
export const BAZA = 'placa-21';

const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 } as const;

/** Rețeaua cupolei: calota (normalele în afară) și discul de jos (normala în jos), cu centrul în (R, R, 0). */
export function retea(): Float32Array {
  const { raza: R, inaltime: H, inele, segmente } = CUPOLA;
  const P = (a: number, b: number): [number, number, number] => {
    const fi = (Math.PI / 2) * (a / inele), te = (2 * Math.PI * (b % segmente)) / segmente;
    return a === inele ? [R, R, H] : [R + R * Math.cos(fi) * Math.cos(te), R + R * Math.cos(fi) * Math.sin(te), H * Math.sin(fi)];
  };
  const t: number[] = [];
  for (let a = 0; a < inele; a++) {
    for (let b = 0; b < segmente; b++) {
      t.push(...P(a, b), ...P(a, b + 1), ...P(a + 1, b + 1));
      if (a + 1 < inele) t.push(...P(a, b), ...P(a + 1, b + 1), ...P(a + 1, b));
    }
  }
  for (let b = 0; b < segmente; b++) t.push(R, R, 0, ...P(0, b + 1), ...P(0, b));
  return Float32Array.from(t);
}

/** Înălțimea cupolei la distanța d de centru, pe hârtie (0 în afara ei; a rețelei, cu laturile ei, e cel mult atât). */
export function inaltime(d: number): number {
  return d < CUPOLA.raza ? CUPOLA.inaltime * Math.sqrt(1 - (d / CUPOLA.raza) ** 2) : 0;
}

/** Documentul plăcii înainte de feliere (modelul pe foaia lui, cu rolul „Model 3D”) și câmpul modelului. */
export async function documentModel(): Promise<{ readonly doc: Document; readonly camp: CampModel; readonly forma: FormaModel }> {
  const T = retea(), camp = campConservativ(T, {}, CELULA), cu = cutieRetea(T);
  const forma: FormaModel = {
    tip: 'model', retea: await amprentaRetea(T), fisier: 'cupola-40x54.stl', triunghiuri: T.length / 9,
    cutie: { min: [...cu.min], max: [...cu.max] }, asezare: {}, celula: CELULA, marime: [...camp.marime],
  };
  const d0 = documentNou({ ...FOAIA });
  const foaie = d0.foi[0];
  if (!foaie) throw new Error('documentul nou n-are foaie');
  const fara: Piesa = {
    id: 'cupola', nume: 'Cupola',
    radacina: { tip: 'grup', id: 'g', matrice: { ...I }, copii: [{ tip: 'element', id: 'm', matrice: { ...I }, forma }] },
    operatii: [],
  };
  const doc0: Document = { ...d0, piese: [fara], foi: [{ ...foaie, material: MATERIAL, instante: [{ id: 'i', piesa: fara.id, x: CUPOLA.x, y: CUPOLA.y, rotire: 0 }] }] };
  const ops = operatiiPentruRol(doc0, fara, 'relief3d');
  if (!ops || ops.length !== 2) throw new Error('rolul „Model 3D”');
  const [deg, fin] = ops as [Operatie, Operatie];
  const operatii: Operatie[] = [
    { ...deg, scula: { ...FREZA_DEGROSARE }, pas: DEGROSARE.pas, pasLateral: DEGROSARE.pasLateral, degrosare: { adaos: DEGROSARE.adaos, unghi: DEGROSARE.unghi } },
    { ...fin, scula: { ...FREZA_FINISARE }, pas: FINISARE.pas, pasLateral: FINISARE.pasLateral, finisare: { unghi: FINISARE.unghi } },
  ];
  const u = incarca(JSON.parse(JSON.stringify({ ...doc0, piese: [{ ...fara, operatii }] })));
  if (!u.ok) throw new Error(`documentul plăcii 21 nu trece de ușă: ${u.motiv}`);
  return { doc: u.doc, camp, forma };
}

/** Documentul tăiat în felii (foaia modelului rămâne goală, urmată de foile feliilor) și resursele CAM-ului (câmpul modelului). */
export async function documentPlaca21(): Promise<{ readonly doc: Document; readonly foi: readonly string[]; readonly resurse: ResurseRelief }> {
  const { doc, camp, forma } = await documentModel();
  const r = comenziFelii(doc, doc.foi[0]!.id, 'i', 'm', { nx: camp.nx, ny: camp.ny, celula: CELULA, z: camp.v },
    { cerere: { fel: 'grosime', grosime: FELII.grosime }, piele: FELII.piele, gauri: { diametru: FELII.gauri } });
  if (!r.ok) throw new Error(`placa 21, feliile: ${r.motiv}`);
  const d = executa(istoricNou(doc), r.comanda).doc;
  const u = incarca(JSON.parse(JSON.stringify(d)));
  if (!u.ok) throw new Error(`placa 21, documentul feliilor nu trece de ușă: ${u.motiv}`);
  return { doc: u.doc, foi: r.foi, resurse: { [cheieCampModel(forma)]: { camp: { nx: camp.nx, ny: camp.ny, v: camp.v } } } };
}

/** Fișierele plăcii: pe fiecare felie (de jos în sus), numele (cu baza `placa-21-felia-k`) și textul, în ordinea programului. */
export async function fisierePlaca21(): Promise<{ readonly felia: number; readonly nume: string; readonly text: string }[]> {
  const { doc, foi, resurse } = await documentPlaca21();
  const rez: { felia: number; nume: string; text: string }[] = [];
  for (const [k, id] of foi.entries()) {
    const r = await calculeazaExportul(doarFoaia(doc, id), PARAMETRI, resurse);
    if (!r.ok) throw new Error(`placa 21, felia ${k + 1}: ${r.motiv}`);
    for (const f of r.fisiere) rez.push({ felia: k + 1, nume: cuBaza(f.nume, PARAMETRI.origine, `${BAZA}-felia-${k + 1}`), text: textProgram(f) });
  }
  return rez;
}

if (import.meta.main) {
  for (const f of await fisierePlaca21()) {
    writeFileSync(new URL(f.nume, import.meta.url), f.text);
    console.log(`${f.nume}  ${f.text.split('\n').length} linii`);
  }
}
