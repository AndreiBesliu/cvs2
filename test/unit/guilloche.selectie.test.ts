import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cutieContur } from '../../src/geom/cutie.ts';
import type { Document } from '../../src/model/document.ts';
import { OPTIUNI_SPIROGRAF } from '../../src/model/guilloche.ts';
import { guillocheSelectie, type OptiuniGuilloche } from '../../src/model/guillocheSelectie.ts';
import { incarca } from '../../src/model/incarcare.ts';
import { anuleaza, istoricNou } from '../../src/model/jurnal.ts';
import { elementeFoaie } from '../../src/model/lume.ts';
import { creeazaRegistru, ruleaza, stare } from '../../src/ui/actiuni.ts';
import { ACTIUNI_DOCUMENT, type ContextDocument } from '../../src/ui/actiuniDocument.ts';
import '../../src/ui/actiuniDocumentCalcul.ts';
import { punct } from '../oracles/guilloche.ts';
import { docDin, ID } from './ajutor-document.ts';

/**
 * Guilloche-ul din formele alese (ADR 0188 §4, §5, felia 10.9↑c), pe hârtie, pe o foaie de 300 × 200: fără formă, spirograful
 * stă în centrul foii (150, 100); cu un cerc R30 în (220, 60), în centrul lui, decupat la el; rozeta unui dreptunghi 20 × 4,
 * în jurul centrului lui sau al cercului ales al doilea.
 */

const stoc = { latime: 300, inaltime: 200, grosime: 18 };
const drept = (id: string, x: number, y: number, l: number, h: number) => ({ id, forma: { tip: 'dreptunghi' as const, latime: l, inaltime: h, razaColt: 0 }, matrice: { ...ID, e: x, f: y } });
const cerc = (id: string, x: number, y: number, r: number) => ({ id, forma: { tip: 'cerc' as const, raza: r }, matrice: { ...ID, e: x, f: y } });
const doc = (): Document => docDin(stoc, drept('m', 40, 40, 20, 4), cerc('c', 220, 60, 30), drept('z', 10, 150, 10, 10), drept('n', 215, 58, 40, 4), drept('q', 225, 58, 10, 4));
const reusit = (r: ReturnType<typeof guillocheSelectie>) => { assert.ok(r.ok, r.ok ? '' : r.motiv); return r as Extract<typeof r, { ok: true }>; };
const HIPO: OptiuniGuilloche = { fel: 'hipo', R: 50, r: 30, d: 20, rotire: 0, spirograf: OPTIUNI_SPIROGRAF };
const ROZ: OptiuniGuilloche = { fel: 'rozeta', n: 12, unghi: 360, scala: 1, rasucire: 0 };
const primul = (f: { varfuri: ReadonlyArray<{ p: { x: number; y: number } }> }) => f.varfuri[0]!.p;

test('spirograful fără formă aleasă stă în centrul foii: primul punct (R − r + d, 0) din (150, 100)', () => {
  const r = reusit(guillocheSelectie(doc(), 0, [], HIPO));
  assert.equal(r.cai, 1);
  assert.equal(r.decupat, false);
  const f = r.forme[0]!;
  assert.ok(f.tip === 'cale' && f.inchis);
  const p = primul(f as never), e = punct({ fel: 'hipo', R: 50, r: 30, d: 20, centru: { x: 150, y: 100 }, rotire: 0 }, 0);
  assert.ok(Math.hypot(p.x - e.x, p.y - e.y) < 1e-9);
  assert.ok(Math.abs(e.x - 190) < 1e-12 && e.y === 100, 'pe hârtie: (150 + 40, 100)');
});

test('spirograful cu un cerc ales: în centrul cercului, decupat la el (bucăți deschise, toate înăuntru)', () => {
  const r = reusit(guillocheSelectie(doc(), 0, ['c'], HIPO));
  assert.equal(r.decupat, true);
  assert.ok(r.cai > 1);
  for (const f of r.forme) {
    assert.ok(f.tip === 'cale' && !f.inchis);
    for (const v of (f as Extract<typeof f, { tip: 'cale' }>).varfuri) assert.ok(Math.hypot(v.p.x - 220, v.p.y - 60) <= 30 + 1e-6, `${v.p.x}, ${v.p.y}`);
  }
  // Un spirograf întreg în cerc (R − r + d = 25 < 30) rămâne o singură cale, închisă.
  const tot = reusit(guillocheSelectie(doc(), 0, ['c'], { ...HIPO, d: 5 }));
  assert.equal(tot.cai, 1);
  assert.ok(tot.forme[0]!.tip === 'cale' && tot.forme[0]!.inchis);
});

test('rozeta: în jurul centrului motivului (50, 42), sau al cercului ales al doilea, decupată la el', () => {
  const r = reusit(guillocheSelectie(doc(), 0, ['m'], ROZ));
  assert.equal(r.cai, 12);
  const k = r.forme.map((f) => cutieContur(f as never)).reduce((a, b) => ({ minX: Math.min(a.minX, b.minX), minY: Math.min(a.minY, b.minY), maxX: Math.max(a.maxX, b.maxX), maxY: Math.max(a.maxY, b.maxY) }));
  assert.ok(Math.abs((k.minX + k.maxX) / 2 - 50) < 1e-6 && Math.abs((k.minY + k.maxY) / 2 - 42) < 1e-6);
  // Motivul (40–60, 40–44) rotit în jurul cercului din (220, 60) rămâne tot afară: nimic.
  assert.deepEqual(guillocheSelectie(doc(), 0, ['m', 'c'], ROZ), { ok: false, motiv: 'gol' });
  // Dreptunghiul 215–255 × 58–62 trece de cerc (până la ~35 mm de centru): fiecare copie se taie la R30, în bucăți deschise.
  const d = reusit(guillocheSelectie(doc(), 0, ['n', 'c'], ROZ));
  assert.equal(d.decupat, true);
  assert.ok(d.cai >= 12);
  for (const f of d.forme) for (const v of (f as Extract<typeof f, { tip: 'cale' }>).varfuri) assert.ok(Math.hypot(v.p.x - 220, v.p.y - 60) <= 30 + 1e-6);
  // Dreptunghiul 225–235 × 58–62, tot în cerc, rotit în jurul centrului cercului (220, 60), nu al lui (230, 60): 12 copii
  // închise, cu cutia lor comună centrată în (220, 60).
  const q = reusit(guillocheSelectie(doc(), 0, ['q', 'c'], ROZ));
  assert.equal(q.cai, 12);
  const kq = q.forme.map((f) => cutieContur(f as never)).reduce((a, b) => ({ minX: Math.min(a.minX, b.minX), minY: Math.min(a.minY, b.minY), maxX: Math.max(a.maxX, b.maxX), maxY: Math.max(a.maxY, b.maxY) }));
  assert.ok(Math.abs((kq.minX + kq.maxX) / 2 - 220) < 1e-6 && Math.abs((kq.minY + kq.maxY) / 2 - 60) < 1e-6, `${kq.minX} ${kq.maxX}`);
});

test('refuzurile: prea multe alese, rozeta fără motiv, conturul compus sau deschis, valorile, nimic rămas', () => {
  const d = doc();
  assert.deepEqual(guillocheSelectie(d, 0, ['m', 'c'], HIPO), { ok: false, motiv: 'alese' });
  assert.deepEqual(guillocheSelectie(d, 0, [], ROZ), { ok: false, motiv: 'alese' });
  assert.deepEqual(guillocheSelectie(d, 0, ['m', 'z', 'c'], ROZ), { ok: false, motiv: 'alese' });
  assert.deepEqual(guillocheSelectie(d, 0, ['c'], { ...HIPO, r: 60 }), { ok: false, motiv: 'valori' });
  const deschis: Document = {
    ...d,
    piese: d.piese.map((p) => (p.id !== 'z' ? p : { ...p, radacina: { tip: 'element', id: 'e', matrice: { ...ID, e: 10, f: 150 }, forma: { tip: 'cale', inchis: false, varfuri: [{ p: { x: 0, y: 0 }, s: { tip: 'L' } }, { p: { x: 10, y: 0 }, s: { tip: 'L' } }] } } })),
  };
  assert.deepEqual(guillocheSelectie(deschis, 0, ['z'], HIPO), { ok: false, motiv: 'deschisa' });
  const compus: Document = {
    ...d,
    piese: d.piese.map((p) => (p.id !== 'c' ? p : { ...p, radacina: { tip: 'grup', id: 'g', matrice: { ...ID, e: 220, f: 60 }, copii: [
      { tip: 'element', id: 'e1', forma: { tip: 'cerc', raza: 30 }, matrice: { ...ID } },
      { tip: 'element', id: 'e2', forma: { tip: 'cerc', raza: 5 }, matrice: { ...ID } },
    ] } })),
  };
  assert.deepEqual(guillocheSelectie(compus, 0, ['c'], HIPO), { ok: false, motiv: 'compusa' });
  // Spirograful mult mai mare decât un pătrat mic din colț, cu centrul în pătrat: inelul (R − r − d = 10) ocolește pătratul 10 × 10.
  assert.deepEqual(guillocheSelectie(d, 0, ['z'], { ...HIPO, R: 80, r: 40, d: 30 }), { ok: false, motiv: 'gol' });
});

test('foaie.guilloche: o piesă nouă, grupată, fără operații, aleasă, într-un pas; formele alese rămân', () => {
  const R = creeazaRegistru(ACTIUNI_DOCUMENT, () => true);
  const d = doc();
  const r = reusit(guillocheSelectie(d, 0, ['c'], HIPO));
  let h = istoricNou(d);
  let s: readonly string[] = ['c'];
  const c: ContextDocument = { istoric: () => h, scrie: (n) => { h = n; }, selectie: () => s, selecteaza: (ids) => { s = ids; }, doarCitire: () => false };
  assert.deepEqual(stare(R, 'foaie.guilloche', c), { ok: false, motiv: 'motiv.nimic-ales' });
  assert.deepEqual(ruleaza(R, 'foaie.guilloche', { ...c, formeNoi: () => r.forme }), { ok: true });
  assert.equal(h.doc.foi[0]!.instante.length, 6);
  const p = h.doc.piese.find((x) => x.id === h.doc.foi[0]!.instante.find((i) => i.id === s[0])!.piesa)!;
  assert.deepEqual(p.operatii, []);
  assert.equal(p.radacina.tip, 'grup');
  assert.equal(elementeFoaie(h.doc, 0).filter((e) => e.instanta === s[0]).length, r.forme.length);
  assert.ok(incarca(JSON.parse(JSON.stringify(h.doc))).ok, 'documentul de după se redeschide');
  assert.equal(anuleaza(h).doc.foi[0]!.instante.length, 5);
});
