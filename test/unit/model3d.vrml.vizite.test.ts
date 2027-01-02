import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { BUGET_MAXIM, citesteVrml } from '../../src/model3d/vrml.ts';
import { CUVANT_MAXIM } from '../../src/model3d/retea.ts';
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

/** Un `Transform` cu toate câmpurile: o vizită a lui face matricele (felia 3.By-2: cântărește cât 64 de noduri). */
const TR = 'Transform { rotation 1 1 1 0.7 scaleOrientation 1 2 3 0.4 scale 2 3 4 center 1 1 1 translation 5 5 5';

/**
 * Cele mai rele fișiere măsurate de recenzie (66 s, 28 s și 13,6 s pe 3.By). Pragul e de 15 ori timpul unei încărcări cinstite
 * citite în aceeași probă (20 000 de piese cu `USE`, sub 1 s), pe timp de procesor: scalează cu mașina, nu cu încărcarea ei.
 */
let cinstit = 0;
const cpu = (f: () => void): number => { const a = process.cpuUsage(); f(); const b = process.cpuUsage(a); return (b.user + b.system) / 1000; };
function pragMs(): number {
  if (cinstit === 0) {
    const forma = `DEF S Shape { geometry IndexedFaceSet { ${COORD} coordIndex [ ${TETRA_IX}] } }`;
    const o = text(`${forma}\n${Array.from({ length: 20_000 }, (_, k) => `Transform { translation ${k * 10} 0 0 children USE S }`).join('\n')}`);
    cinstit = Math.max(200, cpu(() => assert.ok(citesteVrml(o).ok)));
  }
  // Și o margine absolută: pe cel mai rău fișier măsurat, codul de dinainte ținea 13,6 s.
  return Math.min(15 * cinstit, 12_000);
}

function lant(): Uint8Array {
  let s = 'DEF L0 Group { }\n';
  for (let k = 1; k <= 8; k++) s += `DEF C${k} ${`${TR} children `.repeat(20)}USE L${k - 1}${' }'.repeat(20)}\nDEF L${k} Group { children [ ${`USE C${k} `.repeat(10)}] }\n`;
  return text(s);
}

for (const [nume, fisier] of [
  ['lanțul de 20 de Transform, cu `children USE` ca nod singur', lant],
  ['10 frunze Transform', () => rasete(`${TR} } `.repeat(10), 9)],
  ['frunze Transform', () => rasete(`${TR} }`, 9)],
] as const) {
  test(`VRML: ${nume} e refuzat într-un timp de ordinul unei încărcări cinstite`, () => {
    const prag = pragMs(), o = fisier();
    const ms = cpu(() => assert.deepEqual(citesteVrml(o), { ok: false, motiv: 'prea-repetat' }));
    assert.ok(ms < prag, `${Math.round(ms)} ms CPU, pragul ${Math.round(prag)}`);
  });
}

test('VRML: un fișier cinstit cu multe piese mici (20 000 de Transform cu `USE`) trece, identic cu piesa singură mutată', () => {
  const forma = `DEF S Shape { geometry IndexedFaceSet { ${COORD} coordIndex [ ${TETRA_IX}] } }`;
  const piese = Array.from({ length: 20_000 }, (_, k) => `Transform { translation ${k * 10} 0 0 children USE S }`).join('\n');
  const r = citesteVrml(text(`${forma}\n${piese}`));
  assert.ok(r.ok, JSON.stringify(r));
  assert.equal(r.T.length, 20_001 * 36);
  const u = citesteVrml(text(forma));
  assert.ok(u.ok);
  for (const k of [0, 19_999]) {
    const mutat = u.T.map((v, i) => (i % 3 === 0 ? v + k * 10 : v));
    assert.deepEqual(r.T.subarray((k + 1) * 36, (k + 2) * 36), mutat);
  }
});

test('VRML: un Transform cântărește 1 la prima vizită și 64 de la a doua; un `children` cu un singur nod 1', () => {
  // Fără fețe (doar -1), ca vizita a doua să se plătească întreagă.
  const o = text(`DEF T Transform { children Shape { geometry IndexedFaceSet { ${COORD} coordIndex [ ${'-1 '.repeat(15)}] } } }\nGroup { children [ USE T ] }`);
  // Shape: 1 (vizita) + 1 (`geometry`) + 1 (`coord`) + 15 (`coordIndex`) = 18. T: 1 + 1 (`children`) + 18 = 20. Grupul: 1 + 1
  // (lista). `USE T`: 64 + 1 + 18 = 83.
  assert.deepEqual(citesteVrml(o, { lucruMaxim: 105 }), { ok: false, motiv: 'fara-triunghiuri' });
  assert.deepEqual(citesteVrml(o, { lucruMaxim: 104 }), { ok: false, motiv: 'prea-repetat' });
});

test('VRML: fiecare triunghi dat scade 32 din suprataxa vizitelor repetate (lucrul adevărat se vede în triunghiuri)', () => {
  const o = text(`DEF T Transform { children Shape { geometry IndexedFaceSet { ${COORD} coordIndex [ 0 1 2 -1 ] } } }\nGroup { children [ USE T ] }`);
  // T: 1 + 1 + (1 + 1 + 1 + 4) = 9, un triunghi. Grupul: 1 + 1. `USE T`: 1 + 63 de suprataxă − 32 (triunghiul) = 32, apoi 1 + 7.
  // Lucrul: 9 + 2 + 1 + 1 + 7 = 20, plus 31 de suprataxă rămasă: 51.
  assert.ok(citesteVrml(o, { lucruMaxim: 51 }).ok);
  assert.deepEqual(citesteVrml(o, { lucruMaxim: 50 }), { ok: false, motiv: 'prea-repetat' });
});

/** Recenzia lui 3.By-3: un rând de 100 de dale (`DEF R`), refolosit: 560 000 de dale în 0,3 MB, la o sutime. */
test('VRML: un grup cu Transform-uri înăuntru, refolosit cinstit (rânduri de dale), trece', () => {
  const dala = (k: number): string => `Transform { translation ${k * 10} 0 0 children Shape { geometry IndexedFaceSet { coord Coordinate { point [ 0 0 0, 1 0 0, 1 1 0, 0 1 0 ] } coordIndex [ 0 1 2 3 -1 ] } } }`;
  const rand = `DEF R Group { children [ ${Array.from({ length: 100 }, (_, k) => dala(k)).join('\n')} ] }`;
  const rest = Array.from({ length: 55 }, (_, j) => `Transform { translation 0 ${(j + 1) * 10} 0 children USE R }`).join('\n');
  const r = citesteVrml(text(`${rand}\n${rest}`), { lucruMaxim: 400_000 });
  assert.ok(r.ok, JSON.stringify(r));
  assert.equal(r.T.length, 5600 * 2 * 9);
  // Toate dalele, rând cu rând, în ordine: un factor ținut pentru alt nod ar muta o dală (recenzia lui 3.By-5).
  const asteptat: number[] = [];
  for (let j = 0; j < 56; j++) for (let k = 0; k < 100; k++) {
    const x = k * 10, y = j * 10;
    asteptat.push(x, y, 0, x + 1, y, 0, x + 1, y + 1, 0, x, y, 0, x + 1, y + 1, 0, x, y + 1, 0);
  }
  assert.deepEqual(r.T, Float32Array.from(asteptat));
});

/** Fără fețe destule, o piesă refolosită plătește în continuare: un triunghi pe patru `Transform`. */
test('VRML: refolosirea cu prea puține fețe față de Transform-uri rămâne refuzată', () => {
  const t = 'Transform { rotation 1 1 1 0.7 scale 2 3 4 }';
  const o = rasete(`Shape { geometry IndexedFaceSet { ${COORD} coordIndex [ 0 1 2 -1 ] } } ${`${t} `.repeat(9)}`, 5);
  assert.deepEqual(citesteVrml(o), { ok: false, motiv: 'prea-repetat' });
});

/**
 * Recenzia lui 3.By-4: triunghiurile degenerate (un singur punct, `coordIndex [0 0 … -1]`) cumpărau credit, deci un fișier de
 * câteva zeci de kB făcea milioane de vizite repetate. La o sutime: 50 de folosiri ale unei forme cu 1 000 de triunghiuri
 * degenerate (plătite în lucrul de bază), apoi 20 000 de `USE` ale unui `Transform`: 1 260 000 de suprataxă.
 */
const cuFoita = (puncte: string, evantai: string): Uint8Array => text(
  `Switch { choice [ DEF F Shape { geometry IndexedFaceSet { coord Coordinate { point [ ${puncte} ] } coordIndex [ ${evantai} -1 ] } } ] }\n` +
  `Group { children [ ${'USE F '.repeat(50)}] }\nGroup { children [ DEF T Transform { rotation 1 1 1 0.7 } ${'USE T '.repeat(20_000)}] }`);

test('VRML: triunghiurile degenerate nu cumpără credit pentru vizite repetate', () => {
  const degenerate = cuFoita('0 0 0', '0 '.repeat(1002));
  assert.deepEqual(citesteVrml(degenerate, { lucruMaxim: 400_000 }), { ok: false, motiv: 'prea-repetat' });
  // Aceleași numărători cu triunghiuri adevărate (un evantai peste un cerc): creditul lor ajunge.
  const cerc = Array.from({ length: 1002 }, (_, k) => `${Math.cos(k / 200)} ${Math.sin(k / 200)} 0`).join(' ');
  const r = citesteVrml(cuFoita(cerc, Array.from({ length: 1002 }, (_, k) => k).join(' ')), { lucruMaxim: 400_000 });
  assert.ok(r.ok, JSON.stringify(r));
  assert.equal(r.T.length, 50 * 1000 * 9);
});

/** Matricele unui `Transform` refolosit, ținute pe nod: aceeași ieșire, la bit, ca scrise de fiecare dată. */
test('VRML: un Transform refolosit dă, la bit, aceleași triunghiuri ca unul scris din nou', () => {
  const forma = `Shape { geometry IndexedFaceSet { ${COORD} coordIndex [ ${TETRA_IX}] } }`;
  const T = (ch: string): string => `Transform { rotation 1 2 3 0.7 scaleOrientation 3 1 2 1.1 scale 2 3 0.5 center 1 -2 3 translation 5 7 9 children ${ch} }`;
  const cu = citesteVrml(text(`Switch { choice [ DEF X ${T(`[ ${forma} ]`)} ] }\n${T('[ USE X USE X USE X ]')}`));
  const fara = citesteVrml(text(T(`[ ${T(`[ ${forma} ]`)} ${T(`[ ${forma} ]`)} ${T(`[ ${forma} ]`)} ]`)));
  assert.ok(cu.ok && fara.ok);
  assert.equal(cu.T.length, 3 * 36);
  assert.deepEqual(new Uint8Array(cu.T.buffer), new Uint8Array(fara.T.buffer));
});

/** Recenzia lui 3.By-4: `String.fromCharCode.apply` cu 65 536 de argumente dă `RangeError` pe stiva unui worker (~500 kB). */
test('VRML: cel mai lung cuvânt, adânc în arbore, trece și pe o stivă de 500 kB', () => {
  const cod = `
    const { citesteVrml } = await import(${JSON.stringify(new URL('../../src/model3d/vrml.ts', import.meta.url).href)});
    const s = '#VRML V2.0 utf8\\n' + 'Group { children [ '.repeat(199) + 'DEF ' + 'n'.repeat(4096) + ' Group { }' + ' ] }'.repeat(199);
    process.stdout.write(JSON.stringify(citesteVrml(new TextEncoder().encode(s))));
  `;
  const r = spawnSync(process.execPath, ['--stack-size=500', '--input-type=module', '-e', cod], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout, JSON.stringify({ ok: false, motiv: 'fara-triunghiuri' }));
});

/**
 * Peste 16 383 de caractere, V8 dă șirurilor un hash făcut doar din lungime, deci un `Map` cu nume de aceeași lungime devine o
 * listă (recenzia lui 3.By-5: 4 700 de nume de 65 536 de caractere, 143 s).
 */
test('VRML: un cuvânt are cel mult 4 096 de caractere (sub pragul hash-ului V8)', () => {
  const cu = (n: number): Uint8Array => text(`DEF ${'n'.repeat(n)} Group { }`);
  assert.deepEqual(citesteVrml(cu(4096)), { ok: false, motiv: 'fara-triunghiuri' });
  assert.deepEqual(citesteVrml(cu(4097)), { ok: false, motiv: 'format' });
  assert.deepEqual(citesteVrml(text(`Group { ${'a'.repeat(4097)} 1 }`)), { ok: false, motiv: 'format' });
});

/** Paza e constanta (sub 16 384); proba de timp trece și pe codul vechi cu nume scurte, ține doar liniaritatea. */
test('VRML: cu cele mai lungi nume primite, timpul rămâne liniar în numărul lor', () => {
  assert.ok(CUVANT_MAXIM < 16_384);
  const ca = (k: number): string => 'n'.repeat(4090) + String(k).padStart(6, '0');
  const fisier = (n: number): Uint8Array => text(Array.from({ length: n }, (_, k) => `DEF ${ca(k)} Group { ${ca(k)} 0 }`).join('\n'));
  const timp = (n: number): number => {
    const o = fisier(n), a = process.cpuUsage();
    assert.deepEqual(citesteVrml(o), { ok: false, motiv: 'fara-triunghiuri' });
    const b = process.cpuUsage(a);
    return b.user + b.system;
  };
  timp(1000);
  // Liniar: de 4 ori mai mult; cu nume într-o listă (pătratic) ar fi de ~16 ori.
  assert.ok(timp(4000) < 10 * timp(1000));
});

/** O listă de numere nu are voie să crească fără capăt (60 de milioane luau 1,57 GB; 134 de milioane aruncau `RangeError`). */
test('VRML: nodurile, câmpurile citite și elementele lor au un buget comun', () => {
  const cu = text('DEF G Group { translation [ 1 2 3 ] center 4 5 children [ Group { } ] }\nGroup { children [ USE G USE G ] }');
  // 3 noduri × 16; 4 câmpuri (translation, center, children, children) × 32; 8 elemente × 3; un `DEF G`: 8 + ⌈1 / 4⌉ = 9.
  assert.deepEqual(citesteVrml(cu, { bugetMaxim: 209 }), { ok: false, motiv: 'fara-triunghiuri' });
  assert.deepEqual(citesteVrml(cu, { bugetMaxim: 208 }), { ok: false, motiv: 'prea-complex' });
  assert.equal(BUGET_MAXIM, 300_000_000);
  assert.deepEqual(citesteVrml(text('Group { children [ Group { } USE G ] }')), { ok: false, motiv: 'format' });
});

/** Recenzia lui 3.By-6: câmpurile necitite (normale, UV, culori, Script …) nu se țin, deci nici nu se numără. */
test('VRML: câmpurile necitite nu se țin și nu se numără; un `DEF` dintr-unul rămâne', () => {
  const o = text('Group { a [ 1 2 3 ] b 4 5 c "x" normal [ 0 0 1 ] }');
  // Un singur nod: 4.
  assert.deepEqual(citesteVrml(o, { bugetMaxim: 16, campuriMaxime: 0 }), { ok: false, motiv: 'fara-triunghiuri' });
  assert.deepEqual(citesteVrml(text('Script { field MFFloat f [ 1 2 3 ] exposedField SFFloat e 4 }'), { bugetMaxim: 16 }), { ok: false, motiv: 'fara-triunghiuri' });
  const cuDef = text(`Group { proxy DEF S Shape { geometry IndexedFaceSet { ${COORD} coordIndex [ ${TETRA_IX}] } } proxy2 [ DEF L Group { children USE S } ] }\nGroup { children [ USE L ] }`);
  const r = citesteVrml(cuDef);
  assert.ok(r.ok, JSON.stringify(r));
  assert.equal(r.T.length, 36);
});

/** Matricele cu intrări sub 1e-300 le au 0: cu denormale, fiecare înmulțire costa de zeci de ori mai mult. */
test('VRML: intrările matricelor sub 1e-300 sunt 0, în factori și în produse; 1e-299 rămâne', () => {
  const forma = `Shape { geometry IndexedFaceSet { ${COORD} coordIndex [ ${TETRA_IX}] } }`;
  const cu = (a: string, b: string, c = '1'): Uint8Array => text(`Transform { scale ${c} ${c} ${c} children [ Transform { scale ${a} ${a} ${a} children [ Transform { scale ${b} ${b} ${b} children [ ${forma} ] } ] } ] }`);
  assert.deepEqual(citesteVrml(cu('1e-310', '1', '1e300')), { ok: false, motiv: 'fara-triunghiuri' }, 'un factor');
  assert.deepEqual(citesteVrml(cu('1e-160', '1e300', '1e-160')), { ok: false, motiv: 'fara-triunghiuri' }, 'un produs');
  const r = citesteVrml(cu('1e-299', '1', '1e299'));
  assert.ok(r.ok, JSON.stringify(r));
  assert.equal(r.T.length, 36);
});

test('VRML: numele din `DEF` intră în buget, după lungime', () => {
  const o = (n: number): Uint8Array => text(`DEF ${'n'.repeat(n)} G { }`);
  // Un nod (16) și numele: 8 + ⌈n / 4⌉.
  for (const [n, unitati] of [[1, 9], [4, 9], [5, 10], [4096, 1032]] as const) {
    assert.deepEqual(citesteVrml(o(n), { bugetMaxim: 16 + unitati }), { ok: false, motiv: 'fara-triunghiuri' }, `${n}`);
    assert.deepEqual(citesteVrml(o(n), { bugetMaxim: 15 + unitati }), { ok: false, motiv: 'prea-complex' }, `${n}`);
  }
});

/**
 * Recenzia lui 3.By-7: 600 000 de piese cinstite, refuzate de bugetul de 50 de milioane. La o sutime (6 250 de piese, fiecare cu
 * aspectul și cu 6 puncte), cu bugetul scalat: pe piesă, 6 noduri × 16 + 6 câmpuri × 32 + 54 de elemente × 3 = 450.
 */
test('VRML: 625 000 de piese cinstite cu aspect încap în buget (la o sutime)', () => {
  const piesa = (k: number): string => `Transform { translation ${k * 3} 0 0 children Shape { appearance Appearance { material Material { diffuseColor 1 0 0 } } geometry IndexedFaceSet { coord Coordinate { point [ 1 0 0, -1 0 0, 0 1 0, 0 -1 0, 0 0 1, 0 0 -1 ] } coordIndex [ 0 2 4 -1 2 1 4 -1 1 3 4 -1 3 0 4 -1 2 0 5 -1 1 2 5 -1 3 1 5 -1 0 3 5 -1 ] } } }`;
  const o = text(Array.from({ length: 6250 }, (_, k) => piesa(k)).join('\n'));
  const r = citesteVrml(o, { bugetMaxim: 2_812_500 });
  assert.ok(r.ok, JSON.stringify(r));
  assert.equal(r.T.length, 6250 * 8 * 9);
  assert.ok(6250 * 450 * 100 <= BUGET_MAXIM);
});

/** Coordonate care ies din Float32 (Inf): triunghiurile lor nu cumpără credit. Pază pentru otravă; trece și pe codul de dinainte. */
test('VRML: triunghiurile cu coordonate nefinite nu cumpără credit', () => {
  const cerc = Array.from({ length: 1002 }, (_, k) => `${Math.cos(k / 200)} ${Math.sin(k / 200)} 0`).join(' ');
  const ix = Array.from({ length: 1002 }, (_, k) => k).join(' ');
  const s = `Switch { choice [ DEF F Shape { geometry IndexedFaceSet { coord Coordinate { point [ ${cerc} ] } coordIndex [ ${ix} -1 ] } } ] }\n` +
    `Transform { scale 1e39 1e39 1e39 children [ ${'USE F '.repeat(50)}] }\nGroup { children [ DEF T Transform { rotation 1 1 1 0.7 } ${'USE T '.repeat(20_000)}] }`;
  assert.deepEqual(citesteVrml(text(s), { lucruMaxim: 400_000 }), { ok: false, motiv: 'prea-repetat' });
});

/**
 * Fișierele cinstite ale recenziei (350 000 de cuburi cu `USE`, 560 000 de dale fără niciun `DEF`), la o sutime: plafonul
 * scade tot de o sută de ori (400 000). Cu ponderea plătită la fiecare `Transform`, amândouă erau refuzate.
 */
test('VRML: piese mici cinstite, cu `USE` și fără niciun `DEF`, trec (ponderea nu se plătește la prima vizită)', () => {
  const cub = `DEF C Shape { geometry IndexedFaceSet { ${COORD} coordIndex [ ${TETRA_IX}-1 ${TETRA_IX}-1 ${TETRA_IX}] } }`;
  const cuUse = text(`${cub}\n${Array.from({ length: 4000 }, (_, k) => `Transform { translation ${k * 10} 0 0 children USE C }`).join('\n')}`);
  const r = citesteVrml(cuUse, { lucruMaxim: 400_000 });
  assert.ok(r.ok, JSON.stringify(r));
  assert.equal(r.T.length, 4001 * 12 * 9);
  const dale = text(Array.from({ length: 5600 }, (_, k) => `Transform { translation ${k * 10} 0 0 children Shape { geometry IndexedFaceSet { coord Coordinate { point [ 0 0 0, 1 0 0, 1 1 0, 0 1 0 ] } coordIndex [ 0 1 2 3 -1 ] } } }`).join('\n'));
  const d = citesteVrml(dale, { lucruMaxim: 400_000 });
  assert.ok(d.ok, JSON.stringify(d));
  assert.equal(d.T.length, 5600 * 2 * 9);
  assert.deepEqual([...d.T.subarray(d.T.length - 18, d.T.length - 9)], [55_990, 0, 0, 55_991, 0, 0, 55_991, 1, 0]);
});

/** Parsarea: fiecare nod ține ~260 de octeți, deci nodurile și câmpurile au plafonul lor (recenzia lui 3.By-2). */
test('VRML: peste 4 000 000 de noduri, refuz „prea-mare”, înaintea oricărei plimbări', () => {
  const n = 4_000_001, cap = new TextEncoder().encode(ANTET), o = new Uint8Array(cap.length + 3 * n);
  o.set(cap);
  for (let k = 0; k < n; k++) o.set([0x61, 0x7b, 0x7d], cap.length + 3 * k);
  assert.deepEqual(citesteVrml(o), { ok: false, motiv: 'prea-mare' });
});

test('VRML: plafoanele nodurilor și ale câmpurilor, la unitate; un câmp repetat se numără o dată', () => {
  const o = text('Group { translation 1 center 2 translation 3 children [ Group { } Group { } ] }');
  // Trei noduri; câmpurile citite: translation, center, children.
  assert.deepEqual(citesteVrml(o, { noduriMaxime: 3, campuriMaxime: 3 }), { ok: false, motiv: 'fara-triunghiuri' });
  assert.deepEqual(citesteVrml(o, { noduriMaxime: 2 }), { ok: false, motiv: 'prea-mare' });
  assert.deepEqual(citesteVrml(o, { campuriMaxime: 2 }), { ok: false, motiv: 'prea-mare' });
});

/**
 * Pe hârtie: `DEF S Shape` (un tetraedru, cu `coordIndex` de `n` intrări) la rădăcină, apoi un grup cu `k` `USE S`. O formă
 * costă 3 + n (vizita, `geometry`, `coord`); lucrul: (3 + n) + 1 (grupul) + k (lista lui) + k·(3 + n) = (n + 4)·(k + 1).
 */
function hartie(n: number, k: number): Uint8Array {
  const ix = TETRA_IX + '-1 '.repeat(n - TETRA_IX.trim().split(' ').length);
  return text(`DEF S Shape { geometry IndexedFaceSet { ${COORD} coordIndex [ ${ix}] } }\nGroup { children [ ${'USE S '.repeat(k)}] }`);
}

test('VRML: chiar sub plafon se importă, identic; un pas peste e refuzat (plafonul implicit, 40 000 000)', () => {
  const sub = citesteVrml(hartie(996, 39_999));
  assert.ok(sub.ok, JSON.stringify(sub));
  assert.equal(sub.T.length, 40_000 * 4 * 9);
  const unu = citesteVrml(hartie(996, 0));
  assert.ok(unu.ok);
  assert.deepEqual(sub.T.subarray(0, 36), unu.T);
  assert.deepEqual(sub.T.subarray(sub.T.length - 36), unu.T);
  assert.deepEqual(citesteVrml(hartie(996, 40_000)), { ok: false, motiv: 'prea-repetat' });
});

test('VRML: plafonul dat se ține la unitate; implicit e 8 × triunghiurile maxime', () => {
  const o = hartie(20, 3); // 24 · 4 = 96
  assert.ok(citesteVrml(o, { lucruMaxim: 96 }).ok);
  assert.deepEqual(citesteVrml(o, { lucruMaxim: 95 }), { ok: false, motiv: 'prea-repetat' });
  // 8 × 16 triunghiuri = 128 ≥ 96, deci intră; cu 8 × 10 = 80, nu (triunghiurile, 16, trec de 10 întâi: „prea-mare”).
  assert.ok(citesteVrml(o, { triunghiuriMaxime: 16 }).ok);
  const goale = hartie(20, 3);
  assert.deepEqual(citesteVrml(goale, { triunghiuriMaxime: 16, lucruMaxim: 80 }), { ok: false, motiv: 'prea-repetat' });
});

test('VRML: textul refuzului, în ambele limbi', () => {
  assert.equal(cheieRefuzCitire('vrml', 'prea-repetat'), 'import.model.refuz.prea-repetat');
  assert.match(roImport['import.model.refuz.prea-repetat'], /40 000 000.*rețea foarte mare.*fără refolosiri/s);
  assert.match(enImport['import.model.refuz.prea-repetat'], /40,000,000.*very large mesh.*without the reuse/s);
  assert.match(roImport['import.model.refuz.prea-mare-fisier'], /4 000 000 de noduri.*12 000 000 de câmpuri/s);
  assert.equal(cheieRefuzCitire('vrml', 'prea-complex'), 'import.model.refuz.prea-complex');
  assert.match(roImport['import.model.refuz.prea-complex'], /bugetul.*300 000 000 de unități/s);
  assert.match(enImport['import.model.refuz.prea-complex'], /budget.*300,000,000 units/s);
  assert.match(enImport['import.model.refuz.prea-mare-fisier'], /in a VRML, 4,000,000 nodes with 12,000,000 fields/s);
});
