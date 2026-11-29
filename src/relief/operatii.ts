/**
 * Operațiile simple pe un strat al reliefului (ADR 0325 §4, felia 19.1↑f), pure: scalarea înălțimii (× k față de planul zero),
 * negativul (z → −z: forma „mamă” din cea „tată”), limita (z cel mult L, cel puțin L′) și planul înclinat, adunat la strat sau
 * în locul valorilor lui. Golul stratului rămâne gol: o operație schimbă doar celulele care au o valoare. Netezirea și offsetul
 * (felia 19.1↑g) lucrează pe vecinătatea fiecărei celule și pot umple sau goli celule: sunt în `vecinatate.ts`.
 *
 * Planul e z = a·x + b·y + c. Dat de om pe foaie (prin trei puncte, sau prin unghi și direcție, cu înălțimea la centrul
 * reliefului), e dus în grila reliefului cu matricea lui (`planPeGrila`): acolo x și y sunt centrul celulei, în mm ai reliefului,
 * ((i + 0,5) · celula, (j + 0,5) · celula). Totul doar cu + − × ÷ (sin, cos și tan din seriile lui `forme.ts`), deci aceeași hartă
 * în browser și în Node.
 */
import type { Matrice } from '../geom/matrice.ts';
import { sinCosGrade, tanGrade } from './forme.ts';
import { motivNetezire, motivOffset, motivPanta, motivPantaPeValori, netezeste, offsetStrat, pantaStrat } from './vecinatate.ts';

export { sinCosGrade };

/** Planul z = a·x + b·y + c. */
export type Plan = { readonly a: number; readonly b: number; readonly c: number };
export type PunctPlan = { readonly x: number; readonly y: number; readonly z: number };

/** O operație pe strat; planul, deja în grila reliefului (`planPeGrila`). */
export type OperatieStrat =
  | { readonly fel: 'scara'; readonly k: number }
  | { readonly fel: 'negativ' }
  | { readonly fel: 'limita'; readonly sus?: number; readonly jos?: number }
  | { readonly fel: 'plan'; readonly a: number; readonly b: number; readonly c: number; readonly inlocuieste: boolean }
  | Vecinatate;

/**
 * Netezirea (raza în mm, de câte ori, golul umplut sau nu) și offsetul (r > 0 îngroașă, r < 0 subțiază), felia 19.1↑g; pantele
 * pereților (unghiul α față de verticală, în grade, golul umplut sau nu), felia 19.1↑h-1.
 */
export type Vecinatate =
  | { readonly fel: 'netezire'; readonly raza: number; readonly ori: number; readonly umple: boolean }
  | { readonly fel: 'offset'; readonly r: number }
  | { readonly fel: 'panta'; readonly unghi: number; readonly umple: boolean };

type Grila = { readonly nx: number; readonly ny: number; readonly celula: number };

/** De ce nu se poate face operația, sau null; cu grila `g`, și ce ține de ea (raza netezirii față de celulă, calculul). */
export function motivOperatie(o: OperatieStrat, g?: Grila): string | null {
  const finit = (v: number): boolean => Number.isFinite(v);
  switch (o.fel) {
    case 'scara': return finit(o.k) && o.k > 0 ? null : 'scara înălțimii trebuie să fie un număr pozitiv';
    case 'negativ': return null;
    case 'limita':
      if (o.sus === undefined && o.jos === undefined) return 'limita cere cel puțin o margine: de sus sau de jos';
      if ((o.sus !== undefined && !finit(o.sus)) || (o.jos !== undefined && !finit(o.jos))) return 'marginile limitei trebuie să fie numere';
      return o.sus !== undefined && o.jos !== undefined && o.jos > o.sus ? 'limita de jos e mai sus decât cea de sus' : null;
    case 'plan': return finit(o.a) && finit(o.b) && finit(o.c) ? null : 'planul trebuie să aibă coeficienți numere';
    case 'netezire': return motivNetezire(o.raza, o.ori, g);
    case 'offset': return motivOffset(o.r, g);
    case 'panta': return motivPanta(o.unghi);
  }
}

/** După valorile stratului: de ce nu se poate face operația (pantele: prea mult calcul pentru cât urcă stratul), sau null. */
export function motivOperatieValori(o: OperatieStrat, valori: ArrayLike<number>, g: Grila): string | null {
  return o.fel === 'panta' ? motivPantaPeValori(valori, g, o.unghi, o.umple) : null;
}

/** Stratul după operație, pe grila `g` (golul rămâne gol); operația, judecată întâi cu `motivOperatie`. */
export function operatiePeStrat(valori: ArrayLike<number>, g: Grila, o: OperatieStrat): Float32Array {
  if (o.fel === 'netezire') return netezeste(valori, g, o.raza, o.ori, o.umple);
  if (o.fel === 'offset') return offsetStrat(valori, g, o.r);
  if (o.fel === 'panta') return pantaStrat(valori, g, o.unghi, o.umple);
  const n = g.nx * g.ny, out = new Float32Array(n);
  for (let j = 0; j < g.ny; j++) {
    for (let i = 0; i < g.nx; i++) {
      const k = j * g.nx + i, z = valori[k] ?? NaN;
      if (z !== z) { out[k] = NaN; continue; }
      switch (o.fel) {
        case 'scara': out[k] = o.k * z; break;
        case 'negativ': out[k] = -z; break;
        case 'limita': {
          let v = z;
          if (o.jos !== undefined && v < o.jos) v = o.jos;
          if (o.sus !== undefined && v > o.sus) v = o.sus;
          out[k] = v;
          break;
        }
        case 'plan': {
          const p = o.a * ((i + 0.5) * g.celula) + o.b * ((j + 0.5) * g.celula) + o.c;
          out[k] = o.inlocuieste ? p : z + p;
          break;
        }
      }
    }
  }
  return out;
}

/** Planul prin trei puncte de pe foaie, sau null dacă ele stau pe o dreaptă (văzute de sus). */
export function planPrinPuncte(p1: PunctPlan, p2: PunctPlan, p3: PunctPlan): Plan | null {
  const x2 = p2.x - p1.x, y2 = p2.y - p1.y, z2 = p2.z - p1.z, x3 = p3.x - p1.x, y3 = p3.y - p1.y, z3 = p3.z - p1.z;
  const D = x2 * y3 - x3 * y2, scara = Math.max(Math.abs(x2), Math.abs(y2), Math.abs(x3), Math.abs(y3), 1);
  if (!(Math.abs(D) > 1e-12 * scara * scara)) return null;
  const a = (z2 * y3 - z3 * y2) / D, b = (x2 * z3 - x3 * z2) / D;
  return { a, b, c: p1.z - a * p1.x - b * p1.y };
}

/**
 * Planul care urcă cu unghiul `unghi` (grade, în [0°, 90°)) în direcția `directie` (grade, pe foaie, de la +X spre +Y), cu
 * înălțimea `z0` în punctul `centru` (centrul reliefului); sau null pentru un unghi în afara intervalului.
 */
export function planDinUnghi(unghi: number, directie: number, centru: { readonly x: number; readonly y: number }, z0: number): Plan | null {
  if (!(Number.isFinite(unghi) && unghi >= 0 && unghi < 90 && Number.isFinite(directie) && Number.isFinite(z0))) return null;
  const t = unghi === 0 ? 0 : tanGrade(unghi), [s, c] = sinCosGrade(directie), a = t * c, b = t * s;
  return { a, b, c: z0 - a * centru.x - b * centru.y };
}

/** Planul de pe foaie în grila reliefului cu matricea `m` (din grilă pe foaie): z(M · (u, v)) = a′·u + b′·v + c′. */
export function planPeGrila(p: Plan, m: Matrice): Plan {
  return { a: p.a * m.a + p.b * m.b, b: p.a * m.c + p.b * m.d, c: p.a * m.e + p.b * m.f + p.c };
}

/** Ce alege omul în panou: planul, pe foaie (prin unghi și direcție, cu înălțimea la centrul reliefului, sau prin trei puncte). */
export type OperatieAleasa =
  | { readonly fel: 'scara'; readonly k: number }
  | { readonly fel: 'negativ' }
  | { readonly fel: 'limita'; readonly sus?: number; readonly jos?: number }
  | { readonly fel: 'plan-unghi'; readonly unghi: number; readonly directie: number; readonly z0: number; readonly inlocuieste: boolean }
  | { readonly fel: 'plan-puncte'; readonly puncte: readonly [PunctPlan, PunctPlan, PunctPlan]; readonly inlocuieste: boolean }
  | Vecinatate;

/**
 * Operația pentru worker, din alegerea omului, pe relieful cu grila `g` și matricea `m` (din grilă pe foaie): planul dus în grilă,
 * cu centrul reliefului (pe foaie) ca punct al înălțimii z₀. Null: planul nu se poate face (trei puncte pe o dreaptă, un unghi
 * în afara lui [0°, 90°)).
 */
export function operatieDinAlegere(o: OperatieAleasa, m: Matrice, g: Grila): OperatieStrat | null {
  if (o.fel !== 'plan-unghi' && o.fel !== 'plan-puncte') return o;
  const u = (g.nx * g.celula) / 2, v = (g.ny * g.celula) / 2, centru = { x: m.a * u + m.c * v + m.e, y: m.b * u + m.d * v + m.f };
  const p = o.fel === 'plan-unghi' ? planDinUnghi(o.unghi, o.directie, centru, o.z0) : planPrinPuncte(o.puncte[0], o.puncte[1], o.puncte[2]);
  return p ? { fel: 'plan', ...planPeGrila(p, m), inlocuieste: o.inlocuieste } : null;
}
