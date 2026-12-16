/**
 * Zero și Zero Rest (ADR 0325 §2, răspunsul 3a, felia 19.1↑d). Pe hârtie: pe un strat, celulele din regiune (Zero) sau din afara
 * ei (Zero Rest) devin goale sau 0, iar restul rămân (pur: bit cu bit; în strat, 0 și restul în toleranța cuantizării dalei). Regiunea e a
 * oracolului: centrul fiecărei celule dus pe foaie prin matricea reliefului (rotit, oglindit, mărit), în cerc sau nu. Compusul,
 * după mod: golul nu-l atinge; 0 îl atinge (la „adună” nimic, la „înlocuiește” îl coboară la planul zero). Apoi buzunarul tăiat:
 * un plan de 4 mm cu un cerc golit, finisat, judecat de oracolul 3D (fără scobituri), cu vârful bilei la fundul lui.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reliefInBazin } from '../../src/jobs/bazinRelief.ts';
import type { FelZero, RaspunsRelief, UndeZero } from '../../src/jobs/calculRelief.ts';
import type { Contur } from '../../src/geom/conturBaza.ts';
import type { Matrice } from '../../src/geom/matrice.ts';
import { compune } from '../../src/relief/compunere.ts';
import { contururiPeGrila } from '../../src/relief/formaPeGrila.ts';
import { hartaDinText } from '../../src/relief/harta.ts';
import { daleDinHarta, grilaDinDale, stratDinGrila } from '../../src/relief/strat.ts';
import { zeroPeStrat } from '../../src/relief/zero.ts';
import { cuStratCopt } from '../../src/model/straturiRelief.ts';
import { incarca } from '../../src/model/incarcare.ts';
import { elementeFoaie } from '../../src/model/lume.ts';
import type { Document, FormaRelief } from '../../src/model/document.ts';
import { programDinDocument, REGIM_IMPLICIT } from '../../src/cam/job.ts';
import { distantaCercO } from '../oracles/relief.ts';
import { IndexO, judecaTraseul } from '../oracles/relief3d.ts';
import { concat, pasi, rama, triunghiuriLume } from './ajutor-relief-finisare.ts';

const B = Math.SQRT2 - 1;
const cerc = (cx: number, cy: number, R: number): Contur => ({
  inchis: true, varfuri: [[R, 0], [0, R], [-R, 0], [0, -R]].map(([x, y]) => ({ p: { x: cx + x!, y: cy + y! }, s: { tip: 'A' as const, bulge: B } })),
});
function mat(grade: number, s: number, oglinda: boolean, e: number, f: number): Matrice {
  const t = (grade * Math.PI) / 180, co = Math.cos(t), si = Math.sin(t), o = oglinda ? -1 : 1;
  return { a: s * co * o, b: s * si * o, c: -s * si, d: s * co, e, f };
}
const aplica = (m: Matrice, x: number, y: number): [number, number] => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f];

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

test('pur: înăuntru sau în afară, gol sau 0; restul bit cu bit, și golurile lor', () => {
  const v = Float32Array.from([1, 2, NaN, 4, 5, NaN]), m = Uint8Array.from([1, 1, 1, 0, 0, 0]);
  const eq = (a: Float32Array, b: number[]): void => { assert.deepEqual([...a].map((x) => (x !== x ? 'gol' : x)), b.map((x) => (x !== x ? 'gol' : x))); };
  eq(zeroPeStrat(v, m, 'inauntru', 'gol'), [NaN, NaN, NaN, 4, 5, NaN]);
  eq(zeroPeStrat(v, m, 'inauntru', 'zero'), [0, 0, 0, 4, 5, NaN]);
  eq(zeroPeStrat(v, m, 'afara', 'gol'), [1, 2, NaN, NaN, NaN, NaN]);
  eq(zeroPeStrat(v, m, 'afara', 'zero'), [1, 2, NaN, 0, 0, 0]);
});

type Caz = { readonly nume: string; readonly nx: number; readonly ny: number; readonly c: number; readonly m: Matrice; readonly lx: number; readonly ly: number; readonly R: number };
const CAZURI: readonly Caz[] = [
  { nume: 'drept', nx: 60, ny: 50, c: 0.25, m: mat(0, 1, false, 10, 10), lx: 7.4, ly: 6.1, R: 4.3 },
  { nume: 'rotit cu 40° și oglindit', nx: 64, ny: 64, c: 0.25, m: mat(40, 1, true, 70, 20), lx: 8, ly: 8, R: 5.1 },
  { nume: 'mărit de două ori, rotit cu −20°', nx: 50, ny: 50, c: 0.125, m: mat(-20, 2, false, 40, 40), lx: 3.1, ly: 3.2, R: 4.7 },
];
const RANDURI: ReadonlyArray<readonly [UndeZero, FelZero]> = [['inauntru', 'gol'], ['inauntru', 'zero'], ['afara', 'gol'], ['afara', 'zero']];

for (const caz of CAZURI) {
  test(`stratul după Zero / Zero Rest, ${caz.nume}: regiunea oracolului, gol sau 0; restul în toleranța cuantizării`, async () => {
    const { nx, ny, c, m } = caz, n = nx * ny;
    // Un strat cu valori cunoscute, cu câteva celule goale.
    const sursa = new Float64Array(n);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) sursa[j * nx + i] = (i + j) % 17 === 0 ? NaN : 1 + 0.03 * i - 0.02 * j;
    const st = await strat(sursa, nx, ny);
    const vechi = valori({ ok: true, tip: 'din-imagine', nx, ny, celula: c, harta: st.harta, amprenta: st.amprenta, octeti: st.octeti, z: null, umbrit: { latime: 1, inaltime: 1, rgba: new Uint8ClampedArray(4) } }, nx, ny).v;
    const [cx, cy] = aplica(m, caz.lx, caz.ly);
    const g = contururiPeGrila([cerc(cx, cy, caz.R)], m);
    if (!g.ok) assert.fail(g.motiv);
    for (const [unde, fel] of RANDURI) {
      const r = await reliefInBazin({
        tip: 'zero', nx, ny, celula: c, celulaFoaie: c * g.scara, contururi: g.contururi,
        strat: { mod: 'aduna', vizibil: true, harta: st.harta, octeti: { ...st.octeti } }, unde, fel,
      });
      const v = valori(r, nx, ny).v;
      let inRegiune = 0;
      for (let j = 0; j < ny; j++) {
        for (let i = 0; i < nx; i++) {
          const k = j * nx + i, [x, y] = aplica(m, (i + 0.5) * c, (j + 0.5) * c), d = distantaCercO(x, y, cx, cy, caz.R);
          if (Math.abs(Math.hypot(x - cx, y - cy) - caz.R) < 1e-9) continue;
          const inauntru = d === d;
          if (inauntru) inRegiune++;
          const atins = inauntru === (unde === 'inauntru');
          const z = v[k]!, z0 = vechi[k]!;
          // 0, în toleranța cuantizării dalei (ADR 0310 §2): 0 nu e o treaptă exactă a plajei unei dale.
          if (atins) assert.ok(fel === 'gol' ? z !== z : Math.abs(z) <= 3 / 65535 + 1e-6, `${caz.nume} ${unde}/${fel}: celula ${k} are ${z}`);
          else if (z0 !== z0) assert.ok(z !== z, `${caz.nume} ${unde}/${fel}: celula goală ${k} a primit ${z}`);
          else assert.ok(Math.abs(z - z0) <= 3 / 65535 + 1e-6, `${caz.nume} ${unde}/${fel}: celula ${k} s-a mutat de la ${z0} la ${z}`);
        }
      }
      const s = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)), arie = Math.PI * caz.R * caz.R / (c * s) ** 2;
      assert.ok(Math.abs(inRegiune - arie) < 0.08 * arie, `${caz.nume}: ${inRegiune} celule în regiune, aria e ${arie.toFixed(0)}`);
    }
  });
}

test('refuzurile: Zero pe o regiune fără nicio celulă; Zero Rest cu regiunea goală golește tot stratul', async () => {
  const st = await strat(new Float64Array(400).fill(2), 20, 20);
  const baza = { nx: 20, ny: 20, celula: 0.5, celulaFoaie: 0.5, contururi: [cerc(100, 100, 3)], strat: { mod: 'aduna' as const, vizibil: true, harta: st.harta, octeti: st.octeti } };
  const r1 = await reliefInBazin({ tip: 'zero', ...baza, strat: { ...baza.strat, octeti: { ...st.octeti } }, unde: 'inauntru', fel: 'gol' });
  assert.ok(!r1.ok && r1.cod === 'forma' && /regiunea/.test(r1.detaliu ?? ''), JSON.stringify(r1));
  const r2 = await reliefInBazin({ tip: 'zero', ...baza, strat: { ...baza.strat, octeti: { ...st.octeti } }, unde: 'afara', fel: 'gol' });
  assert.ok(!r2.ok && r2.cod === 'gol', JSON.stringify(r2));
  const r3 = await reliefInBazin({ tip: 'zero', ...baza, strat: { ...baza.strat, harta: '{}', octeti: {} }, unde: 'afara', fel: 'gol' });
  assert.ok(!r3.ok && r3.cod === 'harta', JSON.stringify(r3));
});

test('compusul, după mod (pe hârtie): golul nu-l atinge; 0 la „adună” nimic, la „înlocuiește” planul zero', () => {
  const n = 4, m = Uint8Array.from([1, 1, 0, 0]), jos = new Float32Array(n).fill(3), sus = new Float32Array(n).fill(2);
  const compus = (mod: 'aduna' | 'inlocuieste', v: Float32Array): number[] => [...compune(n, [{ mod: 'aduna', vizibil: true, valori: jos }, { mod, vizibil: true, valori: v }])];
  assert.deepEqual(compus('aduna', zeroPeStrat(sus, m, 'inauntru', 'gol')), [3, 3, 5, 5]);
  assert.deepEqual(compus('aduna', zeroPeStrat(sus, m, 'inauntru', 'zero')), [3, 3, 5, 5]);
  assert.deepEqual(compus('inlocuieste', zeroPeStrat(sus, m, 'inauntru', 'gol')), [3, 3, 2, 2]);
  assert.deepEqual(compus('inlocuieste', zeroPeStrat(sus, m, 'inauntru', 'zero')), [0, 0, 2, 2]);
});

test('cuStratCopt: harta nouă, fără rețetă, cu restul neatins; aceeași hartă sau stratul lipsă, nimic', () => {
  const A = 'a'.repeat(64), C = 'c'.repeat(64), D = 'd'.repeat(64);
  const reteta = { tip: 'forma' as const, celula: 1, contururi: [], profil: { fel: 'plan' as const, inaltime: 1 }, start: 0, scara: 1 };
  const f: FormaRelief = { tip: 'relief', nx: 4, ny: 4, celula: 1, straturi: [{ id: 's1', mod: 'aduna', vizibil: true, dale: A }, { id: 's2', nume: 'Cupolă', mod: 'scade', vizibil: false, dale: C, reteta, x: 1 }] };
  assert.deepEqual(cuStratCopt(f, 's2', D)?.straturi[1], { id: 's2', nume: 'Cupolă', mod: 'scade', vizibil: false, dale: D, x: 1 });
  assert.deepEqual(cuStratCopt(f, 's1', D)?.straturi[0], { id: 's1', mod: 'aduna', vizibil: true, dale: D });
  assert.equal(cuStratCopt(f, 's2', C), null);
  assert.equal(cuStratCopt(f, 'sX', D), null);
  // v47 (ADR 0350, 20.1↑k): o operație coace și stratul conservativ (valorile nu mai sunt maximul pe celulă).
  const g: FormaRelief = { ...f, straturi: [{ id: 's1', nume: 'Din model', mod: 'aduna', vizibil: true, dale: A, conservativ: true }] };
  assert.deepEqual(cuStratCopt(g, 's1', D)?.straturi[0], { id: 's1', nume: 'Din model', mod: 'aduna', vizibil: true, dale: D });
});

/** Documentul cu relieful rotit, cu stratul dat, finisat cu bila Ø4. */
function doc(dale: string): Document {
  const d = {
    schema: 47, rev: 0,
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

test('buzunarul tăiat: un plan de 4 mm cu un cerc golit (Zero), finisat, judecat de oracolul 3D; bila ajunge la fundul lui', async () => {
  const nx = 48, ny = 48, c = 0.5, plan = await strat(new Float64Array(nx * ny).fill(4), nx, ny);
  const el = elementeFoaie(doc(plan.amprenta), 0).find((e) => e.nod === 'r');
  if (!el) assert.fail('relieful');
  const m = el.matrice, [cx, cy] = aplica(m, 12, 12);
  const g = contururiPeGrila([cerc(cx, cy, 6)], m);
  if (!g.ok) assert.fail(g.motiv);
  const r = await reliefInBazin({
    tip: 'zero', nx, ny, celula: c, celulaFoaie: c * g.scara, contururi: g.contururi,
    strat: { mod: 'aduna', vizibil: true, harta: plan.harta, octeti: { ...plan.octeti } }, unde: 'inauntru', fel: 'gol',
  });
  const nou = valori(r, nx, ny);
  const p = programDinDocument(doc(nou.amprenta), REGIM_IMPLICIT, 0, false, undefined, { [nou.amprenta]: { text: nou.harta, octeti: nou.octeti } });
  if (!p.ok) assert.fail(p.motiv);
  // Modelul: golul e planul zero; vârful compusului (4) la fața plăcii.
  const z = Float64Array.from(nou.v, (x) => (x === x ? x - 4 : -4));
  const rc = { nx, ny, celula: c, z, m };
  const f = { fel: 'bila' as const, R: 2 };
  const traseu = pasi(p.program.miscari, 0, 0);
  const probleme = judecaTraseul(new IndexO(concat(triunghiuriLume(rc), rama(rc, f.R + 2)), 2), f, traseu, { podea: -10, tol: 1e-6, sub: 8 });
  assert.deepEqual(probleme.slice(0, 3), [], `scobituri (${probleme.length})`);
  const jos = Math.min(...traseu.map((q) => q.z));
  assert.ok(Math.abs(jos + 4) < 0.05, `vârful bilei la fundul buzunarului (−4): ${jos}`);
});
