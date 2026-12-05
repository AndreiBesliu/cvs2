/**
 * Textura din freză (ADR 0307, felia 17.A↑a), pe hârtie și pe oracolul simulării, scrisă înaintea lucrării.
 *
 * - Rândurile: ⌈H / s⌉, la distanța H / n, primul la jumătate de distanță de margine (H, înălțimea regiunii pe direcția
 *   rândurilor, după decalarea „Înăuntru” cu r(d_max)).
 * - Textura regulată (L_min = L_max, o_max = 0, d_min = d_max): pe un interval de 100 cu L = 10, exact 10 scobituri, fără fază;
 *   capătul mai scurt decât L_min / 2 se lipește de cea de dinainte, unul mai lung e o scobitură mai puțin adâncă (d · L / L_min).
 * - Scobitura: arcul (parabola, N par, abaterea sub 0,005) și V-ul (două rampe), cu capetele la față.
 * - Drumul: între scobiturile unui interval, la 1 mm deasupra feței; între intervale, la Z sigur; rândurile în zigzag.
 * - Avansul: o coborâre mai abruptă decât lasă plonjarea merge cu avansul de plonjare.
 * - Sămânța: același program la aceeași sămânță, altul la alta; valorile la întâmplare, în marginile lor.
 * - Pe oracol: nimic sub −d_max; cu „Înăuntru”, nimic tăiat în afara desenului (și pe un inel rotit, cu arce); scobitura
 *   regulată, la −d la mijloc.
 * - Refuzurile, cu motivul.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  RIDICARE, razaTaieturii, traseuTextura, type ParametriTextura, type RezultatTextura, type SculaTextura,
} from '../../src/cam/textura.ts';
import { arc, conturDreptunghi, LINIE, type Contur } from '../../src/geom/conturBaza.ts';
import type { Miscare } from '../../src/ir/ir.ts';
import { judeca, type GrilaOracol, type SculaOracol } from '../oracles/simulare.ts';

const aproape = (a: number, b: number, tol = 1e-9): boolean => Math.abs(a - b) <= tol;
const BILA6: SculaTextura = { diametru: 6, forma: { tip: 'bila' } };
const V90: SculaTextura = { diametru: 12, forma: { tip: 'v', unghi: 90 } };
const TOR6: SculaTextura = { diametru: 6, forma: { tip: 'toroidala', raza: 1 } };
const PLATA6: SculaTextura = { diametru: 6 };

function parametri(p: Partial<ParametriTextura> = {}): ParametriTextura {
  return {
    contururi: [conturDreptunghi(0, 0, 100, 20)], scula: BILA6, adancime: 1, adancimeMin: 1, pas: 3, pasLateral: 5, unghi: 0,
    lungimeMin: 10, lungimeMax: 10, suprapunere: 0, samanta: 1, forma: 'arc', margine: 'centru',
    avans: 1000, avansPlonjare: 300, zSigur: 5, ...p,
  };
}
function bun(r: RezultatTextura): Extract<RezultatTextura, { ok: true }> {
  if (!r.ok) assert.fail(r.motiv);
  return r;
}
/** Un cerc ca două arce (bulge 1: semicercuri), trigonometric; `gaura`: orar. */
function cerc(cx: number, cy: number, r: number, gaura = false): Contur {
  const b = gaura ? -1 : 1;
  return { inchis: true, varfuri: [{ p: { x: cx + r, y: cy }, s: arc(b) }, { p: { x: cx - r, y: cy }, s: arc(b) }] };
}

// ── Raza tăieturii ─────────────────────────────────────────────────────────────────────────────────────────────────────

test('raza tăieturii la față, pe hârtie: bila √(2Rd − d²), V-ul d·tan(θ/2) (cu vârful), toroidala a + √(2ρd − d²), plata R', () => {
  assert.ok(aproape(razaTaieturii(BILA6, 1), Math.sqrt(5), 1e-12));
  assert.ok(aproape(razaTaieturii(BILA6, 3), 3, 1e-12));
  assert.ok(aproape(razaTaieturii(BILA6, 4), 3, 1e-12), 'peste R, cât freza');
  assert.ok(aproape(razaTaieturii(V90, 2), 2, 1e-12));
  assert.ok(aproape(razaTaieturii({ diametru: 12, forma: { tip: 'v', unghi: 60, varf: 1 } }, 2), 0.5 + 2 * Math.tan(Math.PI / 6), 1e-12));
  assert.ok(aproape(razaTaieturii(V90, 10), 6, 1e-12), 'peste înălțimea conului, cât freza');
  assert.ok(aproape(razaTaieturii(TOR6, 0.5), 2 + Math.sqrt(0.75), 1e-12));
  assert.ok(aproape(razaTaieturii(TOR6, 2), 3, 1e-12));
  assert.ok(aproape(razaTaieturii(PLATA6, 0.1), 3, 1e-12));
});

// ── Rândurile și scobiturile, pe hârtie ────────────────────────────────────────────────────────────────────────────────

test('textura regulată pe 100 × 20, „Centrul pe desen”: 4 rânduri la 5, câte 10 scobituri de 10, fără fază, adânci de 1', () => {
  const r = bun(traseuTextura(parametri()));
  assert.equal(r.statistici.randuri, 4);
  assert.equal(r.statistici.intervale, 4);
  assert.equal(r.statistici.taieturi, 40);
  const ys = [...new Set(r.taieturi.map((t) => t.rand))].map((k) => r.taieturi.find((t) => t.rand === k)!.a.y);
  assert.deepEqual(ys.map((y) => Math.round(y * 1e9) / 1e9), [2.5, 7.5, 12.5, 17.5]);
  for (let k = 0; k < 4; k++) {
    const ale = r.taieturi.filter((t) => t.rand === k);
    assert.equal(ale.length, 10);
    // Zigzag: rândurile pare de la stânga la dreapta, cele impare invers; fiecare scobitură, în sensul rândului.
    const xs = ale.map((t) => [t.a.x, t.b.x]);
    const asteptat = Array.from({ length: 10 }, (_, i) => (k % 2 === 0 ? [10 * i, 10 * i + 10] : [100 - 10 * i, 90 - 10 * i]));
    xs.forEach(([a, b], i) => {
      assert.ok(aproape(a!, asteptat[i]![0]!, 1e-9) && aproape(b!, asteptat[i]![1]!, 1e-9), `rândul ${k}, scobitura ${i}: ${a}–${b}`);
    });
    for (const t of ale) assert.equal(t.adancime, 1);
  }
});

test('„Înăuntru”: regiunea decalată cu r(1) = √5; 4 rânduri la H / 4, 9 scobituri de 10 și capătul de 5,528, mai puțin adânc', () => {
  const r = bun(traseuTextura(parametri({ margine: 'inauntru' })));
  const q = Math.sqrt(5), H = 20 - 2 * q, W = 100 - 2 * q;
  assert.equal(r.statistici.randuri, 4);
  const y0 = r.taieturi.filter((t) => t.rand === 0);
  assert.ok(aproape(y0[0]!.a.y, q + H / 8, 1e-6), `primul rând la jumătate de distanță: ${y0[0]!.a.y}`);
  const y1 = r.taieturi.find((t) => t.rand === 1)!;
  assert.ok(aproape(y1.a.y - y0[0]!.a.y, H / 4, 1e-6));
  assert.equal(y0.length, 10);
  for (let i = 0; i < 9; i++) {
    assert.ok(aproape(y0[i]!.a.x, q + 10 * i, 1e-6) && aproape(y0[i]!.b.x, q + 10 * i + 10, 1e-6));
    assert.equal(y0[i]!.adancime, 1);
  }
  const capat = y0[9]!;
  assert.ok(aproape(capat.b.x - capat.a.x, W - 90, 1e-6), 'capătul, cât a rămas');
  assert.ok(aproape(capat.adancime, (W - 90) / 10, 1e-6), 'mai puțin adânc, cu L / L_min');
});

test('un capăt sub L_min / 2 se lipește de scobitura de dinainte', () => {
  // Pe 104, cu L = 10: 10 scobituri, ultima de 14 (restul de 4 e sub 5).
  const r = bun(traseuTextura(parametri({ contururi: [conturDreptunghi(0, 0, 104, 5)] })));
  const ale = r.taieturi.filter((t) => t.rand === 0);
  assert.equal(ale.length, 10);
  assert.ok(aproape(ale[9]!.b.x - ale[9]!.a.x, 14, 1e-9));
  assert.equal(ale[9]!.adancime, 1);
});

test('scobitura în arc: N par, z = −4d·u(1 − u) în vârfuri, capetele la față; în V: două rampe', () => {
  const r = bun(traseuTextura(parametri({ contururi: [conturDreptunghi(0, 0, 10, 5)] })));
  // N = 2·⌈√(d / 0,005) / 2⌉ = 16 la d = 1.
  const t = r.miscari.filter((m): m is Extract<Miscare, { tip: 'taiere' }> => m.tip === 'taiere');
  const scob = t.filter((m) => m.la.X !== undefined);
  assert.equal(scob.length, 16);
  scob.forEach((m, j) => {
    const u = (j + 1) / 16;
    assert.ok(aproape(m.la.X!, 10 * u, 1e-9), `X ${m.la.X}`);
    assert.ok(aproape(m.la.Z!, -4 * u * (1 - u), 1e-12), `Z ${m.la.Z}`);
  });
  const v = bun(traseuTextura(parametri({ contururi: [conturDreptunghi(0, 0, 10, 5)], forma: 'v' })));
  const sv = v.miscari.filter((m): m is Extract<Miscare, { tip: 'taiere' }> => m.tip === 'taiere' && m.la.X !== undefined);
  assert.equal(sv.length, 2);
  assert.ok(aproape(sv[0]!.la.X!, 5) && aproape(sv[0]!.la.Z!, -1) && aproape(sv[1]!.la.X!, 10) && aproape(sv[1]!.la.Z!, 0));
});

test('drumul: la 1 mm deasupra feței între scobiturile unui interval, la Z sigur între rânduri; intrarea pe față, cu plonjarea', () => {
  const r = bun(traseuTextura(parametri({ contururi: [conturDreptunghi(0, 0, 30, 10)] })));
  const m = r.miscari;
  // Rapidele: Z sigur, apoi XY, apoi 1 mm; coborârea la 0 cu plonjarea; între scobituri, XY la 1 mm.
  const rapide = m.filter((q) => q.tip === 'rapida');
  assert.ok(rapide.every((q) => q.la.Z === undefined || q.la.Z === 5 || q.la.Z === RIDICARE), 'doar Z sigur sau 1 mm');
  assert.equal(RIDICARE, 1);
  const intrari = m.filter((q) => q.tip === 'taiere' && q.la.X === undefined && q.la.Z === 0);
  assert.equal(intrari.length, r.statistici.taieturi);
  for (const q of intrari) assert.equal(q.tip === 'taiere' && q.avans, 300);
  // Între rândurile 0 și 1 freza urcă la Z sigur.
  const iz = m.findIndex((q, i) => i > 0 && q.tip === 'rapida' && q.la.Z === 5 && m.slice(0, i).some((p) => p.tip === 'taiere'));
  assert.ok(iz > 0, 'urcarea la Z sigur după primul interval');
  assert.deepEqual(m.at(-1), { tip: 'rapida', la: { Z: 5 } }, 'la capăt, freza stă la Z sigur');
  // Nicio tăiere deasupra feței sau sub −d_max.
  for (const q of m) if (q.tip === 'taiere' && q.la.Z !== undefined) assert.ok(q.la.Z <= 1e-12 && q.la.Z >= -1 - 1e-12);
});

test('avansul: o coborâre mai abruptă decât lasă plonjarea merge cu plonjarea; restul, cu avansul', () => {
  const r = bun(traseuTextura(parametri({ contururi: [conturDreptunghi(0, 0, 10, 5)] })));
  let x = 0, z = 1;
  let abrupte = 0;
  for (const q of r.miscari) {
    if (q.tip === 'rapida') { x = q.la.X ?? x; z = q.la.Z ?? z; continue; }
    if (q.tip !== 'taiere') continue;
    const nx = q.la.X ?? x, nz = q.la.Z ?? z;
    const dz = z - nz, l = Math.hypot(nx - x, dz);
    if (q.la.X !== undefined) {
      const peste = dz > 0 && (1000 * dz) / l > 300;
      if (peste) abrupte++;
      assert.equal(q.avans, peste ? 300 : 1000, `x ${nx}, z ${nz}`);
    }
    x = nx; z = nz;
  }
  assert.ok(abrupte >= 1, 'primul segment al arcului (panta 0,4 la capăt) e peste raportul 0,3');
});

// ── Sămânța ────────────────────────────────────────────────────────────────────────────────────────────────────────────

const ALEATOR: Partial<ParametriTextura> = {
  contururi: [conturDreptunghi(0, 0, 80, 40)], adancime: 1.5, adancimeMin: 0.5, lungimeMin: 8, lungimeMax: 20, suprapunere: 3,
  pasLateral: 3, margine: 'inauntru',
};

test('sămânța: aceeași sămânță, același program; alta, alt program', () => {
  const a = bun(traseuTextura(parametri({ ...ALEATOR, samanta: 7 })));
  const b = bun(traseuTextura(parametri({ ...ALEATOR, samanta: 7 })));
  const c = bun(traseuTextura(parametri({ ...ALEATOR, samanta: 8 })));
  assert.deepEqual(a.miscari, b.miscari);
  assert.notDeepEqual(a.miscari, c.miscari);
});

test('valorile la întâmplare, în margini: lungimea, adâncimea, suprapunerea; scobiturile în interval; prima cu fază', () => {
  const r = bun(traseuTextura(parametri({ ...ALEATOR, samanta: 12345 })));
  const q = razaTaieturii(BILA6, 1.5);
  let faze = 0;
  for (let k = 0; k < r.statistici.randuri; k++) {
    const ale = r.taieturi.filter((t) => t.rand === k).map((t) => (t.a.x < t.b.x ? t : { ...t, a: t.b, b: t.a }))
      .sort((u, v) => u.a.x - v.a.x);
    if (ale.length === 0) continue;
    assert.ok(ale[0]!.a.x >= q - 1e-9 && ale.at(-1)!.b.x <= 80 - q + 1e-9, 'în intervalul decalat');
    if (ale[0]!.a.x > q + 1e-9 || ale[0]!.b.x - ale[0]!.a.x < 8 - 1e-9) faze++;
    for (let i = 0; i < ale.length; i++) {
      const t = ale[i]!, L = t.b.x - t.a.x;
      assert.ok(L >= 4 - 1e-9 && L <= 20 + 4 + 1e-9, `lungimea ${L}`);
      assert.ok(t.adancime <= 1.5 + 1e-12 && t.adancime >= 0.5 * Math.min(1, L / 8) - 1e-12, `adâncimea ${t.adancime}`);
      if (L >= 8) assert.ok(t.adancime >= 0.5 - 1e-12);
      if (i > 0) {
        const o = ale[i - 1]!.b.x - t.a.x;
        assert.ok(o >= -1e-9 && o <= 3 + 1e-9, `suprapunerea ${o}`);
      }
    }
  }
  assert.ok(faze >= 1, 'cel puțin un rând pornește cu faza');
});

// ── Pe oracolul simulării ──────────────────────────────────────────────────────────────────────────────────────────────

function gcode(m: readonly Miscare[]): string {
  const l = ['G21 G90', 'G0 X0 Y0 Z5'];
  const f = (v: number) => v.toFixed(5);
  for (const q of m) {
    if (q.tip !== 'rapida' && q.tip !== 'taiere') continue;
    const ax = (['X', 'Y', 'Z'] as const).filter((k) => q.la[k] !== undefined).map((k) => `${k}${f(q.la[k]!)}`).join(' ');
    l.push(`${q.tip === 'rapida' ? 'G0' : 'G1'} ${ax}${q.tip === 'taiere' ? ` F${q.avans}` : ''}`);
  }
  return l.join('\n');
}
const oracolul = (s: SculaTextura): SculaOracol =>
  s.forma?.tip === 'bila' ? { tip: 'bila', diametru: s.diametru }
    : s.forma?.tip === 'v' ? { tip: 'v', diametru: s.diametru, unghi: s.forma.unghi }
      : s.forma?.tip === 'toroidala' ? { tip: 'toroidala', diametru: s.diametru, raza: s.forma.raza } : { tip: 'plata', diametru: s.diametru };

test('pe oracol, „Înăuntru” pe un dreptunghi: nimic sub −d_max, nimic tăiat în afara desenului (bila, V-ul, toroidala)', () => {
  const G: GrilaOracol = { x0: -3, y0: -3, latime: 46, inaltime: 36, celula: 0.1 };
  for (const scula of [BILA6, V90, TOR6]) {
    const r = bun(traseuTextura(parametri({
      contururi: [conturDreptunghi(0, 0, 40, 30)], scula, adancime: 1.2, adancimeMin: 0.4, lungimeMin: 5, lungimeMax: 12,
      suprapunere: 2, pasLateral: 2.5, margine: 'inauntru', samanta: 99,
    })));
    const o = judeca(gcode(r.miscari), G, oracolul(scula));
    assert.ok(o.varf >= -1.2 - 1e-9, `${scula.forma?.tip}: vârful la ${o.varf}`);
    let taiate = 0;
    for (let j = 0; j < o.ny; j++) for (let i = 0; i < o.nx; i++) {
      const z = o.z[j * o.nx + i]!;
      const x = G.x0 + (i + 0.5) * G.celula, y = G.y0 + (j + 0.5) * G.celula;
      const afara = x < 0 || x > 40 || y < 0 || y > 30;
      if (z < -1e-6) taiate++;
      if (afara) assert.ok(z >= -1e-6, `${scula.forma?.tip}: tăiat în afara desenului la (${x.toFixed(2)}, ${y.toFixed(2)}): ${z}`);
    }
    assert.ok(taiate > 10000, `${scula.forma?.tip}: textura taie (${taiate} celule)`);
  }
});

test('pe oracol, un inel rotit la 30° (arce, cu o gaură): nimic tăiat în afara inelului', () => {
  const G: GrilaOracol = { x0: -32, y0: -32, latime: 64, inaltime: 64, celula: 0.1 };
  const r = bun(traseuTextura(parametri({
    contururi: [cerc(0, 0, 30), cerc(0, 0, 12, true)], adancime: 1, adancimeMin: 0.3, lungimeMin: 4, lungimeMax: 9, suprapunere: 1.5,
    pasLateral: 2, unghi: 30, margine: 'inauntru', samanta: 3,
  })));
  const o = judeca(gcode(r.miscari), G, oracolul(BILA6));
  assert.ok(o.varf >= -1 - 1e-9);
  let taiate = 0;
  for (let j = 0; j < o.ny; j++) for (let i = 0; i < o.nx; i++) {
    const z = o.z[j * o.nx + i]!;
    const x = G.x0 + (i + 0.5) * G.celula, y = G.y0 + (j + 0.5) * G.celula, d = Math.hypot(x, y);
    if (z < -1e-6) taiate++;
    if (d > 30 || d < 12) assert.ok(z >= -1e-6, `tăiat în afara inelului la (${x.toFixed(2)}, ${y.toFixed(2)}), d = ${d.toFixed(3)}: ${z}`);
  }
  assert.ok(taiate > 50000, `textura taie (${taiate} celule)`);
  // Rândurile la 30°: fiecare scobitură merge pe direcția (cos 30°, sin 30°), într-un sens sau în celălalt.
  for (const t of r.taieturi) {
    const dx = t.b.x - t.a.x, dy = t.b.y - t.a.y, L = Math.hypot(dx, dy);
    assert.ok(aproape(Math.abs(dx / L), Math.cos(Math.PI / 6), 1e-9) && aproape(Math.abs(dy / L), 0.5, 1e-9));
  }
});

test('pe oracol, textura regulată: la mijlocul fiecărei scobituri, adâncimea d (±0,01); la capete, fața', () => {
  const G: GrilaOracol = { x0: -4, y0: -4, latime: 108, inaltime: 13, celula: 0.05 };
  const r = bun(traseuTextura(parametri({ contururi: [conturDreptunghi(0, 0, 100, 5)], pasLateral: 5 })));
  const o = judeca(gcode(r.miscari), G, oracolul(BILA6));
  const z = (x: number, y: number) => o.z[Math.floor((y - G.y0) / G.celula) * o.nx + Math.floor((x - G.x0) / G.celula)]!;
  for (let i = 0; i < 10; i++) assert.ok(Math.abs(z(10 * i + 5.025, 2.525) + 1) <= 0.01, `scobitura ${i}: ${z(10 * i + 5.025, 2.525)}`);
  assert.ok(z(-3.5, 2.525) >= -1e-9, 'înaintea primei scobituri, fața');
});

// ── Refuzurile ─────────────────────────────────────────────────────────────────────────────────────────────────────────

test('refuzurile, cu motivul: adâncimea peste pas, profilul desenat, valorile greșite, freza care nu încape', () => {
  const motiv = (p: Partial<ParametriTextura>): string => {
    const r = traseuTextura(parametri(p));
    assert.equal(r.ok, false, JSON.stringify(p));
    return r.ok ? '' : r.motiv;
  };
  assert.match(motiv({ adancime: 3.5, adancimeMin: 1 }), /pasul/);
  assert.match(motiv({ scula: { diametru: 6, forma: { tip: 'profil', puncte: [[0, 0], [3, 3]] } } }), /profil/);
  assert.match(motiv({ adancimeMin: 1.5 }), /adâncimea minimă/);
  assert.match(motiv({ adancimeMin: 0 }), /adâncimea minimă/);
  assert.match(motiv({ lungimeMax: 5 }), /lungimea/);
  assert.match(motiv({ lungimeMin: 0 }), /lungimea/);
  assert.match(motiv({ suprapunere: 10 }), /suprapunerea/);
  assert.match(motiv({ suprapunere: -1 }), /suprapunerea/);
  assert.match(motiv({ pasLateral: 0 }), /pasul lateral/);
  assert.match(motiv({ samanta: 1.5 }), /sămânța/);
  assert.match(motiv({ contururi: [] }), /contur/);
  assert.match(motiv({ contururi: [conturDreptunghi(0, 0, 4, 4)], margine: 'inauntru' }), /nu încape/);
});

// ── Rândul prin capetele segmentelor (recenzia lui 17.A↑a–d, 47550282349) ────────────────────────────────────────────────

/** Scobiturile rândului k, ca [min x, max x], sortate. */
const peRand = (r: Extract<RezultatTextura, { ok: true }>, k: number): [number, number][] =>
  r.taieturi.filter((t) => t.rand === k).map((t): [number, number] => [Math.min(t.a.x, t.b.x), Math.max(t.a.x, t.b.x)]).sort((u, v) => u[0] - v[0]);

test('rândul care trece exact prin capetele segmentelor (regula semideschisă): cercul din arce, cu și fără gaură; liniile, arcele cu linii, cubicele', () => {
  // Cercul r20 în (50, 50), din două semicercuri: H = 40, distanța 8, deci 5 rânduri, al treilea la y = 50, prin vârfuri.
  const P = { margine: 'centru' as const, unghi: 0, pasLateral: 8 };
  const plin = bun(traseuTextura(parametri({ ...P, contururi: [cerc(50, 50, 20)] })));
  assert.equal(plin.statistici.randuri, 5);
  assert.deepEqual(peRand(plin, 2), [[30, 40], [40, 50], [50, 60], [60, 70]], 'rândul cel mai lat, [30, 70]');
  const cuGaura = bun(traseuTextura(parametri({ ...P, contururi: [cerc(50, 50, 20), conturDreptunghi(45, 45, 10, 10)] })));
  const r2 = peRand(cuGaura, 2);
  assert.ok(r2.length > 0);
  for (const [a, b] of r2) assert.ok(b <= 45 + 1e-9 || a >= 55 - 1e-9, `scobitură în gaură: [${a}, ${b}]`);
  assert.ok(aproape(r2[0]![0], 30) && aproape(r2.at(-1)![1], 70), 'inelul tăiat de la 30 la 70');
  assert.ok(r2.some(([, b]) => aproape(b, 45)) && r2.some(([a]) => aproape(a, 55)), 'până la gaură, de ambele părți');
  // Romb din linii, „D” din arc și linii, cerc din patru cubice: toate cu vârfurile (30, 50) și (70, 50) pe rândul y = 50.
  const romb: Contur = { inchis: true, varfuri: [{ p: { x: 30, y: 50 }, s: LINIE }, { p: { x: 50, y: 30 }, s: LINIE }, { p: { x: 70, y: 50 }, s: LINIE }, { p: { x: 50, y: 70 }, s: LINIE }] };
  const de: Contur = { inchis: true, varfuri: [{ p: { x: 30, y: 50 }, s: arc(1) }, { p: { x: 70, y: 50 }, s: LINIE }, { p: { x: 50, y: 70 }, s: LINIE }] };
  const k = 0.5522847498 * 20;
  const cubic: Contur = {
    inchis: true,
    varfuri: [
      { p: { x: 70, y: 50 }, s: { tip: 'C', c1: { x: 70, y: 50 + k }, c2: { x: 50 + k, y: 70 } } },
      { p: { x: 50, y: 70 }, s: { tip: 'C', c1: { x: 50 - k, y: 70 }, c2: { x: 30, y: 50 + k } } },
      { p: { x: 30, y: 50 }, s: { tip: 'C', c1: { x: 30, y: 50 - k }, c2: { x: 50 - k, y: 30 } } },
      { p: { x: 50, y: 30 }, s: { tip: 'C', c1: { x: 50 + k, y: 30 }, c2: { x: 70, y: 50 - k } } },
    ],
  };
  // Dreptunghiul cu colțuri rotunde (sferturi de cerc, fiecare tăiat de un rând o singură dată, pe partea lui): 0…100 × 0…40,
  // raza 10, rândurile la 4, 12, 20, 28, 36; la y = 4, colțurile cu centrele (10, 10) și (90, 10) dau x = 10 ∓ 8 și 90 ± 8.
  const rotunjit = bun(traseuTextura(parametri({ ...P, contururi: [conturDreptunghi(0, 0, 100, 40, 10)], lungimeMin: 4, lungimeMax: 4 })));
  const jos = peRand(rotunjit, 0);
  assert.ok(aproape(jos[0]![0], 2, 1e-9) && aproape(jos.at(-1)![1], 98, 1e-9), `colțurile: ${JSON.stringify(jos)}`);
  const sus = peRand(rotunjit, 4);
  assert.ok(aproape(sus[0]![0], 2, 1e-9) && aproape(sus.at(-1)![1], 98, 1e-9), `colțurile de sus: ${JSON.stringify(sus)}`);
  for (const [nume, c] of [['rombul', romb], ['„D”-ul', de], ['cercul din cubice', cubic]] as const) {
    const r = bun(traseuTextura(parametri({ ...P, contururi: [c] })));
    assert.equal(r.statistici.randuri, 5, nume);
    const x = peRand(r, 2);
    assert.equal(x.length, 4, `${nume}: ${JSON.stringify(x)}`);
    assert.ok(aproape(x[0]![0], 30) && aproape(x[3]![1], 70), `${nume}: ${JSON.stringify(x)}`);
  }
});

test('pe oracol, cercul drept prin capetele arcelor: rândul din mijloc tăiat; cu gaura, nimic tăiat în gaură', () => {
  const G: GrilaOracol = { x0: 25, y0: 25, latime: 50, inaltime: 50, celula: 0.1 };
  const P = { margine: 'centru' as const, unghi: 0, pasLateral: 8 };
  const z = (o: ReturnType<typeof judeca>, x: number, y: number): number => o.z[Math.floor((y - G.y0) / G.celula) * o.nx + Math.floor((x - G.x0) / G.celula)]!;
  const plin = judeca(gcode(bun(traseuTextura(parametri({ ...P, contururi: [cerc(50, 50, 20)] }))).miscari), G, oracolul(BILA6));
  // La mijlocul fiecărei scobituri (L = 10, de la 30): adâncimea plină.
  for (const x of [35, 45, 55, 65]) assert.ok(z(plin, x + 0.05, 50.05) < -0.9, `rândul y = 50 tăiat la x = ${x}: ${z(plin, x + 0.05, 50.05)}`);
  const cuGaura = judeca(gcode(bun(traseuTextura(parametri({ ...P, contururi: [cerc(50, 50, 20), conturDreptunghi(45, 45, 10, 10)] }))).miscari), G, oracolul(BILA6));
  for (let j = 0; j < cuGaura.ny; j++) for (let i = 0; i < cuGaura.nx; i++) {
    const x = G.x0 + (i + 0.5) * G.celula, y = G.y0 + (j + 0.5) * G.celula;
    if (x > 46 && x < 54 && y > 46 && y < 54) assert.ok(cuGaura.z[j * cuGaura.nx + i]! >= -1e-6, `tăiat în gaură la (${x.toFixed(2)}, ${y.toFixed(2)})`);
  }
  assert.ok(z(cuGaura, 35.05, 50.05) < -0.9 && z(cuGaura, 60.05, 50.05) < -0.9, 'inelul tăiat pe rândul din mijloc');
});

