/**
 * Ușa documentului și oracolul independent (`problemeRetetaO`, `test/oracles/document.ts`, scris din contractul din ADR 0325,
 * „Implementarea 19.1↑c”) dau același verdict pe rețeta unui strat din formă, pe frontierele socotite pe hârtie: celula la
 * 0,001 și 100 mm (și imediat în afară), unghiul profilului lângă 0 și 90, raza și scara la 0, coordonatele la ±10⁷, raza unui
 * semicerc la 10 000 mm (coarda 20 000), 10 000 de contururi și 50 000 de vârfuri (și unul în plus).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { incarca } from '../../src/model/incarcare.ts';
import { problemeRetetaO } from '../oracles/document.ts';

const A = 'a'.repeat(64);
const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const varf = (x: number, y: number, s: unknown = { tip: 'L' }): unknown => ({ p: { x, y }, s });
const triunghi = { varfuri: [varf(0, 0), varf(4, 0), varf(0, 3)] };
const BUN = { tip: 'forma', celula: 0.25, contururi: [triunghi], profil: { fel: 'cupola', inaltime: 4 }, start: 0, scara: 1 };

function usa(reteta: unknown): boolean {
  const d = {
    schema: 40, rev: 0,
    piese: [{ id: 'p', operatii: [], radacina: { tip: 'element', id: 'r', matrice: I, forma: { tip: 'relief', nx: 10, ny: 10, celula: 1, straturi: [{ id: 's1', mod: 'aduna', vizibil: true, dale: A, reteta }] } } }],
    foi: [{ id: 'f', stoc: { latime: 100, inaltime: 100, grosime: 18 }, instante: [{ id: 'i', piesa: 'p', x: 0, y: 0, rotire: 0 }] }],
  };
  return incarca(d).ok;
}

const semicerc = (L: number): unknown => ({ varfuri: [varf(0, 0, { tip: 'A', bulge: 1 }), varf(L, 0, { tip: 'A', bulge: 1 })] });
const contururi = (n: number): unknown[] => Array.from({ length: n }, (_, k) => ({ varfuri: [varf(k, 0), varf(k, 1), varf(k + 0.5, 1)] }));
const varfuri = (n: number): unknown => ({ varfuri: Array.from({ length: n }, (_, k) => varf(k * 0.001, (k % 2) * 0.001)) });

const CAZURI: ReadonlyArray<readonly [string, unknown, boolean]> = [
  ['bună', BUN, true],
  ['bună, cu limita și un câmp necunoscut', { ...BUN, limita: -2, altceva: 'x' }, true],
  ['celula 0,001', { ...BUN, celula: 0.001 }, true],
  ['celula 0,000999', { ...BUN, celula: 0.000999 }, false],
  ['celula 100', { ...BUN, celula: 100 }, true],
  ['celula 100,0001', { ...BUN, celula: 100.0001 }, false],
  ['unghiul 0,0001', { ...BUN, profil: { fel: 'unghi', unghi: 0.0001 } }, true],
  ['unghiul 0', { ...BUN, profil: { fel: 'unghi', unghi: 0 } }, false],
  ['unghiul 89,9999', { ...BUN, profil: { fel: 'unghi', unghi: 89.9999 } }, true],
  ['unghiul 90', { ...BUN, profil: { fel: 'unghi', unghi: 90 } }, false],
  ['rotunjit cu raza 0,001', { ...BUN, profil: { fel: 'rotunjit', raza: 0.001, inaltime: 1 } }, true],
  ['rotunjit cu raza 0', { ...BUN, profil: { fel: 'rotunjit', raza: 0, inaltime: 1 } }, false],
  ['rotunjit fără înălțime', { ...BUN, profil: { fel: 'rotunjit', raza: 1 } }, false],
  ['plan cu înălțimea negativă', { ...BUN, profil: { fel: 'plan', inaltime: -3 } }, true],
  ['cupola fără înălțime', { ...BUN, profil: { fel: 'cupola' } }, false],
  ['profilul „val”', { ...BUN, profil: { fel: 'val', inaltime: 1 } }, false],
  ['scara 0', { ...BUN, scara: 0 }, false],
  ['scara negativă', { ...BUN, scara: -1 }, false],
  ['startul lipsă', { ...BUN, start: undefined }, false],
  ['limita text', { ...BUN, limita: '3' }, false],
  ['alt tip', { ...BUN, tip: 'text' }, false],
  ['coordonata 10⁷', { ...BUN, contururi: [{ varfuri: [varf(1e7, 0), varf(0, 0), varf(0, 1)] }] }, true],
  ['coordonata 10⁷ + 1', { ...BUN, contururi: [{ varfuri: [varf(1e7 + 1, 0), varf(0, 0), varf(0, 1)] }] }, false],
  ['semicercul cu raza 10 000', { ...BUN, contururi: [semicerc(20_000)] }, true],
  ['semicercul cu raza 10 000,001', { ...BUN, contururi: [semicerc(20_000.002)] }, false],
  ['un arc cu bulge 0', { ...BUN, contururi: [{ varfuri: [varf(0, 0, { tip: 'A', bulge: 0 }), varf(1, 0)] }] }, false],
  ['o cubică cu un mâner lipsă', { ...BUN, contururi: [{ varfuri: [varf(0, 0, { tip: 'C', c1: { x: 1, y: 1 } }), varf(1, 0)] }] }, false],
  ['un segment necunoscut', { ...BUN, contururi: [{ varfuri: [varf(0, 0, { tip: 'Q' }), varf(1, 0)] }] }, false],
  ['două vârfuri, linii', { ...BUN, contururi: [{ varfuri: [varf(0, 0), varf(1, 0)] }] }, true],
  ['un vârf', { ...BUN, contururi: [{ varfuri: [varf(0, 0)] }] }, false],
  ['niciun contur', { ...BUN, contururi: [] }, false],
  ['10 000 de contururi', { ...BUN, contururi: contururi(10_000) }, true],
  ['10 001 de contururi', { ...BUN, contururi: contururi(10_001) }, false],
  ['50 000 de vârfuri', { ...BUN, contururi: [varfuri(50_000)] }, true],
  ['50 001 de vârfuri', { ...BUN, contururi: [varfuri(25_000), varfuri(25_001)] }, false],
];

for (const [nume, r, bun] of CAZURI) {
  test(`rețeta: ${nume} (${bun ? 'bună' : 'refuzată'})`, () => {
    const o = problemeRetetaO(r);
    assert.equal(o.length === 0, bun, `oracolul: ${o.join('; ')}`);
    assert.equal(usa(r), bun, 'ușa aplicației');
  });
}
