import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CATALOG_PORNIRE, type Catalog } from '../../shared/abonamente.ts';
import { cerereAbonamenteDin, combinaPasi, pregatesteCatalog } from '../../shared/abonamenteCatalog.ts';
import { cerutCuPreluare, preluare, type Diferenta } from '../../shared/abonamenteDiferente.ts';

/**
 * „Ia-l în catalog” (ADR 0400 §G 23, felia 29.A↑f-8), partea pură: un preț făcut de mână în Stripe, pe produsul unui nivel,
 * lunar sau anual, în euro, cu suma din marginile catalogului, devine prețul nivelului pe perioada lui; prețul de până acum
 * se arhivează în Stripe (abonații lui rămân pe el, Q8 a), fără un preț nou făcut de server. Restul diferențelor nu se iau.
 */

const CATALOG: Catalog = {
  ...CATALOG_PORNIRE, versiune: 4,
  niveluri: CATALOG_PORNIRE.niveluri.map((n) => ({
    ...n, stripeProdus: `prod_${n.id}`,
    preturi: { luna: { ...n.preturi.luna, stripe: `price_${n.id}luna` }, an: { ...n.preturi.an, stripe: `price_${n.id}an` } },
  })),
};
const nimeni = { hobby: 0, pro: 0, atelier: 0 };

const strain = (o: Partial<Extract<Diferenta, { fel: 'pret-strain' }>> = {}): Diferenta => ({
  fel: 'pret-strain', id: 'price_mana', nivel: 'pro', suma: 2490, moneda: 'eur', interval: 'luna', ...o,
});

test('un preț străin lunar în euro, din margini, se poate lua: nivelul, perioada, prețul, suma', () => {
  assert.deepEqual(preluare(CATALOG, strain()), { fel: 'bun', nivel: 'pro', perioada: 'luna', pret: 'price_mana', suma: 2490 });
  assert.deepEqual(preluare(CATALOG, strain({ interval: 'an', suma: 24_900, moneda: 'EUR' })), { fel: 'bun', nivel: 'pro', perioada: 'an', pret: 'price_mana', suma: 24_900 });
});

test('nu se ia: alt interval, plata unică, altă monedă, suma lipsă sau din afara marginilor, un nivel care nu mai e, alt fel', () => {
  assert.deepEqual(preluare(CATALOG, strain({ interval: 'altceva' })), { fel: 'refuz', motiv: 'interval' });
  assert.deepEqual(preluare(CATALOG, strain({ interval: null })), { fel: 'refuz', motiv: 'interval' });
  assert.deepEqual(preluare(CATALOG, strain({ moneda: 'usd' })), { fel: 'refuz', motiv: 'moneda' });
  assert.deepEqual(preluare(CATALOG, strain({ moneda: null })), { fel: 'refuz', motiv: 'moneda' });
  assert.deepEqual(preluare(CATALOG, strain({ suma: null })), { fel: 'refuz', motiv: 'suma' });
  assert.deepEqual(preluare(CATALOG, strain({ suma: 99 })), { fel: 'refuz', motiv: 'suma' });
  assert.deepEqual(preluare(CATALOG, strain({ suma: 100_001 })), { fel: 'refuz', motiv: 'suma' });
  assert.equal(preluare(CATALOG, strain({ suma: 100 })).fel, 'bun', 'marginea de jos');
  assert.equal(preluare(CATALOG, strain({ suma: 100_000 })).fel, 'bun', 'marginea de sus');
  assert.deepEqual(preluare(CATALOG, strain({ nivel: 'plecat' })), { fel: 'refuz', motiv: 'nivel' });
  assert.deepEqual(preluare(null, strain()), { fel: 'refuz', motiv: 'nivel' });
  for (const d of [
    { fel: 'pret-oprit', id: 'price_proluna', nivel: 'pro', perioada: 'luna' },
    { fel: 'produs-oprit', id: 'prod_pro', nivel: 'pro' },
    { fel: 'cupon-strain', id: 'VARA' },
    { fel: 'cupon-oprit', id: 'cupon_a20', reducere: 'atelier20' },
  ] as const satisfies readonly Diferenta[]) assert.deepEqual(preluare(CATALOG, d), { fel: 'refuz', motiv: 'fel' }, d.fel);
});

test('catalogul cerut are suma prețului luat doar pe locul lui; restul neschimbat', () => {
  const p = preluare(CATALOG, strain());
  assert.equal(p.fel, 'bun');
  if (p.fel !== 'bun') return;
  const c = cerutCuPreluare(CATALOG, p);
  const pro = c.niveluri.find((n) => n.id === 'pro')!;
  assert.equal(pro.preturi.luna.suma, 2490);
  assert.deepEqual(pro.preturi.an, CATALOG.niveluri.find((n) => n.id === 'pro')!.preturi.an);
  assert.deepEqual(c.niveluri.filter((n) => n.id !== 'pro'), CATALOG.niveluri.filter((n) => n.id !== 'pro'));
  assert.equal(c.versiune, CATALOG.versiune);
});

test('pregătirea cu un preț luat: îl ține ca prețul nivelului, arhivează prețul vechi, nu face un preț nou', () => {
  const p = preluare(CATALOG, strain());
  if (p.fel !== 'bun') throw new Error('preluare');
  const r = pregatesteCatalog(CATALOG, cerutCuPreluare(CATALOG, p), nimeni, false, [p]);
  assert.equal(r.fel, 'bun');
  if (r.fel !== 'bun') return;
  assert.deepEqual(r.catalog.niveluri.find((n) => n.id === 'pro')!.preturi.luna, { suma: 2490, stripe: 'price_mana' });
  assert.deepEqual(r.pasi, [{ fel: 'pret-arhivat', pret: 'price_proluna' }]);
  assert.equal(r.catalog.versiune, 5);
  assert.deepEqual(r.confirmari, []);
});

test('pregătirea cu un preț luat: fără un preț vechi în Stripe, nimic de arhivat; cu aceeași sumă, prețul vechi tot pleacă', () => {
  const faraStripe: Catalog = { ...CATALOG, niveluri: CATALOG.niveluri.map((n) => (n.id === 'pro' ? { ...n, preturi: { ...n.preturi, luna: { suma: 1999, stripe: null } } } : n)) };
  const p = { fel: 'bun', nivel: 'pro', perioada: 'luna', pret: 'price_mana', suma: 2490 } as const;
  const r = pregatesteCatalog(faraStripe, cerutCuPreluare(faraStripe, p), nimeni, false, [p]);
  assert.equal(r.fel === 'bun' && r.pasi.length, 0);
  const aceeasi = { ...p, suma: 1999 } as const;
  const r2 = pregatesteCatalog(CATALOG, cerutCuPreluare(CATALOG, aceeasi), nimeni, false, [aceeasi]);
  assert.ok(r2.fel === 'bun');
  if (r2.fel !== 'bun') return;
  assert.deepEqual(r2.pasi, [{ fel: 'pret-arhivat', pret: 'price_proluna' }]);
  assert.equal(r2.catalog.niveluri.find((n) => n.id === 'pro')!.preturi.luna.stripe, 'price_mana');
});

test('un preț luat nu se aplică pe alt loc sau pe altă sumă decât cea cerută (atunci rămâne pasul obișnuit)', () => {
  const p = { fel: 'bun', nivel: 'pro', perioada: 'luna', pret: 'price_mana', suma: 2490 } as const;
  const altaSuma = { ...CATALOG, niveluri: CATALOG.niveluri.map((n) => (n.id === 'pro' ? { ...n, preturi: { ...n.preturi, luna: { suma: 2500, stripe: null } } } : n)) };
  const r = pregatesteCatalog(CATALOG, altaSuma, nimeni, false, [p]);
  assert.ok(r.fel === 'bun');
  if (r.fel !== 'bun') return;
  assert.equal(r.catalog.niveluri.find((n) => n.id === 'pro')!.preturi.luna.stripe, null);
  assert.deepEqual(r.pasi, [{ fel: 'pret', nivel: 'pro', perioada: 'luna', suma: 2500, vechi: 'price_proluna' }]);
  const r2 = pregatesteCatalog(CATALOG, cerutCuPreluare(CATALOG, { ...p, perioada: 'an', suma: CATALOG.niveluri[1]!.preturi.an.suma }), nimeni, false, [p]);
  assert.ok(r2.fel === 'bun' && r2.pasi.length === 0, 'prețul luat pe lună nu atinge anul');
  const anulCuAceeasiSuma = { ...CATALOG, niveluri: CATALOG.niveluri.map((n) => (n.id === 'pro' ? { ...n, preturi: { ...n.preturi, an: { suma: 2490, stripe: null } } } : n)) };
  const r3 = pregatesteCatalog(CATALOG, anulCuAceeasiSuma, nimeni, false, [p]);
  assert.ok(r3.fel === 'bun');
  if (r3.fel !== 'bun') return;
  assert.equal(r3.catalog.niveluri.find((n) => n.id === 'pro')!.preturi.an.stripe, null, 'aceeași sumă pe an nu ia prețul lunar');
  assert.equal(r3.catalog.niveluri.find((n) => n.id === 'pro')!.preturi.luna.stripe, 'price_proluna', 'luna, cu suma ei, rămâne');
});

test('un pas „pret” rămas pe același loc, după o cădere: prețul lui vechi se arhivează și el', () => {
  const p = { fel: 'bun', nivel: 'pro', perioada: 'luna', pret: 'price_mana', suma: 2490 } as const;
  const r = pregatesteCatalog(CATALOG, cerutCuPreluare(CATALOG, p), nimeni, false, [p]);
  if (r.fel !== 'bun') throw new Error('pregatire');
  const pasi = combinaPasi([{ fel: 'pret', nivel: 'pro', perioada: 'luna', suma: 2100, vechi: 'price_maivechi' }], r.pasi);
  assert.deepEqual(pasi, [{ fel: 'pret-arhivat', pret: 'price_maivechi' }, { fel: 'pret-arhivat', pret: 'price_proluna' }]);
});

test('cererea „ia-diferenta”: id-ul obiectului și versiunea văzută; altceva, refuzată', () => {
  assert.deepEqual(cerereAbonamenteDin({ actiune: 'ia-diferenta', id: 'price_mana', vazuta: 4 }), { actiune: 'ia-diferenta', id: 'price_mana', vazuta: 4 });
  for (const x of [
    { actiune: 'ia-diferenta', id: 'price_mana' }, { actiune: 'ia-diferenta', id: 'pr/x', vazuta: 4 }, { actiune: 'ia-diferenta', id: 'price_mana', vazuta: -1 },
    { actiune: 'ia-diferenta', id: 'price_mana', vazuta: 1.5 }, { actiune: 'ia-diferenta', vazuta: 4 },
  ]) assert.equal(cerereAbonamenteDin(x), null, JSON.stringify(x));
});
