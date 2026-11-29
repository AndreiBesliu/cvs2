/**
 * Teșirea în document (ADR 0306 §3, documentul v36; felia 16.B↑d-2): un document cu o operație `tesire` trece prin lucrare și
 * prin postul real; programul exportat, tăiat la fiecare `T… M6` și simulat pe sculă de oracol, nu taie sub ținta exactă
 * −min(D, S(d)) și ajunge la −D pe fund. Lucrarea refuză ce nu e al teșirii, cu motiv; fără teșire, programul de azi rămâne.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { programDinDocument } from '../../src/cam/job.ts';
import { incarca } from '../../src/model/incarcare.ts';
import { VERSIUNE_SCHEMA } from '../../src/model/document.ts';
import { calculeazaExport } from '../../src/ui/actiuniExportCalcul.ts';
import { judeca, type GrilaOracol, type SculaOracol } from '../oracles/simulare.ts';

type Op = Record<string, unknown>;
const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const BILA = { numar: 3, nume: 'bila 6', diametru: 6, forma: { tip: 'bila' } };
const DREAPTA = { numar: 2, nume: 'freza dreapta', diametru: 6 };
const tesire = (extra: Op = {}): Op => ({
  id: 't', tip: 'tesire', noduri: ['a'], scula: BILA, latura: 'interior', sens: 'urcare', adancime: 4, pas: 2, pasLateral: 0.5,
  urechi: null, rampa: null, intrari: null, colturi: null, tesire: { sectiune: { fel: 'v', unghi: 90 } },
  fundPlat: { scula: DREAPTA, pasLateral: 2.4 }, ...extra,
});
/** Dreptunghiul `a` de 24 × 16 la (10, 10), pe o foaie de 60 × 40 × 18. */
function doc(operatii: Op[]): unknown {
  return {
    schema: VERSIUNE_SCHEMA, rev: 0,
    piese: [{ id: 'p', radacina: { tip: 'grup', id: 'r', matrice: { ...I }, copii: [{ tip: 'element', id: 'a', matrice: { ...I, e: 10, f: 10 }, forma: { tip: 'dreptunghi', latime: 24, inaltime: 16, razaColt: 0 } }] }, operatii }],
    foi: [{ id: 'f1', stoc: { latime: 60, inaltime: 40, grosime: 18 }, instante: [{ id: 'i', piesa: 'p', x: 0, y: 0, rotire: 0 }] }],
  };
}
const deschis = (d: unknown) => {
  const r = incarca(d);
  if (!r.ok) assert.fail(r.motiv);
  return r.doc;
};
const motivJob = (d: unknown): string => { const r = programDinDocument(deschis(d)); return r.ok ? '' : r.motiv; };

test('teșirea exportată, pe oracol: întâi freza dreaptă (T2), apoi bila (T3); nimic sub ținta exactă, fundul la −D', async () => {
  const r = await calculeazaExport(deschis(doc([tesire()])), { origine: 'stanga-jos', z0: 'sus' });
  if (!r.ok) assert.fail(r.motiv);
  const text = r.program.text;
  assert.match(text, /T3 M6/, 'schimbarea pe bilă');
  const bucati = text.split(/^T\d+ M6$/m);
  assert.equal(bucati.length, 2, 'două freze: dreapta, apoi bila');
  const G: GrilaOracol = { x0: 9, y0: 9, latime: 26, inaltime: 18, celula: 0.1 };
  const scule: SculaOracol[] = [{ tip: 'plata', diametru: 6 }, { tip: 'bila', diametru: 6 }];
  let z: Float64Array | null = null, nx = 0, marja = 0;
  bucati.forEach((b, k) => {
    const o = judeca(b, G, scule[k]!);
    nx = o.nx; marja = Math.max(marja, o.marja);
    z = z === null ? Float64Array.from(o.z) : z.map((v, i) => Math.min(v, o.z[i]!));
  });
  const zz = z as unknown as Float64Array;
  let sub = 0, fundMin = Infinity, fundMax = -Infinity;
  for (let k = 0; k < zz.length; k++) {
    const x = G.x0 + ((k % nx) + 0.5) * G.celula, y = G.y0 + (Math.floor(k / nx) + 0.5) * G.celula;
    const d = Math.min(x - 10, 34 - x, y - 10, 26 - y);
    const t = d <= 0 ? 0 : -Math.min(4, d);
    sub = Math.max(sub, t - zz[k]!);
    if (d >= 6) { fundMin = Math.min(fundMin, zz[k]!); fundMax = Math.max(fundMax, zz[k]!); }
  }
  assert.ok(sub <= marja + 1e-3, `tăiat sub țintă: ${sub.toFixed(5)} mm`);
  assert.ok(fundMin >= -4 - marja - 1e-3 && fundMax <= -4 + marja + 1e-3, `fundul între ${fundMin} și ${fundMax}`);
});

test('lucrarea refuză ce nu e al teșirii, cu motiv', () => {
  assert.match(motivJob(doc([tesire({ latura: 'exterior' })])), /teșire sapă înăuntrul/);
  assert.match(motivJob(doc([tesire({ rampa: { lungime: 5 } })])), /teșire sapă înăuntrul/);
  assert.match(motivJob(doc([tesire({ strategie: { fel: 'paralel', unghi: 0 } })])), /altor operații, nu ale teșirii/);
  assert.match(motivJob(doc([tesire({ fundPlat: { scula: DREAPTA, pasLateral: 2.4, rest: [{ scula: { numar: 4, nume: 'mica', diametru: 2 }, pasLateral: 0.8 }] } })])), /fără freze de rest/);
  assert.match(motivJob(doc([tesire({ fundPlat: { scula: { ...DREAPTA, forma: { tip: 'bila' } }, pasLateral: 2.4 } })])), /bilă \(T2, fundPlat\) taie doar .*la teșire/);
  assert.match(motivJob(doc([{ ...tesire(), tip: 'profil', id: 'x' }])), /secțiunea teșirii e doar a unei teșiri/);
  assert.match(motivJob(doc([tesire({ urechi: { numar: 2, latime: 8, grosime: 2 } })])), /fără urechi/);
  const deschisa = { tip: 'cale', inchis: false, varfuri: [{ p: { x: 0, y: 0 }, s: { tip: 'L' } }, { p: { x: 20, y: 0 }, s: { tip: 'L' } }] };
  const cuCale = doc([tesire()]) as { piese: Array<{ radacina: { copii: Array<{ forma: unknown }> } }> };
  cuCale.piese[0]!.radacina.copii[0]!.forma = deschisa;
  const mCale = motivJob(cuCale);
  assert.ok(/contururi închise|deschis/.test(mCale), mCale);
  // Un con prea scurt (V90 Ø6: 3 mm) pentru 4 mm.
  assert.match(motivJob(doc([tesire({ scula: { numar: 5, nume: 'v', diametru: 6, forma: { tip: 'v', unghi: 90 } } })])), /con/);
});

test('fără fundul plat, aceeași teșire se taie doar cu bila (un singur T), cu avertismentul fundului', async () => {
  const r = await calculeazaExport(deschis(doc([tesire({ fundPlat: undefined })])), { origine: 'stanga-jos', z0: 'sus' });
  if (!r.ok) assert.fail(r.motiv);
  assert.doesNotMatch(r.program.text, /M6/);
  assert.ok(r.avertismente.some((a) => /fundul/.test(a)), r.avertismente.join(' | '));
});
