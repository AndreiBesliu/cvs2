/**
 * Sculptura reliefului (ADR 0381, feliile 22.A↑a–b), pe hârtie, față de oracolul din `test/oracles/sculptura.ts`:
 * - adaugă pe un strat gol care adună: h · t · f(d / R) pe fiecare cădere, cu d distanța exactă la tușă; dincolo de rază, gol;
 * - învelitoarea: tușa dusă înainte și înapoi dă aceleași valori ca dusă o dată; un clic e un disc;
 * - scoate pe un strat care înlocuiește: golul rămâne gol (și la adaugă);
 * - netezește treapta verticală: media pe pătratul (2k + 1)², H · clamp(i0 − i + k, 0, 2k + 1) / (2k + 1), ponderată cu α; o
 *   constantă rămâne exact constantă;
 * - dalele: o tușă peste granița dintre dale schimbă exact dalele atinse și citește doar dalele lor și vecinele;
 * - harta după tușă: intrările neatinse rămân (aceeași amprentă), o dală atinsă dar neschimbată rămâne, doar dalele noi au octeți;
 * - în worker: harta = funcția pură cuantizată; octeții doar ai dalelor citite ajung; un strat nou, gol; refuzurile;
 * - tăiat: un strat sculptat (adaugă, apoi netezește), finisat, judecat de oracolul 3D.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reliefInBazin } from '../../src/jobs/bazinRelief.ts';
import type { RaspunsRelief } from '../../src/jobs/calculRelief.ts';
import { programDinDocument, REGIM_IMPLICIT } from '../../src/cam/job.ts';
import { VERSIUNE_SCHEMA, type Document, type ModRelief } from '../../src/model/document.ts';
import { incarca } from '../../src/model/incarcare.ts';
import { elementeFoaie } from '../../src/model/lume.ts';
import { cuantizeaza, citeste, valoriDala } from '../../src/relief/dala.ts';
import { dale as numarDale } from '../../src/relief/grila.ts';
import { hartaDinText } from '../../src/relief/harta.ts';
import {
  aplicaTusa, cadere, citireDale, hartaDupaTusa, hartaGoala, kNetezire, motivTusa,
  type Cadere, type Pensula, type TusaDate,
} from '../../src/relief/sculptura.ts';
import { daleDinHarta, grilaDinDale, stratDinGrila } from '../../src/relief/strat.ts';
import { IndexO, judecaTraseul } from '../oracles/relief3d.ts';
import { adaugaO, cadereO, distantaTusaO, kNetezireO, ponderaO, treaptaNetezitaO } from '../oracles/sculptura.ts';
import { concat, pasi, rama, triunghiuriLume } from './ajutor-relief-finisare.ts';

type G = { readonly nx: number; readonly ny: number; readonly celula: number };
const CADERI_TOATE: readonly Cadere[] = ['neteda', 'sferica', 'liniara', 'plata'];
const pensula = (p: Partial<Pensula>): Pensula => ({ fel: 'adauga', raza: 3, taria: 1, inaltime: 2, cadere: 'neteda', spre: 'dedesubt', ...p });
const plin = (x: number): boolean => x === x;

/** Sursa unei grile întregi (j în sus): dala k, citită din grilă. */
function sursa(v: ArrayLike<number>, g: G) {
  const { tx } = numarDale(g.nx, g.ny);
  return { strat: (k: number): Float32Array => valoriDala(v, g.nx, g.ny, k % tx, Math.floor(k / tx)) };
}

/** Valorile după tușă, pe toată grila (celulele neatinse, cele de dinainte). */
function dupa(v: ArrayLike<number>, g: G, d: TusaDate, sub?: (k: number) => Float32Array): Float32Array {
  const t = aplicaTusa(g, d, { ...sursa(v, g), ...(sub ? { sub } : {}) });
  const out = Float32Array.from(v), { tx } = numarDale(g.nx, g.ny);
  for (const [k, nou] of t.dale()) {
    const ti = k % tx, tj = Math.floor(k / tx);
    for (let b = 0; b < 256; b++) for (let a = 0; a < 256; a++) {
      const i = ti * 256 + a, j = tj * 256 + b;
      if (i < g.nx && j < g.ny) out[j * g.nx + i] = nou[b * 256 + a]!;
    }
  }
  return out;
}

const centru = (i: number, c: number): number => (i + 0.5) * c;

test('căderile: f(0) = 1, f(1) = 0, valorile de pe hârtie; k-ul netezirii', () => {
  for (const c of CADERI_TOATE) {
    assert.equal(cadere(c, 1), 0, c);
    assert.equal(cadere(c, 1.5), 0, c);
    for (const u of [0, 0.1, 0.25, 0.5, 0.7, 0.99]) assert.ok(Math.abs(cadere(c, u) - cadereO(c, u)) < 1e-15, `${c} ${u}`);
  }
  for (const [R, c] of [[10, 2.5], [0.3, 0.5], [3, 0.5], [500, 0.1], [1.24, 0.5], [1.26, 0.5]] as const) assert.equal(kNetezire(R, c), kNetezireO(R, c), `${R} ${c}`);
  // R / 2c cu jumătatea exactă: rotunjit la cel mai apropiat întreg, în sus (otrava S04 a scăpat fără ele).
  assert.deepEqual([kNetezire(7.5, 2.5), kNetezire(1.75, 0.5), kNetezire(12.5, 2.5)], [2, 2, 3]);
});

test('adaugă pe un strat gol care adună: h · t · f(d / R), d distanța exactă la tușă, pe fiecare cădere; dincolo de rază, gol', () => {
  const g: G = { nx: 44, ny: 30, celula: 0.5 }, gol = new Float32Array(g.nx * g.ny).fill(NaN);
  const puncte = [3.1, 7.23, 16.4, 7.23, 18.2, 11.9];
  for (const c of CADERI_TOATE) {
    const p = pensula({ raza: 3, taria: 0.8, inaltime: 2, cadere: c });
    const v = dupa(gol, g, { pensula: p, mod: 'aduna', puncte });
    let atinse = 0;
    for (let j = 0; j < g.ny; j++) for (let i = 0; i < g.nx; i++) {
      const d = distantaTusaO(centru(i, g.celula), centru(j, g.celula), puncte);
      const e = adaugaO(null, true, 1, 2, 0.8, c, d, 3), x = v[j * g.nx + i]!;
      if (e === null) { assert.ok(!plin(x), `${c} (${i}, ${j}) d = ${d}: gol, nu ${x}`); continue; }
      atinse++;
      assert.ok(Math.abs(x - e) <= 1e-6, `${c} (${i}, ${j}) d = ${d}: ${x}, pe hârtie ${e}`);
    }
    assert.ok(atinse > 300, `${c}: ${atinse} celule`);
  }
});

test('învelitoarea: tușa dusă înainte și înapoi dă aceleași valori; un clic e un disc; scoate e opusul', () => {
  const g: G = { nx: 40, ny: 40, celula: 0.5 }, gol = new Float32Array(g.nx * g.ny).fill(NaN);
  const p = pensula({ raza: 2.6, taria: 1, inaltime: 1.5 });
  const o = dupa(gol, g, { pensula: p, mod: 'aduna', puncte: [4, 5.1, 15, 12] });
  const de3 = dupa(gol, g, { pensula: p, mod: 'aduna', puncte: [4, 5.1, 15, 12, 4, 5.1, 15, 12, 9.5, 8.55] });
  for (let k = 0; k < o.length; k++) {
    assert.equal(plin(o[k]!), plin(de3[k]!), `celula ${k}`);
    if (plin(o[k]!)) assert.ok(Math.abs(o[k]! - de3[k]!) <= 1e-6, `celula ${k}: ${o[k]} față de ${de3[k]}`);
  }
  const disc = dupa(gol, g, { pensula: p, mod: 'aduna', puncte: [10, 10] });
  const scos = dupa(gol, g, { pensula: { ...p, fel: 'scoate' }, mod: 'scade', puncte: [10, 10] });
  for (let j = 0; j < g.ny; j++) for (let i = 0; i < g.nx; i++) {
    const d = Math.hypot(centru(i, 0.5) - 10, centru(j, 0.5) - 10), e = adaugaO(null, true, 1, 1.5, 1, 'neteda', d, 2.6);
    const x = disc[j * g.nx + i]!, y = scos[j * g.nx + i]!;
    if (e === null) { assert.ok(!plin(x) && !plin(y), `(${i}, ${j})`); continue; }
    assert.ok(Math.abs(x - e) <= 1e-6 && Math.abs(y + e) <= 1e-6, `(${i}, ${j}): ${x}, ${y}, pe hârtie ±${e}`);
  }
  // Pe cercul razei, exact (d = R), pensula nu mai pune (f(1) = 0, iar celula nu e atinsă): un clic în centrul unei celule de 1 mm,
  // cu R = 2 și căderea plată, atinge doar cele 9 celule cu d < 2, nu și cele 4 de la d = 2 (otrava S09 a scăpat fără el).
  const g1: G = { nx: 21, ny: 21, celula: 1 }, gol1 = new Float32Array(g1.nx * g1.ny).fill(NaN);
  const cerc = dupa(gol1, g1, { pensula: pensula({ raza: 2, cadere: 'plata', inaltime: 1 }), mod: 'aduna', puncte: [10.5, 10.5] });
  assert.equal(cerc.reduce((n, x) => (plin(x) ? n + 1 : n), 0), 9);
  assert.ok(!plin(cerc[10 * g1.nx + 12]!) && !plin(cerc[12 * g1.nx + 10]!), 'd = R rămâne gol');
});

test('pe un strat care înlocuiește, golul rămâne gol la adaugă și la scoate; valorile primesc ± h · α', () => {
  const g: G = { nx: 30, ny: 20, celula: 1 }, v = new Float32Array(g.nx * g.ny);
  for (let j = 0; j < g.ny; j++) for (let i = 0; i < g.nx; i++) v[j * g.nx + i] = i < 15 ? 3 + 0.1 * j : NaN;
  const puncte = [6, 10, 24, 10];
  for (const fel of ['adauga', 'scoate'] as const) {
    const r = dupa(v, g, { pensula: pensula({ fel, raza: 4, taria: 0.6, inaltime: 2.5, cadere: 'liniara' }), mod: 'inlocuieste', puncte });
    for (let j = 0; j < g.ny; j++) for (let i = 0; i < g.nx; i++) {
      const z0 = v[j * g.nx + i]!, x = r[j * g.nx + i]!;
      const d = distantaTusaO(centru(i, 1), centru(j, 1), puncte);
      const e = adaugaO(plin(z0) ? z0 : null, false, fel === 'adauga' ? 1 : -1, 2.5, 0.6, 'liniara', d, 4);
      if (e === null) { assert.ok(!plin(x), `${fel} (${i}, ${j}): golul rămâne gol, nu ${x}`); continue; }
      assert.ok(Math.abs(x - e) <= 2e-6, `${fel} (${i}, ${j}): ${x}, pe hârtie ${e}`);
    }
  }
});

test('netezește treapta: media pe pătrat, H · clamp(i0 − i + k, 0, 2k + 1) / (2k + 1), ponderată cu α; o constantă rămâne exact', () => {
  // Relieful de probă al e2e: 64 × 32 de celule de 2,5 mm, coloanele 0–31 la 5 mm, restul la 0; tușa pe treaptă (x = 80).
  const g: G = { nx: 64, ny: 32, celula: 2.5 }, v = new Float32Array(g.nx * g.ny);
  for (let j = 0; j < g.ny; j++) for (let i = 0; i < g.nx; i++) v[j * g.nx + i] = i < 32 ? 5 : 0;
  const puncte = [80, 20, 80, 60], k = kNetezireO(10, 2.5);
  assert.equal(k, 2);
  const plata = dupa(v, g, { pensula: pensula({ fel: 'netezeste', raza: 10, taria: 1, cadere: 'plata' }), mod: 'aduna', puncte });
  for (let j = 0; j < g.ny; j++) {
    const d = distantaTusaO(80, centru(j, 2.5), puncte);
    for (let i = 26; i < 38; i++) {
      const di = distantaTusaO(centru(i, 2.5), centru(j, 2.5), puncte), x = plata[j * g.nx + i]!;
      const e: number = di < 10 ? treaptaNetezitaO(5, 32, k, i) : v[j * g.nx + i]!;
      assert.equal(x, e, `(${i}, ${j}) d = ${d}: ${x}, pe hârtie ${e}`);
    }
  }
  // Rândul din mijloc, pe hârtie: coloanele 29…34 dau 5, 4, 3, 2, 1, 0.
  assert.deepEqual([29, 30, 31, 32, 33, 34].map((i) => plata[16 * g.nx + i]), [5, 4, 3, 2, 1, 0]);
  // Cu căderea netedă și tăria 0,7, fiecare celulă e ẑ + α · (m − ẑ).
  const neted = dupa(v, g, { pensula: pensula({ fel: 'netezeste', raza: 10, taria: 0.7, cadere: 'neteda' }), mod: 'aduna', puncte });
  let atinse = 0;
  for (let j = 0; j < g.ny; j++) for (let i = 26; i < 38; i++) {
    const di = distantaTusaO(centru(i, 2.5), centru(j, 2.5), puncte), z0 = v[j * g.nx + i]!, x = neted[j * g.nx + i]!;
    const a = ponderaO(0.7, 'neteda', di, 10), e: number = di < 10 ? z0 + a * (treaptaNetezitaO(5, 32, k, i) - z0) : z0;
    if (di < 10 && a > 0 && treaptaNetezitaO(5, 32, k, i) !== z0) atinse++;
    assert.ok(Math.abs(x - e) <= 2e-6, `(${i}, ${j}): ${x}, pe hârtie ${e}`);
  }
  assert.ok(atinse > 60, `${atinse} celule schimbate`);
  // O constantă: m e exact constanta (suma de multipli ai unui Float32 e exactă), deci nimic nu se mișcă.
  const cst = new Float32Array(g.nx * g.ny).fill(3.7);
  const c2 = dupa(cst, g, { pensula: pensula({ fel: 'netezeste', raza: 17, taria: 0.9, cadere: 'sferica' }), mod: 'inlocuieste', puncte: [10, 10, 150, 70] });
  assert.ok(c2.every((x) => x === Math.fround(3.7)), 'constanta rămâne exact');
});

test('netezirea sare golul pe un strat care nu adună și îl citește ca 0 pe unul care adună', () => {
  const g: G = { nx: 20, ny: 12, celula: 1 }, v = new Float32Array(g.nx * g.ny);
  for (let j = 0; j < g.ny; j++) for (let i = 0; i < g.nx; i++) v[j * g.nx + i] = i < 10 ? 4 : NaN;
  const d: Omit<TusaDate, 'mod'> = { pensula: pensula({ fel: 'netezeste', raza: 4, taria: 1, cadere: 'plata' }), puncte: [10, 0, 10, 12] };
  const sare = dupa(v, g, { ...d, mod: 'jos' }), zero = dupa(v, g, { ...d, mod: 'aduna' });
  for (let j = 2; j < 10; j++) {
    for (let i = 7; i < 14; i++) {
      const s = sare[j * g.nx + i]!, z = zero[j * g.nx + i]!;
      if (i < 10) assert.equal(s, 4, `sare (${i}, ${j})`); else assert.ok(!plin(s), `sare (${i}, ${j}) gol`);
      // k = 2: pe coloana i, câte coloane < 10 din [i − 2, i + 2], din 5, ori 4; un gol care iese exact 0 rămâne gol.
      const e = treaptaNetezitaO(4, 10, 2, i);
      if (i >= 10 && e === 0) assert.ok(!plin(z), `ca 0 (${i}, ${j}): golul rămâne gol, nu ${z}`);
      else assert.ok(Math.abs(z - e) <= 1e-6, `ca 0 (${i}, ${j}): ${z}, pe hârtie ${e}`);
    }
  }
});

test('dalele: o tușă peste granița dintre dale schimbă exact dalele atinse și le citește doar pe ele și vecinele lor', () => {
  const g: G = { nx: 600, ny: 300, celula: 1 }, v = new Float32Array(g.nx * g.ny).fill(1);
  const t = aplicaTusa(g, { pensula: pensula({ raza: 6 }), mod: 'aduna', puncte: [240, 100, 270, 104] }, sursa(v, g));
  assert.deepEqual([...t.dale().keys()].sort((a, b) => a - b), [0, 1]);
  assert.deepEqual([...t.citite()].sort((a, b) => a - b), [0, 1]);
  // Netezirea citește și pătratul de ±k (aici 3) din jurul celulelor atinse: tușa atinge doar dala 0 (până la coloana 254), dar
  // media coloanei 254 citește coloanele 251…257, deci și dala 1.
  const n = aplicaTusa(g, { pensula: pensula({ fel: 'netezeste', raza: 6 }), mod: 'aduna', puncte: [230, 100, 249, 100] }, sursa(v, g));
  assert.deepEqual([[...n.dale().keys()], [...n.citite()].sort((a, b) => a - b)], [[0], [0, 1]]);
  // Granița: valorile de o parte și de alta, ca pe hârtie.
  const nou0 = t.dale().get(0)!, nou1 = t.dale().get(1)!;
  for (const [nou, i] of [[nou0, 255], [nou1, 256]] as const) {
    const a = i % 256, d = distantaTusaO(i + 0.5, 100.5, [240, 100, 270, 104]);
    assert.ok(Math.abs(nou[100 * 256 + a]! - (1 + 2 * cadereO('neteda', d / 6))) <= 1e-6, `celula ${i}`);
  }
});

test('marginile pensulei și ale tușei, cu motivul', () => {
  const ok: TusaDate = { pensula: pensula({}), mod: 'aduna', puncte: [1, 1, 2, 2] };
  assert.equal(motivTusa(ok, 0.5), null);
  const rele: Array<[Partial<Pensula> | null, readonly number[], RegExp]> = [
    [{ raza: 0.2 }, [1, 1], /raza/], [{ raza: 300 }, [1, 1], /raza/], [{ taria: 0 }, [1, 1], /tăria/], [{ taria: 1.2 }, [1, 1], /tăria/],
    [{ inaltime: 0 }, [1, 1], /înălțimea/], [{ inaltime: 2000 }, [1, 1], /înălțimea/], [null, [], /punct/], [null, [1, 2, 3], /punct/],
    [null, [1, NaN], /punct/], [{ fel: 'altceva' as Pensula['fel'] }, [1, 1], /pensula/], [{ cadere: 'x' as Cadere }, [1, 1], /căderea/],
    [{ spre: 'x' as Pensula['spre'] }, [1, 1], /ștergerea/],
  ];
  for (const [p, puncte, re] of rele) {
    const m = motivTusa({ pensula: pensula(p ?? {}), mod: 'aduna', puncte }, 0.5);
    assert.ok(m !== null && re.test(m), `${JSON.stringify(p)} ${JSON.stringify(puncte)}: ${m}`);
  }
  assert.ok(/punct/.test(motivTusa({ pensula: pensula({}), mod: 'aduna', puncte: Array<number>(40_002).fill(1) }, 0.5) ?? ''));
  assert.ok(/mod/.test(motivTusa({ pensula: pensula({}), mod: 'altul' as ModRelief, puncte: [1, 1] }, 0.5) ?? ''));
});

async function strat(v: ArrayLike<number>, nx: number, ny: number) {
  const s = await stratDinGrila(v, nx, ny);
  return { text: s.text, harta: s.harta, octeti: Object.fromEntries(s.octeti), amprenta: s.amprenta, dale: s.dale };
}

test('harta după tușă: intrările neatinse rămân, o dală atinsă dar neschimbată rămâne, doar dalele noi au octeți', async () => {
  const g: G = { nx: 520, ny: 300, celula: 1 }, v = new Float32Array(g.nx * g.ny);
  for (let j = 0; j < g.ny; j++) for (let i = 0; i < g.nx; i++) v[j * g.nx + i] = i < 300 ? 0.01 * (i % 17) : 2;
  const st = await strat(v, g.nx, g.ny);
  const cit = citireDale(st.harta, (a) => st.octeti[a]);
  const t = aplicaTusa(g, { pensula: pensula({ raza: 5 }), mod: 'aduna', puncte: [60, 60, 90, 70] }, { strat: cit.dala });
  const r = await hartaDupaTusa(st.harta, cit.dala, t.dale());
  assert.deepEqual(r.schimbate, [0]);
  assert.deepEqual(Object.keys(r.octeti), [r.harta.dale[0]]);
  for (let k = 1; k < st.harta.dale.length; k++) assert.equal(r.harta.dale[k], st.harta.dale[k], `dala ${k}`);
  assert.notEqual(r.amprenta, st.amprenta);
  // Valorile din octeții noi sunt cele ale tușei, în cuantizare.
  const d = daleDinHarta(r.harta, (a) => r.octeti[a] ?? st.octeti[a]);
  if (!d.ok) assert.fail(d.lipsa.join());
  const citit = grilaDinDale(g.nx, g.ny, d.dale), nou0 = t.dale().get(0)!;
  for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) assert.ok(Math.abs(citit[j * g.nx + i]! - nou0[j * 256 + i]!) <= 3 / 65534, `(${i}, ${j})`);
  // Pe dala constantă (2), netezirea o atinge fără s-o schimbe: harta rămâne aceeași.
  const n = aplicaTusa(g, { pensula: pensula({ fel: 'netezeste', raza: 5 }), mod: 'aduna', puncte: [420, 200, 440, 210] }, { strat: cit.dala });
  assert.ok(n.dale().size > 0);
  const rn = await hartaDupaTusa(st.harta, cit.dala, n.dale());
  assert.deepEqual([rn.schimbate, Object.keys(rn.octeti), rn.amprenta], [[], [], st.amprenta]);
  // O dală atinsă cu golurile ei neschimbate rămâne aceeași (NaN nu e egal cu el însuși: otrava S24); una golită de tot devine
  // goală în hartă (null), nu constanta 0 (otrava S25).
  const cuGol = Float32Array.from(cit.dala(1)), golita = new Float32Array(65_536).fill(NaN);
  cuGol[5] = NaN;
  const vechi = (k: number): Float32Array => (k === 1 ? cuGol : cit.dala(k));
  const rg = await hartaDupaTusa(st.harta, vechi, new Map([[1, Float32Array.from(cuGol)]]));
  assert.deepEqual([rg.schimbate, rg.amprenta], [[], st.amprenta]);
  const rgol = await hartaDupaTusa(st.harta, cit.dala, new Map([[2, golita]]));
  assert.deepEqual([rgol.schimbate, rgol.harta.dale[2], Object.keys(rgol.octeti)], [[2], null, []]);
  // O dală schimbată sub pasul cuantizării (valorile în Float32 altele, octeții cuantizați aceiași) nu e schimbată: harta și
  // amprenta rămân, `schimbate` e gol (recenzia lui 22.A↑a–c). Dala 0 a stratului, cu o valoare mutată cu 10⁻⁶ mm (sub pas).
  const sub = Float32Array.from(cit.dala(0));
  sub[1000] = Math.fround(sub[1000]! + 1e-6);
  assert.notEqual(sub[1000], cit.dala(0)[1000]);
  const rs = await hartaDupaTusa(st.harta, cit.dala, new Map([[0, sub]]));
  assert.deepEqual([rs.schimbate, Object.keys(rs.octeti), rs.amprenta], [[], [], st.amprenta]);
  // Un strat nou: harta goală.
  const h0 = hartaGoala(g.nx, g.ny);
  assert.deepEqual([h0.nx, h0.ny, h0.dale.length, h0.dale.every((x) => x === null)], [520, 300, 6, true]);
});

const valoriRaspuns = (r: RaspunsRelief, nx: number, ny: number, octeti: Record<string, Uint8Array<ArrayBuffer>> = {}) => {
  if (!r.ok || r.tip !== 'strat') throw new Error(JSON.stringify(r));
  const h = hartaDinText(r.harta);
  if (!h) throw new Error('harta');
  const d = daleDinHarta(h, (a) => r.octeti[a] ?? octeti[a]);
  if (!d.ok) throw new Error(d.lipsa.join());
  return { v: grilaDinDale(nx, ny, d.dale), r };
};

test('în worker: harta e funcția pură cuantizată, cu octeții doar ai dalelor citite; un strat nou; refuzurile', async () => {
  const g: G = { nx: 700, ny: 600, celula: 0.5 }, v = new Float32Array(g.nx * g.ny), { tx } = numarDale(g.nx, g.ny);
  for (let j = 0; j < g.ny; j++) for (let i = 0; i < g.nx; i++) v[j * g.nx + i] = 1 + 0.002 * i + 0.001 * j;
  const st = await strat(v, g.nx, g.ny);
  const date: TusaDate = { pensula: pensula({ fel: 'netezeste', raza: 4, taria: 0.9 }), mod: 'aduna', puncte: [20, 20, 60, 30.25, 70, 80] };
  const cit = citireDale(st.harta, (a) => st.octeti[a]);
  const pur = aplicaTusa(g, date, { strat: cit.dala });
  // Doar octeții dalelor citite de tușă.
  const octeti: Record<string, Uint8Array<ArrayBuffer>> = {};
  for (const k of pur.citite()) { const e = st.harta.dale[k]; if (typeof e === 'string') octeti[e] = st.octeti[e]!; }
  assert.ok(Object.keys(octeti).length < Object.keys(st.octeti).length, 'nu toate dalele');
  const { v: w, r } = valoriRaspuns(await reliefInBazin({ tip: 'sculptura', ...g, strat: { mod: 'aduna', vizibil: true, harta: st.text, octeti }, straturi: [], tusa: date }), g.nx, g.ny, st.octeti);
  if (!r.ok || r.tip !== 'strat') assert.fail();
  const asteptat = await hartaDupaTusa(st.harta, cit.dala, pur.dale());
  assert.equal(r.amprenta, asteptat.amprenta, 'harta din worker = funcția pură');
  assert.deepEqual(Object.keys(r.octeti).sort(), Object.keys(asteptat.octeti).sort());
  for (const [k, nou] of pur.dale()) {
    const ti = k % tx, tj = Math.floor(k / tx);
    for (let b = 0; b < 256; b++) for (let a = 0; a < 256; a++) {
      const i = ti * 256 + a, j = tj * 256 + b;
      if (i >= g.nx || j >= g.ny) continue;
      assert.ok(Math.abs(w[j * g.nx + i]! - nou[b * 256 + a]!) <= 2 / 65534, `(${i}, ${j})`);
    }
  }
  // Un strat nou (gol): adaugă cu căderea plată dă exact h în rază.
  const { v: n } = valoriRaspuns(await reliefInBazin({ tip: 'sculptura', ...g, strat: null, straturi: [], tusa: { pensula: pensula({ raza: 3, cadere: 'plata', inaltime: 1.25 }), mod: 'aduna', puncte: [50, 50] } }), g.nx, g.ny);
  for (let j = 0; j < g.ny; j++) for (let i = 0; i < g.nx; i++) {
    const d = Math.hypot(centru(i, 0.5) - 50, centru(j, 0.5) - 50), x = n[j * g.nx + i]!;
    assert.ok(d < 3 ? x === 1.25 : !plin(x), `(${i}, ${j}) d = ${d}: ${x}`);
  }
  // Refuzurile: o pensulă greșită, octeții lipsă.
  const rau = await reliefInBazin({ tip: 'sculptura', ...g, strat: null, straturi: [], tusa: { ...date, pensula: pensula({ raza: 0.1 }) } });
  assert.ok(!rau.ok && rau.cod === 'sculptura' && /raza/.test(rau.detaliu ?? ''), JSON.stringify(rau));
  const lipsa = await reliefInBazin({ tip: 'sculptura', ...g, strat: { mod: 'aduna', vizibil: true, harta: st.text, octeti: {} }, straturi: [], tusa: date });
  assert.ok(!lipsa.ok && lipsa.cod === 'dale-lipsa', JSON.stringify(lipsa));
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

test('tăiat: un strat sculptat (adaugă cu căderea sferică, apoi netezește), finisat, judecat de oracolul 3D', async () => {
  const g: G = { nx: 48, ny: 48, celula: 0.5 }, gol = new Float32Array(g.nx * g.ny).fill(NaN);
  const p0 = pensula({ raza: 5, inaltime: 5, cadere: 'sferica' });
  const r1 = valoriRaspuns(await reliefInBazin({ tip: 'sculptura', ...g, strat: null, straturi: [], tusa: { pensula: p0, mod: 'aduna', puncte: [6, 12, 18, 12] } }), g.nx, g.ny);
  if (!r1.r.ok || r1.r.tip !== 'strat') assert.fail();
  // Pe hârtie: cu căderea sferică și h = R, secțiunea e semicercul de rază 5 (vârful 5 pe linie).
  const varf = r1.v[24 * g.nx + 24]!;
  assert.ok(Math.abs(varf - 5 * Math.sqrt(1 - (0.25 / 5) ** 2)) < 1e-3, `vârful ${varf}`);
  const r2 = valoriRaspuns(await reliefInBazin({
    tip: 'sculptura', ...g, strat: { mod: 'aduna', vizibil: true, harta: r1.r.harta, octeti: { ...r1.r.octeti } }, straturi: [],
    tusa: { pensula: pensula({ fel: 'netezeste', raza: 4, taria: 1 }), mod: 'aduna', puncte: [12, 4, 12, 20] },
  }), g.nx, g.ny, r1.r.octeti);
  if (!r2.r.ok || r2.r.tip !== 'strat') assert.fail();
  const octeti = { ...r1.r.octeti, ...r2.r.octeti };
  const D = doc(r2.r.amprenta, g.nx, g.celula), el = elementeFoaie(D, 0).find((x) => x.nod === 'r');
  if (!el) assert.fail('relieful');
  const pr = programDinDocument(D, REGIM_IMPLICIT, 0, false, undefined, { [r2.r.amprenta]: { text: r2.r.harta, octeti } });
  if (!pr.ok) assert.fail(pr.motiv);
  let max = -Infinity;
  for (const x of r2.v) if (x > max) max = x;
  const z = Float64Array.from(r2.v, (x) => (plin(x) ? x : 0) - max);
  const rc = { ...g, z, m: el.matrice }, f = { fel: 'bila' as const, R: 2 };
  const traseu = pasi(pr.program.miscari, 0, 0);
  assert.ok(traseu.filter((q) => !q.rapida && q.z < -1e-9).length > 100, 'finisarea taie');
  const probleme = judecaTraseul(new IndexO(concat(triunghiuriLume(rc), rama(rc, f.R + 2)), 2), f, traseu, { podea: -12, tol: 1e-6, sub: 8 });
  assert.deepEqual(probleme.slice(0, 3), [], `scobituri (${probleme.length})`);
});

test('dalele cuantizate citite de citireDale sunt cele din hartă (golul, constanta, codurile)', async () => {
  const v = new Float32Array(300 * 10);
  for (let k = 0; k < v.length; k++) v[k] = k % 300 < 256 ? 1.5 : 0.1 * (k % 7);
  const st = await strat(v, 300, 10);
  const c = citireDale(st.harta, (a) => st.octeti[a]);
  assert.deepEqual(Array.from(c.dala(0).subarray(0, 3)), [1.5, 1.5, 1.5]);
  assert.ok(!plin(c.dala(0)[10 * 256]!), 'rândul 10 e în afara grilei: gol');
  const d1 = st.dale[1]!;
  assert.deepEqual(Array.from(c.dala(1).subarray(0, 44)), Array.from(citeste(d1).subarray(0, 44)));
  const lipsa = citireDale(st.harta, () => undefined);
  assert.ok(!plin(lipsa.dala(1)[0]!));
  assert.deepEqual([...lipsa.lipsa()], [st.harta.dale[1]]);
  assert.equal(cuantizeaza(Float32Array.from(c.dala(0).subarray(0, 256))).fel, 'constanta');
});
