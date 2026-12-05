/**
 * Laserul ca export vectorial (ADR 0390, felia 17.D↑a): stratul laserului din rolul CNC (§2), ordinea (gravarea, marcarea, apoi
 * tăierea, cu contururile dinăuntru întâi, §4), culorile (§3), SVG-ul și DXF-ul cu entitățile exportului 2D. Valorile sunt
 * scrise din descrierea corpusului (`CORPUS_LASER`, `scripts/export2d-corpus.ts`), nu din cod; recitirea independentă e
 * `test/oracles-py/export2d_laser.py` (ezdxf și un cititor SVG). Fără laser, exportul 2D rămâne cel de dinainte.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CULORI_LASER, exportaLaser, ordineTaiere, stratLaser, vectoriLaser } from '../../src/io/laser.ts';
import { conturDreptunghi, LINIE, type Contur } from '../../src/geom/conturBaza.ts';
import { exportaVectori } from '../../src/io/exportVectori.ts';
import { vectoriFoaie, type Entitate } from '../../src/io/vectori.ts';
import { incarca } from '../../src/model/incarcare.ts';
import type { Operatie } from '../../src/model/document.ts';
import { CORPUS, CORPUS_LASER } from '../../scripts/export2d-corpus.ts';
import { numeStratBun, STRATURI_REZERVATE } from '../../src/app/setariCote.ts';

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

test('stratul laserului din rolul CNC și adâncime: prin foaie taie; mai puțin adânc, profilul marchează, buzunarul gravează', () => {
  // Foaia de 18: un profil de 18 (sau mai adânc) taie, unul de 3 (implicitul) e o linie arsă, nu o tăietură (recenzia 47577853477).
  for (const latura of ['exterior', 'interior', 'stanga', 'dreapta', 'pe-linie'] as const) {
    assert.equal(stratLaser(op({ latura, adancime: 18 }), 18), 'TAIERE', `${latura} 18`);
    assert.equal(stratLaser(op({ latura, adancime: 20 }), 18), 'TAIERE', `${latura} 20`);
    assert.equal(stratLaser(op({ latura, adancime: 3 }), 18), 'MARCARE', `${latura} 3`);
    assert.equal(stratLaser(op({ latura, adancime: 17.99 }), 18), 'MARCARE', `${latura} 17,99`);
  }
  // Buzunarul prin foaie e o gaură; mai puțin adânc, o gravare.
  assert.equal(stratLaser(op({ tip: 'buzunar', latura: 'interior', adancime: 18 }), 18), 'TAIERE');
  assert.equal(stratLaser(op({ tip: 'buzunar', latura: 'interior', adancime: 3 }), 18), 'GRAVARE');
  // Gaura unei incrustații cu pereți drepți trece prin foaie (ADR 0175), oricât ar fi scrisă.
  const gaura = { fel: 'drept', locas: 'gaura' } as unknown as NonNullable<Operatie['incrustatie']>;
  assert.equal(stratLaser(op({ tip: 'buzunar', latura: 'interior', adancime: 3, incrustatie: gaura }), 18), 'TAIERE');
  // V-carve-ul, teșirea și textura gravează la orice adâncime; găurirea și relieful nu ies.
  for (const tip of ['vcarve', 'tesire', 'textura'] as const) assert.equal(stratLaser(op({ tip, latura: 'interior', adancime: 18 }), 18), 'GRAVARE', tip);
  for (const tip of ['gaurire', 'finisare', 'degrosare'] as const) assert.equal(stratLaser(op({ tip, latura: 'interior', adancime: 18 }), 18), null, tip);
  assert.equal(stratLaser(undefined, 18), null);
});

test('corpusul laserului: gravarea, marcarea, apoi tăierea cu contururile dinăuntru întâi; găurirea și formele fără operație lipsesc', () => {
  const v = vectoriLaser(doc(CORPUS_LASER), 0);
  assert.deepEqual(v.entitati.map((e) => [nod(e), e.strat, e.fel]), [
    ['rotund', 'GRAVARE', 'cerc'], ['v', 'GRAVARE', 'polilinie'],
    // Profilele puțin adânci (3 pe foaia de 6) sunt linii arse.
    ['linie', 'MARCARE', 'polilinie'], ['treapta', 'MARCARE', 'polilinie'],
    // Dinăuntru întâi, în ordinea arborelui: fanta deschisă vine înaintea ramei, deși e după ea în arbore.
    ['gaura', 'TAIERE', 'cerc'], ['fanta', 'TAIERE', 'polilinie'], ['fanta2', 'TAIERE', 'polilinie'], ['qg', 'TAIERE', 'cerc'],
    ['rama', 'TAIERE', 'polilinie'], ['prin', 'TAIERE', 'polilinie'], ['gol', 'TAIERE', 'cerc'], ['q', 'TAIERE', 'polilinie'],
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
  const brut = vectoriFoaie(d, 0, false, (o) => stratLaser(o, 6));
  assert.equal(brut.entitati.length, 12);
  assert.ok(brut.entitati.every((e) => e.strat !== null));
  assert.deepEqual(vectoriLaser(d, 0).cutie, { minX: 0, minY: 0, maxX: 300, maxY: 200 });
  // Exportul 2D le are pe amândouă și se lărgește cât ies.
  assert.deepEqual(vectoriFoaie(d, 0, false).cutie, { minX: -53, minY: 0, maxX: 402, maxY: 302 });
});

test('geometria laserului e chiar cea a exportului 2D: aceleași bucăți ale acelorași elemente, în ordinea lor, doar alt strat', () => {
  // Un contur amestecat (linii și cubice) are mai multe bucăți: toate, în ordinea lor, nu doar ultima.
  const x = structuredClone(CORPUS_LASER);
  x.piese[0]!.radacina.copii.push({
    tip: 'element', id: 'amestec', matrice: { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 },
    forma: { tip: 'cale', inchis: true, varfuri: [
      { p: { x: 200, y: 130 }, s: { tip: 'L' } },
      { p: { x: 260, y: 130 }, s: { tip: 'C', c1: { x: 280, y: 130 }, c2: { x: 280, y: 150 } } },
      { p: { x: 260, y: 150 }, s: { tip: 'L' } },
      { p: { x: 200, y: 150 }, s: { tip: 'L' } },
    ] },
  } as never);
  x.piese[0]!.operatii.push({ ...x.piese[0]!.operatii[0]!, id: 't8', noduri: ['amestec'] } as never);
  const d = doc(x);
  const pe = (es: readonly Entitate[]) => {
    const m = new Map<string, Entitate[]>();
    for (const e of es) m.set(e.element, [...(m.get(e.element) ?? []), { ...e, strat: 'FARA_OPERATIE' }]);
    return m;
  };
  const laser = pe(vectoriLaser(d, 0).entitati);
  const doi = pe(vectoriFoaie(d, 0, false).entitati);
  assert.ok((laser.get('ip/amestec')?.length ?? 0) >= 2, 'conturul amestecat are mai multe bucăți');
  for (const [el, bucati] of laser) assert.deepEqual(bucati, doi.get(el), el);
});

test('ordinea tăierii: o cale deschisă înăuntrul unui contur vine înaintea lui; peste buget, după aria cutiei, tot dinăuntru în afară', () => {
  const rama = conturDreptunghi(0, 0, 100, 80);
  const fanta: Contur = { inchis: false, varfuri: [{ p: { x: 20, y: 40 }, s: LINIE }, { p: { x: 60, y: 40 }, s: LINIE }] };
  const gaura = conturDreptunghi(70, 10, 20, 20);
  const alaturi = conturDreptunghi(200, 0, 50, 50);
  // Rama întâi în listă: cu adâncimile, fanta (1) și gaura (1) vin înaintea ei.
  const c = [rama, alaturi, fanta, gaura];
  assert.deepEqual(ordineTaiere(c), [2, 3, 0, 1]);
  // Fără buget: ordinea după aria cutiei (fanta, cu aria 0; gaura 400; alături 2 500; rama 8 000), nu ordinea dată.
  assert.deepEqual(ordineTaiere(c, 0), [2, 3, 1, 0]);
  // Cutia doar propune: un pătrat în cutia unui triunghi, dar în afara lui, nu e cuprins (rămâne în ordinea dată).
  const triunghi: Contur = { inchis: true, varfuri: [{ p: { x: 0, y: 0 }, s: LINIE }, { p: { x: 100, y: 0 }, s: LINIE }, { p: { x: 0, y: 100 }, s: LINIE }] };
  assert.deepEqual(ordineTaiere([triunghi, conturDreptunghi(70, 70, 10, 10)]), [0, 1]);
  assert.deepEqual(ordineTaiere([triunghi, conturDreptunghi(10, 10, 10, 10)]), [1, 0]);
  // Pe 3 000 de dreptunghiuri identice (recenzia 2.7c), bugetul oprește judecata pătratică.
  const multe = Array.from({ length: 3000 }, () => conturDreptunghi(0, 0, 10, 10));
  const t0 = performance.now();
  const o = ordineTaiere(multe);
  assert.equal(new Set(o).size, 3000);
  assert.ok(performance.now() - t0 < 3000, `${performance.now() - t0} ms`);
});

test('culorile: tăierea roșie, marcarea albastră, gravarea neagră, diferite între ele (ADR 0390 §3)', () => {
  assert.deepEqual(CULORI_LASER, { TAIERE: '#ff0000', MARCARE: '#0000ff', GRAVARE: '#000000' });
  assert.equal(new Set(Object.values(CULORI_LASER)).size, 3);
});

test('SVG-ul laserului: un grup pe strat, în ordinea gravare, marcare, tăiere, cu culoarea și pe fiecare formă; fără umplere', () => {
  const f = exportaLaser(doc(CORPUS_LASER), 0, 'svg');
  assert.equal(f.nume, 'cncvs2-laser-foaia-1.svg');
  assert.equal(f.tip, 'image/svg+xml');
  assert.deepEqual([f.entitati, f.straturi], [12, 3]);
  const grupuri = [...f.text.matchAll(/<g id="([A-Z_]+)"[^>]* fill="none" stroke="(#[0-9a-f]{6})"/g)].map((m) => [m[1], m[2]]);
  assert.deepEqual(grupuri, [['GRAVARE', '#000000'], ['MARCARE', '#0000ff'], ['TAIERE', '#ff0000']]);
  // Fiecare formă își poartă culoarea (un program de laser care nu moștenește stilul grupului o vede la fel).
  const forme = [...f.text.matchAll(/<(circle|path) [^>]*\/>/g)].map((m) => m[0]);
  assert.equal(forme.length, 12);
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
    'CIRCLE:GRAVARE', 'LWPOLYLINE:GRAVARE', 'LWPOLYLINE:MARCARE', 'LWPOLYLINE:MARCARE',
    'CIRCLE:TAIERE', 'LWPOLYLINE:TAIERE', 'LWPOLYLINE:TAIERE', 'CIRCLE:TAIERE',
    'LWPOLYLINE:TAIERE', 'LWPOLYLINE:TAIERE', 'CIRCLE:TAIERE', 'LWPOLYLINE:TAIERE',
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

test('un strat al cotelor numit ca un strat al laserului rămâne bun (exportul laserului nu scrie cote; o setare ținută nu cade)', () => {
  for (const s of ['TAIERE', 'MARCARE', 'GRAVARE', 'taiere']) {
    assert.ok(!(STRATURI_REZERVATE as readonly string[]).includes(s.toUpperCase()), s);
    assert.equal(numeStratBun(s), true, s);
  }
});
