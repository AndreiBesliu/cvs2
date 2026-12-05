/**
 * Simularea băncii de burghie (ADR 0309 §5, felia 17.C↑d), pe hârtie: cât burghiele sunt jos, fiecare mișcare a capului e
 * tăiată și de fiecare burghiu coborât, la decalajul lui (dx, dy, dz), cu vârful lui în V; ridicate, nu mai taie. Scula din ax
 * rămâne deasupra feței, deci nu taie. Pe hârtie: vârful la −6 în centrul găurii, conul de 118° (o celulă la r de centru e la
 * −6 + r / tan 59°), nimic între găuri și nimic în afara cercului burghiului. Refuzurile: un burghiu necunoscut, o coborâre
 * fără bancă, un arc cu burghiele jos.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AXE_XYZ, type BancaIR, type Miscare, type Program } from '../../src/ir/ir.ts';
import { campNou, compacteaza, valoare } from '../../src/sim/camp.ts';
import { ruleaza } from '../../src/sim/nucleu.ts';
import { pregatesteProgram } from '../../src/sim/program.ts';

const BANCA: BancaIR = {
  burghie: [
    { numar: 1, dx: 0, dy: 0, dz: -30, diametru: 5, unghi: 118, coboara: 'M64 P1', ridica: 'M65 P1' },
    { numar: 2, dx: 32, dy: 0, dz: -30, diametru: 5, unghi: 118, coboara: 'M64 P2', ridica: 'M65 P2' },
    { numar: 3, dx: 0, dy: 32, dz: -30, diametru: 5, unghi: 118, coboara: 'M64 P3', ridica: 'M65 P3' },
  ],
  pornire: '', oprire: '',
};
const program = (miscari: readonly Miscare[], banca: BancaIR | null = BANCA): Program => ({
  axe: AXE_XYZ, scula: { numar: 1, nume: 'freza plata', diametru: 6 }, turatie: 18000, zSigur: 5, miscari, ...(banca ? { banca } : {}),
});
// Capul la (50, 100); burghiele 1 și 2 jos (3 sus): găurile în (50, 100) și (82, 100), vârfurile la −6.
const MISCARI: readonly Miscare[] = [
  { tip: 'banca', pornita: true },
  { tip: 'rapida', la: { Z: 35 } },
  { tip: 'rapida', la: { X: 50, Y: 100 } },
  { tip: 'burghie', jos: [1, 2] },
  { tip: 'pauza', secunde: 0.5 },
  { tip: 'taiere', la: { Z: 24 }, avans: 300 },
  { tip: 'rapida', la: { Z: 35 } },
  { tip: 'burghie', jos: [] },
  // Ridicate, burghiele nu mai taie: o coborâre a capului până la Z1 (deasupra feței) nu lasă nicio urmă.
  { tip: 'rapida', la: { X: 10, Y: 10 } },
  { tip: 'taiere', la: { Z: 1 }, avans: 300 },
  { tip: 'rapida', la: { Z: 35 } },
  { tip: 'banca', pornita: false },
];
const CELULA = 0.1;

function simuleaza(p: Program): (x: number, y: number) => number {
  const s = pregatesteProgram(p, 0);
  assert.ok(s.ok, s.ok ? '' : s.motiv);
  if (!s.ok) throw new Error();
  const F = campNou({ x0: 0, y0: 0, latime: 150, inaltime: 150, celula: CELULA, sus: 0 });
  ruleaza(F, s.scula, s.mutari);
  for (const g of s.apoi ?? []) ruleaza(F, g.scula, g.mutari);
  compacteaza(F);
  // Celula al cărei centru e cel mai aproape de (x, y).
  return (x, y) => valoare(F, Math.round(x / CELULA - 0.5), Math.round(y / CELULA - 0.5));
}

test('burghiele coborâte taie la decalajul lor, cu conul vârfului; scula din ax și burghiele ridicate, nu', () => {
  const z = simuleaza(program(MISCARI));
  const k = 1 / Math.tan((59 * Math.PI) / 180);
  for (const cx of [50, 82]) {
    // Centrul celulei e la 0,05 de punctul cerut, pe fiecare axă: r = 0,05·√2 în centru.
    assert.ok(Math.abs(z(cx, 100) - (-6 + 0.05 * Math.SQRT2 * k)) < 1e-4, `centrul ${cx}: ${z(cx, 100)}`);
    const r = Math.hypot(1.05, 0.05);
    assert.ok(Math.abs(z(cx + 1, 100) - (-6 + r * k)) < 1e-4, `la 1 mm de ${cx}: ${z(cx + 1, 100)}`);
    assert.equal(z(cx + 3, 100), 0, `în afara cercului burghiului (${cx})`);
  }
  // Între găuri, la burghiul 3 (ridicat) și sub scula din ax: neatins.
  assert.equal(z(66, 100), 0);
  assert.equal(z(50, 132), 0);
  assert.equal(z(10, 10), 0);
  assert.equal(z(53, 100), 0);
});

test('fără bancă, simularea de azi: nicio grupă în plus; refuzurile băncii', () => {
  const doarFreza: readonly Miscare[] = [
    { tip: 'rapida', la: { Z: 5 } }, { tip: 'rapida', la: { X: 10, Y: 10 } }, { tip: 'taiere', la: { Z: -2 }, avans: 300 },
  ];
  const s = pregatesteProgram(program(doarFreza, null), 0);
  assert.ok(s.ok && s.apoi === undefined);
  const refuz = (p: Program): string => { const r = pregatesteProgram(p, 0); return r.ok ? '' : r.motiv; };
  assert.match(refuz(program(MISCARI, null)), /fără bancă/);
  assert.match(refuz(program([{ tip: 'banca', pornita: true }, { tip: 'burghie', jos: [9] }])), /B9/);
  assert.match(refuz(program([
    { tip: 'rapida', la: { X: 0, Y: 0, Z: 35 } }, { tip: 'burghie', jos: [1] },
    { tip: 'arc', la: { X: 10, Y: 0 }, centru: { x: 5, y: 0 }, sens: 'orar', avans: 300 },
  ])), /arc cu burghiele jos/);
});
