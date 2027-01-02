/**
 * Sculptura reliefului (ADR 0381, feliile 22.A↑a–b), pură: pensulele pe un strat (adaugă, scoate, netezește, șterge, întinde),
 * cu tușa ca linie frântă în mm ai grilei. Fiecare celulă primește pensula o singură dată pe tușă (§1:
 * învelitoarea), după cea mai mică distanță d de la centrul ei la un segment al tușei, cu ponderea α = t · f(d / R).
 *
 * Totul pe dale (256 × 256, ADR 0311): tușa citește doar dalele de care are nevoie (`sursa.strat(k)`, o dată fiecare) și ține
 * starea doar pe dalele atinse. Un segment nou schimbă doar celulele din cutia lui (plus raza): așa, același cod dă tușa văzută
 * pe firul principal, segment cu segment (modul pânzei), și tușa aplicată în worker, toată odată, cu aceleași valori. Doar cu
 * + − × ÷ și √ (`relief.determinism.test.ts`): aceeași hartă în browser și în Node.
 *
 * `hartaDupaTusa` scrie harta nouă a stratului (ADR 0381 §5): doar dalele schimbate se cuantizează din nou și primesc octeți și
 * amprentă; restul își păstrează intrarea, deci istoricul de anulare și baza cresc doar cu ce a atins tușa.
 */
import type { ModRelief } from '../model/document.ts';
import { sha256 } from './amprenta.ts';
import { citeste, cuantizeaza, dalaDinOcteti, octetiDala } from './dala.ts';
import { CELULE_DALA, dale as numarDale, LATURA_DALA } from './grila.ts';
import { textHarta, type Harta, type IntrareDala } from './harta.ts';

export const FELURI_PENSULA = ['adauga', 'scoate', 'netezeste', 'sterge', 'intinde'] as const;
export type FelPensula = (typeof FELURI_PENSULA)[number];
export const CADERI = ['neteda', 'sferica', 'liniara', 'plata'] as const;
export type Cadere = (typeof CADERI)[number];
export type TintaStergere = 'dedesubt' | 'zero';

/** Pensula (ADR 0381 §1): raza în mm ai grilei (pe foaie, împărțită la scara elementului), tăria în (0, 1], înălțimea în mm. */
export type Pensula = {
  readonly fel: FelPensula;
  readonly raza: number;
  readonly taria: number;
  readonly inaltime: number;
  readonly cadere: Cadere;
  readonly spre: TintaStergere;
};

/** O tușă: pensula, modul stratului pe care se trage (golul) și punctele (x0, y0, x1, y1, …), în mm ai grilei. */
export type TusaDate = { readonly pensula: Pensula; readonly mod: ModRelief; readonly puncte: readonly number[] };

/** Raza, cel mult atâtea celule (două dale). */
export const RAZA_MAXIMA_CELULE = 512;
export const INALTIME_MAXIMA = 1000;
export const PUNCTE_MAXIM = 20_000;
/** Jumătatea pătratului netezirii, cel mult atâtea celule. */
export const K_MAXIM = 64;
/**
 * Egalitatea dintre două segmente ale tușei (ADR 0381 §1, completarea din 22.A↑-2): distanțele la cel mult 10⁻⁹ mm. Un segment
 * ia locul celui de până la el doar dacă e mai aproape cu mai mult de atât, deci la egalitate primul câștigă, oricât zgomot de
 * rotunjire ar avea distanțele (la Întinde, direcția și σ țin de segment).
 */
export const EGALITATE = 1e-9;
const MODURI: ReadonlySet<string> = new Set(['aduna', 'scade', 'inalt', 'jos', 'inlocuieste', 'inmulteste']);

type Grila = { readonly nx: number; readonly ny: number; readonly celula: number };

/** f(u) din ADR 0381 §1; 0 de la u = 1 încolo. */
export function cadere(c: Cadere, u: number): number {
  if (!(u < 1)) return 0;
  switch (c) {
    case 'neteda': { const a = 1 - u * u; return a * a; }
    case 'sferica': return Math.sqrt(1 - u * u);
    case 'liniara': return 1 - u;
    case 'plata': return 1;
  }
}

/** Pe un strat care adună sau scade, golul e totuna cu 0 în compus, deci pensula îl citește ca 0 și îl poate umple. */
export function golCaZero(mod: ModRelief): boolean {
  return mod === 'aduna' || mod === 'scade';
}

/** Jumătatea pătratului netezirii (ADR 0381 §2): min(64, max(1, round(R / (2c)))). */
export function kNetezire(raza: number, celula: number): number {
  return Math.min(K_MAXIM, Math.max(1, Math.round(raza / (2 * celula))));
}

/** Un punct al tușei, rotunjit la 10⁻⁶ mm (ADR 0381 §1), ca tușa să fie aceeași oriunde e trimisă. */
export function punctTusa(x: number): number {
  return Math.round(x * 1e6) / 1e6;
}

/**
 * Cât de departe de grilă poate sta un punct al tușei (completările din 22.A↑-3 și 22.A↑-4): în dreptunghiul grilei lărgit cu
 * `MARGINE_RAZE` · R pe fiecare parte, cu 10⁻⁶ mm pentru rotunjirea punctelor. Dincolo, punctul n-ar atinge nicio celulă în plus,
 * dar rotunjirea distanțelor (~X · 2⁻⁵² la X mm de origine) ar trece de pragul egalității (de la ~4 · 10⁶ mm) și ar hotărî din nou
 * cine câștigă. 2R, nu R: după o tăietură a tușei la dreptunghi (`taietorTusa`), piciorul oricărei celule atinse e la cel puțin R
 * de margine, deci lungimea tușei σ (Întinde citește min(σ, R)) e cel puțin R pe ambele drumuri, cel tăiat și cel adevărat.
 */
export const TOLERANTA_PUNCT = 1e-6;
export const MARGINE_RAZE = 2;
function margine(g: { readonly nx: number; readonly ny: number }, celula: number, raza: number): readonly [number, number, number, number] {
  const m = MARGINE_RAZE * raza;
  return [-m, -m, g.nx * celula + m, g.ny * celula + m];
}

/**
 * Tăietorul tușei (felia 22.A↑-4), pentru mausul tras dincolo de relief: fiecare punct nou dă punctele de adăugat la tușă, în
 * dreptunghiul `margine`, cu același drum înăuntrul lui. Un segment care iese sau intră se taie la dreptunghi (Liang–Barsky);
 * unul tot în afară nu dă nimic; o intrare după o ieșire se leagă pe marginea dreptunghiului, pe drumul mai scurt, prin colțurile
 * dintre ele. Marginea e la cel puțin 2R + c / 2 de orice centru: legătura nu atinge nicio celulă și nu intră în lanțul egalității
 * (R + 10⁻⁹). Punctele dinăuntru rămân exact cele date; cele de pe margine (tăieturile, colțurile) nu se rotunjesc: rotunjite,
 * ar muta linia segmentului tăiat.
 */
export function taietorTusa(g: Grila, raza: number): { readonly adauga: (x: number, y: number) => readonly number[] } {
  const [x0, y0, x1, y1] = margine(g, g.celula, raza), w = x1 - x0, h = y1 - y0, per = 2 * (w + h);
  const strange = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);
  /** Locul pe perimetru (de la colțul (x0, y0), în sensul trigonometric) al unui punct de pe margine. */
  const loc = (x: number, y: number): number => {
    const dj = Math.abs(y - y0), dd = Math.abs(x - x1), ds = Math.abs(y - y1), dst = Math.abs(x - x0), m = Math.min(dj, dd, ds, dst);
    if (m === dj) return strange(x - x0, 0, w);
    if (m === dd) return w + strange(y - y0, 0, h);
    if (m === ds) return w + h + strange(x1 - x, 0, w);
    return 2 * w + h + strange(y1 - y, 0, h);
  };
  const colturi: ReadonlyArray<readonly [number, number, number]> = [[0, x0, y0], [w, x1, y0], [w + h, x1, y1], [2 * w + h, x0, y1]];
  let ax = NaN, ay = NaN, ex = NaN, ey = NaN, out: number[] = [];
  const pune = (x: number, y: number): void => {
    if (x === ex && y === ey) return;
    ex = x; ey = y;
    out.push(x, y);
  };
  /** Legătura pe margine, de la ultimul punct pus (o ieșire) la (x, y) (o intrare), prin colțurile dintre ele. */
  const ocoleste = (x: number, y: number): void => {
    const s0 = loc(ex, ey), s1 = loc(x, y), inainte = (s1 - s0 + per) % per;
    const sens = inainte <= per - inainte ? 1 : -1, d = sens === 1 ? inainte : per - inainte;
    const pe = colturi.map(([s, cx, cy]) => ({ d: ((sens * (s - s0)) % per + per) % per, cx, cy })).filter((k) => k.d > 0 && k.d < d);
    for (const k of pe.sort((a, b) => a.d - b.d)) pune(k.cx, k.cy);
  };
  const inauntru = (x: number, y: number): boolean => x >= x0 && x <= x1 && y >= y0 && y <= y1;
  return {
    adauga: (x, y) => {
      out = [];
      if (ax !== ax) {
        if (inauntru(x, y)) pune(x, y);
        ax = x; ay = y;
        return out;
      }
      const dx = x - ax, dy = y - ay, p = [-dx, dx, -dy, dy], q = [ax - x0, x1 - ax, ay - y0, y1 - ay];
      let t0 = 0, t1 = 1, afara = false;
      for (let k = 0; k < 4 && !afara; k++) {
        const pk = p[k]!, qk = q[k]!;
        if (pk === 0) { if (qk < 0) afara = true; continue; }
        const r = qk / pk;
        if (pk < 0) { if (r > t1) afara = true; else if (r > t0) t0 = r; } else if (r < t0) afara = true; else if (r < t1) t1 = r;
      }
      if (!afara) {
        const punct = (t: number): readonly [number, number] => (t === 0 ? [ax, ay] : t === 1 ? [x, y] : [strange(ax + t * dx, x0, x1), strange(ay + t * dy, y0, y1)]);
        const [px, py] = punct(t0), [qx, qy] = punct(t1);
        if (t0 > 0) {
          if (ex === ex) ocoleste(px, py);
          pune(px, py);
        }
        pune(qx, qy);
      }
      ax = x; ay = y;
      return out;
    },
  };
}

/**
 * De ce nu se poate trage tușa pe grila cu celula dată, sau null; cu grila (nx, ny), și punctele dincolo de ea plus raza (ce
 * primește workerul). Fără grilă (verificarea pensulei din bandă), punctele nu se judecă.
 */
export function motivTusa(d: TusaDate, celula: number, grila?: { readonly nx: number; readonly ny: number }): string | null {
  const p = d.pensula;
  if (!(FELURI_PENSULA as readonly string[]).includes(p.fel)) return `pensula „${String(p.fel)}” nu există`;
  if (!(CADERI as readonly string[]).includes(p.cadere)) return `căderea „${String(p.cadere)}” nu există`;
  if (p.spre !== 'dedesubt' && p.spre !== 'zero') return `ștergerea spre „${String(p.spre)}” nu există`;
  if (!MODURI.has(d.mod)) return `modul stratului „${String(d.mod)}” nu există`;
  if (!(Number.isFinite(p.raza) && p.raza >= celula / 2 && p.raza <= RAZA_MAXIMA_CELULE * celula)) {
    return `raza pensulei trebuie să fie între o jumătate de celulă și ${RAZA_MAXIMA_CELULE} de celule`;
  }
  if (!(Number.isFinite(p.taria) && p.taria > 0 && p.taria <= 1)) return 'tăria pensulei trebuie să fie peste 0 și cel mult 100 %';
  if (!(Number.isFinite(p.inaltime) && p.inaltime > 0 && p.inaltime <= INALTIME_MAXIMA)) return `înălțimea tușei trebuie să fie peste 0 și cel mult ${INALTIME_MAXIMA} mm`;
  const n = d.puncte.length;
  if (n < 2 || n % 2 !== 0 || n > 2 * PUNCTE_MAXIM) return `tușa trebuie să aibă între un punct și ${PUNCTE_MAXIM} de puncte, câte x și y`;
  for (const x of d.puncte) if (!Number.isFinite(x)) return 'un punct al tușei nu e un număr';
  if (grila) {
    const [x0, y0, x1, y1] = margine(grila, celula, p.raza), T = TOLERANTA_PUNCT;
    for (let q = 0; q < n; q += 2) {
      const x = d.puncte[q]!, y = d.puncte[q + 1]!;
      if (!(x >= x0 - T && x <= x1 + T && y >= y0 - T && y <= y1 + T)) return 'un punct al tușei e dincolo de grila reliefului plus raza pensulei';
    }
  }
  return null;
}

/** Ce citește tușa: dalele stratului (valorile de dinainte de tușă) și, la ștergerea spre dedesubt, compusul de sub el. */
export type SursaTusa = {
  readonly strat: (k: number) => Float32Array;
  readonly sub?: (k: number) => Float32Array;
};

/** O cutie de celule, cu marginile incluse. */
export type Cutie = { readonly i0: number; readonly j0: number; readonly i1: number; readonly j1: number };

/** Tușa în lucru: punctele se adaugă unul câte unul, iar valorile noi stau pe dalele atinse. */
export type Tusa = {
  /** Punctul următor (mm ai grilei): cutia celulelor schimbate de segmentul lui, sau null (nimic nou). */
  readonly adauga: (x: number, y: number) => Cutie | null;
  /** Valoarea celulei (i, j) acum: cea nouă, dacă tușa a atins-o, altfel cea de dinainte. */
  readonly valoare: (i: number, j: number) => number;
  /** Dalele atinse, cu valorile noi (în ordinea atingerii). */
  readonly dale: () => ReadonlyMap<number, Float32Array>;
  /** Dalele stratului citite (cele atinse și vecinele lor până la k sau R): ale lor sunt octeții de trimis workerului. */
  readonly citite: () => ReadonlySet<number>;
  /** Dalele compusului de dedesubt citite (ștergerea spre dedesubt). */
  readonly cititeSub: () => ReadonlySet<number>;
  /**
   * Punctul următor al mausului, tăiat la grila plus 2R cu raza pensulei tușei (`taietorTusa`): punctele de dat tușei și de trimis
   * workerului. Tăietorul e al tușei (felia 22.A↑-5), deci cine o trage nu-i poate da altă rază.
   */
  readonly taie: (x: number, y: number) => readonly number[];
  /** Valoarea celulei (i, j) de dinaintea tușei, din sursă (cu ea se șterge peticul unei tușe renunțate; felia 22.A↑-5). */
  readonly vechi: (i: number, j: number) => number;
};

/**
 * Starea unei dale atinse: valorile noi și distanța cea mai mică la tușă (în dublă precizie: egalitatea se judecă la 10⁻⁹ mm).
 * Valoarea se socotește când distanța scade (cu σ și u ale segmentului care a coborât-o, la întindere), deci nimic altceva nu
 * trebuie ținut.
 */
type StareDala = { readonly nou: Float32Array; readonly dmin: Float64Array };

/** Tușa nouă pe grila `g`, cu pensula și modul stratului din `d` (punctele lui `d` nu se folosesc aici), peste `sursa`. */
export function tusaNoua(g: Grila, d: Omit<TusaDate, 'puncte'>, sursa: SursaTusa): Tusa {
  const p = d.pensula, L = LATURA_DALA, { tx } = numarDale(g.nx, g.ny), c = g.celula, R = p.raza;
  /** Marginea lanțului „primul câștigă”: R plus pragul egalității. */
  const RL = R + EGALITATE;
  const gol0 = golCaZero(d.mod), k = kNetezire(R, c);
  // Ținta ștergerii spre dedesubt (ADR 0381 §2): 0 pe un strat care adună sau scade, 1 pe unul care înmulțește, altfel compusul
  // de sub el (null).
  const tinta = p.spre === 'zero' || gol0 ? 0 : d.mod === 'inmulteste' ? 1 : null;
  const orig = new Map<number, Float32Array>(), subC = new Map<number, Float32Array>(), stari = new Map<number, StareDala>();
  const dalaOrig = (t: number): Float32Array => {
    let v = orig.get(t);
    if (!v) { v = sursa.strat(t); orig.set(t, v); }
    return v;
  };
  const cubOrig = (i: number, j: number): number => dalaOrig(Math.floor(j / L) * tx + Math.floor(i / L))[(j % L) * L + (i % L)] ?? NaN;
  const cubSub = (i: number, j: number): number => {
    const t = Math.floor(j / L) * tx + Math.floor(i / L);
    let v = subC.get(t);
    if (!v) { v = sursa.sub ? sursa.sub(t) : new Float32Array(CELULE_DALA); subC.set(t, v); }
    return v[(j % L) * L + (i % L)] ?? 0;
  };
  /**
   * Valoarea stratului de dinainte, interpolată biliniar în (x, y) (mm), din centrele celulelor citite (ADR 0381 §2); punctul se
   * aduce întâi în dreptunghiul centrelor, deci în afara grilei se prelungește valoarea marginii (completarea din 22.A↑-2).
   */
  const biliniar = (x: number, y: number): number => {
    let fx = x / c - 0.5, fy = y / c - 0.5;
    fx = fx < 0 ? 0 : fx > g.nx - 1 ? g.nx - 1 : fx;
    fy = fy < 0 ? 0 : fy > g.ny - 1 ? g.ny - 1 : fy;
    const i0 = Math.floor(fx), j0 = Math.floor(fy), wx = fx - i0, wy = fy - j0;
    let s = 0, w = 0;
    for (let q = 0; q < 4; q++) {
      const di = q & 1, dj = q >> 1, ww = (di ? wx : 1 - wx) * (dj ? wy : 1 - wy), i = i0 + di, j = j0 + dj;
      if (ww === 0 || i < 0 || j < 0 || i >= g.nx || j >= g.ny) continue;
      let v = cubOrig(i, j);
      if (v !== v) { if (!gol0) continue; v = 0; }
      s += ww * v;
      w += ww;
    }
    return w > 0 ? s / w : NaN;
  };
  const stare = (t: number): StareDala => {
    let s = stari.get(t);
    if (!s) {
      s = { nou: Float32Array.from(dalaOrig(t)), dmin: new Float64Array(CELULE_DALA).fill(Infinity) };
      stari.set(t, s);
    }
    return s;
  };
  let ax = NaN, ay = NaN, lungime = 0;

  /** Mediile de netezire pe cutia `b` (cu pătratul ±k în jurul fiecărei celule, în grilă), din stratul de dinainte. */
  const medii = (b: Cutie): { readonly m: (i: number, j: number) => number } => {
    const x0 = Math.max(0, b.i0 - k), x1 = Math.min(g.nx - 1, b.i1 + k), y0 = Math.max(0, b.j0 - k), y1 = Math.min(g.ny - 1, b.j1 + k);
    const W = x1 - x0 + 2, S = new Float64Array(W * (y1 - y0 + 2)), N = new Float64Array(S.length);
    for (let y = y0; y <= y1; y++) {
      const r = (y - y0 + 1) * W, rs = r - W;
      for (let x = x0; x <= x1; x++) {
        const v = cubOrig(x, y), q = x - x0 + 1;
        const s = v === v ? v : 0, n = v === v || gol0 ? 1 : 0;
        S[r + q] = s + (S[rs + q] ?? 0) + (S[r + q - 1] ?? 0) - (S[rs + q - 1] ?? 0);
        N[r + q] = n + (N[rs + q] ?? 0) + (N[r + q - 1] ?? 0) - (N[rs + q - 1] ?? 0);
      }
    }
    const suma = (T: Float64Array, a0: number, b0: number, a1: number, b1: number): number => {
      const ra = (b0 - y0) * W, rb = (b1 - y0 + 1) * W, qa = a0 - x0, qb = a1 - x0 + 1;
      return (T[rb + qb] ?? 0) - (T[ra + qb] ?? 0) - (T[rb + qa] ?? 0) + (T[ra + qa] ?? 0);
    };
    return {
      m: (i, j) => {
        const a0 = Math.max(x0, i - k), a1 = Math.min(x1, i + k), b0 = Math.max(y0, j - k), b1 = Math.min(y1, j + k);
        const n = suma(N, a0, b0, a1, b1);
        return n > 0 ? suma(S, a0, b0, a1, b1) / n : NaN;
      },
    };
  };

  /** Valoarea nouă a celulei (i, j), la distanța d de tușă (ADR 0381 §2). */
  const valoareNoua = (
    i: number, j: number, dist: number, med: { readonly m: (i: number, j: number) => number } | null, sig: number, ux: number, uy: number,
  ): number => {
    const z = cubOrig(i, j), gol = z !== z;
    if (gol && !gol0) return NaN;
    const zh = gol ? 0 : z, a = p.taria * cadere(p.cadere, dist / R);
    switch (p.fel) {
      case 'adauga': return zh + p.inaltime * a;
      case 'scoate': return zh - p.inaltime * a;
      case 'netezeste': {
        const m = med ? med.m(i, j) : NaN;
        if (m !== m) return z;
        const v = zh + a * (m - zh);
        return gol && v === 0 ? NaN : v;
      }
      case 'sterge': {
        if (gol) return NaN;
        if (p.spre === 'dedesubt' && a >= 1) return NaN;
        return zh + a * ((tinta ?? cubSub(i, j)) - zh);
      }
      case 'intinde': {
        const s = sig < R ? sig : R, zq = biliniar((i + 0.5) * c - s * ux, (j + 0.5) * c - s * uy);
        if (zq !== zq) return z;
        const v = zh + a * (zq - zh);
        return gol && v === 0 ? NaN : v;
      }
    }
  };

  /**
   * Segmentul (bx, by) → (ex, ey), început la lungimea `sig0` a tușei: celulele mai aproape de el decât de restul tușei primesc
   * valoarea nouă.
   */
  const segment = (bx: number, by: number, ex: number, ey: number, sig0: number): Cutie | null => {
    const dx = ex - bx, dy = ey - by, l2 = dx * dx + dy * dy, lung = Math.sqrt(l2);
    const ux = lung > 0 ? dx / lung : 0, uy = lung > 0 ? dy / lung : 0;
    // Cutia: celulele la mai puțin de R + EGALITATE (cele din [R, R + EGALITATE) intră în lanț, fără valoare).
    const i0 = Math.max(0, Math.ceil((Math.min(bx, ex) - RL) / c - 0.5)), i1 = Math.min(g.nx - 1, Math.floor((Math.max(bx, ex) + RL) / c - 0.5));
    const j0 = Math.max(0, Math.ceil((Math.min(by, ey) - RL) / c - 0.5)), j1 = Math.min(g.ny - 1, Math.floor((Math.max(by, ey) + RL) / c - 0.5));
    if (i0 > i1 || j0 > j1) return null;
    const med = p.fel === 'netezeste' ? medii({ i0, j0, i1, j1 }) : null;
    let ci0 = Infinity, cj0 = Infinity, ci1 = -Infinity, cj1 = -Infinity;
    for (let tj = Math.floor(j0 / L); tj <= Math.floor(j1 / L); tj++) {
      for (let ti = Math.floor(i0 / L); ti <= Math.floor(i1 / L); ti++) {
        const t = tj * tx + ti;
        let s: StareDala | null = null;
        for (let j = Math.max(j0, tj * L); j <= Math.min(j1, tj * L + L - 1); j++) {
          const py = (j + 0.5) * c, rand = (j - tj * L) * L;
          for (let i = Math.max(i0, ti * L); i <= Math.min(i1, ti * L + L - 1); i++) {
            const px = (i + 0.5) * c;
            // Piciorul pe segment; la capete, exact capătul (un capăt e și începutul segmentului următor: aceeași distanță).
            let u = 0, qx = bx - px, qy = by - py;
            if (l2 > 0) {
              u = ((px - bx) * dx + (py - by) * dy) / l2;
              if (u <= 0) u = 0;
              else if (u >= 1) { u = 1; qx = ex - px; qy = ey - py; } else { qx = bx + u * dx - px; qy = by + u * dy - py; }
            }
            const dist = Math.sqrt(qx * qx + qy * qy);
            // La marginea razei, egalitatea se aplică la fel (completarea din 22.A↑-3): un segment la [R, R + EGALITATE) nu pune
            // nimic, dar ține celula, ca unul de mai târziu la R − 10⁻¹⁵ s-o piardă (primul câștigă).
            if (!(dist < RL)) continue;
            s ??= stare(t);
            const idx = rand + (i - ti * L);
            if (!(dist < (s.dmin[idx] ?? Infinity) - EGALITATE)) continue;
            s.dmin[idx] = dist;
            if (!(dist < R)) continue;
            s.nou[idx] = valoareNoua(i, j, dist, med, sig0 + u * lung, ux, uy);
            if (i < ci0) ci0 = i;
            if (i > ci1) ci1 = i;
            if (j < cj0) cj0 = j;
            if (j > cj1) cj1 = j;
          }
        }
      }
    }
    return ci0 > ci1 ? null : { i0: ci0, j0: cj0, i1: ci1, j1: cj1 };
  };

  return {
    adauga: (x, y) => {
      if (ax !== ax) { ax = x; ay = y; return segment(x, y, x, y, 0); }
      if (x === ax && y === ay) return null;
      const b = segment(ax, ay, x, y, lungime);
      lungime += Math.sqrt((x - ax) * (x - ax) + (y - ay) * (y - ay));
      ax = x; ay = y;
      return b;
    },
    valoare: (i, j) => {
      const t = Math.floor(j / L) * tx + Math.floor(i / L), s = stari.get(t);
      return s ? s.nou[(j % L) * L + (i % L)] ?? NaN : cubOrig(i, j);
    },
    dale: () => new Map([...stari].map(([t, s]) => [t, s.nou])),
    citite: () => new Set(orig.keys()),
    cititeSub: () => new Set(subC.keys()),
    taie: taietorTusa(g, R).adauga,
    vechi: cubOrig,
  };
}

/** Tușa întreagă (toate punctele lui `d`), pe grila `g`, peste `sursa`; pensula se judecă întâi cu `motivTusa`. */
export function aplicaTusa(g: Grila, d: TusaDate, sursa: SursaTusa): Tusa {
  const t = tusaNoua(g, d, sursa);
  for (let q = 0; q + 1 < d.puncte.length; q += 2) t.adauga(d.puncte[q]!, d.puncte[q + 1]!);
  return t;
}

/** Harta unui strat nou, gol (ADR 0381 §1: „Strat nou de sculptură”). */
export function hartaGoala(nx: number, ny: number): Harta {
  const { tx, ty } = numarDale(nx, ny);
  return { v: 1, nx, ny, dale: Array<IntrareDala>(tx * ty).fill(null) };
}

/**
 * Citirea dalelor unei hărți, la cerere, din octeții dați (după amprentă): golul NaN, constanta, codurile. O dală ale cărei
 * octeți lipsesc (sau nu sunt o dală) se citește goală, iar amprenta ei intră în `lipsa` (cine citește o refuză apoi).
 */
export function citireDale(h: Harta, octeti: (amprenta: string) => Uint8Array | undefined): {
  readonly dala: (k: number) => Float32Array; readonly lipsa: () => ReadonlySet<string>;
} {
  const lipsa = new Set<string>(), cache = new Map<number, Float32Array>();
  return {
    dala: (k) => {
      const v0 = cache.get(k);
      if (v0) return v0;
      const e = h.dale[k] ?? null, out = new Float32Array(CELULE_DALA);
      if (e === null) out.fill(NaN);
      else if (typeof e === 'number') out.fill(e);
      else {
        const o = octeti(e), dl = o ? dalaDinOcteti(o) : null;
        if (dl) citeste(dl, out);
        else { lipsa.add(e); out.fill(NaN); }
      }
      cache.set(k, out);
      return out;
    },
    lipsa: () => lipsa,
  };
}

/** Harta stratului după tușă (ADR 0381 §5): doar dalele schimbate, cuantizate din nou, cu octeții și amprenta lor. */
export async function hartaDupaTusa(h: Harta, vechi: (k: number) => Float32Array, noi: ReadonlyMap<number, Float32Array>): Promise<{
  readonly harta: Harta; readonly text: string; readonly amprenta: string;
  readonly octeti: Readonly<Record<string, Uint8Array<ArrayBuffer>>>; readonly schimbate: readonly number[];
}> {
  const intrari: IntrareDala[] = [...h.dale], octeti: Record<string, Uint8Array<ArrayBuffer>> = {}, schimbate: number[] = [];
  for (const k of [...noi.keys()].sort((a, b) => a - b)) {
    const v = noi.get(k)!, o = vechi(k);
    let la = true;
    for (let q = 0; q < CELULE_DALA && la; q++) {
      const a = v[q] ?? NaN, b = o[q] ?? NaN;
      la = a === b || (a !== a && b !== b);
    }
    if (la) continue;
    // Valorile s-au schimbat în Float32, dar o schimbare sub pasul cuantizării poate da aceeași intrare (aceiași octeți): atunci
    // dala nu e schimbată (completarea din 22.A↑-2), altfel harta ar fi aceeași cu „schimbate” nevid.
    const dl = cuantizeaza(v);
    let intrare: IntrareDala, oc: Uint8Array<ArrayBuffer> | null = null;
    if (dl.fel === 'gol') intrare = null;
    else if (dl.fel === 'constanta') intrare = dl.m;
    else { oc = octetiDala(dl); intrare = await sha256(oc); }
    if (intrare === (h.dale[k] ?? null)) continue;
    if (oc && typeof intrare === 'string') octeti[intrare] = oc;
    intrari[k] = intrare;
    schimbate.push(k);
  }
  if (schimbate.length === 0) {
    const text = textHarta(h);
    return { harta: h, text, amprenta: await sha256(text), octeti, schimbate };
  }
  const harta: Harta = { v: 1, nx: h.nx, ny: h.ny, dale: intrari };
  const text = textHarta(harta);
  return { harta, text, amprenta: await sha256(text), octeti, schimbate };
}
