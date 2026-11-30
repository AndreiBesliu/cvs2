/**
 * Secțiunile pe corpusul independent (ADR 0342, felia 3.Cs): plasele și valorile lor sunt scrise de
 * `test/oracles-py/sectiuni_corpus.py`, cu `trimesh` ca martor (`mesh.section`), și comise în `test/fixtures/sectiuni/`.
 * Aici, fiecare plasă e citită ca la import (`citesteStl`, Float32) și tăiată de aplicație la aceleași înălțimi: câte
 * contururi, aria regiunii par-impar și cutia trebuie să fie ale martorului.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { citesteStl } from '../../src/model3d/stl.ts';
import { sectiune } from '../../src/model3d/sectiuni.ts';

const DOSAR = new URL('../fixtures/sectiuni/', import.meta.url);
type Sectiune = { z: number; bucle: number; arie: number; cutie: [number, number, number, number] | null };
type Fisier = { nume: string; triunghiuri: number; sectiuni: Sectiune[] };
const ASTEPTAT = JSON.parse(readFileSync(new URL('asteptat.json', DOSAR), 'utf8')) as { fisiere: Fisier[] };

test('corpusul secțiunilor: fiecare plasă din dosar e în asteptat.json, și invers', () => {
  assert.deepEqual(readdirSync(DOSAR).sort(), [...ASTEPTAT.fisiere.map((f) => f.nume), 'asteptat.json'].sort());
  assert.ok(ASTEPTAT.fisiere.length >= 8);
});

test('corpusul secțiunilor: câte contururi, aria și cutia, ca la trimesh', () => {
  let sectiuni = 0;
  for (const f of ASTEPTAT.fisiere) {
    const r = citesteStl(new Uint8Array(readFileSync(new URL(f.nume, DOSAR))));
    assert.ok(r.ok, f.nume);
    assert.equal(r.T.length / 9, f.triunghiuri, f.nume);
    for (const s of f.sectiuni) {
      const eu = sectiune(r.T, s.z);
      const unde = `${f.nume} la z ${s.z}`;
      assert.ok(eu.ok, unde);
      assert.equal(eu.contururi.length, s.bucle, unde);
      assert.ok(Math.abs(eu.arie - s.arie) <= 1e-6 * Math.max(1, s.arie), `${unde}: ${eu.arie} față de ${s.arie}`);
      if (s.cutie === null) continue;
      const p = eu.contururi.flatMap((c) => c.varfuri.map((v) => v.p));
      const cutie = [Math.min(...p.map((q) => q.x)), Math.min(...p.map((q) => q.y)), Math.max(...p.map((q) => q.x)), Math.max(...p.map((q) => q.y))];
      cutie.forEach((v, i) => assert.ok(Math.abs(v - s.cutie![i]!) <= 1e-6, `${unde}: cutia ${cutie} față de ${s.cutie}`));
      sectiuni++;
    }
  }
  assert.ok(sectiuni >= 25, `secțiuni judecate: ${sectiuni}`);
});
