/**
 * Programele plăcii feliilor comise (placa 21; `docs/etape/placa-21.md`, felia 21.C↑d-2, ADR 0394): exportul aplicației de acum,
 * pe documentul plăcii făcut pe drumul ei (modelul din rețea, rolul „Model 3D”, „Taie în felii…” cu găurile de centrare, ușa,
 * calculul exportului fiecărei foi, câte un fișier pe freză), e, octet cu octet, cele nouă fișiere din `test/placi/placa-21/`,
 * pe care le taie owner-ul; fișa le poartă amprentele. Cotele lor, prezise de oracolul simulării, le probează `placa21.test.ts`.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import './limbi.ts';
import { DEGROSARE, documentModel, FINISARE, fisierePlaca21 } from '../placi/placa-21/genereaza.ts';
import { exportOcolire, LUNGIME } from '../placi/placa-21/ocolire.ts';
import { VERSIUNE_SCHEMA } from '../../src/model/document.ts';

const dosar = new URL('../placi/placa-21/', import.meta.url);
const aur = (nume: string): Buffer => readFileSync(new URL(nume, dosar));
const sha = (b: Uint8Array): string => createHash('sha256').update(b).digest('hex');
const FISA = readFileSync(new URL('../../docs/etape/placa-21.md', import.meta.url), 'utf8');
export const PROGRAME_21 = [1, 2, 3].flatMap((k) => [`placa-21-felia-${k}-1-T1.nc`, `placa-21-felia-${k}-2-T2.nc`, `placa-21-felia-${k}-3-T1.nc`]);
/** Partea a doua (felia 21.D↑d, ADR 0395): jgheabul tăiat cu frezele scoase scurt, ocolit. */
export const PROGRAME_21_OCOLIRE = ['placa-21-ocolire-1-T1.nc', 'placa-21-ocolire-2-T2.nc'];

test('exportul de acum e fișierele de aur, octet cu octet (pe fiecare felie: T1 degroșarea, T2 finisarea, T1 găurile și conturul); fișa le poartă amprentele', async () => {
  const f = await fisierePlaca21();
  assert.deepEqual(f.map((x) => x.nume), PROGRAME_21);
  for (const x of f) {
    const o = new TextEncoder().encode(x.text);
    assert.ok(Buffer.from(o).equals(aur(x.nume)), `${x.nume} diferă de ce exportă aplicația acum: rulează node test/placi/placa-21/genereaza.ts`);
    assert.ok(FISA.includes(sha(o)), `fișa n-are amprenta lui ${x.nume}`);
  }
});

test('documentul modelului: rolul „Model 3D” (degroșarea, apoi finisarea), cu valorile fișei, trece de ușă la versiunea curentă', async () => {
  const { doc } = await documentModel();
  assert.equal(doc.schema, VERSIUNE_SCHEMA);
  const [d, f] = doc.piese[0]!.operatii;
  assert.deepEqual(doc.piese[0]!.operatii.map((o) => o.tip), ['degrosare', 'finisare']);
  assert.deepEqual([d!.scula.numar, d!.scula.diametru, d!.scula.forma], [1, 6, undefined]);
  assert.deepEqual([f!.scula.numar, f!.scula.diametru, f!.scula.forma], [2, 6, { tip: 'bila' }]);
  assert.deepEqual([d!.pas, d!.pasLateral, d!.degrosare?.adaos, d!.degrosare?.unghi], [DEGROSARE.pas, DEGROSARE.pasLateral, DEGROSARE.adaos, DEGROSARE.unghi]);
  assert.deepEqual([f!.pas, f!.pasLateral, f!.finisare?.unghi], [FINISARE.pas, FINISARE.pasLateral, FINISARE.unghi]);
});

test('partea a doua: exportul ocolit de acum e fișierele de aur, octet cu octet (T1 degroșarea, T2 finisarea, ambele scoase 10 mm); fișa le poartă amprentele', async () => {
  const e = await exportOcolire();
  assert.deepEqual(e.fisiere.map((x) => x.nume), PROGRAME_21_OCOLIRE);
  for (const x of e.fisiere) {
    const o = new TextEncoder().encode(x.text);
    assert.ok(Buffer.from(o).equals(aur(x.nume)), `${x.nume} diferă de ce exportă aplicația acum: rulează node test/placi/placa-21/ocolire.ts`);
    assert.ok(FISA.includes(sha(o)), `fișa n-are amprenta lui ${x.nume}`);
  }
  assert.ok(FISA.includes(`**${LUNGIME} mm**`), 'fișa spune cât iese freza din mandrină');
});
