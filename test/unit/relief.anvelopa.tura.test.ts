/**
 * Capetele căii pe relief (ADR 0382 §5, §6; felia 22.B↑-4): tura întreagă (capătul la cel mult jumătate de celulă de început, ori
 * toleranța ghidului dacă e mai mare), vârfurile de la capăt dublate până la zgomot, căile aproape închise și ghidurile închise.
 * Regula nu ține de locul celulelor: pe un cerc deschis la fiecare din cele 360 de grade, fiecare gol e primit la toate unghiurile
 * ori refuzat la toate.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Contur } from '../../src/geom/conturBaza.ts';
import { anvelopaPeStrat, peVectorStrat, polilinie, TOLERANTA_GHID } from '../../src/relief/anvelopaRelief.ts';

const g = { nx: 160, ny: 160, celula: 0.5 };
const linie = (pts: readonly (readonly [number, number])[]): Contur => ({ inchis: false, varfuri: pts.map(([x, y]) => ({ p: { x, y }, s: { tip: 'L' } })) });
/** Stratul f pe celulele cutiei [i0, i1] × [j0, j1], gol în rest. */
function stratCutie(i0: number, i1: number, j0: number, j1: number, f: (x: number, y: number) => number): Float32Array {
  const v = new Float32Array(g.nx * g.ny).fill(NaN);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) v[j * g.nx + i] = f((i + 0.5) * g.celula, (j + 0.5) * g.celula);
  return v;
}
/** Cercul de rază R din (cx, cy), din unghiul a0, în sensul `sens`, cu golul `gol` (coarda) între capăt și început (0: închis exact). */
function cerc(cx: number, cy: number, R: number, a0: number, gol: number, sens: 1 | -1 = 1): Contur {
  const pt = (a: number): { x: number; y: number } => ({ x: cx + R * Math.cos(a), y: cy + R * Math.sin(a) });
  const th = (2 * Math.PI - 2 * Math.asin(gol / (2 * R))) / 2, b = sens * Math.tan(th / 4), p0 = pt(a0);
  return { inchis: false, varfuri: [{ p: p0, s: { tip: 'A', bulge: b } }, { p: pt(a0 + sens * th), s: { tip: 'A', bulge: b } }, { p: gol === 0 ? { ...p0 } : pt(a0 + sens * 2 * th), s: { tip: 'L' } }] };
}
/** Arcele de la a0 la a1, în n bucăți (capătul din cos / sin, deci cu zgomotul de rotunjire). */
function arcuri(cx: number, cy: number, R: number, a0: number, a1: number, n: number): Contur {
  const d = (a1 - a0) / n, varfuri: Contur['varfuri'][number][] = [];
  for (let k = 0; k <= n; k++) {
    const a = a0 + k * d;
    varfuri.push({ p: { x: cx + R * Math.cos(a), y: cy + R * Math.sin(a) }, s: k < n ? { tip: 'A', bulge: Math.tan(d / 4) } : { tip: 'L' } });
  }
  return { inchis: false, varfuri };
}
const pline = (v: Float32Array): number => { let n = 0; for (const z of v) if (z === z) n++; return n; };
const plina = (v: Float32Array, x: number, y: number): boolean => { const z = v[Math.floor(y / 0.5) * g.nx + Math.floor(x / 0.5)]!; return z === z; };
// Cutiile de 20 × 2, 20 × 10, 20 × 20 și 20 × 30 mm: banda (înălțimea cutiei) de 2, 10, 20 și 30 mm; sursa e x.
const surse = new Map([2, 10, 20, 30].map((h) => [h, stratCutie(0, 39, 0, 2 * h - 1, (x) => x)] as const));
const src10 = surse.get(10)!;

test('vârfurile de la capătul unei ture, dublate până la zgomot (…, A, A + ε): aceeași bandă ca tura închisă exact, pe vector și la anvelopă', () => {
  const p = (pts: [number, number][], e: number): Contur => linie(e === 0 ? pts : [...pts, [pts[0]![0], pts[0]![1] + e]]);
  const patrat = (a: number, b: number): [number, number][] => [[a, a], [b, a], [b, b], [a, b], [a, a]];
  const exact = peVectorStrat(src10, g, p(patrat(30, 50), 0), false);
  if (!exact.ok) assert.fail(exact.motiv);
  assert.ok(plina(exact.valori, 26, 26) && plina(exact.valori, 34, 34), 'colțul de pornire, plin');
  const ea = anvelopaPeStrat(src10, g, p(patrat(30, 50), 0), p(patrat(20, 60), 0), 'lungime');
  if (!ea.ok) assert.fail(ea.motiv);
  for (const e of [1e-7, 1e-5, 5e-4, 9e-4, 0.1]) {
    const r = peVectorStrat(src10, g, p(patrat(30, 50), e), false);
    if (!r.ok) assert.fail(`pe vector, ε ${e}: ${r.motiv}`);
    assert.equal(pline(r.valori), pline(exact.valori), `pe vector, ε ${e}: celulele pline`);
    const a = anvelopaPeStrat(src10, g, p(patrat(30, 50), e), p(patrat(20, 60), e), 'lungime');
    if (!a.ok) assert.fail(`anvelopa, ε ${e}: ${a.motiv}`);
    assert.equal(pline(a.valori), pline(ea.valori), `anvelopa, ε ${e}: celulele pline`);
  }
  // Polilinia turii: capătul e chiar începutul, o singură dată (fără vârful dublat), iar începutul nu are vecini lipiți de el.
  const q = polilinie(p(patrat(30, 50), 1e-7), TOLERANTA_GHID, 0.25);
  if (!q) assert.fail('polilinia');
  assert.deepEqual(q, [{ x: 30, y: 30 }, { x: 50, y: 30 }, { x: 50, y: 50 }, { x: 30, y: 50 }, { x: 30, y: 30 }]);
  const q2 = polilinie(linie([[30, 30], [30.1, 30], [50, 30], [50, 50], [30, 50], [30, 30.05]]), TOLERANTA_GHID, 0.25);
  assert.deepEqual(q2, [{ x: 30, y: 30 }, { x: 50, y: 30 }, { x: 50, y: 50 }, { x: 30, y: 50 }, { x: 30, y: 30 }]);
});

test('pragul turii: golul sub jumătate de celulă (0,24 mm, la celula de 0,5) face tura, peste ea (0,26) nu; fără celulă, toleranța ghidului', () => {
  const c = (gol: number): Contur => linie([[30, 30], [50, 30], [50, 50], [30, 50], [30, 30 + gol]]);
  const q = polilinie(c(0.24), TOLERANTA_GHID, 0.25), q2 = polilinie(c(0.26), TOLERANTA_GHID, 0.25);
  assert.deepEqual(q?.[q.length - 1], { x: 30, y: 30 });
  assert.deepEqual(q2?.[q2.length - 1], { x: 30, y: 30.26 });
  // Fără al treilea parametru, pragul e toleranța: 0,0009 face tura, 0,0011 nu.
  assert.deepEqual(polilinie(c(0.0009), TOLERANTA_GHID)?.at(-1), { x: 30, y: 30 });
  assert.deepEqual(polilinie(c(0.0011), TOLERANTA_GHID)?.at(-1), { x: 30, y: 30.0011 });
  // Pe vector, banda de 10: cu 0,24, pătratul închis (colțul tăiat pe bisectoare); cu 0,26 și cu 0,4, capetele benzii se
  // suprapun în colț (5 × 5 mm), deci refuzul.
  const r = peVectorStrat(src10, g, c(0.24), false);
  assert.ok(r.ok && plina(r.valori, 26, 26) && plina(r.valori, 34, 34), r.ok ? 'colțul' : r.motiv);
  for (const gol of [0.26, 0.4]) {
    const r2 = peVectorStrat(src10, g, c(gol), false);
    assert.ok(!r2.ok && /de două ori/.test(r2.motiv), `${gol}: ${r2.ok ? 'primit' : r2.motiv}`);
  }
});

test('un cerc deschis la fiecare din cele 360 de grade, cu golurile de 0,002 și 0,1 mm (sub jumătate de celulă: tura), la benzile de 2, 10 și 20 mm: primit la toate unghiurile', () => {
  const abateri: string[] = [];
  for (const h of [2, 10, 20]) {
    for (const gol of [0.002, 0.1]) {
      let primite = 0, motiv = '';
      for (let grad = 0; grad < 360; grad++) {
        const r = peVectorStrat(surse.get(h)!, g, cerc(40, 40, 20, (grad * Math.PI) / 180, gol), false);
        if (r.ok) primite++; else motiv = r.motiv;
      }
      if (primite !== 360) abateri.push(`banda ${h}, golul ${gol}: ${primite} / 360 primite (${motiv})`);
    }
  }
  assert.deepEqual(abateri, []);
});

test('peste jumătate de celulă, golul e primit ori refuzat după geometrie, nu după celule: 0,3 mm la benzile de 2, 10, 20, și 0,3, 0,7, 1 mm la banda de 30, la 120 de unghiuri (din 3 în 3 grade)', () => {
  // La banda de 30 (raza 20, jumătatea benzii 15), capetele benzii se taie la ~g / (g / R + pasul aplatizării) de cerc: la
  // 0,3 mm pe la 11 mm, la 0,7 pe la 14,8 (o pană de câteva sutimi, care nu prinde mereu un centru de celulă), la 1 mm pe la 16,
  // deci afară. La benzile mai mici, 0,3 nu ajunge.
  const caz: [number, number, boolean][] = [[2, 0.3, true], [10, 0.3, true], [20, 0.3, true], [30, 0.3, false], [30, 0.7, false], [30, 1, true]];
  const abateri: string[] = [];
  for (const [h, gol, primit] of caz) {
    let primite = 0, motiv = '';
    for (let grad = 0; grad < 360; grad += 3) {
      const r = peVectorStrat(surse.get(h)!, g, cerc(40, 40, 20, (grad * Math.PI) / 180, gol), false);
      if (r.ok) primite++; else motiv = r.motiv;
    }
    if (primite !== (primit ? 120 : 0)) abateri.push(`banda ${h}, golul ${gol}: ${primite} / 120 primite (${motiv})`);
    if (!primit) assert.ok(/de două ori/.test(motiv), `banda ${h}, golul ${gol}: ${motiv}`);
  }
  assert.deepEqual(abateri, []);
});

test('marja, între 10⁻⁶ și 10⁻³: o suprapunere de 0,005 mm chiar pe un rând de centre, la 0,0025 mm înăuntrul ambelor laturi, se refuză', () => {
  // O spirală dreptunghiulară, pe vector, banda de 10, cu un capăt de intrare (ca primul și ultimul patrulater să nu se atingă):
  // latura de jos ține banda până la y = 34,7525, ultima până jos la 34,7475; rândul y = 34,75 e la 0,0025 mm (v = 2,5 · 10⁻⁴)
  // înăuntrul amândurora.
  const r = peVectorStrat(src10, g, linie([[10, 39.7525], [10, 29.7525], [70, 29.7525], [70, 70], [20, 70], [20, 39.7475], [60, 39.7475]]), false);
  assert.ok(!r.ok && /de două ori/.test(r.motiv), JSON.stringify(r.ok ? 'ok' : r.motiv));
  // Cu ultima latură la 39,7575 (banda de la 34,7575): niciun centru comun; primită.
  const r2 = peVectorStrat(src10, g, linie([[10, 39.7525], [10, 29.7525], [70, 29.7525], [70, 70], [20, 70], [20, 39.7575], [60, 39.7575]]), false);
  assert.ok(r2.ok, r2.ok ? '' : r2.motiv);
});

test('inelele închise: jos e cel din dreapta sensului desenat (ca pe vector), oricum ar fi alese; tăiate în locuri depărtate, refuzul spune tăieturile', () => {
  const src = stratCutie(0, 39, 0, 19, (_x, y) => y);
  for (const sens of [1, -1] as const) {
    for (let grad = 0; grad < 360; grad += 7) {
      const a0 = (grad * Math.PI) / 180, i = cerc(40, 40, 15, a0, 0, sens), e = cerc(40, 40, 25, a0, 0, sens);
      for (const [a, b] of [[i, e], [e, i]] as const) {
        const r = anvelopaPeStrat(src, g, a, b, 'lungime');
        if (!r.ok) assert.fail(`${sens}, ${grad}°: ${r.motiv}`);
        // La raza 16 (lângă inelul interior), sursa e jos (y mic, v ≈ 0,1) dacă interiorul e jos: la sensul orar.
        const x = 40 + 16 * Math.cos(a0 + Math.PI), y = 40 + 16 * Math.sin(a0 + Math.PI), z = r.valori[Math.floor(y / 0.5) * g.nx + Math.floor(x / 0.5)]!;
        assert.ok(sens === 1 ? z > 5 : z < 5, `${sens}, ${grad}°: ${z}`);
      }
    }
  }
  // Tăiate la 90° unul de altul: harta pe lungime leagă tăietură de tăietură, deci fâșia se pliază; motivul spune de ce.
  const r = anvelopaPeStrat(src, g, cerc(40, 40, 15, 0, 0), cerc(40, 40, 25, Math.PI / 2, 0), 'lungime');
  assert.ok(!r.ok && /tăiate/.test(r.motiv), JSON.stringify(r.ok ? 'ok' : r.motiv));
});

test('un vârf nefinit (NaN, ∞), pe vector și într-un ghid: refuzul, nu un rezultat (gol ori pe jumătate)', () => {
  for (const rau of [NaN, Infinity]) {
    const r = peVectorStrat(src10, g, linie([[10, 30], [30, rau], [60, 30]]), false);
    assert.ok(!r.ok, `pe vector, ${rau}: primit`);
    const a = anvelopaPeStrat(src10, g, linie([[5, 5], [30, rau], [60, 5]]), linie([[5, 40], [60, 40]]), 'lungime');
    assert.ok(!a.ok, `anvelopa, ${rau}: primită, cu ${a.ok ? pline(a.valori) : 0} celule pline`);
  }
});
