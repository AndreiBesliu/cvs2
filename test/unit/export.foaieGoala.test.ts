/**
 * Felia 28.9↑g-2 (constatarea M2 a auditului ferestrei exportului din 26.12): cu foaia activă goală (sau fără operații) și piese
 * pe alte foi, „Exportă”, programul și „Trimite la mașină” sunt active (fereastra pornește pe „Toate foile”); fără nimic pe
 * nicio foaie, motivul de până acum. Iar „Toate foile” de pe o foaie activă goală nu dă Mașinii programul altei foi.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './limbi.ts';
import { documentNou, type Document } from '../../src/model/document.ts';
import { doarFoaia } from '../../src/model/foi.ts';
import { creeazaRegistru, stare } from '../../src/ui/actiuni.ts';
import { ACTIUNI_EXPORT, type ContextExport } from '../../src/ui/actiuniExport.ts';
import { calculeazaExport } from '../../src/ui/actiuniExportCalcul.ts';
import { docDin, ID } from './ajutor-document.ts';

/** Foaia 1 cu un dreptunghi, foaia 2 cu un cerc, foaia 3 goală. */
function treiFoi(): Document {
  const d = docDin({ latime: 300, inaltime: 200, grosime: 18 },
    { id: 'r', forma: { tip: 'dreptunghi', latime: 100, inaltime: 60, razaColt: 0 }, matrice: { ...ID, e: 20, f: 20 } },
    { id: 'c', forma: { tip: 'cerc', raza: 20 }, matrice: { ...ID, e: 150, f: 100 } });
  const [r, c] = d.foi[0]!.instante;
  const nou = documentNou(d.foi[0]!.stoc).foi[0]!;
  return { ...d, foi: [{ ...nou, id: 'f1', instante: [r!] }, { ...nou, id: 'f2', instante: [c!] }, { ...nou, id: 'f3', instante: [] }] };
}

const ctx = (toate: Document, activa: string): ContextExport => ({
  document: () => doarFoaia(toate, activa),
  toate: () => toate,
  parametri: () => ({ origine: 'stanga-jos', z0: 'sus' }),
  rezultat: () => undefined,
});

test('foaia activă goală, cu piese pe alte foi: „Exportă”, programul și „Trimite la mașină” sunt active', () => {
  const r = creeazaRegistru(ACTIUNI_EXPORT, () => true);
  const d = treiFoi();
  for (const id of ['export.gcode', 'export.program', 'export.trimite']) assert.deepEqual(stare(r, id, ctx(d, 'f3')), { ok: true }, id);
});

test('foaia activă cu forme fără operații, alta cu o tăietură: programul e activ; fără nicio operație nicăieri, motivul de până acum', () => {
  const r = creeazaRegistru(ACTIUNI_EXPORT, () => true);
  const d = treiFoi();
  // Foaia 3 primește dreptunghiul fără operații (o piesă nouă), foaia 2 rămâne cu cercul tăiat.
  const fara = { ...d.piese.find((p) => p.id === 'r')!, id: 'r-fara', operatii: [] };
  const cu: Document = { ...d, piese: [...d.piese, fara], foi: d.foi.map((f) => (f.id === 'f3' ? { ...f, instante: [{ ...d.foi[0]!.instante[0]!, id: 'i3', piesa: 'r-fara' }] } : f)) };
  assert.deepEqual(stare(r, 'export.program', ctx(cu, 'f3')), { ok: true });
  // Nicio operație pe nicio foaie: „nicio operație”, ca înainte (foaia activă are forme).
  const nimic: Document = { ...cu, piese: cu.piese.map((p) => ({ ...p, operatii: [] })) };
  assert.deepEqual(stare(r, 'export.program', ctx(nimic, 'f3')), { ok: false, motiv: 'motiv.nicio-operatie' });
  assert.deepEqual(stare(r, 'export.trimite', ctx(nimic, 'f3')), { ok: false, motiv: 'motiv.nicio-operatie' });
});

test('nimic pe nicio foaie: toate trei, inactive cu motivul de până acum', () => {
  const r = creeazaRegistru(ACTIUNI_EXPORT, () => true);
  const d = treiFoi();
  const goale: Document = { ...d, foi: d.foi.map((f) => ({ ...f, instante: [] })) };
  for (const id of ['export.gcode', 'export.program', 'export.trimite']) {
    assert.deepEqual(stare(r, id, ctx(goale, 'f3')), { ok: false, motiv: 'motiv.nimic-de-exportat' }, id);
  }
});

test('„Toate foile” de pe o foaie activă goală: arhiva cu celelalte foi, dar Mașina nu primește nimic și nicio foaie nu e „activa”', async () => {
  const d = treiFoi();
  const r = await calculeazaExport(doarFoaia(d, 'f3'), { origine: 'stanga-jos', z0: 'sus', toateFoile: true }, undefined, d);
  assert.ok(r.ok, r.ok ? '' : r.motiv);
  if (!r.ok) return;
  assert.deepEqual(r.foi?.foi.map((f) => f.fisiere), [['cncvs2-stanga-jos-foaia-1.nc'], ['cncvs2-stanga-jos-foaia-2.nc']]);
  assert.deepEqual(r.foi?.goale, ['Foaia 3']);
  assert.equal(r.sender, false);
  assert.equal(r.masina, undefined);
  assert.ok(r.foi?.foi.every((f) => f.activa !== true));
  // Cu foaia activă (2) plină, ca înainte: Mașina primește programul ei.
  const plina = await calculeazaExport(doarFoaia(d, 'f2'), { origine: 'stanga-jos', z0: 'sus', toateFoile: true }, undefined, d);
  assert.ok(plina.ok && plina.sender === true);
  assert.deepEqual(plina.ok ? plina.masina?.map((x) => x.nume) : null, ['cncvs2-stanga-jos-foaia-2.nc']);
});
