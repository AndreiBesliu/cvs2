/**
 * Oracolul guilloche-ului (ADR 0188, felia 10.9↑a), scris separat de aplicație (fără nimic din `src/`): spirograful pe hârtie
 * (hipotrohoida și epitrohoida, din formulele ADR-ului), numărul de ture după care se închide, și distanța de la fiecare
 * eșantion al unei forme ieșite la curba exactă (urmărită în sensul parametrului, cu o căutare locală, apoi secțiunea de aur).
 * Eșantioanele formelor vin din oracolul chenarului (același format JSON, `poligon`).
 */
import { poligon, type FormaJson } from './chenar.ts';

type P = { readonly x: number; readonly y: number };
export type SpirografHartie = {
  readonly fel: 'hipo' | 'epi';
  readonly R: number;
  readonly r: number;
  readonly d: number;
  readonly centru: P;
  /** Rotirea de pornire, în grade, în sens trigonometric, în jurul centrului. */
  readonly rotire: number;
};

/** Punctul spirografului la parametrul t (unghiul centrului cercului mic). */
export function punct(s: SpirografHartie, t: number): P {
  const k = s.fel === 'hipo' ? s.R - s.r : s.R + s.r;
  const w = (k / s.r) * t;
  const x = k * Math.cos(t) + (s.fel === 'hipo' ? s.d * Math.cos(w) : -s.d * Math.cos(w));
  const y = k * Math.sin(t) - s.d * Math.sin(w);
  const a = (s.rotire * Math.PI) / 180;
  return { x: s.centru.x + x * Math.cos(a) - y * Math.sin(a), y: s.centru.y + x * Math.sin(a) + y * Math.cos(a) };
}

const cmmdc = (a: number, b: number): number => (b === 0 ? a : cmmdc(b, a % b));

/** De câte ori se învârte centrul cercului mic până se închide curba (R, r rotunjite la 0,001 mm): r / cmmdc(R, r). */
export function ture(R: number, r: number): number {
  const Ri = Math.round(R * 1000), ri = Math.round(r * 1000);
  return ri / cmmdc(Ri, ri);
}

/** Cea mai mare distanță de la un eșantion al formei la curba exactă (forma începe la t = 0 și merge în sensul lui t). */
export function abatere(f: FormaJson, s: SpirografHartie, n = 12): number {
  const T = 2 * Math.PI * ture(s.R, s.r);
  const dist = (q: P, t: number): number => { const p = punct(s, t); return Math.hypot(p.x - q.x, p.y - q.y); };
  let tc = 0, max = 0;
  for (const q of poligon(f, n)) {
    // Căutarea locală în jurul ultimului parametru găsit (forma nu sare înapoi), apoi secțiunea de aur. Fereastra e îngustă
    // (eșantioanele stau la sub 0,03 din t unul de altul): una largă ar sări, la o încrucișare a curbei, pe celălalt fir.
    let best = tc, db = Infinity;
    const lo = tc - 0.02, hi = Math.min(T + 0.02, tc + 0.15);
    for (let k = 0; k <= 300; k++) {
      const t = lo + ((hi - lo) * k) / 300, d = dist(q, t);
      if (d < db) { db = d; best = t; }
    }
    let a = best - (hi - lo) / 300, b = best + (hi - lo) / 300;
    const phi = (Math.sqrt(5) - 1) / 2;
    for (let i = 0; i < 60; i++) {
      const x1 = b - phi * (b - a), x2 = a + phi * (b - a);
      if (dist(q, x1) <= dist(q, x2)) b = x2; else a = x1;
    }
    const t = (a + b) / 2, d = Math.min(db, dist(q, t));
    if (d < db) best = t;
    tc = Math.max(tc, best);
    max = Math.max(max, Math.min(db, d));
  }
  return max;
}

/** Aria (cu semn) a unei forme închise, pe eșantioane dese. */
export function arie(f: FormaJson, n = 64): number {
  const p = poligon(f, n);
  let a = 0;
  for (let i = 0; i < p.length; i++) { const u = p[i]!, v = p[(i + 1) % p.length]!; a += u.x * v.y - v.x * u.y; }
  return a / 2;
}
