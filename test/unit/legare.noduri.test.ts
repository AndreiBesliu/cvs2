/**
 * Legarea din unealta Noduri (ADR 0182 §5, felia 10.3↑p), pe hârtie: capătul căii editate, tras peste capătul altei căi
 * deschise, se leagă de acel capăt (ales de om, nu cel mai apropiat), doar prin lipire.
 * - **un L**, (0, 0)–(50, 0) și (50; 0,004)–(50, 40): capătul 1 al lui a cu capătul 0 al lui b: (0, 0), (50, 0), (50, 40);
 *   b editată, a aleasă ca partener: tot în a (prima în document), b ștearsă;
 * - **un T**, trei capete în (50, 0): perechea aleasă (a1, b0) se leagă: (0, 0), (50, 0), (100, 0); c rămâne;
 * - **capătul ales, nu cel mai apropiat**: b (50, 0)–(0; 0,005), capetele ei ating amândouă capetele lui a; perechea a1–b0 dă
 *   o cale deschisă dus-întors (0, 0), (50, 0), (0; 0,005), fără închidere;
 * - **aceeași cale**: triunghiul (0, 0), (50, 0), (25, 40), (0; 0,004): capătul 1 cu capătul 0, închisă, (0, 0), (50, 0), (25, 40);
 * - **golul** de 2 mm: refuzul `prea-departe`, golul 2 (aici nu se trag linii);
 * - refuzurile: operații diferite, un capăt care nu e capăt, o cale dispărută;
 * - căutarea partenerului (`capatDeLegat`): un singur capăt la cel mult toleranță; doi (un T): `t`; niciunul: null.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Document, FormaDoc, Piesa } from '../../src/model/document.ts';
import { capatDeLegat } from '../../src/model/legareCapat.ts';
import { leagaCaile, OPTIUNI_LEGARE, type CerereLegare, type RezultatLegare } from '../../src/model/legareCai.ts';
import { cuOperatie, docDin, ID } from './ajutor-document.ts';

const STOC = { latime: 600, inaltime: 400, grosime: 18 };
const deschisa = (...v: Array<readonly [number, number]>): FormaDoc => ({ tip: 'cale', inchis: false, varfuri: v.map(([x, y]) => ({ p: { x, y }, s: { tip: 'L' } })) });
const f = (id: string, forma: FormaDoc) => ({ id, forma, matrice: { ...ID } });
const noduri = (a: string, ca: 0 | 1, b: string, cb: 0 | 1): CerereLegare => ({ fel: 'noduri', capat: { element: `${a}/${a}`, capat: ca }, alt: { element: `${b}/${b}`, capat: cb } });

function bun(r: RezultatLegare): Extract<RezultatLegare, { ok: true }> {
  if (!r.ok) assert.fail(`refuzat: ${r.motiv}`);
  return r;
}
function puncte(r: Extract<RezultatLegare, { ok: true }>, id: string): { readonly p: Array<[number, number]>; readonly inchis: boolean } {
  const pz = r.piese.find((x) => x.id === id) as Piesa | undefined;
  assert.ok(pz && pz.radacina.tip === 'element' && pz.radacina.forma.tip === 'cale', `piesa ${id}`);
  const fo = pz.radacina.forma;
  return { p: fo.varfuri.map((v) => [v.p.x, v.p.y]), inchis: fo.inchis };
}
const aproape = (a: ReadonlyArray<readonly [number, number]>, b: ReadonlyArray<readonly [number, number]>, m: string): void => {
  assert.equal(a.length, b.length, `${m}: ${JSON.stringify(a)}`);
  a.forEach((p, k) => assert.ok(Math.abs(p[0] - b[k]![0]) < 1e-9 && Math.abs(p[1] - b[k]![1]) < 1e-9, `${m}, ${k}: ${JSON.stringify(a)}`));
};

test('un L: capătul căii editate pe capătul altei căi; calea legată ajunge în prima din document', () => {
  const d = docDin(STOC, f('a', deschisa([0, 0], [50, 0])), f('b', deschisa([50, 0.004], [50, 40])));
  const r = bun(leagaCaile(d, noduri('a', 1, 'b', 0), OPTIUNI_LEGARE));
  aproape(puncte(r, 'a').p, [[0, 0], [50, 0], [50, 40]], 'L-ul');
  assert.equal(puncte(r, 'a').inchis, false);
  assert.deepEqual(r.sterse, ['b']);
  const r2 = bun(leagaCaile(d, noduri('b', 0, 'a', 1), OPTIUNI_LEGARE));
  aproape(puncte(r2, 'a').p, [[0, 0], [50, 0], [50, 40]], 'b editată');
  assert.deepEqual(r2.sterse, ['b']);
});

test('un T: perechea aleasă se leagă, a treia cale rămâne', () => {
  const d = docDin(STOC, f('a', deschisa([0, 0], [50, 0])), f('b', deschisa([50, 0], [100, 0])), f('c', deschisa([50, 40], [50, 0])));
  const r = bun(leagaCaile(d, noduri('a', 1, 'b', 0), OPTIUNI_LEGARE));
  aproape(puncte(r, 'a').p, [[0, 0], [50, 0], [100, 0]], 'a și b');
  assert.deepEqual(r.sterse, ['b']);
  assert.deepEqual(r.piese.map((p) => p.id), ['a']);
});

test('capătul ales, nu cel mai apropiat: celălalt capăt care atinge rămâne nelegat', () => {
  const d = docDin(STOC, f('a', deschisa([0, 0], [50, 0])), f('b', deschisa([50, 0], [0, 0.005])));
  const r = bun(leagaCaile(d, noduri('a', 1, 'b', 0), OPTIUNI_LEGARE));
  aproape(puncte(r, 'a').p, [[0, 0], [50, 0], [0, 0.005]], 'dus-întors');
  assert.equal(puncte(r, 'a').inchis, false);
});

test('aceeași cale: capătul pe începutul ei o închide', () => {
  const d = docDin(STOC, f('t', deschisa([0, 0], [50, 0], [25, 40], [0, 0.004])));
  const r = bun(leagaCaile(d, noduri('t', 1, 't', 0), OPTIUNI_LEGARE));
  aproape(puncte(r, 't').p, [[0, 0], [50, 0], [25, 40]], 'triunghiul');
  assert.equal(puncte(r, 't').inchis, true);
  assert.deepEqual([r.cai, r.rezultate, r.inchise], [1, 1, 1]);
});

test('refuzurile: golul (fără linii aici), operațiile, un nod care nu e capăt, o cale dispărută', () => {
  const g = docDin(STOC, f('a', deschisa([0, 0], [50, 0])), f('b', deschisa([52, 0], [100, 0])));
  assert.deepEqual(leagaCaile(g, noduri('a', 1, 'b', 0), OPTIUNI_LEGARE), { ok: false, motiv: 'prea-departe', gol: 2 });
  const d = docDin(STOC, f('a', deschisa([0, 0], [50, 0])), f('b', deschisa([50, 0], [50, 40])));
  assert.deepEqual(leagaCaile(cuOperatie(d, 'b', { adancime: 5 }), noduri('a', 1, 'b', 0), OPTIUNI_LEGARE), { ok: false, motiv: 'operatii' });
  bun(leagaCaile(cuOperatie(d, 'b', { adancime: 5 }), noduri('a', 1, 'b', 0), { ...OPTIUNI_LEGARE, operatii: 'prima' }));
  assert.deepEqual(leagaCaile(d, noduri('a', 1, 'x', 0), OPTIUNI_LEGARE), { ok: false, motiv: 'disparuta' });
  const z: Document = docDin(STOC, f('a', deschisa([0, 0], [50, 0])), f('r', { tip: 'cerc', raza: 5 }));
  assert.deepEqual(leagaCaile(z, noduri('a', 1, 'r', 0), OPTIUNI_LEGARE), { ok: false, motiv: 'disparuta' });
  // Același capăt de două ori nu e o pereche.
  assert.deepEqual(leagaCaile(d, noduri('a', 1, 'a', 1), OPTIUNI_LEGARE), { ok: false, motiv: 'disparuta' });
});

test('partenerul capătului: unul singur la cel mult toleranță; doi (un T): t; niciunul: null', () => {
  const d = docDin(STOC, f('a', deschisa([0, 0], [50, 0])), f('b', deschisa([50, 0.004], [50, 40])), f('r', { tip: 'cerc', raza: 5 }));
  assert.deepEqual(capatDeLegat(d, 0, { element: 'a/a', capat: 1 }, 0.01), { element: 'b/b', capat: 0 });
  assert.deepEqual(capatDeLegat(d, 0, { element: 'b/b', capat: 0 }, 0.01), { element: 'a/a', capat: 1 });
  assert.equal(capatDeLegat(d, 0, { element: 'a/a', capat: 0 }, 0.01), null);
  assert.equal(capatDeLegat(d, 0, { element: 'a/a', capat: 1 }, 0.001), null, 'peste toleranță');
  const t = docDin(STOC, f('a', deschisa([0, 0], [50, 0])), f('b', deschisa([50, 0], [100, 0])), f('c', deschisa([50, 40], [50, 0])));
  assert.equal(capatDeLegat(t, 0, { element: 'a/a', capat: 1 }, 0.01), 't');
  const s = docDin(STOC, f('t', deschisa([0, 0], [50, 0], [25, 40], [0, 0.004])));
  assert.deepEqual(capatDeLegat(s, 0, { element: 't/t', capat: 1 }, 0.01), { element: 't/t', capat: 0 }, 'aceeași cale');
  // O instanță rotită cu 90° în (50, 0): calea ei (0, 0)–(40, 0) începe în lume în (50, 0).
  const d0 = docDin(STOC, f('a', deschisa([0, 0], [50, 0])), { id: 'b', forma: deschisa([40, 0], [0, 0]), matrice: { ...ID, e: 50, f: 0 } });
  const rot: Document = { ...d0, foi: d0.foi.map((fo) => ({ ...fo, instante: fo.instante.map((i) => (i.id === 'b' ? { ...i, rotire: 90 } : i)) })) };
  assert.deepEqual(capatDeLegat(rot, 0, { element: 'a/a', capat: 1 }, 0.01), { element: 'b/b', capat: 1 });
  assert.equal(capatDeLegat(d, 0, { element: 'r/r', capat: 0 }, 0.01), null, 'cercul n-are capete');
});
