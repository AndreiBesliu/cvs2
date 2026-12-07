/**
 * Frezele judecate de coliziune, din document (ADR 0392 §1, §3, felia 21.A↑c-1): doar cele cu lungimea liberă, după numărul T,
 * de pe orice freză a unei operații (scula, frezele de rest, fundul plat, frezele dopului, freza benzii). Același T cu valori
 * diferite (două copii ale aceleiași freze) se judecă pesimist: lungimea cea mai mică, tăișul cel mai mic, coada cea mai groasă.
 * Operațiile pe relief și pe model (finisarea, degroșarea) se știu după cheia `piesă/operație`: acolo refuzul nu are „Exportă
 * oricum”.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { frezeColiziune, operatii3D } from '../../src/model/frezeColiziune.ts';
import { documentNou, operatieImplicita, type Document, type Operatie, type Scula } from '../../src/model/document.ts';

const DR = { tip: 'dreptunghi', latime: 30, inaltime: 20, razaColt: 0 } as const;
const scula = (numar: number, x: Partial<Scula> = {}): Scula => ({ numar, nume: `T${numar}`, diametru: 6, ...x });
const op = (id: string, s: Scula, x: Partial<Operatie> = {}): Operatie => ({ ...operatieImplicita('e1', DR), id, scula: s, ...x });

function doc(...operatii: Operatie[][]): Document {
  const d = documentNou({ latime: 100, inaltime: 100, grosime: 18 });
  return {
    ...d,
    piese: operatii.map((ops, k) => ({ id: `p${k + 1}`, radacina: { tip: 'element', id: 'e1', forma: DR }, operatii: ops })) as Document['piese'],
  };
}

test('doar frezele cu lungimea liberă, după T, cu tăișul și coada lor', () => {
  const d = doc([op('a', scula(1, { lungimeLibera: 25, tais: 12, coada: 6 })), op('b', scula(2, { tais: 10 }))]);
  assert.deepEqual([...frezeColiziune(d)], [[1, { lungime: 25, tais: 12, coada: 6 }]]);
  assert.deepEqual([...frezeColiziune(doc([op('a', scula(1))]))], []);
});

test('frezele în plus ale operației: rest, fundul plat și restul lui', () => {
  const o = op('a', scula(1), {
    rest: [{ scula: scula(2, { lungimeLibera: 20 }) }],
    fundPlat: { scula: scula(3, { lungimeLibera: 30, tais: 8 }), pasLateral: 2, rest: [{ scula: scula(4, { lungimeLibera: 18, coada: 4 }) }] },
  } as Partial<Operatie>);
  const m = frezeColiziune(doc([o]));
  assert.deepEqual([...m.keys()].sort(), [2, 3, 4]);
  assert.deepEqual(m.get(3), { lungime: 30, tais: 8 });
  assert.deepEqual(m.get(4), { lungime: 18, coada: 4 });
});

test('același T pe mai multe operații, cu valori diferite: pesimist (L mic, tăiș mic, coada groasă)', () => {
  const d = doc(
    [op('a', scula(1, { lungimeLibera: 30, tais: 15, coada: 6 }))],
    [op('b', scula(1, { lungimeLibera: 25, tais: 12 })), op('c', scula(1, { lungimeLibera: 28, coada: 8 }))],
  );
  assert.deepEqual(frezeColiziune(d).get(1), { lungime: 25, tais: 12, coada: 8 });
  // O copie fără lungime liberă nu schimbă nimic (nu se judecă).
  const d2 = doc([op('a', scula(1, { lungimeLibera: 30 })), op('b', scula(1, { tais: 5 }))]);
  assert.deepEqual(frezeColiziune(d2).get(1), { lungime: 30 });
});

test('operațiile 3D: finisarea și degroșarea, după cheia piesă/operație', () => {
  const d = doc([op('a', scula(1)), op('f', scula(2), { tip: 'finisare' }), op('g', scula(3), { tip: 'degrosare' })], [op('x', scula(4), { tip: 'buzunar' })]);
  assert.deepEqual([...operatii3D(d)].sort(), ['p1/f', 'p1/g']);
});
