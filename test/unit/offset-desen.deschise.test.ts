import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bandaDin, offsetSelectie, type Offset } from '../../src/app/offsetCalcul.ts';
import { arieCuSemn, type Contur } from '../../src/geom/contur.ts';
import type { FormaDoc } from '../../src/model/document.ts';
import { docDin, ID } from './ajutor-document.ts';

/**
 * Offsetul căilor deschise și colțurile ascuțite din desen (ADR 0186, felia 10.7↑b), pe hârtie: linia (0,0)–(50,10) dă pe
 * stânga și pe dreapta câte o linie paralelă la 5 mm, iar banda are aria 2·5·√2600 + 25π; L-ul (0,0)–(40,0)–(40,30) dă banda
 * de 700 + 25π, cu colțul exterior ascuțit (145, 15) și cel interior (135, 25) la „ca originalul”, fără ele la „rotunjite”;
 * vârful unui V cu sin(α) = 1/6 iese la 6 distanțe de colț (ca originalul, ascuțite cu limita 10) sau se taie drept la 4 (ascuțite,
 * limita 4); la fel triunghiul închis; calea cu cubice intră ca biarce; U-ul îngust și cârligul nu au bandă; relieful se
 * sare.
 */

const stoc = { latime: 400, inaltime: 300, grosime: 18 };
const L = (x: number, y: number) => ({ p: { x, y }, s: { tip: 'L' as const } });
const cale = (id: string, e: number, f: number, varfuri: ReturnType<typeof L>[], inchis = false) =>
  ({ id, forma: { tip: 'cale' as const, inchis, varfuri }, matrice: { ...ID, e, f } });

const linie = cale('l', 10, 150, [L(0, 0), L(50, 10)]);
const elL = cale('el', 100, 20, [L(0, 0), L(40, 0), L(40, 30)]);
// V: din (0, 0) spre (60, 0), apoi înapoi, la unghiul θ = 2α cu sin(α) = 1/6.
const sa = 1 / 6, ca = Math.sqrt(35) / 6, s2 = 2 * sa * ca, c2 = ca * ca - sa * sa;
const v = cale('v', 50, 100, [L(0, 0), L(60, 0), L(60 - 60 * c2, 60 * s2)]);
const tri = cale('t', 250, 200, [L(0, 0), L(60, -60 * sa / ca), L(60, 60 * sa / ca)], true);
const u = cale('u', 200, 50, [L(0, 0), L(30, 0), L(30, 4), L(0, 4)]);
// Cârligul: capătul se întoarce la 10 mm deasupra primei laturi; la 6 mm, partea dinăuntru a capătului se taie.
const h = cale('h', 300, 120, [L(0, 0), L(40, 0), L(40, 10), L(30, 10)]);
const cub = { id: 'k', forma: { tip: 'cale' as const, inchis: false, varfuri: [{ p: { x: 0, y: 0 }, s: { tip: 'C' as const, c1: { x: 20, y: 30 }, c2: { x: 40, y: -30 } } }, L(60, 0)] }, matrice: { ...ID, e: 20, f: 250 } };
const formaRelief: FormaDoc = { tip: 'relief', nx: 10, ny: 10, celula: 1, straturi: [] };
const relief = { id: 'rf', forma: formaRelief, matrice: { ...ID, e: 300, f: 250 } };
const doc = docDin(stoc, linie, elL, v, tri, u, h, cub, relief);

const reusit = (r: Offset | string): Offset => {
  assert.notEqual(typeof r, 'string', String(r));
  return r as Offset;
};
const aproape = (a: number, b: number, m: string, eps = 1e-6): void => { assert.ok(Math.abs(a - b) <= eps, `${m}: ${a} ≠ ${b}`); };
const areVarf = (c: Contur, x: number, y: number, eps = 1e-6): boolean => c.varfuri.some((w) => Math.hypot(w.p.x - x, w.p.y - y) <= eps);
const capete = (c: Contur) => [c.varfuri[0]!.p, c.varfuri.at(-1)!.p];

test('linia: pe stânga și pe dreapta, câte o linie paralelă la 5 mm, cu capetele pe normalele capetelor', () => {
  const n = { x: -10 / Math.sqrt(2600), y: 50 / Math.sqrt(2600) };
  for (const [parte, semn] of [['stanga', 1], ['dreapta', -1]] as const) {
    const r = reusit(offsetSelectie(doc, ['l'], 5, 'ca-originalul', 0, { deschise: parte }));
    assert.equal(r.contururi.length, 1, parte);
    const k = r.contururi[0]!;
    assert.equal(k.inchis, false, parte);
    const [a, b] = capete(k);
    aproape(a!.x, 10 + 5 * semn * n.x, `${parte} x0`); aproape(a!.y, 150 + 5 * semn * n.y, `${parte} y0`);
    aproape(b!.x, 60 + 5 * semn * n.x, `${parte} x1`); aproape(b!.y, 160 + 5 * semn * n.y, `${parte} y1`);
    assert.equal(r.forme[0]!.forma.tip === 'cale' && r.forme[0]!.forma.inchis, false, `${parte}: forma nouă e o cale deschisă`);
  }
});

test('linia: banda e închisă, cu aria 2·5·√2600 + 25π, în orice fel de colțuri (n-are colțuri)', () => {
  for (const colturi of ['ca-originalul', 'rotunjite', 'ascutite'] as const) {
    const r = reusit(offsetSelectie(doc, ['l'], 5, colturi));
    assert.equal(r.contururi.length, 1);
    assert.ok(r.contururi[0]!.inchis);
    aproape(arieCuSemn(r.contururi[0]!), 10 * Math.sqrt(2600) + 25 * Math.PI, `aria, ${colturi}`);
  }
  // Implicitul e banda; distanța negativă (spre interior) nu schimbă nimic pe o cale deschisă.
  aproape(arieCuSemn(reusit(offsetSelectie(doc, ['l'], -5, 'ca-originalul', 0, { deschise: 'banda' })).contururi[0]!), 10 * Math.sqrt(2600) + 25 * Math.PI, 'spre interior');
});

test('L-ul: banda de 700 + 25π; colțurile ascuțite la „ca originalul” și la ascuțite, racordate la „rotunjite”', () => {
  for (const colturi of ['ca-originalul', 'ascutite'] as const) {
    const k = reusit(offsetSelectie(doc, ['el'], 5, colturi)).contururi[0]!;
    aproape(arieCuSemn(k), 700 + 25 * Math.PI, `aria, ${colturi}`);
    assert.ok(areVarf(k, 145, 15), `${colturi}: colțul exterior (145, 15)`);
    assert.ok(areVarf(k, 135, 25), `${colturi}: colțul interior (135, 25)`);
  }
  const k = reusit(offsetSelectie(doc, ['el'], 5, 'rotunjite')).contururi[0]!;
  // Exteriorul pierde 25 − 25π/4, racordarea interiorului câștigă tot atât.
  aproape(arieCuSemn(k), 700 + 25 * Math.PI, 'aria, rotunjite');
  assert.ok(!areVarf(k, 145, 15) && !areVarf(k, 135, 25), 'rotunjite: fără colțuri ascuțite');
  // Pe partea dreaptă (exteriorul cotiturii), calea paralelă are colțul (145, 15).
  const dr = reusit(offsetSelectie(doc, ['el'], 5, 'ca-originalul', 0, { deschise: 'dreapta' })).contururi[0]!;
  assert.ok(!dr.inchis && areVarf(dr, 145, 15), 'dreapta: colțul prelungit');
  const drR = reusit(offsetSelectie(doc, ['el'], 5, 'rotunjite', 0, { deschise: 'dreapta' })).contururi[0]!;
  assert.ok(!areVarf(drR, 145, 15) && drR.varfuri.some((w) => w.s.tip === 'A'), 'dreapta, rotunjite: arcul de colț');
});

test('V-ul pe dreapta, d = 1: vârful la 6 distanțe (ca originalul, ascuțite cu limita 10), tăiat drept la 4 (limita 4)', () => {
  const V = { x: 110, y: 100 };
  const M = { x: V.x + Math.sqrt(35), y: V.y - 1 };
  for (const [colturi, limita] of [['ca-originalul', undefined], ['ascutite', 10]] as const) {
    const k = reusit(offsetSelectie(doc, ['v'], 1, colturi, 0, { deschise: 'dreapta', ...(limita ? { limita } : {}) })).contururi[0]!;
    assert.ok(areVarf(k, M.x, M.y), `${colturi}: vârful (${M.x}, ${M.y})`);
  }
  const k = reusit(offsetSelectie(doc, ['v'], 1, 'ascutite', 0, { deschise: 'dreapta', limita: 4 })).contururi[0]!;
  assert.ok(!areVarf(k, M.x, M.y), 'limita 4: vârful nu mai e');
  const A = { x: V.x + 23 / Math.sqrt(35), y: V.y - 1 };
  assert.ok(areVarf(k, A.x, A.y), `limita 4: tăietura pornește din (${A.x}, ${A.y})`);
  // Tăietura e perpendiculară pe bisectoare, la 4 de colț: și al doilea capăt e la 4 pe bisectoare.
  const w = { x: ca, y: -sa };
  const i = k.varfuri.findIndex((x) => Math.hypot(x.p.x - A.x, x.p.y - A.y) < 1e-6);
  const B = k.varfuri[i + 1]!.p;
  aproape((B.x - V.x) * w.x + (B.y - V.y) * w.y, 4, 'al doilea capăt, pe bisectoare');
});

test('triunghiul închis spre exterior, d = 1: vârful la (−6, 0) sau tăiat la x = −4, între (−4, ±2/√35)', () => {
  const o = { x: 250, y: 200 };
  for (const [colturi, opt] of [['ca-originalul', {}], ['ascutite', { limita: 10 }]] as const) {
    assert.ok(areVarf(reusit(offsetSelectie(doc, ['t'], 1, colturi, 0, opt)).contururi[0]!, o.x - 6, o.y), `${colturi}: vârful`);
  }
  const k = reusit(offsetSelectie(doc, ['t'], 1, 'ascutite')).contururi[0]!;
  assert.ok(!areVarf(k, o.x - 6, o.y), 'limita implicită (4): vârful nu mai e');
  assert.ok(areVarf(k, o.x - 4, o.y + 2 / Math.sqrt(35)) && areVarf(k, o.x - 4, o.y - 2 / Math.sqrt(35)), 'tăietura la x = −4');
  // Celelalte două colțuri (~80°) sunt sub limită: ascuțite, ca la original.
  const ref = reusit(offsetSelectie(doc, ['t'], 1)).contururi[0]!;
  const alte = ref.varfuri.filter((x) => Math.hypot(x.p.x - (o.x - 6), x.p.y - o.y) > 1e-6);
  for (const x of alte) assert.ok(areVarf(k, x.p.x, x.p.y), `colțul (${x.p.x}, ${x.p.y}) rămâne`);
});

test('calea cu o cubică intră ca biarce: banda și calea paralelă ies', () => {
  const b = reusit(offsetSelectie(doc, ['k'], 2));
  assert.ok(b.contururi[0]!.inchis && arieCuSemn(b.contururi[0]!) > 0);
  assert.ok(!reusit(offsetSelectie(doc, ['k'], 2, 'ca-originalul', 0, { deschise: 'stanga' })).contururi[0]!.inchis);
});

test('U-ul îngust (4 mm) nu are bandă la 5 mm; relieful se sare; doar relieful = fără contur', () => {
  assert.equal(offsetSelectie(doc, ['u'], 5), 'banda');
  assert.equal(typeof offsetSelectie(doc, ['u'], 1), 'object', 'la 1 mm, banda iese');
  // Cârligul la 6 mm: partea dinăuntru a capătului e tăiată (capătul ei nu mai stă pe normala capătului căii): fără bandă.
  assert.equal(offsetSelectie(doc, ['h'], 6), 'banda');
  assert.equal(typeof offsetSelectie(doc, ['h'], 4), 'object', 'la 4 mm, banda iese');
  const r = reusit(offsetSelectie(doc, ['l', 'rf'], 5));
  assert.equal(r.sarite, 1);
  assert.equal(r.forme.length, 1);
  assert.equal(offsetSelectie(doc, ['rf'], 5), 'fara-contur');
});

// Recenzia lui 10.7↑b: motivele numesc cauza, nu distanța sau sensul.
const opt8 = cale('opt', 100, 250, [L(0, 0), L(20, 0), L(10, 10), L(10, -10)]);
const vIngust = cale('vi', 150, 250, [L(0, 0), L(10, 0), L(0, 0.5)]);
const doc2 = docDin(stoc, opt8, vIngust, cale('dr', 200, 200, [L(0, 0), L(40, 0), L(40, 20), L(0, 20)], true));

test('o cale care se atinge singură: motivul „cale” (nu „altă distanță”), în orice fel; și lângă o formă închisă, nimic pe jumătate', () => {
  for (const deschise of ['banda', 'stanga', 'dreapta'] as const) {
    assert.equal(offsetSelectie(doc2, ['opt'], 2, 'ca-originalul', 0, { deschise }), 'cale', deschise);
  }
  assert.equal(offsetSelectie(doc2, ['dr', 'opt'], 2), 'cale', 'dreptunghiul cu o cale nepotrivită');
  assert.equal(typeof offsetSelectie(doc2, ['dr'], 2), 'object', 'dreptunghiul singur iese');
});

test('o parte fără loc pe Stânga: motivul căii deschise (nu „spre interior”); la Bandă, „bandă”', () => {
  assert.equal(offsetSelectie(doc2, ['vi'], 3, 'ca-originalul', 0, { deschise: 'stanga' }), 'nu-incape-deschisa');
  assert.equal(typeof offsetSelectie(doc2, ['vi'], 3, 'ca-originalul', 0, { deschise: 'dreapta' }), 'object', 'pe dreapta încape');
  assert.equal(offsetSelectie(doc2, ['vi'], 3), 'banda');
});

test('banda din părțile celei de-a doua încercări a motorului (|d| + 1e−4) nu se refuză', () => {
  const lin = (a: { x: number; y: number }, b: { x: number; y: number }): Contur => ({ inchis: false, varfuri: [{ p: a, s: { tip: 'L' } }, { p: b, s: { tip: 'L' } }] });
  const d = 5, e = d + 1e-4;
  const banda = bandaDin(lin({ x: 0, y: 0 }, { x: 50, y: 0 }), [lin({ x: 0, y: e }, { x: 50, y: e })], [lin({ x: 0, y: -e }, { x: 50, y: -e })], d);
  assert.ok(banda, 'banda iese');
  aproape(arieCuSemn(banda!), 100 * e + Math.PI * e * e, 'aria, cu raza a doua încercare', 1e-9);
  // O parte mutată mai mult decât a doua încercare (1e−3) e tot refuzată.
  assert.equal(bandaDin(lin({ x: 0, y: 0 }, { x: 50, y: 0 }), [lin({ x: 0, y: d + 1e-3 }, { x: 50, y: d + 1e-3 })], [lin({ x: 0, y: -d }, { x: 50, y: -d })], d), null);
});
