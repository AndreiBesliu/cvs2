/**
 * Ajutoarele probelor anvelopei (ADR 0184, felia 10.6↑a): piesele cu instanța lor, ghidurile din sămânță și aplicarea
 * rezultatului ca de acțiune (un lot de `inlocuieste-piesa`, cu documentul de după trecut prin ușă).
 */
import assert from 'node:assert/strict';
import { is } from 'valibot';
import type { Document, FormaDoc, Instanta, Piesa, VarfDoc } from '../../src/model/document.ts';
import { executa, istoricNou, type Comanda } from '../../src/model/jurnal.ts';
import { SchemaDocument } from '../../src/model/schemaDocument.ts';
import { docDin, ID } from './ajutor-document.ts';
import { intre, stoc } from './ajutor-taiere.ts';

export type Pusa = { readonly piesa: Piesa; readonly instanta: Instanta };
type P = { readonly x: number; readonly y: number };
const L = { tip: 'L' } as const;

/** O formă ca piesă, la (x, y), cu instanța rotită. */
export function pune(id: string, forma: FormaDoc, x = 0, y = 0, rotire = 0): Pusa {
  const d = docDin(stoc, { id, forma, matrice: { ...ID, e: x, f: y } });
  return { piesa: d.piese[0] as Piesa, instanta: { ...(d.foi[0]?.instante[0] as Instanta), rotire } };
}

/** O cale prin puncte (linii), deschisă sau închisă. */
export function cale(pts: readonly (readonly [number, number])[], inchis = false): FormaDoc {
  return { tip: 'cale', inchis, varfuri: pts.map(([x, y]): VarfDoc => ({ p: { x, y }, s: L })) };
}

/** Un ghid din sămânță, de la x = 0 la x = L, în jurul lui y: linie, cubică, arc sau polilinie, toate mergând doar spre dreapta; uneori întors. */
export function ghidAleator(r: () => number, y: number, Lx: number): FormaDoc {
  const fel = Math.floor(r() * 4);
  let v: VarfDoc[];
  if (fel === 0) v = [{ p: { x: 0, y: y + intre(r, -20, 20) }, s: L }, { p: { x: Lx, y: y + intre(r, -20, 20) }, s: L }];
  else if (fel === 1) {
    const a: P = { x: 0, y: y + intre(r, -20, 20) }, b: P = { x: Lx, y: y + intre(r, -20, 20) };
    v = [{ p: a, s: { tip: 'C', c1: { x: Lx * intre(r, 0.15, 0.45), y: y + intre(r, -40, 40) }, c2: { x: Lx * intre(r, 0.55, 0.85), y: y + intre(r, -40, 40) } } }, { p: b, s: L }];
  } else if (fel === 2) v = [{ p: { x: 0, y: y + intre(r, -10, 10) }, s: { tip: 'A', bulge: (r() < 0.5 ? -1 : 1) * intre(r, 0.1, 0.4) } }, { p: { x: Lx, y: y + intre(r, -10, 10) }, s: L }];
  else {
    const n = 3 + Math.floor(r() * 4);
    v = Array.from({ length: n }, (_, i): VarfDoc => ({ p: { x: (Lx * i) / (n - 1), y: y + intre(r, -25, 25) }, s: L }));
  }
  if (r() < 0.3) v = inverseazaVarfuri(v);
  return { tip: 'cale', inchis: false, varfuri: v };
}

/** Aceeași cale deschisă, parcursă invers (cubicele cu mânerele schimbate, arcele cu bulge-ul cu semn schimbat). */
function inverseazaVarfuri(v: readonly VarfDoc[]): VarfDoc[] {
  const n = v.length, rez: VarfDoc[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const prev = v[i - 1];
    const s = prev ? prev.s : L;
    rez.push({ p: (v[i] as VarfDoc).p, s: s.tip === 'C' ? { tip: 'C', c1: s.c2, c2: s.c1 } : s.tip === 'A' ? { tip: 'A', bulge: -s.bulge } : L });
  }
  return rez;
}

export function documentDin(puse: readonly Pusa[]): Document {
  const d = docDin(stoc);
  const foaie = d.foi[0];
  assert.ok(foaie);
  return { ...d, piese: puse.map((f) => f.piesa), foi: [{ ...foaie, instante: puse.map((f) => f.instanta) }] };
}

/** Rezultatul aplicat ca de acțiune, cu documentul de după trecut prin ușă. */
export function aplica(d: Document, piese: readonly Piesa[], mesaj: string): Document {
  const vechi = new Map(d.piese.map((p) => [p.id, p]));
  const comenzi: Comanda[] = piese.map((p) => ({ tip: 'inlocuieste-piesa', vechi: vechi.get(p.id) as Piesa, nou: p }));
  const dupa = executa(istoricNou(d), { tip: 'lot', comenzi }).doc;
  assert.ok(is(SchemaDocument, JSON.parse(JSON.stringify(dupa))), `${mesaj}: documentul de după trece de ușă`);
  return dupa;
}
