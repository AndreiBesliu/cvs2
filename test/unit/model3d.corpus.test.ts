/**
 * Proba nucleului modelelor 3D pe corpusul independent (ADR 0350, răspunsul 5a; felia 20.1↑b): fișierele STL și valorile
 * lor sunt scrise de `test/oracles-py/model3d_corpus.py` (cu `trimesh` ca martor) și comise în `test/fixtures/model3d/`.
 * Aici: felul, numărul triunghiurilor, cele scoase și amprenta (a treia implementare a rețelei canonice); cutia de pe
 * hârtie; mărimea fiecărei așezări (matricele lui trimesh); câmpul conservativ, care nu e sub niciun punct de pe suprafața
 * așezată și e judecat și de oracolul TypeScript.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { judecaCampulO, asazaO } from '../oracles/model3d.ts';
import { amprentaRetea, cutieRetea } from '../../src/model3d/retea.ts';
import { citesteStl } from '../../src/model3d/stl.ts';
import { asaza, type Asezare3D } from '../../src/model3d/asezare.ts';
import { campConservativ } from '../../src/model3d/camp.ts';

const DOSAR = new URL('../fixtures/model3d/', import.meta.url);
type Caz = { asezare: Asezare3D; marime: [number, number, number]; puncte: Array<[number, number, number]> };
type Fisier = {
  nume: string; fel: 'binar' | 'ascii'; triunghiuri: number; scoase: number; amprenta: string;
  hartie: { cutie: [[number, number, number], [number, number, number]] }; cazuri: Caz[];
};
const ASTEPTAT = JSON.parse(readFileSync(new URL('asteptat.json', DOSAR), 'utf8')) as { fisiere: Fisier[]; refuzate: Array<{ nume: string; motiv: string }> };
const octeti = (nume: string): Uint8Array => new Uint8Array(readFileSync(new URL(nume, DOSAR)));

test('corpusul STL: fiecare fișier din dosar e în asteptat.json, și invers', () => {
  const scrise = [...ASTEPTAT.fisiere.map((f) => f.nume), ...ASTEPTAT.refuzate.map((f) => f.nume), 'asteptat.json'].sort();
  assert.deepEqual(readdirSync(DOSAR).sort(), scrise);
  assert.ok(ASTEPTAT.fisiere.length >= 8 && ASTEPTAT.refuzate.length >= 4);
});

test('corpusul STL: felul, triunghiurile, cele scoase, amprenta și cutia de pe hârtie', async () => {
  let scoase = 0;
  for (const f of ASTEPTAT.fisiere) {
    const r = citesteStl(octeti(f.nume));
    assert.ok(r.ok, f.nume);
    assert.equal(r.fel, f.fel, f.nume);
    assert.equal(r.T.length / 9, f.triunghiuri, f.nume);
    assert.equal(r.scoase, f.scoase, f.nume);
    assert.equal(await amprentaRetea(r.T), f.amprenta, f.nume);
    const c = cutieRetea(r.T);
    for (let q = 0; q < 3; q++) {
      assert.ok(Math.abs(c.min[q]! - f.hartie.cutie[0][q]!) < 1e-6 && Math.abs(c.max[q]! - f.hartie.cutie[1][q]!) < 1e-6, `${f.nume}: cutia`);
    }
    scoase += f.scoase;
  }
  assert.equal(scoase, 3, 'corpusul are și triunghiuri de scos');
});

test('corpusul STL: fișierele refuzate, fiecare cu motivul lui', () => {
  for (const f of ASTEPTAT.refuzate) {
    const r = citesteStl(octeti(f.nume));
    assert.ok(!r.ok, f.nume);
    assert.equal(r.motiv, f.motiv, f.nume);
  }
});

test('corpusul STL: mărimea fiecărei așezări e cea a lui trimesh, iar câmpul nu e sub niciun punct al suprafeței', () => {
  let cazuri = 0, puncte = 0;
  for (const f of ASTEPTAT.fisiere) {
    const r = citesteStl(octeti(f.nume));
    assert.ok(r.ok);
    for (const caz of f.cazuri) {
      const nume = `${f.nume} ${JSON.stringify(caz.asezare)}`, a = asaza(r.T, caz.asezare);
      for (let q = 0; q < 3; q++) assert.ok(Math.abs(a.marime[q]! - caz.marime[q]!) < 1e-7, `${nume}: mărimea ${a.marime.join(' × ')}`);
      for (const c of [1, 0.43]) {
        const camp = campConservativ(r.T, caz.asezare, c);
        for (const [x, y, z] of caz.puncte) {
          const i = Math.min(camp.nx - 1, Math.max(0, Math.floor(x / c))), j = Math.min(camp.ny - 1, Math.max(0, Math.floor(y / c)));
          const v = camp.v[j * camp.nx + i]!;
          assert.ok(v >= z - 1e-6, `${nume}, celula ${c}: câmpul ${v} e sub punctul (${x}, ${y}, ${z})`);
          puncte++;
        }
        // Și judecata oracolului TypeScript, pe rețeaua așezată de el (doar la celula de 1 mm: e forță brută).
        if (c === 1) assert.deepEqual(judecaCampulO(asazaO(r.T, caz.asezare).T, c, camp.nx, camp.ny, camp.v), [], nume);
      }
      cazuri++;
    }
  }
  assert.ok(cazuri >= 20 && puncte > 4000, `${cazuri} cazuri, ${puncte} de puncte`);
});

test('corpusul STL: un câmp care nu vede pereții (ca eșantionul în nod, respins de ADR 0012) cade sub punctele suprafeței', () => {
  // Controlul negativ al probei de mai sus, pe trepte.
  const f = ASTEPTAT.fisiere.find((x) => x.nume === 'trepte.stl')!, r = citesteStl(octeti(f.nume));
  assert.ok(r.ok);
  const caz = f.cazuri[0]!, c = 2.5, camp = campConservativ(r.T, caz.asezare, c);
  // Îl facem din câmpul bun, coborând fiecare celulă la minimul vecinelor ei (ce dă un eșantion care nu vede peretele).
  let sub = 0;
  for (const [x, y, z] of caz.puncte) {
    const i = Math.min(camp.nx - 1, Math.floor(x / c)), j = Math.min(camp.ny - 1, Math.floor(y / c));
    let v = camp.v[j * camp.nx + i]!;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const ii = i + di, jj = j + dj;
      if (ii >= 0 && jj >= 0 && ii < camp.nx && jj < camp.ny) v = Math.min(v, camp.v[jj * camp.nx + ii]!);
    }
    if (v < z - 1e-6) sub++;
  }
  assert.ok(sub > 10, `${sub} puncte peste câmpul coborât`);
});
