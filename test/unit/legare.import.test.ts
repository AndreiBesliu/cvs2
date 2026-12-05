/**
 * Legarea capetelor la importul SVG și PDF (ADR 0182 §7, felia 10.3↑r), pe hârtie: căile deschise ale importului, cu
 * capetele la cel mult 0,01 mm, devin o cale, cu regulile legării căilor (doar lipirea; aici nu se trag linii peste goluri):
 * - **un pătrat** din patru linii, una scrisă invers: o cale închisă (0, 0), (50, 0), (50, 50), (0, 50), cu sensul primei,
 *   pe locul ei în listă; o cale închisă din fișier rămâne neatinsă, înaintea lui;
 * - **un L** cu golul de 0,004: (0, 0), (50, 0), (50, 40), capătul celei de-a doua pe al primei, iar o cale neatinsă rămâne
 *   după ea; cu prima scrisă spre stânga, (50, 40), (50, 0), (0, 0); o cubică lipită își mută mânerul cu capătul;
 * - **un gol de 2 mm** rămâne: două căi;
 * - **un T**: trei capete într-un punct rămân nelegate (numărate); **straturi diferite** (numele, la PDF) nu se leagă;
 * - **un arc întors**: bulge-ul cu semn schimbat;
 * - nimic de legat: aceleași căi, în aceeași ordine; o linie dus-întors (două căi, fără arie) rămâne cum era.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Varf } from '../../src/geom/contur.ts';
import { leagaCapeteleImport } from '../../src/io/legareImport.ts';
import type { CaleImport } from '../../src/io/piesa.ts';

const v = (x: number, y: number): Varf => ({ p: { x, y }, s: { tip: 'L' } });
const d = (...p: Array<readonly [number, number] | Varf>): CaleImport => ({ inchis: false, varfuri: p.map((q) => (Array.isArray(q) ? v(q[0] as number, q[1] as number) : q as Varf)) });
const puncte = (c: CaleImport): Array<[number, number]> => c.varfuri.map((x) => [x.p.x, x.p.y]);
const aproape = (a: ReadonlyArray<readonly [number, number]>, b: ReadonlyArray<readonly [number, number]>, m: string): void => {
  assert.equal(a.length, b.length, `${m}: ${JSON.stringify(a)}`);
  a.forEach((p, k) => assert.ok(Math.abs(p[0] - b[k]![0]) < 1e-12 && Math.abs(p[1] - b[k]![1]) < 1e-12, `${m}, ${k}: ${JSON.stringify(a)}`));
};

test('un pătrat din patru linii: o cale închisă, cu sensul primei, pe locul ei; o cale închisă din fișier rămâne', () => {
  const inchisa: CaleImport = { inchis: true, varfuri: [v(100, 0), v(120, 0), v(110, 20)] };
  const r = leagaCapeteleImport([inchisa, d([0, 0], [50, 0]), d([50, 0], [50, 50]), d([0, 50], [50, 50]), d([0, 50], [0, 0])]);
  assert.equal(r.cai.length, 2);
  assert.equal(r.cai[0], inchisa);
  assert.equal(r.cai[1]!.inchis, true);
  aproape(puncte(r.cai[1]!), [[0, 0], [50, 0], [50, 50], [0, 50]], 'pătratul');
  assert.deepEqual([r.legate, r.rezultate, r.inchise, r.t], [4, 1, 1, 0]);
});

test('un L cu golul de 0,004: capătul celei de-a doua pe al primei; mânerul cubicei vine cu capătul', () => {
  const altul = d([200, 0], [210, 0]);
  const r = leagaCapeteleImport([d([0, 0], [50, 0]), d([50, 0.004], [50, 40]), altul]);
  assert.equal(r.cai.length, 2);
  assert.equal(r.cai[1], altul, 'calea neatinsă rămâne după cea legată');
  aproape(puncte(r.cai[0]!), [[0, 0], [50, 0], [50, 40]], 'L-ul');
  assert.equal(r.cai[0]!.inchis, false);
  // Prima scrisă spre stânga: calea legată merge ca ea, cu a doua întoarsă înainte.
  const inv = leagaCapeteleImport([d([50, 0], [0, 0]), d([50, 0.004], [50, 40])]);
  aproape(puncte(inv.cai[0]!), [[50, 40], [50, 0], [0, 0]], 'prima întoarsă');
  const cub: Varf = { p: { x: 50, y: 0.004 }, s: { tip: 'C', c1: { x: 60, y: 30 }, c2: { x: 90, y: 30 } } };
  const c = leagaCapeteleImport([d([0, 0], [50, 0]), d(cub, [100, 0])]);
  const s = c.cai[0]!.varfuri[1]!.s;
  assert.ok(s.tip === 'C', JSON.stringify(s));
  aproape([[s.c1.x, s.c1.y], [s.c2.x, s.c2.y]], [[60, 29.996], [90, 30]], 'mânerul');
});

test('golul de 2 mm rămâne; un T rămâne nelegat; straturile diferite nu se leagă; arcul întors își schimbă semnul', () => {
  const g = leagaCapeteleImport([d([0, 0], [50, 0]), d([52, 0], [100, 0])]);
  assert.equal(g.cai.length, 2);
  assert.deepEqual([g.legate, g.rezultate], [0, 0]);
  const t = leagaCapeteleImport([d([0, 0], [50, 0]), d([50, 0], [100, 0]), d([50, 40], [50, 0])]);
  assert.equal(t.cai.length, 3);
  assert.equal(t.t, 1);
  const s = leagaCapeteleImport([{ ...d([0, 0], [50, 0]), nume: 'A' }, { ...d([50, 0], [50, 40]), nume: 'B' }]);
  assert.equal(s.cai.length, 2);
  const l = leagaCapeteleImport([{ ...d([0, 0], [50, 0]), nume: 'A' }, { ...d([50, 0], [50, 40]), nume: 'A' }]);
  assert.equal(l.cai.length, 1);
  assert.equal(l.cai[0]!.nume, 'A');
  const b = Math.tan(Math.PI / 8);
  const a = leagaCapeteleImport([d([0, 0], [50, 0]), d({ p: { x: 90, y: 40 }, s: { tip: 'A', bulge: -b } }, [50, 0])]);
  aproape(puncte(a.cai[0]!), [[0, 0], [50, 0], [90, 40]], 'cu arcul');
  const sa = a.cai[0]!.varfuri[1]!.s;
  assert.ok(sa.tip === 'A' && Math.abs(sa.bulge - b) < 1e-15, JSON.stringify(sa));
  assert.equal(a.cai[0]!.varfuri[2]!.s.tip, 'L', 'ultimul vârf al unei căi deschise: linie');
});

test('nimic de legat: aceleași căi, în aceeași ordine; o linie dus-întors nu se închide', () => {
  const cai = [d([0, 0], [10, 0]), d([20, 0], [30, 0])];
  const r = leagaCapeteleImport(cai);
  assert.deepEqual(r.cai, cai);
  const z = [d([0, 0], [50, 0]), d([50, 0], [0, 0])];
  assert.deepEqual(leagaCapeteleImport(z).cai, z);
});

test('prin ușile SVG și PDF: bifa oprită lasă cele patru linii deschise; bifată, un pătrat închis, pe exterior, cu ce s-a legat', async (t) => {
  // În Node nu există DOMParser: îl dă xmldom, cu erorile aruncate, cum îl folosește ușa în browser.
  const { DOMParser } = await import('@xmldom/xmldom');
  const g = globalThis as { DOMParser?: unknown };
  const vechi = g.DOMParser;
  g.DOMParser = class {
    parseFromString(t: string, tip: string) {
      return new DOMParser({ onError: (n: string, m: string) => { if (n !== 'warning') throw new Error(m); } }).parseFromString(t, tip);
    }
  };
  t.after(() => { g.DOMParser = vechi; });
  const { previzualizareSvg, previzualizarePdf } = await import('../../src/ui/actiuniImportCalcul.ts');
  const { pagina } = await import('./ajutor-pdf.ts');
  const svg = new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg" width="200mm" height="200mm" viewBox="0 0 200 200">'
    + '<path d="M10 10 H60"/><path d="M60 10 V60"/><path d="M10 60 H60"/><path d="M10 60 V10"/></svg>');
  const f = { nume: 'linii.svg', octeti: svg };
  const fara = previzualizareSvg(f, 96, 'ro');
  assert.ok(fara.ok && fara.format === 'svg' && fara.deschise === 4 && fara.legate === undefined, JSON.stringify(fara).slice(0, 200));
  const cu = previzualizareSvg(f, 96, 'ro', true);
  assert.ok(cu.ok && cu.format === 'svg', JSON.stringify(cu).slice(0, 200));
  assert.deepEqual([cu.deschise, cu.exterioare, cu.interioare], [0, 1, 0]);
  assert.deepEqual(cu.legate, { legate: 4, rezultate: 1, inchise: 1, t: 0 });
  assert.ok(Math.abs(cu.latime - 50) < 1e-9 && Math.abs(cu.inaltime - 50) < 1e-9, `${cu.latime} × ${cu.inaltime}`);
  const p = { nume: 'linii.pdf', octeti: new Uint8Array(pagina('10 10 m 60 10 l S 60 10 m 60 60 l S 10 60 m 60 60 l S 10 60 m 10 10 l S')) };
  const pf = await previzualizarePdf(p);
  assert.ok(pf.ok && pf.format === 'pdf' && pf.deschise === 4, JSON.stringify(pf).slice(0, 200));
  const pc = await previzualizarePdf(p, undefined, { leaga: true });
  assert.ok(pc.ok && pc.format === 'pdf', JSON.stringify(pc).slice(0, 200));
  assert.deepEqual([pc.deschise, pc.exterioare], [0, 1]);
  assert.deepEqual(pc.legate, { legate: 4, rezultate: 1, inchise: 1, t: 0 });
  assert.ok(Math.abs(pc.latime - 50 * 25.4 / 72) < 1e-9, `${pc.latime}`);
});
