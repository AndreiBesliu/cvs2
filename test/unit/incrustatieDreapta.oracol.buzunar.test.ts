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
 * (D = 9, d = 3, s = 3, c = 0,1), rampa la 3°, pe o foaie de 200 × 150 × 18; `inst`, `el`: id-urile instanței și ale elementelor;
 * `o.gaura`: locașul prin foaie (ADR 0176), `o.d`: adâncimea treptei, `o.restT`: numărul frezei de rest (T2).
 */
function document(desen: readonly Pol[], spre: 'interior' | 'exterior', rest: boolean, inst = 'i', el = 'a',
  o: { readonly gaura?: boolean; readonly d?: number; readonly restT?: number } = {}): unknown {
  const noduri = desen.map((pol, k) => ({
    tip: 'element', id: `${el}${k}`, matrice: { ...I },
    forma: { tip: 'cale', inchis: true, varfuri: pol.map(([x, y]) => ({ p: { x, y }, s: { tip: 'L' } })) },
  }));
  return {
    schema: 26, rev: 0,
    piese: [{
      id: 'p', radacina: { tip: 'grup', id: 'r', matrice: { ...I }, copii: noduri },
      operatii: [{
        id: 'inc', tip: 'buzunar', noduri: noduri.map((n) => n.id), latura: 'interior', sens: 'urcare', adancime: o.gaura ? 3 : 9, pas: 3,
        scula: F6, pasLateral: 2.4, urechi: null, rampa: null, intrari: null, colturi: null, coborare: { fel: 'rampa', unghi: 3 },
        ...(rest ? { rest: [{ scula: { ...F3, numar: o.restT ?? F3.numar }, pasLateral: 1.2 }] } : {}),
        incrustatie: {
          fel: 'drept', jocLateral: 0.1, dop: 'ridicat', sprijin: 'umar', joc: 0.5, fierastrau: 2, margine: 5,
          treapta: { adancime: o.d ?? 3, latime: 3, ...(spre === 'exterior' ? { spre: 'exterior' } : {}) },
          ...(o.gaura ? { locas: 'gaura' } : {}),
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

test('locașul prin foaie (gaură), în trepte: umărul coborât cu 0,4 mm e prins (fundul nivelului de sus se judecă și la gaură)', async () => {
  // Recenzia lui 3.Bt-10: la gaură, fundul locașului nu se judecă (D = null), dar oracolul sărea și fundul nivelului de sus (d).
  for (const spre of ['interior', 'exterior'] as const) {
    const { text, judeca } = await exporta(document([DREPTUNGHI], spre, false, 'i', 'a', { gaura: true, d: 5 }));
    assert.deepEqual(judeca(text).map((p) => `${p.fel}: ${p.mesaj}`), [], `${spre}: programul adevărat`);
    const l = text.split('\n');
    const jos = l.findIndex((x) => /deschiderea de sub umar/.test(x));
    let n = 0;
    for (let i = 0; i < jos; i++) if (/Z-5\.000(?!\d)/.test(l[i]!)) { l[i] = l[i]!.replace('Z-5.000', 'Z-5.400'); n++; }
    assert.ok(n > 0, 'trecerea de la −5 a nivelului de sus');
    const p = judeca(l.join('\n'));
    assert.ok(p.some((x) => x.fel === 'fund' && /nivelul de sus: coboară la -5\.4, sub fundul de 5 mm/.test(x.mesaj)), `${spre}: ${JSON.stringify(p)}`);
  }
});

/** Exportul cu fiecare sculă în fișierul ei (`fisiere-separate`): textele fișierelor, în ordine, și judecata lor împreună. */
async function exportaFisiere(doc: unknown): Promise<{ readonly texte: readonly string[]; readonly judeca: (texte: readonly string[]) => readonly ProblemaBuzunar[] }> {
  const d = incarca(doc);
  if (!d.ok) assert.fail(d.motiv);
  const r = await calculeazaExport(d.doc, { origine: 'stanga-jos', z0: 'sus', strategieScula: 'fisiere-separate' });
  if (!r.ok) assert.fail(r.motiv);
  return {
    texte: r.fisiere.map((f) => new TextDecoder().decode(f.octeti)),
    judeca: (program) => {
      const o = judecaBuzunarele({ document: d.doc as never, program, montaj: { origine: 'stanga-jos', z0: 'sus' } });
      assert.deepEqual(o.refuz, []);
      return o.probleme;
    },
  };
}

test('cu fiecare sculă în fișierul ei, restul cu T2 e al nivelului tăiat înaintea lui, din alt fișier: nicio „etichetă necunoscută”', async () => {
  for (const spre of ['interior', 'exterior'] as const) {
    const { texte, judeca } = await exportaFisiere(document([DREPTUNGHI], spre, true));
    assert.ok(texte.length > 1, `${spre}: ${texte.length} fișiere`);
    assert.deepEqual(judeca(texte).map((p) => `${p.fel}: ${p.mesaj}`), [], `${spre}: programul adevărat`);
  }
  // Spre interior: T1 sus, T2 restul lui, T1 deschiderea, T2 restul ei. Restul din fișierul al patrulea, dus 0,1 mm în umăr: e al
  // deschiderii (desenul micșorat cu 3), nu al nivelului de sus, deci e prins.
  const { texte, judeca } = await exportaFisiere(document([DREPTUNGHI], 'interior', true));
  assert.equal(texte.length, 4);
  assert.match(texte[3]!, /: buzunar, restul cu T2/);
  const mutate = [...texte.slice(0, 3), texte[3]!.replace(/X115\.500(?!\d)/g, 'X115.600')];
  assert.notEqual(mutate[3], texte[3]);
  const p = pereti(judeca(mutate));
  assert.ok(p.some((x) => /\(fișierul 4\), deschiderea de sub umăr: centrul frezei T2 .* duce freza cu 0\.1\d* mm dincolo/.test(x.mesaj)), JSON.stringify(p));
});

test('cu id-uri lungi, postul taie eticheta în mijlocul descrierii: oracolul o recunoaște după început, deci nicio secțiune nu se sare', async () => {
  // Cu 30 + 20 de caractere, etichetele ies „(…: incrustatie cu)”, „(…: buzunar, restu)”, „(…: deschiderea de)”; cu 50 + 10, „incr”,
  // „buzu”, „desc”. Pe 3.Bt-10, restul și deschiderea se săreau fără nicio problemă (coborârea la −15 trecea).
  for (const [li, le] of [[30, 20], [50, 10]] as const) {
    const inst = 'i'.repeat(li), el = 'e'.repeat(le);
    const { text, judeca } = await exporta(document([DREPTUNGHI], 'interior', true, inst, el));
    const l = text.split('\n');
    const etichete = l.flatMap((x, n) => (x.startsWith(`(${inst}/`) ? [n] : []));
    assert.equal(etichete.length, 4, `${li}/${le}: nivelul de sus, restul lui, deschiderea, restul ei`);
    assert.ok(etichete.every((n) => l[n]!.length === 70), `${li}/${le}: etichetele umplu linia postului, deci sunt tăiate`);
    assert.deepEqual(judeca(text).map((p) => `${p.fel}: ${p.mesaj}`), [], `${li}/${le}: programul adevărat`);
    for (const n of etichete) {
      const m = [...l];
      m.splice(n + 12, 0, 'G1 Z-15.000 F300.0');
      const p = judeca(m.join('\n'));
      assert.ok(p.some((x) => x.fel === 'fund'), `${li}/${le}, după ${l[n]}: ${JSON.stringify(p)}`);
    }
  }
  // Restul cu T12, cu 23 + 20 de caractere: eticheta lui e tăiată chiar după „T1”, deci numărul scris nu e al frezei (e T12, freza
  // activă la etichetă), iar restul e tot al nivelului lui.
  const t12 = await exporta(document([DREPTUNGHI], 'interior', true, 'i'.repeat(23), 'e'.repeat(20), { restT: 12 }));
  assert.ok(t12.text.split('\n').some((x) => x.length === 70 && x.endsWith(': buzunar, restul cu T1)')), 'eticheta restului tăiată după „T1”');
  assert.deepEqual(t12.judeca(t12.text).map((p) => `${p.fel}: ${p.mesaj}`), [], 'T12: programul adevărat');
  // Cu eticheta tăiată înainte de descriere („(…0:)”), tăietura nu se poate citi: oracolul nu tace (mutări în afara oricărei
  // tăieturi), limita scrisă în ADR 0153 §5.
  const { text, judeca } = await exporta(document([DREPTUNGHI], 'interior', true, 'i'.repeat(40), 'e'.repeat(25)));
  assert.ok(text.split('\n').some((x) => x.endsWith('0:)')), 'eticheta fără descriere');
  assert.ok(judeca(text).some((x) => x.fel === 'program' && /în afara oricărei tăieturi/.test(x.mesaj)));
});

test('freza incrustației care nu taie nimic într-un nivel (eticheta lui mutată pe alt element) e semnalată, pe fiecare nivel', async () => {
  const fara = await exporta(documentOperatii([DREPTUNGHI], [{ noduri: [0] }], false));
  const p = fara.judeca(fara.text.replace(/\(i\/a0: incrustatie cu pereti drepti, buzunar/g, '(i/zz0: profil'));
  assert.ok(p.some((x) => x.fel === 'program' && /nu taie nimic în locaș/.test(x.mesaj)), JSON.stringify(p));
  for (const [eticheta, nivel] of [[/\(i\/a0: deschiderea de sub umar/g, 'în deschiderea de sub umăr'], [/\(i\/a0: incrustatie cu pereti drepti/g, 'pe nivelul de sus']] as const) {
    const trepte = await exporta(document([DREPTUNGHI], 'interior', false));
    const q = trepte.judeca(trepte.text.replace(eticheta, '(i/zz0: profil'));
    assert.ok(q.some((x) => x.fel === 'program' && x.mesaj === `freza incrustației cu pereți drepți nu taie nimic ${nivel}`), JSON.stringify(q));
  }
});

test('locașul prin foaie (gaură), restul deschiderii cu T2 pe pași de 0,02: o mutare a primei lui treceri coborâtă cu 6 mm e prinsă', async () => {
  // Recenzia lui 3.Bt-10: discul lărgit al oracolului (σ/2) tăia dinainte lemnul de sub pașii de 0,02 ai restului, deci o trecere
  // sub pas nu se vedea. Marja e acum jumătate din pasul dintre eșantioane.
  const { text, judeca } = await exporta(document([DREPTUNGHI], 'interior', true, 'i', 'a', { gaura: true }));
  assert.deepEqual(judeca(text).map((p) => `${p.fel}: ${p.mesaj}`), [], 'programul adevărat');
  const l = text.split('\n');
  const { i } = sectiune(l, /deschiderea de sub umar/);
  const r = l.findIndex((x, n) => n > i && /: buzunar, restul cu T2/.test(x));
  assert.ok(r > i, 'restul deschiderii');
  let z = Number.NaN, k = -1, pasi = 0;
  for (let n = r + 1; n < l.length && k < 0; n++) {
    const m = /Z(-?\d+\.\d+)/.exec(l[n]!);
    if (m && Number.isNaN(z)) z = Number(m[1]);
    if (!Number.isNaN(z) && /^G1 X-?[\d.]+ Y-?[\d.]+$/.test(l[n]!) && ++pasi === 5) k = n;
  }
  assert.ok(k > 0, 'a cincea tăiere a primei treceri a restului');
  const m = [...l];
  m[k] = `${m[k]} Z${(z - 6).toFixed(3)}`;
  const p = judeca(m.join('\n'));
  assert.ok(p.some((x) => x.fel === 'trecere' && /deschiderea de sub umăr: taie \d+(\.\d+)? mm de material dintr-o dată/.test(x.mesaj)), `${l[k]}: ${JSON.stringify(p)}`);
});

test('o mutare lungă care iese din locaș doar la mijloc (pe lângă colțul intrând al unui L), cu capetele departe de perete, e prinsă', async () => {
  // Locașul în L, cu colțul intrând în (90, 70). Mutarea din (80,343; 77,313) în (97,313; 60,343), la −9, trece pe lângă colț la
  // 1,172 mm pe diagonală: discul de rază r + ρ = 5,9 iese cu până la 0,1 mm din L ⊕ ρ, pe vreo 2,5 mm la mijlocul celor 24 mm ai
  // ei. Capetele stau la 10 mm de perete; pereții se judecă din 0,05 în 0,05 mm lângă perete, nu doar la capete.
  const L: Pol = [[60, 50], [120, 50], [120, 70], [90, 70], [90, 100], [60, 100]];
  const { text, judeca } = await exporta(documentOperatii([L], [{ noduri: [0] }], false));
  assert.deepEqual(judeca(text).map((p) => `${p.fel}: ${p.mesaj}`), [], 'programul adevărat');
  const l = text.split('\n');
  const k = l.findIndex((x) => /^M0?5\b/.test(x));
  assert.ok(k > 0, 'oprirea axului');
  l.splice(k, 0, 'G0 Z5.000', 'G0 X80.343 Y77.313', 'G1 Z-9.000 F300.0', 'G1 X97.313 Y60.343 F1000.0', 'G0 Z5.000');
  const p = pereti(judeca(l.join('\n')));
  assert.ok(p.some((x) => /locașul: centrul frezei T1 în \(88\.\d+, 69\.\d+, -9\) duce freza cu 0\.\d+ mm dincolo de peretele nivelului/.test(x.mesaj)), JSON.stringify(p));
});

/**
 * Programul cu tăierile 3…8 ale trecerii de la `z` din secțiunea etichetei lăsate la `sus` (freza ridicată acolo, apoi coborâtă la
 * loc): pe trecerea aceea rămâne lemn, deși fiecare mutare e pe drumul ei.
 */
function ridica(text: string, eticheta: RegExp, z: string, sus: string): string {
  const l = text.split('\n');
  const { i, j } = sectiune(l, eticheta);
  const idx: number[] = [];
  let zc = '';
  for (let k = i + 1; k < j; k++) {
    const m = /Z(-?\d+\.\d+)/.exec(l[k]!);
    if (m) zc = m[1]!;
    if (zc === z && /^G1 X-?[\d.]+ Y-?[\d.]+$/.test(l[k]!)) idx.push(k);
  }
  const alese = idx.slice(2, 8);
  assert.equal(alese.length, 6, `tăierile trecerii de la ${z} (${eticheta})`);
  assert.ok(alese.every((k, n) => n === 0 || k === alese[n - 1]! + 1), 'la rând');
  l[alese[0]!] = `${l[alese[0]!]} Z${sus}`;
  l[alese[5]! + 1] = `${l[alese[5]! + 1]} Z${z}`;
  return l.join('\n');
}

test('locașul fără treaptă: șase tăieri ale ultimei treceri lăsate cu o trecere mai sus sunt prinse (acoperirea și pasul lateral)', async () => {
  // Recenzia lui 3.Bt-11 (Opus): din 3.Bt-10, bucata incrustației nu se mai judeca (nivelurile ei au alți pereți), iar nivelurile
  // nu-și judecau acoperirea: lemnul lăsat în locaș trecea; oracolul de pe main spunea „pas-lateral”.
  const { text, judeca } = await exporta(documentOperatii([DREPTUNGHI], [{ noduri: [0] }], false));
  const p = judeca(ridica(text, /incrustatie cu pereti drepti, buzunar/, '-9.000', '-6.000'));
  assert.ok(p.some((x) => x.fel === 'pas-lateral' || x.fel === 'acoperire'), JSON.stringify(p));
});

test('în trepte, pe nivelurile care sunt chiar desenul (sus, spre interior; deschiderea, spre exterior): lemnul lăsat pe ultima trecere e prins', async () => {
  const interior = await exporta(document([DREPTUNGHI], 'interior', false));
  const p = interior.judeca(ridica(interior.text, /umarul, 3 mm/, '-3.000', '0.000'));
  assert.ok(p.some((x) => x.fel === 'pas-lateral' || x.fel === 'acoperire'), `sus, spre interior: ${JSON.stringify(p)}`);
  const exterior = await exporta(document([DREPTUNGHI], 'exterior', false));
  const q = exterior.judeca(ridica(exterior.text, /deschiderea de sub umar/, '-9.000', '-6.000'));
  assert.ok(q.some((x) => x.fel === 'pas-lateral' || x.fel === 'acoperire'), `deschiderea, spre exterior: ${JSON.stringify(q)}`);
});

test('deschiderea spre interior (desenul micșorat cu s) și locașul prin foaie (cea mai adâncă trecere): lemnul lăsat e prins', async () => {
  const interior = await exporta(document([DREPTUNGHI], 'interior', false));
  const p = interior.judeca(ridica(interior.text, /deschiderea de sub umar/, '-9.000', '-6.000'));
  assert.ok(p.some((x) => (x.fel === 'pas-lateral' || x.fel === 'acoperire') && /^deschiderea de sub umăr: /.test(x.mesaj)), `deschiderea, spre interior: ${JSON.stringify(p)}`);
  const gaura = { fel: 'drept', jocLateral: 0.1, dop: 'ridicat', sprijin: 'fata', joc: 0.5, fierastrau: 2, margine: 5, locas: 'gaura' };
  const g = await exporta(documentOperatii([DREPTUNGHI], [{ noduri: [0], extra: { adancime: 3, incrustatie: gaura } }], false));
  const q = g.judeca(ridica(g.text, /incrustatie cu pereti drepti, buzunar/, '-18.000', '-15.000'));
  assert.ok(q.some((x) => (x.fel === 'pas-lateral' || x.fel === 'acoperire') && /^locașul: /.test(x.mesaj)), `prin foaie: ${JSON.stringify(q)}`);
});

test('locașul prin foaie fără treaptă: programul adevărat e curat (fundul nu se judecă); fără gaură, o trecere cu 0,5 mm sub fund e prinsă', async () => {
  const gaura = { fel: 'drept', jocLateral: 0.1, dop: 'ridicat', sprijin: 'fata', joc: 0.5, fierastrau: 2, margine: 5, locas: 'gaura' };
  const g = await exporta(documentOperatii([DREPTUNGHI], [{ noduri: [0], extra: { adancime: 3, incrustatie: gaura } }], false));
  assert.ok(/Z-18\.000/.test(g.text), 'locașul merge prin foaie');
  assert.deepEqual(g.judeca(g.text).map((p) => `${p.fel}: ${p.mesaj}`), [], 'prin foaie');
  const f = await exporta(documentOperatii([DREPTUNGHI], [{ noduri: [0] }], false));
  assert.ok(/Z-9\.000(?!\d)/.test(f.text));
  const p = f.judeca(f.text.replace(/Z-9\.000(?!\d)/g, 'Z-9.500'));
  assert.ok(p.some((x) => x.fel === 'fund' && /locașul: coboară la -9\.5, sub fundul de 9 mm/.test(x.mesaj)), JSON.stringify(p));
});

test('după o etichetă tăiată înainte de descriere, mutările nu mai sunt ale secțiunii de dinainte: „în afara oricărei tăieturi”', async () => {
  // Recenzia lui 3.Bt-11: o etichetă nerecunoscută lăsa activă secțiunea de dinainte, deci deschiderea era judecată ca nivelul de sus.
  const { text, judeca } = await exporta(document([DREPTUNGHI], 'interior', false));
  const l = text.split('\n');
  const { i } = sectiune(l, /deschiderea de sub umar/);
  l[i] = `(${'i'.repeat(64)}/a0:)`;
  assert.equal(l[i]!.length, 70);
  const p = judeca(l.join('\n'));
  assert.ok(p.some((x) => x.fel === 'program' && /în afara oricărei tăieturi/.test(x.mesaj)), JSON.stringify(p));
  assert.ok(!p.some((x) => /nivelul de sus: coboară/.test(x.mesaj)), JSON.stringify(p));
  // Granița, pe programul adevărat: cu id-ul de 65 de caractere rămâne o literă din descriere („: i)”, „: d)”), deci etichetele se
  // citesc și nimic nu e greșit; de la 66 („: )”), fiecare etichetă închide secțiunea, iar mutările ies în afara tăieturilor.
  for (const [li, citite] of [[38, true], [39, false]] as const) {
    const t = await exporta(document([DREPTUNGHI], 'interior', true, 'i'.repeat(li), 'e'.repeat(25)));
    const et = t.text.split('\n').filter((x) => x.startsWith(`(${'i'.repeat(li)}/`));
    assert.equal(et.length, 4, `${li + 27}: patru etichete`);
    assert.ok(et.every((x) => x.length === 70 && (citite ? /: [a-z]\)$/.test(x) : /: \)$/.test(x))), `${li + 27}: ${JSON.stringify(et)}`);
    const q = t.judeca(t.text);
    if (citite) assert.deepEqual(q.map((x) => `${x.fel}: ${x.mesaj}`), [], `${li + 27}: programul adevărat`);
    else {
      assert.ok(q.some((x) => x.fel === 'program' && /în afara oricărei tăieturi/.test(x.mesaj)), JSON.stringify(q));
      assert.ok(q.every((x) => x.fel === 'program'), `${li + 27}: doar mutările în afara tăieturilor: ${JSON.stringify(q)}`);
    }
  }
});
