import { test } from 'node:test';
import assert from 'node:assert/strict';
import { indexLume, punctAncora, valoareCota } from '../../src/model/cote.ts';
import { conducere, valoareScrisa } from '../../src/model/coteConducere.ts';
import { documentNou, type AncoraCota, type Cota, type Document, type FelCota, type LocCota } from '../../src/model/document.ts';
import { documentTransformat, transforma } from '../../src/model/transformare.ts';

/**
 * Cota conducătoare (ADR 0331 §1, felia 10.4↑r): o valoare scrisă mută forma de la capătul al doilea (1a), întinde forma
 * când capetele sunt pe aceeași formă, ori crește cercul. Proba: valoarea cotei după schimbare, citită din documentul
 * schimbat, e chiar cea scrisă; capătul întâi nu se mișcă.
 */
const ID = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };

/** Pătratul „p” 100 × 60 (din (0, 0)), la i1 (10, 20); cercul „q” de rază 15, la i2 (200, 50); pătratul și la i3 (300, 300), rotit 30°. */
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

const varf = (instanta: string, k: number): AncoraCota => ({ x: 0, y: 0, legatura: { instanta, nod: instanta === 'i2' ? 'c' : 'e', loc: { fel: 'varf', k }, n: 4 } });
const pe = (instanta: string, nod: string, loc: LocCota, n: number): AncoraCota => ({ x: 0, y: 0, legatura: { instanta, nod, loc, n } });
const cota = (fel: FelCota, a: AncoraCota, b: AncoraCota): Cota => ({ id: 'k', fel, puncte: [a, b], linie: { d: 10 } });

function citeste(doc: Document, c: Cota): { v: number; a: { x: number; y: number } } {
  const lume = indexLume(doc, 0);
  const p = (c.puncte ?? []).map((x) => punctAncora(x, lume));
  assert.ok(p.every((x) => x.stare === 'legata'));
  const v = valoareCota(c, p.map((x) => x.p));
  assert.ok(v !== null && p[0]);
  return { v, a: p[0].p };
}

/** Aplică ce spune `conducere` pe document, ca acțiunile: mutarea instanței, sau transformarea ei. */
function aplica(doc: Document, c: Cota, v: number): Document {
  const lume = indexLume(doc, 0);
  const r = conducere(c, (c.puncte ?? []).map((x) => punctAncora(x, lume)), v, lume);
  if (r.fel === 'refuz') throw new Error(r.motiv);
  if (r.fel === 'nimic') return doc;
  const f = doc.foi[0];
  if (!f) throw new Error('fără foaie');
  if (r.fel === 'muta') {
    return { ...doc, foi: [{ ...f, instante: f.instante.map((i) => (i.id === r.id ? { ...i, x: i.x + r.dx, y: i.y + r.dy } : i)) }] };
  }
  const t = transforma(doc, 0, [r.id], r.t);
  assert.ok(t.ok, 'transformarea trece');
  return documentTransformat(doc, 0, t);
}

const aproape = (a: number, b: number, unde: string): void => { assert.ok(Math.abs(a - b) < 1e-9, `${unde}: ${a}, nu ${b}`); };

test('orizontala între două forme: forma capătului al doilea se mută, cea a capătului întâi nu', () => {
  const doc = document();
  // Vârful 1 al pătratului (110, 20) și centrul cercului (200, 50): 90 pe X.
  const c = cota('orizontala', varf('i1', 1), pe('i2', 'c', { fel: 'centru', k: 0 }, 2));
  aproape(citeste(doc, c).v, 90, 'înainte');
  for (const v of [120, 40, 90.5]) {
    const dupa = aplica(doc, c, v);
    const r = citeste(dupa, c);
    aproape(r.v, v, `după, ${v}`);
    aproape(r.a.x, 110, 'capătul întâi, x');
    const i2 = dupa.foi[0]?.instante.find((i) => i.id === 'i2');
    aproape(i2?.y ?? NaN, 50, 'cercul nu urcă');
  }
});

test('orizontala cu capătul al doilea la stânga: mutarea merge spre stânga când valoarea crește', () => {
  const doc = document();
  const c = cota('orizontala', pe('i2', 'c', { fel: 'centru', k: 0 }, 2), varf('i1', 1));
  const dupa = aplica(doc, c, 150);
  aproape(citeste(dupa, c).v, 150, 'valoarea');
  aproape(dupa.foi[0]?.instante.find((i) => i.id === 'i1')?.x ?? NaN, 10 - 60, 'pătratul se duce la stânga cu 60');
});

test('verticala și aliniata între forme: valoarea scrisă, capătul întâi pe loc', () => {
  const doc = document();
  for (const fel of ['verticala', 'aliniata'] as const) {
    const c = cota(fel, varf('i1', 2), pe('i2', 'c', { fel: 'centru', k: 0 }, 2));
    const v0 = citeste(doc, c).v;
    for (const v of [v0 + 25, v0 / 2]) {
      const r = citeste(aplica(doc, c, v), c);
      aproape(r.v, v, `${fel}, ${v}`);
      aproape(r.a.x, 110, `${fel}, capătul întâi x`);
      aproape(r.a.y, 80, `${fel}, capătul întâi y`);
    }
  }
});

test('aliniata oblică între forme: mutarea pe direcția cotei (unghiul cotei rămâne)', () => {
  const doc = document();
  const c = cota('aliniata', varf('i1', 0), pe('i2', 'c', { fel: 'centru', k: 0 }, 2));
  const lume = indexLume(doc, 0);
  const [a, b] = (c.puncte ?? []).map((x) => punctAncora(x, lume).p);
  const dupa = aplica(doc, c, 300);
  const lume2 = indexLume(dupa, 0);
  const [a2, b2] = (c.puncte ?? []).map((x) => punctAncora(x, lume2).p);
  assert.ok(a && b && a2 && b2);
  aproape(Math.hypot(b2.x - a2.x, b2.y - a2.y), 300, 'lungimea');
  aproape(Math.atan2(b2.y - a2.y, b2.x - a2.x), Math.atan2(b.y - a.y, b.x - a.x), 'direcția');
});

test('pe aceeași formă: lățimea se întinde din capătul întâi; aliniata oblică se refuză', () => {
  const doc = document();
  const latime = cota('orizontala', varf('i1', 0), varf('i1', 1));
  const dupa = aplica(doc, latime, 150);
  const r = citeste(dupa, latime);
  aproape(r.v, 150, 'lățimea');
  aproape(r.a.x, 10, 'colțul din stânga rămâne');
  const inaltime = cota('verticala', varf('i1', 1), varf('i1', 2));
  aproape(citeste(aplica(doc, inaltime, 25), inaltime).v, 25, 'înălțimea');
  const lume = indexLume(doc, 0);
  const diag = cota('aliniata', varf('i1', 0), varf('i1', 2));
  const x = conducere(diag, (diag.puncte ?? []).map((p) => punctAncora(p, lume)), 50, lume);
  assert.deepEqual(x, { fel: 'refuz', motiv: 'oblica' });
});

test('raza și diametrul: cercul crește cu centrul pe loc; pe un pătrat, refuzul', () => {
  const doc = document();
  for (const [fel, v] of [['raza', 22], ['diametru', 9]] as const) {
    const c = cota(fel, pe('i2', 'c', { fel: 'centru', k: 0 }, 2), pe('i2', 'c', { fel: 'cadran', k: 0, q: 0 }, 2));
    const r = citeste(aplica(doc, c, v), c);
    aproape(r.v, v, fel);
    aproape(r.a.x, 200, `${fel}, centrul x`);
    aproape(r.a.y, 50, `${fel}, centrul y`);
  }
  const lume = indexLume(doc, 0);
  const pePatrat = cota('raza', varf('i1', 0), varf('i1', 1));
  assert.deepEqual(conducere(pePatrat, (pePatrat.puncte ?? []).map((p) => punctAncora(p, lume)), 5, lume), { fel: 'refuz', motiv: 'cerc' });
});

test('refuzurile: valoarea, capătul liber, dezlegat, unghiul; aceeași valoare nu schimbă nimic', () => {
  const doc = document();
  const lume = indexLume(doc, 0);
  const judeca = (c: Cota, v: number) => conducere(c, (c.puncte ?? []).map((p) => punctAncora(p, lume)), v, lume);
  const c = cota('orizontala', varf('i1', 1), pe('i2', 'c', { fel: 'centru', k: 0 }, 2));
  for (const v of [0, -3, Number.NaN, Number.POSITIVE_INFINITY]) assert.deepEqual(judeca(c, v), { fel: 'refuz', motiv: 'valoare' });
  assert.deepEqual(judeca(c, 90), { fel: 'nimic' });
  assert.deepEqual(judeca(cota('orizontala', { x: 0, y: 0 }, varf('i1', 1)), 5), { fel: 'refuz', motiv: 'libera' });
  assert.deepEqual(judeca(cota('orizontala', varf('i9', 0), varf('i1', 1)), 5), { fel: 'refuz', motiv: 'dezlegata' });
  assert.deepEqual(judeca({ ...c, fel: 'unghi' }, 5), { fel: 'refuz', motiv: 'fel' });
  assert.deepEqual(judeca(cota('orizontala', varf('i1', 1), varf('i1', 2)), 5), { fel: 'refuz', motiv: 'zero' });
});

test('forma rotită: lățimea pe axa cotei, prin scalarea foii, ajunge la valoare', () => {
  const doc = document();
  const c = cota('orizontala', varf('i3', 0), varf('i3', 1));
  const r = citeste(aplica(doc, c, 120), c);
  aproape(r.v, 120, 'lățimea pe X a pătratului rotit');
});

test('valoarea scrisă, în unitatea cifrelor', () => {
  aproape(valoareScrisa('12,5', 'mm') ?? NaN, 12.5, '12,5');
  aproape(valoareScrisa(' 12.5 mm ', 'mm') ?? NaN, 12.5, ' 12.5 mm ');
  aproape(valoareScrisa('3', 'cm') ?? NaN, 30, '3');
  aproape(valoareScrisa('1', 'inch') ?? NaN, 25.4, '1');
  aproape(valoareScrisa('1 1/2"', 'fractii') ?? NaN, 38.1, '1 1/2"');
  aproape(valoareScrisa('1-1/2 in', 'inch') ?? NaN, 38.1, '1-1/2 in');
  aproape(valoareScrisa('3/4', 'fractii') ?? NaN, 19.05, '3/4');
  aproape(valoareScrisa('0,5', 'fractii') ?? NaN, 12.7, '0,5');
  for (const rau of ['', 'abc', '1/0', '1 1/2', '12..5', '1,2,3', '12 in']) assert.equal(valoareScrisa(rau, 'mm'), null, rau);
  assert.equal(valoareScrisa('1/0', 'inch'), null);
});
