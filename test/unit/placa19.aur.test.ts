/**
 * Programele plăcii Reliefului 2 comise (placa 19; `docs/etape/placa-19.md`, felia 19.1↑k, ADR 0325): exportul aplicației de
 * acum, pe documentul plăcii făcut pe drumul ei (straturile din formă, planul înclinat, dalele, rolul „Relief 3D”, ușa, calculul
 * exportului cu câte un fișier pe freză), e, octet cu octet, cele trei fișiere din `test/placi/placa-19/`, pe care le taie
 * owner-ul; fișa le poartă amprentele. Cotele și volumul lor, prezise de oracolul simulării, le probează `placa19.test.ts`.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import './limbi.ts';
import { documentPlaca19, fisierePlaca19, MARTOR_C, PLAN_ZERO } from '../placi/placa-19/genereaza.ts';
import { VERSIUNE_SCHEMA } from '../../src/model/document.ts';

const dosar = new URL('../placi/placa-19/', import.meta.url);
const aur = (nume: string): Buffer => readFileSync(new URL(nume, dosar));
const sha = (b: Uint8Array): string => createHash('sha256').update(b).digest('hex');
const FISA = readFileSync(new URL('../../docs/etape/placa-19.md', import.meta.url), 'utf8');
export const PROGRAME_19 = ['placa-19-1-T1.nc', 'placa-19-2-T2.nc', 'placa-19-3-T1.nc'] as const;

test('exportul de acum e fișierele de aur, octet cu octet (T1 degroșarea, T2 finisarea, T1 golirea și decupările); fișa le poartă amprentele', async () => {
  const f = await fisierePlaca19();
  assert.deepEqual(f.map((x) => x.nume), [...PROGRAME_19]);
  for (const x of f) {
    const o = new TextEncoder().encode(x.text);
    assert.ok(Buffer.from(o).equals(aur(x.nume)), `${x.nume} diferă de ce exportă aplicația acum: rulează node test/placi/placa-19/genereaza.ts`);
    assert.ok(FISA.includes(sha(o)), `fișa n-are amprenta lui ${x.nume}`);
  }
});

test('documentul plăcii: piesa B (relieful din trei straturi, degroșarea, finisarea, decuparea) și martorii A, C, la versiunea curentă', async () => {
  const { doc } = await documentPlaca19();
  assert.equal(doc.schema, VERSIUNE_SCHEMA);
  const [b, a, c] = doc.piese;
  const relief = b!.radacina.tip === 'grup' ? b!.radacina.copii[0] : undefined;
  assert.ok(relief?.tip === 'element' && relief.forma.tip === 'relief');
  assert.deepEqual(relief.forma.straturi.map((s) => s.nume), ['cupola', 'rotunjit', 'plan inclinat']);
  assert.deepEqual(b!.operatii.map((o) => o.tip), ['degrosare', 'finisare', 'profil']);
  const [d, f, p] = b!.operatii;
  assert.deepEqual([d!.scula.numar, d!.scula.diametru, d!.scula.forma], [1, 6, undefined]);
  assert.deepEqual([f!.scula.numar, f!.scula.diametru, f!.scula.forma], [2, 6, { tip: 'bila' }]);
  // Podeaua cât planul zero: cu marginea „trece”, la colțurile dreptunghiului freza ar coborî până la ea.
  assert.deepEqual([d!.adancime, d!.pas, d!.pasLateral, d!.degrosare], [PLAN_ZERO, 3, 2.5, { adaos: 0.5, unghi: 0, margine: 'trece', planZero: PLAN_ZERO }]);
  assert.deepEqual([f!.adancime, f!.pas, f!.pasLateral, f!.finisare], [PLAN_ZERO, 3, 1, { unghi: 0, margine: 'trece', planZero: PLAN_ZERO }]);
  assert.deepEqual([p!.latura, p!.adancime, p!.pas, p!.urechi], ['exterior', 18, 4.5, { numar: 4, latime: 6, grosime: 2 }]);
  assert.deepEqual(a!.operatii.map((o) => [o.tip, o.adancime]), [['buzunar', PLAN_ZERO], ['profil', 18]]);
  assert.deepEqual(c!.operatii.map((o) => [o.tip, o.adancime]), [['buzunar', MARTOR_C.adancime], ['profil', 18]]);
  assert.equal(doc.foi[0]!.material, 'MDF 18');
});
