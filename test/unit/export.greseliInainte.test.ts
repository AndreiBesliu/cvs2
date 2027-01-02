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
import { margineDop, margineDopMica, margineDopPropusa, urechiGresite, urechiGresitePeFoi } from '../../src/ui/exportRand.ts';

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

// Felia 28.9↑g-5 (a doua recenzie a lui g-1…g-3): treapta spre exterior, marginea propusă la un diametru abia peste milimetru,
// pragul urechilor la margine și aceeași regulă a marginii în lucrare (`dopDrept.ts` o ia din model).

test('treapta spre exterior e tot în trepte: marginea cere prima freză plus 0,5, ca spre interior', () => {
  assert.deepEqual(margineDop(randDop({ treaptaInc: 'exterior', frezaDop: true, diametruSculaDop: '6' })), { margine: 5, minim: 6.5, freza: 6, inTrepte: true });
  assert.equal(margineDopPropusa(randDop({ treaptaInc: 'exterior', diametruScula: '6' })), '7');
  assert.notEqual(margineDopMica(randDop({ treaptaInc: 'exterior', margineInc: '3,49' })), null);
  assert.equal(margineDopMica(randDop({ treaptaInc: 'exterior', margineInc: '3,5' })), null);
});

test('marginea propusă trece mereu: un diametru abia peste milimetrul întreg cere milimetrul următor', () => {
  for (const d of ['3,0000000005', '3,0000000001', '6,000000001', '2,9999999999', '6,35']) {
    const p = margineDopPropusa(randDop({ diametruScula: d, margineInc: '1' }));
    assert.notEqual(p, null, d);
    assert.equal(margineDopMica(randDop({ diametruScula: d, margineInc: p! })), null, `Ø${d}: propusa ${p!} trebuie să treacă`);
    // Și cea mai mică: un milimetru mai puțin nu trece (altfel n-ar fi cea mai mică întreagă).
    assert.notEqual(margineDopMica(randDop({ diametruScula: d, margineInc: String(Number(p) - 1) })), null, `Ø${d}: ${String(Number(p) - 1)} e prea mică`);
  }
  // Pe hârtie: Ø3,0000000005 cere 4 (3 < 3,0000000005); în trepte, Ø3 cere 3,5, deci 4.
  assert.equal(margineDopPropusa(randDop({ diametruScula: '3,0000000005', margineInc: '1' })), '4');
  assert.equal(margineDopPropusa(randDop({ treaptaInc: 'interior', diametruScula: '3', margineInc: '1' })), '4');
});

test('urechile la pragul frezei: cu 0,001 mm sub diametru, prea scurte; cât diametrul, bune (pe hârtie și ca lucrarea)', async () => {
  assert.deepEqual(urechiGresite(randUrechi({ adancime: '18', latimeUreche: '5,999' }), 18, 0), [{ fel: 'scurte', latime: 5.999, freza: 6, grosime: 2 }]);
  assert.deepEqual(urechiGresite(randUrechi({ adancime: '18', latimeUreche: '6' }), 18, 0), []);
  for (const latime of [5.999, 6]) {
    const r = await exporta(documentCu(profilCuUrechi(18, { numar: 4, latime, grosime: 2 })));
    assert.equal(!r.ok && /urechil/.test(r.motiv), latime < 6, `lungimea ${String(latime)}: ${r.ok ? 'trece' : r.motiv}`);
  }
});

/** Buzunarul decupat cu o freză de rest Ø2 (T2) după Ø3: marginea cea mai mică e 2, a celei mai mici freze. */
function buzunarDecupatRest(margine: number, inc: Record<string, unknown> = {}): Record<string, unknown> {
  return { ...buzunarDecupat(margine, inc), rest: [{ scula: { numar: 2, nume: 'freza plata', diametru: 2 }, pasLateral: 0.8 }] };
}

test('lucrarea, pe hârtie, la marginea exactă: cea mai mică freză (Ø2 după Ø3); în trepte, prima plus 0,5, spre interior și spre exterior', async () => {
  const treapta = (spre?: 'exterior') => ({ treapta: { adancime: 2, latime: 4, ...(spre ? { spre } : {}) } });
  const cazuri: ReadonlyArray<readonly [string, number, Record<string, unknown>, boolean]> = [
    ['rest, 1,99', 1.99, buzunarDecupatRest(1.99), false], ['rest, 2', 2, buzunarDecupatRest(2), true],
    ['simplu, 2,99', 2.99, buzunarDecupat(2.99), false], ['simplu, 3', 3, buzunarDecupat(3), true],
    ['trepte spre interior, 3,49', 3.49, buzunarDecupat(3.49, treapta()), false], ['trepte spre interior, 3,5', 3.5, buzunarDecupat(3.5, treapta()), true],
    ['trepte spre exterior, 3,49', 3.49, buzunarDecupat(3.49, treapta('exterior')), false], ['trepte spre exterior, 3,5', 3.5, buzunarDecupat(3.5, treapta('exterior')), true],
  ];
  for (const [ce, margine, op, trece] of cazuri) {
    const r = await exporta(documentCu(op));
    const refuzMargine = !r.ok && /marginea dopului decupat/.test(r.motiv);
    assert.equal(refuzMargine, !trece, `${ce}: ${r.ok ? 'trece' : r.motiv}`);
    if (!trece && !r.ok) assert.ok(r.motiv.includes(`(${String(margine).replace('.', ',')} mm)`) || r.motiv.includes(`(${String(margine)} mm)`), `${ce}: ${r.motiv}`);
  }
});

test('treapta spre exterior: aceeași hotărâre ca lucrarea, de o parte și de alta a pragului', async () => {
  for (const margine of [3.49, 3.5]) {
    const r = await exporta(documentCu(buzunarDecupat(margine, { treapta: { adancime: 2, latime: 4, spre: 'exterior' } })));
    const fereastra = margineDopMica(randDop({ margineInc: String(margine), treaptaInc: 'exterior' }));
    assert.equal(!r.ok && /marginea dopului decupat/.test(r.motiv), fereastra !== null, `${String(margine)}: ${r.ok ? 'trece' : r.motiv}`);
  }
});

test('urechile unei piese comune, pe fiecare foaie a ei (felia 28.9↑g-5): grosimea fiecărei foi o dată, lungimea față de freză o dată', () => {
  const o = (grosime: number | undefined, alteFoi?: ReadonlyArray<{ foaie: string; grosime: number | undefined }>) => ({
    grosime, valori: { urechi: { numar: 4, latime: 8, grosime: 2 } }, ...(alteFoi ? { alteFoi } : {}),
  }) as unknown as Parameters<typeof urechiGresitePeFoi>[1];
  // Pe foaia lui (18), bune; pe foaia 2 (2 mm), nu încap; pe foaia 3, tot 18: nimic în plus.
  assert.deepEqual(urechiGresitePeFoi(randUrechi({ adancime: '18' }), o(18, [{ foaie: 'Foaia 2', grosime: 2 }, { foaie: 'Foaia 3', grosime: 18 }])),
    [{ foaie: 'Foaia 2', g: { fel: 'incap', grosime: 2, foaie: 2 } }]);
  // Două foi de 2 mm: o singură greșeală (aceeași grosime).
  assert.deepEqual(urechiGresitePeFoi(randUrechi({ adancime: '18' }), o(18, [{ foaie: 'Foaia 2', grosime: 2 }, { foaie: 'Foaia 4', grosime: 2 }])).length, 1);
  // Prea scurte: o dată, pe foaia lui; pe foaia de 12, și vârful (tăietura de 9 sub 12 − 2 = 10).
  assert.deepEqual(urechiGresitePeFoi(randUrechi({ adancime: '9', latimeUreche: '5' }), o(9, [{ foaie: 'Foaia 2', grosime: 12 }])), [
    { g: { fel: 'scurte', latime: 5, freza: 6, grosime: 2 } }, { foaie: 'Foaia 2', g: { fel: 'varf', adancime: 9, varf: 10, grosime: 3 } },
  ]);
  // Fără alte foi: ca `urechiGresite`.
  assert.deepEqual(urechiGresitePeFoi(randUrechi(), o(18)), urechiGresite(randUrechi(), 18, 0).map((g) => ({ g })));
});

test('urechile piesei comune (felia 28.9↑g-6): o altă foaie cu grosimea foii rândului nu repetă greșeala de acolo', () => {
  const o = (grosime: number | undefined, alteFoi?: ReadonlyArray<{ foaie: string; grosime: number | undefined }>) => ({
    grosime, valori: { urechi: { numar: 4, latime: 8, grosime: 2 } }, ...(alteFoi ? { alteFoi } : {}),
  }) as unknown as Parameters<typeof urechiGresitePeFoi>[1];
  // Foaia rândului (2 mm): nu încap. Foaia 2, tot de 2 mm: aceeași greșeală, deci nu încă o dată, cu numele ei.
  assert.deepEqual(urechiGresitePeFoi(randUrechi({ adancime: '2' }), o(2, [{ foaie: 'Foaia 2', grosime: 2 }])), [
    { g: { fel: 'incap', grosime: 2, foaie: 2 } },
  ]);
  // Vârful pe foaia rândului (18) și pe foaia 2 (tot 18): o dată, fără nume.
  assert.deepEqual(urechiGresitePeFoi(randUrechi(), o(18, [{ foaie: 'Foaia 2', grosime: 18 }])), [{ g: { fel: 'varf', adancime: 7, varf: 16, grosime: 11 } }]);
});

test('urechile prea scurte nu poartă numele altei foi când pe foaia rândului nu încap (felia 28.9↑g-6)', () => {
  const o = (grosime: number | undefined, alteFoi?: ReadonlyArray<{ foaie: string; grosime: number | undefined }>) => ({
    grosime, valori: { urechi: { numar: 4, latime: 5, grosime: 2 } }, ...(alteFoi ? { alteFoi } : {}),
  }) as unknown as Parameters<typeof urechiGresitePeFoi>[1];
  // Foaia rândului de 2 mm (nu încap), foaia 2 de 18 (tăietura de 17 trece de vârful de 16): prea scurte e a frezei, nu a foii 2.
  assert.deepEqual(urechiGresitePeFoi(randUrechi({ adancime: '17', latimeUreche: '5' }), o(2, [{ foaie: 'Foaia 2', grosime: 18 }])), [
    { g: { fel: 'incap', grosime: 2, foaie: 2 } }, { g: { fel: 'scurte', latime: 5, freza: 6, grosime: 2 } },
  ]);
  // Doar pe foaia rândului, fără alte foi: nu încap, și sunt și prea scurte.
  assert.deepEqual(urechiGresitePeFoi(randUrechi({ adancime: '9', latimeUreche: '5' }), o(2)), [
    { g: { fel: 'incap', grosime: 2, foaie: 2 } }, { g: { fel: 'scurte', latime: 5, freza: 6, grosime: 2 } },
  ]);
  // Fără grosimea foii rândului, de pe foaia 2: tot fără nume.
  assert.deepEqual(urechiGresitePeFoi(randUrechi({ adancime: '9', latimeUreche: '5' }), o(undefined, [{ foaie: 'Foaia 2', grosime: 2 }])), [
    { foaie: 'Foaia 2', g: { fel: 'incap', grosime: 2, foaie: 2 } }, { g: { fel: 'scurte', latime: 5, freza: 6, grosime: 2 } },
  ]);
});
