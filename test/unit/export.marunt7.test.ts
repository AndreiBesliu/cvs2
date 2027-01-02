/**
 * Felia 28.9↑h-7 (recenziile lui 28.9↑h-6): refuzurile „Toate foile” cer mesajele exportului (nu depind de fereastră), iar ale
 * arhivei sunt în limba omului.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './limbi.ts';
import { schimbaLimba } from '../../src/i18n/t.ts';
import { enExport } from '../../src/i18n/export.en.ts';
import { roExport } from '../../src/i18n/export.ro.ts';
import { documentNou, type Document } from '../../src/model/document.ts';
import { doarFoaia } from '../../src/model/foi.ts';
import { calculeazaExport, textArhivaRefuzata } from '../../src/ui/actiuniExportCalcul.ts';
import { docDin, ID } from './ajutor-document.ts';

// Nimeni nu pune textele exportului: le cere calculul (aici, din rețeaua probei).
const cerute: string[] = [];
globalThis.fetch = ((u: string) => {
  cerute.push(u);
  return Promise.resolve(new Response(JSON.stringify({ ro: roExport, en: enExport }), { status: 200 }));
}) as typeof fetch;

test('fără fereastră, refuzul „Toate foile” își cere textele; ale arhivei sunt în limba omului', async () => {
  const d = docDin({ latime: 300, inaltime: 200, grosime: 18 }, { id: 'r', forma: { tip: 'dreptunghi', latime: 100, inaltime: 60, razaColt: 0 }, matrice: { ...ID, e: 20, f: 20 } });
  const goale: Document = { ...d, foi: [...d.foi.map((f) => ({ ...f, instante: [] })), { ...documentNou(d.foi[0]!.stoc).foi[0]!, id: 'f2' }] };
  const r = await calculeazaExport(doarFoaia(goale, goale.foi[0]!.id), { origine: 'stanga-jos', z0: 'sus', toateFoile: true }, undefined, goale);
  assert.equal(!r.ok && r.motiv, 'nicio foaie n-are ce tăia');
  assert.deepEqual(cerute, ['/mesaje/export.json']);
  assert.equal(await textArhivaRefuzata('fisiere'), 'arhiva ar avea peste 65 535 de fișiere');
  assert.equal(await textArhivaRefuzata('marime'), 'arhiva ar trece de 4 GB');
  schimbaLimba('en');
  try {
    assert.equal(await textArhivaRefuzata('fisiere'), 'the archive would have more than 65 535 files');
    assert.equal(await textArhivaRefuzata('marime'), 'the archive would exceed 4 GB');
  } finally {
    schimbaLimba('ro');
  }
});
