/**
 * Felia 28.9↑g-7 (ADR 0133, precizarea din 27.12; constatarea 1 a dublei recenzii a lui 28.9↑g-6): o piesă pusă în gaura prin
 * foaie a altei piese se taie toată înaintea găurii, pe oricâte niveluri. Pe programul scris: coborârile merg întâi în piesa din
 * gaură, apoi în gaură; poarta (invarianta 15, `test/oracles/gauri.ts`) spune ordinea rea; fără piese în găuri, lista de azi.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { documentNou, type Document, type FormaDoc, type Operatie } from '../../src/model/document.ts';
import { taieturiFoaie } from '../../src/model/lume.ts';
import { ordineTaieturi } from '../../src/model/ordineTaieturi.ts';
import { cheiePas, ordinePasi } from '../../src/model/finisare.ts';
import { cuibariri, cuPieseleInainteaGaurilor } from '../../src/model/pieseInGauri.ts';
import { unesteCuFreza } from '../../src/model/unireFreza.ts';
import { calculeazaExport } from '../../src/ui/actiuniExportCalcul.ts';
import { textProgram } from '../../src/post/octeti.ts';
import { poarta, type ContextPoarta } from '../oracles/poarta.ts';
import { regiuneDinDocument } from '../oracles/regiune.ts';
import type { DocV47O } from '../oracles/document.ts';

const T = (x: number, y: number) => ({ a: 1, b: 0, c: 0, d: 1, e: x, f: y });
const SCULA = { numar: 1, nume: 'freza plata', diametru: 6 };
const dr = (l: number, h: number): FormaDoc => ({ tip: 'dreptunghi', latime: l, inaltime: h, razaColt: 0 });

type Elem = { readonly id: string; readonly forma: FormaDoc; readonly x: number; readonly y: number };
type Op = { readonly id: string; readonly nod: string; readonly latura: Operatie['latura']; readonly adancime?: number; readonly scula?: Operatie['scula'] };

/** O piesă din elemente (în sistemul ei) și operații de profil; prin foaie (18 mm) implicit. */
function piesa(id: string, elemente: readonly Elem[], ops: readonly Op[]): Document['piese'][number] {
  return {
    id, radacina: { tip: 'grup', id: `${id}-g`, matrice: T(0, 0), copii: elemente.map((e) => ({ tip: 'element', id: e.id, forma: e.forma, matrice: T(e.x, e.y) })) },
    operatii: ops.map((o) => ({
      id: o.id, tip: 'profil', noduri: [o.nod], scula: o.scula ?? SCULA, latura: o.latura, sens: 'urcare', adancime: o.adancime ?? 18, pas: 6,
      urechi: null, rampa: null, intrari: null, colturi: null,
    })),
  };
}

function doc(piese: readonly Document['piese'][number][], instante: readonly { id: string; piesa: string; x: number; y: number }[]): Document {
  const d = documentNou({ latime: 400, inaltime: 300, grosime: 18 });
  const foaie = d.foi[0]!;
  return { ...d, piese: [...piese], foi: [{ ...foaie, instante: instante.map((i) => ({ ...i, rotire: 0 })) }] };
}

// Rama P: exteriorul 160 × 120, gaura prin foaie 80 × 60 în mijloc; M, 50 × 36, pusă în gaură (scenariul recenziei).
const P = piesa('P', [{ id: 'a', forma: dr(160, 120), x: -80, y: -60 }, { id: 'b', forma: dr(80, 60), x: -40, y: -30 }],
  [{ id: 'ext', nod: 'a', latura: 'exterior' }, { id: 'gaura', nod: 'b', latura: 'interior' }]);
const M = piesa('M', [{ id: 'a', forma: dr(50, 36), x: -25, y: -18 }], [{ id: 'ext', nod: 'a', latura: 'exterior' }]);

/**
 * Coborârile la adâncime din program (G1 cu Z negativ), cu ultimul XY dinaintea lor și eticheta sub care stau: unde intră freza
 * în lemn, în ordine.
 */
function coborari(text: string): { eticheta: string; x: number; y: number; z: number }[] {
  let x = NaN, y = NaN, eticheta = '';
  const rez: { eticheta: string; x: number; y: number; z: number }[] = [];
  for (const l of text.split('\n')) {
    const e = /^\(([a-z0-9]+\/[a-z0-9]+): /.exec(l);
    if (e) { eticheta = e[1]!; continue; }
    const mx = /X(-?[\d.]+)/.exec(l), my = /Y(-?[\d.]+)/.exec(l), mz = /Z(-?[\d.]+)/.exec(l);
    if (mx) x = Number(mx[1]);
    if (my) y = Number(my[1]);
    if (mz && Number(mz[1]) < 0 && /^G1/.test(l)) rez.push({ eticheta, x, y, z: Number(mz[1]) });
  }
  return rez;
}

const ctxPoarta = (d: Document): ContextPoarta => ({
  foaie: { latime: 400, inaltime: 300, grosime: 18 }, origine: 'stanga-jos', z0: 'sus', diametruScula: 6, pas: 6, supracursa: 0, asteptareAx: 3,
  regiune: regiuneDinDocument(d as unknown as DocV47O), avansPlonjare: 300,
});

for (const ordineInstante of [['m1', 'p1'], ['p1', 'm1']] as const) {
  test(`piesa din gaura ramei (${ordineInstante.join(', ')}): M toată, apoi gaura, apoi exteriorul ramei; coborârile în ordinea asta, poarta fără 15`, async () => {
    const inst = { m1: { id: 'm1', piesa: 'M', x: 200, y: 150 }, p1: { id: 'p1', piesa: 'P', x: 200, y: 150 } };
    const d = doc([P, M], ordineInstante.map((k) => inst[k]));
    assert.deepEqual(ordineTaieturi(d).map((t) => `${t.piesa}/${t.operatie}`), ['M/ext', 'P/gaura', 'P/ext']);
    assert.deepEqual([...new Set(ordinePasi(d).map(cheiePas))], ['M/ext', 'P/gaura', 'P/ext']);
    const r = await calculeazaExport(d, { origine: 'stanga-jos', z0: 'sus' });
    assert.ok(r.ok, r.ok ? '' : r.motiv);
    const text = textProgram(r.fisiere[0]!);
    const c = coborari(text);
    // Întâi M, prin foaie, pe drumul ei (în afara lui M, cu raza frezei: 172 … 228, 129 … 171); apoi gaura; apoi rama.
    assert.deepEqual([...new Set(c.map((p) => p.eticheta))], ['m1/a', 'p1/b', 'p1/a']);
    const inM = c.filter((p) => p.eticheta === 'm1/a');
    assert.ok(inM.every((p) => p.x >= 172 - 1e-6 && p.x <= 228 + 1e-6 && p.y >= 129 - 1e-6 && p.y <= 171 + 1e-6), JSON.stringify(inM));
    assert.ok(inM.some((p) => p.z <= -18 + 1e-9), 'M nu e tăiată prin foaie înaintea găurii');
    const primaGaura = c.findIndex((p) => p.eticheta === 'p1/b');
    assert.ok(c.slice(primaGaura).every((p) => p.eticheta !== 'm1/a'), 'o coborâre în M după gaură');
    assert.deepEqual(poarta(text, ctxPoarta(d)).filter((i) => i.invarianta === 15), []);
  });
}

test('martorul porții: gaura pusă de mână înaintea piesei din ea (rangurile) e invarianta 15', async () => {
  const cuRang = (p: Document['piese'][number], ranguri: Record<string, number>): Document['piese'][number] => ({
    ...p, operatii: p.operatii.map((o) => ({ ...o, rang: ranguri[o.id] ?? 0 })),
  });
  const d = doc([cuRang(P, { gaura: 0, ext: 2 }), cuRang(M, { ext: 1 })], [{ id: 'm1', piesa: 'M', x: 200, y: 150 }, { id: 'p1', piesa: 'P', x: 200, y: 150 }]);
  assert.deepEqual(ordineTaieturi(d).map((t) => `${t.piesa}/${t.operatie}`), ['P/gaura', 'M/ext', 'P/ext']);
  const r = await calculeazaExport(d, { origine: 'stanga-jos', z0: 'sus' });
  assert.ok(r.ok, r.ok ? '' : r.motiv);
  const v = poarta(textProgram(r.fisiere[0]!), ctxPoarta(d)).filter((i) => i.invarianta === 15);
  assert.equal(v.length, 1);
  assert.match(v[0]!.mesaj, /^piesa din gaură: m1\/a \(instanța m1\) se taie după gaura p1\/b/);
});

test('trei niveluri: piesa din gaura piesei din gaura ramei, întâi; apoi cea din mijloc, apoi rama', () => {
  // Rama Q (300 × 240, gaura 240 × 180), P în gaura ei (cu gaura 80 × 60), M în gaura lui P.
  const Q = piesa('Q', [{ id: 'a', forma: dr(300, 240), x: -150, y: -120 }, { id: 'b', forma: dr(240, 180), x: -120, y: -90 }],
    [{ id: 'gaura', nod: 'b', latura: 'interior' }, { id: 'ext', nod: 'a', latura: 'exterior' }]);
  const d = doc([Q, P, M], [{ id: 'q1', piesa: 'Q', x: 200, y: 150 }, { id: 'p1', piesa: 'P', x: 200, y: 150 }, { id: 'm1', piesa: 'M', x: 200, y: 150 }]);
  const { adancimi, complet } = cuibariri(taieturiFoaie(d), 18);
  assert.ok(complet);
  assert.deepEqual([...adancimi].sort(), [['m1', 2], ['p1', 1]]);
  assert.deepEqual(ordineTaieturi(d).map((t) => `${t.piesa}/${t.operatie}`), ['M/ext', 'P/gaura', 'P/ext', 'Q/gaura', 'Q/ext']);
  // Peste buget (vârfurile găurilor măsurate), căutarea se oprește și o spune.
  assert.equal(cuibariri(taieturiFoaie(d), 18, 0).complet, false);
  assert.equal(cuibariri(taieturiFoaie(d), 18, 8).complet, false, 'două găuri de câte 4 vârfuri, măsurate de mai multe ori');
});

test('o gaură care nu trece prin foaie nu eliberează nimic: ordinea de azi, aceeași listă', () => {
  const Pmic = piesa('P', [{ id: 'a', forma: dr(160, 120), x: -80, y: -60 }, { id: 'b', forma: dr(80, 60), x: -40, y: -30 }],
    [{ id: 'ext', nod: 'a', latura: 'exterior' }, { id: 'gaura', nod: 'b', latura: 'interior', adancime: 6 }]);
  const d = doc([Pmic, M], [{ id: 'p1', piesa: 'P', x: 200, y: 150 }, { id: 'm1', piesa: 'M', x: 200, y: 150 }]);
  const azi = taieturiFoaie(d);
  assert.equal(cuibariri(azi, 18).adancimi.size, 0);
  assert.deepEqual(cuPieseleInainteaGaurilor(azi, 18, () => false).taieturi, azi);
  assert.deepEqual(ordineTaieturi(d).map((t) => `${t.piesa}/${t.operatie}`), ['P/gaura', 'P/ext', 'M/ext']);
});

test('o piesă din afara găurii, ca și gaura cu piesa alături: ordinea de azi', () => {
  const d = doc([P, M], [{ id: 'p1', piesa: 'P', x: 120, y: 150 }, { id: 'm1', piesa: 'M', x: 320, y: 150 }]);
  assert.deepEqual(ordineTaieturi(d).map((t) => `${t.piesa}/${t.operatie}`), ['P/gaura', 'P/ext', 'M/ext']);
});

test('despărțirile foii rămân la urmă, și cu piese în găuri; poarta (§8 amendat, 14; 15) primește programul', async () => {
  const D = { id: 'D', radacina: { tip: 'element' as const, id: 'l', matrice: T(0, 150), forma: { tip: 'cale' as const, inchis: false, varfuri: [{ p: { x: 0, y: 0 }, s: { tip: 'L' as const } }, { p: { x: 400, y: 0 }, s: { tip: 'L' as const } }] } },
    operatii: [{ id: 'd', tip: 'profil' as const, noduri: ['l'], scula: SCULA, latura: 'pe-linie' as const, sens: 'urcare' as const, adancime: 18, pas: 6, urechi: null, rampa: null, intrari: null, colturi: null, despartire: true }] };
  const d = doc([D, P, M], [{ id: 'd1', piesa: 'D', x: 0, y: 0 }, { id: 'p1', piesa: 'P', x: 200, y: 60 }, { id: 'm1', piesa: 'M', x: 200, y: 60 }]);
  assert.deepEqual(ordineTaieturi(d).map((t) => `${t.piesa}/${t.operatie}`), ['M/ext', 'P/gaura', 'P/ext', 'D/d']);
  // Cu o cale deschisă pe foaie, poarta judecă ordinea (§8, `deschise.ts`): amendată, cu piesa din gaură întâi (`ordineCuGauriO`).
  // Despărțirea iese din foaie (la margini, cu raza frezei): exportul cere confirmarea, dată ca de om.
  let r = await calculeazaExport(d, { origine: 'stanga-jos', z0: 'sus' });
  if (!r.ok && 'cereConfirmare' in r && r.cereConfirmare) r = await calculeazaExport(d, { origine: 'stanga-jos', z0: 'sus', confirmareIesire: r.cereConfirmare });
  assert.ok(r.ok, r.ok ? '' : r.motiv);
  assert.deepEqual(poarta(textProgram(r.fisiere[0]!), ctxPoarta(d)).filter((i) => i.invarianta === 14 || i.invarianta === 15), []);
});

test('o despărțire a foii care pornește din gaura ramei rămâne la urmă: nu e mutată după cuibărire', () => {
  const D = { id: 'D', radacina: { tip: 'element' as const, id: 'l', matrice: T(200, 150), forma: { tip: 'cale' as const, inchis: false, varfuri: [{ p: { x: 0, y: 0 }, s: { tip: 'L' as const } }, { p: { x: 200, y: 0 }, s: { tip: 'L' as const } }] } },
    operatii: [{ id: 'd', tip: 'profil' as const, noduri: ['l'], scula: SCULA, latura: 'pe-linie' as const, sens: 'urcare' as const, adancime: 18, pas: 6, urechi: null, rampa: null, intrari: null, colturi: null, despartire: true }] };
  const d = doc([D, P, M], [{ id: 'd1', piesa: 'D', x: 0, y: 0 }, { id: 'p1', piesa: 'P', x: 200, y: 150 }, { id: 'm1', piesa: 'M', x: 200, y: 150 }]);
  // Primul punct al despărțirii (200, 150) e în gaura lui P: cuibărită, dar despărțirea rămâne ultima (ADR 0037 §8).
  assert.equal(cuibariri(taieturiFoaie(d), 18).adancimi.get('d1'), 1);
  assert.deepEqual(ordineTaieturi(d).map((t) => `${t.piesa}/${t.operatie}`), ['M/ext', 'P/gaura', 'P/ext', 'D/d']);
});

test('pe proprietăți (400 de foi, fără piese în găuri): ordinea automată e cea de azi, exact', () => {
  let s = 77;
  const r = (): number => { s = (s * 1103515245 + 12345) >>> 0; return s / 4294967296; };
  for (let caz = 0; caz < 400; caz++) {
    const piese: Document['piese'][number][] = [];
    const instante: { id: string; piesa: string; x: number; y: number }[] = [];
    const n = 2 + Math.floor(r() * 5);
    for (let k = 0; k < n; k++) {
      const cuGaura = r() < 0.6;
      piese.push(piesa(`p${k}`, [{ id: 'a', forma: dr(40, 30), x: 0, y: 0 }, { id: 'b', forma: dr(16, 10), x: 12, y: 10 }],
        [{ id: 'ext', nod: 'a', latura: 'exterior' }, ...(cuGaura ? [{ id: 'gaura', nod: 'b', latura: 'interior' as const, adancime: r() < 0.5 ? 18 : 5 }] : [])]));
      instante.push({ id: `i${k}`, piesa: `p${k}`, x: 10 + 50 * (k % 7), y: 10 + 45 * Math.floor(k / 7) });
    }
    const d = doc(piese, instante);
    const azi = taieturiFoaie(d);
    assert.deepEqual(cuPieseleInainteaGaurilor(azi, 18, () => false).taieturi, azi, `cazul ${caz}`);
  }
});

test('„Unește cu freza lui” nu taie piesa din gaură după gaură (unire-gaura); pe rama ei, regula de până acum', () => {
  const T2 = { numar: 2, nume: 'freza plata', diametru: 3 };
  const Pt = piesa('P', [{ id: 'a', forma: dr(160, 120), x: -80, y: -60 }, { id: 'b', forma: dr(80, 60), x: -40, y: -30 }],
    [{ id: 'ext', nod: 'a', latura: 'exterior' }, { id: 'gaura', nod: 'b', latura: 'interior', scula: T2 }]);
  const R = piesa('R', [{ id: 'a', forma: dr(60, 50), x: 0, y: 0 }, { id: 'b', forma: dr(20, 20), x: 20, y: 15 }],
    [{ id: 'int', nod: 'b', latura: 'interior', scula: T2 }, { id: 'ext', nod: 'a', latura: 'exterior' }]);
  const d = doc([Pt, M, R], [{ id: 'p1', piesa: 'P', x: 120, y: 150 }, { id: 'm1', piesa: 'M', x: 120, y: 150 }, { id: 'r1', piesa: 'R', x: 300, y: 100 }]);
  assert.deepEqual(ordineTaieturi(d).map((t) => `${t.piesa}/${t.operatie}`), ['M/ext', 'P/gaura', 'R/int', 'P/ext', 'R/ext']);
  // M ar trece lângă exterioarele cu T1, deci după gaura lui P: refuzat.
  assert.deepEqual(unesteCuFreza(d, 0, 'm1'), { ok: false, motiv: 'unire-gaura' });
  // P: gaura ar trece lângă R/int, tot după M: unirea nu câștigă nimic.
  assert.deepEqual(unesteCuFreza(d, 0, 'p1'), { ok: false, motiv: 'unire-deja' });
});
