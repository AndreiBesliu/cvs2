/**
 * Încrucișările împletite (ADR 0306 §2 și precizarea din 29.11; felia 16.B↑c): pe un profil pe linie, căile unei operații se
 * taie exact (linii și arce, nu celule); la fiecare încrucișare, o trecere e deasupra (tăiată neschimbată) și cealaltă
 * dedesubt, care nu taie în banda de deasupra lărgită cu jocul: pe calea ei, un interval oprit (adâncimea 0) și rampa înapoi.
 * Pur: îl cheamă lucrarea (`job.ts`), pe căile tăiate, în lume.
 */
import { cerculArcului, numarSegmente, segment, type Contur, type Punct, type Segment } from '../geom/contur.ts';
import { peArc } from '../geom/distanta.ts';
import type { Miscare } from '../ir/ir.ts';
import { fundProfil, retragereMuchie } from '../model/profilMargine.ts';
import { adancimeCanelura, EPS_CANELURA, TOL_CANELURA, type FormaRampa, type NodCanelura, type ParametriCanelura } from './caneluraAdancime.ts';
import { lungimeBucla, parcurge, punctLa } from './parcurgere.ts';
import type { ParametriTraseu, RezultatTraseu } from './traseu.ts';

/** Câmpul operației, cu inversările deja în lume (`p`) și cum le-a scris omul, în coordonatele piesei (`eticheta`). */
export type ParametriIncrucisari = {
  readonly joc: number;
  readonly lungimeRampa: number;
  readonly forma?: FormaRampa | undefined;
  readonly inversate?: readonly { readonly p: Punct; readonly eticheta: Punct }[] | undefined;
};
/** O trecere: calea (indicele ei în ordinea operației) și poziția s pe ea. */
export type Trecere = { readonly cale: number; readonly s: number };
/** O încrucișare: punctul, cele două treceri și care e deasupra. */
export type Incrucisare = { readonly punct: Punct; readonly treceri: readonly [Trecere, Trecere]; readonly sus: 0 | 1 };
/** Un interval oprit pe o cale, [a, b]; pe o cale închisă, a ∈ [0, P) și b poate trece de P (peste primul vârf). */
export type IntervalOprit = { readonly a: number; readonly b: number };
export type PlanIncrucisari =
  | { readonly ok: true; readonly incrucisari: readonly Incrucisare[]; readonly intervale: readonly (readonly IntervalOprit[])[]; readonly avertismente: readonly string[] }
  | { readonly ok: false; readonly motiv: string };

/** Sub atât, două căi care se taie se refuză (ADR 0306 §2). */
export const UNGHI_MINIM_INCRUCISARE = Math.PI / 18;
/** O încrucișare mai aproape de atât de capătul unei căi deschise se refuză (mm). */
export const LANGA_CAPAT = 0.01;
/** Cât de departe poate fi punctul unei inversări de încrucișarea pe care o întoarce (mm). */
export const RAZA_INVERSARE = 0.5;
/** Sub atât, două puncte (sau două poziții pe cale) sunt același (mm). */
const EPS = 1e-6;
/** Distanța de la încrucișare la care se citește direcția căilor, de o parte și de alta (mm). */
const DELTA = 1e-4;

type FormaLatime =
  | { readonly tip: 'plata' } | { readonly tip: 'bila' } | { readonly tip: 'v'; readonly unghi: number; readonly varf?: number | undefined }
  | { readonly tip: 'toroidala'; readonly raza: number } | { readonly tip: 'profil'; readonly puncte: readonly (readonly [number, number])[] };

/**
 * Lățimea la față a canelurii tăiate de freză la adâncimea D (ADR 0306 §2): plata, diametrul; V-ul, 2·D·tan(θ/2) plus vârful
 * plat (cel mult diametrul); bila și toroidala, din rază (diametrul de la raza colțului în sus); profilul, 2·r(D).
 */
export function latimeLaFata(s: { readonly diametru: number; readonly forma?: FormaLatime | undefined }, D: number): number {
  const R = s.diametru / 2, f = s.forma;
  if (!f || f.tip === 'plata') return s.diametru;
  if (f.tip === 'v') return Math.min(s.diametru, (f.varf ?? 0) + 2 * D * Math.tan(((f.unghi * Math.PI) / 180) / 2));
  if (f.tip === 'bila') return D >= R ? s.diametru : 2 * Math.sqrt(D * (2 * R - D));
  if (f.tip === 'toroidala') return D >= f.raza ? s.diametru : 2 * (R - f.raza + Math.sqrt(D * (2 * f.raza - D)));
  return 2 * (fundProfil(f.puncte) + retragereMuchie(f.puncte, D));
}

// ── Geometria căilor ─────────────────────────────────────────────────────────────────────────────────────────────────

type Cerc = ReturnType<typeof cerculArcului>;
type Seg = { readonly a: Punct; readonly b: Punct; readonly s: Segment; readonly s0: number; readonly L: number; readonly cerc: Cerc | null };
type Cale = { readonly c: Contur; readonly P: number; readonly inchis: boolean; readonly seg: readonly Seg[] };

function cale(c: Contur): Cale {
  const seg: Seg[] = [];
  let s0 = 0;
  for (let i = 0; i < numarSegmente(c); i++) {
    const { a, b, s } = segment(c, i);
    const cerc = s.tip === 'A' ? cerculArcului(a, b, s.bulge) : null;
    const L = cerc ? cerc.raza * Math.abs(cerc.baleiaj) : Math.hypot(b.x - a.x, b.y - a.y);
    seg.push({ a, b, s, s0, L, cerc });
    s0 += L;
  }
  return { c, P: lungimeBucla(c), inchis: c.inchis, seg };
}

const mod = (s: number, P: number): number => (P > 0 ? s - Math.floor(s / P) * P : 0);
/** Punctul căii la s (pe o cale închisă, s se ia modulo P; pe una deschisă, în [0, P]). */
function la(k: Cale, s: number): Punct {
  const t = k.inchis ? mod(s, k.P) : Math.min(k.P, Math.max(0, s));
  return punctLa(k.c, t)?.p ?? { x: NaN, y: NaN };
}
/** Direcția de mers a căii la s (tangenta segmentului de acolo). */
function tangenta(k: Cale, s: number): Punct {
  const t = k.inchis ? mod(s, k.P) : Math.min(k.P, Math.max(0, s));
  return punctLa(k.c, t)?.t ?? { x: NaN, y: NaN };
}
const cruce = (u: Punct, v: Punct): number => u.x * v.y - u.y * v.x;
const dif = (u: Punct, v: Punct): Punct => ({ x: u.x - v.x, y: u.y - v.y });
const dist = (u: Punct, v: Punct): number => Math.hypot(u.x - v.x, u.y - v.y);
const f3 = (x: number): string => x.toFixed(3);
const unde = (p: Punct): string => `(${f3(p.x)}, ${f3(p.y)})`;

/** Poziția pe arc a unghiului u (relativ la start, în sensul arcului), sau null dacă nu e pe arc (cu toleranța de lungime). */
function peArcLa(cerc: Cerc, u: number): number | null {
  const doiPi = 2 * Math.PI, tol = 1e-9 / Math.max(cerc.raza, 1e-12), bal = Math.abs(cerc.baleiaj);
  const rel = cerc.baleiaj >= 0 ? mod(u - cerc.start, doiPi) : mod(cerc.start - u, doiPi);
  if (rel <= bal + tol) return Math.min(rel, bal);
  if (rel >= doiPi - tol) return 0;
  return null;
}

type Lovitura = { readonly x: Punct; readonly fp: number; readonly fq: number } | 'suprapuse';

/** Punctele comune a două segmente, cu pozițiile (lungimea de la începutul fiecăruia); 'suprapuse' la o bucată comună. */
function intersectii(p: Seg, q: Seg): Lovitura[] {
  if (!p.cerc && !q.cerc) return liniiLinii(p, q);
  if (!p.cerc) return linieArc(p, q, false);
  if (!q.cerc) return linieArc(q, p, true);
  return arcArc(p, q);
}

function liniiLinii(p: Seg, q: Seg): Lovitura[] {
  const r = dif(p.b, p.a), t = dif(q.b, q.a), w = dif(q.a, p.a);
  const lr = Math.hypot(r.x, r.y), lt = Math.hypot(t.x, t.y);
  if (!(lr > 0 && lt > 0)) return [];
  const d = cruce(r, t);
  if (Math.abs(d) <= 1e-12 * lr * lt) {
    // Paralele: o bucată comună doar dacă sunt pe aceeași dreaptă și proiecțiile se suprapun mai mult decât un punct.
    if (Math.abs(cruce(w, r)) / lr > 1e-9) return [];
    const u0 = (w.x * r.x + w.y * r.y) / lr, u1 = ((q.b.x - p.a.x) * r.x + (q.b.y - p.a.y) * r.y) / lr;
    const lo = Math.max(0, Math.min(u0, u1)), hi = Math.min(lr, Math.max(u0, u1));
    return hi - lo > EPS ? ['suprapuse'] : [];
  }
  const u = cruce(w, t) / d, v = cruce(w, r) / d;
  const eu = 1e-9 / lr, ev = 1e-9 / lt;
  if (u < -eu || u > 1 + eu || v < -ev || v > 1 + ev) return [];
  const uu = Math.min(1, Math.max(0, u)), vv = Math.min(1, Math.max(0, v));
  return [{ x: { x: p.a.x + r.x * uu, y: p.a.y + r.y * uu }, fp: uu * lr, fq: vv * lt }];
}

/** Linia l cu arcul a; `intors`: rezultatul cu pozițiile în ordinea (a, l). */
function linieArc(l: Seg, a: Seg, intors: boolean): Lovitura[] {
  const cerc = a.cerc as Cerc;
  const r = dif(l.b, l.a), lr = Math.hypot(r.x, r.y);
  if (!(lr > 0)) return [];
  const f = dif(l.a, cerc.centru);
  const rr = r.x * r.x + r.y * r.y, fr = f.x * r.x + f.y * r.y;
  const dl = Math.abs(cruce(r, f)) / lr;
  const us: number[] = [];
  if (dl > cerc.raza + 1e-9) return [];
  if (Math.abs(dl - cerc.raza) <= 1e-9) us.push(-fr / rr);
  else {
    const disc = Math.sqrt(Math.max(0, fr * fr - rr * (f.x * f.x + f.y * f.y - cerc.raza * cerc.raza)));
    us.push((-fr - disc) / rr, (-fr + disc) / rr);
  }
  const rez: Lovitura[] = [];
  const eu = 1e-9 / lr;
  for (const u of us) {
    if (u < -eu || u > 1 + eu) continue;
    const uu = Math.min(1, Math.max(0, u));
    const x = { x: l.a.x + r.x * uu, y: l.a.y + r.y * uu };
    const rel = peArcLa(cerc, Math.atan2(x.y - cerc.centru.y, x.x - cerc.centru.x));
    if (rel === null) continue;
    const fl = uu * lr, fa = rel * cerc.raza;
    rez.push(intors ? { x, fp: fa, fq: fl } : { x, fp: fl, fq: fa });
  }
  return rez;
}

function arcArc(p: Seg, q: Seg): Lovitura[] {
  const c1 = p.cerc as Cerc, c2 = q.cerc as Cerc;
  const d = dist(c1.centru, c2.centru);
  const r1 = c1.raza, r2 = c2.raza;
  if (d <= 1e-12) {
    if (Math.abs(r1 - r2) > 1e-9) return [];
    // Același cerc: o bucată comună dacă arcele se suprapun pe mai mult decât un punct (pe eșantioane din q, pe p).
    let comune = 0;
    for (let k = 1; k < 16; k++) {
      const u = c2.start + (c2.baleiaj * k) / 16;
      if (peArcLa(c1, u) !== null) comune++;
    }
    return comune > 0 ? ['suprapuse'] : [];
  }
  if (d > r1 + r2 + 1e-9 || d < Math.abs(r1 - r2) - 1e-9) return [];
  const ex = { x: (c2.centru.x - c1.centru.x) / d, y: (c2.centru.y - c1.centru.y) / d };
  const a = (r1 * r1 - r2 * r2 + d * d) / (2 * d);
  const tang = Math.abs(d - (r1 + r2)) <= 1e-9 || Math.abs(d - Math.abs(r1 - r2)) <= 1e-9;
  const h = tang ? 0 : Math.sqrt(Math.max(0, r1 * r1 - a * a));
  const baza = { x: c1.centru.x + ex.x * a, y: c1.centru.y + ex.y * a };
  const puncte = h === 0 ? [baza] : [{ x: baza.x - ex.y * h, y: baza.y + ex.x * h }, { x: baza.x + ex.y * h, y: baza.y - ex.x * h }];
  const rez: Lovitura[] = [];
  for (const x of puncte) {
    const u1 = peArcLa(c1, Math.atan2(x.y - c1.centru.y, x.x - c1.centru.x));
    const u2 = peArcLa(c2, Math.atan2(x.y - c2.centru.y, x.x - c2.centru.x));
    if (u1 === null || u2 === null) continue;
    rez.push({ x, fp: u1 * r1, fq: u2 * r2 });
  }
  return rez;
}

const cutie = (s: Seg): { x0: number; y0: number; x1: number; y1: number } => {
  if (!s.cerc) return { x0: Math.min(s.a.x, s.b.x), y0: Math.min(s.a.y, s.b.y), x1: Math.max(s.a.x, s.b.x), y1: Math.max(s.a.y, s.b.y) };
  // Cutia cercului întreg: o margine de sus a arcului, destul pentru a sări perechile departe.
  const { centru: c, raza: r } = s.cerc;
  return { x0: c.x - r, y0: c.y - r, x1: c.x + r, y1: c.y + r };
};

/** Distanța pe cale între două poziții (pe o cale închisă, pe drumul mai scurt). */
function distS(k: Cale, a: number, b: number): number {
  const d = Math.abs(a - b);
  return k.inchis ? Math.min(d, k.P - d) : d;
}

// ── Planul ───────────────────────────────────────────────────────────────────────────────────────────────────────────

type Bruta = { readonly i: number; readonly si: number; readonly j: number; readonly sj: number; readonly x: Punct };

/**
 * Planul încrucișărilor operației (ADR 0306 §2): căile, în ordinea operației; `w` e lățimea la față a frezei la adâncimea
 * operației, `rd` jumătatea lățimii frezei de dedesubt (aceeași freză: w / 2). Întoarce încrucișările, cine e deasupra,
 * intervalele oprite pe fiecare cale (unite) și avertismentele inversărilor fără încrucișare; sau refuzul, cu motiv.
 */
export function planIncrucisari(contururi: readonly Contur[], param: ParametriIncrucisari, w: number, rd: number): PlanIncrucisari {
  const cai = contururi.map(cale);
  // 1. Punctele comune, exact pe segmente.
  const brute: Bruta[] = [];
  for (let i = 0; i < cai.length; i++) {
    for (let j = i; j < cai.length; j++) {
      const A = cai[i] as Cale, B = cai[j] as Cale;
      for (let k = 0; k < A.seg.length; k++) {
        const p = A.seg[k] as Seg, cp = cutie(p);
        for (let l = i === j ? k + 1 : 0; l < B.seg.length; l++) {
          const q = B.seg[l] as Seg, cq = cutie(q);
          if (cp.x1 < cq.x0 - 1e-9 || cq.x1 < cp.x0 - 1e-9 || cp.y1 < cq.y0 - 1e-9 || cq.y1 < cp.y0 - 1e-9) continue;
          for (const h of intersectii(p, q)) {
            if (h === 'suprapuse') return { ok: false, motiv: `încrucișările: căile ${i + 1} și ${j + 1} se ating fără să se taie (o bucată comună, lângă ${unde(p.a)})` };
            const si = p.s0 + h.fp, sj = q.s0 + h.fq;
            // Pe aceeași cale, vârful comun a două segmente vecine nu e o încrucișare.
            if (i === j && distS(A, si, sj) <= EPS) continue;
            brute.push(i === j && sj < si ? { i, si: sj, j, sj: si, x: h.x } : { i, si, j, sj, x: h.x });
          }
        }
      }
    }
  }
  // 2. Aceeași încrucișare găsită pe două segmente (la un vârf): una singură.
  const unice: Bruta[] = [];
  for (const b of brute) {
    const A = cai[b.i] as Cale, B = cai[b.j] as Cale;
    if (unice.some((u) => u.i === b.i && u.j === b.j && distS(A, u.si, b.si) <= EPS && distS(B, u.sj, b.sj) <= EPS)) continue;
    unice.push(b);
  }
  // 3. Refuzurile geometrice: lângă capăt, tangenta, unghiul, încrucișarea triplă.
  for (const u of unice) {
    for (const [k, s] of [[u.i, u.si], [u.j, u.sj]] as const) {
      const c = cai[k] as Cale;
      if (!c.inchis && (s < LANGA_CAPAT || s > c.P - LANGA_CAPAT)) {
        return { ok: false, motiv: `încrucișarea de la ${unde(u.x)} e prea aproape de capătul căii ${k + 1} (sub ${LANGA_CAPAT} mm)` };
      }
    }
    const A = cai[u.i] as Cale, B = cai[u.j] as Cale;
    const a0 = la(A, u.si - DELTA), a1 = la(A, u.si + DELTA), b0 = la(B, u.sj - DELTA), b1 = la(B, u.sj + DELTA);
    const tA = dif(a1, a0);
    if (cruce(tA, dif(b0, u.x)) * cruce(tA, dif(b1, u.x)) >= 0) {
      return { ok: false, motiv: `încrucișările: căile ${u.i + 1} și ${u.j + 1} se ating fără să se taie în ${unde(u.x)}` };
    }
    // Unghiul dintre căi, pe direcțiile segmentelor de o parte și de alta a punctului (la un vârf, cel mai mic); tangentele
    // segmentelor, nu coardele: pe linii, unghiul e exact.
    let unghi = Math.PI / 2;
    for (const da of [tangenta(A, u.si - DELTA), tangenta(A, u.si + DELTA)]) {
      for (const db of [tangenta(B, u.sj - DELTA), tangenta(B, u.sj + DELTA)]) {
        const c = Math.abs(da.x * db.x + da.y * db.y) / (Math.hypot(da.x, da.y) * Math.hypot(db.x, db.y));
        unghi = Math.min(unghi, Math.acos(Math.min(1, c)));
      }
    }
    // Exact 10° trece (cu o toleranță de 1e-9°, ca oracolul).
    if (unghi < UNGHI_MINIM_INCRUCISARE - (1e-9 * Math.PI) / 180) {
      return { ok: false, motiv: `încrucișările: căile ${u.i + 1} și ${u.j + 1} se taie sub 10° în ${unde(u.x)} (${((unghi * 180) / Math.PI).toFixed(1)}°)` };
    }
  }
  for (let a = 0; a < unice.length; a++) {
    for (let b = a + 1; b < unice.length; b++) {
      if (dist((unice[a] as Bruta).x, (unice[b] as Bruta).x) <= EPS) {
        return { ok: false, motiv: `încrucișările: prin ${unde((unice[a] as Bruta).x)} trec mai mult de două treceri (o încrucișare triplă)` };
      }
    }
  }
  // 4. Alternarea: căile în ordine, trecerile pe s; „următoarea” = deasupra la începutul fiecărei căi.
  const sus: Array<0 | 1 | undefined> = unice.map(() => undefined);
  const pe: Array<Array<{ readonly k: number; readonly t: 0 | 1; readonly s: number }>> = cai.map(() => []);
  unice.forEach((u, k) => { pe[u.i]?.push({ k, t: 0, s: u.si }); pe[u.j]?.push({ k, t: 1, s: u.sj }); });
  for (const lista of pe) {
    lista.sort((x, y) => x.s - y.s);
    let deasupra = true;
    for (const { k, t } of lista) {
      if (sus[k] === undefined) sus[k] = deasupra ? t : ((1 - t) as 0 | 1);
      deasupra = sus[k] !== t;
    }
  }
  // 5. Inversările: fiecare întoarce încrucișarea cea mai apropiată, la cel mult 0,5 mm.
  const avertismente: string[] = [];
  for (const inv of param.inversate ?? []) {
    let best = -1, bd = Infinity;
    unice.forEach((u, k) => { const d = dist(u.x, inv.p); if (d < bd) { bd = d; best = k; } });
    if (best >= 0 && bd <= RAZA_INVERSARE + 1e-12) sus[best] = (1 - (sus[best] as 0 | 1)) as 0 | 1;
    else avertismente.push(`încrucișarea de la ${unde(inv.eticheta)} nu mai e pe desen: inversarea nu schimbă nimic`);
  }
  const incrucisari: Incrucisare[] = unice.map((u, k) => ({
    punct: u.x, treceri: [{ cale: u.i, s: u.si }, { cale: u.j, s: u.sj }] as const, sus: sus[k] as 0 | 1,
  }));
  // 6. Intervalele oprite, pe calea fiecărei treceri de dedesubt.
  const R = w / 2 + param.joc + rd;
  const h = R / Math.sin(UNGHI_MINIM_INCRUCISARE);
  const surse: Array<Array<{ readonly a: number; readonly b: number; readonly k: number }>> = cai.map(() => []);
  incrucisari.forEach((x, k) => {
    const o = x.treceri[x.sus], u = x.treceri[(1 - x.sus) as 0 | 1];
    const iv = intervalOprit(cai[u.cale] as Cale, u.s, cai[o.cale] as Cale, o.s, R, h);
    surse[u.cale]?.push({ ...iv, k });
  });
  const intervale = surse.map((l, i) => uneste(cai[i] as Cale, l));
  // 7. O trecere de deasupra pe un interval oprit al căii ei, lărgit cu rampa, n-ar mai fi tăiată neschimbată.
  const Lr = param.lungimeRampa;
  for (let k = 0; k < incrucisari.length; k++) {
    const x = incrucisari[k] as Incrucisare, o = x.treceri[x.sus], c = cai[o.cale] as Cale;
    for (const iv of intervale[o.cale] ?? []) {
      const inauntru = (s: number): boolean => s >= iv.a - Lr - 1e-9 && s <= iv.b + Lr + 1e-9;
      if (!(inauntru(o.s) || (c.inchis && (inauntru(o.s + c.P) || inauntru(o.s - c.P))))) continue;
      const alta = incrucisari[iv.k] as Incrucisare;
      if (iv.k === k) return { ok: false, motiv: `încrucișările: bucla de la ${unde(x.punct)} e prea mică: trecerea de dedesubt ajunge pe cea de deasupra; mărește bucla sau scurtează rampa încrucișărilor (${Lr} mm)` };
      return { ok: false, motiv: `încrucișările de la ${unde(x.punct)} și ${unde(alta.punct)} sunt prea aproape: trecerea de deasupra a primei cade pe intervalul oprit al celei de-a doua, lărgit cu rampa de ${Lr} mm; depărtează-le sau scurtează rampa` };
    }
  }
  return { ok: true, incrucisari, intervale: intervale.map((l) => l.map(({ a, b }) => ({ a, b }))), avertismente };
}

/** Distanța de la punctul q la bucata căii `o` dintre pozițiile lo și hi (pe o cale închisă, desfășurate). */
function distantaLaBucata(o: Cale, lo: number, hi: number, q: Punct): number {
  // Bucla întreagă (fereastra mai lungă decât ea): distanța la toată calea, fără să se mai despartă.
  const intreaga = o.inchis && hi - lo >= o.P;
  if (o.inchis && !intreaga && (lo < 0 || hi > o.P)) {
    const a = mod(lo, o.P), b = a + (hi - lo);
    return b <= o.P ? distantaLaBucata(o, a, b, q) : Math.min(distantaLaBucata(o, a, o.P, q), distantaLaBucata(o, 0, b - o.P, q));
  }
  const x0 = intreaga ? 0 : Math.max(0, lo), x1 = intreaga ? o.P : Math.min(o.P, hi);
  let d = Infinity;
  for (const s of o.seg) {
    const a0 = Math.max(x0, s.s0), a1 = Math.min(x1, s.s0 + s.L);
    if (a1 < a0 || s.L <= 0) continue;
    const f0 = (a0 - s.s0) / s.L, f1 = (a1 - s.s0) / s.L;
    if (!s.cerc) {
      const ax = s.a.x + (s.b.x - s.a.x) * f0, ay = s.a.y + (s.b.y - s.a.y) * f0;
      const bx = s.a.x + (s.b.x - s.a.x) * f1, by = s.a.y + (s.b.y - s.a.y) * f1;
      const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
      const t = l2 === 0 ? 0 : Math.max(0, Math.min(1, ((q.x - ax) * dx + (q.y - ay) * dy) / l2));
      d = Math.min(d, Math.hypot(q.x - (ax + t * dx), q.y - (ay + t * dy)));
    } else {
      const { centru: c, raza: r, start, baleiaj } = s.cerc;
      const u0 = start + baleiaj * f0, bal = baleiaj * (f1 - f0);
      const u = Math.atan2(q.y - c.y, q.x - c.x);
      if (peArc(u, u0, bal)) d = Math.min(d, Math.abs(Math.hypot(q.x - c.x, q.y - c.y) - r));
      else {
        const ua = u0, ub = u0 + bal;
        d = Math.min(d, Math.hypot(q.x - c.x - r * Math.cos(ua), q.y - c.y - r * Math.sin(ua)), Math.hypot(q.x - c.x - r * Math.cos(ub), q.y - c.y - r * Math.sin(ub)));
      }
    }
  }
  return d;
}

/**
 * Intervalul oprit al trecerii de dedesubt (calea u, poziția su): componenta, care conține su, a lui
 * {s : distanța de la u(s) la bucata de deasupra < R}, cu bucata = calea o pe [so − h, so + h]. Distanța e 1-Lipschitz în s,
 * deci se poate înainta cu −g(s) fără a sări peste margine; marginea, prin înjumătățire.
 */
function intervalOprit(u: Cale, su: number, o: Cale, so: number, R: number, h: number): { readonly a: number; readonly b: number } {
  const g = (s: number): number => distantaLaBucata(o, so - h, so + h, la(u, s)) - R;
  const margine = (dir: 1 | -1): number => {
    const limita = u.inchis ? su + dir * u.P : dir > 0 ? u.P : 0;
    let s = su, gv = g(s), prev = su;
    for (;;) {
      if (gv >= 0) break;
      let urm = s + dir * Math.max(-gv, 1e-4);
      if (dir > 0 ? urm >= limita : urm <= limita) {
        if (g(limita) < 0) return limita;
        urm = limita;
      }
      prev = s; s = urm; gv = g(s);
    }
    let lo = prev, hi = s;
    for (let k = 0; k < 80 && Math.abs(hi - lo) > 1e-11; k++) {
      const m = (lo + hi) / 2;
      if (g(m) < 0) lo = m; else hi = m;
    }
    return hi;
  };
  const b = margine(1), a = margine(-1);
  if (u.inchis && b - a >= u.P) return { a: 0, b: u.P };
  if (u.inchis) { const a0 = mod(a, u.P); return { a: a0, b: a0 + (b - a) }; }
  return { a, b };
}

/** Intervalele unei căi, unite când se ating sau se suprapun (pe o cale închisă, și peste primul vârf). */
function uneste<T extends { readonly a: number; readonly b: number; readonly k: number }>(c: Cale, l: readonly T[]): Array<{ a: number; b: number; k: number }> {
  const s = [...l].sort((x, y) => x.a - y.a).map((x) => ({ a: x.a, b: x.b, k: x.k }));
  const rez: Array<{ a: number; b: number; k: number }> = [];
  for (const x of s) {
    const u = rez[rez.length - 1];
    if (u && x.a <= u.b + 1e-9) u.b = Math.max(u.b, x.b);
    else rez.push(x);
  }
  if (c.inchis && rez.length > 1) {
    const prim = rez[0] as { a: number; b: number; k: number }, ultim = rez[rez.length - 1] as { a: number; b: number; k: number };
    if (ultim.b >= prim.a + c.P - 1e-9) { ultim.b = Math.max(ultim.b, prim.b + c.P); rez.shift(); }
  }
  if (c.inchis && rez.some((x) => x.b - x.a >= c.P - 1e-9)) return [{ a: 0, b: c.P, k: rez[0]?.k ?? 0 }];
  return rez;
}

// ── Traseul ──────────────────────────────────────────────────────────────────────────────────────────────────────────

const rampa = (t: number, forma: FormaRampa): number => (forma === 'lin' ? Math.sin((Math.PI / 2) * t) : t);

/**
 * Traseul unei căi cu treceri de dedesubt (ADR 0306 §2): adâncimea d(s) = min(capetele de la §1, încrucișările), cu 0 pe
 * intervalele oprite și rampa `lungimeRampa` înapoi; fiecare trecere k merge la max(−d(s), −a_k), doar unde d(s) > a_{k−1},
 * pe bucăți, fiecare pornind în aer, pe fundul trecerii dinainte. Pe o cale închisă, pozițiile se desfășoară de la capătul
 * primului interval, deci nicio bucată nu trece peste el. Pe rampele line, coardele cu săgeata sub `TOL_CANELURA`.
 */
export function traseuIncrucisari(
  c: Contur, adancimi: readonly number[], intervale: readonly IntervalOprit[], pi: { readonly lungimeRampa: number; readonly forma?: FormaRampa | undefined },
  canelura: ParametriCanelura | undefined, p: ParametriTraseu,
): RezultatTraseu {
  const P = lungimeBucla(c), D = adancimi[adancimi.length - 1] ?? 0;
  const L = pi.lungimeRampa, forma = pi.forma ?? 'liniar';
  const inceput = c.inchis ? (intervale[0]?.b ?? 0) : 0, sfarsit = c.inchis ? inceput + P : P;
  // Copiile intervalelor în domeniul [inceput, sfarsit].
  const copii: IntervalOprit[] = [];
  for (const iv of intervale) {
    for (const k of c.inchis ? [-1, 0, 1, 2] : [0]) {
      const a = iv.a + k * P, b = iv.b + k * P;
      if (b >= inceput - L - 1e-9 && a <= sfarsit + L + 1e-9) copii.push({ a, b });
    }
  }
  copii.sort((x, y) => x.a - y.a);
  const cuCapete = canelura !== undefined && canelura.capete !== 'drept' && !c.inchis;
  const d1 = (s: number): number => (cuCapete ? adancimeCanelura(canelura, D, P, Math.min(P, Math.max(0, s))) : D);
  const d2 = (s: number): number => {
    let m = Infinity;
    for (const iv of copii) {
      if (s >= iv.a && s <= iv.b) return 0;
      m = Math.min(m, s < iv.a ? iv.a - s : s - iv.b);
    }
    return m >= L ? D : D * rampa(m / L, forma);
  };
  const d = (s: number): number => Math.min(d1(s), d2(s));
  // Punctele fixe: capetele, marginile intervalelor și ale rampelor, mijloacele dintre intervale, capetele rampelor §1.
  const fixe: number[] = [inceput, sfarsit];
  for (let k = 0; k < copii.length; k++) {
    const iv = copii[k] as IntervalOprit;
    fixe.push(iv.a, iv.b, iv.a - L, iv.b + L);
    const urm = copii[k + 1];
    if (urm) fixe.push((iv.b + urm.a) / 2);
  }
  const n = Math.max(1, Math.ceil((Math.PI / 2) * Math.sqrt(D / (8 * TOL_CANELURA))));
  if (forma === 'lin') {
    for (const iv of copii) for (let j = 1; j < n; j++) fixe.push(iv.a - (j / n) * L, iv.b + (j / n) * L);
  }
  if (cuCapete) {
    const L1 = canelura.capete === 'fus' ? P / 2 : (canelura.lungimeRampa ?? 0);
    const r1 = canelura.capete === 'inceput' || canelura.capete === 'amandoua' || canelura.capete === 'fus';
    const r2 = canelura.capete === 'sfarsit' || canelura.capete === 'amandoua' || canelura.capete === 'fus';
    if (r1) fixe.push(L1);
    if (r2) fixe.push(P - L1);
    if ((canelura.forma ?? 'liniar') === 'lin') {
      for (let j = 1; j < n; j++) { if (r1) fixe.push((j / n) * L1); if (r2) fixe.push(P - (j / n) * L1); }
    }
  }
  let puncte = unice(fixe.filter((s) => s >= inceput - 1e-12 && s <= sfarsit + 1e-12));
  // Unde se schimbă cine dă minimul (o rampă §1 față de una a încrucișării), pe eșantioane, apoi prin înjumătățire.
  if (cuCapete) {
    const noi: number[] = [];
    for (let k = 0; k + 1 < puncte.length; k++) {
      const x0 = puncte[k] as number, x1 = puncte[k + 1] as number;
      let a = x0, fa = d1(a) - d2(a);
      for (let j = 1; j <= 32; j++) {
        const b = x0 + ((x1 - x0) * j) / 32, fb = d1(b) - d2(b);
        if (fa * fb < 0) noi.push(radacina((s) => d1(s) - d2(s), a, b));
        a = b; fa = fb;
      }
    }
    puncte = unice([...puncte, ...noi]);
  }
  const m: Miscare[] = [];
  const geom = cale(c);
  let aDe = 0;
  for (const aLa of adancimi) {
    const toate = unice([...puncte, ...nivel(puncte, d, aDe), ...nivel(puncte, d, aLa)]);
    const inauntru = (s: number): boolean => d(s) > aDe + 1e-9;
    // Cota la s; la marginea unei bucăți (găsită prin înjumătățire), exact pe fundul trecerii dinainte, iar pe palier, exact
    // la trecerea de acum; la fața plăcii, 0 (nu −0).
    const cota = (s: number): number => {
      const ds = d(s), z = ds >= aLa - 1e-9 ? -aLa : ds <= aDe + 1e-9 ? -aDe : -ds;
      return z === 0 ? 0 : z;
    };
    const bucati: NodCanelura[][] = [];
    let cur: NodCanelura[] | null = null;
    for (let k = 0; k < toate.length; k++) {
      const s = toate[k] as number, inn = inauntru(s);
      const urmInauntru = k + 1 < toate.length && inauntru(toate[k + 1] as number);
      if (cur) {
        cur.push({ s, z: cota(s) });
        if (inn) continue;
        bucati.push(cur);
        cur = null;
        // Adâncimea doar atinge trecerea dinainte aici: bucata următoare pornește din același punct.
        if (urmInauntru) cur = [{ s, z: cota(s) }];
      } else if (inn || urmInauntru) {
        cur = [{ s, z: cota(s) }];
      }
    }
    if (cur) bucati.push(cur);
    aDe = aLa;
    for (const b of bucati) {
      const noduri = curata(b);
      const primul = noduri[0];
      if (!primul || noduri.length < 2 || (noduri[noduri.length - 1] as NodCanelura).s - primul.s <= EPS_CANELURA) continue;
      const start = la(geom, primul.s);
      m.push({ tip: 'rapida', la: { Z: p.zSigur } });
      m.push({ tip: 'rapida', la: { X: start.x, Y: start.y } });
      m.push({ tip: 'taiere', la: { Z: primul.z }, avans: p.avansPlonjare });
      const r = parcurge(c, noduri, p.avans, p.avansPlonjare);
      if (!r.ok) return r;
      for (const x of r.miscari) m.push(x);
      m.push({ tip: 'rapida', la: { Z: p.zSigur } });
    }
  }
  return { ok: true, miscari: m };
}

/** Pozițiile, sortate, fără dubluri la sub `EPS_CANELURA`. */
function unice(l: readonly number[]): number[] {
  const s = [...l].sort((a, b) => a - b), rez: number[] = [];
  for (const x of s) if (rez.length === 0 || x - (rez[rez.length - 1] as number) > EPS_CANELURA) rez.push(x);
  return rez;
}
/** Unde d(s) = nivel, între punctele fixe (pe fiecare bucată d e monotonă). */
function nivel(puncte: readonly number[], d: (s: number) => number, v: number): number[] {
  const rez: number[] = [];
  for (let k = 0; k + 1 < puncte.length; k++) {
    const a = puncte[k] as number, b = puncte[k + 1] as number;
    if ((d(a) - v) * (d(b) - v) < 0) rez.push(radacina((s) => d(s) - v, a, b));
  }
  return rez;
}
function radacina(f: (s: number) => number, a0: number, b0: number): number {
  let a = a0, b = b0;
  const fa = f(a);
  for (let k = 0; k < 100 && b - a > 1e-12; k++) {
    const m = (a + b) / 2;
    if ((f(m) < 0) === (fa < 0)) a = m; else b = m;
  }
  return (a + b) / 2;
}
/** Nodurile unei bucăți fără dubluri (sub `EPS_CANELURA`), cu ultimul păstrat. */
function curata(b: readonly NodCanelura[]): NodCanelura[] {
  const rez: NodCanelura[] = [];
  for (const x of b) {
    const u = rez[rez.length - 1];
    if (u && x.s - u.s <= EPS_CANELURA) { rez[rez.length - 1] = x.s > u.s ? x : u; continue; }
    rez.push(x);
  }
  return rez;
}
