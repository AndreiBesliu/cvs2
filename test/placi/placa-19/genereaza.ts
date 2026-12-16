/**
 * Placa Reliefului 2 (placa 19; ADR 0325 §1, §4, §7, felia 19.1↑k; `docs/etape/placa-19.md`): un relief făcut din forme, cu
 * cele trei profiluri ale feliilor 19.1↑b și 19.1↑f, degroșat cu freza plată, finisat cu bila și decupat prin foaie (piesa B),
 * lângă două piese-martor de aceeași mărime, golite plat și decupate la fel: A până la planul zero, C doar 1 mm. Cântărite,
 * m_B − m_A e lemnul reliefului de deasupra planului zero, iar m_C − m_A, stratul dintre 1 și 6 mm sub față (72 × 40 × 5), deci
 * densitatea chiar a stratului în care stă relieful (MDF-ul e mai dens spre fețe): volumul reliefului tăiat, din cântar, de pus
 * lângă volumul și greutatea spuse de aplicație (ADR 0325 §7). Fața densă pleacă de pe toate trei, iar urechile sunt aceleași.
 *
 * MDF 18, foaia 220 × 155, zero XY în colțul stânga-jos, Z0 pe fața de sus. Relieful, de 72 × 40 (celula 0,25 mm), stă cu colțul
 * stânga-jos în (20, 30), cu vârful la fața plăcii; are trei straturi, fiecare din forma lui, ca din „Strat din formă” (adunate):
 * - **cupola**: din cercul cu centrul (14,125; 20,125) (centrul unei celule, deci D = 10 exact) și raza 10, profilul „cupolă” înalt de 6: z = 6 · √(1 − (r / 10)²), o jumătate
 *   de elipsoid; vârful e la fața plăcii;
 * - **rotunjitul**: din dreptunghiul [28, 46] × [8, 32], profilul „rotunjit” cu raza 3, înalt de 5: platoul la 5, marginile un
 *   sfert de elipsă de 3 × 5;
 * - **planul înclinat**: din dreptunghiul [52, 68] × [8, 32] (profilul „plan”), apoi „Planul înclinat” care îl înlocuiește:
 *   z = 0,25 · (x − 52), de la 0 la 4;
 * - restul e planul zero, la 6 mm sub față: planul zero e scris (6), deci fața plăcii e la 6 deasupra lui, iar vârful cupolei, pe
 *   grilă la 5,999, stă cu 0,001 sub ea.
 *
 * Totul pe drumul aplicației: straturile din formă (`stratDinForma`, ca workerul reliefului) și operația pe strat
 * (`operatiePeStrat`), dalele (`stratDinGrila`), rolul „Relief 3D” (`operatiiPentruRol`), ușa documentului (`incarca`) și calculul
 * exportului (`calculeazaExportul`, câte un fișier pe freză, GRBL 1.1), cu numele de bază `placa-19` (`cuBaza`). Valorile scrise
 * peste ale rolului:
 * - degroșarea: T1, freza plată Ø6, pasul 3, pasul lateral 2,5, adaosul 0,5, liniile la 0°;
 * - finisarea: T2, bila Ø6, pasul 3, pasul lateral 1 (creasta pe un plan, 3 − √(3² − 0,5²) = 0,042), liniile la 0°;
 * - marginea, la amândouă, „trece”: relieful se taie până la marginea lui, fără peretele păstrat (piesa se decupează pe ea); planul
 *   zero, la 6 mm sub față;
 * - adâncimea (podeaua), la amândouă, cât planul zero (6), nu cât foaia (cum pune rolul): cu „trece”, dincolo de dreptunghi nu e
 *   nimic, deci la colțurile lui, unde freza nu mai stă peste relief, ar coborî până la podea (cu 18, prin foaie, în patru găuri);
 * - golirea martorilor: buzunarul unui dreptunghi de 78 × 46 (cu 3 mm mai mare pe fiecare parte, ca să nu rămână colțuri), la 6
 *   mm (A, colțul în (128, 30)) și la 1 mm (C, colțul în (128, 95)), cu T1, pasul 3, pasul lateral 2,5;
 * - decuparea, a tuturor pieselor: profilul pe exterior al dreptunghiului de 72 × 40, prin toată placa, cu T1, câte 4,5 mm pe
 *   trecere, cu patru urechi de 6 × 2.
 *
 * Rulat direct (`node test/placi/placa-19/genereaza.ts`), rescrie fișierele de aur; `test/unit/placa19.aur.test.ts` cere ca
 * exportul de acum să fie identic, octet cu octet, iar `test/unit/placa19.test.ts` prezice cotele și volumul piesei cu oracolul
 * simulării.
 */
import { writeFileSync } from 'node:fs';
// Dicționarele de bază (rezumatul exportului; programele nu le folosesc), ca în probele unitare.
import '../../unit/limbi.ts';
import { conturCerc, conturDreptunghi } from '../../../src/geom/conturBaza.ts';
import { calculeazaExportul } from '../../../src/jobs/calculCam.ts';
import type { ParametriExport } from '../../../src/jobs/protocolCam.ts';
import { documentNou, type Document, type Operatie, type Piesa, type Scula } from '../../../src/model/document.ts';
import { incarca } from '../../../src/model/incarcare.ts';
import { operatiiPentruRol } from '../../../src/model/rol.ts';
import { cuBaza } from '../../../src/post/numeFisier.ts';
import { compune } from '../../../src/relief/compunere.ts';
import { stratDinForma, type ParametriForma } from '../../../src/relief/forme.ts';
import { operatiePeStrat } from '../../../src/relief/operatii.ts';
import type { ResurseRelief, StratResursa } from '../../../src/relief/resurse.ts';
import { daleDinHarta, grilaDinDale, stratDinGrila } from '../../../src/relief/strat.ts';
import { hartaDinText } from '../../../src/relief/harta.ts';
import { textProgram } from '../../../src/post/octeti.ts';

export const FOAIA = { latime: 220, inaltime: 155, grosime: 18 } as const;
export const MATERIAL = 'MDF 18';
/** Relieful (piesa B): mărimea (mm), celula și colțul stânga-jos pe foaie. */
export const RELIEF = { latime: 72, inaltime: 40, celula: 0.25, x: 20, y: 30 } as const;
/** Piesa-martor (A): același dreptunghi, cu colțul stânga-jos aici. */
export const MARTOR = { x: 128, y: 30 } as const;
/** Al doilea martor (C): același dreptunghi, golit doar 1 mm (fără fața densă), cu colțul stânga-jos aici. */
export const MARTOR_C = { x: 128, y: 95, adancime: 1 } as const;
/** Cupola: centrul (în relief), raza cercului și înălțimea. */
export const CUPOLA = { cx: 14.125, cy: 20.125, raza: 10, inaltime: 6 } as const;
/** Rotunjitul: dreptunghiul (în relief), raza racordării și înălțimea. */
export const ROTUNJIT = { x: 28, y: 8, latime: 18, inaltime: 24, raza: 3, h: 5 } as const;
/** Planul înclinat: dreptunghiul (în relief) și panta pe X, de la 0 la marginea lui din stânga. */
export const PLAN = { x: 52, y: 8, latime: 16, inaltime: 24, panta: 0.25 } as const;

export const FREZA_DEGROSARE: Scula = { numar: 1, nume: 'freza plata 6', diametru: 6 };
export const FREZA_FINISARE: Scula = { numar: 2, nume: 'freza bila 6', diametru: 6, forma: { tip: 'bila' } };
/** Planul zero al reliefului, sub fața plăcii (mm): fața e la 6 deasupra lui. */
export const PLAN_ZERO = 6;
export const DEGROSARE = { pas: 3, pasLateral: 2.5, adaos: 0.5, unghi: 0 } as const;
export const FINISARE = { pas: 3, pasLateral: 1, unghi: 0 } as const;
export const DECUPARE = { pas: 4.5, urechi: { numar: 4, latime: 6, grosime: 2 } } as const;
/** Golirea martorilor: cât iese buzunarul peste piesă pe fiecare parte, pasul și pasul lateral. */
export const GOLIRE = { peste: 3, pas: 3, pasLateral: 2.5 } as const;
/** Parametrii exportului: ca în fereastra lui, cu câte un fișier pe freză. */
export const PARAMETRI: ParametriExport = { origine: 'stanga-jos', z0: 'sus', strategieScula: 'fisiere-separate' };
export const BAZA = 'placa-19';

const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 } as const;
const G = { nx: Math.round(RELIEF.latime / RELIEF.celula), ny: Math.round(RELIEF.inaltime / RELIEF.celula), celula: RELIEF.celula } as const;
const NUMAI = { start: 0, scara: 1 } as const;

/** Straturile reliefului, în ordinea lor (golul în afara formei), făcute ca în worker: cupola, rotunjitul, planul înclinat. */
export function straturi(): { readonly nume: string; readonly valori: Float32Array }[] {
  const din = (contur: ReturnType<typeof conturCerc>, o: ParametriForma): Float32Array => {
    const r = stratDinForma(G, [contur], o);
    if (!r.ok) throw new Error(`stratul din formă: ${r.motiv}`);
    return r.valori;
  };
  const cupola = din(conturCerc(CUPOLA.cx, CUPOLA.cy, CUPOLA.raza), { profil: { fel: 'cupola', inaltime: CUPOLA.inaltime }, ...NUMAI });
  const r = ROTUNJIT;
  const rotunjit = din(conturDreptunghi(r.x, r.y, r.latime, r.inaltime), { profil: { fel: 'rotunjit', raza: r.raza, inaltime: r.h }, ...NUMAI });
  const p = PLAN;
  const plat = din(conturDreptunghi(p.x, p.y, p.latime, p.inaltime), { profil: { fel: 'plan', inaltime: 0 }, ...NUMAI });
  const plan = operatiePeStrat(plat, G, { fel: 'plan', a: p.panta, b: 0, c: -p.panta * p.x, inlocuieste: true });
  return [{ nume: 'cupola', valori: cupola }, { nume: 'rotunjit', valori: rotunjit }, { nume: 'plan inclinat', valori: plan }];
}

/** Înălțimea modelului pe hârtie, în punctul (u, v) al reliefului (mm deasupra planului zero; 0 în afara formelor). */
export function inaltime(u: number, v: number): number {
  const c = CUPOLA, r2 = (u - c.cx) ** 2 + (v - c.cy) ** 2;
  const cupola = r2 <= c.raza ** 2 ? c.inaltime * Math.sqrt(1 - r2 / c.raza ** 2) : 0;
  const r = ROTUNJIT;
  const dr = Math.min(u - r.x, r.x + r.latime - u, v - r.y, r.y + r.inaltime - v);
  const rotunjit = dr >= 0 ? (r.h / r.raza) * Math.sqrt(r.raza ** 2 - (r.raza - Math.min(dr, r.raza)) ** 2) : 0;
  const p = PLAN;
  const plan = u >= p.x && u <= p.x + p.latime && v >= p.y && v <= p.y + p.inaltime ? p.panta * (u - p.x) : 0;
  return cupola + rotunjit + plan;
}

/** Documentul plăcii (piesa B cu relieful, martorii A și C) și dalele reliefului, cu grila compusă (cum o decodează lucrarea). */
export async function documentPlaca19(): Promise<{ readonly doc: Document; readonly resurse: ResurseRelief; readonly compus: Float32Array; readonly acoperire: Uint8Array }> {
  const lista = straturi(), resurse: Record<string, StratResursa> = {};
  const decodate: Float32Array[] = [];
  const dale = [];
  for (const [k, s] of lista.entries()) {
    const st = await stratDinGrila(s.valori, G.nx, G.ny);
    resurse[st.amprenta] = { text: st.text, octeti: Object.fromEntries(st.octeti) };
    dale.push({ id: `s${k + 1}`, nume: s.nume, mod: 'aduna' as const, vizibil: true, dale: st.amprenta });
    const h = hartaDinText(st.text), d = h ? daleDinHarta(h, (a) => resurse[st.amprenta]!.octeti[a]) : null;
    if (!d?.ok) throw new Error('dalele stratului');
    decodate.push(grilaDinDale(G.nx, G.ny, d.dale));
  }
  const n = G.nx * G.ny, compus = compune(n, decodate.map((valori) => ({ mod: 'aduna' as const, vizibil: true, valori })));
  const acoperire = new Uint8Array(n);
  for (const v of decodate) for (let k = 0; k < n; k++) if (!Number.isNaN(v[k]!)) acoperire[k] = 1;
  const relief = { tip: 'element' as const, id: 'r', matrice: { ...I }, forma: { tip: 'relief' as const, nx: G.nx, ny: G.ny, celula: G.celula, straturi: dale } };
  const doar: Piesa = { id: 'b', nume: 'Relieful plăcii 19 (B)', radacina: { tip: 'grup', id: 'g', matrice: { ...I }, copii: [relief] }, operatii: [] };
  const d0 = documentNou({ ...FOAIA });
  const foaie = d0.foi[0];
  if (!foaie) throw new Error('documentul nou n-are foaie');
  const doc0: Document = { ...d0, piese: [doar], foi: [{ ...foaie, material: MATERIAL, instante: [{ id: 'ib', piesa: doar.id, x: RELIEF.x, y: RELIEF.y, rotire: 0 }] }] };
  const ops = operatiiPentruRol(doc0, doar, 'relief3d');
  if (!ops || ops.length !== 2) throw new Error('rolul „Relief 3D”');
  const [deg, fin] = ops as [Operatie, Operatie];
  const contur = { tip: 'element' as const, id: 'contur', matrice: { ...I }, forma: { tip: 'dreptunghi' as const, latime: RELIEF.latime, inaltime: RELIEF.inaltime, razaColt: 0 } };
  const decupare = (id: string): Operatie => ({
    id, tip: 'profil', noduri: ['contur'], scula: { ...FREZA_DEGROSARE }, latura: 'exterior', sens: 'urcare', adancime: FOAIA.grosime,
    pas: DECUPARE.pas, urechi: { ...DECUPARE.urechi }, rampa: null, intrari: null, colturi: null,
  });
  const b: Piesa = {
    ...doar, radacina: { tip: 'grup', id: 'g', matrice: { ...I }, copii: [relief, contur] },
    operatii: [
      { ...deg, scula: { ...FREZA_DEGROSARE }, adancime: PLAN_ZERO, pas: DEGROSARE.pas, pasLateral: DEGROSARE.pasLateral, degrosare: { adaos: DEGROSARE.adaos, unghi: DEGROSARE.unghi, margine: 'trece', planZero: PLAN_ZERO } },
      { ...fin, scula: { ...FREZA_FINISARE }, adancime: PLAN_ZERO, pas: FINISARE.pas, pasLateral: FINISARE.pasLateral, finisare: { unghi: FINISARE.unghi, margine: 'trece', planZero: PLAN_ZERO } },
      decupare('decupare-b'),
    ],
  };
  const g = GOLIRE;
  const gol = {
    tip: 'element' as const, id: 'gol', matrice: { ...I, e: -g.peste, f: -g.peste },
    forma: { tip: 'dreptunghi' as const, latime: RELIEF.latime + 2 * g.peste, inaltime: RELIEF.inaltime + 2 * g.peste, razaColt: 0 },
  };
  const golire: Operatie = {
    id: 'golire-a', tip: 'buzunar', noduri: ['gol'], scula: { ...FREZA_DEGROSARE }, latura: 'interior', sens: 'urcare', adancime: PLAN_ZERO,
    pas: g.pas, pasLateral: g.pasLateral, urechi: null, rampa: null, intrari: null, colturi: null,
  };
  const a: Piesa = {
    id: 'a', nume: 'Martorul plăcii 19 (A)', radacina: { tip: 'grup', id: 'ga', matrice: { ...I }, copii: [gol, contur] },
    operatii: [golire, decupare('decupare-a')],
  };
  const c: Piesa = {
    id: 'c', nume: 'Martorul plăcii 19 (C)', radacina: { tip: 'grup', id: 'gc', matrice: { ...I }, copii: [gol, contur] },
    operatii: [{ ...golire, id: 'golire-c', adancime: MARTOR_C.adancime }, decupare('decupare-c')],
  };
  const instante = [
    { id: 'ib', piesa: b.id, x: RELIEF.x, y: RELIEF.y, rotire: 0 }, { id: 'ia', piesa: a.id, x: MARTOR.x, y: MARTOR.y, rotire: 0 },
    { id: 'ic', piesa: c.id, x: MARTOR_C.x, y: MARTOR_C.y, rotire: 0 },
  ];
  const u = incarca(JSON.parse(JSON.stringify({ ...doc0, piese: [b, a, c], foi: [{ ...doc0.foi[0]!, instante }] })));
  if (!u.ok) throw new Error(`documentul plăcii 19 nu trece de ușă: ${u.motiv}`);
  return { doc: u.doc, resurse, compus, acoperire };
}

/** Fișierele plăcii: numele (cu baza `placa-19`) și textul, în ordinea programului. */
export async function fisierePlaca19(): Promise<{ readonly nume: string; readonly text: string }[]> {
  const { doc, resurse } = await documentPlaca19();
  const r = await calculeazaExportul(doc, PARAMETRI, resurse);
  if (!r.ok) throw new Error(`placa 19: ${r.motiv}`);
  return r.fisiere.map((f) => ({ nume: cuBaza(f.nume, PARAMETRI.origine, BAZA), text: textProgram(f) }));
}

if (import.meta.main) {
  for (const f of await fisierePlaca19()) {
    writeFileSync(new URL(f.nume, import.meta.url), f.text);
    console.log(`${f.nume}  ${f.text.split('\n').length} linii`);
  }
}
