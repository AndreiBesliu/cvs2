/**
 * Placa de întindere a șenilei (ADR 0287, felia 3.Cp), pe plasa reală:
 * - o grindă groasă scurtă (7,8 × 7,2, capetele rotunde), cu două găuri de știft pe grilă (x 0 și 8, cu lamaj pe ambele fețe) și
 *   gaura axului la x 16 + s (cât gaura de știft, de sus până jos, fără lamaj);
 * - s e cât lipsește grilei ca șenila să stea întinsă: distanța la care stă întinsă, minus 8k (k știfturi între axe), plus
 *   strângerea (−1 … +1 mm). Pe hârtie: 10 cu 10 la 8 știfturi, 21 de zale (252 mm), întinsă la 66 mm: s = 2; la 9 știfturi,
 *   22 de zale fără joc: s = 0; la perechile inegale, cureaua deschisă pe razele z · 12 / 2π, cu axele la 8k + s, are exact
 *   zalele × 12;
 * - prinderile: cele trei găuri, pe ambele fețe; marginile; pinioanele care s-ar atinge.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

type P3 = [number, number, number];
type Tri = [P3, P3, P3];
type Prindere = { fel: string; p: P3; d: P3; lung: number; lamaj?: number };
type Piesa = { tri: Tri[]; dim: number[]; avert: string[]; baza: number[]; prinderi: Prindere[] };
type Intindere = { z1: number; z2: number; k: number; d: number; zale: number; intins: number; strangere: number; s: number; ax: number; aproape: boolean };
type Lego = {
  efective(): Record<string, number>;
  construieste(d: Record<string, unknown>): Piesa;
  senilaMontaj(z1: unknown, z2: unknown, distanta: unknown): { zale: number; intins: number; d: number; aproape: boolean };
  senilaIntindere(z1: unknown, z2: unknown, distanta: unknown, strangere: unknown): Intindere;
};

const cere = createRequire(import.meta.url);
const { motoare } = cere('../../extensii/trenulet/sursa/teste/incarca.js') as { motoare(): { L: Lego } };
const { L } = motoare();
const placa = (d: Record<string, unknown> = {}) => L.construieste({ tip: 'senila', piesa: 'intindere', ...d });
const simplu = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;

function muchiiRele(tri: readonly Tri[]): number {
  const k = (p: P3) => p.map((v) => v.toFixed(5)).join(',');
  const m = new Map<string, number>();
  for (const t of tri) for (let i = 0; i < 3; i++) { const e = k(t[i]!) + '>' + k(t[(i + 1) % 3]!); m.set(e, (m.get(e) ?? 0) + 1); }
  let rele = 0;
  for (const [e, n] of m) { const [a, b] = e.split('>'); if (n !== 1 || m.get(b + '>' + a) !== 1) rele++; }
  return rele;
}
/** „E material în (x, y, z)?”: numărul de înfășurare pe o rază în sus (+z), cu un index pe grilă în xy (corpurile se suprapun). */
function inauntru(tri: readonly Tri[], c = 0.4): (x: number, y: number, z: number) => boolean {
  const g = new Map<number, number[]>();
  tri.forEach(([A, B, C], i) => {
    const x0 = Math.floor(Math.min(A[0], B[0], C[0]) / c), x1 = Math.floor(Math.max(A[0], B[0], C[0]) / c);
    const y0 = Math.floor(Math.min(A[1], B[1], C[1]) / c), y1 = Math.floor(Math.max(A[1], B[1], C[1]) / c);
    for (let a = x0; a <= x1; a++) for (let b = y0; b <= y1; b++) { const k = a * 100003 + b; (g.get(k) ?? g.set(k, []).get(k)!).push(i); }
  });
  return (x, y, z) => {
    let w = 0;
    for (const i of g.get(Math.floor(x / c) * 100003 + Math.floor(y / c)) ?? []) {
      const [A, B, C] = tri[i]!, d = (B[1] - C[1]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[1] - C[1]);
      if (Math.abs(d) < 1e-12) continue;
      const l1 = ((B[1] - C[1]) * (x - C[0]) + (C[0] - B[0]) * (y - C[1])) / d, l2 = ((C[1] - A[1]) * (x - C[0]) + (A[0] - C[0]) * (y - C[1])) / d;
      if (l1 < 0 || l2 < 0 || l1 + l2 > 1) continue;
      if (l1 * A[2] + l2 * B[2] + (1 - l1 - l2) * C[2] <= z) continue;
      w += (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]) > 0 ? 1 : -1;
    }
    return w > 0;
  };
}
const muta = (tri: readonly Tri[], dx: number, dy: number, dz: number): Tri[] => tri.map((t) => t.map(([a, b, c]) => [a + dx, b + dy, c + dz]) as Tri);
/** Placa în cadrul ei (prima gaură de știft la x 0, y 0; fața de jos la z 0) și „e material aici?”. */
function inCadru(p: Piesa) {
  const b = p.baza, f = inauntru(muta(p.tri, b[0]!, b[1]!, b[2]!));
  return (x: number, y: number, z: number) => f(x + 1.3e-4, y + 1.7e-4, z + 1.1e-4);
}
/** Cureaua deschisă pe razele z · 12 / 2π, cu axele la D (formula de manual, scrisă aici din nou). */
function curea(z1: number, z2: number, D: number): number {
  const r1 = (z1 * 12) / (2 * Math.PI), r2 = (z2 * 12) / (2 * Math.PI), a = Math.asin((r2 - r1) / D);
  return 2 * Math.sqrt(D * D - (r2 - r1) ** 2) + r1 * (Math.PI - 2 * a) + r2 * (Math.PI + 2 * a);
}

test('corpul e închis, la montaje diferite și la marginile strângerii; cutia: 7,2 lățime, 7,8 grosime, 16 + s + 7,2 lungime', () => {
  for (const [z1, z2, k] of [[10, 10, 8], [10, 10, 9], [10, 14, 8], [6, 40, 12], [39, 6, 12], [14, 6, 7]] as const) for (const strangere of [-1, 0, 0.5, 1]) {
    const p = placa({ dinti: z1, pereche: z2, distanta: k, strangere }), c = L.senilaIntindere(z1, z2, k, strangere);
    assert.equal(muchiiRele(p.tri), 0, `${z1} cu ${z2} la ${k}, strângerea ${strangere}`);
    assert.deepEqual(simplu(p.avert), [], `${z1} cu ${z2} la ${k}: fără avertismente`);
    // (vârfurile prismei sunt mișcate cu cel mult 0,0002 mm, ca earcut să nu scoată vârfurile coliniare: cotele, la 0,001)
    assert.ok(Math.abs(p.dim[0]! - (16 + c.s + 7.2)) < 1e-3, `lungimea ${p.dim[0]} (s ${c.s})`);
    assert.ok(Math.abs(p.dim[1]! - 7.2) < 1e-3 && Math.abs(p.dim[2]! - 7.8) < 1e-3, `lățimea ${p.dim[1]}, grosimea ${p.dim[2]}`);
  }
});

test('s pe hârtie: 10 cu 10 la 8 știfturi, 21 de zale, întinsă la 66 (s 2); la 9 știfturi, fără joc (s 0); strângerea se adună', () => {
  const a = L.senilaIntindere(10, 10, 8, 0);
  assert.equal(a.zale, 21);
  assert.ok(Math.abs(a.d - 64) < 1e-9 && Math.abs(a.intins - 66) < 1e-6 && Math.abs(a.s - 2) < 1e-6 && Math.abs(a.ax - 18) < 1e-6, `${JSON.stringify(a)}`);
  const b = L.senilaIntindere(10, 10, 9, 0);
  assert.equal(b.zale, 22);
  assert.ok(Math.abs(b.s) < 1e-6 && Math.abs(b.ax - 16) < 1e-6, `${JSON.stringify(b)}`);
  for (const str of [-1, -0.3, 0.7, 1]) {
    const c = L.senilaIntindere(10, 10, 8, str);
    assert.ok(Math.abs(c.strangere - str) < 1e-9 && Math.abs(c.s - (2 + str)) < 1e-6 && Math.abs(c.ax - (18 + str)) < 1e-6, `strângerea ${str}: ${JSON.stringify(c)}`);
  }
});

test('la perechile inegale, cureaua pe razele z · 12 / 2π, cu axele la 8k + s (fără strângere), are exact zalele × 12', () => {
  let n = 0;
  for (const [z1, z2, k] of [[10, 14, 8], [14, 10, 8], [6, 40, 12], [39, 6, 12], [8, 20, 10], [12, 24, 30], [6, 6, 4], [40, 40, 20]] as const) {
    const c = L.senilaIntindere(z1, z2, k, 0);
    assert.ok(!c.aproape, `${z1} cu ${z2} la ${k}: nu se ating`);
    assert.equal(c.zale, Math.ceil(curea(z1, z2, 8 * k) / 12 - 1e-9), `${z1} cu ${z2} la ${k}: zalele`);
    assert.ok(Math.abs(curea(z1, z2, 8 * k + c.s) - 12 * c.zale) < 1e-6, `${z1} cu ${z2} la ${k}: cureaua la ${8 * k + c.s} mm`);
    assert.ok(c.s >= -1e-9 && c.s < 7.1, `${z1} cu ${z2} la ${k}: s ${c.s}`);
    n++;
  }
  assert.equal(n, 8);
});

test('cotele pe plasă: găurile la 0, 8 și 16 + s; lamajul doar la găurile de știft; capetele rotunde', () => {
  const e = L.efective(), rg = e.gauraD! / 2, rl = e.lamajD! / 2;
  for (const strangere of [0, -1, 1]) {
    const c = L.senilaIntindere(10, 10, 8, strangere), x = [0, 8, c.ax], p = inCadru(placa({ dinti: 10, pereche: 10, distanta: 8, strangere }));
    for (const [i, xc] of x.entries()) {
      for (const z of [0.4, 3.9, 7.4]) {
        assert.ok(!p(xc, 0, z), `gaura ${i} (x ${xc}) e goală la z ${z}`);
        assert.ok(!p(xc + rg - 0.1, 0, z) && !p(xc, -(rg - 0.1), z), `gaura ${i}: raza ${rg}, la z ${z}`);
        assert.ok(p(xc, rl + 0.15, z) && p(xc, -(rl + 0.15), z), `gaura ${i}: peretele lângă ea, la z ${z}`);
      }
      // lamajul: la găurile de știft, pe ambele fețe (0,8 mm); la gaura axului, peretele merge până la fețe
      const lamaj = i < 2;
      for (const z of [0.4, 7.4]) assert.equal(!p(xc, rg + 0.3, z), lamaj, `gaura ${i}: lamajul la z ${z}`);
      assert.ok(p(xc, rg + 0.3, 3.9), `gaura ${i}: fără lamaj la mijloc`);
    }
    // între găuri, plin; capetele rotunde (raza 3,6 în jurul primei și al ultimei găuri)
    for (const xm of [4, (8 + c.ax) / 2]) assert.ok(p(xm, 0, 3.9) && p(xm, 3.4, 3.9) && !p(xm, 3.8, 3.9), `între găuri, la x ${xm}`);
    assert.ok(p(-3.4, 0, 3.9) && !p(-3.8, 0, 3.9) && p(c.ax + 3.4, 0, 3.9) && !p(c.ax + 3.8, 0, 3.9), `capetele (s ${c.s})`);
    assert.ok(!p(-2.6, 2.6, 3.9) && !p(c.ax + 2.6, -2.6, 3.9), 'colțurile sunt rotunde');
    assert.ok(!p(4, 0, -0.1) && !p(4, 0, 7.9), 'grosimea 7,8');
  }
});

test('prinderile: cele trei găuri, pe ambele fețe, la locurile de pe hârtie (lamajul doar la găurile de știft)', () => {
  const c = L.senilaIntindere(10, 14, 8, 0.4), p = placa({ dinti: 10, pereche: 14, distanta: 8, strangere: 0.4 }), b = p.baza;
  const loc = Array.from(p.prinderi).map((q) => ({ fel: q.fel, p: [q.p[0] + b[0]!, q.p[1] + b[1]!, q.p[2] + b[2]!].map((v) => Math.round(v * 1000) / 1000 + 0), lamaj: q.lamaj ?? 0 }));
  const r = (v: number) => Math.round(v * 1000) / 1000 + 0, ax = r(c.ax);
  assert.deepEqual(loc, [
    { fel: 'gauraStift', p: [0, 0, 7.8], lamaj: 0.8 }, { fel: 'gauraStift', p: [0, 0, 0], lamaj: 0.8 },
    { fel: 'gauraStift', p: [8, 0, 7.8], lamaj: 0.8 }, { fel: 'gauraStift', p: [8, 0, 0], lamaj: 0.8 },
    { fel: 'gauraStift', p: [ax, 0, 7.8], lamaj: 0 }, { fel: 'gauraStift', p: [ax, 0, 0], lamaj: 0 },
  ]);
  assert.ok(Math.abs(c.ax - (16 + c.s)) < 1e-9 && Math.abs(c.s - (c.intins - 64 + 0.4)) < 1e-9, `${JSON.stringify(c)}`);
});

test('marginile: strângerea între −1 și 1, axele între 2 și 60 de știfturi, pinioanele care s-ar atinge', () => {
  const a = placa({ dinti: 10, pereche: 10, distanta: 8, strangere: 3 });
  assert.deepEqual(simplu(a.avert), ['Strângerea plăcii e între −1 și 1 mm: am făcut-o de 1 mm.']);
  assert.ok(Math.abs(L.senilaIntindere(10, 10, 8, 3).s - 3) < 1e-6, 'strângerea 3 ajunge 1');
  const b = placa({ dinti: 10, pereche: 10, distanta: 8, strangere: -2.5 });
  assert.deepEqual(simplu(b.avert), ['Strângerea plăcii e între −1 și 1 mm: am făcut-o de −1 mm.']);
  assert.ok(Math.abs(L.senilaIntindere(10, 10, 8, 0.44).strangere - 0.4) < 1e-9, 'strângerea, la zecime');
  const c = placa({ dinti: 10, pereche: 10, distanta: 80 });
  assert.deepEqual(simplu(c.avert), ['Între axe sunt între 2 și 60 de știfturi: am pus 60.']);
  assert.equal(L.senilaIntindere(10, 10, 8.6, 0).k, 9, 'știfturile, la întreg');
  // pinioanele de 10 cu 10 la 4 știfturi s-ar atinge: placa nu mută axul (gaura lui pe grilă, la 16)
  const d = placa({ dinti: 10, pereche: 10, distanta: 4 }), m = L.senilaIntindere(10, 10, 4, 0.5);
  assert.ok(m.aproape && m.s === 0 && m.ax === 16, `${JSON.stringify(m)}`);
  assert.deepEqual(simplu(d.avert), ['Pinioanele de 10 și 10 s-ar atinge cu axele la 32 mm: placa nu mută axul.']);
  assert.equal(muchiiRele(d.tri), 0);
});
