/**
 * Restul rândurilor „buton sau panou azi” în registru (ADR 0254 §2, felia 28.2↑-7). Ale exportului și extensiilor le pune
 * modulul editării (mereu montat în Proiectare), ca registrul de la pornire să nu crească; ale modulelor aduse la cerere (Mașina, „Salvează ca rol…”, „Animează”) le pune modulul,
 * cât e montat. Proba pe liste: fiecare rând e acolo o dată, id-urile nu se bat cu ale altor registre, etichetele și motivele
 * există în ambele limbi și sunt rânduri de meniu, nu sfaturi.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ACTIUNI_EDITARE, ACTIUNI_FISIERE } from '../../src/app/actiuniEditare.ts';
import { ACTIUNI_MODULE } from '../../src/app/actiuniModule.ts';
import { ACTIUNI_DOCUMENT } from '../../src/ui/actiuniDocument.ts';
import { ACTIUNI_EXPORT } from '../../src/ui/actiuniExport.ts';
import { ACTIUNI_EXTENSII } from '../../src/ui/actiuniExtensii.ts';
import { ACTIUNI_IMPORT } from '../../src/ui/actiuniImport.ts';
import { ACTIUNI_VEDERE } from '../../src/ui/actiuniVedere.ts';
import { enEditare } from '../../src/i18n/editare.en.ts';
import { roEditare } from '../../src/i18n/editare.ro.ts';
import { en } from '../../src/i18n/mesaje.en.ts';
import { ro } from '../../src/i18n/mesaje.ro.ts';
import { enCarcasa } from '../../src/i18n/carcasa.en.ts';
import { roCarcasa } from '../../src/i18n/carcasa.ro.ts';
import { enMasina } from '../../src/i18n/masina.en.ts';
import { roMasina } from '../../src/i18n/masina.ro.ts';
import { enTraseu } from '../../src/i18n/traseu.en.ts';
import { roTraseu } from '../../src/i18n/traseu.ro.ts';

const CARCASA = ['export.vectori', 'export.ordine', 'extensii.din-fisier', 'extensii.easy3draw'];
const MODULE = ['masina.conecteaza-usb', 'masina.conecteaza-wifi', 'masina.porneste', 'masina.pauza', 'masina.opreste',
  'masina.deschide-program', 'taiere.salveaza-rol', 'trasee.animeaza'];
const MOTIVE = ['motiv.fara-export-masina', 'motiv.masina-neconectata', 'motiv.masina-conectata', 'motiv.masina-fara-program',
  'motiv.masina-ocupata', 'motiv.masina-fara-pauza', 'motiv.fara-animatie'];

const dict = {
  ro: { ...ro, ...roEditare, ...roCarcasa, ...roMasina, ...roTraseu } as unknown as Record<string, unknown>,
  en: { ...en, ...enEditare, ...enCarcasa, ...enMasina, ...enTraseu } as unknown as Record<string, unknown>,
};
const carcasa = [...ACTIUNI_DOCUMENT, ...ACTIUNI_VEDERE, ...ACTIUNI_IMPORT, ...ACTIUNI_EXPORT, ...ACTIUNI_EXTENSII];

test('cele 12 rânduri sunt acolo: 4 ale exportului și extensiilor, în modulul editării, 8 ale modulelor aduse la cerere', () => {
  assert.deepEqual(ACTIUNI_FISIERE.map((a) => a.id), CARCASA);
  assert.deepEqual(ACTIUNI_MODULE.map((a) => a.id), MODULE);
});

test('id-urile modulelor sunt unice și nu se bat cu ale carcasei sau ale editării', () => {
  const ids = [...ACTIUNI_MODULE, ...ACTIUNI_FISIERE].map((a) => a.id);
  assert.equal(new Set(ids).size, ids.length);
  const altele = new Set([...carcasa, ...ACTIUNI_EDITARE].map((a) => a.id));
  for (const id of ids) assert.ok(!altele.has(id), `${id} e și în alt registru`);
});

test('etichetele și motivele, în ambele limbi; etichetele, rânduri de meniu', () => {
  const etichete = [...ACTIUNI_FISIERE, ...ACTIUNI_MODULE].map((a) => a.eticheta);
  for (const limba of ['ro', 'en'] as const) {
    for (const k of etichete) {
      const text = dict[limba][k];
      assert.ok(typeof text === 'string', `${k} lipsește în ${limba}`);
      assert.ok(text.length <= 32, `${k} (${limba}) e prea lung pentru un rând de meniu: „${text}”`);
    }
    for (const m of MOTIVE) assert.ok(typeof dict[limba][m] === 'string', `${m} lipsește în ${limba}`);
  }
});
