/**
 * Felia 28.9↑g-7 (constatările 2 și 3 ale dublei recenzii a lui 28.9↑g-6): `ordineGlobala` strică exact cele mai puține foi când
 * sunt cel mult `FOI_CAUTARE_EXACTA` foi implicate în cicluri (față de o căutare prin forță brută pe toate ordinile, scrisă aici);
 * peste, regula lacomă, cu departajarea ei pe foile de mai jos; după o ruptură, componenta ruptă se termină întâi, deci „A mea”
 * nemutată nu aduce un risc pe care „Automată” nu-l are.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aliniatePeGlobal, ceDifera, FOI_CAUTARE_EXACTA, ordineGlobala, riscuriToate, type RandOrdine } from '../../src/ui/ordineExport.ts';

/** Câte foi nu-și urmează lista în ordinea dată. */
const stricate = (foi: readonly (readonly string[])[], ordine: readonly string[]): number => {
  const loc = new Map(ordine.map((c, i) => [c, i] as const));
  return foi.filter((f) => f.some((c, i) => i > 0 && (loc.get(c) as number) < (loc.get(f[i - 1] as string) as number))).length;
};

/** Cel mai mic număr de foi stricate, pe toate ordinile rândurilor (forța brută). */
function minimBrut(foi: readonly (readonly string[])[]): number {
  const chei = [...new Set(foi.flat())];
  let cel = Infinity;
  const permuta = (rest: string[], acum: string[]): void => {
    if (rest.length === 0) { cel = Math.min(cel, stricate(foi, acum)); return; }
    for (let i = 0; i < rest.length; i++) permuta([...rest.slice(0, i), ...rest.slice(i + 1)], [...acum, rest[i] as string]);
  };
  permuta(chei, []);
  return cel;
}

test('exemplul recenziei [[a,c],[c,b,a],[c,a]]: exact, o singură foaie stricată (prima); regula lacomă strica două', () => {
  const foi = [['a', 'c'], ['c', 'b', 'a'], ['c', 'a']];
  const r = ordineGlobala(foi);
  assert.deepEqual(r.ordine, ['c', 'b', 'a']);
  assert.deepEqual([...r.conflicte], [0]);
  assert.deepEqual([...ordineGlobala(foi, 0).conflicte].sort(), [1, 2]);
});

test('două cicluri independente: se strică foile de mai jos ale fiecăruia, iar ordinea urmează prima apariție', () => {
  const r = ordineGlobala([['a', 'b'], ['b', 'a'], ['c', 'd'], ['d', 'c']]);
  assert.deepEqual(r.ordine, ['a', 'b', 'c', 'd']);
  assert.deepEqual([...r.conflicte].sort(), [1, 3]);
});

test('pe proprietăți (2 000 de cazuri mici): exact cât minimul găsit prin forță brută; lacom, niciodată mai puțin', () => {
  let s = 4242;
  const r = (): number => { s = (s * 1103515245 + 12345) >>> 0; return s / 4294967296; };
  let mai = 0;
  for (let caz = 0; caz < 2000; caz++) {
    const nF = 2 + Math.floor(r() * 5), nR = 3 + Math.floor(r() * 3);
    const foi: string[][] = [];
    for (let k = 0; k < nF; k++) {
      const l = Array.from({ length: nR }, (_, i) => String.fromCharCode(97 + i)).filter(() => r() < 0.75);
      for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [l[i], l[j]] = [l[j] as string, l[i] as string]; }
      foi.push(l);
    }
    const min = minimBrut(foi);
    const exact = ordineGlobala(foi);
    assert.equal(exact.conflicte.size, min, `cazul ${caz}: ${JSON.stringify(foi)}`);
    assert.equal(stricate(foi, exact.ordine), min, `cazul ${caz}: conflictele spuse nu sunt ale ordinii`);
    const lacom = ordineGlobala(foi, 0);
    assert.ok(lacom.conflicte.size >= min);
    if (lacom.conflicte.size > min) mai++;
  }
  // Regula lacomă nu e minimă pe toate (de aici căutarea exactă): martorul.
  assert.ok(mai > 20, `doar ${mai} cazuri în care regula lacomă strică mai multe foi`);
});

test('peste limită, regula lacomă: departajarea pe foile de mai jos compară foile stricate crescător (otrava Q08)', () => {
  const foi = [['b', 'd', 'a', 'c'], ['c', 'd', 'b'], ['c', 'a', 'b', 'd'], ['b', 'd', 'c'], ['d', 'a', 'b'], ['d', 'b', 'c']];
  assert.deepEqual(ordineGlobala(foi, 0).ordine, ['c', 'a', 'd', 'b']);
  // Cu căutarea exactă (șase foi, sub limită), patru foi stricate în loc de cinci.
  assert.ok(foi.length <= FOI_CAUTARE_EXACTA);
  assert.equal(ordineGlobala(foi).conflicte.size, 4);
  assert.equal(ordineGlobala(foi, 0).conflicte.size, 5);
});

test('„A mea” nemutată (aliniată pe ordinea globală) nu aduce un risc pe care „Automată” nu-l are (constatarea 2, repro1)', () => {
  // Foaia 3: B în P; A în afara lui. Foile 1 și 2 cer A, P și A, B; foaia 3, B, A, P: ciclul A / B se rupe.
  const foi = [['A/o', 'P/ext'], ['A/o', 'B/o'], ['B/o', 'A/o', 'P/ext']];
  const R = new Map<string, RandOrdine>([
    ['A/o', { piesa: 'A', latura: 'interior', despartire: false, vcarve: null }],
    ['B/o', { piesa: 'B', latura: 'interior', despartire: false, vcarve: null }],
    ['P/ext', { piesa: 'P', latura: 'exterior', despartire: false, vcarve: null, inauntru: ['B/o'] }],
  ]);
  const aliniate = aliniatePeGlobal(foi);
  assert.deepEqual(aliniate, [['A/o', 'P/ext'], ['A/o', 'B/o'], ['A/o', 'B/o', 'P/ext']]);
  assert.deepEqual(riscuriToate(aliniate, () => R).riscuri, []);
  // Pe listele foilor (foaia 3 cu B întâi), doar conflictul foii 3: exteriorul lui P rămâne după B.
  assert.deepEqual(riscuriToate(foi, () => R).riscuri.map((x) => x.fel), ['conflict']);
});

test('ordinea globală ținută între randări: același rezultat, iar o copie schimbată nu strică următoarea cerere', () => {
  const foi = [['x', 'y', 'z'], ['z', 'x']];
  const a = ordineGlobala(foi);
  const ordine = [...a.ordine], conflicte = [...a.conflicte];
  a.ordine.reverse();
  const b = ordineGlobala(foi);
  assert.notDeepEqual(b.ordine, a.ordine);
  assert.deepEqual(b.ordine, ordine);
  // Și răspunsul dat din memorie e o copie: schimbat, nu strică cererea următoare.
  b.ordine.reverse();
  (b.conflicte as Set<number>).clear();
  const c = ordineGlobala(foi.map((f) => [...f]));
  assert.deepEqual(c.ordine, ordine);
  assert.deepEqual([...c.conflicte], conflicte);
});

test('la egalitate, mulțimea minimă e cea cu foile mai jos, nu ultima găsită: trei cicluri pe patru foi', () => {
  // a/b între foile 1 și 2 (indicii 0 și 1), c/d între 3 și 4, e/f între 1 și 3. Minime de câte două foi: {0, 2}, {0, 3},
  // {1, 2}; cea cu foile mai jos e {1, 2} (comparate crescător, prima diferită mai mare), deși {0, 3} se găsește ultima.
  const foi = [['a', 'b', 'e', 'f'], ['b', 'a'], ['c', 'd', 'f', 'e'], ['d', 'c']];
  const r = ordineGlobala(foi);
  assert.deepEqual([...r.conflicte].sort(), [1, 2]);
  assert.deepEqual(r.ordine, ['a', 'b', 'd', 'c', 'e', 'f']);
});

test('textul conflictului spune doar ce diferă: bucata cea mai scurtă în afara căreia fiecare rând e la locul lui', () => {
  assert.deepEqual(ceDifera([1, 2, 5, 3, 4, 6, 7]), { de: 3, pana: 5, ordine: [5, 3, 4] });
  assert.deepEqual(ceDifera([2, 1]), { de: 1, pana: 2, ordine: [2, 1] });
  const patruzeci = Array.from({ length: 40 }, (_, i) => i + 1);
  [patruzeci[20], patruzeci[21]] = [22, 21];
  assert.deepEqual(ceDifera(patruzeci), { de: 21, pana: 22, ordine: [22, 21] });
});
