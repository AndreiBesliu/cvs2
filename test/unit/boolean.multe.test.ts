import { test } from 'node:test';
import assert from 'node:assert/strict';
import { arieCuSemn, type Contur } from '../../src/geom/contur.ts';
import { booleanSelectie, FORME_BOOLEAN_MAXIM, type FormaBoolean } from '../../src/model/boolean.ts';
import { chenarElement } from '../../src/model/forme.ts';
import { docDin, ID } from './ajutor-document.ts';

/**
 * Booleanul pe oricâte forme (ADR 0186), pe hârtie: patru bare 100 × 10 care fac o ramă: unirea e o singură formă cu o gaură
 * 80 × 80 (aria 3 600), în orice ordine a alegerii (și cu barele opuse, care nu se ating, alese primele); o placă 100 × 60 din
 * care se scad trei cercuri R5 dinăuntru: trei găuri, aria 6 000 − 75π; două cercuri suprapuse scăzute: o singură gaură; un
 * cerc care taie marginea: o crestătură; trei pătrate: intersecția e pătratul comun; formele care nu ating rezultatul rămân.
 */

const stoc = { latime: 400, inaltime: 300, grosime: 18 };
const drept = (id: string, x: number, y: number, latime: number, inaltime: number) => ({ id, forma: { tip: 'dreptunghi' as const, latime, inaltime, razaColt: 0 }, matrice: { ...ID, e: x, f: y } });
const cerc = (id: string, x: number, y: number, r: number) => ({ id, forma: { tip: 'cerc' as const, raza: r }, matrice: { ...ID, e: x, f: y } });
const aproape = (a: number, b: number, mesaj: string, eps = 1e-7): void => { assert.ok(Math.abs(a - b) <= eps, `${mesaj}: ${a} ≠ ${b}`); };
const contur = (f: FormaBoolean, forma = f.forma): Contur => chenarElement({ forma, matrice: { ...ID, e: f.x, f: f.y } });
const arie = (f: FormaBoolean): number => Math.abs(arieCuSemn(contur(f))) - f.gauri.reduce((s, g) => s + Math.abs(arieCuSemn(contur(f, g))), 0);
const reusit = (r: ReturnType<typeof booleanSelectie>) => { assert.notEqual(typeof r, 'string', String(r)); return r as Exclude<typeof r, string>; };

// Rama: jos (0,0)–(100,10), sus (0,90)–(100,100), stânga (0,0)–(10,100), dreapta (90,0)–(100,100).
const rama = [drept('jos', 0, 0, 100, 10), drept('sus', 0, 90, 100, 10), drept('st', 0, 0, 10, 100), drept('dr', 90, 0, 10, 100)];

test('patru bare: unirea e o ramă cu o gaură 80 × 80, în orice ordine a alegerii', () => {
  const d = docDin(stoc, ...rama, drept('departe', 300, 200, 20, 20));
  for (const ordine of [['jos', 'sus', 'st', 'dr'], ['st', 'dr', 'jos', 'sus'], ['dr', 'jos', 'sus', 'st'], ['jos', 'sus', 'st', 'dr', 'departe']]) {
    const u = reusit(booleanSelectie(d, 0, ordine, 'reuniune'));
    assert.equal(u.forme.length, 1, ordine.join());
    const f = u.forme[0]!;
    assert.equal(f.gauri.length, 1, `o gaură (${ordine.join()})`);
    aproape(Math.abs(arieCuSemn(contur(f))), 10000, 'exteriorul');
    aproape(Math.abs(arieCuSemn(contur(f, f.gauri[0]!))), 6400, 'gaura');
    assert.deepEqual([...u.sterse].sort(), ['dr', 'jos', 'st', 'sus'], 'forma departe rămâne neatinsă');
  }
});

test('unirea: un cerc în gaura ramei rămâne separat; unul care atinge rama intră în ea', () => {
  const d = docDin(stoc, ...rama, cerc('mijloc', 50, 50, 5), cerc('pe-rama', 50, 10, 5));
  const u = reusit(booleanSelectie(d, 0, ['mijloc', 'jos', 'sus', 'st', 'dr'], 'reuniune'));
  assert.equal(u.forme.length, 1, 'doar rama se schimbă');
  assert.ok(!u.sterse.includes('mijloc'), 'cercul din gaură rămâne');
  // Și ales ultimul, după ce rama e deja închisă: tot separat (nu se lipește de ramă).
  const w = reusit(booleanSelectie(d, 0, ['jos', 'sus', 'st', 'dr', 'mijloc'], 'reuniune'));
  assert.equal(w.forme.length, 1);
  assert.ok(!w.sterse.includes('mijloc'), 'cercul din gaură rămâne și ales ultimul');
  aproape(Math.abs(arieCuSemn(contur(w.forme[0]!, w.forme[0]!.gauri[0]!))), 6400, 'gaura ramei, întreagă');
  const v = reusit(booleanSelectie(d, 0, ['jos', 'sus', 'st', 'dr', 'pe-rama'], 'reuniune'));
  assert.equal(v.forme.length, 1);
  // Jumătatea de sus a cercului (centrul pe marginea barei de jos) intră în gaură: gaura scade cu 12,5π.
  aproape(Math.abs(arieCuSemn(contur(v.forme[0]!, v.forme[0]!.gauri[0]!))), 6400 - 12.5 * Math.PI, 'gaura fără semicerc');
  assert.equal(booleanSelectie(docDin(stoc, drept('a', 0, 0, 10, 10), drept('b', 50, 0, 10, 10), drept('c', 0, 50, 10, 10)), 0, ['a', 'b', 'c'], 'reuniune'), 'disjuncte');
});

test('scăderea: din placă se scot trei cercuri dinăuntru (trei găuri), două suprapuse (o gaură), unul pe margine (crestătură)', () => {
  const d = docDin(stoc, drept('placa', 0, 0, 100, 60), cerc('c1', 20, 30, 5), cerc('c2', 50, 30, 5), cerc('c3', 80, 30, 5),
    cerc('d1', 20, 30, 5), cerc('d2', 25, 30, 5), cerc('m', 50, 0, 5), cerc('afara', 300, 200, 5));
  const s = reusit(booleanSelectie(d, 0, ['placa', 'c1', 'c2', 'c3'], 'diferenta'));
  assert.equal(s.forme.length, 1);
  assert.equal(s.forme[0]!.gauri.length, 3);
  aproape(arie(s.forme[0]!), 6000 - 75 * Math.PI, 'aria');
  assert.deepEqual(s.sterse, ['placa', 'c1', 'c2', 'c3']);
  // Două cercuri R5 la 5 mm: unirea lor (2·25π − lentila) e o singură gaură.
  const lentila = 2 * 25 * Math.acos(0.5) - 2.5 * Math.sqrt(75);
  const o = reusit(booleanSelectie(d, 0, ['placa', 'd1', 'd2'], 'diferenta'));
  assert.equal(o.forme[0]!.gauri.length, 1, 'o singură gaură');
  aproape(arie(o.forme[0]!), 6000 - (50 * Math.PI - lentila), 'aria cu gaura unită');
  const n = reusit(booleanSelectie(d, 0, ['placa', 'm', 'afara'], 'diferenta'));
  assert.equal(n.forme[0]!.gauri.length, 0, 'crestătura e pe contur');
  aproape(arie(n.forme[0]!), 6000 - 12.5 * Math.PI, 'aria cu crestătura');
  assert.deepEqual(n.sterse, ['placa', 'm'], 'cercul de departe rămâne');
  assert.equal(booleanSelectie(d, 0, ['placa', 'afara'], 'diferenta'), 'disjuncte');
  // Un cerc scăzut întâi, apoi altul care îl atinge: gaura crește (golurile se unesc).
  const u2 = reusit(booleanSelectie(d, 0, ['placa', 'd2', 'd1'], 'diferenta'));
  aproape(arie(u2.forme[0]!), 6000 - (50 * Math.PI - lentila), 'aceeași arie în altă ordine');
});

test('unirea: bara care închide rama atinge și un pătrat atârnat în gaura nouă: gaura pierde partea pătratului', () => {
  // Pătratul (40, 70)–(60, 95) intră 5 mm în bara de sus și 20 × 20 în gaură; jos, stânga, dreapta, pătratul, apoi sus.
  const d = docDin(stoc, ...rama, drept('q', 40, 70, 20, 25));
  const u = reusit(booleanSelectie(d, 0, ['jos', 'st', 'dr', 'q', 'sus'], 'reuniune'));
  assert.equal(u.forme.length, 1);
  assert.equal(u.forme[0]!.gauri.length, 1);
  aproape(Math.abs(arieCuSemn(contur(u.forme[0]!, u.forme[0]!.gauri[0]!))), 6000, 'gaura fără pătrat');
  assert.equal(u.sterse.length, 5);
});

test('scăderea: o formă care stă întreagă într-o gaură a piesei nu se socotește atinsă (rămâne)', () => {
  const d = docDin(stoc, drept('placa', 0, 0, 100, 60), cerc('mare', 50, 30, 20), cerc('mic', 50, 30, 5));
  const s = reusit(booleanSelectie(d, 0, ['placa', 'mare', 'mic'], 'diferenta'));
  assert.deepEqual(s.sterse, ['placa', 'mare'], 'cercul mic, din gaura cercului mare, rămâne');
  aproape(arie(s.forme[0]!), 6000 - 400 * Math.PI, 'aria');
});

test('scăderea: o bară care taie placa în două dă două forme', () => {
  const d = docDin(stoc, drept('placa', 0, 0, 100, 60), drept('bara', 45, -10, 10, 80));
  const s = reusit(booleanSelectie(d, 0, ['placa', 'bara'], 'diferenta'));
  assert.equal(s.forme.length, 2);
  aproape(s.forme.reduce((t, f) => t + arie(f), 0), 5400, 'aria rămasă');
});

test('intersecția a trei pătrate: pătratul comun; fără parte comună: refuz', () => {
  const d = docDin(stoc, drept('a', 0, 0, 20, 20), drept('b', 10, 5, 20, 20), drept('c', 5, 10, 20, 20), drept('z', 100, 100, 5, 5));
  const i = reusit(booleanSelectie(d, 0, ['a', 'b', 'c'], 'intersectie'));
  assert.equal(i.forme.length, 1);
  aproape(arie(i.forme[0]!), 100, 'pătratul (10,10)–(20,20)');
  assert.deepEqual(i.sterse, ['a', 'b', 'c']);
  assert.equal(booleanSelectie(d, 0, ['a', 'b', 'z'], 'intersectie'), 'nimic-comun');
});

test('intersecția cu conturul exterior al unei rame; mai puțin de două forme: refuz', () => {
  const d = docDin(stoc, ...rama, drept('patrat', -10, -10, 60, 60));
  const r = reusit(booleanSelectie(d, 0, ['jos', 'sus', 'st', 'dr'], 'reuniune'));
  assert.equal(r.forme.length, 1);
  // Rama e acum o formă cu o gaură: o pun în document și o intersectez cu pătratul (−10,−10)–(50,50): rămâne colțul ramei,
  // un L de 50 × 50 minus 40 × 40.
  const f = r.forme[0]!;
  const ramaDoc = { id: 'rama', forma: f.forma, matrice: { ...ID, e: f.x, f: f.y } };
  const s = reusit(booleanSelectie(docDin(stoc, ramaDoc, drept('patrat', -10, -10, 60, 60)), 0, ['rama', 'patrat'], 'intersectie'));
  aproape(s.forme.reduce((t, x) => t + arie(x), 0), 2500, 'exteriorul ramei (fără gaură, căci e doar conturul) ∩ pătrat');
  assert.equal(booleanSelectie(docDin(stoc, ...rama), 0, [], 'reuniune'), 'doua');
  assert.equal(FORME_BOOLEAN_MAXIM, 200);
});

test('plafonul: 201 de forme alese se refuză (`multe`), 200 se primesc', () => {
  // Pătrate 4 × 4 pe un rând, fiecare suprapus pe 2 mm cu următorul: unirea lor e o bară 2 · n + 2 × 4.
  const n = 201;
  const d = docDin({ latime: 1000, inaltime: 100, grosime: 18 }, ...Array.from({ length: n }, (_, k) => drept(`p${k}`, 2 * k, 10, 4, 4)));
  const ids = Array.from({ length: n }, (_, k) => `p${k}`);
  assert.equal(booleanSelectie(d, 0, ids, 'reuniune'), 'multe');
  const u = reusit(booleanSelectie(d, 0, ids.slice(0, 200), 'reuniune'));
  assert.equal(u.forme.length, 1);
  aproape(arie(u.forme[0]!), (2 * 200 + 2) * 4, 'bara');
});
