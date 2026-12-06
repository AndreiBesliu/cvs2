/**
 * Formele de probă ale feței de jos a formei din cvs2 (ADR 0288, ADR 0289, ADR 0343) și amprenta pieselor făcute din ele
 * (felia 3.Cw-2): aceleași forme, puse prin motorul de azi și printr-unul vechi (scos din git, la commit-ul unei versiuni a
 * pachetului), dau aceeași amprentă doar dacă piesele sunt octet cu octet aceleași: triunghiurile, prinderile,
 * avertismentele, cotele și locul.
 *
 * Formele: dreptunghiuri (pe grila centrată și pe a foii), placa 2 × 4, o formă cu gaură și una cu insulă în gaură, un
 * hexagon, un cerc, o formă în L, două corpuri despărțite, un dreptunghi rotit (cu celulele care se ating doar în colț), una
 * prea subțire și una groasă; fiecare cu și fără știfturi.
 * Niciuna nu are o fâșie tăiată între două celule (o fantă sau o gaură mai îngustă de 0,2 mm pe linia dintre ele).
 */
import { createHash } from 'node:crypto';

type Contur = [number, number][];
export type Forma = { nume: string; contururi: Contur[]; grosime?: number; grila?: string };

const drept = (x0: number, y0: number, x1: number, y1: number): Contur => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
/** Un poligon regulat cu `n` laturi, de rază `r`, în jurul lui (cx, cy), rotit cu `u` radiani. */
const regulat = (cx: number, cy: number, r: number, n: number, u = 0): Contur =>
  Array.from({ length: n }, (_, k): [number, number] => [cx + r * Math.cos(u + 2 * Math.PI * k / n), cy + r * Math.sin(u + 2 * Math.PI * k / n)]);

/** Formele de probă, toate fără vreo fâșie tăiată între două celule. */
export const FORME: readonly Forma[] = [
  { nume: 'dreptunghi 20 × 12', contururi: [drept(0, 0, 20, 12)] },
  { nume: 'placa 2 × 4', contururi: [drept(0.1, 0.1, 15.9, 31.9)] },
  { nume: '16 × 32 pe grila foii', contururi: [drept(3, 5, 19, 37)], grila: 'foaie' },
  { nume: 'pătratul 40 cu gaura 16', contururi: [drept(0, 0, 40, 40), drept(12, 12, 28, 28)] },
  { nume: 'insula din gaură', contururi: [drept(0, 0, 30, 30), drept(5, 5, 25, 25), drept(10, 10, 20, 20)] },
  { nume: 'hexagonul de rază 20', contururi: [regulat(50, 40, 20, 6, 0.3)] },
  { nume: 'cercul de rază 11', contururi: [regulat(0, 0, 11, 64)] },
  { nume: 'L-ul 24 × 24', contururi: [[[0, 0], [24, 0], [24, 8], [8, 8], [8, 24], [0, 24]]] },
  { nume: 'două corpuri', contururi: [drept(0, 0, 16, 16), drept(30, 0, 54, 8)] },
  { nume: 'dreptunghiul rotit, cu celulele în diagonală', contururi: [[[0, 0], [-28.627, 33.66], [-39.205, 24.664], [-10.578, -8.996]]], grila: 'foaie' },
  { nume: 'prea subțire', contururi: [drept(0, 0, 16, 32)], grosime: 2.5 },
  { nume: 'groasă', contururi: [drept(0, 0, 16, 32)], grosime: 9.6 },
];

type Motor = { construieste(d: Record<string, unknown>): unknown };
type Piesa = { tri: unknown; prinderi: unknown; avert: unknown; dim: unknown; baza: unknown };

/** Amprenta tuturor formelor de probă, cu și fără știfturi, cu alegerea `locasuri` dată („nu”, „da” sau „tuburi”). */
export function amprentaForme(L: Motor, locasuri: string): string {
  const h = createHash('sha256');
  for (const f of FORME) for (const stifturi of ['nu', 'da']) {
    const p = L.construieste({ tip: 'dinCvs2', grosime: 3.2, ...f, stifturi, locasuri }) as Piesa;
    h.update(`${f.nume}|${stifturi}|${JSON.stringify([p.tri, p.prinderi, p.avert, p.dim, p.baza])}\n`);
  }
  return h.digest('hex');
}
