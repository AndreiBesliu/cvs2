import { test } from 'node:test';
import assert from 'node:assert/strict';
import { citesteVrml } from '../../src/model3d/vrml.ts';
import { cheieRefuzCitire } from '../../src/app/citireModel.ts';
import { roImport } from '../../src/i18n/import.ro.ts';
import { enImport } from '../../src/i18n/import.en.ts';

/**
 * Plafonul lucrului la un VRML cu `DEF` / `USE` (felia 3.By, ADR 0158): un nod refolosit de multe ori se plimbă de fiecare
 * dată. Fără plafon, „miliardul de râsete” (noduri fără fețe, deci plafonul triunghiurilor nu-l prinde) ține importul la
 * nesfârșit. Lucrul numărat: fiecare nod vizitat, fiecare intrare din `coordIndex` citită și fiecare nod dintr-o listă
 * parcursă; plafonul e de 8 × triunghiurile maxime, adică 40 000 000.
 */
const ANTET = '#VRML V2.0 utf8\n';
const text = (s: string): Uint8Array => new TextEncoder().encode(ANTET + s);
const TETRA_IX = '0 2 1 -1 0 1 3 -1 0 3 2 -1 1 2 3 ';
const COORD = 'coord Coordinate { point [ 0 0 0, 4 0 0, 0 3 0, 0 0 2 ] }';

/** `niveluri` grupuri, fiecare cu 10 `USE` ale celui dinainte: 10^niveluri vizite ale frunzei. */
function rasete(frunza: string, niveluri: number): Uint8Array {
  let s = `DEF L0 Group { children [ ${frunza} ] }\n`;
  for (let k = 1; k <= niveluri; k++) s += `DEF L${k} Group { children [ ${`USE L${k - 1} `.repeat(10)}] }\n`;
  return text(s);
}

test('VRML: un „miliard de râsete” fără fețe e refuzat devreme, cu motivul lui', () => {
  const o = rasete('Shape { geometry Box { } }', 8);
  assert.ok(o.length < 3000);
  const t = performance.now();
  assert.deepEqual(citesteVrml(o), { ok: false, motiv: 'prea-repetat' });
  assert.ok(performance.now() - t < 20_000);
});

test('VRML: un coordIndex uriaș fără fețe, refolosit, e refuzat (lucrul nu se numără doar în noduri)', () => {
  const o = rasete(`Shape { geometry IndexedFaceSet { ${COORD} coordIndex [ ${'-1 '.repeat(100_000)}] } }`, 4);
  assert.deepEqual(citesteVrml(o), { ok: false, motiv: 'prea-repetat' });
});

/** O listă de `LOD` cu mii de niveluri, refolosită: doar primul nivel se ia, dar lista se parcurge de fiecare dată. */
test('VRML: listele de noduri parcurse se numără (un LOD cu mii de niveluri, refolosit)', () => {
  const lod = `LOD { level [ ${'Group { } '.repeat(10_000)}] }`;
  assert.deepEqual(citesteVrml(rasete(lod, 5)), { ok: false, motiv: 'prea-repetat' });
});

/**
 * Pe hârtie: `DEF S Shape` (un tetraedru, cu `coordIndex` de `n` intrări) la rădăcină, apoi un grup cu `k` `USE S`. Lucrul:
 * 1 + n (prima formă) + 1 (grupul) + k (lista lui) + k·(1 + n) (formele refolosite) = (n + 2)·(k + 1).
 */
function hartie(n: number, k: number): Uint8Array {
  const ix = TETRA_IX + '-1 '.repeat(n - TETRA_IX.trim().split(' ').length);
  return text(`DEF S Shape { geometry IndexedFaceSet { ${COORD} coordIndex [ ${ix}] } }\nGroup { children [ ${'USE S '.repeat(k)}] }`);
}

test('VRML: chiar sub plafon se importă, identic; un pas peste e refuzat (plafonul implicit, 40 000 000)', () => {
  const sub = citesteVrml(hartie(998, 39_999));
  assert.ok(sub.ok, JSON.stringify(sub));
  assert.equal(sub.T.length, 40_000 * 4 * 9);
  const unu = citesteVrml(hartie(998, 0));
  assert.ok(unu.ok);
  assert.deepEqual(sub.T.subarray(0, 36), unu.T);
  assert.deepEqual(sub.T.subarray(sub.T.length - 36), unu.T);
  assert.deepEqual(citesteVrml(hartie(998, 40_000)), { ok: false, motiv: 'prea-repetat' });
});

test('VRML: plafonul dat se ține la unitate; implicit e 8 × triunghiurile maxime', () => {
  const o = hartie(20, 3); // 22 · 4 = 88
  assert.ok(citesteVrml(o, { lucruMaxim: 88 }).ok);
  assert.deepEqual(citesteVrml(o, { lucruMaxim: 87 }), { ok: false, motiv: 'prea-repetat' });
  // 8 × 16 triunghiuri = 128 ≥ 88, deci intră; cu 8 × 10 = 80, nu (triunghiurile, 16, trec de 10 întâi: „prea-mare”).
  assert.ok(citesteVrml(o, { triunghiuriMaxime: 16 }).ok);
  const goale = hartie(20, 3);
  assert.deepEqual(citesteVrml(goale, { triunghiuriMaxime: 16, lucruMaxim: 80 }), { ok: false, motiv: 'prea-repetat' });
});

test('VRML: textul refuzului, în ambele limbi', () => {
  assert.equal(cheieRefuzCitire('vrml', 'prea-repetat'), 'import.model.refuz.prea-repetat');
  assert.match(roImport['import.model.refuz.prea-repetat'], /40 000 000/);
  assert.match(enImport['import.model.refuz.prea-repetat'], /40,000,000/);
});
