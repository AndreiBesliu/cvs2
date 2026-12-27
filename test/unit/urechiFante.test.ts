/**
 * Urechile decupării 3D în afara fantelor (felia 20.2↑a-2, ADR 0352 §4): pe drumul frezei în jurul unei piese cu o fantă mai
 * îngustă decât 2R + 1 mm (un U cu brațele la 8 mm, freza de 6), drumul coboară pe un perete și urcă pe celălalt; o ureche pusă
 * pe un perete al fantei ține piesa de lemnul pe care trecerea de pe celălalt perete îl taie, deci de nimic. Funcția mută
 * fiecare astfel de ureche pe cel mai apropiat loc bun, în golul ei, și le lasă pe celelalte pe loc. Valorile, pe hârtie.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LINIE, type Contur } from '../../src/geom/conturBaza.ts';
import { lungimeBucla, punctLa } from '../../src/cam/parcurgere.ts';
import { geometrieUrechi } from '../../src/cam/urechi.ts';
import { urechiAfaraDinFante, urecheInFanta } from '../../src/cam/urechiFante.ts';

const bucla = (pts: ReadonlyArray<readonly [number, number]>): Contur => ({ inchis: true, varfuri: pts.map(([x, y]) => ({ p: { x, y }, s: LINIE })) });
const R = 3, W = 8;

// Drumul frezei (R = 3) în jurul U-ului din proba programului: brațele la x 0–8 și 16–24, până la y 22, fanta de 8 mm între ele.
// Axa trece la 3 mm de piesă, deci în fantă pe x = 11 la coborâre și pe x = 13 la urcare (2 mm între ele).
const U = bucla([[-3, -3], [27, -3], [27, 25], [13, 25], [13, 8], [11, 8], [11, 25], [-3, 25]]);
// Același contur fără fantă: un dreptunghi (convex).
const CUTIE = bucla([[-3, -3], [27, -3], [27, 25], [-3, 25]]);
// Un L (colț concav de 90°): nicio fantă, deci nicio ureche mutată lângă colț.
const L = bucla([[-3, -3], [23, -3], [23, 9], [9, 9], [9, 23], [-3, 23]]);

/** Poziția pe buclă a punctului (x, y) de pe ea (căutare densă). */
function sLa(c: Contur, x: number, y: number): number {
  const P = lungimeBucla(c);
  let best = 0, d0 = Infinity;
  for (let s = 0; s <= P; s += 0.01) {
    const p = punctLa(c, s)!.p, d = Math.hypot(p.x - x, p.y - y);
    if (d < d0) { d0 = d; best = s; }
  }
  return best;
}

test('urechea pe peretele fantei e „în fantă”; pe peretele de afară, nu', () => {
  assert.equal(urecheInFanta(U, sLa(U, 11, 17), W / 2, R), true, 'coborârea în fantă');
  assert.equal(urecheInFanta(U, sLa(U, 13, 17), W / 2, R), true, 'urcarea din fantă');
  assert.equal(urecheInFanta(U, sLa(U, -3, 11), W / 2, R), false, 'peretele din stânga');
  assert.equal(urecheInFanta(U, sLa(U, 12, -3), W / 2, R), false, 'peretele de jos');
  // Lângă gura fantei, palierul (8 mm) de pe peretele de sus al piesei nu se apropie de celălalt perete al fantei.
  assert.equal(urecheInFanta(U, sLa(U, 3, 25), W / 2, R), false, 'sus, pe brațul din stânga');
});

test('pragul e 2R + 1 mm între axe: o fantă de 7 mm între axe (1 mm de lemn între tăieturi) e bună, una de 6,9 nu', () => {
  for (const [lat, inFanta] of [[7.01, false], [6.9, true]] as const) {
    const a = 12 - lat / 2, b = 12 + lat / 2;
    const c = bucla([[-3, -3], [27, -3], [27, 40], [b, 40], [b, 8], [a, 8], [a, 40], [-3, 40]]);
    assert.equal(urecheInFanta(c, sLa(c, a, 25), W / 2, R), inFanta, `între axe ${lat} mm`);
  }
});

test('un dreptunghi și un L: nicio ureche mutată (fără fante, nicio alarmă falsă lângă colțul concav)', () => {
  for (const c of [CUTIE, L]) {
    const g = geometrieUrechi(lungimeBucla(c), { numar: 4, latime: W, varf: 15 });
    assert.ok(typeof g !== 'string');
    const r = urechiAfaraDinFante(c, g.centre, W, R);
    assert.deepEqual(r.centre, [...g.centre]);
    assert.equal(r.mutate, 0);
    assert.deepEqual(r.ramase, []);
    // Nicio poziție a buclei nu e în fantă (proba densă, pe toată bucla), afară de cele lipite de colțul concav al L-ului,
    // unde celălalt braț taie TOT lemnul punții ([c − 1; c + 1], cu lemnul la 4 de axă: la sub 2 mm de colț pe buclă). Una
    // căreia îi rămâne lemn pe o parte (2–4 mm de colț) ține.
    const P = lungimeBucla(c), concav = c === L ? sLa(L, 9, 9) : NaN;
    for (let s = 0; s < P; s += 0.5) {
      const langaColt = Math.abs(s - concav) < 2.25;
      if (!langaColt) assert.equal(urecheInFanta(c, s, W / 2, R), false, `s = ${s}`);
    }
    if (c === L) assert.equal(urecheInFanta(L, concav, W / 2, R), true, 'puntea chiar în colțul concav nu ține');
  }
});

test('pe U, urechile la distanțe egale care cad în fantă se mută afară, cât mai aproape, în golul lor', () => {
  const P = lungimeBucla(U);
  const g = geometrieUrechi(P, { numar: 4, latime: W, varf: 15 });
  assert.ok(typeof g !== 'string');
  const inainte = g.centre.filter((c) => urecheInFanta(U, c, W / 2, R)).length;
  assert.ok(inainte >= 1, `cel puțin o ureche egală cade în fantă (${inainte})`);
  const r = urechiAfaraDinFante(U, g.centre, W, R);
  assert.equal(r.mutate, inainte);
  assert.deepEqual(r.ramase, []);
  assert.equal(r.centre.length, 4);
  assert.deepEqual(r.centre, [...r.centre].sort((a, b) => a - b), 'crescătoare');
  for (const c of r.centre) assert.equal(urecheInFanta(U, c, W / 2, R), false, `centrul ${c}`);
  // Crescătoare, în [0, P), cu golurile cel puțin W / 0,9 (regula urechilor alese).
  for (let k = 0; k < 4; k++) {
    const c = r.centre[k]!, urm = k === 3 ? r.centre[0]! + P : r.centre[k + 1]!;
    assert.ok(c >= 0 && c < P);
    assert.ok(urm - c >= W / 0.9 - 1e-9, `golul ${k}: ${urm - c}`);
  }
  // Cele bune rămân pe loc; fiecare mutată, pe cel mai apropiat loc bun (pasul de căutare, 0,25 mm).
  const noi = r.centre.filter((c) => !g.centre.includes(c));
  assert.equal(noi.length, inainte);
  for (const c of g.centre) {
    if (!urecheInFanta(U, c, W / 2, R)) { assert.ok(r.centre.includes(c), `${c} rămâne`); continue; }
    const d = Math.min(...noi.map((x) => Math.min(Math.abs(x - c), P - Math.abs(x - c))));
    assert.ok(d > 0 && d <= P / 4, `mutată cu ${d}`);
    for (let x = 0.25; x < d - 1e-9; x += 0.25) {
      for (const s of [c - x, c + x]) assert.equal(urecheInFanta(U, (s + P) % P, W / 2, R), true, `un loc bun mai aproape, la ${s}`);
    }
  }
});

test('o ureche fără niciun loc bun în golul ei rămâne pe loc și e spusă', () => {
  // O fantă lungă de 80 mm și o singură ureche, pusă în ea: golul e bucla întreagă, deci se mută; cu 12 urechi pe aceeași buclă,
  // golul unei urechi din mijlocul fantei e tot în fantă.
  const c = bucla([[-3, -3], [27, -3], [27, 90], [13, 90], [13, 8], [11, 8], [11, 90], [-3, 90]]);
  const P = lungimeBucla(c);
  const g = geometrieUrechi(P, { numar: 12, latime: W, varf: 15 });
  assert.ok(typeof g !== 'string');
  const r = urechiAfaraDinFante(c, g.centre, W, R);
  assert.ok(r.ramase.length >= 1, 'cel puțin una n-are loc bun');
  for (const c0 of r.ramase) {
    assert.ok(g.centre.includes(c0) && r.centre.includes(c0), 'rămâne pe loc');
    assert.equal(urecheInFanta(c, c0, W / 2, R), true);
  }
});
