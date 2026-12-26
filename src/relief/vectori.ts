/**
 * Relieful din vectori (ADR 0380, felia 21.E↑): din vectori de pe foaie și un profil desenat (`profilGrafic.ts`), un strat nou
 * pe grila reliefului ales, cu golul unde profilul nu ajunge.
 *
 * - **Extrudarea** (§2): profilul de-a lungul unei căi. s e distanța semnată de la centrul celulei la cale, pozitivă la stânga
 *   căii (pe foaie, privind în sensul ei) sau, la o cale închisă, înăuntrul ei (par-impar, ca stratul din formă). Așezarea dă
 *   u: centrat u = W/2 − s, la stânga u = s, la dreapta u = −s. Colțurile: „în colț” (pe partea din afară, distanța la tangenta
 *   laturii pe a cărei parte a bisectoarei cade punctul, adică cea mai mare dintre cele două: o ramă îmbinată pe bisectoare;
 *   peste limita colțului, rotunjit) sau „rotunjite” (distanța la vârf). Capetele unei căi deschise: „drepte” (nimic în
 *   spatele capătului) sau „rotunjite”. Stratul e unirea benzilor părților căii (laturile, vârfurile, capetele): dintre
 *   părțile care acoperă celula câștigă cea mai apropiată (precizarea din 26.12).
 * - **Spin** (§3): profilul rotit în jurul axei verticale prin originea lui (capătul din stânga al bazei): z = h(r), pe 360° sau
 *   într-un sector (de la X-ul foii, în sens trigonometric).
 * - **Turn** (§4): forma strunjită culcată, cu axa pe baza profilului: z = √(r(u)² − v²).
 * - **Două șine** (§5): profilul întins între două căi (`sine.ts`).
 *
 * Totul se socotește în grila reliefului la scara foii (ca stratul din formă, ADR 0325 §1): vectorii, de pe foaie, intră prin
 * G = s · M⁻¹ (`spreGrila`), o mișcare rigidă (cu oglindă, dacă relieful e oglindit), deci distanțele sunt cele de pe foaie.
 * Doar + − × ÷, √ și comparații; sin și cos din seriile nucleului (`sinCosGrade`): aceeași hartă în Node și în browser. Pur.
 */
import type { Contur, Punct, Segment } from '../geom/conturBaza.ts';
import { inversa } from '../geom/inversa.ts';
import { esteSimilitudine, TOLERANTA_SIMILITUDINE_LUME, type Matrice } from '../geom/matrice.ts';
import { mascaForma, sinCosGrade, TOLERANTA_CUBICE, type GrilaForma } from './forme.ts';
import { inaltimeProfil, profilGrafic, type CodProfil, type ProfilGrafic } from './profilGrafic.ts';
import { sine, type InaltimeSine } from './sine.ts';

/** Unde stă profilul față de cale: centrat, la stânga (înăuntru, la o cale închisă) sau la dreapta (în afară). */
export type AsezareProfil = 'mijloc' | 'stanga' | 'dreapta';
export type ColturiCale = 'ascutite' | 'rotunjite';
export type CapeteCale = 'drepte' | 'rotunjite';

/** Înălțimea stratului: z = min(start + scara · h, limita). */
export type InaltimeVectori = { readonly start: number; readonly scara: number; readonly limita?: number };

/** Ce face stratul; vectorii sunt pe foaie (coordonatele lumii, în mm). */
export type Vectori = InaltimeVectori & (
  | {
    readonly fel: 'extrudare'; readonly cale: Contur; readonly profil: Contur;
    readonly asezare: AsezareProfil; readonly colturi: ColturiCale; readonly capete: CapeteCale;
  }
  /** `sector`: de la unghiul `de` la unghiul `la`, în grade, de la X-ul foii, în sens trigonometric; lipsă, pe 360°. */
  | { readonly fel: 'spin'; readonly profil: Contur; readonly sector?: { readonly de: number; readonly la: number } }
  | { readonly fel: 'turn'; readonly profil: Contur }
  /** Două șine (§5): profilul întins între `sina1` (w = 0) și `sina2` (w = 1), căi deschise; înălțimea scalată sau păstrată. */
  | { readonly fel: 'sine'; readonly sina1: Contur; readonly sina2: Contur; readonly profil: Contur; readonly inaltimeSine: InaltimeSine }
);

export type FelVectori = Vectori['fel'];

/** De ce nu se face stratul: codul (tradus de panou) și motivul, în română (pentru jurnal și probe). */
export type CodVectori = CodProfil | 'inaltime' | 'cale-puncte' | 'cale-laturi' | 'sector-numere' | 'sector-gol' | 'sina-inchisa' | 'sina-lungime' | 'gol';

export type StratVectori =
  | { readonly ok: true; readonly valori: Float32Array; readonly celule: number }
  | { readonly ok: false; readonly cod: CodVectori; readonly motiv: string };

/** Lungimea colțului peste care un colț „în colț” se rotunjește, în lățimi (ca limita din SVG): t_in · t_out < −0,98. */
export const LIMITA_COLT = 10;
const COS_LIMITA = 1 - 2 / (LIMITA_COLT * LIMITA_COLT);

/**
 * Matricea care duce vectorii de pe foaie în grila reliefului cu matricea `m`, la scara foii: G = s · M⁻¹ (s, scara lui M), o
 * mișcare rigidă. Null pentru o matrice care nu e similitudine (un relief nu se înclină, ADR 0310 §1): un arc n-ar trece exact.
 */
export function spreGrila(m: Matrice): Matrice | null {
  const inv = esteSimilitudine(m, TOLERANTA_SIMILITUDINE_LUME) ? inversa(m) : null;
  if (!inv) return null;
  const s = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c));
  return { a: s * inv.a, b: s * inv.b, c: s * inv.c, d: s * inv.d, e: s * inv.e, f: s * inv.f };
}

const aplica = (G: Matrice, p: Punct): Punct => ({ x: G.a * p.x + G.c * p.y + G.e, y: G.b * p.x + G.d * p.y + G.f });

/** Conturul prin G (rigidă): vârfurile și punctele de control duse, bulge-ul întors sub o oglindă. */
function prinG(c: Contur, G: Matrice): Contur {
  const semn = G.a * G.d - G.b * G.c < 0 ? -1 : 1;
  return {
    inchis: c.inchis,
    varfuri: c.varfuri.map((v) => {
      const s: Segment = v.s.tip === 'A' ? { tip: 'A', bulge: semn * v.s.bulge } : v.s.tip === 'C' ? { tip: 'C', c1: aplica(G, v.s.c1), c2: aplica(G, v.s.c2) } : { tip: 'L' };
      return { p: aplica(G, v.p), s };
    }),
  };
}

/** De ce nu se poate cu această înălțime, sau null. */
export function motivInaltime(o: InaltimeVectori): string | null {
  if (!Number.isFinite(o.start)) return 'înălțimea de start trebuie să fie un număr';
  if (!(Number.isFinite(o.scara) && o.scara > 0)) return 'scara trebuie să fie un număr pozitiv';
  if (o.limita !== undefined && !Number.isFinite(o.limita)) return 'limita trebuie să fie un număr';
  return null;
}

/**
 * O latură a căii, în sensul ei: linia de la a la b (tangenta t), sau arcul de la a la b, cu centrul c, raza r, sensul (`trig`)
 * și baleiajul peste π (`mare`).
 */
type Latura =
  | { readonly arc: false; readonly ax: number; readonly ay: number; readonly bx: number; readonly by: number; readonly tx: number; readonly ty: number }
  | {
    readonly arc: true; readonly ax: number; readonly ay: number; readonly bx: number; readonly by: number;
    readonly cx: number; readonly cy: number; readonly r: number; readonly trig: boolean; readonly mare: boolean;
  };

/** Laturile căii, în sensul ei (cubicele aplatizate la 0,001 mm, ca stratul din formă); cele fără lungime, sărite. */
function laturiCale(c: Contur): Latura[] {
  const out: Latura[] = [];
  const linie = (ax: number, ay: number, bx: number, by: number): void => {
    const dx = bx - ax, dy = by - ay, l = Math.sqrt(dx * dx + dy * dy);
    if (l > 0) out.push({ arc: false, ax, ay, bx, by, tx: dx / l, ty: dy / l });
  };
  const n = c.varfuri.length, m = c.inchis ? n : n - 1;
  for (let i = 0; i < m; i++) {
    const va = c.varfuri[i]!, a = va.p, b = c.varfuri[(i + 1) % n]!.p, s = va.s;
    if (s.tip === 'L') { linie(a.x, a.y, b.x, b.y); continue; }
    if (s.tip === 'A') {
      const beta = s.bulge;
      if (!(Math.abs(beta) > 1e-12) || (a.x === b.x && a.y === b.y)) { linie(a.x, a.y, b.x, b.y); continue; }
      const dx = b.x - a.x, dy = b.y - a.y, f = (1 - beta * beta) / (4 * beta);
      const cx = (a.x + b.x) / 2 - f * dy, cy = (a.y + b.y) / 2 + f * dx;
      const r = (Math.sqrt(dx * dx + dy * dy) * (1 + beta * beta)) / (4 * Math.abs(beta));
      out.push({ arc: true, ax: a.x, ay: a.y, bx: b.x, by: b.y, cx, cy, r, trig: beta > 0, mare: Math.abs(beta) > 1 });
      continue;
    }
    const p0 = a, p1 = s.c1, p2 = s.c2, p3 = b;
    const m1x = p0.x - 2 * p1.x + p2.x, m1y = p0.y - 2 * p1.y + p2.y, m2x = p1.x - 2 * p2.x + p3.x, m2y = p1.y - 2 * p2.y + p3.y;
    const M = Math.sqrt(Math.max(m1x * m1x + m1y * m1y, m2x * m2x + m2y * m2y));
    const k = Math.max(1, Math.ceil(Math.sqrt((0.75 * M) / TOLERANTA_CUBICE)));
    let px = p0.x, py = p0.y;
    for (let q = 1; q <= k; q++) {
      const t = q / k, u = 1 - t;
      const x = q === k ? p3.x : u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x;
      const y = q === k ? p3.y : u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y;
      linie(px, py, x, y);
      px = x; py = y;
    }
  }
  return out;
}

/** Direcția (vx, vy), dinspre centru, e pe arc? (arcul trecut în sens trigonometric, ca la stratul din formă) */
function peArc(l: Extract<Latura, { arc: true }>, vx: number, vy: number): boolean {
  const [px, py, qx, qy] = l.trig ? [l.ax, l.ay, l.bx, l.by] : [l.bx, l.by, l.ax, l.ay];
  const ux = px - l.cx, uy = py - l.cy, wx = qx - l.cx, wy = qy - l.cy;
  if (!l.mare) return ux * vy - uy * vx >= 0 && vx * wy - vy * wx >= 0;
  return !(wx * vy - wy * vx > 0 && vx * uy - vy * ux > 0);
}

/** Distanța de la (px, py) la latură. */
function distanta(l: Latura, px: number, py: number): number {
  if (l.arc) {
    const vx = px - l.cx, vy = py - l.cy, rho = Math.sqrt(vx * vx + vy * vy);
    if (rho === 0) return l.r;
    if (peArc(l, vx, vy)) return Math.abs(rho - l.r);
    const ax = px - l.ax, ay = py - l.ay, bx = px - l.bx, by = py - l.by;
    return Math.sqrt(Math.min(ax * ax + ay * ay, bx * bx + by * by));
  }
  const dx = l.bx - l.ax, dy = l.by - l.ay, l2 = dx * dx + dy * dy;
  let t = ((px - l.ax) * dx + (py - l.ay) * dy) / l2;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  const ex = px - (l.ax + t * dx), ey = py - (l.ay + t * dy);
  return Math.sqrt(ex * ex + ey * ey);
}

/** Tangenta (unitară, în sensul căii) la începutul (`capat` = false) sau la capătul laturii. */
function tangenta(l: Latura, capat: boolean): readonly [number, number] {
  if (!l.arc) return [l.tx, l.ty];
  const x = (capat ? l.bx : l.ax) - l.cx, y = (capat ? l.by : l.ay) - l.cy, sg = l.trig ? 1 : -1;
  return [(-sg * y) / l.r, (sg * x) / l.r];
}

/** Cel mai mic bloc al arborelui (celule pe latură), sub care laturile se judecă pe celule. */
const BLOC_MIC = 8;

/**
 * Pentru fiecare bloc mic de celule, laturile care pot ajunge la `raza` de vreo celulă a lui (`frunza(i0, i1, j0, j1, laturi)`),
 * cu un arbore de blocuri, ca la stratul din formă: dintr-un bloc cu centrul o și jumătatea diagonalei h, o latură cu
 * d(o) > raza + h e departe de toate celulele lui; un bloc fără nicio latură aproape e sărit.
 */
function peBlocuri(
  g: GrilaForma, ls: readonly Latura[], raza: number, frunza: (i0: number, i1: number, j0: number, j1: number, laturi: Int32Array) => void,
): void {
  const { nx, ny, celula: c } = g;
  const toti = new Int32Array(ls.length);
  for (let k = 0; k < ls.length; k++) toti[k] = k;
  const bloc = (i0: number, i1: number, j0: number, j1: number, cand: Int32Array): void => {
    const ox = ((i0 + i1) / 2) * c, oy = ((j0 + j1) / 2) * c, hx = ((i1 - i0 - 1) / 2) * c, hy = ((j1 - j0 - 1) / 2) * c;
    const h = Math.sqrt(hx * hx + hy * hy);
    const dc = new Float64Array(cand.length);
    for (let k = 0; k < cand.length; k++) dc[k] = distanta(ls[cand[k]!]!, ox, oy);
    const prag = raza + h + 1e-9 * (1 + raza + h);
    let n = 0;
    for (let k = 0; k < cand.length; k++) if (dc[k]! <= prag) n++;
    if (n === 0) return;
    const rest = new Int32Array(n);
    for (let k = 0, q = 0; k < cand.length; k++) if (dc[k]! <= prag) rest[q++] = cand[k]!;
    if ((i1 - i0 <= BLOC_MIC && j1 - j0 <= BLOC_MIC) || rest.length <= 2) { frunza(i0, i1, j0, j1, rest); return; }
    const im = (i0 + i1) >> 1, jm = (j0 + j1) >> 1;
    if (i1 - i0 > 1 && j1 - j0 > 1) {
      bloc(i0, im, j0, jm, rest); bloc(im, i1, j0, jm, rest); bloc(i0, im, jm, j1, rest); bloc(im, i1, jm, j1, rest);
    } else if (i1 - i0 > 1) {
      bloc(i0, im, j0, j1, rest); bloc(im, i1, j0, j1, rest);
    } else {
      bloc(i0, i1, j0, jm, rest); bloc(i0, i1, jm, j1, rest);
    }
  };
  if (ls.length > 0) bloc(0, nx, 0, ny, toti);
}

/** Câte laturi a judecat extrudarea, pe câte celule (pentru proba costului: numărate, nu cronometrate); se adună la fiecare apel. */
export const statisticaExtrudare = { laturi: 0, celule: 0 };

/** z din h, cu startul, scara și limita; golul rămâne gol. */
function inaltime(o: InaltimeVectori, h: number): number {
  if (h !== h) return NaN;
  const z = o.start + o.scara * h, lim = o.limita ?? Infinity;
  return z < lim ? z : lim;
}

/**
 * Extrudarea (§2): `cale` e deja în grilă (la scara foii); `oglinda`: G întoarce foaia, deci stânga căii pe foaie e dreapta ei
 * în grilă (doar la o cale deschisă: la una închisă, s urmează regiunea).
 *
 * Stratul e unirea benzilor părților căii (§2, precizarea din 26.12): fiecare latură (punctele al căror picior cade pe ea, cu
 * distanța la ea), fiecare vârf dintre două laturi (în colț: unghiul din afară dintre perpendicularele laturilor, cu distanța
 * cea mai mare dintre cele două tangente; rotunjit, ori peste limita colțului: tot planul, cu distanța la vârf) și fiecare
 * capăt al unei căi deschise (rotunjit: tot planul, cu distanța la capăt; drept: nimic). O parte acoperă celula când celula e
 * în domeniul ei și profilul ajunge acolo (u în [0, W]); dintre părțile care o acoperă, câștigă cea mai apropiată. Așa, un
 * capăt drept sau o parte apropiată de partea cealaltă nu golesc o celulă pe care o acoperă altă parte.
 */
function extrudare(
  g: GrilaForma, cale: Contur, p: ProfilGrafic, o: Extract<Vectori, { fel: 'extrudare' }>, oglinda: boolean,
): Float32Array {
  const { nx, ny, celula: c } = g, valori = new Float32Array(nx * ny).fill(NaN);
  const ls = laturiCale(cale);
  if (ls.length === 0) return valori;
  const W = p.latime, inchisa = cale.inchis, nl = ls.length, inColt = o.colturi === 'ascutite', capRotund = o.capete === 'rotunjite';
  // Cât de departe de cale poate ajunge profilul (în colț, până la LIMITA_COLT ori, pe bisectoare).
  const pana = o.asezare === 'mijloc' ? W / 2 : W, raza = inColt ? LIMITA_COLT * pana : pana;
  const masca = inchisa ? mascaForma(g, [cale]) : null, semn = oglinda ? -1 : 1;
  // Tangentele la capetele laturilor și, pentru fiecare vârf de la capătul laturii k, dacă se îmbină în colț (sub limită;
  // la capătul unei căi deschise nu e vârf, deci nu se citește).
  const tIn = ls.map((l) => tangenta(l, true)), tOut = ls.map((l) => tangenta(l, false));
  const colt = ls.map((_, k) => {
    if (!inColt) return false;
    const [ix, iy] = tIn[k]!, [ox, oy] = tOut[(k + 1) % nl]!;
    return ix * ox + iy * oy >= -COS_LIMITA;
  });
  peBlocuri(g, ls, raza, (i0, i1, j0, j1, rest) => {
    statisticaExtrudare.celule += (i1 - i0) * (j1 - j0);
    statisticaExtrudare.laturi += (i1 - i0) * (j1 - j0) * rest.length;
    for (let j = j0; j < j1; j++) {
      const y = (j + 0.5) * c;
      for (let i = i0; i < i1; i++) {
        const x = (i + 0.5) * c, k = j * nx + i, inauntru = masca ? masca[k] === 1 : false;
        let dMin = Infinity, hMin = NaN;
        // O parte la distanța d, de partea `latura` (+1 la stânga căii): o ia dacă acoperă celula și e mai aproape.
        const parte = (d: number, latura: number): void => {
          if (!(d < dMin)) return;
          const sd = masca ? (inauntru ? d : -d) : semn * latura * d;
          const h = inaltimeProfil(p, o.asezare === 'mijloc' ? W / 2 - sd : o.asezare === 'stanga' ? sd : -sd);
          if (h === h) { dMin = d; hMin = h; }
        };
        for (let q = 0; q < rest.length; q++) {
          const li = rest[q]!, l = ls[li]!;
          // Latura: piciorul pe ea.
          if (l.arc) {
            const vx = x - l.cx, vy = y - l.cy, rho = Math.sqrt(vx * vx + vy * vy), sg = l.trig ? 1 : -1;
            if (rho === 0) parte(l.r, sg);
            else if (peArc(l, vx, vy)) parte(rho > l.r ? rho - l.r : l.r - rho, sg * (l.r - rho) >= 0 ? 1 : -1);
          } else {
            const dx = l.bx - l.ax, dy = l.by - l.ay, t = ((x - l.ax) * dx + (y - l.ay) * dy) / (dx * dx + dy * dy);
            if (t >= 0 && t <= 1) { const cr = l.tx * (y - l.ay) - l.ty * (x - l.ax); parte(cr < 0 ? -cr : cr, cr >= 0 ? 1 : -1); }
          }
          // Vârful de la capătul laturii (cu latura următoare) sau capătul căii deschise.
          const ex = x - l.bx, ey = y - l.by, [ix, iy] = tIn[li]!;
          if (inchisa || li < nl - 1) {
            const [ox, oy] = tOut[(li + 1) % nl]!, ci = ix * ey - iy * ex, co = ox * ey - oy * ex, latura = ci + co >= 0 ? 1 : -1;
            if (colt[li]) {
              // În colț: doar în unghiul din afară (dincolo de capătul laturii, înaintea începutului celei următoare).
              if (ex * ix + ey * iy >= 0 && ex * ox + ey * oy <= 0) { const ai = ci < 0 ? -ci : ci, ao = co < 0 ? -co : co; parte(ai > ao ? ai : ao, latura); }
            } else parte(Math.sqrt(ex * ex + ey * ey), latura);
          } else if (capRotund) parte(Math.sqrt(ex * ex + ey * ey), ix * ey - iy * ex >= 0 ? 1 : -1);
          // Capătul de început al căii deschise.
          if (!inchisa && li === 0 && capRotund) {
            const [sx, sy] = tOut[0]!, fx = x - l.ax, fy = y - l.ay;
            parte(Math.sqrt(fx * fx + fy * fy), sx * fy - sy * fx >= 0 ? 1 : -1);
          }
        }
        if (hMin === hMin) valori[k] = inaltime(o, hMin);
      }
    }
  });
  return valori;
}

/** Spin (§3): z = h(r) în jurul originii profilului (dusă în grilă), pe 360° sau în sectorul dat (direcțiile în grilă). */
function spin(
  g: GrilaForma, G: Matrice, p: ProfilGrafic, o: Extract<Vectori, { fel: 'spin' }>,
): Float32Array | Extract<StratVectori, { ok: false }> {
  const { nx, ny, celula: c } = g, valori = new Float32Array(nx * ny).fill(NaN), W = p.latime, O = aplica(G, p.origine);
  let sector: ((vx: number, vy: number) => boolean) | null = null;
  if (o.sector) {
    const { de, la } = o.sector;
    if (!Number.isFinite(de) || !Number.isFinite(la)) return { ok: false, cod: 'sector-numere', motiv: 'unghiurile sectorului trebuie să fie numere' };
    const span = la - de - 360 * Math.floor((la - de) / 360);
    if (span === 0) return { ok: false, cod: 'sector-gol', motiv: 'unghiul de start și cel de final sunt aceleași: pentru tot cercul, alege „pe 360°”' };
    const dir = (t: number): readonly [number, number] => {
      const [s, co] = sinCosGrade(t), x = G.a * co + G.c * s, y = G.b * co + G.d * s, l = Math.sqrt(x * x + y * y);
      return [x / l, y / l];
    };
    const [ax, ay] = dir(de), [bx, by] = dir(la), sg = G.a * G.d - G.b * G.c < 0 ? -1 : 1;
    const cr = (ux: number, uy: number, wx: number, wy: number): number => sg * (ux * wy - uy * wx);
    sector = span <= 180
      ? (vx, vy) => cr(ax, ay, vx, vy) >= 0 && cr(vx, vy, bx, by) >= 0
      : (vx, vy) => !(cr(bx, by, vx, vy) > 0 && cr(vx, vy, ax, ay) > 0);
  }
  for (let j = 0; j < ny; j++) {
    const vy = (j + 0.5) * c - O.y;
    for (let i = 0; i < nx; i++) {
      const vx = (i + 0.5) * c - O.x, r = Math.sqrt(vx * vx + vy * vy);
      if (r > W || (sector && !sector(vx, vy))) continue;
      valori[j * nx + i] = inaltime(o, inaltimeProfil(p, r));
    }
  }
  return valori;
}

/** Turn (§4): axa de la originea profilului, pe X-ul foii (duse în grilă); z = √(r(u)² − v²). */
function turn(g: GrilaForma, G: Matrice, p: ProfilGrafic, o: Extract<Vectori, { fel: 'turn' }>): Float32Array {
  const { nx, ny, celula: c } = g, valori = new Float32Array(nx * ny).fill(NaN), O = aplica(G, p.origine);
  const l = Math.sqrt(G.a * G.a + G.b * G.b), ex = G.a / l, ey = G.b / l;
  for (let j = 0; j < ny; j++) {
    const wy = (j + 0.5) * c - O.y;
    for (let i = 0; i < nx; i++) {
      const wx = (i + 0.5) * c - O.x, u = wx * ex + wy * ey, v = ex * wy - ey * wx, r = inaltimeProfil(p, u);
      if (r !== r) continue;
      const q = r * r - v * v;
      if (q < 0) continue;
      valori[j * nx + i] = inaltime(o, Math.sqrt(q));
    }
  }
  return valori;
}

/**
 * Stratul din vectori pe grila `g` (la scara foii), cu G de la foaie la grilă (`spreGrila`): valorile (golul NaN) și câte celule
 * pline are; sau de ce nu se poate (o înălțime greșită, un profil care nu e grafic, o cale fără laturi, niciun centru de celulă
 * atins).
 */
export function stratDinVectori(g: GrilaForma, G: Matrice, v: Vectori): StratVectori {
  const motiv = motivInaltime(v);
  if (motiv) return { ok: false, cod: 'inaltime', motiv };
  const pr = profilGrafic(v.profil);
  if (!pr.ok) return pr;
  let valori: Float32Array;
  if (v.fel === 'extrudare') {
    if (v.cale.varfuri.length < 2) return { ok: false, cod: 'cale-puncte', motiv: 'calea trebuie să aibă cel puțin două puncte' };
    const cale = prinG(v.cale, G);
    if (laturiCale(cale).length === 0) return { ok: false, cod: 'cale-laturi', motiv: 'calea n-are nicio latură cu lungime' };
    valori = extrudare(g, cale, pr.profil, v, G.a * G.d - G.b * G.c < 0);
  } else if (v.fel === 'spin') {
    const r = spin(g, G, pr.profil, v);
    if (!(r instanceof Float32Array)) return r;
    valori = r;
  } else if (v.fel === 'sine') {
    if (v.sina1.inchis || v.sina2.inchis) return { ok: false, cod: 'sina-inchisa', motiv: 'șinele trebuie să fie căi deschise' };
    const r = sine(g, prinG(v.sina1, G), prinG(v.sina2, G), pr.profil, v.inaltimeSine, (h) => inaltime(v, h));
    if (!r) return { ok: false, cod: 'sina-lungime', motiv: 'o șină n-are lungime' };
    valori = r;
  } else valori = turn(g, G, pr.profil, v);
  let celule = 0;
  for (let k = 0; k < valori.length; k++) if (valori[k] === valori[k]) celule++;
  if (celule === 0) return { ok: false, cod: 'gol', motiv: 'stratul nu cuprinde centrul niciunei celule a reliefului: pune vectorii peste relief' };
  return { ok: true, valori, celule };
}
