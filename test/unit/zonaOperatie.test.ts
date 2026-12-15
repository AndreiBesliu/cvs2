/**
 * Zona din document în lucrare (felia 20.1↑f-3, ADR 0350, „Forma în document (20.1↑f-3)”): `zonaOperatiei` (dreptunghiul în
 * sistemul piesei, vectorii, silueta) și nivelul din jur, pe hârtie; apoi programul unui model cu zonă, judecat de oracolul
 * zonelor (`test/oracles/zone3d.ts`, fără importuri din `src/`) pe mutările exportate, și refuzurile lucrării.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { incarca } from '../../src/model/incarcare.ts';
import { programDinDocument, REGIM_IMPLICIT } from '../../src/cam/job.ts';
import { cheieCampModel, finisariFoaie, modeleFinisare, type FinisareFoaie } from '../../src/model/finisare.ts';
import { reliefElement } from '../../src/cam/reliefElement.ts';
import { campConservativ } from '../../src/model3d/camp.ts';
import { amprentaRetea, cutieRetea } from '../../src/model3d/retea.ts';
import { cuNivelulDinJur, zonaOperatiei, type GrilaZona } from '../../src/cam/zonaOperatie.ts';
import type { ResurseRelief } from '../../src/relief/resurse.ts';
import type { Document, FormaModel, Operatie } from '../../src/model/document.ts';
import type { Program } from '../../src/ir/ir.ts';
import { desfaMiscari } from '../../src/ir/blocuri.ts';
import { semisferaO } from '../oracles/model3d.ts';
import { judecaNivelul, judecaZona, type PasZ, type ZonaHartie } from '../oracles/zone3d.ts';
import { CALOTA, documentPlaca18, RAMPA, RELIEF } from '../placi/placa-18/genereaza.ts';

type Liber = Record<string, unknown>;
const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const T = Float32Array.from(semisferaO(15, 15, 15, 24, 48));
const CELULA = 0.25;

// ---------------------------------------------------------------------------------------------------------------
// Pe hârtie.

const opZ = (zona: unknown): Operatie => ({ id: 'f', tip: 'finisare', zona } as unknown as Operatie);
const ff = (zona: unknown, v: Partial<FinisareFoaie> = {}): FinisareFoaie => ({
  piesa: 'p', instanta: 'i', operatie: opZ(zona), reliefuri: [], matricePiesa: { ...I }, vectoriZona: [], ...v,
});
const grila = (nx: number, ny: number, celula: number, plin: (i: number, j: number) => boolean, m = { ...I }): GrilaZona => {
  const gol = new Uint8Array(nx * ny), z = new Float64Array(nx * ny).fill(-5);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (!plin(i, j)) gol[j * nx + i] = 1;
  return { r: { nx, ny, celula, z, m }, gol };
};
const puncte = (inel: Float64Array): number[][] => {
  const out: number[][] = [];
  for (let k = 0; k < inel.length; k += 2) out.push([Math.round(inel[k]! * 1e9) / 1e9, Math.round(inel[k + 1]! * 1e9) / 1e9]);
  return out;
};

test('zona lipsă: toată (programul de azi)', () => {
  assert.deepEqual(zonaOperatiei(ff(undefined), []), { ok: true, zona: undefined });
});

test('dreptunghiul: colțul și laturile rotite în jurul colțului, în sistemul piesei, apoi prin matricea piesei', () => {
  // Piesa rotită cu 90° și mutată la (100, 50): (x, y) → (100 − y, 50 + x). Dreptunghiul de 4 × 2 la (1, 1), rotit cu 90°:
  // colțurile locale (1, 1), (1, 5), (−1, 5), (−1, 1) → (99, 51), (95, 51), (95, 49), (99, 49).
  const r = zonaOperatiei(ff({ fel: 'dreptunghi', x: 1, y: 1, w: 4, h: 2, unghi: 90, margine: 'trece' }, {
    matricePiesa: { a: 0, b: 1, c: -1, d: 0, e: 100, f: 50 },
  }), []);
  assert.ok(r.ok && r.zona);
  assert.equal(r.zona.margine, 'trece');
  assert.equal(r.zona.d, 0);
  assert.deepEqual(puncte(r.zona.inele[0]!), [[99, 51], [95, 51], [95, 49], [99, 49]]);
});

test('vectorii: contururile închise ale nodurilor, cu arcele aplatizate sub 0,001 mm; marginea implicită e „înăuntru”', () => {
  const r = zonaOperatiei(ff({ fel: 'vectori', noduri: ['c'] }, {
    vectoriZona: [{ nod: 'c', forma: { tip: 'cerc', raza: 10 } as never, matrice: { ...I, e: 20, f: 30 } }],
  }), []);
  assert.ok(r.ok && r.zona);
  assert.equal(r.zona.margine, 'inauntru');
  const inel = r.zona.inele[0]!;
  // Vârfurile pe cerc; săgeata dintre două vârfuri vecine, sub toleranță.
  let maxSageata = 0;
  for (let k = 0; k < inel.length; k += 2) {
    assert.ok(Math.abs(Math.hypot(inel[k]! - 20, inel[k + 1]! - 30) - 10) < 1e-9);
    const k2 = (k + 2) % inel.length;
    const mx = (inel[k]! + inel[k2]!) / 2, my = (inel[k + 1]! + inel[k2 + 1]!) / 2;
    maxSageata = Math.max(maxSageata, 10 - Math.hypot(mx - 20, my - 30));
  }
  assert.ok(maxSageata <= 0.001 + 1e-12, `săgeata ${maxSageata}`);
});

test('vectorii: refuzurile spun nodul: lipsă din piesă, o cale deschisă, un model', () => {
  const lipsa = zonaOperatiei(ff({ fel: 'vectori', noduri: ['x'] }), []);
  assert.ok(!lipsa.ok && /nodul x al zonei nu e în piesă/.test(lipsa.motiv), JSON.stringify(lipsa));
  const deschisa = zonaOperatiei(ff({ fel: 'vectori', noduri: ['l'] }, {
    vectoriZona: [{ nod: 'l', forma: { tip: 'cale', inchis: false, varfuri: [{ p: { x: 0, y: 0 }, s: { tip: 'L' } }, { p: { x: 10, y: 0 }, s: { tip: 'L' } }] } as never, matrice: { ...I } }],
  }), []);
  assert.ok(!deschisa.ok && /nodul l al zonei e o cale deschisă/.test(deschisa.motiv), JSON.stringify(deschisa));
  const model = zonaOperatiei(ff({ fel: 'vectori', noduri: ['m'] }, {
    vectoriZona: [{ nod: 'm', forma: { tip: 'model' } as never, matrice: { ...I } }],
  }), []);
  assert.ok(!model.ok && /nodul m al zonei nu e un contur/.test(model.motiv), JSON.stringify(model));
});

test('conturul: silueta celulelor pline, în lume, cu lărgirea; pe două elemente, refuz', () => {
  // Grila de 4 × 4 cu celula 0,5, mutată la (10, 20); pline doar (1, 1), (2, 1), (1, 2), (2, 2): pătratul [10,5; 11,5] × [20,5; 21,5].
  const g = grila(4, 4, 0.5, (i, j) => i >= 1 && i <= 2 && j >= 1 && j <= 2, { ...I, e: 10, f: 20 });
  const r = zonaOperatiei(ff({ fel: 'contur', distanta: 2 }), [g]);
  assert.ok(r.ok && r.zona);
  assert.equal(r.zona.d, 2);
  assert.equal(r.zona.inele.length, 1);
  const p = puncte(r.zona.inele[0]!);
  const xs = p.map((q) => q[0]!), ys = p.map((q) => q[1]!);
  assert.deepEqual([Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)], [10.5, 11.5, 20.5, 21.5]);
  const doua = zonaOperatiei(ff({ fel: 'contur', distanta: 0 }), [g, g]);
  assert.ok(!doua.ok && /un singur model sau relief/.test(doua.motiv), JSON.stringify(doua));
});

test('nivelul din jur: doar celulele goale primesc −nivel (sau fața); fără inJur, câmpul rămâne', () => {
  const plin = (i: number): boolean => i === 1;
  const g = grila(3, 1, 1, plin);
  cuNivelulDinJur(g, undefined, undefined);
  assert.deepEqual([...g.r.z], [-5, -5, -5]);
  cuNivelulDinJur(g, 'nivel', 2.5);
  assert.deepEqual([...g.r.z], [-2.5, -5, -2.5]);
  cuNivelulDinJur(g, 'fata', undefined);
  assert.deepEqual([...g.r.z].map((v) => v + 0), [0, -5, 0]);
});

// ---------------------------------------------------------------------------------------------------------------
// Programul: semisfera de rază 15, instanța la (40, 40), finisată cu bila Ø6; mutările judecate de oracolul zonelor.

const op = (v: Liber): Liber => ({
  id: 'o', tip: 'profil', noduri: ['e'], scula: { numar: 1, nume: 'freza plata', diametru: 6 }, latura: 'exterior', sens: 'urcare',
  adancime: 6, pas: 3, urechi: null, rampa: null, intrari: null, colturi: null, ...v,
});
const finisare = (v: Liber = {}): Liber => op({
  id: 'f', tip: 'finisare', noduri: ['m'], scula: { numar: 2, nume: 'freza bila', diametru: 6, forma: { tip: 'bila' } }, latura: 'pe-linie',
  adancime: 16, pas: 5, pasLateral: 1.5, finisare: { unghi: 0 }, ...v,
});
const degrosare = (v: Liber = {}): Liber => op({
  id: 'd', tip: 'degrosare', noduri: ['m'], scula: { numar: 1, nume: 'freza plata', diametru: 6 }, latura: 'pe-linie',
  adancime: 16, pas: 5, pasLateral: 4, degrosare: { adaos: 0.5, unghi: 0 }, ...v,
});

async function forma(): Promise<FormaModel> {
  const camp = campConservativ(T, {}, CELULA), c = cutieRetea(T);
  return {
    tip: 'model', retea: await amprentaRetea(T), fisier: 'semisfera.stl', triunghiuri: T.length / 9,
    cutie: { min: [...c.min], max: [...c.max] }, asezare: {}, celula: CELULA, marime: [...camp.marime],
  };
}

function doc(f: FormaModel, operatii: readonly Liber[]): Document {
  const r = incarca({
    schema: 45, rev: 0,
    piese: [{
      id: 'p',
      radacina: {
        tip: 'grup', id: 'g', matrice: { ...I },
        copii: [
          { tip: 'element', id: 'e', forma: { tip: 'dreptunghi', latime: 20, inaltime: 16, razaColt: 0 }, matrice: { ...I, e: 4, f: 8 } },
          { tip: 'element', id: 'l', forma: { tip: 'cale', inchis: false, varfuri: [{ p: { x: 0, y: 0 }, s: { tip: 'L' } }, { p: { x: 10, y: 0 }, s: { tip: 'L' } }] }, matrice: { ...I } },
          { tip: 'element', id: 'm', forma: f, matrice: { ...I } },
        ],
      },
      operatii: [...operatii],
    }],
    foi: [{ id: 'f1', stoc: { latime: 200, inaltime: 150, grosime: 18 }, instante: [{ id: 'i', piesa: 'p', x: 40, y: 40, rotire: 0 }] }],
  });
  if (!r.ok) assert.fail(r.motiv);
  return r.doc;
}

function resurse(d: Document): ResurseRelief {
  return Object.fromEntries(modeleFinisare(d, 0).map((f) => {
    const c = campConservativ(T, {}, f.celula);
    return [cheieCampModel(f), { camp: { nx: c.nx, ny: c.ny, v: c.v } }];
  }));
}

function pasiOperatiei(p: Program, re: RegExp): PasZ[] {
  let x = 0, y = 0, z = p.zSigur, aici = false;
  const out: PasZ[] = [];
  // Blocurile de tăieri (ADR 0324, felia 18.1↑h-12) se desfac în tăierile lor.
  for (const m of desfaMiscari(p.miscari)) {
    if (m.tip === 'eticheta') { aici = re.test(m.text); continue; }
    if (m.tip !== 'rapida' && m.tip !== 'taiere') continue;
    x = m.la.X ?? x; y = m.la.Y ?? y; z = m.la.Z ?? z;
    if (aici) out.push({ x, y, z, rapida: m.tip === 'rapida' });
  }
  return out;
}

const taieSubFata = (pasi: readonly PasZ[]): number => pasi.filter((q) => !q.rapida && q.z < -1e-6).length;

test('finisarea în dreptunghiul rotit al piesei: nicio tăiere cu freza în afara lui (oracolul zonelor), dar taie înăuntru', async () => {
  const f = await forma();
  const d = doc(f, [finisare({ zona: { fel: 'dreptunghi', x: 5, y: 4, w: 14, h: 18, unghi: 30 } })]);
  const r = programDinDocument(d, REGIM_IMPLICIT, 0, false, undefined, resurse(d));
  if (!r.ok) assert.fail(r.motiv);
  const pasi = pasiOperatiei(r.program, /finisarea/);
  assert.ok(taieSubFata(pasi) > 50, `${taieSubFata(pasi)} tăieri sub față`);
  // Pe hârtie, în lume: instanța la (40, 40), fără rotire, deci colțul (45, 44), unghiul 30°.
  const z: ZonaHartie = { fel: 'dreptunghi', x: 45, y: 44, w: 14, h: 18, unghi: 30 };
  const pr = judecaZona(pasi, z, 'inauntru', 3);
  assert.deepEqual(pr.slice(0, 3), [], `${pr.length} tăieri în afara zonei`);
  // Martorul: fără zonă, oracolul găsește tăieri în afara dreptunghiului.
  const fara = programDinDocument(doc(f, [finisare()]), REGIM_IMPLICIT, 0, false, undefined, resurse(d));
  assert.ok(fara.ok && judecaZona(pasiOperatiei(fara.program, /finisarea/), z, 'inauntru', 3).length > 0);
});

test('degroșarea în vectorii piesei (dreptunghiul `e`), cu marginea „centru”: oracolul zonelor pe mutări', async () => {
  const f = await forma();
  const d = doc(f, [degrosare({ zona: { fel: 'vectori', noduri: ['e'], margine: 'centru' } })]);
  const r = programDinDocument(d, REGIM_IMPLICIT, 0, false, undefined, resurse(d));
  if (!r.ok) assert.fail(r.motiv);
  const pasi = pasiOperatiei(r.program, /degroșarea/);
  assert.ok(taieSubFata(pasi) > 20, `${taieSubFata(pasi)} tăieri sub față`);
  // `e` în lume: 20 × 16, colțul piesei (4, 8) + instanța (40, 40).
  const z: ZonaHartie = { fel: 'vectori', poligoane: [[{ x: 44, y: 48 }, { x: 64, y: 48 }, { x: 64, y: 64 }, { x: 44, y: 64 }]] };
  assert.deepEqual(judecaZona(pasi, z, 'centru', 3).slice(0, 3), []);
});

test('în jurul modelului, la 2 mm, cu nivelul 3 în jur: niciun vârf sub −3 deasupra unei celule goale, nicio tăiere în afară', async () => {
  const f = await forma();
  const d = doc(f, [finisare({ zona: { fel: 'contur', distanta: 2, margine: 'trece', inJur: 'nivel', nivel: 3 } })]);
  const r = programDinDocument(d, REGIM_IMPLICIT, 0, false, undefined, resurse(d));
  if (!r.ok) assert.fail(r.motiv);
  const pasi = pasiOperatiei(r.program, /finisarea/);
  assert.ok(taieSubFata(pasi) > 50);
  // Celulele cu rețea, din câmpul modelului, în lume (grila începe în colțul instanței).
  const c = campConservativ(T, {}, CELULA), celule: { x: number; y: number }[] = [];
  for (let j = 0; j < c.ny; j++) for (let i = 0; i < c.nx; i++) if (c.v[j * c.nx + i] === c.v[j * c.nx + i]) celule.push({ x: 40 + (i + 0.5) * CELULA, y: 40 + (j + 0.5) * CELULA });
  assert.ok(celule.length > 1000);
  const z: ZonaHartie = { fel: 'contur', celule, c: CELULA, unghi: 0, d: 2 };
  assert.deepEqual(judecaZona(pasi, z, 'trece', 3, 0.1).slice(0, 3), []);
  const gol = (x: number, y: number): boolean => {
    const i = Math.floor((x - 40) / CELULA), j = Math.floor((y - 40) / CELULA);
    return i < 0 || j < 0 || i >= c.nx || j >= c.ny || c.v[j * c.nx + i] !== c.v[j * c.nx + i];
  };
  assert.equal(judecaNivelul(pasi, gol, -3, 0.1), null);
  // Martorul: fără nivel, vârful coboară sub −3 lângă model.
  const fara = programDinDocument(doc(f, [finisare({ zona: { fel: 'contur', distanta: 2, margine: 'trece' } })]), REGIM_IMPLICIT, 0, false, undefined, resurse(d));
  assert.ok(fara.ok && judecaNivelul(pasiOperatiei(fara.program, /finisarea/), gol, -3, 0.1) !== null);
});

test('refuzurile lucrării: zona pe un profil, o cale deschisă în vectori (silueta pe două elemente: pe hârtie, mai sus)', async () => {
  const f = await forma();
  const pe = (o: Liber): string => {
    const r = programDinDocument(doc(f, [o]), REGIM_IMPLICIT, 0, false, undefined, resurse(doc(f, [finisare()])));
    return r.ok ? 'primit' : r.motiv;
  };
  assert.match(pe(op({ zona: { fel: 'contur', distanta: 1 } })), /zona e doar a unei finisări sau degroșări/);
  assert.match(pe(finisare({ zona: { fel: 'vectori', noduri: ['l'] } })), /nodul l al zonei e o cale deschisă/);
});

test('silueta unui relief (placa 18): celulele peste baza lui sunt pline, restul goale; pe un model, cele fără rețea', async () => {
  const { doc: d18, resurse: r18 } = await documentPlaca18();
  const f = finisariFoaie(d18, 0)[0];
  assert.ok(f && f.reliefuri.length === 1);
  const g = reliefElement(f.reliefuri[0]!, undefined, r18);
  if (!g.ok) assert.fail(g.motiv);
  const c = RELIEF.celula, nx = g.r.nx, celulaLa = (x: number, y: number): number => g.gol[Math.floor(y / c) * nx + Math.floor(x / c)]!;
  // Centrul calotei și platoul rampei: pline; un colț al reliefului și mijlocul dintre ele, sub y0 al rampei: goale.
  assert.equal(celulaLa(CALOTA.cx, CALOTA.cy), 0);
  assert.equal(celulaLa((RAMPA.x1 + RAMPA.x2) / 2, (RAMPA.y0 + RAMPA.y1) / 2), 0);
  assert.equal(celulaLa(1, 1), 1);
  assert.equal(celulaLa(RELIEF.latime - 1, 2), 1);
  let pline = 0;
  for (const v of g.gol) if (v === 0) pline++;
  assert.ok(pline > 0 && pline < g.gol.length / 2, `${pline} celule pline din ${g.gol.length}`);
});
