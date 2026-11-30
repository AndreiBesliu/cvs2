/**
 * Operațiile simple pe un strat al reliefului (ADR 0325 §4, răspunsul 2a, felia 19.1↑f): scalarea înălțimii (× k față de planul
 * zero), negativul (z → −z), limita (z cel mult L, cel puțin L′) și planul înclinat (adaugă sau înlocuiește, cu un plan dat prin
 * unghi și direcție sau prin trei puncte de pe foaie). Golul stratului rămâne gol. Pe hârtie:
 * - fiecare operație, valoare cu valoare (pur, bit cu bit; în strat, în toleranța cuantizării dalei);
 * - planul prin trei puncte trece exact prin ele, judecat față de planul oracolului, din produsul vectorial al laturilor;
 * - planul prin unghi și direcție are înălțimea z₀ la centru, urcă tan α pe mm în direcția dată și nu urcă de-a curmezișul;
 * - pe relieful rotit, oglindit și mărit, fiecare celulă a stratului e planul oracolului în centrul ei dus pe foaie.
 * Apoi tăiat: un plan înclinat, finisat, judecat de oracolul 3D (fără scobituri, cel mai jos punct la vârful lui).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reliefInBazin } from '../../src/jobs/bazinRelief.ts';
import type { RaspunsRelief } from '../../src/jobs/calculRelief.ts';
import type { Matrice } from '../../src/geom/matrice.ts';
import { hartaDinText } from '../../src/relief/harta.ts';
import { motivOperatie, operatieDinAlegere, operatiePeStrat, planDinUnghi, planPeGrila, planPrinPuncte, sinCosGrade, type OperatieStrat } from '../../src/relief/operatii.ts';
import { daleDinHarta, grilaDinDale, stratDinGrila } from '../../src/relief/strat.ts';
import { incarca } from '../../src/model/incarcare.ts';
import { elementeFoaie } from '../../src/model/lume.ts';
import { VERSIUNE_SCHEMA, type Document } from '../../src/model/document.ts';
import { programDinDocument, REGIM_IMPLICIT } from '../../src/cam/job.ts';
import { IndexO, judecaTraseul } from '../oracles/relief3d.ts';
import { concat, pasi, rama, triunghiuriLume } from './ajutor-relief-finisare.ts';

function mat(grade: number, s: number, oglinda: boolean, e: number, f: number): Matrice {
  const t = (grade * Math.PI) / 180, co = Math.cos(t), si = Math.sin(t), o = oglinda ? -1 : 1;
  return { a: s * co * o, b: s * si * o, c: -s * si, d: s * co, e, f };
}
const aplica = (m: Matrice, x: number, y: number): [number, number] => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f];
const sir = (a: ArrayLike<number>): (number | 'gol')[] => Array.from(a, (x) => (x !== x ? 'gol' : x));

/** Planul oracolului prin trei puncte (x, y, z): normala din produsul vectorial al laturilor, z(x, y) din ecuația ei. */
function planO(p: readonly (readonly [number, number, number])[]): (x: number, y: number) => number {
  const [a, b, c] = p as [readonly [number, number, number], readonly [number, number, number], readonly [number, number, number]];
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const n = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!];
  return (x, y) => a[2] - (n[0]! * (x - a[0]) + n[1]! * (y - a[1])) / n[2]!;
}

test('pur: scalarea, negativul, limita, planul (adaugă, înlocuiește), cu golul neatins; refuzurile', () => {
  const v = Float32Array.from([1, -2, NaN, 4.5, 0, NaN]), g = { nx: 3, ny: 2, celula: 2 };
  assert.deepEqual(sir(operatiePeStrat(v, g, { fel: 'scara', k: 2 })), [2, -4, 'gol', 9, 0, 'gol']);
  assert.deepEqual(sir(operatiePeStrat(v, g, { fel: 'negativ' })), [-1, 2, 'gol', -4.5, -0, 'gol']);
  assert.deepEqual(sir(operatiePeStrat(v, g, { fel: 'limita', sus: 3 })), [1, -2, 'gol', 3, 0, 'gol']);
  assert.deepEqual(sir(operatiePeStrat(v, g, { fel: 'limita', jos: 0.5 })), [1, 0.5, 'gol', 4.5, 0.5, 'gol']);
  assert.deepEqual(sir(operatiePeStrat(v, g, { fel: 'limita', sus: 3, jos: -1 })), [1, -1, 'gol', 3, 0, 'gol']);
  // Planul z = 0,5 u + 0,25 v + 1, în centrele celulelor: u = 1, 3, 5; v = 1, 3.
  const plan = { a: 0.5, b: 0.25, c: 1 }, z = (i: number, j: number): number => 0.5 * (2 * i + 1) + 0.25 * (2 * j + 1) + 1;
  assert.deepEqual(sir(operatiePeStrat(v, g, { fel: 'plan', ...plan, inlocuieste: true })), [z(0, 0), z(1, 0), 'gol', z(0, 1), z(1, 1), 'gol'].map((x) => (typeof x === 'number' ? Math.fround(x) : x)));
  assert.deepEqual(sir(operatiePeStrat(v, g, { fel: 'plan', ...plan, inlocuieste: false })), [1 + z(0, 0), -2 + z(1, 0), 'gol', 4.5 + z(0, 1), z(1, 1), 'gol'].map((x) => (typeof x === 'number' ? Math.fround(x) : x)));
  for (const [o, re] of [
    [{ fel: 'scara', k: 0 }, /scara/], [{ fel: 'scara', k: -1 }, /scara/], [{ fel: 'scara', k: Number.NaN }, /scara/],
    [{ fel: 'limita' }, /limit/], [{ fel: 'limita', sus: 1, jos: 2 }, /limit/], [{ fel: 'limita', sus: Number.POSITIVE_INFINITY }, /limit/],
    [{ fel: 'plan', a: Number.NaN, b: 0, c: 0, inlocuieste: true }, /plan/],
  ] as const) assert.match(motivOperatie(o as OperatieStrat) ?? '', re, JSON.stringify(o));
  for (const o of [{ fel: 'scara', k: 0.5 }, { fel: 'negativ' }, { fel: 'limita', sus: 1, jos: 1 }, { fel: 'plan', a: 0, b: 0, c: 0, inlocuieste: false }] as const) {
    assert.equal(motivOperatie(o), null, JSON.stringify(o));
  }
});

test('planul prin trei puncte trece exact prin ele (oracolul: produsul vectorial); coliniare, refuzat', () => {
  const p: [number, number, number][] = [[12.5, -3, 1.25], [47.75, 8.5, 4], [20, 31.25, -0.5]];
  const pl = planPrinPuncte({ x: p[0]![0], y: p[0]![1], z: p[0]![2] }, { x: p[1]![0], y: p[1]![1], z: p[1]![2] }, { x: p[2]![0], y: p[2]![1], z: p[2]![2] });
  if (!pl) assert.fail('planul n-a ieșit');
  for (const [x, y, z] of p) assert.ok(Math.abs(pl.a * x + pl.b * y + pl.c - z) < 1e-12, `prin (${x}, ${y}, ${z})`);
  const o = planO(p);
  for (const [x, y] of [[0, 0], [100, -40], [-33.3, 77]] as const) assert.ok(Math.abs(pl.a * x + pl.b * y + pl.c - o(x, y)) < 1e-9, `în (${x}, ${y})`);
  assert.equal(planPrinPuncte({ x: 0, y: 0, z: 0 }, { x: 10, y: 5, z: 1 }, { x: 20, y: 10, z: 3 }), null, 'pe o dreaptă');
  assert.equal(planPrinPuncte({ x: 1, y: 1, z: 0 }, { x: 1, y: 1, z: 5 }, { x: 4, y: 2, z: 3 }), null, 'două în același loc');
});

test('planul prin unghi și direcție: z₀ la centru, urcă tan α pe mm în direcția dată, nu urcă de-a curmezișul', () => {
  for (const t of [0, 30, 45, 90, 135, 180, 210, 270, 315, -60, 400]) {
    const [s, c] = sinCosGrade(t), r = (t * Math.PI) / 180;
    assert.ok(Math.abs(s - Math.sin(r)) < 1e-15 && Math.abs(c - Math.cos(r)) < 1e-15, `sin, cos ${t}°: ${s}, ${c}`);
  }
  assert.deepEqual([sinCosGrade(90), sinCosGrade(180), sinCosGrade(270), sinCosGrade(0)], [[1, 0], [0, -1], [-1, 0], [0, 1]].map(([s, c]) => [s, c]));
  const centru = { x: 40, y: 25 };
  for (const [alfa, teta] of [[10, 0], [30, 90], [15, 135], [45, 210], [0, 50]] as const) {
    const p = planDinUnghi(alfa, teta, centru, 2.5);
    if (!p) assert.fail(`${alfa}/${teta}`);
    const z = (x: number, y: number): number => p.a * x + p.b * y + p.c, r = (teta * Math.PI) / 180, d = [Math.cos(r), Math.sin(r)] as const;
    assert.ok(Math.abs(z(centru.x, centru.y) - 2.5) < 1e-12, 'z₀ la centru');
    const urca = z(centru.x + 10 * d[0], centru.y + 10 * d[1]) - 2.5, peste = z(centru.x - 10 * d[1], centru.y + 10 * d[0]) - 2.5;
    assert.ok(Math.abs(urca - 10 * Math.tan((alfa * Math.PI) / 180)) < 1e-9, `${alfa}° spre ${teta}°: urcă ${urca} pe 10 mm`);
    assert.ok(Math.abs(peste) < 1e-9, `${alfa}° spre ${teta}°: de-a curmezișul ${peste}`);
  }
  assert.equal(planDinUnghi(90, 0, centru, 0), null, '90° nu e un plan');
  assert.equal(planDinUnghi(-5, 0, centru, 0), null, 'sub 0°');
});

test('alegerea din panou: planul în grilă, cu z₀ la centrul reliefului de pe foaie; trei puncte pe o dreaptă, null', () => {
  const m = mat(25, 2, true, 30, -10), g = { nx: 40, ny: 20, celula: 0.5 }, [cx, cy] = aplica(m, 10, 5);
  const o = operatieDinAlegere({ fel: 'plan-unghi', unghi: 20, directie: 300, z0: 1.5, inlocuieste: false }, m, g);
  if (!o || o.fel !== 'plan') assert.fail(JSON.stringify(o));
  // În centrul grilei (u = 10, v = 5), planul are z₀; la 4 mm mai încolo pe foaie, în direcția de 300°, urcă 4 · tan 20°.
  assert.ok(Math.abs(o.a * 10 + o.b * 5 + o.c - 1.5) < 1e-12, 'z₀ la centrul reliefului');
  const r = (300 * Math.PI) / 180, M = [[m.a, m.c], [m.b, m.d]] as const, det = m.a * m.d - m.b * m.c;
  const dx = 4 * Math.cos(r), dy = 4 * Math.sin(r), du = (M[1][1] * dx - M[0][1] * dy) / det, dv = (-M[1][0] * dx + M[0][0] * dy) / det;
  assert.ok(Math.abs(o.a * du + o.b * dv - 4 * Math.tan((20 * Math.PI) / 180)) < 1e-9, 'urcă tan α pe mm de foaie');
  assert.equal(o.inlocuieste, false);
  assert.ok(Math.abs(cx - (m.a * 10 + m.c * 5 + m.e)) < 1e-12 && Math.abs(cy - (m.b * 10 + m.d * 5 + m.f)) < 1e-12);
  assert.equal(operatieDinAlegere({ fel: 'plan-puncte', puncte: [{ x: 0, y: 0, z: 1 }, { x: 1, y: 1, z: 2 }, { x: 2, y: 2, z: 0 }], inlocuieste: true }, m, g), null);
  assert.deepEqual(operatieDinAlegere({ fel: 'scara', k: 3 }, m, g), { fel: 'scara', k: 3 });
});

/** Valorile unui strat din răspunsul workerului (gol = NaN). */
function valori(r: RaspunsRelief, nx: number, ny: number): { readonly v: Float32Array; readonly harta: string; readonly octeti: Record<string, Uint8Array<ArrayBuffer>>; readonly amprenta: string } {
  if (!r.ok || r.tip !== 'din-imagine') assert.fail(JSON.stringify(r));
  const h = hartaDinText(r.harta);
  if (!h) assert.fail('harta');
  const d = daleDinHarta(h, (a) => r.octeti[a]);
  if (!d.ok) assert.fail('dale');
  return { v: grilaDinDale(nx, ny, d.dale), harta: r.harta, octeti: { ...r.octeti }, amprenta: r.amprenta };
}
async function strat(v: ArrayLike<number>, nx: number, ny: number): Promise<{ readonly harta: string; readonly octeti: Record<string, Uint8Array<ArrayBuffer>>; readonly amprenta: string }> {
  const s = await stratDinGrila(v, nx, ny);
  return { harta: s.text, octeti: Object.fromEntries(s.octeti), amprenta: s.amprenta };
}

// Oglinda unei rotații e o matrice simetrică: doar relieful rotit fără oglindă deosebește matricea de transpusa ei.
for (const [numeCaz, m] of [['rotit cu 30°, oglindit și mărit de 1,5 ori', mat(30, 1.5, true, 80, 15)], ['rotit cu −40° și mărit de 1,25 ori', mat(-40, 1.25, false, 80, 15)]] as const) {
test(`în worker, pe relieful ${numeCaz}: fiecare celulă după operație, pe hârtie`, async () => {
  const nx = 40, ny = 32, c = 0.5, n = nx * ny;
  const sursa = new Float64Array(n);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) sursa[j * nx + i] = (i * 3 + j) % 23 === 0 ? NaN : 1 + 0.05 * i - 0.04 * j;
  const st = await strat(sursa, nx, ny);
  const vechi = valori({ ok: true, tip: 'din-imagine', nx, ny, celula: c, harta: st.harta, amprenta: st.amprenta, octeti: st.octeti, z: null, umbrit: { latime: 1, inaltime: 1, rgba: new Uint8ClampedArray(4) } }, nx, ny).v;
  const cere = (o: OperatieStrat) => reliefInBazin({ tip: 'operatie', nx, ny, celula: c, strat: { mod: 'aduna', vizibil: true, harta: st.harta, octeti: { ...st.octeti } }, operatie: o });
  // Planul prin trei puncte de pe foaie, dus în grila reliefului.
  const P: [number, number, number][] = [[75, 20, 3], [95, 30, 1], [70, 40, 2]];
  const pl = planPrinPuncte({ x: 75, y: 20, z: 3 }, { x: 95, y: 30, z: 1 }, { x: 70, y: 40, z: 2 });
  if (!pl) assert.fail('planul');
  const o = planO(P), pg = planPeGrila(pl, m);
  const asteptat: Record<string, (z0: number, x: number, y: number) => number> = {
    scara: (z0) => 1.75 * z0, negativ: (z0) => -z0, limita: (z0) => Math.min(Math.max(z0, 1.2), 2), inlocuieste: (_z0, x, y) => o(x, y), aduna: (z0, x, y) => z0 + o(x, y),
  };
  const operatii: Record<string, OperatieStrat> = {
    scara: { fel: 'scara', k: 1.75 }, negativ: { fel: 'negativ' }, limita: { fel: 'limita', sus: 2, jos: 1.2 },
    inlocuieste: { fel: 'plan', ...pg, inlocuieste: true }, aduna: { fel: 'plan', ...pg, inlocuieste: false },
  };
  for (const [nume, op] of Object.entries(operatii)) {
    const v = valori(await cere(op), nx, ny).v;
    let lin = 0;
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) {
        const k = j * nx + i, z0 = vechi[k]!, z = v[k]!;
        if (z0 !== z0) { assert.ok(z !== z, `${nume}: celula goală ${k} a primit ${z}`); continue; }
        lin++;
        const [x, y] = aplica(m, (i + 0.5) * c, (j + 0.5) * c), e = asteptat[nume]!(z0, x, y);
        assert.ok(Math.abs(z - e) <= 8 / 65535 + 1e-5, `${nume}: celula ${k} are ${z}, pe hârtie ${e}`);
      }
    }
    assert.ok(lin > 1000, `${nume}: ${lin} celule`);
  }
  // Refuzurile: o operație greșită, cu motivul; o hartă care nu e a grilei.
  const r1 = await cere({ fel: 'scara', k: 0 });
  assert.ok(!r1.ok && r1.cod === 'operatie' && /scara/.test(r1.detaliu ?? ''), JSON.stringify(r1));
  const r2 = await reliefInBazin({ tip: 'operatie', nx: nx + 1, ny, celula: c, strat: { mod: 'aduna', vizibil: true, harta: st.harta, octeti: { ...st.octeti } }, operatie: { fel: 'negativ' } });
  assert.ok(!r2.ok && r2.cod === 'harta', JSON.stringify(r2));
});
}

/** Documentul cu relieful rotit, cu stratul dat, finisat cu bila Ø4. */
function doc(dale: string): Document {
  const d = {
    schema: VERSIUNE_SCHEMA, rev: 0,
    piese: [{
      id: 'p',
      radacina: { tip: 'grup', id: 'g', matrice: { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }, copii: [
        { tip: 'element', id: 'r', forma: { tip: 'relief', nx: 48, ny: 48, celula: 0.5, straturi: [{ id: 's1', mod: 'aduna', vizibil: true, dale }] },
          matrice: { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 } },
      ] },
      operatii: [{
        id: 'f', tip: 'finisare', noduri: ['r'], scula: { numar: 2, nume: 'freza bila', diametru: 4, forma: { tip: 'bila' } }, latura: 'pe-linie',
        sens: 'urcare', adancime: 10, pas: 2, pasLateral: 1, finisare: { unghi: 0 }, urechi: null, rampa: null, intrari: null, colturi: null,
      }],
    }],
    foi: [{ id: 'f1', stoc: { latime: 200, inaltime: 150, grosime: 18 }, instante: [{ id: 'i', piesa: 'p', x: 50, y: 30, rotire: 15 }] }],
  };
  const r = incarca(d);
  if (!r.ok) assert.fail(r.motiv);
  return r.doc;
}

test('planul înclinat tăiat: un strat de 1 mm înlocuit cu un plan de 8° (z₀ = 3 la centru), finisat, judecat de oracolul 3D', async () => {
  const nx = 48, ny = 48, c = 0.5, plin = await strat(new Float64Array(nx * ny).fill(1), nx, ny);
  const el = elementeFoaie(doc(plin.amprenta), 0).find((e) => e.nod === 'r');
  if (!el) assert.fail('relieful');
  const m = el.matrice, [cx, cy] = aplica(m, 12, 12);
  const pl = planDinUnghi(8, 60, { x: cx, y: cy }, 3);
  if (!pl) assert.fail('planul');
  const r = await reliefInBazin({
    tip: 'operatie', nx, ny, celula: c, strat: { mod: 'aduna', vizibil: true, harta: plin.harta, octeti: { ...plin.octeti } },
    operatie: { fel: 'plan', ...planPeGrila(pl, m), inlocuieste: true },
  });
  const nou = valori(r, nx, ny);
  // Pe hârtie: pe pătratul de 24 mm, planul de 8° urcă cel mult 12 · √2 · tan 8° de la centru, deci între 3 ∓ 2,39.
  let min = Infinity, max = -Infinity;
  for (const x of nou.v) { if (x < min) min = x; if (x > max) max = x; }
  const urca = 12 * Math.SQRT2 * Math.tan((8 * Math.PI) / 180);
  assert.ok(min > 3 - urca - 0.01 && max < 3 + urca + 0.01 && max - min > 2, `planul între ${min} și ${max}`);
  const p = programDinDocument(doc(nou.amprenta), REGIM_IMPLICIT, 0, false, undefined, { [nou.amprenta]: { text: nou.harta, octeti: nou.octeti } });
  if (!p.ok) assert.fail(p.motiv);
  const z = Float64Array.from(nou.v, (x) => x - max);
  const rc = { nx, ny, celula: c, z, m };
  const f = { fel: 'bila' as const, R: 2 };
  const traseu = pasi(p.program.miscari, 0, 0);
  assert.ok(traseu.filter((q) => !q.rapida && q.z < -1e-9).length > 100, 'finisarea taie');
  const probleme = judecaTraseul(new IndexO(concat(triunghiuriLume(rc), rama(rc, f.R + 2)), 2), f, traseu, { podea: -10, tol: 1e-6, sub: 8 });
  assert.deepEqual(probleme.slice(0, 3), [], `scobituri (${probleme.length})`);
  const jos = Math.min(...traseu.map((q) => q.z));
  assert.ok(jos >= min - max - 1e-6, `sub cel mai jos punct al planului (${min - max}): ${jos}`);
});
