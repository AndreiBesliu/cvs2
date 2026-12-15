/**
 * Ocolirea în export (ADR 0395 §1–§4, felia 21.D↑c-1), în workerul CAM. Pe relief și pe model, refuzul coliziunii nu se poate
 * confirma; „Ocolește (lasă lemn)” trimite înapoi exact lista văzută (`ocolire`), iar workerul ridică operațiile pe relief și pe
 * model cât lipsește, judecă din nou programul ocolit pe aceeași fereastră și îl scrie, cu linia ocolirii în antet. O listă alta
 * nu ocolește nimic; pe 2D, ocolirea nu schimbă nimic (rămâne „Exportă oricum”). Cu 2D și 3D pe aceeași foaie, după ocolire
 * rămân doar atingerile 2D, care trec cu „Exportă oricum” pe lista lor nouă.
 *
 * Programul exportat e judecat și de oracolul independent al ocolirii (`test/oracles/ocolire.ts`), față de exportul fără judecată:
 * nimic nu atinge, nimic sub traseul de azi, nicio mușcătură peste pas pe lemnul lăsat, nicio rapidă prin el.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculeazaExportul } from '../../src/jobs/calculCam.ts';
import type { Coliziune, ParametriExport } from '../../src/jobs/protocolCam.ts';
import type { Document } from '../../src/model/document.ts';
import { MANDRINA_IMPLICITA, masinaColiziune } from '../../src/model/mandrina.ts';
import { incarca } from '../../src/model/incarcare.ts';
import type { ResurseRelief } from '../../src/relief/resurse.ts';
import { stratDinGrila } from '../../src/relief/strat.ts';
import { judecaOcolirea } from '../oracles/ocolire.ts';
import type { GrilaOracol } from '../oracles/simulare.ts';
import { ID } from './ajutor-document.ts';
import { textProgram } from '../../src/post/octeti.ts';

const MASINA = masinaColiziune(MANDRINA_IMPLICITA);
const P: ParametriExport = { origine: 'stanga-jos', z0: 'sus' };

/** O calotă de rază 6 pe o grilă 40 × 40 de 0,5 mm, cu baza la 0 (ca în `coliziune.export.test.ts`). */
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

/** Calota la (40, 40), finisată cu bila Ø4 scoasă 3 mm din mandrină; cu `buzunar`, și un buzunar 2D care atinge, la (70, 5). */
async function relief(buzunar = false): Promise<{ doc: Document; resurse: ResurseRelief }> {
  const s = await stratDinGrila(calota(), 40, 40);
  const resurse: ResurseRelief = { [s.amprenta]: { text: s.text, octeti: Object.fromEntries(s.octeti) } };
  const r0 = incarca({
    schema: 47, rev: 0,
    piese: [
      {
        id: 'p',
        radacina: { tip: 'element', id: 'r', matrice: ID, forma: { tip: 'relief', nx: 40, ny: 40, celula: 0.5, straturi: [{ id: 's1', mod: 'aduna', vizibil: true, dale: s.amprenta }] } },
        operatii: [{
          id: 'f', tip: 'finisare', noduri: ['r'], latura: 'pe-linie', sens: 'urcare', adancime: 10, pas: 2.5, pasLateral: 0.5, finisare: { unghi: 0 },
          scula: { numar: 2, nume: 'bilă Ø4', diametru: 4, forma: { tip: 'bila' }, lungimeLibera: 3 }, urechi: null, rampa: null, intrari: null, colturi: null,
        }],
      },
      ...(buzunar ? [{
        id: 'b',
        radacina: { tip: 'element', id: 'b', matrice: ID, forma: { tip: 'dreptunghi', latime: 20, inaltime: 20, razaColt: 0 } },
        operatii: [{
          id: 'b', tip: 'buzunar', noduri: ['b'], latura: 'interior', sens: 'urcare', adancime: 16, pas: 4, pasLateral: 2.4,
          scula: { numar: 1, nume: 'plată Ø6', diametru: 6, lungimeLibera: 12 }, urechi: null, rampa: null, intrari: null, colturi: null,
        }],
      }] : []),
    ],
    foi: [{
      id: 'f1', stoc: { latime: 100, inaltime: 100, grosime: 18 },
      instante: [{ id: 'i', piesa: 'p', x: 40, y: 40, rotire: 0 }, ...(buzunar ? [{ id: 'ib', piesa: 'b', x: 70, y: 5, rotire: 0 }] : [])],
    }],
  });
  if (!r0.ok) assert.fail(r0.motiv);
  return { doc: r0.doc, resurse };
}

/** Refuzul cu atingeri, sau eșecul probei. */
function refuz(r: Awaited<ReturnType<typeof calculeazaExportul>>): { coliziuni: readonly Coliziune[]; confirmabil: boolean; ocolita?: boolean } {
  assert.ok(!r.ok && 'coliziuni' in r, r.ok ? 'exportul a trecut' : r.motiv);
  if (r.ok || !('coliziuni' in r)) throw new Error('fără atingeri');
  return r;
}

test('„Ocolește (lasă lemn)” pe relief: lista văzută trimisă înapoi ridică finisarea; antetul spune locurile; oracolul, curat', async () => {
  const { doc, resurse } = await relief();
  const r = refuz(await calculeazaExportul(doc, { ...P, masina: MASINA }, resurse));
  assert.equal(r.confirmabil, false);
  const o = await calculeazaExportul(doc, { ...P, masina: MASINA, ocolire: r.coliziuni }, resurse);
  assert.ok(o.ok, o.ok ? '' : o.motiv);
  if (!o.ok) return;
  const locuri = o.ocolite ?? [];
  assert.ok(locuri.length > 0, 'locurile ocolite');
  assert.ok(locuri.every((l) => l.operatie === 'p/f' && l.numar === 2 && l.ridicare > 0 && l.parti.includes('mandrina')), JSON.stringify(locuri.slice(0, 2)));
  const max = Math.max(...locuri.map((l) => l.ridicare));
  const linie = textProgram(o.program).split('\n').find((l) => l.startsWith('(ocolire: '));
  const cate = locuri.length === 1 ? '1 loc' : locuri.length % 100 >= 1 && locuri.length % 100 <= 19 ? `${locuri.length} locuri` : `${locuri.length} de locuri`;
  assert.equal(linie, `(ocolire: ${cate}, cel mult ${max.toFixed(3)} mm)`);
  // Programul de azi (fără judecată) față de cel ocolit, pe oracolul independent: totul curat, ridicarea cea mai mare aceeași.
  const azi = await calculeazaExportul(doc, P, resurse);
  assert.ok(azi.ok, azi.ok ? '' : azi.motiv);
  if (!azi.ok) return;
  assert.ok(!textProgram(azi.program).includes('(ocolire'), 'fără ocolire, antetul de azi');
  const grila: GrilaOracol = { x0: 0, y0: 0, latime: 100, inaltime: 100, celula: 0.25 };
  const j = judecaOcolirea(grila, [{
    azi: textProgram(azi.program), ocolit: textProgram(o.program), ansamblu: { scula: { tip: 'bila', diametru: 4 }, lungime: 3 }, pas: 2.5,
  }], MASINA, { tolAtingere: 0.1 });
  assert.deepEqual(j.drum, [], 'drumul');
  assert.deepEqual(j.atingeri.map((a) => [a.parte, a.lipsa]), [], 'atingerile');
  assert.deepEqual(j.subTraseu.slice(0, 3), [], 'sub traseul de azi');
  assert.deepEqual(j.muscaturi.slice(0, 3), [], 'mușcăturile');
  assert.deepEqual(j.rapide.slice(0, 3), [], 'rapidele');
  assert.ok(Math.abs(Math.max(...j.ridicari.map((x) => x.max)) - max) < 0.01, `ridicarea văzută de oracol ${Math.max(...j.ridicari.map((x) => x.max))}, a locurilor ${max}`);
  // Simularea exportului e a programului ocolit (lemnul lăsat se vede în Rezultat și în harta adâncimilor).
  assert.ok(o.simulare.ok && azi.simulare.ok);
  if (o.simulare.ok && azi.simulare.ok) assert.notDeepEqual(o.simulare.mutari, azi.simulare.mutari);
});

test('o listă alta decât cea calculată nu ocolește nimic: refuzul, cu lista de acum', async () => {
  const { doc, resurse } = await relief();
  const r = refuz(await calculeazaExportul(doc, { ...P, masina: MASINA }, resurse));
  const alta = r.coliziuni.map((c) => ({ ...c, maxima: { ...c.maxima, lipsa: c.maxima.lipsa + 1 } }));
  const nu = refuz(await calculeazaExportul(doc, { ...P, masina: MASINA, ocolire: alta }, resurse));
  assert.deepEqual(nu.coliziuni, r.coliziuni);
  assert.ok(!nu.ocolita);
});

test('fără ocolire cerută, exportul pe relief rămâne cel de dinainte (refuz, fără „Exportă oricum”)', async () => {
  const { doc, resurse } = await relief();
  const r = refuz(await calculeazaExportul(doc, { ...P, masina: MASINA, confirmareColiziuni: (refuz(await calculeazaExportul(doc, { ...P, masina: MASINA }, resurse))).coliziuni }, resurse));
  assert.equal(r.confirmabil, false);
});

test('2D și 3D pe aceeași foaie: după ocolire rămân doar atingerile 2D, care trec cu „Exportă oricum” pe lista lor nouă', async () => {
  const { doc, resurse } = await relief(true);
  const r = refuz(await calculeazaExportul(doc, { ...P, masina: MASINA }, resurse));
  assert.ok(r.coliziuni.some((c) => c.treiD) && r.coliziuni.some((c) => !c.treiD), JSON.stringify(r.coliziuni.map((c) => [c.operatie, c.treiD])));
  assert.equal(r.confirmabil, false);
  // Ocolită, foaia mai are doar buzunarul: confirmabil, marcat `ocolita`.
  const dupa = refuz(await calculeazaExportul(doc, { ...P, masina: MASINA, ocolire: r.coliziuni }, resurse));
  assert.equal(dupa.ocolita, true);
  assert.equal(dupa.confirmabil, true);
  assert.ok(dupa.coliziuni.length > 0 && dupa.coliziuni.every((c) => !c.treiD && c.operatie === 'b/b'));
  // „Exportă oricum” pe lista nouă, cu ocolirea tot cerută: trece, cu locurile doar pe relief.
  const da = await calculeazaExportul(doc, { ...P, masina: MASINA, ocolire: r.coliziuni, confirmareColiziuni: dupa.coliziuni }, resurse);
  assert.ok(da.ok, da.ok ? '' : da.motiv);
  if (!da.ok) return;
  assert.ok((da.ocolite ?? []).length > 0 && (da.ocolite ?? []).every((l) => l.operatie === 'p/f'));
  // Lista veche (dinaintea ocolirii) ca „Exportă oricum” nu trece: confirmarea e a atingerilor rămase.
  const nu = await calculeazaExportul(doc, { ...P, masina: MASINA, ocolire: r.coliziuni, confirmareColiziuni: r.coliziuni }, resurse);
  assert.equal(nu.ok, false);
});
