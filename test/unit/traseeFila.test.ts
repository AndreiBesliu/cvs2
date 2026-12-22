/**
 * Rândurile filei Trasee a Clasicului (ADR 0254, felia 28.2↑-29), pe hârtie: în ordinea estimării, cu felul tăieturii
 * (ca straturile filei Vectori), numele dat de om sau forma, prima instanță a piesei pe foaia activă și timpul; o operație
 * care nu mai e în document se sare.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './limbi.ts';
import { schimbaLimba } from '../../src/i18n/t.ts';
import { randuriTrasee, stareFilaTrasee } from '../../src/app/traseeFila.ts';
import { stratOperatie } from '../../src/app/straturiRol.ts';
import { descriere } from '../../src/app/descriereElement.ts';
import { cuOperatie, docDin, ID } from './ajutor-document.ts';
import type { Document } from '../../src/model/document.ts';

const STOC = { latime: 300, inaltime: 200, grosime: 18 };
const cerc = (id: string, x: number) => ({ id, forma: { tip: 'cerc' as const, raza: 10 }, matrice: { ...ID, e: x, f: 50 } });

test('rândurile: ordinea estimării, felul, numele (al omului sau forma), instanța foii active și timpul', () => {
  schimbaLimba('ro');
  let d: Document = docDin(STOC, cerc('a', 30), cerc('b', 80));
  d = cuOperatie(cuOperatie(d, 'a', { latura: 'exterior' }), 'b', { latura: 'interior' });
  d = { ...d, piese: d.piese.map((p) => (p.id === 'b' ? { ...p, nume: 'logo' } : p)) };
  const opA = d.piese[0]?.operatii[0], opB = d.piese[1]?.operatii[0];
  assert.ok(opA && opB);
  const r = randuriTrasee(d, 0, [
    { operatie: `b/${opB.id}`, secunde: 12.5 },
    { operatie: `a/${opA.id}`, secunde: 40 },
    { operatie: 'lipsa/x', secunde: 3 },
    { operatie: `a/nu-e`, secunde: 1 },
  ]);
  assert.deepEqual(r, [
    { cheie: `b/${opB.id}`, instanta: 'b', fel: 'interior', nume: 'logo', secunde: 12.5 },
    { cheie: `a/${opA.id}`, instanta: 'a', fel: 'exterior', nume: descriere({ forma: { tip: 'cerc', raza: 10 }, matrice: { ...ID, e: 30, f: 50 } }), secunde: 40 },
  ]);
  assert.match(r[1]?.nume ?? '', /cerc/);
});

test('o piesă care nu e pe foaia activă: rândul rămâne, fără instanță, cu numele piesei', () => {
  const d0: Document = docDin(STOC, cerc('a', 30));
  const op = d0.piese[0]?.operatii[0];
  assert.ok(op);
  const d: Document = { ...d0, foi: [...d0.foi, { ...d0.foi[0]!, id: 'f2', instante: [] }] };
  assert.deepEqual(randuriTrasee(d, 1, [{ operatie: `a/${op.id}`, secunde: 2 }]),
    [{ cheie: `a/${op.id}`, instanta: null, fel: stratOperatie(op), nume: 'a', secunde: 2 }]);
});

test('starea filei, ca cipul traseului: ascuns, refuzul doar pentru documentul de acum, timpul doar pentru programul la zi', () => {
  const program = {} as never, altul = {} as never;
  const r = { ok: false, sursa: 'program', linie: 0, motiv: 'x' } as const;
  const timp = { program, r };
  const baza = { arata: true, rev: 4, program, motiv: null };
  assert.deepEqual(stareFilaTrasee(null, timp, 4), { stare: 'ascuns' });
  assert.deepEqual(stareFilaTrasee({ ...baza, arata: false, stare: 'gata' }, timp, 4), { stare: 'ascuns' });
  assert.deepEqual(stareFilaTrasee({ ...baza, stare: 'gata' }, timp, 4), { stare: 'gata', r });
  // Un traseu „gata” al unui document de dinainte, sau al altui program decât cel al timpului: se calculează.
  assert.deepEqual(stareFilaTrasee({ ...baza, stare: 'gata' }, timp, 5), { stare: 'calcul' });
  assert.deepEqual(stareFilaTrasee({ ...baza, stare: 'gata' }, { program: altul, r }, 4), { stare: 'calcul' });
  assert.deepEqual(stareFilaTrasee({ ...baza, stare: 'gata' }, null, 4), { stare: 'calcul' });
  assert.deepEqual(stareFilaTrasee({ ...baza, stare: 'calcul' }, timp, 4), { stare: 'calcul' });
  assert.deepEqual(stareFilaTrasee({ ...baza, stare: 'refuz', motiv: 'se suprapun' }, null, 4), { stare: 'refuz', motiv: 'se suprapun' });
  assert.deepEqual(stareFilaTrasee({ ...baza, stare: 'refuz', motiv: 'se suprapun' }, null, 5), { stare: 'calcul' });
  assert.deepEqual(stareFilaTrasee({ ...baza, stare: 'refuz' }, null, 4), { stare: 'refuz', motiv: '' });
});

test('estimarea care cade dă timpul lipsă, cu motivul erorii, nu „se calculează” (recenzia lui -15)', async () => {
  const { timpRespins } = await import('../../src/ui/actiuniExportCalcul.ts');
  const program = {} as never;
  const r = timpRespins(new Error('workerul a căzut'));
  assert.deepEqual(r, { ok: false, sursa: 'program', linie: 0, motiv: 'workerul a căzut' });
  assert.deepEqual(timpRespins('alt text'), { ok: false, sursa: 'program', linie: 0, motiv: 'alt text' });
  assert.deepEqual(stareFilaTrasee({ arata: true, rev: 4, program, motiv: null, stare: 'gata' }, { program, r }, 4), { stare: 'gata', r });
});
