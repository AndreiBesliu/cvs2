import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cutieContur } from '../../src/geom/cutie.ts';
import { OPTIUNI_CHENAR } from '../../src/model/chenar.ts';
import { chenarSelectie } from '../../src/model/chenarSelectie.ts';
import type { Document } from '../../src/model/document.ts';
import { incarca } from '../../src/model/incarcare.ts';
import { anuleaza, istoricNou } from '../../src/model/jurnal.ts';
import { elementeFoaie } from '../../src/model/lume.ts';
import { creeazaRegistru, ruleaza, stare } from '../../src/ui/actiuni.ts';
import { ACTIUNI_DOCUMENT, type ContextDocument } from '../../src/ui/actiuniDocument.ts';
import '../../src/ui/actiuniDocumentCalcul.ts';
import { docDin, ID } from './ajutor-document.ts';

/**
 * Chenarul din formele alese (ADR 0187 §1, §6, felia 10.8↑b), pe hârtie: motivul 10 × 5, apoi (opțional) motivul de colț 4 × 4,
 * la urmă dreptunghiul 100 × 60 din (20, 20); în afară, fără colț, laturile se prelungesc pe bisectoare la 110 și 70, deci
 * 11, 7, 11, 7 motive (36), toate în banda [15, 125] × [15, 85]; cu motivul de colț, încă 4 forme, câte una în fiecare colț.
 * Acțiunea `foaie.chenar` pune formele într-o piesă nouă, grupată, fără operații, aleasă, într-un pas de anulare.
 */

const stoc = { latime: 300, inaltime: 200, grosime: 18 };
const drept = (id: string, x: number, y: number, l: number, h: number) => ({ id, forma: { tip: 'dreptunghi' as const, latime: l, inaltime: h, razaColt: 0 }, matrice: { ...ID, e: x, f: y } });
const doc = (): Document => docDin(stoc, drept('m', 200, 150, 10, 5), drept('k', 250, 150, 4, 4), drept('c', 20, 20, 100, 60), drept('z', 200, 20, 10, 10));
const reusit = (r: ReturnType<typeof chenarSelectie>) => { assert.ok(r.ok, r.ok ? '' : r.motiv); return r as Extract<typeof r, { ok: true }>; };

test('motivul, apoi conturul: 36 de motive pe 4 laturi, toate forme închise în banda chenarului', () => {
  const r = reusit(chenarSelectie(doc(), 0, ['m', 'c'], OPTIUNI_CHENAR));
  assert.equal(r.motive, 36);
  assert.equal(r.laturi, 4);
  assert.equal(r.colturi, 0);
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of r.forme) {
    assert.equal(f.tip, 'cale');
    if (f.tip !== 'cale') continue;
    assert.ok(f.inchis);
    const k = cutieContur({ inchis: true, varfuri: f.varfuri });
    minX = Math.min(minX, k.minX); minY = Math.min(minY, k.minY); maxX = Math.max(maxX, k.maxX); maxY = Math.max(maxY, k.maxY);
  }
  for (const [a, b] of [[minX, 15], [minY, 15], [maxX, 125], [maxY, 85]] as const) assert.ok(Math.abs(a - b) < 1e-6, `${a} ≠ ${b}`);
});

test('cu motivul de colț ales al doilea: încă 4 forme, câte una lângă fiecare colț, în afară', () => {
  const r = reusit(chenarSelectie(doc(), 0, ['m', 'k', 'c'], OPTIUNI_CHENAR));
  assert.equal(r.colturi, 4);
  const colturi = r.forme.slice(-4).map((f) => (f.tip === 'cale' ? cutieContur({ inchis: true, varfuri: f.varfuri }) : null));
  for (const [x, y] of [[20, 20], [120, 20], [120, 80], [20, 80]] as const) {
    assert.ok(colturi.some((k) => k && Math.abs((k.minX + k.maxX) / 2 - x) < 3 && Math.abs((k.minY + k.maxY) / 2 - y) < 3
      && (k.minX + k.maxX) / 2 !== x), `colțul (${x}, ${y})`);
  }
});

test('refuzurile: o singură formă, patru, conturul cu două contururi, motivul trecut prin chenar', () => {
  const d = doc();
  assert.deepEqual(chenarSelectie(d, 0, ['c'], OPTIUNI_CHENAR), { ok: false, motiv: 'alese' });
  assert.deepEqual(chenarSelectie(d, 0, ['m', 'k', 'z', 'c'], OPTIUNI_CHENAR), { ok: false, motiv: 'alese' });
  assert.deepEqual(chenarSelectie(d, 0, ['m', 'm'], OPTIUNI_CHENAR), { ok: false, motiv: 'alese' }, 'aceeași formă de două ori');
  const compus: Document = {
    ...d,
    piese: d.piese.map((p) => (p.id !== 'c' ? p : {
      ...p,
      radacina: { tip: 'grup', id: 'g', matrice: { ...ID }, copii: [
        { tip: 'element', id: 'e1', forma: { tip: 'dreptunghi', latime: 100, inaltime: 60, razaColt: 0 }, matrice: { ...ID } },
        { tip: 'element', id: 'e2', forma: { tip: 'cerc', raza: 5 }, matrice: { ...ID, e: 50, f: 30 } },
      ] },
      operatii: [],
    })),
  };
  assert.deepEqual(chenarSelectie(compus, 0, ['m', 'c'], OPTIUNI_CHENAR), { ok: false, motiv: 'compusa' });
  // Motivul chenarului trece mai departe: un motiv prea lat pentru numărul ales.
  assert.deepEqual(chenarSelectie(d, 0, ['m', 'c'], { ...OPTIUNI_CHENAR, numar: { fel: 'ales', n: 1 } }), { ok: false, motiv: 'intindere' });
});

test('foaie.chenar: o piesă nouă, grupată, fără operații, aleasă, într-un pas; motivele și conturul rămân', () => {
  const R = creeazaRegistru(ACTIUNI_DOCUMENT, () => true);
  const d = doc();
  const r = reusit(chenarSelectie(d, 0, ['m', 'c'], OPTIUNI_CHENAR));
  let h = istoricNou(d);
  let s: readonly string[] = ['m', 'c'];
  const c: ContextDocument = { istoric: () => h, scrie: (n) => { h = n; }, selectie: () => s, selecteaza: (ids) => { s = ids; }, doarCitire: () => false };
  assert.deepEqual(stare(R, 'foaie.chenar', c), { ok: false, motiv: 'motiv.nimic-ales' });
  assert.deepEqual(ruleaza(R, 'foaie.chenar', { ...c, formeNoi: () => r.forme }), { ok: true });
  assert.equal(h.doc.foi[0]!.instante.length, 5);
  assert.equal(s.length, 1);
  const p = h.doc.piese.find((x) => x.id === h.doc.foi[0]!.instante.find((i) => i.id === s[0])!.piesa)!;
  assert.deepEqual(p.operatii, []);
  assert.equal(p.radacina.tip, 'grup');
  assert.equal(elementeFoaie(h.doc, 0).filter((e) => e.instanta === s[0]).length, r.forme.length);
  assert.ok(incarca(JSON.parse(JSON.stringify(h.doc))).ok, 'documentul de după se redeschide');
  assert.equal(anuleaza(h).doc.foi[0]!.instante.length, 4);
});
