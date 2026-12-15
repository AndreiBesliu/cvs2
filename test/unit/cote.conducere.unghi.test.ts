import { test } from 'node:test';
import assert from 'node:assert/strict';
import { indexLume, punctAncora, valoareCota } from '../../src/model/cote.ts';
import { conducere, valoareGrade } from '../../src/model/coteConducere.ts';
import { laturiUnghi } from '../../src/model/desenCota.ts';
import { documentNou, type AncoraCota, type Cota, type Document, type LocCota } from '../../src/model/document.ts';
import { documentTransformat, transforma } from '../../src/model/transformare.ts';

/**
 * Cota conducătoare pe unghi (ADR 0331 §1, felia 10.4↑z-9): o valoare scrisă rotește forma laturii a doua în jurul vârfului
 * unghiului, cât să ajungă la valoare. Proba: valoarea citită din documentul rotit e chiar cea scrisă, latura întâi și
 * vârful nu se mișcă, sensul unghiului (de la latura întâi spre a doua) rămâne.
 */
const ID = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };

/** Pătratul „p” 100 × 60 (din (0, 0)) la i1 (10, 20) și la i3 (300, 300), rotit 30°; cercul „q” (raza 15) la i2 (200, 50). */
function document(): Document {
  const d = documentNou({ latime: 1200, inaltime: 900, grosime: 18 });
  const f = d.foi[0];
  if (!f) throw new Error('fără foaie');
  const dreptunghi = {
    tip: 'cale' as const, inchis: true, varfuri: [
      { p: { x: 0, y: 0 }, s: { tip: 'L' as const } }, { p: { x: 100, y: 0 }, s: { tip: 'L' as const } },
      { p: { x: 100, y: 60 }, s: { tip: 'L' as const } }, { p: { x: 0, y: 60 }, s: { tip: 'L' as const } },
    ],
  };
  return {
    ...d,
    piese: [
      { id: 'p', operatii: [], radacina: { tip: 'element', id: 'e', matrice: { ...ID }, forma: dreptunghi } },
      { id: 'q', operatii: [], radacina: { tip: 'element', id: 'c', matrice: { ...ID }, forma: { tip: 'cerc', raza: 15 } } },
    ],
    foi: [{
      ...f, instante: [
        { id: 'i1', piesa: 'p', x: 10, y: 20, rotire: 0 },
        { id: 'i2', piesa: 'q', x: 200, y: 50, rotire: 0 },
        { id: 'i3', piesa: 'p', x: 300, y: 300, rotire: 30 },
      ],
    }],
  } as Document;
}

const varf = (instanta: string, k: number): AncoraCota => ({ x: 0, y: 0, legatura: { instanta, nod: 'e', loc: { fel: 'varf', k }, n: 4 } });
const pe = (instanta: string, nod: string, loc: LocCota, n: number): AncoraCota => ({ x: 0, y: 0, legatura: { instanta, nod, loc, n } });
const centru = pe('i2', 'c', { fel: 'centru', k: 0 }, 2);
const unghi = (puncte: AncoraCota[], s1 = 1, s2 = 1): Cota => ({ id: 'k', fel: 'unghi', puncte, linie: { d: 20, s1, s2 } });

type P = { x: number; y: number };
function puncte(doc: Document, c: Cota): P[] {
  const lume = indexLume(doc, 0);
  const p = (c.puncte ?? []).map((x) => punctAncora(x, lume));
  assert.ok(p.every((x) => x.stare === 'legata'));
  return p.map((x) => x.p);
}
const valoare = (doc: Document, c: Cota): number => {
  const v = valoareCota(c, puncte(doc, c));
  assert.ok(v !== null);
  return v;
};
/** Unghiul cu semn de la latura întâi spre a doua (grade), cu semidreptele alese. */
function cuSemn(doc: Document, c: Cota): number {
  const l = laturiUnghi(puncte(doc, c));
  assert.ok(l);
  const s1 = c.linie?.s1 === -1 ? -1 : 1, s2 = c.linie?.s2 === -1 ? -1 : 1;
  const u = { x: s1 * l.e1.x, y: s1 * l.e1.y }, w = { x: s2 * l.e2.x, y: s2 * l.e2.y };
  return (Math.atan2(u.x * w.y - u.y * w.x, u.x * w.x + u.y * w.y) * 180) / Math.PI;
}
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
  assert.equal(r.t.fel, 'rotire');
  const t = transforma(doc, 0, [r.id], r.t);
  assert.ok(t.ok, 'rotirea trece');
  return documentTransformat(doc, 0, t);
}
const aproape = (a: number, b: number, unde: string, tol = 1e-9): void => { assert.ok(Math.abs(a - b) < tol, `${unde}: ${a}, nu ${b}`); };

test('unghi din patru puncte (două forme): latura a doua se rotește în jurul vârfului, valoarea e cea scrisă', () => {
  const doc = document();
  // Latura de jos a lui i1 (orizontală) și latura de jos a lui i3 (la 30°): 30°, vârful la încrucișarea dreptelor.
  const c = unghi([varf('i1', 0), varf('i1', 1), varf('i3', 0), varf('i3', 1)]);
  aproape(valoare(doc, c), 30, 'înainte');
  const inainte = puncte(doc, c), v0 = laturiUnghi(inainte)?.v;
  assert.ok(v0);
  for (const v of [45, 10, 90, 135, 179]) {
    const dupa = aplica(doc, c, v), p = puncte(dupa, c);
    aproape(valoare(dupa, c), v, `valoarea ${v}`);
    aproape(cuSemn(dupa, c), v, `sensul la ${v}`);
    // Latura întâi (i1) n-a mișcat; vârful a rămas pe loc.
    for (const k of [0, 1]) { aproape(p[k]?.x ?? NaN, inainte[k]?.x ?? NaN, `x ${k}`); aproape(p[k]?.y ?? NaN, inainte[k]?.y ?? NaN, `y ${k}`); }
    const vf = laturiUnghi(p)?.v;
    aproape(vf?.x ?? NaN, v0.x, 'vârful x', 1e-7);
    aproape(vf?.y ?? NaN, v0.y, 'vârful y', 1e-7);
    // Doar i3 s-a mișcat, cu rotirea lui plus diferența.
    const i = dupa.foi[0]?.instante;
    assert.deepEqual(i?.find((x) => x.id === 'i1'), doc.foi[0]?.instante.find((x) => x.id === 'i1'));
    assert.deepEqual(i?.find((x) => x.id === 'i2'), doc.foi[0]?.instante.find((x) => x.id === 'i2'));
    aproape(i?.find((x) => x.id === 'i3')?.rotire ?? NaN, v, `rotirea lui i3 la ${v}`);
  }
});

test('unghi din trei puncte: vârful și latura întâi pe pătrat, latura a doua spre cerc; cercul se rotește în jurul vârfului', () => {
  const doc = document();
  // Vârful (10, 20), latura întâi spre (110, 20), latura a doua spre centrul cercului (200, 50).
  const c = unghi([varf('i1', 0), varf('i1', 1), centru]);
  const v0 = valoare(doc, c);
  aproape(v0, (Math.atan2(30, 190) * 180) / Math.PI, 'înainte');
  for (const v of [30, 60, 120]) {
    const dupa = aplica(doc, c, v), p = puncte(dupa, c);
    aproape(valoare(dupa, c), v, `valoarea ${v}`);
    // Centrul cercului rămâne la aceeași distanță de vârf.
    aproape(Math.hypot((p[2]?.x ?? NaN) - 10, (p[2]?.y ?? NaN) - 20), Math.hypot(190, 30), `raza ${v}`, 1e-7);
  }
});

test('sensul: un unghi măsurat orar rămâne orar; semidreptele alese (s1, s2) sunt ale cotei', () => {
  const doc = document();
  // Latura întâi pe i3 (30°), a doua pe i1 (0°): de la întâi spre a doua, −30° (orar).
  const c = unghi([varf('i3', 0), varf('i3', 1), varf('i1', 0), varf('i1', 1)]);
  aproape(cuSemn(doc, c), -30, 'înainte');
  const dupa = aplica(doc, c, 50);
  aproape(cuSemn(dupa, c), -50, 'orar, mai larg');
  aproape(valoare(dupa, c), 50, 'valoarea');
  assert.deepEqual(dupa.foi[0]?.instante.find((x) => x.id === 'i3'), doc.foi[0]?.instante.find((x) => x.id === 'i3'), 'i3 (latura întâi) pe loc');
  // Cu semidreapta a doua întoarsă (s2 = −1), unghiul e suplementul: 150°; scris 100, rămâne pe aceeași parte.
  const s = unghi([varf('i1', 0), varf('i1', 1), varf('i3', 0), varf('i3', 1)], 1, -1);
  aproape(valoare(doc, s), 150, 'suplementul');
  const ds = aplica(doc, s, 100);
  aproape(valoare(ds, s), 100, 'suplementul scris');
  aproape(cuSemn(ds, s), cuSemn(doc, s) < 0 ? -100 : 100, 'sensul suplementului');
});

test('refuzurile unghiului: valoarea în afara (0, 180), aceeași formă pe ambele laturi, latura a doua pe două forme', () => {
  const doc = document();
  const c = unghi([varf('i1', 0), varf('i1', 1), varf('i3', 0), varf('i3', 1)]);
  for (const v of [0, -10, 180, 200, Number.NaN]) assert.deepEqual(judeca(doc, c, v), { fel: 'refuz', motiv: 'unghi' }, `valoarea ${v}`);
  assert.deepEqual(judeca(doc, c, 30), { fel: 'nimic' });
  // Toate pe aceeași formă: rotirea ar lua și latura întâi.
  assert.deepEqual(judeca(doc, unghi([varf('i1', 0), varf('i1', 1), varf('i1', 1), varf('i1', 2)]), 45), { fel: 'refuz', motiv: 'aceeasi' });
  assert.deepEqual(judeca(doc, unghi([varf('i1', 0), varf('i1', 1), varf('i1', 3)]), 45), { fel: 'refuz', motiv: 'aceeasi' });
  // Patru puncte: latura întâi pleacă de pe forma laturii a doua (i3), deci rotirea ar lua-o și pe ea.
  assert.deepEqual(judeca(doc, unghi([varf('i3', 2), varf('i1', 1), varf('i3', 0), varf('i3', 1)]), 45), { fel: 'refuz', motiv: 'aceeasi' });
  // Latura a doua cu capetele pe două forme: nu se știe ce să se rotească.
  assert.deepEqual(judeca(doc, unghi([varf('i1', 0), varf('i1', 1), varf('i3', 0), centru]), 45), { fel: 'refuz', motiv: 'aceeasi' });
  // Un punct liber sau dezlegat.
  assert.deepEqual(judeca(doc, unghi([varf('i1', 0), varf('i1', 1), { x: 200, y: 50 }]), 45), { fel: 'refuz', motiv: 'libera' });
  assert.deepEqual(judeca(doc, unghi([varf('i1', 0), varf('i1', 1), varf('i9', 0)]), 45), { fel: 'refuz', motiv: 'dezlegata' });
});

test('o piesă pusă de mai multe ori: rotirea e doar a instanței laturii a doua, celelalte instanțe ale piesei rămân', () => {
  const doc = document();
  // i1 și i3 sunt aceeași piesă „p”: rotirea lui i3 nu schimbă piesa (nici i1).
  const dupa = aplica(doc, unghi([varf('i1', 0), varf('i1', 1), varf('i3', 0), varf('i3', 1)]), 60);
  assert.deepEqual(dupa.piese, doc.piese);
  assert.deepEqual(dupa.foi[0]?.instante.find((x) => x.id === 'i1'), doc.foi[0]?.instante.find((x) => x.id === 'i1'));
});

test('unghiul scris: grade zecimale sau grade-minute-secunde', () => {
  assert.equal(valoareGrade('45'), 45);
  assert.equal(valoareGrade(' 22,5° '), 22.5);
  assert.equal(valoareGrade('22.5'), 22.5);
  assert.equal(valoareGrade('30°'), 30);
  aproape(valoareGrade("30°15'") ?? NaN, 30.25, "30°15'");
  aproape(valoareGrade('30° 15\' 36"') ?? NaN, 30.26, '30° 15\' 36"');
  aproape(valoareGrade('10°30"') ?? NaN, 10 + 30 / 3600, '10°30"');
  for (const x of ['', 'abc', "30°75'", '30° 10\' 60"', '1,2,3', '30 mm']) assert.equal(valoareGrade(x), null, x);
});
