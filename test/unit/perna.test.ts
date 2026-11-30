/**
 * Raised Round, perna ridicată cu înălțimea din distanță (ADR 0306 §4, precizarea din 30.11; felia 16.B↑e-1), pe hârtie și pe
 * oracolul simulării, scrisă înaintea lucrării. σ e distanța cu semn la contur (pozitivă în regiune); w = w(H), lățimea secțiunii
 * până la H. Adâncimea țintei: min(H, S(w − σ)) pentru 0 < σ < w, 0 pentru σ ≥ w, H pe bandă (−M ≤ σ ≤ 0), 0 dincolo de ea.
 * Freza merge pe inele la δ (cu semn), la Z(δ) = max pe r în [0, R] de T(δ + r) − h(r), T fiind minus adâncimea (−H pe σ ≤ 0).
 *
 * - Ținta și lățimea pe hârtie: V-ul, sfertul de cerc convex (perna) și concav, linia frântă, peretele vertical la contur.
 * - Cota pe inel pe hârtie (plata, V-ul pe același unghi, bila pe 45°) și față de o căutare densă, niciodată sub ea.
 * - Programul, pe oracol: nimic sub țintă; creasta pe peretele pernei cât pe hârtie; vârful pernei și foaia de dincolo de bandă
 *   neatinse; banda la −H; perna rotundă; o parte mai îngustă decât 2w (creasta tot iese, cu creasta inelelor); o gaură a
 *   insulei, coborâtă toată; fiecare trecere scoate cel mult pasul.
 * - Inelele (ultimul la −(M − R), δ_H, ordinea pe trecere), sensul (întors față de teșire), refuzurile; perna adâncită pe
 *   distanță e chiar teșirea.
 * - Freza dreaptă pe bandă (16.B↑e-2): pe fiecare nivel L, buzunarul ei în {−M ≤ σ ≤ w − w(L) − 0,002}; banda plată la −H,
 *   fiecare nivel cel mult pasul, foaia de dincolo neatinsă; freza pernei coboară pe bandă doar unde ea n-ajunge; când nu
 *   încape în bandă, avertismentul, iar banda o face freza pernei.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { adancimePerna, cotaPerna, latimePerna, traseuPerna, type ParametriPerna } from '../../src/cam/perna.ts';
import { PRAG_COTA, traseuTesire, type SculaTesire, type SectiuneTesire } from '../../src/cam/tesire.ts';
import { arieCuSemn } from '../../src/geom/contur.ts';
import { conturDreptunghi, type Contur } from '../../src/geom/conturBaza.ts';
import type { Miscare } from '../../src/ir/ir.ts';
import { judeca, type GrilaOracol, type SculaOracol } from '../oracles/simulare.ts';

const aproape = (a: number, b: number, tol = 1e-9): boolean => Math.abs(a - b) <= tol;
/** Cota pe inel față de cea de pe hârtie: niciodată sub ea, cel mult `PRAG_COTA` peste. */
const cota = (z: number, hartie: number): boolean => z >= hartie - 1e-9 && z <= hartie + PRAG_COTA;
const V90: SectiuneTesire = { fel: 'v', unghi: 90 };
const DOM4: SectiuneTesire = { fel: 'rotund', raza: 4, spre: 'convex' };
const PLATA6: SculaTesire = { diametru: 6 };
const BILA6: SculaTesire = { diametru: 6, forma: { tip: 'bila' } };
const V90_20: SculaTesire = { diametru: 20, forma: { tip: 'v', unghi: 90 } };
const TOR6: SculaTesire = { diametru: 6, forma: { tip: 'toroidala', raza: 1 } };
const PROFIL8: SculaTesire = { diametru: 8, forma: { tip: 'profil', puncte: [[0, 0], [1, 0], [3, 1.5], [4, 6]] } };

// ── Ținta ─────────────────────────────────────────────────────────────────────────────────────────────────────────────

test('ținta pernei pe hârtie: secțiunea oglindită de la fața insulei, banda la H până la margine, foaia dincolo', () => {
  // V90, H = 4: w = 4, adâncimea 4 − σ pe perete.
  assert.ok(aproape(latimePerna(V90, 4), 4));
  assert.ok(aproape(latimePerna({ fel: 'v', unghi: 60 }, 2), 2 * Math.tan(Math.PI / 6), 1e-12));
  assert.ok(aproape(adancimePerna(V90, 4, 7, 1), 3));
  assert.ok(aproape(adancimePerna(V90, 4, 7, 3.9), 0.1, 1e-12));
  assert.equal(adancimePerna(V90, 4, 7, 4), 0);
  assert.equal(adancimePerna(V90, 4, 7, 6), 0);
  assert.equal(adancimePerna(V90, 4, 7, 0), 4, 'pe contur, fundul benzii');
  assert.equal(adancimePerna(V90, 4, 7, -3), 4);
  assert.equal(adancimePerna(V90, 4, 7, -7), 4, 'marginea benzii e a ei');
  assert.equal(adancimePerna(V90, 4, 7, -7.01), 0, 'dincolo de bandă, foaia rămâne');
  // Sfertul de cerc convex de rază H: perna urcă vertical de la contur și ajunge plată la σ = H (√(r² − (r − σ)²) peste fund).
  assert.ok(aproape(latimePerna(DOM4, 4), 4));
  assert.ok(aproape(4 - adancimePerna(DOM4, 4, 7, 1), Math.sqrt(16 - 9), 1e-12));
  assert.ok(aproape(4 - adancimePerna(DOM4, 4, 7, 3), Math.sqrt(15), 1e-12));
  assert.equal(adancimePerna(DOM4, 4, 7, 4), 0);
  // Convex de rază 2 sub H = 5: w = 2; muchia rotunjită până la 2 mm sub față, apoi peretele vertical până la fund, la contur.
  const mic: SectiuneTesire = { fel: 'rotund', raza: 2, spre: 'convex' };
  assert.ok(aproape(latimePerna(mic, 5), 2));
  assert.ok(aproape(adancimePerna(mic, 5, 7, 1), 2 - Math.sqrt(3), 1e-12));
  assert.ok(aproape(adancimePerna(mic, 5, 7, 0.001), 2 - Math.sqrt(4 - 1.999 ** 2), 1e-9));
  assert.equal(adancimePerna(mic, 5, 7, 0), 5);
  // Concav (muchia scobită): adâncimea √(r² − (r − x)²) la x = w − σ.
  assert.ok(aproape(adancimePerna({ fel: 'rotund', raza: 4, spre: 'concav' }, 4, 7, 1), Math.sqrt(15), 1e-12));
  // Linia frântă, H = 3: w = 4 (pe bucata (3, 2)–(5, 4)); pe pasul vertical de la x = 3, partea de sus (ținta sigură).
  const frant: SectiuneTesire = { fel: 'puncte', puncte: [[0, 0], [1, 1], [3, 1], [3, 2], [5, 4]] };
  assert.ok(aproape(latimePerna(frant, 3), 4));
  assert.ok(aproape(adancimePerna(frant, 3, 7, 1), 1));
  assert.ok(aproape(adancimePerna(frant, 3, 7, 0.5), 2.5));
  assert.ok(aproape(adancimePerna(frant, 3, 7, 3.5), 0.5));
});

// ── Cota pe inel ───────────────────────────────────────────────────────────────────────────────────────────────────────

test('cota pe inel pe hârtie: freza plată, V-ul pe același unghi, bila pe un perete la 45°', () => {
  // Plata Ø6: ținta cea mai înaltă sub ea e la marginea discului spre creastă, Z = T(δ + 3).
  assert.ok(cota(cotaPerna(PLATA6, V90, 4, 0), -1));
  assert.equal(cotaPerna(PLATA6, V90, 4, 1), 0);
  assert.ok(cota(cotaPerna(PLATA6, V90, 4, -2), -3));
  assert.ok(cota(cotaPerna(PLATA6, V90, 4, -3), -4));
  assert.ok(cota(cotaPerna(PLATA6, V90, 4, -5), -4));
  // V90 pe un perete la 45°: conul stă pe perete, Z = −(4 − δ); de la contur în afară, fundul.
  assert.ok(cota(cotaPerna(V90_20, V90, 4, 2), -2));
  assert.ok(cota(cotaPerna(V90_20, V90, 4, 0), -4));
  assert.ok(cota(cotaPerna(V90_20, V90, 4, -2), -4));
  // Bila Ø6 pe 45°: tangentă la r = R/√2, Z = −7 + δ + 3√2, cât punctul de contact e pe perete; lângă creastă stă pe muchie.
  assert.ok(cota(cotaPerna(BILA6, V90, 4, 1), -7 + 1 + 3 * Math.SQRT2));
  assert.ok(cota(cotaPerna(BILA6, V90, 4, -1), -7 - 1 + 3 * Math.SQRT2));
  assert.ok(cota(cotaPerna(BILA6, V90, 4, 3.5), -(3 - Math.sqrt(8.75))));
  assert.equal(cotaPerna(BILA6, V90, 4, 4), 0, 'la creastă, nimic');
});

test('cota pe inel: marginea de sus a unei căutări dese, niciodată sub ea, pentru fiecare freză și secțiune', () => {
  const sectiuni: SectiuneTesire[] = [
    V90, { fel: 'v', unghi: 60 }, DOM4, { fel: 'rotund', raza: 3, spre: 'convex' }, { fel: 'rotund', raza: 4, spre: 'concav' },
    { fel: 'puncte', puncte: [[0, 0], [1, 1], [3, 1], [3, 2], [5, 4]] },
  ];
  const h = (s: SculaTesire, r: number): number => {
    const R = s.diametru / 2, f = s.forma;
    if (f?.tip === 'bila') return R - Math.sqrt(Math.max(0, R * R - r * r));
    if (f?.tip === 'toroidala') { const a = R - f.raza; return r <= a ? 0 : f.raza - Math.sqrt(Math.max(0, f.raza ** 2 - (r - a) ** 2)); }
    if (f?.tip === 'v') return r / Math.tan((f.unghi * Math.PI) / 360);
    if (f?.tip === 'profil') {
      const p = f.puncte;
      for (let k = 0; k + 1 < p.length; k++) {
        const [ra, ha] = p[k]!, [rb, hb] = p[k + 1]!;
        if (r <= rb) return ha + ((hb - ha) * (r - ra)) / (rb - ra);
      }
      return p[p.length - 1]![1];
    }
    return 0;
  };
  const H = 4;
  for (const s of [PLATA6, BILA6, V90_20, TOR6, PROFIL8]) {
    const R = s.diametru / 2;
    for (const sec of sectiuni) {
      for (const delta of [-3, -1.5, -0.4, 0, 0.3, 1, 2.2, 3.7, 6]) {
        let dens = -Infinity;
        for (let i = 0; i <= 20000; i++) {
          const r = (R * i) / 20000;
          const sigma = delta + r;
          dens = Math.max(dens, -(sigma <= 0 ? H : adancimePerna(sec, H, 100, sigma)) - h(s, r));
        }
        dens = Math.min(0, dens);
        const z = cotaPerna(s, sec, H, delta);
        const eticheta = `${JSON.stringify(s.forma ?? 'plata')} ${JSON.stringify(sec)} δ=${delta}`;
        assert.ok(z >= dens - 1e-9, `${eticheta}: ${z} sub căutarea densă ${dens}`);
        assert.ok(z <= dens + 1e-3, `${eticheta}: ${z}, departe peste ${dens}`);
      }
    }
  }
});

// ── Programul, pe oracol ─────────────────────────────────────────────────────────────────────────────────────────────

const REGIM = { avans: 1000, avansPlonjare: 300, zSigur: 5 };
const M = 6.5;
const P = (x: Partial<ParametriPerna> = {}): ParametriPerna => ({
  contururi: [conturDreptunghi(0, 0, 24, 16, 0)], sectiune: V90, adancime: 4, pas: 2, pasLateral: 0.5, scula: BILA6, sens: 'urcare',
  ...REGIM, perna: { sens: 'ridicat', inaltime: 'distanta', margine: M }, ...x,
});
/** Programul simplu al unor mișcări (pentru prefixe), citit de oracol: G0 / G1 / G2 / G3, absolut, în mm. */
function gcode(m: readonly Miscare[], pana = m.length): string {
  const l = ['G21 G90', 'G0 X0 Y0 Z5'];
  let x = 0, y = 0;
  const f = (v: number) => v.toFixed(5);
  for (const q of m.slice(0, pana)) {
    if (q.tip !== 'rapida' && q.tip !== 'taiere' && q.tip !== 'arc') continue;
    const ax = (['X', 'Y', 'Z'] as const).filter((k) => q.la[k] !== undefined).map((k) => `${k}${f(q.la[k]!)}`).join(' ');
    if (q.tip === 'arc') l.push(`${q.sens === 'orar' ? 'G2' : 'G3'} ${ax} I${f(q.centru.x - x)} J${f(q.centru.y - y)} F${q.avans}`);
    else l.push(`${q.tip === 'rapida' ? 'G0' : 'G1'} ${ax}${q.tip === 'taiere' ? ` F${q.avans}` : ''}`);
    if (q.la.X !== undefined) x = q.la.X;
    if (q.la.Y !== undefined) y = q.la.Y;
  }
  return l.join('\n');
}
/** Distanța cu semn la dreptunghiul (x0, y0, l, h): pozitivă înăuntru. */
function sigmaDreptunghi(x: number, y: number, x0: number, y0: number, l: number, h: number): number {
  const dx = Math.max(x0 - x, x - (x0 + l), 0), dy = Math.max(y0 - y, y - (y0 + h), 0);
  if (dx > 0 || dy > 0) return -Math.hypot(dx, dy);
  return Math.min(x - x0, x0 + l - x, y - y0, y0 + h - y);
}
/** Ținta pernei (ca z) din σ, pe hârtie: V90 (w = H) sau sfertul de cerc convex de rază H. */
function tinta(sigma: number, H: number, sec: 'v90' | 'dom'): number {
  if (sigma < -M) return 0;
  if (sigma <= 0) return -H;
  if (sigma >= H) return 0;
  return sec === 'v90' ? -(H - sigma) : -(H - Math.sqrt(H * H - (H - sigma) ** 2));
}
/** Un sfert al plăcii, cu colțul pernei, jumătăți din laturi, banda și foaia de dincolo (pernele sunt simetrice). */
const G: GrilaOracol = { x0: -7.5, y0: -7.5, latime: 19.5, inaltime: 15.5, celula: 0.1 };
const centru = (k: number, nx: number, g = G): { readonly x: number; readonly y: number } =>
  ({ x: g.x0 + ((k % nx) + 0.5) * g.celula, y: g.y0 + (Math.floor(k / nx) + 0.5) * g.celula });
const BILA_ORACOL: SculaOracol = { tip: 'bila', diametru: 6 };
function simulata(p: ParametriPerna, g = G): { readonly z: Float64Array; readonly marja: number; readonly nx: number } {
  const r = traseuPerna(p);
  if (!r.ok) assert.fail(r.motiv);
  const t = judeca(gcode(r.miscari), g, BILA_ORACOL);
  return { z: Float64Array.from(t.z), marja: t.marja, nx: t.nx };
}

test('perna în V cu bila: nimic sub țintă; creasta pe perete cât pe hârtie; vârful și foaia de dincolo neatinse; banda la −H', () => {
  const { z, marja, nx } = simulata(P());
  const creasta = 3 - Math.sqrt(9 - 0.25 / 2);
  const hs2 = 3 - Math.sqrt(9 - 0.0625);
  let sub = 0, perete = 0, varf = Infinity, foaie = Infinity, bandaMax = -Infinity, nBanda = 0;
  for (let k = 0; k < z.length; k++) {
    const { x, y } = centru(k, nx);
    const s = sigmaDreptunghi(x, y, 0, 0, 24, 16);
    const t = tinta(s, 4, 'v90');
    sub = Math.max(sub, t - z[k]!);
    // Peretele la 45°: departe de colțuri și de racordarea de la fund (bila îl atinge de la σ ≈ 0,88).
    if (s >= 1.2 && s <= 3.3 && x > 6) perete = Math.max(perete, z[k]! - t);
    if (s >= 4.05) varf = Math.min(varf, z[k]!);
    if (s < -M - 0.05) foaie = Math.min(foaie, z[k]!);
    // Fundul benzii, între contactul bilei cu fundul (δ_H ≈ −1,24) și ultimul inel (−(M − R) = −3,5).
    if (s >= -3.5 && s <= -1.3 && x > 0) { bandaMax = Math.max(bandaMax, z[k]!); nBanda++; }
  }
  assert.ok(sub <= marja + 1e-6, `tăiat sub țintă: ${sub.toFixed(5)} mm (marja ${marja.toFixed(5)})`);
  assert.ok(perete <= creasta + marja + 2e-3, `creasta pe perete ${perete.toFixed(5)} mm, pe hârtie ${creasta.toFixed(5)}`);
  assert.ok(varf >= -marja - 1e-6, `vârful pernei atins: ${varf}`);
  assert.ok(foaie >= -marja - 1e-6, `foaia de dincolo de bandă atinsă: ${foaie}`);
  assert.ok(nBanda > 0);
  assert.ok(bandaMax <= -4 + hs2 + marja + 1e-6, `banda urcă la ${bandaMax.toFixed(5)} (creasta pe hârtie ${hs2.toFixed(5)})`);
});

test('perna rotundă (sfertul de cerc convex de rază H) cu bila: nimic sub țintă, vârful plat neatins, peretele aproape de cerc', () => {
  const { z, marja, nx } = simulata(P({ sectiune: DOM4, pasLateral: 0.25 }));
  let sub = 0, perete = 0, varf = Infinity;
  for (let k = 0; k < z.length; k++) {
    const { x, y } = centru(k, nx);
    const s = sigmaDreptunghi(x, y, 0, 0, 24, 16);
    const t = tinta(s, 4, 'dom');
    sub = Math.max(sub, t - z[k]!);
    if (s >= 1 && s <= 3.6 && x > 6) perete = Math.max(perete, z[k]! - t);
    if (s >= 4.05) varf = Math.min(varf, z[k]!);
  }
  assert.ok(sub <= marja + 1e-6, `tăiat sub țintă: ${sub.toFixed(5)} mm`);
  assert.ok(varf >= -marja - 1e-6, `vârful pernei atins: ${varf}`);
  // Pe cercul de rază 4, centrele bilei stau pe cercul de rază 7, la 0,25 mm pe orizontală: de la σ = 1 în sus, contactele sunt
  // la cel mult 0,22 mm unul de altul, deci creasta pe normală sub 0,22²/(8·3) = 0,002; pe verticală, pe peretele cu panta
  // până la 1,13, de cel mult 1,51 ori mai mult. Cu loc pentru celulele oracolului: 0,01.
  assert.ok(perete <= 0.01 + marja, `peretele la ${perete.toFixed(5)} mm peste cerc`);
});

test('o parte mai îngustă decât 2w: creasta ei iese sub față, cu creasta inelelor ca pe una lată', () => {
  // Fâșia 24 × 5: σ cel mult 2,5 < w = 4, deci creasta la −1,5.
  const g: GrilaOracol = { x0: -7.5, y0: -7.5, latime: 19.5, inaltime: 20, celula: 0.1 };
  const { z, marja, nx } = simulata(P({ contururi: [conturDreptunghi(0, 0, 24, 5, 0)] }), g);
  const creasta = 3 - Math.sqrt(9 - 0.25 / 2);
  let sub = 0, perete = 0, crestaMax = -Infinity;
  for (let k = 0; k < z.length; k++) {
    const { x, y } = centru(k, nx, g);
    const s = sigmaDreptunghi(x, y, 0, 0, 24, 5);
    const t = tinta(s, 4, 'v90');
    sub = Math.max(sub, t - z[k]!);
    if (s >= 1.2 && x > 6) perete = Math.max(perete, z[k]! - t);
    if (s >= 2.4 && x > 6) crestaMax = Math.max(crestaMax, z[k]!);
  }
  assert.ok(sub <= marja + 1e-6, `tăiat sub țintă: ${sub.toFixed(5)} mm`);
  assert.ok(perete <= creasta + marja + 2e-3, `pe fâșie, peretele la ${perete.toFixed(5)} mm peste țintă (creasta pe hârtie ${creasta.toFixed(5)})`);
  assert.ok(crestaMax <= -1.5 + creasta + marja + 2e-3, `creasta fâșiei la ${crestaMax.toFixed(4)}, pe hârtie −1,5 pe axă`);
});

test('o gaură a insulei, mai mică decât banda, se coboară toată la −H; nimic sub țintă nici lângă ea', () => {
  const insula = [conturDreptunghi(0, 0, 24, 16, 0), conturDreptunghi(10, 6, 4, 4, 0)];
  const r = traseuPerna(P({ contururi: insula }));
  if (!r.ok) assert.fail(r.motiv);
  const { z, marja, nx } = simulata(P({ contururi: insula }));
  let sub = 0, centruGaura = Infinity;
  for (let k = 0; k < z.length; k++) {
    const { x, y } = centru(k, nx);
    const exterior = sigmaDreptunghi(x, y, 0, 0, 24, 16);
    const gaura = sigmaDreptunghi(x, y, 10, 6, 4, 4);
    const s = gaura > 0 ? -gaura : Math.min(exterior, -gaura);
    sub = Math.max(sub, tinta(s, 4, 'v90') - z[k]!);
    if (Math.abs(x - 12) < 0.2 && Math.abs(y - 8) < 0.2) centruGaura = Math.min(centruGaura, z[k]!);
  }
  assert.ok(sub <= marja + 1e-6, `tăiat sub țintă: ${sub.toFixed(5)} mm`);
  assert.ok(centruGaura <= -4 + (3 - Math.sqrt(9 - 0.0625)) + marja + 1e-6, `în mijlocul găurii, fundul la ${centruGaura}`);
});

test('fiecare trecere scoate cel mult pasul (prefixele, pe oracol)', () => {
  const p = P({ pas: 1.5 });
  const r = traseuPerna(p);
  if (!r.ok) assert.fail(r.motiv);
  assert.equal(r.statistici.sfarsitTreceri.length, 3);
  assert.equal(r.fund.length, 0);
  let dinainte: Float64Array | null = null;
  for (const sf of r.statistici.sfarsitTreceri) {
    const o = judeca(gcode(r.miscari, sf), G, BILA_ORACOL);
    const acum = Float64Array.from(o.z, (v) => Math.min(v, 0));
    let max = 0;
    for (let k = 0; k < acum.length; k++) max = Math.max(max, (dinainte ? dinainte[k]! : 0) - acum[k]!);
    assert.ok(max <= 1.5 + o.marja + 1e-9, `o trecere a scos ${max.toFixed(5)} mm`);
    dinainte = acum;
  }
});

// ── Inelele, sensul și trecerile, citite din mișcări ────────────────────────────────────────────────────────────────────

/** Coborârile (punctul XY și cota) și, pentru fiecare tăiere în XY, cota la care se face, pe treceri (după `sfarsitTreceri`). */
function citeste(m: readonly Miscare[], sfarsit: readonly number[]): { readonly cobori: Array<{ x: number; y: number; z: number; trecere: number }>; readonly taieri: Array<{ z: number; trecere: number }> } {
  const cobori: Array<{ x: number; y: number; z: number; trecere: number }> = [];
  const taieri: Array<{ z: number; trecere: number }> = [];
  let x = 0, y = 0, z = 5, trecere = 0;
  for (const [i, q] of m.entries()) {
    while (trecere < sfarsit.length && i >= sfarsit[trecere]!) trecere++;
    if (q.tip !== 'rapida' && q.tip !== 'taiere' && q.tip !== 'arc') continue;
    const xy = q.la.X !== undefined || q.la.Y !== undefined;
    if (q.tip === 'taiere' && !xy && q.la.Z !== undefined) cobori.push({ x, y, z: q.la.Z, trecere });
    if (q.la.X !== undefined) x = q.la.X;
    if (q.la.Y !== undefined) y = q.la.Y;
    if (q.la.Z !== undefined) z = q.la.Z;
    if ((q.tip === 'taiere' || q.tip === 'arc') && xy) taieri.push({ z, trecere });
  }
  return { cobori, taieri };
}

test('inelele: ultimul la −(M − R), la −H; δ_H (bila pe 45°: 3 − 3√2); pe o trecere, de la creastă în afară; un inel făcut nu se mai taie', () => {
  const r = traseuPerna(P());
  if (!r.ok) assert.fail(r.motiv);
  const { cobori, taieri } = citeste(r.miscari, r.statistici.sfarsitTreceri);
  const d = cobori.map((c) => ({ ...c, s: sigmaDreptunghi(c.x, c.y, 0, 0, 24, 16) }));
  // A doua încercare a offsetului în afară iese cel mult 0,0001 mm mai departe.
  const ultim = d.filter((c) => aproape(c.s, -(M - 3), 2e-4));
  // Pe prima trecere, la −2 (nivelul ei); pe ultima, la −H.
  assert.ok(ultim.some((c) => aproape(c.z, -4)), `niciun inel la −(M − R), la −H: ${[...new Set(d.map((c) => c.s.toFixed(3)))].join(' ')}`);
  assert.ok(d.every((c) => c.s >= -(M - 3) - 2e-4), 'niciun inel dincolo de −(M − R)');
  // δ_H se caută cu marginea de sus a cotei, deci iese cel mult puțin peste cel de pe hârtie.
  const dH = 3 - 3 * Math.SQRT2;
  assert.ok(d.some((c) => c.s >= dH - 1e-6 && c.s <= dH + 0.05 && c.z >= -4 && c.z <= -4 + PRAG_COTA), `niciun inel la δ_H = ${dH.toFixed(4)}`);
  for (let k = 0; k < r.statistici.sfarsitTreceri.length; k++) {
    const pe = d.filter((c) => c.trecere === k).map((c) => c.s);
    for (let i = 1; i < pe.length; i++) assert.ok(pe[i]! <= pe[i - 1]! + 1e-9, `trecerea ${k + 1}: inelul la ${pe[i]} după cel la ${pe[i - 1]}`);
  }
  const aDoua = taieri.filter((t) => t.trecere === 1);
  assert.ok(aDoua.length > 0);
  assert.ok(aDoua.every((t) => t.z < -2 - 1e-9), `a doua trecere taie la ${Math.max(...aDoua.map((t) => t.z))}`);
  assert.equal(r.statistici.adancime, 4);
  assert.equal(r.statistici.treceri, 2);
});

test('sensul e întors față de teșire: la urcare, insula în dreapta (bucla exterioară orar); la opoziție, invers', () => {
  const orientare = (m: readonly Miscare[]): number => {
    const i = m.findIndex((q) => q.tip === 'taiere' && q.la.X === undefined && q.la.Z !== undefined);
    const pts: { x: number; y: number }[] = [];
    for (let k = i + 1; k < m.length; k++) {
      const q = m[k]!;
      if (q.tip === 'rapida') break;
      if ((q.tip === 'taiere' || q.tip === 'arc') && q.la.X !== undefined && q.la.Y !== undefined) pts.push({ x: q.la.X, y: q.la.Y });
    }
    const c: Contur = { inchis: true, varfuri: pts.map((p) => ({ p, s: { tip: 'L' as const } })) };
    return Math.sign(arieCuSemn(c));
  };
  const urc = traseuPerna(P());
  const opz = traseuPerna(P({ sens: 'opozitie' }));
  if (!urc.ok || !opz.ok) assert.fail('traseul');
  assert.equal(orientare(urc.miscari), -1);
  assert.equal(orientare(opz.miscari), 1);
});

test('perna adâncită cu înălțimea din distanță e chiar teșirea', () => {
  const p = P({ perna: { sens: 'adancit', inaltime: 'distanta' }, fundPlat: { diametru: 6, pasLateral: 2.4, sens: 'urcare' } });
  assert.deepEqual(traseuPerna(p), traseuTesire(p));
});

test('refuzurile, cu motivul', () => {
  const motiv = (x: Partial<ParametriPerna>): string => {
    const r = traseuPerna(P(x));
    return r.ok ? '' : r.motiv;
  };
  assert.match(motiv({ perna: { sens: 'ridicat', inaltime: 'distanta' } }), /marginea/);
  assert.match(motiv({ perna: { sens: 'ridicat', inaltime: 'distanta', margine: 5.9 } }), /marginea.*6/);
  assert.match(motiv({ perna: { sens: 'ridicat', inaltime: 'distanta', margine: Number.NaN } }), /marginea/);
  // Înălțimea scalată pe lățimea locală se taie din 16.B↑e-3 (`perna.scalata.test.ts`); marginea o cere și ea.
  assert.match(motiv({ perna: { sens: 'ridicat', inaltime: 'latime' } }), /marginea/);
  assert.match(motiv({ fundPlat: { diametru: 6, pasLateral: 3.5, sens: 'urcare' } }), /freza dreaptă.*pasul trebuie/);
  assert.match(motiv({ sectiune: { fel: 'v', unghi: 0 } }), /unghi/);
  assert.match(motiv({ adancime: 0 }), /adâncime/);
  assert.match(motiv({ pas: 0 }), /pas/);
  assert.match(motiv({ pasLateral: 3.5 }), /pasul lateral/);
  assert.match(motiv({ contururi: [{ ...conturDreptunghi(0, 0, 24, 16, 0), inchis: false }] }), /închise/);
  assert.match(motiv({ scula: { diametru: 6, forma: { tip: 'v', unghi: 90 } } }), /con/);
  assert.match(motiv({ scula: { diametru: 8, forma: { tip: 'profil', puncte: [[0, 0], [4, 2]] } } }), /profil/);
});


// ── Freza dreaptă pe bandă (16.B↑e-2) ─────────────────────────────────────────────────────────────────────────────────

const PLATA_ORACOL: SculaOracol = { tip: 'plata', diametru: 6 };
const M10 = 10;
const G10: GrilaOracol = { x0: -11, y0: -11, latime: 23, inaltime: 19, celula: 0.1 };
const PF = (x: Partial<ParametriPerna> = {}): ParametriPerna => P({
  perna: { sens: 'ridicat', inaltime: 'distanta', margine: M10 }, pas: 1.5,
  fundPlat: { diametru: 6, pasLateral: 2.4, sens: 'urcare' }, ...x,
});

test('freza dreaptă pe bandă: banda plată la −H, foaia de dincolo neatinsă, nimic sub țintă; bila nu mai coboară pe bandă', () => {
  const p = PF();
  const r = traseuPerna(p);
  if (!r.ok) assert.fail(r.motiv);
  assert.ok(r.fund.length > 0, 'freza dreaptă taie');
  assert.deepEqual(r.avertismente, []);
  const b = judeca(gcode(r.miscari), G10, BILA_ORACOL);
  const f = judeca(gcode(r.fund), G10, PLATA_ORACOL);
  const marja = Math.max(b.marja, f.marja);
  const creasta = 3 - Math.sqrt(9 - 0.25 / 2);
  let sub = 0, perete = 0, bandaMin = Infinity, bandaMax = -Infinity, foaie = Infinity;
  for (let k = 0; k < b.z.length; k++) {
    const { x, y } = centru(k, b.nx, G10);
    const z = Math.min(b.z[k]!, f.z[k]!);
    const s = sigmaDreptunghi(x, y, 0, 0, 24, 16);
    const t = s < -M10 ? 0 : s <= 0 ? -4 : s >= 4 ? 0 : -(4 - s);
    sub = Math.max(sub, t - z);
    // Peretele pernei îl face tot bila, cu inelele de la piciorul ei (dincoace de δ_H): creasta ca fără freza dreaptă.
    if (s >= 1.2 && s <= 3.3 && x > 6) perete = Math.max(perete, z - t);
    if (s >= -M10 + 0.05 && s <= -0.05) { bandaMin = Math.min(bandaMin, z); bandaMax = Math.max(bandaMax, z); }
    if (s < -M10 - 0.05) foaie = Math.min(foaie, z);
  }
  assert.ok(sub <= marja + 1e-6, `tăiat sub țintă: ${sub.toFixed(5)} mm`);
  assert.ok(perete <= creasta + marja + 2e-3, `peretele pernei la ${perete.toFixed(5)} mm peste țintă (creasta pe hârtie ${creasta.toFixed(5)})`);
  assert.ok(bandaMax <= -4 + marja + 1e-6 && bandaMin >= -4 - marja - 1e-6, `banda între ${bandaMin} și ${bandaMax}`);
  assert.ok(foaie >= -marja - 1e-6, `foaia de dincolo de bandă atinsă: ${foaie}`);
  // Freza dreaptă ajunge peste tot pe bandă, deci bila nu coboară dincolo de δ_H.
  const { cobori } = citeste(r.miscari, r.statistici.sfarsitTreceri);
  const dH = 3 - 3 * Math.SQRT2;
  const pe = cobori.map((c) => sigmaDreptunghi(c.x, c.y, 0, 0, 24, 16)).filter((sg) => sg < dH - 1e-6);
  assert.deepEqual(pe, [], `bila coboară pe bandă la ${pe.slice(0, 5).map((v) => v.toFixed(3)).join(' ')}`);
});

test('freza dreaptă pe bandă: fiecare nivel al ei și fiecare trecere a bilei scot cel mult pasul (prefixele, pe oracol)', () => {
  const r = traseuPerna(PF());
  if (!r.ok) assert.fail(r.motiv);
  assert.equal(r.statistici.sfarsitFund.length, 3);
  let inainte = new Float64Array(230 * 190);
  for (const sf of r.statistici.sfarsitFund) {
    const o = judeca(gcode(r.fund, sf), G10, PLATA_ORACOL);
    const acum = Float64Array.from(o.z, (v) => Math.min(v, 0));
    let max = 0;
    for (let k = 0; k < acum.length; k++) max = Math.max(max, inainte[k]! - acum[k]!);
    assert.ok(max <= 1.5 + o.marja + 1e-9, `un nivel al frezei drepte a scos ${max.toFixed(5)} mm`);
    inainte = acum;
  }
  const fundul = inainte;
  let dinainte = fundul;
  for (const sf of r.statistici.sfarsitTreceri) {
    const o = judeca(gcode(r.miscari, sf), G10, BILA_ORACOL);
    const acum = Float64Array.from(o.z, (v, k) => Math.min(v, fundul[k]!));
    let max = 0;
    for (let k = 0; k < acum.length; k++) max = Math.max(max, dinainte[k]! - acum[k]!);
    assert.ok(max <= 1.5 + o.marja + 1e-9, `o trecere a bilei a scos ${max.toFixed(5)} mm`);
    dinainte = acum;
  }
});

test('freza dreaptă care nu încape în bandă: avertismentul, iar banda o face freza pernei, ca fără ea', () => {
  // Banda de 6,5 mm, freza dreaptă Ø8: centrele ei ar sta între −2,5 și −4,002, deci nicăieri.
  const p = P({ fundPlat: { diametru: 8, pasLateral: 3, sens: 'urcare' } });
  const r = traseuPerna(p);
  if (!r.ok) assert.fail(r.motiv);
  assert.equal(r.fund.length, 0);
  assert.ok(r.avertismente.some((a) => /nu încape în bandă/.test(a)), r.avertismente.join(' | '));
  const fara = traseuPerna(P());
  if (!fara.ok) assert.fail(fara.motiv);
  assert.deepEqual(r.miscari, fara.miscari);
});

test('freza dreaptă pe o insulă cu o gaură: nimic sub țintă, nici în gaură; gaura coborâtă la −H', () => {
  const insula = [conturDreptunghi(0, 0, 24, 16, 0), conturDreptunghi(9, 5, 6, 6, 0)];
  const r = traseuPerna(PF({ contururi: insula }));
  if (!r.ok) assert.fail(r.motiv);
  const b = judeca(gcode(r.miscari), G10, BILA_ORACOL);
  const f = judeca(gcode(r.fund), G10, PLATA_ORACOL);
  const marja = Math.max(b.marja, f.marja);
  let sub = 0, centruGaura = Infinity;
  for (let k = 0; k < b.z.length; k++) {
    const { x, y } = centru(k, b.nx, G10);
    const z = Math.min(b.z[k]!, f.z[k]!);
    const exterior = sigmaDreptunghi(x, y, 0, 0, 24, 16);
    const gaura = sigmaDreptunghi(x, y, 9, 5, 6, 6);
    const s = gaura > 0 ? -gaura : Math.min(exterior, -gaura);
    const t = s < -M10 ? 0 : s <= 0 ? -4 : s >= 4 ? 0 : -(4 - s);
    sub = Math.max(sub, t - z);
    if (Math.abs(x - 12) < 0.2 && Math.abs(y - 8) < 0.2) centruGaura = Math.min(centruGaura, z);
  }
  assert.ok(sub <= marja + 1e-6, `tăiat sub țintă: ${sub.toFixed(5)} mm`);
  assert.ok(centruGaura <= -4 + (3 - Math.sqrt(9 - 0.0625)) + marja + 1e-6, `în mijlocul găurii, fundul la ${centruGaura}`);
});

/** Distanța cu semn la un poligon (pozitivă înăuntru), pe hârtie: cea mai mică distanță la laturi, semnul din paritate. */
function sigmaPoligon(x: number, y: number, v: readonly (readonly [number, number])[]): number {
  let d = Infinity, inauntru = false;
  for (let i = 0, j = v.length - 1; i < v.length; j = i++) {
    const [ax, ay] = v[j]!, [bx, by] = v[i]!;
    const lx = bx - ax, ly = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * lx + (y - ay) * ly) / (lx * lx + ly * ly)));
    d = Math.min(d, Math.hypot(x - ax - t * lx, y - ay - t * ly));
    if ((ay > y) !== (by > y) && x < ax + ((y - ay) * lx) / ly) inauntru = !inauntru;
  }
  return inauntru ? d : -d;
}

test('freza dreaptă mai lată, pe un L: în colțul benzii unde ea nu ajunge, bila coboară cât fără ea; nimic sub țintă', () => {
  // L-ul are colțul intrând la (12, 8): în banda de acolo, freza dreaptă Ø12 nu intră în colț, bila Ø6 da.
  const L: (readonly [number, number])[] = [[0, 0], [24, 0], [24, 8], [12, 8], [12, 16], [0, 16]];
  const contur: Contur = { inchis: true, varfuri: L.map(([x, y]) => ({ p: { x, y }, s: { tip: 'L' as const } })) };
  const margine = 13;
  const cu = traseuPerna(P({ contururi: [contur], perna: { sens: 'ridicat', inaltime: 'distanta', margine }, fundPlat: { diametru: 12, pasLateral: 4, sens: 'urcare' } }));
  const fara = traseuPerna(P({ contururi: [contur], perna: { sens: 'ridicat', inaltime: 'distanta', margine } }));
  if (!cu.ok || !fara.ok) assert.fail('traseul');
  assert.ok(cu.fund.length > 0);
  const g: GrilaOracol = { x0: 8, y0: 4, latime: 14, inaltime: 14, celula: 0.1 };
  const b = judeca(gcode(cu.miscari), g, BILA_ORACOL);
  const f = judeca(gcode(cu.fund), g, { tip: 'plata', diametru: 12 });
  const o = judeca(gcode(fara.miscari), g, BILA_ORACOL);
  const marja = Math.max(b.marja, f.marja, o.marja);
  const hs2 = 3 - Math.sqrt(9 - 0.0625);
  let sub = 0, peste = 0, colt = 0;
  for (let k = 0; k < b.z.length; k++) {
    const { x, y } = centru(k, b.nx, g);
    const z = Math.min(b.z[k]!, f.z[k]!);
    const s = sigmaPoligon(x, y, L);
    const t = s < -margine ? 0 : s <= 0 ? -4 : s >= 4 ? 0 : -(4 - s);
    sub = Math.max(sub, t - z);
    // Pe bandă, dincolo de piciorul pernei: cu freza dreaptă și bucățile bilei, cel puțin cât bila singură (cu creasta ei).
    if (s <= -1.5 && s >= -margine + 3) {
      peste = Math.max(peste, z - o.z[k]!);
      if (x > 12 && y > 8 && x - 12 < 3 && y - 8 < 3) colt = Math.max(colt, f.z[k]! - z);
    }
  }
  assert.ok(sub <= marja + 1e-6, `tăiat sub țintă: ${sub.toFixed(5)} mm`);
  assert.ok(peste <= hs2 + marja + 1e-6, `în colțul benzii, ${peste.toFixed(4)} mm mai sus decât cu bila singură`);
  assert.ok(colt > 0.1, `în colț, bila n-a coborât sub freza dreaptă (${colt.toFixed(4)} mm)`);
});
