import { miscariPeRand } from '../ir/blocuri.ts';
import { baleiajArc, type Miscare } from '../ir/ir.ts';

/**
 * Clicul pe traseu (ADR 0183 §1, felia 10.5↑b): cu „Arată traseul” pornit, un clic lângă o mișcare de tăiere (G1, G2, G3,
 * nu cele rapide) alege elementul căruia îi aparține, după eticheta lui `element` din program (`<instanța>/<nodul>`). Pur:
 * distanța în planul XY, exactă pe linie și pe arc; Z nu contează (traseul se vede de sus).
 */

/** Distanța de la `p` la segmentul [a, b]. */
function laSegment(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax, dy = by - ay;
  const l2 = dx * dx + dy * dy;
  const u = l2 > 0 ? Math.min(1, Math.max(0, ((px - ax) * dx + (py - ay) * dy) / l2)) : 0;
  return Math.hypot(px - (ax + u * dx), py - (ay + u * dy));
}

/** Distanța de la `p` la arcul din `a` în `b`, în jurul lui `c`, în sensul dat (un arc închis e cercul întreg). */
function laArc(px: number, py: number, ax: number, ay: number, bx: number, by: number, c: { readonly x: number; readonly y: number }, trigonometric: boolean): number {
  const r = Math.hypot(ax - c.x, ay - c.y);
  const b = baleiajArc({ x: ax, y: ay }, { x: bx, y: by }, c, trigonometric);
  const a0 = Math.atan2(ay - c.y, ax - c.x);
  // Unghiul punctului față de început, măsurat în sensul arcului, în [0, 2π).
  let u = Math.atan2(py - c.y, px - c.x) - a0;
  if (b < 0) u = -u;
  u = ((u % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  if (u <= Math.abs(b)) return Math.abs(Math.hypot(px - c.x, py - c.y) - r);
  return Math.min(Math.hypot(px - ax, py - ay), Math.hypot(px - bx, py - by));
}

/**
 * Elementul (`<instanța>/<nodul>`) al celei mai apropiate mișcări de tăiere aflate la cel mult `toleranta` de (x, y), sau
 * `null`. Mișcările de dinaintea primei etichete cu element nu aparțin niciunui element.
 */
export function elementPeTraseu(miscari0: readonly Miscare[], x: number, y: number, toleranta: number): string | null {
  // Blocurile de tăieri (ADR 0324), citite pe rând, fără să desfacă programul (felia 18.1↑h-13).
  let px = Number.NaN, py = Number.NaN;
  let element: string | null = null;
  let cel: { readonly element: string; readonly d: number } | null = null;
  for (const m of miscariPeRand(miscari0)) {
    if (m.tip === 'eticheta') {
      if (m.element !== undefined) element = m.element;
      continue;
    }
    if (m.tip === 'schimba-scula') {
      px = Number.NaN;
      py = Number.NaN;
      continue;
    }
    if (m.tip !== 'rapida' && m.tip !== 'taiere' && m.tip !== 'arc') continue;
    const nx = m.la.X ?? px, ny = m.la.Y ?? py;
    if (m.tip !== 'rapida' && element !== null && Number.isFinite(px) && Number.isFinite(py) && Number.isFinite(nx) && Number.isFinite(ny)) {
      // O cutie lărgită cu toleranța sare segmentele departe de clic (pe linie; arcul se măsoară mereu).
      const departe = m.tip === 'taiere'
        && (x < Math.min(px, nx) - toleranta || x > Math.max(px, nx) + toleranta || y < Math.min(py, ny) - toleranta || y > Math.max(py, ny) + toleranta);
      if (!departe) {
        const d = m.tip === 'arc'
          ? laArc(x, y, px, py, nx, ny, m.centru, m.sens === 'trigonometric')
          : laSegment(x, y, px, py, nx, ny);
        if (d <= toleranta && (cel === null || d < cel.d)) cel = { element, d };
      }
    }
    px = nx;
    py = ny;
  }
  return cel?.element ?? null;
}

/** Instanța unui element (`<instanța>/<nodul>`), dintre instanțele date; `null` dacă nu e niciuna. */
export function instantaElementului(element: string, instante: readonly string[]): string | null {
  // Cel mai lung prefix: un id de instanță care conține „/” nu se confundă cu unul mai scurt.
  let ales: string | null = null;
  for (const i of instante) if (element.startsWith(`${i}/`) && (ales === null || i.length > ales.length)) ales = i;
  return ales;
}

/** Căutarea pentru pânză: instanța (dintre `ids`) mișcării de tăiere de lângă un punct (mm), sau null. */
export function instantaPeTraseu(miscari: readonly Miscare[], ids: readonly string[]): (x: number, y: number, toleranta: number) => string | null {
  return (x, y, toleranta) => {
    const el = elementPeTraseu(miscari, x, y, toleranta);
    return el === null ? null : instantaElementului(el, ids);
  };
}
