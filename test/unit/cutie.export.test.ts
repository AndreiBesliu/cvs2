/**
 * Felia 28.9↑s-2 (ADR 0297, S2), în calculul exportului: fiecare fișier scris își are cutia (din octeții lui), rezultatul foii
 * exportate singure o are pe a fișierelor ei, unite, iar cu „Toate foile” fiecare foaie din arhivă o are pe a programului ei,
 * exact cea a foii exportate singure. Arhiva n-are cutie.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './limbi.ts';
import { documentNou, type Document } from '../../src/model/document.ts';
import { doarFoaia } from '../../src/model/foi.ts';
import { CONTRACTE } from '../../src/post/contracte/index.ts';
import { cutiaProgramului } from '../../src/post/cutie.ts';
import { calculeazaExport } from '../../src/ui/actiuniExportCalcul.ts';
import { docDin, ID } from './ajutor-document.ts';

/** Trei foi: 1 și 3 identice, 2 cu un cerc, 4 goală (ca în `export.foi.test.ts`). */
function patruFoi(): Document {
  const d = docDin({ latime: 300, inaltime: 200, grosime: 18 },
    { id: 'r', forma: { tip: 'dreptunghi', latime: 100, inaltime: 60, razaColt: 0 }, matrice: { ...ID, e: 20, f: 20 } },
    { id: 'c', forma: { tip: 'cerc', raza: 20 }, matrice: { ...ID, e: 150, f: 100 } });
  const [r, c] = d.foi[0]!.instante;
  const nou = documentNou(d.foi[0]!.stoc).foi[0]!;
  return {
    ...d,
    foi: [
      { ...nou, id: 'f1', instante: [r!] },
      { ...nou, id: 'f2', instante: [c!] },
      { ...nou, id: 'f3', instante: [{ ...r!, id: 'r2' }] },
      { ...nou, id: 'f4', instante: [] },
    ],
  };
}

const P = { origine: 'stanga-jos', z0: 'sus' } as const;

test('foaia exportată singură: cutia fișierului (din octeții lui), aceeași în rezultat; cercul cu centrul la (150, 100)', async () => {
  const d = patruFoi();
  const r = await calculeazaExport(doarFoaia(d, 'f2'), P);
  assert.ok(r.ok, r.ok ? '' : r.motiv);
  if (!r.ok) return;
  const f = r.fisiere[0];
  assert.ok(f?.cutie);
  assert.deepEqual(f.cutie, cutiaProgramului(f.octeti, CONTRACTE['grbl-11'].comentariu));
  assert.deepEqual(r.cutie, f.cutie);
  // Profilul cercului: un cerc cu centrul în al lui (150, 100), deci aceeași întindere pe X și pe Y, simetrică.
  const c = r.cutie;
  assert.ok(c);
  const raza = (c.max[0] - c.min[0]) / 2;
  assert.ok(raza > 10 && raza < 30, `raza drumului ${raza}`);
  assert.ok(Math.abs((c.max[0] + c.min[0]) / 2 - 150) < 1e-3 && Math.abs((c.max[1] + c.min[1]) / 2 - 100) < 1e-3);
  assert.ok(Math.abs((c.max[1] - c.min[1]) / 2 - raza) < 1e-3);
});

test('„Toate foile”: fiecare foaie din arhivă are cutia foii exportate singure; arhiva și rezultatul, fără', async () => {
  const d = patruFoi();
  const r = await calculeazaExport(doarFoaia(d, 'f2'), { ...P, toateFoile: true }, undefined, d);
  assert.ok(r.ok && r.foi, r.ok ? '' : r.motiv);
  if (!r.ok || !r.foi) return;
  assert.equal(r.fisiere[0]?.cutie, null);
  assert.equal(r.cutie, undefined);
  assert.equal(r.foi.foi.length, 2);
  for (const f of r.foi.foi) {
    const id = d.foi.find((x) => x.id === f.id)?.id;
    assert.ok(id);
    const s = await calculeazaExport(doarFoaia(d, id), P);
    assert.ok(s.ok);
    assert.ok(f.cutie, f.nume);
    assert.deepEqual(f.cutie, s.ok ? s.cutie : null, f.nume);
  }
});
