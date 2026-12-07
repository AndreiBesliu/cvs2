/**
 * Anvelopa (ADR 0184, felia 10.6↑a), pe hârtie: colțurile și laturile unor forme întinse între ghiduri cu valori calculate de
 * mână, refuzurile cu motivul lor, ghidurile neschimbate și piesele puse de mai multe ori.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { converteste, type CerereConversie } from '../../src/model/conversie.ts';
import type { Document, VarfDoc } from '../../src/model/document.ts';
import { distantaLaForme, formeInstanta, type FormaOracol } from '../oracles/taiere.ts';
import { aplica, cale, documentDin, pune, type Pusa } from './ajutor-anvelopa.ts';

type P = { readonly x: number; readonly y: number };

/** Rulează anvelopa pe forme și ghiduri (ultimele două), aplică rezultatul și întoarce formele noi ale primei forme. */
function ruleaza(puse: readonly Pusa[], ghidare: 'lungime' | 'x', toleranta = 0.01): { readonly dupa: FormaOracol[]; readonly doc: Document; readonly r: Extract<ReturnType<typeof converteste>, { ok: true }> } {
  const d = documentDin(puse);
  const c: CerereConversie = { fel: 'anvelopa', alese: puse.map((p) => p.instanta.id), toleranta, ghidare };
  const r = converteste(d, c);
  assert.ok(r.ok, `refuzat: ${r.ok ? '' : r.motiv}`);
  const doc = aplica(d, r.piese, 'anvelopa');
  return { dupa: formeInstanta(doc, (puse[0] as Pusa).instanta.id), doc, r };
}

const varfuri = (f: FormaOracol): P[] => f.seg.map((s) => s.a);
const aproape = (a: P, b: P, eps = 1e-9): boolean => Math.hypot(a.x - b.x, a.y - b.y) <= eps;
function areVarfuri(f: FormaOracol, asteptate: readonly P[], mesaj: string): void {
  const v = varfuri(f);
  for (const q of asteptate) assert.ok(v.some((p) => aproape(p, q, 1e-7)), `${mesaj}: lipsește vârful (${String(q.x)}, ${String(q.y)}); are ${JSON.stringify(v)}`);
}

const dreptunghi: readonly (readonly [number, number])[] = [[10, 50], [110, 50], [110, 100], [10, 100]];

test('ghiduri drepte paralele: dreptunghiul devine dreptunghiul dintre ele, doar din linii', () => {
  const { dupa, r } = ruleaza([pune('f', cale(dreptunghi, true), 500, 500), pune('j', cale([[0, 0], [200, 0]])), pune('s', cale([[0, 20], [200, 20]]))], 'lungime');
  assert.equal(r.convertite, 1);
  const f = dupa[0] as FormaOracol;
  assert.equal(f.seg.length, 4, 'patru laturi');
  assert.ok(f.seg.every((s) => s.fel === 'L'), 'o hartă afină lasă liniile linii');
  areVarfuri(f, [{ x: 0, y: 0 }, { x: 200, y: 0 }, { x: 200, y: 20 }, { x: 0, y: 20 }], 'pe lungime');
});

test('pe X: fiecare punct își păstrează x-ul și urcă între ghiduri', () => {
  const { dupa } = ruleaza([pune('f', cale(dreptunghi, true), 500, 500), pune('j', cale([[0, 0], [700, 0]])), pune('s', cale([[0, 20], [700, 20]]))], 'x');
  // Forma stă la (500, 500): cutia e [510, 610] × [550, 600].
  areVarfuri(dupa[0] as FormaOracol, [{ x: 510, y: 0 }, { x: 610, y: 0 }, { x: 610, y: 20 }, { x: 510, y: 20 }], 'pe X');
});

test('ghidul de sus înclinat: pătratul devine trapezul calculat pe hârtie', () => {
  const sq = cale([[0, 0], [100, 0], [100, 100], [0, 100]], true);
  const { dupa } = ruleaza([pune('f', sq, 300, 300), pune('s', cale([[100, 40], [0, 20]])), pune('j', cale([[0, 0], [100, 0]]))], 'lungime');
  const f = dupa[0] as FormaOracol;
  assert.ok(f.seg.every((s) => s.fel === 'L'), 'laturile u = ct. și v = ct. rămân drepte');
  // Ghidul de sus e scris de la dreapta la stânga: se citește din capătul cu x mai mic. Ordinea alegerii ghidurilor nu contează.
  areVarfuri(f, [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 40 }, { x: 0, y: 20 }], 'trapez');
});

test('ghiduri în semicerc, cu un dreptunghi: colțurile și mijloacele pe hârtie, laturile pe cercuri', () => {
  const semicerc = (R: number) => ({ tip: 'cale' as const, inchis: false, varfuri: [{ p: { x: -R, y: 0 }, s: { tip: 'A' as const, bulge: -1 } }, { p: { x: R, y: 0 }, s: { tip: 'L' as const } }] as VarfDoc[] });
  const tol = 0.005;
  const { dupa } = ruleaza([pune('f', cale([[0, 0], [100, 0], [100, 10], [0, 10]], true), 300, 300), pune('j', semicerc(50)), pune('s', semicerc(100))], 'lungime', tol);
  const f = dupa[0] as FormaOracol;
  areVarfuri(f, [{ x: -50, y: 0 }, { x: 50, y: 0 }, { x: 100, y: 0 }, { x: -100, y: 0 }], 'colțurile');
  // Latura de jos (v = 0) e pe cercul de 50, cea de sus pe cel de 100; mijlocul lor, la (0, 50) și (0, 100).
  let jos = 0, sus = 0;
  for (const s of f.seg) {
    for (let k = 0; k <= 20; k++) {
      const t = k / 20, w = 1 - t;
      const q = s.fel === 'C'
        ? { x: w * w * w * s.a.x + 3 * w * w * t * s.c1.x + 3 * w * t * t * s.c2.x + t * t * t * s.b.x, y: w * w * w * s.a.y + 3 * w * w * t * s.c1.y + 3 * w * t * t * s.c2.y + t * t * t * s.b.y }
        : { x: s.a.x + (s.b.x - s.a.x) * t, y: s.a.y + (s.b.y - s.a.y) * t };
      const R = Math.hypot(q.x, q.y);
      if (q.y > 1 && Math.abs(R - 50) < 1) { jos++; assert.ok(Math.abs(R - 50) <= tol + 1e-6, `jos: raza ${String(R)}`); }
      if (q.y > 1 && Math.abs(R - 100) < 1) { sus++; assert.ok(Math.abs(R - 100) <= tol + 1e-6, `sus: raza ${String(R)}`); }
    }
  }
  assert.ok(jos > 20 && sus > 20, 'laturile chiar au fost găsite');
  assert.ok(distantaLaForme({ x: 0, y: 50 }, [f]) <= tol + 1e-6, 'latura de jos trece pe sus, prin (0, 50)');
  assert.ok(distantaLaForme({ x: 0, y: 100 }, [f]) <= tol + 1e-6, 'latura de sus trece prin (0, 100)');
});

test('ghidurile rămân neschimbate, iar piesele lor nu sunt printre cele schimbate', () => {
  const puse = [pune('f', cale(dreptunghi, true), 500, 500), pune('j', cale([[0, 0], [200, 0]])), pune('s', cale([[0, 20], [200, 20]]))];
  const { r } = ruleaza(puse, 'lungime');
  assert.deepEqual(r.piese.map((p) => p.id), ['f']);
});

test('refuzurile, cu motivul lor', () => {
  const f = pune('f', cale(dreptunghi, true), 500, 500), j = pune('j', cale([[0, 0], [200, 0]])), s = pune('s', cale([[0, 20], [200, 20]]));
  const cere = (puse: readonly Pusa[], ghidare: 'lungime' | 'x' = 'lungime', alese = puse.map((p) => p.instanta.id)) =>
    converteste(documentDin(puse), { fel: 'anvelopa', alese, toleranta: 0.01, ghidare });
  assert.deepEqual(cere([j, s]), { ok: false, motiv: 'anvelopa-alese' });
  const inchis = pune('i', cale([[0, 0], [10, 0], [10, 10]], true));
  assert.deepEqual(cere([f, j, inchis]), { ok: false, motiv: 'ghid' });
  const scurt = pune('k', cale([[0, 30], [100, 30]]));
  assert.deepEqual(cere([f, j, scurt], 'x'), { ok: false, motiv: 'ghid-x' });
  // Un ghid care acoperă doar o parte din lățimea formelor (cutia [510, 610]): tot refuzat.
  const partial = pune('q', cale([[0, 30], [560, 30]]));
  assert.deepEqual(cere([f, pune('l', cale([[0, 0], [700, 0]])), partial], 'x'), { ok: false, motiv: 'ghid-x' });
  const intors = pune('z', cale([[0, 30], [800, 40], [600, 50]]));
  assert.deepEqual(cere([pune('f', cale(dreptunghi, true), 0, 0), j, intors], 'x'), { ok: false, motiv: 'ghid-x' });
  const plat = pune('p', cale([[0, 0], [100, 0]]), 500, 500);
  assert.deepEqual(cere([plat, j, s]), { ok: false, motiv: 'anvelopa-cutie' });
  assert.deepEqual(converteste(documentDin([f, j, s]), { fel: 'anvelopa', alese: ['f', 'j', 's'], toleranta: 5, ghidare: 'lungime' }), { ok: false, motiv: 'toleranta' });
});

test('o piesă pusă de mai multe ori: fără alegere se refuză, cu «piesa» se schimbă o dată', () => {
  const f = pune('f', cale(dreptunghi, true), 500, 500), j = pune('j', cale([[0, 0], [200, 0]])), s = pune('s', cale([[0, 20], [200, 20]]));
  const d = documentDin([f, j, s]);
  const foaie = d.foi[0];
  assert.ok(foaie);
  const doi: Document = { ...d, foi: [{ ...foaie, instante: [...foaie.instante, { ...f.instanta, id: 'f2', x: 800 }] }] };
  assert.deepEqual(converteste(doi, { fel: 'anvelopa', alese: ['f', 'j', 's'], toleranta: 0.01, ghidare: 'lungime' }), { ok: false, motiv: 'impartita' });
  const r = converteste(doi, { fel: 'anvelopa', alese: ['f', 'j', 's'], toleranta: 0.01, ghidare: 'lungime', surori: 'piesa' });
  assert.ok(r.ok);
  assert.equal(r.piese.length, 1);
});

test('pe o ruptură a ghidului, bucățile își iau tangenta din partea lor: harta pe bucăți rămâne linii', () => {
  // Ghidul de jos are un colț la x = 100; cel de sus e drept. Pe X, harta e afină pe fiecare parte a colțului, deci
  // dreptunghiul [0, 200] × [100, 200] iese din linii: latura de jos și cea de sus, rupte în două la x = 100.
  const { dupa } = ruleaza([pune('f', cale([[0, 100], [200, 100], [200, 200], [0, 200]], true)), pune('j', cale([[0, 0], [100, 0], [200, 50]])), pune('s', cale([[0, 300], [200, 300]]))], 'x');
  const f = dupa[0] as FormaOracol;
  assert.ok(f.seg.every((s) => s.fel === 'L'), `doar linii; are ${f.seg.map((s) => s.fel).join('')}`);
  assert.equal(f.seg.length, 6);
  areVarfuri(f, [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 200, y: 50 }, { x: 200, y: 300 }, { x: 100, y: 300 }, { x: 0, y: 300 }], 'pe bucăți');
});

test('un ghid din două forme se refuză', () => {
  const f = pune('f', cale(dreptunghi, true), 500, 500), s = pune('s', cale([[0, 20], [200, 20]]));
  const j = pune('j', cale([[0, 0], [200, 0]]));
  const doua: Pusa = { ...j, piesa: { ...j.piesa, radacina: { tip: 'grup', id: 'jg', matrice: { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }, copii: [j.piesa.radacina, { ...j.piesa.radacina, id: 'j2' }] } } };
  assert.deepEqual(converteste(documentDin([f, doua, s]), { fel: 'anvelopa', alese: ['f', 'j', 's'], toleranta: 0.01, ghidare: 'lungime' }), { ok: false, motiv: 'ghid' });
});
