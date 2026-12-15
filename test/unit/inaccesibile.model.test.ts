/**
 * Zonele inaccesibile pe firul principal (ADR 0393 §2–§4, felia 21.B↑c), drumul prin workere: ascunsul pe benzi de rânduri, prin
 * workerul modelului (în Node, în proces), dă exact ascunsul pur pe toată grila; restul, pe grila de lucru redusă cu maximul,
 * prin workerul CAM, pe benzi, dă exact restul pur. Grilele au mai multe benzi (de 64, respectiv 48 de rânduri), ca o bandă
 * pusă greșit să se vadă. Plus memoria (un calcul ținut nu mai cere rețeaua), rețeaua lipsă și anularea.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { FormaModel } from '../../src/model/document.ts';
import { ascunse } from '../../src/model3d/ascunse.ts';
import { canonic, octetiRetea } from '../../src/model3d/retea.ts';
import { factorLucru, reduceMaxim, restMinim } from '../../src/cam/neajuns.ts';
import type { FrezaFinisare } from '../../src/cam/reliefFinisare.ts';
import { ascunseModel, golesteMemoriaInaccesibile, judecaModel, neajunsModel, RANDURI_ASCUNSE, RANDURI_NEAJUNS, type RestBanda } from '../../src/app/inaccesibileModel.ts';
import { mascaInaccesibil, numereInaccesibil } from '../../src/app/inaccesibileCalcul.ts';
import { campConservativ } from '../../src/model3d/camp.ts';
import { cheieCuFelie, fereastraFelie } from '../../src/model/fereastraFelie.ts';
import { cheieCampModel } from '../../src/model/finisare.ts';
import { restulFrezelor } from '../../src/ui/actiuniExportCalcul.ts';

type P = readonly [number, number, number];

/** O cutie închisă, cu normalele în afară (12 triunghiuri). */
function cutie(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): number[] {
  const p: P[] = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]];
  const fete = [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]] as const;
  const t: number[] = [];
  for (const [a, b, c, d] of fete) t.push(...p[a]!, ...p[b]!, ...p[c]!, ...p[a]!, ...p[c]!, ...p[d]!);
  return t;
}

// Două ciuperci pe o bază de 30 × 70 (rânduri peste mai multe benzi la celula de 0,25 mm: 280 de rânduri).
const T = canonic([
  ...cutie(0, 0, 0, 30, 70, 2),
  ...cutie(13, 8, 2, 17, 12, 10), ...cutie(6, 2, 10, 24, 18, 12),
  ...cutie(13, 50, 2, 17, 54, 7), ...cutie(8, 44, 7, 22, 62, 8),
]).T;
const OCTETI = octetiRetea(T);

function forma(asezare: FormaModel['asezare'], celula: number, retea = 'a'.repeat(64)): FormaModel {
  return { tip: 'model', retea, fisier: 'ciuperci.stl', triunghiuri: T.length / 9, cutie: { min: [0, 0, 0], max: [30, 70, 12] }, asezare, celula, marime: [30, 70, 12] } as FormaModel;
}

test('ascunsul prin worker, pe benzi, e exact ascunsul pur (mai multe benzi, așezat drept și rotit)', async () => {
  const cazuri: [FormaModel['asezare'], number][] = [[{}, 0.25], [{ unghiuri: [0, 0, 30] }, 0.3]];
  for (const [asezare, celula] of cazuri) {
    golesteMemoriaInaccesibile();
    const f = forma(asezare, celula), r = await ascunseModel(f, undefined, async () => OCTETI.slice());
    const p = ascunse(T, asezare, celula);
    assert.ok(r, 'rețeaua e în „browser”');
    assert.ok(r.ny > 2 * RANDURI_ASCUNSE, `${r.ny} rânduri: mai multe benzi`);
    assert.equal(r.nx, p.nx);
    assert.equal(r.ny, p.ny);
    assert.deepEqual([...r.v], [...p.v]);
    assert.ok(r.v.some((x) => x > 1), 'are aer');
  }
});

test('ascunsul ținut: a doua cerere nu mai așteaptă workerul; rețeaua lipsă dă null; o anulare respinge', async () => {
  golesteMemoriaInaccesibile();
  const f = forma({}, 0.25);
  const a = await ascunseModel(f, undefined, async () => OCTETI.slice());
  let cerute = 0;
  const b = await ascunseModel(f, undefined, async () => { cerute++; return OCTETI.slice(); });
  assert.ok(a && b);
  assert.equal(b.v, a.v, 'același tablou, din memorie');
  assert.ok(cerute <= 1);
  assert.equal(await ascunseModel(forma({}, 0.25, 'b'.repeat(64)), undefined, async () => null), null);
  const ctl = new AbortController();
  ctl.abort();
  golesteMemoriaInaccesibile();
  await assert.rejects(ascunseModel(f, ctl.signal, async () => OCTETI.slice()));
});

test('restul prin worker, pe benzi, e exact restul pur pe grila de lucru (q din raza celei mai mari freze)', async () => {
  golesteMemoriaInaccesibile();
  // Un câmp de 90 × 330 de celule de 0,1 mm, cu o vale de 3 mm (mai îngustă decât bila Ø5); golul (NaN) e baza.
  const nx = 90, ny = 330, v = new Float32Array(nx * ny);
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) v[j * nx + i] = (i > 30 && i < 60) ? 0 : (i + j) % 17 === 0 ? Number.NaN : 6 + 0.01 * ((i * 7 + j * 3) % 11);
  }
  const freze: FrezaFinisare[] = [{ fel: 'bila', raza: 2.5 }, { fel: 'plata', raza: 1.6 }];
  const banda: RestBanda = restulFrezelor;
  const r = await neajunsModel({ nx, ny, v }, 0.1, freze, 'model:proba', banda);
  assert.ok(r);
  const q = factorLucru(nx, ny, 0.1, 2.5), lucru = reduceMaxim(v, nx, ny, q);
  assert.equal(r.q, q);
  assert.equal(q, 3, 'q = ⌈2,5 / 12 / 0,1⌉ = 3, după cea mai mare freză (după cea mică ar fi 2)');
  assert.ok(lucru.ny > 2 * RANDURI_NEAJUNS, `${lucru.ny} rânduri: mai multe benzi`);
  const p = restMinim({ z: lucru.z, nx: lucru.nx, ny: lucru.ny, celula: q * 0.1, freze, j0: 0, j1: lucru.ny });
  assert.deepEqual(Array.from(r.v), [...p]);
  assert.ok(Array.from(r.v).some((x) => x > 1), 'valea îngustă rămâne');
  // Fără freze, nimic de judecat.
  assert.equal(await neajunsModel({ nx, ny, v }, 0.1, [], 'model:proba', banda), null);
});

test('ascunsul pe benzi primește doar triunghiurile benzii, cu cutia întregii rețele; împărțirea greșită se refuză', async () => {
  const { modelInBazin } = await import('../../src/jobs/bazinModel.ts');
  golesteMemoriaInaccesibile();
  const marimi: number[] = [];
  let cutii = 0, imparte = 0;
  const cere: typeof modelInBazin = (c, o) => {
    if (c.tip === 'imparte') imparte++;
    if (c.tip === 'ascunse') { marimi.push(c.retea.length); if (c.cutie) cutii++; }
    return modelInBazin(c, o);
  };
  const f = forma({}, 0.25), r = await ascunseModel(f, undefined, async () => OCTETI.slice(), cere);
  const p = ascunse(T, {}, 0.25);
  assert.ok(r);
  assert.deepEqual([...r.v], [...p.v]);
  assert.equal(imparte, 1);
  assert.equal(marimi.length, Math.ceil(p.ny / RANDURI_ASCUNSE));
  assert.equal(cutii, marimi.length);
  assert.ok(Math.max(...marimi) < T.length, `${Math.max(...marimi)} față de ${T.length}`);
  // Un worker care întoarce mai puține benzi, sau refuză împărțirea: eroarea spune ce.
  golesteMemoriaInaccesibile();
  const lipsa: typeof modelInBazin = async (c, o) => {
    const x = await modelInBazin(c, o);
    return x.tip === 'imparte' && x.ok ? { ...x, benzi: x.benzi.slice(1) } : x;
  };
  await assert.rejects(ascunseModel(f, undefined, async () => OCTETI.slice(), lipsa), /rețeaua împărțită are/);
  golesteMemoriaInaccesibile();
  const refuz: typeof modelInBazin = async (c, o) => (c.tip === 'imparte' ? { tip: 'imparte', ok: false, motiv: 'banda' } : modelInBazin(c, o));
  await assert.rejects(ascunseModel(f, undefined, async () => OCTETI.slice(), refuz), /refuzat împărțirea/);
});

test('ascunsul pe benzi, fără bază comună: bucățile au alte cutii, iar benzile din mijloc sunt goale', async () => {
  const T2 = canonic([...cutie(0, 0, 0, 10, 10, 4), ...cutie(3, 3, 4, 7, 7, 9), ...cutie(20, 60, 2, 30, 70, 6)]).T;
  const o2 = octetiRetea(T2);
  const f = { ...forma({ unghiuri: [0, 0, 20] }, 0.25, 'c'.repeat(64)), triunghiuri: T2.length / 9 } as FormaModel;
  golesteMemoriaInaccesibile();
  const r = await ascunseModel(f, undefined, async () => o2.slice());
  const p = ascunse(T2, { unghiuri: [0, 0, 20] }, 0.25);
  assert.ok(r && r.ny > 3 * RANDURI_ASCUNSE, `${r?.ny}`);
  assert.equal(r.nx, p.nx);
  assert.deepEqual([...r.v].map(String), [...p.v].map(String));
});

// ── Pe o felie (ADR 0394 §4, felia 21.C↑c-4) ──────────────────────────────────────────────────────────────────────────────

test('pe o felie: ascunsul din fereastră, din aceeași rețea; întregul și feliile nu se încurcă în memorie', async () => {
  golesteMemoriaInaccesibile();
  const citeste = async (): Promise<Uint8Array<ArrayBuffer>> => OCTETI.slice(), intreg = forma({}, 0.25);
  const tot = await ascunseModel(intreg, undefined, citeste);
  assert.ok(tot);
  assert.deepEqual([...tot.v], [...ascunse(T, {}, 0.25).v]);
  for (const felie of [{ jos: 0, sus: 7 }, { jos: 7, sus: 12 }]) {
    const r = await ascunseModel({ ...intreg, felie }, undefined, citeste);
    assert.ok(r);
    assert.deepEqual([...r.v], [...ascunse(T, {}, 0.25, felie).v], `[${felie.jos}, ${felie.sus}]`);
  }
  // Întregul, cerut din nou după felii, e tot el (nu felia ținută ultima).
  assert.deepEqual([...(await ascunseModel(intreg, undefined, citeste))!.v], [...tot.v]);
});

test('pe o felie: judecata locului are ascunsul din fereastră și restul pe z′ (pe hârtie: volumele inelelor de sub pălării)', async () => {
  golesteMemoriaInaccesibile();
  const citeste = async (): Promise<Uint8Array<ArrayBuffer>> => OCTETI.slice(), banda = async (): Promise<RestBanda> => restulFrezelor;
  const freze: FrezaFinisare[] = [{ fel: 'bila', raza: 2.5 }], c = 0.25, camp = campConservativ(T, {}, c);
  // Pe hârtie: inelul primei pălării (18 × 16 − 4 × 4 = 272 mm²) are aerul de la 2 la 10, al celei de-a doua (14 × 18 − 16 =
  // 236 mm²) de la 2 la 7. Felia [0, 7]: 5 și 5; felia [7, 12]: 3 și nimic; întregul: 8 și 5.
  const hartie = [[undefined, 272 + 236, 272 * 8 + 236 * 5], [{ jos: 0, sus: 7 }, 272 + 236, 272 * 5 + 236 * 5], [{ jos: 7, sus: 12 }, 272, 272 * 3]] as const;
  let ingust: number[] = [];
  for (const [felie, aria, volum] of hartie) {
    const f = felie ? { ...forma({}, c), felie } : forma({}, c);
    const j = await judecaModel({ forma: f, s: 1, freze, cheie: cheieCuFelie(cheieCampModel(f), f) }, () => 1, banda, undefined, citeste);
    if (j === null || j === 'lipsa') assert.fail(String(j));
    assert.ok(Math.abs(j.numere.ariaAscunsa - aria) < 1e-6, `${JSON.stringify(felie)}: aria ${j.numere.ariaAscunsa}`);
    assert.ok(Math.abs(j.numere.volumAscuns - volum) < 0.01, `${JSON.stringify(felie)}: volumul ${j.numere.volumAscuns}`);
    // Restul, ca restul pur pe câmpul ferestrei (z′, cu NaN la 0, ca în lucrare), redus cu maximul.
    const z = felie ? fereastraFelie(camp.v, felie) : camp.v, q = factorLucru(camp.nx, camp.ny, c, 2.5), lucru = reduceMaxim(z, camp.nx, camp.ny, q);
    const rest = { v: restMinim({ z: lucru.z, nx: lucru.nx, ny: lucru.ny, celula: q * c, freze, j0: 0, j1: lucru.ny }), nx: lucru.nx, ny: lucru.ny, q };
    const aer = ascunse(T, {}, c, felie).v;
    assert.deepEqual(Array.from(j.m), Array.from(mascaInaccesibil(camp.nx, camp.ny, 1, aer, rest, 1)), `${JSON.stringify(felie)}: masca`);
    assert.deepEqual(j.numere, numereInaccesibil(camp.nx, camp.ny, c, aer, rest, 1));
    ingust.push(j.numere.ariaIngusta);
  }
  // Pe felia de sus, picioarele și baza sunt sub fundul ei: rămân doar pălăria întâi (un platou) și golul, deci alt rest.
  assert.ok(ingust[0]! > 0 && ingust[2] !== ingust[0], `prea îngust: ${ingust.join(' / ')}`);
  ingust = [];
});
