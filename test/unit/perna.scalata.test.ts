/**
 * Raised Round cu înălțimea scalată pe lățimea locală (ADR 0306 §4, precizarea din 30.11; felia 16.B↑e-3), pe hârtie și pe
 * oracolul simulării, scrisă înaintea lucrării. σ e distanța cu semn la contur, e distanța la axa medială (curățată ca la
 * V-carve), w = w(H). Distanța se înlocuiește cu σ' = w·σ / (σ + e): perna ridicată are adâncimea min(H, S(w − σ')) pe insulă
 * (H pe bandă), cea adâncită min(H, S(σ')). Cota pe un punct al inelului, la δ, cu e-ul punctului: marginea de sus
 * max pe r de T(δ + r, e − r) − h(r) la ridicat (σ crește cu cel mult r, e scade cu cel mult r), max de T(δ − r, e + r) − h(r)
 * la adâncit; între puncte, Z liniar, sigur fiindcă fiecare punct ia e-ul micșorat (mărit) cu pasul dintre puncte.
 *
 * - Ținta și cota pe hârtie, cota față de o căutare densă, niciodată sub ea.
 * - Programul pe oracol, pe o fâșie de 24 × 6 (axa: linia de mijloc și cele patru ramuri spre colțuri): perna ridicată are
 *   creasta la față pe toată lungimea (pe distanță ar fi la −1), nimic sub țintă, peretele cu creasta inelelor, banda la −H, foaia
 *   neatinsă; fiecare trecere cel mult pasul; perna adâncită, nimic sub țintă și cel mult H; freza dreaptă pe bandă; perna
 *   adâncită n-are fund plat, deci freza dreaptă nu se montează (avertismentul).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { adancimePernaScalata, cotaPernaScalata, distantaAxa, traseuPerna, type ParametriPerna } from '../../src/cam/perna.ts';
import { PRAG_COTA, type SculaTesire, type SectiuneTesire } from '../../src/cam/tesire.ts';
import { conturDreptunghi, type Contur } from '../../src/geom/conturBaza.ts';
import type { Miscare } from '../../src/ir/ir.ts';
import { judeca, type GrilaOracol, type SculaOracol } from '../oracles/simulare.ts';

const aproape = (a: number, b: number, tol = 1e-9): boolean => Math.abs(a - b) <= tol;
const V90: SectiuneTesire = { fel: 'v', unghi: 90 };
const BILA6: SculaTesire = { diametru: 6, forma: { tip: 'bila' } };

// ── Ținta și cota ────────────────────────────────────────────────────────────────────────────────────────────────────

test('ținta scalată pe hârtie: σ\' = w·σ / (σ + e); pe axă, creasta la față (ridicat) sau la H (adâncit)', () => {
  // V90, H = 4, w = 4.
  assert.ok(aproape(adancimePernaScalata(V90, 4, 7, 'ridicat', 1, 1), 2));
  assert.equal(adancimePernaScalata(V90, 4, 7, 'ridicat', 1, 0), 0, 'pe axă, la față');
  assert.ok(aproape(adancimePernaScalata(V90, 4, 7, 'ridicat', 2, 6), 3));
  assert.equal(adancimePernaScalata(V90, 4, 7, 'ridicat', -2, 1), 4, 'banda');
  assert.equal(adancimePernaScalata(V90, 4, 7, 'ridicat', -7.5, 1), 0, 'dincolo de bandă');
  assert.ok(aproape(adancimePernaScalata(V90, 4, 7, 'adancit', 1, 1), 2));
  assert.equal(adancimePernaScalata(V90, 4, 7, 'adancit', 1, 0), 4, 'pe axă, la H');
  assert.equal(adancimePernaScalata(V90, 4, 7, 'adancit', -1, 1), 0, 'în afara găurii, fața');
  // Sfertul de cerc convex de rază 4: perna ridicată, σ' = 2 dă √(16 − 4) peste fund.
  const dom: SectiuneTesire = { fel: 'rotund', raza: 4, spre: 'convex' };
  assert.ok(aproape(4 - adancimePernaScalata(dom, 4, 7, 'ridicat', 1.5, 1.5), Math.sqrt(12), 1e-12));
});

test('cota scalată: marginea de sus a unei căutări dese, niciodată sub ea, la ridicat și la adâncit', () => {
  const sculele: SculaTesire[] = [{ diametru: 6 }, BILA6, { diametru: 20, forma: { tip: 'v', unghi: 90 } }, { diametru: 6, forma: { tip: 'toroidala', raza: 1 } }];
  const sectiuni: SectiuneTesire[] = [V90, { fel: 'rotund', raza: 4, spre: 'convex' }, { fel: 'puncte', puncte: [[0, 0], [1, 1], [3, 1], [3, 2], [5, 4]] }];
  const h = (s: SculaTesire, r: number): number => {
    const R = s.diametru / 2, f = s.forma;
    if (f?.tip === 'bila') return R - Math.sqrt(Math.max(0, R * R - r * r));
    if (f?.tip === 'toroidala') { const a = R - f.raza; return r <= a ? 0 : f.raza - Math.sqrt(Math.max(0, f.raza ** 2 - (r - a) ** 2)); }
    if (f?.tip === 'v') return r / Math.tan((f.unghi * Math.PI) / 360);
    return 0;
  };
  const H = 4;
  for (const s of sculele) {
    const R = s.diametru / 2;
    for (const sec of sectiuni) {
      for (const sens of ['ridicat', 'adancit'] as const) {
        for (const delta of [-2, -0.5, 0.4, 1.5, 3]) {
          for (const e of [0, 0.5, 2, 6]) {
            if (sens === 'adancit' && delta <= 0) continue;
            let dens = -Infinity;
            for (let i = 0; i <= 8000; i++) {
              const r = (R * i) / 8000;
              const t = sens === 'ridicat'
                ? -adancimePernaScalata(sec, H, 100, 'ridicat', delta + r, Math.max(0, e - r))
                : -adancimePernaScalata(sec, H, 100, 'adancit', Math.max(0, delta - r), e + r);
              dens = Math.max(dens, t - h(s, r));
            }
            dens = Math.min(0, dens);
            const z = cotaPernaScalata(s, sec, H, sens, delta, e);
            const et = `${JSON.stringify(s.forma ?? 'plata')} ${JSON.stringify(sec)} ${sens} δ=${delta} e=${e}`;
            assert.ok(z >= dens - 1e-9, `${et}: ${z} sub căutarea densă ${dens}`);
            // Căutarea densă, la pasul R / 8000, e cel mult panta · pasul sub maxim (până la 0,0025 la V-ul Ø20, pe o treaptă a țintei).
            assert.ok(z <= dens + 3e-3, `${et}: ${z}, departe peste ${dens}`);
          }
        }
      }
    }
  }
});

// ── Programul, pe oracol ─────────────────────────────────────────────────────────────────────────────────────────────

const M = 6.5;
const P = (x: Partial<ParametriPerna> = {}): ParametriPerna => ({
  contururi: [conturDreptunghi(0, 0, 24, 6, 0)], sectiune: V90, adancime: 4, pas: 2, pasLateral: 0.5, scula: BILA6, sens: 'urcare',
  avans: 1000, avansPlonjare: 300, zSigur: 5, perna: { sens: 'ridicat', inaltime: 'latime', margine: M }, ...x,
});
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
/** Distanța cu semn la fâșia (0, 0)–(24, 6): pozitivă înăuntru. */
function sigma(x: number, y: number): number {
  const dx = Math.max(-x, x - 24, 0), dy = Math.max(-y, y - 6, 0);
  if (dx > 0 || dy > 0) return -Math.hypot(dx, dy);
  return Math.min(x, 24 - x, y, 6 - y);
}
const laSegment = (x: number, y: number, ax: number, ay: number, bx: number, by: number): number => {
  const lx = bx - ax, ly = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * lx + (y - ay) * ly) / (lx * lx + ly * ly)));
  return Math.hypot(x - ax - t * lx, y - ay - t * ly);
};
/** Axa medială a fâșiei, pe hârtie: linia de mijloc (3, 3)–(21, 3) și ramurile spre colțuri, la 45°. */
function e(x: number, y: number): number {
  return Math.min(laSegment(x, y, 3, 3, 21, 3), laSegment(x, y, 3, 3, 0, 0), laSegment(x, y, 3, 3, 0, 6), laSegment(x, y, 21, 3, 24, 0), laSegment(x, y, 21, 3, 24, 6));
}
/**
 * Axa lucrării e din eșantioane la 0,02 mm (ca la V-carve), deci e-ul ei e cu cel mult câteva sutimi față de cel de pe hârtie;
 * pe peretele fâșiei, σ' se mișcă cu cel mult 4σ/9 pe mm de e, iar ținta cu cel mult 1 pe mm de σ': 0,02 mm.
 */
const TOL_AXA = 0.02;
const G: GrilaOracol = { x0: -7.5, y0: -7.5, latime: 19.5, inaltime: 11, celula: 0.1 };
const centru = (k: number, nx: number, g = G): { readonly x: number; readonly y: number } =>
  ({ x: g.x0 + ((k % nx) + 0.5) * g.celula, y: g.y0 + (Math.floor(k / nx) + 0.5) * g.celula });
const BILA: SculaOracol = { tip: 'bila', diametru: 6 };

test('perna ridicată scalată pe o fâșie: creasta la față pe toată lungimea; nimic sub țintă; peretele cu creasta inelelor; banda; foaia neatinsă', () => {
  const r = traseuPerna(P());
  if (!r.ok) assert.fail(r.motiv);
  const o = judeca(gcode(r.miscari), G, BILA);
  // Peretele fâșiei, între σ = 0,5 și 2,4: un plan cu panta 4/3 (σ' = 4σ/3), cu inelele la 0,5 mm pe orizontală: centrele
  // bilei la 0,5 / cos α = 0,833 mm unul de altul, creasta pe normală 3 − √(9 − 0,4167²) = 0,029, pe verticală / cos α = 0,048;
  // plus cota luată cu e-ul micșorat cu pasul punctelor (cel mult 0,02 · 4σ/9 ≤ 0,011) și axa (0,02).
  const creasta = (3 - Math.sqrt(9 - (0.5 / 0.6 / 2) ** 2)) / 0.6 + 0.011 + TOL_AXA;
  let sub = 0, perete = 0, varf = Infinity, banda = -Infinity, foaie = Infinity;
  for (let k = 0; k < o.z.length; k++) {
    const { x, y } = centru(k, o.nx);
    const s = sigma(x, y);
    const t = s < -M ? 0 : s <= 0 ? -4 : -adancimePernaScalata(V90, 4, M, 'ridicat', s, e(x, y));
    sub = Math.max(sub, t - o.z[k]!);
    if (s >= 0.5 && s <= 2.4 && x > 6) perete = Math.max(perete, o.z[k]! - t);
    if (Math.abs(y - 3) < 0.06 && x > 6) varf = Math.min(varf, o.z[k]!);
    if (s >= -3.5 && s <= -3 && x > 0) banda = Math.max(banda, o.z[k]!);
    if (s < -M - 0.05) foaie = Math.min(foaie, o.z[k]!);
  }
  assert.ok(sub <= o.marja + TOL_AXA, `tăiat sub țintă: ${sub.toFixed(5)} mm`);
  assert.ok(perete <= creasta + o.marja, `peretele la ${perete.toFixed(5)} mm peste țintă (pe hârtie ${creasta.toFixed(5)})`);
  assert.ok(varf >= -0.05, `creasta la ${varf.toFixed(4)}: pe distanță ar fi la −1, scalată trebuie la față`);
  assert.ok(banda <= -4 + (3 - Math.sqrt(9 - 0.0625)) + o.marja + 1e-6, `banda urcă la ${banda}`);
  assert.ok(foaie >= -o.marja - 1e-6, `foaia de dincolo atinsă: ${foaie}`);
});

test('perna ridicată scalată: fiecare trecere scoate cel mult pasul (prefixele, pe oracol)', () => {
  const r = traseuPerna(P({ pas: 1.5 }));
  if (!r.ok) assert.fail(r.motiv);
  assert.equal(r.statistici.sfarsitTreceri.length, 3);
  let dinainte: Float64Array | null = null;
  for (const sf of r.statistici.sfarsitTreceri) {
    const o = judeca(gcode(r.miscari, sf), G, BILA);
    const acum = Float64Array.from(o.z, (v) => Math.min(v, 0));
    let max = 0;
    for (let k = 0; k < acum.length; k++) max = Math.max(max, (dinainte ? dinainte[k]! : 0) - acum[k]!);
    assert.ok(max <= 1.5 + o.marja + 1e-9, `o trecere a scos ${max.toFixed(5)} mm`);
    dinainte = acum;
  }
});

test('perna adâncită scalată pe fâșie: nimic sub țintă, nicăieri sub −H; freza dreaptă nu se montează (n-are fund plat)', () => {
  const r = traseuPerna(P({ perna: { sens: 'adancit', inaltime: 'latime' }, fundPlat: { diametru: 6, pasLateral: 2.4, sens: 'urcare' } }));
  if (!r.ok) assert.fail(r.motiv);
  assert.equal(r.fund.length, 0);
  assert.ok(r.avertismente.some((a) => /fund plat/.test(a)), r.avertismente.join(' | '));
  const g: GrilaOracol = { x0: -1, y0: -1, latime: 13, inaltime: 8, celula: 0.1 };
  const o = judeca(gcode(r.miscari), g, BILA);
  let sub = 0, jos = Infinity;
  for (let k = 0; k < o.z.length; k++) {
    const { x, y } = centru(k, o.nx, g);
    const s = sigma(x, y);
    const t = -adancimePernaScalata(V90, 4, M, 'adancit', s, e(x, y));
    sub = Math.max(sub, t - o.z[k]!);
    jos = Math.min(jos, o.z[k]!);
  }
  assert.ok(sub <= o.marja + TOL_AXA, `tăiat sub țintă: ${sub.toFixed(5)} mm`);
  assert.ok(jos >= -4 - o.marja - 1e-6, `sub −H: ${jos}`);
});

test('perna ridicată scalată cu freza dreaptă pe bandă: banda plată, nimic sub țintă, bila doar dincolo de −R', () => {
  const r = traseuPerna(P({ perna: { sens: 'ridicat', inaltime: 'latime', margine: 10 }, fundPlat: { diametru: 6, pasLateral: 2.4, sens: 'urcare' } }));
  if (!r.ok) assert.fail(r.motiv);
  assert.ok(r.fund.length > 0);
  const g: GrilaOracol = { x0: -11, y0: -11, latime: 23, inaltime: 14, celula: 0.1 };
  const b = judeca(gcode(r.miscari), g, BILA), f = judeca(gcode(r.fund), g, { tip: 'plata', diametru: 6 });
  const marja = Math.max(b.marja, f.marja);
  const creasta = (3 - Math.sqrt(9 - (0.5 / 0.6 / 2) ** 2)) / 0.6 + 0.011 + TOL_AXA;
  let sub = 0, perete = 0, bandaMin = Infinity, bandaMax = -Infinity;
  for (let k = 0; k < b.z.length; k++) {
    const { x, y } = centru(k, b.nx, g);
    const z = Math.min(b.z[k]!, f.z[k]!);
    const s = sigma(x, y);
    const t = s < -10 ? 0 : s <= 0 ? -4 : -adancimePernaScalata(V90, 4, 10, 'ridicat', s, e(x, y));
    sub = Math.max(sub, t - z);
    // Peretele pernei îl face tot bila, cu inelele dintre −R și contur: creasta ca fără freza dreaptă.
    if (s >= 0.5 && s <= 2.4 && x > 6) perete = Math.max(perete, z - t);
    if (s >= -9.95 && s <= -3.05) { bandaMin = Math.min(bandaMin, z); bandaMax = Math.max(bandaMax, z); }
  }
  assert.ok(sub <= marja + TOL_AXA, `tăiat sub țintă: ${sub.toFixed(5)} mm`);
  assert.ok(perete <= creasta + marja, `peretele la ${perete.toFixed(5)} mm peste țintă (pe hârtie ${creasta.toFixed(5)})`);
  assert.ok(bandaMax <= -4 + marja + 1e-6 && bandaMin >= -4 - marja - 1e-6, `banda între ${bandaMin} și ${bandaMax}`);
});

test('pe axa lucrării, nimic sub țintă, fără toleranța axei: perna ridicată și cea adâncită, pe fâșie și pe un L', () => {
  // Ținta scalată e definită pe axa calculată de lucrare (distanța la ea crește cu cel mult 1 pe mm): față de ea, programul nu
  // taie nimic sub țintă peste marja oracolului, oricât de departe ar fi axa de cea de pe hârtie.
  const L: Contur = { inchis: true, varfuri: ([[0, 0], [16, 0], [16, 5], [5, 5], [5, 12], [0, 12]] as const).map(([x, y]) => ({ p: { x, y }, s: { tip: 'L' as const } })) };
  for (const [contur, g] of [
    [conturDreptunghi(0, 0, 24, 6, 0), { x0: -4, y0: -4, latime: 16, inaltime: 7, celula: 0.1 }],
    [L, { x0: -1, y0: -1, latime: 10, inaltime: 14, celula: 0.1 }],
  ] as const) {
    const axa = distantaAxa([contur]);
    if (typeof axa === 'string') assert.fail(axa);
    const sig = (x: number, y: number): number => sigmaPoligon(x, y, contur);
    for (const sens of ['ridicat', 'adancit'] as const) {
      const r = traseuPerna(P({ contururi: [contur], perna: sens === 'ridicat' ? { sens, inaltime: 'latime', margine: M } : { sens, inaltime: 'latime' } }));
      if (!r.ok) assert.fail(r.motiv);
      const o = judeca(gcode(r.miscari), g, BILA);
      let sub = 0;
      for (let k = 0; k < o.z.length; k++) {
        const { x, y } = centru(k, o.nx, g);
        const s = sig(x, y);
        const t = -adancimePernaScalata(V90, 4, M, sens, s, s > 0 ? axa({ x, y }) : 1);
        sub = Math.max(sub, t - o.z[k]!);
      }
      assert.ok(sub <= o.marja + 1e-6, `${sens}: tăiat sub țintă ${sub.toFixed(5)} mm (marja ${o.marja.toFixed(5)})`);
    }
  }
});

/** Distanța cu semn la un poligon (pozitivă înăuntru), pe hârtie. */
function sigmaPoligon(x: number, y: number, c: Contur): number {
  const v = c.varfuri.map((q) => q.p);
  let d = Infinity, inauntru = false;
  for (let i = 0, j = v.length - 1; i < v.length; j = i++) {
    const a = v[j]!, b = v[i]!;
    d = Math.min(d, laSegment(x, y, a.x, a.y, b.x, b.y));
    if ((a.y > y) !== (b.y > y) && x < a.x + ((y - a.y) * (b.x - a.x)) / (b.y - a.y)) inauntru = !inauntru;
  }
  return inauntru ? d : -d;
}

test('drumul, des eșantionat (la 0,002 mm), nu coboară nicăieri sub cota cerută acolo, pe axa lucrării: ridicat și adâncit', () => {
  // Proba exactă a siguranței cotei pe puncte: între două puncte ale profilului, Z e liniar, iar în orice punct c al drumului
  // trebuie să fie cel puțin marginea de sus a țintei în c (σ pe hârtie, e pe axa lucrării). Oracolul simulării nu vede abateri
  // de câteva miimi (marja lui); proba aceasta, da.
  const contur = conturDreptunghi(0, 0, 24, 6, 0);
  const axa = distantaAxa([contur]);
  if (typeof axa === 'string') assert.fail(axa);
  for (const sens of ['ridicat', 'adancit'] as const) {
    const r = traseuPerna(P({ pas: 4, perna: sens === 'ridicat' ? { sens, inaltime: 'latime', margine: M } : { sens, inaltime: 'latime' } }));
    if (!r.ok) assert.fail(r.motiv);
    let x = 0, y = 0, z = 5, sub = 0, puncte = 0;
    const judeca1 = (px: number, py: number, pz: number): void => {
      // Pe inelul de la −R, discul frezei atinge insula doar pe margine (la colțul ascuțit, chiar în vârful crestei): σ-ul
      // calculat iese acolo cu 4e-16 peste −3, iar marginea de sus ar sări la −h(R). Inelul e la −R, deci σ e −R.
      const s0 = sigma(px, py), s = Math.abs(s0 + 3) < 1e-9 ? -3 : s0;
      if (sens === 'adancit' && s <= 1e-9) return;
      const cerut = cotaPernaScalata(BILA6, V90, 4, sens, s, s > 0 || sens === 'ridicat' ? axa({ x: px, y: py }) : 0);
      sub = Math.max(sub, cerut - pz);
      puncte++;
    };
    for (const q of r.miscari) {
      if (q.tip !== 'rapida' && q.tip !== 'taiere' && q.tip !== 'arc') continue;
      const x1 = q.la.X ?? x, y1 = q.la.Y ?? y, z1 = q.la.Z ?? z;
      const xy = q.la.X !== undefined || q.la.Y !== undefined;
      if (q.tip === 'taiere' && xy) {
        const n = Math.max(1, Math.ceil(Math.hypot(x1 - x, y1 - y) / 0.002));
        for (let i = 0; i <= n; i++) judeca1(x + ((x1 - x) * i) / n, y + ((y1 - y) * i) / n, z + ((z1 - z) * i) / n);
      } else if (q.tip === 'arc') {
        const a0 = Math.atan2(y - q.centru.y, x - q.centru.x), raza = Math.hypot(x - q.centru.x, y - q.centru.y);
        let da = Math.atan2(y1 - q.centru.y, x1 - q.centru.x) - a0;
        if (q.sens === 'orar' && da > 0) da -= 2 * Math.PI;
        if (q.sens !== 'orar' && da < 0) da += 2 * Math.PI;
        const n = Math.max(1, Math.ceil((Math.abs(da) * raza) / 0.002));
        for (let i = 0; i <= n; i++) {
          const a = a0 + (da * i) / n;
          judeca1(q.centru.x + raza * Math.cos(a), q.centru.y + raza * Math.sin(a), z + ((z1 - z) * i) / n);
        }
      }
      x = x1; y = y1; z = z1;
    }
    assert.ok(puncte > 10_000, `${sens}: doar ${puncte} puncte judecate`);
    // Cota drumului și cea cerută sunt două margini de sus, fiecare cu cel mult `PRAG_COTA` peste maxim.
    assert.ok(sub <= PRAG_COTA, `${sens}: drumul coboară cu ${sub.toFixed(6)} mm sub cota cerută`);
  }
});
