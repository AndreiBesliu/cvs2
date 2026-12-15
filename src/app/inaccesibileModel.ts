/**
 * Zonele inaccesibile ale unui model 3D în vederea 3D (ADR 0393 §2–§4, felia 21.B↑c), pe firul principal: ascunsul de sus, din
 * rețeaua din baza modelelor, în workerul modelului, pe benzi de rânduri (cererea `ascunse`), și restul frezelor finisării, din
 * câmpul conservativ redus la grila de lucru, în workerul CAM, pe benzi (cererea `neajuns`, prin `restulFrezelor` din bucata
 * calculului exportului: bazinul CAM stă doar acolo). Adus doar de vederea 3D.
 *
 * - **Memoria:** ascunsul unei rețele (după cheia câmpului) și restul unui câmp cu aceleași freze rămân, cât încap
 *   (`MEMORIE_OCTETI`): comutatorul oprit și pornit din nou nu socotește iar.
 * - **Anularea** ajunge la fiecare bandă; o bandă căzută le oprește pe celelalte și dă motivul ei.
 * - **Rețeaua lipsă** din browser dă `null` (vederea spune că lipsește, ca la câmp).
 * - **O felie** (ADR 0394 §4, felia 21.C↑c-4) se judecă pe fereastra ei: ascunsul doar din [jos, sus] (în workerul modelului),
 *   restul frezelor pe z′ (câmpul ferestrei, ca în lucrare: fără model, 0); cheile țin felia.
 */
import { cheieCampModel } from '../model/finisare.ts';
import type { FormaModel, FormaRelief } from '../model/document.ts';
import { grilaModel, motivGrilaModel } from '../model3d/camp.ts';
import { cutieAsezata, pregateste } from '../model3d/asezare.ts';
import { reteaDinOcteti } from '../model3d/retea.ts';
import { factorLucru, reduceMaxim } from '../cam/neajuns.ts';
import type { FrezaFinisare } from '../cam/reliefFinisare.ts';
import { modelInBazin, ModelAnulat } from '../jobs/bazinModel.ts';
import type { CerereNeajuns } from '../jobs/protocolCam.ts';
import { cheieRelief, mascaInaccesibil, numereInaccesibil, type NumereInaccesibil, type RestLucru } from './inaccesibileCalcul.ts';
import { maximRelief, type StocareModel } from './modelRelief.ts';
import { ReliefAnulat } from '../jobs/bazinRelief.ts';
import { citesteRetea } from './modelStocare.ts';
import { campModelVedere } from './campuriModel.ts';
import { cheieCuFelie, fereastraFelie } from '../model/fereastraFelie.ts';

type Citeste = (amprenta: string) => Promise<Uint8Array<ArrayBuffer> | null>;
/** O bandă a restului, în workerul CAM (`restulFrezelor` din `src/ui/actiuniExportCalcul.ts`; în probe, `neajunsInBazin`). */
export type RestBanda = (cerere: CerereNeajuns, semnal?: AbortSignal) => Promise<Float32Array<ArrayBuffer>>;

/** Rândurile unei benzi a ascunsului (trecerile fiecărei benzi stau în memorie până la sfârșitul ei). */
export const RANDURI_ASCUNSE = 64;
/** Rândurile unei benzi a restului. */
export const RANDURI_NEAJUNS = 48;
/** Cât ține memoria rezultatelor. */
export const MEMORIE_OCTETI = 128 * 1024 * 1024;

const MEMORIE = new Map<string, { readonly v: Float32Array; readonly octeti: number }>();

/** Golește memoria (probele). */
export function golesteMemoriaInaccesibile(): void {
  MEMORIE.clear();
}

function tine(cheie: string, v: Float32Array): void {
  MEMORIE.delete(cheie);
  MEMORIE.set(cheie, { v, octeti: v.byteLength });
  let total = 0;
  for (const x of MEMORIE.values()) total += x.octeti;
  for (const [k, x] of MEMORIE) {
    if (total <= MEMORIE_OCTETI || k === cheie) break;
    total -= x.octeti;
    MEMORIE.delete(k);
  }
}

/** Câte benzi merg deodată: câte fire are procesorul, cel mult 4, fără unul. */
function fire(): number {
  const n = typeof navigator === 'undefined' ? 2 : navigator.hardwareConcurrency || 2;
  return Math.min(4, Math.max(1, n - 1));
}

/** Benzile [j0, j1) ale unei grile de `ny` rânduri, lucrate câte `paralel` deodată; prima căzută le oprește pe celelalte. */
async function peBenzi(ny: number, banda: number, semnal: AbortSignal | undefined, lucru: (j0: number, j1: number, s: AbortSignal) => Promise<void>): Promise<void> {
  const benzi: [number, number][] = [];
  for (let j0 = 0; j0 < ny; j0 += banda) benzi.push([j0, Math.min(ny, j0 + banda)]);
  const oprire = new AbortController(), leaga = (): void => { oprire.abort(); };
  // Un semnal anulat dinainte nu mai trimite evenimentul: nicio bandă nu pornește.
  if (semnal?.aborted) oprire.abort();
  semnal?.addEventListener('abort', leaga, { once: true });
  let urm = 0, eroare: unknown = null;
  const lucreaza = async (): Promise<void> => {
    while (!oprire.signal.aborted && urm < benzi.length) {
      const [j0, j1] = benzi[urm++] as [number, number];
      try {
        await lucru(j0, j1, oprire.signal);
      } catch (e) {
        if (eroare === null && !oprire.signal.aborted) eroare = e;
        oprire.abort();
      }
    }
  };
  try {
    await Promise.all(Array.from({ length: Math.min(fire(), benzi.length) }, () => lucreaza()));
  } finally {
    semnal?.removeEventListener('abort', leaga);
  }
  if (semnal?.aborted) throw new ModelAnulat();
  if (eroare !== null) throw eroare;
}

/**
 * Ascunsul unui model (ADR 0393 §2), pe grila câmpului lui: NaN fără rețea pe linie, `NEJUDECAT`, altfel aerul (mm ai modelului);
 * `null` dacă rețeaua lipsește din browser. O anulare e respinsă cu `ModelAnulat`.
 */
export async function ascunseModel(
  f: FormaModel, semnal?: AbortSignal, citeste: Citeste = citesteRetea, cere: typeof modelInBazin = modelInBazin,
): Promise<{ readonly nx: number; readonly ny: number; readonly v: Float32Array } | null> {
  const cheie = `ascunse:${cheieCuFelie(cheieCampModel(f), f)}`, tinut = MEMORIE.get(cheie);
  const octeti = await citeste(f.retea).catch(() => null), retea = octeti ? reteaDinOcteti(octeti) : null;
  if (semnal?.aborted) throw new ModelAnulat();
  if (!retea) return null;
  const cutie = cutieAsezata(retea, pregateste(f.asezare));
  if (motivGrilaModel(cutie.marime, f.celula) !== null) throw new Error('grila modelului e în afara marginilor');
  const { nx, ny } = grilaModel(cutie.marime, f.celula);
  if (tinut && tinut.v.length === nx * ny) return { nx, ny, v: tinut.v };
  // Rețeaua se împarte o dată pe benzi (felia 20.1↑j): fiecare bandă primește doar triunghiurile ei, cu cutia întregii rețele.
  // Împărțirea câmpului cuprinde tot ce cere ascunsul (rândurile și coloanele cu centrul în triunghi).
  const nb = Math.ceil(ny / RANDURI_ASCUNSE);
  let imp: Awaited<ReturnType<typeof cere>>;
  try {
    imp = await cere({ tip: 'imparte', retea, asezare: f.asezare, celula: f.celula, banda: RANDURI_ASCUNSE }, semnal ? { semnal, transfera: true } : { transfera: true });
  } catch (e) {
    if (semnal?.aborted) throw new ModelAnulat();
    throw e;
  }
  if (imp.tip !== 'imparte') throw new Error('workerul a răspuns altceva decât rețeaua împărțită');
  if (!imp.ok) throw new Error(`workerul a refuzat împărțirea (${imp.motiv})`);
  if (imp.nx !== nx || imp.ny !== ny || imp.benzi.length !== nb) {
    throw new Error(`rețeaua împărțită are ${imp.nx} × ${imp.ny} celule în ${imp.benzi.length} benzi, nu ${nx} × ${ny} în ${nb}`);
  }
  const bucati = imp.benzi, cutieIntreaga = { min: imp.min, marime: imp.marime };
  const v = new Float32Array(nx * ny);
  await peBenzi(ny, RANDURI_ASCUNSE, semnal, async (j0, j1, s) => {
    // Felia modelului (ADR 0394 §4, felia 21.C↑c-4): aerul doar din fereastra ei; triunghiurile benzii rămân aceleași.
    const felie = f.felie ? { felie: { jos: f.felie.jos, sus: f.felie.sus } } : {};
    const r = await cere(
      { tip: 'ascunse', retea: bucati[j0 / RANDURI_ASCUNSE]!, asezare: f.asezare, celula: f.celula, j0, j1, cutie: cutieIntreaga, ...felie },
      { semnal: s, transfera: true },
    );
    if (r.tip !== 'ascunse' || !r.ok) throw new Error(`workerul modelului a refuzat ascunsul (${r.tip === 'ascunse' && !r.ok ? r.motiv : r.tip})`);
    if (r.nx !== nx || r.v.length !== nx * (j1 - j0)) throw new Error('răspunsul workerului are alte rânduri decât cele cerute');
    v.set(r.v, nx * j0);
  });
  tine(cheie, v);
  return { nx, ny, v };
}

/**
 * Restul frezelor finisării (ADR 0393 §3) pe câmpul unui model (nx × ny, celula c, în mm ai modelului), la grila de lucru, cu
 * benzile date de `banda`; fără freze, `null`. O anulare e respinsă cu `ModelAnulat`.
 */
export async function neajunsModel(
  camp: { readonly nx: number; readonly ny: number; readonly v: ArrayLike<number> }, c: number, freze: readonly FrezaFinisare[], cheieCamp: string,
  banda: RestBanda, semnal?: AbortSignal,
): Promise<RestLucru | null> {
  if (freze.length === 0) return null;
  const R = Math.max(...freze.map((f) => f.raza)), q = factorLucru(camp.nx, camp.ny, c, R), lucru = reduceMaxim(camp.v, camp.nx, camp.ny, q);
  const cheie = `neajuns:${cheieCamp}:${JSON.stringify(freze)}`, tinut = MEMORIE.get(cheie);
  if (tinut && tinut.v.length === lucru.nx * lucru.ny) return { v: tinut.v, nx: lucru.nx, ny: lucru.ny, q };
  return restPeLucru(lucru, q, c, freze, cheie, banda, semnal);
}

/** Restul pe grila de lucru deja redusă (`lucru`, factorul q al celulei c), pe benzi, ținut în memorie după `cheie`. */
async function restPeLucru(
  lucru: { readonly nx: number; readonly ny: number; readonly z: Float64Array }, q: number, c: number, freze: readonly FrezaFinisare[], cheie: string,
  banda: RestBanda, semnal?: AbortSignal,
): Promise<RestLucru> {
  const v = new Float32Array(lucru.nx * lucru.ny);
  await peBenzi(lucru.ny, RANDURI_NEAJUNS, semnal, async (j0, j1, s) => {
    const r = await banda({ z: lucru.z, nx: lucru.nx, ny: lucru.ny, celula: q * c, freze, j0, j1 }, s);
    if (r.length !== lucru.nx * (j1 - j0)) throw new Error('răspunsul workerului CAM are alte rânduri decât cele cerute');
    v.set(r, lucru.nx * j0);
  });
  tine(cheie, v);
  return { v, nx: lucru.nx, ny: lucru.ny, q };
}

/**
 * Restul frezelor finisării pe un relief (ADR 0393 §6, felia 21.B↑d), cu aceeași deschidere ca la modele: grila de lucru vine
 * din workerul reliefului (compusul redus cu maximul, `maximRelief`), restul din workerul CAM, pe benzi. Z-ul unui relief nu se
 * scalează cu piesa (ca în CAM, `reliefElement`), deci frezele sunt în mm adevărați, iar `c` e celula de pe foaie (celula ·
 * scara). Fără freze, `null`; „lipsa”: o hartă sau o dală nu e în browser. O anulare e respinsă cu `ModelAnulat`.
 */
export async function neajunsRelief(
  f: FormaRelief, c: number, freze: readonly FrezaFinisare[], st: StocareModel, banda: RestBanda, semnal?: AbortSignal,
): Promise<RestLucru | 'lipsa' | null> {
  if (freze.length === 0) return null;
  const R = Math.max(...freze.map((x) => x.raza)), q = factorLucru(f.nx, f.ny, c, R), nx = Math.ceil(f.nx / q), ny = Math.ceil(f.ny / q);
  const cheie = `neajuns:${cheieCuFelie(cheieRelief(f), f)}:${c}:${JSON.stringify(freze)}`, tinut = MEMORIE.get(cheie);
  if (tinut && tinut.v.length === nx * ny) return { v: tinut.v, nx, ny, q };
  const lucru = await maximRelief(f, q, st, semnal).catch((e: unknown) => {
    if (e instanceof ReliefAnulat) throw new ModelAnulat();
    throw e;
  });
  if (semnal?.aborted) throw new ModelAnulat();
  if (lucru === 'lipsa') return 'lipsa';
  // Pe o felie, z′ pe grila de lucru: fereastra e crescătoare, deci pusă după maxim dă exact maximul ferestrei.
  return restPeLucru(f.felie ? { ...lucru, z: fereastraFelie(lucru.z, f.felie) } : lucru, q, c, freze, cheie, banda, semnal);
}

/**
 * Masca, numerele și pasul „prea îngustului” pe un relief al foii (felia 21.B↑d), pentru textura lui (factorul k), din locul de
 * judecat: celula de pe foaie e celula · s, freza e în mm adevărați, pragul pe foaie (s = 1 în mască: Z-ul nu se scalează).
 * Fără freze, `null`; „lipsa”: o hartă sau o dală nu e în browser.
 */
export async function judecaRelief(
  x: { readonly forma: FormaRelief; readonly s: number; readonly freze: readonly FrezaFinisare[] }, k: number, st: StocareModel, banda: RestBanda,
  semnal?: AbortSignal,
): Promise<{ readonly m: Float32Array; readonly numere: NumereInaccesibil; readonly pas: number } | 'lipsa' | null> {
  const c = x.forma.celula * x.s, rest = await neajunsRelief(x.forma, c, x.freze, st, banda, semnal);
  if (rest === null || rest === 'lipsa') return rest;
  return {
    m: mascaInaccesibil(x.forma.nx, x.forma.ny, k, null, rest, 1),
    numere: numereInaccesibil(x.forma.nx, x.forma.ny, c, null, rest, 1),
    pas: rest.q * c,
  };
}

/** Ce dă judecata unui loc: masca (w × h, factorul k peste câmpul nx × ny), numerele, pasul grilei de lucru. */
export type JudecataLoc = {
  readonly m: Float32Array; readonly w: number; readonly h: number; readonly k: number; readonly numere: NumereInaccesibil;
  readonly pas: number | null;
};

/**
 * Masca, numerele și pasul zonelor inaccesibile ale unui model 3D al foii (ADR 0393 §2–§4), din locul de judecat, cu factorul
 * `k(nx, ny)` peste câmpul lui: ascunsul (din rețea) și restul frezelor finisării (fără freze, doar ascunsul; banda CAM vine
 * abia atunci, din `banda`). Comună vederii 3D și planșei (felia 21.B↑e), din aceeași memorie. „lipsa”: rețeaua nu e în
 * browser; `null`: câmpul n-a putut fi făcut (vederea îi spune motivul); `lipsa` în rezultat: ascunsul n-a putut fi citit
 * (masca are doar restul). O anulare e respinsă cu `ModelAnulat`.
 */
export async function judecaModel(
  x: { readonly forma: FormaModel; readonly s: number; readonly freze: readonly FrezaFinisare[]; readonly cheie: string },
  k: (nx: number, ny: number) => number, banda: () => Promise<RestBanda>, semnal?: AbortSignal, citeste: Citeste = citesteRetea,
): Promise<(JudecataLoc & { readonly lipsa: boolean }) | 'lipsa' | null> {
  const c = await campModelVedere(x.forma, semnal, citeste);
  if (semnal?.aborted) throw new ModelAnulat();
  if (c === null) return 'lipsa';
  if ('motivCamp' in c) return null;
  const rb = x.freze.length > 0 ? await banda() : null;
  if (semnal?.aborted) throw new ModelAnulat();
  // Pe o felie, restul pe z′ (câmpul ferestrei, ca în lucrare); cheia locului ține deja felia (`modeleDeJudecat`).
  const fe = x.forma.felie, camp = fe ? { nx: c.camp.nx, ny: c.camp.ny, v: fereastraFelie(c.camp.v, fe) } : c.camp;
  const [aer, rest] = await Promise.all([
    ascunseModel(x.forma, semnal, citeste),
    rb ? neajunsModel(camp, x.forma.celula, x.freze, x.cheie, rb, semnal) : null,
  ]);
  if (semnal?.aborted) throw new ModelAnulat();
  const { nx, ny } = c.camp, kk = k(nx, ny), v = aer?.v ?? null;
  return {
    m: mascaInaccesibil(nx, ny, kk, v, rest, x.s), w: Math.ceil(nx / kk), h: Math.ceil(ny / kk), k: kk,
    numere: numereInaccesibil(nx, ny, x.forma.celula, v, rest, x.s), pas: rest ? rest.q * x.forma.celula * x.s : null, lipsa: aer === null,
  };
}
