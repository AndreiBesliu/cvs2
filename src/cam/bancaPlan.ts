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

/** Latura celulelor indexului găurilor, în mm: căutarea unei găuri lângă un vârf citește doar celulele din jurul lui. */
const CELULA = 1;
const NIMIC: readonly number[] = [];

/**
 * Aceeași alegere lacomă, repede (felia 17.C↑e-1): planul e exact cel al căutării prin toată lista (proba din
 * `banca.plan.viteza.test.ts`, față de algoritmul din 17.C↑c), dar fără timpul ei (800 de găuri cu 21 de burghie: ~75 s).
 * - **Gaura de lângă un vârf** se caută doar în celulele din jurul lui, iar dintre cele bune se ia cea mai devreme în listă: așa
 *   o găsea și căutarea prin toată lista.
 * - **O coborâre-candidat se refolosește** de la un pas la altul cât niciuna dintre găurile ei n-a plecat: găurile plecate doar
 *   scot candidați, deci fiecare gaură găsită rămâne prima bună, iar unde nu s-a găsit nimic, nu apare nimic.
 */
export function planBanca(gauri: readonly GauraBanca[], burghie: readonly Burghiu[]): PlanBanca {
  const ordonate = [...burghie].sort((a, b) => a.numar - b.numar);
  const ramase = gauri.filter((g) => !ordonate.some((b) => potrivit(b, g))).map((g) => g.id);
  const faraBurghiu = new Set(ramase);
  const vie = gauri.map((g) => !faraBurghiu.has(g.id));
  // Indexul găurilor de făcut: celula → indicii lor, crescători (ordinea listei).
  const celula = (v: number): number => Math.floor(v / CELULA);
  // Cheia celulei (cx, cy) ca un număr. Peste 2^20 mm, două celule pot avea aceeași cheie: atunci doar se verifică mai multe găuri.
  const cheie = (cx: number, cy: number): number => (cx + 1048576) * 2097152 + (cy + 1048576);
  const index = new Map<number, number[]>();
  const indiciDupaId = new Map<string, number[]>();
  for (const [i, g] of gauri.entries()) {
    if (!vie[i]) continue;
    const k = cheie(celula(g.x), celula(g.y));
    const l = index.get(k);
    if (l) l.push(i); else index.set(k, [i]);
    const d = indiciDupaId.get(g.id);
    if (d) d.push(i); else indiciDupaId.set(g.id, [i]);
  }
  /** Prima gaură de făcut, în ordinea listei, cu care burghiul `u` pereche pe `g` când axul e în (x, y). */
  const gaseste = (u: Burghiu, g: GauraBanca, x: number, y: number, luate: ReadonlySet<string>): GauraBanca | undefined => {
    const px = x + u.dx, py = y + u.dy;
    if (!Number.isFinite(px) || !Number.isFinite(py)) return undefined;
    // Marginea de 2·EPS_LOC: o gaură la cel mult EPS_LOC de vârf cade sigur într-una dintre celulele citite.
    const x0 = celula(px - 2 * EPS_LOC), x1 = celula(px + 2 * EPS_LOC), y0 = celula(py - 2 * EPS_LOC), y1 = celula(py + 2 * EPS_LOC);
    let cea = -1;
    for (let cx = x0; cx <= x1; cx++) {
      for (let cy = y0; cy <= y1; cy++) {
        for (const i of index.get(cheie(cx, cy)) ?? NIMIC) {
          if (cea !== -1 && i >= cea) break;
          const q = gauri[i]!;
          if (vie[i] && q.adancime === g.adancime && q.pas === g.pas && q.retragere === g.retragere
            && potrivit(u, q) && Math.hypot(x + u.dx - q.x, y + u.dy - q.y) <= EPS_LOC && !luate.has(q.id)) cea = i;
        }
      }
    }
    return cea === -1 ? undefined : gauri[cea];
  };
  const coborareDin = (g: GauraBanca, b: Burghiu): Coborare => {
    const x = g.x - b.dx, y = g.y - b.dy;
    const perechi: Array<{ burghiu: number; gaura: string }> = [];
    const luate = new Set<string>();
    for (const u of ordonate) {
      if (u.dz !== b.dz) continue;
      const h = gaseste(u, g, x, y, luate);
      if (h) { perechi.push({ burghiu: u.numar, gaura: h.id }); luate.add(h.id); }
    }
    return { x, y, adancime: g.adancime, dz: b.dz, pas: g.pas, retragere: g.retragere, perechi };
  };
  // Candidații ținuți, pe (gaură, burghiu), și, pe fiecare gaură, candidații care o folosesc (ca s-o scoată când pleacă).
  const candidati: Array<Array<Coborare | undefined>> = gauri.map(() => []);
  const folosita = new Map<string, Array<readonly [number, number]>>();
  const coborari: Coborare[] = [];
  for (;;) {
    let cea: Coborare | null = null;
    let deFacut = false;
    for (let i = 0; i < gauri.length; i++) {
      if (!vie[i]) continue;
      deFacut = true;
      const g = gauri[i]!;
      for (let j = 0; j < ordonate.length; j++) {
        const b = ordonate[j]!;
        if (!potrivit(b, g)) continue;
        let c = candidati[i]![j];
        if (c === undefined) {
          c = coborareDin(g, b);
          candidati[i]![j] = c;
          for (const p of c.perechi) {
            const l = folosita.get(p.gaura);
            if (l) l.push([i, j]); else folosita.set(p.gaura, [[i, j]]);
          }
        }
        if (cea === null || maiBuna(c, cea)) cea = c;
      }
    }
    if (!deFacut || cea === null) break;
    coborari.push(cea);
    for (const p of cea.perechi) {
      for (const i of indiciDupaId.get(p.gaura) ?? []) vie[i] = false;
      for (const [i, j] of folosita.get(p.gaura) ?? []) candidati[i]![j] = undefined;
      folosita.delete(p.gaura);
    }
  }
  return { coborari, ramase };
}
