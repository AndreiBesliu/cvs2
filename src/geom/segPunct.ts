/**
 * Un segment al unui contur (capetele și felul lui: linie, arc cu bulge, cubică) și punctul și derivata lui după parametru,
 * pe t în [0, 1]. Mutate din `model/reparare.ts` (felia 10.6↑b), ca anvelopa textului să le aibă fără restul reparării.
 */
import { cerculArcului, type Punct, type Segment } from './contur.ts';

export type Seg = { readonly a: Punct; readonly b: Punct; readonly s: Segment };

export function punctPe(g: Seg, t: number): Punct {
  const { a, b, s } = g;
  if (s.tip === 'C') {
    const u = 1 - t;
    const k0 = u * u * u, k1 = 3 * u * u * t, k2 = 3 * u * t * t, k3 = t * t * t;
    return { x: k0 * a.x + k1 * s.c1.x + k2 * s.c2.x + k3 * b.x, y: k0 * a.y + k1 * s.c1.y + k2 * s.c2.y + k3 * b.y };
  }
  if (s.tip === 'A' && Math.abs(s.bulge) > 1e-12) {
    const { centru, raza, start, baleiaj } = cerculArcului(a, b, s.bulge);
    const u = start + baleiaj * t;
    return { x: centru.x + raza * Math.cos(u), y: centru.y + raza * Math.sin(u) };
  }
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

/** Derivata segmentului după parametrul lui (ADR 0184 o folosește pentru tangentele hărții). */
export function derivataPe(g: Seg, t: number): Punct {
  const { a, b, s } = g;
  if (s.tip === 'C') {
    const u = 1 - t;
    return {
      x: 3 * (u * u * (s.c1.x - a.x) + 2 * u * t * (s.c2.x - s.c1.x) + t * t * (b.x - s.c2.x)),
      y: 3 * (u * u * (s.c1.y - a.y) + 2 * u * t * (s.c2.y - s.c1.y) + t * t * (b.y - s.c2.y)),
    };
  }
  if (s.tip === 'A' && Math.abs(s.bulge) > 1e-12) {
    const { raza, start, baleiaj } = cerculArcului(a, b, s.bulge);
    const u = start + baleiaj * t;
    return { x: -raza * baleiaj * Math.sin(u), y: raza * baleiaj * Math.cos(u) };
  }
  return { x: b.x - a.x, y: b.y - a.y };
}
