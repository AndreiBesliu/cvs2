/**
 * Felia 20.2↑a-4, `fundDecupare` (ADR 0352 §3): pe decuparea 3D, lemnul legat de placă e doar cel legat de marginea foii prin
 * lemn gros cel puțin cât freza: miezul (celulele de lemn legat cu discul de rază D / 2 fără nicio celulă tăiată), umplut din
 * marginea grilei, apoi lărgit înapoi cu D / 2. Probele: o insulă legată de restul foii printr-o punte de lemn (gâtul), o fâșie
 * între tăietură și marginea foii, lemnul de lângă o tăietură dreaptă, și o comparație cu forța brută pe grile mici, din
 * sămânță.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fundDecupare } from '../../src/cam/urechiDecupare.ts';
import { FUND_LEGAT, FUND_TAIAT, type FundLemn } from '../../src/cam/urechiLemn.ts';

const CEL = 0.25, D = 6;

/** O foaie de `l × h` mm cu celula `CEL`, cu valoarea fiecărei celule dată de `v(x, y)` (centrul ei, în mm). */
function foaie(l: number, h: number, v: (x: number, y: number) => number): FundLemn {
  const nx = Math.round(l / CEL), ny = Math.round(h / CEL), s = new Uint8Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) s[j * nx + i] = v((i + 0.5) * CEL, (j + 0.5) * CEL);
  return { s, nx, ny, celula: CEL };
}
const la = (f: FundLemn, x: number, y: number): number => f.s[Math.floor(y / CEL) * f.nx + Math.floor(x / CEL)] ?? FUND_TAIAT;

/**
 * Foaia 80 × 60 cu o insulă 20 × 20 la (30, 20) înconjurată de o tăietură lată de D, cu o punte de lemn lată de `g` mm peste
 * tăietura din stânga, pe mijlocul insulei. Fundul „vechi” (fără regula grosimii) are insula legată prin punte.
 */
function insula(g: number): FundLemn {
  return foaie(80, 60, (x, y) => {
    const inInsula = x >= 30 && x < 50 && y >= 20 && y < 40;
    const inTaietura = !inInsula && x >= 30 - D && x < 50 + D && y >= 20 - D && y < 40 + D;
    const inPunte = x < 30 && Math.abs(y - 30) < g / 2;
    return inTaietura && !inPunte ? FUND_TAIAT : FUND_LEGAT;
  });
}

for (const g of [0.5, 0.75, 2, 5.5]) {
  test(`insula legată printr-o punte de ${g} mm (sub D): nu mai e legată`, () => {
    const f = fundDecupare(insula(g), D);
    assert.equal(la(insula(g), 40, 30), FUND_LEGAT);
    assert.notEqual(la(f, 40, 30), FUND_LEGAT);
    assert.notEqual(la(f, 31, 21), FUND_LEGAT);
    assert.equal(la(f, 10, 10), FUND_LEGAT, 'restul foii rămâne legat');
    assert.equal(la(f, 30 - D - 0.2, 30), FUND_LEGAT, 'lemnul foii de lângă tăietură rămâne legat');
  });
}
for (const g of [6.5, 8]) {
  test(`insula legată printr-o punte de ${g} mm (peste D): rămâne legată, până la marginea ei; colțurile ascuțite, nu`, () => {
    const f = fundDecupare(insula(g), D);
    for (const [x, y] of [[40, 30], [30.1, 30], [49.9, 30], [40, 20.1], [40, 39.9], [30.1, 23.1], [46.9, 39.9]] as const) assert.equal(la(f, x, y), FUND_LEGAT, `(${x}, ${y})`);
    // Un colț ascuțit al lemnului e mai îngust decât freza: discul de rază D / 2 nu încape în el (deschiderea rotunjește
    // colțul cu D / 2), deci nu ține o ureche. E de partea sigură: doar mai puține locuri bune.
    for (const [x, y] of [[30.1, 20.1], [49.9, 39.9]] as const) assert.notEqual(la(f, x, y), FUND_LEGAT, `colțul (${x}, ${y})`);
  });
}

test('fâșia de 0,5 mm dintre tăietură și marginea foii nu e legată; cea de la colțul foii, unde lemnul e gros, da', () => {
  // Foaia 43 × 43; piesa 30 × 30 la (6,5; 6,5), de lemn nelegat (0); tăietura lată de D în jurul ei, colțurile rotunde.
  const f0 = foaie(43, 43, (x, y) => {
    const dx = Math.max(6.5 - x, 0, x - 36.5), dy = Math.max(6.5 - y, 0, y - 36.5), d = Math.hypot(dx, dy);
    return d === 0 ? 0 : d < D ? FUND_TAIAT : FUND_LEGAT;
  });
  const f = fundDecupare(f0, D);
  for (const [x, y] of [[21.5, 0.2], [0.2, 21.5], [21.5, 42.8], [42.8, 21.5]] as const) {
    assert.equal(la(f0, x, y), FUND_LEGAT);
    assert.notEqual(la(f, x, y), FUND_LEGAT, `(${x}, ${y})`);
  }
  assert.equal(la(f, 0.2, 0.2), FUND_LEGAT, 'colțul foii: lemnul e gros acolo');
  assert.equal(la(f, 21.5, 21.5), 0, 'piesa rămâne nelegată');
});

test('lemnul de lângă o tăietură dreaptă, într-o foaie plină: legat până la tăietură; tăietura rămâne tăiată', () => {
  const f0 = foaie(60, 40, (x) => (x >= 27 && x < 33 ? FUND_TAIAT : FUND_LEGAT));
  const f = fundDecupare(f0, D);
  for (let k = 0; k < f.s.length; k++) assert.equal(f.s[k], f0.s[k], `celula ${k}`);
});

/** Forța brută, direct din definiție: discul de rază D / 2 (pe centrele celulelor), umplerea, lărgirea. */
function brut(f: FundLemn, d: number): Uint8Array {
  const { s, nx, ny, celula } = f, r = d / 2 / celula, r2 = r * r, ri = Math.ceil(r), N = nx * ny;
  const miez = new Uint8Array(N);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    if (s[j * nx + i] !== FUND_LEGAT) continue;
    let gros = true;
    for (let b = -ri; b <= ri && gros; b++) for (let a = -ri; a <= ri; a++) {
      if (a * a + b * b >= r2 - 1e-9) continue;
      const ii = i + a, jj = j + b;
      if (ii >= 0 && jj >= 0 && ii < nx && jj < ny && s[jj * nx + ii] === FUND_TAIAT) { gros = false; break; }
    }
    if (gros) miez[j * nx + i] = 1;
  }
  const atins = new Uint8Array(N), coada: number[] = [];
  const pune = (k: number): void => { if (miez[k] && !atins[k]) { atins[k] = 1; coada.push(k); } };
  for (let i = 0; i < nx; i++) { pune(i); pune((ny - 1) * nx + i); }
  for (let j = 0; j < ny; j++) { pune(j * nx); pune(j * nx + nx - 1); }
  while (coada.length > 0) {
    const k = coada.pop()!, i = k % nx;
    if (i > 0) pune(k - 1);
    if (i < nx - 1) pune(k + 1);
    if (k >= nx) pune(k - nx);
    if (k < (ny - 1) * nx) pune(k + nx);
  }
  const out = new Uint8Array(N);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i, v = s[k]!;
    if (v !== FUND_LEGAT) { out[k] = v; continue; }
    let aproape = false;
    for (let b = -ri; b <= ri && !aproape; b++) for (let a = -ri; a <= ri; a++) {
      if (a * a + b * b > r2 + 1e-9) continue;
      const ii = i + a, jj = j + b;
      if (ii >= 0 && jj >= 0 && ii < nx && jj < ny && atins[jj * nx + ii]) { aproape = true; break; }
    }
    out[k] = aproape ? FUND_LEGAT : 0;
  }
  return out;
}

test('pe grile mici, din sămânță (tăieturi-dreptunghi și discuri, lemn nelegat): la fel cu forța brută', () => {
  let x = 20250102;
  const rnd = (): number => { x = (x * 1103515245 + 12345) >>> 0; return x / 4294967296; };
  for (let caz = 0; caz < 40; caz++) {
    const l = 20 + Math.floor(rnd() * 20), h = 20 + Math.floor(rnd() * 20);
    const taieturi = Array.from({ length: 1 + Math.floor(rnd() * 5) }, () => {
      const cx = rnd() * l, cy = rnd() * h, w = 0.5 + rnd() * 8, hh = 0.5 + rnd() * 8, disc = rnd() < 0.3;
      return (px: number, py: number): boolean => (disc ? Math.hypot(px - cx, py - cy) < w / 2 : Math.abs(px - cx) < w / 2 && Math.abs(py - cy) < hh / 2);
    });
    const lemn = rnd() < 0.5 ? null : { cx: rnd() * l, cy: rnd() * h, r: 1 + rnd() * 5 };
    const f0 = foaie(l, h, (px, py) => (taieturi.some((t) => t(px, py)) ? FUND_TAIAT : lemn && Math.hypot(px - lemn.cx, py - lemn.cy) < lemn.r ? 0 : FUND_LEGAT));
    const d = 2 + rnd() * 6;
    const f = fundDecupare(f0, d), b = brut(f0, d);
    let dif = 0;
    for (let k = 0; k < b.length; k++) if (b[k] !== f.s[k]) dif++;
    assert.equal(dif, 0, `cazul ${caz} (d = ${d.toFixed(2)}): ${dif} celule diferite`);
  }
});

test('fundul rezultat se ține minte pe fund și pe freză', () => {
  const f0 = insula(8);
  assert.equal(fundDecupare(f0, D), fundDecupare(f0, D));
  assert.notEqual(fundDecupare(f0, D), fundDecupare(f0, 4));
});
