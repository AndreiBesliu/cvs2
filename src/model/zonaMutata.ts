/**
 * Zona unei finisări sau degroșări când rădăcina piesei se schimbă (ADR 0350, „Forma în document (20.1↑f-3)”; recenzia lui
 * 20.1↑f): dreptunghiul zonei stă în sistemul piesei, după matricea rădăcinii. Gruparea pune rădăcina veche sub un grup nou,
 * iar degruparea scoate un copil ca rădăcină, deci dreptunghiul se trece prin matricea care leagă sistemul vechi de cel nou,
 * ca zona să rămână pe loc, în lume. Pur.
 */
import { aplica, type Matrice } from '../geom/matrice.ts';
import type { Operatie, ZonaOperatie } from './document.ts';

/** Inversa unei matrice afine, sau null dacă e degenerată. */
export function inversa(m: Matrice): Matrice | null {
  const det = m.a * m.d - m.b * m.c;
  if (Math.abs(det) < 1e-15) return null;
  const a = m.d / det, b = -m.b / det, c = -m.c / det, d = m.a / det;
  return { a, b, c, d, e: -(a * m.e + c * m.f), f: -(b * m.e + d * m.f) };
}

/**
 * Dreptunghiul zonei trecut prin `m` (punctele noi = m · cele vechi), ca dreptunghi (colțul, laturile, unghiul), sau null când
 * `m` nu-l lasă dreptunghi (o întindere neuniformă sub un unghi). Alt fel de zonă rămâne neschimbat. O oglindire schimbă
 * colțul: dreptunghiul se scrie din colțul care lasă laturile în sens trigonometric.
 */
export function zonaPrin(z: ZonaOperatie, m: Matrice): ZonaOperatie | null {
  if (z.fel !== 'dreptunghi') return z;
  const x = z.x ?? 0, y = z.y ?? 0, w = z.w ?? 0, h = z.h ?? 0, u = ((z.unghi ?? 0) * Math.PI) / 180;
  const cu = Math.cos(u), su = Math.sin(u);
  const P = (lx: number, ly: number) => aplica(m, { x: x + cu * lx - su * ly, y: y + su * lx + cu * ly });
  const p0 = P(0, 0);
  // O oglindire întoarce sensul colțurilor: laturile se iau invers, ca să rămână în sens trigonometric.
  const [p1, p3] = m.a * m.d - m.b * m.c < 0 ? [P(0, h), P(w, 0)] : [P(w, 0), P(0, h)];
  const ux = p1.x - p0.x, uy = p1.y - p0.y, vx = p3.x - p0.x, vy = p3.y - p0.y;
  const W = Math.hypot(ux, uy), H = Math.hypot(vx, vy);
  if (!(W > 0) || !(H > 0)) return null;
  if (Math.abs(ux * vx + uy * vy) > 1e-9 * W * H || ux * vy - uy * vx <= 0) return null;
  // Unghiul în [0, 360), ca ușa.
  let g = (Math.atan2(uy, ux) * 180) / Math.PI;
  if (g < 0) g += 360;
  if (Math.abs(g) < 1e-12 || g >= 360 - 1e-12) g = 0;
  const { unghi: _u, ...rest } = z;
  void _u;
  return { ...rest, x: p0.x, y: p0.y, w: W, h: H, ...(g === 0 ? {} : { unghi: g }) };
}

/** Operația cu zona trecută prin `m` (`zonaPrin`), sau null dacă dreptunghiul n-ar mai fi dreptunghi. */
export function operatiePrin(o: Operatie, m: Matrice): Operatie | null {
  if (o.zona === undefined || o.zona.fel !== 'dreptunghi') return o;
  const z = zonaPrin(o.zona, m);
  return z === null ? null : { ...o, zona: z };
}
