/**
 * Partea pură a modului încrucișărilor (ADR 0306 §2, felia 16.B↑c-2): care încrucișări sunt întoarse de punctele documentului
 * și cum se întoarce una. Inversările stau în coordonatele piesei (`incrucisari.inversate`), deci o încrucișare întoarsă pe o
 * copie e întoarsă pe toate. Regula e a lucrării (`planIncrucisari`): un punct întoarce încrucișarea cea mai apropiată de el,
 * dacă e la cel mult `raza`; două puncte pe aceeași încrucișare o întorc de două ori. Fără importuri din CAM (doar tipuri):
 * încrucișările vin din workerul CAM (`incrucisariPiesei`).
 */
import type { Punct } from '../geom/contur.ts';
import { inversa } from '../geom/inversa.ts';
import { aplica, type Matrice } from '../geom/matrice.ts';
import type { CopieIncrucisari } from '../cam/incrucisariPiesei.ts';
import type { Document, IncrucisariDoc, Operatie } from '../model/document.ts';
import type { ParametriIncrucisariRand } from '../ui/exportRand.ts';

/** Toleranța lucrării la pragul razei (ca în `planIncrucisari`). */
const PRAG = 1e-12;

/** Încrucișarea copiei pe care o întoarce punctul piesei `q`, sau -1 (niciuna la cel mult `raza`). */
function tinta(copie: Pick<CopieIncrucisari, 'matrice' | 'incrucisari'>, q: Punct, raza: number): number {
  const w = aplica(copie.matrice, q);
  let best = -1, bd = Infinity;
  copie.incrucisari.forEach((x, k) => {
    const d = Math.hypot(x.punct.x - w.x, x.punct.y - w.y);
    if (d < bd) { bd = d; best = k; }
  });
  return best >= 0 && bd <= raza + PRAG ? best : -1;
}

/** Pe fiecare încrucișare a copiei: e întoarsă (de un număr impar de puncte)? */
export function intoarse(copie: Pick<CopieIncrucisari, 'matrice' | 'incrucisari'>, inversate: readonly Punct[], raza: number): boolean[] {
  const rez = copie.incrucisari.map(() => false);
  for (const q of inversate) {
    const k = tinta(copie, q, raza);
    if (k >= 0) rez[k] = !rez[k];
  }
  return rez;
}

/** Trecerea de deasupra a încrucișării `k` a copiei, cu inversările (0 sau 1, ca `sus`). */
export function susCu(copie: Pick<CopieIncrucisari, 'matrice' | 'incrucisari'>, k: number, inversate: readonly Punct[], raza: number): 0 | 1 {
  const x = copie.incrucisari[k];
  if (!x) return 0;
  return intoarse(copie, inversate, raza)[k] ? ((1 - x.sus) as 0 | 1) : x.sus;
}

/**
 * Întoarce încrucișarea `k` a copiei: punctele care o țin pleacă; dacă erau un număr par (deci n-o întorceau), vine în locul
 * lor punctul ei, în coordonatele piesei. Celelalte puncte rămân neatinse.
 */
export function intoarce(copie: Pick<CopieIncrucisari, 'matrice' | 'incrucisari'>, k: number, inversate: readonly Punct[], raza: number): Punct[] {
  const x = copie.incrucisari[k];
  if (!x) return [...inversate];
  const ale = inversate.filter((q) => tinta(copie, q, raza) === k);
  const rest = inversate.filter((q) => tinta(copie, q, raza) !== k);
  if (ale.length % 2 === 1) return rest;
  // Matricea unei instanțe e o rotație cu o mutare: are mereu inversă.
  return [...rest, aplica(inversa(copie.matrice) as Matrice, x.punct)];
}

/**
 * Punctele de scris la „Gata”: cele care mai țin o încrucișare (pe prima copie: toate copiile sunt aceeași piesă) și câte
 * au plecat, fără încrucișare (o cale schimbată le-a lăsat moarte; lucrarea le spune ca avertisment).
 */
export function inversateDeScris(copii: readonly Pick<CopieIncrucisari, 'matrice' | 'incrucisari'>[], inversate: readonly Punct[], raza: number):
  { readonly puncte: Punct[]; readonly moarte: number } {
  const c0 = copii[0];
  if (!c0) return { puncte: [...inversate], moarte: 0 };
  const puncte = inversate.filter((q) => tinta(c0, q, raza) >= 0);
  return { puncte, moarte: inversate.length - puncte.length };
}

/** Câte încrucișări are fiecare copie (toate au aceleași) și câte sunt întoarse. */
export function numarare(copii: readonly Pick<CopieIncrucisari, 'matrice' | 'incrucisari'>[], inversate: readonly Punct[], raza: number):
  { readonly total: number; readonly intoarse: number } {
  const c0 = copii[0];
  if (!c0) return { total: 0, intoarse: 0 };
  return { total: c0.incrucisari.length, intoarse: intoarse(c0, inversate, raza).filter(Boolean).length };
}

/**
 * Operațiile piesei după „Gata”: punctele întoarse intră în `incrucisari.inversate` al operației (fără niciunul, câmpul pleacă);
 * încrucișările operației, dacă documentul nu le are încă, sunt cele ale rândului ferestrei. Celelalte câmpuri și operații rămân
 * neatinse. Aplicația le scrie ca o singură comandă (`document.aplica-operatii`, aceeași ușă ca Exportă); `null` dacă piesa nu
 * mai e în document.
 */
export function operatiiCuInversate(doc: Document, piesa: string, operatie: string, rand: ParametriIncrucisariRand, inversate: readonly Punct[]):
  Operatie[] | null {
  const p = doc.piese.find((x) => x.id === piesa);
  if (!p) return null;
  return p.operatii.map((o): Operatie => {
    if (o.id !== operatie) return o;
    const dinRand: IncrucisariDoc = { joc: rand.joc, lungimeRampa: rand.lungimeRampa, ...(rand.forma !== undefined && rand.forma !== 'liniar' ? { forma: rand.forma } : {}) };
    const { inversate: _vechi, ...baza } = o.incrucisari ?? dinRand;
    void _vechi;
    return { ...o, incrucisari: { ...baza, ...(inversate.length > 0 ? { inversate: inversate.map((q) => ({ x: q.x, y: q.y })) } : {}) } };
  });
}
