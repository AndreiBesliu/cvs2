/**
 * Felia 10.9↑g-12 (ADR 0032 §5 a, decizia owner-ului din 26.12: „Da, felie separată”): și cu aceeași freză, o degajare nu
 * rămâne unde intrarea unei vecine ar tăia în ea sau ar lăsa sub 1 mm. Până la g-11, cu freze egale pragul rămânea D + 1, ca
 * pe `main`, iar intrările vecinei treceau până la ρ√2 în fanta degajării (cazul cel mai rău al scanării: Ø12 / Ø12, ρ = 5,
 * θ = −20°, c = 49,5, −4,65 mm de material). Aceeași măsură pe programul exportat ca pentru freze diferite
 * (`cam.degajari.masura.test.ts`, oracolul `test/oracles/degajariMasura.ts`), pe o grilă mai deasă (c din 0,5 în 0,5).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TOL_MASURA } from '../oracles/degajariMasura.ts';
import { MARJA, material } from './ajutor-degajari-masura.ts';

test('felia 10.9↑g-12: cu freze egale, măsurat pe program, o degajare păstrată lasă ≥ 1 mm față de intrările vecinei', { timeout: 300_000 }, async () => {
  const rele: string[] = [];
  let pastrate = 0, omise = 0;
  for (const d of [12, 6, 3]) {
    for (const rho of [3, 4, 5]) for (const teta of [0, 20, -20]) for (let c = 42; c <= 56; c += 0.5) {
      const m = await material(d, d, rho, c, teta);
      if (m === null) { omise++; continue; }
      pastrate++;
      if (m < MARJA - TOL_MASURA) rele.push(`Ø${d} / Ø${d}, ρ = ${rho}, θ = ${teta}°, c = ${c}: ${m.toFixed(3)} mm`);
    }
  }
  // Cazuri de ambele părți ale pragului (altfel scanarea n-ar dovedi nimic).
  assert.ok(pastrate > 300 && omise > 50, `păstrate ${pastrate}, omise ${omise}`);
  assert.deepEqual(rele, []);
});

test('felia 10.9↑g-12: cazul cel mai rău de pe g-11 (Ø12 / Ø12, ρ = 5, θ = −20°, c = 49,5) se omite sau lasă ≥ 1 mm', async () => {
  const m = await material(12, 12, 5, 49.5, -20);
  assert.ok(m === null || m >= MARJA - TOL_MASURA, `material ${m}`);
});
