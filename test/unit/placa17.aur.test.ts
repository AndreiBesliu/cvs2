/**
 * Programele plăcii etapei 17 comise (placa 17; `docs/etape/placa-17.md`, felia 17.A↑e, ADR 0307): exportul aplicației de
 * acum, pe documentul plăcii (prin ușă, la versiunea curentă; calculul exportului cu câte un fișier pe freză), e, octet cu
 * octet, cele trei fișiere din `test/placi/placa-17/` (al treilea, ghilotina: felia 17.B↑c, ADR 0308), pe care le taie owner-ul; fișa le poartă amprentele. Cotele lor,
 * prezise de oracolul simulării, le probează `placa17.test.ts`.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import './limbi.ts';
import { documentPlaca17, fisierePlaca17 } from '../placi/placa-17/genereaza.ts';
import { VERSIUNE_SCHEMA } from '../../src/model/document.ts';

const dosar = new URL('../placi/placa-17/', import.meta.url);
const aur = (nume: string): Buffer => readFileSync(new URL(nume, dosar));
const sha = (b: Uint8Array): string => createHash('sha256').update(b).digest('hex');
const FISA = readFileSync(new URL('../../docs/etape/placa-17.md', import.meta.url), 'utf8');
export const PROGRAME_17 = ['placa-17-1-T2.nc', 'placa-17-2-T3.nc', 'placa-17-3-T1.nc'] as const;

test('exportul de acum e fișierele de aur, octet cu octet (T2, T3, T1); fișa le poartă amprentele', async () => {
  const f = await fisierePlaca17();
  assert.deepEqual(f.map((x) => x.nume), [...PROGRAME_17]);
  for (const x of f) {
    const o = new TextEncoder().encode(x.text);
    assert.ok(Buffer.from(o).equals(aur(x.nume)), `${x.nume} diferă de ce exportă aplicația acum: rulează node test/placi/placa-17/genereaza.ts`);
    assert.ok(FISA.includes(sha(o)), `fișa n-are amprenta lui ${x.nume}`);
  }
});

test('documentul plăcii trece de ușă la versiunea curentă, cu cele trei texturi ale fișei, în ordinea de mână, și ghilotina', () => {
  const doc = documentPlaca17();
  assert.equal(doc.schema, VERSIUNE_SCHEMA);
  const ops = doc.piese.flatMap((p) => p.operatii);
  assert.deepEqual(ops.map((o) => [o.id, o.tip, o.rang, o.scula.numar, o.adancime, o.pas, o.pasLateral]), [
    ['regulata', 'textura', 0, 2, 1, 1.5, 5], ['rol', 'textura', 1, 2, 1, 1.5, 4], ['inv', 'textura', 2, 3, 1, 1.5, 3],
    ['ghilotina', 'profil', undefined, 1, 18, 6, undefined],
  ]);
  // D: „Taie cu ghilotina” a luat profilele exterioare ale celor patru dreptunghiuri; o piesă nouă ține cele opt linii.
  assert.deepEqual(doc.piese.filter((p) => /^d\d$/.test(p.id)).map((p) => p.operatii.length), [0, 0, 0, 0]);
  const g = ops[3]!;
  assert.deepEqual([g.latura, g.despartire, g.noduri.length, g.scula.forma], ['pe-linie', true, 8, undefined]);
  const [a, b, c] = ops;
  assert.deepEqual(a!.textura, {
    unghi: 0, lungimeMin: 10, lungimeMax: 10, suprapunere: 0, adancimeMin: 1, samanta: 1, forma: 'arc', margine: 'centru',
  });
  // Valorile rolului din Tăierea, cu bila Ø6; sămânța e a piesei.
  assert.deepEqual({ ...b!.textura, samanta: 0 }, {
    unghi: 0, lungimeMin: 12, lungimeMax: 24, suprapunere: 3, adancimeMin: 0.5, samanta: 0, forma: 'arc', margine: 'inauntru',
  });
  assert.deepEqual(c!.textura, {
    unghi: 45, lungimeMin: 8, lungimeMax: 16, suprapunere: 2, adancimeMin: 0.5, samanta: 7, forma: 'v', margine: 'inauntru',
  });
  assert.deepEqual([a!.scula.forma, c!.scula.forma], [{ tip: 'bila' }, { tip: 'v', unghi: 90 }]);
});
