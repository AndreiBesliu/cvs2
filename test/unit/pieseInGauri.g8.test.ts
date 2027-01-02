/**
 * Felia 28.9↑g-8 (ADR 0133, precizarea din 02.01; dubla recenzie a lui 28.9↑g-7). Nivelul cuibăririi se socotește pe fiecare
 * tăietură (punctul conturului ei), nu pe instanță: o piesă cu mai multe elemente, doar unele în gaură, și insula din gaura
 * aceleiași piese se taie înaintea găurii; gruparea pe freză nu trece granița nivelurilor; bugetul nu se mai termină pe tăcute;
 * pragul „prin foaie” e al postului (3 zecimale în mm). Fiecare caz e scenariul recenziei, pe programul scris și pe oracol
 * (`test/oracles/gauri.ts`, invarianta 15), cu martorul ordinii rele; la fel riscurile ferestrei (`riscuri`) și unirea pe freză.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { documentNou, type Document, type FormaDoc, type Operatie } from '../../src/model/document.ts';
import { elementeFoaie, taieturiFoaie } from '../../src/model/lume.ts';
import { ordineTaieturi, taieturiAutomate } from '../../src/model/ordineTaieturi.ts';
import { cheiePas, ordinePasi } from '../../src/model/finisare.ts';
import { cuibariri, niveluri } from '../../src/model/pieseInGauri.ts';
import { cuprinseFoaie } from '../../src/model/cuprinseFoaie.ts';
import { unesteCuFreza } from '../../src/model/unireFreza.ts';
import { aliniatePeGlobal, ceDifera, riscuri, riscuriToate, type RandOrdine } from '../../src/ui/ordineExport.ts';
import { calculeazaExport } from '../../src/ui/actiuniExportCalcul.ts';
import { textProgram } from '../../src/post/octeti.ts';
import { poarta, type ContextPoarta } from '../oracles/poarta.ts';
import { regiuneDinDocument } from '../oracles/regiune.ts';
import { gauriCareCuprindO } from '../oracles/gauri.ts';
import type { DocV47O } from '../oracles/document.ts';

const T = (x: number, y: number) => ({ a: 1, b: 0, c: 0, d: 1, e: x, f: y });
const T1 = { numar: 1, nume: 'freza plata', diametru: 6 };
const T2 = { numar: 2, nume: 'freza plata', diametru: 3 };
const dr = (l: number, h: number): FormaDoc => ({ tip: 'dreptunghi', latime: l, inaltime: h, razaColt: 0 });

type Elem = { readonly id: string; readonly forma: FormaDoc; readonly x: number; readonly y: number };
type Op = {
  readonly id: string; readonly noduri: readonly string[]; readonly latura: Operatie['latura']; readonly adancime?: number;
  readonly scula?: Operatie['scula']; readonly rang?: number;
};

/** O piesă-grup din elemente (în sistemul ei) și operații de profil; prin foaie (18 mm) implicit. */
function piesa(id: string, elemente: readonly Elem[], ops: readonly Op[]): Document['piese'][number] {
  return {
    id, radacina: { tip: 'grup', id: `${id}-g`, matrice: T(0, 0), copii: elemente.map((e) => ({ tip: 'element', id: e.id, forma: e.forma, matrice: T(e.x, e.y) })) },
    operatii: ops.map((o) => ({
      id: o.id, tip: 'profil', noduri: [...o.noduri], scula: o.scula ?? T1, latura: o.latura, sens: 'urcare', adancime: o.adancime ?? 18, pas: 6,
      urechi: null, rampa: null, intrari: null, colturi: null, ...(o.rang !== undefined ? { rang: o.rang } : {}),
    })),
  };
}

function doc(piese: readonly Document['piese'][number][], instante: readonly { id: string; piesa: string; x: number; y: number }[], lat = 400, inalt = 300): Document {
  const d = documentNou({ latime: lat, inaltime: inalt, grosime: 18 });
  const foaie = d.foi[0]!;
  return { ...d, piese: [...piese], foi: [{ ...foaie, instante: instante.map((i) => ({ ...i, rotire: 0 })) }] };
}

/** Eticheta fiecărei coborâri la adâncime (G1 cu Z negativ), în ordine. */
function coborari(text: string): { eticheta: string; z: number }[] {
  let eticheta = '';
  const rez: { eticheta: string; z: number }[] = [];
  for (const l of text.split('\n')) {
    const e = /^\(([a-z0-9]+\/[a-z0-9]+): /.exec(l);
    if (e) { eticheta = e[1]!; continue; }
    const mz = /Z(-?[\d.]+)/.exec(l);
    if (mz && Number(mz[1]) < 0 && /^G[123]/.test(l)) rez.push({ eticheta, z: Number(mz[1]) });
  }
  return rez;
}
/** Ordinea etichetelor în program, fără repetiții consecutive. */
const etichete = (text: string): string[] => coborari(text).reduce<string[]>((r, c) => (r.at(-1) === c.eticheta ? r : [...r, c.eticheta]), []);

const ctxPoarta = (d: Document): ContextPoarta => ({
  foaie: { latime: d.foi[0]!.stoc.latime, inaltime: d.foi[0]!.stoc.inaltime, grosime: 18 }, origine: 'stanga-jos', z0: 'sus', diametruScula: 6, pas: 6,
  supracursa: 0, asteptareAx: 3, regiune: regiuneDinDocument(d as unknown as DocV47O), avansPlonjare: 300,
});

async function program(d: Document): Promise<string> {
  let r = await calculeazaExport(d, { origine: 'stanga-jos', z0: 'sus' });
  if (!r.ok && 'cereConfirmare' in r && r.cereConfirmare) r = await calculeazaExport(d, { origine: 'stanga-jos', z0: 'sus', confirmareIesire: r.cereConfirmare });
  assert.ok(r.ok, r.ok ? '' : r.motiv);
  return textProgram(r.fisiere[0]!);
}

/** Programul ordinii automate: ordinea etichetelor e cea a lucrării, iar poarta nu găsește nicio piesă tăiată după gaura ei. */
async function automat(d: Document, asteptat: readonly string[]): Promise<void> {
  assert.deepEqual(ordineTaieturi(d).map((t) => t.idLume), asteptat);
  const text = await program(d);
  assert.deepEqual(etichete(text), asteptat);
  assert.deepEqual(poarta(text, ctxPoarta(d)).filter((i) => i.invarianta === 15).map((i) => i.mesaj), []);
}

/** Martorul porții: cu rangurile, gaura înaintea tăieturii `din`; poarta o spune (invarianta 15), pe tăietura aceea. */
async function martor(d: Document, din: string, gaura: string): Promise<void> {
  const v = poarta(await program(d), ctxPoarta(d)).filter((i) => i.invarianta === 15);
  assert.ok(v.some((i) => i.mesaj.startsWith(`piesa din gaură: ${din} `) && i.mesaj.includes(`după gaura ${gaura} `)), JSON.stringify(v.map((i) => i.mesaj)));
}

// Rama P (160 × 120, gaura prin foaie 80 × 60 în mijloc), pusă la (150, 150).
const P = piesa('P', [{ id: 'a', forma: dr(160, 120), x: -80, y: -60 }, { id: 'b', forma: dr(80, 60), x: -40, y: -30 }],
  [{ id: 'ext', noduri: ['a'], latura: 'exterior' }, { id: 'gaura', noduri: ['b'], latura: 'interior' }]);
const cuRang = (p: Document['piese'][number], ranguri: Record<string, number>): Document['piese'][number] => ({
  ...p, operatii: p.operatii.map((o) => ({ ...o, rang: ranguri[o.id] ?? 0 })),
});

test('piesa cu două elemente, primul afară, al doilea în gaură (o operație): elementul din gaură înaintea găurii; martorul porții', async () => {
  // Elementul de afară e și primul al piesei: punctul instanței (cum judeca 28.9↑g-7) cade afară.
  const M = piesa('M', [{ id: 'e2', forma: dr(20, 20), x: 100, y: -10 }, { id: 'e1', forma: dr(50, 36), x: -25, y: -18 }],
    [{ id: 'ext', noduri: ['e2', 'e1'], latura: 'exterior' }]);
  const inst = [{ id: 'p1', piesa: 'P', x: 150, y: 150 }, { id: 'm1', piesa: 'M', x: 150, y: 150 }];
  await automat(doc([P, M], inst), ['m1/e1', 'p1/b', 'p1/a', 'm1/e2']);
  // Oracolul, pe element: e1 stă în gaura lui P, e2 nu.
  assert.deepEqual([...gauriCareCuprindO(regiuneDinDocument(doc([P, M], inst) as unknown as DocV47O), 18)].map(([k, g]) => [k, g.map((x) => x.idLume)]), [['m1/e1', ['p1/b']]]);
  await martor(doc([cuRang(P, { gaura: 0, ext: 2 }), cuRang(M, { ext: 1 })], inst), 'm1/e1', 'p1/b');
});

test('piesa cu două operații, prima pe elementul de afară: operația din gaură înaintea găurii', async () => {
  const M = piesa('M', [{ id: 'e1', forma: dr(50, 36), x: -25, y: -18 }, { id: 'e2', forma: dr(20, 20), x: 100, y: -10 }],
    [{ id: 'x2', noduri: ['e2'], latura: 'exterior' }, { id: 'x1', noduri: ['e1'], latura: 'exterior' }]);
  await automat(doc([P, M], [{ id: 'p1', piesa: 'P', x: 150, y: 150 }, { id: 'm1', piesa: 'M', x: 150, y: 150 }]), ['m1/e1', 'p1/b', 'p1/a', 'm1/e2']);
});

test('piesa cu un element în gaură și un inel afară (exteriorul și gaura lui): doar elementul din gaură urcă', async () => {
  const M = piesa('M', [{ id: 'e1', forma: dr(50, 36), x: -25, y: -18 }, { id: 'e2a', forma: dr(40, 40), x: 95, y: -20 }, { id: 'e2b', forma: dr(16, 16), x: 107, y: -8 }],
    [{ id: 'x1', noduri: ['e1'], latura: 'exterior' }, { id: 'x2', noduri: ['e2a'], latura: 'exterior' }, { id: 'g2', noduri: ['e2b'], latura: 'interior' }]);
  await automat(doc([P, M], [{ id: 'p1', piesa: 'P', x: 150, y: 150 }, { id: 'm1', piesa: 'M', x: 150, y: 150 }]), ['m1/e1', 'p1/b', 'm1/e2b', 'p1/a', 'm1/e2a']);
});

test('insula din gaura aceleiași piese (o piesă-grup, ca un import DXF): insula, apoi gaura, apoi rama; martorul porții', async () => {
  const elemente = [{ id: 'a', forma: dr(160, 120), x: -80, y: -60 }, { id: 'b', forma: dr(80, 60), x: -40, y: -30 }, { id: 'c', forma: dr(50, 36), x: -25, y: -18 }];
  // Insula în aceeași operație cu rama (rolul exterior pe toată piesa) și cu operația ei.
  await automat(doc([piesa('P', elemente, [{ id: 'ext', noduri: ['a', 'c'], latura: 'exterior' }, { id: 'gaura', noduri: ['b'], latura: 'interior' }])],
    [{ id: 'p1', piesa: 'P', x: 200, y: 150 }]), ['p1/c', 'p1/b', 'p1/a']);
  const I2 = piesa('P', elemente, [{ id: 'ext', noduri: ['a'], latura: 'exterior' }, { id: 'gaura', noduri: ['b'], latura: 'interior' }, { id: 'ins', noduri: ['c'], latura: 'exterior' }]);
  await automat(doc([I2], [{ id: 'p1', piesa: 'P', x: 200, y: 150 }]), ['p1/c', 'p1/b', 'p1/a']);
  await martor(doc([cuRang(I2, { gaura: 0, ins: 1, ext: 2 })], [{ id: 'p1', piesa: 'P', x: 200, y: 150 }]), 'p1/c', 'p1/b');
});

test('rama cu două găuri, piesa în a doua: piesa întâi', async () => {
  const R = piesa('P', [{ id: 'a', forma: dr(300, 120), x: -150, y: -60 }, { id: 'b1', forma: dr(80, 60), x: -130, y: -30 }, { id: 'b2', forma: dr(80, 60), x: 50, y: -30 }],
    [{ id: 'ext', noduri: ['a'], latura: 'exterior' }, { id: 'g1', noduri: ['b1'], latura: 'interior' }, { id: 'g2', noduri: ['b2'], latura: 'interior' }]);
  const M = piesa('M', [{ id: 'a', forma: dr(50, 36), x: -25, y: -18 }], [{ id: 'ext', noduri: ['a'], latura: 'exterior' }]);
  await automat(doc([R, M], [{ id: 'p1', piesa: 'P', x: 200, y: 150 }, { id: 'm1', piesa: 'M', x: 290, y: 150 }]), ['m1/a', 'p1/b1', 'p1/b2', 'p1/a']);
});

test('gruparea pe freză nu trece granița nivelurilor: fereastra din gaura ramei (T2) înaintea găurii ramei (T1)', async () => {
  const R = piesa('P', [{ id: 'a', forma: dr(300, 240), x: -150, y: -120 }, { id: 'b', forma: dr(240, 180), x: -120, y: -90 }],
    [{ id: 'gaura', noduri: ['b'], latura: 'interior', scula: T1 }, { id: 'ext', noduri: ['a'], latura: 'exterior', scula: T1 }]);
  const W = piesa('W', [{ id: 'b', forma: dr(120, 100), x: -60, y: -50 }], [{ id: 'fer', noduri: ['b'], latura: 'interior', scula: T2 }]);
  const X = piesa('X', [{ id: 'a', forma: dr(50, 40), x: -25, y: -20 }], [{ id: 'ext', noduri: ['a'], latura: 'exterior', scula: T1 }]);
  const d = doc([R, W, X], [{ id: 'p1', piesa: 'P', x: 200, y: 150 }, { id: 'w1', piesa: 'W', x: 200, y: 150 }, { id: 'x1', piesa: 'X', x: 200, y: 150 }]);
  await automat(d, ['x1/a', 'w1/b', 'p1/b', 'p1/a']);
  // Pe ordinea pașilor (finisările și tăieturile, ce citește fereastra), la fel.
  assert.deepEqual([...new Set(ordinePasi(d).map(cheiePas))], ['X/ext', 'W/fer', 'P/gaura', 'P/ext']);
});

test('pragul „prin foaie” e al postului: 17,9996 pe 18 se scrie Z-18.000, deci e gaură; 17,9994 se scrie Z-17.999, nu e', async () => {
  const M = piesa('M', [{ id: 'a', forma: dr(50, 36), x: -25, y: -18 }], [{ id: 'ext', noduri: ['a'], latura: 'exterior' }]);
  const cu = (adancime: number): Document['piese'][number] => ({ ...P, operatii: P.operatii.map((o) => (o.id === 'gaura' ? { ...o, adancime } : o)) });
  const inst = [{ id: 'p1', piesa: 'P', x: 150, y: 150 }, { id: 'm1', piesa: 'M', x: 150, y: 150 }];
  const d = doc([cu(17.9996), M], inst);
  await automat(d, ['m1/a', 'p1/b', 'p1/a']);
  assert.ok(coborari(await program(d)).some((c) => c.eticheta === 'p1/b' && c.z === -18), 'gaura se scrie Z-18.000');
  await martor(doc([cuRang(cu(17.9996), { gaura: 0, ext: 2 }), cuRang(M, { ext: 1 })], inst), 'm1/a', 'p1/b');
  const d2 = doc([cu(17.9994), M], inst);
  await automat(d2, ['p1/b', 'p1/a', 'm1/a']);
  assert.equal(Math.min(...coborari(await program(d2)).filter((c) => c.eticheta === 'p1/b').map((c) => c.z)), -17.999);
});

/** O gaură-cerc cu `n` vârfuri (raza 1000) într-o ramă, cu `k` piese mici în ea, pe o foaie de 2500. */
function gauraMare(n: number, k: number): Document {
  const varfuri = Array.from({ length: n }, (_, i) => ({ p: { x: 1000 * Math.cos((2 * Math.PI * i) / n), y: 1000 * Math.sin((2 * Math.PI * i) / n) }, s: { tip: 'L' as const } }));
  const R = piesa('P', [{ id: 'a', forma: dr(2400, 2400), x: -1200, y: -1200 }, { id: 'b', forma: { tip: 'cale', inchis: true, varfuri } as FormaDoc, x: 0, y: 0 }],
    [{ id: 'gaura', noduri: ['b'], latura: 'interior' }, { id: 'ext', noduri: ['a'], latura: 'exterior' }]);
  const M = piesa('M', [{ id: 'a', forma: dr(20, 20), x: -10, y: -10 }], [{ id: 'ext', noduri: ['a'], latura: 'exterior' }]);
  const lat = Math.ceil(Math.sqrt(k));
  const inst = [{ id: 'p1', piesa: 'P', x: 1250, y: 1250 }];
  for (let j = 0; j < k; j++) inst.push({ id: `m${String(j)}`, piesa: 'M', x: 650 + (1200 / lat) * (j % lat), y: 650 + (1200 / lat) * Math.floor(j / lat) });
  return doc([R, M], inst, 2500, 2500);
}

test('bugetul nu se mai termină pe o gaură de 25 000 de vârfuri cu 300 de piese: toate piesele înaintea găurii', () => {
  const d = gauraMare(25_000, 300);
  let depasit = false;
  const ord = taieturiAutomate(d, 0, () => { depasit = true; }).map((t) => t.instanta);
  assert.equal(depasit, false);
  assert.equal(ord.slice(ord.indexOf('p1')).filter((i) => i.startsWith('m')).length, 0);
  assert.equal(cuibariri(taieturiFoaie(d), 18).adancimi.size, 300);
});

test('peste buget, căutarea se oprește și o spune: `laDepasire` la ordine, avertismentul la export', async () => {
  const d = gauraMare(400, 4);
  let spus = 0;
  niveluri(taieturiFoaie(d), 18, () => { spus++; }, 100);
  assert.equal(spus, 1);
  niveluri(taieturiFoaie(d), 18, () => { spus++; });
  assert.equal(spus, 1, 'în buget, nimic spus');
  // La export: o gaură de 80 000 de vârfuri și o piesă cu 700 de elemente în ea (56 M de vârfuri de măsurat, peste 50 M).
  const n = 80_000;
  const varfuri = Array.from({ length: n }, (_, i) => ({ p: { x: 100 * Math.cos((2 * Math.PI * i) / n), y: 100 * Math.sin((2 * Math.PI * i) / n) }, s: { tip: 'L' as const } }));
  const R = piesa('P', [{ id: 'a', forma: dr(240, 240), x: -120, y: -120 }, { id: 'b', forma: { tip: 'cale', inchis: true, varfuri } as FormaDoc, x: 0, y: 0 }],
    [{ id: 'gaura', noduri: ['b'], latura: 'interior' }, { id: 'ext', noduri: ['a'], latura: 'exterior' }]);
  const mici = Array.from({ length: 700 }, (_, j) => ({ id: `e${String(j)}`, forma: dr(1, 1), x: -60 + 4.5 * (j % 27), y: -60 + 4.5 * Math.floor(j / 27) }));
  const Mm = piesa('M', mici, [{ id: 'gr', noduri: mici.map((e) => e.id), latura: 'pe-linie', adancime: 1 }]);
  const mare = doc([R, Mm], [{ id: 'p1', piesa: 'P', x: 150, y: 150 }, { id: 'm1', piesa: 'M', x: 150, y: 150 }]);
  const r = await calculeazaExport(mare, { origine: 'stanga-jos', z0: 'sus' });
  assert.ok(r.ok, r.ok ? '' : r.motiv);
  assert.ok((r.avertismente ?? []).some((a) => /ordinea pieselor din găuri/.test(a)), JSON.stringify(r.avertismente));
});

/** Rândurile ferestrei unei foi (ca `ExportConectat` și `DialogExport`): cuprinderile, insulele, găurile prin foaie. */
function randuri(d: Document): Map<string, RandOrdine> {
  const lume = new Map(elementeFoaie(d, 0).map((e) => [`${e.instanta}/${e.nod}`, e] as const));
  const insule = new Map<string, string[]>();
  const inauntru = cuprinseFoaie(d, new Set(d.piese.map((p) => p.id)), lume, undefined, undefined, insule);
  const rez = new Map<string, RandOrdine>();
  for (const p of d.piese) for (const o of p.operatii) {
    const cheie = `${p.id}/${o.id}`;
    const inn = inauntru.get(cheie), ins = insule.get(cheie);
    rez.set(cheie, {
      piesa: p.id, latura: o.latura, despartire: false, vcarve: null, ...(inn ? { inauntru: inn } : {}), ...(ins ? { insule: ins } : {}),
      ...(o.tip === 'profil' && o.latura === 'interior' && o.adancime >= 18 - 5e-4 ? { prin: true } : {}),
    } as RandOrdine);
  }
  return rez;
}

test('fereastra: piesa cu mai multe elemente e în gaură prin oricare dintre ele; insula aceleiași piese; operația amestecată', () => {
  const M = piesa('M', [{ id: 'e1', forma: dr(50, 36), x: -25, y: -18 }, { id: 'e2', forma: dr(20, 20), x: 100, y: -10 }],
    [{ id: 'ext', noduri: ['e2', 'e1'], latura: 'exterior' }]);
  const rm = randuri(doc([P, M], [{ id: 'p1', piesa: 'P', x: 150, y: 150 }, { id: 'm1', piesa: 'M', x: 150, y: 150 }]));
  assert.deepEqual(riscuri(['M/ext', 'P/gaura', 'P/ext'], rm), []);
  assert.deepEqual(riscuri(['P/gaura', 'P/ext', 'M/ext'], rm), [{ fel: 'gaura', a: 1, b: 3 }]);
  // Insula cu operația ei: ordinea automată (insula, gaura, rama) fără risc; gaura înaintea insulei, riscul găurii.
  const elemente = [{ id: 'a', forma: dr(160, 120), x: -80, y: -60 }, { id: 'b', forma: dr(80, 60), x: -40, y: -30 }, { id: 'c', forma: dr(50, 36), x: -25, y: -18 }];
  const I2 = piesa('P', elemente, [{ id: 'ext', noduri: ['a'], latura: 'exterior' }, { id: 'gaura', noduri: ['b'], latura: 'interior' }, { id: 'ins', noduri: ['c'], latura: 'exterior' }]);
  const ri = randuri(doc([I2], [{ id: 'p1', piesa: 'P', x: 200, y: 150 }]));
  assert.deepEqual(riscuri(['P/ins', 'P/gaura', 'P/ext'], ri), []);
  assert.deepEqual(riscuri(['P/gaura', 'P/ins', 'P/ext'], ri), [{ fel: 'gaura', a: 1, b: 2 }]);
  // Rama și insula în aceeași operație: orice ordine a operațiilor are un risc (rangul e al operației), deci fereastra îl spune.
  const I = piesa('P', elemente, [{ id: 'ext', noduri: ['a', 'c'], latura: 'exterior' }, { id: 'gaura', noduri: ['b'], latura: 'interior' }]);
  const rI = randuri(doc([I], [{ id: 'p1', piesa: 'P', x: 200, y: 150 }]));
  assert.deepEqual(riscuri(['P/ext', 'P/gaura'], rI), [{ fel: 'exterior', a: 1, b: 2 }]);
  assert.deepEqual(riscuri(['P/gaura', 'P/ext'], rI), [{ fel: 'gaura', a: 1, b: 2 }]);
  // O operație cu un contur în gaură și altul pe lemnul piesei nu e o insulă (doar toate contururile în gaură o fac): e un
  // exterior al piesei, deci tăiat înaintea găurii, riscul exteriorului.
  const elementeX = [...elemente, { id: 'e', forma: dr(10, 10), x: -70, y: -50 }];
  const X = piesa('P', elementeX, [{ id: 'ext', noduri: ['a'], latura: 'exterior' }, { id: 'gaura', noduri: ['b'], latura: 'interior' }, { id: 'x', noduri: ['c', 'e'], latura: 'exterior' }]);
  const rX = randuri(doc([X], [{ id: 'p1', piesa: 'P', x: 200, y: 150 }]));
  assert.deepEqual(riscuri(['P/x', 'P/gaura', 'P/ext'], rX), [{ fel: 'exterior', a: 1, b: 2 }]);
});

test('ceDifera pe o ordine identică: nicio bucată', () => {
  assert.deepEqual(ceDifera([1, 2, 3]), { de: 0, pana: 0, ordine: [] });
  assert.deepEqual(ceDifera([]), { de: 0, pana: 0, ordine: [] });
});

test('„Unește cu freza lui” judecă pe tăietură: elementul din gaură al unei piese cu mai multe elemente nu trece după gaură', () => {
  const Pt = piesa('P', [{ id: 'a', forma: dr(160, 120), x: -80, y: -60 }, { id: 'b', forma: dr(80, 60), x: -40, y: -30 }],
    [{ id: 'ext', noduri: ['a'], latura: 'exterior' }, { id: 'gaura', noduri: ['b'], latura: 'interior', scula: T2 }]);
  const M = piesa('M', [{ id: 'e1', forma: dr(50, 36), x: -25, y: -18 }, { id: 'e2', forma: dr(20, 20), x: 90, y: -10 }],
    [{ id: 'ext', noduri: ['e2', 'e1'], latura: 'exterior' }]);
  const R = piesa('R', [{ id: 'a', forma: dr(60, 50), x: 0, y: 0 }, { id: 'b', forma: dr(20, 20), x: 20, y: 15 }],
    [{ id: 'int', noduri: ['b'], latura: 'interior', scula: T2 }, { id: 'ext', noduri: ['a'], latura: 'exterior' }]);
  const d = doc([Pt, M, R], [{ id: 'p1', piesa: 'P', x: 120, y: 150 }, { id: 'm1', piesa: 'M', x: 120, y: 150 }, { id: 'r1', piesa: 'R', x: 300, y: 40 }]);
  assert.deepEqual(ordineTaieturi(d).map((t) => t.idLume), ['m1/e1', 'p1/b', 'r1/b', 'p1/a', 'm1/e2', 'r1/a']);
  assert.deepEqual(unesteCuFreza(d, 0, 'm1'), { ok: false, motiv: 'unire-gaura' });
});

test('„A mea” nemutată cu piese comune, în gaură pe o foaie și alături pe alta: riscul se spune (rangul e al piesei, o singură listă)', () => {
  // Foaia 1: P și M alături (automat: P/gaura, P/ext, M/ext); foaia 2: M în gaura lui P (automat: M/ext, P/gaura, P/ext).
  const foi = [['P/gaura', 'P/ext', 'M/ext'], ['M/ext', 'P/gaura', 'P/ext']];
  const baza: Record<string, RandOrdine> = {
    'P/gaura': { piesa: 'P', latura: 'interior', despartire: false, vcarve: null, prin: true },
    'P/ext': { piesa: 'P', latura: 'exterior', despartire: false, vcarve: null },
    'M/ext': { piesa: 'M', latura: 'exterior', despartire: false, vcarve: null },
  };
  const R0 = new Map(Object.entries(baza));
  const R1 = new Map(Object.entries({ ...baza, 'P/gaura': { ...baza['P/gaura']!, inauntru: ['M/ext'] }, 'P/ext': { ...baza['P/ext']!, inauntru: ['M/ext'] } }));
  const aliniate = aliniatePeGlobal(foi);
  // Oricare listă comună taie M după gaura lui P pe una dintre foi: nu se poate fără risc; fereastra îl spune, cu bifa.
  assert.deepEqual(riscuriToate(aliniate, (k) => (k === 0 ? R0 : R1)).riscuri.map((r) => [r.fel, r.foaie]), [['gaura', 1]]);
});

test('un buzunar cu o regiune parțial în gaură rămâne întreg, înaintea găurii (nivelul cel mai mare al tăieturilor lui)', async () => {
  const M: Document['piese'][number] = {
    id: 'M', radacina: { tip: 'grup', id: 'M-g', matrice: T(0, 0), copii: [
      { tip: 'element', id: 'e2', forma: dr(20, 20), matrice: T(100, -10) }, { tip: 'element', id: 'e1', forma: dr(30, 20), matrice: T(-15, -10) },
    ] },
    operatii: [{ id: 'buz', tip: 'buzunar', noduri: ['e2', 'e1'], scula: T1, latura: 'interior', sens: 'urcare', adancime: 3, pas: 3, pasLateral: 2.4,
      urechi: null, rampa: null, intrari: null, colturi: null } as Operatie],
  };
  const d = doc([P, M], [{ id: 'p1', piesa: 'P', x: 150, y: 150 }, { id: 'm1', piesa: 'M', x: 150, y: 150 }]);
  assert.deepEqual(ordineTaieturi(d).map((t) => t.idLume), ['m1/e2', 'm1/e1', 'p1/b', 'p1/a']);
  // În ordinea contractului: gaura ramei (0), buzunarul (ambele tăieturi la 1), exteriorul ramei (0).
  assert.deepEqual(niveluri(taieturiFoaie(d), 18), [0, 1, 1, 0]);
  const text = await program(d);
  const e = etichete(text);
  assert.ok(e.indexOf('p1/b') > Math.max(e.lastIndexOf('m1/e1'), e.lastIndexOf('m1/e2')), JSON.stringify(e));
});
