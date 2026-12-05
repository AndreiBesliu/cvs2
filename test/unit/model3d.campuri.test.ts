/**
 * Câmpurile modelelor 3D pentru CAM (ADR 0350 §4, felia 20.1↑d-2): pe firul principal, rețeaua fiecărui model degroșat sau
 * finisat pe foaie se citește din baza modelelor, câmpul ei se face în workerul modelului (aici, în proces) și ajunge printre
 * resursele CAM-ului, sub `cheieCampModel`. Câmpul e chiar al nucleului (`campConservativ`), celulă cu celulă; o rețea lipsă
 * sau o grilă refuzată nu dă nimic, iar lucrarea spune motivul. Programul făcut cu ele trece de oracol.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { incarca } from '../../src/model/incarcare.ts';
import { programDinDocument, REGIM_IMPLICIT } from '../../src/cam/job.ts';
import { cheieCampModel } from '../../src/model/finisare.ts';
import { campConservativ } from '../../src/model3d/camp.ts';
import { amprentaRetea, cutieRetea, octetiRetea } from '../../src/model3d/retea.ts';
import { resurseModele } from '../../src/app/campuriModel.ts';
import type { Document, FormaModel } from '../../src/model/document.ts';
import { semisferaO } from '../oracles/model3d.ts';

type Liber = Record<string, unknown>;
const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const T = Float32Array.from(semisferaO(15, 15, 15, 24, 48));

async function forma(celula: number, asezare: FormaModel['asezare'] = {}): Promise<FormaModel> {
  const camp = campConservativ(T, asezare, celula), c = cutieRetea(T);
  return {
    tip: 'model', retea: await amprentaRetea(T), fisier: 'semisfera.stl', triunghiuri: T.length / 9,
    cutie: { min: [...c.min], max: [...c.max] }, asezare, celula, marime: [...camp.marime],
  };
}

const finisare = (noduri: string[]): Liber => ({
  id: 'f', tip: 'finisare', noduri, scula: { numar: 2, nume: 'freza bila', diametru: 6, forma: { tip: 'bila' } }, latura: 'pe-linie',
  sens: 'urcare', adancime: 16, pas: 5, pasLateral: 1.5, finisare: { unghi: 0 }, urechi: null, rampa: null, intrari: null, colturi: null,
});

function doc(forme: readonly FormaModel[], cuFinisare = true): Document {
  const d = {
    schema: 40, rev: 0,
    piese: [{
      id: 'p',
      radacina: { tip: 'grup', id: 'g', matrice: { ...I }, copii: forme.map((f, k) => ({ tip: 'element', id: `m${k}`, forma: f, matrice: { ...I, e: 40 * k } })) },
      operatii: cuFinisare ? [finisare(forme.map((_, k) => `m${k}`))] : [],
    }],
    foi: [{ id: 'f1', stoc: { latime: 200, inaltime: 150, grosime: 18 }, instante: [{ id: 'i', piesa: 'p', x: 20, y: 40, rotire: 0 }] }],
  };
  const r = incarca(d);
  if (!r.ok) assert.fail(r.motiv);
  return r.doc;
}

const baza = (amprente: Record<string, Uint8Array<ArrayBuffer>>) => async (a: string): Promise<Uint8Array<ArrayBuffer> | null> => amprente[a] ?? null;

test('câmpul fiecărui model finisat: cel al nucleului, celulă cu celulă, sub cheia lui; două așezări, două câmpuri', async () => {
  const a = await forma(0.25), b = await forma(0.5, { scara: [2, 2, 2] }), d = doc([a, b]);
  const rs = await resurseModele(d, 0, baza({ [a.retea]: octetiRetea(T) }));
  assert.deepEqual(Object.keys(rs).sort(), [cheieCampModel(a), cheieCampModel(b)].sort());
  for (const f of [a, b]) {
    const x = rs[cheieCampModel(f)], c = campConservativ(T, f.asezare, f.celula);
    assert.ok(x && 'camp' in x);
    assert.equal(x.camp.nx, c.nx);
    assert.equal(x.camp.ny, c.ny);
    assert.equal(x.camp.v.length, c.v.length);
    for (let k = 0; k < c.v.length; k++) assert.ok(Object.is(x.camp.v[k], c.v[k]), `${f.celula}: celula ${k}`);
  }
});

test('fără finisare sau degroșare pe un model, nimic (nici baza nu se citește); rețeaua lipsă, nimic, iar lucrarea spune de ce', async () => {
  const a = await forma(0.25);
  let citiri = 0;
  const numara = async (): Promise<null> => { citiri++; return null; };
  assert.deepEqual(await resurseModele(doc([a], false), 0, numara), {});
  assert.equal(citiri, 0);
  const d = doc([a]), rs = await resurseModele(d, 0, numara);
  assert.equal(citiri, 1);
  assert.deepEqual(rs, {});
  const r = programDinDocument(d, REGIM_IMPLICIT, 0, false, undefined, rs);
  assert.ok(!r.ok && /rețeaua modelului „semisfera\.stl” nu e în acest browser/.test(r.motiv), r.ok ? '' : r.motiv);
});

test('octeții stricați ai unei rețele nu dau un câmp', async () => {
  const a = await forma(0.25);
  assert.deepEqual(await resurseModele(doc([a]), 0, baza({ [a.retea]: new Uint8Array(13) })), {});
});

test('programul făcut cu resursele de pe firul principal: finisarea pe model iese', async () => {
  const a = await forma(0.25), d = doc([a]);
  const rs = await resurseModele(d, 0, baza({ [a.retea]: octetiRetea(T) }));
  const r = programDinDocument(d, REGIM_IMPLICIT, 0, false, undefined, rs);
  if (!r.ok) assert.fail(r.motiv);
  assert.ok(r.program.miscari.some((m) => m.tip === 'eticheta' && /finisarea/.test(m.text)));
});
