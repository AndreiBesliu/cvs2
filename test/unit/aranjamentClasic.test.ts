/**
 * Clasicul, feliile 28.2↑-0 și 28.2↑-4 (ADR 0254 §1, §2), pe hârtie: scheletul și bara de stare. Locurile lui (bara de
 * meniuri, bara de context, bara de stare) sunt cunoscute de carcasă, meniurile au numele în ambele limbi, vederea trece din
 * bara de jos în bara de stare; Aspectul nu-l oferă încă (28.2↑-21). Mărimea locurilor (scheletul nu se mișcă la încărcare) e proba din browser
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

test('locurile Clasicului: bara de meniuri, de context, filele foilor (28.2↑-15) și bara de stare; linia de comandă vine în 28.3↑', () => {
  assert.deepEqual([...LOCURI], ['meniuri', 'context', 'foi', 'stare', 'comanda']);
  assert.deepEqual(Object.keys(ARANJAMENT_CLASIC.locuri ?? {}), ['meniuri', 'context', 'foi', 'stare']);
  // Filele foilor n-au titluri: le pune bucata barei de meniuri, cu numele foilor documentului.
  assert.deepEqual(ARANJAMENT_CLASIC.locuri?.foi, []);
  assert.deepEqual(ARANJAMENT_CLASIC.locuri?.meniuri, MENIURI_CLASIC);
  // Insulele n-au niciun loc: carcasa nu randează nimic în plus pentru ele.
  assert.equal(ARANJAMENT_MODERN.locuri, undefined);
});

test('meniurile Clasicului, în ordinea din ADR 0254, cu numele în română și în engleză', () => {
  assert.deepEqual(MENIURI_CLASIC.map((k) => ro[k]), ['Fișier', 'Editare', 'Vectori', 'Trasee', 'Mașina', 'Extensii', 'Ajutor']);
  assert.deepEqual(MENIURI_CLASIC.map((k) => en[k]), ['File', 'Edit', 'Vectors', 'Toolpaths', 'Machine', 'Extensions', 'Help']);
});

const intrariZona = (gs: Aranjament['zone']['jos']): string[] => gs.flatMap((g) => g.intrari.map((x) => ('actiune' in x ? x.actiune : 'control' in x ? `control:${x.control}` : `cip:${x.cip}`)));

test('28.2↑-4: vederea trece din bara de jos în bara de stare, nimic pierdut, nimic dublat; restul zonelor, ale Insulelor', () => {
  const jos = intrariZona(ARANJAMENT_CLASIC.zone.jos);
  const stare = intrariZona(ARANJAMENT_CLASIC.stare ?? []);
  // Lipire, Grilă, Ghidaje și pasul grilei (controlul `ajutoare`), apoi traseul cu timpul, cursorul, zoomul, butoanele vederii.
  assert.deepEqual(stare, ['control:ajutoare', 'cip:traseu', 'cip:cursor', 'cip:zoom', 'vedere.toate-foile', 'vedere.traseu']);
  assert.deepEqual([...jos, ...stare].filter((x) => x !== 'control:ajutoare').sort(), intrariZona(ARANJAMENT_MODERN.zone.jos).sort());
  assert.ok(jos.every((x) => !stare.includes(x)));
  const { jos: _j1, ...zone } = ARANJAMENT_CLASIC.zone;
  const { jos: _j2, ...zoneModern } = ARANJAMENT_MODERN.zone;
  assert.deepEqual(zone, zoneModern);
  assert.equal(ARANJAMENT_MODERN.stare, undefined);
});

test('Aspectul oferă Clasicul, cu meniurile și bara de stare („Oferă-l acum”, 20.12; 28.2↑-23)', () => {
  assert.ok(ARANJAMENTE_DISPONIBILE.includes('clasic'));
  assert.deepEqual(ARANJAMENTE_OFERITE, ['modern', 'clasic', 'atelier']);
});

test('verificarea judecă bara de stare ca o zonă: o acțiune necunoscută, una dublată și una pusă și în bara de jos', () => {
  const rau = {
    ...ARANJAMENT_CLASIC,
    stare: [{ id: 'a', intrari: [{ actiune: 'nu.exista' }, { cip: 'zoom' }, { cip: 'zoom' }] }, { id: 'b', intrari: [{ actiune: 'vedere.traseu' }] }],
    zone: { ...ARANJAMENT_CLASIC.zone, jos: [...ARANJAMENT_CLASIC.zone.jos, { id: 'v', intrari: [{ actiune: 'vedere.traseu' }] }] },
  } as Aranjament;
  const probleme = verificaAranjament(rau, REGISTRU);
  assert.ok(probleme.some((p) => p.includes('zona stare: acțiunea „nu.exista” nu e în registru')), probleme.join('; '));
  assert.ok(probleme.some((p) => p.includes('zona stare: cip:zoom apare de două ori')), probleme.join('; '));
  assert.ok(probleme.some((p) => p.includes('bara de stare: acțiunea „vedere.traseu” e și în zona jos')), probleme.join('; '));
});

test('verificarea refuză un loc necunoscut și un titlu pus de două ori', () => {
  const rau = { ...ARANJAMENT_CLASIC, locuri: { meniuri: ['clasic.meniu.fisier', 'clasic.meniu.fisier'], laterala: [] } } as unknown as Aranjament;
  const probleme = verificaAranjament(rau, REGISTRU);
  assert.ok(probleme.some((p) => p.includes('„laterala” nu există')), probleme.join('; '));
  assert.ok(probleme.some((p) => p.includes('„meniuri”: un titlu apare de două ori')), probleme.join('; '));
});
