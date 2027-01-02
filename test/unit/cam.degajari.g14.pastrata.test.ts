/**
 * Felia 10.9↑g-14 (ADR 0032 §5 a; recenziile duble ale lui 10.9↑g-13): pragul de partea PĂSTRATĂ a buclei unei vecine cu
 * intrări e chiar (D_A + D_V) / 2 + 1, fără ρ√2. Pe g-13 nu-l fixa nimic: placa 2 lasă cel puțin 2,6 mm, deci un prag coborât
 * (cu 0,5 mm, de pildă) trecea. Aici, A (gaura 30 × 30 cu dog-bone) stă înăuntrul piesei 140 × 140 tăiate pe exterior, cu
 * intrări, la g mm de latura ei de jos; foaia se rotește și se oglindește. Pragul aplicației în g (căutat prin înjumătățire)
 * e cel de pe hârtie la 0,003 mm, oracolul condițiilor dă același verdict de ambele părți, iar imediat deasupra materialul
 * măsurat pe programul exportat e ≥ 1 mm.
 *
 * Și limita ε (ADR 0032, „Limite”): intrarea vecinei e verificată la R − `EPS_REGIUNE`, deci poate trece peste propria buclă cu
 * până la 0,005 mm; o gaură-cerc Ø6 de rază 7,9951 cu intrări ρ = 5 o face. Degajarea de partea păstrată, chiar la prag, lasă
 * atunci 1 mm − ε: proba o fixează (≥ 0,995, măsurat), ca să nu crească pe tăcute.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EPS_REGIUNE } from '../../src/cam/regiune.ts';
import { FARA, material, pastrata, verdictOracol, type P, type Profil, type Transf } from './ajutor-degajari-parte.ts';

const MARJA = 1;

function prag(lo: number, hi: number, ramane: (x: number) => boolean): number {
  assert.ok(!ramane(lo) && ramane(hi), `pragul în [${lo}; ${hi}]`);
  while (hi - lo > 0.0005) {
    const m = (lo + hi) / 2;
    if (ramane(m)) hi = m; else lo = m;
  }
  return hi;
}

const T = (teta: number, oglinda: boolean): Transf => ({ teta, oglinda, cx: 110, cy: 110 });

test('felia 10.9↑g-14: de partea păstrată a buclei vecinei, pragul e (D_A + D_V) / 2 + 1 de pe hârtie, fără ρ√2, cu ≥ 1 mm măsurat', { timeout: 300_000 }, async () => {
  const rele: string[] = [];
  for (const [dA, dV, rho] of [[6, 6, 5], [12, 3, 8], [3, 12, 3]] as const) for (const t of [T(0, false), T(30, false), T(-20, true)]) {
    const caz = `Ø${dA} / Ø${dV}, ρ = ${rho}, θ = ${t.teta}°${t.oglinda ? ', oglindit' : ''}`;
    const prof = (g: number): Profil[] => [
      { forma: { drept: [60, 40 + g, 30, 30] }, latura: 'interior', D: dA, A: true },
      { forma: { drept: [40, 40, 140, 140] }, latura: 'exterior', D: dV, rho },
    ];
    const V = (g: number): P => [60, 40 + g];
    // E = V + R_A/√2 pe fiecare axă (spre colțul găurii); bucla piesei e la R_V sub latura ei: E e la g + R_A/√2 + R_V de ea.
    const hartie = (dA + dV) / 2 + 1 - dV / 2 - dA / 2 / Math.SQRT2;
    const g = prag(0.3, 20, (x) => pastrata(prof(x), t, V(x)));
    if (Math.abs(g - hartie) > 0.003) rele.push(`${caz}: pragul ${g.toFixed(4)}, pe hârtie ${hartie.toFixed(4)}`);
    if (verdictOracol(prof(g - 0.05), t, V(g - 0.05)) !== 'nu') rele.push(`${caz}: oracolul păstrează sub prag`);
    if (verdictOracol(prof(g + 0.002), t, V(g + 0.002)) !== 'da') rele.push(`${caz}: oracolul omite deasupra pragului`);
    const m = await material(prof(g + 0.002), t, V(g + 0.002));
    if (m === null || m < MARJA) rele.push(`${caz}: ${m} mm deasupra pragului`);
  }
  assert.deepEqual(rele, []);
});

test('felia 10.9↑g-14: limita ε: intrarea unei găuri-cerc trece peste propria buclă cu ≤ 0,005 mm; la prag rămân ≥ 1 mm − ε', { timeout: 120_000 }, async () => {
  const RA = 1.5, vx = 100 + RA / Math.SQRT2;
  const prof = (vy: number): Profil[] => [
    { forma: { drept: [vx - 20, vy - 20, 20, 20] }, latura: 'interior', D: 3, A: true },
    { forma: { cerc: [100, 100, 7.9951] }, latura: 'interior', D: 6, rho: 5 },
  ];
  // Crescător în y = 100 − V.y: degajarea, sub cerc, departe de el rămâne.
  const y = prag(100 - 91.8, 100 - 80, (u) => pastrata(prof(100 - u), FARA, [vx, 100 - u]));
  const vy = 100 - y;
  // Pragul e P0 = (3 + 6) / 2 + 1 = 5,5 de la E (sub V cu R_A/√2) la bucla cercului (raza 4,9951).
  assert.ok(Math.abs(100 - 4.9951 - (vy - RA / Math.SQRT2) - 5.5) <= 0.003, `pragul ${vy}`);
  const m = await material(prof(vy), FARA, [vx, vy]);
  assert.ok(m !== null && m >= MARJA - EPS_REGIUNE, `${m} mm`);
  assert.ok(m < MARJA, `${m} mm: limita ε s-a închis; ADR 0032 și proba se schimbă`);
});
