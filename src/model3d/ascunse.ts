/**
 * Ce e ascuns de sus într-un model 3D (ADR 0393 §1–§2, felia 21.B↑a): pe linia verticală prin centrul fiecărei celule a câmpului
 * conservativ, aerul de sub suprafața văzută de sus pe care modelul nu-l umple (sub borul unei ciuperci, sub tăblia unei mese,
 * jumătatea de jos a unei sfere, o gaură orizontală). Acolo o freză de 3 axe lasă lemn plin, oricare ar fi.
 *
 * - **Trecerile:** un triunghi (vârfurile așezate ca la câmp, `punctAsezat`, minus originea) se ia doar dacă proiecția lui pe XY are
 *   arie nenulă și conține centrul după **regula marginii**: semnul exact al lui `orient2d`, iar un centru chiar pe o muchie sau
 *   într-un vârf e al triunghiului doar dacă, deplasat infinitezimal cu (ε, η), 0 < η ≪ ε, ar fi strict înăuntru. Vârfurile comune
 *   sunt aceleași numere, deci pe o rețea închisă fiecare strat al suprafeței se trece exact o dată, iar silueta de două ori sau
 *   deloc.
 * - **Înfășurarea:** un triunghi văzut de sus în sens trigonometric (normala în sus) e o intrare (+1), unul în sens orar o ieșire
 *   (−1). Coborând de la cea mai înaltă trecere, plinul e unde suma e pozitivă: așa merg și corpurile închise care se suprapun.
 *   La aceeași cotă, intrările se iau întâi (două corpuri care se ating dau oricum un aer de lungime 0).
 * - **Verificarea pe coloană:** suma nu e niciodată negativă și revine la 0 sub ultima trecere; altfel se încearcă cu semnele
 *   întoarse (o rețea cu normalele înăuntru); altfel coloana e nejudecată (`NEJUDECAT`).
 * - **Aerul:** lungimea în care suma e 0, de la cea mai înaltă trecere până la baza modelului (Z = 0 după așezare).
 * - **Pe o felie** (ADR 0394 §4, felia 21.C↑c-4): placa feliei ține doar Z din fereastra [jos, sus], deci aerul e doar cel din
 *   ea; o coloană fără trecere sau nejudecată rămâne la fel. Fără fereastră, aerul de până acum, bit cu bit.
 *
 * Fără stare, pe benzi de rânduri, ca `campBanda`: aceeași celulă, aceeași așezare, aceeași origine, deci aceeași grilă. Doar
 * `orient2d` (aritmetică exactă) și + − × ÷, deci aceeași valoare în Node și în browser.
 */
import { orient2d } from 'robust-predicates';
import { cutieAsezata, pregateste, punctAsezat, type Asezare3D, type AsezarePregatita } from './asezare.ts';
import { grilaModel } from './camp.ts';
import type { FereastraFelie } from '../model/fereastraFelie.ts';

/** Valoarea unei coloane care nu se închide (rețea deschisă, normale amestecate). */
export const NEJUDECAT = -1;
/** Sub cât aer (mm, pe foaie) nu se colorează nimic (ADR 0393 §1). */
export const PRAG_ASCUNS = 0.05;

/** Produsul vectorial (b − a) × (c − a), cu semnul exact: pozitiv în sens trigonometric (y în sus). */
function cruce(ax: number, ay: number, bx: number, by: number, cx: number, cy: number): number {
  // `orient2d` din robust-predicates dă semnul invers (pozitiv în sens orar, cu y în sus): se întoarce aici, o singură dată.
  return -orient2d(ax, ay, bx, by, cx, cy);
}

/** Muchia de direcție (dx, dy) își ia punctele de pe ea: punctul deplasat cu (ε, η), 0 < η ≪ ε, e strict la stânga ei. */
function iaMuchia(dx: number, dy: number): boolean {
  return dy < 0 || (dy === 0 && dx > 0);
}

/** Centrul (x, y) e în triunghiul trigonometric (a, b, c), după regula marginii. */
function inTriunghi(ax: number, ay: number, bx: number, by: number, cx: number, cy: number, x: number, y: number): boolean {
  const e0 = cruce(ax, ay, bx, by, x, y);
  if (e0 < 0 || (e0 === 0 && !iaMuchia(bx - ax, by - ay))) return false;
  const e1 = cruce(bx, by, cx, cy, x, y);
  if (e1 < 0 || (e1 === 0 && !iaMuchia(cx - bx, cy - by))) return false;
  const e2 = cruce(cx, cy, ax, ay, x, y);
  return !(e2 < 0 || (e2 === 0 && !iaMuchia(ax - cx, ay - cy)));
}

/** Trecerile unei benzi: celula (în bandă), cota și semnul, în tablouri care cresc. */
class Treceri {
  n = 0;
  celula = new Int32Array(1024);
  z = new Float64Array(1024);
  semn = new Int8Array(1024);
  pune(k: number, z: number, s: number): void {
    if (this.n === this.celula.length) {
      const m = 2 * this.n, c = new Int32Array(m), zz = new Float64Array(m), ss = new Int8Array(m);
      c.set(this.celula); zz.set(this.z); ss.set(this.semn);
      this.celula = c; this.z = zz; this.semn = ss;
    }
    this.celula[this.n] = k; this.z[this.n] = z; this.semn[this.n] = s; this.n++;
  }
}

const A = new Float64Array(9);

/** Cât din [a, b] (a ≤ b) cade în fereastra `f`; fără fereastră, b − a, cu aceeași scădere ca înainte. */
function lungime(a: number, b: number, f: FereastraFelie | undefined): number {
  return f ? Math.max(0, Math.min(b, f.sus) - Math.max(a, f.jos)) : b - a;
}

/**
 * Aerul coloanei, din trecerile ei (cotele `z`, semnele `s`, ordonate de sus în jos, cu intrările întâi la aceeași cotă) și semnul
 * `semn` (1 sau −1); `null` dacă înfășurarea iese negativă sau nu revine la 0. Cu fereastra `f` a unei felii, doar aerul din ea.
 */
function aerColoana(z: ArrayLike<number>, s: ArrayLike<number>, n: number, semn: number, f?: FereastraFelie): number | null {
  let w = 0, aer = 0;
  for (let k = 0; k < n; k++) {
    if (k > 0 && w === 0) aer += lungime(z[k]!, z[k - 1]!, f);
    w += semn * s[k]!;
    if (w < 0) return null;
  }
  if (w !== 0) return null;
  return aer + (z[n - 1]! > 0 ? lungime(0, z[n - 1]!, f) : 0);
}

/**
 * Rândurile [j0, j1) ale ascunsului (`v[(j − j0) · nx + i]`, j în sus), la celula `c`, cu originea `origine` (colțul de jos al
 * cutiei așezate, ca la `campBanda`): NaN unde linia prin centru nu atinge rețeaua, `NEJUDECAT` unde coloana nu se închide,
 * altfel aerul (mm); cu fereastra `felie` (Z ca în câmp), doar aerul din ea.
 */
export function ascunseBanda(
  T: Float32Array, p: AsezarePregatita, origine: readonly [number, number, number], c: number, nx: number, j0: number, j1: number,
  felie?: FereastraFelie,
): Float32Array<ArrayBuffer> {
  const tr = new Treceri(), ox = origine[0], oy = origine[1], oz = origine[2];
  for (let o = 0; o < T.length; o += 9) {
    for (let q = 0; q < 3; q++) {
      punctAsezat(p, T[o + 3 * q]!, T[o + 3 * q + 1]!, T[o + 3 * q + 2]!, A, 3 * q);
      A[3 * q] = A[3 * q]! - ox + 0; A[3 * q + 1] = A[3 * q + 1]! - oy + 0; A[3 * q + 2] = A[3 * q + 2]! - oz + 0;
    }
    let ax = A[0]!, ay = A[1]!, az = A[2]!, bx = A[3]!, by = A[4]!, bz = A[5]!, cx = A[6]!, cy = A[7]!, cz = A[8]!;
    const arie = cruce(ax, ay, bx, by, cx, cy);
    if (arie === 0) continue;
    const s = arie > 0 ? 1 : -1;
    if (s < 0) { const tx = bx, ty = by, tz = bz; bx = cx; by = cy; bz = cz; cx = tx; cy = ty; cz = tz; }
    // Centrele din cutia triunghiului: x = (i + ½) · c în [xmin, xmax].
    const xmin = Math.min(ax, bx, cx), xmax = Math.max(ax, bx, cx), ymin = Math.min(ay, by, cy), ymax = Math.max(ay, by, cy);
    const ia = Math.max(0, Math.ceil(xmin / c - 0.5) - 1), ib = Math.min(nx - 1, Math.floor(xmax / c - 0.5) + 1);
    const ja = Math.max(j0, Math.ceil(ymin / c - 0.5) - 1), jb = Math.min(j1 - 1, Math.floor(ymax / c - 0.5) + 1);
    if (ia > ib || ja > jb) continue;
    const A2 = Math.abs(arie);
    for (let j = ja; j <= jb; j++) {
      const y = (j + 0.5) * c;
      if (y < ymin || y > ymax) continue;
      for (let i = ia; i <= ib; i++) {
        const x = (i + 0.5) * c;
        if (x < xmin || x > xmax || !inTriunghi(ax, ay, bx, by, cx, cy, x, y)) continue;
        // Cota în centru, din coordonatele baricentrice (în dublă precizie, fără exactitate: e o lungime, nu o decizie).
        // Scrisă față de vârful a: pe o față orizontală, cota e chiar a ei (două corpuri care se ating nu lasă un aer de 1e-16).
        const wb = cruce(cx, cy, ax, ay, x, y) / A2, wc = cruce(ax, ay, bx, by, x, y) / A2;
        tr.pune((j - j0) * nx + i, az + wb * (bz - az) + wc * (cz - az), s);
      }
    }
  }
  // Trecerile pe celule (sortarea prin numărare), apoi fiecare coloană, de sus în jos.
  const n = nx * (j1 - j0), start = new Int32Array(n + 1);
  for (let k = 0; k < tr.n; k++) start[tr.celula[k]! + 1]!++;
  for (let k = 0; k < n; k++) start[k + 1] = start[k + 1]! + start[k]!;
  const pus = start.slice(0, n), ordine = new Int32Array(tr.n);
  for (let k = 0; k < tr.n; k++) ordine[pus[tr.celula[k]!]!++] = k;
  const v = new Float32Array(n).fill(NaN);
  let zs = new Float64Array(16), ss = new Int8Array(16);
  for (let k = 0; k < n; k++) {
    const a = start[k]!, m = start[k + 1]! - a;
    if (m === 0) continue;
    if (m > zs.length) { zs = new Float64Array(2 * m); ss = new Int8Array(2 * m); }
    // Inserția: cota descrescător; la aceeași cotă, intrarea (+1) întâi.
    for (let q = 0; q < m; q++) {
      const t = ordine[a + q]!, z = tr.z[t]!, s = tr.semn[t]!;
      let u = q;
      while (u > 0 && (zs[u - 1]! < z || (zs[u - 1]! === z && ss[u - 1]! < s))) { zs[u] = zs[u - 1]!; ss[u] = ss[u - 1]!; u--; }
      zs[u] = z; ss[u] = s;
    }
    const aer = aerColoana(zs, ss, m, 1, felie) ?? aerColoana(zs, ss, m, -1, felie);
    v[k] = aer === null ? NEJUDECAT : aer;
  }
  return v;
}

/** Ascunsul întreg al unei rețele (rețele mici și probe; cele mari se cer pe benzi, în workerul modelului); pe o felie, din fereastra ei. */
export function ascunse(T: Float32Array, a: Asezare3D, c: number, felie?: FereastraFelie): { readonly nx: number; readonly ny: number; readonly v: Float32Array<ArrayBuffer> } {
  const p = pregateste(a), cutie = cutieAsezata(T, p), g = grilaModel(cutie.marime, c);
  return { ...g, v: ascunseBanda(T, p, cutie.min, c, g.nx, 0, g.ny, felie) };
}

/** Numerele ascunsului: aria (mm²) și volumul (mm³) celulelor cu aer peste prag, celulele nejudecate (scara s a elementului). */
export function numereAscunse(v: ArrayLike<number>, c: number, s = 1): { readonly aria: number; readonly volum: number; readonly nejudecate: number } {
  const prag = PRAG_ASCUNS / s;
  let n = 0, aer = 0, nej = 0;
  for (let k = 0; k < v.length; k++) {
    const x = v[k]!;
    if (x === NEJUDECAT) nej++;
    else if (x > prag) { n++; aer += x; }
  }
  const a = c * c * s * s;
  return { aria: n * a, volum: aer * a * s, nejudecate: nej };
}
