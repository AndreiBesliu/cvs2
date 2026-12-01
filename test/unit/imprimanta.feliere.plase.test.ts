/**
 * Piesele Easy 3Draw la imprimantă, partea pură (ADR 0342, felia 3.Cu-1), pe hârtie:
 * - treptele plasei pe straturile feliatorului: primul strat de grosimea `strat1`, apoi câte `strat`;
 * - consola judecată între treptele vecine (ce face `treptePrint`, fără să taie plasa a doua oară): o treaptă care iese din
 *   cea de dedesubt lărgită cu toleranța, ori care stă peste un gol;
 * - benzile date feliatorului „așa cum sunt” (nu „piesa minus treptele terminate sub ea”, ADR 0191): stratul la care începe
 *   fiecare, câte straturi are piesa;
 * - piesa de imprimat dintr-o listă de trepte, cu toleranța de 1,5 straturi (0,3 mm pe un strat de 0,2, ca la 3.Cs);
 * - felierea unei astfel de piese: o singură bandă dă același fișier ca piesa simplă, octet cu octet; turnul pe bază are
 *   pereții benzii lui;
 * - așezarea pieselor pe pat: rânduri, cu spațiul dintre ele, grupul centrat, sau „nu încape”.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { arieCuSemn, type Contur } from '../../src/geom/contur.ts';
import { conturDreptunghi } from '../../src/geom/conturBaza.ts';
import { cutieContur, uneste, CUTIE_GOALA, type Cutie } from '../../src/geom/cutie.ts';
import { feliaza, setariImplicite, type PiesaPlata } from '../../src/cam/feliere/index.ts';
import { aseazaPePat, piesaDinTrepte, pieseDinPlase, spatiuPiese, TOLERANTA_STRATURI } from '../../src/cam/feliere/plase.ts';
import { benziDate } from '../../src/cam/feliere/trepte.ts';
import { consolaIntre, largesteCuOffset, treptePrint } from '../../src/model3d/consola.ts';
import { trepte, type Treapta3D } from '../../src/model3d/sectiuni.ts';
import { aproape, cutie } from './ajutor-sectiuni.ts';

const DATA = '2026-11-30 at 22:00:00';
const S = setariImplicite('pla', '0.20');
const treapta = (z0: number, z1: number, c: Contur): Treapta3D => ({ z0, z1, contururi: [c], arie: Math.abs(arieCuSemn(c)) });

/** Baza 20 × 20 × 0,3 cu un turn 10 × 10 până la 1,3, suprapus puțin peste ea (ca piesele motorului). */
const turn = (): Float64Array => new Float64Array([...cutie(0, 0, 0, 20, 20, 0.3), ...cutie(5, 5, 0.25, 15, 15, 1.3)]);

test('treptele cu primul strat de 0,3: [0; 0,3], apoi câte 0,2; turnul pe bază face două trepte, la 0,3, din 6 straturi', () => {
  const r = trepte(turn(), { strat: 0.2, strat1: 0.3 });
  assert.ok(r.ok);
  assert.equal(r.straturi, 6);
  assert.equal(r.trepte.length, 2);
  aproape(r.trepte[0]!.z0, 0); aproape(r.trepte[0]!.z1, 0.3); aproape(r.trepte[0]!.arie, 400);
  aproape(r.trepte[1]!.z0, 0.3); aproape(r.trepte[1]!.z1, 1.3); aproape(r.trepte[1]!.arie, 100);
  // fără `strat1`, primul strat are 0,2: mijlocul celui de-al doilea (0,3) e pe fața de sus a bazei, deci e deasupra ei
  const v = trepte(turn(), { strat: 0.2 });
  assert.ok(v.ok);
  assert.equal(v.straturi, 7);
  aproape(v.trepte[0]!.z1, 0.2); aproape(v.trepte[1]!.z0, 0.2);
  // o plasă mai joasă decât primul strat: un singur strat
  const jos = trepte(new Float64Array(cutie(0, 0, 0, 5, 5, 0.15)), { strat: 0.2, strat1: 0.3 });
  assert.ok(jos.ok && jos.straturi === 1 && jos.trepte.length === 1);
  aproape(jos.trepte[0]!.z1, 0.15);
});

test('consola între trepte, pe hârtie: o treaptă care iese 0,1 trece; una care iese 1 mm, cu aria din afara lărgirii; golul dintre trepte', () => {
  const jos = treapta(0, 1, conturDreptunghi(0, 0, 10, 10));
  const o = { strat: 0.2, toleranta: 0.3, largeste: largesteCuOffset } as const;
  const putin = consolaIntre([jos, treapta(1, 2, conturDreptunghi(-0.1, -0.1, 10.2, 10.2))], o);
  assert.ok(putin.ok && putin.consola === null);
  const mult = consolaIntre([jos, treapta(1, 2, conturDreptunghi(-1, -1, 12, 12))], o);
  assert.ok(mult.ok && mult.consola !== null);
  aproape(mult.consola.z, 1.1);
  // pătratul lărgit cu 0,3, cu colțurile rotunde: 100 + 4 · 10 · 0,3 + π · 0,3²
  aproape(mult.consola.arie, 144 - (100 + 12 + Math.PI * 0.09), 1e-6);
  const gol = consolaIntre([jos, treapta(1.4, 2, conturDreptunghi(2, 2, 4, 4))], o);
  assert.ok(gol.ok && gol.consola !== null);
  aproape(gol.consola.z, 1.5);
  // o singură treaptă, sau niciuna: fără consolă
  assert.ok(consolaIntre([jos], o).ok && consolaIntre([], o).ok);
});

test('treptePrint cu primul strat: aceleași trepte ca `trepte`, cu consola treptelor vecine', () => {
  const r = treptePrint(turn(), { strat: 0.2, strat1: 0.3, toleranta: 0.3 });
  assert.ok(r.ok && r.consola === null && r.straturi === 6 && r.trepte.length === 2);
  // turnul întors (turnul jos, baza sus): baza iese din turn cu 5 mm, pe stratul de deasupra lui
  const intors = new Float64Array([...cutie(5, 5, 0, 15, 15, 1.05), ...cutie(0, 0, 1, 20, 20, 1.3)]);
  const c = treptePrint(intors, { strat: 0.2, strat1: 0.3, toleranta: 0.3 });
  assert.ok(c.ok && c.consola !== null);
  aproape(c.consola.z, 1.2);
});

test('benzile date feliatorului: stratul la care începe fiecare și câte straturi are piesa; z-ul plasei nu contează', () => {
  const A = [conturDreptunghi(0, 0, 20, 20)], B = [conturDreptunghi(5, 5, 10, 10)], C = [conturDreptunghi(7, 7, 6, 6)];
  const b = benziDate([{ z0: 0, z1: 1, contururi: A }, { z0: 1, z1: 2, contururi: B }], S);
  assert.ok(typeof b !== 'string', String(b));
  assert.deepEqual(b.inceput, [1, 6]);
  assert.equal(b.n, 10);
  assert.equal(b.regiuni[0], A); assert.equal(b.regiuni[1], B);
  // aceeași piesă, la 5 mm deasupra mesei: aceleași benzi
  const sus = benziDate([{ z0: 5, z1: 6, contururi: A }, { z0: 6, z1: 7, contururi: B }], S);
  assert.ok(typeof sus !== 'string' && sus.n === 10 && sus.inceput[1] === 6);
  // o fâșie deasupra, sub jumătate de strat (rotunjirea feliatorului): pleacă
  const fasie = benziDate([{ z0: 0, z1: 1, contururi: A }, { z0: 1, z1: 2, contururi: B }, { z0: 2, z1: 2.05, contururi: C }], S);
  assert.ok(typeof fasie !== 'string' && fasie.n === 10 && fasie.regiuni.length === 2);
  // o bandă din mijloc care nu ține un strat întreg: benzile nu sunt pe straturile feliatorului
  assert.equal(typeof benziDate([{ z0: 0, z1: 1, contururi: A }, { z0: 1, z1: 1.05, contururi: B }, { z0: 1.05, z1: 2, contururi: C }], S), 'string');
  assert.equal(typeof benziDate([], S), 'string');
});

test('piesa de imprimat din trepte: contururile primei trepte, înălțimea de la masă, benzile; consola după 1,5 straturi', () => {
  assert.equal(TOLERANTA_STRATURI, 1.5);
  const t = [treapta(0, 1, conturDreptunghi(0, 0, 10, 10)), treapta(1, 2, conturDreptunghi(-0.2, -0.2, 10.4, 10.4))];
  const p = piesaDinTrepte({ id: 'p0', nume: 'Rotita_id_0_copy_0', eticheta: 'Rotiță' }, t, S);
  assert.ok(p.ok);
  assert.equal(p.piesa.contururi, t[0]!.contururi);
  aproape(p.piesa.inaltime, 2);
  assert.equal(p.piesa.benzi?.length, 2);
  // la 0,08 (toleranța 0,12), aceeași ieșire de 0,2 e consolă
  const fin = setariImplicite('pla', '0.08');
  const q = piesaDinTrepte({ id: 'p0', nume: 'x', eticheta: 'Rotiță' }, t, fin);
  assert.ok(!q.ok && q.motiv === 'consola');
  aproape(q.z, 1 + fin.strat / 2);
  const g = piesaDinTrepte({ id: 'p0', nume: 'x', eticheta: 'x' }, [t[0]!, treapta(1.6, 2, conturDreptunghi(2, 2, 4, 4))], S);
  assert.ok(!g.ok && g.motiv === 'consola');
  const n = piesaDinTrepte({ id: 'p0', nume: 'x', eticheta: 'x' }, [], S);
  assert.ok(!n.ok && n.motiv === 'gol');
  // treptele unei plase care nu stă pe masă (z de la 5): înălțimea și consola, de la masă
  const sus = t.map((x) => ({ ...x, z0: x.z0 + 5, z1: x.z1 + 5 }));
  const ps = piesaDinTrepte({ id: 'p0', nume: 'x', eticheta: 'x' }, sus, S);
  assert.ok(ps.ok);
  aproape(ps.piesa.inaltime, 2);
  const qs = piesaDinTrepte({ id: 'p0', nume: 'x', eticheta: 'x' }, sus, fin);
  assert.ok(!qs.ok && qs.motiv === 'consola');
  aproape(qs.z, 1 + fin.strat / 2);
});

test('felierea: o singură bandă dă fișierul piesei simple, octet cu octet; turnul pe bază are pereții benzii lui, din 7 straturi', () => {
  const baza = conturDreptunghi(50, 50, 20, 20), turnC = conturDreptunghi(55, 55, 10, 10);
  const simpla: PiesaPlata = { id: 'i0', nume: 'Placa_id_0_copy_0', eticheta: 'Placă', contururi: [baza], inaltime: 1.4 };
  const cuBanda: PiesaPlata = { ...simpla, benzi: [{ z0: 0, z1: 1.4, contururi: [baza] }] };
  const a = feliaza([simpla], S, { data: DATA }), b = feliaza([cuBanda], S, { data: DATA });
  assert.ok(a.gcode && b.gcode);
  assert.equal(b.gcode.text, a.gcode.text);
  const t: PiesaPlata = { ...simpla, benzi: [{ z0: 0, z1: 0.4, contururi: [baza] }, { z0: 0.4, z1: 1.4, contururi: [turnC] }] };
  const r = feliaza([t], S, { data: DATA });
  assert.ok(r.gcode, JSON.stringify(r.avertismente));
  assert.equal(r.gcode.straturi, 7);
  const ext = (k: number): Cutie => r.cai(k).filter((c) => c.rol === 'exterior').reduce((x, c) => {
    for (let i = 0; i < c.p.length; i += 2) x = uneste(x, { minX: c.p[i]!, minY: c.p[i + 1]!, maxX: c.p[i]!, maxY: c.p[i + 1]! });
    return x;
  }, CUTIE_GOALA);
  // pe al doilea strat (0,2–0,4), peretele exterior e al bazei; pe al cincilea, al turnului (cu jumătate de linie înăuntru)
  const k2 = ext(2), k5 = ext(5);
  assert.ok(k2.minX < 51 && k2.maxX > 69, JSON.stringify(k2));
  assert.ok(k5.minX > 55 && k5.minX < 56 && k5.maxX < 65 && k5.maxX > 64, JSON.stringify(k5));
});

test('așezarea pe pat: rânduri cu spațiul cerut, grupul centrat; ce nu încape se spune', () => {
  const piesa = (id: string, x: number, y: number, w: number, h: number): PiesaPlata => {
    const c = conturDreptunghi(x, y, w, h);
    return { id, nume: id, eticheta: id, contururi: [c], inaltime: 1, benzi: [{ z0: 0, z1: 1, contururi: [c] }] };
  };
  const piese = [piesa('a', 100, 100, 20, 20), piesa('b', -50, 7, 30, 10), piesa('c', 0, 0, 20, 20)];
  const r = aseazaPePat(piese, [220, 220], 5);
  assert.ok(r.incape);
  assert.equal(r.piese.length, 3);
  const cutii = r.piese.map((p) => (p.benzi ?? []).flatMap((b) => b.contururi).concat(p.contururi).reduce((x, c) => uneste(x, cutieContur(c)), CUTIE_GOALA));
  for (let i = 0; i < cutii.length; i++) {
    for (let j = i + 1; j < cutii.length; j++) {
      const A = cutii[i]!, B = cutii[j]!;
      const dx = Math.max(B.minX - A.maxX, A.minX - B.maxX), dy = Math.max(B.minY - A.maxY, A.minY - B.maxY);
      assert.ok(Math.max(dx, dy) >= 5 - 1e-9, `${i}, ${j}: ${dx}, ${dy}`);
    }
  }
  const g = cutii.reduce(uneste, CUTIE_GOALA);
  aproape((g.minX + g.maxX) / 2, 110); aproape((g.minY + g.maxY) / 2, 110);
  aproape(r.latime, g.maxX - g.minX); aproape(r.adancime, g.maxY - g.minY);
  // benzile se mută odată cu piesa: prima bandă rămâne conturul piesei
  for (const p of r.piese) assert.equal(p.benzi?.[0]?.contururi[0], p.contururi[0]);
  // patru piese de 60 × 20 pe 210 mm utili: trei pe primul rând, a patra pe al doilea, tot în pat
  const rand = aseazaPePat(['p', 'q', 'r', 's'].map((id) => piesa(id, 0, 0, 60, 20)), [220, 220], 5);
  assert.ok(rand.incape);
  aproape(rand.latime, 190); aproape(rand.adancime, 45);
  const mare = aseazaPePat([piesa('m', 0, 0, 300, 10)], [220, 220], 5);
  assert.ok(!mare.incape);
  // spațiul dintre piese: cât două brim-uri și 5 mm, fără brim doar 5
  assert.equal(spatiuPiese(S), 2 * S.latimeBrim + 5);
  assert.equal(spatiuPiese({ ...S, brim: 'nu' }), 5);
});

test('piesele din Easy 3Draw (3.Cu-2): bucățile, numele obiectelor, așezarea; cele cu consolă, deoparte, cu z-ul lor', () => {
  const rotita = [treapta(0, 2, conturDreptunghi(0, 0, 10, 10))];
  const caramida = [treapta(0, 1, conturDreptunghi(0, 0, 10, 10)), treapta(1, 2, conturDreptunghi(-3, -3, 16, 16))];
  const r = pieseDinPlase([
    { nume: 'Rotiță', bucati: 3, trepte: rotita },
    { nume: 'Cărămidă', bucati: 2, trepte: caramida },
    { nume: 'Goală', bucati: 1, trepte: [] },
  ], S, [220, 220]);
  assert.equal(r.alese.piese.length, 3);
  assert.deepEqual(r.alese.piese.map((p) => p.eticheta), ['Rotiță 1', 'Rotiță 2', 'Rotiță 3']);
  assert.deepEqual(r.alese.piese.map((p) => p.nume), ['Rotita_id_0_copy_0', 'Rotita_id_1_copy_0', 'Rotita_id_2_copy_0']);
  assert.ok(r.alese.incape);
  assert.equal(r.refuzate.length, 2);
  const c = r.refuzate[0]!;
  assert.ok(c.nume === 'Cărămidă' && c.bucati === 2 && c.motiv === 'consola');
  aproape(c.z, 1.1);
  assert.ok(r.refuzate[1]!.nume === 'Goală' && r.refuzate[1]!.motiv === 'gol');
  // o singură bucată: numele, fără număr
  const una = pieseDinPlase([{ nume: 'Stea', bucati: 1, trepte: rotita }], S, [220, 220]);
  assert.deepEqual(una.alese.piese.map((p) => p.eticheta), ['Stea']);
});
