/**
 * Relieful din vectori prin workerul reliefului (ADR 0380, felia 21.E↑a): cererea `din-vectori` dă un strat nou, cuantizat în
 * dale, cu valorile oracolului (în toleranța cuantizării); refuzurile ei sunt `forma`, cu motivul nucleului. Apoi cilindrul
 * culcat, tăiat: stratul în document, programul finisării cu bila, judecat de oracolul 3D (nicio scobitură în model, podeaua,
 * pasul pe material, rapidele).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reliefInBazin } from '../../src/jobs/bazinRelief.ts';
import type { RaspunsRelief, Vectori } from '../../src/jobs/calculRelief.ts';
import { hartaDinText } from '../../src/relief/harta.ts';
import { daleDinHarta, grilaDinDale } from '../../src/relief/strat.ts';
import { spreGrila, stratDinVectori } from '../../src/relief/vectori.ts';
import type { Contur, Varf } from '../../src/geom/conturBaza.ts';
import type { Matrice } from '../../src/geom/matrice.ts';
import { incarca } from '../../src/model/incarcare.ts';
import { elementeFoaie } from '../../src/model/lume.ts';
import type { Document } from '../../src/model/document.ts';
import { programDinDocument, REGIM_IMPLICIT } from '../../src/cam/job.ts';
import { extrudareO, inaltimeVectoriO, spinO } from '../oracles/reliefVectori.ts';
import { IndexO, judecaTraseul, materialO } from '../oracles/relief3d.ts';
import { concat, pasi, rama, triunghiuriLume } from './ajutor-relief-finisare.ts';

const L = (x: number, y: number): Varf => ({ p: { x, y }, s: { tip: 'L' } });
const A = (x: number, y: number, bulge: number): Varf => ({ p: { x, y }, s: { tip: 'A', bulge } });
const deschis = (...v: Varf[]): Contur => ({ inchis: false, varfuri: v });
const aplica = (m: Matrice, x: number, y: number): [number, number] => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f];

/** Valorile stratului întors de worker, din dalele lui (gol = NaN). */
function valori(r: RaspunsRelief, nx: number, ny: number): Float32Array {
  if (!r.ok || r.tip !== 'din-imagine') assert.fail(`stratul n-a ieșit: ${JSON.stringify(r)}`);
  const h = hartaDinText(r.harta);
  if (!h) assert.fail('harta stratului nu se citește');
  const d = daleDinHarta(h, (a) => r.octeti[a]);
  if (!d.ok) assert.fail(`dale lipsă: ${d.lipsa.join(',')}`);
  return grilaDinDale(nx, ny, d.dale);
}

function cerere(nx: number, ny: number, celula: number, m: Matrice, vectori: Vectori): Promise<RaspunsRelief> {
  const G = spreGrila(m);
  if (!G) assert.fail('matricea nu e similitudine');
  const s = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c));
  return reliefInBazin({ tip: 'din-vectori', nx, ny, celula, celulaFoaie: celula * s, spreGrila: G, vectori });
}

/** Documentul cu relieful oglindit și rotit, cu stratul dat (amprenta) și finisarea cu bila Ø4. */
function doc(dale: string): Document {
  const d = {
    schema: 32, rev: 0,
    piese: [{
      id: 'p',
      radacina: { tip: 'grup', id: 'g', matrice: { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }, copii: [
        { tip: 'element', id: 'r', forma: { tip: 'relief', nx: 64, ny: 48, celula: 0.25, straturi: [{ id: 's1', mod: 'aduna', vizibil: true, dale }] },
          matrice: { a: -1, b: 0, c: 0, d: 1, e: 16, f: 0 } },
      ] },
      operatii: [{
        id: 'f', tip: 'finisare', noduri: ['r'], scula: { numar: 2, nume: 'freza bila', diametru: 4, forma: { tip: 'bila' } }, latura: 'pe-linie',
        sens: 'urcare', adancime: 10, pas: 2, pasLateral: 1, finisare: { unghi: 0 }, urechi: null, rampa: null, intrari: null, colturi: null,
      }],
    }],
    foi: [{ id: 'f1', stoc: { latime: 200, inaltime: 150, grosime: 18 }, instante: [{ id: 'i', piesa: 'p', x: 60, y: 40, rotire: 25 }] }],
  };
  const r = incarca(d);
  if (!r.ok) assert.fail(r.motiv);
  return r.doc;
}

test('din-vectori: extrudarea și Spin-ul pe relieful rotit și oglindit, prin worker, ca oracolul (în toleranța cuantizării)', async () => {
  const el = elementeFoaie(doc('0'.repeat(64)), 0).find((e) => e.nod === 'r');
  if (!el) assert.fail('relieful lipsește');
  const m = el.matrice, nx = 64, ny = 48, c = 0.25;
  // Calea pe relief, o linie frântă în L: de la (2, 6) la (12, 6), apoi la (12, 11), în coordonatele reliefului.
  const [ax, ay] = aplica(m, 2, 6), [bx, by] = aplica(m, 12, 6), [cx, cy] = aplica(m, 12, 11);
  const profil = deschis(A(0, 0, -1), L(4, 0));
  const v: Vectori = { fel: 'extrudare', cale: deschis(L(ax, ay), L(bx, by), L(cx, cy)), profil, asezare: 'mijloc', colturi: 'ascutite', capete: 'drepte', start: 0.5, scara: 1 };
  const z = valori(await cerere(nx, ny, c, m, v), nx, ny);
  const tol = 3 / 65535 + 1e-6;
  let pline = 0;
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const [x, y] = aplica(m, (i + 0.5) * c, (j + 0.5) * c);
      const e = inaltimeVectoriO(extrudareO(x, y, { puncte: [[ax, ay], [bx, by], [cx, cy]], inchisa: false }, { latime: 4, h: (u) => Math.sqrt(Math.max(0, 4 - (u - 2) ** 2)) },
        { asezare: 'mijloc', colturi: 'ascutite', capete: 'drepte' }), 0.5, 1);
      const q = z[j * nx + i]!;
      if (Number.isNaN(e)) { assert.ok(Number.isNaN(q), `celula (${i}, ${j}) trebuia goală, are ${q}`); continue; }
      assert.ok(Math.abs(q - e) <= tol, `celula (${i}, ${j}): ${q}, oracolul ${e}`);
      pline++;
    }
  }
  assert.ok(pline > 500, `${pline}`);
  const [ox, oy] = aplica(m, 8, 6);
  const s = valori(await cerere(nx, ny, c, m, { fel: 'spin', profil: deschis(L(ox, oy + 3), L(ox + 5, oy)), sector: { de: 10, la: 200 }, start: 0, scara: 1 }), nx, ny);
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const [x, y] = aplica(m, (i + 0.5) * c, (j + 0.5) * c), e = spinO(x, y, [ox, oy], { latime: 5, h: (u) => 3 * (1 - u / 5) }, { de: 10, la: 200 }), q = s[j * nx + i]!;
      // Pe marginea sectorului și a discului, oracolul e nesigur: celulele de acolo se sar.
      const r = Math.hypot(x - ox, y - oy), t = ((Math.atan2(y - oy, x - ox) * 180) / Math.PI + 360) % 360;
      if (Math.abs(r - 5) < 1e-6 || Math.abs(t - 10) < 1e-6 || Math.abs(t - 200) < 1e-6) continue;
      if (Number.isNaN(e)) { assert.ok(Number.isNaN(q), `spin: celula (${i}, ${j}) trebuia goală, are ${q}`); continue; }
      assert.ok(Math.abs(q - e) <= 3 / 65535 + 1e-6, `spin: celula (${i}, ${j}): ${q}, oracolul ${e}`);
    }
  }
});

test('din-vectori: pe un relief mărit de 2 ori și rotit cu 90°, grila e la scara foii (celula × 2), ca partea pură', async () => {
  const m: Matrice = { a: 0, b: 2, c: -2, d: 0, e: 40, f: 5 }, nx = 64, ny = 48, c = 0.25, G = spreGrila(m);
  if (!G) assert.fail('matricea nu e similitudine');
  // Două șine paralele, cu un semicerc: pe foaie, la 6 mm una de alta, peste relief (pe foaie, x ∈ [16, 40], y ∈ [5, 37]).
  const v: Vectori = { fel: 'sine', sina1: deschis(L(20, 10), L(20, 30)), sina2: deschis(L(26, 10), L(26, 30)), profil: deschis(A(0, 0, -1), L(6, 0)),
    inaltimeSine: 'scalata', start: 0, scara: 1 };
  const z = valori(await cerere(nx, ny, c, m, v), nx, ny), pur = stratDinVectori({ nx, ny, celula: c * 2 }, G, v);
  if (!pur.ok) assert.fail(pur.motiv);
  const tol = 3 / 65535 + 1e-6, asteptat: Float32Array = pur.valori;
  let pline = 0;
  for (let k = 0; k < nx * ny; k++) {
    const a = z[k]!, b = asteptat[k]!;
    if (Number.isNaN(b)) { assert.ok(Number.isNaN(a), `celula ${k} trebuia goală`); continue; }
    assert.ok(Math.abs(a - b) <= tol, `celula ${k}: ${a}, partea pură ${b}`);
    pline++;
  }
  assert.ok(pline > 200, `doar ${pline} celule pline`);
});

test('din-vectori: refuzurile (profilul care nu e grafic, vectorii în afara reliefului, grila) sunt `forma` / `celula`, cu codul nucleului', async () => {
  const m: Matrice = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }, cale = deschis(L(1, 5), L(9, 5));
  const r1 = await cerere(20, 20, 0.5, m, { fel: 'extrudare', cale, profil: deschis(L(0, 0), L(4, 1), L(2, 2)), asezare: 'mijloc', colturi: 'ascutite', capete: 'drepte', start: 0, scara: 1 });
  assert.ok(!r1.ok && r1.cod === 'forma' && r1.detaliu === 'profil-intors', JSON.stringify(r1));
  const r2 = await cerere(20, 20, 0.5, m, { fel: 'turn', profil: deschis(A(100, 100, -1), L(104, 100)), start: 0, scara: 1 });
  assert.ok(!r2.ok && r2.cod === 'forma' && r2.detaliu === 'gol', JSON.stringify(r2));
  const r3 = await reliefInBazin({ tip: 'din-vectori', nx: 20, ny: 20, celula: 0.5, celulaFoaie: 0, spreGrila: m, vectori: { fel: 'turn', profil: deschis(A(1, 1, -1), L(5, 1)), start: 0, scara: 1 } });
  assert.ok(!r3.ok && r3.cod === 'celula', JSON.stringify(r3));
});

test('cilindrul culcat, tăiat: stratul în document, programul finisării judecat de oracolul 3D (fără scobituri, podeaua, pasul)', async () => {
  const el = elementeFoaie(doc('0'.repeat(64)), 0).find((e) => e.nod === 'r');
  if (!el) assert.fail('relieful lipsește');
  const m = el.matrice, nx = 64, ny = 48, c = 0.25;
  const [ax, ay] = aplica(m, 3, 6), [bx, by] = aplica(m, 13, 6);
  const r = await cerere(nx, ny, c, m, { fel: 'extrudare', cale: deschis(L(ax, ay), L(bx, by)), profil: deschis(A(0, 0, -1), L(8, 0)), asezare: 'mijloc', colturi: 'ascutite', capete: 'drepte', start: 0, scara: 1 });
  if (!r.ok || r.tip !== 'din-imagine') assert.fail(JSON.stringify(r));
  const v = valori(r, nx, ny);
  const p = programDinDocument(doc(r.amprenta), REGIM_IMPLICIT, 0, false, undefined, { [r.amprenta]: { text: r.harta, octeti: r.octeti } });
  if (!p.ok) assert.fail(p.motiv);
  let max = -Infinity;
  const z = Float64Array.from(v, (x) => (x === x ? x : 0));
  for (const x of z) if (x > max) max = x;
  assert.ok(Math.abs(max - 4) < 0.01, `vârful cilindrului: ${max}`);
  const rc = { nx, ny, celula: c, z: z.map((x) => x - max), m };
  const f = { fel: 'bila' as const, R: 2 };
  const ix = new IndexO(concat(triunghiuriLume(rc), rama(rc, f.R + 2)), 2);
  const traseu = pasi(p.program.miscari, 0, 0);
  const taieri = traseu.filter((q) => !q.rapida && q.z < -1e-9);
  assert.ok(taieri.length > 100, `finisarea taie (${taieri.length} pași sub fața plăcii)`);
  const probleme = judecaTraseul(ix, f, traseu, { podea: -10, tol: 1e-6, sub: 8 });
  assert.deepEqual(probleme.slice(0, 3), [], `scobituri (${probleme.length})`);
  assert.ok(Math.min(...traseu.map((q) => q.z)) >= -4 - 1e-6, 'sub fundul cilindrului');
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const q of traseu) { x0 = Math.min(x0, q.x); y0 = Math.min(y0, q.y); x1 = Math.max(x1, q.x); y1 = Math.max(y1, q.y); }
  const lemn = materialO(traseu, f, { x0: x0 - 3, y0: y0 - 3, x1: x1 + 3, y1: y1 + 3 }, 0.2, 0, 0.04);
  assert.ok(lemn.taiere <= 2 + 0.03, `o mutare intră ${lemn.taiere} mm în lemn (pasul 2)`);
  assert.equal(lemn.rapida, 0, 'o rapidă atinge lemnul');
});
