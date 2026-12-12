/**
 * Zona finisării și a degroșării, scrisă din panou (felia 20.1↑f-4a, ADR 0350, „Forma în document (20.1↑f-3)”): câmpul `zona`
 * pus, schimbat sau scos pe o operație, și zona cu care pornește fiecare fel. Pur.
 */
import type { Operatie, Piesa, ZonaOperatie } from './document.ts';
import { elementeInstanta } from './lume.ts';
import { cutieElement } from './forme.ts';

const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const areZona = (o: Operatie): boolean => o.tip === 'finisare' || o.tip === 'degrosare';

/** Operația cu zona dată (null o scoate); o operație care nu e a reliefului rămâne cum e. */
export function cuZona(o: Operatie, z: ZonaOperatie | null): Operatie {
  if (!areZona(o)) return o;
  if (z === null) {
    const { zona: _, ...rest } = o;
    return rest as Operatie;
  }
  return { ...o, zona: z };
}

/** Ce se poate schimba într-o zonă existentă: `null` scoate câmpul opțional (lipsa e implicitul lui). */
export type SchimbareZona = {
  readonly x?: number; readonly y?: number; readonly w?: number; readonly h?: number; readonly unghi?: number | null;
  readonly distanta?: number;
  readonly margine?: 'centru' | 'trece' | null;
  readonly inJur?: 'nivel' | 'fata' | null;
  readonly nivel?: number | null;
};

/** Zona operației, cu câmpurile schimbate (îmbinate: unul necunoscut rămâne); fără zonă, operația rămâne cum e. */
export function schimbaZona(o: Operatie, v: SchimbareZona): Operatie {
  if (!areZona(o) || o.zona === undefined) return o;
  const z: Record<string, unknown> = { ...o.zona };
  for (const [k, x] of Object.entries(v)) {
    if (x === undefined) continue;
    if (x === null) delete z[k];
    else z[k] = x;
  }
  // Nivelul vine doar cu „în jur: nivel” (ușa o cere).
  if (z['inJur'] !== 'nivel') delete z['nivel'];
  return { ...o, zona: z as ZonaOperatie };
}

export type ZonaNoua = { readonly ok: true; readonly zona: ZonaOperatie } | { readonly ok: false; readonly motiv: 'motiv.zona-fara-vectori' | 'motiv.operatie-invalida' };

/**
 * Zona cu care pornește felul `fel`, pe operația `o` a piesei `p`, cu marginea și nivelul zonei de acum: dreptunghiul,
 * cutia elementelor operației în sistemul piesei (înaintea matricei rădăcinii, cu care zona se mută); vectorii, contururile închise ale piesei (fără
 * reliefuri, modele și căi deschise); conturul, silueta fără lărgire.
 */
export function zonaPentruFel(p: Piesa, o: Operatie, fel: ZonaOperatie['fel']): ZonaNoua {
  const pastrate: Partial<ZonaOperatie> = {};
  if (o.zona?.margine !== undefined) pastrate.margine = o.zona.margine;
  if (o.zona?.inJur !== undefined) pastrate.inJur = o.zona.inJur;
  if (o.zona?.nivel !== undefined) pastrate.nivel = o.zona.nivel;
  // În sistemul piesei: înaintea matricei rădăcinii (lucrarea le duce în lume prin rădăcină și instanță, `zonaOperatie.ts`).
  const elemente = elementeInstanta({ ...p.radacina, matrice: I }, { id: '_', piesa: p.id }, I);
  if (fel === 'dreptunghi') {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const e of elemente) {
      if (!o.noduri.includes(e.nod)) continue;
      const c = cutieElement(e);
      x0 = Math.min(x0, c.minX); y0 = Math.min(y0, c.minY); x1 = Math.max(x1, c.maxX); y1 = Math.max(y1, c.maxY);
    }
    if (!(x1 > x0 && y1 > y0)) return { ok: false, motiv: 'motiv.operatie-invalida' };
    return { ok: true, zona: { fel, x: x0, y: y0, w: x1 - x0, h: y1 - y0, ...pastrate } };
  }
  if (fel === 'vectori') {
    const noduri = elemente.filter((e) => {
      const f = e.forma;
      if (f.tip === 'relief' || f.tip === 'model') return false;
      return !(f.tip === 'cale' && f.inchis === false);
    }).map((e) => e.nod);
    if (noduri.length === 0) return { ok: false, motiv: 'motiv.zona-fara-vectori' };
    return { ok: true, zona: { fel, noduri, ...pastrate } };
  }
  return { ok: true, zona: { fel, distanta: 0, ...pastrate } };
}
