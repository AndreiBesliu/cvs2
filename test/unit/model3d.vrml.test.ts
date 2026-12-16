import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gzipSync } from 'node:zlib';
import { citesteVrml } from '../../src/model3d/vrml.ts';
import { cheieRefuzCitire, citesteFisierModel, formatModel } from '../../src/app/citireModel.ts';
import { esteModel } from '../../src/io/formatImport.ts';
import { raspundeModel } from '../../src/jobs/calculModel.ts';
import { roImport } from '../../src/i18n/import.ro.ts';
import { enImport } from '../../src/i18n/import.en.ts';

/**
 * Cititorul VRML 2.0 (ADR 0350 §5, felia 20.1↑i-2), pe fișiere scrise aici, cu valorile pe hârtie: transformările (scara,
 * rotirea, translația, centrul, orientarea scării), poligoanele împărțite în evantai, `DEF` / `USE`, `Switch`, `LOD`,
 * geometriile sărite, numărate; refuzurile cu motiv. Corpusul, cu al doilea cititor, e în `model3d.corpus.test.ts`.
 */
const ANTET = '#VRML V2.0 utf8\n';
const TETRA = 'geometry IndexedFaceSet { coord Coordinate { point [ 0 0 0, 4 0 0, 0 3 0, 0 0 2 ] } '
  + 'coordIndex [ 0 2 1 -1, 0 1 3 -1, 0 3 2 -1, 1 2 3 ] }';
const text = (s: string): Uint8Array => new TextEncoder().encode(ANTET + s);

/** Vârfurile triunghiurilor, rotunjite la 1e-4 (cos π/2 nu e chiar 0). */
function varfuri(r: ReturnType<typeof citesteVrml>): number[][] {
  assert.ok(r.ok, JSON.stringify(r));
  const v: number[][] = [];
  for (let k = 0; k < r.T.length; k += 3) v.push([r.T[k]!, r.T[k + 1]!, r.T[k + 2]!].map((x) => Math.round(x * 1e4) / 1e4 + 0));
  return v;
}

test('VRML: scara, rotirea și translația unui Transform, pe hârtie; ultimul poligon fără −1 la capăt', () => {
  const r = citesteVrml(text(`Transform { translation 10 20 30 rotation 0 0 1 1.5707963267948966 scale 2 2 2
    children [ Shape { appearance Appearance { material Material { diffuseColor 1 0 0 } } ${TETRA} } ] }`));
  assert.ok(r.ok);
  assert.equal(r.fel, 'vrml');
  assert.equal(r.T.length, 4 * 9);
  // (x, y, z) → 2·(−y, x, z) + (10, 20, 30): (0,0,0) → (10,20,30); (4,0,0) → (10,28,30); (0,3,0) → (4,20,30); (0,0,2) → (10,20,34).
  assert.deepEqual(varfuri(r).slice(0, 3), [[10, 20, 30], [4, 20, 30], [10, 28, 30]]);
  assert.deepEqual(varfuri(r).slice(9, 12), [[10, 28, 30], [4, 20, 30], [10, 20, 34]]);
});

test('VRML: centrul rotirii și orientarea scării', () => {
  // Rotirea cu π în jurul lui (1, 0, 0) pe z: (0,0,0) → (2,0,0), (4,0,0) → (−2,0,0).
  const c = varfuri(citesteVrml(text(`Transform { center 1 0 0 rotation 0 0 1 3.141592653589793 children Shape { ${TETRA} } }`)));
  assert.deepEqual(c[0], [2, 0, 0]);
  assert.deepEqual(c[2], [-2, 0, 0]);
  // Scara (2, 1, 1) în axele rotite cu π/2: lungește y de două ori, x rămâne.
  const s = varfuri(citesteVrml(text(`Transform { scale 2 1 1 scaleOrientation 0 0 1 1.5707963267948966 children Shape { ${TETRA} } }`)));
  assert.deepEqual(s[1], [0, 6, 0]);
  assert.deepEqual(s[2], [4, 0, 0]);
});

test('VRML: DEF / USE, Switch, LOD, un poligon cu cinci vârfuri; cutia și Inline sărite, numărate; Script, ROUTE, texte și comentarii ignorate', () => {
  const r = citesteVrml(text(`# un comentariu, cu [ { în el
    WorldInfo { title "o scenă, cu \\"ghilimele\\" și # în text" info [ "a", "b" ] }
    Viewpoint { position 0 0 10 description "sus" }
    DEF A Transform { children [ DEF S Shape { ${TETRA} } ] }
    Transform { translation 100 0 0 children USE S }
    Switch { whichChoice 1 choice [ Shape { ${TETRA} }, Group { children [ Shape { geometry IndexedFaceSet {
      coord Coordinate { point [ 0 0 0, 2 0 0, 3 1 0, 1 2 0, -1 1 0 ] } coordIndex [ 0, 1, 2, 3, 4, -1 ] } } ] } ] }
    LOD { range [ 10 ] level [ Shape { ${TETRA} } Shape { ${TETRA} } ] }
    Shape { geometry Box { size 1 1 1 } }
    Inline { url "alt.wrl" }
    DEF T TimeSensor { loop TRUE }
    DEF SC Script { field SFFloat x 0.5 eventIn SFTime t eventOut SFBool b url "javascript: function t() {}" }
    ROUTE T.time TO SC.t`));
  assert.ok(r.ok, JSON.stringify(r));
  // 4 (A) + 4 (USE S) + 3 (pentagonul, în evantai) + 4 (primul nivel al LOD-ului) = 15.
  assert.equal(r.T.length, 15 * 9);
  assert.equal(r.sarite, 2);
  assert.deepEqual(varfuri(r)[12], [100, 0, 0]);
  assert.deepEqual(varfuri(r).slice(24, 33), [[0, 0, 0], [2, 0, 0], [3, 1, 0], [0, 0, 0], [3, 1, 0], [1, 2, 0], [0, 0, 0], [1, 2, 0], [-1, 1, 0]]);
});

test('VRML: un triunghi fără arie se scoate; un fișier fără fețe, „fara-triunghiuri”', () => {
  const r = citesteVrml(text(`Shape { geometry IndexedFaceSet { coord Coordinate { point [ 0 0 0, 1 0 0, 0 1 0, 2 0 0 ] }
    coordIndex [ 0 1 2 -1 0 1 3 -1 ] } }`));
  assert.ok(r.ok);
  assert.equal(r.T.length, 9);
  assert.equal(r.scoase, 1);
  assert.deepEqual(citesteVrml(text('Shape { geometry Box { } }')), { ok: false, motiv: 'fara-triunghiuri' });
  assert.deepEqual(citesteVrml(text('')), { ok: false, motiv: 'fara-triunghiuri' });
});

test('VRML: refuzuri, fiecare „format” — VRML 1.0, fără antet, o acoladă neînchisă, un USE nedefinit, un indice prea mare, puncte nu câte trei, PROTO, un text neînchis', () => {
  const cazuri = [
    new TextEncoder().encode(`#VRML V1.0 ascii\nSeparator { }`),
    new TextEncoder().encode(`Shape { ${TETRA} }`),
    text(`Shape { ${TETRA}`),
    text('Transform { children USE NIMIC }'),
    text('Shape { geometry IndexedFaceSet { coord Coordinate { point [ 0 0 0, 1 0 0, 0 1 0 ] } coordIndex [ 0 1 3 -1 ] } }'),
    text('Shape { geometry IndexedFaceSet { coord Coordinate { point [ 0 0 0, 1 0 0, 0 1 ] } coordIndex [ 0 1 2 -1 ] } }'),
    text('PROTO P [ ] { Group { } } P { }'),
    text('WorldInfo { title "neînchis }'),
    text(`Transform { children [ Shape { ${TETRA} } }`),
  ];
  for (const [k, o] of cazuri.entries()) assert.deepEqual(citesteVrml(o), { ok: false, motiv: 'format' }, `cazul ${k}`);
});

test('VRML: plafoanele (triunghiurile, octeții) și adâncimea', () => {
  const o = text(`Shape { ${TETRA} }`);
  assert.deepEqual(citesteVrml(o, { triunghiuriMaxime: 3 }), { ok: false, motiv: 'prea-mare' });
  assert.ok(citesteVrml(o, { triunghiuriMaxime: 4 }).ok);
  assert.deepEqual(citesteVrml(o, { octetiMaximi: o.length - 1 }), { ok: false, motiv: 'prea-mare' });
  // Adâncimea: 300 de niveluri, refuzate; 30 000 nu umplu stiva (gardă la citire, nu doar la parcurgere).
  for (const n of [300, 30_000]) {
    const adanc = 'Group { children '.repeat(n) + `Shape { ${TETRA} }` + ' }'.repeat(n);
    assert.deepEqual(citesteVrml(text(adanc)), { ok: false, motiv: 'format' }, `${n} de niveluri`);
  }
});

test('VRML pe drumul aplicației: după nume și după antet, comprimat cu gzip, prin worker, cu textul refuzului lui, în ambele limbi', async () => {
  const o = text(`Shape { ${TETRA} }`);
  assert.equal(formatModel('scena.WRL'), 'vrml');
  assert.equal(formatModel('scena.wrz'), 'vrml');
  assert.equal(formatModel('scena.vrml'), 'vrml');
  assert.equal(formatModel('fara-extensie', o), 'vrml');
  assert.equal(formatModel('scena.stl', o), 'vrml');
  assert.ok(esteModel('scena.wrl', '') && esteModel('scena.wrz', '') && esteModel('x', 'model/vrml') && esteModel('x', 'x-world/x-vrml'));
  const gz = await citesteFisierModel('vrml', gzipSync(o));
  assert.ok(gz.ok && gz.fel === 'vrml' && gz.T.length === 36);
  assert.deepEqual(await citesteFisierModel('vrml', new Uint8Array([0x1f, 0x8b, 8, 0, 1, 2, 3, 4, 5, 6])), { ok: false, motiv: 'format' });
  const { raspuns } = await raspundeModel({ tip: 'citeste', format: 'vrml', fisier: new Uint8Array(o) });
  assert.ok(raspuns.tip === 'citeste' && raspuns.ok && raspuns.fel === 'vrml' && raspuns.triunghiuri === 4);
  const cheie = cheieRefuzCitire('vrml', 'format');
  assert.equal(cheie, 'import.model.refuz.format-vrml');
  assert.match(roImport[cheie], /VRML 2\.0/);
  assert.match(enImport[cheie], /VRML 2\.0/);
  assert.equal(roImport['import.model.fel.vrml'], 'VRML');
});
