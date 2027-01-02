/**
 * Felia 28.9↑g-6 (recenzia lui 28.9↑g-5), partea care se poate judeca pe funcțiile de dinainte:
 * - un ciclu al ordinii globale se rupe înăuntrul lui, la rândul care strică cele mai puține foi (la egalitate, foile de sus își
 *   păstrează ordinea), nu la primul rând nepus, care poate doar urma după ciclu (`[[Y], [A, B, Y], [B, A]]` stricea și foaia 2);
 * - pe o foaie cu conflict, riscul spune ordinea în care se taie de fapt (`reala`, locurile din listă), iar celelalte rânduri puse
 *   în pericol (`alte`) sunt pe locurile listei, crescător.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ordineGlobala, riscuriToate, type RandOrdine } from '../../src/ui/ordineExport.ts';

const g = (foi: string[][]): { ordine: string[]; conflicte: number[] } => ((x) => ({ ordine: x.ordine, conflicte: [...x.conflicte].sort() }))(ordineGlobala(foi));

test('ciclul se rupe înăuntrul lui: un rând care doar urmează după ciclu nu e tras înainte (foaia 2 nu se strică)', () => {
  assert.deepEqual(g([['Y'], ['A', 'B', 'Y'], ['B', 'A']]), { ordine: ['A', 'B', 'Y'], conflicte: [2] });
  assert.deepEqual(g([['Y', 'Z'], ['A', 'B', 'Y'], ['B', 'A'], ['Z']]), { ordine: ['A', 'B', 'Y', 'Z'], conflicte: [2] });
});

test('la egalitate, foile de sus își păstrează ordinea (se taie în ordinea primei foi)', () => {
  assert.deepEqual(g([['A', 'B', 'Y'], ['B', 'A'], ['Y']]), { ordine: ['A', 'B', 'Y'], conflicte: [1] });
  assert.deepEqual(g([['A', 'B'], ['B', 'C'], ['C', 'A']]), { ordine: ['A', 'B', 'C'], conflicte: [2] });
  assert.deepEqual(g([['P', 'Q'], ['Q', 'P']]), { ordine: ['P', 'Q'], conflicte: [1] });
});

test('o foaie deja stricată de o ruptură nu se mai socotește la ruptura următoare', () => {
  // Întâi ciclul A, B (rupt la A, strică foaia 2); apoi C, D: la C, foaia 2 e deja stricată, deci nu costă nimic, iar ruptura la D ar
  // strica și foaia 3.
  assert.deepEqual(g([['A', 'B', 'C'], ['B', 'A', 'D', 'C'], ['C', 'D']]), { ordine: ['A', 'B', 'C', 'D'], conflicte: [1] });
});

test('ruptura care strică mai puține foi câștigă și față de ordinea primei foi', () => {
  // Foaia 1 vrea A înaintea lui B; foile 2 și 3, B înaintea lui A: ruptura la B strică doar foaia 1.
  assert.deepEqual(g([['A', 'B'], ['B', 'A'], ['B', 'A']]), { ordine: ['B', 'A'], conflicte: [0] });
});

/** Generatorul mic, cu sămânță. */
function aleator(samanta: number): () => number {
  let s = samanta >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let x = s;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

/** Rândurile la care ajunge `x` pe muchiile listelor (perechile vecine), scris aici, fără `ordineGlobala`. */
function ajunge(foi: readonly (readonly string[])[]): (a: string, b: string) => boolean {
  const dupa = new Map<string, Set<string>>();
  for (const f of foi) for (let i = 1; i < f.length; i++) {
    const s = dupa.get(f[i - 1] as string) ?? new Set<string>();
    s.add(f[i] as string);
    dupa.set(f[i - 1] as string, s);
  }
  const memo = new Map<string, Set<string>>();
  const de = (a: string): Set<string> => {
    const m = memo.get(a);
    if (m) return m;
    const vazute = new Set<string>(), stiva = [a];
    while (stiva.length > 0) for (const y of dupa.get(stiva.pop() as string) ?? []) if (!vazute.has(y)) { vazute.add(y); stiva.push(y); }
    memo.set(a, vazute);
    return vazute;
  };
  return (a, b) => de(a).has(b);
}

test('pe proprietăți (4 000 de cazuri): orice pereche vecină tăiată invers stă pe un ciclu al listelor; fără ciclu, nicio foaie stricată', () => {
  for (let caz = 0; caz < 4000; caz++) {
    const r = aleator(77_000 + caz);
    const nk = 2 + Math.floor(r() * 6), nf = 2 + Math.floor(r() * 4);
    const chei = Array.from({ length: nk }, (_, i) => `k${String(i)}`);
    const foi = Array.from({ length: nf }, () => chei.filter(() => r() < 0.6).sort(() => r() - 0.5));
    const { ordine, conflicte } = ordineGlobala(foi);
    assert.deepEqual([...ordine].sort(), [...new Set(foi.flat())].sort(), `caz ${String(caz)}`);
    const loc = new Map(ordine.map((c, i) => [c, i] as const));
    const r2 = ajunge(foi);
    foi.forEach((f, k) => {
      let stricata = false;
      for (let i = 1; i < f.length; i++) {
        const a = f[i - 1] as string, b = f[i] as string;
        if ((loc.get(b) as number) < (loc.get(a) as number)) {
          stricata = true;
          // Tăiată invers: b ajunge la a, deci perechea e pe un ciclu (altfel ruptura n-avea de ce să fie aici).
          assert.ok(r2(b, a), `caz ${String(caz)}, foaia ${String(k)}: ${a} → ${b} tăiată invers fără ciclu (${JSON.stringify(foi)} → ${ordine.join(' ')})`);
        }
      }
      assert.equal(conflicte.has(k), stricata, `caz ${String(caz)}, foaia ${String(k)}`);
    });
  }
});

const ext = (piesa: string, inauntru: readonly string[] = []): RandOrdine => ({ piesa, latura: 'exterior', despartire: false, vcarve: null, inauntru });
const int = (piesa: string): RandOrdine => ({ piesa, latura: 'interior', despartire: false, vcarve: null });

test('pe o foaie cu conflict, riscul spune ordinea reală (locurile listei), iar celelalte rânduri puse în pericol sunt pe locurile listei, crescător', () => {
  // Foaia 1: P, Q (piese comune). Foaia 2: Q, P, X, Y, iar X și Y stau în P. Globala: P, Q, ... deci foaia 2 se taie P, Q, X, Y.
  const foi = [['p/o', 'q/o'], ['q/o', 'y/o', 'p/o', 'x/o']];
  const randuri = (k: number): Map<string, RandOrdine> => new Map(k === 0
    ? [['p/o', ext('p')], ['q/o', ext('q')]]
    : [['q/o', ext('q')], ['y/o', int('y')], ['p/o', ext('p', ['x/o', 'y/o'])], ['x/o', int('x')]]);
  const { riscuri, reale } = riscuriToate(foi, randuri);
  assert.deepEqual(reale, [['p/o', 'q/o'], ['p/o', 'q/o', 'y/o', 'x/o']]);
  const pe2 = riscuri.filter((r) => r.foaie === 1);
  // Ordinea reală, pe locurile listei foii 2 (q 1, y 2, p 3, x 4): p, q, y, x = 3, 1, 2, 4.
  assert.deepEqual(pe2[0], { fel: 'conflict', a: 0, b: 0, reala: [3, 1, 2, 4], foaie: 1 });
  // P (locul 3) se taie înaintea lui Y (locul 2) și a lui X (locul 4): primul în ordinea reală e Y; celelalte, crescător.
  assert.deepEqual(pe2[1], { fel: 'exterior', a: 3, b: 2, alte: [4], foaie: 1 });
});

test('celelalte rânduri puse în pericol, crescător și când ordinea reală le pune invers față de listă', () => {
  // Foaia 1: P, Z, Y, X (piese comune). Foaia 2: X, Y, Z, P, iar X, Y, Z stau în P. Globala le ia ca pe foaia 1 (prima foaie), deci
  // foaia 2 se taie P, Z, Y, X: pe locurile listei ei (X 1, Y 2, Z 3, P 4), 4, 3, 2, 1.
  const foi = [['p/o', 'z/o', 'y/o', 'x/o'], ['x/o', 'y/o', 'z/o', 'p/o']];
  const randuri = (k: number): Map<string, RandOrdine> => new Map([
    ['p/o', ext('p', k === 1 ? ['x/o', 'y/o', 'z/o'] : [])], ['z/o', int('z')], ['y/o', int('y')], ['x/o', int('x')],
  ]);
  const { riscuri, reale } = riscuriToate(foi, randuri);
  assert.deepEqual(reale[1], ['p/o', 'z/o', 'y/o', 'x/o']);
  assert.deepEqual(riscuri.filter((r) => r.foaie === 1), [
    { fel: 'conflict', a: 0, b: 0, reala: [4, 3, 2, 1], foaie: 1 },
    // P (4) înaintea lui Z (3, primul în ordinea reală), Y (2) și X (1): celelalte, crescător.
    { fel: 'exterior', a: 4, b: 3, alte: [1, 2], foaie: 1 },
  ]);
});
