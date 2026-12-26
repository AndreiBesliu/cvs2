/**
 * Ce împart probele îmbinărilor reliefului (ADR 0382): valorile unui strat din răspunsul workerului, stratul din valori, matricea
 * unui relief rotit, oglindit și mărit, cererea `imbinare` și comparația cu hârtia, în toleranța cuantizării dalei.
 */
import assert from 'node:assert/strict';
import type { Matrice } from '../../src/geom/matrice.ts';
import type { RaspunsRelief } from '../../src/jobs/calculRelief.ts';
import { hartaDinText } from '../../src/relief/harta.ts';
import { daleDinHarta, grilaDinDale, stratDinGrila } from '../../src/relief/strat.ts';

export type StratProba = { readonly harta: string; readonly octeti: Record<string, Uint8Array<ArrayBuffer>>; readonly amprenta: string };

/** Valorile unui strat din răspunsul workerului (gol = NaN). */
export function valori(r: RaspunsRelief, nx: number, ny: number): StratProba & { readonly v: Float32Array } {
  if (!r.ok || r.tip !== 'din-imagine') assert.fail(JSON.stringify(r));
  const h = hartaDinText(r.harta);
  if (!h) assert.fail('harta');
  const d = daleDinHarta(h, (a) => r.octeti[a]);
  if (!d.ok) assert.fail('dale');
  return { v: grilaDinDale(nx, ny, d.dale), harta: r.harta, octeti: { ...r.octeti }, amprenta: r.amprenta };
}

/** Stratul din valori (ca workerul) și valorile lui citite înapoi din dale. */
export async function strat(v: ArrayLike<number>, nx: number, ny: number): Promise<StratProba & { readonly citit: Float32Array }> {
  const s = await stratDinGrila(v, nx, ny);
  const octeti = Object.fromEntries(s.octeti), h = hartaDinText(s.text), d = h ? daleDinHarta(h, (a) => octeti[a]) : null;
  if (!d?.ok) assert.fail('dalele stratului');
  return { harta: s.text, octeti, amprenta: s.amprenta, citit: grilaDinDale(nx, ny, d.dale) };
}

/** Rotire cu `grade`, mărire `s`, oglindire pe X la cerere, apoi mutare (din grilă pe foaie). */
export function mat(grade: number, s: number, oglinda: boolean, e: number, f: number): Matrice {
  const t = (grade * Math.PI) / 180, co = Math.cos(t), si = Math.sin(t), o = oglinda ? -1 : 1;
  return { a: s * co * o, b: s * si * o, c: -s * si, d: s * co, e, f };
}
export const aplica = (m: Matrice, x: number, y: number): [number, number] => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f];

/** Golurile la fel, valorile la `tol`; câte celule pline. */
export function laFel(a: ArrayLike<number>, e: ArrayLike<number>, tol: number, ce: string): number {
  let pline = 0;
  for (let k = 0; k < e.length; k++) {
    const x = a[k]!, y = e[k]!;
    if (y !== y) { assert.ok(x !== x, `${ce}: ${k} trebuia gol, e ${x}`); continue; }
    assert.ok(Math.abs(x - y) <= tol, `${ce}: ${k} are ${x}, pe hârtie ${y}`);
    pline++;
  }
  return pline;
}
