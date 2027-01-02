/**
 * Felia 28.9↑g-9 (ADR 0133, precizarea din 02.01, completată; ADR 0183 §3; dubla recenzie a lui 28.9↑g-8): „Unește cu freza
 * lui” judecă ordinea reală a tăieturilor, nu a operațiilor; cuprinderile se baleiază după x, cu comparațiile cu cutiile numărate
 * în buget; o cale deschisă care trece marginea unei găuri e în gaură; insulele întinse pe două găuri; riscul insulei e al ei.
 * Fiecare caz e o reproducere a recenziei, pe programul scris și pe oracol (`test/oracles/gauri.ts`, invarianta 15).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { documentNou, type Document, type FormaDoc, type Operatie } from '../../src/model/document.ts';
import { elementeFoaie, taieturiFoaie } from '../../src/model/lume.ts';
import { ordineTaieturi } from '../../src/model/ordineTaieturi.ts';
import { cheiePas, ordinePasi } from '../../src/model/finisare.ts';
import { gauriCareCuprind } from '../../src/model/pieseInGauri.ts';
import { puncteContur } from '../../src/model/puncteContur.ts';
import { cuprinseFoaie } from '../../src/model/cuprinseFoaie.ts';
import { gauriCareCuprindO } from '../oracles/gauri.ts';
import { conturElement, esteContur } from '../../src/model/forme.ts';
import { inRegiune } from '../../src/geom/distanta.ts';
import { prinFoaie } from '../../src/model/pragPrinFoaie.ts';
import { unesteCuFreza } from '../../src/model/unireFreza.ts';
import { riscuri, type RandOrdine } from '../../src/ui/ordineExport.ts';
import { calculeazaExport } from '../../src/ui/actiuniExportCalcul.ts';
import { textProgram } from '../../src/post/octeti.ts';
import { poarta, type ContextPoarta } from '../oracles/poarta.ts';
import { regiuneDinDocument } from '../oracles/regiune.ts';
import type { DocV47O } from '../oracles/document.ts';

const T = (x: number, y: number) => ({ a: 1, b: 0, c: 0, d: 1, e: x, f: y });
const T1 = { numar: 1, nume: 'freza plata', diametru: 6 };
const T2 = { numar: 2, nume: 'freza plata', diametru: 3 };
const dr = (l: number, h: number): FormaDoc => ({ tip: 'dreptunghi', latime: l, inaltime: h, razaColt: 0 });
const cale = (pts: readonly (readonly [number, number])[]): FormaDoc => ({ tip: 'cale', inchis: false, varfuri: pts.map(([x, y]) => ({ p: { x, y }, s: { tip: 'L' } })) } as FormaDoc);

type Elem = { readonly id: string; readonly forma: FormaDoc; readonly x: number; readonly y: number };
type Op = {
  readonly id: string; readonly noduri: readonly string[]; readonly latura: Operatie['latura']; readonly adancime?: number;
  readonly scula?: Operatie['scula']; readonly rang?: number;
};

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

/** Ordinea etichetelor coborârilor la adâncime, fără repetiții consecutive. */
function etichete(text: string): string[] {
  let eticheta = '';
  const rez: string[] = [];
  for (const l of text.split('\n')) {
    const e = /^\(([a-z0-9]+\/[a-z0-9]+): /.exec(l);
    if (e) { eticheta = e[1]!; continue; }
    const mz = /Z(-?[\d.]+)/.exec(l);
    if (mz && Number(mz[1]) < 0 && /^G[123]/.test(l) && rez.at(-1) !== eticheta) rez.push(eticheta);
  }
  return rez;
}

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
const v15 = (text: string, d: Document): string[] => poarta(text, ctxPoarta(d)).filter((i) => i.invarianta === 15).map((i) => i.mesaj);
const cuOperatii = (d: Document, ops: ReadonlyMap<string, readonly Operatie[]>): Document => ({ ...d, piese: d.piese.map((p) => ({ ...p, operatii: [...(ops.get(p.id) ?? p.operatii)] })) });

// Reproducerea opus (`probe3.ts`): P cu rama a, gaura b și insula c din b; ext = [a, c] (T1), gaura = [b] (T2); Q și R, int / ext
// pe T1. Ordinea automată e sigură; unirea lui p1 punea p1/b în bucla lui p1/a, iar `incalcari`, pe operații, o vedea „existentă”.
const P3 = piesa('P', [{ id: 'a', forma: dr(160, 120), x: -80, y: -60 }, { id: 'b', forma: dr(80, 60), x: -40, y: -30 }, { id: 'c', forma: dr(50, 36), x: -25, y: -18 }],
  [{ id: 'ext', noduri: ['a', 'c'], latura: 'exterior', scula: T1 }, { id: 'gaura', noduri: ['b'], latura: 'interior', scula: T2 }]);
const simpla = (id: string): Document['piese'][number] => piesa(id, [{ id: 'a', forma: dr(60, 50), x: -30, y: -25 }, { id: 'b', forma: dr(20, 20), x: -10, y: -10 }],
  [{ id: 'int', noduri: ['b'], latura: 'interior', scula: T1 }, { id: 'ext', noduri: ['a'], latura: 'exterior', scula: T1 }]);
const D3 = doc([P3, simpla('Q'), simpla('R')], [{ id: 'p1', piesa: 'P', x: 120, y: 150 }, { id: 'q1', piesa: 'Q', x: 280, y: 60 }, { id: 'r1', piesa: 'R', x: 280, y: 220 }]);

test('unirea unei piese cu o operație pe două niveluri (ext pe ramă și pe insulă) se refuză: ordinea reală ar fi nesigură', async () => {
  assert.deepEqual(ordineTaieturi(D3).map((t) => t.idLume), ['p1/c', 'q1/b', 'r1/b', 'p1/b', 'p1/a', 'q1/a', 'r1/a']);
  assert.deepEqual(v15(await program(D3), D3), []);
  const u = unesteCuFreza(D3, 0, 'p1');
  assert.equal(u.ok, false);
  assert.ok(!u.ok && (u.motiv === 'unire-exterior' || u.motiv === 'unire-gaura'), JSON.stringify(u));
});

// Reproducerea def (`p1-unire.test.ts`): P cu rama a, gaura b, insula c și gaura d a insulei (gaura = [b, d] T2, ext = [a, c] T1);
// R cu gaura ei. Unirea oricărei piese scrie rangurile tuturor, deci operațiile lui P își pierd nivelurile.
const P1 = piesa('P', [
  { id: 'a', forma: dr(200, 160), x: -100, y: -80 }, { id: 'b', forma: dr(120, 100), x: -60, y: -50 },
  { id: 'c', forma: dr(80, 60), x: -40, y: -30 }, { id: 'd', forma: dr(30, 20), x: -15, y: -10 },
], [{ id: 'gaura', noduri: ['b', 'd'], latura: 'interior', scula: T2 }, { id: 'ext', noduri: ['a', 'c'], latura: 'exterior', scula: T1 }]);
const R1 = piesa('R', [{ id: 'a', forma: dr(60, 50), x: 0, y: 0 }, { id: 'b', forma: dr(20, 20), x: 20, y: 15 }],
  [{ id: 'int', noduri: ['b'], latura: 'interior', scula: T2 }, { id: 'ext', noduri: ['a'], latura: 'exterior', scula: T1 }]);
const D1 = doc([P1, R1], [{ id: 'p1', piesa: 'P', x: 130, y: 150 }, { id: 'r1', piesa: 'R', x: 280, y: 40 }]);

test('unirea pe inel în inel, pe oricare piesă a foii, se refuză; programul automat rămâne sigur', async () => {
  assert.deepEqual(v15(await program(D1), D1), []);
  for (const inst of ['p1', 'r1']) {
    const u = unesteCuFreza(D1, 0, inst);
    assert.ok(!u.ok && (u.motiv === 'unire-exterior' || u.motiv === 'unire-gaura'), `${inst}: ${JSON.stringify(u.ok ? [...u.operatii] : u)}`);
  }
});

test('o unire care rămâne sigură pe tăieturi se face în continuare, iar programul ei e sigur (piesa din gaura ramei, alt T)', async () => {
  // Rama F (T1) cu gaura; M în gaură (T2) și N alături (T2): unirea lui n1 îl pune lângă M (aceeași freză), M rămâne înaintea găurii.
  const F = piesa('F', [{ id: 'a', forma: dr(160, 120), x: -80, y: -60 }, { id: 'b', forma: dr(100, 80), x: -50, y: -40 }],
    [{ id: 'gaura', noduri: ['b'], latura: 'interior' }, { id: 'ext', noduri: ['a'], latura: 'exterior' }]);
  const mica = (id: string): Document['piese'][number] => piesa(id, [{ id: 'a', forma: dr(30, 20), x: -15, y: -10 }], [{ id: 'ext', noduri: ['a'], latura: 'exterior', scula: T2 }]);
  const d = doc([F, mica('M'), piesa('K', [{ id: 'a', forma: dr(30, 20), x: -15, y: -10 }], [{ id: 'ext', noduri: ['a'], latura: 'exterior' }]), mica('N')],
    [{ id: 'f1', piesa: 'F', x: 120, y: 150 }, { id: 'm1', piesa: 'M', x: 120, y: 150 }, { id: 'k1', piesa: 'K', x: 300, y: 60 }, { id: 'n1', piesa: 'N', x: 300, y: 220 }]);
  const u = unesteCuFreza(d, 0, 'n1');
  assert.ok(u.ok, JSON.stringify(u));
  const d2 = cuOperatii(d, u.operatii);
  const e = etichete(await program(d2));
  assert.ok(e.indexOf('m1/a') < e.indexOf('f1/b'), e.join(' '));
  assert.ok(Math.abs(e.indexOf('n1/a') - e.indexOf('m1/a')) === 1, e.join(' '));
  assert.deepEqual(v15(await program(d2), d2), []);
});

/** O ramă cu n × n găuri pătrate de 5 mm, prin foaie (ca grila din `p7-grila.test.ts` a recenziei). */
function grila(n: number): Document {
  const gauri: Elem[] = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) gauri.push({ id: `h${String(i)}x${String(j)}`, forma: dr(5, 5), x: 12 + 10 * i, y: 12 + 10 * j });
  const P = piesa('P', [{ id: 'a', forma: dr(n * 10 + 20, n * 10 + 20), x: 0, y: 0 }, ...gauri],
    [{ id: 'g', noduri: gauri.map((g) => g.id), latura: 'interior', scula: { numar: 1, nume: 'f', diametru: 3 } }, { id: 'ext', noduri: ['a'], latura: 'exterior', scula: { numar: 1, nume: 'f', diametru: 3 } }]);
  return doc([P], [{ id: 'p1', piesa: 'P', x: 10, y: 10 }], n * 10 + 60, n * 10 + 60);
}

test('cuprinderile se baleiază după x: grila de 100 × 100 de găuri costă sub 2 M (înainte, fiecare punct trecea prin toate găurile)', () => {
  const { complet, cost } = gauriCareCuprind(taieturiFoaie(grila(100)), 18);
  assert.equal(complet, true);
  assert.ok(cost < 2_000_000, `cost ${String(cost)}`);
});

test('comparațiile cu cutiile intră în buget: pe grila de 30 × 30, un buget de 10 000 nu ajunge (înainte ajungea)', () => {
  assert.equal(gauriCareCuprind(taieturiFoaie(grila(30)), 18, 10_000).complet, false);
  assert.equal(gauriCareCuprind(taieturiFoaie(grila(30)), 18).complet, true);
});

test('baleierea dă exact cuprinderile căutării prin forță brută (găuri cuibărite, piese, insule, căi deschise, la întâmplare)', () => {
  let s = 91;
  const r = (): number => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
  let cu = 0;
  for (let caz = 0; caz < 60; caz++) {
    const piese: Document['piese'][number][] = [];
    const inst: { id: string; piesa: string; x: number; y: number }[] = [];
    for (let k = 0; k < 6; k++) {
      const l = 30 + r() * 80, h = 30 + r() * 80;
      const elemente: Elem[] = [{ id: 'a', forma: dr(l, h), x: 0, y: 0 }, { id: 'b', forma: dr(l - 12, h - 12), x: 6, y: 6 }];
      const ops: Op[] = [{ id: 'ext', noduri: ['a'], latura: 'exterior' }, { id: 'g', noduri: ['b'], latura: 'interior', adancime: r() < 0.8 ? 18 : 6 }];
      if (r() < 0.5) { elemente.push({ id: 'l', forma: cale([[r() * l, r() * h], [r() * l * 2 - l / 2, r() * h * 2 - h / 2]]), x: 0, y: 0 }); ops.push({ id: 'gr', noduri: ['l'], latura: 'pe-linie', adancime: 1 }); }
      piese.push(piesa(`P${String(k)}`, elemente, ops));
      inst.push({ id: `p${String(k)}`, piesa: `P${String(k)}`, x: r() * 250, y: r() * 180 });
    }
    const ts = taieturiFoaie(doc(piese, inst));
    const { cuprinse } = gauriCareCuprind(ts, 18);
    // Forța brută, pe aceleași puncte (`puncteContur`): fiecare punct judecat în fiecare gaură.
    for (const t of ts) {
      if (!esteContur(t)) continue;
      const c = conturElement(t);
      const pts = puncteContur(c);
      const asteptat = ts.filter((g) => g !== t && g.idLume !== t.idLume && esteContur(g) && g.tip === 'profil' && g.latura === 'interior' && prinFoaie(g.adancime, 18)
        && conturElement(g).inchis && pts.some((p) => inRegiune(p, [conturElement(g)]))).map((g) => g.idLume);
      assert.deepEqual((cuprinse.get(t) ?? []).map((g) => g.idLume), asteptat, `cazul ${String(caz)}, ${t.idLume}`);
      if (asteptat.length > 0) cu++;
    }
  }
  assert.ok(cu > 40, `prea puține cuprinderi: ${String(cu)}`);
});

// Reproducerea opus (`probe5.ts`, cazul d): rama P cu gaura; o gravură deschisă de la (−60, 0) la (0, 0), 1 mm, pe linie, care
// pleacă de pe ramă și intră în gaură. Nivelul după primul punct o punea după gaură, peste miezul desprins.
const Pram = piesa('P', [{ id: 'a', forma: dr(160, 120), x: -80, y: -60 }, { id: 'b', forma: dr(80, 60), x: -40, y: -30 }],
  [{ id: 'ext', noduri: ['a'], latura: 'exterior' }, { id: 'gaura', noduri: ['b'], latura: 'interior' }]);
const gravura = (pts: readonly (readonly [number, number])[]): Document['piese'][number] =>
  piesa('G', [{ id: 'l', forma: cale(pts), x: 0, y: 0 }], [{ id: 'g', noduri: ['l'], latura: 'pe-linie', adancime: 1 }]);

test('o cale deschisă care trece marginea găurii e în gaură: întâi gravura, apoi gaura (desenată invers; și peste toată gaura)', async () => {
  // A treia: capetele amândouă pe ramă, mijlocul peste gaură (o spun doar punctele de pe segment, nu vârfurile).
  for (const pts of [[[-60, 0], [0, 0]], [[0, 0], [-60, 0]], [[-60, 0], [60, 0]]] as const) {
    const d = doc([Pram, gravura(pts)], [{ id: 'p1', piesa: 'P', x: 150, y: 150 }, { id: 'g1', piesa: 'G', x: 150, y: 150 }]);
    assert.deepEqual(ordineTaieturi(d).map((t) => t.idLume), ['g1/l', 'p1/b', 'p1/a']);
    const text = await program(d);
    assert.deepEqual(etichete(text), ['g1/l', 'p1/b', 'p1/a']);
    assert.deepEqual(v15(text, d), []);
  }
});

test('martorul porții: gravura care intră în gaură, tăiată după gaură, e spusă (invarianta 15)', async () => {
  const d = doc([{ ...Pram, operatii: Pram.operatii.map((o) => ({ ...o, rang: 0 })) }, { ...gravura([[-60, 0], [0, 0]]), operatii: gravura([[-60, 0], [0, 0]]).operatii.map((o) => ({ ...o, rang: 1 })) }],
    [{ id: 'p1', piesa: 'P', x: 150, y: 150 }, { id: 'g1', piesa: 'G', x: 150, y: 150 }]);
  const v = v15(await program(d), d);
  assert.ok(v.some((m) => m.startsWith('piesa din gaură: g1/l ') && m.includes('după gaura p1/b ')), JSON.stringify(v));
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

test('fereastra: gravura care intră în gaură e în rândul găurii; pusă după gaură, riscul se spune', () => {
  const d = doc([Pram, gravura([[-60, 0], [0, 0]])], [{ id: 'p1', piesa: 'P', x: 150, y: 150 }, { id: 'g1', piesa: 'G', x: 150, y: 150 }]);
  const rows = randuri(d);
  assert.ok(rows.get('P/gaura')?.inauntru?.includes('G/g'), JSON.stringify(rows.get('P/gaura')));
  assert.deepEqual(riscuri(['G/g', 'P/gaura', 'P/ext'], rows), []);
  assert.deepEqual(riscuri(['P/gaura', 'G/g', 'P/ext'], rows).map((x) => [x.fel, x.a, x.b]), [['gaura', 1, 2]]);
});

// Reproducerea opus (`probe9.ts`): o operație de insule întinsă pe două găuri (ins = [c1, c2], int = [b1, b2]). „A mea” nemutată
// e sigură, dar fereastra cerea bifa: insulele se numărau pe fiecare gaură, nu pe toate.
test('fereastra: insulele întinse pe două găuri ale aceluiași rând sunt insule; „A mea” nemutată, fără risc', async () => {
  const P = piesa('P', [{ id: 'a', forma: dr(300, 120), x: -150, y: -60 }, { id: 'b1', forma: dr(100, 80), x: -130, y: -40 }, { id: 'b2', forma: dr(100, 80), x: 30, y: -40 },
    { id: 'c1', forma: dr(50, 40), x: -105, y: -20 }, { id: 'c2', forma: dr(50, 40), x: 55, y: -20 }],
  [{ id: 'ext', noduri: ['a'], latura: 'exterior' }, { id: 'int', noduri: ['b1', 'b2'], latura: 'interior' }, { id: 'ins', noduri: ['c1', 'c2'], latura: 'exterior' }]);
  const d = doc([P], [{ id: 'p1', piesa: 'P', x: 200, y: 150 }]);
  const lista = [...new Set(ordinePasi(d, 0).map(cheiePas))];
  assert.deepEqual(lista, ['P/ins', 'P/int', 'P/ext']);
  const rows = randuri(d);
  assert.deepEqual(rows.get('P/int')?.insule, ['P/ins']);
  assert.deepEqual(riscuri(lista, rows), []);
  const rang = new Map(lista.map((k, i) => [k, i]));
  const dm = { ...d, piese: d.piese.map((p) => ({ ...p, operatii: p.operatii.map((o) => ({ ...o, rang: rang.get(`P/${o.id}`)! })) })) };
  assert.deepEqual(v15(await program(dm), dm), []);
});

// Otrava R7 a recenziei (def): `cine = r.piesa` în loc de cheia insulei. Riscul insulei e al ei: cu o insulă tăiată înaintea
// găurii ei și exteriorul ramei înaintea găurii ramei, două riscuri, nu unul.
test('fereastra: riscul insulei e al ei, separat de al piesei (otrava R7)', () => {
  const P = piesa('P', [
    { id: 'a', forma: dr(200, 160), x: -100, y: -80 }, { id: 'b', forma: dr(120, 100), x: -60, y: -50 },
    { id: 'c', forma: dr(80, 60), x: -40, y: -30 }, { id: 'd', forma: dr(30, 20), x: -15, y: -10 },
  ], [{ id: 'ins', noduri: ['c'], latura: 'exterior' }, { id: 'gi', noduri: ['d'], latura: 'interior' }, { id: 'ext', noduri: ['a'], latura: 'exterior' }, { id: 'gr', noduri: ['b'], latura: 'interior' }]);
  const d = doc([P], [{ id: 'p1', piesa: 'P', x: 150, y: 150 }]);
  const rows = randuri(d);
  assert.ok(rows.get('P/gr')?.insule?.includes('P/ins'), JSON.stringify(rows.get('P/gr')));
  assert.deepEqual(riscuri(['P/ins', 'P/gi', 'P/ext', 'P/gr'], rows).map((x) => [x.fel, x.a, x.b]), [['exterior', 1, 2], ['exterior', 3, 4]]);
});

test('ordinea automată a pașilor spune bugetul terminat (`laDepasire`), ca ordinea tăieturilor', () => {
  const n = 80_000;
  const varfuri = Array.from({ length: n }, (_, i) => ({ p: { x: 100 * Math.cos((2 * Math.PI * i) / n), y: 100 * Math.sin((2 * Math.PI * i) / n) }, s: { tip: 'L' as const } }));
  const R = piesa('P', [{ id: 'a', forma: dr(240, 240), x: -120, y: -120 }, { id: 'b', forma: { tip: 'cale', inchis: true, varfuri } as FormaDoc, x: 0, y: 0 }],
    [{ id: 'gaura', noduri: ['b'], latura: 'interior' }, { id: 'ext', noduri: ['a'], latura: 'exterior' }]);
  const mici = Array.from({ length: 700 }, (_, j) => ({ id: `e${String(j)}`, forma: dr(1, 1), x: -60 + 4.5 * (j % 27), y: -60 + 4.5 * Math.floor(j / 27) }));
  const Mm = piesa('M', mici, [{ id: 'gr', noduri: mici.map((e) => e.id), latura: 'pe-linie', adancime: 1 }]);
  const Kk = piesa('K', [{ id: 'a', forma: dr(1, 1), x: 0, y: 0 }], [{ id: 'gr', noduri: ['a'], latura: 'pe-linie', adancime: 1 }]);
  const mare = doc([R, Mm, Kk], [{ id: 'p1', piesa: 'P', x: 150, y: 150 }, { id: 'm1', piesa: 'M', x: 150, y: 150 }, { id: 'k1', piesa: 'K', x: 290, y: 20 }], 300, 300);
  let spus = 0;
  ordinePasi(mare, 0, () => { spus++; });
  assert.equal(spus, 1);
  // „Unește cu freza lui” nu scrie nimic când ordinea nu se poate judeca.
  assert.deepEqual(unesteCuFreza(mare, 0, 'k1'), { ok: false, motiv: 'unire-nejudecata' });
});

test('fereastra: fiecare punct din fâșia cutiei costă în buget (ca la ordinea automată); peste el, se spune', () => {
  const d = grila(30);
  const lume = new Map(elementeFoaie(d, 0).map((e) => [`${e.instanta}/${e.nod}`, e] as const));
  let spus = 0;
  cuprinseFoaie(d, new Set(['P']), lume, 10_000, () => { spus++; });
  assert.equal(spus, 1);
  spus = 0;
  cuprinseFoaie(d, new Set(['P']), lume, undefined, () => { spus++; });
  assert.equal(spus, 0);
});

test('oracolul: calea deschisă care trece peste toată gaura e în gaură (punctele de pe segment)', () => {
  const d = doc([Pram, gravura([[-60, 0], [60, 0]])], [{ id: 'p1', piesa: 'P', x: 150, y: 150 }, { id: 'g1', piesa: 'G', x: 150, y: 150 }]);
  const o = gauriCareCuprindO(regiuneDinDocument(d as unknown as DocV47O), 18);
  assert.deepEqual([...o].map(([k, g]) => [k, g.map((x) => x.idLume)]), [['g1/l', ['p1/b']]]);
});
