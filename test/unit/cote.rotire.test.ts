import { test } from 'node:test';
import assert from 'node:assert/strict';
import { centrulRazei, indexLume, punctAncora, valoareCota } from '../../src/model/cote.ts';
import { documentNou, type AncoraCota, type Cota, type Document, type FelCota, type LocCota } from '../../src/model/document.ts';

/**
 * Cererea owner-ului din 05.12.2026 (felia 10.4↑n): „am trasat o raza, dar, daca rotesc cercul ea nu se pastreaza”. În
 * captură, un cerc cu o cotă din centru până la cadranul din dreapta, „283,17”; rotit cu 30°, „245,24” = 283,17 · cos 30°.
 *
 * Proba arată, pe hârtie, ce face fiecare fel de cotă cu capetele în centru și pe cadranul 0 când cercul (și un arc) se
 * rotesc în jurul centrului: cadranul urmează axele elementului, deci se mută pe cerc cu unghiul rotirii; orizontala și
 * verticala își schimbă valoarea (r · cos θ, r · sin θ), aliniata, raza și diametrul nu. Apoi, cauza: din Automată, două
 * puncte (centrul, apoi cadranul) dădeau orizontala; acum, centrul unui cerc sau al unui arc și un punct de pe el dau raza
 * (`centrulRazei`).
 */
const R = 283.17;
const ID = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };

/** Piesa „p”: cercul „c” de rază R, cu centrul în (0, 0) în piesă, și arcul „a” (semicercul de sus, din (−R, 0) în (R, 0),
 *  orar, deci prin (0, R)), cu centrul tot în (0, 0). Instanța la (500, 400), rotită cu `rotire` grade. */
function document(rotire: number): Document {
  const d = documentNou({ latime: 1200, inaltime: 900, grosime: 18 });
  const f = d.foi[0];
  if (!f) throw new Error('fără foaie');
  return {
    ...d,
    piese: [{
      id: 'p', operatii: [],
      radacina: {
        tip: 'grup', id: 'g', matrice: { ...ID }, copii: [
          { tip: 'element', id: 'c', matrice: { ...ID }, forma: { tip: 'cerc', raza: R } },
          {
            tip: 'element', id: 'a', matrice: { ...ID }, forma: {
              tip: 'cale', inchis: false, varfuri: [{ p: { x: -R, y: 0 }, s: { tip: 'A', bulge: -1 } }, { p: { x: R, y: 0 }, s: { tip: 'L' } }],
            },
          },
        ],
      },
    }],
    foi: [{ ...f, instante: [{ id: 'i1', piesa: 'p', x: 500, y: 400, rotire }] }],
  };
}

const legata = (nod: string, loc: LocCota, n: number): AncoraCota => ({ x: -999, y: -999, legatura: { instanta: 'i1', nod, loc, n } });
const cota = (fel: FelCota, nod: string, n: number): Cota => ({
  id: 'k', fel, puncte: [legata(nod, { fel: 'centru', k: 0 }, n), legata(nod, { fel: 'cadran', k: 0, q: 0 }, n)], linie: { d: 0 },
});
function valoare(c: Cota, rotire: number): number {
  const lume = indexLume(document(rotire), 0);
  const p = (c.puncte ?? []).map((a) => punctAncora(a, lume));
  assert.ok(p.every((q) => q.stare === 'legata'), 'capetele rămân legate');
  const v = valoareCota(c, p.map((q) => q.p));
  assert.ok(v !== null);
  return v;
}
const aproape = (a: number, b: number, unde: string, tol = 1e-6): void => { assert.ok(Math.abs(a - b) < tol, `${unde}: ${a}, nu ${b}`); };

test('captura owner-ului: orizontala din centru la cadran, pe cercul rotit cu 30°, dă 245,24 (r · cos 30°)', () => {
  const c = cota('orizontala', 'c', 2);
  aproape(valoare(c, 0), R, 'nerotit');
  aproape(valoare(c, 30), R * Math.cos(Math.PI / 6), 'rotit cu 30°');
  // 283,17 e rotunjit pe ecran: valoarea din captură, 245,24, e la cel mult o sutime de r · cos 30°.
  aproape(valoare(c, 30), 245.24, 'cifra din captură', 0.01);
});

test('cadranul urmează axele elementului: pe cercul rotit cu 30°, cadranul 0 e la 30° pe cerc', () => {
  const lume = indexLume(document(30), 0);
  const q = punctAncora(legata('c', { fel: 'cadran', k: 0, q: 0 }, 2), lume).p;
  aproape(q.x, 500 + R * Math.cos(Math.PI / 6), 'x');
  aproape(q.y, 400 + R * Math.sin(Math.PI / 6), 'y');
});

test('fiecare fel, pe cerc și pe arc, rotit cu 0°, 30°, 90°: orizontala și verticala se schimbă, celelalte rămân', () => {
  for (const nod of ['c', 'a'] as const) {
    const n = nod === 'c' ? 2 : 1;
    for (const grade of [0, 30, 90]) {
      const u = (grade * Math.PI) / 180, unde = `${nod}, ${grade}°`;
      aproape(valoare(cota('orizontala', nod, n), grade), R * Math.abs(Math.cos(u)), `orizontala, ${unde}`);
      aproape(valoare(cota('verticala', nod, n), grade), R * Math.abs(Math.sin(u)), `verticala, ${unde}`);
      aproape(valoare(cota('aliniata', nod, n), grade), R, `aliniata, ${unde}`);
      aproape(valoare(cota('raza', nod, n), grade), R, `raza, ${unde}`);
      aproape(valoare(cota('diametru', nod, n), grade), 2 * R, `diametrul, ${unde}`);
    }
  }
});

test('centrulRazei: centrul unui cerc și un punct de pe el, în orice ordine, pe cercul rotit sau nu', () => {
  for (const grade of [0, 30, 90]) {
    const lume = indexLume(document(grade), 0);
    const u = (grade * Math.PI) / 180;
    const c = { x: 500, y: 400 }, q = { x: 500 + R * Math.cos(u), y: 400 + R * Math.sin(u) };
    assert.equal(centrulRazei(c, q, lume), 0, `${grade}°: centrul întâi`);
    assert.equal(centrulRazei(q, c, lume), 1, `${grade}°: punctul de pe cerc întâi`);
    // Oricare punct de pe cerc, nu doar cadranele.
    assert.equal(centrulRazei(c, { x: 500 + R * Math.cos(2), y: 400 + R * Math.sin(2) }, lume), 0, `${grade}°: alt punct`);
  }
});

test('centrulRazei: nimic între alte puncte (centrul și un punct din afara cercului, două puncte de pe cerc, centrul de două ori)', () => {
  const lume = indexLume(document(30), 0);
  const c = { x: 500, y: 400 };
  assert.equal(centrulRazei(c, { x: 500 + R + 1, y: 400 }, lume), null, 'în afara cercului');
  assert.equal(centrulRazei(c, { x: 500 + R / 2, y: 400 }, lume), null, 'înăuntru');
  assert.equal(centrulRazei({ x: 500 + R, y: 400 }, { x: 500 - R, y: 400 }, lume), null, 'două puncte de pe cerc');
  assert.equal(centrulRazei(c, c, lume), null, 'același punct');
  assert.equal(centrulRazei({ x: 0, y: 0 }, { x: R, y: 0 }, lume), null, 'nu e centrul niciunui cerc');
});

test('centrulRazei: pe arc, doar un punct de pe arc, nu de pe restul cercului lui', () => {
  // Doar arcul „a”: cercul „c” scos, ca să nu răspundă el.
  const d = document(0);
  const p = d.piese[0]!;
  const doc: Document = { ...d, piese: [{ ...p, radacina: { ...p.radacina, copii: p.radacina.tip === 'grup' ? p.radacina.copii.filter((x) => x.id === 'a') : [] } as typeof p.radacina }] };
  const lume = indexLume(doc, 0);
  const c = { x: 500, y: 400 };
  // Instanța nerotită: arcul trece prin (0, R) în piesă, deci (500, 400 + R) pe foaie.
  assert.equal(centrulRazei(c, { x: 500, y: 400 + R }, lume), 0, 'mijlocul arcului');
  assert.equal(centrulRazei(c, { x: 500, y: 400 - R }, lume), null, 'pe cerc, dar în afara arcului');
});
