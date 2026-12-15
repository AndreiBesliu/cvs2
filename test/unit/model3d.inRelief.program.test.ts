/**
 * „Fă relief din model” (ADR 0350, felia 20.1↑k), pe programul tăiat: același model, sub un grup scalat cu s (și oglindit),
 * tăiat ca model și apoi ca relieful făcut din el (valorile și felia înmulțite cu s, `src/model3d/inRelief.ts`), cu finisarea și
 * degroșarea, cu felie și fără. Stratul are `conservativ: true` (documentul v47): CAM-ul îl citește ca pe câmpul modelului, cu golul ca la model, deci
 * mișcările trebuie să fie aceleași, la toleranța rotunjirii dalelor, și cu zona `contur` (și cu nivelul din jur).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { incarca } from '../../src/model/incarcare.ts';
import { programDinDocument, REGIM_IMPLICIT } from '../../src/cam/job.ts';
import { cheieCampModel } from '../../src/model/finisare.ts';
import { campConservativ } from '../../src/model3d/camp.ts';
import { amprentaRetea, cutieRetea } from '../../src/model3d/retea.ts';
import { felieInRelief, scaraNod, valoriInRelief } from '../../src/model3d/inRelief.ts';
import { reliefInBazin } from '../../src/jobs/bazinRelief.ts';
import { desfaMiscari } from '../../src/ir/blocuri.ts';
import type { Document, FormaModel, FormaRelief } from '../../src/model/document.ts';
import type { ResurseRelief } from '../../src/relief/resurse.ts';
import { semisferaO } from '../oracles/model3d.ts';

type Liber = Record<string, unknown>;
const T = Float32Array.from(semisferaO(15, 15, 15, 24, 48));
const CELULA = 0.25;
const camp0 = campConservativ(T, {}, CELULA);
/** Semisfera pe o placă: celulele fără rețea dinăuntru devin baza (0), iar o margine de 4 celule rămâne fără rețea (NaN). */
const camp = (() => {
  const v = Float32Array.from(camp0.v);
  for (let j = 0; j < camp0.ny; j++) for (let i = 0; i < camp0.nx; i++) {
    const k = j * camp0.nx + i, margine = i < 4 || j < 4 || i >= camp0.nx - 4 || j >= camp0.ny - 4;
    if (margine) v[k] = NaN; else if (v[k] !== v[k]) v[k] = 0;
  }
  return { nx: camp0.nx, ny: camp0.ny, v, marime: camp0.marime };
})();

const finisare: Liber = {
  id: 'f', tip: 'finisare', noduri: ['m'], scula: { numar: 2, nume: 'freza bila', diametru: 6, forma: { tip: 'bila' } }, latura: 'pe-linie',
  sens: 'urcare', adancime: 30, pas: 5, pasLateral: 1.5, finisare: { unghi: 0 }, urechi: null, rampa: null, intrari: null, colturi: null,
};
const degrosare: Liber = {
  id: 'd', tip: 'degrosare', noduri: ['m'], scula: { numar: 1, nume: 'freza plata', diametru: 6 }, latura: 'pe-linie',
  sens: 'urcare', adancime: 30, pas: 5, pasLateral: 4, degrosare: { adaos: 0.5, unghi: 0 }, urechi: null, rampa: null, intrari: null, colturi: null,
};

function doc(forma: FormaModel | FormaRelief, s: number, oglinda: boolean, zona?: Liber): Document {
  const d = {
    schema: 47, rev: 0,
    piese: [{
      id: 'p',
      radacina: {
        tip: 'grup', id: 'g', matrice: { a: oglinda ? -s : s, b: 0, c: 0, d: s, e: oglinda ? 40 * s : 0, f: 0 },
        copii: [{ tip: 'element', id: 'm', forma, matrice: { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 } }],
      },
      operatii: zona ? [{ ...degrosare, zona }, { ...finisare, zona }] : [degrosare, finisare],
    }],
    foi: [{ id: 'f1', stoc: { latime: 300, inaltime: 300, grosime: 40 }, instante: [{ id: 'i', piesa: 'p', x: 20, y: 20, rotire: 0 }] }],
  };
  const r = incarca(d);
  if (!r.ok) assert.fail(r.motiv);
  return r.doc;
}

type Pas = { x: number; y: number; z: number };
function pasi(d: Document, rs: ResurseRelief): Pas[] {
  const r = programDinDocument(d, REGIM_IMPLICIT, 0, false, undefined, rs);
  if (!r.ok) assert.fail(r.motiv);
  const out: Pas[] = [];
  let x = 0, y = 0, z = r.program.zSigur;
  for (const m of desfaMiscari(r.program.miscari)) {
    if (m.tip !== 'rapida' && m.tip !== 'taiere') continue;
    x = m.la.X ?? x; y = m.la.Y ?? y; z = m.la.Z ?? z;
    out.push({ x, y, z });
  }
  return out;
}

const CONTUR: Liber = { fel: 'contur', distanta: 2 };
const NIVEL: Liber = { fel: 'contur', distanta: 2, inJur: 'nivel', nivel: 28 };
const cazuri: ReadonlyArray<readonly [number, boolean, { jos: number; sus: number } | undefined, Liber | undefined, string]> = [
  [1, false, undefined, undefined, ''], [2, false, undefined, undefined, ''], [0.5, false, undefined, undefined, ''],
  [2, true, undefined, undefined, ', oglindit'], [2, false, { jos: 3, sus: 9 }, undefined, ', cu felie'],
  [2, false, undefined, CONTUR, ', zona contur'], [1, false, undefined, NIVEL, ', zona contur cu nivelul din jur'],
  [2, true, { jos: 3, sus: 9 }, CONTUR, ', oglindit, cu felie și zona contur'],
];
for (const [s, oglinda, felie, zona, nume] of cazuri) {
  test(`degroșarea și finisarea: modelul și relieful lui, aceleași mișcări (s = ${s}${nume})`, async () => {
    const c = cutieRetea(T);
    const model: FormaModel = {
      tip: 'model', retea: await amprentaRetea(T), fisier: 'semisfera.stl', triunghiuri: T.length / 9,
      cutie: { min: [...c.min], max: [...c.max] }, asezare: {}, celula: CELULA, marime: [...camp.marime], ...(felie ? { felie } : {}),
    };
    const dm = doc(model, s, oglinda, zona);
    const p1 = pasi(dm, { [cheieCampModel(model)]: { camp: { nx: camp.nx, ny: camp.ny, v: camp.v } } });
    const sc = scaraNod(dm.piese[0]!.radacina, 'm')!;
    assert.ok(Math.abs(sc - s) < 1e-12);
    const r = await reliefInBazin({ tip: 'din-grila', nx: camp.nx, ny: camp.ny, celula: CELULA, valori: valoriInRelief(camp.v, sc) });
    if (!r.ok || r.tip !== 'din-imagine') assert.fail(JSON.stringify(r));
    const f2 = felie ? felieInRelief(felie, sc)! : undefined;
    const relief: FormaRelief = {
      tip: 'relief', nx: camp.nx, ny: camp.ny, celula: CELULA,
      straturi: [{ id: 's1', dale: r.amprenta, nume: 'Din model', mod: 'aduna', vizibil: true, conservativ: true }], ...(f2 ? { felie: f2 } : {}),
    };
    const p2 = pasi(doc(relief, s, oglinda, zona), { [r.amprenta]: { text: r.harta, octeti: r.octeti } });
    assert.ok(p1.length > 100, `${p1.length} mișcări`);
    if (p2.length !== p1.length) {
      let k = 0; while (k < Math.min(p1.length, p2.length) && Math.abs(p1[k]!.x - p2[k]!.x) < 1e-6 && Math.abs(p1[k]!.y - p2[k]!.y) < 1e-6 && Math.abs(p1[k]!.z - p2[k]!.z) < 0.01) k++;
      assert.fail(`${p1.length} față de ${p2.length} de mișcări; prima diferență la ${k}: ${JSON.stringify(p1.slice(k - 2, k + 3))} față de ${JSON.stringify(p2.slice(k - 2, k + 3))}`);
    }
    const tol = 15 * s / 131_068 + 1e-3;
    let maxD = 0;
    for (let k = 0; k < p1.length; k++) {
      const a = p1[k]!, b = p2[k]!;
      assert.ok(Math.abs(a.x - b.x) < 1e-6 && Math.abs(a.y - b.y) < 1e-6, `[${k}] XY ${JSON.stringify(a)} față de ${JSON.stringify(b)}`);
      // Dalele stratului conservativ se cuantizează în sus (linia 3D): relieful nu coboară niciodată sub model.
      assert.ok(b.z >= a.z - 1e-9, `[${k}] relieful coboară sub model: ${b.z} < ${a.z}`);
      maxD = Math.max(maxD, Math.abs(a.z - b.z));
    }
    assert.ok(maxD <= tol, `Z diferă cu ${maxD} (toleranța ${tol})`);
  });
}
