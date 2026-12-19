/**
 * Clasicul, felia 28.2↑-0 (ADR 0254 §1), pe hârtie: scheletul. Locurile lui (bara de meniuri, bara de context, bara de
 * stare) sunt cunoscute de carcasă, meniurile au numele în ambele limbi, iar până la 28.2↑-4 zonele sunt ale Insulelor și
 * Aspectul nu-l oferă. Mărimea locurilor (scheletul nu se mișcă la încărcare) e proba din browser
 * (`test/e2e/clasic.schelet.spec.ts`).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ACTIUNI_DOCUMENT } from '../../src/ui/actiuniDocument.ts';
import { ACTIUNI_EXPORT } from '../../src/ui/actiuniExport.ts';
import { ACTIUNI_IMPORT } from '../../src/ui/actiuniImport.ts';
import { ACTIUNI_VEDERE } from '../../src/ui/actiuniVedere.ts';
import { ACTIUNI_EXTENSII } from '../../src/ui/actiuniExtensii.ts';
import { ARANJAMENT_MODERN, LOCURI, verificaAranjament, type Aranjament } from '../../src/ui/aranjament.ts';
import { ARANJAMENT_CLASIC, MENIURI_CLASIC } from '../../src/ui/aranjamentClasic.ts';
import { ARANJAMENTE_DISPONIBILE, ARANJAMENTE_OFERITE } from '../../src/ui/incarcaAranjament.ts';
import { en } from '../../src/i18n/mesaje.en.ts';
import { ro } from '../../src/i18n/mesaje.ro.ts';

const REGISTRU = new Set([...ACTIUNI_DOCUMENT, ...ACTIUNI_EXPORT, ...ACTIUNI_IMPORT, ...ACTIUNI_VEDERE, ...ACTIUNI_EXTENSII].map((a) => a.id));

test('Clasicul trece de verificare, cu locurile lui', () => {
  assert.equal(ARANJAMENT_CLASIC.id, 'clasic');
  assert.deepEqual(verificaAranjament(ARANJAMENT_CLASIC, REGISTRU), []);
});

test('locurile Clasicului: bara de meniuri, de context și de stare; linia de comandă vine în 28.3↑', () => {
  assert.deepEqual([...LOCURI], ['meniuri', 'context', 'stare', 'comanda']);
  assert.deepEqual(Object.keys(ARANJAMENT_CLASIC.locuri ?? {}), ['meniuri', 'context', 'stare']);
  assert.deepEqual(ARANJAMENT_CLASIC.locuri?.meniuri, MENIURI_CLASIC);
  // Insulele n-au niciun loc: carcasa nu randează nimic în plus pentru ele.
  assert.equal(ARANJAMENT_MODERN.locuri, undefined);
});

test('meniurile Clasicului, în ordinea din ADR 0254, cu numele în română și în engleză', () => {
  assert.deepEqual(MENIURI_CLASIC.map((k) => ro[k]), ['Fișier', 'Editare', 'Vectori', 'Trasee', 'Mașina', 'Extensii', 'Ajutor']);
  assert.deepEqual(MENIURI_CLASIC.map((k) => en[k]), ['File', 'Edit', 'Vectors', 'Toolpaths', 'Machine', 'Extensions', 'Help']);
});

test('până la 28.2↑-4, zonele sunt ale Insulelor: nimic pierdut, nimic în plus', () => {
  const fara = ({ id: _id, locuri: _l, ...rest }: Aranjament) => rest;
  assert.deepEqual(fara(ARANJAMENT_CLASIC), fara(ARANJAMENT_MODERN));
});

test('Clasicul e în build, dar Aspectul nu-l oferă încă (ADR 0254, întrebarea 5, a)', () => {
  assert.ok(ARANJAMENTE_DISPONIBILE.includes('clasic'));
  assert.ok(!ARANJAMENTE_OFERITE.includes('clasic'));
  assert.deepEqual(ARANJAMENTE_OFERITE, ['modern', 'atelier']);
});

test('verificarea refuză un loc necunoscut și un titlu pus de două ori', () => {
  const rau = { ...ARANJAMENT_CLASIC, locuri: { meniuri: ['clasic.meniu.fisier', 'clasic.meniu.fisier'], laterala: [] } } as unknown as Aranjament;
  const probleme = verificaAranjament(rau, REGISTRU);
  assert.ok(probleme.some((p) => p.includes('„laterala” nu există')), probleme.join('; '));
  assert.ok(probleme.some((p) => p.includes('„meniuri”: un titlu apare de două ori')), probleme.join('; '));
});
