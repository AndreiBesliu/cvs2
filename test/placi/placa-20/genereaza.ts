/**
 * Placa modelelor 3D (placa 20; ADR 0350 §4, §8, întrebarea 8a; `docs/etape/placa-20.md`): două modele STL degroșate cu freza
 * plată și finisate cu bila, pe lemn. MDF 18, foaia 160 × 100, zero XY în colțul stânga-jos, Z0 pe fața de sus. Cele două
 * rețele sunt scrise de generator ca fișiere STL (le importă owner-ul, ca să compare exportul lui cu fișierele de aur), iar
 * cotele lor stau pe hârtie:
 * - **treptele** (`trepte.stl`): trei terase pătrate, concentrice, pe o bază de 60 × 60; terasa k (1 … 3) urcă la 3 · k și
 *   are latura 60 − 20 · (k − 1); vârful, la 9. Fiecare terasă e lată de 10, mai mult decât freza (Ø6): cu peretele păstrat,
 *   freza ajunge pe fiecare;
 * - **semisfera** (`semisfera.stl`): raza 15, pe o bază plată de 50 × 50 (la z 0, cu centrul sferei în mijlocul ei); vârful,
 *   la 15. Baza lasă 10 mm în jurul sferei: cu peretele păstrat, freza (Ø6) ajunge până jos pe flanc.
 *
 * Fiecare model stă cu vârful la fața plăcii, deci terasa de jos a treptelor e la 6 sub față, iar al semisferei la 15.
 *
 * Totul pe drumul aplicației: cititorul STL (`citesteStl`), amprenta rețelei, piesa ca la import (`pregatitModel`), cu
 * „Precizia” aleasă singură de aplicație (0,05 mm la amândouă, `celulaAutomata`), câmpul conservativ trimis CAM-ului ca de pe firul principal (`cheieCampModel`), rolul „Relief 3D”
 * (`operatiiPentruRol`: întâi degroșarea, apoi finisarea), ușa documentului (`incarca`) și calculul exportului
 * (`calculeazaExportul`, câte un fișier pe freză, GRBL 1.1), cu numele de bază `placa-20`. Valorile scrise peste ale rolului,
 * ca la placa 18 (întrebarea 8a):
 * - degroșarea: T1, freza plată Ø6, pasul 3, pasul lateral 2,5 (zece celule), adaosul 0,5, liniile la 0°;
 * - finisarea: T2, bila Ø6, pasul 3, pasul lateral 1,5 (creasta pe un plan, 3 − √(3² − 0,75²) = 0,095), liniile la 0°;
 * - marginea, la amândouă: peretele rămâne.
 *
 * Decuparea 3D (felia ei) nu există încă: modelele rămân în buzunarele lor, iar placa nu se decupează.
 *
 * Rulat direct (`node test/placi/placa-20/genereaza.ts`), rescrie STL-urile și fișierele de aur; `placa20.aur.test.ts` cere
 * ca exportul de acum să fie identic, octet cu octet, iar `placa20.test.ts` prezice cotele cu oracolul simulării.
 */
import { writeFileSync } from 'node:fs';
// Dicționarele de bază (rezumatul exportului; programele nu le folosesc), ca în probele unitare.
import '../../unit/limbi.ts';
import { pregatitModel } from '../../../src/app/modelImport.ts';
import { calculeazaExportul } from '../../../src/jobs/calculCam.ts';
import type { ParametriExport } from '../../../src/jobs/protocolCam.ts';
import { documentNou, type Document, type FormaModel, type Operatie, type Piesa, type Scula } from '../../../src/model/document.ts';
import { cheieCampModel, modeleFinisare } from '../../../src/model/finisare.ts';
import { incarca } from '../../../src/model/incarcare.ts';
import { operatiiPentruRol } from '../../../src/model/rol.ts';
import { campConservativ } from '../../../src/model3d/camp.ts';
import { amprentaRetea, cutieRetea } from '../../../src/model3d/retea.ts';
import { citesteStl, scrieStlBinar } from '../../../src/model3d/stl.ts';
import { cuBaza } from '../../../src/post/numeFisier.ts';
import type { ResurseRelief } from '../../../src/relief/resurse.ts';
import { textProgram } from '../../../src/post/octeti.ts';

export const FOAIA = { latime: 160, inaltime: 100, grosime: 18 } as const;
export const MATERIAL = 'MDF 18';
export const CELULA = 0.05;
/** Treptele: n terase, baza de latură L, retrase cu w, înalte de h fiecare; colțul stânga-jos pe foaie. */
export const TREPTE = { n: 3, L: 60, w: 10, h: 3, x: 15, y: 20 } as const;
/** Semisfera: raza, paralelele și meridianele rețelei; colțul stânga-jos al cutiei pe foaie. */
export const SEMISFERA = { raza: 15, latura: 50, paralele: 24, meridiane: 48, x: 95, y: 25 } as const;

export const FREZA_DEGROSARE: Scula = { numar: 1, nume: 'freza plata 6', diametru: 6 };
export const FREZA_FINISARE: Scula = { numar: 2, nume: 'freza bila 6', diametru: 6, forma: { tip: 'bila' } };
export const DEGROSARE = { pas: 3, pasLateral: 2.5, adaos: 0.5, unghi: 0 } as const;
export const FINISARE = { pas: 3, pasLateral: 1.5, unghi: 0 } as const;
/** Parametrii exportului: ca în fereastra lui, cu câte un fișier pe freză. */
export const PARAMETRI: ParametriExport = { origine: 'stanga-jos', z0: 'sus', strategieScula: 'fisiere-separate' };
export const BAZA = 'placa-20';

type P3 = [number, number, number];

/** O cutie închisă, din 12 triunghiuri. */
function cutie(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): number[] {
  const P = (k: number): P3 => [k & 1 ? x1 : x0, k & 2 ? y1 : y0, k & 4 ? z1 : z0];
  const fete = [[0, 2, 3, 1], [4, 5, 7, 6], [0, 1, 5, 4], [2, 6, 7, 3], [0, 4, 6, 2], [1, 3, 7, 5]] as const;
  return fete.flatMap(([a, b, c, d]) => [...P(a), ...P(b), ...P(c), ...P(a), ...P(c), ...P(d)]);
}

/** Rețeaua treptelor: câte o cutie pe terasă, de la 0 la înălțimea ei (cutiile se suprapun; de sus nu contează). */
export function reteaTrepte(): Float32Array {
  const { n, L, w, h } = TREPTE, r: number[] = [];
  for (let k = 1; k <= n; k++) r.push(...cutie((k - 1) * w, (k - 1) * w, 0, L - (k - 1) * w, L - (k - 1) * w, k * h));
  return Float32Array.from(r);
}

/**
 * Rețeaua semisferei: vârfurile pe sferă, cu centrul în (L / 2, L / 2, 0), și baza pătrată la z 0 (două triunghiuri, cu fața
 * în sus); sub sferă nimic (de sus nu se vede).
 */
export function reteaSemisfera(): Float32Array {
  const { raza: R, latura: L, paralele: lat, meridiane: lon } = SEMISFERA, c = L / 2;
  const P = (a: number, b: number): P3 => {
    const fi = (Math.PI / 2) * (a / lat), te = 2 * Math.PI * (b / lon);
    return [c + R * Math.cos(fi) * Math.cos(te), c + R * Math.cos(fi) * Math.sin(te), R * Math.sin(fi)];
  };
  const r: number[] = [0, 0, 0, L, 0, 0, L, L, 0, 0, 0, 0, L, L, 0, 0, L, 0];
  for (let a = 0; a < lat; a++) {
    for (let b = 0; b < lon; b++) {
      r.push(...P(a, b), ...P(a, b + 1), ...P(a + 1, b + 1));
      if (a + 1 < lat) r.push(...P(a, b), ...P(a + 1, b + 1), ...P(a + 1, b));
    }
  }
  return Float32Array.from(r);
}

/** Cota treptelor pe hârtie, în (u, v) al modelului: cea mai înaltă terasă care cuprinde punctul. */
export function cotaTrepte(u: number, v: number): number {
  const { n, L, w, h } = TREPTE, d = Math.min(u, v, L - u, L - v);
  return d < 0 ? 0 : Math.min(n, Math.floor(d / w) + 1) * h;
}

/** Cota semisferei pe hârtie, în (u, v) al modelului (sfera exactă, nu rețeaua). */
export function cotaSemisfera(u: number, v: number): number {
  const R = SEMISFERA.raza, c = SEMISFERA.latura / 2, d2 = (u - c) ** 2 + (v - c) ** 2;
  return d2 >= R * R ? 0 : Math.sqrt(R * R - d2);
}

/** Fișierele STL ale plăcii (numele și octeții), cum le importă owner-ul. */
export function stlPlaca20(): { readonly nume: string; readonly octeti: Uint8Array }[] {
  return [
    { nume: 'trepte.stl', octeti: scrieStlBinar(reteaTrepte(), 'cvs2 placa 20 trepte') },
    { nume: 'semisfera.stl', octeti: scrieStlBinar(reteaSemisfera(), 'cvs2 placa 20 semisfera') },
  ];
}

/** Piesa unui model, ca la import: STL-ul citit de aplicație, cu „Precizia” CELULA. */
async function piesaModel(nume: string, octeti: Uint8Array, id: string): Promise<{ readonly piesa: Piesa; readonly T: Float32Array }> {
  const c = citesteStl(octeti);
  if (!c.ok) throw new Error(`${nume}: ${c.motiv}`);
  const T = c.T, cut = cutieRetea(T), camp = campConservativ(T, {}, CELULA);
  const p = pregatitModel({
    retea: await amprentaRetea(T), nume, triunghiuri: T.length / 9, cutie: { min: cut.min, max: cut.max }, asezare: {},
    celula: CELULA, marime: camp.marime,
  }).piesa(id, { grosime: FOAIA.grosime }).piesa;
  return { piesa: p, T };
}

/** Documentul plăcii și câmpurile modelelor (ce ar trimite firul principal workerului CAM). */
export async function documentPlaca20(): Promise<{ readonly doc: Document; readonly resurse: ResurseRelief }> {
  const [st, ss] = stlPlaca20() as [{ nume: string; octeti: Uint8Array }, { nume: string; octeti: Uint8Array }];
  const trepte = await piesaModel(st.nume, st.octeti, 'trepte');
  const semisfera = await piesaModel(ss.nume, ss.octeti, 'semisfera');
  const d0 = documentNou({ ...FOAIA });
  const foaie = d0.foi[0];
  if (!foaie) throw new Error('documentul nou n-are foaie');
  const fara = [trepte.piesa, semisfera.piesa];
  const doc0: Document = {
    ...d0, piese: fara,
    foi: [{
      ...foaie, material: MATERIAL, instante: [
        { id: 'i1', piesa: 'trepte', x: TREPTE.x, y: TREPTE.y, rotire: 0 },
        { id: 'i2', piesa: 'semisfera', x: SEMISFERA.x, y: SEMISFERA.y, rotire: 0 },
      ],
    }],
  };
  const piese = fara.map((p) => {
    const ops = operatiiPentruRol(doc0, p, 'relief3d');
    if (!ops || ops.length !== 2) throw new Error(`rolul „Relief 3D” pe ${p.id}`);
    const [deg, fin] = ops as [Operatie, Operatie];
    const operatii: Operatie[] = [
      { ...deg, scula: { ...FREZA_DEGROSARE }, pas: DEGROSARE.pas, pasLateral: DEGROSARE.pasLateral, degrosare: { adaos: DEGROSARE.adaos, unghi: DEGROSARE.unghi } },
      { ...fin, scula: { ...FREZA_FINISARE }, pas: FINISARE.pas, pasLateral: FINISARE.pasLateral, finisare: { unghi: FINISARE.unghi } },
    ];
    return { ...p, operatii };
  });
  const u = incarca(JSON.parse(JSON.stringify({ ...doc0, piese })));
  if (!u.ok) throw new Error(`documentul plăcii 20 nu trece de ușă: ${u.motiv}`);
  const retele = new Map<string, Float32Array>([[cheie(trepte.piesa), trepte.T], [cheie(semisfera.piesa), semisfera.T]]);
  const resurse: ResurseRelief = Object.fromEntries(modeleFinisare(u.doc, 0).map((f) => {
    const T = retele.get(f.retea);
    if (!T) throw new Error(`rețeaua ${f.retea} lipsește`);
    const c = campConservativ(T, f.asezare, f.celula);
    return [cheieCampModel(f), { camp: { nx: c.nx, ny: c.ny, v: c.v } }];
  }));
  return { doc: u.doc, resurse };
}

/** Amprenta rețelei piesei (elementul ei de forma `model`). */
function cheie(p: Piesa): string {
  const e = p.radacina.tip === 'grup' ? p.radacina.copii[0] : undefined;
  if (!e || e.tip !== 'element' || e.forma.tip !== 'model') throw new Error(`piesa ${p.id} n-are model`);
  return (e.forma as FormaModel).retea;
}

/** Fișierele plăcii: numele (cu baza `placa-20`) și textul, în ordinea programului. */
export async function fisierePlaca20(): Promise<{ readonly nume: string; readonly text: string }[]> {
  const { doc, resurse } = await documentPlaca20();
  const r = await calculeazaExportul(doc, PARAMETRI, resurse);
  if (!r.ok) throw new Error(`placa 20: ${r.motiv}`);
  return r.fisiere.map((f) => ({ nume: cuBaza(f.nume, PARAMETRI.origine, BAZA), text: textProgram(f) }));
}

if (import.meta.main) {
  for (const s of stlPlaca20()) {
    writeFileSync(new URL(s.nume, import.meta.url), s.octeti);
    console.log(`${s.nume}  ${s.octeti.length} octeți`);
  }
  for (const f of await fisierePlaca20()) {
    writeFileSync(new URL(f.nume, import.meta.url), f.text);
    console.log(`${f.nume}  ${f.text.split('\n').length} linii`);
  }
}
