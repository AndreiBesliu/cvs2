/**
 * Pantele pereților (draft) pe un strat al reliefului (ADR 0325 §5, felia 19.1↑h-1): z′(p) = max_q (z(q) − |p − q| · cot α), cea
 * mai joasă suprafață cu panta cel mult cot α (pereții la cel puțin α față de verticală) aflată deasupra stratului. Pe hârtie:
 * - o celulă singură devine un con cu panta cot α; vârfurile rămân; un gol de buzunar își înclină pereții spre fund;
 * - pe forță brută (fără nicio rază), pe o grilă cu goluri, în ambele feluri ale golului: valorile, golul care se umple doar unde
 *   conul trece de 0 (golul ca 0) sau rămâne gol; rezultatul e deasupra stratului și are panta cel mult cot α între oricare două
 *   celule;
 * - refuzurile: unghiul în afara lui (0°, 90°), prea mult calcul (cu unghiul cel mai mare care încape);
 * - în worker (harta din Node = funcția pură pe harta decodată), apoi tăiat: un platou cu pereții înclinați, finisat, judecat de
 *   oracolul 3D, cu panta compusului cel mult cot α.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reliefInBazin } from '../../src/jobs/bazinRelief.ts';
import type { RaspunsRelief } from '../../src/jobs/calculRelief.ts';
import { hartaDinText } from '../../src/relief/harta.ts';
import { motivOperatie, motivOperatieValori, operatiePeStrat, type OperatieStrat } from '../../src/relief/operatii.ts';
import { daleDinHarta, grilaDinDale, stratDinGrila } from '../../src/relief/strat.ts';
import { incarca } from '../../src/model/incarcare.ts';
import { elementeFoaie } from '../../src/model/lume.ts';
import { VERSIUNE_SCHEMA, type Document } from '../../src/model/document.ts';
import { programDinDocument, REGIM_IMPLICIT } from '../../src/cam/job.ts';
import { IndexO, judecaTraseul } from '../oracles/relief3d.ts';
import { concat, pasi, rama, triunghiuriLume } from './ajutor-relief-finisare.ts';

type G = { readonly nx: number; readonly ny: number; readonly celula: number };
const panta = (unghi: number, umple: boolean): OperatieStrat => ({ fel: 'panta', unghi, umple });
const plin = (x: number): boolean => x === x;
const cot = (a: number): number => 1 / Math.tan((a * Math.PI) / 180);

test('pantele: o celulă singură devine un con cu panta cot α; vârfurile rămân; buzunarul își înclină pereții spre fund', () => {
  const g: G = { nx: 31, ny: 27, celula: 0.4 }, n = g.nx * g.ny, i0 = 14, j0 = 12, H = 3;
  for (const umple of [true, false]) {
    for (const a of [10, 35, 60]) {
      const v = new Float32Array(n).fill(0);
      v[j0 * g.nx + i0] = H;
      const o = operatiePeStrat(v, g, panta(a, umple)), L = cot(a);
      for (let j = 0; j < g.ny; j++) {
        for (let i = 0; i < g.nx; i++) {
          const d = Math.hypot(i - i0, j - j0) * g.celula, e = Math.max(0, H - L * d), z = o[j * g.nx + i]!;
          assert.ok(Math.abs(z - e) < 1e-5, `α ${a}, umple ${umple}: (${i}, ${j}) are ${z}, pe hârtie ${e}`);
        }
      }
    }
  }
  // Buzunarul: un platou de 6 cu un gol pătrat la 0; fundul urcă lângă pereți cu panta cot α, iar mijlocul rămâne la 0.
  const v = new Float32Array(n).fill(6);
  for (let j = 6; j < 21; j++) for (let i = 6; i < 25; i++) v[j * g.nx + i] = 0;
  const a = 12, L = cot(a), o = operatiePeStrat(v, g, panta(a, false));
  for (let j = 0; j < g.ny; j++) {
    for (let i = 0; i < g.nx; i++) {
      const k = j * g.nx + i;
      if (v[k] === 6) { assert.equal(o[k], 6, `platoul (${i}, ${j}) rămâne`); continue; }
      // Cel mai apropiat centru al platoului: dincolo de marginea golului, pe rând sau pe coloană (golul e un dreptunghi).
      const di = Math.min(i - 5, 25 - i), dj = Math.min(j - 5, 21 - j), d = Math.min(di, dj) * g.celula, e = Math.max(0, 6 - L * d);
      assert.ok(Math.abs(o[k]! - e) < 1e-5, `buzunarul (${i}, ${j}) are ${o[k]}, pe hârtie ${e}`);
    }
  }
  assert.equal(o[13 * g.nx + 15], 0, 'mijlocul buzunarului, departe de pereți, rămâne la 0');
  // Un strat sub planul zero (−2) cu un gol pătrat: golul ca 0 e o sursă și ridică vecinii lui, cât pereții îi lasă; rămas gol,
  // nu-i atinge.
  const w = new Float32Array(n).fill(-2);
  for (let j = 10; j < 15; j++) for (let i = 10; i < 15; i++) w[j * g.nx + i] = NaN;
  const a2 = 50, L2 = cot(a2), cu = operatiePeStrat(w, g, panta(a2, true)), fara = operatiePeStrat(w, g, panta(a2, false));
  for (let j = 0; j < g.ny; j++) {
    for (let i = 0; i < g.nx; i++) {
      const k = j * g.nx + i;
      if (!plin(w[k]!)) { assert.ok(!plin(cu[k]!) && !plin(fara[k]!), `golul (${i}, ${j}): nu trece de 0`); continue; }
      const di = Math.max(10 - i, 0, i - 14), dj = Math.max(10 - j, 0, j - 14), d = Math.hypot(di, dj) * g.celula;
      assert.ok(Math.abs(cu[k]! - Math.max(-2, -L2 * d)) < 1e-5, `golul ca 0: (${i}, ${j}) are ${cu[k]}, pe hârtie ${Math.max(-2, -L2 * d)}`);
      assert.equal(fara[k], -2, `golul rămas gol: (${i}, ${j})`);
    }
  }
});

test('pantele pe forță brută, pe o grilă cu goluri, în ambele feluri ale golului: valorile, golul, deasupra și panta cel mult cot α', () => {
  const g: G = { nx: 23, ny: 19, celula: 0.35 }, n = g.nx * g.ny, v = new Float32Array(n);
  let s = 777;
  const rnd = (): number => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
  for (let k = 0; k < n; k++) v[k] = rnd() < 0.35 ? NaN : Math.fround(rnd() * 5 - 1.5);
  for (const umple of [true, false]) {
    for (const a of [8, 25, 50]) {
      const o = operatiePeStrat(v, g, panta(a, umple)), L = cot(a);
      for (let p = 0; p < n; p++) {
        const ip = p % g.nx, jp = (p - ip) / g.nx;
        if (!umple && !plin(v[p]!)) { assert.ok(!plin(o[p]!), `rămâne gol: (${ip}, ${jp})`); continue; }
        let best = -Infinity;
        for (let q = 0; q < n; q++) {
          const z = plin(v[q]!) ? v[q]! : umple ? 0 : NaN;
          if (!plin(z)) continue;
          const iq = q % g.nx, jq = (q - iq) / g.nx;
          best = Math.max(best, z - L * Math.hypot(ip - iq, jp - jq) * g.celula);
        }
        if (!plin(v[p]!) && !(best > 0)) { assert.ok(!plin(o[p]!), `golul ca 0, fără con peste 0: (${ip}, ${jp}) trebuia gol, are ${o[p]}`); continue; }
        assert.ok(Math.abs(o[p]! - best) < 1e-5, `α ${a}, umple ${umple}: (${ip}, ${jp}) are ${o[p]}, pe forță brută ${best}`);
        if (plin(v[p]!)) assert.ok(o[p]! >= v[p]!, `deasupra stratului: (${ip}, ${jp})`);
      }
      for (let p = 0; p < n; p++) {
        if (!plin(o[p]!)) continue;
        for (let q = p + 1; q < n; q++) {
          if (!plin(o[q]!)) continue;
          const d = Math.hypot((p % g.nx) - (q % g.nx), Math.floor(p / g.nx) - Math.floor(q / g.nx)) * g.celula;
          assert.ok(Math.abs(o[p]! - o[q]!) <= L * d + 1e-5, `α ${a}, umple ${umple}: panta între ${p} și ${q} trece de cot α`);
        }
      }
    }
  }
});

test('pantele: refuzurile (unghiul în afara lui (0°, 90°), prea mult calcul, cu unghiul cel mai mare care încape)', () => {
  for (const a of [0, -5, 90, 95, Number.NaN]) assert.match(motivOperatie(panta(a, true)) ?? '', /unghiul/, String(a));
  assert.equal(motivOperatie(panta(1, true)), null);
  assert.equal(motivOperatie(panta(89.5, false)), null);
  // Pe 4000² de celule de 0,1 mm, un strat de la 0 la 20 mm: la 45°, pereții ajung la 20 mm (200 de celule): prea mult.
  const g: G = { nx: 4000, ny: 4000, celula: 0.1 }, v = new Float32Array(g.nx * g.ny);
  v[0] = 20;
  const m = motivOperatieValori(panta(45, true), v, g) ?? '';
  assert.match(m, /prea mult calcul.*cel mult [\d,]+°/, m);
  const x = Number(/cel mult ([\d,]+)°/.exec(m)![1]!.replace(',', '.'));
  assert.equal(motivOperatieValori(panta(x, true), v, g), null, `${x}° trece`);
  assert.notEqual(motivOperatieValori(panta(x + 0.2, true), v, g), null, `${x + 0.2}° nu trece`);
  assert.equal(motivOperatieValori(panta(45, true), new Float32Array(16).fill(3), { nx: 4, ny: 4, celula: 0.5 }), null, 'un strat plat');
});

function valori(r: RaspunsRelief, nx: number, ny: number): { readonly v: Float32Array; readonly harta: string; readonly octeti: Record<string, Uint8Array<ArrayBuffer>>; readonly amprenta: string } {
  if (!r.ok || r.tip !== 'din-imagine') assert.fail(JSON.stringify(r));
  const h = hartaDinText(r.harta);
  if (!h) assert.fail('harta');
  const d = daleDinHarta(h, (a) => r.octeti[a]);
  if (!d.ok) assert.fail('dale');
  return { v: grilaDinDale(nx, ny, d.dale), harta: r.harta, octeti: { ...r.octeti }, amprenta: r.amprenta };
}
async function strat(v: ArrayLike<number>, nx: number, ny: number): Promise<{ readonly harta: string; readonly octeti: Record<string, Uint8Array<ArrayBuffer>>; readonly amprenta: string }> {
  const s = await stratDinGrila(v, nx, ny);
  return { harta: s.text, octeti: Object.fromEntries(s.octeti), amprenta: s.amprenta };
}

/** Un platou de 5 mm pe discul de 6 mm din centrul grilei (golul în afară). */
function platou(g: G): Float32Array {
  const v = new Float32Array(g.nx * g.ny), cx = (g.nx * g.celula) / 2, cy = (g.ny * g.celula) / 2;
  for (let j = 0; j < g.ny; j++) for (let i = 0; i < g.nx; i++) v[j * g.nx + i] = Math.hypot((i + 0.5) * g.celula - cx, (j + 0.5) * g.celula - cy) <= 6 ? 5 : NaN;
  return v;
}

test('în worker: harta după pante e funcția pură pe harta decodată; refuzul, cu motivul', async () => {
  const g: G = { nx: 50, ny: 40, celula: 0.5 }, st = await strat(platou(g), g.nx, g.ny);
  const vechi = valori({ ok: true, tip: 'din-imagine', ...g, harta: st.harta, amprenta: st.amprenta, octeti: st.octeti, z: null, umbrit: { latime: 1, inaltime: 1, rgba: new Uint8ClampedArray(4) } }, g.nx, g.ny).v;
  const cere = (o: OperatieStrat) => reliefInBazin({ tip: 'operatie', ...g, strat: { mod: 'aduna', vizibil: true, harta: st.harta, octeti: { ...st.octeti } }, operatie: o });
  for (const o of [panta(20, true), panta(40, false)]) {
    const v = valori(await cere(o), g.nx, g.ny).v, p = operatiePeStrat(vechi, g, o);
    for (let k = 0; k < v.length; k++) {
      assert.equal(plin(v[k]!), plin(p[k]!), `${JSON.stringify(o)}: golul celulei ${k}`);
      if (plin(p[k]!)) assert.ok(Math.abs(v[k]! - p[k]!) <= 16 / 65535 + 1e-5, `${JSON.stringify(o)}: celula ${k}`);
    }
  }
  const r = await cere(panta(90, true));
  assert.ok(!r.ok && r.cod === 'operatie' && /unghiul/.test(r.detaliu ?? ''), JSON.stringify(r));
  // Prea mult calcul, judecat de worker după valorile stratului: un strat care urcă 200 mm, la 60°, pe 300² de celule.
  const mare: G = { nx: 300, ny: 300, celula: 0.5 }, v = new Float32Array(mare.nx * mare.ny);
  v[0] = 200;
  const sm = await strat(v, mare.nx, mare.ny);
  const r2 = await reliefInBazin({ tip: 'operatie', ...mare, strat: { mod: 'aduna', vizibil: true, harta: sm.harta, octeti: { ...sm.octeti } }, operatie: panta(60, true) });
  assert.ok(!r2.ok && r2.cod === 'operatie' && /prea mult calcul/.test(r2.detaliu ?? ''), JSON.stringify(r2).slice(0, 300));
});

/** Documentul cu relieful rotit, cu stratul dat, finisat cu bila Ø4. */
function doc(dale: string, nx: number, c: number): Document {
  const d = {
    schema: VERSIUNE_SCHEMA, rev: 0,
    piese: [{
      id: 'p',
      radacina: { tip: 'grup', id: 'g', matrice: { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }, copii: [
        { tip: 'element', id: 'r', forma: { tip: 'relief', nx, ny: nx, celula: c, straturi: [{ id: 's1', mod: 'aduna', vizibil: true, dale }] },
          matrice: { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 } },
      ] },
      operatii: [{
        id: 'f', tip: 'finisare', noduri: ['r'], scula: { numar: 2, nume: 'freza bila', diametru: 4, forma: { tip: 'bila' } }, latura: 'pe-linie',
        sens: 'urcare', adancime: 10, pas: 2, pasLateral: 1, finisare: { unghi: 0 }, urechi: null, rampa: null, intrari: null, colturi: null,
      }],
    }],
    foi: [{ id: 'f1', stoc: { latime: 200, inaltime: 150, grosime: 18 }, instante: [{ id: 'i', piesa: 'p', x: 50, y: 30, rotire: 15 }] }],
  };
  const r = incarca(d);
  if (!r.ok) assert.fail(r.motiv);
  return r.doc;
}

test('tăiat: un platou de 5 mm cu pereții înclinați la 30° (golul se umple), finisat, judecat de oracolul 3D; panta compusului cel mult cot α', async () => {
  const g: G = { nx: 48, ny: 48, celula: 0.5 }, st = await strat(platou(g), g.nx, g.ny);
  const r = await reliefInBazin({ tip: 'operatie', ...g, strat: { mod: 'aduna', vizibil: true, harta: st.harta, octeti: { ...st.octeti } }, operatie: panta(30, true) });
  const nou = valori(r, g.nx, g.ny), L = cot(30);
  // Pe hârtie: vârful rămâne 5; peretele ajunge cel mult la 5 · tan 30° de platou; panta între vecini, cel mult cot α (în cuantizare).
  let max = -Infinity;
  for (const x of nou.v) if (x > max) max = x;
  assert.ok(Math.abs(max - 5) < 1e-3, `vârful ${max}`);
  const z0 = (k: number): number => (plin(nou.v[k]!) ? nou.v[k]! : 0);
  for (let j = 0; j < g.ny; j++) {
    for (let i = 0; i + 1 < g.nx; i++) {
      const k = j * g.nx + i;
      assert.ok(Math.abs(z0(k + 1) - z0(k)) <= L * g.celula + 1e-3, `panta pe rând în (${i}, ${j})`);
      if (j + 1 < g.ny) assert.ok(Math.abs(z0(k + g.nx) - z0(k)) <= L * g.celula + 1e-3, `panta pe coloană în (${i}, ${j})`);
    }
  }
  const el = elementeFoaie(doc(nou.amprenta, g.nx, g.celula), 0).find((x) => x.nod === 'r');
  if (!el) assert.fail('relieful');
  const p = programDinDocument(doc(nou.amprenta, g.nx, g.celula), REGIM_IMPLICIT, 0, false, undefined, { [nou.amprenta]: { text: nou.harta, octeti: nou.octeti } });
  if (!p.ok) assert.fail(p.motiv);
  // Modelul: golul stratului e planul zero (ADR 0311 §7), iar vârful compusului stă la fața plăcii.
  const z = Float64Array.from(nou.v, (x) => (plin(x) ? x : 0) - max);
  const rc = { ...g, z, m: el.matrice }, f = { fel: 'bila' as const, R: 2 }, traseu = pasi(p.program.miscari, 0, 0);
  assert.ok(traseu.filter((q) => !q.rapida && q.z < -1e-9).length > 100, 'finisarea taie');
  const probleme = judecaTraseul(new IndexO(concat(triunghiuriLume(rc), rama(rc, f.R + 2)), 2), f, traseu, { podea: -12, tol: 1e-6, sub: 8 });
  assert.deepEqual(probleme.slice(0, 3), [], `scobituri (${probleme.length})`);
});
