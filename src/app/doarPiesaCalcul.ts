/**
 * „Cu placa / Doar piesa” în vederea 3D (ADR 0350 §8, completarea din 26.12.2026), partea pură: masca văzută de sus a fiecărei
 * piese 3D (la un model, celulele unde rețeaua există, nu cele puse la baza lui; la un relief, tot chenarul), pusă pe grila
 * plăcii simulate, și pereții de la marginea ei. Doar desen: documentul și programul nu se ating.
 *
 * Suprafața desenată trece prin centrele celulelor, deci la marginea piesei ar coborî spre vecinul din afară pe o jumătate de
 * celulă. O celulă din afară de lângă piesă ia de aceea vârful celui mai înalt vecin din piesă (`afisat`, ca shaderul din
 * `Vedere3D.tsx`), iar desenul se taie la marginea celulei.
 */
import type { Matrice } from '../geom/matrice.ts';
import { EPS_FELIE, type FereastraFelie } from '../model/fereastraFelie.ts';
import type { CampVedere } from './modelVedere3d.ts';

/**
 * „În piesă” într-o mască (0: în afară). 255, ca textura R8 (normalizată) să citească 1,0, cu un octet pe celulă în loc de 4.
 */
export const IN = 255;

/** O mască de `w` × `h` celule de latură `pas` (mm, ai piesei), rând cu rând de jos: `IN` în piesă, 0 în afară. */
export type Masca = { readonly w: number; readonly h: number; readonly pas: number; readonly m: Uint8Array };

/** Ce se știe despre un model încărcat: rețeaua lipsă, câmpul căzut (motivul) și masca lui, când e făcută. */
export type SlotMasca = { readonly lipsa: boolean; readonly motiv?: string; readonly masca: Uint8Array | null };

/** Cum se arată în „Doar piesa”: tot chenarul (fără rețea sau cu câmpul căzut), cu masca, ori se așteaptă masca. */
export function deAratat(m: SlotMasca): 'chenar' | 'masca' | 'asteapta' {
  if (m.lipsa || m.motiv !== undefined) return 'chenar';
  return m.masca ? 'masca' : 'asteapta';
}

/** Masca se face doar cât „Doar piesa” e ales (felia 20.1↑l-2): un model încărcat fără ea și-o face la alegere. */
export function lipsesteMasca(m: SlotMasca, doar: boolean): boolean {
  return doar && deAratat(m) === 'asteapta';
}

/**
 * Piesa văzută de sus: dreptunghiul ei în coordonatele elementului, [0, latime] × [0, inaltime], dus în lume cu `matrice`;
 * `masca`: celulele ei (null: tot dreptunghiul).
 */
export type PiesaVazuta = { readonly matrice: Matrice; readonly latime: number; readonly inaltime: number; readonly masca: Masca | null };

/**
 * Masca unui câmp de model, redusă cu `k` (ca textura): o celulă e în piesă dacă vreuna din blocul ei are rețea. Pe o felie,
 * doar unde rețeaua trece de fundul ei (ca la conturul feliei).
 */
export function mascaCamp(c: CampVedere, felie: FereastraFelie | undefined, k: number): { readonly w: number; readonly h: number; readonly m: Uint8Array<ArrayBuffer> } {
  const w = Math.ceil(c.nx / k), h = Math.ceil(c.ny / k), m = new Uint8Array(w * h);
  const prag = felie ? felie.jos + EPS_FELIE : -Infinity;
  for (let j = 0; j < c.ny; j++) {
    const rand = Math.floor(j / k) * w;
    for (let i = 0; i < c.nx; i++) if (c.v[j * c.nx + i]! > prag) m[rand + Math.floor(i / k)] = IN;
  }
  return { w, h, m };
}

/** O grilă în lume: colțul (x0, y0), latura `pas`, `w` × `h` celule. */
export type GrilaFoaie = { readonly x0: number; readonly y0: number; readonly pas: number; readonly w: number; readonly h: number };

/** Masca pieselor pe grila `g`: `IN` unde centrul celulei cade în vreo piesă. */
export function mascaGrila(piese: readonly PiesaVazuta[], g: GrilaFoaie): Uint8Array<ArrayBuffer> {
  const r = new Uint8Array(g.w * g.h);
  for (const p of piese) {
    const { a, b, c, d, e, f } = p.matrice, det = a * d - b * c;
    if (det === 0) continue;
    // Doar celulele din cutia piesei pe grilă.
    const colturi = [[0, 0], [p.latime, 0], [0, p.inaltime], [p.latime, p.inaltime]].map(([u, v]) => [a * u! + c * v! + e, b * u! + d * v! + f] as const);
    const xs = colturi.map((q) => q[0]), ys = colturi.map((q) => q[1]);
    const i0 = Math.max(0, Math.floor((Math.min(...xs) - g.x0) / g.pas)), i1 = Math.min(g.w - 1, Math.ceil((Math.max(...xs) - g.x0) / g.pas));
    const j0 = Math.max(0, Math.floor((Math.min(...ys) - g.y0) / g.pas)), j1 = Math.min(g.h - 1, Math.ceil((Math.max(...ys) - g.y0) / g.pas));
    const k = p.masca;
    for (let j = j0; j <= j1; j++) {
      const y = g.y0 + (j + 0.5) * g.pas - f;
      for (let i = i0; i <= i1; i++) {
        const x = g.x0 + (i + 0.5) * g.pas - e, u = (d * x - c * y) / det, v = (a * y - b * x) / det;
        if (!(u >= 0 && u <= p.latime && v >= 0 && v <= p.inaltime)) continue;
        if (k && !(k.m[Math.min(k.h - 1, Math.floor(v / k.pas)) * k.w + Math.min(k.w - 1, Math.floor(u / k.pas))]! > 0)) continue;
        r[j * g.w + i] = IN;
      }
    }
  }
  return r;
}

/** Valoarea desenată a celulei (i, j): a ei în piesă; în afară, cel mai înalt vecin din piesă (din cei 8), altfel tot a ei. */
export function afisat(z: ArrayLike<number>, m: ArrayLike<number> | null, w: number, h: number, i: number, j: number): number {
  const c = j * w + i;
  if (!m || m[c]! > 0) return z[c]!;
  let cel = -Infinity;
  for (let b = Math.max(0, j - 1); b <= Math.min(h - 1, j + 1); b++) {
    for (let a = Math.max(0, i - 1); a <= Math.min(w - 1, i + 1); a++) if (m[b * w + a]! > 0 && z[b * w + a]! > cel) cel = z[b * w + a]!;
  }
  return cel === -Infinity ? z[c]! : cel;
}

/** Grila de înălțimi desenată: cutia [x0, x1] × [y0, y1], celulele, masca și cum se citește Z-ul (`max(z + dz, fund)`). */
export type GrilaPereti = {
  readonly w: number; readonly h: number; readonly x0: number; readonly y0: number; readonly x1: number; readonly y1: number; readonly pas: number;
  readonly z: ArrayLike<number>; readonly m: ArrayLike<number> | null; readonly dz: number; readonly fund: number; readonly baza: number;
};

/**
 * Pereții de la marginea măștii (laturile dintre o celulă din piesă și una din afară, sau marginea grilei), de la `baza` până
 * la suprafața desenată, ca triunghiuri (x, y, z, ale grilei). Fiecare latură are două jumătăți: vârful colțului e media
 * celor două celule de pe diagonala triunghiurilor suprafeței, cel de la mijloc media celor două de lângă latură.
 */
export function peretiPiesa(g: GrilaPereti): Float32Array<ArrayBuffer> {
  const { w, h, m } = g, r: number[] = [];
  const h2 = (i: number, j: number): number => {
    const a = Math.min(w - 1, Math.max(0, i)), b = Math.min(h - 1, Math.max(0, j));
    return Math.max(afisat(g.z, m, w, h, a, b) + g.dz, g.fund);
  };
  const inPiesa = (i: number, j: number): boolean => i >= 0 && j >= 0 && i < w && j < h && (!m || m[j * w + i]! > 0);
  const x = (i: number): number => (i >= w ? g.x1 : Math.min(g.x0 + i * g.pas, g.x1));
  const y = (j: number): number => (j >= h ? g.y1 : Math.min(g.y0 + j * g.pas, g.y1));
  const bucata = (ax: number, ay: number, at: number, bx: number, by: number, bt: number): void => {
    if (at <= g.baza && bt <= g.baza) return;
    const a = Math.max(at, g.baza), b = Math.max(bt, g.baza);
    r.push(ax, ay, g.baza, bx, by, g.baza, bx, by, b, ax, ay, g.baza, bx, by, b, ax, ay, a);
  };
  // Colțul (i, j) dintre celulele (i − 1, j) și (i, j − 1): diagonala benzii suprafeței.
  const colt = (i: number, j: number): number => (h2(i - 1, j) + h2(i, j - 1)) / 2;
  // Laturile verticale (x constant), apoi cele orizontale.
  for (let j = 0; j < h; j++) {
    for (let i = 0; i <= w; i++) {
      if (inPiesa(i - 1, j) === inPiesa(i, j)) continue;
      const px = x(i), a = y(j), b = y(j + 1), mij = (a + b) / 2, zm = (h2(i - 1, j) + h2(i, j)) / 2;
      bucata(px, a, colt(i, j), px, mij, zm);
      bucata(px, mij, zm, px, b, colt(i, j + 1));
    }
  }
  for (let j = 0; j <= h; j++) {
    for (let i = 0; i < w; i++) {
      if (inPiesa(i, j - 1) === inPiesa(i, j)) continue;
      const py = y(j), a = x(i), b = x(i + 1), mij = (a + b) / 2, zm = (h2(i, j - 1) + h2(i, j)) / 2;
      bucata(a, py, colt(i, j), mij, py, zm);
      bucata(mij, py, zm, b, py, colt(i + 1, j));
    }
  }
  return Float32Array.from(r);
}
