/**
 * Estomparea (ADR 0325 §5, felia 19.1↑h-2): un strat-mască, în modul „înmulțește”, cu valori în [0, 1] pe toată grila, pus
 * deasupra stratului de estompat. Întreg (1) la primul reper, șters (0) la al doilea; „Întoarce” dă 1 − t. Pe hârtie:
 * - liniară între două puncte de pe foaie: 1 − t, cu t proiecția centrului celulei pe AB, tăiată la [0, 1] (și pe un relief rotit
 *   și oglindit, cu centrul celulei dus pe foaie);
 * - radială: 1 până la raza plină, liniar spre 0 la rază, 0 dincolo;
 * - între două contururi (regiunile par-impar, distanța exactă la fiecare): d₂ / (d₁ + d₂) între ele; dincolo, valoarea reperului
 *   de partea aceea. Pe cercuri concentrice, (b − r) / (b − a), și întors cu ordinea; pe cercuri separate, 1 în primul, 0 în al
 *   doilea, raportul distanțelor în rest; două regiuni care se suprapun doar în parte, sau una fără nicio celulă, se refuză;
 * - în compus, „înmulțește” coboară relieful de sub mască spre planul zero: un platou de 4 devine 4 · masca.
 * Apoi în worker (harta din Node = funcția pură) și tăiat: platoul estompat liniar, finisat, judecat de oracolul 3D.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Contur } from '../../src/geom/conturBaza.ts';
import type { Matrice } from '../../src/geom/matrice.ts';
import { reliefInBazin } from '../../src/jobs/bazinRelief.ts';
import type { RaspunsRelief } from '../../src/jobs/calculRelief.ts';
import { compune } from '../../src/relief/compunere.ts';
import { mascaContururi, mascaEstompare, motivEstompare, type Estompare } from '../../src/relief/estompare.ts';
import { hartaDinText } from '../../src/relief/harta.ts';
import { daleDinHarta, grilaDinDale, stratDinGrila } from '../../src/relief/strat.ts';
import { incarca } from '../../src/model/incarcare.ts';
import { elementeFoaie } from '../../src/model/lume.ts';
import { VERSIUNE_SCHEMA, type Document } from '../../src/model/document.ts';
import { programDinDocument, REGIM_IMPLICIT } from '../../src/cam/job.ts';
import { IndexO, judecaTraseul } from '../oracles/relief3d.ts';
import { concat, pasi, rama, triunghiuriLume } from './ajutor-relief-finisare.ts';

type G = { readonly nx: number; readonly ny: number; readonly celula: number };
const I: Matrice = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const B = Math.SQRT2 - 1;
const cerc = (cx: number, cy: number, R: number): Contur => ({
  inchis: true, varfuri: [[R, 0], [0, R], [-R, 0], [0, -R]].map(([x, y]) => ({ p: { x: cx + x!, y: cy + y! }, s: { tip: 'A' as const, bulge: B } })),
});
function mat(grade: number, s: number, oglinda: boolean, e: number, f: number): Matrice {
  const t = (grade * Math.PI) / 180, co = Math.cos(t), si = Math.sin(t), o = oglinda ? -1 : 1;
  return { a: s * co * o, b: s * si * o, c: -s * si, d: s * co, e, f };
}
const aplica = (m: Matrice, x: number, y: number): [number, number] => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f];
const tai = (t: number): number => (t < 0 ? 0 : t > 1 ? 1 : t);

/** Fiecare celulă a grilei față de valoarea de pe hârtie din centrul ei (pe foaie, cu matricea m). */
function peHartie(v: Float32Array, g: G, m: Matrice, e: (x: number, y: number) => number, ce: string): void {
  for (let j = 0; j < g.ny; j++) {
    for (let i = 0; i < g.nx; i++) {
      const [x, y] = aplica(m, (i + 0.5) * g.celula, (j + 0.5) * g.celula), z = v[j * g.nx + i]!, w = e(x, y);
      assert.ok(z >= 0 && z <= 1 && Math.abs(z - w) < 1e-6, `${ce}: (${i}, ${j}) are ${z}, pe hârtie ${w}`);
    }
  }
}

test('liniară și radială, pe hârtie, pe relieful drept și pe cel rotit și oglindit; „Întoarce”', () => {
  const g: G = { nx: 40, ny: 30, celula: 0.5 };
  for (const m of [I, mat(35, 1.25, true, 60, 12), mat(-20, 0.8, false, 10, 40)]) {
    const a = { x: m.e + 3, y: m.f + 4 }, b = { x: m.e + 17, y: m.f + 11 }, ab2 = (b.x - a.x) ** 2 + (b.y - a.y) ** 2;
    const t = (x: number, y: number): number => tai(((x - a.x) * (b.x - a.x) + (y - a.y) * (b.y - a.y)) / ab2);
    peHartie(mascaEstompare(g, m, { fel: 'liniara', a, b, intoarce: false }), g, m, (x, y) => 1 - t(x, y), 'liniară');
    peHartie(mascaEstompare(g, m, { fel: 'liniara', a, b, intoarce: true }), g, m, t, 'liniară, întoarsă');
    const c = { x: m.e + 8, y: m.f + 9 }, P = 2, R = 7;
    const r = (x: number, y: number): number => { const d = Math.hypot(x - c.x, y - c.y); return d <= P ? 1 : d >= R ? 0 : (R - d) / (R - P); };
    peHartie(mascaEstompare(g, m, { fel: 'radiala', centru: c, plina: P, raza: R, intoarce: false }), g, m, r, 'radială');
    peHartie(mascaEstompare(g, m, { fel: 'radiala', centru: c, plina: 0, raza: R, intoarce: true }), g, m, (x, y) => tai(Math.hypot(x - c.x, y - c.y) / R), 'radială, întoarsă');
  }
});

test('între contururi: cercurile concentrice, în ambele ordini; cercurile separate; refuzurile', () => {
  const g: G = { nx: 48, ny: 36, celula: 0.5 }, cx = 12, cy = 9, a = 3, b = 7.5;
  const cu = (c1: Contur[], c2: Contur[], intoarce = false): Float32Array => {
    const r = mascaContururi(g, c1, c2, intoarce);
    if (!r.ok) assert.fail(r.motiv);
    return r.valori;
  };
  const rho = (x: number, y: number): number => Math.hypot(x - cx, y - cy);
  peHartie(cu([cerc(cx, cy, a)], [cerc(cx, cy, b)]), g, I, (x, y) => { const r = rho(x, y); return r <= a ? 1 : r >= b ? 0 : (b - r) / (b - a); }, 'întreg înăuntru');
  peHartie(cu([cerc(cx, cy, b)], [cerc(cx, cy, a)]), g, I, (x, y) => { const r = rho(x, y); return r <= a ? 0 : r >= b ? 1 : (r - a) / (b - a); }, 'întreg în afară');
  peHartie(cu([cerc(cx, cy, a)], [cerc(cx, cy, b)], true), g, I, (x, y) => { const r = rho(x, y); return r <= a ? 0 : r >= b ? 1 : (r - a) / (b - a); }, 'întors');
  // Cercurile separate: întreg în primul, șters în al doilea, raportul distanțelor în rest.
  const p = { x: 6, y: 9, r: 3 }, q = { x: 17, y: 9, r: 4 };
  peHartie(cu([cerc(p.x, p.y, p.r)], [cerc(q.x, q.y, q.r)]), g, I, (x, y) => {
    const d1 = Math.hypot(x - p.x, y - p.y) - p.r, d2 = Math.hypot(x - q.x, y - q.y) - q.r;
    return d1 <= 0 ? 1 : d2 <= 0 ? 0 : d2 / (d1 + d2);
  }, 'separate');
  const r1 = mascaContururi(g, [cerc(10, 9, 4)], [cerc(14, 9, 4)], false);
  assert.ok(!r1.ok && /unul în celălalt sau separate/.test(r1.motiv), JSON.stringify(r1));
  const r2 = mascaContururi(g, [cerc(10, 9, 0.1)], [cerc(14, 9, 4)], false);
  assert.ok(!r2.ok && /niciunei celule/.test(r2.motiv), JSON.stringify(r2));
  assert.match(motivEstompare({ fel: 'liniara', a: { x: 1, y: 2 }, b: { x: 1, y: 2 }, intoarce: false }) ?? '', /același loc/);
  for (const [plina, raza] of [[0, 0], [3, 3], [4, 2], [-1, 5], [0, Number.NaN]] as const) {
    assert.match(motivEstompare({ fel: 'radiala', centru: { x: 0, y: 0 }, plina, raza, intoarce: false }) ?? '', /raz/, `${plina}, ${raza}`);
  }
  assert.equal(motivEstompare({ fel: 'radiala', centru: { x: 0, y: 0 }, plina: 0, raza: 1, intoarce: false }), null);
});

test('în compus, „înmulțește” coboară relieful de sub mască: un platou de 4 devine 4 · masca', () => {
  const g: G = { nx: 20, ny: 12, celula: 1 }, n = g.nx * g.ny;
  const m = mascaEstompare(g, I, { fel: 'liniara', a: { x: 0, y: 6 }, b: { x: 20, y: 6 }, intoarce: false });
  const z = compune(n, [{ mod: 'aduna', vizibil: true, valori: new Float32Array(n).fill(4) }, { mod: 'inmulteste', vizibil: true, valori: m }]);
  for (let k = 0; k < n; k++) assert.equal(z[k], Math.fround(4 * m[k]!), `celula ${k}`);
});

function valori(r: RaspunsRelief, nx: number, ny: number): { readonly v: Float32Array; readonly harta: string; readonly octeti: Record<string, Uint8Array<ArrayBuffer>>; readonly amprenta: string } {
  if (!r.ok || r.tip !== 'din-imagine') assert.fail(JSON.stringify(r));
  const h = hartaDinText(r.harta);
  if (!h) assert.fail('harta');
  const d = daleDinHarta(h, (a) => r.octeti[a]);
  if (!d.ok) assert.fail('dale');
  return { v: grilaDinDale(nx, ny, d.dale), harta: r.harta, octeti: { ...r.octeti }, amprenta: r.amprenta };
}

test('în worker: masca liniară, radială și între contururi e funcția pură (în cuantizare); refuzurile, cu motivul', async () => {
  const g: G = { nx: 50, ny: 40, celula: 0.5 }, m = mat(25, 1.1, false, 30, 20);
  const o: Estompare[] = [
    { fel: 'liniara', a: { x: 31, y: 22 }, b: { x: 50, y: 30 }, intoarce: false },
    { fel: 'radiala', centru: { x: 40, y: 32 }, plina: 1.5, raza: 9, intoarce: true },
  ];
  for (const e of o) {
    const v = valori(await reliefInBazin({ tip: 'estompare', ...g, matrice: m, estompare: e }), g.nx, g.ny).v, p = mascaEstompare(g, m, e);
    for (let k = 0; k < v.length; k++) assert.ok(Math.abs(v[k]! - p[k]!) <= 2 / 65535, `${e.fel}: celula ${k} are ${v[k]}, pur ${p[k]}`);
  }
  const c1 = [cerc(12, 10, 3)], c2 = [cerc(12, 10, 8)];
  const v = valori(await reliefInBazin({ tip: 'estompare-contururi', ...g, celulaFoaie: g.celula, contururi1: c1, contururi2: c2, intoarce: false }), g.nx, g.ny).v;
  const p = mascaContururi(g, c1, c2, false);
  if (!p.ok) assert.fail(p.motiv);
  for (let k = 0; k < v.length; k++) assert.ok(Math.abs(v[k]! - p.valori[k]!) <= 2 / 65535, `contururi: celula ${k}`);
  const r1 = await reliefInBazin({ tip: 'estompare', ...g, matrice: m, estompare: { fel: 'radiala', centru: { x: 0, y: 0 }, plina: 5, raza: 5, intoarce: false } });
  assert.ok(!r1.ok && r1.cod === 'forma' && /raz/.test(r1.detaliu ?? ''), JSON.stringify(r1));
  const r2 = await reliefInBazin({ tip: 'estompare-contururi', ...g, celulaFoaie: g.celula, contururi1: [cerc(10, 9, 4)], contururi2: [cerc(14, 9, 4)], intoarce: false });
  assert.ok(!r2.ok && r2.cod === 'forma' && /separate/.test(r2.detaliu ?? ''), JSON.stringify(r2));
});

/** Documentul cu relieful dat (straturile de jos în sus), finisat cu bila Ø4. */
function doc(straturi: { readonly id: string; readonly mod: string; readonly dale: string }[], nx: number, c: number): Document {
  const d = {
    schema: VERSIUNE_SCHEMA, rev: 0,
    piese: [{
      id: 'p',
      radacina: { tip: 'grup', id: 'g', matrice: { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }, copii: [
        { tip: 'element', id: 'r', forma: { tip: 'relief', nx, ny: nx, celula: c, straturi: straturi.map((s) => ({ ...s, vizibil: true })) },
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

test('tăiat: un platou de 4 mm estompat radial (plin până la 4 mm, șters la 11), finisat, judecat de oracolul 3D', async () => {
  const g: G = { nx: 48, ny: 48, celula: 0.5 }, n = g.nx * g.ny;
  const s = await stratDinGrila(new Float32Array(n).fill(4), g.nx, g.ny), baza = { harta: s.text, octeti: Object.fromEntries(s.octeti), amprenta: s.amprenta };
  const proba = doc([{ id: 's1', mod: 'aduna', dale: baza.amprenta }], g.nx, g.celula);
  const el = elementeFoaie(proba, 0).find((x) => x.nod === 'r');
  if (!el) assert.fail('relieful');
  const [cx, cy] = aplica(el.matrice, 12, 12);
  const masca = valori(await reliefInBazin({ tip: 'estompare', ...g, matrice: el.matrice, estompare: { fel: 'radiala', centru: { x: cx, y: cy }, plina: 4, raza: 11, intoarce: false } }), g.nx, g.ny);
  const d = doc([{ id: 's1', mod: 'aduna', dale: baza.amprenta }, { id: 's2', mod: 'inmulteste', dale: masca.amprenta }], g.nx, g.celula);
  const p = programDinDocument(d, REGIM_IMPLICIT, 0, false, undefined, {
    [baza.amprenta]: { text: baza.harta, octeti: baza.octeti }, [masca.amprenta]: { text: masca.harta, octeti: masca.octeti },
  });
  if (!p.ok) assert.fail(p.motiv);
  // Compusul pe hârtie: 4 · masca; vârful (4) la fața plăcii, colțurile (masca 0) la −4.
  const zc = compune(n, [{ mod: 'aduna', vizibil: true, valori: new Float32Array(n).fill(4) }, { mod: 'inmulteste', vizibil: true, valori: masca.v }]);
  let max = -Infinity;
  for (const x of zc) if (x > max) max = x;
  assert.ok(Math.abs(max - 4) < 1e-4 && zc[0] === 0, `compusul între ${zc[0]} și ${max}`);
  const rc = { ...g, z: Float64Array.from(zc, (x) => x - max), m: el.matrice }, f = { fel: 'bila' as const, R: 2 }, traseu = pasi(p.program.miscari, 0, 0);
  assert.ok(traseu.filter((q) => !q.rapida && q.z < -1e-9).length > 100, 'finisarea taie');
  const probleme = judecaTraseul(new IndexO(concat(triunghiuriLume(rc), rama(rc, f.R + 2)), 2), f, traseu, { podea: -10, tol: 1e-6, sub: 8 });
  assert.deepEqual(probleme.slice(0, 3), [], `scobituri (${probleme.length})`);
});
