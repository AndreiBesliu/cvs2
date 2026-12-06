/**
 * Programul plăcii 10, partea traseelor, comis (`docs/etape/placa-10.md`, felia 10.5↑c, ADR 0183): exportul aplicației de acum,
 * pe documentul plăcii (prin ușă, la versiunea curentă), e, octet cu octet, fișierul din `test/placi/placa-10/`, pe care îl
 * taie owner-ul; fișa îi poartă amprenta. Cotele lui, prezise de oracolul simulării, le probează `placa10.test.ts`.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import './limbi.ts';
import { documentPlaca10, fisierePlaca10 } from '../placi/placa-10/genereaza.ts';
import { VERSIUNE_SCHEMA } from '../../src/model/document.ts';

const dosar = new URL('../placi/placa-10/', import.meta.url);
const sha = (b: Uint8Array): string => createHash('sha256').update(b).digest('hex');
const FISA = readFileSync(new URL('../../docs/etape/placa-10.md', import.meta.url), 'utf8');

test('exportul de acum e fișierul de aur, octet cu octet; fișa îi poartă amprenta și numărul de linii', async () => {
  const f = await fisierePlaca10();
  assert.deepEqual(f.map((x) => x.nume), ['placa-10-1-T1.nc']);
  for (const x of f) {
    const o = new TextEncoder().encode(x.text);
    assert.ok(Buffer.from(o).equals(readFileSync(new URL(x.nume, dosar))), `${x.nume} diferă de ce exportă aplicația acum: rulează node test/placi/placa-10/genereaza.ts`);
    assert.ok(FISA.includes(sha(o)), `fișa n-are amprenta lui ${x.nume}`);
    assert.ok(FISA.includes(`| ${x.text.split('\n').length} |`), `fișa n-are numărul de linii al lui ${x.nume}`);
  }
});

test('documentul plăcii trece de ușă la versiunea curentă: L-ul, L-ul oglindit în rădăcină, trei instanțe', () => {
  const doc = documentPlaca10();
  assert.equal(doc.schema, VERSIUNE_SCHEMA);
  assert.deepEqual(doc.piese.map((p) => [p.id, p.radacina.matrice.a, p.operatii.map((o) => [o.id, o.latura, o.adancime, o.scula.diametru])]), [
    ['l', 1, [['contur', 'exterior', 2, 6], ['gaura', 'interior', 2, 6]]],
    ['lo', -1, [['contur', 'exterior', 2, 6], ['gaura', 'interior', 2, 6]]],
  ]);
  assert.deepEqual(doc.foi[0]!.instante.map((i) => [i.id, i.piesa, i.x, i.y, i.rotire]), [['i', 'l', 30, 110, 0], ['o', 'lo', 270, 110, 0], ['r', 'l', 180, 20, 90]]);
});
