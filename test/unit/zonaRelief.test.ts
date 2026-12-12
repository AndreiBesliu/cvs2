/**
 * Zonele finisării și degroșării (ADR 0350 §6, felia 20.1↑f-2): lucrarea (`src/cam/zonaRelief.ts`, legată în
 * `src/cam/reliefFinisare.ts`), pe hârtie și judecată de oracolul zonelor (`test/oracles/zone3d.ts`, fără cod din `src/`).
 * - Intervalele unei capsule, ale unui dreptunghi (cele trei reguli), ale unei zone cu gaură, ale conturului lărgit.
 * - Bucățile unei linii, cu un punct afară între două dinăuntru.
 * - Inelele celulelor pline: aria și apartenența, față de celule.
 * - Finisarea și degroșarea cu zone (dreptunghi rotit, vectori cu gaură, conturul): nicio tăiere afară, nicio legătură peste
 *   gaură, iar înăuntru taie cât fără zonă (acoperirea, pe simulatorul de material al oracolului reliefului).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bucatiPeZona, inelePeCelule, intervalCapsula, intervalePermise, segmentPermis, type ZonaCam } from '../../src/cam/zonaRelief.ts';
import { degrosareRelief, finisareRelief, type ParametriFinisare, type ReliefCam } from '../../src/cam/reliefFinisare.ts';
import { acoperireZona, judecaZona, type MargineZonaO, type PunctZ, type ZonaHartie } from '../oracles/zone3d.ts';
import { materialSecventaO } from '../oracles/relief3d.ts';
import { grila, pasi, relief, rot, T, Z_SIGUR } from './ajutor-relief-finisare.ts';

const aproape = (a: number, b: number, e = 1e-9): void => assert.ok(Math.abs(a - b) <= e, `${a} față de ${b}`);
const inel = (pts: ReadonlyArray<readonly [number, number]>): Float64Array => Float64Array.from(pts.flat());
const dr = (x0: number, y0: number, x1: number, y1: number): Float64Array => inel([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);

test('capsula: dreapta y = 0 față de segmentul (0, 1)–(0, 5), r = 2, taie doar discul de jos: x ∈ [−√3, √3]', () => {
  const c = intervalCapsula(-10, 0, 10, 0, 0, 1, 0, 5, 2)!;
  aproape(c[0], (-Math.sqrt(3) + 10) / 20); aproape(c[1], (Math.sqrt(3) + 10) / 20);
  // Paralelă cu muchia, la 1,5: tot dreptunghiul, plus discurile (y = 1,5 → x de la −5 − √1,75 la 5 + √1,75).
  const p = intervalCapsula(-10, 1.5, 10, 1.5, -5, 0, 5, 0, 2)!;
  aproape(p[0], (-5 - Math.sqrt(4 - 2.25) + 10) / 20); aproape(p[1], (5 + Math.sqrt(4 - 2.25) + 10) / 20);
  assert.equal(intervalCapsula(-10, 3, 10, 3, -5, 0, 5, 0, 2), null);
});

test('dreptunghiul 10 × 6, linia y = 3 de la −5 la 15: centrul, înăuntru și trece, pe hârtie', () => {
  const z = (m: ZonaCam['margine']): ZonaCam => ({ inele: [dr(0, 0, 10, 6)], d: 0, margine: m });
  const iv = (m: ZonaCam['margine']): number[] => intervalePermise(z(m), 1, -5, 3, 15, 3).flat();
  assert.deepEqual(iv('centru').map((t) => Math.round(t * 1e9) / 1e9), [0.25, 0.75]);
  assert.deepEqual(iv('inauntru').map((t) => Math.round(t * 1e9) / 1e9), [0.3, 0.7]);
  assert.deepEqual(iv('trece').map((t) => Math.round(t * 1e9) / 1e9), [0.2, 0.8]);
  // Aproape de latura de sus (y = 5,5), la „înăuntru” nimic: discul iese.
  assert.deepEqual(intervalePermise(z('inauntru'), 1, -5, 5.5, 15, 5.5), []);
  // Exact pe latura de jos (y = 0): la „centru”, marginea e permisă (distanța 0), deci x ∈ [0, 10].
  assert.deepEqual(intervalePermise(z('centru'), 1, -5, 0, 15, 0).flat().map((t) => Math.round(t * 1e9) / 1e9), [0.25, 0.75]);
  // Prin colț (diagonala): par-impar numără vârful o dată.
  assert.deepEqual(intervalePermise(z('centru'), 1, -5, -5, 15, 15).flat().map((t) => Math.round(t * 1e9) / 1e9), [0.25, 0.55]);
});

test('vectori par-impar: gaura sare, iar insula din gaură taie din nou', () => {
  const z: ZonaCam = { inele: [dr(0, 0, 10, 10), dr(3, 3, 7, 7), dr(4, 4, 6, 6)], d: 0, margine: 'centru' };
  const iv = intervalePermise(z, 1, -10, 5, 20, 5).flat().map((t) => Math.round(t * 30 * 1e6) / 1e6 - 10);
  assert.deepEqual(iv, [0, 3, 4, 6, 7, 10]);
  assert.equal(segmentPermis(z, 1, 1, 5, 2.9, 5), true);
  assert.equal(segmentPermis(z, 1, 1, 5, 3.1, 5), false);
});

test('conturul lărgit: celulele (0..4 × 0..2) cu d = 0,5, linia y = 2,25 la „centru”: x de la −0,5 + … la 4,5 − …', () => {
  const inele = inelePeCelule((i, j) => j < 1 && i < 2, 2, 1, 2);
  const z: ZonaCam = { inele, d: 0.5, margine: 'centru' };
  // y = 2,25: la 0,25 deasupra laturii de sus; colțurile (0, 2) și (4, 2) dau discurile: x = ±√(0,25 − 0,0625).
  const iv = intervalePermise(z, 1, -5, 2.25, 10, 2.25).flat().map((t) => t * 15 - 5);
  aproape(iv[0]!, -Math.sqrt(0.25 - 0.0625)); aproape(iv[1]!, 4 + Math.sqrt(0.25 - 0.0625));
});

test('bucățile unei linii: un punct afară rupe linia; două puncte dinăuntru, dar cu gaura între ele, nu stau legate', () => {
  const z: ZonaCam = { inele: [dr(0, 0, 10, 10), dr(4, 4, 6, 6)], d: 0, margine: 'centru' };
  const x = [1, 2, 3, 5, 7, 8, 9], y = x.map(() => 5);
  assert.deepEqual(bucatiPeZona(z, 1, x, y), [[0, 2], [4, 6]]);
  const x2 = [1, 3.5, 6.5, 9];
  assert.deepEqual(bucatiPeZona(z, 1, x2, x2.map(() => 5)), [[0, 1], [2, 3]]);
});

test('inelele celulelor pline: aria și apartenența, pe un L și pe o tablă de șah', () => {
  const area = (I: Float64Array): number => { let s = 0; const n = I.length / 2; for (let i = 0; i < n; i++) { const j = (i + 1) % n; s += I[2 * i]! * I[2 * j + 1]! - I[2 * j]! * I[2 * i + 1]!; } return s / 2; };
  for (const [plin, nx, ny, celule] of [
    [(i: number, j: number) => i === 0 || j === 0, 3, 3, 5],
    [(i: number, j: number) => (i + j) % 2 === 0, 4, 4, 8],
    [(i: number, j: number) => !(i === 1 && j === 1), 3, 3, 8],
  ] as const) {
    const inele = inelePeCelule(plin, nx, ny, 1.5);
    aproape(Math.abs(inele.reduce((s, I) => s + area(I), 0)), celule * 2.25, 1e-9);
    const z: ZonaCam = { inele, d: 0, margine: 'centru' };
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) {
        const y = (j + 0.37) * 1.5, iv = intervalePermise(z, 1, -1, y, nx * 1.5 + 1, y);
        const t = ((i + 0.61) * 1.5 + 1) / (nx * 1.5 + 2);
        assert.equal(iv.some(([u, v]) => u <= t && t <= v), plin(i, j), `celula ${i}, ${j}`);
      }
    }
  }
});

// ---- Finisarea și degroșarea cu zone, judecate de oracol ----

/** Semisfera R = 12 pe un relief 40 × 40 mm, celula 1, coborâtă cu 12 (vârful la fața plăcii). */
const SEMI = (m = T(10, 10)): ReliefCam => relief(grila(40, 40, 1, (x, y) => {
  const d = Math.hypot(x - 20, y - 20);
  return d < 12 ? Math.sqrt(144 - d * d) : 0;
}), 40, 40, 1, m, -12);

const baza = (r: ReliefCam): ParametriFinisare => ({
  reliefuri: [r], freza: { fel: 'bila', raza: 3 }, unghi: 0, nealiniat: false, margine: 'perete', pasLateral: 1.5, pas: 4,
  adancime: 12, zSigur: Z_SIGUR, avans: 1000, avansPlonjare: 300,
});

/** Zona pe hârtie (oracolul) și cea a lucrării, din aceleași inele. */
function zone(inele: ReadonlyArray<ReadonlyArray<readonly [number, number]>>, m: MargineZonaO, d = 0): { cam: ZonaCam; o: ZonaHartie } {
  return {
    cam: { inele: inele.map(inel), d, margine: m },
    o: { fel: 'vectori', poligoane: inele.map((I) => I.map(([x, y]): PunctZ => ({ x, y }))) },
  };
}

function rotit(cx: number, cy: number, w: number, h: number, grade: number): Array<readonly [number, number]> {
  const t = (grade * Math.PI) / 180, co = Math.cos(t), si = Math.sin(t);
  return [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(([x, y]) => [cx + x! * co - y! * si, cy + x! * si + y! * co] as const);
}

test('finisarea cu zone: nicio tăiere în afara locului permis, la cele trei reguli; zona goală nu taie nimic', () => {
  const r = SEMI();
  const cazuri: Array<{ nume: string; z: { cam: ZonaCam; o: ZonaHartie } }> = [];
  for (const m of ['inauntru', 'centru', 'trece'] as const) {
    cazuri.push({ nume: `dreptunghi rotit, ${m}`, z: zone([rotit(30, 30, 22, 14, 30)], m) });
    cazuri.push({ nume: `cu gaură, ${m}`, z: zone([rotit(30, 30, 30, 30, 0), rotit(30, 30, 8, 8, 0)], m) });
  }
  for (const c of cazuri) {
    const rez = finisareRelief({ ...baza(r), zona: c.z.cam });
    assert.ok(rez.ok, c.nume);
    assert.ok(rez.miscari.length > 0, c.nume);
    const p = judecaZona(pasi(rez.miscari, 0, 0), c.z.o, c.z.cam.margine, 3, 0.05);
    assert.deepEqual(p.slice(0, 3), [], c.nume);
  }
  // Martorul: aceeași finisare fără zonă iese afară (oracolul o prinde).
  const fara = finisareRelief(baza(r));
  assert.ok(fara.ok);
  assert.ok(judecaZona(pasi(fara.miscari, 0, 0), cazuri[0]!.z.o, 'inauntru', 3).length > 0);
  // O zonă departe de model: nimic de tăiat, cu avertismentul.
  const goala = finisareRelief({ ...baza(r), zona: zone([rotit(200, 200, 10, 10, 0)], 'centru').cam });
  assert.ok(goala.ok);
  assert.equal(goala.miscari.length, 0);
  assert.ok(goala.avertismente.some((a) => a.includes('zona nu cuprinde')));
});

test('finisarea și degroșarea cu zonă: înăuntru taie cât fără zonă (acoperirea, pe simulatorul de material)', () => {
  const r = SEMI(rot(20, 12, 8));
  const z = zone([rotit(30, 30, 40, 34, 15), rotit(30, 30, 4, 4, 15)], 'inauntru');
  const zonaSim = { x0: 0, y0: 0, x1: 64, y1: 64 }, p = 0.5;
  for (const [nume, cu, fara, f] of [
    ['finisarea', finisareRelief({ ...baza(r), zona: z.cam }), finisareRelief(baza(r)), { fel: 'bila', R: 3 }],
    ['degroșarea', degrosareRelief({ ...baza(r), raza: 3, adaos: 0.5, zona: z.cam }), degrosareRelief({ ...baza(r), raza: 3, adaos: 0.5 }), { fel: 'plata', R: 3 }],
  ] as const) {
    assert.ok(cu.ok && fara.ok, nume);
    assert.deepEqual(judecaZona(pasi(cu.miscari, 0, 0), z.o, 'inauntru', 3).slice(0, 3), [], nume);
    const a = materialSecventaO([{ pasi: pasi(cu.miscari, 0, 0), f }], zonaSim, p).lemn;
    const b = materialSecventaO([{ pasi: pasi(fara.miscari, 0, 0), f }], zonaSim, p).lemn;
    const lz = (l: typeof a) => ({ x0: l.zona.x0, y0: l.zona.y0, p: l.pasGrila, nx: l.nx, ny: l.ny, H: l.H });
    const ac = acoperireZona(lz(a), lz(b), z.o, 'inauntru', 3, 1);
    assert.ok(ac.coloane > 100, `${nume}: ${ac.coloane} coloane`);
    // Toleranța e săgeata eșantionului simulatorului (pasul p / 2 = 0,25 mm pe segment): R − √(R² − 0,125²) ≈ 0,0026 mm. Capetele
    // bucăților cu zonă sunt altele, deci eșantioanele pe segmente cad altundeva; un lemn netăiat ar rămâne cu milimetri.
    const sageata = 3 - Math.sqrt(9 - 0.125 ** 2);
    assert.ok(ac.maxPlus <= sageata, `${nume}: ${ac.maxPlus} mm în plus la ${JSON.stringify(ac.unde)}`);
  }
});

test('conturul modelului: zona din celulele cu relief, lărgită, la „trece”', () => {
  const r = SEMI();
  // Celulele cu valoare sub fața plăcii minus 0,5 (semisfera), în lume (relieful e doar mutat).
  const plin = (i: number, j: number): boolean => r.z[j * r.nx + i]! > -11.5;
  const inele = inelePeCelule(plin, r.nx, r.ny, r.celula).map((I) => I.map((v, k) => v + (k % 2 === 0 ? r.m.e : r.m.f)));
  const celule: PunctZ[] = [];
  for (let j = 0; j < r.ny; j++) for (let i = 0; i < r.nx; i++) if (plin(i, j)) celule.push({ x: (i + 0.5) + r.m.e, y: (j + 0.5) + r.m.f });
  for (const m of ['inauntru', 'centru', 'trece'] as const) {
    const cam: ZonaCam = { inele, d: 1, margine: m };
    const rez = finisareRelief({ ...baza(r), zona: cam });
    assert.ok(rez.ok && rez.miscari.length > 0, m);
    const o: ZonaHartie = { fel: 'contur', celule, c: 1, unghi: 0, d: 1 };
    assert.deepEqual(judecaZona(pasi(rez.miscari, 0, 0), o, m, 3, 0.1).slice(0, 3), [], m);
  }
});
