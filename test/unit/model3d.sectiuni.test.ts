/**
 * Secțiunile orizontale ale unei plase (ADR 0342, felia 3.Cs), pe hârtie: plasele de aici sunt făcute în probă, din cutii,
 * prisme și piramide, cu valorile scrise înaintea codului. Ce se cere:
 * - secțiunea la z: contururile închise, par-impar (exteriorul trigonometric, găurile orare), aria exactă;
 * - corpurile care se suprapun (ca la motorul lui Easy 3Draw) se unesc (regula nonzero), fără muchii între ele;
 * - un vârf pe planul secțiunii se socotește deasupra: secțiunea la z e regiunea de chiar sub z (la fața de sus a unei
 *   cutii, fața; la cea de jos, nimic), deci rezultatul nu depinde de cum cade un plan pe un vârf;
 * - o plasă deschisă (un triunghi lipsă) se refuză, nu dă un contur greșit;
 * - treptele: straturile la rând egale fac o treaptă; un strat care iese peste cel de dedesubt cu mai mult decât toleranța
 *   e o consolă (prima, cu înălțimea și aria ei).
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { arieCuSemn } from '../../src/geom/contur.ts';
import { sectiune, trepte } from '../../src/model3d/sectiuni.ts';

type P = [number, number, number];

/** Triunghiurile unui patrulater a, b, c, d (în sens trigonometric privit din afară). */
const patrulater = (a: P, b: P, c: P, d: P): number[] => [...a, ...b, ...c, ...a, ...c, ...d];

/** Cutia [x0, x1] × [y0, y1] × [z0, z1], cu normalele în afară. */
function cutie(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): number[] {
  const p = (x: number, y: number, z: number): P => [x, y, z];
  return [
    ...patrulater(p(x0, y0, z0), p(x0, y1, z0), p(x1, y1, z0), p(x1, y0, z0)), // jos (normala −z)
    ...patrulater(p(x0, y0, z1), p(x1, y0, z1), p(x1, y1, z1), p(x0, y1, z1)), // sus
    ...patrulater(p(x0, y0, z0), p(x1, y0, z0), p(x1, y0, z1), p(x0, y0, z1)), // y0 (normala −y)
    ...patrulater(p(x1, y0, z0), p(x1, y1, z0), p(x1, y1, z1), p(x1, y0, z1)), // x1
    ...patrulater(p(x1, y1, z0), p(x0, y1, z0), p(x0, y1, z1), p(x1, y1, z1)), // y1
    ...patrulater(p(x0, y1, z0), p(x0, y0, z0), p(x0, y0, z1), p(x0, y1, z1)), // x0
  ];
}

/** Trunchiul de piramidă cu baza pătrată: latura `jos` la z0, latura `sus` la z1, centrat în (0, 0). `sus` = 0: vârf. */
function trunchi(jos: number, sus: number, z0: number, z1: number): number[] {
  const a = jos / 2, b = sus / 2;
  const J: P[] = [[-a, -a, z0], [a, -a, z0], [a, a, z0], [-a, a, z0]];
  const S: P[] = [[-b, -b, z1], [b, -b, z1], [b, b, z1], [-b, b, z1]];
  const t: number[] = [...patrulater(J[0]!, J[3]!, J[2]!, J[1]!)];
  if (sus > 0) t.push(...patrulater(S[0]!, S[1]!, S[2]!, S[3]!));
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    if (sus > 0) t.push(...patrulater(J[i]!, J[j]!, S[j]!, S[i]!));
    else t.push(...J[i]!, ...J[j]!, 0, 0, z1);
  }
  return t;
}

const plasa = (...bucati: number[][]): Float32Array => new Float32Array(bucati.flat());

/** Volumul cu semn (teorema divergenței): pozitiv doar cu normalele în afară; păzește plasele probei. */
function volum(T: Float32Array): number {
  let v = 0;
  for (let k = 0; k < T.length; k += 9) {
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = Array.from(T.subarray(k, k + 9));
    v += (ax! * (by! * cz! - bz! * cy!) - ay! * (bx! * cz! - bz! * cx!) + az! * (bx! * cy! - by! * cx!)) / 6;
  }
  return v;
}

const aproape = (a: number, b: number, eps = 1e-6): void => assert.ok(Math.abs(a - b) <= eps, `${a} față de ${b}`);

test('plasele probei au normalele în afară (volumul cu semn e cel de pe hârtie)', () => {
  aproape(volum(plasa(cutie(0, 0, 0, 10, 20, 5))), 1000);
  aproape(volum(plasa(trunchi(10, 0, 0, 10))), 1000 / 3, 1e-4);
  aproape(volum(plasa(trunchi(10, 4, 0, 3))), 3 * (100 + 16 + 40) / 3, 1e-4);
});

test('cutia: secțiunea e dreptunghiul, în sens trigonometric, cu aria lui', () => {
  const r = sectiune(plasa(cutie(0, 0, 0, 10, 20, 5)), 2.5);
  assert.ok(r.ok);
  assert.equal(r.contururi.length, 1);
  aproape(r.arie, 200);
  aproape(arieCuSemn(r.contururi[0]!), 200);
  assert.equal(r.contururi[0]!.varfuri.length, 4, 'colțurile, fără vârfuri coliniare');
});

test('un vârf pe planul secțiunii e deasupra (planul e chiar sub el): la fața de jos nimic, la cea de sus fața', () => {
  const T = plasa(cutie(0, 0, 0, 10, 20, 5));
  const jos = sectiune(T, 0);
  assert.ok(jos.ok);
  assert.equal(jos.contururi.length, 0);
  assert.equal(jos.arie, 0);
  const sus = sectiune(T, 5);
  assert.ok(sus.ok);
  aproape(sus.arie, 200);
  const afara = sectiune(T, 7);
  assert.ok(afara.ok);
  assert.equal(afara.contururi.length, 0);
});

test('două cutii care se suprapun (ca la motor): un singur contur, aria reuniunii', () => {
  const r = sectiune(plasa(cutie(0, 0, 0, 10, 10, 4), cutie(5, 5, -1, 15, 15, 3)), 1);
  assert.ok(r.ok);
  assert.equal(r.contururi.length, 1);
  aproape(r.arie, 175);
});

test('rama din patru bare suprapuse: exteriorul și gaura, par-impar', () => {
  const r = sectiune(plasa(cutie(0, 0, 0, 30, 6, 3), cutie(0, 24, 0, 30, 30, 3), cutie(0, 0, 0, 6, 30, 3), cutie(24, 0, 0, 30, 30, 3)), 1.5);
  assert.ok(r.ok);
  assert.equal(r.contururi.length, 2);
  aproape(r.arie, 900 - 324);
  const arii = r.contururi.map((c) => arieCuSemn(c)).sort((a, b) => a - b);
  aproape(arii[0]!, -324);
  aproape(arii[1]!, 900);
});

test('piramida: la z, pătratul de latură 10·(1 − z / 10)', () => {
  const T = plasa(trunchi(10, 0, 0, 10));
  for (const z of [0.1, 2.5, 5, 7.3]) {
    const r = sectiune(T, z);
    assert.ok(r.ok);
    assert.equal(r.contururi.length, 1);
    const l = 10 * (1 - z / 10);
    aproape(r.arie, l * l, 1e-4);
  }
});

test('vârfurile aproape identice (o cusătură, ca la un STL scris pe felii) se sudează: secțiunea se închide', () => {
  // o singură copie a unui vârf, mutată cu 1e-9 mm: triunghiurile vecine nu mai au muchia la bit
  const t = cutie(0, 0, 0, 10, 20, 5);
  let i = -1;
  for (let k = 0; k < t.length && i < 0; k += 9) {
    const tri = [0, 3, 6].map((o) => t.slice(k + o, k + o + 3));
    const j = tri.findIndex((v) => v[0] === 10 && v[1] === 20 && v[2] === 5);
    if (j >= 0 && tri.some((v) => v[2] === 0)) i = k + 3 * j; // un triunghi de pe perete, tăiat de planul z = 2,5
  }
  assert.ok(i >= 0);
  t[i] = 10 + 1e-9;
  const r = sectiune(new Float64Array(t), 2.5);
  assert.ok(r.ok, r.ok ? '' : r.motiv);
  assert.equal(r.contururi.length, 1);
  aproape(r.arie, 200);
});

test('sudura e doar a vârfurilor aproape identice: o placă de 0,1 mm rămâne placă', () => {
  const r = sectiune(plasa(cutie(0, 0, 0, 20, 20, 0.1)), 0.05);
  assert.ok(r.ok);
  aproape(r.arie, 400);
});

test('lângă vârful unei piramide, bucla de arie neglijabilă nu strică secțiunea', () => {
  for (const z of [10 - 1e-7, 10 - 1e-9]) {
    const r = sectiune(new Float64Array(trunchi(10, 0, 0, 10)), z);
    assert.ok(r.ok, r.ok ? '' : `${r.motiv} ${r.detaliu ?? ''}`);
    assert.ok(r.arie < 1e-10, `${r.arie}`);
  }
});

test('o plasă deschisă (un triunghi lipsă) se refuză', () => {
  const t = cutie(0, 0, 0, 10, 10, 5);
  const r = sectiune(new Float32Array(t.slice(0, t.length - 9)), 2);
  assert.equal(r.ok, false);
  assert.ok(!r.ok && r.motiv === 'deschisa');
});

test('treptele: o placă cu un turn deasupra dă două trepte, fiecare cu aria ei, fără consolă', () => {
  // placa 20 × 20 × 2 și turnul 10 × 10, de la 1,85 (în placă, ca la motor) până la 5; mijloacele straturilor (0,1, 0,3, …)
  // nu cad pe nicio față, ca rezultatul să nu atârne de rotunjirea Float32
  const T = plasa(cutie(0, 0, 0, 20, 20, 2), cutie(5, 5, 1.85, 15, 15, 5));
  const r = trepte(T, { strat: 0.2, toleranta: 0.2 });
  assert.ok(r.ok);
  assert.equal(r.consola, null);
  assert.equal(r.trepte.length, 2);
  aproape(r.trepte[0]!.z0, 0);
  aproape(r.trepte[0]!.z1, 2, 1e-6);
  aproape(r.trepte[0]!.arie, 400);
  aproape(r.trepte[1]!.z0, 2, 1e-6);
  aproape(r.trepte[1]!.z1, 5, 1e-6);
  aproape(r.trepte[1]!.arie, 100);
  assert.equal(r.straturi, 25);
});

test('treptele: cutia dreaptă e o singură treaptă; ultimul strat, mai subțire, se socotește pe mijlocul lui', () => {
  const r = trepte(plasa(cutie(0, 0, 0, 10, 10, 1.1)), { strat: 0.2, toleranta: 0.2 });
  assert.ok(r.ok);
  assert.equal(r.trepte.length, 1);
  assert.equal(r.straturi, 6);
  aproape(r.trepte[0]!.z1, 1.1, 1e-6);
});

test('consola: placa mare peste un picior mic iese peste el; prima consolă are înălțimea și aria ei', () => {
  // piciorul 10 × 10 de la 0 la 2, placa 20 × 20 de la 2 la 4: stratul de la 2,0–2,2 iese cu ~300 mm² (cât nu acoperă
  // piciorul lărgit cu toleranța, 10,4² cu colțurile rotunde)
  const r = trepte(plasa(cutie(5, 5, 0, 15, 15, 2), cutie(0, 0, 2, 20, 20, 4)), { strat: 0.2, toleranta: 0.2 });
  assert.ok(r.ok);
  assert.ok(r.consola);
  aproape(r.consola.z, 2.1, 1e-6);
  assert.ok(r.consola.arie > 290 && r.consola.arie < 300, `aria consolei: ${r.consola.arie}`);
  assert.equal(r.trepte.length, 2);
});

test('piramida e în trepte: fiecare strat e mai mic decât cel de dedesubt (o treaptă pe strat)', () => {
  const r = trepte(plasa(trunchi(10, 0, 0, 2)), { strat: 0.2, toleranta: 0.2 });
  assert.ok(r.ok);
  assert.equal(r.consola, null);
  assert.equal(r.trepte.length, 10);
  for (let i = 1; i < r.trepte.length; i++) assert.ok(r.trepte[i]!.arie < r.trepte[i - 1]!.arie);
});

test('toleranța: piramida întoarsă care iese cu 0,1 mm pe strat trece la 0,2; cu 0,3 mm pe strat, consolă', () => {
  // latura crește cu 2 · ieșirea pe strat (0,2 mm): de la 10 la 10 + 2 · 0,1 · 10 = 12 pe 2 mm
  const blanda = trepte(plasa(trunchi(10, 12, 0, 2)), { strat: 0.2, toleranta: 0.2 });
  assert.ok(blanda.ok);
  assert.equal(blanda.consola, null);
  const abrupta = trepte(plasa(trunchi(10, 16, 0, 2)), { strat: 0.2, toleranta: 0.2 });
  assert.ok(abrupta.ok);
  assert.ok(abrupta.consola);
  aproape(abrupta.consola.z, 0.3, 1e-6);
});

test('o consolă mică (o limbă de 2 mm care iese cu 0,3 mm peste stratul de dedesubt, la toleranța de 0,2) se vede', () => {
  // limba pornește de la 1,85, deci iese din stratul 1,8–2,0; excesul peste toleranță: 0,1 × 2 = 0,2 mm²
  const r = trepte(plasa(cutie(0, 0, 0, 10, 10, 2), cutie(4, 0, 1.85, 6, 10.3, 3)), { strat: 0.2, toleranta: 0.2 });
  assert.ok(r.ok);
  assert.ok(r.consola);
  aproape(r.consola.z, 1.9, 1e-6);
  assert.ok(r.consola.arie > 0.15 && r.consola.arie < 0.3, `aria consolei: ${r.consola.arie}`);
});

test('o puntă peste o gaură (rama cu capac) e consolă, deși conturul de afară nu iese', () => {
  const rama = [cutie(0, 0, 0, 30, 6, 3), cutie(0, 24, 0, 30, 30, 3), cutie(0, 0, 0, 6, 30, 3), cutie(24, 0, 0, 30, 30, 3)];
  const r = trepte(plasa(...rama, cutie(0, 0, 3, 30, 30, 4)), { strat: 0.2, toleranta: 0.2 });
  assert.ok(r.ok);
  assert.ok(r.consola);
  aproape(r.consola.z, 3.1, 1e-6);
});

test('un gol între două corpuri unul peste altul e consolă (corpul de sus n-are pe ce sta)', () => {
  const r = trepte(plasa(cutie(0, 0, 0, 10, 10, 1), cutie(0, 0, 2, 10, 10, 3)), { strat: 0.2, toleranta: 0.2 });
  assert.ok(r.ok);
  assert.ok(r.consola);
  aproape(r.consola.z, 2.1, 1e-6);
});
