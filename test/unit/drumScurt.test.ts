/**
 * Felia 28.9↑s-1 (ADR 0297, S1): ordinea pieselor unui rând pe drumul cel mai scurt. Partea pură: o permutare a pieselor
 * (fiecare cu pornirea și capătul ei), de unde a rămas freza. Oracolul: lungimea drumului socotită aici, independent, și un
 * „cel mai apropiat următor” scris aici; ordinea găsită nu e mai lungă nici decât a desenului, nici decât el.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lungimeDrum, ordineDrumScurt, type PiesaDrum } from '../../src/cam/drumScurt.ts';

type P = { readonly x: number; readonly y: number };
const d = (a: P, b: P): number => Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);

/** Lungimea rapidelor, independent: de la `de` la prima pornire, apoi de la fiecare capăt la pornirea următoare. */
function lungime(piese: readonly PiesaDrum[], ordine: readonly number[], de: P | null): number {
  let s = 0;
  let aici = de;
  for (const i of ordine) {
    const p = piese[i] as PiesaDrum;
    if (aici !== null) s += d(aici, p.start);
    aici = p.capat;
  }
  return s;
}

/** „Cel mai apropiat următor”, scris aici: oracolul de jos al îmbunătățirii. */
function apropiat(piese: readonly PiesaDrum[], de: P | null): number[] {
  const ramase = new Set(piese.map((_, i) => i));
  const rez: number[] = [];
  let aici = de;
  if (aici === null && piese.length > 0) { rez.push(0); ramase.delete(0); aici = (piese[0] as PiesaDrum).capat; }
  while (ramase.size > 0) {
    let best = -1, bd = Infinity;
    for (const i of ramase) { const v = d(aici as P, (piese[i] as PiesaDrum).start); if (v < bd) { bd = v; best = i; } }
    rez.push(best); ramase.delete(best); aici = (piese[best] as PiesaDrum).capat;
  }
  return rez;
}

function aleator(samanta: number): () => number {
  let s = samanta >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const ePermutare = (o: readonly number[], n: number): boolean => o.length === n && new Set(o).size === n && o.every((i) => Number.isInteger(i) && i >= 0 && i < n);
const identitate = (n: number): number[] => Array.from({ length: n }, (_, i) => i);

test('grila de 20 de cercuri din audit (5 × 4, la 50 mm), amestecate: drumul intern are 950 mm, minimul (19 pași de cel puțin 50 mm)', () => {
  const r = aleator(20);
  const puncte: P[] = [];
  for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) puncte.push({ x: 50 + 50 * i, y: 50 + 50 * j });
  // Amestecate (Fisher–Yates, cu sămânță), ca un SVG în care cercurile stau în ordinea fișierului.
  for (let i = puncte.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [puncte[i], puncte[j]] = [puncte[j] as P, puncte[i] as P]; }
  const piese = puncte.map((p) => ({ start: p, capat: p }));
  const ordine = ordineDrumScurt(piese, { x: 0, y: 0 });
  assert.ok(ePermutare(ordine, 20));
  // Fără primul drum (de la XY0): fiecare pas trece de la un cerc la altul, deci are cel puțin 50 mm.
  const intern = lungime(piese, ordine, null);
  assert.ok(Math.abs(intern - 950) < 1e-9, `drumul intern: ${intern}`);
  // Și față de ordinea fișierului, cât spune auditul (rapidele de peste două ori mai lungi).
  assert.ok(lungime(piese, identitate(20), null) > 2 * intern, `ordinea fișierului: ${lungime(piese, identitate(20), null)}`);
  assert.ok(Math.abs(lungimeDrum(piese, ordine, { x: 0, y: 0 }) - lungime(piese, ordine, { x: 0, y: 0 })) < 1e-9);
});

test('pe proprietăți (2 000 de cazuri): o permutare, nu mai lungă decât desenul și decât „cel mai apropiat”; lungimea, aceeași cu a oracolului', () => {
  for (let caz = 0; caz < 2000; caz++) {
    const r = aleator(1000 + caz);
    const n = 1 + Math.floor(r() * 40);
    // O parte din cazuri au căi deschise (pornirea și capătul diferite), restul bucle (aceeași).
    const deschise = r() < 0.5;
    const piese: PiesaDrum[] = Array.from({ length: n }, () => {
      const s = { x: Math.round(r() * 3000) / 10, y: Math.round(r() * 2000) / 10 };
      const c = deschise && r() < 0.7 ? { x: s.x + (r() - 0.5) * 80, y: s.y + (r() - 0.5) * 80 } : s;
      return { start: s, capat: c };
    });
    const de = r() < 0.2 ? null : { x: r() * 300, y: r() * 200 };
    const o = ordineDrumScurt(piese, de);
    assert.ok(ePermutare(o, n), `cazul ${caz}`);
    if (de === null) assert.equal(o[0], 0, `cazul ${caz}: fără loc de pornire, prima piesă a desenului rămâne prima`);
    const L = lungime(piese, o, de);
    assert.ok(Math.abs(lungimeDrum(piese, o, de) - L) < 1e-6, `cazul ${caz}`);
    assert.ok(L <= lungime(piese, identitate(n), de) + 1e-9, `cazul ${caz}: mai lung decât desenul`);
    assert.ok(L <= lungime(piese, apropiat(piese, de), de) + 1e-6, `cazul ${caz}: mai lung decât „cel mai apropiat”`);
    // Aceeași ordine la a doua chemare (fără stare, fără timp).
    assert.deepEqual(ordineDrumScurt(piese, de), o);
  }
});

test('o ordine care nu e mai scurtă decât a desenului rămâne a desenului, exact (programul, octet cu octet)', () => {
  // Pe o linie, deja în ordine: nimic mai scurt.
  const piese = [0, 10, 20, 30, 40].map((x) => ({ start: { x, y: 0 }, capat: { x, y: 0 } }));
  assert.deepEqual(ordineDrumScurt(piese, { x: 0, y: 0 }), [0, 1, 2, 3, 4]);
  // Două piese la aceeași distanță: egalitatea nu schimbă nimic.
  const egale = [{ start: { x: 10, y: 0 }, capat: { x: 10, y: 0 } }, { start: { x: -10, y: 0 }, capat: { x: -10, y: 0 } }];
  assert.deepEqual(ordineDrumScurt(egale, { x: 0, y: 0 }), [0, 1]);
  assert.deepEqual(ordineDrumScurt([], { x: 0, y: 0 }), []);
  assert.deepEqual(ordineDrumScurt([{ start: { x: 5, y: 5 }, capat: { x: 6, y: 6 } }], null), [0]);
});

test('căile deschise nu se întorc: capătul fiecărei piese e cel dat, iar drumul ține de el', () => {
  // A merge spre dreapta (0 → 100), B pornește lângă capătul lui A; C pornește lângă începutul lui A.
  const A = { start: { x: 0, y: 0 }, capat: { x: 100, y: 0 } };
  const B = { start: { x: 101, y: 0 }, capat: { x: 200, y: 0 } };
  const C = { start: { x: -1, y: 50 }, capat: { x: -1, y: 60 } };
  const o = ordineDrumScurt([C, B, A], { x: 0, y: 0 });
  // „Cel mai apropiat” ar lua A (la 0 mm), apoi B (la 1 mm), apoi C: 208,1 mm. Mutarea lui C în față dă C, A, B: 50 + 60 + 1 =
  // 111 mm, cel mai scurt dintre cele șase ordini; o cale întoarsă (B înaintea lui A, cu capătul lui A lângă pornirea lui B) nu.
  assert.deepEqual(o, [0, 2, 1]);
  assert.ok(Math.abs(lungimeDrum([C, B, A], o, { x: 0, y: 0 }) - (Math.sqrt(1 + 2500) + Math.sqrt(1 + 3600) + 1)) < 1e-9);
});

test('multe piese (3 000): o permutare, mai scurtă decât desenul, cu un număr fix de pași (aceeași pe orice mașină)', () => {
  const r = aleator(3000);
  const piese = Array.from({ length: 3000 }, () => { const p = { x: r() * 2440, y: r() * 1220 }; return { start: p, capat: p }; });
  const o = ordineDrumScurt(piese, { x: 0, y: 0 });
  assert.ok(ePermutare(o, 3000));
  assert.ok(lungime(piese, o, { x: 0, y: 0 }) < lungime(piese, identitate(3000), { x: 0, y: 0 }) / 5);
  assert.deepEqual(ordineDrumScurt(piese, { x: 0, y: 0 }), o);
});
