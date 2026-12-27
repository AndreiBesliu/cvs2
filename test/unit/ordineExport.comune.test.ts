/**
 * Felia 28.9↑g-5 (recenzia Opus a lui 28.9↑g-1…g-3): cu „Toate foile”, rangurile sunt ale operației, deci ale piesei, iar o
 * piesă comună (pusă întâi pe o foaie de dinainte) are același rang pe toate foile ei. Ordinea globală (`ordineGlobala`) e
 * aleasă așa încât fiecare foaie să-și taie lista; când listele se bat cap în cap, foaia o spune (`conflict`). Riscurile se
 * socotesc pe ordinea reală a fiecărei foi, cu rândurile din interior de pe acea foaie, deci și față de piesele comune.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './limbi.ts';
import { documentNou, type Document } from '../../src/model/document.ts';
import { doarFoaia } from '../../src/model/foi.ts';
import { ordineTaieturi } from '../../src/model/ordineTaieturi.ts';
import { calculeazaExport } from '../../src/ui/actiuniExportCalcul.ts';
import { citesteZip } from '../../src/extensii/zip.ts';
import { cheieComuna, cheieDeBaza, ordineGlobala, riscuri, riscuriToate, type RandOrdine } from '../../src/ui/ordineExport.ts';
import { cuOperatie, docDin, ID } from './ajutor-document.ts';

const R = 'r/r', C = 'c/c';
const ext = (piesa: string, inauntru: readonly string[] = []): RandOrdine => ({ piesa, latura: 'exterior', despartire: false, vcarve: null, inauntru });
const int = (piesa: string): RandOrdine => ({ piesa, latura: 'interior', despartire: false, vcarve: null });

test('cheia unui rând comun: cu foaia ei, iar cheia de bază e a operației', () => {
  assert.equal(cheieComuna('r/r', 1), 'r/r@1');
  assert.equal(cheieDeBaza('r/r@1'), 'r/r');
  assert.equal(cheieDeBaza('r/r'), 'r/r');
});

test('fără piese comune: listele cap la cap, ca înainte (aceleași ranguri)', () => {
  const g = ordineGlobala([['a', 'b'], ['c'], ['d', 'e', 'f']]);
  assert.deepEqual(g.ordine, ['a', 'b', 'c', 'd', 'e', 'f']);
  assert.equal(g.conflicte.size, 0);
});

test('cazul recenziei: R comună (foile 1 și 2), C în R pe foaia 2; ordinea foii 2 [C, R] se taie așa, fără conflict', () => {
  const g = ordineGlobala([[R], [C, R]]);
  assert.deepEqual(g.ordine, [C, R]);
  assert.equal(g.conflicte.size, 0);
  // Riscurile, pe foaia 2, cu C în R acolo: nimic de spus (C se taie întâi).
  const randuri = (k: number): Map<string, RandOrdine> => new Map([[R, ext('r', k === 1 ? [C] : [])], [C, int('c')]]);
  assert.deepEqual(riscuriToate([[R], [C, R]], randuri).riscuri, []);
  // Aceeași foaie cu exteriorul lui R mutat înainte: riscul e spus pe foaia 2, cu locurile din lista ei.
  assert.deepEqual(riscuriToate([[R], [R, C]], randuri).riscuri, [{ fel: 'exterior', a: 1, b: 2, foaie: 1 }]);
});

test('ordinile se bat cap în cap: foaia care nu-și poate urma lista o spune, iar riscul e socotit pe ordinea ei reală', () => {
  const P = 'p/p', Q = 'q/q';
  const g = ordineGlobala([[P, Q], [Q, P]]);
  assert.deepEqual(g.ordine, [P, Q]);
  assert.deepEqual([...g.conflicte], [1]);
  // Pe foaia 2, Q stă în exteriorul lui P: lista ar tăia Q întâi, dar programul taie P întâi; riscul spune locurile din listă.
  const randuri = (k: number): Map<string, RandOrdine> => new Map([[P, ext('p', k === 1 ? [Q] : [])], [Q, int('q')]]);
  assert.deepEqual(riscuriToate([[P, Q], [Q, P]], randuri).riscuri, [
    // Cu ordinea reală, pe locurile listei (felia 28.9↑g-6): P (locul 2), apoi Q (locul 1).
    { fel: 'conflict', a: 0, b: 0, reala: [2, 1], foaie: 1 },
    { fel: 'exterior', a: 2, b: 1, foaie: 1 },
  ]);
});

/** Generatorul mic, cu sămânță (aceleași cazuri la fiecare rulare). */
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

/** Listele se pot tăia toate în aceeași ordine (graful lor n-are cicluri): DFS, scris aici, fără `ordineGlobala`. */
function compatibile(foi: readonly (readonly string[])[]): boolean {
  const dupa = new Map<string, Set<string>>();
  for (const f of foi) for (let i = 1; i < f.length; i++) {
    const s = dupa.get(f[i - 1] as string) ?? new Set<string>();
    s.add(f[i] as string);
    dupa.set(f[i - 1] as string, s);
  }
  const stare = new Map<string, number>();
  const viziteaza = (x: string): boolean => {
    if (stare.get(x) === 1) return false;
    if (stare.get(x) === 2) return true;
    stare.set(x, 1);
    for (const y of dupa.get(x) ?? []) if (!viziteaza(y)) return false;
    stare.set(x, 2);
    return true;
  };
  return foi.every((f) => f.every(viziteaza));
}

test('pe proprietăți (5 000 de cazuri cu piese comune): fiecare foaie își urmează lista sau o spune; nicio ordine riscantă nespusă', () => {
  for (let caz = 0; caz < 5000; caz++) {
    const r = aleator(caz + 1);
    const nf = 2 + Math.floor(r() * 3), np = 2 + Math.floor(r() * 5);
    // Piesele, fiecare cu 1–2 operații (exterior, interior sau pe linie), puse pe 1–nf foi.
    const randuriPiese = Array.from({ length: np }, (_, p) => {
      const n = 1 + Math.floor(r() * 2);
      return Array.from({ length: n }, (_, o) => ({ cheie: `p${String(p)}/o${String(o)}`, piesa: `p${String(p)}`, latura: (['exterior', 'interior', 'pe-linie'] as const)[Math.floor(r() * 3)] as RandOrdine['latura'] }));
    });
    const peFoi = randuriPiese.map(() => { const s = new Set<number>(); s.add(Math.floor(r() * nf)); for (let k = 0; k < nf; k++) if (r() < 0.4) s.add(k); return s; });
    const foi = Array.from({ length: nf }, (_, k) => amestecat(randuriPiese.flatMap((rp, p) => ((peFoi[p] as Set<number>).has(k) ? rp.map((x) => x.cheie) : [])), r));
    // Ce stă în interiorul fiecărui rând, pe fiecare foaie (alt rând al foii, la întâmplare).
    const inauntru = foi.map((f) => new Map(f.map((c) => [c, f.filter((x) => x !== c && r() < 0.2)] as const)));
    const dupaCheie = new Map(randuriPiese.flat().map((x) => [x.cheie, x] as const));
    const randuri = (k: number): Map<string, RandOrdine> => new Map((foi[k] as string[]).map((c) => {
      const x = dupaCheie.get(c) as { piesa: string; latura: RandOrdine['latura'] };
      return [c, { piesa: x.piesa, latura: x.latura, despartire: false, vcarve: null, inauntru: inauntru[k]?.get(c) ?? [] }] as const;
    }));
    const { ordine, riscuri: spuse } = riscuriToate(foi, randuri);
    assert.equal(new Set(ordine).size, ordine.length, `caz ${String(caz)}: o cheie de două ori`);
    assert.deepEqual([...ordine].sort(), [...new Set(foi.flat())].sort(), `caz ${String(caz)}`);
    const loc = new Map(ordine.map((c, i) => [c, i] as const));
    const conflict = (k: number): boolean => spuse.some((x) => x.foaie === k && x.fel === 'conflict');
    if (compatibile(foi)) assert.ok(!spuse.some((x) => x.fel === 'conflict'), `caz ${String(caz)}: listele se pot tăia toate`);
    foi.forEach((f, k) => {
      const reala = [...f].sort((a, b) => (loc.get(a) as number) - (loc.get(b) as number));
      if (reala.join() !== f.join()) assert.ok(conflict(k), `caz ${String(caz)}, foaia ${String(k)}: programul nu urmează lista și nu spune`);
      // Riscul, socotit aici direct pe ordinea reală, cu regula din ADR 0133: un exterior înaintea unei operații care nu e exterior,
      // a aceleiași piese sau din interiorul lui.
      const rr = randuri(k);
      const riscant = reala.some((c, i) => {
        const x = rr.get(c) as RandOrdine;
        return x.latura === 'exterior' && reala.slice(i + 1).some((y) => {
          const z = rr.get(y) as RandOrdine;
          return z.latura !== 'exterior' && (z.piesa === x.piesa || (x.inauntru ?? []).includes(y));
        });
      });
      assert.equal(spuse.some((x) => x.foaie === k && x.fel === 'exterior'), riscant, `caz ${String(caz)}, foaia ${String(k)}`);
      // Fără conflict, riscurile foii sunt chiar cele ale listei ei.
      if (!conflict(k)) assert.deepEqual(spuse.filter((x) => x.foaie === k).map(({ foaie: _f, ...x }) => x), riscuri(f, rr), `caz ${String(caz)}`);
    });
  }
});

/** Dreptunghiul R pe foile 1 și 2 (piesă comună), cercul C în R doar pe foaia 2; cu rangurile date. */
function docComun(ranguri: ReadonlyMap<string, number> | null): Document {
  let d = docDin({ latime: 300, inaltime: 200, grosime: 18 },
    { id: 'r', forma: { tip: 'dreptunghi', latime: 100, inaltime: 80, razaColt: 0 }, matrice: { ...ID, e: 20, f: 20 } },
    { id: 'c', forma: { tip: 'cerc', raza: 15 }, matrice: { ...ID, e: 70, f: 60 } });
  d = cuOperatie(d, 'r', { latura: 'exterior', adancime: 6, pas: 3 });
  d = cuOperatie(d, 'c', { latura: 'interior', adancime: 3, pas: 3 });
  if (ranguri) for (const [c, rang] of ranguri) d = cuOperatie(d, c.slice(0, c.indexOf('/')), { rang });
  const [ir, ic] = d.foi[0]!.instante;
  const nou = documentNou(d.foi[0]!.stoc).foi[0]!;
  return { ...d, foi: [{ ...nou, id: 'f1', instante: [ir!] }, { ...nou, id: 'f2', instante: [{ ...ir!, id: 'r2' }, ic!] }] };
}

const ordinePeFoaie = (d: Document, foaie: string): string[] => [...new Set(ordineTaieturi(doarFoaia(d, foaie), 0).map((t) => `${t.piesa}/${t.operatie}`))];

test('cazul recenziei, în program: cu rangurile din ordinea globală, foaia 2 taie gaura C înaintea exteriorului lui R', async () => {
  const { ordine } = ordineGlobala([[R], [C, R]]);
  const d = docComun(new Map(ordine.map((c, i) => [c, i] as const)));
  assert.deepEqual(ordinePeFoaie(d, 'f2'), [C, R]);
  // În arhiva „Toate foile”: fișierul foii 2 coboară întâi în cerc (centrul la X 70, Y 60), apoi pe dreptunghi.
  const rez = await calculeazaExport(doarFoaia(d, 'f2'), { origine: 'stanga-jos', z0: 'sus', toateFoile: true }, undefined, d);
  assert.ok(rez.ok, rez.ok ? '' : rez.motiv);
  if (!rez.ok) return;
  const z = await citesteZip(rez.program.octeti, { fisiere: 10, octetiFisier: 1e7, octetiTotal: 1e8 });
  assert.ok(z.ok);
  if (!z.ok) return;
  const foaia2 = z.intrari.find((x) => /F2|foaia-2|-2/i.test(x.nume)) ?? z.intrari[1];
  assert.ok(foaia2);
  const rapide = new TextDecoder().decode(foaia2.octeti).split('\n').filter((l) => /^G0 X/.test(l));
  const x0 = Number(/X(-?[\d.]+)/.exec(rapide[0] ?? '')?.[1]);
  // Primul punct de pornire e în cerc (55 < X < 85), nu pe dreptunghi (X 20 … 120, dar pe margine: în afara cercului).
  assert.ok(x0 > 50 && x0 < 90, `prima rapidă: ${rapide[0] ?? '—'}`);
});

test('pe proprietăți, în program (300 de documente cu piese comune): fiecare foaie fără conflict taie în ordinea listei ei', () => {
  for (let caz = 0; caz < 300; caz++) {
    const r = aleator(1000 + caz);
    const np = 2 + Math.floor(r() * 4), nf = 2 + Math.floor(r() * 2);
    let d = docDin({ latime: 600, inaltime: 400, grosime: 18 }, ...Array.from({ length: np }, (_, p) => ({
      id: `p${String(p)}`, forma: { tip: 'dreptunghi' as const, latime: 30, inaltime: 20, razaColt: 0 }, matrice: { ...ID, e: 10 + 40 * p, f: 10 + 30 * Math.floor(r() * 5) },
    })));
    for (let p = 0; p < np; p++) d = cuOperatie(d, `p${String(p)}`, { latura: (['exterior', 'interior', 'pe-linie'] as const)[Math.floor(r() * 3)] as 'exterior' });
    const inst = d.foi[0]!.instante;
    const nou = documentNou(d.foi[0]!.stoc).foi[0]!;
    const pe = inst.map(() => { const s = new Set<number>([Math.floor(r() * nf)]); for (let k = 0; k < nf; k++) if (r() < 0.5) s.add(k); return s; });
    d = { ...d, foi: Array.from({ length: nf }, (_, k) => ({ ...nou, id: `f${String(k + 1)}`, instante: inst.flatMap((i, j) => ((pe[j] as Set<number>).has(k) ? [{ ...i, id: `${i.id}-${String(k)}` }] : [])) })) };
    const foi = d.foi.map((f) => amestecat(f.instante.map((i) => `${i.piesa}/${i.piesa}`), r));
    const { ordine, conflicte } = ordineGlobala(foi);
    for (const [c, rang] of ordine.map((x, i) => [x, i] as const)) d = cuOperatie(d, c.slice(0, c.indexOf('/')), { rang });
    d.foi.forEach((f, k) => { if (!conflicte.has(k)) assert.deepEqual(ordinePeFoaie(d, f.id), foi[k], `caz ${String(caz)}, foaia ${f.id}`); });
  }
});
