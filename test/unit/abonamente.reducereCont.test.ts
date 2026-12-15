import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CATALOG_PORNIRE, type Catalog, type Reducere } from '../../shared/abonamente.ts';
import { cerereAbonamenteDin } from '../../shared/abonamenteCatalog.ts';
import { motivReducereCont, REDUCERE_ALTA, reducereDinCupon, reducereTinuta, reduceriPentruNivel } from '../../shared/reducereCont.ts';
import { contDin } from '../../src/admin/utilizatori/date.ts';
import { valoareReducere } from '../../src/admin/utilizatori/vedere.ts';

/**
 * Reducerea pusă pe abonamentul unui cont (ADR 0400 §G 22, Q10 a; felia 29.A↑f-6), partea pură: ce reduceri se pot pune
 * pe un nivel, ce ține contul după cuponul citit din Stripe, cererea callable-ului, rândul din fila Utilizatori.
 */

const ZI = 86_400_000;
const T = Date.UTC(2026, 11, 12, 11);

const r = (o: Partial<Reducere> & { readonly id: string }): Reducere => ({
  cod: 'ATELIER20', fel: 'procent', valoare: 20, durata: { fel: 'luni', luni: 3 }, niveluri: [], pana: null, maxFolosiri: null,
  activa: true, stripeCupon: `cupon_${o.id}`, stripeCod: `promo_${o.id}`, ...o,
});

const CATALOG: Catalog = {
  ...CATALOG_PORNIRE, versiune: 3,
  reduceri: [
    r({ id: 'toate' }), r({ id: 'hobby', niveluri: ['hobby'] }), r({ id: 'pro-atelier', niveluri: ['pro', 'atelier'] }),
    r({ id: 'oprita', activa: false }), r({ id: 'nedusa', stripeCupon: null }), r({ id: 'expirata', pana: T }),
    r({ id: 'pana-maine', pana: T + ZI }),
  ],
};

test('judecata: necunoscută, oprită, nedusă în Stripe, alt nivel, expirată (capătul exact e expirat); altfel se poate', () => {
  const dupa = (id: string, nivel = 'pro') => motivReducereCont(CATALOG.reduceri.find((x) => x.id === id), nivel, T);
  assert.equal(dupa('nimic'), 'necunoscuta');
  assert.equal(dupa('oprita'), 'oprita');
  assert.equal(dupa('nedusa'), 'fara-stripe');
  assert.equal(dupa('hobby'), 'alt-nivel');
  assert.equal(dupa('hobby', 'hobby'), null);
  assert.equal(dupa('expirata'), 'expirata');
  assert.equal(motivReducereCont(CATALOG.reduceri.find((x) => x.id === 'expirata'), 'pro', T - 1), null);
  assert.equal(dupa('pana-maine'), null);
  assert.equal(dupa('toate'), null);
});

test('reducerile de pus pe un nivel, în ordinea catalogului; fără catalog, niciuna', () => {
  assert.deepEqual(reduceriPentruNivel(CATALOG, 'pro', T).map((x) => x.id), ['toate', 'pro-atelier', 'pana-maine']);
  assert.deepEqual(reduceriPentruNivel(CATALOG, 'hobby', T).map((x) => x.id), ['toate', 'hobby', 'pana-maine']);
  assert.deepEqual(reduceriPentruNivel(null, 'pro', T), []);
});

test('cuponul de pe abonament: reducerea din catalog cu acel cupon, „?” pentru unul străin, nimic fără cupon', () => {
  assert.equal(reducereDinCupon(CATALOG, 'cupon_hobby'), 'hobby');
  assert.equal(reducereDinCupon(CATALOG, 'cupon_de_mana'), REDUCERE_ALTA);
  assert.equal(reducereDinCupon(null, 'cupon_hobby'), REDUCERE_ALTA, 'fără catalog, cuponul nu e al nostru');
  for (const fara of [null, undefined, '']) assert.equal(reducereDinCupon(CATALOG, fara), null);
});

test('ce ține contul se citește strict: un id de catalog sau „?”; altceva e nimic', () => {
  assert.equal(reducereTinuta('hobby'), 'hobby');
  assert.equal(reducereTinuta(REDUCERE_ALTA), REDUCERE_ALTA);
  for (const x of [null, undefined, '', 'HOBBY', 'a', 3, {}, 'x'.repeat(40)]) assert.equal(reducereTinuta(x), null);
});

test('cererea callable-ului: contul (uid Firebase) și reducerea (id de catalog sau null, nu lipsă)', () => {
  assert.deepEqual(cerereAbonamenteDin({ actiune: 'reducere-cont', cont: 'Om123', reducere: 'hobby' }), { actiune: 'reducere-cont', cont: 'Om123', reducere: 'hobby' });
  assert.deepEqual(cerereAbonamenteDin({ actiune: 'reducere-cont', cont: 'Om123', reducere: null }), { actiune: 'reducere-cont', cont: 'Om123', reducere: null });
  for (const rau of [
    { actiune: 'reducere-cont', cont: 'Om123' }, { actiune: 'reducere-cont', cont: 'o/m', reducere: null },
    { actiune: 'reducere-cont', cont: '', reducere: null }, { actiune: 'reducere-cont', reducere: 'hobby' },
    { actiune: 'reducere-cont', cont: 'Om123', reducere: 'HOBBY' }, { actiune: 'reducere-cont', cont: 'Om123', reducere: REDUCERE_ALTA },
    { actiune: 'reducere-cont', cont: 'x'.repeat(129), reducere: null },
  ]) assert.equal(cerereAbonamenteDin(rau), null, JSON.stringify(rau));
});

test('fila Utilizatori: reducerea din abonamentul ținut; valoarea, cu procentul sau euro în limba paginii', () => {
  const ab = { nivel: 'pro', perioada: 'luna', stare: 'active', perioadaDe: T - ZI, perioadaPana: T + 29 * ZI, anulatLaCapat: false };
  assert.equal(contDin('a', { abonament: { ...ab, reducere: 'hobby' } }).reducere, 'hobby');
  assert.equal(contDin('a', { abonament: { ...ab, reducere: REDUCERE_ALTA } }).reducere, REDUCERE_ALTA);
  assert.equal(contDin('a', { abonament: { ...ab, reducere: null } }).reducere, null);
  assert.equal(contDin('a', { abonament: ab }).reducere, null);
  assert.equal(contDin('a', {}).reducere, null);
  assert.equal(contDin('a', { abonament: 'stricat' }).reducere, null);
  assert.equal(valoareReducere({ fel: 'procent', valoare: 20 }, 'ro'), '20 %');
  assert.equal(valoareReducere({ fel: 'suma', valoare: 550 }, 'ro'), '5,50 €');
  assert.equal(valoareReducere({ fel: 'suma', valoare: 550 }, 'en'), '5.50 €');
  assert.equal(valoareReducere({ fel: 'suma', valoare: 1000 }, 'en'), '10 €');
});
