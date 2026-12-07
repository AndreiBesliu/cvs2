/**
 * Anvelopa (ADR 0184, felia 10.6↑a-2): ce a găsit recenzia independentă a lui 10.6↑a, pe hârtie.
 * 1. Ghidul de jos se alege după media lui y pe lungime (integrala lui y pe parcurgere / lungime), oricare ar fi felul
 *    segmentelor: o linie nu mai dă un singur punct, iar începutul ghidului intră în socoteală.
 * 2. Pe X, un ghid vertical la marginea formelor (un semicerc cât cutia) se refuză cu `ghid-x`, nu sare formele pe tăcute.
 * 3. La «Desprinde și convertește», ghidurile rămân neatinse: întrebarea surorilor numără doar formele (un ghid pus de 5 ori și
 *    forma de 2 ori: „toate cele 2”), iar un ghid pus de mai multe ori nu se desprinde.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { citesteGhid } from '../../src/model/anvelopa.ts';
import { converteste } from '../../src/model/conversie.ts';
import type { Document, VarfDoc } from '../../src/model/document.ts';
import { convertesteVectorii } from '../../src/ui/actiuniExportCalcul.ts';
import { intrebareaSurori, raspundeSurori } from '../../src/ui/intrebareSurori.ts';
import { formeInstanta, type FormaOracol } from '../oracles/taiere.ts';
import { aplica, cale, documentDin, pune } from './ajutor-anvelopa.ts';

type P = { readonly x: number; readonly y: number };
const aproape = (a: P, b: P, eps = 1e-7): boolean => Math.hypot(a.x - b.x, a.y - b.y) <= eps;

test('media lui y pe lungime, pe hârtie: o linie, o polilinie cu laturi inegale, un arc', () => {
  // Linia (0, 0) → (100, 10): media e 5 (nu 10, capătul din dreapta).
  const linie = citesteGhid({ inchis: false, varfuri: [{ p: { x: 0, y: 0 }, s: { tip: 'L' } }, { p: { x: 100, y: 10 }, s: { tip: 'L' } }] });
  assert.ok(linie);
  assert.ok(Math.abs(linie.mediaY - 5) <= 1e-9, `linia: ${String(linie.mediaY)}`);
  // Polilinia (0, 0) → (90, 0) → (100, 10): pe lungime, 90 · 0 + √200 · 5, împărțit la 90 + √200.
  const pl = citesteGhid({ inchis: false, varfuri: [{ p: { x: 0, y: 0 }, s: { tip: 'L' } }, { p: { x: 90, y: 0 }, s: { tip: 'L' } }, { p: { x: 100, y: 10 }, s: { tip: 'L' } }] });
  assert.ok(pl);
  const asteptat = (Math.SQRT2 * 10 * 5) / (90 + Math.SQRT2 * 10);
  assert.ok(Math.abs(pl.mediaY - asteptat) <= 1e-9, `polilinia: ${String(pl.mediaY)} față de ${String(asteptat)}`);
  // Semicercul de rază 50, de la (−50, 0) la (50, 0), boltit în sus: media lui y pe lungime e 2R / π.
  const arc = citesteGhid({ inchis: false, varfuri: [{ p: { x: -50, y: 0 }, s: { tip: 'A', bulge: -1 } }, { p: { x: 50, y: 0 }, s: { tip: 'L' } }] });
  assert.ok(arc);
  assert.ok(Math.abs(Math.abs(arc.mediaY) - 100 / Math.PI) <= 1e-3, `arcul: ${String(arc.mediaY)}`);
});

test('ghiduri de feluri diferite, apropiate: acoperișul de jos rămâne jos, linia înclinată de sus rămâne sus', () => {
  // Jos, polilinia-acoperiș (0, 0) → (50, 20) → (100, 0) (media 10); sus, linia (0, 40) → (100, 5) (media 22,5), deasupra
  // acoperișului peste tot. Pe lungime, colțurile pătratului ajung pe capetele ghidurilor, iar mijlocul laturii de jos pe vârf.
  for (const ordine of [['j', 's'], ['s', 'j']] as const) {
    const f = pune('f', cale([[0, 0], [100, 0], [100, 100], [0, 100]], true), 300, 300);
    const j = pune('j', cale([[0, 0], [50, 20], [100, 0]])), s = pune('s', cale([[0, 40], [100, 5]]));
    const puse = ordine[0] === 'j' ? [f, j, s] : [f, s, j];
    const d = documentDin(puse);
    const r = converteste(d, { fel: 'anvelopa', alese: puse.map((p) => p.instanta.id), toleranta: 0.01, ghidare: 'lungime' });
    assert.ok(r.ok, r.ok ? '' : r.motiv);
    const dupa = formeInstanta(aplica(d, r.piese, 'acoperiș'), 'f')[0] as FormaOracol;
    const v = dupa.seg.map((g) => g.a);
    // Ca mulțime, vârfurile sunt aceleași și cu ghidurile schimbate: orientarea o spune primul colț al pătratului, (300, 300),
    // care ajunge pe acoperiș (în (0, 0)), nu pe linie (în (0, 40)).
    assert.ok(aproape(v[0] as P, { x: 0, y: 0 }), `${ordine.join(', ')}: colțul din stânga-jos e în ${JSON.stringify(v[0])}`);
    for (const q of [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 5 }, { x: 0, y: 40 }, { x: 50, y: 20 }]) {
      assert.ok(v.some((p) => aproape(p, q)), `${ordine.join(', ')}: lipsește vârful (${String(q.x)}, ${String(q.y)}); are ${JSON.stringify(v)}`);
    }
  }
});

test('pe X, un ghid vertical la marginea formelor (semicercul cât cutia) se refuză cu „ghid-x”', () => {
  const semicerc: VarfDoc[] = [{ p: { x: -50, y: 0 }, s: { tip: 'A', bulge: -1 } }, { p: { x: 50, y: 0 }, s: { tip: 'L' } }];
  const f = pune('f', cale([[-50, 100], [50, 100], [50, 150], [-50, 150]], true));
  const j = pune('j', { tip: 'cale', inchis: false, varfuri: semicerc }), s = pune('s', cale([[-100, 300], [100, 300]]));
  assert.deepEqual(converteste(documentDin([f, j, s]), { fel: 'anvelopa', alese: ['f', 'j', 's'], toleranta: 0.01, ghidare: 'x' }), { ok: false, motiv: 'ghid-x' });
  // Pe lungime, același ghid merge.
  assert.ok(converteste(documentDin([f, j, s]), { fel: 'anvelopa', alese: ['f', 'j', 's'], toleranta: 0.01, ghidare: 'lungime' }).ok);
});

test('«Desprinde și convertește»: întrebarea numără doar formele, iar un ghid pus de mai multe ori rămâne legat', async () => {
  const f = pune('f', cale([[10, 50], [110, 50], [110, 100], [10, 100]], true), 500, 500);
  const j = pune('j', cale([[0, 0], [200, 0]])), s = pune('s', cale([[0, 20], [200, 20]]));
  const d0 = documentDin([f, j, s]);
  const foaie = d0.foi[0];
  assert.ok(foaie);
  // Forma e pusă de două ori, ghidul de jos de cinci ori.
  const copiiJ = [1, 2, 3, 4].map((k) => ({ ...j.instanta, id: `j${String(k + 1)}`, y: 900 + 50 * k }));
  const d: Document = { ...d0, foi: [{ ...foaie, instante: [...foaie.instante, { ...f.instanta, id: 'f2', x: 900 }, ...copiiJ] }] };
  let n: number | undefined;
  const r = await convertesteVectorii(d, { fel: 'anvelopa', alese: ['f', 'j', 's'], toleranta: 0.01, ghidare: 'lungime' }, undefined, 0,
    () => { queueMicrotask(() => { n = intrebareaSurori()?.n; raspundeSurori('desprinde'); }); });
  assert.ok(r.ok, r.ok ? '' : r.motiv);
  assert.equal(n, 2, 'întrebarea spune „toate cele 2” (forma), nu 5 (ghidul)');
  assert.ok(r.surori?.mod === 'desprinde');
  assert.deepEqual(r.surori.alese, ['f'], 'doar forma se desprinde');
  const inst = (id: string) => r.surori?.mod === 'desprinde' ? r.surori.desprins.foi[0]?.instante.find((i) => i.id === id) : undefined;
  for (const c of copiiJ) assert.equal(inst('j')?.piesa, inst(c.id)?.piesa, `ghidul rămâne aceeași piesă cu sora ${c.id}`);
  assert.notEqual(inst('f')?.piesa, inst('f2')?.piesa, 'forma s-a desprins');
});
