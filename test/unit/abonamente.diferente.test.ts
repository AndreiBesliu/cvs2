import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CATALOG_PORNIRE, type Catalog } from '../../shared/abonamente.ts';
import { cerereAbonamenteDin } from '../../shared/abonamenteCatalog.ts';
import { diferente, felDinEveniment, obiectStripeDinEveniment, obiectStripeTinut, type ObiectStripe } from '../../shared/abonamenteDiferente.ts';

/**
 * „Diferit de catalog” (ADR 0400 §G 23, felia 29.A↑f-7), partea pură: copia obiectului din evenimentul Stripe și comparația
 * cu catalogul (prețul străin pe un produs al nostru, prețul sau produsul nostru oprit, cuponul străin sau al nostru oprit),
 * cu marcajul nostru și „Lasă”.
 */

const CATALOG: Catalog = {
  ...CATALOG_PORNIRE, versiune: 4,
  niveluri: CATALOG_PORNIRE.niveluri.map((n) => ({
    ...n, stripeProdus: `prod_${n.id}`,
    preturi: { luna: { ...n.preturi.luna, stripe: `price_${n.id}luna` }, an: { ...n.preturi.an, stripe: `price_${n.id}an` } },
  })),
  reduceri: [{
    id: 'atelier20', cod: 'ATELIER20', fel: 'procent', valoare: 20, durata: { fel: 'o-data' }, niveluri: [], pana: null, maxFolosiri: null,
    activa: true, stripeCupon: 'cupon_a20', stripeCod: 'promo_a20',
  }],
};

const ob = (o: Partial<ObiectStripe> & Pick<ObiectStripe, 'id' | 'fel'>): ObiectStripe => ({
  activ: true, sters: false, alNostru: false, produs: null, suma: null, moneda: null, interval: null, la: 1_000, lasat: false, ...o,
});

test('felul obiectului din felul evenimentului; altceva, nimic', () => {
  assert.equal(felDinEveniment('price.created'), 'pret');
  assert.equal(felDinEveniment('product.deleted'), 'produs');
  assert.equal(felDinEveniment('coupon.updated'), 'cupon');
  for (const f of ['price', 'price.created.x', 'invoice.paid', 'customer.subscription.updated', 'promotion_code.created']) assert.equal(felDinEveniment(f), null, f);
});

test('copia din eveniment: prețul cu produsul (id sau obiect), suma, moneda, intervalul; marcajul nostru; ștergerea; clipa în ms', () => {
  const p = obiectStripeDinEveniment('price.created', {
    id: 'price_x', active: true, product: 'prod_pro', unit_amount: 2490, currency: 'eur', recurring: { interval: 'month' }, metadata: {},
  }, 1_700_000_000);
  assert.deepEqual(p, { id: 'price_x', fel: 'pret', activ: true, sters: false, alNostru: false, produs: 'prod_pro', suma: 2490, moneda: 'eur', interval: 'luna', la: 1_700_000_000_000 });
  assert.equal(obiectStripeDinEveniment('price.updated', { id: 'price_x', product: { id: 'prod_pro' }, recurring: { interval: 'year' } }, 1)?.produs, 'prod_pro');
  assert.equal(obiectStripeDinEveniment('price.updated', { id: 'price_x', recurring: { interval: 'year' } }, 1)?.interval, 'an');
  assert.equal(obiectStripeDinEveniment('price.updated', { id: 'price_x', recurring: { interval: 'week' } }, 1)?.interval, 'altceva');
  assert.equal(obiectStripeDinEveniment('price.updated', { id: 'price_x', recurring: null }, 1)?.interval, null, 'o plată unică');
  assert.equal(obiectStripeDinEveniment('price.updated', { id: 'price_x', active: false }, 1)?.activ, false);
  assert.equal(obiectStripeDinEveniment('price.created', { id: 'price_x', metadata: { cncvs2: 'catalog' } }, 1)?.alNostru, true);
  assert.equal(obiectStripeDinEveniment('price.created', { id: 'price_x', metadata: { cncvs2: '' } }, 1)?.alNostru, false);
  const sters = obiectStripeDinEveniment('product.deleted', { id: 'prod_pro', active: true }, 1);
  assert.equal(sters?.sters, true);
  assert.equal(sters?.activ, false, 'un obiect șters nu e activ');
  assert.equal(obiectStripeDinEveniment('coupon.updated', { id: 'CUSTOM-20', valid: false }, 1)?.activ, false, 'cuponul: `valid`, nu `active`');
  assert.equal(obiectStripeDinEveniment('coupon.created', { id: 'CUSTOM-20' }, 1)?.activ, true);
  for (const [fel, o, c] of [
    ['price.created', { id: 'pr/x' }, 1], ['price.created', {}, 1], ['price.created', null, 1], ['price.created', { id: 'price_x' }, 'acum'],
    ['invoice.paid', { id: 'in_1' }, 1],
  ] as const) assert.equal(obiectStripeDinEveniment(fel, o, c), null, JSON.stringify([fel, o, c]));
});

test('diferențele: prețul străin pe un produs al nostru, nu pe al altcuiva, nu unul inactiv, nu unul făcut de noi', () => {
  const d = diferente(CATALOG, [
    ob({ id: 'price_mana', fel: 'pret', produs: 'prod_pro', suma: 2490, moneda: 'eur', interval: 'luna' }),
    ob({ id: 'price_vechi', fel: 'pret', produs: 'prod_pro', activ: false }),
    ob({ id: 'price_nou', fel: 'pret', produs: 'prod_pro', alNostru: true }),
    ob({ id: 'price_alt', fel: 'pret', produs: 'prod_altceva' }),
    ob({ id: 'price_proluna', fel: 'pret', produs: 'prod_pro' }),
  ]);
  assert.deepEqual(d, [{ fel: 'pret-strain', id: 'price_mana', nivel: 'pro', suma: 2490, moneda: 'eur', interval: 'luna' }]);
});

test('diferențele: prețul, produsul și cuponul nostru oprite în Stripe; cuponul străin; cele lăsate nu apar', () => {
  const d = diferente(CATALOG, [
    ob({ id: 'price_hobbyan', fel: 'pret', activ: false, sters: true }),
    ob({ id: 'prod_atelier', fel: 'produs', activ: false }),
    ob({ id: 'prod_pro', fel: 'produs' }),
    ob({ id: 'cupon_a20', fel: 'cupon', activ: false }),
    ob({ id: 'VARA', fel: 'cupon' }),
    ob({ id: 'VECHI', fel: 'cupon', activ: false }),
    ob({ id: 'CUPON_NOSTRU', fel: 'cupon', alNostru: true }),
    ob({ id: 'LASAT', fel: 'cupon', lasat: true }),
  ]);
  assert.deepEqual(d, [
    { fel: 'pret-oprit', id: 'price_hobbyan', nivel: 'hobby', perioada: 'an' },
    { fel: 'produs-oprit', id: 'prod_atelier', nivel: 'atelier' },
    { fel: 'cupon-oprit', id: 'cupon_a20', reducere: 'atelier20' },
    { fel: 'cupon-strain', id: 'VARA' },
  ]);
  assert.deepEqual(diferente(null, [ob({ id: 'VARA', fel: 'cupon' })]), [{ fel: 'cupon-strain', id: 'VARA' }], 'fără catalog, orice cupon e străin');
  assert.deepEqual(diferente(CATALOG, [ob({ id: 'cupon_a20', fel: 'cupon' }), ob({ id: 'price_proluna', fel: 'pret', produs: 'prod_pro' })]), [],
    'cuponul și prețul catalogului, valide: nimic');
});

test('copia ținută se citește strict pe câmpurile ei; „Lasă”; cererea callable-ului', () => {
  const t = obiectStripeTinut('price_x', { fel: 'pret', activ: true, sters: false, alNostru: false, produs: 'prod_pro', suma: 5, moneda: 'eur', interval: 'an', la: 9, lasat: true });
  assert.equal(t?.lasat, true);
  assert.equal(t?.interval, 'an');
  assert.equal(obiectStripeTinut('price_x', { fel: 'pret', activ: true, sters: false, alNostru: false, la: 9 })?.lasat, false);
  for (const rau of [null, { fel: 'factura', activ: true, sters: false, alNostru: false, la: 1 }, { fel: 'pret', activ: 'da', sters: false, alNostru: false, la: 1 }]) {
    assert.equal(obiectStripeTinut('x', rau), null);
  }
  assert.equal(obiectStripeTinut('x/y', { fel: 'pret', activ: true, sters: false, alNostru: false, la: 1 }), null);
  assert.deepEqual(cerereAbonamenteDin({ actiune: 'lasa-diferenta', id: 'price_mana' }), { actiune: 'lasa-diferenta', id: 'price_mana' });
  for (const id of [undefined, '', 'a/b', 'x'.repeat(251), 3]) assert.equal(cerereAbonamenteDin({ actiune: 'lasa-diferenta', id }), null);
});
