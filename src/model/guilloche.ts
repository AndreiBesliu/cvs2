/**
 * Guilloche (ADR 0188, felia 10.9↑a), pur: spirograful (hipotrohoida și epitrohoida) și rozeta (o formă repetată pe cerc,
 * micșorată treptat și răsucită). Totul în lume (coordonatele foii); ies forme obișnuite, deci documentul nu se schimbă.
 *
 * Spirograful iese ca o singură cale închisă pe strat, din cubice Hermite cu derivatele exacte, sub toleranță (prin
 * `anvelopaContur`, cu harta t ↦ P(t)); R și r se rotunjesc la 0,001 mm, ca numărul de ture să fie exact (r / cmmdc(R, r)).
 * Rozeta trece fiecare copie printr-o similitudine (rotire, scalare uniformă), deci liniile, arcele și cubicele rămân exacte.
 * Garda pe ieșire (lecția chenarului, ADR 0187 a-5): abaterea măsurată peste toleranță, o curbă care nu se închide sau o
 * coordonată care nu e un număr devin refuz, nu un desen stricat.
 */
import type { Contur, Punct } from '../geom/conturBaza.ts';
import { compune, rotatie, scalare, transformaContur, translatie } from '../geom/matrice.ts';
import { anvelopaContur, type Harta, type StareAnvelopa } from './anvelopa.ts';
import type { VarfDoc } from './document.ts';

export type Spirograf = {
  readonly fel: 'hipo' | 'epi';
  /** Raza cercului fix (mm). */
  readonly R: number;
  /** Raza cercului care se rostogolește (mm). */
  readonly r: number;
  /** Distanța punctului urmărit de centrul cercului mic (mm, ≥ 0). */
  readonly d: number;
  readonly centru: Punct;
  /** Rotirea de pornire (grade, în sens trigonometric). */
  readonly rotire: number;
};

export type OptiuniSpirograf = {
  /** Câte căi (1–5), cu d crescut cu `pasD` de la una la alta. */
  readonly straturi: number;
  readonly pasD: number;
  /** Abaterea curbei ieșite față de cea exactă (mm). */
  readonly toleranta: number;
};

export const OPTIUNI_SPIROGRAF: OptiuniSpirograf = { straturi: 1, pasD: 1, toleranta: 0.01 };

/** Cel mult atâtea ture ale cercului mic până se închide curba. */
export const TURE_MAXIME = 500;
/** Câte segmente de pornire pe o tură (2π din t), înainte de împărțirea după toleranță. */
const SEGMENTE_PE_TURA = 24;

export type Rozeta = {
  /** Câte copii, cu originalul (2–360). */
  readonly n: number;
  readonly centru: Punct;
  /** 360: cercul întreg, la pas egal; mai puțin: de la original până la ultima copie, în n − 1 pași. */
  readonly unghi: number;
  /** Factorul ultimei copii față de prima (0 < scala ≤ 1), pe trepte egale. */
  readonly scala: number;
  /** Rotirea în plus pe fiecare treaptă (grade). */
  readonly rasucire: number;
};

/**
 * De ce nu: valorile greșite (`valori`); prea multe ture (`ture`); prea multe segmente (`prea-multe`); garda pe ieșire
 * (`abatere`); nicio formă de repetat (`forma`).
 */
export type MotivGuilloche = 'valori' | 'ture' | 'prea-multe' | 'abatere' | 'forma';

export type FormaGuilloche = { readonly inchis: boolean; readonly varfuri: VarfDoc[] };
export type RezultatSpirograf = { readonly ok: true; readonly forme: readonly FormaGuilloche[]; readonly ture: number } | { readonly ok: false; readonly motiv: MotivGuilloche };
export type RezultatRozeta = { readonly ok: true; readonly forme: readonly Contur[] } | { readonly ok: false; readonly motiv: MotivGuilloche };

const cmmdc = (a: number, b: number): number => (b === 0 ? a : cmmdc(b, a % b));
const finit = (...x: number[]): boolean => x.every((v) => Number.isFinite(v));

/** Spirograful: câte o cale închisă pe strat, sau motivul. */
export function spirograf(s: Spirograf, o: OptiuniSpirograf): RezultatSpirograf {
  if (!finit(s.R, s.r, s.d, s.centru.x, s.centru.y, s.rotire, o.pasD, o.toleranta) || !Number.isInteger(o.straturi)) return { ok: false, motiv: 'valori' };
  const Ri = Math.round(s.R * 1000), ri = Math.round(s.r * 1000);
  if (Ri <= 0 || ri <= 0 || s.d < 0 || o.straturi < 1 || o.straturi > 5 || o.toleranta <= 0) return { ok: false, motiv: 'valori' };
  if (s.fel === 'hipo' && ri >= Ri) return { ok: false, motiv: 'valori' };
  const nTure = ri / cmmdc(Ri, ri);
  if (nTure > TURE_MAXIME) return { ok: false, motiv: 'ture' };
  const R = Ri / 1000, r = ri / 1000;
  const forme: FormaGuilloche[] = [];
  for (let k = 0; k < o.straturi; k++) {
    const d = s.d + k * o.pasD;
    if (d < 0) return { ok: false, motiv: 'valori' };
    const f = cale(s.fel, R, r, d, s.centru, s.rotire, nTure, o.toleranta);
    if (typeof f === 'string') return { ok: false, motiv: f };
    forme.push(f);
  }
  return { ok: true, forme, ture: nTure };
}

function cale(fel: 'hipo' | 'epi', R: number, r: number, d: number, c: Punct, rotire: number, nTure: number, tol: number): FormaGuilloche | MotivGuilloche {
  const k = fel === 'hipo' ? R - r : R + r, q = k / r, sd = fel === 'hipo' ? 1 : -1;
  const a = (rotire * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a);
  const roteste = (x: number, y: number): Punct => ({ x: x * ca - y * sa, y: x * sa + y * ca });
  const H: Harta = {
    rupturiX: [],
    la: (p) => {
      const t = p.x, w = q * t;
      const x = k * Math.cos(t) + sd * d * Math.cos(w), y = k * Math.sin(t) - d * Math.sin(w);
      const dx = -k * Math.sin(t) - sd * d * q * Math.sin(w), dy = k * Math.cos(t) - d * q * Math.cos(w);
      const P = roteste(x, y), D = roteste(dx, dy);
      return { p: { x: c.x + P.x, y: c.y + P.y }, dx: D, dy: { x: 0, y: 0 } };
    },
  };
  const T = 2 * Math.PI * nTure, n = SEGMENTE_PE_TURA * nTure;
  const drum: Contur = { inchis: false, varfuri: Array.from({ length: n + 1 }, (_, i) => ({ p: { x: (T * i) / n, y: 0 }, s: { tip: 'L' as const } })) };
  const st: StareAnvelopa = { abatere: 0, curbe: 0, linii: 0 };
  const v = anvelopaContur(drum, H, tol, st);
  if (v === 'prea-multe') return 'prea-multe';
  if (!v || v.length < 3) return 'abatere';
  // Garda pe ieșire: abaterea măsurată, închiderea (ultimul vârf pe primul), numerele.
  if (st.abatere > tol * (1 + 1e-9)) return 'abatere';
  const prim = v[0]!, ultim = v[v.length - 1]!;
  if (Math.hypot(ultim.p.x - prim.p.x, ultim.p.y - prim.p.y) > 1e-6) return 'abatere';
  const varfuri = v.slice(0, -1);
  for (const x of varfuri) {
    if (!finit(x.p.x, x.p.y) || (x.s.tip === 'C' && !finit(x.s.c1.x, x.s.c1.y, x.s.c2.x, x.s.c2.y))) return 'abatere';
  }
  return { inchis: true, varfuri };
}

/** Rozeta: formele date, repetate de n ori în jurul centrului, sau motivul. */
export function rozeta(forme: readonly Contur[], o: Rozeta): RezultatRozeta {
  if (forme.length === 0) return { ok: false, motiv: 'forma' };
  if (!finit(o.centru.x, o.centru.y, o.unghi, o.scala, o.rasucire) || !Number.isInteger(o.n)) return { ok: false, motiv: 'valori' };
  if (o.n < 2 || o.n > 360 || !(o.unghi > 0 && o.unghi <= 360) || !(o.scala > 0 && o.scala <= 1)) return { ok: false, motiv: 'valori' };
  const pas = o.unghi >= 360 ? 360 / o.n : o.unghi / (o.n - 1);
  const rez: Contur[] = [];
  for (let k = 0; k < o.n; k++) {
    if (k === 0) { rez.push(...forme); continue; }
    const f = 1 - ((1 - o.scala) * k) / (o.n - 1);
    const M = compune(translatie(o.centru.x, o.centru.y), compune(rotatie(k * (pas + o.rasucire)), compune(scalare(f), translatie(-o.centru.x, -o.centru.y))));
    for (const c of forme) rez.push(transformaContur(c, M));
  }
  return { ok: true, forme: rez };
}
