/**
 * Bara de meniuri a Clasicului (ADR 0254 §2, felia 28.2↑-3), pe hârtie: șapte meniuri, cu numele scheletului, fiecare rând e
 * o acțiune a registrului (sau rândul manualului), fiecare literă Alt e a unui singur meniu, iar un rând care poate lipsi
 * (modulul nemontat) are eticheta și motivul lui, în ambele limbi.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ACTIUNI_EDITARE, ACTIUNI_FISIERE } from '../../src/app/actiuniEditare.ts';
import { ACTIUNI_MODULE } from '../../src/app/actiuniModule.ts';
import { CONTINUT_MENIURI, idMeniuri, LIPSA, LITERE_MENIURI } from '../../src/app/meniuriClasic.ts';
import { MENIURI_CLASIC } from '../../src/ui/aranjamentClasic.ts';
import { ACTIUNI_DOCUMENT } from '../../src/ui/actiuniDocument.ts';
import { ACTIUNI_EXPORT } from '../../src/ui/actiuniExport.ts';
import { ACTIUNI_EXTENSII } from '../../src/ui/actiuniExtensii.ts';
import { ACTIUNI_IMPORT } from '../../src/ui/actiuniImport.ts';
import { ACTIUNI_VEDERE } from '../../src/ui/actiuniVedere.ts';
import { enEditare } from '../../src/i18n/editare.en.ts';
import { roEditare } from '../../src/i18n/editare.ro.ts';

const TOATE = new Set([...ACTIUNI_DOCUMENT, ...ACTIUNI_EXPORT, ...ACTIUNI_IMPORT, ...ACTIUNI_VEDERE, ...ACTIUNI_EXTENSII, ...ACTIUNI_EDITARE, ...ACTIUNI_FISIERE, ...ACTIUNI_MODULE].map((a) => a.id));

test('șapte meniuri, cu numele și ordinea scheletului; literele Alt, una pe meniu', () => {
  assert.deepEqual(Object.keys(CONTINUT_MENIURI), [...MENIURI_CLASIC]);
  assert.equal(LITERE_MENIURI.length, MENIURI_CLASIC.length);
  assert.equal(new Set(LITERE_MENIURI).size, LITERE_MENIURI.length);
});

test('fiecare rând e o acțiune a registrului; cele care pot lipsi au eticheta și motivul lor, în ambele limbi', () => {
  const ids = idMeniuri();
  assert.ok(ids.length > 60, String(ids.length));
  for (const id of ids) assert.ok(TOATE.has(id), `„${id}” nu e în registru`);
  for (const [id, l] of Object.entries(LIPSA)) {
    assert.ok(ids.includes(id), id);
    assert.ok(ACTIUNI_MODULE.some((a) => a.id === id), `${id} nu e al unui modul`);
    for (const d of [roEditare, enEditare] as unknown as Array<Record<string, unknown>>) {
      assert.ok(d[l.eticheta], l.eticheta);
      assert.ok(d[l.motiv] ?? l.motiv === 'motiv.nicio-selectie', l.motiv);
    }
  }
  // Fiecare rând al unui modul e în LIPSA (altfel, nemontat, ar dispărea din meniu).
  for (const a of ACTIUNI_MODULE) assert.ok(LIPSA[a.id], a.id);
  for (const k of ['clasic.bara', 'clasic.rand.manual', 'clasic.sub.vedere', 'clasic.sub.unelte', 'clasic.sub.aliniere', 'clasic.sub.copiere', 'clasic.sub.boolean']) {
    assert.ok((roEditare as unknown as Record<string, unknown>)[k] && (enEditare as unknown as Record<string, unknown>)[k], k);
  }
});
