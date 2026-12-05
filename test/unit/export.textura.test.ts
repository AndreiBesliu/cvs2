/**
 * Textura în fereastra exportului (ADR 0307, felia 17.A↑d), partea pură:
 *
 * - **rândul** (`operatieCuRand`): o textură are rând cu plata, V-ul, bila și toroidala (freza pe care rândul o poartă); cu un
 *   profil desenat sau o formă necunoscută, nu (lucrarea refuză profilul pe textură);
 * - **câmpurile scrise** (`texturaDinRand`, `campuriTexturaGresite`, `campuriTextura`): unghiul în [−360, 360], lungimile peste 0
 *   și cel mult 10 000, suprapunerea în [0, 10 000], adâncimea cea mai mică peste 0 și cel mult 1 000; un câmp de necitit e greșit,
 *   cu numele lui; dus și întors, aceleași valori;
 * - **ce scrie Exportă** (`operatieDinDialog`): fără nicio schimbare, aceeași operație, octet cu octet; valorile rândului se scriu
 *   în `textura` (o cheie necunoscută din document rămâne), cu distanța dintre rânduri a rândului; trecută pe alt fel, `textura`
 *   pleacă; un profil trecut pe textură primește textura rândului, fără nimic din profil; programul scris trece de lucrare.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { campuriTextura, campuriTexturaGresite, pasLateralTexturaBun, texturaDinRand, type Rand, type ValoriOperatie } from '../../src/ui/exportRand.ts';
import { operatieDinDialog } from '../../src/app/valoriOperatii.ts';
import { operatieCuRand, operatieCuRandRelief } from '../../src/model/formaFrezei.ts';
import { incarca } from '../../src/model/incarcare.ts';
import { programDinDocument } from '../../src/cam/job.ts';
import { VERSIUNE_SCHEMA, type Operatie } from '../../src/model/document.ts';

type Liber = Record<string, unknown>;
const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const BILA = { numar: 3, nume: 'bila 6', diametru: 6, forma: { tip: 'bila' } };
const TX = { unghi: 30, lungimeMin: 5, lungimeMax: 9, suprapunere: 1, adancimeMin: 0.3, samanta: 77, forma: 'v', margine: 'centru', viitor: 1 };
const tx = (extra: Liber = {}): Liber => ({
  id: 'o', tip: 'textura', noduri: ['a'], scula: BILA, latura: 'interior', sens: 'urcare', adancime: 0.8, pas: 1, urechi: null, rampa: null,
  intrari: null, colturi: null, pasLateral: 3.5, textura: TX, ...extra,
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
        { tip: 'element', id: 'a', forma: { tip: 'dreptunghi', latime: 60, inaltime: 30, razaColt: 0 }, matrice: { ...I, e: 15, f: 10 } },
      ] },
    }],
    foi: [{ id: 'f1', stoc: { latime: 100, inaltime: 60, grosime: 18 }, instante: [{ id: 'i', piesa: 'p', x: 0, y: 0, rotire: 0 }] }],
  });
  if (!r.ok) assert.fail(r.motiv);
  return r.doc;
}
/** Freza rândului, cum o dă fereastra pentru bila din document. */
const SCULA = { numar: 3, diametru: 6, forma: { tip: 'bila' as const } };
const valoriTx = (t: Liber) => ({
  unghi: t['unghi'] as number, lungimeMin: t['lungimeMin'] as number, lungimeMax: t['lungimeMax'] as number, suprapunere: t['suprapunere'] as number,
  adancimeMin: t['adancimeMin'] as number, samanta: t['samanta'] as number, forma: t['forma'] as 'arc' | 'v', margine: t['margine'] as 'inauntru' | 'centru',
});
/** Valorile rândului cum le dă fereastra pentru operația din document, fără nicio schimbare. */
const valori = (o: Operatie, peste: Partial<ValoriOperatie> = {}): ValoriOperatie => ({
  scula: SCULA,
  latura: o.latura, sens: o.sens, adancime: o.adancime, pas: o.pas, urechi: null, rampa: null, intrari: null, colturi: null,
  tip: 'textura', pasLateral: o.pasLateral ?? 0, ...(o.textura ? { textura: valoriTx(o.textura as unknown as Liber) } : {}),
  ...peste,
});
/** Câmpurile texturii ale unui rând, ca text, cum le scrie omul. */
const rand = (v: Partial<Record<string, string>> = {}): Pick<Rand, 'unghiTextura' | 'lungimeMinTextura' | 'lungimeMaxTextura' | 'suprapunereTextura'
  | 'adancimeMinTextura' | 'formaTextura' | 'margineTextura' | 'samantaTextura'> => ({
  unghiTextura: '30', lungimeMinTextura: '5', lungimeMaxTextura: '9', suprapunereTextura: '1', adancimeMinTextura: '0,3', formaTextura: 'v',
  margineTextura: 'centru', samantaTextura: 77, ...v,
});

test('rândul: o textură are rând cu plata, V-ul, bila și toroidala; nu cu profilul desenat sau o formă necunoscută', () => {
  for (const forma of [undefined, { tip: 'v', unghi: 90 }, { tip: 'bila' }, { tip: 'toroidala', raza: 1 }]) {
    const o = doc(tx({ scula: { numar: 3, nume: 'f', diametru: 6, ...(forma ? { forma } : {}) } })).op;
    assert.equal(operatieCuRand(o), true, JSON.stringify(forma));
    assert.equal(operatieCuRandRelief(o), false);
  }
  const profil = doc(tx({ scula: { numar: 3, nume: 'f', diametru: 6, forma: { tip: 'profil', puncte: [[0, 0], [3, 3]] } } })).op;
  assert.equal(operatieCuRand(profil), false, 'profilul desenat');
  const necunoscuta = { ...doc(tx()).op, scula: { numar: 3, nume: 'f', diametru: 6, forma: { tip: 'stea' } } } as unknown as Operatie;
  assert.equal(operatieCuRand(necunoscuta), false, 'o formă necunoscută');
});

test('câmpurile scrise: citite cu virgula, în marginile ușii; un câmp de necitit e greșit, cu numele lui; dus și întors', () => {
  assert.deepEqual(texturaDinRand(rand()), { unghi: 30, lungimeMin: 5, lungimeMax: 9, suprapunere: 1, adancimeMin: 0.3, samanta: 77, forma: 'v', margine: 'centru' });
  assert.deepEqual(campuriTexturaGresite(rand()), []);
  const gresite: Array<[Partial<Record<string, string>>, string]> = [
    [{ unghiTextura: 'x' }, 'unghi-textura'], [{ unghiTextura: '360,5' }, 'unghi-textura'], [{ unghiTextura: '-361' }, 'unghi-textura'],
    [{ lungimeMinTextura: '0' }, 'lungime-min-textura'], [{ lungimeMaxTextura: '10000,001' }, 'lungime-max-textura'],
    [{ suprapunereTextura: '-0,1' }, 'suprapunere-textura'], [{ adancimeMinTextura: '0' }, 'adancime-min-textura'],
    [{ adancimeMinTextura: '1000,5' }, 'adancime-min-textura'],
  ];
  for (const [v, camp] of gresite) {
    assert.equal(texturaDinRand(rand(v)), null, JSON.stringify(v));
    assert.deepEqual(campuriTexturaGresite(rand(v)), [camp], JSON.stringify(v));
  }
  // Marginile primite: −360 și 360, suprapunerea 0, lungimile 10 000.
  assert.ok(texturaDinRand(rand({ unghiTextura: '-360', suprapunereTextura: '0', lungimeMinTextura: '10000', lungimeMaxTextura: '10000' })));
  const t = { unghi: -12.5, lungimeMin: 6.35, lungimeMax: 12.7, suprapunere: 0, adancimeMin: 0.25, samanta: 9, forma: 'arc' as const, margine: 'inauntru' as const };
  assert.deepEqual(texturaDinRand({ ...campuriTextura(t, (x) => String(x).replace('.', ',')) } as Parameters<typeof texturaDinRand>[0]), t);
});

test('Exportă fără nicio schimbare: aceeași textură, octet cu octet (cheile în aceeași ordine)', () => {
  const { op } = doc(tx());
  assert.equal(JSON.stringify(operatieDinDialog(op, valori(op), SCULA)), JSON.stringify(op));
});

test('valorile rândului se scriu în `textura` (cheia necunoscută rămâne), cu distanța dintre rânduri a rândului; programul trece', () => {
  const { doc: d, op } = doc(tx());
  const scris = operatieDinDialog(op, valori(op, { pasLateral: 4, textura: { ...valoriTx(TX), unghi: 0, lungimeMin: 10, lungimeMax: 10, forma: 'arc', samanta: 5 } }), SCULA);
  assert.deepEqual(scris.textura, { ...TX, unghi: 0, lungimeMin: 10, lungimeMax: 10, forma: 'arc', samanta: 5 });
  assert.equal(scris.pasLateral, 4);
  assert.equal(scris.tip, 'textura');
  const p = programDinDocument({ ...d, piese: [{ ...d.piese[0]!, operatii: [scris] }] });
  assert.ok(p.ok, p.ok ? '' : p.motiv);
});

test('trecută pe alt fel, `textura` pleacă; un profil trecut pe textură primește textura rândului, fără nimic din profil', () => {
  const { doc: d, op } = doc(tx());
  for (const tip of ['buzunar', 'vcarve', 'tesire', 'profil'] as const) {
    const scris = operatieDinDialog(op, valori(op, { tip, ...(tip === 'profil' ? { latura: 'exterior' } : {}) }), SCULA);
    assert.equal(scris.textura, undefined, tip);
  }
  const profil = doc({
    id: 'o', tip: 'profil', noduri: ['a'], scula: BILA, latura: 'exterior', sens: 'urcare', adancime: 0.8, pas: 1,
    urechi: { numar: 2, latime: 5, grosime: 1 }, rampa: { lungime: 10 }, intrari: null, colturi: null, decalare: 0,
  }).op;
  const scris = operatieDinDialog(profil, valori(profil, { textura: valoriTx(TX), pasLateral: 3 }), SCULA);
  assert.equal(scris.tip, 'textura');
  assert.equal(scris.latura, 'interior');
  assert.equal(scris.urechi, null);
  assert.equal(scris.rampa, null);
  assert.equal((scris as Liber)['decalare'], undefined);
  assert.deepEqual(scris.textura, valoriTx(TX));
  assert.equal(scris.pasLateral, 3);
  const p = programDinDocument({ ...d, piese: [{ ...d.piese[0]!, operatii: [scris] }] });
  assert.ok(p.ok, p.ok ? '' : p.motiv);
});

test('distanța dintre rânduri: fereastra primește exact ce primește ușa (peste 0, cel mult 50; recenzia 47550282349)', () => {
  // Ușa: `pasLateral` în (0, PLAFON.diametruScula / 2].
  const usa = (x: number): boolean => incarca({
    schema: VERSIUNE_SCHEMA, rev: 0,
    piese: [{ id: 'p', operatii: [tx({ pasLateral: x })], radacina: { tip: 'grup', id: 'g', matrice: { ...I }, copii: [
      { tip: 'element', id: 'a', forma: { tip: 'dreptunghi', latime: 60, inaltime: 30, razaColt: 0 }, matrice: { ...I, e: 15, f: 10 } },
    ] } }],
    foi: [{ id: 'f1', stoc: { latime: 100, inaltime: 60, grosime: 18 }, instante: [{ id: 'i', piesa: 'p', x: 0, y: 0, rotire: 0 }] }],
  }).ok;
  for (const [s, x] of [['0,1', 0.1], ['3,5', 3.5], ['50', 50], ['50,001', 50.001], ['60', 60], ['10000', 10000], ['0', 0]] as const) {
    assert.equal(pasLateralTexturaBun(s), usa(x), `${s}: fereastra ${pasLateralTexturaBun(s)}, ușa ${usa(x)}`);
  }
  assert.equal(pasLateralTexturaBun('50'), true);
  assert.equal(pasLateralTexturaBun('60'), false);
  assert.equal(pasLateralTexturaBun('x'), false);
});

