/**
 * Teșirea cu profil (ADR 0306 §3, precizarea din 29.11; felia 16.B↑d), pe hârtie și pe oracolul simulării, scrisă înaintea
 * lucrării. Ținta e z = −min(D, S(d)) în regiune (d, distanța exactă la contur), fața în afara ei; freza merge pe inelele
 * regiunii decalate cu δ, la cota Z(δ) = max pe r în [0, R] de −min(D, S(max(0, δ − r))) − h(r).
 *
 * - Secțiunile pe hârtie: V-ul, sfertul de cerc convex și concav, linia frântă (cu un pas vertical), peretele vertical după capăt.
 * - Cota pe inel pe hârtie: freza plată, V-ul pe un perete cu același unghi, bila pe un perete la 45°; pentru toate frezele și
 *   secțiunile, marginea de sus a unei căutări dese, niciodată sub ea.
 * - Programul, pe oracol: nimic tăiat sub țintă (și lângă o insulă); creasta pe peretele drept la cea de pe hârtie; V-ul pe același
 *   unghi lasă peretele exact; fundul plat la −D; fiecare trecere scoate cel mult pasul; fără freza dreaptă, fundul îl fac inelele.
 * - Refuzurile, cu motivul.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { adancimeSectiune, cotaInel, latimeSectiune, motivSectiune, PRAG_COTA, traseuTesire, type ParametriTesire, type SculaTesire, type SectiuneTesire } from '../../src/cam/tesire.ts';
import { arieCuSemn } from '../../src/geom/contur.ts';
import { conturDreptunghi, type Contur } from '../../src/geom/conturBaza.ts';
import type { Miscare } from '../../src/ir/ir.ts';
import { judeca, type GrilaOracol, type SculaOracol } from '../oracles/simulare.ts';

const aproape = (a: number, b: number, tol = 1e-9): boolean => Math.abs(a - b) <= tol;
/** Cota pe inel față de cea de pe hârtie: niciodată sub ea, cel mult `PRAG_COTA` peste. */
const cota = (z: number, hartie: number): boolean => z >= hartie - 1e-9 && z <= hartie + PRAG_COTA;
const V90: SectiuneTesire = { fel: 'v', unghi: 90 };
const PLATA6: SculaTesire = { diametru: 6 };
const BILA6: SculaTesire = { diametru: 6, forma: { tip: 'bila' } };
const V90_20: SculaTesire = { diametru: 20, forma: { tip: 'v', unghi: 90 } };
const TOR6: SculaTesire = { diametru: 6, forma: { tip: 'toroidala', raza: 1 } };
const PROFIL8: SculaTesire = { diametru: 8, forma: { tip: 'profil', puncte: [[0, 0], [1, 0], [3, 1.5], [4, 6]] } };

// ── Secțiunile ─────────────────────────────────────────────────────────────────────────────────────────────────────────

test('secțiunile pe hârtie: V-ul, sfertul de cerc convex și concav, linia frântă; după capăt, peretele vertical', () => {
  assert.ok(aproape(adancimeSectiune(V90, 3), 3));
  assert.ok(aproape(adancimeSectiune({ fel: 'v', unghi: 60 }, 1), Math.sqrt(3), 1e-12));
  const convex: SectiuneTesire = { fel: 'rotund', raza: 5, spre: 'convex' };
  assert.ok(aproape(adancimeSectiune(convex, 3), 1, 1e-12));
  assert.ok(aproape(adancimeSectiune(convex, 5), 5, 1e-12));
  assert.equal(adancimeSectiune(convex, 5.001), Infinity);
  const concav: SectiuneTesire = { fel: 'rotund', raza: 5, spre: 'concav' };
  assert.ok(aproape(adancimeSectiune(concav, 1), 3, 1e-12));
  assert.ok(aproape(adancimeSectiune(concav, 5), 5, 1e-12));
  // Linia frântă: un palier la 1 mm, un pas vertical la d = 3 (de la 1 la 2), apoi panta până la (5, 4).
  const frant: SectiuneTesire = { fel: 'puncte', puncte: [[0, 0], [1, 1], [3, 1], [3, 2], [5, 4]] };
  assert.ok(aproape(adancimeSectiune(frant, 0.5), 0.5));
  assert.ok(aproape(adancimeSectiune(frant, 2), 1));
  assert.ok(aproape(adancimeSectiune(frant, 3), 1), 'pe pasul vertical, partea de sus (cea mai puțin adâncă: ținta sigură)');
  assert.ok(aproape(adancimeSectiune(frant, 4), 3));
  assert.equal(adancimeSectiune(frant, 5.5), Infinity);
  assert.equal(adancimeSectiune(V90, 0), 0);
  // Lățimea la o adâncime: cel mai mic d cu S(d) ≥ L.
  assert.ok(aproape(latimeSectiune(V90, 2.5), 2.5));
  assert.ok(aproape(latimeSectiune(frant, 1), 1));
  assert.ok(aproape(latimeSectiune(frant, 1.5), 3), 'pe pasul vertical');
  assert.ok(aproape(latimeSectiune(frant, 6), 5), 'peste capăt: peretele vertical de la capăt');
  assert.ok(aproape(latimeSectiune(convex, 1), 3, 1e-9));
});

test('o secțiune greșită e refuzată, cu motivul', () => {
  assert.equal(motivSectiune(V90), null);
  assert.match(motivSectiune({ fel: 'v', unghi: 180 }) ?? '', /unghi/);
  assert.match(motivSectiune({ fel: 'v', unghi: 0 }) ?? '', /unghi/);
  assert.match(motivSectiune({ fel: 'rotund', raza: 0, spre: 'convex' }) ?? '', /raz/);
  assert.match(motivSectiune({ fel: 'puncte', puncte: [[0, 0]] }) ?? '', /puncte/);
  assert.match(motivSectiune({ fel: 'puncte', puncte: [[0.1, 0], [1, 1]] }) ?? '', /\(0, 0\)/);
  assert.match(motivSectiune({ fel: 'puncte', puncte: [[0, 0], [2, 1], [1, 2]] }) ?? '', /d/);
  assert.match(motivSectiune({ fel: 'puncte', puncte: [[0, 0], [1, 2], [2, 1]] }) ?? '', /z/);
  assert.match(motivSectiune({ fel: 'puncte', puncte: [[0, 0], [1, Number.NaN]] }) ?? '', /finit/);
});

// ── Cota pe inel ───────────────────────────────────────────────────────────────────────────────────────────────────────

test('cota pe inel pe hârtie: freza plată, V-ul pe același unghi, bila pe un perete la 45°', () => {
  // Plata Ø6 (R = 3): ținta cea mai înaltă sub ea e la marginea discului, deci Z = −min(D, δ − 3), 0 până la δ = 3.
  assert.equal(cotaInel(PLATA6, V90, 5, 2), 0);
  assert.ok(cota(cotaInel(PLATA6, V90, 5, 4), -1));
  assert.ok(cota(cotaInel(PLATA6, V90, 5, 10), -5));
  // V90 pe un perete la 45°: conul stă pe perete, Z = −min(D, δ).
  assert.ok(cota(cotaInel(V90_20, V90, 5, 3), -3));
  assert.ok(cota(cotaInel(V90_20, V90, 5, 8), -5));
  // Bila de rază R pe un perete la 45°: tangentă la r = R/√2, Z = −δ + R(√2 − 1); înainte de R/√2, atinge muchia: −h(δ).
  assert.ok(cota(cotaInel(BILA6, V90, 10, 5), -5 + 3 * (Math.SQRT2 - 1)));
  assert.ok(cota(cotaInel(BILA6, V90, 10, 1), -(3 - Math.sqrt(8))));
  // Pe muchie, nimic.
  assert.equal(cotaInel(BILA6, V90, 10, 0), 0);
});

test('cota pe inel: marginea de sus a unei căutări dese, niciodată sub ea, pentru fiecare freză și secțiune', () => {
  const sectiuni: SectiuneTesire[] = [
    V90, { fel: 'v', unghi: 60 }, { fel: 'rotund', raza: 4, spre: 'convex' }, { fel: 'rotund', raza: 4, spre: 'concav' },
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
  for (const s of [PLATA6, BILA6, V90_20, TOR6, PROFIL8]) {
    const R = s.diametru / 2;
    for (const sec of sectiuni) {
      for (const delta of [0.3, 1, 2.2, 3.7, 6, 9]) {
        const D = 5;
        let dens = -Infinity;
        for (let i = 0; i <= 20000; i++) {
          const r = (R * i) / 20000;
          dens = Math.max(dens, -Math.min(D, adancimeSectiune(sec, Math.max(0, delta - r))) - h(s, r));
        }
        const z = cotaInel(s, sec, D, delta);
        assert.ok(z >= dens - 1e-9, `${JSON.stringify(s.forma ?? 'plata')} ${JSON.stringify(sec)} δ=${delta}: ${z} sub căutarea densă ${dens}`);
        assert.ok(z <= dens + 1e-3, `${JSON.stringify(s.forma ?? 'plata')} ${JSON.stringify(sec)} δ=${delta}: ${z}, departe peste ${dens}`);
      }
    }
  }
});

// ── Programul, pe oracol ─────────────────────────────────────────────────────────────────────────────────────────────

const REGIM = { avans: 1000, avansPlonjare: 300, zSigur: 5 };
const P = (x: Partial<ParametriTesire> = {}): ParametriTesire => ({
  contururi: [conturDreptunghi(0, 0, 24, 16, 0)], sectiune: V90, adancime: 4, pas: 2, pasLateral: 0.5, scula: BILA6, sens: 'urcare',
  ...REGIM, fundPlat: { diametru: 6, pasLateral: 2.4, sens: 'urcare' }, ...x,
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
const G: GrilaOracol = { x0: -1, y0: -1, latime: 26, inaltime: 18, celula: 0.1 };
const NX = 260, NY = 180;
/** Ținta dreptunghiului (0, 0)–(24, 16) în centrul celulei k: −min(D, S(d)) înăuntru, fața afară. */
function tinta(k: number, D: number, sec: SectiuneTesire): { readonly z: number; readonly d: number; readonly x: number; readonly y: number } {
  const x = G.x0 + ((k % NX) + 0.5) * G.celula, y = G.y0 + (Math.floor(k / NX) + 0.5) * G.celula;
  const d = Math.min(x, 24 - x, y, 16 - y);
  return { z: d <= 0 ? 0 : -Math.min(D, adancimeSectiune(sec, d)), d, x, y };
}
/** Suprafața simulată după fundul plat (freza dreaptă) și apoi freza teșirii: minimul celor două. */
function simulata(p: ParametriTesire, sculaOracol: SculaOracol): { readonly z: Float64Array; readonly marja: number } {
  const r = traseuTesire(p);
  if (!r.ok) assert.fail(r.motiv);
  const t = judeca(gcode(r.miscari), G, sculaOracol);
  if (r.fund.length === 0 || !p.fundPlat) return { z: Float64Array.from(t.z), marja: t.marja };
  const f = judeca(gcode(r.fund), G, { tip: 'plata', diametru: p.fundPlat.diametru });
  return { z: Float64Array.from(t.z, (v, k) => Math.min(v, f.z[k]!)), marja: Math.max(t.marja, f.marja) };
}

test('bila pe un perete la 45°, cu freza dreaptă: nimic sub țintă; creasta pe perete cât pe hârtie; fundul la −D', () => {
  const p = P();
  const { z, marja } = simulata(p, { tip: 'bila', diametru: 6 });
  // Creasta pe un plan la 45°, cu inelele la s pe orizontală: contactele sunt la s·√2 pe plan, deci R − √(R² − s²/2).
  const creasta = 3 - Math.sqrt(9 - 0.25 / 2);
  let sub = 0, peste = 0, fundMax = -Infinity, fundMin = Infinity;
  for (let k = 0; k < z.length; k++) {
    const t = tinta(k, 4, V90);
    sub = Math.max(sub, t.z - z[k]!);
    // Peretele drept: departe de colțuri (doar laturile lungi, la mijloc) și deasupra racordării de la fund.
    if (t.d > 0 && t.d <= 3 && t.x > 6 && t.x < 18) peste = Math.max(peste, z[k]! - t.z);
    if (t.d >= 6) { fundMax = Math.max(fundMax, z[k]!); fundMin = Math.min(fundMin, z[k]!); }
  }
  assert.ok(sub <= marja + 1e-6, `tăiat sub țintă: ${sub.toFixed(5)} mm (marja ${marja.toFixed(5)})`);
  assert.ok(peste <= creasta + marja + 2e-3, `creasta pe perete ${peste.toFixed(5)} mm, pe hârtie ${creasta.toFixed(5)}`);
  assert.ok(fundMin >= -4 - marja - 1e-6 && fundMax <= -4 + marja + 1e-6, `fundul între ${fundMin} și ${fundMax}`);
});

test('V-ul pe un perete cu același unghi lasă peretele exact; cu o insulă, nimic sub țintă nici lângă ea', () => {
  const p = P({ scula: V90_20, pasLateral: 1 });
  const { z, marja } = simulata(p, { tip: 'v', diametru: 20, unghi: 90 });
  let abatere = 0;
  for (let k = 0; k < z.length; k++) {
    const t = tinta(k, 4, V90);
    if (t.d > 0 && t.d < 3.9 && t.x > 6 && t.x < 18) abatere = Math.max(abatere, Math.abs(z[k]! - t.z));
  }
  assert.ok(abatere <= marja + 1e-3, `peretele la ${abatere.toFixed(5)} mm de țintă`);
  // O insulă pătrată în mijloc: regiunea e inelul dintre cele două contururi; ținta urcă și spre insulă.
  const insula = conturDreptunghi(10, 6, 4, 4, 0);
  const q = P({ contururi: [conturDreptunghi(0, 0, 24, 16, 0), insula] });
  const s = simulata(q, { tip: 'bila', diametru: 6 });
  let sub = 0;
  for (let k = 0; k < s.z.length; k++) {
    const t = tinta(k, 4, V90);
    const dx = Math.abs(t.x - 12) - 2, dy = Math.abs(t.y - 8) - 2;
    const dIns = dx <= 0 && dy <= 0 ? Math.max(dx, dy) : Math.hypot(Math.max(0, dx), Math.max(0, dy));
    const d = Math.min(t.d, dIns);
    const zt = t.d <= 0 || dIns <= 0 ? 0 : -Math.min(4, d);
    sub = Math.max(sub, zt - s.z[k]!);
  }
  assert.ok(sub <= s.marja + 1e-6, `lângă insulă, tăiat sub țintă: ${sub.toFixed(5)} mm`);
});

test('fiecare trecere scoate cel mult pasul: întâi nivelurile frezei drepte, apoi trecerile teșirii (prefixele, pe oracol)', () => {
  const p = P({ pas: 1.5 });
  const r = traseuTesire(p);
  if (!r.ok) assert.fail(r.motiv);
  assert.equal(r.statistici.sfarsitFund.length, 3);
  assert.equal(r.statistici.sfarsitTreceri.length, 3);
  let inainte = new Float64Array(NX * NY);
  const plata: SculaOracol = { tip: 'plata', diametru: 6 };
  for (const sf of r.statistici.sfarsitFund) {
    const o = judeca(gcode(r.fund, sf), G, plata);
    let max = 0;
    for (let k = 0; k < o.z.length; k++) max = Math.max(max, inainte[k]! - o.z[k]!);
    assert.ok(max <= 1.5 + o.marja + 1e-9, `un nivel al frezei drepte a scos ${max.toFixed(5)} mm`);
    inainte = Float64Array.from(o.z);
  }
  const fundul = inainte;
  let dinainte = fundul;
  for (const sf of r.statistici.sfarsitTreceri) {
    const o = judeca(gcode(r.miscari, sf), G, { tip: 'bila', diametru: 6 });
    const acum = Float64Array.from(o.z, (v, k) => Math.min(v, fundul[k]!));
    let max = 0;
    for (let k = 0; k < acum.length; k++) max = Math.max(max, dinainte[k]! - acum[k]!);
    assert.ok(max <= 1.5 + o.marja + 1e-9, `o trecere a teșirii a scos ${max.toFixed(5)} mm`);
    dinainte = acum;
  }
});

test('fără freza dreaptă, fundul îl fac inelele teșirii, la −D, cu creasta cel mult h(s); avertismentul o spune', () => {
  const p = P({ fundPlat: undefined });
  const r = traseuTesire(p);
  if (!r.ok) assert.fail(r.motiv);
  assert.equal(r.fund.length, 0);
  assert.ok(r.avertismente.some((a) => /fundul/.test(a)), r.avertismente.join(' | '));
  const { z, marja } = simulata(p, { tip: 'bila', diametru: 6 });
  const hs = 3 - Math.sqrt(9 - 0.25);
  let sub = 0, fundMax = -Infinity;
  for (let k = 0; k < z.length; k++) {
    const t = tinta(k, 4, V90);
    sub = Math.max(sub, t.z - z[k]!);
    if (t.d >= 7.5) fundMax = Math.max(fundMax, z[k]!);
  }
  assert.ok(sub <= marja + 1e-6, `tăiat sub țintă: ${sub.toFixed(5)} mm`);
  assert.ok(fundMax <= -4 + hs + marja + 1e-6, `fundul urcă la ${fundMax} (creasta pe hârtie ${hs.toFixed(5)})`);
});

test('secțiunea rotundă convexă cu toroidala: nimic sub țintă; inelele se opresc unde freza ajunge la −D', () => {
  const sec: SectiuneTesire = { fel: 'rotund', raza: 3, spre: 'convex' };
  const p = P({ sectiune: sec, scula: TOR6, adancime: 5 });
  const r = traseuTesire(p);
  if (!r.ok) assert.fail(r.motiv);
  const { z, marja } = simulata(p, { tip: 'toroidala', diametru: 6, raza: 1 });
  let sub = 0;
  for (let k = 0; k < z.length; k++) sub = Math.max(sub, tinta(k, 5, sec).z - z[k]!);
  assert.ok(sub <= marja + 1e-6, `tăiat sub țintă: ${sub.toFixed(5)} mm`);
  // Inelul cel mai adânc e la −D: niciun inel mai departe (fundul e al frezei drepte).
  assert.ok(aproape(r.statistici.adancime, 5, 1e-9));
});

test('sensul: la urcare, bucla exterioară merge trigonometric; la opoziție, invers', () => {
  const orientare = (m: readonly Miscare[]): number => {
    // Prima buclă: de la prima coborâre până la ridicarea următoare.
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
  const urc = traseuTesire(P({ fundPlat: undefined }));
  const opz = traseuTesire(P({ fundPlat: undefined, sens: 'opozitie' }));
  if (!urc.ok || !opz.ok) assert.fail('traseul');
  assert.equal(orientare(urc.miscari), 1);
  assert.equal(orientare(opz.miscari), -1);
});

test('refuzurile, cu motivul', () => {
  const motiv = (x: Partial<ParametriTesire>): string => {
    const r = traseuTesire(P(x));
    return r.ok ? '' : r.motiv;
  };
  assert.match(motiv({ sectiune: { fel: 'v', unghi: 0 } }), /unghi/);
  assert.match(motiv({ adancime: 0 }), /adâncime/);
  assert.match(motiv({ pas: 0 }), /pas/);
  assert.match(motiv({ pasLateral: 3.5 }), /pasul lateral/);
  assert.match(motiv({ pasLateral: 0 }), /pasul lateral/);
  assert.match(motiv({ contururi: [{ ...conturDreptunghi(0, 0, 24, 16, 0), inchis: false }] }), /închise/);
  // Freza în V mai scurtă decât adâncimea: conul Ø6 la 90° are 3 mm.
  assert.match(motiv({ scula: { diametru: 6, forma: { tip: 'v', unghi: 90 } } }), /con/);
  assert.match(motiv({ scula: { diametru: 8, forma: { tip: 'profil', puncte: [[0, 0], [4, 2]] } } }), /profil/);
  // O regiune în care nici primul inel nu încape.
  assert.match(motiv({ contururi: [conturDreptunghi(0, 0, 0.8, 0.8, 0)] }), /încape/);
});

// ── Inelele și trecerile, citite din mișcări ─────────────────────────────────────────────────────────────────────────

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
const distDreptunghi = (x: number, y: number): number => Math.min(x, 24 - x, y, 16 - y);

test('inelele: ultimul la δ_D (bila pe 45°: D + 3√2 − 3 pe hârtie, cel mult 0,05 mm peste), la −D; pe o trecere, dinăuntru în afară; un inel făcut nu se mai taie', () => {
  const r = traseuTesire(P());
  if (!r.ok) assert.fail(r.motiv);
  // δ_D se caută cu marginea de sus a cotei (niciodată sub cota adevărată), deci iese cel mult puțin peste cel de pe hârtie.
  const dD = 4 + 3 * Math.SQRT2 - 3;
  const { cobori, taieri } = citeste(r.miscari, r.statistici.sfarsitTreceri);
  // Coborârile inelelor (nu ale bucăților de fund, care sunt mai departe de contur decât δ_D), la δ de contur.
  const inele = cobori.map((c) => ({ ...c, d: distDreptunghi(c.x, c.y) })).filter((c) => c.d <= dD + 0.05);
  const ultimul = inele.filter((c) => c.d >= dD - 1e-6);
  assert.ok(ultimul.length > 0, `niciun inel la δ_D = ${dD.toFixed(4)}: ${inele.map((c) => c.d.toFixed(3)).join(' ')}`);
  assert.ok(ultimul.some((c) => aproape(c.z, -4)), 'inelul de la δ_D coboară la −D');
  for (let k = 0; k < r.statistici.sfarsitTreceri.length; k++) {
    const pe = inele.filter((c) => c.trecere === k).map((c) => c.d);
    for (let i = 1; i < pe.length; i++) assert.ok(pe[i]! <= pe[i - 1]! + 1e-9, `trecerea ${k + 1}: inelul la ${pe[i]} după cel la ${pe[i - 1]}`);
  }
  // A doua trecere (2 → 4 mm) taie doar sub −2: inelele de deasupra s-au făcut întregi la prima.
  const aDoua = taieri.filter((t) => t.trecere === 1);
  assert.ok(aDoua.length > 0);
  assert.ok(aDoua.every((t) => t.z < -2 - 1e-9), `a doua trecere taie la ${Math.max(...aDoua.map((t) => t.z))}`);
});

test('fundul plat cu o freză dreaptă mai lată decât a teșirii: colțurile pe care ea nu le atinge le face bila, la −D', () => {
  // Dreptunghiul 40 × 30; freza dreaptă Ø20 intră în fund (30 − 2·4 > 20), dar nu în colțurile lui; bila Ø6 le face.
  const R = conturDreptunghi(0, 0, 40, 30, 0);
  const p = P({ contururi: [R], fundPlat: { diametru: 20, pasLateral: 8, sens: 'urcare' } });
  const r = traseuTesire(p);
  if (!r.ok) assert.fail(r.motiv);
  assert.ok(r.fund.length > 0, 'freza dreaptă taie');
  const Gc: GrilaOracol = { x0: -1, y0: -1, latime: 14, inaltime: 14, celula: 0.1 };
  const t = judeca(gcode(r.miscari), Gc, { tip: 'bila', diametru: 6 });
  const f = judeca(gcode(r.fund), Gc, { tip: 'plata', diametru: 20 });
  const dD = 4 + 3 * Math.SQRT2 - 3;
  const hs = 3 - Math.sqrt(9 - 0.25);
  const marja = Math.max(t.marja, f.marja);
  let sub = 0, colt = -Infinity;
  for (let k = 0; k < t.z.length; k++) {
    const x = Gc.x0 + ((k % t.nx) + 0.5) * Gc.celula, y = Gc.y0 + (Math.floor(k / t.nx) + 0.5) * Gc.celula;
    const z = Math.min(t.z[k]!, f.z[k]!);
    const d = Math.min(x, 40 - x, y, 30 - y);
    sub = Math.max(sub, (d <= 0 ? 0 : -Math.min(4, d)) - z);
    // Fundul de după δ_D (în colț, unde freza dreaptă nu ajunge), cu creasta inelelor bilei.
    if (d >= dD + 0.1) colt = Math.max(colt, z);
  }
  assert.ok(sub <= marja + 1e-6, `tăiat sub țintă: ${sub.toFixed(5)} mm`);
  assert.ok(colt <= -4 + hs + marja + 1e-6, `în colț, fundul urcă la ${colt.toFixed(4)} (creasta pe hârtie ${hs.toFixed(4)})`);
});

test('plafonul buclelor: un inel cu peste 2 000 de bucle (o placă cu 2 025 de găuri) e refuzat, cu numărul lor', () => {
  const c = [conturDreptunghi(0, 0, 184, 184, 0)];
  for (let i = 0; i < 45; i++) for (let j = 0; j < 45; j++) c.push(conturDreptunghi(3 + i * 4, 3 + j * 4, 1, 1, 0));
  const r = traseuTesire(P({ contururi: c, adancime: 1, pas: 1, scula: { diametru: 1, forma: { tip: 'bila' } }, fundPlat: undefined }));
  assert.ok(!r.ok && /2026 de bucle \(cel mult 2000\)/.test(r.motiv), r.ok ? 'primit' : r.motiv);
});
