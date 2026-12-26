/**
 * Trecerile buzunarului au același drum în plan (felia 3.Bt-9, ADR 0153 §4). Recenzia lui 3.Bt-8 (Opus) a arătat, prin exportul
 * adevărat, o tăiere de două ori mai adâncă decât pasul: rampa și zigzagul se lungeau cu coborârea trecerii, deci punctul în care
 * rămânea freza diferea de la o trecere la alta, iar o legătură printr-un culoar pe care nu-l acoperă niciun inel (canalul lat
 * exact cât freza, legat la R − δ) se făcea doar pe unele treceri: pe a doua, canalul, lăsat la −3, se tăia până la −9.
 *
 * Acum lungimea coborârii se socotește din cea mai mare coborâre dintre treceri (și din adâncimea de pornire), deci fiecare
 * trecere are, mutare cu mutare, același drum în plan: doar Z-ul diferă. De aici invarianta: o mutare a trecerii k trece pe unde a
 * trecut aceeași mutare a trecerii k − 1, care a lăsat acolo cel mult −d_{k−1}, deci scoate cel mult d_k − d_{k−1}. Probele, pe
 * trecerile inegale (pe care `adancimiTreceri` nu le dă, dar `traseuBuzunar` le primește) și pe adâncimea de pornire (deschiderea
 * de sub umăr a incrustației în trepte pornește de la d).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ineleBuzunar, ordineInele, traseuBuzunar } from '../../src/cam/buzunar.ts';
import type { Miscare } from '../../src/ir/ir.ts';
import { contur, roteste, type Liber, type Varfuri } from './ajutor-buzunar-legare.ts';

const L: Liber = { tip: 'L' };
/** Camera [20; 60] × [0; 40], canalul de w × 10 mm spre stânga, la y = yd, și lobul rotund de rază rl (recenzia lui 3.Bt-8). */
function lob(w: number, yd: number, rl = 4): Varfuri {
  const al = Math.atan2(w / 2, Math.sqrt(rl ** 2 - (w / 2) ** 2)), A: Liber = { tip: 'A', bulge: Math.tan((2 * Math.PI - 2 * al) / 4) };
  return [[20, 0, L], [60, 0, L], [60, 40, L], [20, 40, L], [20, yd + w / 2, L], [10, yd + w / 2, A], [10, yd - w / 2, L], [20, yd - w / 2, L]];
}
const DREPTUNGHI: Varfuri = [[0, 0, L], [40, 0, L], [40, 30, L], [0, 30, L]];

const COBORARI: readonly Liber[] = [
  { fel: 'plonjare' }, { fel: 'rampa', unghi: 3 }, { fel: 'rampa', unghi: 10 }, { fel: 'zigzag', unghi: 10, lungime: 1 },
  { fel: 'zigzag', unghi: 3, lungime: 20 }, { fel: 'elice', unghi: 3, raza: 0.5 },
];
/** Trecerile și adâncimea de la care pornesc (lipsă: fața). */
const SETURI: ReadonlyArray<{ readonly adancimi: readonly number[]; readonly start?: number }> = [
  { adancimi: [6, 9] }, { adancimi: [5, 6] }, { adancimi: [2, 6, 9] }, { adancimi: [3, 6, 8] }, { adancimi: [6, 9], start: 3 },
];

/** Mutarea fără Z: drumul ei în plan, cu felul și avansul. */
const inPlan = (m: Miscare): string => {
  if (m.tip === 'rapida' || m.tip === 'taiere' || m.tip === 'arc') {
    const { Z: _z, ...xy } = m.la;
    return JSON.stringify({ ...m, la: xy });
  }
  return JSON.stringify(m);
};

/**
 * Cea mai abruptă mutare care coboară cu drum în plan (Δz / lungimea în plan), cu poziția de dinainte urmărită; verticalele
 * (coborârea la fundul trecerii de dinainte, coborârea în Q) le numără `verticale`.
 */
function pantaMaxima(miscari: readonly Miscare[], start: { x: number; y: number; z: number }): number {
  let p = { ...start }, max = 0;
  for (const m of miscari) {
    if (m.tip !== 'rapida' && m.tip !== 'taiere' && m.tip !== 'arc') continue;
    const q = { x: m.la.X ?? p.x, y: m.la.Y ?? p.y, z: m.la.Z ?? p.z };
    if (m.tip !== 'rapida' && q.z < p.z - 1e-12) {
      let l = Math.hypot(q.x - p.x, q.y - p.y);
      if (m.tip === 'arc') {
        const r = Math.hypot(p.x - m.centru.x, p.y - m.centru.y);
        let u = Math.atan2(q.y - m.centru.y, q.x - m.centru.x) - Math.atan2(p.y - m.centru.y, p.x - m.centru.x);
        if (m.sens === 'trigonometric') { while (u <= 1e-12) u += 2 * Math.PI; } else { while (u >= -1e-12) u -= 2 * Math.PI; }
        l = Math.abs(u) * r;
      }
      if (l >= 1e-12) max = Math.max(max, (p.z - q.z) / l);
    }
    p = q;
  }
  return max;
}

test('trecerile inegale au același drum în plan, mutare cu mutare, cu orice coborâre (canalul cât freza spre lob, dreptunghiul)', () => {
  const forme: Array<{ readonly nume: string; readonly v: Varfuri }> = [{ nume: 'dreptunghi', v: DREPTUNGHI }];
  for (const yd of [10, 20]) for (const k of [0, 3, 5]) forme.push({ nume: `lob yd ${yd} k ${k}`, v: roteste(lob(6, yd), k) });
  let programe = 0, cuCanal = 0;
  for (const { nume, v } of forme) {
    const c = contur(v);
    const ib = ineleBuzunar(c, 3, 2.4, []);
    assert.ok(ib.ok, `${nume}: ${ib.ok ? '' : ib.motiv}`);
    const ord = ordineInele(ib.radacini);
    for (const cob of COBORARI) for (const { adancimi, start } of SETURI) for (const sens of ['urcare', 'opozitie'] as const) {
      const t = traseuBuzunar(c, ord, {
        zSigur: 5, avans: 1000, avansPlonjare: 300, sens, raza: 3, adancimi, coborare: cob as never, ...(start === undefined ? {} : { adancimeStart: start }),
      });
      const unde = `${nume}, ${JSON.stringify(cob)}, ${adancimi.join('/')}${start === undefined ? '' : ` de la ${start}`}, ${sens}`;
      assert.ok(t.ok, `${unde}: ${t.ok ? '' : t.motiv}`);
      programe++;
      const n = adancimi.length, M = t.miscari.length;
      assert.equal(M % n, 0, `${unde}: ${M} mutări, nu câte ${M / n} pe fiecare din cele ${n} treceri`);
      const pe = M / n;
      const prima = t.miscari.slice(0, pe).map(inPlan);
      for (let k = 1; k < n; k++) {
        const alta: readonly string[] = t.miscari.slice(k * pe, (k + 1) * pe).map(inPlan);
        const i: number = alta.findIndex((x: string, j: number) => x !== prima[j]);
        assert.equal(i, -1, `${unde}: trecerea ${k + 1} se abate de la prima la mutarea ${i}: ${alta[i]} față de ${prima[i]}`);
      }
      // Panta: din cea mai mare coborâre, deci pe fiecare trecere cel mult unghiul (plonjarea și coborârea în Q, verticale, n-au).
      if (cob['fel'] === 'rampa' || cob['fel'] === 'zigzag' || cob['fel'] === 'elice') {
        const tan = Math.tan(((cob['unghi'] as number) * Math.PI) / 180);
        const verticale = t.miscari.filter((m) => m.tip === 'taiere' && m.la.X === undefined && m.la.Y === undefined && m.la.Z !== undefined).length;
        assert.ok(verticale >= n, `${unde}: coborârile la fundul trecerii de dinainte, verticale (${verticale})`);
        const panta = pantaMaxima(t.miscari, { x: 0, y: 0, z: 5 });
        assert.ok(panta > 0 && panta <= tan + 1e-9, `${unde}: panta ${panta}, cel mult tan ${String(cob['unghi'])}° = ${tan}`);
      }
      if (nume.startsWith('lob') && t.miscari.some((m) => m.tip !== 'rapida' && 'la' in m && (m.la.X ?? 99) < 15)) cuCanal++;
    }
  }
  assert.ok(programe >= 400, `programele: ${programe}`);
  assert.ok(cuCanal > 0, `măcar un program trece prin canal la adâncime (${cuCanal})`);
});

test('adâncimea de pornire: prima trecere coboară întâi până la ea, apoi taie cel mult până la prima adâncime; în afara [0, d₁), refuzul', () => {
  const c = contur(DREPTUNGHI);
  const ib = ineleBuzunar(c, 3, 2.4, []);
  assert.ok(ib.ok);
  const ord = ordineInele(ib.radacini);
  for (const cob of COBORARI.filter((x) => x['fel'] !== 'plonjare')) {
    const t = traseuBuzunar(c, ord, { zSigur: 5, avans: 1000, avansPlonjare: 300, sens: 'urcare', raza: 3, adancimi: [6, 9], adancimeStart: 3, coborare: cob as never });
    assert.ok(t.ok, `${JSON.stringify(cob)}: ${t.ok ? '' : t.motiv}`);
    const vert = t.miscari.find((m) => m.tip === 'taiere' && m.la.X === undefined && m.la.Y === undefined && m.la.Z !== undefined);
    assert.ok(vert && vert.tip === 'taiere', `${JSON.stringify(cob)}: coborârea verticală dinaintea rampei`);
    assert.equal(vert.la.Z, -3, `${JSON.stringify(cob)}: până la −3 (fundul de deasupra), cu avansul de plonjare`);
    assert.equal(vert.avans, 300);
  }
  // Plonjarea coboară direct la adâncimea trecerii, ca înainte.
  const pl = traseuBuzunar(c, ord, { zSigur: 5, avans: 1000, avansPlonjare: 300, sens: 'urcare', raza: 3, adancimi: [6, 9], adancimeStart: 3 });
  assert.ok(pl.ok);
  const v = pl.miscari.find((m) => m.tip === 'taiere' && m.la.X === undefined && m.la.Z !== undefined);
  assert.ok(v && v.tip === 'taiere' && v.la.Z === -6);
  for (const [start, adancimi] of [[6, [6, 9]], [7, [6, 9]], [-1, [6, 9]], [Number.NaN, [6, 9]]] as const) {
    const r = traseuBuzunar(c, ord, { zSigur: 5, avans: 1000, avansPlonjare: 300, sens: 'urcare', raza: 3, adancimi, adancimeStart: start, coborare: { fel: 'rampa', unghi: 3 } });
    assert.ok(!r.ok, `pornirea de la ${start}: refuzată`);
    assert.match(r.motiv, /adâncimea de pornire/);
  }
});

test('cu adâncimea de pornire, coborârea primei treceri are lungimea pentru d₁ − start (rampa și elicea: (6 − 3) / tan θ), nu pentru d₁', () => {
  const c = contur(DREPTUNGHI);
  const ib = ineleBuzunar(c, 3, 2.4, []);
  assert.ok(ib.ok);
  const ord = ordineInele(ib.radacini);
  for (const cob of [{ fel: 'rampa', unghi: 3 }, { fel: 'rampa', unghi: 10 }, { fel: 'elice', unghi: 3, raza: 0.5 }, { fel: 'elice', unghi: 10, raza: 0.5 }]) {
    const t = traseuBuzunar(c, ord, { zSigur: 5, avans: 1000, avansPlonjare: 300, sens: 'urcare', raza: 3, adancimi: [6, 9], adancimeStart: 3, coborare: cob as never });
    assert.ok(t.ok, `${JSON.stringify(cob)}: ${t.ok ? '' : t.motiv}`);
    // Drumul în plan de la coborârea verticală la −3 până la prima mutare care ajunge la −6.
    let p = { x: Number.NaN, y: Number.NaN, z: 5 }, dupa = false, lungime = 0;
    for (const m of t.miscari) {
      if (m.tip !== 'rapida' && m.tip !== 'taiere' && m.tip !== 'arc') continue;
      const q = { x: m.la.X ?? p.x, y: m.la.Y ?? p.y, z: m.la.Z ?? p.z };
      if (dupa) {
        let l = Math.hypot(q.x - p.x, q.y - p.y);
        if (m.tip === 'arc') {
          const r = Math.hypot(p.x - m.centru.x, p.y - m.centru.y);
          let u = Math.atan2(q.y - m.centru.y, q.x - m.centru.x) - Math.atan2(p.y - m.centru.y, p.x - m.centru.x);
          if (m.sens === 'trigonometric') { while (u <= 1e-12) u += 2 * Math.PI; } else { while (u >= -1e-12) u -= 2 * Math.PI; }
          l = Math.abs(u) * r;
        }
        lungime += l;
        if (q.z <= -6 + 1e-9) break;
      } else if (m.tip === 'taiere' && m.la.X === undefined && m.la.Y === undefined && m.la.Z === -3) dupa = true;
      p = q;
    }
    const asteptat = 3 / Math.tan((cob.unghi * Math.PI) / 180);
    assert.ok(dupa, `${JSON.stringify(cob)}: coborârea verticală la −3`);
    assert.ok(Math.abs(lungime - asteptat) <= 1e-6, `${JSON.stringify(cob)}: drumul coborârii ${lungime} mm, pe hârtie 3 / tan ${cob.unghi}° = ${asteptat}`);
  }
});
