/**
 * Feliile pe Z ale laserului (ADR 0390 §5, precizarea din 06.12, felia 17.D↑d-1), pure: pe grila suprafeței unui relief sau a
 * unui model 3D (cotele CAM-ului, sub fața plăcii, pe centrele celulelor), adâncimea d = min(podeaua, max(0, −z)); cu pasul Δ,
 * felia k (k = 1…K) e regiunea {d ≥ (k − ½)·Δ}, deci un punct e ars de round(d / Δ) ori. Conturul feliei e izolinia pragului
 * (marching squares propriu: `marchingsquares` e AGPL), cu un inel de celule „în afară” (d = 0) de jur împrejur, deci orice
 * contur e închis: un vârf stă pe latura dintre două centre vecine, la interpolarea liniară a pragului, iar șaua se hotărăște
 * după media celor patru colțuri. Fiecare centru e în felie (par-impar) exact când d ≥ prag. Conturul de afară e trigonometric,
 * o gaură orară, și după o matrice cu oglindire. Vârfurile coliniare se unesc.
 */
import { LINIE, type Contur, type Punct } from '../geom/conturBaza.ts';

/** Grila suprafeței, ca a CAM-ului (`ReliefCam`): `z` rând cu rând (j), centrul celulei (i, j) la ((i + ½)·celula, (j + ½)·celula). */
export type GrilaZ = {
  readonly nx: number;
  readonly ny: number;
  readonly celula: number;
  readonly z: ArrayLike<number>;
  readonly m: { readonly a: number; readonly b: number; readonly c: number; readonly d: number; readonly e: number; readonly f: number };
};

export type FeliaZ = { readonly k: number; readonly prag: number; readonly contururi: readonly Contur[] };

/** Feliile fiecărui relief sau model de pe foaie (id-ul elementului în lume), cum le primește exportul laserului (felia 17.D↑d-2). */
export type FeliiLaser = readonly { readonly element: string; readonly felii: readonly FeliaZ[] }[];

/** Feliile grilei, de sus în jos (k = 1 e cea mai lată), doar cele cu cel puțin o celulă. */
export function feliiPeZ(g: GrilaZ, podea: number, pas: number): FeliaZ[] {
  if (!(pas > 0) || !Number.isFinite(pas)) throw new RangeError(`pasul feliilor trebuie să fie pozitiv și finit (${pas})`);
  const { nx, ny } = g;
  // Adâncimile, cu inelul de afară: (nx + 2) × (ny + 2), indicele (i + 1, j + 1).
  const W = nx + 2, H = ny + 2;
  const d = new Float64Array(W * H);
  let dmax = 0;
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const v = Math.min(podea, Math.max(0, -g.z[j * nx + i]!));
      d[(j + 1) * W + i + 1] = v;
      if (v > dmax) dmax = v;
    }
  }
  const K = dmax >= pas / 2 ? Math.floor(dmax / pas + 0.5) : 0;
  const felii: FeliaZ[] = [];
  for (let k = 1; k <= K; k++) {
    const prag = (k - 0.5) * pas;
    const contururi = izolinii(d, W, H, prag, g);
    // O felie fără arie (doar centre izolate chiar la prag) nu iese; feliile de sub ea ar fi și ele goale.
    if (contururi.length === 0) break;
    felii.push({ k, prag, contururi });
  }
  return felii;
}

/**
 * Izoliniile {v ≥ prag} ale unei grile de valori `g.z` (conturul unei felii a unui model, ADR 0394 §1, felia 21.C↑a). O celulă
 * fără valoare (NaN) și inelul de jur împrejur sunt „fără model”: între un centru dinăuntru și unul fără model, vârful stă la
 * jumătatea drumului (pe marginea celulei), nu la interpolare, deci un colț al modelului iese teșit pe jumătatea celulei (c² / 8
 * de arie lipsă); altfel, ca la feliile laserului. Fiecare centru cu v ≥ prag e înăuntru (par-impar), oricare altul afară.
 */
export function contururiPrag(g: GrilaZ, prag: number): Contur[] {
  if (!Number.isFinite(prag)) throw new RangeError(`pragul conturului trebuie să fie finit (${prag})`);
  const { nx, ny } = g;
  const W = nx + 2, H = ny + 2;
  const d = new Float64Array(W * H).fill(-Infinity);
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const v = g.z[j * nx + i]!;
      if (v === v) d[(j + 1) * W + i + 1] = v;
    }
  }
  return izolinii(d, W, H, prag, g);
}

/**
 * Izoliniile pragului pe grila cu inel (W × H centre, fiecare la ((i − ½)·celula, (j − ½)·celula) în sistemul grilei). Laturile
 * se numesc după centrul lor din stânga-jos: orizontala (i, j)–(i + 1, j) e 2·(j·W + i), verticala (i, j)–(i, j + 1) e
 * 2·(j·W + i) + 1. Fiecare pătrat dă cel mult două bucăți, cu interiorul în stânga, de la o latură „dinăuntru spre afară” (în
 * ordinea trigonometrică a colțurilor) la una „dinafară spre înăuntru”.
 */
function izolinii(d: Float64Array, W: number, H: number, prag: number, g: GrilaZ): Contur[] {
  const urm = new Map<number, number>();
  const leaga = (a: number, b: number): void => { urm.set(a, b); };
  const inn = (i: number, j: number): boolean => d[j * W + i]! >= prag;
  for (let j = 0; j < H - 1; j++) {
    for (let i = 0; i < W - 1; i++) {
      const c0 = inn(i, j), c1 = inn(i + 1, j), c2 = inn(i + 1, j + 1), c3 = inn(i, j + 1);
      const caz = (c0 ? 1 : 0) | (c1 ? 2 : 0) | (c2 ? 4 : 0) | (c3 ? 8 : 0);
      if (caz === 0 || caz === 15) continue;
      // Laturile pătratului, în ordinea colțurilor c0 → c1 → c2 → c3 → c0: jos, dreapta, sus, stânga.
      const l0 = 2 * (j * W + i), l1 = 2 * (j * W + i + 1) + 1, l2 = 2 * ((j + 1) * W + i), l3 = 2 * (j * W + i) + 1;
      const laturi = [l0, l1, l2, l3];
      const col = [c0, c1, c2, c3];
      if (caz === 5 || caz === 10) {
        // Șaua: cu centrul înăuntru, colțurile de afară se ocolesc (latura de ieșire cu următoarea); altfel, cele dinăuntru (cu
        // cea dinainte).
        const centru = (d[j * W + i]! + d[j * W + i + 1]! + d[(j + 1) * W + i + 1]! + d[(j + 1) * W + i]!) / 4 >= prag;
        for (let e = 0; e < 4; e++) {
          if (!(col[e] && !col[(e + 1) % 4])) continue;
          leaga(laturi[e]!, laturi[centru ? (e + 1) % 4 : (e + 3) % 4]!);
        }
        continue;
      }
      let iese = -1, intra = -1;
      for (let e = 0; e < 4; e++) {
        const a = col[e], b = col[(e + 1) % 4];
        if (a && !b) iese = e;
        else if (!a && b) intra = e;
      }
      leaga(laturi[iese]!, laturi[intra]!);
    }
  }
  const { celula: s, m } = g;
  const oglinda = m.a * m.d - m.b * m.c < 0;
  // Punctul pragului pe latura `l`, în sistemul grilei (de la centrul din stânga-jos spre celălalt).
  const punct = (l: number): Punct => {
    const vert = (l & 1) === 1, k = l >> 1, i = k % W, j = (k - i) / W;
    const a = d[k]!, b = d[vert ? k + W : k + 1]!;
    // Un capăt fără model (doar la `contururiPrag`): marginea celulei.
    const t = a === -Infinity || b === -Infinity ? 0.5 : (prag - a) / (b - a);
    return vert ? { x: (i - 0.5) * s, y: (j - 0.5 + t) * s } : { x: (i - 0.5 + t) * s, y: (j - 0.5) * s };
  };
  const tol = 1e-12 * s * s;
  const contururi: Contur[] = [];
  for (const start of urm.keys()) {
    if (!urm.has(start)) continue;
    const pts: Punct[] = [];
    let l = start;
    do {
      pts.push(punct(l));
      const n = urm.get(l)!;
      urm.delete(l);
      l = n;
    } while (l !== start);
    // Vârfurile coliniare (în același sens) se unesc, până nu mai rămâne niciunul.
    let p = pts;
    for (let schimbat = true; schimbat && p.length > 3;) {
      schimbat = false;
      const r: Punct[] = [];
      for (let q = 0; q < p.length; q++) {
        const a = r.length > 0 ? r[r.length - 1]! : p[p.length - 1]!, b = p[q]!, c = p[(q + 1) % p.length]!;
        const ux = b.x - a.x, uy = b.y - a.y, wx = c.x - b.x, wy = c.y - b.y;
        // Un vârf egal cu cel dinainte (un centru chiar la prag: două laturi dau același punct) sau coliniar.
        if ((ux === 0 && uy === 0) || (Math.abs(ux * wy - uy * wx) <= tol && ux * wx + uy * wy > 0)) { schimbat = true; continue; }
        r.push(b);
      }
      p = r;
    }
    // Un contur fără arie (centre chiar la prag, izolate sau pe o linie) rămâne cu mai puțin de trei vârfuri după unire: nu iese.
    // Un pătrat cu trei colțuri la prag dă deja un triunghi (arie), deci altă formă fără arie nu apare.
    if (p.length < 3) continue;
    const lume = p.map((q) => ({ x: m.a * q.x + m.c * q.y + m.e, y: m.b * q.x + m.d * q.y + m.f }));
    if (oglinda) lume.reverse();
    contururi.push({ inchis: true, varfuri: lume.map((q) => ({ p: q, s: LINIE })) });
  }
  return contururi;
}
