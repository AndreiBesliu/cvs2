/**
 * Felia 10.9↑g-15 (ADR 0032 §5 a; recenziile duble ale lui 10.9↑g-14): o vecină cu două bucle, o piesă în C tăiată pe
 * exterior, cu gura mai îngustă decât freza, iar degajarea lui A **în afara** C-ului, lângă bucla de afară. Bucla din buzunar
 * iese bucla 0 a tăieturii, iar cu ρ√2 mare față de perete cutia ei intră sub pragul cel mai mare, deci partea ei se socotește
 * întâi. O regulă care ar lua pentru bucla de afară partea (sau cutia) altei bucle scăpa de probele lui g-14: luată de la
 * bucla din buzunar, partea de afară iese „păstrată”, deci fără ρ√2, și degajarea taie în arcul intrării (măsurat de
 * recenzenți: până la −4,3 mm).
 *
 * Pe fiecare C, pragul aplicației (prin înjumătățire, în distanța d de la E, capătul drumului, la bucla de afară) e cel de pe
 * hârtie, p + ρ√2, la 0,003 mm; sub el degajarea e omisă (și la d-urile măsurate de recenzenți), deasupra lui rămâne, iar
 * materialul măsurat pe programul exportat, între drumul ei și tot ce taie vecina, e ≥ 1 mm.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FARA, material, pastrata, type P, type Profil } from './ajutor-degajari-parte.ts';

const MARJA = 1;
const P0 = (dA: number, dV: number): number => (dA + dV) / 2 + 1;
const K = 1.5 / Math.SQRT2;

function prag(lo: number, hi: number, ramane: (x: number) => boolean): number {
  assert.ok(!ramane(lo) && ramane(hi), `pragul în [${lo}; ${hi}]`);
  while (hi - lo > 0.0005) {
    const m = (lo + hi) / 2;
    if (ramane(m)) hi = m; else lo = m;
  }
  return hi;
}

type Caz = {
  readonly nume: string; readonly cale: readonly P[]; readonly dV: number; readonly rho: number;
  /** x-ul buclei de afară pe latura din dreapta (peretele + R_V). */
  readonly bucla: number; readonly yt: readonly number[]; readonly omise: readonly number[];
};

// Cazul recenziei implicite: C subțire (peretele 3, gura 2), Ø3, ρ = 5.
const SUBTIRE: readonly P[] = [[50, 70], [50, 50], [90, 50], [90, 90], [71, 90], [71, 87], [87, 87], [87, 53], [53, 53], [53, 87], [69, 87], [69, 90], [50, 90]];
// Cazul recenziei opus: C 100 × 100, peretele 3, gura 4 sus (98…102), Ø6, ρ = 8 și 10.
const LAT: readonly P[] = [[50, 50], [150, 50], [150, 150], [102, 150], [102, 147], [147, 147], [147, 53], [53, 53], [53, 147], [98, 147], [98, 150], [50, 150]];

const CAZURI: readonly Caz[] = [
  { nume: 'C subțire, Ø3, ρ 5', cale: SUBTIRE, dV: 3, rho: 5, bucla: 91.5, yt: [72, 76], omise: [4.2, 4.6, 5] },
  { nume: 'C lat, Ø6, ρ 8', cale: LAT, dV: 6, rho: 8, bucla: 153, yt: [110], omise: [5.8, 6, 6.5, 7.5] },
  { nume: 'C lat, Ø6, ρ 10', cale: LAT, dV: 6, rho: 10, bucla: 153, yt: [110, 100], omise: [6, 8, 10] },
];

for (const c of CAZURI) {
  test(`felia 10.9↑g-15: degajarea în afara C-ului, lângă bucla de afară (${c.nume}): pragul p + ρ√2, omisă sub el, ≥ 1 mm peste`, { timeout: 300_000 }, async () => {
    for (const yt of c.yt) {
      // A: gaura 10 × 10, pe interior, Ø3, la dreapta C-ului; V, colțul stânga-sus; E = V + (R/√2; −R/√2), deci d = V.x + K − bucla.
      const vx = (d: number): number => c.bucla + d - K;
      const V = (d: number): P => [vx(d), yt];
      const prof = (d: number): Profil[] => [
        { forma: { drept: [vx(d), yt - 10, 10, 10] }, latura: 'interior', D: 3, A: true },
        { forma: { cale: c.cale }, latura: 'exterior', D: c.dV, rho: c.rho },
      ];
      const hartie = P0(3, c.dV) + c.rho * Math.SQRT2;
      const d = prag(0.5, 25, (x) => pastrata(prof(x), FARA, V(x)));
      assert.ok(Math.abs(d - hartie) <= 0.003, `${c.nume}, yt ${yt}: pragul ${d.toFixed(4)}, pe hârtie ${hartie.toFixed(4)}`);
      for (const x of c.omise) assert.equal(pastrata(prof(x), FARA, V(x)), false, `${c.nume}, yt ${yt}, d ${x}: omisă`);
      for (const h of [0.002, 0.05, 0.5]) {
        const m = await material(prof(d + h), FARA, V(d + h));
        assert.ok(m !== null && m >= MARJA, `${c.nume}, yt ${yt}, +${h}: ${m} mm`);
      }
    }
  });
}

test('felia 10.9↑g-15: aceeași vecină, cu A în buzunar (C lat, Ø6, ρ 8 și 10): pragul p + ρ√2 față de bucla din buzunar, ≥ 1 mm peste', { timeout: 300_000 }, async () => {
  for (const rho of [8, 10]) {
    // A: gaura 10 × 10 în buzunar, la stânga peretelui din dreapta; V, colțul dreapta-sus; E = V − (K; K); bucla din buzunar e la 144.
    const vx = (d: number): number => 144 + K - d;
    const V = (d: number): P => [vx(d), 110];
    const prof = (d: number): Profil[] => [
      { forma: { drept: [vx(d) - 10, 100, 10, 10] }, latura: 'interior', D: 3, A: true },
      { forma: { cale: LAT }, latura: 'exterior', D: 6, rho },
    ];
    const hartie = P0(3, 6) + rho * Math.SQRT2;
    const d = prag(0.5, 25, (x) => pastrata(prof(x), FARA, V(x)));
    assert.ok(Math.abs(d - hartie) <= 0.003, `ρ ${rho}: pragul ${d.toFixed(4)}, pe hârtie ${hartie.toFixed(4)}`);
    for (const h of [0.002, 0.05, 0.5]) {
      const m = await material(prof(d + h), FARA, V(d + h));
      assert.ok(m !== null && m >= MARJA, `ρ ${rho}, +${h}: ${m} mm`);
    }
  }
});
