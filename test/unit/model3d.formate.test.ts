import { test } from 'node:test';
import assert from 'node:assert/strict';
import { citesteObj } from '../../src/model3d/obj.ts';
import { citeste3mf } from '../../src/model3d/trimf.ts';
import { cheieRefuzCitire, parteModel3mf } from '../../src/app/citireModel.ts';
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
  assert.equal(cheieRefuzCitire('obj', 'prea-mare'), 'import.model.refuz.prea-mare');
  assert.equal(cheieRefuzCitire('3mf', 'fara-triunghiuri'), 'import.model.refuz.fara-triunghiuri');
});
