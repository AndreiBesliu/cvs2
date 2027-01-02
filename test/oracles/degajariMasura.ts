/**
 * MĂSURA PROGRAMULUI (felia 10.9↑g-11, ADR 0032 §5 a; a patra rundă pe pragul degajărilor față de o vecină): citește
 * TEXTUL G-code-ului exportat, cu zero importuri din `src/`, și măsoară cât material rămâne între ce taie două scule.
 *
 * Zona măturată de o sculă e reuniunea discurilor de rază D / 2 centrate pe fiecare punct al unei mișcări de tăiere (G1, G2,
 * G3) aflat sub fața de sus (z < 0, cu `z0: 'sus'`). Distanța dintre zonele a două scule e distanța minimă dintre centrele
 * lor, minus razele. Nu judecă nicio formulă a aplicației: nu știe ce e o degajare, o intrare sau o buclă, doar ce a tăiat
 * freza. Programul cu mai multe scule le desparte după `T<n> M6` (prima, montată înaintea programului, o dă apelantul: postul
 * GRBL n-o scrie ca `T<n> M6`); diametrul fiecărui T îl dă apelantul, din document.
 *
 * Eșantionarea e la cel mult `PAS` pe drum, deci distanța măsurată e cu cel mult `PAS` / 2 peste cea adevărată pe fiecare
 * parte: proba scade `TOL_MASURA` din marjă.
 */
import { citeste, esantioane } from './gcode.ts';

/** Pasul eșantioanelor pe drum (mm). */
export const PAS = 0.01;
/** Cât poate eșantionarea să mărească distanța: câte o jumătate de pas pe fiecare sculă. */
export const TOL_MASURA = PAS;

type P2 = readonly [number, number];
const cheie = (p: P2): string => `${Math.round(p[0] * 1e4)},${Math.round(p[1] * 1e4)}`;

/**
 * Centrele din `cu` care nu sunt în `fara`: ce a tăiat în plus un program față de altul cu același document fără o lucrare
 * (de pildă fără `colturi`: exact drumurile degajărilor, dus-întors; restul programului are aceeași geometrie, ADR 0032).
 */
export function inPlus(cu: readonly P2[], fara: readonly P2[]): P2[] {
  const f = new Set(fara.map(cheie));
  return cu.filter((p) => !f.has(cheie(p)));
}

/** Centrele frezei sub fața de sus, pe fiecare T (cu duplicatele XY scoase: trecerile succesive au același drum). */
export function centreleSubFata(text: string, primaScula: number): ReadonlyMap<number, readonly P2[]> {
  const liniiT = new Map<number, number>();
  text.split(/\r?\n/).forEach((l, k) => {
    const m = /^\s*T(\d+)\b.*M0?6\b/.exec(l);
    if (m) liniiT.set(k + 1, Number(m[1]));
  });
  const praguri = [...liniiT.entries()].sort((a, b) => a[0] - b[0]);
  const scula = (linia: number): number => {
    let t = primaScula;
    for (const [l, n] of praguri) if (l <= linia) t = n;
    return t;
  };
  const pe = new Map<number, Map<string, P2>>();
  for (const e of citeste(text).evenimente) {
    if (e.tip !== 'mutare' || e.m.cod === 0 || !e.m.startCunoscut) continue;
    if (Math.min(e.m.a[2], e.m.b[2]) >= 0) continue;
    const t = scula(e.m.linia);
    let set = pe.get(t);
    if (!set) pe.set(t, (set = new Map()));
    for (const [x, y, z] of esantioane(e.m, PAS)) {
      if (z >= 0) continue;
      set.set(cheie([x, y]), [x, y]);
    }
  }
  return new Map([...pe].map(([t, s]) => [t, [...s.values()]]));
}

/**
 * Cât material rămâne între zonele măturate de centrele `A` (freza de diametrul `da`) și `B` (`db`): distanța minimă dintre centre,
 * minus razele; cu „cel puțin `cap`” dacă e mai mare (nu caută mai departe). Locul celor mai apropiate centre, pentru mesaj.
 */
export function materialIntre(
  A: readonly P2[], da: number, B: readonly P2[], db: number, cap = 5,
): { readonly material: number; readonly a: P2 | null; readonly b: P2 | null } {
  const raza = cap + (da + db) / 2;
  const celula = Math.max(raza, 1);
  const grila = new Map<string, P2[]>();
  for (const p of B) {
    const k = `${Math.floor(p[0] / celula)},${Math.floor(p[1] / celula)}`;
    const l = grila.get(k);
    if (l) l.push(p); else grila.set(k, [p]);
  }
  let best = raza, pa: P2 | null = null, pb: P2 | null = null;
  for (const p of A) {
    const cx = Math.floor(p[0] / celula), cy = Math.floor(p[1] / celula);
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
      for (const q of grila.get(`${cx + dx},${cy + dy}`) ?? []) {
        const d = Math.hypot(p[0] - q[0], p[1] - q[1]);
        if (d < best) { best = d; pa = p; pb = q; }
      }
    }
  }
  return { material: best - (da + db) / 2, a: pa, b: pb };
}
