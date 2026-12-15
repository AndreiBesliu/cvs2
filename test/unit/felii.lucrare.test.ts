/**
 * Felia în lucrare (ADR 0394 §2, felia 21.C↑b): un relief sau un model 3D cu `felie: { jos, sus }` se taie ca z′ = clamp(z, jos,
 * sus) − jos (fără model: 0), cu planul zero ca la câmpul întreg. Întâi grila CAM-ului (`reliefElement`), pe hârtie: relieful
 * (Z-ul nu se scalează cu piesa) și modelul (Z-ul scalat cu piesa, felia înaintea scării). Apoi programul finisării unei felii a
 * semisferei, judecat de oracolul 3D (`test/oracles/relief3d.ts`) pe rețeaua tăiată exact la planele feliei: nicio scobitură în
 * felie, nicio trecere mai adâncă decât pasul.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { incarca } from '../../src/model/incarcare.ts';
import { programDinDocument, REGIM_IMPLICIT } from '../../src/cam/job.ts';
import { reliefElement } from '../../src/cam/reliefElement.ts';
import { cheieCampModel, finisariFoaie, modeleFinisare } from '../../src/model/finisare.ts';
import { campConservativ } from '../../src/model3d/camp.ts';
import { amprentaRetea, cutieRetea } from '../../src/model3d/retea.ts';
import { compusDinResurse, type ResurseRelief } from '../../src/relief/resurse.ts';
import { stratDinGrila } from '../../src/relief/strat.ts';
import type { Document, FormaModel } from '../../src/model/document.ts';
import type { Program } from '../../src/ir/ir.ts';
import { asazaO, semisferaO } from '../oracles/model3d.ts';
import { clExact, IndexO, judecaTraseul, materialO, type FrezaO, type PasO } from '../oracles/relief3d.ts';
import { miscariPeRand } from '../../src/ir/blocuri.ts';

type Liber = Record<string, unknown>;
const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
/** Felia pe hârtie: z′ = clamp(z, jos, sus) − jos, 0 fără model. */
const zFelie = (z: number, jos: number, sus: number): number => (z === z ? Math.min(Math.max(z, jos), sus) - jos : 0);

function docCu(forma: Liber, operatii: readonly Liber[], matrice: Liber = { ...I }): Document {
  const d = {
    schema: 46, rev: 0,
    piese: [{
      id: 'p', radacina: { tip: 'grup', id: 'g', matrice: { ...I }, copii: [{ tip: 'element', id: 'm', forma, matrice }] }, operatii: [...operatii],
    }],
    foi: [{ id: 'f1', stoc: { latime: 200, inaltime: 150, grosime: 18 }, instante: [{ id: 'i', piesa: 'p', x: 40, y: 40, rotire: 0 }] }],
  };
  const r = incarca(d);
  if (!r.ok) assert.fail(r.motiv);
  return r.doc;
}

const finisare = (v: Liber = {}): Liber => ({
  id: 'f', tip: 'finisare', noduri: ['m'], scula: { numar: 2, nume: 'freza bila', diametru: 6, forma: { tip: 'bila' } }, latura: 'pe-linie',
  sens: 'urcare', adancime: 16, pas: 5, pasLateral: 1.5, finisare: { unghi: 0 }, urechi: null, rampa: null, intrari: null, colturi: null, ...v,
});

// ---------------------------------------------------------------------------------------------------------------
// Grila CAM-ului, pe hârtie.

const NX = 40, NY = 30, CEL = 0.5;
/** O calotă de rază 8 (vârful 8 mm), pe 40 × 30 de celule de 0,5 mm, cu fundul la −1 (un relief poate coborî sub 0). */
function calota(): Float64Array {
  const v = new Float64Array(NX * NY);
  for (let j = 0; j < NY; j++) {
    for (let i = 0; i < NX; i++) {
      const d2 = ((i + 0.5) * CEL - 10) ** 2 + ((j + 0.5) * CEL - 7.5) ** 2;
      v[j * NX + i] = d2 < 64 ? Math.sqrt(64 - d2) : -1;
    }
  }
  return v;
}

async function relief(felie?: Liber): Promise<{ readonly doc: Document; readonly resurse: ResurseRelief }> {
  const s = await stratDinGrila(calota(), NX, NY);
  const forma = {
    tip: 'relief', nx: NX, ny: NY, celula: CEL, straturi: [{ id: 's', mod: 'aduna', vizibil: true, dale: s.amprenta }],
    ...(felie ? { felie } : {}),
  };
  // Matricea scalată cu 2: celula pe foaie se dublează, Z-ul reliefului nu (ADR 0310 §1).
  const doc = docCu(forma, [finisare()], { a: 2, b: 0, c: 0, d: 2, e: 5, f: 5 });
  return { doc, resurse: { [s.amprenta]: { text: s.text, octeti: Object.fromEntries(s.octeti) } } };
}

test('relieful cu felie: z′ = clamp(z, jos, sus) − jos, cu planul zero (și fără el, vârful ferestrei la fața plăcii); celula urmează scara', async () => {
  const { doc, resurse } = await relief({ jos: 2, sus: 6 });
  const r = finisariFoaie(doc, 0)[0]!.reliefuri[0]!;
  const c = compusDinResurse(r.forma as Parameters<typeof compusDinResurse>[0], resurse);
  if (!c.ok) assert.fail('compusul');
  for (const planZero of [4, 5.5, undefined]) {
    const g = reliefElement(r, planZero, resurse);
    if (!g.ok) assert.fail(g.motiv);
    assert.equal(g.r.celula, 2 * CEL);
    const zp: number[] = Array.from(c.valori, (v: number) => zFelie(v, 2, 6));
    const dz: number = planZero !== undefined ? -planZero : -Math.max(...zp);
    const z = Array.from(g.r.z);
    let rele = 0;
    zp.forEach((v, k) => { if (Math.abs(g.r.z[k]! - (v + dz)) > 1e-12) rele++; });
    assert.equal(rele, 0, `planul zero ${String(planZero)}`);
    // Vârful ferestrei (4 mm: calota trece de 6) ajunge la −planZero + 4, fundul ei (celulele sub 2, și cele la −1) la −planZero.
    assert.ok(Math.abs(Math.max(...z) - (4 + dz)) < 1e-12 && Math.abs(Math.min(...z) - dz) < 1e-12);
  }
  // Fără felie, câmpul întreg (cu valorile negative), ca până la v43.
  const fara = await relief();
  const g0 = reliefElement(finisariFoaie(fara.doc, 0)[0]!.reliefuri[0]!, 3, fara.resurse);
  if (!g0.ok) assert.fail(g0.motiv);
  assert.ok(Math.abs(Math.min(...Array.from(g0.r.z)) - (-1 - 3)) < 1e-9);
});

test('modelul cu felie: felia înaintea scării piesei (z′ · s), celula fără rețea la fundul feliei', async () => {
  const T = Float32Array.from(semisferaO(10, 10, 10, 16, 32)), CM = 0.5;
  const camp = campConservativ(T, {}, CM), cu = cutieRetea(T);
  const forma: FormaModel = {
    tip: 'model', retea: await amprentaRetea(T), fisier: 's.stl', triunghiuri: T.length / 9, cutie: { min: [...cu.min], max: [...cu.max] },
    asezare: {}, celula: CM, marime: [...camp.marime], felie: { jos: 3, sus: 7.5 },
  };
  const doc = docCu(forma as unknown as Liber, [finisare()], { a: 0, b: 2, c: -2, d: 0, e: 0, f: 0 });
  const r = modeleFinisare(doc, 0)[0]!;
  const rs: ResurseRelief = { [cheieCampModel(r)]: { camp: { nx: camp.nx, ny: camp.ny, v: camp.v } } };
  const el = finisariFoaie(doc, 0)[0]!.reliefuri[0]!;
  let goale = 0;
  for (const planZero of [9, undefined]) {
    const g = reliefElement(el, planZero, rs);
    if (!g.ok) assert.fail(g.motiv);
    const zp: number[] = Array.from(camp.v, (v: number) => zFelie(v, 3, 7.5) * 2);
    const dz: number = planZero !== undefined ? -planZero : -Math.max(...zp);
    let rele = 0;
    zp.forEach((v, k) => { if (Math.abs(g.r.z[k]! - (v + dz)) > 1e-12) rele++; });
    assert.equal(rele, 0, `planul zero ${String(planZero)}`);
    assert.equal(g.r.celula, CM * 2);
    goale = Array.from(camp.v).filter((v) => !(v === v)).length;
  }
  assert.ok(goale > 0, 'colțurile grilei n-au rețea');
});

// ---------------------------------------------------------------------------------------------------------------
// Programul unei felii, pe oracolul 3D.

/**
 * Rețeaua semisferei (în lume, la (40, 40), cu Z mutat cu `dz`), tăiată exact de planul z = `sus` + `dz`: ce e deasupra lui se
 * pune pe el (capacul feliei); dedesubt, podeaua oracolului (fundul feliei) dă max(z, jos).
 */
function retelaFeliei(T: Float32Array, sus: number, dz: number): IndexO {
  const A = asazaO(T).T, out: number[] = [];
  type V = [number, number, number];
  const taie = (p: V[], sub: boolean): V[] => {
    // Sutherland–Hodgman pe planul z = sus: păstrează partea de sub (sau de deasupra) lui.
    const r: V[] = [];
    for (let k = 0; k < p.length; k++) {
      const a = p[k]!, b = p[(k + 1) % p.length]!;
      const ina = sub ? a[2] <= sus : a[2] >= sus, inb = sub ? b[2] <= sus : b[2] >= sus;
      if (ina) r.push(a);
      if (ina !== inb) { const u = (sus - a[2]) / (b[2] - a[2]); r.push([a[0] + u * (b[0] - a[0]), a[1] + u * (b[1] - a[1]), sus]); }
    }
    return r;
  };
  const fan = (p: V[], z?: number): void => {
    for (let k = 1; k + 1 < p.length; k++) for (const q of [p[0]!, p[k]!, p[k + 1]!]) out.push(q[0] + 40, q[1] + 40, (z ?? q[2]) + dz);
  };
  for (let k = 0; k < A.length; k += 9) {
    const t: V[] = [[A[k]!, A[k + 1]!, A[k + 2]!], [A[k + 3]!, A[k + 4]!, A[k + 5]!], [A[k + 6]!, A[k + 7]!, A[k + 8]!]];
    fan(taie(t, true));
    fan(taie(t, false), sus);
  }
  return new IndexO(Float64Array.from(out), 2);
}

function pasiFinisarii(p: Program): PasO[] {
  let x = 0, y = 0, z = p.zSigur, aici = false;
  const out: PasO[] = [];
  for (const m of miscariPeRand(p.miscari)) {
    if (m.tip === 'eticheta') { aici = /finisarea/.test(m.text); continue; }
    if (m.tip !== 'rapida' && m.tip !== 'taiere') continue;
    x = m.la.X ?? x; y = m.la.Y ?? y; z = m.la.Z ?? z;
    if (aici) out.push({ x, y, z, rapida: m.tip === 'rapida' });
  }
  return out;
}

test('finisarea feliei [5, 12] a semisferei de rază 15, pe o placă de 7 cu planul zero 7: nicio scobitură în felie, trecerile cel mult cât pasul', async () => {
  const T = Float32Array.from(semisferaO(15, 15, 15, 24, 48)), CM = 0.25;
  const camp = campConservativ(T, {}, CM), cu = cutieRetea(T);
  const forma: FormaModel = {
    tip: 'model', retea: await amprentaRetea(T), fisier: 's.stl', triunghiuri: T.length / 9, cutie: { min: [...cu.min], max: [...cu.max] },
    asezare: {}, celula: CM, marime: [...camp.marime], felie: { jos: 5, sus: 12 },
  };
  // Pielea de 0,5 mm la fund: adâncimea 6,5 pe placa de 7 (ADR 0394 §3).
  const doc = docCu(forma as unknown as Liber, [finisare({ adancime: 6.5, pas: 3, finisare: { unghi: 0, planZero: 7 } })], { ...I });
  const f = modeleFinisare(doc, 0)[0]!;
  const rs: ResurseRelief = { [cheieCampModel(f)]: { camp: { nx: camp.nx, ny: camp.ny, v: camp.v } } };
  const r = programDinDocument(doc, REGIM_IMPLICIT, 0, false, undefined, rs);
  if (!r.ok) assert.fail(r.motiv);
  const pasi = pasiFinisarii(r.program);
  assert.ok(pasi.length > 100, `${pasi.length} poziții`);
  // Felia, în lume: z′ − 7 = clamp(z, 5, 12) − 12, deci capacul la 0 (fața plăcii) și fundul la −7.
  const ix = retelaFeliei(T, 12, -12), fr: FrezaO = { fel: 'bila', R: 3 };
  const pr = judecaTraseul(ix, fr, pasi, { podea: -7, tol: 1e-6, sub: 16 });
  assert.deepEqual(pr.slice(0, 3), [], `scobituri: ${pr.length}`);
  // Nicio trecere sub adâncimea operației, nici sub fundul feliei; nimic deasupra capacului tăiat sub fața plăcii.
  assert.ok(Math.min(...pasi.filter((q) => !q.rapida).map((q) => q.z)) >= -6.5 - 1e-9);
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const q of pasi) { x0 = Math.min(x0, q.x); y0 = Math.min(y0, q.y); x1 = Math.max(x1, q.x); y1 = Math.max(y1, q.y); }
  const mat = materialO(pasi, fr, { x0: x0 - 4, y0: y0 - 4, x1: x1 + 4, y1: y1 + 4 }, 0.25, 0, 0.05);
  assert.ok(mat.taiere <= 3 + 0.03, `o mutare intră ${mat.taiere} mm (pasul 3)`);
  assert.equal(mat.rapida, 0);
  // Programul urmează felia, nu semisfera întreagă: la fiecare loc dinăuntru (la cel puțin raza frezei de marginea piesei),
  // trecerea cea mai joasă stă pe felia tăiată exact, max(cl, −6,5), cel mult 0,5 mm deasupra ei (câmpul conservativ, pe celule de
  // 0,25 mm, pe peretele abrupt al semisferei, iese cu până la ~0,37 mm mai sus decât rețeaua exactă). Fără fereastră, câmpul ar fi z − 7, adică cu 5 mm mai sus pe
  // tot peretele semisferei dintre 5 și 12, iar capacul (z ≥ 12) ar ieși deasupra plăcii.
  const jos = new Map<string, PasO>();
  for (let k = 0; k + 1 < pasi.length; k++) {
    const a = pasi[k]!, b = pasi[k + 1]!;
    if (b.rapida) continue;
    for (let q = 0; q <= 16; q++) {
      const u = q / 16, x = a.x + u * (b.x - a.x), y = a.y + u * (b.y - a.y), z = a.z + u * (b.z - a.z);
      if (Math.hypot(x - 55, y - 55) > 11) continue;
      const cheie = `${Math.round(x * 4)},${Math.round(y * 4)}`, v = jos.get(cheie);
      if (!v || z < v.z) jos.set(cheie, { x, y, z, rapida: false });
    }
  }
  let peste = 0, mai = 0, peFelie = 0;
  for (const q of jos.values()) {
    const cl = Math.max(clExact(ix, fr, q.x, q.y, -7), -6.5);
    mai = Math.max(mai, q.z - cl);
    if (q.z - cl > 0.5) peste++;
    if (cl > -6.5 + 0.5 && cl < -0.5) peFelie++;
  }
  assert.ok(jos.size > 200 && peFelie > 50, `${jos.size} locuri, ${peFelie} pe peretele feliei`);
  assert.equal(peste, 0, `${peste} locuri cu freza peste felie (cel mult ${mai.toFixed(3)} mm)`);
});
