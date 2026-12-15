/**
 * Coliziunea cu mandrina la export (ADR 0392 §2, §3, felia 21.A↑c-1), în workerul CAM: pe programul foii, cu frezele cu lungimea
 * liberă (din document) și mașina din Setări (cererea). O atingere oprește exportul cu lista atingerilor; pe 2D, aceeași listă
 * trimisă înapoi („Exportă oricum”) lasă exportul să treacă, cu programul neschimbat, octet cu octet. Fără lungime liberă sau
 * fără mașină, exportul de azi. Pe relief și pe model (finisarea, degroșarea), refuzul nu se poate confirma.
 *
 * Cazul: un buzunar 20 × 20, adânc de 30, în pași de 6, într-o placă de 40, cu freza plată Ø6 ieșită 25 mm din mandrina
 * cilindru Ø32 × 20 (motorul Ø80, marja 1). Lemnul din jurul buzunarului rămâne la fața plăcii: mandrina îl atinge sub −24
 * (filtrul: −(25 − 1)), iar la fund lipsesc 30 − 25 + 1 = 6 mm (ca în oracol, `coliziune.oracol.test.ts`).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculeazaExportul } from '../../src/jobs/calculCam.ts';
import type { ParametriExport } from '../../src/jobs/protocolCam.ts';
import type { Document, Scula } from '../../src/model/document.ts';
import { MANDRINA_IMPLICITA, masinaColiziune } from '../../src/model/mandrina.ts';
import { incarca } from '../../src/model/incarcare.ts';
import { stratDinGrila } from '../../src/relief/strat.ts';
import { docDin, ID } from './ajutor-document.ts';
import { textProgram } from '../../src/post/octeti.ts';

const MASINA = masinaColiziune(MANDRINA_IMPLICITA);
const P: ParametriExport = { origine: 'stanga-jos', z0: 'sus' };

function buzunar(scula: Scula, adancime = 30): Document {
  const d = docDin({ latime: 60, inaltime: 60, grosime: 40 }, { id: 'b', forma: { tip: 'dreptunghi', latime: 20, inaltime: 20, razaColt: 0 }, matrice: { ...ID, e: 20, f: 20 } });
  const p = d.piese[0]!;
  const o = { ...p.operatii[0]!, tip: 'buzunar' as const, latura: 'interior' as const, pasLateral: 2.4, adancime, pas: 6, scula };
  return { ...d, piese: [{ ...p, operatii: [o] }] };
}

const PLATA6: Scula = { numar: 1, nume: 'Plată Ø6', diametru: 6 };

test('fără lungime liberă: exportul de azi, nicio judecată', async () => {
  const r = await calculeazaExportul(buzunar(PLATA6), { ...P, masina: MASINA });
  assert.equal(r.ok, true, r.ok ? '' : r.motiv);
});

test('cu lungimea liberă 25, buzunarul de 30 atinge mandrina: refuz cu lista, confirmabil (2D)', async () => {
  const r = await calculeazaExportul(buzunar({ ...PLATA6, lungimeLibera: 25 }), { ...P, masina: MASINA });
  assert.equal(r.ok, false);
  assert.ok(!r.ok && 'coliziuni' in r, 'refuzul poartă atingerile');
  if (r.ok || !('coliziuni' in r)) return;
  assert.equal(r.confirmabil, true);
  assert.deepEqual(r.coliziuni.map((c) => [c.parte, c.numar, c.operatie, c.treiD]), [['mandrina', 1, 'b/b', false]]);
  const m = r.coliziuni[0]!;
  assert.ok(Math.abs(m.maxima.lipsa - 6) < 0.6, `lipsa la fund ${m.maxima.lipsa}`);
  assert.ok(m.prima.z < -24 && m.prima.z > -30.001, `prima atingere la Z ${m.prima.z}`);
  // Motorul (de la 45) n-atinge: 30 < 45 − 1.
  assert.ok(!r.coliziuni.some((c) => c.parte === 'motorul'));
});

test('„Exportă oricum”: aceeași listă trimisă înapoi trece, cu programul de fără judecată, octet cu octet', async () => {
  const doc = buzunar({ ...PLATA6, lungimeLibera: 25 });
  const r = await calculeazaExportul(doc, { ...P, masina: MASINA });
  assert.ok(!r.ok && 'coliziuni' in r);
  if (r.ok || !('coliziuni' in r)) return;
  const da = await calculeazaExportul(doc, { ...P, masina: MASINA, confirmareColiziuni: r.coliziuni });
  assert.equal(da.ok, true, da.ok ? '' : da.motiv);
  const fara = await calculeazaExportul(doc, P);
  assert.ok(da.ok && fara.ok);
  if (!da.ok || !fara.ok) return;
  assert.equal(textProgram(da.program), textProgram(fara.program));
  // O listă alta (altă lipsă) nu trece: confirmarea e a atingerilor văzute.
  const alta = r.coliziuni.map((c) => ({ ...c, maxima: { ...c.maxima, lipsa: c.maxima.lipsa + 1 } }));
  const nu = await calculeazaExportul(doc, { ...P, masina: MASINA, confirmareColiziuni: alta });
  assert.equal(nu.ok, false);
});

test('fără mașină în cerere (un apel vechi), nicio judecată; cu buzunarul de 20, nimic n-atinge', async () => {
  assert.equal((await calculeazaExportul(buzunar({ ...PLATA6, lungimeLibera: 25 }), P)).ok, true);
  const r = await calculeazaExportul(buzunar({ ...PLATA6, lungimeLibera: 25 }, 20), { ...P, masina: MASINA });
  assert.equal(r.ok, true, r.ok ? '' : r.motiv);
});

/** O calotă de rază 6 pe o grilă 40 × 40 de 0,5 mm, cu baza la 0 (ca în `finisare.program.test.ts`). */
function calota(): Float64Array {
  const v = new Float64Array(40 * 40);
  for (let j = 0; j < 40; j++) {
    for (let i = 0; i < 40; i++) {
      const d2 = ((i + 0.5) * 0.5 - 10) ** 2 + ((j + 0.5) * 0.5 - 10) ** 2;
      v[j * 40 + i] = d2 < 36 ? Math.sqrt(36 - d2) : 0;
    }
  }
  return v;
}

test('pe relief (finisarea), atingerea oprește exportul fără „Exportă oricum”: aceeași listă trimisă înapoi nu trece', async () => {
  const s = await stratDinGrila(calota(), 40, 40);
  const resurse = { [s.amprenta]: { text: s.text, octeti: Object.fromEntries(s.octeti) } };
  const r0 = incarca({
    schema: 44, rev: 0,
    piese: [{
      id: 'p',
      radacina: { tip: 'element', id: 'r', matrice: ID, forma: { tip: 'relief', nx: 40, ny: 40, celula: 0.5, straturi: [{ id: 's1', mod: 'aduna', vizibil: true, dale: s.amprenta }] } },
      operatii: [{
        id: 'f', tip: 'finisare', noduri: ['r'], latura: 'pe-linie', sens: 'urcare', adancime: 10, pas: 2.5, pasLateral: 0.5, finisare: { unghi: 0 },
        scula: { numar: 2, nume: 'bilă Ø4', diametru: 4, forma: { tip: 'bila' }, lungimeLibera: 3 }, urechi: null, rampa: null, intrari: null, colturi: null,
      }],
    }],
    foi: [{ id: 'f1', stoc: { latime: 100, inaltime: 100, grosime: 18 }, instante: [{ id: 'i', piesa: 'p', x: 40, y: 40, rotire: 0 }] }],
  });
  if (!r0.ok) assert.fail(r0.motiv);
  const r = await calculeazaExportul(r0.doc, { ...P, masina: MASINA }, resurse);
  assert.ok(!r.ok && 'coliziuni' in r, r.ok ? 'trecut' : r.motiv);
  if (r.ok || !('coliziuni' in r)) return;
  assert.equal(r.confirmabil, false);
  assert.ok(r.coliziuni.length > 0 && r.coliziuni.every((c) => c.treiD && c.operatie === 'p/f'));
  const iar = await calculeazaExportul(r0.doc, { ...P, masina: MASINA, confirmareColiziuni: r.coliziuni }, resurse);
  assert.ok(!iar.ok && 'coliziuni' in iar, 'pe relief, confirmarea nu trece');
  // Fără mașină, același relief trece (nicio judecată).
  assert.equal((await calculeazaExportul(r0.doc, P, resurse)).ok, true);
});
