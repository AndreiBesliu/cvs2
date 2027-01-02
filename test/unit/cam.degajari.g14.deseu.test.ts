/**
 * Felia 10.9↑g-14 (ADR 0032 §5 a; recenziile duble ale lui 10.9↑g-13): regula părții buclei vecine, fixată și acolo unde
 * deșeul vecinei nu e afară. Pe g-13, probele o fixau doar pe bucla exterioară a unei piese convexe: o regulă care lua partea
 * după latură (`exterior` = deșeul afară), ori un punct de referință greșit, trecea de ele. Aici, degajarea stă de partea
 * deșeului unei vecine cu intrări care NU e afară:
 *
 * - **gaura în gaura vecinei:** vecina e o gaură 110 × 110 (pe interior, cu intrări), iar A, gaura 30 × 30 cu dog-bone, stă
 *   înăuntrul ei, cu colțul (120; 120) spre colțul vecinei, (c; c); deșeul vecinei e înăuntrul buclei ei;
 * - **buzunarul închis al unei piese în C:** gura C-ului (4 mm) e mai îngustă decât freza (Ø6), deci tăietura pe exterior are o
 *   a doua buclă, în buzunar; A (10 × 10, Ø3) stă în buzunar, cu colțul spre colțul buclei din buzunar.
 *
 * Pe fiecare, pragul aplicației (căutat prin înjumătățire) e cel de pe hârtie, cu ρ√2, la 0,003 mm; sub el degajarea e omisă,
 * deasupra lui rămâne, iar materialul măsurat pe programul exportat (`test/oracles/degajariMasura.ts`), între drumul ei și tot
 * ce taie vecina (alt T), e ≥ 1 mm. La gaura în gaură, și oracolul condițiilor (scris din ADR) dă același verdict. La C, nu:
 * pe o cale, oracolul ia bucla din program, iar poarta citește doar prima buclă închisă a unei căi (limita din 2.7b, scrisă în
 * ADR 0032), deci acolo rămân pragul de pe hârtie și măsura.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FARA, material, pastrata, verdictOracol, type P, type Profil } from './ajutor-degajari-parte.ts';

const MARJA = 1;
/** Pragul (D_A + D_V) / 2 + 1 (ADR 0032 §5 a). */
const P0 = (dA: number, dV: number): number => (dA + dV) / 2 + 1;

/** Cel mai mic `x` din [lo; hi] (la 0,0005) pentru care `rămâne(x)` (crescător: departe = păstrată). */
function prag(lo: number, hi: number, ramane: (x: number) => boolean): number {
  assert.ok(!ramane(lo) && ramane(hi), `pragul în [${lo}; ${hi}]`);
  while (hi - lo > 0.0005) {
    const m = (lo + hi) / 2;
    if (ramane(m)) hi = m; else lo = m;
  }
  return hi;
}

test('felia 10.9↑g-14: gaura în gaura vecinei (deșeul ei e înăuntru): pragul cu ρ√2 de pe hârtie, oracolul, ≥ 1 mm măsurat', { timeout: 300_000 }, async () => {
  const V: P = [120, 120];
  for (const rho of [3, 5]) {
    const prof = (c: number): Profil[] => [
      { forma: { drept: [90, 90, 30, 30] }, latura: 'interior', D: 6, A: true },
      { forma: { drept: [10, 10, c - 10, c - 10] }, latura: 'interior', D: 6, rho },
    ];
    // E, capătul drumului, e la R_A de V, spre colț; distanța lui până la colțul buclei vecinei, (c − R_V; c − R_V), pe ambele axe.
    const hartie = V[0] - 3 / Math.SQRT2 + 3 + P0(6, 6) + rho * Math.SQRT2;
    const c = prag(121, 160, (x) => pastrata(prof(x), FARA, V));
    assert.ok(Math.abs(c - hartie) <= 0.003, `ρ = ${rho}: pragul ${c.toFixed(4)}, pe hârtie ${hartie.toFixed(4)}`);
    assert.equal(verdictOracol(prof(c - 0.05), FARA, V), 'nu', `ρ = ${rho}: oracolul sub prag`);
    for (const h of [0.002, 0.05, 0.5]) {
      assert.equal(verdictOracol(prof(c + h), FARA, V), 'da', `ρ = ${rho}, +${h}: oracolul`);
      const m = await material(prof(c + h), FARA, V);
      assert.ok(m !== null && m >= MARJA, `ρ = ${rho}, +${h}: ${m} mm`);
    }
  }
});

test('felia 10.9↑g-14: buzunarul închis al unei piese în C (deșeul e în buzunar): pragul cu ρ√2 de pe hârtie, ≥ 1 mm măsurat', { timeout: 300_000 }, async () => {
  // Piesa 100 × 100, buzunarul 40 × 40 (80…120), gura 4 mm (98…102) spre latura de sus; bucla din buzunar e la 117.
  const cale: readonly P[] = [[50, 50], [150, 50], [150, 150], [102, 150], [102, 120], [120, 120], [120, 80], [80, 80], [80, 120], [98, 120], [98, 150], [50, 150]];
  for (const rho of [3, 5]) {
    const prof = (x: number): Profil[] => [
      { forma: { drept: [x, x, 10, 10] }, latura: 'interior', D: 3, A: true },
      { forma: { cale }, latura: 'exterior', D: 6, rho },
    ];
    const V = (x: number): P => [x + 10, x + 10];
    // E = V − R_A/√2 pe fiecare axă; colțul buclei din buzunar e concav, deci distanța e 117 − E pe ambele axe.
    const hartie = 117 - P0(3, 6) - rho * Math.SQRT2 + 1.5 / Math.SQRT2 - 10;
    // Crescător în y = 117 − x: departe de colțul buclei (x mic) rămâne.
    const d = prag(117 - 100, 117 - 90, (y) => pastrata(prof(117 - y), FARA, V(117 - y)));
    const x = 117 - d;
    assert.ok(Math.abs(x - hartie) <= 0.003, `ρ = ${rho}: pragul ${x.toFixed(4)}, pe hârtie ${hartie.toFixed(4)}`);
    for (const h of [0.002, 0.05, 0.5]) {
      const m = await material(prof(x - h), FARA, V(x - h));
      assert.ok(m !== null && m >= MARJA, `ρ = ${rho}, −${h}: ${m} mm`);
    }
  }
});
