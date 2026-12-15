import { test } from 'node:test';
import assert from 'node:assert/strict';
import { documentNou, operatieImplicita, type Document, type FormaDoc, type Operatie } from '../../src/model/document.ts';
import { distantaInstante, frezaIntre, instantaLa } from '../../src/model/distantaForme.ts';

/**
 * Distanța cea mai mică dintre două forme (ADR 0332 §3, felia 10.4↑z-3), pe hârtie. Foaia 300 × 200. Dreptunghiurile au colțul
 * din stânga-jos în originea elementului, cercurile centrul.
 * - „a”: 10 × 10 la (0, 0); „b”: 10 × 10 la (15, 3): golul pe X, 5, între latura x = 10 și x = 15;
 * - „c”: 10 × 10 la (13, 14): colț la colț cu „a”, (10, 10)–(13, 14), adică 5 (un triunghi 3-4-5);
 * - „d”, „e”: cercuri R5 la (20, 100) și (50, 100): 30 − 10 = 20, de la (25, 100) la (45, 100);
 * - „p”: placa 100 × 60 la (150, 0), cu cercul „g” R10 la (180, 30) înăuntru: 20, până la latura din stânga și cea de jos;
 * - „s”: 10 × 10 la (5, 5), peste „a”: contururile se taie, deci 0.
 * - „f”: cerc R5 la (20 + 30·cos 1, 100 + 30·sin 1): față de „d”, tot 20, dar pe direcția de 1 rad, între eșantioane.
 * Frezele: „a” are exteriorul cu Ø6, „b” exteriorul cu Ø8 și un interior cu Ø12 (care nu contează); „d” n-are operații.
 */
const ID = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const dr = (l: number, h: number): FormaDoc => ({ tip: 'dreptunghi', latime: l, inaltime: h, razaColt: 0 });
const cerc = (r: number): FormaDoc => ({ tip: 'cerc', raza: r });
const ext = (f: FormaDoc, diametru: number, latura: Operatie['latura'] = 'exterior'): Operatie =>
  ({ ...operatieImplicita('e', f), latura, scula: { numar: diametru === 6 ? 1 : diametru === 8 ? 2 : 3, nume: 'f', diametru } });

function document(): Document {
  const d = documentNou({ latime: 300, inaltime: 200, grosime: 18 });
  const f = d.foi[0];
  if (!f) throw new Error('fără foaie');
  const piesa = (id: string, forma: FormaDoc, operatii: Operatie[] = []) => ({ id, operatii, radacina: { tip: 'element' as const, id: 'e', matrice: { ...ID }, forma } });
  return {
    ...d,
    piese: [piesa('A', dr(10, 10), [ext(dr(10, 10), 6)]), piesa('B', dr(10, 10), [ext(dr(10, 10), 12, 'interior'), ext(dr(10, 10), 8)]), piesa('C', cerc(5)), piesa('P', dr(100, 60)), piesa('G', cerc(10))],
    foi: [{
      ...f, instante: [
        { id: 'a', piesa: 'A', x: 0, y: 0, rotire: 0 },
        { id: 'b', piesa: 'B', x: 15, y: 3, rotire: 0 },
        { id: 'c', piesa: 'A', x: 13, y: 14, rotire: 0 },
        { id: 'd', piesa: 'C', x: 20, y: 100, rotire: 0 },
        { id: 'e', piesa: 'C', x: 50, y: 100, rotire: 0 },
        { id: 'p', piesa: 'P', x: 150, y: 0, rotire: 0 },
        { id: 'g', piesa: 'G', x: 180, y: 30, rotire: 0 },
        { id: 's', piesa: 'A', x: 5, y: 5, rotire: 0 },
        { id: 'f', piesa: 'C', x: 20 + 30 * Math.cos(1), y: 100 + 30 * Math.sin(1), rotire: 0 },
      ],
    }],
  };
}

const aproape = (a: number, b: number, tol: number, m = ''): void => assert.ok(Math.abs(a - b) <= tol, `${m}: ${a} ≠ ${b}`);

test('laturi paralele: golul, pe aceeași orizontală', () => {
  const r = distantaInstante(document(), 0, 'a', 'b');
  assert.ok(r);
  aproape(r.d, 5, 1e-9, 'd');
  aproape(r.a.x, 10, 1e-9, 'a.x'); aproape(r.b.x, 15, 1e-9, 'b.x');
  aproape(r.a.y, r.b.y, 1e-6, 'aceeași orizontală');
  assert.ok(r.a.y >= 3 - 1e-6 && r.a.y <= 10 + 1e-6, 'în fața laturii lui b');
});

test('colț la colț: 5, între colțuri', () => {
  const r = distantaInstante(document(), 0, 'a', 'c');
  assert.ok(r);
  aproape(r.d, 5, 1e-6, 'd');
  aproape(r.a.x, 10, 1e-4); aproape(r.a.y, 10, 1e-4);
  aproape(r.b.x, 13, 1e-4); aproape(r.b.y, 14, 1e-4);
});

test('două cercuri: distanța dintre centre minus razele, pe linia centrelor', () => {
  const r = distantaInstante(document(), 0, 'd', 'e');
  assert.ok(r);
  aproape(r.d, 20, 1e-6, 'd');
  aproape(r.a.x, 25, 1e-3); aproape(r.a.y, 100, 1e-3);
  aproape(r.b.x, 45, 1e-3); aproape(r.b.y, 100, 1e-3);
  // Invers, aceeași distanță.
  aproape(distantaInstante(document(), 0, 'e', 'd')!.d, 20, 1e-6, 'invers');
});

test('două cercuri pe o direcție oarecare: minimul între eșantioane, găsit de secțiunea de aur', () => {
  const r = distantaInstante(document(), 0, 'd', 'f');
  assert.ok(r);
  aproape(r.d, 20, 1e-6, 'd');
  aproape(r.a.x, 20 + 5 * Math.cos(1), 1e-3); aproape(r.a.y, 100 + 5 * Math.sin(1), 1e-3);
});

test('un cerc într-o placă: golul până la marginea cea mai apropiată', () => {
  const r = distantaInstante(document(), 0, 'g', 'p');
  assert.ok(r);
  aproape(r.d, 20, 1e-6, 'd');
});

test('contururi care se taie: 0; aceeași instanță: nimic', () => {
  aproape(distantaInstante(document(), 0, 'a', 's')!.d, 0, 1e-9, 'd');
  assert.equal(distantaInstante(document(), 0, 'a', 'a'), null);
  assert.equal(distantaInstante(document(), 0, 'a', 'nu-e'), null);
});

test('freza dintre ele: cea mai mare a profilelor exterioare; fără ele, nimic', () => {
  assert.equal(frezaIntre(document(), 0, ['a', 'b'])?.diametru, 8);
  assert.equal(frezaIntre(document(), 0, ['a', 'd'])?.diametru, 6);
  assert.equal(frezaIntre(document(), 0, ['d', 'e']), null);
});

test('instanța de sub punct: un contur aproape, apoi cea mai mică formă care cuprinde punctul; altfel nimic', () => {
  const doc = document();
  // Pe latura din dreapta a lui „b” (x = 25), la 0,1: „b”.
  assert.equal(instantaLa(doc, 0, { x: 25.1, y: 8 }, 0.5), 'b');
  // În cercul „g”, departe de contur: „g”, nu placa „p” care îl cuprinde și ea.
  assert.equal(instantaLa(doc, 0, { x: 180, y: 30 }, 0.5), 'g');
  // În placă, în afara cercului: „p”.
  assert.equal(instantaLa(doc, 0, { x: 230, y: 50 }, 0.5), 'p');
  // Pe nimic.
  assert.equal(instantaLa(doc, 0, { x: 120, y: 150 }, 0.5), null);
});
