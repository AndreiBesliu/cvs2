/**
 * Feliile 10.9↑g-11…g-13 (ADR 0032 §5 a): proba nu judecă o formulă, ci MĂSOARĂ programul exportat
 * (`test/oracles/degajariMasura.ts`, fără importuri din `src/`). O degajare păstrată (fără avertismentul „prea aproape de
 * altă buclă”) lasă cel puțin 1 mm de material (marja din ADR) între zona măturată de drumul ei (centrele frezei din
 * programul cu `colturi` care nu sunt în același program fără ele, sub fața de sus) și orice mișcare de tăiere a vecinei, cu
 * tot cu intrările și ieșirile ei.
 *
 * Aici: martorul măsurii, pe programe scrise de mână, și cazurile recenziilor. Scanarea (pragul aplicației căutat pe fiecare
 * combinație, apoi măsurat deasupra lui) e în `cam.degajari.masura.scan.<n>.test.ts`, cu ajutoarele în
 * `ajutor-degajari-masura.ts`.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { centreleSubFata, inPlus, materialIntre, primaSculaDin, TOL_MASURA } from '../oracles/degajariMasura.ts';
import { combinatii, MARJA, material, numeCombinatie, pragul } from './ajutor-degajari-masura.ts';

test('felia 10.9↑g-11: măsura, pe un program scris de mână (martorul ei, pe hârtie)', () => {
  // T1 Ø6 taie dreapta y = 0, x ∈ [0; 10], la z = −1. T2 Ø2: un arc trigonometric de la (3; 6) la (7; 6) în jurul lui
  // (5; 6), cu cel mai de jos punct (5; 4) la mijloc, la z = −1; apoi o mișcare de tăiere DEASUPRA feței (z = 0,5) pe y = 1,
  // care nu taie, și o coborâre în pantă de la (5; 1; 2) la (5; 9; −2), care intră sub față abia la y = 5 (partea de sus nu taie). Pe hârtie: 4 − 3 − 1 = 0 mm de material (arcul), nu 8 − 4 (doar capetele lui la y = 6), nici 1 − 4 (cu
  // mișcarea din aer).
  const text = [
    'G90 G21', 'G0 Z5', 'G0 X0 Y0', 'G1 Z-1 F100', 'G1 X10 Y0', 'G0 Z5',
    'T2 M6', 'G0 X3 Y6', 'G1 Z-1 F100', 'G3 X7 Y6 I2 J0', 'G1 Z0.5', 'G1 X3 Y1', 'G1 X9 Y1',
    'G0 Z2', 'G0 X5 Y1', 'G1 X5 Y9 Z-2', 'G0 Z5', 'M30',
  ].join('\n');
  const c = centreleSubFata(text, 1);
  const m = materialIntre(c.get(1) ?? [], 6, c.get(2) ?? [], 2);
  assert.ok(Math.abs(m.material) <= TOL_MASURA, `material ${m.material}`);
  assert.ok(m.b !== null && Math.abs(m.b[0] - 5) < 0.02 && Math.abs(m.b[1] - 4) < 0.02, `cel mai apropiat punct al lui T2: ${m.b}`);
  // `inPlus`: ce taie T1 în plus față de același program fără ultimii 4 mm ai dreptei (x ∈ (6; 10]).
  const fara = centreleSubFata(text.replace('G1 X10 Y0', 'G1 X6 Y0'), 1);
  const plus = inPlus(c.get(1) ?? [], fara.get(1) ?? []);
  assert.ok(plus.length > 0 && plus.every((q) => q[0] > 6), `în plus: ${plus.length}`);
  assert.ok(Math.abs(Math.min(...plus.map((q) => q[0])) - 6) < 0.02);
});

test('felia 10.9↑g-13: martorul măsurii, partea a doua: perechi departe pe grilă, tăieturi puțin adânci, `T3M06`, prima sculă, G18', () => {
  // T1 Ø12 taie y = 0, x ∈ [0; 40]; T3 Ø12 (schimbată cu `T3M06`, lipit) taie y = 15, la z = −0,3 (puțin adânc), deci
  // 15 − 12 = 3 mm de material: perechile sunt la mai mult de o celulă a grilei de căutare. Apoi T3 coboară în pantă de la
  // (60; 0; 0,2) la (60; 40; −0,4): partea de sub față, de la y ≈ 13,3, e tot T3, mai departe.
  const text = [
    '(scula T1 freza plata D12.000)', 'G90 G21', 'G0 Z5', 'G0 X0 Y0', 'G1 Z-1 F100', 'G1 X40 Y0', 'G0 Z5',
    'T3M06', 'G0 X0 Y15', 'G1 Z-0.3 F100', 'G1 X40 Y15', 'G0 Z2', 'G0 X60 Y0', 'G1 Z0.2', 'G1 X60 Y40 Z-0.4', 'G0 Z5', 'M30',
  ].join('\n');
  assert.equal(primaSculaDin(text), 1);
  const c = centreleSubFata(text, primaSculaDin(text));
  assert.deepEqual([...c.keys()].sort(), [1, 3]);
  const m = materialIntre(c.get(1) ?? [], 12, c.get(3) ?? [], 12);
  assert.ok(Math.abs(m.material - 3) <= TOL_MASURA, `material ${m.material}`);
  assert.ok((c.get(3) ?? []).some((q) => q[0] === 60 && q[1] > 30), 'panta de sub față');
  // Un arc în G18 nu se poate eșantiona în XY: refuz, nu o măsură greșită.
  assert.throws(() => centreleSubFata(['G90 G21', 'G0 X0 Y0 Z5', 'G1 Z-1 F100', 'G18', 'G2 X10 Z-1 I5 K0', 'M30'].join('\n'), 1), /G18/);
});

test('felia 10.9↑g-11: cazurile recenziilor, măsurate (pe g-10, degajarea rămânea, cu intrarea la mai puțin de 1 mm)', async () => {
  // Gaura Ø12 cu vecina Ø3 (ρ = 3, c = 44,95: 0,27 mm pe g-10), Ø1 (ρ = 5: −0,91); gaura Ø3 cu vecina Ø12 (ρ = 3, colțul la
  // 51,5: −2 mm). Acum degajarea se omite sau rămâne cu ≥ 1 mm.
  for (const [dA, dC, rho, c] of [[12, 3, 3, 44.95], [12, 3, 4, 45.2], [12, 1, 3, 45.2], [12, 1, 5, 46], [3, 12, 3, 51.5]] as const) {
    const m = await material(dA, dC, rho, c, 0);
    assert.ok(m === null || m >= MARJA, `Ø${dA} / Ø${dC}, ρ = ${rho}, c = ${c}: ${m}`);
  }
});

test('felia 10.9↑g-13: cazurile recenziilor lui g-7…g-12, măsurate (cu ρ · 1,3 sau 1,35 în locul lui ρ√2 lăsau sub 1 mm)', async () => {
  // Ø12 / Ø1, ρ = 5, c = 46,2: 0,85 mm cu ρ · 1,35; ρ = 8, c = 48,8: 0,29 mm cu ρ · 1,3. Cazul cel mai rău de pe g-11, cu
  // freze egale (Ø12 / Ø12, ρ = 5, θ = −20°, c = 49,5: −4,65 mm). Acum degajarea se omite sau rămâne cu ≥ 1 mm.
  for (const [dA, dC, rho, c, teta] of [[12, 1, 5, 46.2, 0], [12, 1, 8, 48.8, 0], [12, 12, 5, 49.5, -20]] as const) {
    const m = await material(dA, dC, rho, c, teta);
    assert.ok(m === null || m >= MARJA, `Ø${dA} / Ø${dC}, ρ = ${rho}, θ = ${teta}, c = ${c}: ${m}`);
  }
});

test('felia 10.9↑g-13: pragul aplicației, cu vecina dreaptă, e cel de pe hârtie, la 0,003 mm (P + ρ√2, nu ρ · 1,4)', () => {
  // E, capătul drumului degajării colțului V = (40; 40) al găurii, e pe bisectoare, la (40 − R_A / √2; 40 − R_A / √2); cea mai
  // apropiată parte a buclei vecinei e arcul de rază R_C din jurul colțului ei (c; c), deci distanța e (c − E)√2 − R_C. Pragul:
  // (D_A + D_C) / 2 + 1 + ρ√2 (E stă în afara pătratului, de partea deșeului buclei lui), deci
  // c* = E + (R_C + (D_A + D_C) / 2 + 1 + ρ√2) / √2. Scanarea măsurii prinde un prag prea mic doar unde intrarea cade chiar
  // în locul cel mai rău; aici, oricât de puțin.
  const rele: string[] = [];
  for (const k of combinatii().filter((x) => x.teta === 0)) {
    const E = 40 - k.dA / 2 / Math.SQRT2;
    const pe = E + (k.dC / 2 + (k.dA + k.dC) / 2 + 1 + k.rho * Math.SQRT2) / Math.SQRT2;
    const c0 = pragul(k);
    if (c0 === null || Math.abs(c0 - pe) > 0.003) rele.push(`${numeCombinatie(k)}: pragul ${c0}, pe hârtie ${pe.toFixed(4)}`);
  }
  assert.deepEqual(rele, []);
});
