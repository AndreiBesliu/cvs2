/**
 * Relieful scrie blocuri de tăieri (ADR 0324, pasul al doilea; felia 18.1↑h-12). Finisarea și degroșarea reliefului (și a unui
 * model 3D, prin același CAM) pun punctele fiecărei bucăți într-un bloc `taieri`; legăturile, coborârile și rapidele rămân mișcări
 * obișnuite. Proba: programul desfăcut e exact cel de dinainte de felie, mișcare cu mișcare (amprentele de mai jos, luate pe codul
 * de dinainte, cu fiecare număr pe cei 8 octeți ai lui, deci și −0), iar G-code-ul plăcilor 18 și 19 rămâne octet cu octet (probele
 * de aur). Amprentele se rescriu doar dacă o felie schimbă programul reliefului, cu motivul ei: `AMPRENTE_RELIEF=scrie`.
 *
 * Pe lângă amprente: fiecare tăiere a unei bucăți stă într-un bloc (nicio tăiere întreagă X, Y, Z rămasă pe dinafară, afară de
 * legătura directă dintre două bucăți), niciun bloc gol, iar o tăietură de după relief care pornește din capătul mai apropiat
 * (`directie: 'scurt'`) vede ultimul punct al blocului, nu începutul bucății (`ultimaPozitie` din lucrare): pe rampă, primul punct
 * sau alte axe ar alege celălalt capăt.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { degrosareRelief, finisareRelief, type FrezaFinisare, type ReliefCam } from '../../src/cam/reliefFinisare.ts';
import { programDinDocument } from '../../src/cam/job.ts';
import { desfa, desfaMiscari, numarMiscari } from '../../src/ir/blocuri.ts';
import type { Miscare, Program } from '../../src/ir/ir.ts';
import { incarca } from '../../src/model/incarcare.ts';
import type { Document, Operatie } from '../../src/model/document.ts';
import { programFoii } from '../../src/jobs/calculCam.ts';
import { stratDinGrila } from '../../src/relief/strat.ts';
import { posteaza } from '../../src/post/post.ts';
import { CONTRACTE } from '../../src/post/contracte/index.ts';
import { grila, relief, rot, T, Z_SIGUR } from './ajutor-relief-finisare.ts';
import './limbi.ts';
import { documentPlaca18 } from '../placi/placa-18/genereaza.ts';
import { documentPlaca19, FOAIA as FOAIA19, FREZA_DEGROSARE as PLATA19, RELIEF as RELIEF19 } from '../placi/placa-19/genereaza.ts';

const SCRIE = process.env['AMPRENTE_RELIEF'] === 'scrie';

/** Amprenta unei liste de mișcări: felul, cheile și fiecare număr pe cei 8 octeți ai lui (−0 ≠ 0), în ordine. */
function amprenta(miscari: readonly Miscare[]): string {
  const h = createHash('sha256'), b = new DataView(new ArrayBuffer(8));
  const numar = (x: number): void => { b.setFloat64(0, x); h.update(new Uint8Array(b.buffer)); };
  const valoare = (v: unknown): void => {
    if (typeof v === 'number') { h.update('n'); numar(v); return; }
    if (v === null || typeof v !== 'object') { h.update(`v${JSON.stringify(v)}`); return; }
    if (ArrayBuffer.isView(v)) { h.update('t'); const a = v as unknown as ArrayLike<number>; for (let i = 0; i < a.length; i++) numar(a[i]!); return; }
    h.update('{');
    for (const [k, x] of Object.entries(v)) { h.update(`${k}:`); valoare(x); }
    h.update('}');
  };
  for (const m of miscari) valoare(m);
  return h.digest('hex').slice(0, 24);
}

const bila = (raza: number): FrezaFinisare => ({ fel: 'bila', raza });
const comun = { zSigur: Z_SIGUR, avans: 1000, avansPlonjare: 300 } as const;

/** Reliefurile corpusului, din funcții (centrele celulelor), cu cotele în lume. */
function reliefuri(): Record<string, ReliefCam> {
  const n = 48, c = 0.5, Rs = 9;
  const calota = grila(n, n, c, (x, y) => { const d = (x - 12) ** 2 + (y - 12) ** 2; return d < Rs * Rs ? Math.sqrt(Rs * Rs - d) : 0; });
  const pana = grila(40, 30, 0.5, (x) => Math.min(5, x * 0.4));
  const valuri = grila(60, 50, 0.4, (x, y) => 1.8 + 1.5 * Math.sin(x * 0.7) * Math.cos(y * 0.45));
  const platou = grila(60, 60, 0.5, (x, y) => (Math.abs(x - 15) < 5 && Math.abs(y - 15) < 5 ? 4 : 0));
  const castron = grila(40, 40, 0.5, (x, y) => { const d = (x - 10) ** 2 + (y - 10) ** 2; return d < 36 ? -Math.sqrt(36 - d) : -0; });
  return {
    calota: relief(calota, n, n, c, T(30, 40), -Rs),
    calotaRotita: relief(calota, n, n, c, rot(35, 6, -2), -Rs - 1),
    pana: relief(pana, 40, 30, 0.5, T(10, 10), -5),
    valuri: relief(valuri, 60, 50, 0.4, rot(-40, 15, 12), -3.6),
    platou: relief(platou, 60, 60, 0.5, T(0, 0), -4),
    castron: relief(castron, 40, 40, 0.5, T(5, 5), -0),
    fasie: relief(grila(1, 20, 0.5, () => -2), 1, 20, 0.5, T(3, 3), 0),
  };
}

type CazCam = { readonly id: string; readonly miscari: () => readonly Miscare[] };

/** Finisări și degroșări directe, pe toate felurile de freză, unghiuri, margini și cu mai multe treceri (legături la adâncime). */
function cazuriCam(): CazCam[] {
  const r = reliefuri();
  const fin = (id: string, p: Partial<Parameters<typeof finisareRelief>[0]> & Pick<Parameters<typeof finisareRelief>[0], 'reliefuri' | 'freza'>): CazCam => ({
    id, miscari: () => {
      const x = finisareRelief({ unghi: 0, nealiniat: false, margine: 'perete', pasLateral: 1, pas: 3, adancime: 20, ...comun, ...p });
      if (!x.ok) assert.fail(`${id}: ${x.motiv}`);
      return x.miscari;
    },
  });
  const deg = (id: string, p: Partial<Parameters<typeof degrosareRelief>[0]> & Pick<Parameters<typeof degrosareRelief>[0], 'reliefuri' | 'raza'>): CazCam => ({
    id, miscari: () => {
      const x = degrosareRelief({ adaos: 0.5, unghi: 0, margine: 'perete', pasLateral: 2.4, pas: 2, adancime: 20, ...comun, ...p });
      if (!x.ok) assert.fail(`${id}: ${x.motiv}`);
      return x.miscari;
    },
  });
  return [
    fin('calota, bila', { reliefuri: [r.calota!], freza: bila(3) }),
    fin('calota, bila, treceri de 1 mm', { reliefuri: [r.calota!], freza: bila(3), pas: 1 }),
    fin('calota, toroidala', { reliefuri: [r.calota!], freza: { fel: 'toroidala', raza: 3, colt: 1 }, pas: 2.5 }),
    fin('pana, plata, 30°, trece', { reliefuri: [r.pana!], freza: { fel: 'plata', raza: 1.5 }, unghi: 30, margine: 'trece', pas: 2, adancime: 8 }),
    fin('pana, V, 90°, trece', { reliefuri: [r.pana!], freza: { fel: 'v', raza: 2, unghi: 60, varf: 0.2 }, unghi: 90, margine: 'trece', pas: 2, adancime: 8 }),
    fin('valuri, V nealiniat 70°', { reliefuri: [r.valuri!], freza: { fel: 'v', raza: 2, unghi: 60, varf: 0.2 }, unghi: 70, nealiniat: true, pasLateral: 0.4, pas: 1.5, adancime: 10 }),
    fin('suprapuse, bila', { reliefuri: [r.calota!, r.calotaRotita!], freza: bila(2), pasLateral: 0.8, pas: 2 }),
    fin('podea', { reliefuri: [r.platou!], freza: bila(1), pasLateral: 0.5, pas: 1, adancime: 2 }),
    // Un castron cu marginea la −0 în grilă (pază: azi cota de pe margine iese +0; dacă ar ieși −0, amprenta o ține).
    fin('castron cu marginea la −0', { reliefuri: [r.castron!], freza: bila(1.5), pasLateral: 0.75, pas: 1.5, adancime: 6 }),
    // O fâșie de o celulă, cu marginea „trece”: liniile scurte, cu blocuri de un singur punct.
    fin('fâșie de o celulă', { reliefuri: [r.fasie!], freza: { fel: 'plata', raza: 1 }, margine: 'trece', pasLateral: 0.5, pas: 1, adancime: 4 }),
    deg('degroșare, platou', { reliefuri: [r.platou!], raza: 3 }),
    deg('degroșare, pana, trece', { reliefuri: [r.pana!], raza: 3, margine: 'trece', pasLateral: 2, adancime: 10 }),
    deg('degroșare, valuri și calota, 37°', { reliefuri: [r.valuri!, r.calotaRotita!], raza: 2, adaos: 0.6, unghi: 37, pasLateral: 1.8, pas: 1.5, margine: 'trece' }),
  ];
}

/** Relieful plăcii 19 și o cale deschisă pe linie, cu freza plată și „cel mai scurt drum”, tăiată imediat după relief. */
async function documentScurt(): Promise<{ readonly doc: Document; readonly resurse: Awaited<ReturnType<typeof documentPlaca19>>['resurse'] }> {
  const { doc, resurse } = await documentPlaca19();
  // Ultima linie a finisării merge pe Y ≈ 70 (sus pe relief); capetele căii, de o parte și de alta a reliefului, în sistemul piesei.
  const linia = { tip: 'element' as const, id: 'linia', matrice: { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }, forma: { tip: 'cale' as const, inchis: false, varfuri: [{ p: { x: -12, y: 45 }, s: { tip: 'L' as const } }, { p: { x: 84, y: 45 }, s: { tip: 'L' as const } }] } };
  const op: Operatie = {
    id: 'linia-op', tip: 'profil', noduri: ['linia'], scula: { ...PLATA19 }, latura: 'pe-linie', sens: 'urcare', adancime: 0.5, pas: 0.5,
    urechi: null, rampa: null, intrari: null, colturi: null, directie: 'scurt',
  } as Operatie;
  // Doar piesa reliefului, cu degroșarea, finisarea și linia: linia e singura tăietură de după relief.
  const b = doc.piese.find((p) => p.id === 'b')!;
  const piese = [{
    ...b,
    radacina: { ...b.radacina, copii: [...(b.radacina.tip === 'grup' ? b.radacina.copii : []), linia] },
    operatii: [...b.operatii.slice(0, 2), op],
  }];
  const foi = [{ ...doc.foi[0]!, instante: doc.foi[0]!.instante.filter((i) => i.piesa === 'b') }];
  const u = incarca(JSON.parse(JSON.stringify({ ...doc, piese, foi })));
  if (!u.ok) assert.fail(`documentul cu linia: ${u.motiv}`);
  return { doc: u.doc, resurse };
}


/**
 * O rampă (Z crește cu X, deci fiecare linie la 0° are toate punctele în bloc, primul altul decât ultimul) și o cale deschisă pe
 * linie cu „cel mai scurt drum”, tăiată imediat după finisare. Capetele căii sunt alese ca alegerea să se schimbe dacă ultima
 * poziție ar fi luată din primul punct al blocului, sau din alte axe.
 */
async function documentRampa(capete: readonly (readonly [number, number])[]): Promise<{ readonly doc: Document; readonly resurse: Record<string, { text: string; octeti: Record<string, Uint8Array> }> }> {
  const nx = 40, ny = 40, c = 0.5, v = new Float64Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) v[j * nx + i] = 0.2 * (i + 0.5) * c;
  const s = await stratDinGrila(v, nx, ny);
  const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
  const d = {
    schema: 42, rev: 0,
    piese: [{
      id: 'p',
      radacina: {
        tip: 'grup', id: 'g', matrice: { ...I },
        copii: [
          { tip: 'element', id: 'r', forma: { tip: 'relief', nx, ny, celula: c, straturi: [{ id: 's1', mod: 'aduna', vizibil: true, dale: s.amprenta }] }, matrice: { ...I } },
          { tip: 'element', id: 'l', forma: { tip: 'cale', inchis: false, varfuri: capete.map(([x, y]) => ({ p: { x, y }, s: { tip: 'L' } })) }, matrice: { ...I } },
        ],
      },
      operatii: [
        { id: 'f', tip: 'finisare', noduri: ['r'], scula: { numar: 1, nume: 'freza bila', diametru: 4, forma: { tip: 'bila' } }, latura: 'pe-linie', sens: 'urcare', adancime: 10, pas: 2.5, pasLateral: 0.5, urechi: null, rampa: null, intrari: null, colturi: null, finisare: { unghi: 0 } },
        { id: 'o', tip: 'profil', noduri: ['l'], scula: { numar: 1, nume: 'freza bila', diametru: 4, forma: { tip: 'bila' } }, latura: 'pe-linie', sens: 'urcare', adancime: 0.5, pas: 0.5, urechi: null, rampa: null, intrari: null, colturi: null, directie: 'scurt' },
      ],
    }],
    foi: [{ id: 'f1', stoc: { latime: 200, inaltime: 150, grosime: 18 }, instante: [{ id: 'i', piesa: 'p', x: 100, y: 20, rotire: 0 }] }],
  };
  const u = incarca(d);
  if (!u.ok) assert.fail(`rampa: ${u.motiv}`);
  return { doc: u.doc, resurse: { [s.amprenta]: { text: s.text, octeti: Object.fromEntries(s.octeti) } } };
}

/** Capetele căii de pe rampă, în sistemul piesei (pusă la (100, 20)): de o parte și de alta a bisectoarei ultimului punct. */
const CAPETE_RAMPA = [[1.31, 27.24], [7.63, 8.26]] as const;

type CazDoc = { readonly id: string; readonly program: () => Promise<Program> };

function cazuriDoc(): CazDoc[] {
  const din = async (d: { doc: Document; resurse: unknown }): Promise<Program> => {
    const r = programFoii(d.doc, undefined, 0, false, d.resurse as never);
    if (!r.ok) assert.fail(r.motiv);
    return r.program;
  };
  return [
    { id: 'placa 18', program: async () => din(await documentPlaca18()) },
    { id: 'placa 19', program: async () => din(await documentPlaca19()) },
    { id: 'placa 19 cu linia „scurt”', program: async () => din(await documentScurt()) },
    { id: 'rampa cu linia „scurt”', program: async () => din(await documentRampa(CAPETE_RAMPA)) },
  ];
}

// Pe codul de dinainte de felie (fără blocuri), amprenta programului desfăcut.
const AMPRENTE: Record<string, string> = {
  'calota, bila': '6412ba81e175dcb2453f0ae5',
  'calota, bila, treceri de 1 mm': 'a0cd95f58fd4e491dc7ee0cf',
  'calota, toroidala': '151b43d5a32e005542afc843',
  'pana, plata, 30°, trece': '37b056885d077e2f04962d0a',
  'pana, V, 90°, trece': '6a15482c3195056457a3dbdc',
  'valuri, V nealiniat 70°': 'fbc001cae2c2e7398f21d3bf',
  'suprapuse, bila': '34e84f0c9e2524ecf59b13d5',
  'podea': 'c071d3eb4759a71c2f490395',
  'castron cu marginea la −0': '5427ebbc15f8727c76941fb9',
  'fâșie de o celulă': '2560d59336838ad4ec108a89',
  'degroșare, platou': '236f87c984fd7914220c4342',
  'degroșare, pana, trece': '8d6523bf2db7a67fdc2cba53',
  'degroșare, valuri și calota, 37°': 'a2709f16ef7b966562d73f24',
  'placa 18': 'e7f4418ebf61b891785e2cdf',
  'placa 19': '385e47a52c12e1bf848a47c4',
  'placa 19 cu linia „scurt”': 'd2e51c850ebcb7070a652368',
  'rampa cu linia „scurt”': 'ac996391e7470cd9cae386de',
};

const intreaga = (m: Miscare): boolean => m.tip === 'taiere' && m.la.X !== undefined && m.la.Y !== undefined && m.la.Z !== undefined;

test('programul desfăcut al reliefului e cel de dinainte, mișcare cu mișcare (amprentele)', async () => {
  const scrise: Record<string, string> = {};
  for (const c of cazuriCam()) scrise[c.id] = amprenta(desfaMiscari(c.miscari()));
  for (const c of cazuriDoc()) scrise[c.id] = amprenta(desfa(await c.program()).miscari);
  if (SCRIE) { console.log(JSON.stringify(scrise, null, 2)); return; }
  assert.deepEqual(scrise, AMPRENTE);
});

test('fiecare bucată a reliefului e un bloc: tăierile întregi stau în blocuri, afară de legătura directă dintre bucăți; niciun bloc gol', () => {
  let obiecte = 0, miscari = 0;
  for (const c of cazuriCam()) {
    const m = c.miscari();
    const blocuri = m.filter((x) => x.tip === 'taieri');
    assert.ok(blocuri.length > 0, `${c.id}: niciun bloc`);
    assert.ok(blocuri.every((b) => b.tip === 'taieri' && b.avansuri.length > 0 && b.puncte.length === 3 * b.avansuri.length), `${c.id}: un bloc gol sau stricat`);
    // O tăiere întreagă rămasă afară e doar legătura directă la adâncime: are un bloc imediat după ea.
    for (const [i, x] of m.entries()) {
      if (!intreaga(x)) continue;
      assert.equal(m[i + 1]?.tip, 'taieri', `${c.id}: tăierea întreagă ${i} nu e o legătură spre un bloc`);
    }
    assert.ok(m.length < numarMiscari(m), `${c.id}: ${m.length} obiecte pentru ${numarMiscari(m)} mișcări`);
    obiecte += m.length; miscari += numarMiscari(m);
  }
  // Obiectele mișcărilor scad mult: o bucată de N puncte e un singur obiect (pe bucățile scurte ale unei degroșări, mai puțin).
  assert.ok(obiecte * 4 < miscari, `${obiecte} obiecte pentru ${miscari} mișcări`);
});

test('pe plăcile 18 și 19, programul are de peste 20 de ori mai puține obiecte decât mișcări (relieful e aproape tot programul)', async () => {
  for (const c of cazuriDoc().slice(0, 2)) {
    const m = (await c.program()).miscari;
    assert.ok(m.length * 20 < numarMiscari(m), `${c.id}: ${m.length} obiecte pentru ${numarMiscari(m)} mișcări`);
  }
});

test('o tăietură „scurt” de după relief pornește din capătul mai apropiat de ultimul punct al blocului', async () => {
  const { doc, resurse } = await documentScurt();
  const r = programFoii(doc, undefined, 0, false, resurse as never);
  if (!r.ok) assert.fail(r.motiv);
  const m = desfa(r.program).miscari;
  const k = m.findIndex((x) => x.tip === 'eticheta' && x.text.includes('linia'));
  assert.ok(k > 0, 'eticheta liniei');
  // Ultima poziție în plan dinaintea liniei, citită din programul desfăcut.
  let x: number | undefined, y: number | undefined;
  for (let i = k - 1; i >= 0 && (x === undefined || y === undefined); i--) {
    const q = m[i]!;
    if (!('la' in q)) continue;
    x ??= q.la.X; y ??= q.la.Y;
  }
  assert.ok(x !== undefined && y !== undefined);
  // Prima poziție în plan a liniei e capătul mai apropiat de (x, y).
  const start = m.slice(k).find((q) => 'la' in q && q.la.X !== undefined && q.la.Y !== undefined) as { la: { X: number; Y: number } };
  const capete = [[RELIEF19.x - 12, RELIEF19.y + 45], [RELIEF19.x + 84, RELIEF19.y + 45]] as const;
  // Ce s-a tăiat chiar înaintea liniei e finisarea reliefului (altfel proba n-ar vedea blocul).
  const inainte = m.slice(0, k).findLast((q) => q.tip === 'eticheta');
  assert.match(inainte?.tip === 'eticheta' ? inainte.text : '', /finisarea reliefului/);
  const d = capete.map(([cx, cy]) => Math.hypot(cx - x!, cy - y!));
  const asteptat = d[0]! < d[1]! ? capete[0] : capete[1];
  assert.deepEqual([start.la.X, start.la.Y], asteptat, `ultima poziție (${x}, ${y})`);
  // Și postul scrie programul pe fiecare contract.
  for (const [nume, k2] of Object.entries(CONTRACTE)) {
    const montaj = { foaie: { ...FOAIA19 }, origine: 'stanga-jos', z0: 'sus' } as const;
    assert.deepStrictEqual(posteaza(r.program, montaj, k2, { asteptareAx: 2 }), posteaza(desfa(r.program), montaj, k2, { asteptareAx: 2 }), nume);
  }
});

test('pe rampă, „scurt” pornește din capătul mai apropiat de ULTIMUL punct al blocului (primul punct sau alte axe ar da celălalt)', async () => {
  const { doc, resurse } = await documentRampa(CAPETE_RAMPA);
  const r = programFoii(doc, undefined, 0, false, resurse as never);
  if (!r.ok) assert.fail(r.motiv);
  const m = r.program.miscari, k = m.findIndex((x) => x.tip === 'eticheta' && x.text.startsWith('i/l'));
  const ib = m.slice(0, k).findLastIndex((q) => q.tip === 'taieri'), bloc = m[ib];
  assert.ok(bloc?.tip === 'taieri' && m.slice(ib + 1, k).every((q) => q.tip !== 'taiere'), 'ultima tăiere dinaintea liniei e într-un bloc');
  const n = bloc.puncte.length;
  const ultim = [bloc.puncte[n - 3]!, bloc.puncte[n - 2]!] as const, prim = [bloc.puncte[0]!, bloc.puncte[1]!] as const;
  const altele = [bloc.puncte[n - 2]!, bloc.puncte[n - 1]!] as const;
  const capete = CAPETE_RAMPA.map(([x, y]) => [x + 100, y + 20] as const);
  const cel = (p: readonly [number, number]): number => (Math.hypot(capete[0]![0] - p[0], capete[0]![1] - p[1]) < Math.hypot(capete[1]![0] - p[0], capete[1]![1] - p[1]) ? 0 : 1);
  // Cazul are ce proba: primul punct al blocului și axele (Y, Z) aleg celălalt capăt.
  assert.notEqual(cel(prim), cel(ultim), `primul punct (${prim}) și ultimul (${ultim}) aleg același capăt`);
  assert.notEqual(cel(altele), cel(ultim), `axele (Y, Z) (${altele}) aleg același capăt ca ultimul punct`);
  const start = m.slice(k).find((q) => 'la' in q && q.la.X !== undefined && q.la.Y !== undefined) as { la: { X: number; Y: number } };
  assert.deepEqual([start.la.X, start.la.Y], capete[cel(ultim)]);
});

test('programDinDocument dă același program desfăcut ca înainte pentru un document fără relief (corpusul CAM nu are blocuri)', async () => {
  // Fără relief nu apare niciun bloc.
  const { doc } = await documentPlaca19();
  const fara = incarca(JSON.parse(JSON.stringify({ ...doc, piese: doc.piese.map((p) => p.id === 'b' ? { ...p, operatii: p.operatii.slice(2) } : p) })));
  if (!fara.ok) assert.fail(fara.motiv);
  const r = programDinDocument(fara.doc);
  if (!r.ok) assert.fail(r.motiv);
  assert.ok(!r.program.miscari.some((x) => x.tip === 'taieri'));
});

