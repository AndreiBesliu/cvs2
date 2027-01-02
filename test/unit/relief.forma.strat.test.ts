/**
 * Stratul din formă pe relieful ales (ADR 0325 §1, felia 19.1↑b): contururile de pe foaie, duse în grila reliefului la scara foii
 * (`contururiPeGrila`), apoi cererea `din-forma` a workerului reliefului. Valorile așteptate sunt ale oracolului, pe hârtie
 * (`test/oracles/relief.ts`, fără importuri din `src/`): centrul fiecărei celule e dus pe foaie prin matricea reliefului (rotit,
 * oglindit, mărit), iar distanța la cerc e cea de pe foaie, R − |W − C|. Apoi cupola tăiată: stratul în document, programul
 * finisării, judecat de oracolul 3D (nicio scobitură în model, podeaua, pasul pe material).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reliefInBazin } from '../../src/jobs/bazinRelief.ts';
import type { ParametriForma, RaspunsRelief } from '../../src/jobs/calculRelief.ts';
import { contururiPeGrila } from '../../src/relief/formaPeGrila.ts';
import { hartaDinText } from '../../src/relief/harta.ts';
import { daleDinHarta, grilaDinDale } from '../../src/relief/strat.ts';
import type { Contur } from '../../src/geom/conturBaza.ts';
import type { Matrice } from '../../src/geom/matrice.ts';
import { incarca } from '../../src/model/incarcare.ts';
import { elementeFoaie } from '../../src/model/lume.ts';
import type { Document } from '../../src/model/document.ts';
import { programDinDocument, REGIM_IMPLICIT } from '../../src/cam/job.ts';
import { tintaStratForma } from '../../src/model/stratForma.ts';
import { caiAlese } from '../../src/app/reliefImbinari.ts';
import { distantaCercO, inaltimeFormaO, type ProfilO } from '../oracles/relief.ts';
import { IndexO, judecaTraseul, materialO } from '../oracles/relief3d.ts';
import { concat, pasi, rama, triunghiuriLume } from './ajutor-relief-finisare.ts';

/** Cercul de centru (cx, cy) și rază R pe foaie, din patru sferturi de arc (bulge = tan 22,5°), trigonometric sau orar. */
function cerc(cx: number, cy: number, R: number, orar = false): Contur {
  const b = Math.SQRT2 - 1, p = [[R, 0], [0, R], [-R, 0], [0, -R]].map(([x, y]) => ({ x: cx + x!, y: cy + y! }));
  const varfuri = (orar ? [...p].reverse() : p).map((q) => ({ p: q, s: { tip: 'A' as const, bulge: orar ? -b : b } }));
  return { inchis: true, varfuri };
}

/** Rotire cu `grade`, oglindire pe X (prima coloană cu −1) la cerere, scara s, apoi mutare. */
function mat(grade: number, s: number, oglinda: boolean, e: number, f: number): Matrice {
  const t = (grade * Math.PI) / 180, co = Math.cos(t), si = Math.sin(t), o = oglinda ? -1 : 1;
  return { a: s * co * o, b: s * si * o, c: -s * si, d: s * co, e, f };
}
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

async function strat(nx: number, ny: number, celula: number, m: Matrice, lume: readonly Contur[], parametri: ParametriForma): Promise<RaspunsRelief> {
  const g = contururiPeGrila(lume, m);
  if (!g.ok) assert.fail(g.motiv);
  return reliefInBazin({ tip: 'din-forma', nx, ny, celula, celulaFoaie: celula * g.scara, contururi: g.contururi, parametri });
}

test('contururiPeGrila: G = s · M⁻¹ · W; oglinda întoarce semnul bulge-ului; o matrice neuniformă se refuză', () => {
  const m = mat(30, 2, true, 50, 20), c = cerc(60, 30, 3);
  const g = contururiPeGrila([c], m);
  if (!g.ok) assert.fail(g.motiv);
  assert.ok(Math.abs(g.scara - 2) < 1e-14);
  c.varfuri.forEach((v, k) => {
    const q = g.contururi[0]!.varfuri[k]!;
    // Înapoi pe foaie: W = M · (G / s).
    const [x, y] = aplica(m, q.p.x / g.scara, q.p.y / g.scara);
    assert.ok(Math.abs(x - v.p.x) < 1e-12 && Math.abs(y - v.p.y) < 1e-12, `vârful ${k}`);
    assert.equal(q.s.tip, 'A');
    if (q.s.tip === 'A' && v.s.tip === 'A') assert.equal(q.s.bulge, -v.s.bulge);
  });
  const d = contururiPeGrila([c], mat(-75, 1, false, 3, 4));
  if (!d.ok) assert.fail(d.motiv);
  if (d.contururi[0]!.varfuri[0]!.s.tip === 'A') assert.ok(d.contururi[0]!.varfuri[0]!.s.bulge > 0, 'fără oglindă, același sens');
  assert.deepEqual(contururiPeGrila([c], { a: 2, b: 0, c: 0, d: 1, e: 0, f: 0 }), { ok: false, motiv: 'neuniform' });
});

/** Relieful nx × ny de celula c în matricea m; cercul de pe foaie are centrul în punctul local (lx, ly). */
type Caz = { readonly nume: string; readonly nx: number; readonly ny: number; readonly c: number; readonly m: Matrice; readonly lx: number; readonly ly: number; readonly R: number; readonly orar?: boolean };

const CAZURI: readonly Caz[] = [
  { nume: 'drept', nx: 72, ny: 64, c: 0.25, m: mat(0, 1, false, 30, 40), lx: 9.1, ly: 8, R: 7.3 },
  { nume: 'rotit cu 30° și oglindit, cercul orar', nx: 72, ny: 72, c: 0.25, m: mat(30, 1, true, 80, 10), lx: 9, ly: 9, R: 7.3, orar: true },
  { nume: 'rotit cu −117° și mărit de două ori (distanța pe foaie)', nx: 70, ny: 70, c: 0.125, m: mat(-117, 2, false, 100, 60), lx: 4.4, ly: 4.3, R: 7.3 },
];

const PROFILURI: readonly { readonly p: ProfilO; readonly start: number; readonly scara: number; readonly limita?: number }[] = [
  { p: { fel: 'cupola', inaltime: 5 }, start: 1, scara: 1.2, limita: 6.5 },
  { p: { fel: 'unghi', unghi: 35 }, start: -0.5, scara: 1 },
  { p: { fel: 'rotunjit', raza: 2.5, inaltime: 3 }, start: 0, scara: 0.8 },
  { p: { fel: 'plan', inaltime: 2 }, start: 0.25, scara: 1 },
];

for (const caz of CAZURI) {
  for (const pr of PROFILURI) {
    test(`stratul din cerc, ${caz.nume}, ${pr.p.fel}: fiecare celulă are înălțimea oracolului, la distanța pe foaie; în afară, gol`, async () => {
      const [cx, cy] = aplica(caz.m, caz.lx, caz.ly);
      const r = await strat(caz.nx, caz.ny, caz.c, caz.m, [cerc(cx, cy, caz.R, caz.orar)],
        { profil: pr.p, start: pr.start, scara: pr.scara, ...(pr.limita !== undefined ? { limita: pr.limita } : {}) });
      const v = valori(r, caz.nx, caz.ny);
      // Distanțele oracolului, pe foaie, și D = cea mai mare dintre ele.
      const d = new Float64Array(caz.nx * caz.ny);
      let D = 0;
      for (let j = 0; j < caz.ny; j++) {
        for (let i = 0; i < caz.nx; i++) {
          const [x, y] = aplica(caz.m, (i + 0.5) * caz.c, (j + 0.5) * caz.c);
          const q = distantaCercO(x, y, cx, cy, caz.R);
          d[j * caz.nx + i] = q;
          if (q > D) D = q;
        }
      }
      // Cuantizarea dalelor (ADR 0310 §2): sub o miime din plaja unei dale, care e cel mult 7 mm aici.
      const tol = 7 / 65535 + 1e-6;
      let pline = 0;
      for (let k = 0; k < d.length; k++) {
        const q = d[k]!, z = v[k]!;
        if (Math.abs(q) < 1e-9) continue;
        if (q !== q) { assert.ok(z !== z, `${caz.nume}: celula ${k} e în afara cercului, dar are ${z}`); continue; }
        pline++;
        const e = inaltimeFormaO(pr.p, pr.start, pr.scara, pr.limita, q, D);
        assert.ok(Math.abs(z - e) <= tol, `${caz.nume}, ${pr.p.fel}: celula ${k} are ${z}, oracolul ${e}`);
      }
      // Aria cercului, pe foaie, în celule de (c · s)².
      const s = Math.sqrt(Math.abs(caz.m.a * caz.m.d - caz.m.b * caz.m.c)), arie = Math.PI * caz.R * caz.R / (caz.c * s) ** 2;
      assert.ok(Math.abs(pline - arie) < 0.05 * arie, `${caz.nume}: ${pline} celule pline, aria e ${arie.toFixed(0)}`);
    });
  }
}

test('refuzurile: un profil greșit și o regiune fără nicio celulă (cererea `forma`, cu motivul nucleului)', async () => {
  const m = mat(0, 1, false, 0, 0);
  const r1 = await strat(20, 20, 0.5, m, [cerc(5, 5, 3)], { profil: { fel: 'unghi', unghi: 95 }, start: 0, scara: 1 });
  assert.ok(!r1.ok && r1.cod === 'forma' && /unghiul/.test(r1.detaliu ?? ''), JSON.stringify(r1));
  const r2 = await strat(20, 20, 0.5, m, [cerc(50, 50, 3)], { profil: { fel: 'plan', inaltime: 1 }, start: 0, scara: 1 });
  assert.ok(!r2.ok && r2.cod === 'forma' && /regiunea/.test(r2.detaliu ?? ''), JSON.stringify(r2));
  const r3 = await reliefInBazin({ tip: 'din-forma', nx: 20, ny: 20, celula: 0.5, celulaFoaie: 0, contururi: [cerc(5, 5, 3)], parametri: { profil: { fel: 'plan', inaltime: 1 }, start: 0, scara: 1 } });
  assert.ok(!r3.ok && r3.cod === 'celula', JSON.stringify(r3));
});

/** Documentul cu relieful oglindit și rotit, cu stratul dat (amprenta) și finisarea cu bila Ø4. */
function doc(dale: string): Document {
  const d = {
    schema: 32, rev: 0,
    piese: [{
      id: 'p',
      radacina: { tip: 'grup', id: 'g', matrice: { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }, copii: [
        { tip: 'element', id: 'r', forma: { tip: 'relief', nx: 48, ny: 48, celula: 0.25, straturi: [{ id: 's1', mod: 'aduna', vizibil: true, dale }] },
          matrice: { a: -1, b: 0, c: 0, d: 1, e: 12, f: 0 } },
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

test('cupola din cerc, tăiată: stratul în document, programul finisării judecat de oracolul 3D (fără scobituri, podeaua, pasul)', async () => {
  // Matricea reliefului pe foaie, din document (instanța rotită cu 25°, elementul oglindit).
  const el = elementeFoaie(doc('0'.repeat(64)), 0).find((e) => e.nod === 'r');
  if (!el) assert.fail('relieful lipsește');
  const m = el.matrice, [cx, cy] = aplica(m, 6, 6);
  const r = await strat(48, 48, 0.25, m, [cerc(cx, cy, 5.2)], { profil: { fel: 'cupola', inaltime: 4 }, start: 0, scara: 1 });
  if (!r.ok || r.tip !== 'din-imagine') assert.fail(JSON.stringify(r));
  const v = valori(r, 48, 48);
  const p = programDinDocument(doc(r.amprenta), REGIM_IMPLICIT, 0, false, undefined, { [r.amprenta]: { text: r.harta, octeti: r.octeti } });
  if (!p.ok) assert.fail(p.motiv);
  // Modelul: golul stratului e planul zero (ADR 0311 §7), iar vârful compusului stă la fața plăcii.
  let max = -Infinity;
  const z = Float64Array.from(v, (x) => (x === x ? x : 0));
  for (const x of z) if (x > max) max = x;
  assert.ok(Math.abs(max - 4) < 0.01, `vârful cupolei: ${max}`);
  const rc = { nx: 48, ny: 48, celula: 0.25, z: z.map((x) => x - max), m };
  const f = { fel: 'bila' as const, R: 2 };
  const ix = new IndexO(concat(triunghiuriLume(rc), rama(rc, f.R + 2)), 2);
  const traseu = pasi(p.program.miscari, 0, 0);
  const taieri = traseu.filter((q) => !q.rapida && q.z < -1e-9);
  assert.ok(taieri.length > 100, `finisarea taie (${taieri.length} pași sub fața plăcii)`);
  const probleme = judecaTraseul(ix, f, traseu, { podea: -10, tol: 1e-6, sub: 8 });
  assert.deepEqual(probleme.slice(0, 3), [], `scobituri (${probleme.length})`);
  // Cel mai jos punct tăiat e la vârful bilei pe marginea cupolei, deci mai sus decât fundul cupolei (−4) minus nimic.
  assert.ok(Math.min(...traseu.map((q) => q.z)) >= -4 - 1e-6, 'sub fundul cupolei');
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const q of traseu) { x0 = Math.min(x0, q.x); y0 = Math.min(y0, q.y); x1 = Math.max(x1, q.x); y1 = Math.max(y1, q.y); }
  const mat2 = materialO(traseu, f, { x0: x0 - 3, y0: y0 - 3, x1: x1 + 3, y1: y1 + 3 }, 0.2, 0, 0.04);
  assert.ok(mat2.taiere <= 2 + 0.03, `o mutare intră ${mat2.taiere} mm în lemn (pasul 2)`);
  assert.equal(mat2.rapida, 0, 'o rapidă atinge lemnul');
});

test('ținta: un singur relief printre cele alese, cu vectorii lui (închiși și deschiși, și din grupul reliefului); altfel, de ce nu', () => {
  const A = '0'.repeat(64), I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
  const relief = { tip: 'relief' as const, nx: 10, ny: 10, celula: 1, straturi: [{ id: 's1', mod: 'aduna' as const, vizibil: true, dale: A }] };
  const d = incarca({
    schema: 32, rev: 0,
    piese: [
      { id: 'pr', operatii: [], radacina: { tip: 'grup', id: 'g', matrice: I, copii: [
        { tip: 'element', id: 'r', matrice: I, forma: relief },
        { tip: 'element', id: 'k', matrice: I, forma: { tip: 'cerc', raza: 2 } },
      ] } },
      { id: 'pc', operatii: [], radacina: { tip: 'element', id: 'c', matrice: I, forma: { tip: 'dreptunghi', latime: 3, inaltime: 2, razaColt: 0 } } },
      { id: 'pl', operatii: [], radacina: { tip: 'element', id: 'l', matrice: I, forma: { tip: 'cale', inchis: false, varfuri: [{ p: { x: 0, y: 0 }, s: { tip: 'L' } }, { p: { x: 5, y: 0 }, s: { tip: 'L' } }] } } },
      { id: 'pr2', operatii: [], radacina: { tip: 'element', id: 'r2', matrice: I, forma: relief } },
    ],
    foi: [{ id: 'f1', stoc: { latime: 100, inaltime: 100, grosime: 18 }, instante: [
      { id: 'ir', piesa: 'pr', x: 0, y: 0, rotire: 0 }, { id: 'ic', piesa: 'pc', x: 1, y: 1, rotire: 0 },
      { id: 'il', piesa: 'pl', x: 1, y: 1, rotire: 0 }, { id: 'ir2', piesa: 'pr2', x: 50, y: 50, rotire: 0 },
    ] }],
  });
  if (!d.ok) assert.fail(d.motiv);
  const f = d.doc.foi[0];
  assert.deepEqual(tintaStratForma(d.doc, f, []), { fel: 'fara-relief' });
  assert.deepEqual(tintaStratForma(d.doc, f, ['ic', 'il']), { fel: 'fara-relief' });
  assert.deepEqual(tintaStratForma(d.doc, f, ['ir', 'ir2']), { fel: 'mai-multe-reliefuri' });
  const t1 = tintaStratForma(d.doc, f, ['ir']);
  assert.ok(t1.fel === 'relief' && t1.instanta === 'ir' && t1.nod === 'r' && t1.inchise === 1 && t1.deschise === 0, JSON.stringify(t1));
  const t2 = tintaStratForma(d.doc, f, ['il', 'ic', 'ir']);
  assert.ok(t2.fel === 'relief' && t2.inchise === 2 && t2.deschise === 1, JSON.stringify(t2));
  const t3 = tintaStratForma(d.doc, f, ['ir2']);
  assert.ok(t3.fel === 'relief' && t3.instanta === 'ir2' && t3.inchise === 0 && t3.deschise === 0, JSON.stringify(t3));
  // Căile (ghidurile, vectorul; felia 22.B↑-7): ca cererea, fără instanța reliefului, deși cercul ei e un contur (o cale a ei).
  const lume = elementeFoaie(d.doc, 0);
  for (const [alese, n] of [[['ir'], 0], [['il', 'ic', 'ir'], 2], [['ir', 'il'], 1], [['ir2'], 0]] as const) {
    const t = tintaStratForma(d.doc, f, alese);
    const r = t.fel === 'relief' ? t.instanta : '';
    assert.ok(t.fel === 'relief' && t.cai === n && t.cai === caiAlese(lume, alese, r).length, `${alese.join(',')}: ${JSON.stringify(t)}`);
  }
});
