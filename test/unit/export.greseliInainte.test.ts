/**
 * Felia 28.9↑g-3 (al doilea audit al ferestrei exportului, din 26.12, constatarea R5): marginea dopului decupat față de frezele
 * lui și urechile față de adâncime și de foaie se judecă în fereastră, înainte de clic, cu regula lucrării; la „decupat”,
 * fereastra propune o margine care trece cu frezele propuse. Aici: regula pe hârtie (o freză Ø6 cere marginea 6; cu una de rest
 * Ø3, 3; în trepte, prima plus 0,5), apoi aceeași hotărâre ca lucrarea, pe documente, de o parte și de alta a pragului.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { incarca } from '../../src/model/incarcare.ts';
import type { Document } from '../../src/model/document.ts';
import { margineDopPreaMica, margineMinimaDopDecupat } from '../../src/model/incrustatie.ts';
import { calculeazaExport } from '../../src/ui/actiuniExportCalcul.ts';
import { margineDop, margineDopMica, margineDopPropusa, urechiGresite } from '../../src/ui/exportRand.ts';

const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const exporta = (d: Document) => calculeazaExport(d, { origine: 'stanga-jos', z0: 'sus' });

/** Un document cu un dreptunghi de 30 × 20 la (20, 20) și operația dată, pe o foaie de 200 × 150 × 18. */
function documentCu(op: unknown): Document {
  const r = incarca({
    schema: 25, rev: 0,
    piese: [{ id: 'p', radacina: { tip: 'element', id: 'a', matrice: { ...I, e: 20, f: 20 }, forma: { tip: 'dreptunghi', latime: 30, inaltime: 20, razaColt: 0 } }, operatii: [op] }],
    foi: [{ id: 'f1', stoc: { latime: 200, inaltime: 150, grosime: 18 }, instante: [{ id: 'i', piesa: 'p', x: 0, y: 0, rotire: 0 }] }],
  });
  if (!r.ok) assert.fail(r.motiv);
  return r.doc;
}

/** Buzunarul cu incrustație dreaptă, dopul decupat: freza plată Ø3 (T1), adâncimea 6 în treceri de 3. */
function buzunarDecupat(margine: number, inc: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: 'o', tip: 'buzunar', noduri: ['a'], latura: 'interior', sens: 'urcare', adancime: 6, pas: 3, pasLateral: 1.2,
    scula: { numar: 1, nume: 'freza plata', diametru: 3 }, urechi: null, rampa: null, intrari: null, colturi: null,
    incrustatie: { fel: 'drept', jocLateral: 0.1, dop: 'decupat', sprijin: 'fund', joc: 0.5, fierastrau: 2, margine, ...inc },
  };
}

/** Rândul ferestrei, doar câmpurile dopului: dopul decupat, freza Ø3, fără treaptă, fără frezele dopului. */
function randDop(p: Partial<Parameters<typeof margineDop>[0]> = {}): Parameters<typeof margineDop>[0] {
  return {
    tip: 'buzunar', incrustatieDreapta: true, dopInc: 'decupat', treaptaInc: 'fara', margineInc: '5',
    frezaDop: false, diametruSculaDop: '6', restDop: [], diametruScula: '3', rest: [], ...p,
  };
}

test('marginea cea mai mică a dopului decupat, pe hârtie: cea mai mică freză; în trepte, prima plus 0,5', () => {
  assert.equal(margineMinimaDopDecupat([6], false), 6);
  assert.equal(margineMinimaDopDecupat([6, 3], false), 3);
  assert.equal(margineMinimaDopDecupat([6, 3], true), 6.5);
  assert.equal(margineDopPreaMica(5.99, [6], false), true);
  assert.equal(margineDopPreaMica(6, [6], false), false);
  assert.equal(margineDopPreaMica(6.5, [6, 3], true), false);
  assert.equal(margineDopPreaMica(6.49, [6, 3], true), true);
});

test('fereastra citește frezele dopului ca lucrarea: ale locașului, fără bifă; ale dopului, cu ea; prima întâi', () => {
  assert.deepEqual(margineDop(randDop({ margineInc: '2' })), { margine: 2, minim: 3, freza: 3, inTrepte: false });
  assert.deepEqual(margineDop(randDop({ rest: [{ numar: '2', diametru: '2', pas: '0,8' }] })), { margine: 5, minim: 2, freza: 2, inTrepte: false });
  assert.deepEqual(margineDop(randDop({ frezaDop: true, diametruSculaDop: '6', restDop: [{ numar: '3', diametru: '4', pas: '1' }] })),
    { margine: 5, minim: 4, freza: 4, inTrepte: false });
  assert.deepEqual(margineDop(randDop({ treaptaInc: 'interior', frezaDop: true, diametruSculaDop: '6' })), { margine: 5, minim: 6.5, freza: 6, inTrepte: true });
  // Nu se aplică: dopul ridicat, un V-carve, fără incrustație; un câmp necitit îl spune verificarea lui.
  assert.equal(margineDop(randDop({ dopInc: 'ridicat' })), null);
  assert.equal(margineDop(randDop({ tip: 'vcarve' })), null);
  assert.equal(margineDop(randDop({ incrustatieDreapta: false })), null);
  assert.equal(margineDop(randDop({ margineInc: 'x' })), null);
  assert.equal(margineDop(randDop({ diametruScula: '' })), null);
  // Cu virgula zecimală: 2,99 e prea mică pentru Ø3, 3 trece.
  assert.notEqual(margineDopMica(randDop({ margineInc: '2,99' })), null);
  assert.equal(margineDopMica(randDop({ margineInc: '3' })), null);
});

test('la „decupat”, marginea propusă trece cu frezele propuse: în sus, la milimetrul întreg; una care trece rămâne', () => {
  assert.equal(margineDopPropusa(randDop({ diametruScula: '6' })), '6');
  assert.equal(margineDopPropusa(randDop({ diametruScula: '6,35' })), '7');
  assert.equal(margineDopPropusa(randDop({ treaptaInc: 'interior', diametruScula: '6' })), '7');
  assert.equal(margineDopPropusa(randDop({ diametruScula: '3' })), null);
  assert.equal(margineDopPropusa(randDop({ diametruScula: '6', margineInc: '8' })), null);
});

test('aceeași hotărâre ca lucrarea, de o parte și de alta a pragului: dopul decupat simplu (Ø3) și în trepte (Ø3, deci 3,5)', async () => {
  for (const [margine, inc, trepte] of [[2.99, {}, false], [3, {}, false], [3.49, { treapta: { adancime: 2, latime: 4 } }, true], [3.5, { treapta: { adancime: 2, latime: 4 } }, true]] as const) {
    const r = await exporta(documentCu(buzunarDecupat(margine, inc)));
    const fereastra = margineDopMica(randDop({ margineInc: String(margine), treaptaInc: trepte ? 'interior' : 'fara' }));
    const refuzMargine = !r.ok && /marginea dopului decupat/.test(r.motiv);
    assert.equal(refuzMargine, fereastra !== null, `marginea ${String(margine)}${trepte ? ' în trepte' : ''}: ${r.ok ? 'trece' : r.motiv}`);
    if (fereastra === null) assert.ok(r.ok, r.ok ? '' : r.motiv);
  }
});

/** Profilul exterior cu urechi: freza Ø6 (T1), adâncimea și urechile date. */
function profilCuUrechi(adancime: number, urechi: { numar: number; latime: number; grosime: number }): Record<string, unknown> {
  return {
    id: 'o', tip: 'profil', noduri: ['a'], latura: 'exterior', sens: 'urcare', adancime, pas: 3,
    scula: { numar: 1, nume: 'freza plata', diametru: 6 }, urechi, rampa: null, intrari: null, colturi: null,
  };
}

/** Rândul ferestrei, doar câmpurile urechilor: profilul cu urechile bifate, la distanțe egale, freza Ø6. */
function randUrechi(p: Partial<Parameters<typeof urechiGresite>[0]> = {}): Parameters<typeof urechiGresite>[0] {
  return { tip: 'profil', urechi: true, modUrechi: 'egale', adancime: '7', grosimeUreche: '2', latimeUreche: '8', diametruScula: '6', ...p };
}

test('urechile, pe hârtie: vârful (18 − 2 = 16 mm de la fața de sus), grosimea față de foaie, lungimea față de freză', () => {
  assert.deepEqual(urechiGresite(randUrechi(), 18, 0), [{ fel: 'varf', adancime: 7, varf: 16, grosime: 11 }]);
  assert.deepEqual(urechiGresite(randUrechi({ adancime: '16' }), 18, 0), [{ fel: 'varf', adancime: 16, varf: 16, grosime: 2 }]);
  assert.deepEqual(urechiGresite(randUrechi({ adancime: '16,01' }), 18, 0), []);
  assert.deepEqual(urechiGresite(randUrechi({ adancime: '18', grosimeUreche: '18' }), 18, 0), [{ fel: 'incap', grosime: 18, foaie: 18 }]);
  assert.deepEqual(urechiGresite(randUrechi({ adancime: '18', latimeUreche: '5' }), 18, 0), [{ fel: 'scurte', latime: 5, freza: 6, grosime: 2 }]);
  // Nu se aplică: fără bifă, pe un buzunar, locurile alese fără niciun loc, fără grosimea foii; un câmp necitit, al lui.
  assert.deepEqual(urechiGresite(randUrechi({ urechi: false }), 18, 0), []);
  assert.deepEqual(urechiGresite(randUrechi({ tip: 'buzunar' }), 18, 0), []);
  assert.deepEqual(urechiGresite(randUrechi({ modUrechi: 'alese' }), 18, 0), []);
  assert.deepEqual(urechiGresite(randUrechi({ modUrechi: 'alese' }), 18, 3), [{ fel: 'varf', adancime: 7, varf: 16, grosime: 11 }]);
  assert.deepEqual(urechiGresite(randUrechi(), undefined, 0), []);
  assert.deepEqual(urechiGresite(randUrechi({ adancime: '' }), 18, 0), []);
});

test('urechile: aceeași hotărâre ca lucrarea, pe documente', async () => {
  const cazuri: ReadonlyArray<readonly [number, { numar: number; latime: number; grosime: number }]> = [
    [7, { numar: 4, latime: 8, grosime: 2 }], [16, { numar: 4, latime: 8, grosime: 2 }], [16.01, { numar: 4, latime: 8, grosime: 2 }],
    [18, { numar: 4, latime: 8, grosime: 18 }], [18, { numar: 4, latime: 5, grosime: 2 }], [18, { numar: 4, latime: 6, grosime: 2 }],
  ];
  for (const [adancime, u] of cazuri) {
    const r = await exporta(documentCu(profilCuUrechi(adancime, u)));
    const fereastra = urechiGresite(randUrechi({ adancime: String(adancime), grosimeUreche: String(u.grosime), latimeUreche: String(u.latime) }), 18, 0);
    const refuz = !r.ok && /urechil/.test(r.motiv);
    assert.equal(refuz, fereastra.length > 0, `adâncimea ${String(adancime)}, urechi ${JSON.stringify(u)}: ${r.ok ? 'trece' : r.motiv}`);
  }
});
