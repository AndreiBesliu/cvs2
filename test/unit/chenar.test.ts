/**
 * Chenarul vectorial (ADR 0187, felia 10.8↑a-1): numărul motivelor pe latură, umplerea, îndoit și rigid, colțurile și
 * refuzurile, cu valorile pe hârtie și judecate de oracolul independent (`test/oracles/chenar.ts`).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { conturCerc, conturDreptunghi, LINIE, type Contur } from '../../src/geom/contur.ts';
import { chenar, OPTIUNI_CHENAR, type OptiuniChenar, type RezultatChenar } from '../../src/model/chenar.ts';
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

test('fără motiv de colț, în afară: laturile se întâlnesc în colțuri, fără suprapuneri; colțurile goale', () => {
  const r = bun(chenar(conturDreptunghi(0, 0, 100, 60), MOTIV, null, opt({ parte: 'afara' })));
  assert.equal(r.colturi.length, 0);
  judeca(r, { fel: 'dreptunghi', x: 0, y: 0, w: 100, h: 60 }, 1, 320 * 5, true);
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
