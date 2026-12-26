/**
 * Oracolul buzunarului pe incrustația cu pereți drepți (felia 3.Bt-10; ADR 0153, ADR 0171, ADR 0175 §3). Până acum, bucățile
 * oracolului erau contururile desenului, deci la incrustația în trepte el judeca de fapt doar pasul și rapidele (pe deschiderea de
 * sub umăr), iar nimic nu prindea o tăiere în umăr: nici pereții nivelului de sus (desenul lărgit cu s, spre exterior), nici ai
 * deschiderii (desenul micșorat cu s, spre interior); restul cu o freză mai mică al deschiderii era judecat față de desen, nu față
 * de umăr. Eticheta deschiderii se pierdea și ea: cu un id lung, postul tăia comentariul înainte de „umăr”, iar cu o insulă
 * întâia, eticheta era a insulei; deschiderea nu se mai judeca deloc.
 *
 * Acum fiecare nivel e judecat față de pereții lui (închiderea cu ρ a figurii nivelului: X ⊆ (A ⊕ ρ) ⊖ ρ ⟺ X ⊕ ρ ⊆ A ⊕ ρ).
 * Martorii: programul adevărat, curat; o mutare a deschiderii care intră 0,1 mm în umăr, una a nivelului de sus care iese 0,1 mm din
 * el și restul deschiderii cu T2 dus 0,1 mm în umăr, prinse; coborârea la −15 pe deschidere, prinsă și cu id-uri lungi, și cu
 * insula întâia.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { VERSIUNE_SCHEMA } from '../../src/model/document.ts';
import { incarca } from '../../src/model/incarcare.ts';
import { textProgram } from '../../src/post/octeti.ts';
import { calculeazaExport } from '../../src/ui/actiuniExportCalcul.ts';
import { judecaBuzunarele, type ProblemaBuzunar } from '../oracles/buzunar.ts';

type Pol = ReadonlyArray<readonly [number, number]>;
const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const F6 = { numar: 1, nume: 'freza plata', diametru: 6 }, F3 = { numar: 2, nume: 'freza plata', diametru: 3 };
const DREPTUNGHI: Pol = [[60, 50], [120, 50], [120, 90], [60, 90]];
/** Dreptunghiul [60; 140] × [40; 110] cu o gaură de 20 × 20 în mijloc (o literă cu gol). */
const CU_GAURA: readonly Pol[] = [[[90, 65], [90, 85], [110, 85], [110, 65]], [[60, 40], [140, 40], [140, 110], [60, 110]]];

/**
 * Documentul v26: o piesă cu desenul (contururile în ordinea dată, deci și insula întâia) și buzunarul cu incrustația în trepte
 * (D = 9, d = 3, s = 3, c = 0,1), rampa la 3°, pe o foaie de 200 × 150 × 18; `inst`, `el`: id-urile instanței și ale elementelor.
 */
function document(desen: readonly Pol[], spre: 'interior' | 'exterior', rest: boolean, inst = 'i', el = 'a'): unknown {
  const noduri = desen.map((pol, k) => ({
    tip: 'element', id: `${el}${k}`, matrice: { ...I },
    forma: { tip: 'cale', inchis: true, varfuri: pol.map(([x, y]) => ({ p: { x, y }, s: { tip: 'L' } })) },
  }));
  return {
    schema: 26, rev: 0,
    piese: [{
      id: 'p', radacina: { tip: 'grup', id: 'r', matrice: { ...I }, copii: noduri },
      operatii: [{
        id: 'inc', tip: 'buzunar', noduri: noduri.map((n) => n.id), latura: 'interior', sens: 'urcare', adancime: 9, pas: 3,
        scula: F6, pasLateral: 2.4, urechi: null, rampa: null, intrari: null, colturi: null, coborare: { fel: 'rampa', unghi: 3 },
        ...(rest ? { rest: [{ scula: F3, pasLateral: 1.2 }] } : {}),
        incrustatie: {
          fel: 'drept', jocLateral: 0.1, dop: 'ridicat', sprijin: 'umar', joc: 0.5, fierastrau: 2, margine: 5,
          treapta: { adancime: 3, latime: 3, ...(spre === 'exterior' ? { spre: 'exterior' } : {}) },
        },
      }],
    }],
    foi: [{ id: 'f1', stoc: { latime: 200, inaltime: 150, grosime: 18 }, instante: [{ id: inst, piesa: 'p', x: 0, y: 0, rotire: 0 }] }],
  };
}

async function exporta(doc: unknown): Promise<{ readonly text: string; readonly judeca: (program: string) => readonly ProblemaBuzunar[] }> {
  const d = incarca(doc);
  if (!d.ok) assert.fail(d.motiv);
  const r = await calculeazaExport(d.doc, { origine: 'stanga-jos', z0: 'sus' });
  if (!r.ok) assert.fail(r.motiv);
  return {
    text: textProgram(r.program),
    judeca: (program) => {
      const o = judecaBuzunarele({ document: d.doc as never, program, montaj: { origine: 'stanga-jos', z0: 'sus' } });
      assert.deepEqual(o.refuz, []);
      return o.probleme;
    },
  };
}

/** Liniile secțiunii a cărei etichetă se potrivește cu `eticheta` (până la următoarea etichetă sau schimbarea sculei). */
function sectiune(linii: readonly string[], eticheta: RegExp, a = 1): { readonly i: number; readonly j: number } {
  let i = -1;
  for (let n = 0, gasite = 0; n < linii.length; n++) if (eticheta.test(linii[n]!) && ++gasite === a) { i = n; break; }
  assert.ok(i >= 0, `eticheta ${eticheta}`);
  let j = linii.findIndex((x, n) => n > i && (/^\(.*\/.*: /.test(x) || /M6/.test(x)));
  if (j < 0) j = linii.length;
  return { i, j };
}

/** Programul cu `din` înlocuit cu `cu` (ca număr întreg, nu ca prefix) doar în liniile secțiunii; cere cel puțin o înlocuire. */
function muta(text: string, eticheta: RegExp, din: string, cu: string, a = 1): string {
  const l = text.split('\n');
  const { i, j } = sectiune(l, eticheta, a);
  let n = 0;
  const re = new RegExp(`${din.replace('.', '\\.')}(?![\\d])`, 'g');
  for (let k = i + 1; k < j; k++) {
    const nou = l[k]!.replace(re, cu);
    if (nou !== l[k]) { n++; l[k] = nou; }
  }
  assert.ok(n > 0, `${din} în secțiunea ${eticheta}`);
  return l.join('\n');
}

const pereti = (p: readonly ProblemaBuzunar[]): readonly ProblemaBuzunar[] => p.filter((x) => x.fel === 'perete');

test('programul adevărat al incrustației în trepte, spre interior și spre exterior, cu și fără freza de rest: oracolul nu găsește nimic', async () => {
  for (const spre of ['interior', 'exterior'] as const) for (const rest of [false, true]) {
    const { text, judeca } = await exporta(document([DREPTUNGHI], spre, rest));
    assert.deepEqual(judeca(text).map((p) => `${p.fel}: ${p.mesaj}`), [], `${spre}, ${rest ? 'cu T2' : 'doar T1'}`);
  }
});

test('o mutare a deschiderii care intră 0,1 mm în umăr (spre interior: deschiderea e desenul micșorat cu 3) e prinsă', async () => {
  const { text, judeca } = await exporta(document([DREPTUNGHI], 'interior', false));
  // Inelul de lângă peretele deschiderii [63; 117] × [53; 87] are centrul la x = 114.
  const p = pereti(judeca(muta(text, /deschiderea de sub umar/, 'X114.000', 'X114.100')));
  assert.ok(p.some((x) => /deschiderea de sub umăr: centrul frezei T1 .* duce freza cu 0\.1\d* mm dincolo de peretele nivelului/.test(x.mesaj)), JSON.stringify(p));
});

test('o mutare a nivelului de sus care iese 0,1 mm din el (spre exterior: nivelul de sus e desenul lărgit cu 3) e prinsă', async () => {
  const { text, judeca } = await exporta(document([DREPTUNGHI], 'exterior', false));
  // Nivelul de sus e [57; 123] × [47; 93] cu colțurile rotunjite; inelul de lângă perete are centrul la x = 120.
  const p = pereti(judeca(muta(text, /umarul, 3 mm/, 'X120.000', 'X120.100')));
  assert.ok(p.some((x) => /nivelul de sus: centrul frezei T1 .* duce freza cu 0\.1\d* mm dincolo de peretele nivelului/.test(x.mesaj)), JSON.stringify(p));
});

test('restul deschiderii cu T2 dus 0,1 mm în umăr (spre interior) e prins: restul e al deschiderii, nu al desenului', async () => {
  const { text, judeca } = await exporta(document([DREPTUNGHI], 'interior', true));
  const l = text.split('\n');
  const { i } = sectiune(l, /deschiderea de sub umar/);
  // Restul de după deschidere (după schimbarea sculei): colțurile deschiderii, cu centrul lui T2 (Ø3) la x = 117 − 1,5.
  const dupa = l.slice(0, i).filter((x) => /: buzunar, restul cu T2/.test(x)).length + 1;
  const k = l.findIndex((x, n) => n > i && /^\(.*\/.*: /.test(x));
  assert.match(l[k] ?? '', /: buzunar, restul cu T2/, 'restul deschiderii vine după ea');
  const p = pereti(judeca(muta(text, /: buzunar, restul cu T2/, 'X115.500', 'X115.600', dupa)));
  assert.ok(p.some((x) => /deschiderea de sub umăr: centrul frezei T2 .* duce freza cu 0\.1\d* mm dincolo de peretele nivelului/.test(x.mesaj)), JSON.stringify(p));
});

test('coborârea la −15 pe deschidere e prinsă și cu id-uri lungi (eticheta tăiată de post) și cu insula întâia (eticheta insulei)', async () => {
  for (const [inst, el] of [['i', 'a'], ['instanta-1', 'element-1a'], ['instanta-12345', 'element-12345']] as const) {
    const { text, judeca } = await exporta(document(CU_GAURA, 'interior', false, inst, el));
    // Eticheta deschiderii: a insulei (primul contur al figurii), cu „deschiderea de sub umăr” chiar după id.
    const eticheta = text.split('\n').find((x) => /deschiderea de sub umar/.test(x)) ?? '';
    assert.ok(eticheta.startsWith(`(${inst}/${el}0: deschiderea de sub umar`), eticheta);
    assert.deepEqual(judeca(text).map((p) => `${p.fel}: ${p.mesaj}`), [], `${inst}/${el}: programul adevărat`);
    const l = text.split('\n');
    const { i } = sectiune(l, /deschiderea de sub umar/);
    const j = l.findIndex((x, n) => n > i + 40 && /^G1 X-?[\d.]+ Y-?[\d.]+$/.test(x));
    l.splice(j, 0, 'G1 Z-15.000 F300.0');
    const p = judeca(l.join('\n'));
    assert.ok(p.some((x) => x.fel === 'trecere' && /deschiderea de sub umăr: taie 9 mm/.test(x.mesaj)), `${inst}/${el}: ${JSON.stringify(p)}`);
    assert.ok(p.some((x) => x.fel === 'fund' && /deschiderea de sub umăr: coboară la -15/.test(x.mesaj)), `${inst}/${el}: ${JSON.stringify(p)}`);
  }
});

test('o secțiune a incrustației pe care oracolul n-o cunoaște e semnalată, nu sărită', async () => {
  // Restul cu o freză care nu e a operației (T7 în locul lui T2): o etichetă a incrustației, dar a niciunui nivel.
  const { text, judeca } = await exporta(document([DREPTUNGHI], 'interior', true));
  const p = judeca(text.replace(/: buzunar, restul cu T2/g, ': buzunar, restul cu T7'));
  assert.ok(p.some((x) => x.fel === 'eticheta' && /nu e cunoscută/.test(x.mesaj)), JSON.stringify(p));
  // Deschiderea de sub umăr pe un locaș fără treaptă: tot o etichetă a incrustației, fără nivel.
  const fara = await exporta(documentOperatii(CU_GAURA, [{ noduri: [0, 1] }], false));
  const q = fara.judeca(fara.text.replace(/: incrustatie cu pereti drepti, buzunar/, ': deschiderea de sub umar, incrustatie cu pereti drepti'));
  assert.ok(q.some((x) => x.fel === 'eticheta' && /nu e cunoscută/.test(x.mesaj)), JSON.stringify(q));
});

/**
 * Documentul de azi (`regim` pe freză cere v27) cu desenul și operațiile date (fiecare cu contururile ei, după indice, și câmpurile ei în plus), toate cu
 * incrustația cu pereți drepți (în trepte spre interior, dacă `trepte`), cu aceleași valori; plus `alte`, operații fără incrustație.
 */
function documentOperatii(desen: readonly Pol[], ops: ReadonlyArray<{ readonly noduri: readonly number[]; readonly extra?: Record<string, unknown> }>, trepte = true,
  alte: readonly Record<string, unknown>[] = []): unknown {
  const noduri = desen.map((pol, k) => ({
    tip: 'element', id: `a${k}`, matrice: { ...I },
    forma: { tip: 'cale', inchis: true, varfuri: pol.map(([x, y]) => ({ p: { x, y }, s: { tip: 'L' } })) },
  }));
  const operatii = ops.map((o, k) => ({
    id: `inc${k}`, tip: 'buzunar', noduri: o.noduri.map((i) => `a${i}`), latura: 'interior', sens: 'urcare', adancime: 9, pas: 3,
    scula: F6, pasLateral: 2.4, urechi: null, rampa: null, intrari: null, colturi: null, coborare: { fel: 'rampa', unghi: 3 },
    incrustatie: {
      fel: 'drept', jocLateral: 0.1, dop: 'ridicat', sprijin: trepte ? 'umar' : 'fund', joc: 0.5, fierastrau: 2, margine: 5,
      ...(trepte ? { treapta: { adancime: 3, latime: 3 } } : {}),
    },
    ...o.extra,
  }));
  return {
    schema: VERSIUNE_SCHEMA, rev: 0,
    piese: [{ id: 'p', radacina: { tip: 'grup', id: 'r', matrice: { ...I }, copii: noduri }, operatii: [...operatii, ...alte] }],
    foi: [{ id: 'f1', stoc: { latime: 200, inaltime: 150, grosime: 18 }, instante: [{ id: 'i', piesa: 'p', x: 0, y: 0, rotire: 0 }] }],
  };
}

test('litera cu gol pe două operații cu aceleași valori (alt rang, alt nume sau regim al frezelor): un singur desen, ca în lucrare, deci nimic de găsit', async () => {
  const regim = { turatie: 18000, avans: 1200, plonjare: 300 };
  const inc = (trepte: boolean, frezeDop: unknown): Record<string, unknown> => ({
    incrustatie: {
      fel: 'drept', jocLateral: 0.1, dop: 'ridicat', sprijin: trepte ? 'umar' : 'fund', joc: 0.5, fierastrau: 2, margine: 5, frezeDop,
      ...(trepte ? { treapta: { adancime: 3, latime: 3 } } : {}),
    },
  });
  const variante = (trepte: boolean): ReadonlyArray<readonly [string, Record<string, unknown>, Record<string, unknown>]> => [
    ['rangul 0 și 1 (ordinea „A mea”)', { rang: 0 }, { rang: 1 }],
    ['alt nume al frezei', { scula: { ...F6, nume: 'freza A' } }, { scula: { ...F6, nume: 'freza B' } }],
    ['alt regim al frezei', { scula: { ...F6, regim } }, {}],
    ['cheile în altă ordine', {}, { coborare: { unghi: 3, fel: 'rampa' } }],
    // Frezele de rest și ale dopului: lucrarea le compara cu tot cu numele și regimul, deci tăia gaura și litera ca două buzunare
    // (insula literei scoasă, felia 3.Bt-11).
    ['alt nume al frezei de rest', { rest: [{ scula: { ...F3, nume: 'rest A' }, pasLateral: 1.2 }] }, { rest: [{ scula: { ...F3, nume: 'rest B' }, pasLateral: 1.2 }] }],
    ['alt regim al frezei de rest', { rest: [{ scula: { ...F3, regim }, pasLateral: 1.2 }] }, { rest: [{ scula: F3, pasLateral: 1.2 }] }],
    ['alt nume al frezei dopului', inc(trepte, [{ scula: { ...F3, nume: 'dop A' }, pasLateral: 1.2 }]), inc(trepte, [{ scula: { ...F3, nume: 'dop B' }, pasLateral: 1.2 }])],
  ];
  for (const trepte of [true, false]) for (const [nume, a, b] of variante(trepte)) {
    const una = await exporta(documentOperatii(CU_GAURA, [{ noduri: [0, 1], extra: a }], trepte));
    const doua = await exporta(documentOperatii(CU_GAURA, [{ noduri: [0], extra: a }, { noduri: [1], extra: b }], trepte));
    // Lucrarea le taie ca o singură operație (aceleași mișcări); oracolul le judecă la fel.
    const miscari = (t: string): string => t.split('\n').filter((l) => /^G[0123] /.test(l)).join('\n');
    assert.equal(miscari(doua.text), miscari(una.text), `${nume}, ${trepte ? 'în trepte' : 'fără trepte'}: lucrarea le taie altfel`);
    assert.deepEqual(doua.judeca(doua.text).map((p) => `${p.fel}: ${p.mesaj}`), [], `${nume}, ${trepte ? 'în trepte' : 'fără trepte'}`);
  }
});

test('o altă operație pe același element (un profil pe exterior): nu e o secțiune a incrustației, deci nicio „etichetă necunoscută”', async () => {
  const profil = { id: 'pr', tip: 'profil', noduri: ['a0'], scula: F6, latura: 'exterior', sens: 'urcare', adancime: 2, pas: 2, urechi: null, rampa: null, intrari: null, colturi: null };
  for (const trepte of [true, false]) {
    const { text, judeca } = await exporta(documentOperatii([DREPTUNGHI], [{ noduri: [0] }], trepte, [profil]));
    assert.ok(/: cale, exterior, 2 mm/.test(text), 'profilul e în program');
    assert.deepEqual(judeca(text).map((p) => `${p.fel}: ${p.mesaj}`), [], trepte ? 'în trepte' : 'fără trepte');
  }
});
