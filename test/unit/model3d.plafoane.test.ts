import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deflateRawSync, crc32 } from 'node:zlib';
import { citesteObj, VARFURI_MAXIME } from '../../src/model3d/obj.ts';
import { citesteStl } from '../../src/model3d/stl.ts';
import { citesteDxf3d } from '../../src/model3d/dxf3d.ts';
import { citeste3mf } from '../../src/model3d/trimf.ts';
import { parteModel3mf } from '../../src/app/citireModel.ts';

/**
 * Plafoanele cuvintelor și ale vârfurilor din celelalte cititoare de modele (ADR 0158, felia 3.By-6): un număr de 30 MB dădea
 * 1,2 GB, iar numele de peste 16 383 de caractere cad toate pe același hash în V8.
 */
const enc = (s: string): Uint8Array => new TextEncoder().encode(s);
const TRI = 'v 0 0 0\nv 1 0 0\nv 0 1 0\nf 1 2 3\n';

test('OBJ: un număr are cel mult 4 096 de caractere (și în `v`, și în `f`)', () => {
  const n = (k: number): string => `1.${'0'.repeat(k - 2)}`;
  assert.ok(citesteObj(enc(`v ${n(4096)} 0 0\nv 0 1 0\nv 0 0 1\nf 1 2 3\n`)).ok);
  assert.deepEqual(citesteObj(enc(`v ${n(4097)} 0 0\n`)), { ok: false, motiv: 'format' });
  assert.deepEqual(citesteObj(enc(`${TRI}f 1 2 ${'0'.repeat(4096)}3\n`)), { ok: false, motiv: 'format' });
});

test('OBJ: vârfurile au un plafon, iar o față cu prea mulți indici se refuză', () => {
  assert.equal(VARFURI_MAXIME, 15_000_000);
  assert.ok(citesteObj(enc(TRI), { varfuriMaxime: 3 }).ok);
  assert.deepEqual(citesteObj(enc(TRI), { varfuriMaxime: 2 }), { ok: false, motiv: 'prea-mare' });
  assert.ok(citesteObj(enc(`v 0 0 0\nv 1 0 0\nv 1 1 0\nv 0 1 0\nf 1 2 3 4\n`), { triunghiuriMaxime: 2 }).ok);
  assert.deepEqual(citesteObj(enc(`${TRI}f 1 2 3 ${'1 '.repeat(100)}\n`), { triunghiuriMaxime: 2 }), { ok: false, motiv: 'prea-mare' });
  // Plafonul feței oprește citirea înaintea restului rândului (aici, un indice stricat).
  assert.deepEqual(citesteObj(enc(`${TRI}f ${'1 '.repeat(100)}abc\n`), { triunghiuriMaxime: 2 }), { ok: false, motiv: 'prea-mare' });
});

test('STL text și DXF 3D: un număr sau un rând are cel mult 4 096 de caractere', () => {
  const stl = (x: string): Uint8Array => enc(`solid s\nfacet normal 0 0 1\nouter loop\nvertex ${x} 0 0\nvertex 1 0 0\nvertex 0 1 0\nendloop\nendfacet\nendsolid\n`);
  assert.ok(citesteStl(stl(`0.${'0'.repeat(4094)}`)).ok);
  assert.deepEqual(citesteStl(stl(`0.${'0'.repeat(4095)}`)), { ok: false, motiv: 'format' });
  const dxf = (rand: string): Uint8Array => enc(`999\n${rand}\n0\nSECTION\n2\nENTITIES\n0\n3DFACE\n8\n0\n10\n0\n20\n0\n30\n0\n11\n1\n21\n0\n31\n0\n12\n0\n22\n1\n32\n0\n0\nENDSEC\n0\nEOF\n`);
  assert.ok(citesteDxf3d(dxf('a'.repeat(4096))).ok);
  assert.deepEqual(citesteDxf3d(dxf('a'.repeat(4097))), { ok: false, motiv: 'format' });
  // Un rând prea lung acolo unde vine un cod (nu o valoare) nu e sfârșitul fișierului.
  const la_coada = new TextDecoder().decode(dxf('a')) + `${'9'.repeat(4097)}\n`;
  assert.deepEqual(citesteDxf3d(enc(la_coada)), { ok: false, motiv: 'format' });
});

const model = (id: string, ref = id, extra = ''): Uint8Array => enc(`<model unit="millimeter"><resources><object id="${id}" ${extra}><mesh><vertices><vertex x="0" y="0" z="0"/><vertex x="1" y="0" z="0"/><vertex x="0" y="1" z="0"/></vertices><triangles><triangle v1="0" v2="1" v3="2"/></triangles></mesh></object></resources><build><item objectid="${ref}"/></build></model>`);

test('3MF: id-ul unui obiect și calea unei părți au un plafon; un atribut cu nume uriaș se sare', () => {
  assert.ok(citeste3mf(model('n'.repeat(256))).ok);
  assert.deepEqual(citeste3mf(model('n'.repeat(257))), { ok: false, motiv: 'format' });
  assert.deepEqual(citeste3mf(model('1', 'n'.repeat(257))), { ok: false, motiv: 'format' });
  // Și un obiect netrimis de nicăieri.
  const netrimis = new TextDecoder().decode(model('1')).replace('</resources>', `<object id="${'n'.repeat(257)}"/></resources>`);
  assert.deepEqual(citeste3mf(enc(netrimis)), { ok: false, motiv: 'format' });
  assert.ok(citeste3mf(model('1', '1', `${'a'.repeat(20_000)}="x"`)).ok);
  const cuCale = (p: string): Uint8Array => enc(`<model unit="millimeter"><resources><object id="2"><components><component p:path="${p}" objectid="1"/></components></object></resources><build><item objectid="2"/></build></model>`);
  const parti = { [`${'p'.repeat(4096)}`]: model('1') };
  assert.ok(citeste3mf(cuCale('p'.repeat(4096)), {}, parti).ok);
  assert.deepEqual(citeste3mf(cuCale('p'.repeat(4097)), {}, { [`${'p'.repeat(4097)}`]: model('1') }), { ok: false, motiv: 'format' });
});

/** O arhivă zip cu intrările date (metoda 8), pe hârtie. */
function zip(intrari: readonly (readonly [string, Uint8Array])[]): Uint8Array {
  const locale: Buffer[] = [], central: Buffer[] = [];
  let off = 0;
  for (const [nume, date] of intrari) {
    const n = Buffer.from(nume, 'latin1'), c = deflateRawSync(date), l = Buffer.alloc(30), d = Buffer.alloc(46);
    l.writeUInt32LE(0x04034b50, 0); l.writeUInt16LE(8, 8); l.writeUInt32LE(crc32(date) >>> 0, 14); l.writeUInt32LE(c.length, 18); l.writeUInt32LE(date.length, 22); l.writeUInt16LE(n.length, 26);
    d.writeUInt32LE(0x02014b50, 0); d.writeUInt16LE(8, 10); d.writeUInt32LE(crc32(date) >>> 0, 16); d.writeUInt32LE(c.length, 20); d.writeUInt32LE(date.length, 24); d.writeUInt16LE(n.length, 28); d.writeUInt32LE(off, 42);
    locale.push(l, n, c); central.push(d, n); off += 30 + n.length + c.length;
  }
  const dir = Buffer.concat(central), sf = Buffer.alloc(22);
  sf.writeUInt32LE(0x06054b50, 0); sf.writeUInt16LE(intrari.length, 8); sf.writeUInt16LE(intrari.length, 10); sf.writeUInt32LE(dir.length, 12); sf.writeUInt32LE(off, 16);
  return new Uint8Array(Buffer.concat([...locale, dir, sf]));
}

test('3MF: o intrare a arhivei cu un nume de peste 4 096 de caractere nu intră în părți', async () => {
  const lung = `3d/${'q'.repeat(4096)}.model`, scurt = `3d/${'q'.repeat(20)}.model`;
  const r = await parteModel3mf(zip([['3d/3dmodel.model', model('1')], [scurt, model('2')], [lung, model('3')]]));
  assert.ok(r.ok);
  assert.deepEqual(Object.keys(r.parti), [scurt]);
});
