/**
 * Gruparea găurilor pe banca de burghie (ADR 0309 §4, felia 17.C↑c), pură. O coborâre e o poziție a axului (x, y) și perechile
 * (burghiu, gaură) găurite deodată: vârful fiecărui burghiu din perechi cade în centrul găurii lui (± `EPS_LOC`), cu diametrul ei
 * (± `TOLERANTA_GAURA`), toate cu aceeași adâncime, același pas, aceeași retragere și același dz (deci aceeași cotă a capului și
 * aceiași pași pe Z pentru fiecare vârf). **Doar burghiele din perechi coboară:** niciunul peste un loc fără gaura lui. Scula din
 * ax rămâne deasupra feței: la fund, capul e la −adâncime − dz ≥ 0; o gaură prea adâncă pentru bancă (sau fără un burghiu de
 * diametrul ei) rămâne frezei, ca până acum.
 *
 * Alegerea e lacomă: dintre pozițiile date de fiecare pereche posibilă, cea cu cele mai multe găuri; la egalitate, cea cu
 * numerele de burghie cele mai mici (burghiele de lângă ax), apoi cea mai mică pe Y, apoi pe X. Găurile ei pleacă; până nu mai
 * rămâne niciuna. Fiecare gaură o dată.
 */
import type { BurghiuBanca } from '../model/bancaBurghie.ts';
import { TOLERANTA_GAURA } from './gaurireFel.ts';

/** O gaură de găurit în centru, cu centrul în lume și valorile operației ei. */
export type GauraBanca = {
  readonly id: string; readonly x: number; readonly y: number; readonly diametru: number;
  readonly adancime: number; readonly pas: number; readonly retragere: number;
};

export type Coborare = {
  /** Poziția axului (capului): vârful burghiului b cade în (x + dx_b, y + dy_b). */
  readonly x: number; readonly y: number;
  readonly adancime: number; readonly dz: number; readonly pas: number; readonly retragere: number;
  /** Perechile, după numărul burghiului. */
  readonly perechi: ReadonlyArray<{ readonly burghiu: number; readonly gaura: string }>;
};

export type PlanBanca = { readonly coborari: readonly Coborare[]; readonly ramase: readonly string[] };

/** Cât poate cădea vârful unui burghiu lângă centrul găurii, în mm. */
export const EPS_LOC = 0.01;

type Burghiu = Pick<BurghiuBanca, 'numar' | 'dx' | 'dy' | 'dz' | 'diametru'>;

const potrivit = (b: Burghiu, g: GauraBanca): boolean => Math.abs(b.diametru - g.diametru) <= TOLERANTA_GAURA && -g.adancime - b.dz >= 0;

function maiBuna(a: Coborare, b: Coborare): boolean {
  if (a.perechi.length !== b.perechi.length) return a.perechi.length > b.perechi.length;
  for (let k = 0; k < a.perechi.length; k++) {
    const x = a.perechi[k]!.burghiu, y = b.perechi[k]!.burghiu;
    if (x !== y) return x < y;
  }
  return a.y !== b.y ? a.y < b.y : a.x < b.x;
}

export function planBanca(gauri: readonly GauraBanca[], burghie: readonly Burghiu[]): PlanBanca {
  const ordonate = [...burghie].sort((a, b) => a.numar - b.numar);
  const ramase = gauri.filter((g) => !ordonate.some((b) => potrivit(b, g))).map((g) => g.id);
  let deFacut = gauri.filter((g) => !ramase.includes(g.id));
  const coborari: Coborare[] = [];
  while (deFacut.length > 0) {
    let cea: Coborare | null = null;
    for (const g of deFacut) {
      for (const b of ordonate) {
        if (!potrivit(b, g)) continue;
        const x = g.x - b.dx, y = g.y - b.dy;
        const perechi: Array<{ burghiu: number; gaura: string }> = [];
        for (const u of ordonate) {
          if (u.dz !== b.dz) continue;
          const h = deFacut.find((q) => q.adancime === g.adancime && q.pas === g.pas && q.retragere === g.retragere
            && potrivit(u, q) && Math.hypot(x + u.dx - q.x, y + u.dy - q.y) <= EPS_LOC && !perechi.some((p) => p.gaura === q.id));
          if (h) perechi.push({ burghiu: u.numar, gaura: h.id });
        }
        const c: Coborare = { x, y, adancime: g.adancime, dz: b.dz, pas: g.pas, retragere: g.retragere, perechi };
        if (cea === null || maiBuna(c, cea)) cea = c;
      }
    }
    if (cea === null) break;
    const facute = new Set(cea.perechi.map((p) => p.gaura));
    coborari.push(cea);
    deFacut = deFacut.filter((g) => !facute.has(g.id));
  }
  return { coborari, ramase };
}
