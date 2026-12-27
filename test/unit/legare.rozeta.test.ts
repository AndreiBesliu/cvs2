/**
 * Legarea capetelor la import pe mulți capete în același loc (felia 3.Bx, auditul din 21.12, felia 8): o rozetă de 20 000 de
 * linii din același punct ținea 5 s (DXF) și 4 s (SVG / PDF), pătratic. Termenul e larg (de ~10 ori peste timpul de după).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { citesteDxf } from '../../src/io/dxf.ts';
import { leagaCapeteleImport } from '../../src/io/legareImport.ts';
import type { CaleImport } from '../../src/io/piesa.ts';
import { dxf, linie, octeti } from './ajutor-dxf.ts';

const N = 20_000;
const spita = (i: number): readonly [number, number] => [100 * Math.cos((2 * Math.PI * i) / N), 100 * Math.sin((2 * Math.PI * i) / N)];
/** Capătul din centru, mișcat cu o zecime de rezoluție (capete apropiate, nu egale). */
const tremur = (i: number): number => ((i * 7919) % 13) * 1e-4;

function cronometru(f: () => void): number {
  const t = performance.now();
  f();
  return performance.now() - t;
}

test('DXF: rozeta de 20 000 de linii se citește în sub 3 s, toate rămase nelegate (T în centru)', () => {
  let e = '';
  for (let i = 0; i < N; i++) e += linie(tremur(i), tremur(i + 3), ...spita(i));
  const b = octeti(dxf({ antet: [['$INSUNITS', 70, 4]], entitati: e }));
  let cai = 0;
  const ms = cronometru(() => {
    const r = citesteDxf(b);
    if (!r.ok) assert.fail(r.cod);
    cai = r.cai.length;
  });
  assert.equal(cai, N);
  assert.ok(ms < 3000, `${ms.toFixed(0)} ms`);
});

test('SVG / PDF: legarea capetelor la rozeta de 20 000 de linii, sub 2,5 s, un singur T', () => {
  const cai: CaleImport[] = [];
  for (let i = 0; i < N; i++) {
    const [x, y] = spita(i);
    cai.push({ inchis: false, varfuri: [{ p: { x: tremur(i), y: tremur(i + 3) }, s: { tip: 'L' } }, { p: { x, y }, s: { tip: 'L' } }] });
  }
  let r: ReturnType<typeof leagaCapeteleImport> | undefined;
  const ms = cronometru(() => { r = leagaCapeteleImport(cai); });
  assert.equal(r!.t, 1);
  assert.equal(r!.rezultate, 0);
  assert.ok(ms < 2500, `${ms.toFixed(0)} ms`);
});

/** Două grămezi de capete cu cutiile aproape, dar niciun capăt al uneia aproape de al alteia (peste bugetul judecății). */
const H = 0.005;
const GRAMEZI = (i: number): readonly [number, number] => (i < N ? [0, 0] : i === N ? [H - 1e-6, H - 1e-6] : [H + 0.0069, -0.0069]);

test('DXF: capete peste buget: bucățile rămân nelegate, spus în avertisment', () => {
  let e = '';
  for (let i = 0; i <= 2 * N; i++) {
    const [x, y] = GRAMEZI(i), [u, v] = spita(i);
    e += linie(x, y, x + 3 * u, y + 3 * v);
  }
  const b = octeti(dxf({ antet: [['$INSUNITS', 70, 4]], entitati: e }));
  let r: ReturnType<typeof citesteDxf> | undefined;
  const ms = cronometru(() => { r = citesteDxf(b); });
  if (!r!.ok) assert.fail(r!.cod);
  assert.equal(r!.avertismente['legare-sarita'], 1);
  assert.equal(r!.cai.length, 2 * N + 1);
  // Doar o plasă: bugetul se probează în `capete.test.ts`; aici, citirea a 40 001 de linii pe o mașină încărcată.
  assert.ok(ms < 15_000, `${ms.toFixed(0)} ms`);
});

test('SVG / PDF: capete peste buget: aceleași căi, marcate ca nelegate', () => {
  const cai: CaleImport[] = [];
  for (let i = 0; i <= 2 * N; i++) {
    const [x, y] = GRAMEZI(i), [u, v] = spita(i);
    cai.push({ inchis: false, varfuri: [{ p: { x, y }, s: { tip: 'L' } }, { p: { x: x + u, y: y + v }, s: { tip: 'L' } }] });
  }
  const r = leagaCapeteleImport(cai);
  assert.equal(r.sarit, true);
  assert.equal(r.cai, cai);
});

test('DXF: bugetul capetelor e al fișierului, nu al fiecărui strat', () => {
  // Pe fiecare strat, două grămezi de 800 de capete (~640 000 de distanțe): unul încape în buget, două nu.
  const K = 800;
  let e = '';
  for (const strat of ['A', 'B']) {
    for (let i = 0; i <= 2 * K; i++) {
      const [x, y] = i < K ? [0, 0] : i === K ? [H - 1e-6, H - 1e-6] : [H + 0.0069, -0.0069];
      const u = 300 * Math.cos((2 * Math.PI * i) / 2000), v = 300 * Math.sin((2 * Math.PI * i) / 2000);
      e += linie(x, y, x + u, y + v, { strat });
    }
  }
  const sarite = (entitati: string): number => {
    const r = citesteDxf(octeti(dxf({ antet: [['$INSUNITS', 70, 4]], entitati })));
    if (!r.ok) assert.fail(r.cod);
    return r.avertismente['legare-sarita'];
  };
  assert.equal(sarite(e.slice(0, e.length / 2)), 0);
  assert.equal(sarite(e), 1);
});
