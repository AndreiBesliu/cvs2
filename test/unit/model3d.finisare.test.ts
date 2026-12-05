/**
 * Finisarea și degroșarea pe un model 3D (ADR 0350 §4, felia 20.1↑d-1): câmpul conservativ al rețelei (`src/model3d/camp.ts`)
 * intră în CAM-ul reliefului prin `reliefDinModel` (`src/cam/modelCam.ts`), la celula lui, fără diviziune. Programul se judecă
 * de oracol pe rețeaua adevărată (triunghiurile așezate de `asazaO`, în lume): nicio scobitură, podeaua, pasul pe material,
 * rapidele; la degroșare, adaosul în 3D. Treptele și semisfera plăcii 20, cu frezele finisării, rotite, mutate și scalate.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  cotePuncte, degrosareRelief, finisareRelief, float32Sus, loturiCote, planFinisare, pregateste, type FrezaFinisare,
} from '../../src/cam/reliefFinisare.ts';
import { cheieCampModel } from '../../src/model/finisare.ts';
import type { FormaModel } from '../../src/model/document.ts';
import { reliefDinModel } from '../../src/cam/modelCam.ts';
import { campConservativ } from '../../src/model3d/camp.ts';
import { asazaO, semisferaO, trepteO } from '../oracles/model3d.ts';
import { IndexO, judecaDegrosarea, type PasO } from '../oracles/relief3d.ts';
import { concat, judeca, pasi, rot, Z_SIGUR, type M } from './ajutor-relief-finisare.ts';

type Model = { readonly nume: string; readonly T: Float32Array; readonly celula: number };

const TREPTE: Model = { nume: 'treptele', T: Float32Array.from(trepteO(3, 40, 6, 3)), celula: 0.25 };
const SEMISFERA: Model = { nume: 'semisfera', T: Float32Array.from(semisferaO(15, 15, 15, 24, 48)), celula: 0.25 };

/** Rețeaua așezată, în lume: XY prin matricea elementului (o similitudine), Z scalat cu ea și mutat cu `dz`. */
function triunghiuriModelLume(T: Float32Array, m: M, s: number, dz: number): Float64Array {
  const A = asazaO(T).T, out = new Float64Array(A.length);
  for (let k = 0; k < A.length; k += 3) {
    const x = A[k]! * s, y = A[k + 1]! * s;
    out[k] = m.a * x + m.c * y + m.e; out[k + 1] = m.b * x + m.d * y + m.f; out[k + 2] = A[k + 2]! * s + dz;
  }
  return out;
}

/** Fața plăcii (Z = 0) în jurul dreptunghiului modelului, o ramă lată `l`, în lume (marginea „perete”). */
function ramaModel(W: number, H: number, m: M, l: number): Float64Array {
  const out: number[] = [];
  const quad = (x0: number, y0: number, x1: number, y1: number): void => {
    const p = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => [m.a * x! + m.c * y! + m.e, m.b * x! + m.d * y! + m.f, 0]);
    out.push(...p[0]!, ...p[1]!, ...p[2]!, ...p[0]!, ...p[2]!, ...p[3]!);
  };
  quad(-l, -l, W + l, 0); quad(-l, H, W + l, H + l); quad(-l, 0, 0, H); quad(W, 0, W + l, H);
  return Float64Array.from(out);
}

/** Matricea elementului cu scara `s` (o similitudine): rotirea, oglindirea și mutarea, apoi scara. */
const cuScara = (m: M, s: number): M => ({ a: m.a * s, b: m.b * s, c: m.c * s, d: m.d * s, e: m.e, f: m.f });

const FREZE: readonly FrezaFinisare[] = [
  { fel: 'bila', raza: 3 },
  { fel: 'plata', raza: 3 },
  { fel: 'toroidala', raza: 3, colt: 1 },
  { fel: 'v', raza: 3, unghi: 90, varf: 0 },
];

test('finisarea pe treptele și pe semisferă, cu fiecare freză, rotită, oglindită și mutată: nicio scobitură în rețea, pasul pe material', () => {
  for (const md of [TREPTE, SEMISFERA]) {
    const camp = campConservativ(md.T, {}, md.celula), top = camp.marime[2];
    // Bila, pe toate trei așezările; celelalte freze, pe cea rotită și oglindită (destul pentru forma lor, cu timpul în margini).
    for (const [m, freze] of [[rot(0, 10, 20), FREZE.slice(0, 1)], [rot(30, 80, 5), FREZE.slice(0, 1)], [rot(-115, 60, 70, true), FREZE]] as const) {
      for (const freza of freze) {
        const r = reliefDinModel(camp, md.celula, m);
        const tri = concat(triunghiuriModelLume(md.T, m, 1, -top), ramaModel(r.nx * r.celula, r.ny * r.celula, m, freza.raza + 2));
        assert.equal(r.conservativ, true);
        // `judeca` (ajutorul finisării reliefului) face triunghiurile din cotele centrelor; aici ele vin din rețea, deci judecata
        // se face pe triunghiurile date, prin `reliefuri` fără ramă (rama e în `tri`).
        judecaPe(`${md.nume} ${freza.fel} ${JSON.stringify(m)}`, r, freza, tri, top);
      }
    }
  }
});

test('modelul scalat prin matricea elementului: celula și înălțimile, scalate împreună (o similitudine 3D)', () => {
  const camp = campConservativ(TREPTE.T, {}, TREPTE.celula), top = camp.marime[2];
  for (const s of [0.5, 2]) {
    const m0 = rot(20, 15, 15), m = cuScara(m0, s);
    const r = reliefDinModel(camp, TREPTE.celula, m);
    assert.ok(Math.abs(r.celula - TREPTE.celula * s) < 1e-12);
    const tri = concat(triunghiuriModelLume(TREPTE.T, m0, s, -top * s), ramaModel(r.nx * r.celula, r.ny * r.celula, m0, 5));
    judecaPe(`treptele scalate ${s}`, r, { fel: 'bila', raza: 3 }, tri, top * s);
  }
});

test('planul zero scris: cotele, cu fața modelului la −planZero; fără el, vârful la fața plăcii', () => {
  const camp = campConservativ(SEMISFERA.T, {}, SEMISFERA.celula), top = camp.marime[2];
  const sus = reliefDinModel(camp, SEMISFERA.celula, rot(0, 0, 0)), jos = reliefDinModel(camp, SEMISFERA.celula, rot(0, 0, 0), 2);
  let maxSus = -Infinity, maxJos = -Infinity;
  for (let k = 0; k < sus.z.length; k++) { maxSus = Math.max(maxSus, sus.z[k]!); maxJos = Math.max(maxJos, jos.z[k]!); }
  assert.equal(maxSus, 0);
  assert.ok(Math.abs(maxJos - (top - 2)) < 1e-6, `${maxJos}`);
  // Celulele fără rețea (colțurile semisferei) stau la baza modelului.
  assert.equal(sus.z[0], -top);
  assert.equal(jos.z[0], -2);
});

test('degroșarea pe semisferă, cu adaosul: oracolul degroșării (adaosul în 3D, podeaua, pasul pe material, rapidele)', () => {
  const camp = campConservativ(SEMISFERA.T, {}, SEMISFERA.celula), top = camp.marime[2];
  for (const m of [rot(0, 10, 10), rot(40, 50, 0)]) {
    const r = reliefDinModel(camp, SEMISFERA.celula, m), R = 3, a = 0.5, pas = 4, podea = -top;
    const rez = degrosareRelief({
      reliefuri: [r], raza: R, adaos: a, unghi: 0, margine: 'perete', pasLateral: 4, pas, adancime: top, zSigur: Z_SIGUR,
      avans: 1000, avansPlonjare: 300,
    });
    if (!rez.ok) assert.fail(rez.motiv);
    const tri = concat(triunghiuriModelLume(SEMISFERA.T, m, 1, -top), ramaModel(r.nx * r.celula, r.ny * r.celula, m, R + a + 2));
    const p: PasO[] = pasi(rez.miscari, 0, 0);
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const q of p) { x0 = Math.min(x0, q.x); y0 = Math.min(y0, q.y); x1 = Math.max(x1, q.x); y1 = Math.max(y1, q.y); }
    const probleme = judecaDegrosarea(new IndexO(tri, 2), R, a, p, {
      podea, pas, zona: { x0: x0 - R - 1, y0: y0 - R - 1, x1: x1 + R + 1, y1: y1 + R + 1 }, pasGrila: 0.25, tol: 1e-6,
    });
    assert.deepEqual(probleme.slice(0, 3), [], `degroșarea ${JSON.stringify(m)}: ${probleme.length} probleme`);
  }
});

test('câmpul dat intră neschimbat: pe celula lui, fără diviziune, fiecare cotă rotunjită în sus la Float32', () => {
  const camp = campConservativ(SEMISFERA.T, {}, SEMISFERA.celula);
  const r = reliefDinModel(camp, SEMISFERA.celula, rot(30, 5, 5), 1.3);
  const p = pregateste(r), v = p.P.niv[0]!.v;
  assert.equal(p.h, r.celula);
  assert.equal(v.length, r.nx * r.ny);
  for (let k = 0; k < v.length; k++) assert.equal(v[k], float32Sus(r.z[k]!), `celula ${k}`);
});

test('cotele din loturile bazinului (1, 3, 7), trecute prin granița firelor = finisarea pe model de azi, octet cu octet', () => {
  const camp = campConservativ(SEMISFERA.T, {}, SEMISFERA.celula);
  const o = {
    reliefuri: [reliefDinModel(camp, SEMISFERA.celula, rot(25, 4, 7))], unghi: 30, nealiniat: false, margine: 'perete' as const,
    pas: 4, adancime: 16, zSigur: Z_SIGUR, avans: 1000, avansPlonjare: 300, pasLateral: 1.5, freza: { fel: 'bila', raza: 3 } as const,
  };
  const azi = JSON.stringify(finisareRelief(o)), pl = planFinisare(o);
  assert.ok(pl.ok, pl.ok ? '' : pl.motiv);
  for (const k of [1, 3, 7]) {
    const cote: Float64Array[] = loturiCote(pl.plan, k).flatMap((c) => cotePuncte(structuredClone(c)));
    assert.equal(JSON.stringify(finisareRelief({ ...o, cote })), azi, `${k} loturi`);
  }
});

test('cheia câmpului: aceeași rețea, așezare și celulă dau aceeași cheie; altă așezare sau altă celulă, alta', () => {
  const f: FormaModel = {
    tip: 'model', retea: 'ab'.repeat(32), fisier: 'a.stl', triunghiuri: 4, cutie: { min: [0, 0, 0], max: [1, 1, 1] },
    asezare: { scara: [1, 1, 1] }, celula: 0.1, marime: [1, 1, 1],
  };
  assert.equal(cheieCampModel(f), cheieCampModel({ ...f, fisier: 'b.stl' }));
  assert.notEqual(cheieCampModel(f), cheieCampModel({ ...f, asezare: { scara: [2, 2, 2] } }));
  assert.notEqual(cheieCampModel(f), cheieCampModel({ ...f, celula: 0.2 }));
  assert.ok(cheieCampModel(f).startsWith('model:'));
});

/** Finisarea pe relieful modelului `r`, judecată pe triunghiurile `tri` (rețeaua în lume, cu rama). */
function judecaPe(nume: string, r: ReturnType<typeof reliefDinModel>, freza: FrezaFinisare, tri: Float64Array, adancime: number): void {
  judeca({ nume, reliefuri: [r], freza, pasLateral: 1.5, pas: 4, adancime, triunghiuri: tri });
}
