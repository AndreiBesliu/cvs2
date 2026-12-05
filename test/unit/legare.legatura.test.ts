/**
 * Felurile legăturii (ADR 0182 §7, felia 10.3↑q), pe hârtie: golul dintre două căi (sau dintre capetele unei căi alese
 * singură) se leagă cu o linie (implicit), cu o curbă netedă, prelungind capetele până se întâlnesc, cu o racordare sau cu o
 * teșitură, ultimele două pe capetele prelungite. Căile: a (0, 0)–(50, 0), spre dreapta, și b (60, 10)–(60, 50), în sus;
 * tangentele în gol: (1, 0) la capătul lui a, (0, 1) la începutul lui b; capetele prelungite se întâlnesc în X = (60, 0), la 10
 * de fiecare.
 * - **linie:** (0, 0), (50, 0), (60, 10), (60, 50);
 * - **curbă netedă:** cubica (50, 0) → (60, 10), cu mânerele pe tangente, la o treime din coardă (√200 / 3 = 4,71405):
 *   (54,71405; 0) și (60; 5,28595);
 * - **prelungire:** capetele, linii, ajung în X: (0, 0), (60, 0), (60, 50) (un singur nod acolo);
 * - **teșitură** de 4: (0, 0), (56, 0), (60, 4), (60, 50);
 * - **racordare** de rază 4: la fel, cu arcul (56, 0) → (60, 4) de 90° spre stânga, bulge tan(22,5°) = 0,41421356, centrul (56, 4);
 * - **racordarea la 60°:** b pleacă din X + 10·(cos 60°, sin 60°) spre (70; 17,3205): d = 4·tan 30° = 2,3094, T1 = (57,6906; 0),
 *   T2 = (61,1547; 2), bulge tan 15° = 0,26795;
 * - refuzurile: b (40, 10)–(40, 50), capetele prelungite nu se întâlnesc în față; racordarea de 20 și teșitura de 11 nu încap în
 *   cei 10 mm; capetele paralele (b (60, 10)–(80, 10), spre dreapta) și cele față în față (b (60, 10)–(40, 10), spre stânga) nu
 *   se întâlnesc;
 * - **o cale închisă singură, prin prelungire:** (40, 10), (40, 0), (0, 0), (0, 40), (30, 40): capetele se întâlnesc în (40, 40),
 *   pătratul de 40 × 40, cu aria 1 600;
 * - **capătul pe un arc:** a se termină cu un sfert de cerc de la (40, −10) la (50, 0), centrul (40, 0), bulge tan(22,5°) (spre
 *   stânga): tangenta la capăt e (0, 1), paralelă cu începutul lui b (60, 10)–(60, 50): refuzul. Cu b (40, 20)–(0, 20) (spre
 *   stânga): X = (50, 20); arcul rămâne, cu o linie nouă (50, 0) → (50, 20), iar începutul lui b, linie, vine în X:
 *   (40, −10), (50, 0), (50, 20), (0, 20);
 * - **începutul pe un arc:** b pleacă din (60, 10) cu un sfert de cerc orar până în (70, 20) (centrul (70, 10), bulge −tan(22,5°)):
 *   tangenta la start e (0, 1); prelungirea pune o linie nouă (60, 0) → (60, 10), cu capătul lui a mutat în (60, 0) (un nod):
 *   (0, 0), (60, 0), (60, 10), (70, 20), segmentele linie, linie, arc;
 * - o instanță scalată de 2 (o similitudine): raza se citește în mm pe foaie, deci 2 în coordonatele primei căi.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Document, FormaDoc, Piesa, VarfDoc } from '../../src/model/document.ts';
import { leagaCaile, OPTIUNI_LEGARE, type OptiuniLegare, type RezultatLegare } from '../../src/model/legareCai.ts';
import { cerculArcului } from '../../src/geom/conturBaza.ts';
import { docDin, ID } from './ajutor-document.ts';

const STOC = { latime: 600, inaltime: 400, grosime: 18 };
type V = readonly [number, number] | VarfDoc;
const varf = (v: V): VarfDoc => (Array.isArray(v) ? { p: { x: v[0] as number, y: v[1] as number }, s: { tip: 'L' } } : v as VarfDoc);
const deschisa = (...v: V[]): FormaDoc => ({ tip: 'cale', inchis: false, varfuri: v.map(varf) });
const f = (id: string, forma: FormaDoc) => ({ id, forma, matrice: { ...ID } });
const O = (o: Partial<OptiuniLegare>): OptiuniLegare => ({ ...OPTIUNI_LEGARE, ...o });
const alese = (...ids: string[]) => ({ fel: 'alese' as const, alese: ids });
const B22 = Math.tan(Math.PI / 8);

function forma(r: RezultatLegare, id: string): Extract<FormaDoc, { tip: 'cale' }> {
  if (!r.ok) assert.fail(`refuzat: ${r.motiv}`);
  const p = r.piese.find((x) => x.id === id) as Piesa | undefined;
  assert.ok(p && p.radacina.tip === 'element' && p.radacina.forma.tip === 'cale', `piesa ${id}`);
  return p.radacina.forma;
}
const puncte = (fo: Extract<FormaDoc, { tip: 'cale' }>): Array<[number, number]> => fo.varfuri.map((v) => [v.p.x, v.p.y]);
const aproape = (a: ReadonlyArray<readonly [number, number]>, b: ReadonlyArray<readonly [number, number]>, m: string): void => {
  assert.equal(a.length, b.length, `${m}: ${JSON.stringify(a)}`);
  a.forEach((p, k) => assert.ok(Math.abs(p[0] - b[k]![0]) < 1e-9 && Math.abs(p[1] - b[k]![1]) < 1e-9, `${m}, ${k}: ${JSON.stringify(a)}`));
};
const segmente = (fo: Extract<FormaDoc, { tip: 'cale' }>): string => fo.varfuri.slice(0, fo.inchis ? undefined : -1).map((v) => v.s.tip).join('');
const L = (): Document => docDin(STOC, f('a', deschisa([0, 0], [50, 0])), f('b', deschisa([60, 10], [60, 50])));

test('linia, implicit: ca până acum', () => {
  const fo = forma(leagaCaile(L(), alese('a', 'b'), OPTIUNI_LEGARE), 'a');
  aproape(puncte(fo), [[0, 0], [50, 0], [60, 10], [60, 50]], 'linia');
  assert.equal(segmente(fo), 'LLL');
});

test('curba netedă: cubica cu mânerele pe tangente, la o treime din coardă', () => {
  const fo = forma(leagaCaile(L(), alese('a', 'b'), O({ legatura: 'curba' })), 'a');
  aproape(puncte(fo), [[0, 0], [50, 0], [60, 10], [60, 50]], 'nodurile');
  const s = (fo.varfuri[1] as VarfDoc).s;
  assert.ok(s.tip === 'C', JSON.stringify(s));
  const k = Math.sqrt(200) / 3;
  aproape([[s.c1.x, s.c1.y], [s.c2.x, s.c2.y]], [[50 + k, 0], [60, 10 - k]], 'mânerele');
  assert.equal(segmente(fo), 'LCL');
});

test('prelungirea: capetele, linii, se întâlnesc într-un singur nod', () => {
  const fo = forma(leagaCaile(L(), alese('a', 'b'), O({ legatura: 'prelungire' })), 'a');
  aproape(puncte(fo), [[0, 0], [60, 0], [60, 50]], 'prelungirea');
  assert.equal(segmente(fo), 'LL');
});

test('teșitura de 4 și racordarea de rază 4, pe capetele prelungite', () => {
  const t = forma(leagaCaile(L(), alese('a', 'b'), O({ legatura: 'tesitura', tesitura: 4 })), 'a');
  aproape(puncte(t), [[0, 0], [56, 0], [60, 4], [60, 50]], 'teșitura');
  assert.equal(segmente(t), 'LLL');
  const r = forma(leagaCaile(L(), alese('a', 'b'), O({ legatura: 'racordare', raza: 4 })), 'a');
  aproape(puncte(r), [[0, 0], [56, 0], [60, 4], [60, 50]], 'racordarea');
  const s = (r.varfuri[1] as VarfDoc).s;
  assert.ok(s.tip === 'A' && Math.abs(s.bulge - B22) < 1e-12, JSON.stringify(s));
  const c = cerculArcului({ x: 56, y: 0 }, { x: 60, y: 4 }, s.bulge);
  aproape([[c.centru.x, c.centru.y]], [[56, 4]], 'centrul');
  assert.ok(Math.abs(c.raza - 4) < 1e-12, `raza ${c.raza}`);
});

test('racordarea la 60°: distanța la colț e raza · tan(30°), arcul de 60°', () => {
  const c = Math.cos(Math.PI / 3), n = Math.sin(Math.PI / 3);
  const d = docDin(STOC, f('a', deschisa([0, 0], [50, 0])), f('b', deschisa([60 + 10 * c, 10 * n], [60 + 20 * c, 20 * n])));
  const fo = forma(leagaCaile(d, alese('a', 'b'), O({ legatura: 'racordare', raza: 4 })), 'a');
  const k = 4 * Math.tan(Math.PI / 6);
  aproape(puncte(fo), [[0, 0], [60 - k, 0], [60 + k * c, k * n], [60 + 20 * c, 20 * n]], 'racordarea');
  const s = (fo.varfuri[1] as VarfDoc).s;
  assert.ok(s.tip === 'A' && Math.abs(s.bulge - Math.tan(Math.PI / 12)) < 1e-12, JSON.stringify(s));
});

test('refuzurile: capetele nu se întâlnesc în față, paralele, racordarea și teșitura care nu încap', () => {
  const inapoi = docDin(STOC, f('a', deschisa([0, 0], [50, 0])), f('b', deschisa([40, 10], [40, 50])));
  for (const legatura of ['prelungire', 'racordare', 'tesitura'] as const) {
    assert.deepEqual(leagaCaile(inapoi, alese('a', 'b'), O({ legatura })), { ok: false, motiv: 'nu-se-intalnesc' }, legatura);
  }
  const paralele = docDin(STOC, f('a', deschisa([0, 0], [50, 0])), f('b', deschisa([60, 10], [80, 10])));
  assert.deepEqual(leagaCaile(paralele, alese('a', 'b'), O({ legatura: 'prelungire' })), { ok: false, motiv: 'nu-se-intalnesc' });
  const fata = docDin(STOC, f('a', deschisa([0, 0], [50, 0])), f('b', deschisa([60, 10], [40, 10])));
  for (const legatura of ['prelungire', 'racordare', 'tesitura'] as const) {
    assert.deepEqual(leagaCaile(fata, alese('a', 'b'), O({ legatura })), { ok: false, motiv: 'nu-se-intalnesc' }, `față în față, ${legatura}`);
  }
  assert.deepEqual(leagaCaile(L(), alese('a', 'b'), O({ legatura: 'racordare', raza: 20 })), { ok: false, motiv: 'nu-incape' });
  assert.deepEqual(leagaCaile(L(), alese('a', 'b'), O({ legatura: 'tesitura', tesitura: 11 })), { ok: false, motiv: 'nu-incape' });
  // Cât încape exact: racordarea de 10 se oprește chiar în capete.
  const r = forma(leagaCaile(L(), alese('a', 'b'), O({ legatura: 'racordare', raza: 10 })), 'a');
  aproape(puncte(r), [[0, 0], [50, 0], [60, 10], [60, 50]], 'racordarea de 10');
  // Valorile greșite ale opțiunilor.
  assert.deepEqual(leagaCaile(L(), alese('a', 'b'), O({ legatura: 'racordare', raza: 0 })), { ok: false, motiv: 'toleranta' });
});

test('capete pe aceeași dreaptă (o linie ruptă): refuzul își spune felul, nu „nu se întâlnesc” (recenzia 10.3↑r-2)', () => {
  const rupta = docDin(STOC, f('a', deschisa([0, 0], [50, 0])), f('b', deschisa([60, 0], [100, 0])));
  for (const legatura of ['prelungire', 'racordare', 'tesitura'] as const) {
    assert.deepEqual(leagaCaile(rupta, alese('a', 'b'), O({ legatura })), { ok: false, motiv: 'coliniare' }, legatura);
  }
  // Paralele, dar nu pe aceeași dreaptă: tot „nu se întâlnesc” (proba „paralele” de mai sus). Spate în spate nu există la două
  // căi (lanțul întoarce a doua), dar există la o cale închisă singură: treptele de mai jos au capetele pe y = 0, amândouă spre
  // +x, deci dinspre gol se întorc spatele; nu se întâlnesc.
  const trepte = docDin(STOC, f('u', deschisa([0, 0], [10, 0], [10, 5], [20, 5], [20, 0], [30, 0])));
  assert.deepEqual(leagaCaile(trepte, alese('u'), O({ legatura: 'prelungire', pragGol: 50 })), { ok: false, motiv: 'nu-se-intalnesc' });
  // Linia le leagă, ca până acum.
  aproape(puncte(forma(leagaCaile(rupta, alese('a', 'b'), OPTIUNI_LEGARE), 'a')), [[0, 0], [50, 0], [60, 0], [100, 0]], 'linia');
});

test('o punte refuzată se numără și când altceva din alegere se leagă (recenzia 10.3↑r-2)', () => {
  // Pătratul din patru linii lipite se închide; cele două paralele, cu un gol, nu se întâlnesc la racordare.
  const d = docDin(STOC,
    f('p1', deschisa([0, 0], [40, 0])), f('p2', deschisa([40, 0], [40, 40])), f('p3', deschisa([40, 40], [0, 40])),
    f('p4', deschisa([0, 40], [0, 0])), f('a', deschisa([100, 0], [150, 0])), f('b', deschisa([160, 10], [180, 10])));
  const r = leagaCaile(d, alese('p1', 'p2', 'p3', 'p4', 'a', 'b'), O({ legatura: 'racordare', raza: 2 }));
  assert.ok(r.ok, JSON.stringify(r));
  assert.deepEqual([r.cai, r.rezultate, r.inchise], [4, 1, 1]);
  assert.equal(r.nelegate.nuSeIntalnesc, 1, JSON.stringify(r.nelegate));
  assert.deepEqual([r.nelegate.coliniare, r.nelegate.nuIncape, r.nelegate.transformare, r.nelegate.degenerate], [0, 0, 0, 0]);
  // La fel, o racordare care nu încape și capetele pe aceeași dreaptă.
  const n = docDin(STOC,
    f('p1', deschisa([0, 0], [40, 0])), f('p2', deschisa([40, 0], [40, 40])), f('p3', deschisa([40, 40], [0, 40])),
    f('p4', deschisa([0, 40], [0, 0])), f('a', deschisa([100, 0], [150, 0])), f('b', deschisa([160, 10], [160, 50])));
  const rn = leagaCaile(n, alese('p1', 'p2', 'p3', 'p4', 'a', 'b'), O({ legatura: 'racordare', raza: 20 }));
  assert.ok(rn.ok && rn.nelegate.nuIncape === 1, JSON.stringify(rn));
  const c = docDin(STOC,
    f('p1', deschisa([0, 0], [40, 0])), f('p2', deschisa([40, 0], [40, 40])), f('p3', deschisa([40, 40], [0, 40])),
    f('p4', deschisa([0, 40], [0, 0])), f('a', deschisa([100, 0], [150, 0])), f('b', deschisa([160, 0], [200, 0])));
  const rc = leagaCaile(c, alese('p1', 'p2', 'p3', 'p4', 'a', 'b'), O({ legatura: 'prelungire' }));
  assert.ok(rc.ok && rc.nelegate.coliniare === 1, JSON.stringify(rc));
});

test('o cale aleasă singură, închisă prin prelungire: pătratul de 40 × 40', () => {
  const d = docDin(STOC, f('u', deschisa([40, 10], [40, 0], [0, 0], [0, 40], [30, 40])));
  const fo = forma(leagaCaile(d, alese('u'), O({ legatura: 'prelungire' })), 'u');
  assert.equal(fo.inchis, true);
  aproape(puncte(fo), [[40, 40], [40, 0], [0, 0], [0, 40]], 'pătratul');
  let arie = 0;
  fo.varfuri.forEach((v, i) => { const w = fo.varfuri[(i + 1) % fo.varfuri.length] as VarfDoc; arie += v.p.x * w.p.y - w.p.x * v.p.y; });
  assert.ok(Math.abs(Math.abs(arie / 2) - 1600) < 1e-9, `aria ${arie / 2}`);
});

test('o cale aleasă singură, care începe cu un arc, închisă prin prelungire: un singur nod în colț (recenzia 10.3↑q–r)', () => {
  // (50, 10) –arc orar→ (40, 0) → (0, 0) → (0, 40) → (30, 40): tangenta la start (0, −1), deci golul vine din (0, 1); capătul
  // spre (1, 0); se întâlnesc în (50, 40). Cinci vârfuri, fără două la rând în același punct (o linie de lungime zero).
  const arc: VarfDoc = { p: { x: 50, y: 10 }, s: { tip: 'A', bulge: -B22 } };
  const d = docDin(STOC, f('u', deschisa(arc, [40, 0], [0, 0], [0, 40], [30, 40])));
  const fo = forma(leagaCaile(d, alese('u'), O({ legatura: 'prelungire' })), 'u');
  assert.equal(fo.inchis, true);
  const p = puncte(fo);
  p.forEach((q, i) => {
    const r = p[(i + 1) % p.length] as [number, number];
    assert.ok(Math.hypot(q[0] - r[0], q[1] - r[1]) > 1e-6, `vârfurile ${i} și ${(i + 1) % p.length}: ${JSON.stringify(p)}`);
  });
  assert.equal(p.length, 5, JSON.stringify(p));
  assert.ok(p.some((q) => Math.hypot(q[0] - 50, q[1] - 40) < 1e-9), `colțul (50, 40): ${JSON.stringify(p)}`);
  assert.equal(fo.varfuri.filter((v) => v.s.tip === 'A').length, 1, 'arcul rămâne');
});

test('capătul pe un arc: tangenta arcului; arcul rămâne, prelungirea e o linie nouă', () => {
  const arc: VarfDoc = { p: { x: 40, y: -10 }, s: { tip: 'A', bulge: B22 } };
  const par = docDin(STOC, f('a', deschisa(arc, [50, 0])), f('b', deschisa([60, 10], [60, 50])));
  assert.deepEqual(leagaCaile(par, alese('a', 'b'), O({ legatura: 'prelungire' })), { ok: false, motiv: 'nu-se-intalnesc' });
  const d = docDin(STOC, f('a', deschisa(arc, [50, 0])), f('b', deschisa([40, 20], [0, 20])));
  const fo = forma(leagaCaile(d, alese('a', 'b'), O({ legatura: 'prelungire' })), 'a');
  aproape(puncte(fo), [[40, -10], [50, 0], [50, 20], [0, 20]], 'arcul și linia nouă');
  assert.equal(segmente(fo), 'ALL');
});

test('începutul pe un arc: tangenta arcului; linia nouă vine până la el', () => {
  const arc: VarfDoc = { p: { x: 60, y: 10 }, s: { tip: 'A', bulge: -B22 } };
  const d = docDin(STOC, f('a', deschisa([0, 0], [50, 0])), f('b', deschisa(arc, [70, 20])));
  const fo = forma(leagaCaile(d, alese('a', 'b'), O({ legatura: 'prelungire' })), 'a');
  aproape(puncte(fo), [[0, 0], [60, 0], [60, 10], [70, 20]], 'linia nouă și arcul');
  assert.equal(segmente(fo), 'LLA');
});

test('o primă cale scalată de 2: raza, în mm pe foaie', () => {
  const d = docDin(STOC, { id: 'a', forma: deschisa([0, 0], [25, 0]), matrice: { a: 2, b: 0, c: 0, d: 2, e: 0, f: 0 } }, f('b', deschisa([60, 10], [60, 50])));
  const fo = forma(leagaCaile(d, alese('a', 'b'), O({ legatura: 'racordare', raza: 4 })), 'a');
  aproape(puncte(fo), [[0, 0], [28, 0], [30, 2], [30, 25]], 'în coordonatele primei');
  const n = docDin(STOC, { id: 'a', forma: deschisa([0, 0], [25, 0]), matrice: { a: 2, b: 0, c: 0, d: 1, e: 0, f: 0 } }, f('b', deschisa([60, 10], [60, 50])));
  assert.deepEqual(leagaCaile(n, alese('a', 'b'), O({ legatura: 'racordare', raza: 4 })), { ok: false, motiv: 'transformare' });
});
