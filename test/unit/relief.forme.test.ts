/**
 * Stratul din formă, partea pură (ADR 0325 §1, felia 19.1↑a): regiunea par-impar din contururi închise (linii, arce exacte,
 * cubice aplatizate la 0,001 mm), distanța exactă de la centrul fiecărei celule la contur și cele patru profiluri (plan, unghi,
 * rotunjit, cupolă), cu înălțimea de start, scara și limita. Valorile vin din oracolul pe hârtie (`test/oracles/relief.ts`,
 * fără importuri din `src/`): cercul (d = R − r), pătratul, inelul, rama, poligoane la întâmplare față de forța brută și o cale
 * din cubice. Pe cercul de rază R, cupola cu înălțimea R e semisfera √(R² − r²).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { arc, LINIE, type Contur } from '../../src/geom/conturBaza.ts';
import { distanteForma, motivForma, stratDinForma, tanGrade, type ParametriForma } from '../../src/relief/forme.ts';
import {
  distantaCercO, distantaInelO, distantaPoligoaneO, inaltimeFormaO, puncteArcO, puncteCubicaO, type PoligonO, type ProfilO,
} from '../oracles/relief.ts';

const poligon = (p: PoligonO): Contur => ({ inchis: true, varfuri: p.map(([x, y]) => ({ p: { x, y }, s: LINIE })) });
/** Cercul din `n` arce egale (bulge tan(π / 2n)), în sens trigonometric sau orar. */
function cerc(cx: number, cy: number, R: number, n: number, orar = false): Contur {
  const b = Math.tan(Math.PI / (2 * n)) * (orar ? -1 : 1), varfuri = [];
  for (let k = 0; k < n; k++) {
    const a = ((orar ? -1 : 1) * 2 * Math.PI * k) / n;
    varfuri.push({ p: { x: cx + R * Math.cos(a), y: cy + R * Math.sin(a) }, s: arc(b) });
  }
  return { inchis: true, varfuri };
}
const centru = (g: { celula: number }, i: number): number => (i + 0.5) * g.celula;

/** Compară distanțele cu oracolul, celulă cu celulă (golul cu golul). */
function comparaDistante(g: { nx: number; ny: number; celula: number }, d: Float64Array, o: (x: number, y: number) => number, tol: number): void {
  let pline = 0;
  for (let j = 0; j < g.ny; j++) {
    for (let i = 0; i < g.nx; i++) {
      const x = centru(g, i), y = centru(g, j), a = o(x, y), v = d[j * g.nx + i]!;
      if (Number.isNaN(a)) { assert.ok(Number.isNaN(v), `(${i}, ${j}) trebuia gol, e ${v}`); continue; }
      pline++;
      assert.ok(Math.abs(v - a) <= tol, `(${i}, ${j}): ${v}, pe hârtie ${a}`);
    }
  }
  assert.ok(pline > 0, 'regiunea are celule');
}

test('pătratul: regiunea și distanța la cea mai apropiată latură, exact', () => {
  const g = { nx: 40, ny: 40, celula: 0.5 }, p: PoligonO = [[2, 2], [18, 2], [18, 18], [2, 18]];
  comparaDistante(g, distanteForma(g, [poligon(p)]), (x, y) => distantaPoligoaneO(x, y, [p]), 1e-12);
});

// Centrul cercului pe centrul unei celule (D = R), raza nu: nicio celulă nu cade chiar pe contur, unde înăuntru și afară
// sunt ambigue.
test('cercul din arce (două, patru, opt; trigonometric și orar): d = R − r, la 1e-12', () => {
  const g = { nx: 41, ny: 41, celula: 0.5 }, cx = 10.25, cy = 10.25, R = 8.1;
  for (const [n, orar] of [[2, false], [4, false], [8, true], [3, true]] as const) {
    comparaDistante(g, distanteForma(g, [cerc(cx, cy, R, n, orar)]), (x, y) => distantaCercO(x, y, cx, cy, R), 1e-12);
  }
});

test('inelul (două cercuri, citite par-impar): cea mai mică dintre r − r₁ și r₂ − r', () => {
  const g = { nx: 41, ny: 41, celula: 0.5 }, cx = 10.25, cy = 10.25;
  comparaDistante(g, distanteForma(g, [cerc(cx, cy, 8.1, 4), cerc(cx, cy, 3.1, 2, true)]), (x, y) => distantaInelO(x, y, cx, cy, 3.1, 8.1), 1e-12);
});

test('rama și poligoane la întâmplare (și suprapuse, par-impar), față de forța brută pe toate laturile', () => {
  const g = { nx: 64, ny: 48, celula: 0.37 };
  const rama: PoligonO[] = [[[1, 1], [22, 1], [22, 16], [1, 16]], [[5, 4], [17, 4.5], [16, 12], [6, 13]]];
  comparaDistante(g, distanteForma(g, rama.map(poligon)), (x, y) => distantaPoligoaneO(x, y, rama), 1e-12);
  let s = 7;
  const rnd = (): number => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let caz = 0; caz < 6; caz++) {
    const pol: PoligonO[] = [];
    for (let q = 0; q < 1 + (caz % 3); q++) {
      const cx = 4 + rnd() * 15, cy = 4 + rnd() * 10, n = 5 + Math.floor(rnd() * 30), p: [number, number][] = [];
      for (let k = 0; k < n; k++) { const a = (2 * Math.PI * k) / n, r = 1 + rnd() * 6; p.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
      pol.push(p);
    }
    comparaDistante(g, distanteForma(g, pol.map(poligon)), (x, y) => distantaPoligoaneO(x, y, pol), 1e-12);
  }
});

test('poligoane din arce la întâmplare (mari și mici, în ambele sensuri), față de arcele eșantionate', () => {
  // Fiecare latură e un arc cu bulge în [−1,6, 1,6] (baleiajul până la ~234°): arcele mari, cele orare și capetele lor (o celulă
  // în afara baleiajului unui arc are distanța la capătul cel mai apropiat). Oracolul eșantionează arcele pe altă cale (unghiul
  // din bulge, 400 de puncte pe arc: coarda abate cel mult ~(0,1)² / (8 · 4) ≈ 3 · 10⁻⁴ mm); lângă contur, unde eșantionul mută
  // granița, celulele nu se judecă.
  const g = { nx: 48, ny: 48, celula: 0.5 };
  let s = 11;
  const rnd = (): number => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let caz = 0; caz < 7; caz++) {
    const n = 3 + Math.floor(rnd() * 6), cx = 12, cy = 12, varfuri = [], es: [number, number][] = [];
    const pts: [number, number][] = [];
    for (let k = 0; k < n; k++) { const a = (2 * Math.PI * k) / n + rnd() * 0.3, r = 5 + rnd() * 3; pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
    for (let k = 0; k < n; k++) {
      const b = (rnd() * 2 - 1) * 1.6, [ax, ay] = pts[k]!, [bx, by] = pts[(k + 1) % n]!;
      varfuri.push({ p: { x: ax, y: ay }, s: arc(b) });
      es.push(...puncteArcO(ax, ay, bx, by, b, 400));
    }
    const d = distanteForma(g, [{ inchis: true, varfuri }]);
    let judecate = 0;
    for (let j = 0; j < g.ny; j++) {
      for (let i = 0; i < g.nx; i++) {
        const x = centru(g, i), y = centru(g, j), a = distantaPoligoaneO(x, y, [es]), v = d[j * g.nx + i]!;
        if (Number.isNaN(a) !== Number.isNaN(v)) { assert.ok((Number.isNaN(a) ? v : a) < 2e-3, `caz ${caz} (${i}, ${j}): ${v}, pe hârtie ${a}`); continue; }
        if (Number.isNaN(a)) continue;
        judecate++;
        assert.ok(Math.abs(v - a) <= 5e-4, `caz ${caz} (${i}, ${j}): ${v}, pe hârtie ${a}`);
      }
    }
    assert.ok(judecate > 50, `caz ${caz}: ${judecate} celule judecate`);
  }
});

test('o cale din cubice: distanța cât la cubicele eșantionate, în toleranța aplatizării (0,001 mm)', () => {
  // Cercul de rază 8 din patru cubice (k = 0,5523), o curbă care nu e un cerc.
  const g = { nx: 41, ny: 41, celula: 0.5 }, cx = 10.25, cy = 10.25, R = 8, k = 0.5523 * R;
  const p = (dx: number, dy: number): readonly [number, number] => [cx + dx, cy + dy];
  const sferturi: [readonly [number, number], readonly [number, number], readonly [number, number], readonly [number, number]][] = [
    [p(R, 0), p(R, k), p(k, R), p(0, R)], [p(0, R), p(-k, R), p(-R, k), p(-R, 0)],
    [p(-R, 0), p(-R, -k), p(-k, -R), p(0, -R)], [p(0, -R), p(k, -R), p(R, -k), p(R, 0)],
  ];
  const contur: Contur = {
    inchis: true,
    varfuri: sferturi.map(([a, b, c]) => ({ p: { x: a[0], y: a[1] }, s: { tip: 'C' as const, c1: { x: b[0], y: b[1] }, c2: { x: c[0], y: c[1] } } })),
  };
  const esantion: PoligonO = sferturi.flatMap(([a, b, c, d]) => puncteCubicaO(a, b, c, d, 4000));
  comparaDistante(g, distanteForma(g, [contur]), (x, y) => distantaPoligoaneO(x, y, [esantion]), 0.0011);
});

test('profilurile pe hârtie, cu start, scara și limita; cupola cu H = R e semisfera', () => {
  const g = { nx: 41, ny: 41, celula: 0.5 }, cx = 10.25, cy = 10.25, R = 8.1, c = [cerc(cx, cy, R, 4)];
  const cazuri: [ProfilO, number, number, number | undefined][] = [
    [{ fel: 'plan', inaltime: 3 }, 0, 1, undefined],
    [{ fel: 'unghi', unghi: 30 }, 1, 1.5, 9],
    [{ fel: 'unghi', unghi: 72.5 }, 0, 1, undefined],
    [{ fel: 'rotunjit', raza: 3, inaltime: 2 }, -1, 1, undefined],
    [{ fel: 'cupola', inaltime: 5 }, 0.5, 2, 9],
  ];
  for (const [profil, start, scara, limita] of cazuri) {
    const o: ParametriForma = { profil, start, scara, ...(limita !== undefined ? { limita } : {}) };
    const r = stratDinForma(g, c, o);
    if (!r.ok) assert.fail(r.motiv);
    assert.ok(Math.abs(r.dMax - R) <= 1e-12, `D = ${r.dMax}: centrul cercului e centrul unei celule`);
    for (let j = 0; j < g.ny; j++) {
      for (let i = 0; i < g.nx; i++) {
        const x = centru(g, i), y = centru(g, j), d = distantaCercO(x, y, cx, cy, R), v: number = r.valori[j * g.nx + i]!;
        if (Number.isNaN(d)) { assert.ok(Number.isNaN(v)); continue; }
        const a = inaltimeFormaO(profil, start, scara, limita, d, R);
        assert.ok(Math.abs(v - a) <= 2e-6 * Math.max(1, Math.abs(a)), `${profil.fel} (${i}, ${j}): ${v}, pe hârtie ${a}`);
      }
    }
  }
  // Semisfera: z = √(R² − r²) pe fiecare celulă a discului.
  const s = stratDinForma(g, c, { profil: { fel: 'cupola', inaltime: R }, start: 0, scara: 1 });
  if (!s.ok) assert.fail(s.motiv);
  for (let j = 0; j < g.ny; j++) {
    for (let i = 0; i < g.nx; i++) {
      const r = Math.hypot(centru(g, i) - cx, centru(g, j) - cy);
      if (r < R) assert.ok(Math.abs(s.valori[j * g.nx + i]! - Math.sqrt(R * R - r * r)) <= 1e-5, `(${i}, ${j})`);
    }
  }
});

test('tangenta proprie (doar + − × ÷) e cea a lui Math, la câteva ulp, pe tot intervalul (0°, 90°)', () => {
  // Spre 90°, tangenta e sensibilă la rotunjirea unghiului de intrare: o eroare δx în x = α · π / 180 o mută cu (1 + tan²) · δx.
  for (let g = 0.25; g < 90; g += 0.25) {
    const x = (g * Math.PI) / 180, a = Math.tan(x), b = tanGrade(g);
    assert.ok(Math.abs(b - a) <= 4 * Number.EPSILON * (Math.abs(a) + x * (1 + a * a)), `${g}°: ${b}, Math ${a}`);
  }
  assert.equal(tanGrade(45), 1);
});

test('refuzurile: unghiul în (0°, 90°), raza pozitivă, scara pozitivă, valorile finite; regiunea fără nicio celulă', () => {
  const o = (alte: Partial<ParametriForma>): ParametriForma => ({ profil: { fel: 'plan', inaltime: 1 }, start: 0, scara: 1, ...alte });
  assert.equal(motivForma(o({})), null);
  for (const rau of [
    o({ profil: { fel: 'unghi', unghi: 0 } }), o({ profil: { fel: 'unghi', unghi: 90 } }), o({ profil: { fel: 'rotunjit', raza: 0, inaltime: 1 } }),
    o({ scara: 0 }), o({ scara: -1 }), o({ start: NaN }), o({ limita: Infinity }), o({ profil: { fel: 'cupola', inaltime: NaN } }),
  ]) assert.notEqual(motivForma(rau), null, JSON.stringify(rau));
  const g = { nx: 10, ny: 10, celula: 1 };
  const deschis: Contur = { inchis: false, varfuri: [{ p: { x: 1, y: 1 }, s: LINIE }, { p: { x: 8, y: 1 }, s: LINIE }, { p: { x: 8, y: 8 }, s: LINIE }] };
  const r = stratDinForma(g, [deschis], o({}));
  assert.equal(r.ok, false);
  const mic = stratDinForma(g, [poligon([[3.1, 3.1], [3.4, 3.1], [3.4, 3.4]])], o({}));
  assert.equal(mic.ok, false);
});

test('viteza: 1000 × 1000 de celule, un poligon de 2 000 de laturi', () => {
  const g = { nx: 1000, ny: 1000, celula: 0.1 }, p: [number, number][] = [];
  for (let k = 0; k < 2000; k++) { const a = (2 * Math.PI * k) / 2000, r = 30 + 15 * Math.sin(7 * a); p.push([50 + r * Math.cos(a), 50 + r * Math.sin(a)]); }
  const t0 = performance.now(), r = stratDinForma(g, [poligon(p)], { profil: { fel: 'cupola', inaltime: 10 }, start: 0, scara: 1 }), t = performance.now() - t0;
  assert.ok(r.ok);
  assert.ok(t < 15_000, `${t.toFixed(0)} ms`);
});
