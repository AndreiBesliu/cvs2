/**
 * Programele plăcii etapei 16 comise (placa 16; `docs/etape/placa-16.md`, felia 16.B↑f, ADR 0306): exportul aplicației de
 * acum, pe documentul plăcii (prin ușă, la versiunea curentă; calculul exportului cu câte un fișier pe freză), e, octet cu
 * octet, cele patru fișiere din `test/placi/placa-16/`, pe care le taie owner-ul; fișa le poartă amprentele. Cotele lor,
 * prezise de oracolul simulării, le probează `placa16.test.ts`.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import './limbi.ts';
import { documentPlaca16, fisierePlaca16 } from '../placi/placa-16/genereaza.ts';
import { VERSIUNE_SCHEMA } from '../../src/model/document.ts';

const dosar = new URL('../placi/placa-16/', import.meta.url);
const aur = (nume: string): Buffer => readFileSync(new URL(nume, dosar));
const sha = (b: Uint8Array): string => createHash('sha256').update(b).digest('hex');
const FISA = readFileSync(new URL('../../docs/etape/placa-16.md', import.meta.url), 'utf8');
export const PROGRAME_16 = ['placa-16-1-T1.nc', 'placa-16-2-T3.nc', 'placa-16-3-T1.nc', 'placa-16-4-T2.nc'] as const;

test('exportul de acum e fișierele de aur, octet cu octet (T1, T3, T1, T2); fișa le poartă amprentele', async () => {
  const f = await fisierePlaca16();
  assert.deepEqual(f.map((x) => x.nume), [...PROGRAME_16]);
  for (const x of f) {
    const o = new TextEncoder().encode(x.text);
    assert.ok(Buffer.from(o).equals(aur(x.nume)), `${x.nume} diferă de ce exportă aplicația acum: rulează node test/placi/placa-16/genereaza.ts`);
    assert.ok(FISA.includes(sha(o)), `fișa n-are amprenta lui ${x.nume}`);
  }
});

test('documentul plăcii trece de ușă la versiunea curentă, cu operațiile fișei, în ordinea de mână', () => {
  const doc = documentPlaca16();
  assert.equal(doc.schema, VERSIUNE_SCHEMA);
  const ops = doc.piese.flatMap((p) => p.operatii);
  assert.deepEqual(ops.map((o) => [o.id, o.tip, o.rang, o.scula.numar]), [
    ['canelura', 'profil', 3, 2], ['incrucisari', 'profil', 1, 3], ['tesire', 'tesire', 0, 3], ['perna', 'tesire', 2, 2],
  ]);
  const [a, b, c, d] = ops;
  assert.deepEqual(a!.canelura, { capete: 'amandoua', lungimeRampa: 20, forma: 'liniar' });
  assert.deepEqual(b!.incrucisari, { joc: 1, lungimeRampa: 5, forma: 'liniar' });
  assert.deepEqual([c!.tesire, c!.fundPlat?.scula.numar], [{ sectiune: { fel: 'v', unghi: 90 } }, 1]);
  assert.deepEqual([d!.perna, d!.tesire, d!.fundPlat?.scula.numar], [
    { sens: 'ridicat', inaltime: 'distanta', margine: 12 }, { sectiune: { fel: 'rotund', raza: 3, spre: 'convex' } }, 1,
  ]);
});
