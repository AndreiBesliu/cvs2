/**
 * Laserul ca export vectorial (ADR 0390, felia 17.D↑a): stratul laserului din rolul CNC (§2), ordinea (gravarea, marcarea, apoi
 * tăierea, cu contururile dinăuntru întâi, §4), culorile (§3), SVG-ul și DXF-ul cu entitățile exportului 2D. Valorile sunt
 * scrise din descrierea corpusului (`CORPUS_LASER`, `scripts/export2d-corpus.ts`), nu din cod; recitirea independentă e
 * `test/oracles-py/export2d_laser.py` (ezdxf și un cititor SVG). Fără laser, exportul 2D rămâne cel de dinainte.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CULORI_LASER, exportaLaser, ordineTaiere, stratLaser, vectoriLaser } from '../../src/io/laser.ts';
import { arc, conturCerc, conturDreptunghi, LINIE, type Contur, type Segment } from '../../src/geom/conturBaza.ts';
import { distantaLaContur, inRegiune } from '../../src/geom/distanta.ts';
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
/** Bulge-ul arcului cu coarda `c` și săgeata `h`: tan(θ/4), cu tan(θ/4) = 2h / c. */
const sageata = (c: number, h: number): number => (2 * h) / c;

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
    // Dinăuntru întâi, în ordinea arborelui: fanta deschisă vine înaintea ramei, deși e după ea în arbore; la fel fanta din
    // margine, desenată de afară, și traversarea cu ambele capete afară (17.D↑a-3).
    ['gaura', 'TAIERE', 'cerc'], ['fanta', 'TAIERE', 'polilinie'], ['fanta2', 'TAIERE', 'polilinie'],
    ['margine', 'TAIERE', 'polilinie'], ['traversa', 'TAIERE', 'polilinie'], ['sus', 'TAIERE', 'polilinie'],
    ['dreapta', 'TAIERE', 'polilinie'], ['qg', 'TAIERE', 'cerc'],
    // Tăietura care atinge vârful crestăturii exact la mijloc, înaintea piesei concave (recenzia 47606396836).
    ['prinvarf', 'TAIERE', 'polilinie'],
    // Tăieturile care intră în piesa în S și în oglinda ei, apoi merg pe o latură, înaintea lor (recenzia 47614420078).
    ['pes', 'TAIERE', 'polilinie'], ['peo', 'TAIERE', 'polilinie'],
    ['rama', 'TAIERE', 'polilinie'], ['prin', 'TAIERE', 'polilinie'], ['gol', 'TAIERE', 'cerc'], ['q', 'TAIERE', 'polilinie'],
    ['cresta', 'TAIERE', 'polilinie'], ['es', 'TAIERE', 'polilinie'], ['eo', 'TAIERE', 'polilinie'],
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
  assert.equal(brut.entitati.length, 22);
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
  x.piese[0]!.operatii.push({ ...x.piese[0]!.operatii[0]!, id: 'ta', noduri: ['amestec'] } as never);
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

test('ordinea tăierii: o cale deschisă care intră în contur din margine sau îl traversează vine înaintea lui (17.D↑a-3)', () => {
  const rama = conturDreptunghi(20, 20, 120, 80);
  const cale = (...v: [number, number, Segment?][]): Contur => ({ inchis: false, varfuri: v.map(([x, y, s]) => ({ p: { x, y }, s: s ?? LINIE })) });
  // Recenzia 47585778322: fanta din margine, desenată de afară spre înăuntru și scrisă după ramă, se taie întâi.
  assert.deepEqual(ordineTaiere([rama, cale([0, 50], [60, 50])]), [1, 0]);
  // Desenată dinăuntru spre afară, la fel (primul vârf înăuntru).
  assert.deepEqual(ordineTaiere([rama, cale([60, 50], [0, 50])]), [1, 0]);
  // Cu ambele capete afară, o traversare a ramei (orizontală, apoi oblică peste colț) o cuprinde și ea.
  assert.deepEqual(ordineTaiere([rama, cale([0, 50], [200, 50])]), [1, 0]);
  assert.deepEqual(ordineTaiere([rama, cale([10, 35], [35, 10])]), [1, 0]);
  // O cale cu un vârf înăuntru, dar cu capetele afară (un „V” care intră și iese).
  assert.deepEqual(ordineTaiere([rama, cale([0, 50], [60, 60], [0, 70])]), [1, 0]);
  // Un arc cu capetele afară și coarda afară, care se umflă în ramă (săgeata 15 pe coarda 50: vârful la y = 25); întors, se
  // umflă în jos (y = −5) și rămâne afară.
  assert.deepEqual(ordineTaiere([rama, cale([10, 10, arc(-sageata(50, 15))], [60, 10])]), [1, 0], 'arcul care intră');
  assert.deepEqual(ordineTaiere([rama, cale([10, 10, arc(sageata(50, 15))], [60, 10])]), [0, 1], 'arcul care rămâne afară');
  // O cubică cu capetele afară, care intră în ramă (punctul ei de la mijloc, la y = (2,5 + 90 + 90 + 2,5) / 8 = 23,125), și una
  // care rămâne sub ea (cel mai sus, la y = 15).
  const sus: Segment = { tip: 'C', c1: { x: 20, y: 30 }, c2: { x: 40, y: 30 } };
  const jos: Segment = { tip: 'C', c1: { x: 20, y: 20 }, c2: { x: 40, y: 20 } };
  assert.deepEqual(ordineTaiere([rama, cale([10, 2.5, sus], [50, 2.5])]), [1, 0], 'cubica care intră');
  assert.deepEqual(ordineTaiere([rama, cale([10, 0, jos], [50, 0])]), [0, 1], 'cubica care rămâne sub ramă');
  // Pe lângă: nici capetele, nici laturile nu intră; ordinea dată rămâne.
  assert.deepEqual(ordineTaiere([rama, cale([0, 110], [200, 110])]), [0, 1]);
  assert.deepEqual(ordineTaiere([rama, cale([0, 0], [10, 10])]), [0, 1]);
  // Un cerc (arce), traversat de o linie cu capetele afară; o linie pe lângă el, nu.
  const cerc = conturCerc(300, 100, 10);
  assert.deepEqual(ordineTaiere([cerc, cale([280, 100], [320, 100])]), [1, 0]);
  assert.deepEqual(ordineTaiere([cerc, cale([280, 112], [320, 112])]), [0, 1]);
  // Un contur închis din cubice (o lentilă, x 200–260, |y| ≤ 30), traversat oblic prin mijloc; o oblică pe lângă ea, nu. Iar
  // o cubică nesimetrică a căii urcă peste y = 20 doar lângă primul ei capăt (cel mai sus, (32,1; 22,7)): taie în ținta mică
  // de acolo, nu și în cea simetrică ei (în jurul lui x = 67).
  const lentila: Contur = { inchis: true, varfuri: [
    { p: { x: 200, y: 0 }, s: { tip: 'C', c1: { x: 210, y: 40 }, c2: { x: 250, y: 40 } } },
    { p: { x: 260, y: 0 }, s: { tip: 'C', c1: { x: 250, y: -40 }, c2: { x: 210, y: -40 } } },
  ] };
  assert.deepEqual(ordineTaiere([lentila, cale([215, -50], [245, 50])]), [1, 0], 'oblica prin lentilă');
  assert.deepEqual(ordineTaiere([lentila, cale([255, -50], [285, 50])]), [0, 1], 'oblica pe lângă lentilă');
  const strambă: Segment = { tip: 'C', c1: { x: 20, y: 60 }, c2: { x: 100, y: -20 } };
  assert.deepEqual(ordineTaiere([conturDreptunghi(25, 20, 15, 10), cale([10, 0, strambă], [110, 0])]), [1, 0], 'cubica nesimetrică');
  assert.deepEqual(ordineTaiere([conturDreptunghi(60, 20, 15, 10), cale([10, 0, strambă], [110, 0])]), [0, 1], 'nu și în oglinda ei');
  // Recenzia 47599617696: o fantă care pornește exact de pe o latură a ramei și intră în ea, pe oricare dintre cele patru laturi
  // (sus și dreapta cădeau: trecerea din primul capăt nu se număra, iar punctul de pe margine ieșea „afară”).
  const laturi: [string, [number, number]][] = [['sus', [60, 100]], ['dreapta', [140, 50]], ['stânga', [20, 50]], ['jos', [60, 20]]];
  for (const [ce, a] of laturi) {
    assert.deepEqual(ordineTaiere([rama, cale(a, [60, 50])]), [1, 0], `fanta de pe latura de ${ce}`);
    assert.deepEqual(ordineTaiere([rama, cale([60, 50], a)]), [1, 0], `fanta spre latura de ${ce}`);
  }
  // Pe colț, la fel; o cale lipită pe o latură, din afară, fără să intre, rămâne după ordinea dată.
  assert.deepEqual(ordineTaiere([rama, cale([140, 100], [100, 60])]), [1, 0], 'fanta din colțul de sus-dreapta');
  assert.deepEqual(ordineTaiere([rama, cale([60, 100], [60, 130])]), [0, 1], 'de pe latura de sus, în afară');
  assert.deepEqual(ordineTaiere([rama, cale([140, 50], [170, 50])]), [0, 1], 'de pe latura din dreapta, în afară');
  // O tăietură de pe latura de sus până pe cea din dreapta, prin ramă (taie colțul): ambele capete pe margine, doar mijlocul
  // corzii e înăuntru.
  assert.deepEqual(ordineTaiere([rama, cale([100, 100], [140, 60])]), [1, 0], 'colțul tăiat între două laturi');
  assert.deepEqual(ordineTaiere([rama, cale([140, 60], [100, 100])]), [1, 0], 'colțul tăiat, în celălalt sens');
  // Oblic, spre latura de sus sau din dreapta și dinspre ea, în ambele înclinări: trecerea de lângă capătul de pe margine
  // cade, după înclinare, înaintea capătului sau după el, deci nici capătul, nici trecerea nu ajung singure.
  const oblice: [number, number][][] = [
    [[40, 60], [60, 100]], [[80, 60], [60, 100]], [[100, 40], [140, 50]], [[100, 60], [140, 50]],
  ];
  for (const [u, v] of oblice) {
    assert.deepEqual(ordineTaiere([rama, cale(u!, v!)]), [1, 0], `oblic ${String(u)} → ${String(v)}`);
    assert.deepEqual(ordineTaiere([rama, cale(v!, u!)]), [1, 0], `oblic ${String(v)} → ${String(u)}`);
  }
  // O linie lungă care traversează o gaură mică departe de mijlocul ei: doar cele două treceri o văd.
  assert.deepEqual(ordineTaiere([conturDreptunghi(60, 40, 20, 20), cale([0, 50], [300, 50])]), [1, 0], 'traversarea, departe de mijloc');
  // Recenzia 47606396836: o crestătură în V din latura de sus până în (50, 50); calea (80, 50) → (20, 50) are capetele strict
  // înăuntru și atinge vârful crestăturii exact la mijloc. Nicio trecere, iar mijlocul e chiar pe margine: partea o spune alt
  // punct al coardei, în ambele sensuri. O cale lipită de o latură (pe margine toată) nu taie în contur.
  const crestatura: Contur = { inchis: true, varfuri: [[0, 0], [100, 0], [100, 100], [60, 100], [50, 50], [40, 100], [0, 100]]
    .map(([x, y]) => ({ p: { x: x!, y: y! }, s: LINIE })) };
  assert.deepEqual(ordineTaiere([crestatura, cale([80, 50], [20, 50])]), [1, 0], 'crestătura, de la dreapta');
  assert.deepEqual(ordineTaiere([crestatura, cale([20, 50], [80, 50])]), [1, 0], 'crestătura, de la stânga');
  assert.deepEqual(ordineTaiere([crestatura, cale([80, 50], [50, 50], [20, 50])]), [1, 0], 'crestătura, cu vârful în vârful ei');
  assert.deepEqual(ordineTaiere([crestatura, cale([60, 100], [50, 50])]), [0, 1], 'pe latura crestăturii, din afară');
  // Lipită de latura de jos sau din stânga a ramei (unde un punct de pe margine iese „înăuntru”): tot pe margine, deci nu taie.
  assert.deepEqual(ordineTaiere([rama, cale([40, 20], [80, 20])]), [0, 1], 'lipită de latura de jos');
  assert.deepEqual(ordineTaiere([rama, cale([20, 40], [20, 80])]), [0, 1], 'lipită de latura din stânga');
  // O cale dintr-un singur punct, după punctul ei.
  assert.deepEqual(ordineTaiere([rama, cale([60, 50])]), [1, 0], 'un punct înăuntru');
  assert.deepEqual(ordineTaiere([rama, cale([0, 50])]), [0, 1], 'un punct afară');
  // Două contururi: o fantă care traversează rama și intră într-o gaură a ei are adâncimea 2 (înaintea găurii).
  const gaura = conturDreptunghi(60, 40, 20, 20);
  assert.deepEqual(ordineTaiere([rama, gaura, cale([0, 50], [70, 50])]), [2, 1, 0]);
});

const poligon = (...v: [number, number][]): Contur => ({ inchis: true, varfuri: v.map(([x, y]) => ({ p: { x, y }, s: LINIE })) });
const caleDin = (v: readonly { x: number; y: number }[]): Contur => ({ inchis: false, varfuri: v.map((p) => ({ p, s: LINIE })) });
const caleXY = (...v: [number, number][]): Contur => caleDin(v.map(([x, y]) => ({ x, y })));

/** Eșantionajul dens: un punct al căii, din 4 000 pe fiecare coardă, la peste 1e-6 de margine și înăuntru. */
/** Judecata unui punct, în eșantionajul dens: înăuntru și la peste 1e-6 de margine. */
type Judecata = (m: { x: number; y: number }) => boolean;
/** Judecata aplicației (`distantaLaContur`, `inRegiune`), doar pentru lentilele din cubice. */
const judecataAplicatiei = (c: Contur): Judecata => (m) => distantaLaContur(m, c) > 1e-6 && inRegiune(m, [c]);
/** Judecata probei pe un poligon (recenzia lui 17.D↑b-3, mărunțișul 3): par-impar și distanța exactă la fiecare latură. */
function judecataPoligonului(v: readonly { x: number; y: number }[]): Judecata {
  return (m) => {
    let par = false, d = Infinity;
    for (let k = 0; k < v.length; k++) {
      const a = v[k]!, b = v[(k + 1) % v.length]!;
      if ((a.y > m.y) !== (b.y > m.y) && m.x < a.x + ((m.y - a.y) * (b.x - a.x)) / (b.y - a.y)) par = !par;
      const dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy;
      const t = l2 === 0 ? 0 : Math.max(0, Math.min(1, ((m.x - a.x) * dx + (m.y - a.y) * dy) / l2));
      d = Math.min(d, Math.hypot(m.x - a.x - t * dx, m.y - a.y - t * dy));
    }
    return par && d > 1e-6;
  };
}
/** Judecata probei pe un cerc: distanța la centru. */
const judecataCercului = (cx: number, cy: number, raza: number): Judecata => (m) => raza - Math.hypot(m.x - cx, m.y - cy) > 1e-6;

/** Eșantionajul dens: 4 000 de puncte pe fiecare coardă a căii, judecate fiecare; cele de pe margine nu taie. */
function taieInDens(cale: readonly { x: number; y: number }[], judeca: Judecata): boolean {
  for (let k = 1; k < cale.length; k++) {
    const a = cale[k - 1]!, b = cale[k]!;
    for (let j = 1; j < 4000; j++) {
      if (judeca({ x: a.x + ((b.x - a.x) * j) / 4000, y: a.y + ((b.y - a.y) * j) / 4000 })) return true;
    }
  }
  return false;
}

test('ordinea tăierii: o cale care intră în piesă, apoi merge pe o latură, e înăuntru în ambele sensuri (recenzia 47614420078)', () => {
  // S: o coloană în stânga și un pătrat sus-dreapta; calea (45, 50) → (95, 50) e înăuntru pe x ∈ (45, 50), apoi pe latura
  // (50, 50)–(100, 50). Și oglinda ei, cu interiorul sub latură.
  const S = poligon([0, 0], [50, 0], [50, 50], [100, 50], [100, 100], [0, 100]);
  const oglinda = poligon([0, 100], [50, 100], [50, 50], [100, 50], [100, 0], [0, 0]);
  for (const [ce, c] of [['S', S], ['oglinda', oglinda]] as const) {
    assert.deepEqual(ordineTaiere([c, caleXY([45, 50], [95, 50])]), [1, 0], `${ce}, de la stânga`);
    assert.deepEqual(ordineTaiere([c, caleXY([95, 50], [45, 50])]), [1, 0], `${ce}, de la dreapta`);
    // Doar pe latură (fără bucata dinăuntru): pe margine, deci nu taie.
    assert.deepEqual(ordineTaiere([c, caleXY([55, 50], [95, 50])]), [0, 1], `${ce}, doar pe latură`);
    assert.deepEqual(ordineTaiere([c, caleXY([95, 50], [55, 50])]), [0, 1], `${ce}, doar pe latură, invers`);
  }
});

test('ordinea tăierii, pe proprietăți: aceeași judecată pe cale și pe inversa ei, și cât un eșantionaj dens (recenzia 47614420078)', () => {
  // Poligoane și cercuri la întâmplare, pe grila de 0,5 mm, și căi prin vârfurile lor, prin mijloacele laturilor (deci și
  // de-a lungul laturilor) și prin puncte oarecare ale grilei. Eșantionajul dens judecă poligoanele și cercurile cu funcțiile
  // probei, nu cu ale aplicației; doar lentilele din cubice (un caz din cinci) trec prin `distantaLaContur` și `inRegiune`.
  let s = 20261206;
  const r = (): number => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
  const intreg = (a: number, b: number): number => a + Math.floor(r() * (b - a + 1));
  let inauntru = 0, afara = 0, peMargine = 0;
  for (let caz = 0; caz < 300; caz++) {
    let c: Contur;
    let judeca: Judecata;
    let repere: { x: number; y: number }[];
    if (caz % 5 === 4) {
      const cx = intreg(2, 6), cy = intreg(2, 6), raza = intreg(1, 3);
      c = conturCerc(cx, cy, raza);
      judeca = judecataCercului(cx, cy, raza);
      repere = [{ x: cx - raza, y: cy }, { x: cx + raza, y: cy }, { x: cx, y: cy - raza }, { x: cx, y: cy + raza }, { x: cx, y: cy }];
    } else if (caz % 5 === 3) {
      // O lentilă din două cubice, între (x0, y) și (x1, y), umflată cu h în sus și în jos (vârful la 3h/4).
      const x0 = intreg(0, 3), x1 = intreg(4, 7), y = intreg(2, 5), h = intreg(1, 4);
      c = { inchis: true, varfuri: [
        { p: { x: x0, y }, s: { tip: 'C', c1: { x: x0 + 1, y: y + h }, c2: { x: x1 - 1, y: y + h } } },
        { p: { x: x1, y }, s: { tip: 'C', c1: { x: x1 - 1, y: y - h }, c2: { x: x0 + 1, y: y - h } } },
      ] };
      judeca = judecataAplicatiei(c);
      repere = [{ x: x0, y }, { x: x1, y }, { x: (x0 + x1) / 2, y: y + 0.75 * h }, { x: (x0 + x1) / 2, y: y - 0.75 * h },
        { x: (x0 + x1) / 2, y }];
    } else {
      const n = intreg(3, 7);
      const v = Array.from({ length: n }, () => ({ x: intreg(0, 12) / 2, y: intreg(0, 12) / 2 }));
      c = { inchis: true, varfuri: v.map((p) => ({ p, s: LINIE })) };
      judeca = judecataPoligonului(v);
      repere = [...v, ...v.map((p, k) => ({ x: (p.x + v[(k + 1) % n]!.x) / 2, y: (p.y + v[(k + 1) % n]!.y) / 2 }))];
    }
    const puncte: { x: number; y: number }[] = [];
    for (let k = intreg(2, 4); k > 0; k--) {
      const p = r() < 0.7 ? repere[intreg(0, repere.length - 1)]! : { x: intreg(-2, 14) / 2, y: intreg(-2, 14) / 2 };
      const ultim = puncte[puncte.length - 1];
      if (!ultim || ultim.x !== p.x || ultim.y !== p.y) puncte.push(p);
    }
    if (puncte.length < 2) continue;
    const dus = ordineTaiere([c, caleDin(puncte)])[0] === 1;
    const intors = ordineTaiere([c, caleDin([...puncte].reverse())])[0] === 1;
    const dens = taieInDens(puncte, judeca);
    const unde = `cazul ${String(caz)}: ${JSON.stringify(c.varfuri.map((x) => x.p))} / ${JSON.stringify(puncte)}`;
    assert.equal(dus, intors, `${unde}: alt rezultat pe inversă`);
    assert.equal(dus, dens, `${unde}: alt rezultat decât eșantionajul dens`);
    if (dus) inauntru++; else afara++;
    if (!dus && puncte.some((p) => distantaLaContur(p, c) <= 1e-9)) peMargine++;
  }
  // Martorii: și căi înăuntru, și afară, și căi afară cu un capăt pe margine.
  assert.ok(inauntru > 50 && afara > 50 && peMargine > 10, `${String(inauntru)} înăuntru, ${String(afara)} afară, ${String(peMargine)} pe margine`);
});

test('ordinea tăierii: munca unei căi deschise intră în buget, socotită după ce face judecata (recenzia 47614420078)', () => {
  // O cale de 2 000 de vârfuri pe trei sferturi dintr-un cerc de rază 200 și, în cutia ei, departe de ea, 40 de pătrățele.
  const n = 2000;
  const arcLung: Contur = { inchis: false, varfuri: Array.from({ length: n }, (_v, k) => {
    const u = (1.5 * Math.PI * k) / (n - 1);
    return { p: { x: 200 + 200 * Math.cos(u), y: 200 + 200 * Math.sin(u) }, s: LINIE };
  }) };
  const mici = Array.from({ length: 40 }, (_v, k) => conturDreptunghi(120 + 4 * k, 200, 3, 3));
  const c = [arcLung, ...mici];
  // Cu bugetul întreg: nimic nu e în nimic, deci ordinea dată.
  assert.deepEqual(ordineTaiere(c), c.map((_x, k) => k));
  // Cu bugetul doar pentru perechi (41 × 41) și încă 1 000: munca corzilor îl trece, deci rezerva, după aria cutiei.
  assert.deepEqual(ordineTaiere(c, 41 * 41 + 1000), [...mici.map((_m, k) => k + 1), 0]);
  // Toată munca: 41 × 41 de perechi și, pe fiecare pătrățel, o unitate pe fiecare din cele 1 999 de corzi (cutia ei e în
  // afara cutiei pătrățelului, deci atât): 1 681 + 40 × 1 999 = 81 641. Cu o unitate mai puțin, rezerva.
  assert.deepEqual(ordineTaiere(c, 81_641), c.map((_x, k) => k));
  assert.deepEqual(ordineTaiere(c, 81_640), [...mici.map((_m, k) => k + 1), 0]);
  // Pe hârtie, o coardă care chiar trece prin contur: pătratul (0, 0)–(10, 10) și calea (−5, 5) → (15, 5) → (15, 30), cu cutia
  // mai mare decât a pătratului (rezerva ar pune-o după el). Pătratul: 2 perechi. Calea, cu pătratul: perechea 1, coarda 1
  // (cutia), atingerile 4 (x = 0 și x = 10, deci t = 0,25 și 0,75), bucata [0; 0,25] 2 × 4 (afară), bucata [0,25; 0,75] 2 × 4
  // (înăuntru: gata); cu ea însăși, 1. În total 25.
  const patrat = conturDreptunghi(0, 0, 10, 10);
  const zigzag = caleXY([-5, 5], [15, 5], [15, 30]);
  assert.deepEqual(ordineTaiere([patrat, zigzag], 25), [1, 0]);
  assert.deepEqual(ordineTaiere([patrat, zigzag], 24), [0, 1]);
});

test('culorile: tăierea roșie, marcarea albastră, gravarea neagră, diferite între ele (ADR 0390 §3)', () => {
  assert.deepEqual(CULORI_LASER, { TAIERE: '#ff0000', MARCARE: '#0000ff', GRAVARE: '#000000' });
  assert.equal(new Set(Object.values(CULORI_LASER)).size, 3);
});

test('SVG-ul laserului: un grup pe strat, în ordinea gravare, marcare, tăiere, cu culoarea și pe fiecare formă; fără umplere', () => {
  const f = exportaLaser(doc(CORPUS_LASER), 0, 'svg');
  assert.equal(f.nume, 'cncvs2-laser-foaia-1.svg');
  assert.equal(f.tip, 'image/svg+xml');
  assert.deepEqual([f.entitati, f.straturi], [22, 3]);
  const grupuri = [...f.text.matchAll(/<g id="([A-Z_]+)"[^>]* fill="none" stroke="(#[0-9a-f]{6})"/g)].map((m) => [m[1], m[2]]);
  assert.deepEqual(grupuri, [['GRAVARE', '#000000'], ['MARCARE', '#0000ff'], ['TAIERE', '#ff0000']]);
  // Fiecare formă își poartă culoarea (un program de laser care nu moștenește stilul grupului o vede la fel).
  const forme = [...f.text.matchAll(/<(circle|path) [^>]*\/>/g)].map((m) => m[0]);
  assert.equal(forme.length, 22);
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
    'CIRCLE:TAIERE', 'LWPOLYLINE:TAIERE', 'LWPOLYLINE:TAIERE', 'LWPOLYLINE:TAIERE', 'LWPOLYLINE:TAIERE', 'LWPOLYLINE:TAIERE',
    'LWPOLYLINE:TAIERE', 'CIRCLE:TAIERE', 'LWPOLYLINE:TAIERE', 'LWPOLYLINE:TAIERE', 'LWPOLYLINE:TAIERE',
    'LWPOLYLINE:TAIERE', 'LWPOLYLINE:TAIERE', 'CIRCLE:TAIERE', 'LWPOLYLINE:TAIERE', 'LWPOLYLINE:TAIERE', 'LWPOLYLINE:TAIERE',
    'LWPOLYLINE:TAIERE',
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
