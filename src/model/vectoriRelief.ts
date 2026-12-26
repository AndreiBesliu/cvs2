/**
 * Ce vectori fac relieful din vectori (ADR 0380 §2–§5, felia 21.E↑): printre instanțele alese, în ordinea alegerii, celelalte
 * decât relieful (cele cu un element-relief), fiecare cu contururile ei. Rolurile vin din ordine (răspunsul 1a, ca la copierea pe
 * curbă, ADR 0066): profilul e ultima formă aleasă, calea extrudării cea dinaintea lui. Pur, fără lume (doar arborii pieselor):
 * panoul îl întreabă la fiecare randare.
 */
import type { Document, Foaie, Nod } from './document.ts';

/** Felurile reliefului din vectori (aceleași cu `Vectori['fel']` din `src/relief/vectori.ts`; modelul nu importă relieful). */
export const FELURI_VECTORI = ['extrudare', 'spin', 'turn', 'sine'] as const;
export type FelVectori = (typeof FELURI_VECTORI)[number];

/** O instanță aleasă, alta decât relieful: câte contururi are și câte dintre ele sunt deschise. */
export type VectorAles = { readonly instanta: string; readonly contururi: number; readonly deschise: number };

export type RoluriVectori =
  | {
    readonly ok: true;
    /** Instanța profilului (ultima aleasă) și, la extrudare, a căii (cea dinainte), cu calea închisă sau nu. */
    readonly profil: string; readonly cale?: string; readonly caleInchisa?: boolean;
    /** La două șine, instanțele șinelor: cele două dinaintea profilului, în ordinea alegerii. */
    readonly sine?: readonly [string, string];
    /** Câte forme alese în plus nu au rol (sărite). */
    readonly sarite: number;
  }
  | {
    readonly ok: false;
    readonly motiv: 'fara-profil' | 'profil-inchis' | 'profil-mai-multe' | 'fara-cale' | 'cale-mai-multe' | 'fara-sine' | 'sina-mai-multe' | 'sina-inchisa';
  };

/** Câte contururi (deschise) are nodul. */
function numara(n: Nod, acc: { contururi: number; deschise: number; relief: boolean }): void {
  if (n.tip === 'grup') { for (const c of n.copii) numara(c, acc); return; }
  const f = n.forma;
  if (f.tip === 'relief') { acc.relief = true; return; }
  if (f.tip === 'model') return;
  acc.contururi++;
  if (f.tip === 'cale' && !f.inchis) acc.deschise++;
}

/** Instanțele alese de pe foaie, în ordinea alegerii, fără cele cu relief. */
export function vectoriAlesi(doc: Document, foaie: Foaie | undefined, alese: readonly string[]): VectorAles[] {
  const piese = new Map(doc.piese.map((p) => [p.id, p])), inst = new Map((foaie?.instante ?? []).map((i) => [i.id, i]));
  const out: VectorAles[] = [], vazute = new Set<string>();
  for (const id of alese) {
    if (vazute.has(id)) continue;
    vazute.add(id);
    const i = inst.get(id), p = i ? piese.get(i.piesa) : undefined;
    if (!p) continue;
    const acc = { contururi: 0, deschise: 0, relief: false };
    numara(p.radacina, acc);
    if (!acc.relief && acc.contururi > 0) out.push({ instanta: id, contururi: acc.contururi, deschise: acc.deschise });
  }
  return out;
}

/**
 * Rolurile vectorilor aleși pentru felul dat: profilul e ultima formă aleasă (un singur contur, deschis); la extrudare, calea e
 * cea dinainte (un singur contur, deschis sau închis); la două șine, șinele sunt cele două dinainte (fiecare un singur contur,
 * deschis). Restul formelor alese sunt sărite (numărate).
 */
export function roluriVectori(fel: FelVectori, v: readonly VectorAles[]): RoluriVectori {
  const p = v[v.length - 1];
  if (!p) return { ok: false, motiv: 'fara-profil' };
  if (p.contururi !== 1) return { ok: false, motiv: 'profil-mai-multe' };
  if (p.deschise !== 1) return { ok: false, motiv: 'profil-inchis' };
  if (fel === 'sine') {
    const a = v[v.length - 3], b = v[v.length - 2];
    if (!a || !b) return { ok: false, motiv: 'fara-sine' };
    if (a.contururi !== 1 || b.contururi !== 1) return { ok: false, motiv: 'sina-mai-multe' };
    if (a.deschise !== 1 || b.deschise !== 1) return { ok: false, motiv: 'sina-inchisa' };
    return { ok: true, profil: p.instanta, sine: [a.instanta, b.instanta], sarite: v.length - 3 };
  }
  if (fel !== 'extrudare') return { ok: true, profil: p.instanta, sarite: v.length - 1 };
  const c = v[v.length - 2];
  if (!c) return { ok: false, motiv: 'fara-cale' };
  if (c.contururi !== 1) return { ok: false, motiv: 'cale-mai-multe' };
  return { ok: true, profil: p.instanta, cale: c.instanta, caleInchisa: c.deschise === 0, sarite: v.length - 2 };
}
