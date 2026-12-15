import { test } from 'node:test';
import assert from 'node:assert/strict';
import { conturFelie, fereastraFelie, planFelii, type Felie } from '../../src/cam/felii.ts';
import { ariaO, EPS_CONTUR, inauntruO, judecaFelii, judecaPlan } from '../oracles/felii.ts';

/**
 * Feliile (ADR 0394 §1, §5, felia 21.C↑a), față de oracolul independent: planul după grosime și după număr, fereastra fiecărei
 * felii, stiva (care dă modelul, fără nimic care plutește) și conturul (exact centrele de deasupra fundului feliei), pe trei
 * modele pe hârtie: o semisferă de rază 40, o piramidă în trepte cu terasele chiar pe granițele feliilor și o vale îngustă.
 */

const C = 1;
const M = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };

/** Semisfera de rază R, cu centrul în mijlocul grilei N × N (celula 1 mm); în afara ei, nimic (NaN). */
function semisfera(N: number, R: number): Float64Array {
  const z = new Float64Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const r = Math.hypot(i + 0.5 - N / 2, j + 0.5 - N / 2);
    z[j * N + i] = r < R ? Math.sqrt(R * R - r * r) : NaN;
  }
  return z;
}

/** Piramida în trepte: inelele pătrate de 6 celule, la înălțimile 6, 12, 18, 24, 30, 36 (terase pe 18 și 36). */
function piramida(N: number): Float64Array {
  const z = new Float64Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const inel = Math.min(i, j, N - 1 - i, N - 1 - j);
    z[j * N + i] = Math.min(6, Math.floor(inel / 6) + 1) * 6;
  }
  return z;
}

/** Două platouri de 30 mm cu o vale de o celulă (z = 2) între ele, pe o bază de 2 mm. */
function vale(N: number): Float64Array {
  const z = new Float64Array(N * N).fill(2);
  for (let j = 5; j < N - 5; j++) for (let i = 5; i < N - 5; i++) if (i !== Math.floor(N / 2)) z[j * N + i] = 30;
  return z;
}

const puncte = (cs: ReturnType<typeof conturFelie>): [number, number][][] => cs.map((c) => c.varfuri.map((v) => [v.p.x, v.p.y] as [number, number]));

function verifica(z: Float64Array, N: number, felii: readonly Felie[], numeModel: string): void {
  const ferestre = felii.map((f) => fereastraFelie(z, f));
  assert.deepEqual(judecaFelii(z, N, N, felii, ferestre), [], numeModel);
  for (const [k, f] of felii.entries()) {
    const cs = puncte(conturFelie({ nx: N, ny: N, celula: C, z, m: M }, f));
    let gresite = 0;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const v = z[j * N + i]!, astept = v === v && v >= f.jos + EPS_CONTUR;
      if (inauntruO(cs, (i + 0.5) * C, (j + 0.5) * C) !== astept) gresite++;
    }
    assert.equal(gresite, 0, `${numeModel}, felia ${k + 1}: centre greșite față de contur`);
  }
}

test('planul: după grosime, ultima felie cât rămâne; după număr, felii egale până la vârf; cererile fără sens, refuzate', () => {
  for (const [varf, c] of [
    [40, { fel: 'grosime', grosime: 18 }], [36, { fel: 'grosime', grosime: 18 }], [17.5, { fel: 'grosime', grosime: 18 }],
    [40, { fel: 'numar', numar: 3 }], [40, { fel: 'numar', numar: 1 }], [7, { fel: 'grosime', grosime: 0.5 }],
    // 3 · (0,9 / 3) e 0,8999…: ultima felie se oprește la vârf, nu la k · t.
    [0.9, { fel: 'numar', numar: 3 }], [0.8, { fel: 'numar', numar: 11 }],
  ] as const) {
    const p = planFelii(varf, c);
    if (!p.ok) assert.fail(`${varf} ${JSON.stringify(c)}: ${p.motiv}`);
    assert.deepEqual(judecaPlan(varf, c, p.felii), [], `${varf} ${JSON.stringify(c)}`);
  }
  assert.deepEqual(planFelii(40, { fel: 'grosime', grosime: 18 }), { ok: true, felii: [{ jos: 0, sus: 18 }, { jos: 18, sus: 36 }, { jos: 36, sus: 40 }] });
  for (const [varf, c, motiv] of [
    [0, { fel: 'grosime', grosime: 18 }, 'varf'], [NaN, { fel: 'numar', numar: 2 }, 'varf'],
    [40, { fel: 'grosime', grosime: 0 }, 'grosime'], [40, { fel: 'grosime', grosime: -1 }, 'grosime'],
    [40, { fel: 'numar', numar: 0 }, 'numar'], [40, { fel: 'numar', numar: 2.5 }, 'numar'],
    [400, { fel: 'grosime', grosime: 1 }, 'prea-multe'], [40, { fel: 'numar', numar: 101 }, 'prea-multe'],
    // Sub ε (1 µm), nicio felie n-ar avea lemn: conturul ei cere z ≥ jos + ε.
    [5e-7, { fel: 'grosime', grosime: 18 }, 'varf'], [5e-7, { fel: 'numar', numar: 1 }, 'varf'],
    // 5 µm în 10 felii: cele de sus ar avea fundul la mai puțin de ε sub vârf, deci fără lemn.
    [5e-6, { fel: 'numar', numar: 10 }, 'numar'],
  ] as const) {
    assert.deepEqual(planFelii(varf, c), { ok: false, motiv }, `${varf} ${JSON.stringify(c)}`);
  }
});

test('vârful cu zgomot de rotunjire (recenzia lui 21.C↑a): ultima felie urcă până la vârf, iar o rămășiță sub ε nu face o felie fără lemn', () => {
  // Pe hârtie: ⌈vârf / 18⌉ felii, toate de 18 afară de ultima, care se oprește chiar la vârf; o rămășiță sub 1 µm rămâne în
  // felia de sub ea (ar fi o felie fără lemn, deci o foaie goală).
  for (const [varf, felii] of [
    [36 + 5e-10, [{ jos: 0, sus: 18 }, { jos: 18, sus: 36 + 5e-10 }]],
    [36 - 5e-10, [{ jos: 0, sus: 18 }, { jos: 18, sus: 36 - 5e-10 }]],
    [36 + 5e-7, [{ jos: 0, sus: 18 }, { jos: 18, sus: 36 + 5e-7 }]],
    [36 + 2e-6, [{ jos: 0, sus: 18 }, { jos: 18, sus: 36 }, { jos: 36, sus: 36 + 2e-6 }]],
  ] as const) {
    const c = { fel: 'grosime', grosime: 18 } as const, p = planFelii(varf, c);
    if (!p.ok) assert.fail(`${varf}: ${p.motiv}`);
    assert.deepEqual(p.felii, felii, `vârful ${varf}`);
    assert.deepEqual(judecaPlan(varf, c, p.felii), [], `vârful ${varf}`);
    assert.ok(p.felii[p.felii.length - 1]!.sus >= varf, `vârful ${varf}: sus_K ≥ vârf`);
  }
});

test('oracolul nu e orb: vârful îl ia din model, nu din felii; un plan care se oprește sub el, are o felie goală sau alt număr, cade', () => {
  // Un model de 2 × 1 celule, cu vârful 36 + 5e-10: feliile [0, 18] și [18, 36] (ultima sub vârf) lasă vârful pe dinafară.
  const z = new Float64Array([36 + 5e-10, 10]), scurt = [{ jos: 0, sus: 18 }, { jos: 18, sus: 36 }];
  assert.notDeepEqual(judecaFelii(z, 2, 1, scurt, scurt.map((f) => fereastraFelie(z, f))), []);
  assert.notDeepEqual(judecaPlan(36 + 5e-10, { fel: 'grosime', grosime: 18 }, scurt), []);
  // Cu ultima până la vârf, nimic de spus.
  const bun = [{ jos: 0, sus: 18 }, { jos: 18, sus: 36 + 5e-10 }];
  assert.deepEqual(judecaFelii(z, 2, 1, bun, bun.map((f) => fereastraFelie(z, f))), []);
  // O felie fără lemn peste vârf, un număr greșit, o grosime greșită: fiecare cade.
  const gol = [...bun, { jos: 36 + 5e-10, sus: 54 }];
  assert.notDeepEqual(judecaFelii(z, 2, 1, gol, gol.map((f) => fereastraFelie(z, f))), []);
  assert.notDeepEqual(judecaPlan(40, { fel: 'grosime', grosime: 18 }, [{ jos: 0, sus: 18 }, { jos: 18, sus: 40 }]), []);
  assert.notDeepEqual(judecaPlan(40, { fel: 'grosime', grosime: 18 }, [{ jos: 0, sus: 20 }, { jos: 20, sus: 36 }, { jos: 36, sus: 40 }]), []);
  assert.notDeepEqual(judecaPlan(40, { fel: 'numar', numar: 2 }, [{ jos: 0, sus: 18 }, { jos: 18, sus: 40 }]), []);
  assert.notDeepEqual(judecaPlan(40, { fel: 'numar', numar: 3 }, [{ jos: 0, sus: 20 }, { jos: 20, sus: 40 }]), []);
});

test('semisfera de rază 40: trei felii de 18 / 18 / 4 și trei de 13,33; stiva dă modelul, conturul fiecărei felii e cercul ei', () => {
  const N = 90, z = semisfera(N, 40);
  for (const c of [{ fel: 'grosime', grosime: 18 }, { fel: 'numar', numar: 3 }] as const) {
    const p = planFelii(40, c);
    if (!p.ok) assert.fail(p.motiv);
    verifica(z, N, p.felii, `semisfera, ${c.fel}`);
    // Pe hârtie: aria conturului feliei k e a cercului de rază √(R² − jos²), cât o celulă pe perimetru.
    for (const f of p.felii) {
      const r = Math.sqrt(40 * 40 - f.jos * f.jos), a = ariaO(puncte(conturFelie({ nx: N, ny: N, celula: C, z, m: M }, f)));
      assert.ok(Math.abs(a - Math.PI * r * r) <= 2 * Math.PI * r * C, `jos ${f.jos}: aria ${a.toFixed(1)}, cercul ${(Math.PI * r * r).toFixed(1)}`);
    }
  }
});

test('piramida în trepte: terasele chiar pe granița feliilor rămân în felia de sub ea (fără lemn deasupra fundului celei de sus)', () => {
  const N = 72, z = piramida(N), p = planFelii(36, { fel: 'grosime', grosime: 18 });
  if (!p.ok) assert.fail(p.motiv);
  assert.equal(p.felii.length, 2);
  verifica(z, N, p.felii, 'piramida');
  // Terasa de 18: plină în felia 1, nimic în felia 2.
  const f2 = fereastraFelie(z, p.felii[1]!), terasa = z.findIndex((v) => v === 18);
  assert.ok(terasa >= 0);
  assert.equal(f2[terasa], 0);
  assert.equal(fereastraFelie(z, p.felii[0]!)[terasa], 18);
});

test('valea îngustă: conturul feliei de sus are valea ca despărțire (două platouri); fereastra unei celule fără model e 0', () => {
  const N = 41, z = vale(N), p = planFelii(30, { fel: 'grosime', grosime: 10 });
  if (!p.ok) assert.fail(p.motiv);
  verifica(z, N, p.felii, 'valea');
  const sus = puncte(conturFelie({ nx: N, ny: N, celula: C, z, m: M }, p.felii[2]!));
  assert.equal(sus.length, 2, 'două platouri');
  const g = new Float64Array([NaN, 5]);
  assert.deepEqual(Array.from(fereastraFelie(g, { jos: 0, sus: 3 })), [0, 3]);
});

test('unde modelul se termină (marginea grilei, o celulă fără model), urma feliei stă pe marginea celulei, nu interpolată', () => {
  // Toată grila plină: urma primei felii e dreptunghiul grilei, cu fiecare colț teșit pe jumătatea celulei (c² / 8 lipsă).
  const N = 41, a = ariaO(puncte(conturFelie({ nx: N, ny: N, celula: C, z: vale(N), m: M }, { jos: 0, sus: 10 })));
  assert.ok(Math.abs(a - (N * N - (4 * C * C) / 8)) < 1e-9, `aria ${a}, pe hârtie ${N * N - 0.5}`);
  // 10 × 10, cu modelul (z = 5) doar pe primele 6 coloane: urma e [0, 12] × [0, 20] (celula de 2 mm), cu colțurile teșite.
  const z = new Float64Array(100).map((_, c) => (c % 10 < 6 ? 5 : NaN));
  const cs = puncte(conturFelie({ nx: 10, ny: 10, celula: 2, z, m: M }, { jos: 0, sus: 5 }));
  assert.equal(cs.length, 1);
  assert.ok(Math.abs(ariaO(cs) - (12 * 20 - (4 * 2 * 2) / 8)) < 1e-9, `aria ${ariaO(cs)}, pe hârtie 238`);
  for (const [x, y] of cs[0]!) assert.ok([0, 12].includes(x) || [0, 20].includes(y), `vârful (${x}, ${y}) nu e pe marginea urmei`);
});

test('conturul urmează matricea grilei (o mutare și o scară)', () => {
  const N = 30, z = semisfera(N, 12), f: Felie = { jos: 4, sus: 8 };
  const m = { a: 2, b: 0, c: 0, d: 2, e: 100, f: 50 };
  const a = puncte(conturFelie({ nx: N, ny: N, celula: C, z, m: M }, f)), b = puncte(conturFelie({ nx: N, ny: N, celula: C, z, m }, f));
  assert.equal(a.length, b.length);
  for (const [k, c] of a.entries()) for (const [i, [x, y]] of c.entries()) {
    assert.ok(Math.abs(b[k]![i]![0] - (2 * x + 100)) < 1e-9 && Math.abs(b[k]![i]![1] - (2 * y + 50)) < 1e-9);
  }
});
