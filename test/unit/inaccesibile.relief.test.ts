/**
 * „Prea îngust” pe reliefuri (ADR 0393 §6, răspunsul 5a, felia 21.B↑d), scris înaintea lui. Aceeași deschidere ca la modele
 * (`src/cam/neajuns.ts`), pe compusul straturilor vizibile ale reliefului:
 *
 * - **Grila de lucru** vine din workerul reliefului (cererea `maxim`): compusul, dală cu dală, redus cu maximul fiecărui bloc
 *   q × q, e exact `reduceMaxim` pe compusul întreg (blocurile care trec peste marginea unei dale, q care nu împarte latura ei,
 *   golul unui strat, la 0 ca la model).
 * - **Scara**: Z-ul unui relief nu se scalează cu piesa (ca în CAM, `reliefElement`), deci freza rămâne în mm adevărați, iar celula
 *   e cea de pe foaie (celula · s). La modele, freza se împarte la s (Z-ul se scalează și el).
 * - **Pe hârtie**: o groapă pătrată de P × P, adâncă cât raza bilei, în podea plată: cu bila de rază R, restul e peste prag lângă
 *   pereți, pe lățimea w = R − ρ (ρ = √(R² − (R − 0,05)²)), plus colțurile, unde lipsește doar sfertul de disc de rază ρ: aria =
 *   P² − (P − 2w)² + 4ρ²(1 − π/4), cu eroarea grilei de lucru (o celulă pe tot perimetrul).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reliefInBazin } from '../../src/jobs/bazinRelief.ts';
import type { RaspunsRelief } from '../../src/jobs/calculRelief.ts';
import { maximRelief, type StocareModel } from '../../src/app/modelRelief.ts';
import { cheieRelief, frezeInaccesibil, MASCA, mascaInaccesibil, modeleDeJudecat, numereInaccesibil, type LocFoaie } from '../../src/app/inaccesibileCalcul.ts';
import { golesteMemoriaInaccesibile, judecaRelief, neajunsRelief, type RestBanda } from '../../src/app/inaccesibileModel.ts';
import { factorLucru, reduceMaxim, rest as restPur } from '../../src/cam/neajuns.ts';
import type { FrezaFinisare } from '../../src/cam/reliefFinisare.ts';
import type { Document, FormaRelief, ModRelief } from '../../src/model/document.ts';
import { incarca } from '../../src/model/incarcare.ts';
import { fereastraFelie } from '../../src/model/fereastraFelie.ts';
import { compune } from '../../src/relief/compunere.ts';
import { grilaDinDale, stratDinGrila, type StratConstruit } from '../../src/relief/strat.ts';
import { restulFrezelor } from '../../src/ui/actiuniExportCalcul.ts';

const NX = 600, NY = 300;

type Strat = { readonly mod: ModRelief; readonly vizibil: boolean; readonly st: StratConstruit };

async function strat(mod: ModRelief, vizibil: boolean, f: (i: number, j: number) => number, nx = NX, ny = NY): Promise<Strat> {
  const v = new Float32Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) v[j * nx + i] = f(i, j);
  return { mod, vizibil, st: await stratDinGrila(v, nx, ny) };
}

/** Patru straturi pe 3 × 2 dale: coduri, un strat doar pe dreapta (golul în stânga), unul ascuns, o constantă. */
async function straturi(): Promise<Strat[]> {
  return [
    await strat('aduna', true, (i, j) => 2 + 3 * Math.sin(i * 0.05) * Math.cos(j * 0.07)),
    await strat('inalt', true, (i) => (i < 300 ? NaN : 4 + i * 0.001)),
    await strat('scade', false, () => 100),
    await strat('inmulteste', true, () => 0.5),
  ];
}

const compusIntreg = (ss: readonly Strat[], nx = NX, ny = NY): Float32Array =>
  compune(nx * ny, ss.map((s) => ({ mod: s.mod, vizibil: s.vizibil, valori: grilaDinDale(nx, ny, s.st.dale) })));

const cerere = (ss: readonly Strat[]) => ss.map((s) => ({ mod: s.mod, vizibil: s.vizibil, harta: s.st.text, octeti: Object.fromEntries(s.st.octeti) }));

function maxim(r: RaspunsRelief): Extract<RaspunsRelief, { tip: 'maxim' }> {
  if (!r.ok || r.tip !== 'maxim') assert.fail(JSON.stringify(r.ok ? r.tip : r));
  return r;
}

function baza(ss: readonly Strat[]): StocareModel & { citiri: number } {
  const harti = new Map<string, string>(), dale = new Map<string, Uint8Array<ArrayBuffer>>();
  for (const s of ss) { harti.set(s.st.amprenta, s.st.text); for (const [h, o] of s.st.octeti) dale.set(h, o); }
  const b = {
    citiri: 0,
    harta: async (a: string) => { b.citiri++; return harti.get(a) ?? null; },
    dale: async (a: readonly string[]) => Object.fromEntries(a.flatMap((h) => { const o = dale.get(h); return o ? [[h, o.slice()]] : []; })),
  };
  return b;
}

const forma = (ss: readonly Strat[], nx = NX, ny = NY, celula = 0.5): FormaRelief => ({
  tip: 'relief', nx, ny, celula, straturi: ss.map((s, k) => ({ id: `s${k}`, mod: s.mod, vizibil: s.vizibil, dale: s.st.amprenta })),
});

test('cererea `maxim`: compusul redus cu maximul, dală cu dală, e exact `reduceMaxim` pe compusul întreg (orice q)', async () => {
  const ss = await straturi(), compus = compusIntreg(ss);
  for (const q of [1, 2, 3, 7, 50, 256, 300, 700]) {
    const r = maxim(await reliefInBazin({ tip: 'maxim', nx: NX, ny: NY, q, straturi: cerere(ss) }));
    const p = reduceMaxim(compus, NX, NY, q);
    assert.deepEqual([r.nx, r.ny], [p.nx, p.ny], `q = ${q}: mărimea`);
    assert.deepEqual([...r.z], [...p.z], `q = ${q}: valorile`);
  }
});

test('cererea `maxim`: golul unui strat singur rămâne 0 în compus (`compune` pornește de la 0), deci și în grila de lucru', async () => {
  const ss = [await strat('aduna', true, (i, j) => (i > 100 && i < 400 && j > 60 && j < 200 ? NaN : 1 + (i % 7) * 0.25))], compus = compusIntreg(ss);
  assert.ok(!compus.some((v) => Number.isNaN(v)), 'compusul n-are goluri');
  for (const q of [1, 5, 64]) {
    const r = maxim(await reliefInBazin({ tip: 'maxim', nx: NX, ny: NY, q, straturi: cerere(ss) }));
    const p = reduceMaxim(compus, NX, NY, q);
    assert.ok(p.z.some((v) => v === 0), `q = ${q}: un bloc doar gol`);
    assert.deepEqual([...r.z], [...p.z], `q = ${q}`);
  }
});

test('cererea `maxim`: octeții lipsă, harta altei grile și un q greșit, refuzate', async () => {
  const ss = await straturi(), c = cerere(ss);
  const lipsa = await reliefInBazin({ tip: 'maxim', nx: NX, ny: NY, q: 2, straturi: [{ ...c[0]!, octeti: {} }] });
  assert.equal(lipsa.ok ? 'ok' : lipsa.cod, 'dale-lipsa');
  const alta = await reliefInBazin({ tip: 'maxim', nx: NX + 1, ny: NY, q: 2, straturi: c });
  assert.equal(alta.ok ? 'ok' : alta.cod, 'harta');
  await assert.rejects(reliefInBazin({ tip: 'maxim', nx: NX, ny: NY, q: 0, straturi: c }));
  await assert.rejects(reliefInBazin({ tip: 'maxim', nx: NX, ny: NY, q: 1.5, straturi: c }));
});

test('`maximRelief` din bază: aceeași grilă; harta sau dalele lipsă din browser dau „lipsa”', async () => {
  const ss = await straturi(), b = baza(ss), f = forma(ss);
  const r = await maximRelief(f, 3, b);
  if (r === 'lipsa') assert.fail('lipsa');
  const p = reduceMaxim(compusIntreg(ss), NX, NY, 3);
  assert.deepEqual([r.nx, r.ny, [...r.z]], [p.nx, p.ny, [...p.z]]);
  assert.equal(await maximRelief({ ...f, straturi: [{ ...f.straturi[0]!, dale: 'f'.repeat(64) }] }, 3, b), 'lipsa');
  assert.equal(await maximRelief(f, 3, { harta: b.harta, dale: async () => ({}) }), 'lipsa');
});

// Groapa: podeaua la 12 mm, groapa pătrată de 40 × 40 mm, adâncă de 12 mm, în mijlocul unui relief de 70 × 70 mm (celula 0,5).
const C = 0.5, N = 140, A = 30, B = 110;
const groapa = (i: number, j: number): number => (i >= A && i < B && j >= A && j < B ? 0 : 12);
const BILA: FrezaFinisare = { fel: 'bila', raza: 10 };

/** Aria peste prag pe hârtie, pentru latura P a gropii (mm pe foaie) și bila de rază R (mm adevărați). */
function ariaHartie(P: number, R: number): number {
  const rho = Math.sqrt(R * R - (R - 0.05) ** 2), w = R - rho;
  return P * P - (P - 2 * w) ** 2 + 4 * rho * rho * (1 - Math.PI / 4);
}

const bandaInProces: RestBanda = (c, s) => restulFrezelor(c, s);

test('pe hârtie: groapa pătrată cu bila Ø20, la scara 1 și la scara 2 (freza în mm adevărați, celula de pe foaie)', async () => {
  const ss = [await strat('aduna', true, groapa, N, N)], f = forma(ss, N, N, C), b = baza(ss);
  for (const s of [1, 2]) {
    golesteMemoriaInaccesibile();
    const c = C * s, r = await neajunsRelief(f, c, [BILA], b, bandaInProces);
    if (r === null || r === 'lipsa') assert.fail(String(r));
    // Aceeași deschidere ca restul pur, pe grila de lucru redusă cu maximul (oracolul lui e în `neajuns.test.ts`).
    const q = factorLucru(N, N, c, BILA.raza), lucru = reduceMaxim(compusIntreg(ss, N, N), N, N, q);
    assert.equal(r.q, q);
    assert.deepEqual(Array.from(r.v), [...restPur(lucru.z, lucru.nx, lucru.ny, q * c, BILA)]);
    const n = numereInaccesibil(N, N, c, null, r, 1), P = (B - A) * c, eroare = 4 * P * q * c;
    assert.ok(Math.abs(n.ariaIngusta - ariaHartie(P, BILA.raza)) <= eroare,
      `s = ${s}: aria ${n.ariaIngusta} față de ${ariaHartie(P, BILA.raza).toFixed(1)} ± ${eroare}`);
    assert.equal(n.ariaAscunsa, 0);
    // Același drum, din locul de judecat (cum îl cheamă vederea 3D): celula · s, freza nescalată, masca pe textura de k = 2.
    const j = await judecaRelief({ forma: f, s, freze: [BILA] }, 2, b, bandaInProces);
    if (j === null || j === 'lipsa') assert.fail(String(j));
    assert.deepEqual(j.numere, n);
    assert.equal(j.pas, q * c);
    assert.equal(j.m.length, (N / 2) * (N / 2));
    assert.deepEqual(Array.from(j.m), Array.from(mascaInaccesibil(N, N, 2, null, r, 1)));
    assert.ok(j.m.some((v) => v === MASCA.ingust) && j.m.some((v) => v === MASCA.nimic));
  }
});

test('restul ținut: a doua cerere nu mai citește baza; fără freze, nimic; dalele lipsă, „lipsa”', async () => {
  golesteMemoriaInaccesibile();
  const ss = [await strat('aduna', true, groapa, N, N)], f = forma(ss, N, N, C), b = baza(ss);
  const unu = await neajunsRelief(f, C, [BILA], b, bandaInProces);
  const citite = b.citiri;
  const doi = await neajunsRelief(f, C, [BILA], b, bandaInProces);
  assert.equal(b.citiri, citite, 'din memorie');
  assert.ok(unu !== null && unu !== 'lipsa' && doi !== null && doi !== 'lipsa');
  assert.deepEqual(Array.from(doi.v), Array.from(unu.v));
  // Altă celulă cu aceeași grilă de lucru (q = 2 la 0,5 și la 0,6 mm, cu R = 10): tot alt rest, nu cel ținut
  // (întâi, cât în memorie e încă restul de la 0,5 mm).
  const c6 = 0.6, q6 = factorLucru(N, N, c6, BILA.raza);
  assert.equal(q6, unu.q);
  const sase = await neajunsRelief(f, c6, [BILA], b, bandaInProces);
  if (sase === null || sase === 'lipsa') assert.fail(String(sase));
  const lucru = reduceMaxim(compusIntreg(ss, N, N), N, N, q6);
  assert.deepEqual(Array.from(sase.v), [...restPur(lucru.z, lucru.nx, lucru.ny, q6 * c6, BILA)]);
  // Altă celulă pe foaie (altă scară): alt rest, nu cel ținut.
  const alt = await neajunsRelief(f, 2 * C, [BILA], b, bandaInProces);
  assert.ok(alt !== null && alt !== 'lipsa');
  assert.notEqual(alt.q, unu.q, 'altă grilă de lucru');
  assert.ok(b.citiri > citite, 'citită din nou');
  assert.equal(await neajunsRelief(f, C, [], b, bandaInProces), null);
  assert.equal(await judecaRelief({ forma: f, s: 1, freze: [] }, 1, b, bandaInProces), null);
  golesteMemoriaInaccesibile();
  assert.equal(await judecaRelief({ forma: f, s: 1, freze: [BILA] }, 1, { harta: b.harta, dale: async () => ({}) }, bandaInProces), 'lipsa');
});

const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const RELIEF: FormaRelief = { tip: 'relief', nx: 10, ny: 10, celula: 0.5, straturi: [{ id: 's', mod: 'aduna', vizibil: true, dale: 'a'.repeat(64) }] };

/** Două piese-relief: p1 cu o finisare cu bila Ø20 (T3), p2 fără nicio operație. */
async function documentCuRelief(): Promise<{ readonly doc: Document; readonly forma: FormaRelief }> {
  const piesa = (id: string, operatii: unknown[]) => ({
    id, radacina: { tip: 'grup', id: 'g', matrice: { ...I }, copii: [{ tip: 'element', id: 'n1', forma: RELIEF, matrice: { ...I } }] }, operatii,
  });
  const d = {
    schema: 43, rev: 0,
    piese: [
      piesa('p1', [{
        id: 'f1', tip: 'finisare', noduri: ['n1'], scula: { nume: 'f1', numar: 3, diametru: 20, forma: { tip: 'bila' } }, latura: 'pe-linie', sens: 'urcare',
        adancime: 10, pas: 3, pasLateral: 0.5, finisare: { unghi: 0 }, urechi: null, rampa: null, intrari: null, colturi: null,
      }]),
      piesa('p2', []),
    ],
    foi: [{ id: 'f', stoc: { latime: 200, inaltime: 150, grosime: 30 }, instante: [{ id: 'i1', piesa: 'p1', x: 0, y: 0, rotire: 0 }, { id: 'i2', piesa: 'p2', x: 50, y: 0, rotire: 0 }] }],
  };
  const r = incarca(d);
  if (!r.ok) assert.fail(r.motiv);
  return { doc: r.doc, forma: RELIEF };
}

test('pragul e pe foaie, nu împărțit la scară: o fantă de 0,085 mm cu restul ≈ 0,035 mm nu e prea îngustă (la scara 2)', async () => {
  // La scara 2, celula de pe foaie e 1 mm și q = 1. Bila R = 10 coboară într-o fantă de o celulă cât săgeata pe ±1 mm,
  // h(1) = 10 − √99 ≈ 0,0501, deci restul în fantă e 0,085 − 0,0501 ≈ 0,035: sub pragul de 0,05 mm pe foaie, peste 0,05 / 2.
  golesteMemoriaInaccesibile();
  const n = 40, ss = [await strat('aduna', true, (i) => (i === 20 ? 1 - 0.085 : 1), n, n)], f = forma(ss, n, n, C), b = baza(ss);
  const r = await neajunsRelief(f, C * 2, [BILA], b, bandaInProces);
  if (r === null || r === 'lipsa') assert.fail(String(r));
  const inFanta = r.v[10 * r.nx + 20]!;
  assert.ok(inFanta > 0.025 && inFanta < 0.05, `restul în fantă ${inFanta}`);
  const j = await judecaRelief({ forma: f, s: 2, freze: [BILA] }, 1, b, bandaInProces);
  if (j === null || j === 'lipsa') assert.fail(String(j));
  assert.equal(j.numere.ariaIngusta, 0);
  assert.ok(!j.m.some((v) => v === MASCA.ingust));
});

test('modelele de judecat: reliefurile cu finisare, cu freza nescalată și scara lor; fără finisare, nu', async () => {
  const doc = await documentCuRelief();
  const matrice = { a: 2, b: 0, c: 0, d: 2, e: 10, f: 10 };
  const loc = (slot: string, piesa: string, f: FormaRelief): LocFoaie & { fel: 'relief'; forma: FormaRelief; matrice: typeof matrice } =>
    ({ slot, piesa, nod: 'n1', fel: 'relief', forma: f, matrice });
  const fr = doc.forma, lista = modeleDeJudecat(doc.doc, [loc('p1/n1', 'p1', fr), loc('p1/n1', 'p1', fr), loc('p2/n1', 'p2', fr)]);
  assert.equal(lista.length, 1, 'p2 n-are finisare: nimic de judecat pe un relief');
  const x = lista[0]!;
  assert.equal(x.ori, 2);
  assert.equal(x.s, 2);
  assert.deepEqual(x.freze, frezeInaccesibil(doc.doc, 'p1', 'n1', 1).freze, 'freza în mm adevărați');
  assert.equal(x.cheie, cheieRelief(fr));
});

test('cheia reliefului: straturile vizibile (modul, harta), grila și celula; nu numele și nu straturile ascunse', () => {
  const f: FormaRelief = { tip: 'relief', nx: 10, ny: 20, celula: 0.5, straturi: [
    { id: 'a', mod: 'aduna', vizibil: true, dale: 'a'.repeat(64) }, { id: 'b', mod: 'scade', vizibil: false, dale: 'b'.repeat(64) },
  ] };
  const k = cheieRelief(f);
  assert.equal(cheieRelief({ ...f, straturi: [{ ...f.straturi[0]!, id: 'z' }, f.straturi[1]!] }), k);
  assert.equal(cheieRelief({ ...f, straturi: [f.straturi[0]!, { ...f.straturi[1]!, dale: 'c'.repeat(64) }] }), k);
  assert.notEqual(cheieRelief({ ...f, straturi: [{ ...f.straturi[0]!, mod: 'inalt' }, f.straturi[1]!] }), k);
  assert.notEqual(cheieRelief({ ...f, straturi: [f.straturi[0]!, { ...f.straturi[1]!, vizibil: true }] }), k);
  assert.notEqual(cheieRelief({ ...f, celula: 0.25 }), k);
  assert.notEqual(cheieRelief({ ...f, nx: 11 }), k);
});

test('pe o felie (felia 21.C↑c-4): prea îngustul pe z′; deasupra gropii nimic, toată grosimea ca întregul; cheia ține felia', async () => {
  golesteMemoriaInaccesibile();
  const ss = [await strat('aduna', true, groapa, N, N)], b = baza(ss), intreg = forma(ss, N, N, C);
  const q = factorLucru(N, N, C, BILA.raza), tot = await neajunsRelief(intreg, C, [BILA], b, bandaInProces);
  if (tot === null || tot === 'lipsa') assert.fail(String(tot));
  const arii: number[] = [];
  for (const felie of [{ jos: 6, sus: 12 }, { jos: 12, sus: 20 }, { jos: 0, sus: 12 }]) {
    const f: FormaRelief = { ...intreg, felie }, r = await neajunsRelief(f, C, [BILA], b, bandaInProces);
    if (r === null || r === 'lipsa') assert.fail(String(r));
    // Restul pur pe compusul ferestrei, redus cu maximul (fereastra întâi, apoi maximul).
    const lucru = reduceMaxim(fereastraFelie(compusIntreg(ss, N, N), felie), N, N, q);
    assert.deepEqual(Array.from(r.v), [...restPur(lucru.z, lucru.nx, lucru.ny, q * C, BILA)], `[${felie.jos}, ${felie.sus}]`);
    arii.push(numereInaccesibil(N, N, C, null, r, 1).ariaIngusta);
    const j = await judecaRelief({ forma: f, s: 1, freze: [BILA] }, 1, b, bandaInProces);
    if (j === null || j === 'lipsa') assert.fail(String(j));
    assert.equal(j.numere.ariaIngusta, arii[arii.length - 1]);
  }
  const intregArie = numereInaccesibil(N, N, C, null, tot, 1).ariaIngusta;
  // Pe hârtie: deasupra podelei (12), felia e plată (z′ = 0 peste tot), deci nimic; [0, 12] e toată grosimea; [6, 12], pereții
  // de 6 mm: mai puțin decât la 12, dar tot ceva (bila Ø20 nu încape în colțul unui perete de 6 mm).
  assert.equal(arii[1], 0);
  assert.equal(arii[2], intregArie);
  assert.ok(arii[0]! > 0 && arii[0]! < intregArie, `[6, 12]: ${arii[0]} față de ${intregArie}`);
  // Cheia locului ține felia (alta pe fiecare felie, ca masca de pe planșă și din vederea 3D să nu se încurce).
  const { doc, forma: rf } = await documentCuRelief();
  const locR = (fr: FormaRelief): LocFoaie & { fel: 'relief'; forma: FormaRelief } => ({ slot: 'p1/n1', piesa: 'p1', nod: 'n1', fel: 'relief', forma: fr });
  const k0 = modeleDeJudecat(doc, [locR(rf)])[0]!.cheie, k1 = modeleDeJudecat(doc, [locR({ ...rf, felie: { jos: 0, sus: 3 } })])[0]!.cheie;
  assert.equal(k0, cheieRelief(rf));
  assert.notEqual(k1, k0);
});
