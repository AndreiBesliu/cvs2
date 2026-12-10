import { test } from 'node:test';
import assert from 'node:assert/strict';
import { centruCerc, coteGauri, desenPozitie, locuriCifre, valoarePozitie } from '../../src/model/cotePozitie.ts';
import { STIL_IMPLICIT } from '../../src/model/desenCota.ts';
import { documentNou, type Document } from '../../src/model/document.ts';
import { elementeFoaie } from '../../src/model/lume.ts';

/**
 * Cotele de poziție și „Cotează găurile” (ADR 0331 §4), partea pură, pe hârtie. Stilul implicit: golul 1, capătul 2,5,
 * cifra de 3,5 (lată de 0,6 · 3,5 pe caracter), deci pasul cifrelor e 1,4 · 3,5 = 4,9.
 *
 * Documentul (foaia 300 × 200), cercurile cu centrul în originea elementului:
 * - „i1”: cercul R5 cu centrul în (40, 50);
 * - „i2”: cercul R5 în (43, 80): pe X la 3 de i1, sub pas, deci cifrele X ale lor fac cot;
 * - „i3”: cercul R3 în (100, 30);
 * - „i4”: un dreptunghi 20 × 10 la (200, 20): nu e cerc, se sare;
 * - „i5”: două cercuri concentrice, R5 și R2, în (150, 120): o singură pereche de cote;
 * - „i6”: un „D”, un semicerc închis de diametrul lui, la (250, 150): un arc și o linie, deci nu e cerc.
 * Cu distanța 10: linia cotelor X la y = 120 + 5 + 10 = 135; a cotelor Y la x = 40 − 5 − 10 = 25.
 */
const ID = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
function document(): Document {
  const d = documentNou({ latime: 300, inaltime: 200, grosime: 18 });
  const f = d.foi[0];
  if (!f) throw new Error('fără foaie');
  const cerc = (id: string, raza: number) => ({ id, operatii: [], radacina: { tip: 'element' as const, id: 'e', matrice: { ...ID }, forma: { tip: 'cerc' as const, raza } } });
  return {
    ...d,
    piese: [
      cerc('c5', 5), cerc('c3', 3),
      { id: 'd', operatii: [], radacina: { tip: 'element', id: 'e', matrice: { ...ID }, forma: { tip: 'dreptunghi', latime: 20, inaltime: 10, razaColt: 0 } } },
      {
        id: 'inel', operatii: [], radacina: {
          tip: 'grup', id: 'g', matrice: { ...ID }, copii: [
            { tip: 'element', id: 'a', matrice: { ...ID }, forma: { tip: 'cerc', raza: 5 } },
            { tip: 'element', id: 'b', matrice: { ...ID }, forma: { tip: 'cerc', raza: 2 } },
          ],
        },
      },
      {
        id: 'semi', operatii: [], radacina: {
          tip: 'element', id: 'e', matrice: { ...ID }, forma: {
            tip: 'cale', inchis: true, varfuri: [{ p: { x: -5, y: 0 }, s: { tip: 'A', bulge: 1 } }, { p: { x: 5, y: 0 }, s: { tip: 'L' } }],
          },
        },
      },
    ],
    foi: [{
      ...f, instante: [
        { id: 'i1', piesa: 'c5', x: 40, y: 50, rotire: 0 },
        { id: 'i2', piesa: 'c5', x: 43, y: 80, rotire: 0 },
        { id: 'i3', piesa: 'c3', x: 100, y: 30, rotire: 0 },
        { id: 'i4', piesa: 'd', x: 200, y: 20, rotire: 0 },
        { id: 'i5', piesa: 'inel', x: 150, y: 120, rotire: 0 },
        { id: 'i6', piesa: 'semi', x: 250, y: 150, rotire: 0 },
      ],
    }],
  };
}

const aproape = (a: number, b: number, m = ''): void => assert.ok(Math.abs(a - b) < 1e-9, `${m}: ${a} ≠ ${b}`);
const punct = (p: { x: number; y: number }, x: number, y: number, m = ''): void => { aproape(p.x, x, `${m} x`); aproape(p.y, y, `${m} y`); };

test('valoarea: coordonata față de originea foii, sau față de zero-ul ales', () => {
  assert.equal(valoarePozitie('x', { x: 40, y: 50 }), 40);
  assert.equal(valoarePozitie('y', { x: 40, y: 50 }), 50);
  assert.equal(valoarePozitie('x', { x: 40, y: 50 }, { x: 10, y: 20 }), 30);
  assert.equal(valoarePozitie('y', { x: 40, y: 50 }, { x: 10, y: 20 }), 30);
  assert.equal(valoarePozitie('x', { x: 5, y: 0 }, { x: 10, y: 0 }), -5);
});

test('desenul X drept: linia în sus, de la gol până la capăt; cifra după capăt, la 90°, centrată pe linie', () => {
  const d = desenPozitie('x', { x: 40, y: 50 }, 85, 0, STIL_IMPLICIT, '40');
  assert.ok(d);
  assert.equal(d.extensii.length, 1);
  punct(d.extensii[0]![0], 40, 51, 'început');
  punct(d.extensii[0]![1], 40, 135, 'capăt');
  assert.equal(d.capete.length, 0);
  assert.equal(d.text.unghi, 90);
  // Lățimea „40”: 2 · 0,6 · 3,5 = 4,2; mijlocul la 135 + 1 + 2,1; baza cu 1,75 spre dreapta (sus e −x la 90°).
  punct(d.text.p, 41.75, 138.1, 'baza cifrei');
});

test('desenul X cu cot: drept până la l − 2j, oblic pe j, drept ultimul j (j = 2,5)', () => {
  const d = desenPozitie('x', { x: 40, y: 50 }, 85, -0.95, STIL_IMPLICIT, '40');
  assert.ok(d);
  assert.equal(d.extensii.length, 3);
  punct(d.extensii[0]![0], 40, 51); punct(d.extensii[0]![1], 40, 130);
  punct(d.extensii[1]![0], 40, 130); punct(d.extensii[1]![1], 39.05, 132.5);
  punct(d.extensii[2]![0], 39.05, 132.5); punct(d.extensii[2]![1], 39.05, 135);
});

test('cotul pe o linie scurtă se strânge: j = (l − gol) / 3', () => {
  // l = 4, golul 1: j = min(2,5; 1) = 1; bucățile 1→2, 2→(3, cot), (3, cot)→(4, cot).
  const d = desenPozitie('x', { x: 0, y: 0 }, 4, 1, STIL_IMPLICIT, '0');
  assert.ok(d);
  punct(d.extensii[0]![0], 0, 1); punct(d.extensii[0]![1], 0, 2);
  punct(d.extensii[1]![1], 1, 3); punct(d.extensii[2]![1], 1, 4);
});

test('desenul Y spre stânga: d negativ, linia la stânga, cifra orizontală, după capăt', () => {
  const d = desenPozitie('y', { x: 40, y: 50 }, -15, 0, STIL_IMPLICIT, '50');
  assert.ok(d);
  punct(d.extensii[0]![0], 39, 50); punct(d.extensii[0]![1], 25, 50);
  assert.equal(d.text.unghi, 0);
  punct(d.text.p, 25 - 1 - 2.1, 50 - 1.75, 'baza cifrei');
});

test('o linie nu mai lungă decât golul nu se desenează', () => {
  assert.equal(desenPozitie('x', { x: 0, y: 0 }, 1, 0, STIL_IMPLICIT, '0'), null);
  assert.equal(desenPozitie('y', { x: 0, y: 0 }, -0.5, 0, STIL_IMPLICIT, '0'), null);
  assert.notEqual(desenPozitie('x', { x: 0, y: 0 }, 1.5, 0, STIL_IMPLICIT, '0'), null);
});

test('centrul unui cerc; un dreptunghi și un „D” (un arc și o linie) nu sunt cercuri', () => {
  const el = elementeFoaie(document(), 0);
  const c = el.find((e) => e.instanta === 'i3');
  const r = el.find((e) => e.instanta === 'i4');
  const d = el.find((e) => e.instanta === 'i6');
  assert.ok(c && r && d);
  punct(centruCerc(c)!, 100, 30);
  assert.equal(centruCerc(r), null);
  assert.equal(centruCerc(d), null);
});

test('locurile cifrelor: departe, pe loc; lipite, la pas, centrate pe punctele lor; oricare ordine', () => {
  assert.deepEqual(locuriCifre([0, 10, 20], 4.9), [0, 10, 20]);
  const trei = locuriCifre([0, 1, 2], 4.9);
  aproape(trei[0]!, -3.9); aproape(trei[1]!, 1); aproape(trei[2]!, 5.9);
  const amestec = locuriCifre([2, 0, 1], 4.9);
  aproape(amestec[0]!, 5.9); aproape(amestec[1]!, -3.9); aproape(amestec[2]!, 1);
});

test('locurile cifrelor: un grup tras înapoi nu trece de vecinul din stânga', () => {
  // Lacom: 0, 5, 9,9; grupul {5; 9,9} ar vrea −2,4, dar vecinul de la 0 îl ține la 4,9.
  const l = locuriCifre([0, 5, 5.1], 4.9);
  aproape(l[0]!, 0); aproape(l[1]!, 4.9); aproape(l[2]!, 9.8);
});

test('„Cotează găurile”: X și Y ale fiecărui centru, fără dreptunghi, o pereche la cercurile concentrice', () => {
  const doc = document();
  const noi = coteGauri(doc, 0, ['i1', 'i2', 'i3', 'i4', 'i5'], 10, STIL_IMPLICIT, [], true);
  assert.equal(noi.length, 8);
  const x = noi.filter((c) => c.axa === 'x'), y = noi.filter((c) => c.axa === 'y');
  assert.equal(x.length, 4); assert.equal(y.length, 4);
  // Liniile X: până la y = 135; Y: până la x = 25.
  assert.deepEqual(x.map((c) => c.linie.d), [85, 55, 105, 15]);
  assert.deepEqual(y.map((c) => c.linie.d), [-15, -18, -75, -125]);
  // Cifrele X ale lui i1 (40) și i2 (43) se ating: 40 și 44,9, apoi trase înapoi cu 0,95: cotul −0,95 și +0,95.
  aproape(x[0]!.linie.u!, -0.95); aproape(x[1]!.linie.u!, 0.95);
  assert.equal(x[2]!.linie.u, undefined); assert.equal(x[3]!.linie.u, undefined);
  assert.ok(y.every((c) => c.linie.u === undefined));
  // Legate de centrul cercului.
  for (const c of noi) assert.deepEqual(c.puncte[0].legatura?.loc, { fel: 'centru', k: 0 });
  assert.deepEqual(noi.map((c) => c.puncte[0].legatura?.instanta), ['i1', 'i2', 'i3', 'i5', 'i1', 'i2', 'i3', 'i5']);
  assert.equal(new Set(noi.map((c) => c.id)).size, 8);
});

test('„Cotează găurile” de două ori nu pune nimic nou; libere, fără legătură; fără cercuri, nimic', () => {
  const doc = document();
  const prima = coteGauri(doc, 0, ['i1', 'i3'], 10, STIL_IMPLICIT, [], true);
  assert.equal(prima.length, 4);
  assert.deepEqual(coteGauri(doc, 0, ['i1', 'i3'], 10, STIL_IMPLICIT, prima, true), []);
  const libere = coteGauri(doc, 0, ['i3'], 10, STIL_IMPLICIT, [], false);
  assert.equal(libere.length, 2);
  assert.ok(libere.every((c) => c.puncte[0].legatura === undefined));
  punct(libere[0]!.puncte[0], 100, 30);
  assert.deepEqual(coteGauri(doc, 0, ['i4'], 10, STIL_IMPLICIT, [], true), []);
});
