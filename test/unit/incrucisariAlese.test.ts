/**
 * Inversarea încrucișărilor pe desen (ADR 0306 §2, felia 16.B↑c-2), partea pură:
 * - `incrucisariPiesei` (în workerul CAM): încrucișările operației pe fiecare copie a piesei de pe foaie, cu aceeași funcție ca
 *   lucrarea, cu alternarea implicită și cu direcția fiecărei treceri (desenul de pe pânză);
 * - `intoarse`, `intoarce`, `inversateDeScris` (`src/app/incrucisariAleseCalcul.ts`): ce întorc punctele documentului (în
 *   coordonatele piesei, deci pe toate copiile), cum se întoarce o încrucișare și ce se scrie la „Gata”;
 * - acordul cu lucrarea: după orice întoarceri, programul exportat taie exact ce arată pânza (pe dedesubt, nimic lângă
 *   încrucișare; pe deasupra, toată adâncimea).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { incarca } from '../../src/model/incarcare.ts';
import { programDinDocument, REGIM_IMPLICIT } from '../../src/cam/job.ts';
import { incrucisariPiesei, type CopieIncrucisari } from '../../src/cam/incrucisariPiesei.ts';
import { incrucisariPeDesen } from '../../src/ui/actiuniExportCalcul.ts';
import { intoarce, intoarse, inversateDeScris, numarare, operatiiCuInversate, susCu } from '../../src/app/incrucisariAleseCalcul.ts';
import { VERSIUNE_SCHEMA, type Document } from '../../src/model/document.ts';
import type { Punct } from '../../src/geom/contur.ts';
import type { Miscare, Program } from '../../src/ir/ir.ts';

type Liber = Record<string, unknown>;
const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const PLATA = { numar: 1, nume: 'freza plata', diametru: 6 };
const linie = (dx: number, dy: number): Liber => ({
  tip: 'cale', inchis: false, varfuri: [{ p: { x: 0, y: 0 }, s: { tip: 'L' } }, { p: { x: dx, y: dy }, s: { tip: 'L' } }],
});
const el = (id: string, forma: Liber, e: number, f: number): Liber => ({ tip: 'element', id, forma, matrice: { ...I, e, f } });
/** Grila 3 × 3: orizontalele h0–h2 la y = 30, 60, 90 (x de la 10 la 110), verticalele v0–v2 la x = 30, 60, 90. */
const GRILA = [0, 1, 2].flatMap((k) => [el(`h${k}`, linie(100, 0), 10, 30 + 30 * k), el(`v${k}`, linie(0, 100), 30 + 30 * k, 10)]);
const NODURI = ['h0', 'h1', 'h2', 'v0', 'v1', 'v2'];
const INC = { joc: 0.5, lungimeRampa: 5 };
const op = (v: Liber = {}): Liber => ({
  id: 'o', tip: 'profil', noduri: NODURI, scula: PLATA, latura: 'pe-linie', sens: 'urcare', adancime: 3, pas: 3,
  urechi: null, rampa: null, intrari: null, colturi: null, incrucisari: INC, ...v,
});
/** Două copii: una pe loc, una rotită cu 90° și mutată la (300, 10). */
const INSTANTE = [{ id: 'i', piesa: 'p', x: 0, y: 0, rotire: 0 }, { id: 'j', piesa: 'p', x: 300, y: 10, rotire: 90 }];
function doc(o: Liber = op(), instante: readonly Liber[] = INSTANTE): Document {
  const r = incarca({
    schema: VERSIUNE_SCHEMA, rev: 0,
    piese: [{ id: 'p', radacina: { tip: 'grup', id: 'g', matrice: { ...I }, copii: GRILA }, operatii: [o] }],
    foi: [{ id: 'f1', stoc: { latime: 400, inaltime: 400, grosime: 18 }, instante }],
  });
  if (!r.ok) assert.fail(r.motiv);
  return r.doc;
}
const CERERE = { piesa: 'p', operatie: 'o', ...INC };
const aproape = (a: number, b: number, tol = 1e-6): boolean => Math.abs(a - b) <= tol;
function copii(d: Document = doc()): { readonly copii: readonly CopieIncrucisari[]; readonly raza: number } {
  const r = incrucisariPiesei(d, CERERE);
  if (!r.ok) assert.fail(r.motiv);
  return r;
}

test('încrucișările piesei, pe fiecare copie: nouă în grila 3 × 3, în lume, cu direcția fiecărei treceri', () => {
  const { copii: cs, raza } = copii();
  assert.equal(raza, 0.5);
  assert.deepEqual(cs.map((c) => c.instanta), ['i', 'j']);
  for (const c of cs) assert.equal(c.incrucisari.length, 9);
  // Pe copia pe loc, punctele sunt nodurile grilei; pe orizontale, direcția e (1, 0), pe verticale (0, 1).
  const i = cs[0] as CopieIncrucisari;
  const pct = i.incrucisari.map((x) => `${Math.round(x.punct.x)},${Math.round(x.punct.y)}`).sort();
  assert.deepEqual(pct, ['30,30', '30,60', '30,90', '60,30', '60,60', '60,90', '90,30', '90,60', '90,90']);
  for (const x of i.incrucisari) {
    for (const tr of x.treceri) {
      const oriz = tr.cale < 3;
      assert.ok(aproape(tr.t.x, oriz ? 1 : 0) && aproape(tr.t.y, oriz ? 0 : 1), `calea ${tr.cale}: ${JSON.stringify(tr.t)}`);
    }
  }
  // Pe copia rotită, nodul (30, 30) al piesei e la (300 − 30, 10 + 30) = (270, 40).
  const j = cs[1] as CopieIncrucisari;
  assert.ok(j.incrucisari.some((x) => aproape(x.punct.x, 270) && aproape(x.punct.y, 40)));
});

test('alternarea implicită: pe fiecare copie, aceeași, cea a lucrării (prima cale începe deasupra)', () => {
  const { copii: cs } = copii();
  const sus = (c: CopieIncrucisari): string[] => c.incrucisari.map((x) => `${x.treceri[0].cale}/${x.treceri[1].cale}:${x.treceri[x.sus].cale}`).sort();
  assert.deepEqual(sus(cs[0] as CopieIncrucisari), sus(cs[1] as CopieIncrucisari));
  // h0 (calea 0) e deasupra la prima ei trecere, cu v0 (calea 3).
  const x = (cs[0] as CopieIncrucisari).incrucisari.find((y) => aproape(y.punct.x, 30) && aproape(y.punct.y, 30));
  assert.ok(x);
  assert.equal(x.treceri[x.sus].cale, 0);
});

test('o întoarcere pe copia rotită întoarce aceeași încrucișare pe toate copiile; a doua o pune la loc', () => {
  const { copii: cs, raza } = copii();
  const [i, j] = cs as [CopieIncrucisari, CopieIncrucisari];
  const k = j.incrucisari.findIndex((x) => aproape(x.punct.x, 270) && aproape(x.punct.y, 40));
  const l1 = intoarce(j, k, [], raza);
  assert.equal(l1.length, 1);
  // Punctul e în coordonatele piesei: nodul (30, 30).
  assert.ok(aproape((l1[0] as Punct).x, 30) && aproape((l1[0] as Punct).y, 30), JSON.stringify(l1));
  const ki = i.incrucisari.findIndex((x) => aproape(x.punct.x, 30) && aproape(x.punct.y, 30));
  assert.deepEqual(intoarse(i, l1, raza).map((b, n) => (b ? n : -1)).filter((n) => n >= 0), [ki]);
  assert.equal(susCu(i, ki, l1, raza), 1 - (i.incrucisari[ki] as CopieIncrucisari['incrucisari'][number]).sus);
  assert.deepEqual(intoarce(j, k, l1, raza), []);
});

test('două puncte pe aceeași încrucișare n-o întorc; o întoarcere le înlocuiește cu unul, iar celelalte puncte rămân', () => {
  const { copii: cs, raza } = copii();
  const i = cs[0] as CopieIncrucisari;
  const k = i.incrucisari.findIndex((x) => aproape(x.punct.x, 60) && aproape(x.punct.y, 60));
  const alt = { x: 90.2, y: 90.1 };
  const lista = [{ x: 60.2, y: 60.1 }, { x: 59.9, y: 60.3 }, alt];
  assert.equal(intoarse(i, lista, raza)[k], false);
  const dupa = intoarce(i, k, lista, raza);
  assert.equal(dupa.length, 2);
  assert.ok(dupa.includes(alt));
  assert.equal(intoarse(i, dupa, raza)[k], true);
  // Un punct la exact 0,5 mm întoarce (ca lucrarea); la 0,51, nu.
  assert.equal(intoarse(i, [{ x: 60.5, y: 60 }], raza)[k], true);
  assert.equal(intoarse(i, [{ x: 60.51, y: 60 }], raza)[k], false);
});

test('un punct întoarce încrucișarea cea mai apropiată, nu prima din rază (ca lucrarea, `planIncrucisari`)', () => {
  // Două încrucișări la 0,4 mm una de alta (cu o rampă scurtă, lucrarea le primește): punctul de la 0,3 mm de prima și 0,1 de
  // a doua o întoarce pe a doua.
  const trecere = (cale: number): CopieIncrucisari['incrucisari'][number]['treceri'][0] => ({ cale, s: 0, t: { x: 1, y: 0 } });
  const x = (px: number): CopieIncrucisari['incrucisari'][number] => ({ punct: { x: px, y: 0 }, treceri: [trecere(0), trecere(1)], sus: 0 });
  const c = { matrice: I, incrucisari: [x(0), x(0.4)] };
  assert.deepEqual(intoarse(c, [{ x: 0.3, y: 0 }], 0.5), [false, true]);
  assert.deepEqual(intoarse(c, [{ x: 0.1, y: 0 }], 0.5), [true, false]);
  assert.deepEqual(intoarce(c, 1, [{ x: 0.3, y: 0 }], 0.5), []);
});

test('la „Gata”, punctele fără încrucișare pleacă și se numără; celelalte rămân în ordinea lor', () => {
  const { copii: cs, raza } = copii();
  const r = inversateDeScris(cs, [{ x: 30, y: 30 }, { x: 200, y: 200 }, { x: 90, y: 60.2 }], raza);
  assert.deepEqual(r.puncte, [{ x: 30, y: 30 }, { x: 90, y: 60.2 }]);
  assert.equal(r.moarte, 1);
  assert.deepEqual(numarare(cs, r.puncte, raza), { total: 9, intoarse: 2 });
});

test('„Gata”: punctele intră în operația aleasă (fără niciunul, `inversate` pleacă); restul câmpurilor și al operațiilor rămân', () => {
  const { incrucisari: _fara, ...faraIncrucisari } = op({ id: 'o2' });
  void _fara;
  const r = incarca({
    schema: VERSIUNE_SCHEMA, rev: 0,
    piese: [{
      id: 'p', radacina: { tip: 'grup', id: 'g', matrice: { ...I }, copii: GRILA },
      operatii: [op({ incrucisari: { ...INC, forma: 'lin', inversate: [{ x: 1, y: 2 }], nou: 7 } }), faraIncrucisari],
    }],
    foi: [{ id: 'f1', stoc: { latime: 400, inaltime: 400, grosime: 18 }, instante: INSTANTE }],
  });
  if (!r.ok) assert.fail(r.motiv);
  const d = r.doc;
  const rand = { joc: 0.8, lungimeRampa: 12, forma: 'liniar' as const };
  const [a, b] = operatiiCuInversate(d, 'p', 'o', rand, [{ x: 60, y: 60 }, { x: 30, y: 90 }]) ?? assert.fail('piesa');
  // Încrucișările documentului rămân (și cheia necunoscută); doar punctele se schimbă.
  assert.deepEqual(a?.incrucisari, { ...INC, forma: 'lin', nou: 7, inversate: [{ x: 60, y: 60 }, { x: 30, y: 90 }] });
  assert.equal(b, d.piese[0]?.operatii[1]);
  const [c] = operatiiCuInversate(d, 'p', 'o', rand, []) ?? assert.fail('piesa');
  assert.deepEqual(c?.incrucisari, { ...INC, forma: 'lin', nou: 7 });
  // O operație fără încrucișări în document le ia din rând (forma liniară nu se scrie).
  const [, e] = operatiiCuInversate(d, 'p', 'o2', rand, [{ x: 60, y: 30 }]) ?? assert.fail('piesa');
  assert.deepEqual(e?.incrucisari, { joc: 0.8, lungimeRampa: 12, inversate: [{ x: 60, y: 30 }] });
  const [, f] = operatiiCuInversate(d, 'p', 'o2', { ...rand, forma: 'lin' }, []) ?? assert.fail('piesa');
  assert.deepEqual(f?.incrucisari, { joc: 0.8, lungimeRampa: 12, forma: 'lin' });
  assert.equal(operatiiCuInversate(d, 'q', 'o', rand, []), null);
});

/** Bucățile tăiate ale unui element, cu Z, pe segmente. */
function segmente(p: Program, id: string): Array<readonly [readonly [number, number, number], readonly [number, number, number]]> {
  const i = p.miscari.findIndex((m) => m.tip === 'eticheta' && m.element === id);
  const j = p.miscari.findIndex((m, k) => k > i && m.tip === 'eticheta');
  const ms: Miscare[] = p.miscari.slice(i + 1, j < 0 ? undefined : j);
  let x = NaN, y = NaN, z = NaN;
  const rez: Array<readonly [readonly [number, number, number], readonly [number, number, number]]> = [];
  for (const m of ms) {
    if (!('la' in m)) continue;
    const de = [x, y, z] as const;
    x = m.la.X ?? x; y = m.la.Y ?? y; z = m.la.Z ?? z;
    if (m.tip === 'taiere' && Number.isFinite(de[0])) rez.push([de, [x, y, z]]);
  }
  return rez;
}
/** Cel mai adânc Z tăiat la punctul `q` al lumii (pe segmentele care trec la sub 1e-6 de el), sau null. */
function zLa(seg: ReturnType<typeof segmente>, q: Punct): number | null {
  let z: number | null = null;
  for (const [a, b] of seg) {
    const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy;
    if (L2 < 1e-18) continue;
    const t = ((q.x - a[0]) * dx + (q.y - a[1]) * dy) / L2;
    if (t < -1e-9 || t > 1 + 1e-9) continue;
    if (Math.hypot(a[0] + t * dx - q.x, a[1] + t * dy - q.y) > 1e-6) continue;
    const zz = a[2] + t * (b[2] - a[2]);
    z = z === null ? zz : Math.min(z, zz);
  }
  return z;
}

test('acordul cu lucrarea: după întoarceri pe copii diferite, programul taie exact ce arată pânza, pe fiecare copie', () => {
  const { copii: cs, raza } = copii();
  // Câteva întoarceri, pe ambele copii: (30, 30) pe cea pe loc, (60, 60) și (90, 30) pe cea rotită.
  let inv: Punct[] = [];
  const [i, j] = cs as [CopieIncrucisari, CopieIncrucisari];
  const pe = (c: CopieIncrucisari, x: number, y: number): number => c.incrucisari.findIndex((u) => aproape(u.punct.x, x) && aproape(u.punct.y, y));
  inv = intoarce(i, pe(i, 30, 30), inv, raza);
  inv = intoarce(j, pe(j, 300 - 60, 10 + 60), inv, raza);
  inv = intoarce(j, pe(j, 300 - 30, 10 + 90), inv, raza);
  const scrise = inversateDeScris(cs, inv, raza).puncte;
  const p = programDinDocument(doc(op({ incrucisari: { ...INC, inversate: scrise } })), REGIM_IMPLICIT);
  if (!p.ok) assert.fail(p.motiv);
  for (const c of cs) {
    c.incrucisari.forEach((x, k) => {
      const sus = susCu(c, k, scrise, raza);
      const peste = NODURI[x.treceri[sus].cale] as string, sub = NODURI[x.treceri[1 - sus as 0 | 1].cale] as string;
      const zPeste = zLa(segmente(p.program, `${c.instanta}/${peste}`), x.punct);
      const zSub = zLa(segmente(p.program, `${c.instanta}/${sub}`), x.punct);
      assert.ok(zPeste !== null && aproape(zPeste, -3), `${c.instanta} ${JSON.stringify(x.punct)}: deasupra (${peste}) la ${zPeste}`);
      assert.ok(zSub === null || zSub > -1e-9, `${c.instanta} ${JSON.stringify(x.punct)}: dedesubt (${sub}) taie la ${zSub}`);
    });
  }
});

test('refuzul lucrării ajunge la mod, cu motivul: căile care se ating fără să se taie', () => {
  const d = incarca({
    schema: VERSIUNE_SCHEMA, rev: 0,
    piese: [{
      id: 'p', radacina: { tip: 'grup', id: 'g', matrice: { ...I }, copii: [el('a', linie(100, 0), 10, 60), el('b', linie(50, 0), 30, 60)] },
      operatii: [op({ noduri: ['a', 'b'] })],
    }],
    foi: [{ id: 'f1', stoc: { latime: 400, inaltime: 400, grosime: 18 }, instante: INSTANTE.slice(0, 1) }],
  });
  if (!d.ok) assert.fail(d.motiv);
  const q = incrucisariPiesei(d.doc, CERERE);
  assert.ok(!q.ok && /se ating fără să se taie/.test(q.motiv), q.ok ? 'primit' : q.motiv);
});

test('din stratul de acțiuni, prin bazinul CAM (în proces, în teste): același rezultat', async () => {
  const a = await incrucisariPeDesen(doc(), CERERE);
  assert.deepEqual(a, incrucisariPiesei(doc(), CERERE));
});
