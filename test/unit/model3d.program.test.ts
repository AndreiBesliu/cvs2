/**
 * Finisarea și degroșarea unui model 3D prin lucrare (felia 20.1↑d-1, ADR 0350 §4): un document v40 cu modelul (semisfera plăcii
 * 20) și câmpul lui trimis ca de pe firul principal (`cheieCampModel`); programul (`programDinDocument`, și prin `programFoii`
 * al workerului CAM) e judecat de oracol pe triunghiurile rețelei, în lume. Și: câmpul lipsă, ordinea (degroșarea, finisarea,
 * tăieturile), instanța rotită, planul zero.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { incarca } from '../../src/model/incarcare.ts';
import { programDinDocument, REGIM_IMPLICIT } from '../../src/cam/job.ts';
import { programFoii } from '../../src/jobs/calculCam.ts';
import { cheieCampModel, modeleFinisare } from '../../src/model/finisare.ts';
import { campConservativ } from '../../src/model3d/camp.ts';
import { amprentaRetea, cutieRetea } from '../../src/model3d/retea.ts';
import type { ResurseRelief } from '../../src/relief/resurse.ts';
import type { Document, FormaModel } from '../../src/model/document.ts';
import type { Miscare, Program } from '../../src/ir/ir.ts';
import { asazaO, semisferaO } from '../oracles/model3d.ts';
import { IndexO, judecaTraseul, materialO, type FrezaO, type PasO } from '../oracles/relief3d.ts';
import { desfaMiscari } from '../../src/ir/blocuri.ts';

type Liber = Record<string, unknown>;
const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const T = Float32Array.from(semisferaO(15, 15, 15, 24, 48));
const CELULA = 0.25;

const op = (v: Liber): Liber => ({
  id: 'o', tip: 'profil', noduri: ['e'], scula: { numar: 1, nume: 'freza plata', diametru: 6 }, latura: 'exterior', sens: 'urcare',
  adancime: 6, pas: 3, urechi: null, rampa: null, intrari: null, colturi: null, ...v,
});
const finisare = (v: Liber = {}): Liber => op({
  id: 'f', tip: 'finisare', noduri: ['m'], scula: { numar: 2, nume: 'freza bila', diametru: 6, forma: { tip: 'bila' } }, latura: 'pe-linie',
  adancime: 16, pas: 5, pasLateral: 1.5, finisare: { unghi: 0 }, ...v,
});
const degrosare = (v: Liber = {}): Liber => op({
  id: 'd', tip: 'degrosare', noduri: ['m'], scula: { numar: 1, nume: 'freza plata', diametru: 6 }, latura: 'pe-linie',
  adancime: 16, pas: 5, pasLateral: 4, degrosare: { adaos: 0.5, unghi: 0 }, ...v,
});

async function forma(): Promise<FormaModel> {
  const camp = campConservativ(T, {}, CELULA), c = cutieRetea(T);
  return {
    tip: 'model', retea: await amprentaRetea(T), fisier: 'semisfera.stl', triunghiuri: T.length / 9,
    cutie: { min: [...c.min], max: [...c.max] }, asezare: {}, celula: CELULA, marime: [...camp.marime],
  };
}

function doc(f: FormaModel, operatii: readonly Liber[], o: { readonly rotire?: number; readonly x?: number } = {}): Document {
  const d = {
    schema: 42, rev: 0,
    piese: [{
      id: 'p',
      radacina: {
        tip: 'grup', id: 'g', matrice: { ...I },
        copii: [
          { tip: 'element', id: 'e', forma: { tip: 'dreptunghi', latime: 40, inaltime: 40, razaColt: 0 }, matrice: { ...I, e: -5, f: -5 } },
          { tip: 'element', id: 'm', forma: f, matrice: { ...I } },
        ],
      },
      operatii: [...operatii],
    }],
    foi: [{ id: 'f1', stoc: { latime: 200, inaltime: 150, grosime: 18 }, instante: [{ id: 'i', piesa: 'p', x: o.x ?? 40, y: 40, rotire: o.rotire ?? 0 }] }],
  };
  const r = incarca(d);
  if (!r.ok) assert.fail(r.motiv);
  return r.doc;
}

/** Resursele CAM-ului: câmpul fiecărui model al foii, ca de pe firul principal (workerul modelului). */
function resurse(d: Document): ResurseRelief {
  return Object.fromEntries(modeleFinisare(d, 0).map((f) => {
    const c = campConservativ(T, {}, f.celula);
    return [cheieCampModel(f), { camp: { nx: c.nx, ny: c.ny, v: c.v } }];
  }));
}

/** Pozițiile vârfului operației cu eticheta care se potrivește cu `re`, din mișcările programului. */
function pasiOperatiei(p: Program, re: RegExp): PasO[] {
  let x = 0, y = 0, z = p.zSigur, aici = false;
  const out: PasO[] = [];
  for (const m of desfaMiscari(p.miscari)) {
    if (m.tip === 'eticheta') { aici = re.test(m.text); continue; }
    if (m.tip !== 'rapida' && m.tip !== 'taiere') continue;
    x = m.la.X ?? x; y = m.la.Y ?? y; z = m.la.Z ?? z;
    if (aici) out.push({ x, y, z, rapida: m.tip === 'rapida' });
  }
  return out;
}

/** Rețeaua în lume (instanța rotită cu `rotire` grade la (x, 40)), cu Z mutat cu `dz`, plus fața plăcii în jurul modelului. */
function triunghiuriLume(rotire: number, x0: number, dz: number, L: number): IndexO {
  const A = asazaO(T).T, t = (rotire * Math.PI) / 180, co = Math.round(Math.cos(t) * 1e12) / 1e12, si = Math.round(Math.sin(t) * 1e12) / 1e12;
  const lume = (x: number, y: number): [number, number] => [co * x - si * y + x0, si * x + co * y + 40];
  const out: number[] = [];
  for (let k = 0; k < A.length; k += 3) out.push(...lume(A[k]!, A[k + 1]!), A[k + 2]! + dz);
  const W = 30, quad = (a: number, b: number, c: number, e: number): void => {
    const q = [[a, b], [c, b], [c, e], [a, e]].map(([x, y]) => [...lume(x!, y!), 0]);
    out.push(...q[0]!, ...q[1]!, ...q[2]!, ...q[0]!, ...q[2]!, ...q[3]!);
  };
  quad(-L, -L, W + L, 0); quad(-L, W, W + L, W + L); quad(-L, 0, 0, W); quad(W, 0, W + L, W);
  return new IndexO(Float64Array.from(out), 2);
}

function judeca(p: Program, re: RegExp, ix: IndexO, f: FrezaO, pas: number, podea: number): void {
  const pasi = pasiOperatiei(p, re);
  assert.ok(pasi.length > 100, `operația are ${pasi.length} poziții`);
  const pr = judecaTraseul(ix, f, pasi, { podea, tol: 1e-6, sub: 16 });
  assert.deepEqual(pr.slice(0, 3), [], `scobituri: ${pr.length}`);
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const q of pasi) { x0 = Math.min(x0, q.x); y0 = Math.min(y0, q.y); x1 = Math.max(x1, q.x); y1 = Math.max(y1, q.y); }
  const mat = materialO(pasi, f, { x0: x0 - f.R - 1, y0: y0 - f.R - 1, x1: x1 + f.R + 1, y1: y1 + f.R + 1 }, 0.25, 0, 0.05);
  assert.ok(mat.taiere <= pas + 0.03, `o mutare intră ${mat.taiere} mm (pasul ${pas})`);
  assert.equal(mat.rapida, 0);
}

test('semisfera finisată cu bila Ø6: întâi finisarea, apoi profilul; oracolul pe rețea; la fel prin programul foii', async () => {
  const f = await forma(), d = doc(f, [op({}), finisare()]), rs = resurse(d);
  assert.deepEqual(Object.keys(rs), [cheieCampModel(f)]);
  const r = programDinDocument(d, REGIM_IMPLICIT, 0, false, undefined, rs);
  if (!r.ok) assert.fail(r.motiv);
  const etichete = r.program.miscari.filter((m): m is Extract<Miscare, { tip: 'eticheta' }> => m.tip === 'eticheta').map((m) => m.text);
  assert.match(etichete[0]!, /finisarea/);
  assert.deepEqual(r.program.scula.forma, { tip: 'bila' });
  judeca(r.program, /finisarea/, triunghiuriLume(0, 40, -15, 5), { fel: 'bila', R: 3 }, 5, -16);
  const pf = programFoii(d, REGIM_IMPLICIT, 0, false, rs);
  assert.ok(pf.ok);
  assert.deepEqual(pf.program.miscari, r.program.miscari);
});

test('degroșarea înaintea finisării, cu instanța rotită cu 90°; planul zero scris pe amândouă', async () => {
  const f = await forma();
  const d = doc(f, [finisare({ finisare: { unghi: 90, planZero: 14 } }), degrosare({ degrosare: { adaos: 0.5, unghi: 0, planZero: 14 } })], { rotire: 90, x: 90 });
  const r = programDinDocument(d, REGIM_IMPLICIT, 0, false, undefined, resurse(d));
  if (!r.ok) assert.fail(r.motiv);
  const etichete = r.program.miscari.filter((m): m is Extract<Miscare, { tip: 'eticheta' }> => m.tip === 'eticheta').map((m) => m.text);
  const id = (re: RegExp): number => etichete.findIndex((t) => re.test(t));
  assert.ok(id(/degroșarea/) >= 0 && id(/degroșarea/) < id(/finisarea/), etichete.join(' | '));
  // Baza modelului la −14: vârful (15 mm) iese 1 mm deasupra feței, spus.
  assert.ok(r.avertismente.some((a) => /deasupra feței/.test(a)), r.avertismente.join(' | '));
  judeca(r.program, /finisarea/, triunghiuriLume(90, 90, -14, 5), { fel: 'bila', R: 3 }, 5, -16);
});

test('câmpul lipsă: refuzul spune rețeaua, cu numele fișierului; fără model, nimic nu se cere', async () => {
  const f = await forma(), d = doc(f, [finisare()]);
  const r = programDinDocument(d, REGIM_IMPLICIT, 0, false, undefined, {});
  assert.ok(!r.ok && /rețeaua modelului „semisfera\.stl” nu e în acest browser/.test(r.motiv), r.ok ? 'primit' : r.motiv);
  assert.deepEqual(modeleFinisare(doc(f, [op({})]), 0), []);
});

test('rolurile din Tăierea pe o piesă doar cu un model: finisarea și „Relief 3D”; operațiile lor trec de ușă și sunt recunoscute', async () => {
  const { roluriOferite, operatiiPentruRol, rolPiesei } = await import('../../src/model/rol.ts');
  const f = await forma();
  const gol: Document = { ...doc(f, []), piese: doc(f, []).piese.map((p) => ({ ...p, radacina: { ...p.radacina, copii: (p.radacina as { copii: unknown[] }).copii.slice(1) } as typeof p.radacina })) };
  const p = gol.piese[0]!;
  assert.deepEqual(roluriOferite(p), ['finisare', 'relief3d']);
  for (const rol of ['finisare', 'relief3d'] as const) {
    const ops = operatiiPentruRol(gol, p, rol);
    assert.ok(ops);
    assert.deepEqual(ops.map((o) => [o.tip, o.noduri]), rol === 'finisare' ? [['finisare', ['m']]] : [['degrosare', ['m']], ['finisare', ['m']]]);
    const d = { ...gol, piese: [{ ...p, operatii: ops }] };
    const r = incarca(structuredClone(d));
    assert.ok(r.ok, r.ok ? '' : r.motiv);
    assert.equal(rolPiesei(d.piese[0]!), rol);
  }
  // Cu un contur alături, rolurile contururilor (ca la relief): modelul nu intră în profil.
  const amestec = doc(f, []).piese[0]!;
  assert.ok(!roluriOferite(amestec).includes('finisare'));
  assert.ok(roluriOferite(amestec).includes('exterior'));
});

test('pe o piesă doar cu modele, rolul „Relief 3D” se numește „Model 3D” (ADR 0350 §4); pe un relief, nu', async () => {
  const { doarModele } = await import('../../src/model/rol.ts');
  const { readFileSync } = await import('node:fs');
  const r = incarca(JSON.parse(readFileSync('test/fixtures/documente/asteptat/v40-proiect.json', 'utf8')));
  if (!r.ok) assert.fail(r.motiv);
  const piesa = (id: string) => r.doc.piese.find((p) => p.id === id)!;
  assert.equal(doarModele(piesa('vaza')), true);
  assert.equal(doarModele(piesa('medalion')), false);
  assert.ok(r.doc.piese.filter((p) => p.id !== 'vaza').every((p) => !doarModele(p)));
});

test('vaza din corpusul de aur (v40) e o mostră care se taie: fără rețea, lucrarea refuză doar pentru rețeaua lipsă, nu pentru adâncime', async () => {
  const { readFileSync } = await import('node:fs');
  const r = incarca(JSON.parse(readFileSync('test/fixtures/documente/asteptat/v40-proiect.json', 'utf8')));
  if (!r.ok) assert.fail(r.motiv);
  // Doar vaza, pe foaia ei: celelalte piese (reliefurile, fără dalele lor în Node) s-ar refuza înaintea ei.
  const foaie = r.doc.foi.find((f) => f.instante.some((i) => i.piesa === 'vaza'));
  assert.ok(foaie);
  const doar: Document = {
    ...r.doc, piese: r.doc.piese.filter((x) => x.id === 'vaza'),
    foi: [{ ...foaie, instante: foaie.instante.filter((i) => i.piesa === 'vaza') }],
  };
  const p = programDinDocument(doar, REGIM_IMPLICIT, 0, false, undefined, {});
  assert.ok(!p.ok, 'fără rețea nu iese program');
  assert.match(p.motiv, /rețeaua modelului „[^”]+” nu e în acest browser/);
});
