/**
 * Programul ocolit dat vederii 3D și raportului foilor (ADR 0395 §5, felia 21.D↑c-2): foaia și mutările simulării exportului,
 * neschimbate, câte locuri s-au ocolit și ridicarea cea mai mare (nu prima și nu cea mai mică): „cel mult X mm” din vedere și din
 * raport e aceeași cu cea din antet și din Rezultat.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { programOcolit } from '../../src/ui/actiuniExportCalcul.ts';

const FOAIE = { latime: 120, inaltime: 80, grosime: 18 };
const MUTARI = Float64Array.from([0, 0, 5, 10, 0, -2]);

test('ridicarea spusă e cea mai mare dintre locuri, oricare ar fi ordinea lor; locurile sunt toate', () => {
  for (const ridicari of [[0.4, 2.5, 1.2], [2.5, 0.4, 1.2], [1.2, 0.4, 2.5]]) {
    const o = programOcolit({ ok: true, mutari: MUTARI, scula: { forma: { tip: 'bila' }, diametru: 4 } }, FOAIE, ridicari.map((ridicare) => ({ ridicare })));
    assert.equal(o.maxim, 2.5, ridicari.join(', '));
    assert.equal(o.locuri, 3);
  }
});

test('foaia și mutările sunt chiar ale simulării exportului, cu sculele de după o schimbare', () => {
  const apoi = [{ scula: { forma: { tip: 'plata' } as const, diametru: 6 }, mutari: Float64Array.from([1, 1, 0]) }];
  const o = programOcolit({ ok: true, mutari: MUTARI, scula: { forma: { tip: 'bila' }, diametru: 4 }, apoi }, FOAIE, [{ ridicare: 0.7 }]);
  assert.equal(o.foaie, FOAIE);
  assert.deepEqual(o.date, { scula: { forma: { tip: 'bila' }, diametru: 4 }, mutari: MUTARI, apoi });
  assert.equal(o.maxim, 0.7);
  assert.equal(o.locuri, 1);
  const fara = programOcolit({ ok: true, mutari: MUTARI, scula: { forma: { tip: 'bila' }, diametru: 4 } }, FOAIE, [{ ridicare: 0.7 }]);
  assert.equal('apoi' in (fara.date as object), false);
});
