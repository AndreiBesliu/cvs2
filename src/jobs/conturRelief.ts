/**
 * Conturul vectorial al reliefului (ADR 0328, felia 19.1↑m-1; rândul 69 din prag): pe un interval de înălțime (jos < z ≤ sus,
 * fără `sus`, tot ce e peste `jos`) sau din baghetă (zona legată, prin laturi, de celula apăsată, cu înălțimea la cel mult
 * toleranța față de a ei). Câmpul se face din compusul reliefului, iar buclele și curbele, cu nucleul trasării (ADR 0220):
 * pătratele mergătoare cu interpolarea liniară între centrele celulelor, apoi liniile și cubicele pe treapta „fidel”. Pur,
 * chemat de workerul reliefului; `src/relief` nu importă trasarea (regula `relief-doar-model-geom`), deci modulul stă aici.
 *
 * Coordonatele ies în mm, în sistemul grilei (originea în colțul stânga-jos, j în sus, centrul celulei (i, j) la
 * ((i + ½)·c, (j + ½)·c)), cum le primește aplicația ca să le pună pe foaie cu matricea reliefului. Un contur care atinge
 * marginea grilei se închide pe ea, nu la o jumătate de celulă dincolo.
 */
import { contururi, curbeleBuclei, PLAFON_TRASARE, TREPTE } from '../trasare/trasare.ts';

type Punct = { readonly x: number; readonly y: number };
/**
 * Un contur închis, din linii și cubice, în mm: aceeași formă ca `Contur` din geometrie (un vârf și segmentul care pleacă din
 * el), scrisă aici fiindcă bazinul nu importă geometria (regula `bazinul-fara-interfata`); aplicația îl primește ca `Contur`.
 */
export type ConturGrila = {
  readonly inchis: true;
  readonly varfuri: readonly { readonly p: Punct; readonly s: { readonly tip: 'L' } | { readonly tip: 'C'; readonly c1: Punct; readonly c2: Punct } }[];
};

export type CerereContur =
  /** Celulele cu jos < z ≤ sus (fără `sus`, doar jos < z), în mm, ca în compus (deasupra planului zero). */
  | { readonly fel: 'interval'; readonly jos: number; readonly sus: number | null }
  /** Zona legată de celula (i, j), cu |z − z(i, j)| ≤ toleranța (mm). */
  | { readonly fel: 'bagheta'; readonly i: number; readonly j: number; readonly toleranta: number };

export type ConturReliefRezultat =
  /** `abatere`: cea mai mare depărtare a curbelor de buclele nivelului, în mm; `celule`: câte celule cuprinde zona. */
  | { readonly ok: true; readonly contururi: readonly ConturGrila[]; readonly abatere: number; readonly celule: number }
  | { readonly ok: false; readonly cod: 'interval' | 'toleranta' | 'punct' | 'gol' | 'prea-multe' };

/** Pragul câmpului: o celulă e în zonă când câmpul ei e cel puțin atât (în afara grilei, câmpul e 0, deci afară). */
const PRAG = 1e-6;

/** Câmpul intervalului: min(z − jos, sus − z + PRAG), deci ≥ PRAG exact când jos + PRAG ≤ z ≤ sus. */
function campInterval(z: ArrayLike<number>, n: number, jos: number, sus: number | null): Float32Array {
  const f = new Float32Array(n);
  for (let k = 0; k < n; k++) {
    const v = z[k]!;
    f[k] = sus === null ? v - jos : Math.min(v - jos, sus - v + PRAG);
  }
  return f;
}

/**
 * Câmpul baghetei: pe zona legată de (i, j) (laturile vecine, |z − z0| ≤ t), t − |z − z0| + PRAG (deci ≥ PRAG, cu marginea
 * interpolată spre celulele din afara toleranței); celulele în toleranță, dar nelegate, −t (afară, cu marginea la jumătatea
 * drumului); restul, t − |z − z0| (sub PRAG).
 */
function campBagheta(z: ArrayLike<number>, nx: number, ny: number, i0: number, j0: number, t: number): { f: Float32Array; celule: number } {
  const n = nx * ny, z0 = z[j0 * nx + i0]!, f = new Float32Array(n), legat = new Uint8Array(n);
  const inTol = (k: number): boolean => Math.abs(z[k]! - z0) <= t;
  const stiva = [j0 * nx + i0];
  legat[j0 * nx + i0] = 1;
  let celule = 0;
  while (stiva.length > 0) {
    const k = stiva.pop()!;
    celule++;
    const i = k % nx, j = (k - i) / nx;
    const vecini = [i > 0 ? k - 1 : -1, i + 1 < nx ? k + 1 : -1, j > 0 ? k - nx : -1, j + 1 < ny ? k + nx : -1];
    for (const v of vecini) if (v >= 0 && legat[v] === 0 && inTol(v)) { legat[v] = 1; stiva.push(v); }
  }
  for (let k = 0; k < n; k++) {
    const d = t - Math.abs(z[k]! - z0);
    f[k] = legat[k] === 1 ? d + PRAG : d >= 0 ? -t : d;
  }
  return { f, celule };
}

/** Buclele câmpului, cu punctele de dincolo de margine aduse pe marginea grilei, ca linii și cubice în mm. */
function cai(f: Float32Array, nx: number, ny: number, c: number): ConturReliefRezultat {
  const bucle = contururi(f, nx, ny, PRAG);
  if (bucle.length === 0) return { ok: false, cod: 'gol' };
  if (bucle.length > PLAFON_TRASARE.contururi) return { ok: false, cod: 'prea-multe' };
  const { eps, tau, colt } = TREPTE.fidel;
  const out: ConturGrila[] = [];
  let abatere = 0, varfuri = 0;
  for (const b of bucle) {
    for (let q = 0; q < b.length; q += 2) {
      b[q] = Math.min(nx, Math.max(0, b[q]!));
      b[q + 1] = Math.min(ny, Math.max(0, b[q + 1]!));
    }
    const r = curbeleBuclei(b, eps, tau, colt);
    abatere = Math.max(abatere, r.abatere);
    varfuri += r.bucati.length;
    if (varfuri > PLAFON_TRASARE.varfuri) return { ok: false, cod: 'prea-multe' };
    const v: ConturGrila['varfuri'][number][] = r.bucati.map((x) => ({
      p: { x: x.x * c, y: x.y * c },
      s: x.tip === 1 ? { tip: 'C', c1: { x: x.c1x * c, y: x.c1y * c }, c2: { x: x.c2x * c, y: x.c2y * c } } : { tip: 'L' },
    }));
    if (v.length >= 2) out.push({ inchis: true, varfuri: v });
  }
  return out.length === 0 ? { ok: false, cod: 'gol' } : { ok: true, contururi: out, abatere: abatere * c, celule: 0 };
}

/** Conturul vectorial al compusului `z` (nx × ny, celula `c` mm), pe cererea dată; sau refuzul, cu codul lui. */
export function conturRelief(z: ArrayLike<number>, nx: number, ny: number, c: number, cerere: CerereContur): ConturReliefRezultat {
  const n = nx * ny;
  if (cerere.fel === 'interval') {
    const { jos, sus } = cerere;
    if (!Number.isFinite(jos) || (sus !== null && (!Number.isFinite(sus) || sus <= jos))) return { ok: false, cod: 'interval' };
    const f = campInterval(z, n, jos, sus);
    let celule = 0;
    for (let k = 0; k < n; k++) if (f[k]! >= PRAG) celule++;
    if (celule === 0) return { ok: false, cod: 'gol' };
    const r = cai(f, nx, ny, c);
    return r.ok ? { ...r, celule } : r;
  }
  const { i, j, toleranta: t } = cerere;
  if (!Number.isFinite(t) || t < 0) return { ok: false, cod: 'toleranta' };
  if (!Number.isInteger(i) || !Number.isInteger(j) || i < 0 || j < 0 || i >= nx || j >= ny) return { ok: false, cod: 'punct' };
  const { f, celule } = campBagheta(z, nx, ny, i, j, t);
  const r = cai(f, nx, ny, c);
  return r.ok ? { ...r, celule } : r;
}
