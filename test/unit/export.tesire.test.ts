/**
 * Teșirea în fereastra exportului (ADR 0306 §3, felia 16.B↑d-4), partea pură:
 *
 * - **rândul** (`operatieCuRand`): o teșire are rând cu orice freză pe care rândul o poartă (plata, V-ul, bila, toroidala,
 *   profilul), cu fundul plat al unei freze drepte; fără freze de rest pe fund (lucrarea le refuză la teșire);
 * - **peretele scris** (`sectiuneDinRand`, `campuriPereteGresite`): V-ul cu unghiul în (0°, 180°), sfertul de cerc cu raza
 *   pozitivă, linia frântă doar cum era; un câmp de necitit e greșit, cu numele lui;
 * - **ce scrie Exportă** (`operatieDinDialog`): fără nicio schimbare, aceeași operație, octet cu octet (cheile în aceeași
 *   ordine); peretele schimbat se scrie în `tesire`, cu un câmp necunoscut din document păstrat; pasul lateral al rândului;
 *   fundul plat al rândului (bifa scoasă: câmpul pleacă); trecută pe alt fel, `tesire` pleacă; un V-carve trecut pe teșire primește
 *   peretele rândului; programul documentului scris trece de lucrare.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { campuriPerete, campuriPereteGresite, sectiuneDinRand, type Rand, type ValoriOperatie } from '../../src/ui/exportRand.ts';
import { operatieDinDialog } from '../../src/app/valoriOperatii.ts';
import { operatieCuRand } from '../../src/model/formaFrezei.ts';
import { incarca } from '../../src/model/incarcare.ts';
import { programDinDocument, REGIM_IMPLICIT } from '../../src/cam/job.ts';
import { VERSIUNE_SCHEMA, type Operatie } from '../../src/model/document.ts';

type Liber = Record<string, unknown>;
const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const BILA = { numar: 3, nume: 'bila 6', diametru: 6, forma: { tip: 'bila' } };
const FUND = { scula: { numar: 2, nume: 'freza plata', diametru: 6 }, pasLateral: 2.4 };
const tes = (extra: Liber = {}): Liber => ({
  id: 'o', tip: 'tesire', noduri: ['a'], scula: BILA, latura: 'interior', sens: 'urcare', adancime: 4, pas: 2, urechi: null, rampa: null,
  intrari: null, colturi: null, pasLateral: 0.5, tesire: { sectiune: { fel: 'rotund', raza: 3, spre: 'convex' } }, fundPlat: FUND, ...extra,
});
function doc(op: Liber): { readonly doc: ReturnType<typeof incarcaOk>; readonly op: Operatie } {
  const d = incarcaOk(op);
  return { doc: d, op: d.piese[0]!.operatii[0]! };
}
function incarcaOk(op: Liber) {
  const r = incarca({
    schema: VERSIUNE_SCHEMA, rev: 0,
    piese: [{
      id: 'p', operatii: [op],
      radacina: { tip: 'grup', id: 'g', matrice: { ...I }, copii: [
        { tip: 'element', id: 'a', forma: { tip: 'dreptunghi', latime: 30, inaltime: 20, razaColt: 0 }, matrice: { ...I, e: 15, f: 10 } },
      ] },
    }],
    foi: [{ id: 'f1', stoc: { latime: 60, inaltime: 40, grosime: 18 }, instante: [{ id: 'i', piesa: 'p', x: 0, y: 0, rotire: 0 }] }],
  });
  if (!r.ok) assert.fail(r.motiv);
  return r.doc;
}
/** Freza rândului, cum o dă fereastra pentru bila din document. */
const SCULA = { numar: 3, diametru: 6, forma: { tip: 'bila' as const } };
/** Valorile rândului cum le dă fereastra pentru operația din document, fără nicio schimbare. */
const valori = (o: Operatie, peste: Partial<ValoriOperatie> = {}): ValoriOperatie => ({
  scula: SCULA,
  latura: o.latura, sens: o.sens, adancime: o.adancime, pas: o.pas, urechi: null, rampa: null, intrari: null, colturi: null,
  tip: 'tesire', pasLateral: o.pasLateral!, tesire: { sectiune: o.tesire!.sectiune },
  fundPlat: o.fundPlat ? { numar: o.fundPlat.scula.numar, diametru: o.fundPlat.scula.diametru, pasLateral: o.fundPlat.pasLateral } : null,
  ...peste,
});

test('rândul: o teșire are rând cu plata, V-ul, bila, toroidala și profilul; cu fundul plat al unei freze drepte, fără rest', () => {
  const forme: Liber[] = [{}, { forma: { tip: 'v', unghi: 90 } }, { forma: { tip: 'bila' } }, { forma: { tip: 'toroidala', raza: 1 } },
    { forma: { tip: 'profil', puncte: [[0, 0], [3, 2]] } }];
  for (const f of forme) {
    const o = { ...(tes() as object), scula: { numar: 3, nume: 'x', diametru: 6, ...f } } as unknown as Operatie;
    assert.equal(operatieCuRand(o), true, JSON.stringify(f));
    const { fundPlat: _fund, ...faraFund } = o;
    void _fund;
    assert.equal(operatieCuRand(faraFund as Operatie), true);
  }
  // O formă pe care rândul n-o poartă (a unui client mai nou): fără rând, ca Exportă să n-o scrie plată.
  const necunoscuta = { ...(tes() as object), scula: { numar: 3, nume: 'x', diametru: 6, forma: { tip: 'conica', unghi: 30 } } } as unknown as Operatie;
  assert.equal(operatieCuRand(necunoscuta), false, 'o formă necunoscută nu are rând');
  const cuRest = { ...(tes() as object), fundPlat: { ...FUND, rest: [{ scula: { numar: 4, nume: 'm', diametru: 2 }, pasLateral: 0.8 }] } } as unknown as Operatie;
  assert.equal(operatieCuRand(cuRest), false, 'frezele de rest ale fundului nu se poartă pe rândul teșirii');
});

test('peretele scris: V-ul în (0°, 180°), sfertul de cerc cu raza pozitivă, linia frântă doar cum era; greșelile pe câmp', () => {
  type P = Pick<Rand, 'perete' | 'unghiPerete' | 'razaPerete' | 'puncteTesire'>;
  const r = (p: Partial<P>): P => ({ perete: 'v', unghiPerete: '90', razaPerete: '3', ...p });
  assert.deepEqual(sectiuneDinRand(r({})), { fel: 'v', unghi: 90 });
  assert.deepEqual(sectiuneDinRand(r({ perete: 'convex', razaPerete: '2,5' })), { fel: 'rotund', raza: 2.5, spre: 'convex' });
  assert.deepEqual(sectiuneDinRand(r({ perete: 'concav' })), { fel: 'rotund', raza: 3, spre: 'concav' });
  assert.deepEqual(sectiuneDinRand(r({ perete: 'puncte', puncteTesire: [[0, 0], [2, 1]] })), { fel: 'puncte', puncte: [[0, 0], [2, 1]] });
  assert.equal(sectiuneDinRand(r({ perete: 'puncte' })), null, 'linia frântă fără puncte nu se citește');
  for (const u of ['0', '180', '-5', 'x', '']) {
    assert.equal(sectiuneDinRand(r({ unghiPerete: u })), null, u);
    assert.deepEqual(campuriPereteGresite(r({ unghiPerete: u })), ['unghi-perete'], u);
  }
  for (const x of ['0', '-1', 'x']) {
    assert.equal(sectiuneDinRand(r({ perete: 'convex', razaPerete: x })), null, x);
    assert.deepEqual(campuriPereteGresite(r({ perete: 'convex', razaPerete: x })), ['raza-perete'], x);
  }
  // Linia frântă nu se scrie din fișă: fără puncte nu se citește, dar nu e un câmp greșit (nu e niciun câmp de reparat).
  assert.deepEqual(campuriPereteGresite(r({ perete: 'puncte' })), []);
  // Câmpul celuilalt fel nu se judecă: o rază greșită nu oprește un V.
  assert.deepEqual(campuriPereteGresite(r({ razaPerete: 'x' })), []);
  assert.deepEqual(campuriPereteGresite(r({ perete: 'convex', unghiPerete: 'x' })), []);
});

test('peretele din document pe rând (`campuriPerete`) și înapoi: V, rotunjit, scobit, linia frântă', () => {
  const secs = [{ fel: 'v', unghi: 60 }, { fel: 'rotund', raza: 2.5, spre: 'convex' }, { fel: 'rotund', raza: 4, spre: 'concav' },
    { fel: 'puncte', puncte: [[0, 0], [2, 1]] }] as const;
  assert.deepEqual(campuriPerete(secs[2], String), { perete: 'concav', razaPerete: '4' });
  for (const s of secs) {
    const r = { perete: 'v' as const, unghiPerete: '90', razaPerete: '3', ...campuriPerete(s, String) };
    assert.deepEqual(sectiuneDinRand(r), s, JSON.stringify(s));
  }
});

test('Exportă fără schimbare: aceeași operație, octet cu octet (și fără valori din dialog)', () => {
  const { op } = doc(tes());
  assert.equal(JSON.stringify(operatieDinDialog(op, undefined, SCULA)), JSON.stringify(op));
  assert.equal(JSON.stringify(operatieDinDialog(op, valori(op), SCULA)), JSON.stringify(op));
  const { fundPlat: _f, ...faraFundOp } = tes();
  void _f;
  const { op: faraFund } = doc(faraFundOp);
  assert.equal(JSON.stringify(operatieDinDialog(faraFund, valori(faraFund), SCULA)), JSON.stringify(faraFund));
});

test('peretele, pasul lateral și fundul plat ale rândului se scriu; un câmp necunoscut din `tesire` rămâne', () => {
  const { op } = doc(tes({ tesire: { sectiune: { fel: 'rotund', raza: 3, spre: 'convex' }, nota: 'a mea' } }));
  const v = operatieDinDialog(op, valori(op, { tesire: { sectiune: { fel: 'v', unghi: 60 } }, pasLateral: 0.3, fundPlat: null }), SCULA);
  assert.deepEqual(v.tesire, { sectiune: { fel: 'v', unghi: 60 }, nota: 'a mea' });
  assert.equal(v.pasLateral, 0.3);
  assert.equal(v.fundPlat, undefined, 'bifa scoasă: fundul pleacă');
  assert.equal(v.tip, 'tesire');
  assert.equal(v.latura, 'interior');
  const f = operatieDinDialog(op, valori(op, { fundPlat: { numar: 5, diametru: 8, pasLateral: 3 } }), SCULA);
  assert.deepEqual([f.fundPlat?.scula.numar, f.fundPlat?.scula.diametru, f.fundPlat?.pasLateral], [5, 8, 3]);
  assert.ok(programDinDocument({ ...incarcaOk(tes()), piese: [{ ...incarcaOk(tes()).piese[0]!, operatii: [f] }] }, REGIM_IMPLICIT).ok);
});

test('un profil trecut pe teșire își pierde câmpurile profilului (aici direcția pe linie): lucrarea le-ar refuza', () => {
  const { pasLateral: _p, tesire: _t, fundPlat: _f, ...baza } = tes();
  void _p; void _t; void _f;
  const { op: prof } = doc({ ...baza, tip: 'profil', latura: 'pe-linie', directie: 'invers', scula: { numar: 1, nume: 'freza plata', diametru: 6 } });
  assert.equal(prof.directie, 'invers');
  const t = operatieDinDialog(prof, valori({ ...prof, pasLateral: 0.6, tesire: { sectiune: { fel: 'v', unghi: 90 } } } as Operatie),
    { numar: 1, diametru: 6 });
  assert.equal(t.tip, 'tesire');
  assert.equal(t.directie, undefined, 'direcția pleacă');
  const d = incarcaOk(tes());
  assert.ok(programDinDocument({ ...d, piese: [{ ...d.piese[0]!, operatii: [t] }] }, REGIM_IMPLICIT).ok);
});

test('trecută pe alt fel, `tesire` pleacă; un V-carve trecut pe teșire primește peretele și pasul lateral ale rândului', () => {
  const { op } = doc(tes());
  const vc = operatieDinDialog(op, valori(op, { tip: 'vcarve' }), SCULA);
  assert.equal(vc.tip, 'vcarve');
  assert.equal(vc.tesire, undefined);
  assert.equal(vc.pasLateral, undefined);
  const buz = operatieDinDialog(op, valori(op, { tip: 'buzunar', pasLateral: 2.4 }), SCULA);
  assert.equal(buz.tesire, undefined);
  const { pasLateral: _p, tesire: _t, ...baza } = tes();
  void _p; void _t;
  const { op: v } = doc({ ...baza, tip: 'vcarve', scula: { numar: 4, nume: 'V60', diametru: 6, forma: { tip: 'v', unghi: 60 } } });
  const t = operatieDinDialog(v, valori({ ...v, pasLateral: 0.6, tesire: { sectiune: { fel: 'v', unghi: 60 } } } as Operatie), SCULA);
  assert.equal(t.tip, 'tesire');
  assert.deepEqual(t.tesire, { sectiune: { fel: 'v', unghi: 60 } });
  assert.equal(t.pasLateral, 0.6);
  const d = incarcaOk(tes());
  assert.ok(programDinDocument({ ...d, piese: [{ ...d.piese[0]!, operatii: [t] }] }, REGIM_IMPLICIT).ok);
});

test('perna (v39): Exportă fără schimbare o păstrează, octet cu octet; trecută pe alt fel, pleacă (lucrarea ar refuza-o)', () => {
  const perna = { sens: 'ridicat', inaltime: 'latime', margine: 8 };
  const { op } = doc(tes({ perna }));
  assert.equal(JSON.stringify(operatieDinDialog(op, valori(op), SCULA)), JSON.stringify(op));
  assert.deepEqual(operatieDinDialog(op, valori(op, { pasLateral: 0.3 }), SCULA).perna, perna);
  for (const tip of ['vcarve', 'buzunar', 'profil'] as const) {
    const o = operatieDinDialog(op, valori(op, { tip, pasLateral: 2.4 }), SCULA);
    assert.equal(o.perna, undefined, `pe ${tip}, perna pleacă`);
  }
});
