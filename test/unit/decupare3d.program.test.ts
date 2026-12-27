/**
 * Decuparea 3D prin lucrare (felia 20.2↑a, ADR 0352; documentul v48): un profil pe dinafară pe un model 3D sau pe un relief,
 * pe silueta lui văzută de sus, prin toată placa, cu urechi. Programul exportat (`calculeazaExportul`, în proces, ca workerul
 * CAM) e judecat de oracolul decupării (`test/oracles/decupare3d.ts`, fără importuri din `src/`) pe amprenta de pe hârtie a
 * piesei: freza nu intră în piesă, peretele e strâns, pasul pe material, placa străpunsă doar pe drum, urechile țin piesa.
 * Cazurile: o cutie (dreaptă și rotită cu 30°), o semisferă degroșată și finisată înainte, o calotă de relief (rotită); apoi
 * refuzurile cu motiv (ușa: alt fel decât profilul pe dinafară; lucrarea: degajări, despărțire, două bucăți, felia, resursa
 * lipsă) și ordinea (degroșarea, finisarea, apoi decuparea).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { incarca } from '../../src/model/incarcare.ts';
import { programDinDocument, REGIM_IMPLICIT } from '../../src/cam/job.ts';
import { calculeazaExportul, programFoii } from '../../src/jobs/calculCam.ts';
import { partiCuUrechi } from '../../src/cam/partiUrechi.ts';
import { conturDecupare } from '../../src/cam/decupare3d.ts';
import { cheieCampModel, decupariFoaie, hartiFinisare, modeleFinisare } from '../../src/model/finisare.ts';
import { campConservativ } from '../../src/model3d/camp.ts';
import { amprentaRetea, cutieRetea } from '../../src/model3d/retea.ts';
import { stratDinGrila } from '../../src/relief/strat.ts';
import { textProgram } from '../../src/post/octeti.ts';
import { VERSIUNE_SCHEMA, type Document, type FormaModel } from '../../src/model/document.ts';
import type { ResurseRelief } from '../../src/relief/resurse.ts';
import type { Miscare } from '../../src/ir/ir.ts';
import { asazaO, cutieO, semisferaO } from '../oracles/model3d.ts';
import { AmprentaD, amprentaReliefD, cercInscrisD, judecaDecuparea, type CazDecupareD, type PctD } from '../oracles/decupare3d.ts';

type Liber = Record<string, unknown>;
const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const CELULA = 0.25;
const URECHI = { numar: 4, latime: 8, grosime: 3 };

/** Decuparea: profil pe dinafară pe nodul `m`, freza plată Ø6 (T1), cât placa (18), 6 mm pe trecere, patru urechi de 3 mm. */
const decupare = (v: Liber = {}): Liber => ({
  id: 'c', tip: 'profil', noduri: ['m'], scula: { numar: 1, nume: 'freza plata', diametru: 6 }, latura: 'exterior', sens: 'urcare',
  adancime: 18, pas: 6, urechi: { ...URECHI }, rampa: null, intrari: null, colturi: null, ...v,
});
const finisare = (v: Liber = {}): Liber => ({
  id: 'f', tip: 'finisare', noduri: ['m'], scula: { numar: 2, nume: 'freza bila', diametru: 6, forma: { tip: 'bila' } }, latura: 'pe-linie',
  sens: 'urcare', adancime: 15, pas: 5, pasLateral: 1.5, finisare: { unghi: 0 }, urechi: null, rampa: null, intrari: null, colturi: null, ...v,
});
const degrosare = (v: Liber = {}): Liber => ({
  id: 'd', tip: 'degrosare', noduri: ['m'], scula: { numar: 1, nume: 'freza plata', diametru: 6 }, latura: 'pe-linie',
  sens: 'urcare', adancime: 15, pas: 5, pasLateral: 4, degrosare: { adaos: 0.5, unghi: 0 }, urechi: null, rampa: null, intrari: null, colturi: null, ...v,
});

async function formaModel(T: Float32Array, extra: Liber = {}): Promise<FormaModel> {
  const camp = campConservativ(T, {}, CELULA), c = cutieRetea(T);
  return {
    tip: 'model', retea: await amprentaRetea(T), fisier: 'piesa.stl', triunghiuri: T.length / 9,
    cutie: { min: [...c.min], max: [...c.max] }, asezare: {}, celula: CELULA, marime: [...camp.marime], ...extra,
  } as FormaModel;
}

function document(forma: Liber, operatii: readonly Liber[], o: { readonly rotire?: number; readonly schema?: number } = {}): ReturnType<typeof incarca> {
  return incarca({
    schema: o.schema ?? VERSIUNE_SCHEMA, rev: 0,
    piese: [{
      id: 'p', radacina: { tip: 'grup', id: 'g', matrice: { ...I }, copii: [{ tip: 'element', id: 'm', forma, matrice: { ...I } }] },
      operatii: [...operatii],
    }],
    foi: [{ id: 'f1', stoc: { latime: 200, inaltime: 150, grosime: 18 }, instante: [{ id: 'i', piesa: 'p', x: 40, y: 40, rotire: o.rotire ?? 0 }] }],
  });
}

function doc(forma: Liber, operatii: readonly Liber[], o: { readonly rotire?: number } = {}): Document {
  const r = document(forma, operatii, o);
  if (!r.ok) assert.fail(r.motiv);
  return r.doc;
}

/** Câmpul fiecărui model al foii, ca de pe firul principal (workerul modelului), din rețelele date după amprentă. */
async function resurseModele(d: Document, retele: readonly Float32Array[]): Promise<ResurseRelief> {
  const dupa = new Map<string, Float32Array>();
  for (const T of retele) dupa.set(await amprentaRetea(T), T);
  return Object.fromEntries(modeleFinisare(d, 0).map((f) => {
    const T = dupa.get(f.retea);
    if (!T) assert.fail(`rețeaua ${f.retea} lipsește din probă`);
    const c = campConservativ(T, {}, f.celula);
    return [cheieCampModel(f), { camp: { nx: c.nx, ny: c.ny, v: c.v } }];
  }));
}

/** Din sistemul elementului (rețeaua așezată) în lume: instanța la (40, 40), rotită cu `rotire` grade. */
function inLume(rotire: number): (p: PctD) => PctD {
  const t = (rotire * Math.PI) / 180, co = Math.round(Math.cos(t) * 1e12) / 1e12, si = Math.round(Math.sin(t) * 1e12) / 1e12;
  return (p) => ({ x: co * p.x - si * p.y + 40, y: si * p.x + co * p.y + 40 });
}

function cazul(amprenta: PctD[][], extra: Partial<CazDecupareD> = {}): CazDecupareD {
  const xs = amprenta.flat().map((p) => p.x), ys = amprenta.flat().map((p) => p.y), L = 14;
  return {
    amprenta: new AmprentaD(amprenta), decupare: /decupare 3D/, diametru: 6, pas: 6, grosime: 18,
    urechi: { grosime: URECHI.grosime, numar: URECHI.numar }, marja: 4 * CELULA,
    fereastra: { x0: Math.min(...xs) - L, y0: Math.min(...ys) - L, x1: Math.max(...xs) + L, y1: Math.max(...ys) + L }, pasGrila: 0.25, ...extra,
  };
}

async function exporta(d: Document, rs: ResurseRelief | undefined): Promise<string> {
  const e = await calculeazaExportul(d, { origine: 'stanga-jos', z0: 'sus' }, rs);
  if (!e.ok) assert.fail(e.motiv);
  return textProgram(e.program);
}

function judeca(text: string, caz: CazDecupareD): void {
  const j = judecaDecuparea(text, caz);
  assert.deepEqual(j.incalcari.slice(0, 4), [], JSON.stringify(j.masuri));
  assert.ok(j.masuri.pozitii > 100, `decuparea are ${j.masuri.pozitii} poziții`);
  assert.equal(j.masuri.urechi, URECHI.numar);
  assert.ok(j.masuri.tinuta, 'piesa e ținută de urechi');
  assert.ok(j.masuri.strapunse > 0, 'placa e străpunsă pe drum');
}

const etichete = (miscari: readonly Miscare[]): string[] => miscari.filter((m): m is Extract<Miscare, { tip: 'eticheta' }> => m.tip === 'eticheta').map((m) => m.text);

const CUTIE = Float32Array.from(cutieO(0, 0, 0, 20, 12, 10));

for (const rotire of [0, 30]) {
  test(`o cutie 20 × 12 decupată (rotită cu ${rotire}°): oracolul pe programul exportat, pe amprenta ei`, async () => {
    const f = await formaModel(CUTIE), d = doc(f, [decupare()], { rotire });
    assert.equal(decupariFoaie(d, 0).length, 1);
    assert.deepEqual(modeleFinisare(d, 0).map(cheieCampModel), [cheieCampModel(f)], 'câmpul decupării intră printre resurse');
    const rs = await resurseModele(d, [CUTIE]), L = inLume(rotire);
    const text = await exporta(d, rs);
    judeca(text, cazul([[{ x: 0, y: 0 }, { x: 20, y: 0 }, { x: 20, y: 12 }, { x: 0, y: 12 }].map(L)]));
  });
}

// Piesele cu colțuri concave și fante (recenzia lui 20.2↑a): L, C și U, din cutii lipite. La un colț concav, freza de rază R nu
// ajunge mai aproape de R(√2 − 1) de colț, deci peretele e strâns pe laturi, nu pe colț; în fanta U-ului (8 mm, freza de 6),
// drumul coboară și urcă pe același culoar, deci o ureche pusă acolo ar ține piesa de ea însăși.
const FORME_CONCAVE: Record<string, ReadonlyArray<readonly [number, number, number, number]>> = {
  L: [[0, 0, 20, 6], [0, 0, 6, 20]],
  C: [[0, 0, 22, 5], [0, 0, 5, 22], [0, 17, 22, 22]],
  U: [[0, 0, 24, 5], [0, 0, 8, 22], [16, 0, 24, 22]],
};
for (const [nume, cutii] of Object.entries(FORME_CONCAVE)) {
  for (const rotire of [0, 17]) {
    test(`un ${nume} decupat (rotit cu ${rotire}°): peretele strâns pe laturi, patru urechi care țin, niciuna în fantă`, async () => {
      const T = Float32Array.from(cutii.flatMap(([a, b, c, e]) => cutieO(a, b, 0, c, e, 10)));
      const d = doc(await formaModel(T), [decupare()], { rotire }), rs = await resurseModele(d, [T]), L = inLume(rotire);
      const amprenta = cutii.map(([a, b, c, e]) => [{ x: a, y: b }, { x: c, y: b }, { x: c, y: e }, { x: a, y: e }].map(L));
      judeca(await exporta(d, rs), cazul(amprenta));
    });
  }
}

test('o semisferă Ø30 degroșată și finisată, apoi decupată: decuparea la urmă, cu aceeași freză plată ca degroșarea', async () => {
  const T = Float32Array.from(semisferaO(15, 15, 15, 24, 48)), f = await formaModel(T);
  const d = doc(f, [decupare(), finisare(), degrosare()]), rs = await resurseModele(d, [T]);
  // Urechile decupării se pun unde țin (felia 20.2↑a-3): programul foii, în două treceri, ca la export.
  const r = programFoii(d, REGIM_IMPLICIT, 0, false, rs);
  if (!r.ok) assert.fail(r.motiv);
  const e = etichete(r.program.miscari).map((t) => (/degro[sș]area/.test(t) ? 'D' : /finisarea/.test(t) ? 'F' : /decupare 3D/.test(t) ? 'C' : '?'));
  assert.deepEqual(e, ['D', 'F', 'C'], 'degroșarea, finisarea, apoi decuparea');
  // Centrul semisferei, din rețeaua așezată (colțul de jos al cutiei în (0, 0, 0)).
  const A = asazaO(T).T;
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (let k = 0; k < A.length; k += 3) { x0 = Math.min(x0, A[k]!); x1 = Math.max(x1, A[k]!); y0 = Math.min(y0, A[k + 1]!); y1 = Math.max(y1, A[k + 1]!); }
  const amprenta = cercInscrisD((x0 + x1) / 2 + 40, (y0 + y1) / 2 + 40, (x1 - x0) / 2, 192);
  const text = await exporta(d, rs);
  judeca(text, cazul([amprenta], { alte: [{ re: /degro[sș]area/, freza: { fel: 'plata', R: 3 } }, { re: /finisarea/, freza: { fel: 'bila', R: 3 } }] }));
});

test('o calotă de relief (rotită cu 20°) decupată: silueta din dale, amprenta din modelul exact', async () => {
  const nx = 40, ny = 40, c = 0.5, v = new Float64Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const d2 = ((i + 0.5) * c - 10) ** 2 + ((j + 0.5) * c - 10) ** 2;
    v[j * nx + i] = d2 < 36 ? Math.sqrt(36 - d2) : 0;
  }
  const s = await stratDinGrila(v, nx, ny);
  const forma = { tip: 'relief', nx, ny, celula: c, straturi: [{ id: 's1', mod: 'aduna', vizibil: true, dale: s.amprenta }] };
  const d = doc(forma, [decupare()], { rotire: 20 });
  assert.deepEqual(hartiFinisare(d, 0), [s.amprenta], 'dalele decupării intră printre resurse');
  const rs: ResurseRelief = { [s.amprenta]: { text: s.text, octeti: Object.fromEntries(s.octeti) } };
  const text = await exporta(d, rs);
  judeca(text, cazul(amprentaReliefD(v, nx, ny, c, 40, 40, 20), { marja: 4 * c }));
});

// Un con lin (2 mm pe raza de 20, panta 0,1): lângă margine, relieful e la sutimi peste bază, deci pragul siluetei (peste
// bază, oricât de puțin) contează: o celulă de 0,01 mm e tot piesă (recenzia lui 20.2↑a).
test('un con lin de relief (2 mm pe raza de 20) decupat: silueta cuprinde și marginea abia ridicată', async () => {
  const nx = 92, ny = 92, c = 0.5, v = new Float64Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const r = Math.hypot((i + 0.5) * c - 23, (j + 0.5) * c - 23);
    v[j * nx + i] = r < 20 ? 2 * (1 - r / 20) : 0;
  }
  const s = await stratDinGrila(v, nx, ny);
  const forma = { tip: 'relief', nx, ny, celula: c, straturi: [{ id: 's1', mod: 'aduna', vizibil: true, dale: s.amprenta }] };
  const d = doc(forma, [decupare()]);
  const rs: ResurseRelief = { [s.amprenta]: { text: s.text, octeti: Object.fromEntries(s.octeti) } };
  const text = await exporta(d, rs);
  const j = judecaDecuparea(text, cazul(amprentaReliefD(v, nx, ny, c, 40, 40, 0), { marja: 4 * c }));
  assert.deepEqual(j.incalcari.slice(0, 4), [], JSON.stringify(j.masuri));
  // Cea mai mică celulă ridicată de pe hârtie are sub 0,03 mm: tot piesă, deci freza stă la R de ea.
  const minRidicat = Math.min(...[...v].filter((x) => x > 0));
  assert.ok(minRidicat < 0.03, `${minRidicat}`);
  assert.ok(j.masuri.minDistanta >= 3 - 0.002, `${j.masuri.minDistanta}`);
});

test('sensul decupării: urcare (implicit) merge în sens orar în jurul piesei (cu M3, piesa la dreapta), opoziție invers', async () => {
  const f = await formaModel(CUTIE), arie: Record<string, number> = {};
  for (const sens of ['urcare', 'opozitie'] as const) {
    const d = doc(f, [decupare({ sens, urechi: null })]), text = await exporta(d, await resurseModele(d, [CUTIE]));
    // Aria cu semn a drumului de la ultima trecere (Z −18), din G-code.
    const pts: Array<readonly [number, number]> = [];
    let aici = false, x = 0, y = 0, z = 0;
    for (const l of text.split('\n')) {
      if (/^\(/.test(l)) { aici = /decupare 3D/.test(l); continue; }
      const v = (k: string): number | null => { const m = new RegExp(`${k}(-?[\\d.]+)`).exec(l); return m ? Number(m[1]) : null; };
      x = v('X') ?? x; y = v('Y') ?? y; z = v('Z') ?? z;
      if (aici && /^G[123]\b/.test(l) && z <= -18 + 1e-9) pts.push([x, y]);
    }
    assert.ok(pts.length > 4, `${sens}: ${pts.length} puncte`);
    arie[sens] = pts.reduce((a, [ax, ay], k) => { const [bx, by] = pts[(k + 1) % pts.length]!; return a + ax * by - bx * ay; }, 0) / 2;
  }
  assert.ok(arie['urcare']! < 0, `urcare: aria ${arie['urcare']} (orar)`);
  assert.ok(arie['opozitie']! > 0, `opoziție: aria ${arie['opozitie']} (trigonometric)`);
});

test('ușa v48: pe un model, doar profilul pe dinafară; pe interior, pe linie, buzunar sau găurire, refuzul cu motiv', async () => {
  const f = await formaModel(CUTIE);
  assert.ok(document(f, [decupare()]).ok);
  for (const v of [{ latura: 'interior' }, { latura: 'pe-linie' }, { tip: 'buzunar', latura: 'interior', pasLateral: 2 }]) {
    const r = document(f, [decupare(v)]);
    assert.ok(!r.ok, JSON.stringify(v));
    assert.match(r.motiv, /decuparea 3D|pe dinafară/, r.motiv);
  }
  // Un document v47 nu poate avea decuparea: e o ciocnire, nu o operație veche citită pe tăcute.
  const vechi = document(f, [decupare()], { schema: 47 });
  assert.ok(!vechi.ok);
});

test('lucrarea refuză cu motiv: degajările, despărțirea, două bucăți, felia, resursa lipsă', async () => {
  const f = await formaModel(CUTIE);
  const motiv = async (forma: Liber, op: Liber, retele: readonly Float32Array[] | null): Promise<string> => {
    const d = doc(forma, [op]);
    const r = programDinDocument(d, REGIM_IMPLICIT, 0, false, undefined, retele ? await resurseModele(d, retele) : undefined);
    assert.ok(!r.ok, JSON.stringify(op));
    return r.motiv;
  };
  assert.match(await motiv(f, decupare({ colturi: { tip: 'dog-bone' } }), [CUTIE]), /fără degajări/);
  // Urechile alese pe desen (ADR 0211) cer un contur desenat: silueta nu e unul (recenzia lui 20.2↑a).
  assert.match(await motiv(f, decupare({ urechi: { ...URECHI, mod: 'alese', locuri: {} } }), [CUTIE]), /nu se aleg pe desen/);
  assert.match(await motiv(f, decupare({ despartire: true }), [CUTIE]), /nu e o despărțire/);
  // Ușa le refuză întâi; lucrarea, la fel, pe un document dat direct, ocolind ușa (apărarea a doua).
  const ocolit = structuredClone(doc(f, [decupare()]));
  (ocolit.piese[0]!.operatii[0] as Liber)['latura'] = 'interior';
  const ri = programDinDocument(ocolit, REGIM_IMPLICIT, 0, false, undefined, await resurseModele(ocolit, [CUTIE]));
  assert.ok(!ri.ok && /doar decuparea 3D/.test(ri.motiv), ri.ok ? 'trece' : ri.motiv);
  assert.match(await motiv(f, decupare({ canelura: { capete: 'amandoua', lungimeRampa: 5, forma: 'liniar' } }), [CUTIE]), /canelur/);
  // Freza profilată (recenzia lui 20.2↑a): pe o parte, centrul ei stă la fundul plat al siluetei, iar la față partea ei de sus
  // ar intra în piesă (rotunjirea Ø8 la 3 mm: axa la 1,5 mm de cutie, raza 4 la față). Refuzată, cu motivul decupării.
  const RUND = [[0, 0], [1.5, 0], [2.2, 0.3], [3, 0.9], [3.6, 1.8], [4, 3]];
  const prof = decupare({ scula: { numar: 3, nume: 'rotunjire', diametru: 8, forma: { tip: 'profil', puncte: RUND } }, adancime: 3, pas: 3, urechi: null });
  assert.match(await motiv(f, prof, [CUTIE]), /decuparea 3D.*profilat|profilat.*decuparea 3D/);
  const doua = Float32Array.from([...cutieO(0, 0, 0, 10, 10, 8), ...cutieO(20, 0, 0, 30, 10, 8)]);
  assert.match(await motiv(await formaModel(doua), decupare(), [doua]), /2 bucăți/);
  assert.match(await motiv(await formaModel(CUTIE, { felie: { jos: 0, sus: 5 } }), decupare(), [CUTIE]), /felie/);
  assert.match(await motiv(f, decupare(), null), /\S/);
});

test('proba urechilor de la export vede decuparea: partea e silueta, cu resursele; fără ele, se sare', async () => {
  const f = await formaModel(CUTIE), d = doc(f, [decupare()]), rs = await resurseModele(d, [CUTIE]);
  const parti = partiCuUrechi(d, rs);
  assert.equal(parti.length, 1);
  assert.equal(parti[0]!.operatie, 'p/c');
  // Cutia la (40, 40): mijlocul siluetei (cel mult 3 celule mai mare decât cutia) e mijlocul cutiei.
  assert.ok(Math.abs(parti[0]!.x - 50) < 0.5 && Math.abs(parti[0]!.y - 46) < 0.5, `${parti[0]!.x}, ${parti[0]!.y}`);
  assert.deepEqual(partiCuUrechi(d), []);
  // Fără urechi, nicio parte ținută de urechi: nu se judecă.
  assert.deepEqual(partiCuUrechi(doc(f, [decupare({ urechi: null })]), rs), []);
  // Exportul cu urechile întregi nu spune nicio piesă desprinsă.
  const e = await calculeazaExportul(d, { origine: 'stanga-jos', z0: 'sus' }, rs);
  if (!e.ok) assert.fail(e.motiv);
  assert.deepEqual(e.desprinse, []);
  // Proba vede chiar decuparea (recenzia lui 20.2↑a): o a doua decupare, fără urechi, le taie; piesa cade, iar exportul o
  // spune. Fără resurse n-ar avea ce judeca (partea decupării n-are contur), deci n-ar spune nimic.
  const taiate = doc(f, [decupare(), decupare({ id: 'c2', urechi: null })]);
  const rs2 = await resurseModele(taiate, [CUTIE]);
  const e2 = await calculeazaExportul(taiate, { origine: 'stanga-jos', z0: 'sus' }, rs2);
  if (!e2.ok) assert.fail(e2.motiv);
  assert.equal(e2.desprinse.length, 1, JSON.stringify(e2.desprinse));
  assert.equal(e2.desprinse[0]!.operatie, 'p/c');
});

test('conturul se socotește o dată pe resurse (lucrarea și proba urechilor de la export), după element', async () => {
  const f = await formaModel(CUTIE), d = doc(f, [decupare()]), rs = await resurseModele(d, [CUTIE]);
  const t = decupariFoaie(d, 0)[0]!, e = { nod: t.nod, idLume: t.idLume, forma: t.forma, matrice: t.matrice };
  const a = conturDecupare(e, rs);
  assert.ok(a.ok);
  assert.equal(conturDecupare(e, rs), a, 'același element, aceleași resurse: același contur, nesocotit din nou');
  const mutat = conturDecupare({ ...e, matrice: { ...e.matrice, e: e.matrice.e + 5 } }, rs);
  assert.ok(mutat.ok && mutat !== a && Math.abs(mutat.contur.varfuri[0]!.p.x - a.contur.varfuri[0]!.p.x - 5) < 1e-9, 'mutat: altul');
  // Pe alte resurse (alt export), din nou.
  assert.notEqual(conturDecupare(e, { ...rs }), a);
});

test('fără decupare, nimic nou printre resurse: profilele de azi n-au model sau relief', async () => {
  const d = doc(await formaModel(CUTIE), [finisare()]);
  assert.deepEqual(decupariFoaie(d, 0), []);
});
