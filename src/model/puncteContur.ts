/**
 * Punctele după care se judecă unde stă o tăietură față de găurile prin foaie (ADR 0133, precizările din 02.01; felia 28.9↑g-9).
 * Un contur închis stă întreg de o parte a oricărei găuri (regiunea refuză contururile închise care se ating), deci îl spune
 * primul lui vârf. O cale deschisă poate trece marginea unei găuri (o gravură care pleacă de pe ramă și intră în gaură): o
 * spun toate vârfurile ei și puncte pe fiecare segment, la cel mult `PAS_CALE_DESCHISA` unul de altul, deci gaura în care intră
 * oricare parte a ei o cuprinde. O trecere mai scurtă decât pasul, peste colțul unei găuri, poate scăpa.
 */
import { cerculArcului, numarSegmente, segment, type Contur, type Punct, type Segment } from '../geom/conturBaza.ts';

/** Pasul punctelor pe segmentele unei căi deschise, în mm. */
export const PAS_CALE_DESCHISA = 0.5;

/** O margine de sus a lungimii segmentului: coarda (linie), lungimea arcului, poligonul de control (cubică). */
function lungimeSus(a: Punct, b: Punct, s: Segment): number {
  const d = (p: Punct, q: Punct): number => Math.sqrt((q.x - p.x) * (q.x - p.x) + (q.y - p.y) * (q.y - p.y));
  if (s.tip === 'C') return d(a, s.c1) + d(s.c1, s.c2) + d(s.c2, b);
  const c = d(a, b);
  if (s.tip === 'A' && Math.abs(s.bulge) > 1e-12) {
    const k = Math.abs(s.bulge);
    return Number.isFinite(k * k) ? (c * (1 + k * k) * Math.atan(k)) / k : c * k * (Math.PI / 2);
  }
  return c;
}

/** Punctul de la parametrul t al segmentului (linie, arc, cubică). */
function punctLa(a: Punct, b: Punct, s: Segment, t: number): Punct {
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

/**
 * Punctele unui contur, pentru cuprinderi: al unui contur închis, primul vârf; al unei căi deschise, vârfurile și punctele de
 * pe segmente, la cel mult `pas` (după o margine de sus a lungimii), în ordinea căii. Fără vârfuri, niciunul.
 */
export function puncteContur(c: Contur, pas = PAS_CALE_DESCHISA): Punct[] {
  const v0 = c.varfuri[0]?.p;
  if (!v0) return [];
  if (c.inchis) return [v0];
  const rez: Punct[] = [v0];
  for (let i = 0; i < numarSegmente(c); i++) {
    const { a, b, s } = segment(c, i);
    const n = Math.max(1, Math.ceil(lungimeSus(a, b, s) / pas));
    for (let k = 1; k < n; k++) rez.push(punctLa(a, b, s, k / n));
    rez.push(b);
  }
  return rez;
}
