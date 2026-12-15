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
import { golesteMemoriaCampurilor, resurseModele } from '../../src/app/campuriModel.ts';
import { modelInBazin, ModelAnulat, ModelCazut } from '../../src/jobs/bazinModel.ts';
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

test.beforeEach(() => { golesteMemoriaCampurilor(); });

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

// ---- Recenzia lui 20.1↑d-2: rândurile din grila rețelei, benzile, memoria, anularea, căderea workerului ----


function aceleasi(x: unknown, f: FormaModel): void {
  const c = campConservativ(T, f.asezare, f.celula);
  assert.ok(x && typeof x === 'object' && 'camp' in x);
  const camp = (x as { camp: { nx: number; ny: number; v: Float32Array } }).camp;
  assert.equal(camp.nx, c.nx);
  assert.equal(camp.ny, c.ny);
  assert.equal(camp.v.length, c.v.length);
  for (let k = 0; k < c.v.length; k++) assert.ok(Object.is(camp.v[k], c.v[k]), `celula ${k}`);
}

test('grila câmpului e a rețelei, nu `marime` din document: un rând în plus sau în minus în document nu schimbă nimic', async () => {
  const a = await forma(0.5);
  // Ca după o scalare din mânere (20 → 22 mm): documentul ține o mărime rotunjită altfel decât vârfurile rețelei. Memoria se
  // golește la fiecare pas (cheia nu ține `marime`), iar cererile numărate arată că fiecare câmp chiar s-a făcut (recenzia
  // lui d-2: altfel −0,5 și +0,25 luau câmpul din memorie).
  for (const dy of [0.5, -0.5, 0.25]) {
    golesteMemoriaCampurilor();
    let cereri = 0;
    const cere: typeof modelInBazin = (c, o) => { cereri++; return modelInBazin(c, o); };
    const f: FormaModel = { ...a, marime: [a.marime[0], a.marime[1] + dy, a.marime[2]] };
    const rs = await resurseModele(doc([f]), 0, baza({ [a.retea]: octetiRetea(T) }), undefined, { cere });
    assert.ok(cereri >= 1, `${dy}: câmpul n-a fost făcut`);
    aceleasi(rs[cheieCampModel(f)], f);
  }
});

test('câmpul pe benzi de rânduri, oricât de mici, e același cu cel dintr-o bucată', async () => {
  golesteMemoriaCampurilor();
  const a = await forma(0.25), d = doc([a]);
  for (const banda of [1, 7, 64]) {
    golesteMemoriaCampurilor();
    const rs = await resurseModele(d, 0, baza({ [a.retea]: octetiRetea(T) }), undefined, { banda, paralel: 3 });
    aceleasi(rs[cheieCampModel(a)], a);
  }
});

test('memoria după cheie: același model nu se mai citește și nu se mai calculează; altă celulă, da', async () => {
  golesteMemoriaCampurilor();
  const a = await forma(0.25), b = await forma(0.5);
  let citiri = 0, cereri = 0;
  const citeste = async (x: string): Promise<Uint8Array<ArrayBuffer> | null> => { citiri++; return x === a.retea ? octetiRetea(T) : null; };
  const cere: typeof modelInBazin = (c, o) => { cereri++; return modelInBazin(c, o); };
  await resurseModele(doc([a]), 0, citeste, undefined, { cere });
  const c1 = citiri, r1 = cereri;
  assert.ok(c1 === 1 && r1 >= 1);
  const rs = await resurseModele(doc([a]), 0, citeste, undefined, { cere });
  assert.equal(citiri, c1);
  assert.equal(cereri, r1);
  aceleasi(rs[cheieCampModel(a)], a);
  await resurseModele(doc([b]), 0, citeste, undefined, { cere });
  assert.equal(citiri, c1 + 1);
});

test('anularea ajunge la cererile workerului, iar un calcul anulat nu rămâne în memorie', async () => {
  golesteMemoriaCampurilor();
  const a = await forma(0.25), d = doc([a]);
  const ac = new AbortController();
  const semnale: (AbortSignal | undefined)[] = [];
  const cere: typeof modelInBazin = (c, o) => { semnale.push(o?.semnal); ac.abort(); return modelInBazin(c, o); };
  await assert.rejects(resurseModele(d, 0, baza({ [a.retea]: octetiRetea(T) }), ac.signal, { cere }), ModelAnulat);
  assert.ok(semnale.length >= 1 && semnale.every((s) => s !== undefined));
  const rs = await resurseModele(d, 0, baza({ [a.retea]: octetiRetea(T) }));
  aceleasi(rs[cheieCampModel(a)], a);
});

test('un worker căzut sau un răspuns cu alte rânduri decât cele cerute: lucrarea spune motivul, nu „rețeaua lipsește”', async () => {
  const a = await forma(0.25), d = doc([a]);
  const cazuri: [typeof modelInBazin, RegExp][] = [
    [() => Promise.reject(new ModelCazut('modelul n-a răspuns în 60 s')), /n-a răspuns în 60 s/],
    [async (c, o) => {
      const r = await modelInBazin(c, o);
      return r.tip === 'camp' && r.ok ? { ...r, ny: r.ny + 1 } : r;
    }, /câmpul modelului „semisfera\.stl”/],
    [async (c, o) => {
      const r = await modelInBazin(c, o);
      return r.tip === 'camp' && r.ok ? { ...r, v: r.v.slice(r.nx) } : r;
    }, /câmpul modelului „semisfera\.stl”/],
    // Împărțirea rețelei (20.1↑j): o bandă lipsă, un refuz, alt răspuns.
    [async (c, o) => {
      const r = await modelInBazin(c, o);
      return r.tip === 'imparte' && r.ok ? { ...r, benzi: r.benzi.slice(1) } : r;
    }, /rețeaua împărțită are/],
    [async (c, o) => (c.tip === 'imparte' ? { tip: 'imparte', ok: false, motiv: 'banda' } : modelInBazin(c, o)), /refuzat împărțirea/],
    [async (c, o) => (c.tip === 'imparte' ? modelInBazin({ ...c, tip: 'camp', j0: 0, j1: 1 } as never, o) : modelInBazin(c, o)), /altceva decât rețeaua împărțită/],
  ];
  for (const [cere, re] of cazuri) {
    golesteMemoriaCampurilor();
    const rs = await resurseModele(d, 0, baza({ [a.retea]: octetiRetea(T) }), undefined, { cere });
    const r = programDinDocument(d, REGIM_IMPLICIT, 0, false, undefined, rs);
    assert.ok(!r.ok && re.test(r.motiv) && !/nu e în acest browser/.test(r.motiv), r.ok ? '' : r.motiv);
    // Un motiv nu rămâne în memorie: data viitoare câmpul se încearcă din nou și iese.
    aceleasi((await resurseModele(d, 0, baza({ [a.retea]: octetiRetea(T) })))[cheieCampModel(a)], a);
  }
});

test('după o bandă căzută, celelalte nu se mai cer, iar cele pornite deodată primesc anularea', async () => {
  const a = await forma(0.25), d = doc([a]);
  // „lent”: benzile pornite deodată nu ascultă anularea și se termină bine, după cea căzută; nici atunci nu se mai cer altele.
  for (const [paralel, cade] of [[1, 'raspuns'], [3, 'raspuns'], [1, 'worker'], [3, 'worker'], [3, 'lent']] as const) {
    golesteMemoriaCampurilor();
    let cereri = 0;
    const semnale: AbortSignal[] = [];
    const cere: typeof modelInBazin = async (c, o) => {
      // Împărțirea rețelei (20.1↑j) merge înaintea benzilor: nu e o bandă.
      if (c.tip === 'imparte') return modelInBazin(c, o);
      const k = cereri++;
      if (o?.semnal) semnale.push(o.semnal);
      if (cade === 'lent' && k > 0) {
        const r = await modelInBazin(c, {});
        await new Promise((ok) => { setTimeout(ok, 20); });
        return r;
      }
      if (k === 0) {
        if (cade === 'worker' || cade === 'lent') throw new ModelCazut('modelul n-a răspuns în 60 s');
        const r = await modelInBazin(c, o);
        return r.tip === 'camp' && r.ok ? { ...r, ny: r.ny + 1 } : r;
      }
      // Celelalte benzi pornite deodată așteaptă până le oprește banda căzută.
      return new Promise((_, respinge) => {
        if (o?.semnal?.aborted) { respinge(new ModelAnulat()); return; }
        o?.semnal?.addEventListener('abort', () => { respinge(new ModelAnulat()); }, { once: true });
      });
    };
    const rs = await resurseModele(d, 0, baza({ [a.retea]: octetiRetea(T) }), undefined, { banda: 1, paralel, cere });
    const x = rs[cheieCampModel(a)];
    assert.ok(x && 'motivCamp' in x, `${paralel}/${cade}: fără motiv`);
    assert.ok(cereri <= paralel, `${paralel}/${cade}: ${cereri} cereri după banda căzută`);
    assert.ok(semnale.every((s) => s.aborted), `${paralel}/${cade}: o bandă pornită n-a primit anularea`);
  }
});

test('traseul anulat cât se face câmpul modelului: respins cu `CalculAnulat`, ca orice calcul al workerului CAM', async () => {
  const { programTraseu, CalculAnulat } = await import('../../src/ui/actiuniExportCalcul.ts');
  const a = await forma(0.25), ac = new AbortController();
  ac.abort();
  await assert.rejects(programTraseu(doc([a]), ac.signal), CalculAnulat);
});
