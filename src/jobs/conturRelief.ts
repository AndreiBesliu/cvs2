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

/**
 * Pragul câmpului: o celulă e în zonă când câmpul ei e cel puțin atât (în afara grilei, câmpul e 0, deci afară). E chiar un
 * număr float32 (19.1↑m-4): câmpul stă într-un `Float32Array`, iar 1e-6 scris acolo s-ar rotunji puțin sub 1e-6, deci o celulă
 * exact la limită (câmpul chiar PRAG) ar ieși afară. Rotunjirea la float32 e monotonă, deci orice valoare ≥ PRAG rămâne ≥ PRAG.
 */
const PRAG = Math.fround(1e-6);

/**
 * Valoarea câmpului unei celule din zonă (19.1↑m-4). Marginea dintre o celulă din zonă și o vecină din afară se pune prin
 * interpolarea liniară a câmpului între centrele lor, deci câmpul celulei din zonă trebuie să fie marja termenului pe care
 * îl încalcă vecina: la interval, z − jos spre o vecină prea joasă și sus − z spre una prea înaltă. Cu min(z − jos, sus − z),
 * un platou exact la „sus” ar fi avut câmpul PRAG și și-ar fi pus marginea spre o vecină prea joasă în centrul celulei, nu
 * acolo unde rampa dintre centre trece de „jos”. Marginea grilei închide conturul singură (19.1↑m-5, vezi `cai`): o celulă
 * din zonă fără vecine din afară își păstrează marja, oricât de mică.
 */
/** Cele patru vecine din grilă ale celulei k (−1 dincolo de margine). */
function vecine(k: number, nx: number, ny: number): readonly number[] {
  const i = k % nx, j = (k - i) / nx;
  return [i > 0 ? k - 1 : -1, i + 1 < nx ? k + 1 : -1, j > 0 ? k - nx : -1, j + 1 < ny ? k + nx : -1];
}

/**
 * Câmpul intervalului: ≥ PRAG exact când jos + PRAG ≤ z ≤ sus, cu valoarea celulelor din zonă după termenul încălcat de
 * vecinele lor (vezi mai sus). Limitele se iau ca float32, cum stau înălțimile compusului (19.1↑m-4): un platou la 1,1
 * (în float32, puțin peste 1,1) e cuprins de „Până la 1,1”.
 */
function campInterval(z: ArrayLike<number>, nx: number, ny: number, jos: number, sus: number | null): Float32Array {
  const n = nx * ny, f = new Float32Array(n), josF = Math.fround(jos), susF = sus === null ? null : Math.fround(sus);
  const deJos = (k: number): number => z[k]! - josF;
  const deSus = (k: number): number => (susF === null ? Infinity : susF - z[k]! + PRAG);
  const inZona = (k: number): boolean => deJos(k) >= PRAG && deSus(k) >= PRAG;
  for (let k = 0; k < n; k++) {
    const a = deJos(k), b = deSus(k);
    if (a < PRAG || b < PRAG) { f[k] = Math.min(a, b); continue; }
    let v = Infinity;
    for (const w of vecine(k, nx, ny)) {
      if (w < 0 || inZona(w)) continue;
      if (deJos(w) < PRAG) v = Math.min(v, a);
      if (deSus(w) < PRAG) v = Math.min(v, b);
    }
    f[k] = v === Infinity ? Math.min(a, b) : v;
  }
  return f;
}

/**
 * Câmpul baghetei: pe zona legată de (i, j) (laturile vecine, cu marja ≥ 0), marja + PRAG (deci ≥ PRAG, cu marginea
 * interpolată spre celulele din afara toleranței); celulele în toleranță, dar nelegate, −t (afară, cu marginea la jumătatea
 * drumului); restul, marja (negativă). Marja e t − |z − z0| plus o jumătate de ulp float32 al înălțimilor (19.1↑m-5):
 * înălțimile stau în float32, deci o toleranță scrisă zecimal (0,1 între platourile de 1,0 și 1,1) nu cade sub diferența
 * lor rotunjită, iar toleranța 0 ia tot platoul apăsat.
 */
function campBagheta(z: ArrayLike<number>, nx: number, ny: number, i0: number, j0: number, t: number): { f: Float32Array; celule: number } {
  const n = nx * ny, z0 = z[j0 * nx + i0]!, f = new Float32Array(n), legat = new Uint8Array(n);
  const marja = (k: number): number => t - Math.abs(z[k]! - z0) + Math.max(Math.abs(z[k]!), Math.abs(z0)) * 2 ** -23;
  const stiva = [j0 * nx + i0];
  legat[j0 * nx + i0] = 1;
  let celule = 0;
  while (stiva.length > 0) {
    const k = stiva.pop()!;
    celule++;
    for (const v of vecine(k, nx, ny)) if (v >= 0 && legat[v] === 0 && marja(v) >= 0) { legat[v] = 1; stiva.push(v); }
  }
  for (let k = 0; k < n; k++) {
    const d = marja(k);
    f[k] = legat[k] === 1 ? d + PRAG : d >= 0 ? -t : d;
  }
  return { f, celule };
}

/**
 * Buclele câmpului, cu punctele de dincolo de margine aduse pe marginea grilei, ca linii și cubice în mm. Pragul
 * conturului e PRAG / 2, iar celulele din afară sunt coborâte la cel mult 0 (19.1↑m-5): în afara grilei câmpul e 0, deci o
 * celulă din zonă de pe margine, oricât de mică i-ar fi marja (≥ PRAG), își închide conturul pe marginea grilei, nu în
 * centrul ei; între două celule ale grilei, marginea rămâne unde trece rampa lor de pragul zonei.
 */
function cai(f: Float32Array, nx: number, ny: number, c: number): ConturReliefRezultat {
  const m = new Float32Array(f.length);
  for (let k = 0; k < f.length; k++) m[k] = f[k]! >= PRAG ? f[k]! : Math.min(f[k]!, 0);
  const bucle = contururi(m, nx, ny, PRAG / 2);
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
    const f = campInterval(z, nx, ny, jos, sus);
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
