/**
 * Glifele compuse care se înmulțesc (felia 3.Bx): un font de câțiva KB cu componente imbricate cere milioane de puncte; o
 * glifă peste 65 535 de puncte e refuzată (contururile ei se sar), sub ele iese întreagă.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { citesteFont, type Font } from '../../src/text/font.ts';

const PATRAT = [[0, 0], [0, 500], [500, 500], [500, 0]];

const u16 = (...v: number[]): number[] => v.flatMap((x) => [(x >> 8) & 255, x & 255]);
const u32 = (x: number): number[] => u16(x >>> 16, x & 0xffff);

/** O glifă simplă cu un contur din puncte de pe curbă. */
function simpla(p: number[][]): number[] {
  const out = [...u16(1, 0, 0, 500, 500, p.length - 1, 0), ...p.map(() => 0x01)];
  let x = 0, y = 0;
  for (const [a] of p) { out.push(...u16((a! - x) & 0xffff)); x = a!; }
  for (const [, b] of p) { out.push(...u16((b! - y) & 0xffff)); y = b!; }
  return out;
}

/** O glifă compusă din `n` copii ale glifei `g`, deplasate cu 1. */
function compusa(g: number, n: number): number[] {
  const out = u16(0xffff, 0, 0, 500, 500);
  for (let k = 0; k < n; k++) out.push(...u16((k < n - 1 ? 0x20 : 0) | 0x03, g, k, 0));
  return out;
}

/** Un font cu glifele: 0 goală, 1 („H”) pătratul, apoi nivelurile, fiecare din 2 copii ale celui dinainte; „a” = ultimul. */
function font(niveluri: number): Uint8Array {
  const glife: number[][] = [[], simpla(PATRAT)];
  for (let k = 0; k < niveluri; k++) glife.push(compusa(glife.length - 1, 2));
  const n = glife.length;
  const loca: number[] = [], glyf: number[] = [];
  for (const g of glife) {
    loca.push(...u32(glyf.length));
    glyf.push(...g);
    while (glyf.length % 4) glyf.push(0);
  }
  loca.push(...u32(glyf.length));
  const head = new Array<number>(54).fill(0);
  head.splice(18, 2, ...u16(1000));
  head.splice(50, 2, ...u16(1));
  const hhea = new Array<number>(36).fill(0);
  hhea.splice(34, 2, ...u16(n));
  const grupe = [[0x48, 1], [0x61, n - 1]];
  const cmap12 = [...u16(12, 0), ...u32(16 + 12 * grupe.length), ...u32(0), ...u32(grupe.length), ...grupe.flatMap(([c, g]) => [...u32(c!), ...u32(c!), ...u32(g!)])];
  const tabele: ReadonlyArray<readonly [string, number[]]> = [
    ['cmap', [...u16(0, 1, 3, 10), ...u32(12), ...cmap12]], ['glyf', glyf], ['head', head], ['hhea', hhea],
    ['hmtx', Array.from({ length: n }, () => u16(600, 0)).flat()], ['loca', loca], ['maxp', [...u32(0x00005000), ...u16(n)]],
  ];
  let pos = 12 + 16 * tabele.length;
  const director: number[] = [], date: number[] = [];
  for (const [tag, d] of tabele) {
    director.push(...[...tag].map((c) => c.charCodeAt(0)), ...u32(0), ...u32(pos), ...u32(d.length));
    date.push(...d);
    while (date.length % 4) date.push(0);
    pos = 12 + 16 * tabele.length + date.length;
  }
  return Uint8Array.from([...u32(0x00010000), ...u16(tabele.length, 0, 0, 0), ...director, ...date]);
}

function deschis(niveluri: number): Font {
  const r = citesteFont(font(niveluri));
  if (!r.ok) throw new Error(`${r.cod} ${r.detaliu ?? ''}`);
  return r.font;
}

test('2^13 copii ale pătratului (32 768 de puncte): glifa iese întreagă', () => {
  const f = deschis(13);
  const g = f.contururi(f.glifa(0x61));
  assert.ok(g);
  assert.equal(g.length, 8192);
  assert.equal(g.reduce((n, c) => n + c.length, 0), 32_768);
  // Ultima copie e deplasată cu câte 1 pe fiecare nivel.
  assert.equal(g.at(-1)![0]!.x, 13);
});

test('2^14 copii (65 536 de puncte): refuzată, restul fontului merge', () => {
  const f = deschis(14);
  assert.ok(f.contururi(f.glifa(0x61)) === null, 'glifa peste plafon citită');
  assert.equal(f.contururi(f.glifa(0x48))!.length, 1);
});
