/**
 * Relieful din text (ADR 0325 §3, răspunsul 4a, felia 19.1↑e). Pe hârtie: un text e un strat din formă cu contururile literelor
 * (cele care se taie), cu profilul implicit Rotunjit, raza ρ cât jumătate din grosimea cea mai mare a literei, adică D, cea mai
 * mare distanță la contur din regiune (aceeași cu a cupolei). Cu ρ = D, rotunjitul pe toată regiunea e chiar cupola:
 * (H / D) · √(D² − (D − d)²) = H · √(1 − (1 − d / D)²). Raza folosită se întoarce și intră în rețetă ca număr, deci refacerea
 * dă aceeași hartă. Un text cu o singură linie (font de gravură: trăsături deschise) n-are regiune: se refuză.
 *
 * Textul e unul adevărat, „IL” în Roboto, pus cu piesa unui text pe o foaie, rotit; relieful, oglindit și rotit. Oracolul
 * (`test/oracles/relief.ts`, fără importuri din `src/`) duce centrul fiecărei celule pe foaie și măsoară distanța la literele
 * de pe foaie (par-impar). Apoi stratul tăiat: finisarea judecată de oracolul 3D (fără scobituri, podeaua, pasul).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { reliefInBazin } from '../../src/jobs/bazinRelief.ts';
import type { ParametriForma, RaspunsRelief } from '../../src/jobs/calculRelief.ts';
import type { Contur } from '../../src/geom/conturBaza.ts';
import type { Matrice } from '../../src/geom/matrice.ts';
import { contururiPeGrila } from '../../src/relief/formaPeGrila.ts';
import { motivForma, stratDinForma } from '../../src/relief/forme.ts';
import { hartaDinText } from '../../src/relief/harta.ts';
import { cuParametri, formaDinReteta, retetaForma } from '../../src/relief/reteta.ts';
import { daleDinHarta, grilaDinDale } from '../../src/relief/strat.ts';
import { incarca } from '../../src/model/incarcare.ts';
import { conturElement, esteContur } from '../../src/model/forme.ts';
import { elementeFoaie } from '../../src/model/lume.ts';
import { VERSIUNE_SCHEMA, type Document, type Piesa } from '../../src/model/document.ts';
import { reliefPentruText, tintaStratForma } from '../../src/model/stratForma.ts';
import { programDinDocument, REGIM_IMPLICIT } from '../../src/cam/job.ts';
import { aseazaText, type ParametriText } from '../../src/text/asezare.ts';
import { citesteFont } from '../../src/text/font.ts';
import { piesaText } from '../../src/text/piesaText.ts';
import { distantaPoligoaneO, inaltimeFormaO, puncteArcO, puncteCubicaO, type PoligonO } from '../oracles/relief.ts';
import { IndexO, judecaTraseul, materialO } from '../oracles/relief3d.ts';
import { concat, pasi, rama, triunghiuriLume } from './ajutor-relief-finisare.ts';

const fontDin = (fis: string) => {
  const r = citesteFont(new Uint8Array(readFileSync(new URL(`../../public/fonturi/${fis}`, import.meta.url))));
  if (!r.ok) throw new Error(r.cod);
  return r.font;
};
const ROBOTO = fontDin('roboto.ttf');
// Relief SingleLine cu bucle (ADR 0140, convenția „buclă”): un „O” e o buclă închisă, deci ar face o regiune fără regula liniei.
const r0 = citesteFont(new Uint8Array(readFileSync(new URL('../fixtures/text/relief-bucle.ttf', import.meta.url))));
if (!r0.ok) throw new Error(r0.cod);
const LINIE = r0.font;
const PARAM: ParametriText = { continut: 'IL', inaltime: 10, spatiere: 0, interlinie: 1, aliniere: 'stanga' };

function textPiesa(id: string, font: typeof ROBOTO, p: ParametriText, idFont: string): Piesa {
  const r = piesaText(aseazaText(font, p), { ...p, font: idFont }, id);
  if (!r.ok) assert.fail(r.motiv);
  return r.piesa;
}

const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const NX = 96, NY = 96, C = 0.25;

/**
 * Foaia: relieful (oglindit în piesă, instanța rotită cu 20°), cu stratul dat și, la cerere, finisarea cu bila Ø4; plus
 * piesele date (texte), puse în locurile date.
 */
function docCu(dale: string, piese: ReadonlyArray<{ readonly piesa: Piesa; readonly x: number; readonly y: number; readonly rotire: number }>, finisare = false): Document {
  const d = {
    schema: VERSIUNE_SCHEMA, rev: 0,
    piese: [
      {
        id: 'p',
        radacina: { tip: 'grup', id: 'g', matrice: I, copii: [
          { tip: 'element', id: 'r', forma: { tip: 'relief', nx: NX, ny: NY, celula: C, straturi: [{ id: 's1', mod: 'aduna', vizibil: true, dale }] },
            matrice: { a: -1, b: 0, c: 0, d: 1, e: NX * C, f: 0 } },
        ] },
        operatii: finisare ? [{
          id: 'f', tip: 'finisare', noduri: ['r'], scula: { numar: 2, nume: 'freza bila', diametru: 4, forma: { tip: 'bila' } }, latura: 'pe-linie',
          sens: 'urcare', adancime: 10, pas: 2, pasLateral: 1, finisare: { unghi: 0 }, urechi: null, rampa: null, intrari: null, colturi: null,
        }] : [],
      },
      ...piese.map((x) => x.piesa),
    ],
    foi: [{ id: 'f1', stoc: { latime: 200, inaltime: 150, grosime: 18 }, instante: [
      { id: 'i', piesa: 'p', x: 60, y: 40, rotire: 20 },
      ...piese.map((x, k) => ({ id: `t${k + 1}`, piesa: x.piesa.id, x: x.x, y: x.y, rotire: x.rotire })),
    ] }],
  };
  const r = incarca(d);
  if (!r.ok) assert.fail(r.motiv);
  return r.doc;
}

const aplica = (m: Matrice, x: number, y: number): [number, number] => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f];

/** Matricea reliefului pe foaie și contururile textului `t1` pe foaie, din lume (ca aplicația). */
function lume(d: Document): { readonly m: Matrice; readonly contururi: Contur[] } {
  const el = elementeFoaie(d, 0);
  const r = el.find((e) => e.nod === 'r');
  if (!r) assert.fail('relieful lipsește');
  return { m: r.matrice, contururi: el.filter((e) => e.instanta === 't1').filter(esteContur).map(conturElement) };
}

/** Poligonul unui contur pe foaie, pentru oracol: liniile exact, arcele și cubicele dese (eroarea sub 1e-4 mm). */
function poligon(c: Contur): PoligonO {
  const v = c.varfuri, out: [number, number][] = [];
  for (let k = 0; k < v.length; k++) {
    const a = v[k]!, b = v[(k + 1) % v.length]!, s = b.s;
    if (s.tip === 'L') out.push([a.p.x, a.p.y]);
    else if (s.tip === 'A') out.push(...puncteArcO(a.p.x, a.p.y, b.p.x, b.p.y, s.bulge, 256));
    else out.push(...puncteCubicaO([a.p.x, a.p.y], [s.c1.x, s.c1.y], [s.c2.x, s.c2.y], [b.p.x, b.p.y], 256));
  }
  return out;
}

/** Valorile stratului întors de worker, din dalele lui (gol = NaN). */
function valori(r: RaspunsRelief): Float32Array {
  if (!r.ok || r.tip !== 'din-imagine') assert.fail(`stratul n-a ieșit: ${JSON.stringify(r)}`);
  const h = hartaDinText(r.harta);
  if (!h) assert.fail('harta stratului nu se citește');
  const d = daleDinHarta(h, (a) => r.octeti[a]);
  if (!d.ok) assert.fail(`dale lipsă: ${d.lipsa.join(',')}`);
  return grilaDinDale(h.nx, h.ny, d.dale);
}

// Textul rotit cu 35°, cu ancora în punctul (4, 3) al piesei reliefului (rotită cu 20°): literele stau toate pe grilă.
const TEXT = [{ piesa: textPiesa('pt', ROBOTO, PARAM, 'roboto'), x: 62.73, y: 44.19, rotire: 35 }];

test('pur: cu raza din grosime, rotunjitul ia ρ = D (bit cu bit ca raza scrisă D), adică cupola; celelalte profiluri, neatinse', () => {
  // Un „T”: bara de 8 × 2 mm și piciorul de 1 mm, deci D ≈ 1 (bara), iar piciorul urcă mai puțin.
  const T: Contur = { inchis: true, varfuri: [[0, 8], [8, 8], [8, 6], [4.5, 6], [4.5, 0], [3.5, 0], [3.5, 6], [0, 6]].map(([x, y]) => ({ p: { x: x!, y: y! }, s: { tip: 'L' as const } })) };
  const g = { nx: 40, ny: 40, celula: 0.25 };
  const cu = stratDinForma(g, [T], { profil: { fel: 'rotunjit', raza: Number.NaN, inaltime: 3 }, start: 0, scara: 1 }, true);
  assert.ok(cu.ok, JSON.stringify(cu));
  // D: pe bară, lângă picior (unde marginea de jos lipsește), puțin peste 1; la centrele celulelor, între 0,9 și 1,07.
  assert.ok(cu.dMax > 0.9 && cu.dMax < 1.07, `D = ${cu.dMax}`);
  const scris = stratDinForma(g, [T], { profil: { fel: 'rotunjit', raza: cu.dMax, inaltime: 3 }, start: 0, scara: 1 });
  assert.ok(scris.ok);
  assert.deepEqual([...cu.valori].map(String), [...scris.valori].map(String), 'ρ = D, bit cu bit');
  const cupola = stratDinForma(g, [T], { profil: { fel: 'cupola', inaltime: 3 }, start: 0, scara: 1 });
  assert.ok(cupola.ok);
  let max = 0, picior = 0;
  for (let k = 0; k < cu.valori.length; k++) {
    const a: number = cu.valori[k]!, b: number = cupola.valori[k]!;
    assert.equal(a === a, b === b, `golul diferă în ${k}`);
    if (a !== a) continue;
    assert.ok(Math.abs(a - b) <= 1e-5, `celula ${k}: rotunjit ${a}, cupola ${b}`);
    if (a > max) max = a;
    // Piciorul (centrele sub y = 5): cel mult d = 0,375, la 3,875 și 4,125, față de pereții lui de la 3,5 și 4,5.
    if (Math.floor(k / g.nx) * g.celula < 5) picior = Math.max(picior, a);
  }
  assert.ok(Math.abs(max - 3) < 1e-3, `vârful barei: ${max}`);
  const D = cu.dMax, asteptat = (3 / D) * Math.sqrt(D * D - (D - 0.375) * (D - 0.375));
  assert.ok(Math.abs(picior - asteptat) <= 1e-5, `vârful piciorului: ${picior}, pe hârtie ${asteptat}`);
  // Pe celelalte profiluri, raza din grosime nu schimbă nimic.
  for (const p of [{ fel: 'plan', inaltime: 2 }, { fel: 'unghi', unghi: 30 }, { fel: 'cupola', inaltime: 2 }] as const) {
    const a = stratDinForma(g, [T], { profil: p, start: 0.5, scara: 1 }, true), b = stratDinForma(g, [T], { profil: p, start: 0.5, scara: 1 });
    assert.ok(a.ok && b.ok);
    assert.deepEqual([...a.valori].map(String), [...b.valori].map(String), p.fel);
  }
  // Raza scrisă nu contează când vine din grosime; fără ea, o rază greșită se refuză.
  assert.equal(motivForma({ profil: { fel: 'rotunjit', raza: 0, inaltime: 2 }, start: 0, scara: 1 }, true), null);
  assert.match(motivForma({ profil: { fel: 'rotunjit', raza: 0, inaltime: 2 }, start: 0, scara: 1 }) ?? '', /raza/);
});

test('„IL” în Roboto, rotit, pe relieful oglindit și rotit: ρ = D al oracolului; fiecare celulă pe hârtie; rețeta dă aceeași hartă', async () => {
  const d = docCu('0'.repeat(64), TEXT), { m, contururi } = lume(d);
  assert.ok(contururi.length >= 2 && contururi.every((c) => c.inchis), `literele: ${contururi.length}`);
  const g = contururiPeGrila(contururi, m);
  if (!g.ok) assert.fail(g.motiv);
  const parametri: ParametriForma = { profil: { fel: 'rotunjit', raza: 1, inaltime: 2 }, start: 0.25, scara: 1 };
  const r = await reliefInBazin({ tip: 'din-forma', nx: NX, ny: NY, celula: C, celulaFoaie: C * g.scara, contururi: g.contururi, parametri, razaDinGrosime: true });
  if (!r.ok || r.tip !== 'din-imagine') assert.fail(JSON.stringify(r));
  const raza = r.raza;
  if (raza === undefined) assert.fail('raza folosită lipsește din răspuns');
  // Oracolul: distanța la literele de pe foaie, din centrul fiecărei celule dus pe foaie.
  const poli = contururi.map(poligon), dist = new Float64Array(NX * NY);
  let D = 0;
  for (let j = 0; j < NY; j++) {
    for (let i = 0; i < NX; i++) {
      const [x, y] = aplica(m, (i + 0.5) * C, (j + 0.5) * C), v = distantaPoligoaneO(x, y, poli);
      dist[j * NX + i] = v;
      if (v === v && v > D) D = v;
    }
  }
  // Grosimea cea mai mare a literei: piciorul lui I sau al lui L în Roboto, la majuscula de 10 mm (între 1 și 2 mm).
  assert.ok(D > 0.5 && D < 1, `D al oracolului: ${D}`);
  assert.ok(Math.abs(raza - D) < 1e-3, `ρ = ${raza}, D al oracolului = ${D}`);
  const v = valori(r);
  let celule = 0, max = 0;
  for (let k = 0; k < NX * NY; k++) {
    const dO = dist[k]!, z = v[k]!;
    if (dO !== dO) { assert.ok(z !== z, `celula ${k} e în afara literelor, dar are ${z}`); continue; }
    celule++;
    const e = inaltimeFormaO({ fel: 'rotunjit', raza: D, inaltime: 2 }, 0.25, 1, undefined, dO, D);
    assert.ok(Math.abs(z - e) <= 2.5 / 65535 + 1e-4, `celula ${k}: ${z}, pe hârtie ${e} (d = ${dO})`);
    if (z > max) max = z;
  }
  assert.ok(celule > 300, `celulele literelor: ${celule}`);
  assert.ok(Math.abs(max - 2.25) < 1e-3, `vârful: ${max}`);
  // Rețeta, cu raza întoarsă ca număr: refăcută, dă aceeași hartă.
  const prov = retetaForma(g.contururi, C * g.scara, parametri);
  const reteta = cuParametri(prov, { ...parametri, profil: { fel: 'rotunjit', raza, inaltime: 2 } });
  const r2 = await reliefInBazin({ tip: 'din-forma', nx: NX, ny: NY, celula: C, ...formaDinReteta(reteta) });
  assert.ok(r2.ok && r2.tip === 'din-imagine' && r2.amprenta === r.amprenta, 'refăcut din rețetă: altă hartă');
  assert.equal(r2.ok && r2.tip === 'din-imagine' ? r2.raza : null, undefined, 'fără raza din grosime, răspunsul n-o spune');
});

test('„IL” tăiat: stratul în document, programul finisării judecat de oracolul 3D (fără scobituri, podeaua, pasul)', async () => {
  const { m, contururi } = lume(docCu('0'.repeat(64), TEXT));
  const g = contururiPeGrila(contururi, m);
  if (!g.ok) assert.fail(g.motiv);
  const r = await reliefInBazin({
    tip: 'din-forma', nx: NX, ny: NY, celula: C, celulaFoaie: C * g.scara, contururi: g.contururi,
    parametri: { profil: { fel: 'rotunjit', raza: 1, inaltime: 2 }, start: 0, scara: 1 }, razaDinGrosime: true,
  });
  if (!r.ok || r.tip !== 'din-imagine') assert.fail(JSON.stringify(r));
  const v = valori(r);
  const p = programDinDocument(docCu(r.amprenta, [], true), REGIM_IMPLICIT, 0, false, undefined, { [r.amprenta]: { text: r.harta, octeti: r.octeti } });
  if (!p.ok) assert.fail(p.motiv);
  let max = -Infinity;
  const z = Float64Array.from(v, (x) => (x === x ? x : 0));
  for (const x of z) if (x > max) max = x;
  assert.ok(Math.abs(max - 2) < 0.01, `vârful literelor: ${max}`);
  const rc = { nx: NX, ny: NY, celula: C, z: z.map((x) => x - max), m };
  const f = { fel: 'bila' as const, R: 2 };
  const ix = new IndexO(concat(triunghiuriLume(rc), rama(rc, f.R + 2)), 2);
  const traseu = pasi(p.program.miscari, 0, 0);
  assert.ok(traseu.filter((q) => !q.rapida && q.z < -1e-9).length > 100, 'finisarea taie');
  const probleme = judecaTraseul(ix, f, traseu, { podea: -10, tol: 1e-6, sub: 8 });
  assert.deepEqual(probleme.slice(0, 3), [], `scobituri (${probleme.length})`);
  assert.ok(Math.min(...traseu.map((q) => q.z)) >= -2 - 1e-6, 'sub planul zero');
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const q of traseu) { x0 = Math.min(x0, q.x); y0 = Math.min(y0, q.y); x1 = Math.max(x1, q.x); y1 = Math.max(y1, q.y); }
  const mat = materialO(traseu, f, { x0: x0 - 3, y0: y0 - 3, x1: x1 + 3, y1: y1 + 3 }, 0.2, 0, 0.04);
  assert.ok(mat.taiere <= 2 + 0.03, `o mutare intră ${mat.taiere} mm în lemn (pasul 2)`);
  assert.equal(mat.rapida, 0, 'o rapidă atinge lemnul');
});

test('ținta: textele printre vectori (numărul, cele cu o singură linie, numele unui singur text)', () => {
  const linie = textPiesa('pl', LINIE, { ...PARAM, continut: 'HO' }, 'relief-bucle');
  const doi = textPiesa('p2', ROBOTO, { ...PARAM, continut: 'Ana\nare' }, 'roboto');
  const d = docCu('0'.repeat(64), [...TEXT, { piesa: linie, x: 20, y: 20, rotire: 0 }, { piesa: doi, x: 120, y: 20, rotire: 0 }]);
  const f = d.foi[0];
  const t1 = tintaStratForma(d, f, ['i', 't1']);
  assert.ok(t1.fel === 'relief' && t1.texte === 1 && t1.linie === 0 && t1.numeText === 'IL', JSON.stringify(t1));
  const t2 = tintaStratForma(d, f, ['t2', 'i']);
  // „HO” în Relief SingleLine cu bucle: H, trăsături deschise; O, o buclă închisă (o regiune, dacă n-ar fi regula liniei).
  assert.ok(t2.fel === 'relief' && t2.texte === 1 && t2.linie === 1 && t2.deschise > 0 && t2.inchise > 0, JSON.stringify(t2));
  const t3 = tintaStratForma(d, f, ['i', 't1', 't3']);
  assert.ok(t3.fel === 'relief' && t3.texte === 2 && t3.linie === 0 && t3.numeText === null, JSON.stringify(t3));
  const t4 = tintaStratForma(d, f, ['i']);
  assert.ok(t4.fel === 'relief' && t4.texte === 0 && t4.numeText === null, JSON.stringify(t4));
  // Numele: rândurile într-unul singur.
  const t5 = tintaStratForma(d, f, ['i', 't3']);
  assert.ok(t5.fel === 'relief' && t5.numeText === 'Ana are', JSON.stringify(t5));
});

test('relieful pentru textul din unealta Text: singurul relief al foii; altfel, de ce nu', () => {
  const linie = textPiesa('pl', LINIE, { ...PARAM, continut: 'HO' }, 'relief-bucle');
  const d = docCu('0'.repeat(64), [...TEXT, { piesa: linie, x: 20, y: 20, rotire: 0 }]);
  assert.deepEqual(reliefPentruText(d, d.foi[0], 't1'), { fel: 'ok', relief: 'i' });
  assert.deepEqual(reliefPentruText(d, d.foi[0], 't2'), { fel: 'linie' });
  assert.deepEqual(reliefPentruText(d, d.foi[0], 'i'), { fel: 'nu-e-text' });
  assert.deepEqual(reliefPentruText(d, d.foi[0], 'lipsa'), { fel: 'nu-e-text' });
  // Fără relief pe foaie; cu două reliefuri.
  const fara: Document = { ...d, foi: [{ ...d.foi[0]!, instante: d.foi[0]!.instante.filter((x) => x.id !== 'i') }] };
  assert.deepEqual(reliefPentruText(fara, fara.foi[0], 't1'), { fel: 'fara-relief' });
  const doua: Document = { ...d, foi: [{ ...d.foi[0]!, instante: [...d.foi[0]!.instante, { id: 'i2', piesa: 'p', x: 150, y: 100, rotire: 0 }] }] };
  assert.deepEqual(reliefPentruText(doua, doua.foi[0], 't1'), { fel: 'mai-multe-reliefuri', n: 2 });
});
