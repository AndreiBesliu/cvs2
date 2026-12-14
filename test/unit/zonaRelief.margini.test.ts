/**
 * Zonele pe margine (recenzia lui 20.1↑f, 14.12): o linie care pornește exact pe o latură a zonei, spre −x sau oblic, și o
 * zonă cu laturile pe marginea reliefului. Înainte, punctul de pornire se judeca cu raza spre +x, iar trecerile prin laturi
 * săreau t = 0, deci pe latura dreaptă sau de sus înăuntru și afară se inversau pe toată linia.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { intervalePermise, type ZonaCam } from '../../src/cam/zonaRelief.ts';
import { finisareRelief, degrosareRelief, type ParametriFinisare, type ReliefCam } from '../../src/cam/reliefFinisare.ts';
import { judecaZona, type PunctZ, type ZonaHartie } from '../oracles/zone3d.ts';
import { grila, pasi, relief, T, Z_SIGUR } from './ajutor-relief-finisare.ts';

const inel = (pts: ReadonlyArray<readonly [number, number]>): Float64Array => Float64Array.from(pts.flat());
const dr = (x0: number, y0: number, x1: number, y1: number): Array<readonly [number, number]> => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const r9 = (a: number[][]): number[] => a.flat().map((t) => Math.round(t * 1e9) / 1e9);

test('linia care pornește pe latura dreaptă, spre −x: înăuntru e de la 0 la latura stângă, nu dincolo', () => {
  const z: ZonaCam = { inele: [inel(dr(0, 0, 10, 6))], d: 0, margine: 'centru' };
  assert.deepEqual(r9(intervalePermise(z, 1, 10, 3, -5, 3)), [0, 0.666666667]);
  // Pe latura de sus, spre −y, și invers, spre +y din latura de jos.
  assert.deepEqual(r9(intervalePermise(z, 1, 5, 6, 5, -6)), [0, 0.5]);
  assert.deepEqual(r9(intervalePermise(z, 1, 5, 0, 5, 12)), [0, 0.5]);
  // Pornește pe latura stângă, spre +x: cât zona.
  assert.deepEqual(r9(intervalePermise(z, 1, 0, 3, 20, 3)), [0, 0.5]);
});

test('linia de-a lungul unei laturi: la „centru” latura e permisă, la „înăuntru” nimic, în ambele sensuri', () => {
  const z = (m: ZonaCam['margine']): ZonaCam => ({ inele: [inel(dr(0, 0, 30, 6))], d: 0, margine: m });
  assert.deepEqual(intervalePermise(z('inauntru'), 1, 20, 0, -20, 0), []);
  assert.deepEqual(intervalePermise(z('inauntru'), 1, -20, 0, 20, 0), []);
  assert.deepEqual(r9(intervalePermise(z('centru'), 1, 20, 0, -20, 0)), [0, 0.5]);
  assert.deepEqual(r9(intervalePermise(z('centru'), 1, 40, 6, -10, 6)), [0.2, 0.8]);
});

/** Pe hârtie: distanța la marginea inelelor și apartenența par-impar (închisă: marginea e înăuntru). */
function hartie(inele: ReadonlyArray<ReadonlyArray<readonly [number, number]>>, x: number, y: number): { in: boolean; d: number } {
  let inu = false, d = Infinity;
  for (const I of inele) {
    for (let i = 0, j = I.length - 1; i < I.length; j = i++) {
      const [x1, y1] = I[j]!, [x2, y2] = I[i]!;
      const ex = x2 - x1, ey = y2 - y1, L2 = ex * ex + ey * ey;
      const u = Math.max(0, Math.min(1, ((x - x1) * ex + (y - y1) * ey) / L2));
      d = Math.min(d, Math.hypot(x - x1 - u * ex, y - y1 - u * ey));
      if ((y1 > y) !== (y2 > y) && x < x1 + ((y - y1) / (y2 - y1)) * (x2 - x1)) inu = !inu;
    }
  }
  return { in: inu || d < 1e-9, d };
}

test('la întâmplare: liniile care pornesc din vârfuri și de pe laturi, în orice direcție, dau locul de pe hârtie', () => {
  let s = 12345;
  const rnd = (): number => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
  let verificate = 0;
  for (let k = 0; k < 400; k++) {
    const g = rnd() < 0.5 ? 0 : Math.floor(rnd() * 8) * 45 * Math.PI / 180;
    const co = Math.cos(g), si = Math.sin(g), w = 4 + rnd() * 10, h = 3 + rnd() * 8;
    const rot = (p: readonly [number, number]): readonly [number, number] => [p[0] * co - p[1] * si, p[0] * si + p[1] * co];
    const inele = [dr(-w, -h, w, h).map(rot)];
    if (rnd() < 0.4) inele.push(dr(-w / 3, -h / 3, w / 3, h / 3).map(rot));
    const I = inele[0]!, v = Math.floor(rnd() * 4), f = rnd() < 0.5 ? 0 : rnd();
    const a = I[v]!, b = I[(v + 1) % 4]!;
    const ax = a[0] + f * (b[0] - a[0]), ay = a[1] + f * (b[1] - a[1]);
    const dirs = [0, 45, 90, 135, 180, 225, 270, 315, rnd() * 360];
    const dg = dirs[Math.floor(rnd() * dirs.length)]! * Math.PI / 180 + g;
    const L = 30, bx = ax + L * Math.cos(dg), by = ay + L * Math.sin(dg);
    const m = (['inauntru', 'centru', 'trece'] as const)[k % 3]!, R = 1;
    const e = m === 'inauntru' ? -R : m === 'centru' ? 0 : R;
    const iv = intervalePermise({ inele: inele.map(inel), d: 0, margine: m }, R, ax, ay, bx, by);
    for (let q = 0; q <= 300; q++) {
      const t = q / 300;
      if (iv.some(([u, w2]) => Math.abs(t - u) < 1e-6 || Math.abs(t - w2) < 1e-6)) continue;
      const p = hartie(inele, ax + t * (bx - ax), ay + t * (by - ay));
      if (Math.abs(p.d - Math.abs(e)) < 1e-6 || p.d < 1e-6) continue;
      const voie = e > 0 ? p.in || p.d <= e : e === 0 ? p.in : p.in && p.d >= -e;
      assert.equal(iv.some(([u, w2]) => u <= t && t <= w2), voie, `caz ${k}, t = ${t}, ${m}`);
      verificate++;
    }
  }
  assert.ok(verificate > 50000, `${verificate}`);
});

// ---- În program: zona cu laturile pe marginea reliefului (semisfera din zonaRelief.test.ts) ----

const SEMI = (): ReliefCam => relief(grila(40, 40, 1, (x, y) => {
  const d = Math.hypot(x - 20, y - 20);
  return d < 12 ? Math.sqrt(144 - d * d) : 0;
}), 40, 40, 1, T(10, 10), -12);

const baza = (r: ReliefCam, unghi: number, nealiniat: boolean): ParametriFinisare => ({
  reliefuri: [r], freza: { fel: 'bila', raza: 3 }, unghi, nealiniat, margine: 'perete', pasLateral: 1.5, pas: 4,
  adancime: 12, zSigur: Z_SIGUR, avans: 1000, avansPlonjare: 300,
});

test('zona pe jumătatea dreaptă, cu latura pe marginea reliefului: nicio tăiere afară, la orice unghi', () => {
  const r = SEMI(), jum = dr(30, 10, 50, 50);
  const o: ZonaHartie = { fel: 'vectori', poligoane: [jum.map(([x, y]): PunctZ => ({ x, y }))] };
  for (const m of ['inauntru', 'centru', 'trece'] as const) {
    for (const [unghi, nealiniat] of [[0, true], [30, true], [45, true], [0, false], [90, false]] as const) {
      const z: ZonaCam = { inele: [inel(jum)], d: 0, margine: m };
      for (const rez of [finisareRelief({ ...baza(r, unghi, nealiniat), zona: z }),
        degrosareRelief({ ...baza(r, unghi, nealiniat), raza: 3, adaos: 0.5, zona: z })]) {
        assert.ok(rez.ok && rez.miscari.length > 0, `${m} ${unghi}`);
        assert.deepEqual(judecaZona(pasi(rez.miscari, 0, 0), o, m, 3, 0.05).slice(0, 3), [], `${m}, ${unghi}°, ${nealiniat}`);
      }
    }
  }
});

test('zona cât relieful, la „centru”: programul de fără zonă, la orice unghi', () => {
  const r = SEMI(), tot: ZonaCam = { inele: [inel(dr(10, 10, 50, 50))], d: 0, margine: 'centru' };
  for (const [unghi, nealiniat] of [[0, true], [30, true], [45, true], [0, false], [90, false]] as const) {
    const fara = finisareRelief(baza(r, unghi, nealiniat)), cu = finisareRelief({ ...baza(r, unghi, nealiniat), zona: tot });
    assert.ok(fara.ok && cu.ok);
    const taieri = (m: typeof fara.miscari): number => m.filter((x) => x.tip === 'taiere' || x.tip === 'arc').length;
    assert.equal(taieri(cu.miscari), taieri(fara.miscari), `${unghi}°, ${nealiniat}`);
  }
});

test('linia de-a lungul unei laturi rotite (vârfurile la un ulp de dreaptă): latura e margine, în ambele sensuri', () => {
  for (const g of [17, 30, 45, 61, 133]) {
    const u = (g * Math.PI) / 180, co = Math.cos(u), si = Math.sin(u);
    const P = (x: number, y: number): readonly [number, number] => [3 + x * co - y * si, -2 + x * si + y * co];
    const I = inel([P(0, 0), P(10, 0), P(10, 6), P(0, 6)]);
    const [ax, ay] = P(-5, 0), [bx, by] = P(15, 0);
    const c = intervalePermise({ inele: [I], d: 0, margine: 'centru' }, 1, ax, ay, bx, by);
    assert.equal(c.length, 1, `${g}°: ${JSON.stringify(c)}`);
    assert.ok(Math.abs(c[0]![0] - 0.25) < 1e-6 && Math.abs(c[0]![1] - 0.75) < 1e-6, `${g}°: ${JSON.stringify(c)}`);
    const r = intervalePermise({ inele: [I], d: 0, margine: 'centru' }, 1, bx, by, ax, ay);
    assert.ok(r.length === 1 && Math.abs(r[0]![0] - 0.25) < 1e-6 && Math.abs(r[0]![1] - 0.75) < 1e-6, `${g}° invers: ${JSON.stringify(r)}`);
    assert.deepEqual(intervalePermise({ inele: [I], d: 0, margine: 'inauntru' }, 1, ax, ay, bx, by), [], `${g}°`);
  }
});
