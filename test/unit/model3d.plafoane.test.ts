import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deflateRawSync, crc32 } from 'node:zlib';
import { citesteObj, VARFURI_MAXIME } from '../../src/model3d/obj.ts';
import { citesteStl } from '../../src/model3d/stl.ts';
import { citesteDxf3d } from '../../src/model3d/dxf3d.ts';
import { atribute, citeste3mf, etichete } from '../../src/model3d/trimf.ts';
import { numarZecimal } from '../../src/model3d/retea.ts';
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

/** Timp de procesor al lui `f`, în ms. */
const cpu = (f: () => unknown): number => { const a = process.cpuUsage(); f(); const b = process.cpuUsage(a); return (b.user + b.system) / 1000; };
const cpuAsync = async (f: () => Promise<unknown>): Promise<number> => { const a = process.cpuUsage(); await f(); const b = process.cpuUsage(a); return (b.user + b.system) / 1000; };

test('3MF: `_rels` fără închidere se citește în timp liniar; relația cinstită alege partea', async () => {
  const bomba = zip([['3D/3dmodel.model', model('1')], ['_rels/.rels', enc('<Relationship'.repeat(200_000))]]);
  let r;
  const ms = await cpuAsync(async () => { r = await parteModel3mf(bomba); });
  assert.ok(ms < 3000, `${ms} ms`);
  assert.equal(r!.ok, true);
  // Și cu un singur `>` la coadă: eticheta se citește o dată, nu de la fiecare `<Relationship`.
  const inchisa = zip([['3D/3dmodel.model', model('1')], ['_rels/.rels', enc(`${'<Relationship '.repeat(200_000)}>`)]]);
  const ms2 = await cpuAsync(async () => { assert.equal((await parteModel3mf(inchisa)).ok, true); });
  assert.ok(ms2 < 3000, `${ms2} ms`);
  const rels = `<Relationships xmlns="x">\n<relationship Id="a" Target="/3D/alta.model" Type="http://x/3dmodel" />\n</Relationships>`;
  const cu = await parteModel3mf(zip([['3D/3dmodel.model', model('1')], ['3D/alta.model', model('7')], ['_rels/.rels', enc(rels)]]));
  assert.ok(cu.ok);
  assert.equal(cu.cale, '3d/alta.model');
});

test('3MF: o cale cu diacritice (nume UTF-8 în arhivă) se găsește', async () => {
  const principal = enc(`<model unit="millimeter"><resources><object id="2"><components><component p:path="/3D/Objects/piesă.model" objectid="1"/></components></object></resources><build><item objectid="2"/></build></model>`);
  const r = await parteModel3mf(zip([['3D/3dmodel.model', principal], [Buffer.from('3D/Objects/piesă.model', 'utf8').toString('latin1'), model('1')]]));
  assert.ok(r.ok);
  assert.ok(citeste3mf(r.model, {}, r.parti, r.cale).ok);
});

/** Expresiile de dinainte, ca martor pe texte scurte. */
const ZECIMAL_VECHI = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/;
const ATRIBUT_VECHI = /([\w.:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
const TAG_VECHI = /<\s*(\/?)\s*([A-Za-z_][\w.:-]*)([^>]*)>/g;
let samanta = 7;
const rnd = (n: number): number => { samanta = (samanta * 1103515245 + 12345) % 2147483648; return Math.floor((samanta / 2147483648) * n); };
const din = (alfabet: string, lungime: number): string => Array.from({ length: lungime }, () => alfabet[rnd(alfabet.length)]).join('');

test('numarZecimal: aceleași texte ca expresia de dinainte, în timp liniar', () => {
  for (let k = 0; k < 100_000; k++) {
    const s = din('0123456789.eE+-x', 1 + (k % 9));
    assert.equal(Number.isNaN(numarZecimal(s)), !(ZECIMAL_VECHI.test(s) && Number.isFinite(Number(s))), s);
  }
  const lung = `${'1'.repeat(100_000)}x`;
  const ms = cpu(() => assert.ok(Number.isNaN(numarZecimal(lung))));
  assert.ok(ms < 500, `${ms} ms`);
});

test('3MF: etichetele și atributele, aceleași ca cele de dinainte, pe texte la întâmplare', () => {
  for (let k = 0; k < 40_000; k++) {
    const s = din('<<<>>/!?= "\'ab_1.:-\n ', 1 + (k % 30));
    TAG_VECHI.lastIndex = 0;
    const vechi = [...s.matchAll(TAG_VECHI)].map((m) => [m[1], m[2], m[3]]);
    assert.deepEqual([...etichete(s)].map((e) => [e.inchide ? '/' : '', e.nume, e.atribute]), vechi, JSON.stringify(s));
    const t = din('ab =\'"_:.-\n', 1 + (k % 25));
    ATRIBUT_VECHI.lastIndex = 0;
    const vechiA = new Map<string, string>();
    for (const m of t.matchAll(ATRIBUT_VECHI)) { const p = m[1]!.indexOf(':'); vechiA.set(p >= 0 ? m[1]!.slice(p + 1) : m[1]!, m[2] ?? m[3] ?? ''); }
    assert.deepEqual([...atribute(t)], [...vechiA], JSON.stringify(t));
  }
});

test('3MF: atributele, aceleași pe texte la întâmplare (prin cititor), și liniar pe nume lungi fără `=`', () => {
  const nume = (s: string): Uint8Array => model('1', '1', s);
  for (const extra of ['', 'x', 'x y="1"', 'a-b.c:d="1" e=\'2\'', 'z= "q"', `w ${'q'.repeat(30)} =`]) assert.ok(citeste3mf(nume(extra)).ok, extra);
  for (const [fel, o] of [
    ['atribut', enc(`<model unit="millimeter" ${'a'.repeat(200_000)}><resources></resources><build/></model>`)],
    ['eticheta', enc(`<model unit="millimeter"><resources><object id="1"><mesh><vertices><v${'b'.repeat(200_000)}`)],
    ['multe', enc(`<model unit="millimeter">${'<a'.repeat(500_000)}`)],
    ['spatii', enc(`<model unit="millimeter"><${' '.repeat(200_000)}!`)],
  ] as const) {
    const ms = cpu(() => citeste3mf(o));
    assert.ok(ms < 1500, `${fel}: ${ms} ms`);
  }
});

test('3MF: o valoare numerică de atribut peste 4 096 de caractere refuză; un prefix lung de atribut se sare', () => {
  const mare = `0.${'0'.repeat(4095)}`;
  const cu = (x: string, m = ''): Uint8Array => enc(`<model unit="millimeter"><resources><object id="1"><mesh><vertices><vertex x="${x}" y="0" z="0"/><vertex x="1" y="0" z="0"/><vertex x="0" y="1" z="0"/></vertices><triangles><triangle v1="0" v2="1" v3="2"/></triangles></mesh></object></resources><build><item objectid="1" ${m}/></build></model>`);
  assert.ok(citeste3mf(cu(`0.${'0'.repeat(4094)}`)).ok);
  const matrice = '1 0 0 0 1 0 0 0 1 0 0 0';
  assert.ok(citeste3mf(cu('0', `transform="${matrice}${' '.repeat(4096 - matrice.length)}"`)).ok);
  assert.deepEqual(citeste3mf(cu('0', `transform="${matrice}${' '.repeat(4097 - matrice.length)}"`)), { ok: false, motiv: 'format' });
  assert.deepEqual(citeste3mf(cu(mare)), { ok: false, motiv: 'format' });
  assert.deepEqual(citeste3mf(cu('0', `transform="${'1 0 0 0 1 0 0 0 1 0 0 0'}${' '.repeat(4100)}"`)), { ok: false, motiv: 'format' });
  const prefix = enc(`<model unit="millimeter"><resources><object ${'p'.repeat(5000)}:id="1"/></resources><build/></model>`);
  assert.deepEqual(citeste3mf(prefix), { ok: false, motiv: 'format' });
});

test('DXF 3D: un cod peste 32 de biți nu devine alt cod', () => {
  const fata = (extra: string): Uint8Array => enc(`0\nSECTION\n2\nENTITIES\n0\n3DFACE\n8\n0\n10\n0\n20\n0\n30\n0\n${extra}11\n1\n21\n0\n31\n0\n12\n0\n22\n1\n32\n0\n0\nENDSEC\n0\nEOF\n`);
  assert.ok(citesteDxf3d(fata('')).ok);
  // 2^32 nu e codul 0: perechea nu încheie entitatea.
  const r = citesteDxf3d(fata('4294967296\nxx\n'));
  assert.ok(r.ok, JSON.stringify(r));
  assert.equal(r.T.length, 9);
});

test('DXF 3D: primul cod repetat rămâne; spațiile și CR de la capetele rândurilor nu contează', () => {
  const linii = ['0', 'SECTION', '2', 'ENTITIES', '0', '3DFACE', '10', '0', '10', '7', '20', '0', '30', '0', '11', '1', '21', '0', '31', '0', '12', '0', '22', '1', '32', '0', '0', 'ENDSEC', '0', 'EOF'];
  const simplu = citesteDxf3d(enc(`${linii.join('\n')}\n`));
  const spatii = citesteDxf3d(enc(linii.map((l) => `  ${l}  \r`).join('\n')));
  assert.ok(simplu.ok && spatii.ok, JSON.stringify([simplu, spatii]));
  assert.deepEqual([...simplu.T], [0, 0, 0, 1, 0, 0, 0, 1, 0]);
  assert.deepEqual(spatii.T, simplu.T);
});

test('3MF: `_rels` are cel mult 8 MiB', async () => {
  const rel = '<Relationship Id="a" Target="/3D/3dmodel.model" Type="http://x/3dmodel"/>';
  const cu = (n: number) => parteModel3mf(zip([['3D/3dmodel.model', model('1')], ['_rels/.rels', enc(rel + ' '.repeat(n - rel.length))]]));
  assert.equal((await cu(8 * (1 << 20))).ok, true);
  assert.deepEqual(await cu(8 * (1 << 20) + 1), { ok: false, motiv: 'format' });
});

test('3MF: un nume de intrare care nu e UTF-8 rămâne cum e (latin1)', async () => {
  const principal = enc(`<model unit="millimeter"><resources><object id="2"><components><component p:path="/3D/pé.model" objectid="1"/></components></object></resources><build><item objectid="2"/></build></model>`);
  const r = await parteModel3mf(zip([['3D/3dmodel.model', principal], ['3D/p\xe9.model', model('1')]]));
  assert.ok(r.ok);
  assert.ok(citeste3mf(r.model, {}, r.parti, r.cale).ok);
});

test('DXF 3D: mii de perechi, cu tablourile crescute pe măsură, se citesc toate', () => {
  const fata = (k: number): string => `0\n3DFACE\n10\n${k}\n20\n0\n30\n0\n11\n${k + 1}\n21\n0\n31\n0\n12\n${k}\n22\n1\n32\n0\n13\n${k}\n23\n1\n33\n0\n`;
  const o = enc(`0\nSECTION\n2\nENTITIES\n${Array.from({ length: 2000 }, (_, k) => fata(k)).join('')}0\nENDSEC\n0\nEOF\n`);
  const r = citesteDxf3d(o);
  assert.ok(r.ok, JSON.stringify(r));
  assert.equal(r.T.length, 2000 * 9);
  assert.equal(r.T[9 * 1999], 1999);
});
