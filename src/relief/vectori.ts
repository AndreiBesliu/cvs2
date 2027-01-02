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

/**
 * Unde e direcția (vx, vy), dinspre centru, față de arc (domeniul lui, între razele capetelor; arcul trecut în sens
 * trigonometric, ca la stratul din formă): 0 pe arc; dincolo de raza unui capăt cu cel mult `dist` (ca distanță: granițele
 * domeniilor se suprapun, 21.E↑-4), 1 dincolo de capătul arcului (în sensul căii), −1 înaintea începutului lui; 2 în afară.
 */
function zonaArc(l: Extract<Latura, { arc: true }>, vx: number, vy: number, dist: number): -1 | 0 | 1 | 2 {
  const tr = l.trig, ux = (tr ? l.ax : l.bx) - l.cx, uy = (tr ? l.ay : l.by) - l.cy, wx = (tr ? l.bx : l.ax) - l.cx, wy = (tr ? l.by : l.ay) - l.cy;
  // s, f: r × distanța cu semn de la (vx, vy) la raza startului, respectiv a capătului (în sens trigonometric), spre arc.
  const s = ux * vy - uy * vx, f = vx * wy - vy * wx, e = dist * l.r;
  let laStart: boolean;
  if (!l.mare) {
    if (s >= 0 && f >= 0) return 0;
    if (s < -e || f < -e) return 2;
    laStart = s < f;
  } else {
    if (s >= 0 || f >= 0) return 0;
    if (s < -e && f < -e) return 2;
    laStart = s > f;
  }
  return laStart === tr ? -1 : 1;
}

/** Direcția (vx, vy), dinspre centru, e pe arc (cu domeniul lărgit cu `dist` dincolo de razele capetelor)? */
const peArc = (l: Extract<Latura, { arc: true }>, vx: number, vy: number, dist = 0): boolean => zonaArc(l, vx, vy, dist) !== 2;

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
/** Indicele cuvântului de 32 de biți de jos al unui Float64 (ordinea octeților a mașinii). */
const JOS = new Uint8Array(new Uint32Array([1]).buffer)[0] === 1 ? 0 : 1;
let ORD = new Int32Array(16), CHEI = new Float64Array(16), BITI = new Uint32Array(CHEI.buffer);
/** Până la câți candidați se sortează prin inserție. */
const SORTARE_MICA = 8;

/**
 * Ordinea primelor n margini, crescătoare (21.E↑-4), în tabloul de lucru întors (primele n; refolosit la apelul următor). Până
 * la `SORTARE_MICA` candidați, prin inserție; peste, cheile sortate sunt marginile, cu numărul fiecăreia scris în cei 16 biți de
 * jos ai mantisei (marginea se schimbă cu cel mult 2⁻³⁶ relativ, mult sub marja opririi, care citește marginile adevărate), iar
 * sortarea numerică e a motorului (prin inserție ar costa cât pătratul candidaților: 150 pe bloc la zigzag). Peste 65 536, cu o
 * comparație.
 */
export function ordineDupaMargine(margini: Float64Array, n: number): Int32Array {
  if (ORD.length < n) { ORD = new Int32Array(n); CHEI = new Float64Array(n); BITI = new Uint32Array(CHEI.buffer); }
  if (n <= SORTARE_MICA) {
    // Puțini candidați (o formă simplă: 1–4 pe frunză): prin inserție, pe marginile adevărate; subarray și sort ar costa mai
    // mult decât ordinea însăși (a doua recenzie a lui 21.E↑-4).
    for (let a = 0; a < n; a++) {
      const m = margini[a]!;
      let b = a - 1;
      while (b >= 0 && margini[ORD[b]!]! > m) { ORD[b + 1] = ORD[b]!; b--; }
      ORD[b + 1] = a;
    }
  } else if (n <= 0x10000) {
    // O margine −0 (banda unei bucăți prin centrul blocului) are bitul de semn pus: sortarea o pune înaintea lui +0, iar
    // numărul din biții de jos rămâne citit la fel; ordinea dintre 0 și −0 nu contează (aceeași margine).
    for (let a = 0; a < n; a++) { CHEI[a] = margini[a]!; const w = 2 * a + JOS; BITI[w] = (BITI[w]! & 0xffff0000) | a; }
    CHEI.subarray(0, n).sort();
    for (let a = 0; a < n; a++) ORD[a] = BITI[2 * a + JOS]! & 0xffff;
  } else {
    for (let a = 0; a < n; a++) ORD[a] = a;
    ORD.subarray(0, n).sort((p, q) => margini[p]! - margini[q]!);
  }
  return ORD;
}

/**
 * Pentru fiecare bloc mic de celule, laturile care pot acoperi vreo celulă a lui, fiecare cu o margine de jos a distanței
 * oricărei părți a ei la orice celulă a blocului (`frunza(i0, i1, j0, j1, laturi, margini, n)`: primele n din tablouri), cu un
 * arbore de blocuri, ca la stratul din formă. `margine(k, ox, oy, h)`: marginea de jos pentru blocul cu centrul o și jumătatea
 * diagonalei h, sau Infinity dacă latura k nu poate acoperi nicio celulă a lui; un bloc fără nicio latură e sărit. Tablourile
 * de lucru sunt câte unul pe adâncime, refolosite (arborele are milioane de blocuri pe un relief mare).
 */
function peBlocuri(
  g: GrilaForma, n: number, margine: (k: number, ox: number, oy: number, h: number) => number,
  frunza: (i0: number, i1: number, j0: number, j1: number, laturi: Int32Array, margini: Float64Array, n: number) => void,
): void {
  const { nx, ny, celula: c } = g;
  const cand: Int32Array[] = [], marg: Float64Array[] = [];
  const bloc = (i0: number, i1: number, j0: number, j1: number, adancime: number, sursa: Int32Array, ns: number): void => {
    const ox = ((i0 + i1) / 2) * c, oy = ((j0 + j1) / 2) * c, hx = ((i1 - i0 - 1) / 2) * c, hy = ((j1 - j0 - 1) / 2) * c;
    const h = Math.sqrt(hx * hx + hy * hy);
    if (!cand[adancime] || cand[adancime]!.length < ns) { cand[adancime] = new Int32Array(ns); marg[adancime] = new Float64Array(ns); }
    const rest = cand[adancime]!, mr = marg[adancime]!;
    let m = 0;
    for (let q = 0; q < ns; q++) {
      const k = sursa[q]!, v = margine(k, ox, oy, h);
      if (v < Infinity) { rest[m] = k; mr[m++] = v; }
    }
    if (m === 0) return;
    if ((i1 - i0 <= BLOC_MIC && j1 - j0 <= BLOC_MIC) || m <= 2) { frunza(i0, i1, j0, j1, rest, mr, m); return; }
    const im = (i0 + i1) >> 1, jm = (j0 + j1) >> 1, d = adancime + 1;
    if (i1 - i0 > 1 && j1 - j0 > 1) {
      bloc(i0, im, j0, jm, d, rest, m); bloc(im, i1, j0, jm, d, rest, m); bloc(i0, im, jm, j1, d, rest, m); bloc(im, i1, jm, j1, d, rest, m);
    } else if (i1 - i0 > 1) {
      bloc(i0, im, j0, j1, d, rest, m); bloc(im, i1, j0, j1, d, rest, m);
    } else {
      bloc(i0, i1, j0, jm, d, rest, m); bloc(i0, i1, jm, j1, d, rest, m);
    }
  };
  if (n > 0) {
    const toti = new Int32Array(n);
    for (let k = 0; k < n; k++) toti[k] = k;
    bloc(0, nx, 0, ny, 0, toti, n);
  }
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
 * Cât se suprapun granițele domeniilor părților: de câte ori rotunjirea coordonatelor celulei (`zero`), ca distanță (21.E↑-4;
 * în 21.E↑-3, 1e-9 relativ la lungimea laturii, deci la o latură lungă mult peste rotunjire).
 */
const SUPRAPUNERE = 4;
/** Sub cât e întoarcerea dintr-un vârf nedeslușită (produsul vectorial al tangentelor unitare): drept înainte sau înapoi. */
const INTOARCERE_NEDESLUSITA = 1e-12;

/**
 * Extrudarea (§2): `cale` e deja în grilă (la scara foii); `oglinda`: G întoarce foaia, deci stânga căii pe foaie e dreapta ei
 * în grilă (doar la o cale deschisă: la una închisă, s urmează regiunea).
 *
 * Stratul e unirea benzilor părților căii (§2, precizările din 26.12), fiecare cu domeniul ei: punctele al căror punct cel mai
 * apropiat de bucată (latură sau arc) e în interiorul ei (banda bucății: distanța la ea, partea după tangenta acolo); punctele
 * al căror punct cel mai apropiat de amândouă bucățile unui vârf e vârful (unghiul din afară: în colț, distanța cea mai mare
 * dintre cele două tangente; rotunjit sau peste limita colțului, distanța la vârf; partea, cea din afara întoarcerii); la o cale
 * deschisă cu capete rotunjite, punctele al căror punct cel mai apropiat de bucata de la capăt e capătul (semiplanul din spatele
 * lui: distanța la capăt, partea după tangenta capătului). O parte acoperă celula când celula e în domeniul ei și profilul
 * ajunge acolo (u în [0, W]); dintre părțile care o acoperă câștigă cea mai apropiată (la egalitate, prima: bucățile în ordine,
 * fiecare cu banda, vârful de la capătul ei, capătul de început). Domeniile vecine se suprapun cu `SUPRAPUNERE` rotunjiri ale
 * coordonatelor, deci o celulă chiar pe granița dintre două nu scapă din amândouă; în suprapunerea de dincolo de un capăt, pe
 * o parte, banda nu umple o celulă strict de partea greșită a bucății vecine (21.E↑-4).
 *
 * Arborele dă fiecărui bloc doar bucățile ale căror părți îl pot acoperi (o parte care acoperă e la cel mult W/2, centrat, ori
 * W, pe o parte), cu o margine de jos a distanței; în bloc, bucățile se judecă în ordinea marginii, până când marginea trece de
 * cea mai apropiată parte găsită.
 */
function extrudare(
  g: GrilaForma, cale: Contur, p: ProfilGrafic, o: Extract<Vectori, { fel: 'extrudare' }>, oglinda: boolean,
): Float32Array {
  const { nx, ny, celula: c } = g, valori = new Float32Array(nx * ny).fill(NaN);
  const ls = laturiCale(cale);
  if (ls.length === 0) return valori;
  const W = p.latime, inchisa = cale.inchis, nl = ls.length, inColt = o.colturi === 'ascutite', capRotund = o.capete === 'rotunjite';
  // Cât de departe de cale poate fi o parte care acoperă.
  const pana = o.asezare === 'mijloc' ? W / 2 : W, slack = 1e-7 * (1 + pana);
  const masca = inchisa ? mascaForma(g, [cale]) : null, semn = oglinda ? -1 : 1;
  // Partea unei celule chiar pe linia care desparte părțile: a așezării (în grilă, întoarsă de oglindă).
  const implicit = (o.asezare === 'dreapta' ? -1 : 1) * semn;
  // Partea care acoperă (în grilă), la o cale deschisă cu profilul pe o parte; 0 centrat sau la o cale închisă.
  const dorita = inchisa || o.asezare === 'mijloc' ? 0 : implicit;
  // Tangentele la capătul (`tIn`) și la începutul (`tOut`) fiecărei bucăți; pentru vârful de la capătul bucății k: dacă e un
  // vârf (nu capătul unei căi deschise), dacă se îmbină în colț (sub limită) și partea din afara întoarcerii (0: nedeslușită).
  const tIn = ls.map((l) => tangenta(l, true)), tOut = ls.map((l) => tangenta(l, false));
  const eVarf = ls.map((_, k) => inchisa || k < nl - 1);
  const colt = ls.map((_, k) => {
    if (!inColt || !eVarf[k]) return false;
    const [ix, iy] = tIn[k]!, [ox, oy] = tOut[(k + 1) % nl]!;
    return ix * ox + iy * oy >= -COS_LIMITA;
  });
  const parteVarf = ls.map((_, k) => {
    const [ix, iy] = tIn[k]!, [ox, oy] = tOut[(k + 1) % nl]!, cr = ix * oy - iy * ox;
    return cr > INTOARCERE_NEDESLUSITA ? -1 : cr < -INTOARCERE_NEDESLUSITA ? 1 : 0;
  });
  // Aceleași, în tablouri de numere (bucla pe celule le citește des): tangentele și, la laturi, (b − a), 1 / |b − a|² și |b − a|.
  const TIX = Float64Array.from(tIn, (t) => t[0]), TIY = Float64Array.from(tIn, (t) => t[1]);
  const TOX = Float64Array.from(tOut, (t) => t[0]), TOY = Float64Array.from(tOut, (t) => t[1]);
  const DX = Float64Array.from(ls, (l) => l.bx - l.ax), DY = Float64Array.from(ls, (l) => l.by - l.ay);
  const IL2 = Float64Array.from(ls, (l) => 1 / ((l.bx - l.ax) * (l.bx - l.ax) + (l.by - l.ay) * (l.by - l.ay)));
  const LUNG = Float64Array.from(IL2, (v) => Math.sqrt(1 / v)), ILUNG = Float64Array.from(LUNG, (v) => 1 / v);
  // Capetele, dacă bucata e arc, și, pe vârfuri, cele de mai sus (tablouri de numere: bucla pe celule nu citește obiecte).
  const AX = Float64Array.from(ls, (l) => l.ax), AY = Float64Array.from(ls, (l) => l.ay), BX = Float64Array.from(ls, (l) => l.bx), BY = Float64Array.from(ls, (l) => l.by);
  const ARC = Uint8Array.from(ls, (l) => (l.arc ? 1 : 0)), VARF = Uint8Array.from(eVarf, (v) => (v ? 1 : 0)), COLT = Uint8Array.from(colt, (v) => (v ? 1 : 0));
  const PV = Int8Array.from(parteVarf);
  // Punctul cel mai apropiat de arcul l e capătul lui (`sfarsit`) sau începutul (cu suprapunerea celulei, `SUPRAPUNERE · zero`)?
  const laCapatArc = (l: Latura, sfarsit: boolean, x: number, y: number): boolean => {
    const ex = x - (sfarsit ? l.bx : l.ax), ey = y - (sfarsit ? l.by : l.ay);
    return Math.sqrt(ex * ex + ey * ey) <= distanta(l, x, y) + SUPRAPUNERE * zero;
  };
  // Punctul cel mai apropiat de bucata k e începutul ei? (la o latură, cu t ca la banda ei, deci fără crăpături între ele)
  const laInceput = (k: number, x: number, y: number): boolean => {
    const l = ls[k]!;
    return l.arc ? laCapatArc(l, false, x, y) : ((x - AX[k]!) * DX[k]! + (y - AY[k]!) * DY[k]!) * IL2[k]! <= SUPRAPUNERE * zero * ILUNG[k]!;
  };
  // Pe o parte, la o cale deschisă: celula e strict (peste rotunjire) de partea greșită a bucății k (dreapta laturii, cercul
  // arcului)? În suprapunerea de dincolo de un capăt (mai departe decât rotunjirea), banda nu umple o asemenea celulă (§2,
  // 21.E↑-4): ar fi un perete lat de o celulă, lung cât lățimea profilului, de partea greșită a bucății vecine.
  const gresit = (k: number, x: number, y: number): boolean => {
    if (dorita === 0 || k < 0 || k >= nl) return false;
    const b = ls[k]!;
    let lat: number;
    if (b.arc) { const vx = x - b.cx, vy = y - b.cy; lat = (b.trig ? 1 : -1) * (b.r - Math.sqrt(vx * vx + vy * vy)); } else lat = b.tx * (y - b.ay) - b.ty * (x - b.ax);
    return lat * dorita < -zero;
  };
  // Marginea de jos a distanței părților bucății k care pot acoperi un punct de lângă (ox, oy) (pentru un punct la r de
  // (ox, oy), marginea scade cu r): banda, la cel puțin distanța la dreapta laturii (la cercul arcului), doar în fâșia ei;
  // vârful, la cel puțin distanța la el (în colț, cea mai mare distanță la cele două tangente), doar în (jurul) unghiului din
  // afară; capetele rotunjite, la cel puțin distanța la capăt, doar în semiplanul din spatele lui. Pe o parte, la o cale
  // deschisă, o parte cu blocul întreg de partea cealaltă nu-l poate acoperi. Infinity: în blocul de jumătate de diagonală h,
  // nicio parte a bucății nu poate acoperi vreo celulă.
  const margine = (k: number, ox: number, oy: number, h: number): number => {
    const l = ls[k]!, tol = h + slack, ix = TIX[k]!, iy = TIY[k]!;
    let m = Infinity;
    // Banda.
    if (l.arc) {
      // Doar în domeniul arcului (între razele capetelor, lărgit cu blocul): altfel banda nu-l atinge (21.E↑-4).
      const vx = ox - l.cx, vy = oy - l.cy, rho = Math.sqrt(vx * vx + vy * vy), lat = (l.trig ? 1 : -1) * (l.r - rho);
      if (!(dorita !== 0 && lat * dorita < -tol) && peArc(l, vx, vy, tol)) m = lat < 0 ? -lat : lat;
    } else {
      const px = ox - l.ax, py = oy - l.ay, t = (px * DX[k]! + py * DY[k]!) * IL2[k]!, cr = l.tx * py - l.ty * px;
      const L = LUNG[k]!, pe = t * L;
      if (pe >= -tol && pe <= L + tol && !(dorita !== 0 && cr * dorita < -tol)) m = cr < 0 ? -cr : cr;
    }
    // Vârful de la capătul bucății sau capătul căii deschise.
    const ex = ox - l.bx, ey = oy - l.by;
    if (eVarf[k]) {
      const kn = (k + 1) % nl, qx = TOX[kn]!, qy = TOY[kn]!;
      if (ex * ix + ey * iy >= -tol && ex * qx + ey * qy <= tol && (dorita === 0 || parteVarf[k] !== -dorita)) {
        let mv: number;
        if (colt[k]) { const ci = ix * ey - iy * ex, co = qx * ey - qy * ex, ai = ci < 0 ? -ci : ci, ao = co < 0 ? -co : co; mv = ai > ao ? ai : ao; } else mv = Math.sqrt(ex * ex + ey * ey);
        if (mv < m) m = mv;
      }
    } else if (capRotund && ex * ix + ey * iy >= -tol && !(dorita !== 0 && (ix * ey - iy * ex) * dorita < -tol)) {
      const mc = Math.sqrt(ex * ex + ey * ey);
      if (mc < m) m = mc;
    }
    // Capătul de început al căii deschise.
    if (k === 0 && !inchisa && capRotund) {
      const fx = ox - l.ax, fy = oy - l.ay, sx = TOX[0]!, sy = TOY[0]!;
      if (fx * sx + fy * sy <= tol && !(dorita !== 0 && (sx * fy - sy * fx) * dorita < -tol)) {
        const ms = Math.sqrt(fx * fx + fy * fy);
        if (ms < m) m = ms;
      }
    }
    return m - h > pana + slack ? Infinity : m;
  };
  // Starea celulei judecate: cea mai apropiată parte care o acoperă (distanța, numărul de ordine, u), dacă e înăuntrul căii
  // închise, rotunjirea coordonatelor ei. (Suprapunerea celulei se socotește pe loc din `zero`: încă o variabilă cu virgulă a
  // închiderii, scrisă la fiecare celulă, ar însemna încă un număr alocat pe celulă.)
  let dMin = Infinity, idMin = -1, uMin = 0, inauntru = false, zero = 0;
  // O parte (cu numărul ei de ordine `id`) la distanța d, de partea dată de semnul lui `latura` (+ la stânga căii): o ia dacă
  // acoperă celula (u în [0, W]: profilul are o înălțime pe tot intervalul) și e mai aproape (la egalitate, în 1e-12 relativ,
  // cea dinainte în ordine); înălțimea se citește o dată, pentru cea care câștigă. În rotunjirea coordonatelor (`zero`), o
  // distanță e 0 (celula e chiar pe cale: u = 0, pe o parte) și o parte e nedeslușită (celula e chiar pe linia care desparte
  // părțile): atunci, partea așezării (granițele benzii sunt ale ei).
  const parte = (d0: number, latura: number, id: number): void => {
    const d = d0 <= zero ? 0 : d0, egal = 1e-12 * (1 + d);
    if (!(d < dMin - egal || (d <= dMin + egal && id < idMin))) return;
    const lat = latura > zero ? 1 : latura < -zero ? -1 : implicit;
    const sd = masca ? (inauntru ? d : -d) : semn * lat * d;
    const u = o.asezare === 'mijloc' ? W / 2 - sd : o.asezare === 'stanga' ? sd : -sd;
    if (u >= 0 && u <= W) { dMin = d; idMin = id; uMin = u; }
  };
  peBlocuri(g, nl, margine, (i0, i1, j0, j1, rest, margini, nr) => {
    // Bucățile blocului în ordinea marginii; centrul blocului, de la care se socotesc marginile.
    const ord = ordineDupaMargine(margini, nr);
    const ox = ((i0 + i1) / 2) * c, oy = ((j0 + j1) / 2) * c;
    let judecate = 0;
    for (let j = j0; j < j1; j++) {
      const y = (j + 0.5) * c;
      for (let i = i0; i < i1; i++) {
        const x = (i + 0.5) * c, k = j * nx + i, rx = x - ox, ry = y - oy, rc = Math.sqrt(rx * rx + ry * ry);
        inauntru = masca ? masca[k] === 1 : false;
        zero = 1e-12 * (1 + (x < 0 ? -x : x) + (y < 0 ? -y : y));
        const ovl = SUPRAPUNERE * zero;
        dMin = Infinity; idMin = -1;
        for (let q = 0; q < nr; q++) {
          const r = ord[q]!;
          if (margini[r]! - rc - slack > dMin) break;
          judecate++;
          const li = rest[r]!, ex = x - BX[li]!, ey = y - BY[li]!, ix = TIX[li]!, iy = TIY[li]!, peste = dMin + 1e-12 * (1 + dMin);
          // Banda bucății (punctul cel mai apropiat de ea în interiorul ei) și dacă punctul cel mai apropiat e capătul ei. Orice
          // parte a unei laturi e la cel puțin distanța la dreapta ei (la un vârf în colț, la tangenta care intră), a unui arc la
          // cel puțin distanța la cercul lui (la un vârf în colț, ori la tangenta din vârf): mai departe, bucata e sărită.
          let laSfarsit: boolean;
          if (ARC[li]) {
            const l = ls[li] as Extract<Latura, { arc: true }>;
            const vx = x - l.cx, vy = y - l.cy, rho = Math.sqrt(vx * vx + vy * vy), sg = l.trig ? 1 : -1, dc = rho > l.r ? rho - l.r : l.r - rho;
            if (dc > peste && (!COLT[li] || Math.abs(ix * ey - iy * ex) > peste)) continue;
            if (rho === 0) parte(l.r, sg, 3 * li);
            else {
              const z = zonaArc(l, vx, vy, ovl);
              // Regula vecinei doar dincolo de rotunjire (o celulă chiar pe raza unui capăt e a arcului: domeniul lui e închis).
              if (z !== 2 && !(z !== 0 && zonaArc(l, vx, vy, zero) === 2 && gresit(li + z, x, y))) parte(dc, sg * (l.r - rho), 3 * li);
            }
            laSfarsit = laCapatArc(l, true, x, y);
          } else {
            // La o latură, tangenta e aceeași la capete (TIX, TIY). Cât e celula dincolo de începutul laturii (sa, în lungul ei) și
            // dincolo de capăt (sb): fiecare din capătul lui, nu din t socotit din început (la o latură lungă, cu capătul lângă
            // originea grilei, (t − 1) · L greșea cu câteva rotunjiri ale celulei: 21.E↑-6).
            const px = x - AX[li]!, py = y - AY[li]!, sa = px * ix + py * iy, sb = ex * ix + ey * iy, cr = ix * py - iy * px, acr = cr < 0 ? -cr : cr;
            if (acr > peste) continue;
            // Regula vecinei doar dincolo de rotunjire: o celulă chiar pe normala unui capăt (sb = 0, calculat ± rotunjire) e a benzii.
            if (sa >= -ovl && sb <= ovl && !(sb > zero ? gresit(li + 1, x, y) : sa < -zero && gresit(li - 1, x, y))) parte(acr, cr, 3 * li);
            laSfarsit = sb >= -ovl;
          }
          // Vârful de la capătul bucății (cu bucata următoare) sau capătul căii deschise.
          if (laSfarsit) {
            if (VARF[li]) {
              const ci = ix * ey - iy * ex, pv = PV[li]!, latura = pv !== 0 ? pv : ci;
              let dv: number;
              if (COLT[li]) {
                const kn = (li + 1) % nl, co = TOX[kn]! * ey - TOY[kn]! * ex, ai = ci < 0 ? -ci : ci, ao = co < 0 ? -co : co;
                dv = ai > ao ? ai : ao;
              } else dv = Math.sqrt(ex * ex + ey * ey);
              if (!(dv > dMin + 1e-12 * (1 + dMin)) && (dorita === 0 || pv !== -dorita) && laInceput((li + 1) % nl, x, y)) parte(dv, latura, 3 * li + 1);
            } else if (capRotund) parte(Math.sqrt(ex * ex + ey * ey), ix * ey - iy * ex, 3 * li + 1);
          }
          // Capătul de început al căii deschise.
          if (!inchisa && li === 0 && capRotund && laInceput(0, x, y)) {
            const fx = x - AX[0]!, fy = y - AY[0]!;
            parte(Math.sqrt(fx * fx + fy * fy), TOX[0]! * fy - TOY[0]! * fx, 2);
          }
        }
        if (idMin >= 0) valori[k] = inaltime(o, inaltimeProfil(p, uMin));
      }
    }
    statisticaExtrudare.celule += (i1 - i0) * (j1 - j0);
    statisticaExtrudare.laturi += judecate;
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
