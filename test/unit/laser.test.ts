/**
 * Laserul ca export vectorial (ADR 0390, felia 17.D↑a): stratul laserului din rolul CNC (§2), ordinea (gravarea, marcarea, apoi
 * tăierea, cu contururile dinăuntru întâi, §4), culorile (§3), SVG-ul și DXF-ul cu entitățile exportului 2D. Valorile sunt
 * scrise din descrierea corpusului (`CORPUS_LASER`, `scripts/export2d-corpus.ts`), nu din cod; recitirea independentă e
 * `test/oracles-py/export2d_laser.py` (ezdxf și un cititor SVG). Fără laser, exportul 2D rămâne cel de dinainte.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CULORI_LASER, exportaLaser, stratLaser, vectoriLaser } from '../../src/io/laser.ts';
import { exportaVectori } from '../../src/io/exportVectori.ts';
import { vectoriFoaie, type Entitate } from '../../src/io/vectori.ts';
import { incarca } from '../../src/model/incarcare.ts';
import type { Operatie } from '../../src/model/document.ts';
import { CORPUS, CORPUS_LASER } from '../../scripts/export2d-corpus.ts';
import { STRATURI_REZERVATE } from '../../src/app/setariCote.ts';

const doc = (x: unknown) => {
  const r = incarca(structuredClone(x));
  if (!r.ok) assert.fail(r.motiv);
  return r.doc;
};
const op = (x: Partial<Operatie>): Operatie => ({
  id: 'o', tip: 'profil', noduri: ['e'], scula: { numar: 1, diametru: 6 }, latura: 'exterior', sens: 'urcare', adancime: 3, pas: 3,
  urechi: null, rampa: null, intrari: null, colturi: null, ...x,
}) as Operatie;
/** Elementul fiecărei entități (id-ul lumii se termină cu id-ul nodului). */
const nod = (e: Entitate): string => e.element.split('/').pop()!;

test('stratul laserului din rolul CNC: profilul pe o parte taie, pe linie marchează, golirile gravează, restul nu iese', () => {
  for (const latura of ['exterior', 'interior', 'stanga', 'dreapta'] as const) assert.equal(stratLaser(op({ latura })), 'TAIERE', latura);
  assert.equal(stratLaser(op({ latura: 'pe-linie' })), 'MARCARE');
  for (const tip of ['buzunar', 'vcarve', 'tesire', 'textura'] as const) assert.equal(stratLaser(op({ tip, latura: 'interior' })), 'GRAVARE', tip);
  for (const tip of ['gaurire', 'finisare', 'degrosare'] as const) assert.equal(stratLaser(op({ tip, latura: 'interior' })), null, tip);
  assert.equal(stratLaser(undefined), null);
});

test('corpusul laserului: gravarea, marcarea, apoi tăierea cu contururile dinăuntru întâi; găurirea și formele fără operație lipsesc', () => {
  const v = vectoriLaser(doc(CORPUS_LASER), 0);
  assert.deepEqual(v.entitati.map((e) => [nod(e), e.strat, e.fel]), [
    ['rotund', 'GRAVARE', 'cerc'], ['v', 'GRAVARE', 'polilinie'],
    ['linie', 'MARCARE', 'polilinie'],
    ['gaura', 'TAIERE', 'cerc'], ['fanta', 'TAIERE', 'polilinie'], ['qg', 'TAIERE', 'cerc'],
    ['rama', 'TAIERE', 'polilinie'], ['q', 'TAIERE', 'polilinie'],
  ]);
  const gaura = v.entitati.find((e) => nod(e) === 'gaura');
  assert.ok(gaura?.fel === 'cerc');
  assert.deepEqual([gaura.centru, gaura.raza], [{ x: 50, y: 60 }, 10]);
  const qg = v.entitati.find((e) => nod(e) === 'qg');
  assert.ok(qg?.fel === 'cerc');
  assert.deepEqual([qg.centru, qg.raza], [{ x: 210, y: 50 }, 5]);
  // Fără conturul foii; cutia e foaia (nimic nu iese din ea).
  assert.ok(v.entitati.every((e) => e.strat !== 'FOAIE'));
  assert.deepEqual(v.cutie, { minX: 0, minY: 0, maxX: 300, maxY: 200 });
});

test('formele care nu ies nu intră nici în vectori, nici în cutie (o formă fără operație în afara foii nu lărgește pagina)', () => {
  const x = structuredClone(CORPUS_LASER);
  const nota = x.piese[0]!.radacina.copii.find((c) => c.id === 'nota')!;
  nota.matrice = { ...nota.matrice, e: 400, f: 300 };
  const burghiu = x.piese[0]!.radacina.copii.find((c) => c.id === 'burghiu')!;
  burghiu.matrice = { ...burghiu.matrice, e: -50 };
  const d = doc(x);
  const brut = vectoriFoaie(d, 0, false, stratLaser);
  assert.equal(brut.entitati.length, 8);
  assert.ok(brut.entitati.every((e) => e.strat !== null));
  assert.deepEqual(vectoriLaser(d, 0).cutie, { minX: 0, minY: 0, maxX: 300, maxY: 200 });
  // Exportul 2D le are pe amândouă și se lărgește cât ies.
  assert.deepEqual(vectoriFoaie(d, 0, false).cutie, { minX: -53, minY: 0, maxX: 402, maxY: 302 });
});

test('geometria laserului e chiar cea a exportului 2D: aceleași entități ale acelorași elemente, doar alt strat', () => {
  const d = doc(CORPUS_LASER);
  const laser = vectoriLaser(d, 0).entitati;
  const doi = new Map(vectoriFoaie(d, 0, false).entitati.map((e) => [e.element, e]));
  for (const e of laser) assert.deepEqual({ ...e, strat: 'X' }, { ...doi.get(e.element)!, strat: 'X' }, e.element);
});

test('culorile: tăierea roșie, marcarea albastră, gravarea neagră, diferite între ele (ADR 0390 §3)', () => {
  assert.deepEqual(CULORI_LASER, { TAIERE: '#ff0000', MARCARE: '#0000ff', GRAVARE: '#000000' });
  assert.equal(new Set(Object.values(CULORI_LASER)).size, 3);
});

test('SVG-ul laserului: un grup pe strat, în ordinea gravare, marcare, tăiere, cu culoarea și pe fiecare formă; fără umplere', () => {
  const f = exportaLaser(doc(CORPUS_LASER), 0, 'svg');
  assert.equal(f.nume, 'cncvs2-laser-foaia-1.svg');
  assert.equal(f.tip, 'image/svg+xml');
  assert.deepEqual([f.entitati, f.straturi], [8, 3]);
  const grupuri = [...f.text.matchAll(/<g id="([A-Z_]+)"[^>]* fill="none" stroke="(#[0-9a-f]{6})"/g)].map((m) => [m[1], m[2]]);
  assert.deepEqual(grupuri, [['GRAVARE', '#000000'], ['MARCARE', '#0000ff'], ['TAIERE', '#ff0000']]);
  // Fiecare formă își poartă culoarea (un program de laser care nu moștenește stilul grupului o vede la fel).
  const forme = [...f.text.matchAll(/<(circle|path) [^>]*\/>/g)].map((m) => m[0]);
  assert.equal(forme.length, 8);
  for (const x of forme) assert.match(x, / stroke="#(000000|0000ff|ff0000)"/);
  // Gaura (cercul R10 în (50, 60)), cu Y întors: cy = 200 − 60.
  assert.match(f.text, /<circle cx="50" cy="140" r="10" stroke="#ff0000"\/>/);
});

test('DXF-ul laserului: straturile cu ACI-ul cel mai apropiat (62) și culoarea exactă (420); entitățile în ordinea tăierii', () => {
  const f = exportaLaser(doc(CORPUS_LASER), 0, 'dxf');
  assert.equal(f.nume, 'cncvs2-laser-foaia-1.dxf');
  const t = f.text.split('\n').map((x) => x.trim());
  const strat = (n: string): { aci: string; exacta: string } => {
    const i = t.findIndex((x, k) => x === n && t[k - 1] === '2' && t.slice(k - 12, k).includes('LAYER'));
    assert.ok(i > 0, n);
    const c = t.slice(i, i + 12);
    return { aci: c[c.indexOf('62') + 1]!, exacta: c[c.indexOf('420') + 1]! };
  };
  assert.deepEqual(strat('TAIERE'), { aci: '1', exacta: String(0xff0000) });
  assert.deepEqual(strat('MARCARE'), { aci: '5', exacta: String(0x0000ff) });
  assert.deepEqual(strat('GRAVARE'), { aci: '7', exacta: '0' });
  // Entitățile, pe straturi, în ordinea fișierului: cercul gaurii (R10) înaintea ramei (polilinia), pe TAIERE.
  const ordine: string[] = [];
  for (let k = 0; k + 1 < t.length; k++) if (t[k] === '0' && (t[k + 1] === 'CIRCLE' || t[k + 1] === 'LWPOLYLINE')) {
    const j = t.indexOf('8', k + 2);
    ordine.push(`${t[k + 1]}:${t[j + 1]}`);
  }
  assert.deepEqual(ordine, [
    'CIRCLE:GRAVARE', 'LWPOLYLINE:GRAVARE', 'LWPOLYLINE:MARCARE',
    'CIRCLE:TAIERE', 'LWPOLYLINE:TAIERE', 'CIRCLE:TAIERE', 'LWPOLYLINE:TAIERE', 'LWPOLYLINE:TAIERE',
  ]);
});

test('o foaie fără nimic de tăiat, marcat sau gravat dă un fișier fără entități; exportul 2D, neschimbat', () => {
  const d = doc(CORPUS);
  const gol = exportaLaser({ ...d, piese: d.piese.map((p) => ({ ...p, operatii: [] })) }, 0, 'svg');
  assert.deepEqual([gol.entitati, gol.straturi], [0, 0]);
  // Exportul 2D al corpusului de dinainte nu are niciun strat al laserului.
  for (const fmt of ['svg', 'dxf'] as const) {
    const x = exportaVectori(d, 0, fmt, true).text;
    for (const s of ['TAIERE', 'MARCARE', 'GRAVARE']) assert.ok(!x.includes(s), `${fmt}: ${s}`);
  }
});

test('numele straturilor laserului nu pot fi ale cotelor', () => {
  for (const s of ['TAIERE', 'MARCARE', 'GRAVARE']) assert.ok((STRATURI_REZERVATE as readonly string[]).includes(s), s);
});
