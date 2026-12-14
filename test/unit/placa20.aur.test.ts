/**
 * Fișierele plăcii modelelor 3D comise (placa 20; `docs/etape/placa-20.md`, felia 20.1↑h, ADR 0350 §4, §8): cele două STL-uri,
 * scrise de generator, și exportul aplicației de acum, pe documentul plăcii făcut pe drumul ei (STL-ul citit, piesa ca la
 * import, rolul „Relief 3D”, ușa, calculul exportului cu câte un fișier pe freză), sunt, octet cu octet, fișierele din
 * `test/placi/placa-20/`, pe care le importă și le taie owner-ul; fișa le poartă amprentele. Cotele programelor, prezise de
 * oracolul simulării, le probează `placa20.test.ts`.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import './limbi.ts';
import { documentPlaca20, fisierePlaca20, stlPlaca20 } from '../placi/placa-20/genereaza.ts';
import { VERSIUNE_SCHEMA } from '../../src/model/document.ts';

const dosar = new URL('../placi/placa-20/', import.meta.url);
const aur = (nume: string): Buffer => readFileSync(new URL(nume, dosar));
const sha = (b: Uint8Array): string => createHash('sha256').update(b).digest('hex');
const FISA = readFileSync(new URL('../../docs/etape/placa-20.md', import.meta.url), 'utf8');
export const PROGRAME_20 = ['placa-20-1-T1.nc', 'placa-20-2-T2.nc'] as const;

test('STL-urile plăcii sunt cele comise, octet cu octet; fișa le poartă amprentele', () => {
  const s = stlPlaca20();
  assert.deepEqual(s.map((x) => x.nume), ['trepte.stl', 'semisfera.stl']);
  for (const x of s) {
    assert.ok(Buffer.from(x.octeti).equals(aur(x.nume)), `${x.nume} diferă: rulează node test/placi/placa-20/genereaza.ts`);
    assert.ok(FISA.includes(sha(x.octeti)), `fișa n-are amprenta lui ${x.nume}`);
  }
});

test('exportul de acum e fișierele de aur, octet cu octet (T1 degroșarea, T2 finisarea); fișa le poartă amprentele', async () => {
  const f = await fisierePlaca20();
  assert.deepEqual(f.map((x) => x.nume), [...PROGRAME_20]);
  for (const x of f) {
    const o = new TextEncoder().encode(x.text);
    assert.ok(Buffer.from(o).equals(aur(x.nume)), `${x.nume} diferă de ce exportă aplicația acum: rulează node test/placi/placa-20/genereaza.ts`);
    assert.ok(FISA.includes(sha(o)), `fișa n-are amprenta lui ${x.nume}`);
  }
});

test('documentul plăcii: două modele, fiecare cu „Relief 3D” (degroșarea, apoi finisarea), cu valorile fișei, la versiunea curentă', async () => {
  const { doc } = await documentPlaca20();
  assert.equal(doc.schema, VERSIUNE_SCHEMA);
  assert.deepEqual(doc.piese.map((p) => p.id), ['trepte', 'semisfera']);
  for (const p of doc.piese) {
    assert.deepEqual(p.operatii.map((o) => o.tip), ['degrosare', 'finisare']);
    const [d, f] = p.operatii;
    assert.deepEqual([d!.scula.numar, d!.scula.diametru, d!.scula.forma], [1, 6, undefined]);
    assert.deepEqual([f!.scula.numar, f!.scula.diametru, f!.scula.forma], [2, 6, { tip: 'bila' }]);
    assert.deepEqual([d!.pas, d!.pasLateral, d!.degrosare], [3, 2.5, { adaos: 0.5, unghi: 0 }]);
    assert.deepEqual([f!.pas, f!.pasLateral, f!.finisare], [3, 1.5, { unghi: 0 }]);
  }
});
