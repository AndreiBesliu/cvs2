import { test } from 'node:test';
import assert from 'node:assert/strict';
import { offsetSelectie, type Offset } from '../../src/app/offsetCalcul.ts';
import type { Colturi } from '../../src/geom/colturi.ts';
import type { FormaDoc } from '../../src/model/document.ts';
import { judecaBanda, judecaParalela } from '../oracles/offsetDesen.ts';
import { formaLaPunct, formeInstanta } from '../oracles/taiere.ts';
import { docDin, ID } from './ajutor-document.ts';

/**
 * Offsetul căilor deschise din desen (ADR 0186, felia 10.7↑b), pe un corpus din sămânță judecat de oracolul independent
 * (`test/oracles/offsetDesen.ts`): linii frânte cu 2–6 vârfuri, cu laturi drepte și arce, cotituri sub 140° (colțurile
 * prelungite stau în 10 distanțe de vârf), la o distanță între 0,5 și 4 mm. Banda: rețeaua din jurul căii, înăuntru sub
 * distanță, afară peste ea (în afara colțurilor). Calea paralelă: la distanță, pe partea cerută. Banda refuzată (calea se
 * apropie de ea însăși) e numărată, rară; alt refuz e o greșeală.
 */

function rng(samanta: number): () => number {
  let s = samanta >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type P = { x: number; y: number };
/** Punctele unui segment (linie sau arc din bulge), câte 200 (sub 0,3 mm unul de altul). */
function puncte(a: P, b: P, bulge: number): P[] {
  if (bulge === 0) return [...Array(201).keys()].map((i) => ({ x: a.x + ((b.x - a.x) * i) / 200, y: a.y + ((b.y - a.y) * i) / 200 }));
  const dx = b.x - a.x, dy = b.y - a.y, k = (1 - bulge * bulge) / (4 * bulge);
  const c = { x: (a.x + b.x) / 2 - dy * k, y: (a.y + b.y) / 2 + dx * k };
  const r = Math.hypot(a.x - c.x, a.y - c.y), u0 = Math.atan2(a.y - c.y, a.x - c.x), du = 4 * Math.atan(bulge);
  return [...Array(201).keys()].map((i) => ({ x: c.x + r * Math.cos(u0 + (du * i) / 200), y: c.y + r * Math.sin(u0 + (du * i) / 200) }));
}

function caz(k: number): { forma: FormaDoc; varfuri: P[]; d: number; colturi: Colturi } {
  const r = rng(1000 + k);
  for (;;) {
    const x = incercare(r);
    // Calea nu se atinge singură (motorul ar refuza-o, cu motiv): segmentele care nu se urmează stau la peste 1 mm.
    const pts = x.forma.tip === 'cale' ? x.forma.varfuri.slice(0, -1).map((w, i) => puncte(w.p, x.forma.tip === 'cale' ? x.forma.varfuri[i + 1]!.p : w.p, w.s.tip === 'A' ? w.s.bulge : 0)) : [];
    let bun = true;
    for (let i = 0; i < pts.length && bun; i++) {
      for (let j = i + 2; j < pts.length && bun; j++) {
        for (const p of pts[i]!) for (const q of pts[j]!) if (Math.hypot(p.x - q.x, p.y - q.y) < 1) bun = false;
      }
    }
    if (bun) return { ...x, colturi: (['ca-originalul', 'rotunjite', 'ascutite'] as const)[k % 3]! };
  }
}

function incercare(r: () => number): { forma: FormaDoc; varfuri: P[]; d: number } {
  const n = 2 + Math.floor(r() * 5);
  const varfuri: P[] = [{ x: 0, y: 0 }];
  let u = r() * 2 * Math.PI;
  const segs: Array<{ tip: 'L' } | { tip: 'A'; bulge: number }> = [];
  for (let i = 1; i < n; i++) {
    if (i > 1) u += (r() * 2 - 1) * (140 * Math.PI / 180);
    const l = 20 + r() * 40;
    const p = varfuri[i - 1]!;
    varfuri.push({ x: p.x + l * Math.cos(u), y: p.y + l * Math.sin(u) });
    segs.push(r() < 0.3 ? { tip: 'A', bulge: (r() * 2 - 1) * 0.4 } : { tip: 'L' });
  }
  const forma: FormaDoc = {
    tip: 'cale', inchis: false,
    varfuri: varfuri.map((p, i) => ({ p, s: i < segs.length ? segs[i]! : { tip: 'L' as const } })),
  };
  return { forma, varfuri, d: 0.5 + r() * 3.5 };
}

test('corpusul căilor deschise: banda și căile paralele, judecate de oracol', () => {
  const N = 90;
  let benzi = 0, paralele = 0, refuzate = 0;
  for (let k = 0; k < N; k++) {
    const { forma, varfuri, d, colturi } = caz(k);
    const doc = docDin({ latime: 600, inaltime: 600, grosime: 18 }, { id: 'c', forma, matrice: { ...ID, e: 300, f: 300 } });
    const cale = formeInstanta(doc, 'c')[0]!;
    const colturiLume = varfuri.slice(1, -1).map((p) => ({ x: p.x + 300, y: p.y + 300 }));
    const raza = 10 * d + 0.01;
    const b = offsetSelectie(doc, ['c'], d, colturi);
    if (b === 'banda') refuzate++;
    else {
      assert.equal(typeof b, 'object', `cazul ${k}: ${String(b)}`);
      const o = b as Offset;
      assert.equal(o.forme.length, 1, `cazul ${k}: o singură bandă`);
      const f = o.forme[0]!;
      const pr = judecaBanda({ cale, banda: formaLaPunct(f.forma, f.x, f.y), d, colturi: colturiLume, raza, pe: 36, margine: 0.01 });
      assert.deepEqual(pr, [], `cazul ${k} (${colturi}, d = ${d})`);
      benzi++;
    }
    for (const [parte, semn] of [['stanga', 1], ['dreapta', -1]] as const) {
      const r = offsetSelectie(doc, ['c'], d, colturi, 0, { deschise: parte });
      assert.equal(typeof r, 'object', `cazul ${k}, ${parte}: ${String(r)}`);
      const o = r as Offset;
      const pr = judecaParalela({
        cale, paralele: o.forme.map((x) => formaLaPunct(x.forma, x.x, x.y)), d, parte: semn, colturi: colturiLume, raza, tol: 1e-4,
      });
      assert.deepEqual(pr, [], `cazul ${k}, ${parte} (${colturi}, d = ${d})`);
      paralele++;
    }
  }
  assert.ok(benzi >= 0.8 * N, `benzile judecate: ${benzi} din ${N} (refuzate ${refuzate})`);
  assert.equal(paralele, 2 * N);
});
