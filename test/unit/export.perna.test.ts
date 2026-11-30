/**
 * Perna pe rândul teșirii din fereastra exportului (ADR 0306 §4, felia 16.B↑e-6): câmpurile rândului din perna documentului
 * (`campuriPerna`) și perna citită înapoi (`pernaDinRand`): fără pernă, ridicată cu marginea benzii (cerută, cel puțin
 * diametrul frezei), adâncită fără margine; greșeala marginii pe câmp (`campuriPernaGresite`); Exportă scrie perna prin
 * îmbinare (fără schimbare, aceeași operație, octet cu octet; o cheie necunoscută și marginea unei perne adâncite rămân),
 * „fără pernă” o scoate, iar o pernă nouă se adaugă.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { campuriPerna, campuriPernaGresite, pernaDinRand, type Rand, type ValoriOperatie } from '../../src/ui/exportRand.ts';
import { operatieDinDialog } from '../../src/app/valoriOperatii.ts';
import { incarca } from '../../src/model/incarcare.ts';
import { programDinDocument, REGIM_IMPLICIT } from '../../src/cam/job.ts';
import { VERSIUNE_SCHEMA, type Operatie } from '../../src/model/document.ts';

type Liber = Record<string, unknown>;
type P = Pick<Rand, 'perna' | 'inaltimePerna' | 'marginePerna' | 'diametruScula'>;
const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const BILA = { numar: 3, nume: 'bila 6', diametru: 6, forma: { tip: 'bila' } };
const tes = (extra: Liber = {}): Liber => ({
  id: 'o', tip: 'tesire', noduri: ['a'], scula: BILA, latura: 'interior', sens: 'urcare', adancime: 3, pas: 1.5, urechi: null, rampa: null,
  intrari: null, colturi: null, pasLateral: 0.5, tesire: { sectiune: { fel: 'rotund', raza: 3, spre: 'convex' } }, ...extra,
});
function incarcaOk(op: Liber) {
  const r = incarca({
    schema: VERSIUNE_SCHEMA, rev: 0,
    piese: [{
      id: 'p', operatii: [op],
      radacina: { tip: 'grup', id: 'g', matrice: { ...I }, copii: [
        { tip: 'element', id: 'a', forma: { tip: 'dreptunghi', latime: 30, inaltime: 20, razaColt: 0 }, matrice: { ...I, e: 40, f: 30 } },
      ] },
    }],
    foi: [{ id: 'f1', stoc: { latime: 120, inaltime: 90, grosime: 18 }, instante: [{ id: 'i', piesa: 'p', x: 0, y: 0, rotire: 0 }] }],
  });
  if (!r.ok) assert.fail(r.motiv);
  return r.doc;
}
const op = (extra: Liber = {}): Operatie => incarcaOk(tes(extra)).piese[0]!.operatii[0]!;
const SCULA = { numar: 3, diametru: 6, forma: { tip: 'bila' as const } };
const valori = (o: Operatie, peste: Partial<ValoriOperatie> = {}): ValoriOperatie => ({
  scula: SCULA, latura: o.latura, sens: o.sens, adancime: o.adancime, pas: o.pas, urechi: null, rampa: null, intrari: null, colturi: null,
  tip: 'tesire', pasLateral: o.pasLateral!, tesire: { sectiune: o.tesire!.sectiune }, fundPlat: null,
  ...(o.perna ? { perna: { sens: o.perna.sens, inaltime: o.perna.inaltime, ...(o.perna.sens === 'ridicat' && o.perna.margine !== undefined ? { margine: o.perna.margine } : {}) } } : { perna: null }),
  ...peste,
});

test('câmpurile rândului din pernă: fără pernă, marginea implicită 2·D în sus la mm; ridicată și adâncită, ca în document', () => {
  assert.deepEqual(campuriPerna(undefined, 6, String), { perna: 'fara', inaltimePerna: 'latime', marginePerna: '12' });
  assert.deepEqual(campuriPerna(undefined, 3.175, String), { perna: 'fara', inaltimePerna: 'latime', marginePerna: '7' });
  assert.deepEqual(campuriPerna({ sens: 'ridicat', inaltime: 'distanta', margine: 8.5 }, 6, String), { perna: 'ridicat', inaltimePerna: 'distanta', marginePerna: '8.5' });
  assert.deepEqual(campuriPerna({ sens: 'adancit', inaltime: 'latime' }, 6, String), { perna: 'adancit', inaltimePerna: 'latime', marginePerna: '12' });
});

test('perna citită din rând: fără pernă null; ridicată cu marginea; adâncită fără margine; greșelile marginii pe câmp', () => {
  const r = (p: Partial<P>): P => ({ perna: 'ridicat', inaltimePerna: 'latime', marginePerna: '12', diametruScula: '6', ...p });
  assert.equal(pernaDinRand(r({ perna: 'fara' })), null);
  assert.deepEqual(pernaDinRand(r({})), { sens: 'ridicat', inaltime: 'latime', margine: 12 });
  assert.deepEqual(pernaDinRand(r({ inaltimePerna: 'distanta', marginePerna: '6,5' })), { sens: 'ridicat', inaltime: 'distanta', margine: 6.5 });
  assert.deepEqual(pernaDinRand(r({ perna: 'adancit', marginePerna: 'x' })), { sens: 'adancit', inaltime: 'latime' }, 'la adâncită, marginea nu se citește');
  assert.deepEqual(campuriPernaGresite(r({})), []);
  assert.deepEqual(campuriPernaGresite(r({ marginePerna: '6' })), [], 'cât diametrul e voie');
  for (const m of ['x', '', '0', '-2', '5,9']) {
    assert.equal(pernaDinRand(r({ marginePerna: m })), undefined, m);
    assert.deepEqual(campuriPernaGresite(r({ marginePerna: m })), ['margine-perna'], m);
  }
  // Cu un diametru de necitit, marginea se judecă doar cât e număr pozitiv (diametrul își are greșeala lui).
  assert.deepEqual(campuriPernaGresite(r({ diametruScula: 'x', marginePerna: '3' })), []);
  assert.deepEqual(campuriPernaGresite(r({ perna: 'adancit', marginePerna: 'x' })), []);
  assert.deepEqual(campuriPernaGresite(r({ perna: 'fara', marginePerna: 'x' })), []);
});

test('Exportă fără schimbare: perna rămâne, octet cu octet (ridicată, adâncită cu marginea ei, cu o cheie necunoscută)', () => {
  for (const perna of [{ sens: 'ridicat', inaltime: 'latime', margine: 8 }, { sens: 'adancit', inaltime: 'distanta', margine: 9 },
    { sens: 'adancit', inaltime: 'latime' }, { sens: 'ridicat', inaltime: 'distanta', margine: 10, viitor: 1 }]) {
    const o = op({ perna });
    assert.equal(JSON.stringify(operatieDinDialog(o, valori(o), SCULA)), JSON.stringify(o), JSON.stringify(perna));
  }
  const fara = op();
  assert.equal(JSON.stringify(operatieDinDialog(fara, valori(fara), SCULA)), JSON.stringify(fara), 'fără pernă, fără cheia `perna`');
});

test('perna schimbată pe rând se scrie prin îmbinare; „fără pernă” o scoate; o pernă nouă se adaugă; programul trece', () => {
  const o = op({ perna: { sens: 'ridicat', inaltime: 'latime', margine: 8, viitor: 1 } });
  const a = operatieDinDialog(o, valori(o, { perna: { sens: 'adancit', inaltime: 'distanta' } }), SCULA);
  assert.deepEqual(a.perna, { sens: 'adancit', inaltime: 'distanta', margine: 8, viitor: 1 }, 'marginea și cheia necunoscută rămân');
  const m = operatieDinDialog(o, valori(o, { perna: { sens: 'ridicat', inaltime: 'latime', margine: 11 } }), SCULA);
  assert.deepEqual(m.perna, { sens: 'ridicat', inaltime: 'latime', margine: 11, viitor: 1 });
  const f = operatieDinDialog(o, valori(o, { perna: null }), SCULA);
  assert.equal(f.perna, undefined, '„fără pernă” o scoate');
  assert.ok(!Object.hasOwn(f, 'perna'));
  const fara = op();
  const n = operatieDinDialog(fara, valori(fara, { perna: { sens: 'ridicat', inaltime: 'latime', margine: 12 } }), SCULA);
  assert.deepEqual(n.perna, { sens: 'ridicat', inaltime: 'latime', margine: 12 });
  const d = incarcaOk(tes());
  for (const x of [a, m, n]) assert.ok(programDinDocument({ ...d, piese: [{ ...d.piese[0]!, operatii: [x] }] }, REGIM_IMPLICIT).ok);
});
