/**
 * Calculul workerului modelului 3D (ADR 0350 §3, ADR 0351; felia 20.1↑b): fișierul → rețeaua canonică, cu amprenta și
 * cutia ei, și o bandă de rânduri a câmpului conservativ al unei rețele așezate; din felia 3.Ct (ADR 0342), și vectorii unei
 * piese (treptele, umbra, secțiunea), cu plasa dublă a unui `.cvd`; din felia 21.B↑a (ADR 0393), ascunsul de sus, pe benzi.
 * Fără stare între cereri (ADR 0015): o bandă cere rețeaua, așezarea, celula și rândurile ei, deci benzile unui câmp mare se pot
 * împărți pe mai multe workere.
 * Refuzurile (formatul, plafonul, așezarea, grila, banda) sunt date, nu erori.
 */
import { asaza, cutieAsezata, motivAsezare, pregateste, type Asezare3D } from '../model3d/asezare.ts';
import { zFelie, type FereastraFelie } from '../model/fereastraFelie.ts';
import { campBanda, campConservativ, grilaModel, imparteBenzi, motivGrilaModel } from '../model3d/camp.ts';
import { ascunseBanda } from '../model3d/ascunse.ts';
import { citesteCvd } from '../model3d/cvd.ts';
import { intervalZ, umbreste, type Umbrit } from '../relief/umbrire.ts';
import { amprentaRetea, canonic, cutieRetea, type Retea } from '../model3d/retea.ts';
import { citesteObj } from '../model3d/obj.ts';
import { citesteStl, type MotivStl } from '../model3d/stl.ts';
import { citeste3mf } from '../model3d/trimf.ts';
import { citeste3ds } from '../model3d/model3ds.ts';
import { citesteVrml } from '../model3d/vrml.ts';
import { citesteDxf3d } from '../model3d/dxf3d.ts';
import { vectoriPlasei, type FelVectori, type GrupVectori } from '../model3d/vectori.ts';

export type CerereModel =
  /**
   * `cvd`: plasa în dublă precizie trimisă de Easy 3Draw (ADR 0342, felia 3.Ct); `obj` și `3mf` (felia 20.1↑e): la 3MF,
   * doar partea de model (XML), scoasă din arhivă în fereastră (`src/app/citireModel.ts`).
   */
  | {
    readonly tip: 'citeste'; readonly format: 'stl' | 'cvd' | 'obj' | '3mf' | '3ds' | 'vrml' | 'dxf'; readonly fisier: Uint8Array<ArrayBuffer>;
    /** La 3MF: celelalte părți de model ale arhivei, după cale, pentru componentele cu `p:path` (felia 20.1↑e-2). */
    readonly parti?: Readonly<Record<string, Uint8Array<ArrayBuffer>>>;
    /** La un 3MF: calea părții principale în arhivă, pentru un `p:path` spre ea (felia 20.1↑e-3). */
    readonly cale?: string;
  }
  | {
    /**
     * Vectorii unei piese 3D (ADR 0342, felia 3.Ct): plasa (rețeaua canonică, ori plasa dublă a unui `.cvd`), așezată ca
     * modelul, apoi treptele, umbra sau secțiunea la `z`, în straturi de `strat` mm (treptele imprimantei, cu primul strat de
     * `strat1`, felia 3.Cu-1).
     */
    readonly tip: 'vectori'; readonly plasa: Float32Array<ArrayBuffer> | Float64Array<ArrayBuffer>; readonly asezare: Asezare3D;
    readonly fel: FelVectori; readonly strat: number; readonly strat1?: number; readonly z?: number;
  }
  | {
    /** `ascunse` (ADR 0393 §2, felia 21.B↑a): aerul de sub suprafața văzută de sus, pe aceeași grilă și aceleași benzi. */
    readonly tip: 'camp' | 'ascunse'; readonly retea: Retea; readonly asezare: Asezare3D;
    /** Celula, în mm, și rândurile [j0, j1) cerute (j în sus). */
    readonly celula: number; readonly j0: number; readonly j1: number;
    /**
     * Doar la `ascunse`, felia modelului (ADR 0394 §4, felia 21.C↑c-4): aerul doar din fereastra ei (Z ca în câmp, în unitățile
     * modelului). Câmpul se cere mereu întreg (fereastra lui o pune cine îl citește).
     */
    readonly felie?: FereastraFelie;
    /**
     * Cutia rețelei întregi, așezate (`cutieAsezata`, felia 20.1↑j): cu ea, `retea` poate fi doar bucata benzii (din
     * cererea `imparte`), iar grila și originea rămân ale rețelei întregi. Lipsă: cutia lui `retea`.
     */
    readonly cutie?: { readonly min: readonly [number, number, number]; readonly marime: readonly [number, number, number] };
  }
  | {
    /**
     * Rețeaua împărțită pe benzile de câte `banda` rânduri ale câmpului (felia 20.1↑j): fiecare bandă cu triunghiurile care
     * o pot atinge, plus cutia rețelei întregi, de trimis înapoi cu fiecare bandă.
     */
    readonly tip: 'imparte'; readonly retea: Retea; readonly asezare: Asezare3D; readonly celula: number; readonly banda: number;
  }
  | {
    /** Previzualizarea ferestrei „Model 3D” și a planșei: câmpul la cel mult `LATURA_PREVIZ` pe latură, umbrit. */
    readonly tip: 'previzualizare'; readonly retea: Retea; readonly asezare: Asezare3D; readonly celula: number;
    /**
     * Felia modelului (ADR 0394 §4, felia 21.C↑c-3): umbrirea și Z-ul, pe fereastra ei z′ (în unitățile modelului, ca
     * câmpul); golul (fără rețea) rămâne gol, deci transparent.
     */
    readonly felie?: FereastraFelie;
  };

/** Latura cea mai mare a grilei previzualizării: destul pentru ochi, cu calculul scurt (doar pentru ecran, nu se taie). */
export const LATURA_PREVIZ = 1024;

export type RaspunsModel =
  | {
    readonly tip: 'citeste'; readonly ok: true; readonly retea: Retea; readonly amprenta: string;
    readonly triunghiuri: number; readonly scoase: number; readonly fel: 'binar' | 'ascii' | 'cvd' | 'obj' | '3mf' | '3ds' | 'vrml' | 'dxf';
    /** Ce s-a sărit, numărat (liniile și punctele unui OBJ, suporturile unui 3MF). */
    readonly sarite?: number;
    /** Unitatea scrisă în fișier (3MF), deja aplicată: rețeaua e în mm. */
    readonly unitate?: string;
    /** Doar la `cvd`: plasa în dublă precizie, la bit, pentru vectori (rețeaua canonică e rotunjită la Float32). */
    readonly plasa?: Float64Array<ArrayBuffer>;
    /** Cutia rețelei, în unitățile fișierului. */
    readonly cutie: { readonly min: readonly [number, number, number]; readonly max: readonly [number, number, number] };
  }
  | { readonly tip: 'citeste'; readonly ok: false; readonly motiv: MotivStl; readonly triunghiuri?: number }
  | {
    readonly tip: 'camp'; readonly ok: true; readonly nx: number; readonly ny: number;
    readonly marime: readonly [number, number, number]; readonly j0: number; readonly j1: number;
    /** Rândurile cerute: `v[(j − j0) · nx + i]`, NaN unde rețeaua lipsește. */
    readonly v: Float32Array<ArrayBuffer>;
  }
  | { readonly tip: 'camp'; readonly ok: false; readonly motiv: MotivCamp }
  | {
    readonly tip: 'imparte'; readonly ok: true; readonly nx: number; readonly ny: number;
    /** Cutia rețelei întregi, așezate: colțul de jos (originea) și mărimea. */
    readonly min: readonly [number, number, number]; readonly marime: readonly [number, number, number];
    /** Banda k: rândurile [k · banda, min(ny, (k + 1) · banda)), cu triunghiurile ei (neașezate). */
    readonly benzi: readonly Float32Array<ArrayBuffer>[];
  }
  | { readonly tip: 'imparte'; readonly ok: false; readonly motiv: MotivCamp }
  | {
    readonly tip: 'ascunse'; readonly ok: true; readonly nx: number; readonly ny: number; readonly j0: number; readonly j1: number;
    /** Rândurile cerute: NaN unde linia prin centru nu atinge rețeaua, `NEJUDECAT` (−1), altfel aerul (mm). */
    readonly v: Float32Array<ArrayBuffer>;
  }
  | { readonly tip: 'ascunse'; readonly ok: false; readonly motiv: MotivCamp }
  | {
    readonly tip: 'previzualizare'; readonly ok: true;
    /** Grila câmpului, la celula cerută (cea care se taie), și mărimea rețelei așezate. */
    readonly nx: number; readonly ny: number; readonly marime: readonly [number, number, number];
    /** Imaginea umbrită, la celula previzualizării (cel puțin cea cerută), și înălțimile câmpului ei. */
    readonly umbrit: Umbrit; readonly celulaPreviz: number; readonly z: { readonly min: number; readonly max: number } | null;
  }
  | { readonly tip: 'previzualizare'; readonly ok: false; readonly motiv: MotivCamp }
  | {
    readonly tip: 'vectori'; readonly ok: true; readonly grupuri: readonly GrupVectori[];
    /** Mărimea plasei așezate (Lx, Ly, Lz), în mm: contururile stau în [0, Lx] × [0, Ly]. */
    readonly marime: readonly [number, number, number];
  }
  | { readonly tip: 'vectori'; readonly ok: false; readonly motiv: 'deschisa' | 'normalizare' | MotivAsezare; readonly z?: number };

type MotivAsezare = 'unitate' | 'fata' | 'tura' | 'unghiuri' | 'scara';

export type MotivCamp = 'unitate' | 'fata' | 'tura' | 'unghiuri' | 'scara' | 'celula' | 'latura' | 'banda';

/** O cutie trimisă cu o bandă: trei numere finite pe fiecare latură, cu mărimea nenegativă. */
function cutieBuna(c: { readonly min: readonly number[]; readonly marime: readonly number[] }): boolean {
  return c.min.length === 3 && c.marime.length === 3 && c.min.every(Number.isFinite) && c.marime.every((x) => Number.isFinite(x) && x >= 0);
}

export async function raspundeModel(c: CerereModel): Promise<{ readonly raspuns: RaspunsModel; readonly transfer: ArrayBuffer[] }> {
  if (c.tip === 'citeste' && c.format === 'cvd') {
    const r = citesteCvd(c.fisier);
    if (!r.ok) return { raspuns: { tip: 'citeste', ...r }, transfer: [] };
    const { T, scoase } = canonic(r.T);
    if (T.length === 0) return { raspuns: { tip: 'citeste', ok: false, motiv: 'fara-triunghiuri' }, transfer: [] };
    const raspuns: RaspunsModel = {
      tip: 'citeste', ok: true, retea: T, plasa: r.T, amprenta: await amprentaRetea(T), triunghiuri: T.length / 9, scoase, fel: 'cvd',
      cutie: cutieRetea(T),
    };
    return { raspuns, transfer: [T.buffer, r.T.buffer] };
  }
  if (c.tip === 'citeste') {
    const r = c.format === '3ds' ? citeste3ds(c.fisier) : c.format === 'vrml' ? citesteVrml(c.fisier) : c.format === 'dxf' ? citesteDxf3d(c.fisier) : c.format === 'obj' ? citesteObj(c.fisier) : c.format === '3mf' ? citeste3mf(c.fisier, {}, c.parti, c.cale) : citesteStl(c.fisier);
    if (!r.ok) return { raspuns: { tip: 'citeste', ...r }, transfer: [] };
    const raspuns: RaspunsModel = {
      tip: 'citeste', ok: true, retea: r.T, amprenta: await amprentaRetea(r.T), triunghiuri: r.T.length / 9, scoase: r.scoase, fel: r.fel,
      cutie: cutieRetea(r.T), ...(r.sarite ? { sarite: r.sarite } : {}), ...(r.unitate === undefined ? {} : { unitate: r.unitate }),
    };
    return { raspuns, transfer: [r.T.buffer] };
  }
  const rauA = motivAsezare(c.asezare);
  if (rauA !== null) return { raspuns: { tip: c.tip, ok: false, motiv: rauA }, transfer: [] };
  if (c.tip === 'vectori') {
    const a = asaza(c.plasa, c.asezare), r = vectoriPlasei(a.T, {
      fel: c.fel, strat: c.strat, ...(c.strat1 === undefined ? {} : { strat1: c.strat1 }), ...(c.z === undefined ? {} : { z: c.z }),
    });
    if (!r.ok) return { raspuns: { tip: 'vectori', ok: false, motiv: r.motiv, ...(r.z === undefined ? {} : { z: r.z }) }, transfer: [] };
    return { raspuns: { tip: 'vectori', ok: true, grupuri: r.grupuri, marime: a.marime }, transfer: [] };
  }
  if ((c.tip === 'camp' || c.tip === 'ascunse') && c.cutie !== undefined && !cutieBuna(c.cutie)) return { raspuns: { tip: c.tip, ok: false, motiv: 'banda' }, transfer: [] };
  const p = pregateste(c.asezare), cutie = (c.tip === 'camp' || c.tip === 'ascunse') && c.cutie !== undefined ? c.cutie : cutieAsezata(c.retea, p);
  const rauG = motivGrilaModel(cutie.marime, c.celula);
  if (rauG !== null) return { raspuns: { tip: c.tip, ok: false, motiv: rauG }, transfer: [] };
  const g = grilaModel(cutie.marime, c.celula);
  if (c.tip === 'previzualizare') {
    // Celula previzualizării: cea cerută, ori mai mare, cât grila să aibă cel mult LATURA_PREVIZ pe latura mare.
    const cp = Math.max(c.celula, Math.max(cutie.marime[0], cutie.marime[1]) / LATURA_PREVIZ);
    const f = campConservativ(c.retea, c.asezare, cp), fe = c.felie;
    const v = fe ? Float32Array.from(f.v, (x) => (x === x ? zFelie(x, fe) : NaN)) : f.v;
    const umbrit = umbreste(v, f.nx, f.ny, cp);
    return {
      raspuns: { tip: 'previzualizare', ok: true, ...g, marime: cutie.marime, umbrit, celulaPreviz: cp, z: intervalZ(v) },
      transfer: [umbrit.rgba.buffer],
    };
  }
  if (c.tip === 'imparte') {
    if (!(Number.isInteger(c.banda) && c.banda >= 1)) return { raspuns: { tip: 'imparte', ok: false, motiv: 'banda' }, transfer: [] };
    const benzi = imparteBenzi(c.retea, p, cutie.min, c.celula, g.nx, g.ny, c.banda);
    return { raspuns: { tip: 'imparte', ok: true, ...g, min: cutie.min, marime: cutie.marime, benzi }, transfer: benzi.map((b) => b.buffer) };
  }
  if (!(Number.isInteger(c.j0) && Number.isInteger(c.j1) && c.j0 >= 0 && c.j0 < c.j1 && c.j1 <= g.ny)) {
    return { raspuns: { tip: c.tip, ok: false, motiv: 'banda' }, transfer: [] };
  }
  if (c.tip === 'ascunse') {
    const v = ascunseBanda(c.retea, p, cutie.min, c.celula, g.nx, c.j0, c.j1, c.felie);
    return { raspuns: { tip: 'ascunse', ok: true, ...g, j0: c.j0, j1: c.j1, v }, transfer: [v.buffer] };
  }
  const v = campBanda(c.retea, p, cutie.min, c.celula, g.nx, c.j0, c.j1);
  return { raspuns: { tip: 'camp', ok: true, ...g, marime: cutie.marime, j0: c.j0, j1: c.j1, v }, transfer: [v.buffer] };
}
