import { test } from 'node:test';
import assert from 'node:assert/strict';
import { indexLume, lungimeCota, punctAncora } from '../../src/model/cote.ts';
import { conducere } from '../../src/model/coteConducere.ts';
import { documentNou, type Cota, type Document } from '../../src/model/document.ts';
import { cotaLungimeLa } from '../../src/model/coteLungime.ts';
import { cutieElement } from '../../src/model/forme.ts';
import { elementeFoaie } from '../../src/model/lume.ts';
import { documentTransformat, transforma } from '../../src/model/transformare.ts';

/**
 * Cota conducătoare pe lungime (ADR 0331 §1, felia 10.4↑z-10): lungimea scrisă scalează forma uniform, deci și latura,
 * și conturul (linii, arce, cubice) ajung exact la valoare. La o latură, din capătul ei întâi; la contur, din centrul
 * cutiei formei. Proba: lungimea citită din documentul schimbat e cea scrisă, iar punctul fix nu se mișcă.
 */
const ID = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };

/** Pătratul „p” 100 × 60 cu un colț rotunjit (un arc), la i1 (10, 20); cercul „q” (raza 15) la i2 (200, 50). */
function document(): Document {
  const d = documentNou({ latime: 1200, inaltime: 900, grosime: 18 });
  const f = d.foi[0];
  if (!f) throw new Error('fără foaie');
  const forma = {
    tip: 'cale' as const, inchis: true, varfuri: [
      { p: { x: 0, y: 0 }, s: { tip: 'L' as const } }, { p: { x: 100, y: 0 }, s: { tip: 'A' as const, bulge: 0.4 } },
      { p: { x: 100, y: 60 }, s: { tip: 'L' as const } }, { p: { x: 0, y: 60 }, s: { tip: 'L' as const } },
    ],
  };
  return {
    ...d,
    piese: [
      { id: 'p', operatii: [], radacina: { tip: 'element', id: 'e', matrice: { ...ID }, forma } },
      { id: 'q', operatii: [], radacina: { tip: 'element', id: 'c', matrice: { ...ID }, forma: { tip: 'cerc', raza: 15 } } },
    ],
    foi: [{ ...f, instante: [{ id: 'i1', piesa: 'p', x: 10, y: 20, rotire: 0 }, { id: 'i2', piesa: 'q', x: 200, y: 50, rotire: 0 }] }],
  } as Document;
}

const lungime = (instanta: string, nod: string, k: number, n: number, pe?: 'contur'): Cota => ({
  id: 'k', fel: 'lungime', puncte: [{ x: 0, y: 0, legatura: { instanta, nod, loc: { fel: 'mijloc', k }, n } }],
  linie: { d: 8, u: 45 }, ...(pe ? { pe } : {}),
});
const citeste = (doc: Document, c: Cota): number => {
  const l = lungimeCota(c, indexLume(doc, 0));
  assert.ok(l);
  return l.l;
};
const judeca = (doc: Document, c: Cota, v: number) => {
  const lume = indexLume(doc, 0);
  return conducere(c, (c.puncte ?? []).map((x) => punctAncora(x, lume)), v, lume);
};
function aplica(doc: Document, c: Cota, v: number): Document {
  const r = judeca(doc, c, v);
  if (r.fel === 'refuz') throw new Error(r.motiv);
  if (r.fel === 'nimic') return doc;
  assert.equal(r.fel, 'transforma');
  if (r.fel !== 'transforma') throw new Error('nu e o transformare');
  assert.equal(r.t.fel, 'scalare');
  const t = transforma(doc, 0, [r.id], r.t);
  assert.ok(t.ok, 'scalarea trece');
  return documentTransformat(doc, 0, t);
}
const aproape = (a: number, b: number, unde: string, tol = 1e-9): void => { assert.ok(Math.abs(a - b) < tol, `${unde}: ${a}, nu ${b}`); };
const cutie = (doc: Document, inst: string) => {
  const e = elementeFoaie(doc, 0).find((x) => x.instanta === inst);
  assert.ok(e);
  return cutieElement(e);
};

test('latura dreaptă: forma se scalează uniform din capătul întâi al laturii; lungimea e cea scrisă', () => {
  const doc = document();
  const c = lungime('i1', 'e', 0, 4);
  aproape(citeste(doc, c), 100, 'înainte');
  for (const v of [150, 40, 100.5]) {
    const dupa = aplica(doc, c, v);
    aproape(citeste(dupa, c), v, `latura la ${v}`, 1e-7);
    const b = cutie(dupa, 'i1');
    // Capătul întâi al laturii (10, 20) e colțul de jos-stânga al cutiei: rămâne pe loc.
    aproape(b.minX, 10, `x la ${v}`, 1e-7);
    aproape(b.minY, 20, `y la ${v}`, 1e-7);
  }
});

test('latura-arc: lungimea arcului ajunge la valoare (scalarea uniformă păstrează forma arcului)', () => {
  const doc = document();
  const c = lungime('i1', 'e', 1, 4);
  const l0 = citeste(doc, c);
  assert.ok(l0 > 60, 'arcul e mai lung decât coarda');
  const dupa = aplica(doc, c, 2 * l0);
  aproape(citeste(dupa, c), 2 * l0, 'arcul dublat', 1e-7);
});

test('conturul: forma se scalează uniform din centrul cutiei; perimetrul e cel scris', () => {
  const doc = document();
  const c = lungime('i1', 'e', 0, 4, 'contur');
  const l0 = citeste(doc, c), b0 = cutie(doc, 'i1');
  const dupa = aplica(doc, c, 1.5 * l0), b = cutie(dupa, 'i1');
  aproape(citeste(dupa, c), 1.5 * l0, 'perimetrul', 1e-7);
  aproape((b.minX + b.maxX) / 2, (b0.minX + b0.maxX) / 2, 'centrul x', 1e-7);
  aproape((b.minY + b.maxY) / 2, (b0.minY + b0.maxY) / 2, 'centrul y', 1e-7);
  // Cercul: circumferința 2πr, scrisă 200, dă raza 200 / 2π.
  const cc = cotaLungimeLa(doc, 0, { x: 215, y: 50 }, 1, 'contur', 'k');
  assert.ok(cc);
  aproape(citeste(doc, cc), 2 * Math.PI * 15, 'cercul înainte', 1e-7);
  const dc = aplica(doc, cc, 200);
  aproape(citeste(dc, cc), 200, 'cercul', 1e-7);
  aproape(cutie(dc, 'i2').maxX - cutie(dc, 'i2').minX, 200 / Math.PI, 'diametrul', 1e-7);
});

test('refuzurile: valoarea, capătul dezlegat sau liber; aceeași valoare nu schimbă nimic', () => {
  const doc = document();
  const c = lungime('i1', 'e', 0, 4);
  for (const v of [0, -5, Number.NaN]) assert.deepEqual(judeca(doc, c, v), { fel: 'refuz', motiv: 'valoare' });
  assert.deepEqual(judeca(doc, c, 100), { fel: 'nimic' });
  assert.deepEqual(judeca(doc, lungime('i9', 'e', 0, 4), 50), { fel: 'refuz', motiv: 'dezlegata' });
  assert.deepEqual(judeca(doc, { ...c, puncte: [{ x: 60, y: 20 }] }, 50), { fel: 'refuz', motiv: 'libera' });
});
