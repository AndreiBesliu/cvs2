import { test } from 'node:test';
import assert from 'node:assert/strict';
import { citesteDxf3d } from '../../src/model3d/dxf3d.ts';
import { cheieRefuzCitire, citesteFisierModel, formatModel } from '../../src/app/citireModel.ts';
import { raspundeModel } from '../../src/jobs/calculModel.ts';
import { roImport } from '../../src/i18n/import.ro.ts';
import { enImport } from '../../src/i18n/import.en.ts';

/**
 * Cititorul DXF 3D (ADR 0350 §5, felia 20.1↑i-3), pe fișiere scrise aici, pereche cu pereche, cu valorile pe hârtie: `3DFACE`
 * (triunghi și patrulater), polilinia polyface (fețele cu trei și patru indici, cei negativi), polilinia mesh (deschisă și
 * închisă), unitatea din `$INSUNITS`, ce se sare; refuzurile cu motiv. Corpusul, cu al doilea cititor, e în
 * `model3d.corpus.test.ts`.
 */
const perechi = (...p: (string | number)[]): string => {
  let s = '';
  for (let k = 0; k < p.length; k += 2) s += `  ${p[k]}\n${p[k + 1]}\n`;
  return s;
};
const pct = (k: number, x: number, y: number, z: number): (string | number)[] => [10 + k, x, 20 + k, y, 30 + k, z];
const fata = (a: number[], b: number[], c: number[], d: number[]): string =>
  perechi(0, '3DFACE', 8, '0', ...pct(0, a[0]!, a[1]!, a[2]!), ...pct(1, b[0]!, b[1]!, b[2]!), ...pct(2, c[0]!, c[1]!, c[2]!), ...pct(3, d[0]!, d[1]!, d[2]!));
const varf = (fl: number, x: number, y: number, z: number, ix: number[] = []): string =>
  perechi(0, 'VERTEX', 8, '0', ...pct(0, x, y, z), 70, fl, ...ix.flatMap((v, k) => [71 + k, v]));
const fisier = (entitati: string, unitati?: number): Uint8Array => new TextEncoder().encode(
  perechi(0, 'SECTION', 2, 'HEADER', ...(unitati === undefined ? [] : [9, '$INSUNITS', 70, unitati]), 9, '$ACADVER', 1, 'AC1009', 0, 'ENDSEC')
  + perechi(0, 'SECTION', 2, 'BLOCKS') + fata([9, 9, 9], [8, 9, 9], [9, 8, 9], [9, 8, 9]) + perechi(0, 'ENDSEC')
  + perechi(0, 'SECTION', 2, 'ENTITIES') + entitati + perechi(0, 'ENDSEC', 0, 'EOF'),
);
const varfuri = (r: ReturnType<typeof citesteDxf3d>): number[][] => {
  assert.ok(r.ok, JSON.stringify(r));
  const v: number[][] = [];
  for (let k = 0; k < r.T.length; k += 3) v.push([r.T[k]!, r.T[k + 1]!, r.T[k + 2]!]);
  return v;
};

test('DXF 3D: o față triunghi (al patrulea colț = al treilea) și un patrulater (două triunghiuri); blocurile nu se citesc', () => {
  const r = citesteDxf3d(fisier(fata([0, 0, 0], [4, 0, 0], [0, 3, 0], [0, 3, 0]) + fata([0, 0, 1], [2, 0, 1], [2, 2, 1], [0, 2, 1])));
  assert.ok(r.ok);
  assert.equal(r.fel, 'dxf');
  assert.equal(r.unitate, undefined);
  assert.deepEqual(varfuri(r), [[0, 0, 0], [4, 0, 0], [0, 3, 0], [0, 0, 1], [2, 0, 1], [2, 2, 1], [0, 0, 1], [2, 2, 1], [0, 2, 1]]);
});

test('DXF 3D: polilinia polyface, cu o față triunghi, una patrulater și indici negativi (muchiile ascunse)', () => {
  const r = citesteDxf3d(fisier(perechi(0, 'POLYLINE', 8, '0', 66, 1, 70, 64, 71, 5, 72, 2)
    + varf(192, 0, 0, 0) + varf(192, 1, 0, 0) + varf(192, 1, 1, 0) + varf(192, 0, 1, 0) + varf(192, 0, 0, 5)
    + varf(128, 0, 0, 0, [1, -2, 3, -4]) + varf(128, 0, 0, 0, [1, 2, 5]) + perechi(0, 'SEQEND')));
  assert.deepEqual(varfuri(r), [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 0, 0], [1, 1, 0], [0, 1, 0], [0, 0, 0], [1, 0, 0], [0, 0, 5]]);
});

test('DXF 3D: polilinia mesh 2 × 3 deschisă (4 triunghiuri), apoi închisă pe N (6 triunghiuri); punctele de control se sar', () => {
  const pts = [[0, 0, 0], [1, 0, 0], [2, 0, 0], [0, 1, 1], [1, 1, 1], [2, 1, 1]];
  const mesh = (fl: number): string => perechi(0, 'POLYLINE', 8, '0', 66, 1, 70, fl, 71, 2, 72, 3)
    + pts.map((p) => varf(64, p[0]!, p[1]!, p[2]!)).join('') + varf(16, 50, 50, 50) + perechi(0, 'SEQEND');
  const r = citesteDxf3d(fisier(mesh(16)));
  assert.equal(varfuri(r).length, 12);
  // Primul pătrat: (0,0) (1,0) (1,1), apoi (0,0) (1,1) (0,1), cu (i, j) → pts[i · 3 + j].
  assert.deepEqual(varfuri(r).slice(0, 6), [[0, 0, 0], [0, 1, 1], [1, 1, 1], [0, 0, 0], [1, 1, 1], [1, 0, 0]]);
  assert.equal(varfuri(citesteDxf3d(fisier(mesh(16 | 32)))).length, 18);
});

test('DXF 3D: unitatea din $INSUNITS, aplicată; fără ea, aleasă în fereastră; MESH, solidele și INSERT sărite, numărate; liniile ignorate', () => {
  const f = fata([0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 1, 0]);
  const tol = citesteDxf3d(fisier(f, 1));
  assert.ok(tol.ok);
  assert.equal(tol.unitate, 'inch');
  assert.deepEqual(varfuri(tol)[1], [Math.fround(25.4), 0, 0]);
  const m = citesteDxf3d(fisier(f, 6));
  assert.ok(m.ok && m.unitate === 'meter' && m.T[3] === 1000);
  const fara = citesteDxf3d(fisier(f, 0));
  assert.ok(fara.ok && fara.unitate === undefined);
  const s = citesteDxf3d(fisier(f + perechi(0, 'MESH', 8, '0') + perechi(0, '3DSOLID', 8, '0') + perechi(0, 'INSERT', 2, 'B', 10, 0, 20, 0, 30, 0)
    + perechi(0, 'LINE', 8, '0', 10, 0, 20, 0, 11, 5, 21, 5)));
  assert.ok(s.ok);
  assert.equal(s.sarite, 3);
});

test('DXF 3D: un triunghi fără arie se scoate; fără fețe, „fara-triunghiuri”', () => {
  const r = citesteDxf3d(fisier(fata([0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 1, 0]) + fata([0, 0, 0], [1, 0, 0], [2, 0, 0], [2, 0, 0])));
  assert.ok(r.ok && r.T.length === 9 && r.scoase === 1);
  assert.deepEqual(citesteDxf3d(fisier(perechi(0, 'LINE', 8, '0', 10, 0, 20, 0, 11, 5, 21, 5))), { ok: false, motiv: 'fara-triunghiuri' });
});

test('DXF 3D: refuzuri, fiecare „format” — binar, un cod care nu e număr, perechea fără valoare, fără SEQEND, un indice prea mare, mesh-ul fără M × N vârfuri, un număr stricat', () => {
  const bin = new Uint8Array([...new TextEncoder().encode('AutoCAD Binary DXF\r\n'), 0x1a, 0]);
  const cazuri = [
    bin,
    new TextEncoder().encode('  0\nSECTION\nabc\nENTITIES\n'),
    new TextEncoder().encode('  0\nSECTION\n  2\n'),
    fisier(perechi(0, 'POLYLINE', 70, 64) + varf(192, 0, 0, 0)),
    fisier(perechi(0, 'POLYLINE', 70, 64) + varf(192, 0, 0, 0) + varf(192, 1, 0, 0) + varf(128, 0, 0, 0, [1, 2, 3]) + perechi(0, 'SEQEND')),
    fisier(perechi(0, 'POLYLINE', 70, 16, 71, 2, 72, 2) + varf(64, 0, 0, 0) + varf(64, 1, 0, 0) + varf(64, 0, 1, 0) + perechi(0, 'SEQEND')),
    fisier(perechi(0, '3DFACE', 10, 'abc', 20, 0, 30, 0)),
  ];
  for (const [k, o] of cazuri.entries()) assert.deepEqual(citesteDxf3d(o), { ok: false, motiv: 'format' }, `cazul ${k}`);
});

test('DXF 3D: plafoanele (triunghiurile, octeții)', () => {
  const o = fisier(fata([0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]));
  assert.deepEqual(citesteDxf3d(o, { triunghiuriMaxime: 1 }), { ok: false, motiv: 'prea-mare' });
  assert.ok(citesteDxf3d(o, { triunghiuriMaxime: 2 }).ok);
  assert.deepEqual(citesteDxf3d(o, { octetiMaximi: o.length - 1 }), { ok: false, motiv: 'prea-mare' });
});

test('DXF 3D pe drumul aplicației: după nume (ales din fereastra vectorilor), prin worker, cu textul refuzului lui, în ambele limbi', async () => {
  const o = fisier(fata([0, 0, 0], [4, 0, 0], [0, 3, 0], [0, 3, 0]));
  assert.equal(formatModel('piesa.DXF', o), 'dxf');
  const r = await citesteFisierModel('dxf', o);
  assert.ok(r.ok && r.fel === 'dxf');
  const { raspuns } = await raspundeModel({ tip: 'citeste', format: 'dxf', fisier: new Uint8Array(o) });
  assert.ok(raspuns.tip === 'citeste' && raspuns.ok && raspuns.fel === 'dxf' && raspuns.triunghiuri === 1);
  const cheie = cheieRefuzCitire('dxf', 'format');
  assert.equal(cheie, 'import.model.refuz.format-dxf');
  assert.match(roImport[cheie], /DXF 3D/);
  assert.match(enImport[cheie], /3D DXF/);
  assert.equal(roImport['import.model.fel.dxf'], 'DXF');
  assert.equal(roImport['import.dxf.model3d'], 'Deschide ca model 3D');
});
