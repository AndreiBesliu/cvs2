/**
 * Chenarul vectorial (ADR 0187, felia 10.8↑a-1): numărul motivelor pe latură, umplerea, îndoit și rigid, colțurile și
 * refuzurile, cu valorile pe hârtie și judecate de oracolul independent (`test/oracles/chenar.ts`).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { conturCerc, conturDreptunghi, LINIE, type Contur } from '../../src/geom/contur.ts';
import { chenar, inBanda, OPTIUNI_CHENAR, taieForme, type FormaIesita, type OptiuniChenar, type RezultatChenar } from '../../src/model/chenar.ts';
import { ghidDinSegmente, laLungime, tangentaCapat } from '../../src/model/anvelopa.ts';
import { arie, judecaChenarul, poligon, type ConturHartie, type FormaJson } from '../oracles/chenar.ts';

const MOTIV = [conturDreptunghi(200, 30, 10, 5)];
const COLT = [conturDreptunghi(300, 30, 5, 5)];
const opt = (o: Partial<OptiuniChenar> = {}): OptiuniChenar => ({ ...OPTIUNI_CHENAR, ...o });

function bun(r: RezultatChenar): Extract<RezultatChenar, { ok: true }> {
  if (!r.ok) assert.fail(`refuz: ${r.motiv}`);
  return r;
}
const toate = (r: Extract<RezultatChenar, { ok: true }>): FormaJson[][] => [...r.laturi.flat(), ...r.colturi] as unknown as FormaJson[][];

function judeca(r: Extract<RezultatChenar, { ok: true }>, contur: ConturHartie, semn: 1 | -1, arieBanda: number, colturiGoale = false): void {
  const rau = judecaChenarul({ motive: toate(r), contur, semn, vmin: 0, vmax: 5, arieBanda, tol: 0.02, pas: 0.7, marja: 0.05, colturiGoale });
  assert.deepEqual(rau, []);
}

test('cercul R50, în afară, îndoit, întinse: 31 de motive (2π·50 / 10 rotunjit), factorul 314,159 / 310; banda acoperită exact', () => {
  const r = bun(chenar(conturCerc(0, 0, 50), MOTIV, null, opt({ parte: 'afara' })));
  assert.equal(r.numere.length, 1);
  assert.equal(r.numere[0]?.n, 31);
  // Lungimea laturii vine din tabelul des al conturului (coarde), deci factorul e al hârtiei la 1e-5.
  assert.ok(Math.abs((r.numere[0]?.s ?? 0) - (2 * Math.PI * 50) / 310) < 1e-5);
  assert.equal(r.colturi.length, 0);
  judeca(r, { fel: 'cerc', c: { x: 0, y: 0 }, r: 50 }, 1, Math.PI * (55 * 55 - 50 * 50));
});

test('cercul R50, înăuntru: aceleași 31 de motive, îngustate spre centru, inelul dintre 45 și 50 acoperit exact', () => {
  const r = bun(chenar(conturCerc(0, 0, 50), MOTIV, null, opt({ parte: 'inauntru' })));
  assert.equal(r.numere[0]?.n, 31);
  judeca(r, { fel: 'cerc', c: { x: 0, y: 0 }, r: 50 }, -1, Math.PI * (50 * 50 - 45 * 45));
});

test('decalajul depărtează baza: banda între 3 și 8 mm de cerc', () => {
  const r = bun(chenar(conturCerc(0, 0, 50), MOTIV, null, opt({ parte: 'afara', decalaj: 3 })));
  const rau = judecaChenarul({ motive: toate(r), contur: { fel: 'cerc', c: { x: 0, y: 0 }, r: 50 }, semn: 1, vmin: 3, vmax: 8, arieBanda: Math.PI * (58 * 58 - 53 * 53), tol: 0.02, pas: 0.7, marja: 0.05 });
  assert.deepEqual(rau, []);
});

test('la „centru”, motivul stă cu mijlocul pe contur: banda între 47,5 și 52,5', () => {
  const r = bun(chenar(conturCerc(0, 0, 50), MOTIV, null, opt({ parte: 'centru' })));
  const rau = judecaChenarul({ motive: toate(r), contur: { fel: 'cerc', c: { x: 0, y: 0 }, r: 50 }, semn: 1, vmin: -2.5, vmax: 2.5, arieBanda: Math.PI * (52.5 * 52.5 - 47.5 * 47.5), tol: 0.02, pas: 0.7, marja: 0.05 });
  assert.deepEqual(rau, []);
});

test('o curbă mai strânsă decât înălțimea motivului, pe partea dinăuntru: refuz `pliu`', () => {
  const r = chenar(conturCerc(0, 0, 4), MOTIV, null, opt({ parte: 'inauntru', numar: { fel: 'ales', n: 3 } }));
  assert.deepEqual(r, { ok: false, motiv: 'pliu' });
});

test('dreptunghiul 100 × 60 în afară, cu motivul de colț 5 × 5: 10, 6, 10, 6 motive și patru colțuri; banda cu colțurile ei', () => {
  const r = bun(chenar(conturDreptunghi(0, 0, 100, 60), MOTIV, COLT, opt({ parte: 'afara' })));
  assert.deepEqual(r.numere.map((x) => x.n).sort((a, b) => a - b), [6, 6, 10, 10]);
  assert.equal(r.colturi.length, 4);
  judeca(r, { fel: 'dreptunghi', x: 0, y: 0, w: 100, h: 60 }, 1, 320 * 5 + 4 * 25);
});

test('dreptunghiul înăuntru, cu motivul de colț: laturile pornesc de la colțuri, 9, 5, 9, 5 motive, rama 100·60 − 90·50', () => {
  const r = bun(chenar(conturDreptunghi(0, 0, 100, 60), MOTIV, COLT, opt({ parte: 'inauntru' })));
  assert.deepEqual(r.numere.map((x) => x.n).sort((a, b) => a - b), [5, 5, 9, 9]);
  for (const x of r.numere) assert.ok(Math.abs(x.s - 1) < 1e-9, `factorul ${x.s}`);
  judeca(r, { fel: 'dreptunghi', x: 0, y: 0, w: 100, h: 60 }, -1, 100 * 60 - 90 * 50);
});

test('fără motiv de colț, în afară: laturile prelungite cu 5 mm dincolo de colț (11, 7, 11, 7 motive), tăiate pe bisectoare; colțurile pline, fără suprapuneri', () => {
  const r = bun(chenar(conturDreptunghi(0, 0, 100, 60), MOTIV, null, opt({ parte: 'afara' })));
  assert.equal(r.colturi.length, 0);
  assert.deepEqual(r.numere.map((x) => x.n).sort((a, b) => a - b), [7, 7, 11, 11]);
  for (const x of r.numere) assert.ok(Math.abs(x.lungime - (x.n === 11 ? 110 : 70)) < 1e-6, `lungimea ${x.lungime}`);
  judeca(r, { fel: 'dreptunghi', x: 0, y: 0, w: 100, h: 60 }, 1, 320 * 5 + 4 * 25);
});

test('fără motiv de colț, înăuntru: laturile nu se prelungesc (10, 6, 10, 6), capetele tăiate pe bisectoare; rama 100·60 − 90·50 fără suprapuneri', () => {
  const r = bun(chenar(conturDreptunghi(0, 0, 100, 60), MOTIV, null, opt({ parte: 'inauntru' })));
  assert.deepEqual(r.numere.map((x) => x.n).sort((a, b) => a - b), [6, 6, 10, 10]);
  judeca(r, { fel: 'dreptunghi', x: 0, y: 0, w: 100, h: 60 }, -1, 100 * 60 - 90 * 50);
});

test('lățimea păstrată: 31 de motive de 10 mm pe cerc, golul egal; aria pe hârtie w·(h + h²/2R) pe motiv', () => {
  const r = bun(chenar(conturCerc(0, 0, 50), MOTIV, null, opt({ parte: 'afara', numar: { fel: 'latime' } })));
  assert.equal(r.numere[0]?.n, 31);
  assert.equal(r.numere[0]?.s, 1);
  let a = 0;
  for (const m of toate(r)) for (const f of m) a += Math.abs(arie(poligon(f, 96)));
  const pe = 10 * (5 + 25 / 100);
  assert.ok(Math.abs(a - 31 * pe) < 1e-3 * 31 * pe, `aria ${a}`);
  // Golurile: fiecare motiv pornește la jumătate de gol după capătul celui de dinainte (aici, din poziția unghiulară).
  const unghiuri = r.laturi[0]!.map((m) => {
    const p = poligon(m[0] as FormaJson, 96);
    const cx = p.reduce((s, q) => s + q.x, 0) / p.length, cy = p.reduce((s, q) => s + q.y, 0) / p.length;
    return Math.atan2(cy, cx);
  });
  const pasu = (2 * Math.PI) / 31;
  for (let i = 1; i < unghiuri.length; i++) {
    let d = Math.abs((unghiuri[i] as number) - (unghiuri[i - 1] as number));
    if (d > Math.PI) d = 2 * Math.PI - d;
    assert.ok(Math.abs(d - pasu) < 1e-3, `pasul ${d}`);
  }
});

test('numărul ales: 25 pe cerc, întinse cu 314,159 / 250; 20 ar cere +57 %: refuz `intindere`; 0: refuz `numar`', () => {
  const r = bun(chenar(conturCerc(0, 0, 50), MOTIV, null, opt({ parte: 'afara', numar: { fel: 'ales', n: 25 } })));
  assert.equal(r.numere[0]?.n, 25);
  judeca(r, { fel: 'cerc', c: { x: 0, y: 0 }, r: 50 }, 1, Math.PI * (55 * 55 - 50 * 50));
  assert.deepEqual(chenar(conturCerc(0, 0, 50), MOTIV, null, opt({ numar: { fel: 'ales', n: 20 } })), { ok: false, motiv: 'intindere' });
  assert.deepEqual(chenar(conturCerc(0, 0, 50), MOTIV, null, opt({ numar: { fel: 'ales', n: 0 } })), { ok: false, motiv: 'numar' });
});

test('rigid: motivele doar rotite (și întinse pe lungime), fiecare cu aria s·w·h, baza pe cerc la mijloc', () => {
  const r = bun(chenar(conturCerc(0, 0, 50), MOTIV, null, opt({ parte: 'afara', forma: 'rigid' })));
  const s = r.numere[0]!.s;
  for (const m of r.laturi[0]!) {
    const p = poligon(m[0] as FormaJson, 8);
    assert.ok(Math.abs(Math.abs(arie(p)) - s * 50) < 1e-6);
    // Mijlocul bazei (dreptunghiul, primul vârf la (200, 30), apoi spre dreapta: mijlocul primei laturi) stă pe cerc.
    const a = p[0]!, b = p[8]!, mij = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    assert.ok(Math.abs(Math.hypot(mij.x, mij.y) - 50) < 1e-6, `${Math.hypot(mij.x, mij.y)}`);
  }
});

test('o cale deschisă de 100 mm: 10 motive în stânga ei (înăuntru), dreptunghiul [0, 100] × [0, 5]', () => {
  const linie: Contur = { inchis: false, varfuri: [{ p: { x: 0, y: 0 }, s: LINIE }, { p: { x: 100, y: 0 }, s: LINIE }] };
  const r = bun(chenar(linie, MOTIV, null, opt({ parte: 'inauntru' })));
  assert.equal(r.numere[0]?.n, 10);
  let a = 0;
  for (const m of toate(r)) for (const f of m) for (const q of poligon(f, 8)) assert.ok(q.x > -1e-9 && q.x < 100 + 1e-9 && q.y > -1e-9 && q.y < 5 + 1e-9);
  for (const m of toate(r)) for (const f of m) a += Math.abs(arie(poligon(f, 8)));
  assert.ok(Math.abs(a - 500) < 1e-6);
  // În afară (dreapta): sub linie.
  const d = bun(chenar(linie, MOTIV, null, opt({ parte: 'afara' })));
  for (const m of toate(d)) for (const f of m) for (const q of poligon(f, 8)) assert.ok(q.y < 1e-9 && q.y > -5 - 1e-9);
});

test('lățimea păstrată mai lată decât latura: `motiv-lat`; motivul gol: `motiv`; conturul gol: `contur`', () => {
  assert.deepEqual(chenar(conturCerc(0, 0, 5), [conturDreptunghi(0, 0, 40, 2)], null, opt({ numar: { fel: 'latime' } })), { ok: false, motiv: 'motiv-lat' });
  assert.deepEqual(chenar(conturCerc(0, 0, 50), [], null, opt()), { ok: false, motiv: 'motiv' });
  assert.deepEqual(chenar({ inchis: true, varfuri: [] }, MOTIV, null, opt()), { ok: false, motiv: 'contur' });
});

test('motivele de colț care nu lasă loc laturii: `colt`', () => {
  const r = chenar(conturDreptunghi(0, 0, 8, 8), MOTIV, [conturDreptunghi(0, 0, 5, 5)], opt({ parte: 'inauntru' }));
  assert.deepEqual(r, { ok: false, motiv: 'colt' });
});

test('dreptunghiul cu colțuri rotunde R10, în afară: o singură latură, fără colțuri; banda L·h + π·h² acoperită exact', () => {
  const r = bun(chenar(conturDreptunghi(0, 0, 100, 60, 10), MOTIV, COLT, opt({ parte: 'afara' })));
  const L = 2 * (80 + 40) + 2 * Math.PI * 10;
  assert.equal(r.numere.length, 1);
  assert.equal(r.colturi.length, 0, 'racordările nu sunt colțuri');
  assert.equal(r.numere[0]?.n, Math.round(L / 10));
  judeca(r, { fel: 'rotunjit', x: 0, y: 0, w: 100, h: 60, r: 10 }, 1, L * 5 + Math.PI * 25);
  // Înăuntru, racordarea de 10 e mai largă decât motivul de 5: tot fără pliu; banda L·h − π·h².
  const i = bun(chenar(conturDreptunghi(0, 0, 100, 60, 10), MOTIV, null, opt({ parte: 'inauntru' })));
  judeca(i, { fel: 'rotunjit', x: 0, y: 0, w: 100, h: 60, r: 10 }, -1, L * 5 - Math.PI * 25);
});

test('rotunjirea la cel mai apropiat număr: pe R55, 2π·55 / 10 = 34,56 dă 35 de motive, nu 34', () => {
  const r = bun(chenar(conturCerc(0, 0, 55), MOTIV, null, opt({ parte: 'afara' })));
  assert.equal(r.numere[0]?.n, 35);
});

test('pe o cale de 105 mm, cu lățimea păstrată: 10 motive, jumătate de gol (0,25) la fiecare capăt, primul de la 0,25, ultimul până la 104,75', () => {
  const linie: Contur = { inchis: false, varfuri: [{ p: { x: 0, y: 0 }, s: LINIE }, { p: { x: 105, y: 0 }, s: LINIE }] };
  const r = bun(chenar(linie, MOTIV, null, opt({ parte: 'inauntru', numar: { fel: 'latime' } })));
  assert.equal(r.numere[0]?.n, 10);
  const xs = r.laturi[0]!.map((m) => poligon(m[0] as FormaJson, 4).map((q) => q.x));
  assert.ok(Math.abs(Math.min(...xs[0]!) - 0.25) < 1e-9, `${Math.min(...xs[0]!)}`);
  assert.ok(Math.abs(Math.max(...xs[9]!) - 104.75) < 1e-9, `${Math.max(...xs[9]!)}`);
});

test('rigid pe o cale dreaptă de 100 mm: motivul i ocupă exact [10·i, 10·i + 10]', () => {
  const linie: Contur = { inchis: false, varfuri: [{ p: { x: 0, y: 0 }, s: LINIE }, { p: { x: 100, y: 0 }, s: LINIE }] };
  const r = bun(chenar(linie, MOTIV, null, opt({ parte: 'inauntru', forma: 'rigid' })));
  r.laturi[0]!.forEach((m, i) => {
    const xs = poligon(m[0] as FormaJson, 4).map((q) => q.x);
    assert.ok(Math.abs(Math.min(...xs) - 10 * i) < 1e-9 && Math.abs(Math.max(...xs) - (10 * i + 10)) < 1e-9, `motivul ${i}`);
  });
});

test('pe cerc, fiecare latură a motivului îndoit iese dintr-o cubică (tangentele hărții exacte, fără înjumătățiri; încă una peste o îmbinare a cercului)', () => {
  const r = bun(chenar(conturCerc(0, 0, 50), MOTIV, null, opt({ parte: 'afara' })));
  for (const m of r.laturi[0]!) assert.ok((m[0]?.varfuri.length ?? 0) <= 6, `${m[0]?.varfuri.length} vârfuri`);
});

// ——— 10.8↑a-2: reparațiile recenziei lui 10.8↑a-1 (50658796504) ———

/** Poligonul regulat cu n laturi, raza R, în jurul originii, trigonometric (sau invers), primul vârf pe axa x. */
function poligonRegulat(n: number, R: number, invers = false): Contur {
  const v = Array.from({ length: n }, (_, k) => {
    const a = (2 * Math.PI * k) / n;
    return { p: { x: R * Math.cos(a), y: R * Math.sin(a) }, s: LINIE };
  });
  return { inchis: true, varfuri: invers ? v.reverse() : v };
}

test('un vârf sub unghiul colțurilor, cu motivul îndoit: refuz `varf` (poligonul cu 16 laturi, înăuntru); ca colț sau rigid, merge', () => {
  assert.deepEqual(chenar(poligonRegulat(16, 50), MOTIV, null, opt({ parte: 'inauntru' })), { ok: false, motiv: 'varf' });
  assert.deepEqual(chenar(poligonRegulat(16, 50), MOTIV, null, opt({ parte: 'afara' })), { ok: false, motiv: 'varf' });
  const colt = bun(chenar(poligonRegulat(16, 50), MOTIV, null, opt({ parte: 'inauntru', unghiColt: 20 })));
  assert.equal(colt.numere.length, 16);
  bun(chenar(poligonRegulat(16, 50), MOTIV, null, opt({ parte: 'inauntru', forma: 'rigid' })));
  // O ruptură care lasă sub toleranță (2 · 5 · tan(0,05°) < 0,01): trece.
  const aproape: Contur = { inchis: false, varfuri: [{ p: { x: 0, y: 0 }, s: LINIE }, { p: { x: 50, y: 0 }, s: LINIE }, { p: { x: 100, y: 100 * Math.tan((0.1 * Math.PI) / 180) / 2 }, s: LINIE }] };
  bun(chenar(aproape, MOTIV, null, opt({ parte: 'inauntru' })));
});

test('o racordare mai strânsă decât motivul, oricât de scurtă (R0,05, înăuntru): refuz `pliu`', () => {
  assert.deepEqual(chenar(conturDreptunghi(0, 0, 100, 60, 0.05), MOTIV, null, opt({ parte: 'inauntru' })), { ok: false, motiv: 'pliu' });
});

test('tangenta din capătul unei cubice cu mânerul retras e cea din limită: colțul de la baza laturii din dreapta se vede, banda rămâne curată', () => {
  // Pătratul 100, trigonometric, cu latura din dreapta o cubică dreaptă cu primul mâner în capăt (ca din Inkscape).
  const patrat: Contur = { inchis: true, varfuri: [
    { p: { x: 0, y: 0 }, s: LINIE },
    { p: { x: 100, y: 0 }, s: { tip: 'C', c1: { x: 100, y: 0 }, c2: { x: 100, y: 66 } } },
    { p: { x: 100, y: 100 }, s: LINIE },
    { p: { x: 0, y: 100 }, s: LINIE },
  ] };
  const r = bun(chenar(patrat, MOTIV, COLT, opt({ parte: 'afara' })));
  assert.equal(r.colturi.length, 4);
  judeca(r, { fel: 'dreptunghi', x: 0, y: 0, w: 100, h: 100 }, 1, 400 * 5 + 4 * 25);
});

test('la „centru”, decalajul merge în afară oricum ar fi desenat cercul: banda între 0,5 și 5,5 mm', () => {
  const invers: Contur = { inchis: true, varfuri: [{ p: { x: 50, y: 0 }, s: { tip: 'A', bulge: -1 } }, { p: { x: -50, y: 0 }, s: { tip: 'A', bulge: -1 } }] };
  for (const c of [conturCerc(0, 0, 50), invers]) {
    const r = bun(chenar(c, MOTIV, null, opt({ parte: 'centru', decalaj: 3 })));
    const rau = judecaChenarul({ motive: toate(r), contur: { fel: 'cerc', c: { x: 0, y: 0 }, r: 50 }, semn: 1, vmin: 0.5, vmax: 5.5, arieBanda: Math.PI * (55.5 * 55.5 - 50.5 * 50.5), tol: 0.02, pas: 0.7, marja: 0.05 });
    assert.deepEqual(rau, []);
  }
});

/** Distanța de la q la dreapta prin a și b. */
const laDreapta = (q: { x: number; y: number }, a: { x: number; y: number }, b: { x: number; y: number }): number =>
  Math.abs((b.x - a.x) * (q.y - a.y) - (b.y - a.y) * (q.x - a.x)) / Math.hypot(b.x - a.x, b.y - a.y);

test('motivul de colț la 60°, înăuntru (hexagonul), și la 120°, în afară (triunghiul): direcția lui de 45° pe bisectoare, centrul la d de ambele laturi', () => {
  // Un motiv de colț nesimetric (6 × 3): vârfurile ies în ordinea lor, stânga-jos, dreapta-jos, dreapta-sus, stânga-sus, deci
  // axele lui se citesc din ele. E desenat pentru un colț drept: direcția de 45° a sistemului lui (spre colț) stă pe
  // bisectoare. La o cotitură spre stânga (hexagonul, înăuntru), −x + y; spre dreapta (triunghiul, în afară), x + y.
  const colt = [conturDreptunghi(300, 30, 6, 3)];
  for (const [n, parte, sx] of [[6, 'inauntru', -1], [3, 'afara', 1]] as const) {
    const P = poligonRegulat(n, 80);
    const r = bun(chenar(P, MOTIV, colt, opt({ parte })));
    assert.equal(r.colturi.length, n);
    const varfuri = P.varfuri.map((v) => v.p);
    for (const c of r.colturi) {
      const q = (c[0] as FormaJson).varfuri.map((v) => v.p);
      const C = { x: q.reduce((s, p) => s + p.x, 0) / 4, y: q.reduce((s, p) => s + p.y, 0) / 4 };
      const k = varfuri.map((v, i) => [Math.hypot(v.x - C.x, v.y - C.y), i] as const).sort((a, b) => a[0] - b[0])[0]![1];
      const V = varfuri[k]!, A = varfuri[(k - 1 + n) % n]!, B = varfuri[(k + 1) % n]!;
      const ux = { x: (q[1]!.x - q[0]!.x) / 6, y: (q[1]!.y - q[0]!.y) / 6 }, uy = { x: (q[3]!.x - q[0]!.x) / 3, y: (q[3]!.y - q[0]!.y) / 3 };
      const D = { x: C.x + sx * ux.x + uy.x, y: C.y + sx * ux.y + uy.y };
      // Direcția de 45°, din centru, trece prin vârful poligonului (pe bisectoarea lui), de partea benzii.
      assert.ok(laDreapta(V, C, D) < 1e-6, `${n} laturi: direcția de 45° la ${laDreapta(V, C, D)} de vârf`);
      assert.ok(Math.abs(laDreapta(C, V, A) - 1.5) < 1e-6 && Math.abs(laDreapta(C, V, B) - 1.5) < 1e-6, `${n} laturi: centrul`);
    }
  }
});

/** Aria benzii de înălțime d a unui poligon convex, cu colțurile în teșitură: d · P ± d² · Σ tan(θ / 2), θ cotitura. */
function arieBandaConvex(v: readonly { x: number; y: number }[], d: number, semn: 1 | -1): number {
  let per = 0, tg = 0;
  for (let i = 0; i < v.length; i++) {
    const a = v[i]!, b = v[(i + 1) % v.length]!, c = v[(i + 2) % v.length]!;
    per += Math.hypot(b.x - a.x, b.y - a.y);
    const t1 = Math.atan2(b.y - a.y, b.x - a.x), t2 = Math.atan2(c.y - b.y, c.x - b.x);
    let th = t2 - t1; while (th < 0) th += 2 * Math.PI; while (th > Math.PI) th -= 2 * Math.PI;
    tg += Math.tan(th / 2);
  }
  return d * per + semn * d * d * tg;
}

test('fără motiv de colț, pe triunghi și pe hexagon, în afară și înăuntru, îndoit și rigid: banda cu teșituri acoperită exact, fără suprapuneri', () => {
  for (const n of [3, 6]) for (const parte of ['afara', 'inauntru'] as const) for (const forma of ['indoit', 'rigid'] as const) {
    const P = poligonRegulat(n, 80);
    const r = bun(chenar(P, MOTIV, null, opt({ parte, forma, unghiColt: 30 })));
    const semn = parte === 'afara' ? 1 : -1;
    const v = P.varfuri.map((x) => x.p);
    const rau = judecaChenarul({ motive: toate(r), contur: { fel: 'convex', varfuri: v }, semn, vmin: 0, vmax: 5, arieBanda: arieBandaConvex(v, 5, semn), tol: 0.02, pas: 0.7, marja: 0.05 });
    assert.deepEqual(rau, [], `${n} laturi, ${parte}, ${forma}`);
  }
});

test('fără motiv de colț, la „centru”, cu decalajul 1: banda între −1,5 și 3,5 în jurul dreptunghiului, prelungită de ambele părți ale colțului', () => {
  const r = bun(chenar(conturDreptunghi(0, 0, 100, 60), MOTIV, null, opt({ parte: 'centru', decalaj: 1 })));
  const arieB = 107 * 67 - 97 * 57;
  const rau = judecaChenarul({ motive: toate(r), contur: { fel: 'dreptunghi', x: 0, y: 0, w: 100, h: 60 }, semn: 1, vmin: -1.5, vmax: 3.5, arieBanda: arieB, tol: 0.02, pas: 0.7, marja: 0.05 });
  assert.deepEqual(rau, []);
});

test('fără motiv de colț, înăuntru, cu decalajul 3 și motivul îngust: laturile se scurtează la bisectoare (niciun motiv tăiat de tot), banda între 3 și 8 plină', () => {
  const ingust = [conturDreptunghi(200, 30, 1, 5)];
  for (const n of [4, 6]) {
    const C = poligonRegulat(n, 70);
    const r = bun(chenar(C, ingust, null, opt({ parte: 'inauntru', decalaj: 3 })));
    const v = C.varfuri.map((x) => x.p);
    const arieB = arieBandaConvex(v, 8, -1) - arieBandaConvex(v, 3, -1);
    const rau = judecaChenarul({ motive: toate(r), contur: { fel: 'convex', varfuri: v }, semn: -1, vmin: 3, vmax: 8, arieBanda: arieB, tol: 0.02, pas: 0.5, marja: 0.05 });
    assert.deepEqual(rau, [], `${n} laturi`);
    const t = Math.tan(Math.PI / n);
    for (const x of r.numere) assert.ok(Math.abs(x.lungime - (2 * 70 * Math.sin(Math.PI / n) - 2 * 3 * t)) < 1e-6, `lungimea ${x.lungime}`);
  }
});

test('fără motiv de colț, pe o cale deschisă cu o cotitură spre stânga, la „centru”: prelungită și pe partea de sub contur, aria L · h (teșitura din afară cât tăietura dinăuntru)', () => {
  const cale: Contur = { inchis: false, varfuri: [{ p: { x: 0, y: 0 }, s: LINIE }, { p: { x: 100, y: 0 }, s: LINIE }, { p: { x: 100, y: 60 }, s: LINIE }] };
  const r = bun(chenar(cale, MOTIV, null, opt({ parte: 'centru' })));
  let a = 0;
  for (const fs of toate(r)) for (const f of fs) if (f.inchis) a += Math.abs(arie(poligon(f, 64)));
  assert.ok(Math.abs(a - 160 * 5) < 1e-6, `aria ${a}`);
});

test('pe semicerc (un diametru și un arc), în afară, fără motiv de colț: curbele motivelor se rup exact unde arcul trece în prelungirea dreaptă', () => {
  const D: Contur = { inchis: true, varfuri: [{ p: { x: -50, y: 0 }, s: LINIE }, { p: { x: 50, y: 0 }, s: { tip: 'A', bulge: 1 } }] };
  const r = bun(chenar(D, MOTIV, null, opt({ parte: 'afara' })));
  for (const q of [{ x: 55, y: 0 }, { x: -55, y: 0 }]) {
    let gasit = false;
    for (const fs of toate(r)) for (const f of fs) for (const { p } of f.varfuri) if (Math.hypot(p.x - q.x, p.y - q.y) < 1e-7) gasit = true;
    assert.ok(gasit, `niciun vârf în (${q.x}, ${q.y})`);
  }
});

const forma = (inchis: boolean, pts: readonly { x: number; y: number }[]): FormaIesita => ({ inchis, varfuri: pts.map((p) => ({ p, s: { tip: 'L' } })) });

test('tăierea pe dreaptă a unui pieptene (∪) prin ambii dinți: o singură formă, cu crestătura păstrată, aria 32 pe hârtie', () => {
  const u = forma(true, [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 6 }, { x: 7, y: 6 }, { x: 7, y: 2 }, { x: 3, y: 2 }, { x: 3, y: 6 }, { x: 0, y: 6 }]);
  const t = taieForme([u], { V: { x: 0, y: 4 }, m: { x: 1, y: 0 }, semn: -1, raza: 0 });
  assert.ok(t);
  assert.equal(t.length, 1);
  assert.ok(Math.abs(Math.abs(arie(poligon(t[0] as unknown as FormaJson, 4))) - 32) < 1e-9);
  for (const { p } of (t[0] as FormaIesita).varfuri) assert.ok(p.y <= 4 + 1e-12);
});

test('tăierea unui disc din patru cubice prin centru: jumătatea, cu aria π·r²/2 a cubicelor (±0,03 %), o singură formă închisă pe diametru', () => {
  const k = 0.5522847498 * 10;
  const P = [{ x: 10, y: 0 }, { x: 0, y: 10 }, { x: -10, y: 0 }, { x: 0, y: -10 }];
  const c = [[{ x: 10, y: k }, { x: k, y: 10 }], [{ x: -k, y: 10 }, { x: -10, y: k }], [{ x: -10, y: -k }, { x: -k, y: -10 }], [{ x: k, y: -10 }, { x: 10, y: -k }]];
  const disc: FormaIesita = { inchis: true, varfuri: P.map((p, i) => ({ p, s: { tip: 'C', c1: c[i]![0]!, c2: c[i]![1]! } })) };
  const t = taieForme([disc], { V: { x: 0, y: 0 }, m: { x: 1, y: 1 }, semn: 1, raza: 0 });
  assert.ok(t);
  assert.equal(t.length, 1);
  const a = Math.abs(arie(poligon(t[0] as unknown as FormaJson, 256)));
  assert.ok(Math.abs(a - (Math.PI * 100) / 2) < 3e-4 * Math.PI * 50, `aria ${a}`);
});

test('o linie deschisă care stă chiar pe dreaptă se păstrează; una care o trece se taie în punctul de trecere', () => {
  const pe = taieForme([forma(false, [{ x: 1, y: 4 }, { x: 5, y: 4 }])], { V: { x: 0, y: 4 }, m: { x: 1, y: 0 }, semn: -1, raza: 0 });
  assert.equal(pe?.length, 1);
  const trece = taieForme([forma(false, [{ x: 1, y: 0 }, { x: 1, y: 8 }])], { V: { x: 0, y: 4 }, m: { x: 1, y: 0 }, semn: -1, raza: 0 });
  assert.equal(trece?.length, 1);
  const q = (trece![0] as FormaIesita).varfuri.map((v) => v.p);
  assert.deepEqual(q.map((p) => p.x), [1, 1]);
  assert.ok(Math.abs((q[1] as { y: number }).y - 4) < 1e-9);
});

test('fără motiv de colț, un motiv îngust (1 mm) pe hexagon și pe dreptunghi, în afară și înăuntru: se taie toate motivele atinse de bisectoare, iar cele rămase complet dincolo pleacă; banda rămâne plină', () => {
  const ingust = [conturDreptunghi(200, 30, 1, 5)];
  const P = poligonRegulat(6, 80), D = poligonRegulat(4, 60);
  for (const C of [P, D]) for (const parte of ['afara', 'inauntru'] as const) {
    const semn = parte === 'afara' ? 1 : -1;
    const r = bun(chenar(C, ingust, null, opt({ parte })));
    const v = C.varfuri.map((x) => x.p);
    const rau = judecaChenarul({ motive: toate(r), contur: { fel: 'convex', varfuri: v }, semn, vmin: 0, vmax: 5, arieBanda: arieBandaConvex(v, 5, semn), tol: 0.02, pas: 0.5, marja: 0.05 });
    assert.deepEqual(rau, [], `${v.length} laturi, ${parte}`);
    for (const lat of r.laturi) for (const m of lat) assert.ok(m.length > 0, 'un motiv gol');
  }
});

test('fără motiv de colț, o linie deschisă a motivului se taie și ea pe bisectoare: niciun punct dincolo, iar capătul ei e pe bisectoare', () => {
  // Motivul: rama 10 × 5 și o linie orizontală prin mijlocul ei.
  const linie: Contur = { inchis: false, varfuri: [{ p: { x: 200, y: 32.5 }, s: LINIE }, { p: { x: 210, y: 32.5 }, s: LINIE }] };
  const r = bun(chenar(conturDreptunghi(0, 0, 100, 60), [conturDreptunghi(200, 30, 10, 5), linie], null, opt({ parte: 'afara' })));
  let capete = 0;
  for (const lat of r.laturi) for (const m of lat) for (const f of m) {
    if (f.inchis) continue;
    for (const { p } of f.varfuri) {
      // În afara dreptunghiului, la 2,5 de o latură; în colț, pe bisectoare (|x − colț| = |y − colț|), nu dincolo.
      const dx = Math.max(-p.x, p.x - 100), dy = Math.max(-p.y, p.y - 60);
      assert.ok(Math.abs(Math.max(dx, dy) - 2.5) < 1e-6, `linia la ${Math.max(dx, dy)} de dreptunghi`);
      if (dx > 1e-9 && dy > 1e-9) { assert.ok(Math.abs(dx - dy) < 1e-6, 'capătul nu e pe bisectoare'); capete++; }
    }
  }
  assert.equal(capete, 8);
});

test('un vârf pus de două ori (un segment fără lungime) nu ascunde colțul: dreptunghiul cu (100, 0) dublat iese ca cel curat, cu colțurile pline', () => {
  const D = conturDreptunghi(0, 0, 100, 60);
  const i = D.varfuri.findIndex((v) => v.p.x === 100 && v.p.y === 0);
  assert.ok(i >= 0);
  const dublat: Contur = { inchis: true, varfuri: [...D.varfuri.slice(0, i + 1), { p: { x: 100, y: 0 }, s: LINIE }, ...D.varfuri.slice(i + 1)] };
  const r = bun(chenar(dublat, MOTIV, null, opt({ parte: 'afara' })));
  assert.deepEqual(r.numere.map((x) => x.n).sort((a, b) => a - b), [7, 7, 11, 11]);
  judeca(r, { fel: 'dreptunghi', x: 0, y: 0, w: 100, h: 60 }, 1, 320 * 5 + 4 * 25);
});

test('o cale care pornește cu o cubică cu mânerul retras în capăt: normala din capăt e (1, 0), din limită; banda [0, 5] × [−100, 0], aria 500', () => {
  const cale: Contur = { inchis: false, varfuri: [{ p: { x: 0, y: 0 }, s: { tip: 'C', c1: { x: 0, y: 0 }, c2: { x: 0, y: -66 } } }, { p: { x: 0, y: -100 }, s: LINIE }] };
  const r = bun(chenar(cale, MOTIV, null, opt({ parte: 'inauntru' })));
  let a = 0;
  for (const fs of toate(r)) for (const f of fs) {
    if (f.inchis) a += Math.abs(arie(poligon(f, 64)));
    for (const q of poligon(f, 64)) assert.ok(q.x > -1e-6 && q.x < 5 + 1e-6 && q.y < 1e-6 && q.y > -100 - 1e-6, `punctul (${q.x}, ${q.y}) iese din bandă`);
  }
  assert.ok(Math.abs(a - 500) < 1e-3, `aria ${a}`);
});

/** Generatorul din sămânță (mulberry32). */
function aleator(samanta: number): () => number {
  let a = samanta >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

test('intrările ciudate ale unei căi, din sămânță: poligoane convexe cu vârfuri dublate și laturi drepte scrise ca cubice degenerate (mânere retrase sau pe latură), în afară și înăuntru, îndoit și rigid; fiecare chenar judecat de oracol ca al poligonului curat', () => {
  for (let samanta = 1; samanta <= 24; samanta++) {
    const rnd = aleator(samanta);
    // Vârfurile pe cercul R = 80, cu golurile între 40° și 150° (cotiturile de cel puțin 40°, peste unghiul colțurilor).
    const unghiuri: number[] = [];
    let u = rnd() * 360;
    for (let rest = 360; rest > 0;) {
      const g = rest <= 150 ? rest : Math.min(150, 40 + rnd() * 110);
      if (rest - g > 0 && rest - g < 40) continue;
      unghiuri.push(u); u += g; rest -= g;
    }
    const v = unghiuri.map((a) => ({ x: 80 * Math.cos((a * Math.PI) / 180), y: 80 * Math.sin((a * Math.PI) / 180) }));
    if (v.length < 3) continue;
    const varfuri: Contur['varfuri'][number][] = [];
    for (let i = 0; i < v.length; i++) {
      const a = v[i]!, b = v[(i + 1) % v.length]!;
      const pe = (t: number) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
      const fel = Math.floor(rnd() * 4);
      const s = fel === 0 ? LINIE
        : fel === 1 ? { tip: 'C' as const, c1: { ...a }, c2: pe(0.2 + rnd() * 0.6) }
        : fel === 2 ? { tip: 'C' as const, c1: pe(0.2 + rnd() * 0.6), c2: { ...b } }
        : { tip: 'C' as const, c1: { ...a }, c2: { ...b } };
      varfuri.push({ p: a, s });
      if (rnd() < 0.3) varfuri.push({ p: { ...b }, s: LINIE });
    }
    const C: Contur = { inchis: true, varfuri };
    for (const parte of ['afara', 'inauntru'] as const) {
      const forma = samanta % 2 === 0 ? 'indoit' : 'rigid';
      const semn = parte === 'afara' ? 1 : -1;
      const r = chenar(C, MOTIV, null, opt({ parte, forma }));
      if (!r.ok) assert.fail(`sămânța ${samanta}, ${parte}, ${forma}: refuz ${r.motiv}`);
      const rau = judecaChenarul({ motive: toate(r), contur: { fel: 'convex', varfuri: v }, semn, vmin: 0, vmax: 5, arieBanda: arieBandaConvex(v, 5, semn), tol: 0.02, pas: 0.9, marja: 0.05 });
      assert.deepEqual(rau, [], `sămânța ${samanta}, ${parte}, ${forma}`);
    }
  }
});

test('o buclă dintr-o singură cubică (capetele în același punct, mânerele departe) are lungime: nu se scoate ca un segment fără lungime', () => {
  const bucla: Contur = { inchis: true, varfuri: [{ p: { x: 0, y: 0 }, s: { tip: 'C', c1: { x: 300, y: -150 }, c2: { x: 300, y: 150 } } }] };
  const r = chenar(bucla, MOTIV, null, opt({ parte: 'afara', forma: 'rigid' }));
  assert.ok(r.ok || r.motiv !== 'contur', 'refuz `contur` pe o buclă cu lungime');
  const nimic: Contur = { inchis: true, varfuri: [{ p: { x: 0, y: 0 }, s: { tip: 'C', c1: { x: 0, y: 0 }, c2: { x: 0, y: 0 } } }] };
  assert.deepEqual(chenar(nimic, MOTIV, null, opt()), { ok: false, motiv: 'contur' });
});

/** Laturile (x, y) ale unui dreptunghi cu latura din dreapta o cubică curbă cu mânerul retras în (100, 0) (recenzia lotului a-1…a-4). */
function cuCubicaRetrasa(): Contur {
  return {
    inchis: true,
    varfuri: [
      { p: { x: 0, y: 0 }, s: LINIE },
      { p: { x: 100, y: 0 }, s: { tip: 'C', c1: { x: 100, y: 0 }, c2: { x: 130, y: 50 } } },
      { p: { x: 100, y: 100 }, s: LINIE },
      { p: { x: 0, y: 100 }, s: LINIE },
    ],
  };
}

/** Distanța euclidiană de la q la un contur dat ca poligon des (eșantioanele lui), cu semn: negativă înăuntru. */
function distantaPoligon(q: { x: number; y: number }, p: readonly { x: number; y: number }[]): number {
  let d = Infinity, inauntru = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const a = p[j]!, b = p[i]!;
    const dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy;
    const t = l2 > 0 ? Math.max(0, Math.min(1, ((q.x - a.x) * dx + (q.y - a.y) * dy) / l2)) : 0;
    d = Math.min(d, Math.hypot(q.x - a.x - t * dx, q.y - a.y - t * dy));
    if ((a.y > q.y) !== (b.y > q.y) && q.x < a.x + ((q.y - a.y) * dx) / dy) inauntru = !inauntru;
  }
  return inauntru ? -d : d;
}

/**
 * Judecata unui chenar fără motiv de colț pe un contur oarecare: nicio formă nu iese din bandă, adică distanța euclidiană la
 * contur e cel puțin vmin și cel mult vmax, iar la un colț din afară (punctul cel mai apropiat e chiar vârful), cel mult
 * vmax / cos(φ / 2), φ cotitura acelui colț (teșitura); fiecare punct al benzii euclidiene e într-un singur motiv.
 */
function judecaPeContur(r: Extract<RezultatChenar, { ok: true }>, C: Contur, semn: 1 | -1, vmin: number, vmax: number, tol = 0.02): string[] {
  const rau: string[] = [];
  const N = 128;
  const p = poligon(C as unknown as FormaJson, N);
  const poli = toate(r).map((fs) => fs.filter((f) => f.inchis).map((f) => poligon(f, 48)));
  // Vârfurile conturului și cotitura fiecăruia, din eșantioanele vecine.
  const varfuri = C.varfuri.map((_, i) => {
    const V = p[i * N]!, A = p[(i * N - 1 + p.length) % p.length]!, B = p[(i * N + 1) % p.length]!;
    const t1 = Math.atan2(V.y - A.y, V.x - A.x), t2 = Math.atan2(B.y - V.y, B.x - V.x);
    let phi = Math.abs(t2 - t1); if (phi > Math.PI) phi = 2 * Math.PI - phi;
    return { V, phi };
  });
  for (const fs of poli) for (const q of fs.flat()) {
    const d = distantaPoligon(q, p), v = semn * d;
    let sus = vmax + tol;
    if (semn === 1) for (const { V, phi } of varfuri) if (Math.hypot(q.x - V.x, q.y - V.y) <= Math.abs(d) + 1e-9) sus = Math.max(sus, vmax / Math.cos(phi / 2) + tol);
    if (v < vmin - tol || v > sus) { rau.push(`un punct la ${v.toFixed(4)} de contur (cel mult ${sus.toFixed(4)})`); break; }
  }
  let k = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
  for (const q of p) k = { minX: Math.min(k.minX, q.x), minY: Math.min(k.minY, q.y), maxX: Math.max(k.maxX, q.x), maxY: Math.max(k.maxY, q.y) };
  let goluri = 0, dubluri = 0;
  const cutii = poli.map((fs) => fs.map((pp) => {
    let c = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
    for (const q of pp) c = { x0: Math.min(c.x0, q.x), y0: Math.min(c.y0, q.y), x1: Math.max(c.x1, q.x), y1: Math.max(c.y1, q.y) };
    return c;
  }));
  for (let y = k.minY - vmax; y < k.maxY + vmax; y += 1.1) for (let x = k.minX - vmax; x < k.maxX + vmax; x += 1.1) {
    const q = { x, y }, v = semn * distantaPoligon(q, p);
    if (v < vmin + 0.1 || v > vmax - 0.1) continue;
    let n = 0, lang = false;
    for (let fi = 0; fi < poli.length; fi++) for (let pi = 0; pi < poli[fi]!.length; pi++) {
      const pp = poli[fi]![pi]!, c = cutii[fi]![pi]!;
      if (x < c.x0 - 0.1 || x > c.x1 + 0.1 || y < c.y0 - 0.1 || y > c.y1 + 0.1) continue;
      for (let i = 0; i < pp.length && !lang; i++) {
        const a = pp[i]!, b = pp[(i + 1) % pp.length]!;
        const dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy || 1;
        const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / l2));
        if (Math.hypot(x - a.x - t * dx, y - a.y - t * dy) < 0.05) lang = true;
      }
      let ins = false;
      for (let i = 0, j = pp.length - 1; i < pp.length; j = i++) {
        const a = pp[j]!, b = pp[i]!;
        if ((a.y > y) !== (b.y > y) && x < a.x + ((y - a.y) * (b.x - a.x)) / (b.y - a.y)) ins = !ins;
      }
      if (ins) n++;
    }
    if (lang) continue;
    if (n === 0) goluri++;
    if (n > 1) dubluri++;
  }
  if (goluri > 0) rau.push(`${goluri} puncte ale benzii în niciun motiv`);
  if (dubluri > 0) rau.push(`${dubluri} puncte în mai multe motive`);
  return rau;
}

test('o latură curbă cu mânerul retras în colț, cu motivul îndoit: în afară, chenarul iese bun (fără pinten), în bandă și fără goluri; înăuntru, curbura nemărginită din capăt pliază banda cu peste toleranță, deci refuz `pliu`', () => {
  const r = bun(chenar(cuCubicaRetrasa(), MOTIV, null, opt({ parte: 'afara' })));
  assert.ok(r.abatere <= OPTIUNI_CHENAR.toleranta, `abaterea ${r.abatere}`);
  assert.deepEqual(judecaPeContur(r, cuCubicaRetrasa(), 1, 0, 5), []);
  // Înăuntru: κ ≈ 0,0013 / t lângă capăt, deci |κ| · 5 > 0,9 până la t ≈ 0,007, unde coarda ar devia cu ~0,008 mm (> 0,005).
  assert.deepEqual(chenar(cuCubicaRetrasa(), MOTIV, null, opt({ parte: 'inauntru' })), { ok: false, motiv: 'pliu' });
  // Cu toleranța 0,015, coarda se întinde peste pliu (cât abaterea rămâne sub jumătate din toleranță), iar aceeași latură
  // iese bună și înăuntru; doar cu coarda pragului de un sfert, ar ieși `pliu` până la 0,02.
  const r2 = bun(chenar(cuCubicaRetrasa(), MOTIV, null, opt({ parte: 'inauntru', toleranta: 0.015 })));
  assert.deepEqual(judecaPeContur(r2, cuCubicaRetrasa(), -1, 0, 5, 0.025), []);
});

test('banda mai înaltă decât jumătate din lățime, înăuntru (dreptunghiul 100 × 6, motivul de 5): laturile opuse s-ar suprapune, refuz `banda`', () => {
  assert.deepEqual(chenar(conturDreptunghi(0, 0, 100, 6), MOTIV, null, opt({ parte: 'inauntru' })), { ok: false, motiv: 'banda' });
  assert.ok(chenar(conturDreptunghi(0, 0, 100, 12), MOTIV, null, opt({ parte: 'inauntru' })).ok);
});

test('intrările ciudate, din sămânță, cu laturi curbe: cubice cu un mâner retras, bombate în afară, pe poligoane convexe, în afară și înăuntru, cu motivul îndoit (rigidul nu ține banda pe curbe, prin alegere); fiecare chenar bun e în bandă și fără goluri, sau refuzat, niciodată stricat', () => {
  let bune = 0;
  for (let samanta = 101; samanta <= 116; samanta++) {
    const rnd = aleator(samanta);
    const unghiuri: number[] = [];
    let u = rnd() * 360;
    for (let rest = 360; rest > 0;) {
      const g = rest <= 140 ? rest : Math.min(140, 50 + rnd() * 90);
      if (rest - g > 0 && rest - g < 50) continue;
      unghiuri.push(u); u += g; rest -= g;
    }
    const v = unghiuri.map((a) => ({ x: 80 * Math.cos((a * Math.PI) / 180), y: 80 * Math.sin((a * Math.PI) / 180) }));
    const varfuri: Contur['varfuri'][number][] = [];
    for (let i = 0; i < v.length; i++) {
      const a = v[i]!, b = v[(i + 1) % v.length]!;
      const l = Math.hypot(b.x - a.x, b.y - a.y), nx = (b.y - a.y) / l, ny = -(b.x - a.x) / l;
      const umflat = 2 + rnd() * 3, t = 0.3 + rnd() * 0.4;
      const m = { x: a.x + (b.x - a.x) * t + umflat * nx, y: a.y + (b.y - a.y) * t + umflat * ny };
      const fel = Math.floor(rnd() * 3);
      const s = fel === 0 ? LINIE : fel === 1 ? { tip: 'C' as const, c1: { ...a }, c2: m } : { tip: 'C' as const, c1: m, c2: { ...b } };
      varfuri.push({ p: a, s });
    }
    const C: Contur = { inchis: true, varfuri };
    for (const parte of ['afara', 'inauntru'] as const) {
      const r = chenar(C, MOTIV, null, opt({ parte, unghiColt: 15 }));
      if (!r.ok) { assert.ok(['pliu', 'varf', 'banda', 'abatere'].includes(r.motiv), `sămânța ${samanta}: refuz ${r.motiv}`); continue; }
      bune++;
      assert.ok(r.abatere <= OPTIUNI_CHENAR.toleranta + 1e-12, `sămânța ${samanta}: abaterea ${r.abatere}`);
      assert.deepEqual(judecaPeContur(r, C, parte === 'afara' ? 1 : -1, 0, 5), [], `sămânța ${samanta}, ${parte}`);
    }
  }
  assert.ok(bune >= 24, `doar ${bune} chenare bune din 32`);
});

test('un motiv de colț mic într-un colț dinăuntru ascuțit (triunghiul, 60°): benzile laturilor s-ar suprapune lângă colț, refuz `banda`', () => {
  // Lângă vârf, pe bisectoare, între 5,77 și 10 mm de el, un punct e în ambele benzi, iar motivul de colț 6 × 3 nu-l acoperă.
  assert.deepEqual(chenar(poligonRegulat(3, 80), MOTIV, [conturDreptunghi(300, 30, 6, 3)], opt({ parte: 'inauntru' })), { ok: false, motiv: 'banda' });
});

test('garda benzii, pe ieșiri stricate anume: un motiv mutat afară din bandă, o cubică bombată între vârfuri bune, doi motive încrucișate fără vârfuri unul în altul; banda curată trece', () => {
  const G = { seg: [{ a: { x: 0, y: 0 }, b: { x: 100, y: 0 }, s: LINIE }], par: [0, 1], lung: [0, 100], lungime: 100, mediaY: 0 };
  const lin = (pts: { x: number; y: number }[]): FormaIesita => ({ inchis: true, varfuri: pts.map((p) => ({ p, s: { tip: 'L' } })) });
  const dr = (x0: number, y0: number, x1: number, y1: number): FormaIesita => lin([{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }]);
  const latura = (motive: { u0: number; u1: number; forme: FormaIesita[] }[]) => [{ G, t0: 0, t1: 0, inchisa: false, motive }];
  // Curat: două motive alăturate, [0, 10] × [0, 5] și [10, 20] × [0, 5].
  assert.equal(inBanda(latura([{ u0: 0, u1: 10, forme: [dr(0, 0, 10, 5)] }, { u0: 10, u1: 20, forme: [dr(10, 0, 20, 5)] }]), [], 0, 5, 0.01), true);
  // Mutat cu 2 mm în sus: iese din bandă.
  assert.equal(inBanda(latura([{ u0: 0, u1: 10, forme: [dr(0, 2, 10, 7)] }]), [], 0, 5, 0.01), false);
  // Vârfurile în bandă, dar latura de sus o cubică bombată până la y ≈ 8.
  const bombat: FormaIesita = { inchis: true, varfuri: [
    { p: { x: 0, y: 0 }, s: { tip: 'L' } }, { p: { x: 10, y: 0 }, s: { tip: 'L' } },
    { p: { x: 10, y: 5 }, s: { tip: 'C', c1: { x: 7, y: 9 }, c2: { x: 3, y: 9 } } }, { p: { x: 0, y: 5 }, s: { tip: 'L' } },
  ] };
  assert.equal(inBanda(latura([{ u0: 0, u1: 10, forme: [bombat] }]), [], 0, 5, 0.01), false);
  // Două motive încrucișate (un plus): niciun vârf al unuia în celălalt, doar punctele de pe laturi.
  assert.equal(inBanda(latura([{ u0: 0, u1: 20, forme: [dr(0, 2, 20, 3)] }, { u0: 9, u1: 11, forme: [dr(9, 0, 11, 5)] }]), [], 0, 5, 0.01), false);
});

test('tangenta din limită, direct: la capătul retras al unei cubice, `tangentaCapat` și `laLungime` dau direcția spre mânerul celălalt, nu (1, 0)', () => {
  const g = { a: { x: 0, y: 0 }, b: { x: 0, y: -100 }, s: { tip: 'C' as const, c1: { x: 0, y: 0 }, c2: { x: 0, y: -66 } } };
  const t = tangentaCapat(g, 0);
  assert.ok(Math.abs(t.x) < 1e-6 && Math.abs(t.y + 1) < 1e-6, `tangentaCapat ${JSON.stringify(t)}`);
  const G = ghidDinSegmente([g]);
  assert.ok(G);
  const c = laLungime(G, 0);
  assert.ok(Math.abs(c.t.x) < 1e-6 && Math.abs(c.t.y + 1) < 1e-6, `laLungime ${JSON.stringify(c.t)}`);
});
