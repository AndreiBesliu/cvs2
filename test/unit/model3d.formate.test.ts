import { test } from 'node:test';
import assert from 'node:assert/strict';
import { citesteObj } from '../../src/model3d/obj.ts';
import { citeste3mf } from '../../src/model3d/trimf.ts';
import { cerereCitire, cheieRefuzCitire, citesteFisierModel, formatModel, parteModel3mf } from '../../src/app/citireModel.ts';
import { raspundeModel } from '../../src/jobs/calculModel.ts';
import { roImport } from '../../src/i18n/import.ro.ts';
import { enImport } from '../../src/i18n/import.en.ts';
import { scrieZip } from '../../src/io/scrieZip.ts';

/**
 * Cititoarele OBJ și 3MF (ADR 0350 §5, ADR 0351 §1; felia 20.1↑e), pe cazurile de margine care nu stau în corpus: indicii
 * negativi față de vârful scris până acolo, plafonul triunghiurilor, ciclurile componentelor, transformările stricate,
 * unitatea necunoscută. Corpusul (cu valorile pe hârtie și martorii) e în `model3d.corpus.test.ts`.
 */
const enc = (s: string): Uint8Array<ArrayBuffer> => new TextEncoder().encode(s);

test('OBJ: un indice negativ e față de vârfurile scrise până la față, nu de toate', () => {
  const r = citesteObj(enc('v 0 0 0\nv 1 0 0\nv 0 1 0\nf -3 -2 -1\nv 9 9 9\nf 1 2 4\n'));
  assert.ok(r.ok);
  assert.deepEqual([...r.T], [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 9, 9, 9]);
});

test('OBJ: refuzuri — un vârf cu două numere, o față cu doi indici, indicele 0, un indice nefracționar, un fișier fără nimic', () => {
  for (const [text, motiv] of [
    ['v 0 0\nf 1 1 1\n', 'format'], ['v 0 0 0\nv 1 0 0\nf 1 2\n', 'format'], ['v 0 0 0\nv 1 0 0\nv 0 1 0\nf 0 1 2\n', 'format'],
    ['v 0 0 0\nv 1 0 0\nv 0 1 0\nf 1 2 2.5\n', 'format'], ['# doar un comentariu\n', 'format'],
  ] as const) {
    const r = citesteObj(enc(text));
    assert.ok(!r.ok && r.motiv === motiv, text);
  }
});

test('OBJ: peste plafonul triunghiurilor, refuzul „prea-mare”, fără să construiască tot', () => {
  const r = citesteObj(enc('v 0 0 0\nv 1 0 0\nv 1 1 0\nv 0 1 0\nf 1 2 3 4\nf 1 2 3\n'), { triunghiuriMaxime: 2 });
  assert.ok(!r.ok && r.motiv === 'prea-mare');
  assert.ok(citesteObj(enc('v 0 0 0\nv 1 0 0\nv 1 1 0\nv 0 1 0\nf 1 2 3 4\n'), { triunghiuriMaxime: 2 }).ok);
});

const model = (unit: string, resurse: string, build: string, inainte = ''): Uint8Array<ArrayBuffer> => enc(
  `<?xml version="1.0"?>${inainte}<model unit="${unit}" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02"><resources>${resurse}</resources><build>${build}</build></model>`);
const TRI = '<object id="1"><mesh><vertices><vertex x="0" y="0" z="0"/><vertex x="1" y="0" z="0"/><vertex x="0" y="1" z="0"/></vertices>'
  + '<triangles><triangle v1="0" v2="1" v3="2"/></triangles></mesh></object>';

test('3MF: transformarea componentei înaintea celei a articolului, apoi unitatea (aici m: × 1000)', () => {
  // Componenta: mutare cu (1, 0, 0); articolul: rotire cu 90° (x' = −y, y' = x). În ordinea asta, (0, 0, 0) → (1, 0) → (0, 1).
  const r = citeste3mf(model('meter', `${TRI}<object id="2"><components><component objectid="1" transform="1 0 0 0 1 0 0 0 1 1 0 0"/></components></object>`,
    '<item objectid="2" transform="0 1 0 -1 0 0 0 0 1 0 0 0"/>'));
  assert.ok(r.ok);
  assert.equal(r.unitate, 'meter');
  assert.deepEqual([...r.T], [0, 1000, 0, 0, 2000, 0, -1000, 1000, 0]);
});

test('3MF: refuzuri — un ciclu, un obiect lipsă, o transformare cu 11 sau 13 numere ori cu unul stricat, unitatea necunoscută, un indice prea mare, un DTD', () => {
  const cazuri = [
    model('millimeter', '<object id="1"><components><component objectid="2"/></components></object><object id="2"><components><component objectid="1"/></components></object>', '<item objectid="1"/>'),
    model('millimeter', TRI, '<item objectid="9"/>'),
    model('millimeter', TRI, '<item objectid="1" transform="1 0 0 0 1 0 0 0 1 0 0"/>'),
    model('millimeter', TRI, '<item objectid="1" transform="1 0 0 0 1 0 0 0 1 0 0 0 7"/>'),
    model('millimeter', TRI, '<item objectid="1" transform="1 0 0 0 1 0 0 0 1 0 0 x"/>'),
    model('furlong', TRI, '<item objectid="1"/>'),
    model('millimeter', TRI.replace('v3="2"', 'v3="3"'), '<item objectid="1"/>'),
    model('millimeter', TRI, '<item objectid="1"/>', '<!DOCTYPE model>'),
  ];
  for (const c of cazuri) {
    const r = citeste3mf(c);
    assert.ok(!r.ok && r.motiv === 'format', new TextDecoder().decode(c).slice(0, 160));
  }
});

test('3MF: fără articole în construcție, nimic de pus („fara-triunghiuri”); plafonul triunghiurilor', () => {
  const gol = citeste3mf(model('millimeter', TRI, ''));
  assert.ok(!gol.ok && gol.motiv === 'fara-triunghiuri');
  const r = citeste3mf(model('millimeter', TRI, '<item objectid="1"/><item objectid="1"/>'), { triunghiuriMaxime: 1 });
  assert.ok(!r.ok && r.motiv === 'prea-mare');
});

test('3MF: partea de model se ia după relația din _rels/.rels, oricât de mari sau de mici sunt literele căii', async () => {
  const rels = '<Relationships><Relationship Target="/Alt/Model.model" Id="r" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>';
  const z = scrieZip([{ nume: '_rels/.rels', octeti: enc(rels) }, { nume: 'Alt/Model.model', octeti: enc('M') }, { nume: '3D/3dmodel.model', octeti: enc('N') }]);
  assert.ok(z.ok);
  const p = await parteModel3mf(z.octeti);
  assert.ok(p.ok);
  assert.equal(new TextDecoder().decode(p.model), 'M');
});

test('textul refuzului: doar „formatul” diferă după fișier', () => {
  assert.equal(cheieRefuzCitire('obj', 'format'), 'import.model.refuz.format-obj');
  assert.equal(cheieRefuzCitire('3mf', 'format'), 'import.model.refuz.format-3mf');
  assert.equal(cheieRefuzCitire('stl', 'format'), 'import.model.refuz.format');
  assert.equal(cheieRefuzCitire('obj', 'prea-mare', 7), 'import.model.refuz.prea-mare');
  assert.equal(cheieRefuzCitire('3mf', 'fara-triunghiuri'), 'import.model.refuz.fara-triunghiuri');
});

/*
 * Felia 20.1↑e-2 (recenzia lui 20.1↑e): un număr stricat refuză fișierul, comentariile XML nu sunt etichete, extensia de
 * producție (Bambu Studio, OrcaSlicer: componenta cu `p:path` spre alt fișier al arhivei), plafonul instanțelor,
 * formatul ales după antet, refuzul „prea-mare” fără un număr de triunghiuri necunoscut.
 */
test('OBJ și 3MF: un număr stricat refuză fișierul („format”), nu doar triunghiul', () => {
  for (const text of ['v 0 0 0\nv 1 0 0\nv 0 1 abc\nf 1 2 3\n', 'v 0 0 0\nv 1 0 0\nv 0 1 NaN\nf 1 2 3\n', 'v 0 0 0\nv 1 0 0\nv 0 1 Infinity\nf 1 2 3\n']) {
    const r = citesteObj(enc(text));
    assert.ok(!r.ok && r.motiv === 'format', text);
  }
  for (const x of ['abc', '', 'NaN', 'Infinity']) {
    const r = citeste3mf(model('millimeter', TRI.replace('x="1"', `x="${x}"`), '<item objectid="1"/>'));
    assert.ok(!r.ok && r.motiv === 'format', x);
  }
});

test('3MF: un comentariu XML nu e o etichetă', () => {
  const r = citeste3mf(model('millimeter', `<!-- <object id="1"><mesh/></object> -->${TRI}<!-- <item objectid="1"/> -->`, '<item objectid="1"/>'));
  assert.ok(r.ok);
  assert.equal(r.T.length, 9);
  // Un DTD scris doar într-un comentariu nu e un DTD.
  assert.ok(citeste3mf(model('millimeter', TRI, '<item objectid="1"/>', '<!-- <!DOCTYPE model> -->')).ok);
});

const PRODUCTIE = 'xmlns:p="http://schemas.microsoft.com/3dmanufacturing/production/2015/06"';
const principal = (comp: string, unit = 'millimeter'): Uint8Array<ArrayBuffer> => enc(
  `<?xml version="1.0"?><model unit="${unit}" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02" ${PRODUCTIE}><resources>`
  + `<object id="2" type="model"><components>${comp}</components></object></resources><build><item objectid="2"/></build></model>`);
const parte = (unit = 'millimeter'): Uint8Array<ArrayBuffer> => enc(
  `<?xml version="1.0"?><model unit="${unit}" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02"><resources>`
  + `${TRI.replace('x="1"', 'x="5"')}</resources><build/></model>`);

test('3MF cu extensia de producție: componenta cu p:path ia obiectul din fișierul arătat, nu pe cel cu același id din partea principală', () => {
  // Partea principală are și ea un obiect 1 (alt triunghi): dacă p:path s-ar ignora, ar ieși acesta, pe tăcute.
  const princ = enc(new TextDecoder().decode(principal('<component p:path="/3D/Objects/object_1.model" objectid="1" transform="1 0 0 0 1 0 0 0 1 0 0 10"/>'))
    .replace('<resources>', `<resources>${TRI}`));
  const r = citeste3mf(princ, {}, { '3d/objects/object_1.model': parte() });
  assert.ok(r.ok);
  assert.deepEqual([...r.T], [0, 0, 10, 5, 0, 10, 0, 1, 10]);
});

test('3MF cu extensia de producție: același id în partea principală și în altă parte nu e un ciclu (Bambu dă id-ul 1 peste tot)', () => {
  const p = enc(`<?xml version="1.0"?><model unit="millimeter" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02" ${PRODUCTIE}><resources>`
    + '<object id="1" type="model"><components><component p:path="/3D/Objects/object_1.model" objectid="1"/></components></object>'
    + '</resources><build><item objectid="1"/></build></model>');
  const r = citeste3mf(p, {}, { '3d/objects/object_1.model': parte() });
  assert.ok(r.ok);
  assert.deepEqual([...r.T], [0, 0, 0, 5, 0, 0, 0, 1, 0]);
});

test('3MF cu extensia de producție: fișierul lipsă, o unitate diferită în parte, un obiect lipsă în parte refuză („format”)', () => {
  const c = '<component p:path="/3D/Objects/object_1.model" objectid="1"/>';
  for (const [p, parti] of [
    [principal(c), {}],
    [principal(c), { '3d/objects/object_1.model': parte('inch') }],
    [principal('<component p:path="/3D/Objects/object_1.model" objectid="7"/>'), { '3d/objects/object_1.model': parte() }],
  ] as const) {
    const r = citeste3mf(p, {}, parti);
    assert.ok(!r.ok && r.motiv === 'format');
  }
});

test('3MF: plafonul instanțelor de componente (32 de niveluri, câte două spre următorul, plasa goală la capăt) refuză repede', () => {
  let resurse = '<object id="0"><mesh><vertices/><triangles/></mesh></object>';
  for (let k = 1; k <= 31; k++) resurse += `<object id="${k}"><components><component objectid="${k - 1}"/><component objectid="${k - 1}"/></components></object>`;
  const t0 = Date.now(), r = citeste3mf(model('millimeter', resurse, '<item objectid="31"/>'));
  assert.ok(!r.ok && r.motiv === 'prea-mare');
  assert.ok(Date.now() - t0 < 5000, 'refuzul vine înaintea celor 2³¹ apeluri');
  // Puține instanțe ale aceleiași piese trec.
  let mic = TRI;
  for (let k = 2; k <= 5; k++) mic += `<object id="${k}"><components><component objectid="${k - 1}"/><component objectid="${k - 1}"/></components></object>`;
  const bun = citeste3mf(model('millimeter', mic, '<item objectid="5"/>'));
  assert.ok(bun.ok);
  assert.equal(bun.T.length / 9 + bun.scoase, 16);
});

test('3MF: arhiva dă cititorului și celelalte părți de model, după cale (fără „/” în față, litere mici)', async () => {
  const z = scrieZip([{ nume: '3D/3dmodel.model', octeti: enc('M') }, { nume: '3D/Objects/Object_1.model', octeti: enc('P') }, { nume: 'Metadata/x.png', octeti: enc('I') }]);
  assert.ok(z.ok);
  const p = await parteModel3mf(z.octeti);
  assert.ok(p.ok);
  assert.deepEqual(Object.keys(p.parti), ['3d/objects/object_1.model']);
  assert.equal(new TextDecoder().decode(p.parti['3d/objects/object_1.model']), 'P');
});

test('formatul se alege după antet, apoi după nume', () => {
  const zip = new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0, 0]);
  assert.equal(formatModel('piesa.stl', zip), '3mf');
  assert.equal(formatModel('piesa.obj', enc('solid x\nendsolid x\n')), 'stl');
  const binar = new Uint8Array(84 + 50);
  new DataView(binar.buffer).setUint32(80, 1, true);
  assert.equal(formatModel('piesa.obj', binar), 'stl');
  assert.equal(formatModel('piesa.obj', enc('v 0 0 0\n')), 'obj');
  assert.equal(formatModel('piesa.3mf', enc('v 0 0 0\n')), '3mf');
  assert.equal(formatModel('piesa', enc('v 0 0 0\n')), null);
  assert.equal(formatModel('piesa.cvd', zip), 'cvd');
});

test('„prea-mare” fără numărul triunghiurilor are textul lui, fără „0 triunghiuri”', () => {
  assert.equal(cheieRefuzCitire('stl', 'prea-mare', 9), 'import.model.refuz.prea-mare');
  assert.equal(cheieRefuzCitire('stl', 'prea-mare'), 'import.model.refuz.prea-mare-fisier');
  assert.equal(cheieRefuzCitire('3mf', 'prea-mare'), 'import.model.refuz.prea-mare-fisier');
});

/*
 * Felia 20.1↑e-3 (recenzia lui 20.1↑e-2): un p:path spre chiar partea principală ia obiectul de acolo; numerele vârfurilor
 * sunt doar zecimale (fără 0x, 0b, 0o).
 */
test('3MF cu extensia de producție: un p:path spre chiar partea principală ia obiectul din ea', () => {
  const princ = enc(new TextDecoder().decode(principal('<component p:path="/3D/3dmodel.model" objectid="1"/>'))
    .replace('<resources>', `<resources>${TRI}`));
  const r = citeste3mf(princ, {}, {}, '3d/3dmodel.model');
  assert.ok(r.ok, 'partea principală e și ea o parte a arhivei');
  assert.deepEqual([...r.T], [0, 0, 0, 1, 0, 0, 0, 1, 0]);
  // Cu litere mari și fără „/” în față, aceeași parte.
  const alta = enc(new TextDecoder().decode(principal('<component p:path="3D/3DModel.model" objectid="1"/>')).replace('<resources>', `<resources>${TRI}`));
  assert.ok(citeste3mf(alta, {}, {}, '3d/3dmodel.model').ok);
  // Calea principală dată cu litere mari și cu „/” în față e aceeași parte.
  assert.ok(citeste3mf(princ, {}, {}, '/3D/3dModel.model').ok);
  // Un ciclu prin calea părții principale e tot un ciclu.
  const ciclu = enc(new TextDecoder().decode(principal('<component p:path="/3D/3dmodel.model" objectid="2"/>')));
  const c = citeste3mf(ciclu, {}, {}, '3d/3dmodel.model');
  assert.ok(!c.ok && c.motiv === 'format');
});

test('3MF: arhiva spune calea părții principale, iar drumul aplicației și workerul o folosesc', async () => {
  const z0 = scrieZip([{ nume: '3D/3dmodel.model', octeti: enc('M') }]);
  assert.ok(z0.ok);
  const p = await parteModel3mf(z0.octeti);
  assert.ok(p.ok);
  assert.equal(p.cale, '3d/3dmodel.model');
  // Un p:path spre partea principală, într-o arhivă adevărată: citit pe drumul aplicației și în worker.
  const princ = new TextDecoder().decode(principal('<component p:path="/3D/3dmodel.model" objectid="1"/>')).replace('<resources>', `<resources>${TRI}`);
  const z = scrieZip([{ nume: '3D/3dmodel.model', octeti: enc(princ) }]);
  assert.ok(z.ok);
  const r = await citesteFisierModel('3mf', z.octeti);
  assert.ok(r.ok, 'drumul aplicației');
  const c = await cerereCitire('x.3mf', z.octeti);
  assert.ok(!('refuz' in c));
  const w = await raspundeModel(c);
  assert.ok(w.raspuns.tip === 'citeste' && w.raspuns.ok, 'workerul');
});

test('OBJ și 3MF: un număr al unui vârf e zecimal (0x10, 0b11, 0o7 refuză fișierul)', () => {
  for (const x of ['0x10', '0b11', '0o7', '0X1', '1e999', '-1e999']) {
    const o = citesteObj(enc(`v 0 0 0\nv 1 0 0\nv 0 1 ${x}\nf 1 2 3\n`));
    assert.ok(!o.ok && o.motiv === 'format', `OBJ ${x}`);
    const t = citeste3mf(model('millimeter', TRI.replace('x="1"', `x="${x}"`), '<item objectid="1"/>'));
    assert.ok(!t.ok && t.motiv === 'format', `3MF ${x}`);
  }
  // Zecimalele obișnuite trec: semn, punct, exponent.
  for (const x of ['-1', '+1', '1.', '.5', '1e2', '1E-2', ' 1 ']) {
    assert.ok(citeste3mf(model('millimeter', TRI.replace('x="1"', `x="${x}"`), '<item objectid="1"/>')).ok, `3MF ${x}`);
    assert.ok(citesteObj(enc(`v 0 0 0\nv 1 0 0\nv 0 1 ${x.trim()}\nf 1 2 3\n`)).ok, `OBJ ${x}`);
  }
});

test('textul refuzului 3MF pomenește și o parte în altă unitate (cititorul o refuză așa)', () => {
  assert.match(roImport['import.model.refuz.format-3mf'], /altă unitate/);
  assert.match(enImport['import.model.refuz.format-3mf'], /different unit/);
});
