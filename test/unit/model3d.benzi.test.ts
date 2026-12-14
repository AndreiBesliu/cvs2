/**
 * Rețeaua împărțită pe benzile câmpului (ADR 0350, felia 20.1↑j): fiecare bandă primește doar triunghiurile care o pot
 * atinge, iar câmpul făcut din bucata ei, cu cutia rețelei întregi, e același, bit cu bit, cu câmpul întreg al nucleului
 * (judecat și de oracol). Plus: bucățile nu poartă toată rețeaua (de aici câștigul), iar cererea `imparte` trece granița
 * workerului cu refuzurile ei.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { asazaO, canonicO, grilaO, judecaCampulO, semisferaO, trepteO, type AsezareO } from '../oracles/model3d.ts';
import { cutieAsezata, pregateste, type Asezare3D } from '../../src/model3d/asezare.ts';
import { campBanda, campConservativ, imparteBenzi } from '../../src/model3d/camp.ts';
import { modelInBazin } from '../../src/jobs/bazinModel.ts';

function hazard(samanta: number): () => number {
  let a = samanta >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function reteaLaIntamplare(n: number, samanta: number, marime = 20): number[] {
  const r = hazard(samanta), T: number[] = [];
  for (let k = 0; k < n; k++) {
    const x = r() * marime, y = r() * marime, z = r() * marime, d = 0.2 + r() * 6;
    for (let q = 0; q < 3; q++) T.push(x + (r() - 0.5) * d, y + (r() - 0.5) * d, z + (r() - 0.5) * d);
  }
  return T;
}

/** Câmpul din bucățile benzilor, fiecare cu cutia rețelei întregi. */
function dinBenzi(T: Float32Array, a: Asezare3D, c: number, banda: number): { v: Float32Array; benzi: Float32Array[] } {
  const p = pregateste(a), cutie = cutieAsezata(T, p), intreg = campConservativ(T, a, c);
  const benzi = imparteBenzi(T, p, cutie.min, c, intreg.nx, intreg.ny, banda), v = new Float32Array(intreg.nx * intreg.ny);
  assert.equal(benzi.length, Math.ceil(intreg.ny / banda));
  benzi.forEach((b, k) => {
    const j0 = k * banda, j1 = Math.min(intreg.ny, j0 + banda);
    v.set(campBanda(b, p, cutie.min, c, intreg.nx, j0, j1), j0 * intreg.nx);
  });
  return { v, benzi };
}

const ASEZARI: readonly AsezareO[] = [
  {}, { fata: 'fata', tura: 3 }, { unghiuri: [5, 0, 0] }, { unghiuri: [0, 17, 33] }, { oglX: true, scara: [1.5, 0.75, 2] },
  { fata: 'stanga', unghiuri: [12, -7, 81], unitate: 'inch' },
];

test('câmpul din bucățile benzilor e câmpul întreg, bit cu bit, pe rețele la întâmplare, pe așezări și pe orice bandă', () => {
  for (let s = 1; s <= 6; s++) {
    const T = canonicO([...reteaLaIntamplare(120 + 40 * s, s), ...semisferaO(6, 10, 10, 8, 16)]).T;
    const a = ASEZARI[s - 1]!;
    for (const c of [0.37, 0.9]) {
      const intreg = campConservativ(T, a, c);
      for (const banda of [1, 3, 7, intreg.ny, intreg.ny + 5]) {
        const { v } = dinBenzi(T, a, c, banda);
        assert.equal(v.length, intreg.v.length);
        for (let k = 0; k < v.length; k++) assert.ok(Object.is(v[k], intreg.v[k]), `sămânța ${s}, celula ${c}, banda ${banda}, celula ${k}`);
      }
    }
  }
});

test('câmpul din bucăți trece de oracol (nicio celulă sub rețea, niciuna mai sus decât maximul ei)', () => {
  const T = canonicO([...trepteO(4, 20, 2, 3), ...semisferaO(6, 30, 10, 6, 12)]).T, a = { tura: 1 } satisfies AsezareO;
  const o = asazaO(T, a), g = grilaO(o.marime, 0.5), { v } = dinBenzi(T, a, 0.5, 4);
  assert.deepEqual(judecaCampulO(o.T, 0.5, g.nx, g.ny, v), []);
});

test('o bandă primește doar triunghiurile ei: pe o rețea lungă, bucățile la un loc sunt cât rețeaua, nu cât benzile × rețeaua', () => {
  // 60 de trepte înșirate pe Y: fiecare bandă de 8 rânduri vede doar câteva.
  const T = canonicO(Array.from({ length: 60 }, (_, k) => trepteO(1, 4, 1, 1).map((x, i) => (i % 3 === 1 ? x + 5 * k : x))).flat()).T;
  const c = 0.5, { benzi } = dinBenzi(T, {}, c, 8);
  const total = benzi.reduce((s, b) => s + b.length, 0);
  assert.ok(benzi.length >= 70, `${benzi.length} benzi`);
  assert.ok(total <= 2 * T.length, `${total / 9} triunghiuri în bucăți, față de ${T.length / 9} în rețea`);
  // Fiecare triunghi al bucăților e un triunghi al rețelei, neschimbat.
  const toate = new Set<string>();
  for (let o = 0; o < T.length; o += 9) toate.add(Array.from(T.subarray(o, o + 9)).join(','));
  for (const b of benzi) for (let o = 0; o < b.length; o += 9) assert.ok(toate.has(Array.from(b.subarray(o, o + 9)).join(',')));
});

test('cererea „imparte” prin granița workerului, apoi benzile cu cutia: același câmp; refuzurile sunt date', async () => {
  const T = canonicO([...reteaLaIntamplare(200, 9), ...semisferaO(8, 10, 10, 8, 16)]).T, a = { unghiuri: [0, 9, 21] } satisfies Asezare3D;
  const c = 0.6, intreg = campConservativ(T, a, c);
  const r = await modelInBazin({ tip: 'imparte', retea: T.slice(), asezare: a, celula: c, banda: 5 }, { transfera: true });
  assert.ok(r.tip === 'imparte' && r.ok);
  assert.deepEqual([r.nx, r.ny, [...r.marime]], [intreg.nx, intreg.ny, [...intreg.marime]]);
  const v = new Float32Array(r.nx * r.ny);
  for (let k = 0; k < r.benzi.length; k++) {
    const j0 = 5 * k, j1 = Math.min(r.ny, j0 + 5);
    const b = await modelInBazin({ tip: 'camp', retea: r.benzi[k]!, asezare: a, celula: c, j0, j1, cutie: { min: r.min, marime: r.marime } }, { transfera: true });
    assert.ok(b.tip === 'camp' && b.ok);
    assert.deepEqual([b.nx, b.ny], [r.nx, r.ny]);
    v.set(b.v, j0 * r.nx);
  }
  for (let k = 0; k < v.length; k++) assert.ok(Object.is(v[k], intreg.v[k]), `celula ${k}`);
  assert.deepEqual(await modelInBazin({ tip: 'imparte', retea: T.slice(), asezare: a, celula: c, banda: 0 }), { tip: 'imparte', ok: false, motiv: 'banda' });
  assert.deepEqual(await modelInBazin({ tip: 'imparte', retea: T.slice(), asezare: a, celula: 0.001, banda: 5 }), { tip: 'imparte', ok: false, motiv: 'latura' });
  assert.deepEqual(
    await modelInBazin({ tip: 'camp', retea: T.slice(), asezare: a, celula: c, j0: 0, j1: 1, cutie: { min: [0, NaN, 0], marime: [1, 1, 1] } }),
    { tip: 'camp', ok: false, motiv: 'banda' },
  );
});
