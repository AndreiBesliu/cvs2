/**
 * Felia 28.9↑g-6 (recenzia lui 28.9↑g-5): cu „Toate foile”, „A mea” fără nicio mutare pornea din listele automate puse cap la cap.
 * Rangul e al piesei, unul pe toate foile, deci două foi cu piesele comune în altă ordine automată spuneau un conflict pe care omul
 * nu-l făcuse (cazul REC-1). Acum „A mea”, intrarea în „Toate foile” fără o ordine de pornire și rangurile egale pleacă din ordinea
 * globală pusă pe fiecare foaie (`aliniatePeGlobal`): fiecare foaie arată exact ce se taie, fără conflict. Pe o foaie cu conflict,
 * rândurile legate se socotesc pe ordinea ei reală (`legaturiPeOrdine`).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { documentNou } from '../../src/model/document.ts';
import { doarFoaia } from '../../src/model/foi.ts';
import { ordineTaieturi } from '../../src/model/ordineTaieturi.ts';
import { aliniatePeGlobal, cheieDeBaza, legaturiPeOrdine, ordineDinRanguriPeFoi, ordineGlobala, type RandOrdine } from '../../src/ui/ordineExport.ts';
import { cuOperatie, docDin, ID } from './ajutor-document.ts';

const conflicte = (foi: readonly (readonly string[])[]): number[] => [...ordineGlobala(foi.map((f) => f.map(cheieDeBaza))).conflicte];

test('cazul REC-1: A, B pe ambele foi, C doar pe foaia 2; listele automate [A, B] și [C, B, A] pornesc „A mea” fără conflict', () => {
  const automate = [['a/o', 'b/o'], ['c/o', 'b/o@1', 'a/o@1']];
  // Cap la cap, cum pornea: conflict pe foaia 2, fără nicio mutare.
  assert.deepEqual(conflicte(automate), [1]);
  const al = aliniatePeGlobal(automate);
  // Foaia 1 își păstrează ordinea (prima foaie); foaia 2 se arată cum se taie: C, apoi A, apoi B.
  assert.deepEqual(al, [['a/o', 'b/o'], ['c/o', 'a/o@1', 'b/o@1']]);
  assert.deepEqual(conflicte(al), []);
});

test('rangurile egale cu „Toate foile” se iau în ordinea globală: fără conflict la deschidere (constatarea 7 a recenziei)', () => {
  const automate = [['a/o', 'b/o'], ['c/o', 'b/o@1', 'a/o@1']];
  const ranguri = new Map([['a/o', 0], ['b/o', 0], ['c/o', 0], ['a/o@1', 0], ['b/o@1', 0]]);
  // Pe listele automate, rangurile egale lasă fiecare foaie în ordinea ei: conflict.
  const peAutomate = ordineDinRanguriPeFoi(automate, ranguri) ?? [];
  assert.deepEqual(conflicte([peAutomate.slice(0, 2), peAutomate.slice(2)]), [1]);
  const peAliniate = ordineDinRanguriPeFoi(aliniatePeGlobal(automate), ranguri) ?? [];
  assert.deepEqual(conflicte([peAliniate.slice(0, 2), peAliniate.slice(2)]), []);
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
const amestecat = <T>(l: readonly T[], r: () => number): T[] => {
  const a = [...l];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j] as T, a[i] as T];
  }
  return a;
};

/** Listele foilor ca în fereastră: o cheie pe foaia ei de început, apoi `cheie@k` pe foile de după. */
function listeAfisate(r: () => number): string[][] {
  const nf = 2 + Math.floor(r() * 3), np = 2 + Math.floor(r() * 6);
  const inceput = new Map<string, number>();
  return Array.from({ length: nf }, (_, k) => amestecat(Array.from({ length: np }, (_, p) => `p${String(p)}/o`).filter(() => r() < 0.6), r).map((c) => {
    const i = inceput.get(c);
    if (i === undefined) { inceput.set(c, k); return c; }
    return `${c}@${String(k)}`;
  }));
}

test('pe proprietăți (5 000 de cazuri): listele aliniate sunt aceleași rânduri, fără conflict; pe liste fără conflict, chiar listele', () => {
  for (let caz = 0; caz < 5000; caz++) {
    const r = aleator(91_000 + caz);
    const foi = listeAfisate(r);
    const al = aliniatePeGlobal(foi);
    al.forEach((f, k) => assert.deepEqual([...f].sort(), [...(foi[k] as string[])].sort(), `caz ${String(caz)}, foaia ${String(k)}`));
    assert.deepEqual(conflicte(al), [], `caz ${String(caz)}: ${JSON.stringify(foi)} → ${JSON.stringify(al)}`);
    if (conflicte(foi).length === 0) assert.deepEqual(al, foi, `caz ${String(caz)}`);
    // Rangurile (o cheie de bază, același rang pe toate foile) cu multe egalități: puse pe listele aliniate, tot fără conflict.
    const ranguri = new Map<string, number>();
    for (const c of new Set(foi.flat().map(cheieDeBaza))) if (r() < 0.7) ranguri.set(c, Math.floor(r() * 3));
    const afisate = new Map(foi.flat().flatMap((c) => ((x) => (x === undefined ? [] : [[c, x] as const]))(ranguri.get(cheieDeBaza(c)))));
    const pe = ordineDinRanguriPeFoi(al, afisate);
    if (pe) {
      const inapoi = al.map((f) => f.length).reduce<{ l: string[][]; i: number }>((a, n) => ({ l: [...a.l, pe.slice(a.i, a.i + n)], i: a.i + n }), { l: [], i: 0 }).l;
      assert.deepEqual(conflicte(inapoi), [], `caz ${String(caz)}: rangurile ${JSON.stringify([...ranguri])}`);
    }
  }
});

const ordinePeFoaie = (d: ReturnType<typeof docDin>, foaie: string): string[] => [...new Set(ordineTaieturi(doarFoaia(d, foaie), 0).map((t) => `${t.piesa}/${t.operatie}`))];

test('pe proprietăți, în program (300 de documente): rangurile din listele aliniate taie pe fiecare foaie chiar lista arătată', () => {
  let cuConflict = 0;
  for (let caz = 0; caz < 300; caz++) {
    const r = aleator(3000 + caz);
    const np = 2 + Math.floor(r() * 4), nf = 2 + Math.floor(r() * 2);
    let d = docDin({ latime: 600, inaltime: 400, grosime: 18 }, ...Array.from({ length: np }, (_, p) => ({
      id: `p${String(p)}`, forma: { tip: 'dreptunghi' as const, latime: 30, inaltime: 20, razaColt: 0 }, matrice: { ...ID, e: 10 + 40 * p, f: 10 + 30 * Math.floor(r() * 5) },
    })));
    const inst = d.foi[0]!.instante;
    const nou = documentNou(d.foi[0]!.stoc).foi[0]!;
    const pe = inst.map(() => { const s = new Set<number>([Math.floor(r() * nf)]); for (let k = 0; k < nf; k++) if (r() < 0.5) s.add(k); return s; });
    // Instanțele, în altă ordine pe fiecare foaie: ordinea automată a foilor poate pune piesele comune altfel.
    d = { ...d, foi: Array.from({ length: nf }, (_, k) => ({ ...nou, id: `f${String(k + 1)}`, instante: amestecat(inst.flatMap((i, j) => ((pe[j] as Set<number>).has(k) ? [{ ...i, id: `${i.id}-${String(k)}` }] : [])), r) })) };
    // Listele automate, cu cheile afișate ca în fereastră.
    const inceput = new Map<string, number>();
    const automate = d.foi.map((f, k) => ordinePeFoaie(d, f.id).map((c) => ((i) => (i === undefined ? (inceput.set(c, k), c) : `${c}@${String(k)}`))(inceput.get(c))));
    if (conflicte(automate).length > 0) cuConflict++;
    const al = aliniatePeGlobal(automate);
    const { ordine } = ordineGlobala(al.map((f) => f.map(cheieDeBaza)));
    for (const [c, rang] of ordine.map((x, i) => [x, i] as const)) d = cuOperatie(d, c.slice(0, c.indexOf('/')), { rang });
    d.foi.forEach((f, k) => { assert.deepEqual(ordinePeFoaie(d, f.id), (al[k] as string[]).map(cheieDeBaza), `caz ${String(caz)}, foaia ${f.id}`); });
  }
  // Proba are sens doar dacă destule cazuri au listele automate în conflict (altfel aliniatele sunt chiar listele).
  console.log(`cazuri cu listele automate în conflict: ${String(cuConflict)}`);
  assert.ok(cuConflict >= 50, `doar ${String(cuConflict)} cazuri cu conflict`);
});

test('rândurile legate pe o foaie cu conflict: pe ordinea reală, cu locul primului spus în listă', () => {
  const v = (piesa: string): RandOrdine => ({ piesa, latura: 'interior', despartire: false, vcarve: 'aceleasi', inauntru: [] });
  const randuri = new Map<string, RandOrdine>([['p/v1', v('p')], ['p/v2', v('p')], ['q/o', { piesa: 'q', latura: 'exterior', despartire: false, vcarve: null }]]);
  // Lista: q, v2, v1; se taie v1, q, v2: regiunea se sapă la v1 (locul 3 în listă), iar v2 e „cu 3”.
  assert.deepEqual([...legaturiPeOrdine(['q/o', 'p/v2', 'p/v1'], ['p/v1', 'q/o', 'p/v2'], randuri)], [['p/v2', 3]]);
  // Pe ordinea listei, ar fi fost invers: v1 „cu 2”.
  assert.deepEqual([...legaturiPeOrdine(['q/o', 'p/v2', 'p/v1'], ['q/o', 'p/v2', 'p/v1'], randuri)], [['p/v1', 2]]);
});
