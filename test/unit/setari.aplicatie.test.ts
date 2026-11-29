import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  aceleasiSetariAplicatie, CALE_SETARI_APLICATIE, MARGINI_APLICATIE, SETARI_APLICATIE_IMPLICITE, setariAplicatieCerute, setariAplicatieDin,
} from '../../shared/setariAplicatie.ts';
import { cererePreferinteDin, cerereSetariAplicatieDin } from '../../shared/preferinte.ts';

/**
 * Setările aplicației hotărâte de owner din `/admin` (ADR 0330, cererile owner-ului din 29.11.2026, felia 10.4↑l): contractul
 * comun. Acum una singură, pragul de zoom al cotelor (procente): sub el, cifrele și săgețile cotelor de pe pânză se micșorează
 * odată cu desenul. Cererea owner-ului se judecă strict; ce e ținut (pe server, în browser) se citește cu îngăduință.
 */

test('implicitul e 6 %, între marginile 1 și 100; documentul e setari/aplicatie', () => {
  assert.deepEqual(SETARI_APLICATIE_IMPLICITE, { pragZoomCote: 6 });
  assert.deepEqual(MARGINI_APLICATIE.pragZoomCote, [1, 100]);
  assert.deepEqual(CALE_SETARI_APLICATIE, { colectie: 'setari', id: 'aplicatie' });
});

test('cererea owner-ului: un număr între margini, cu cel mult o zecimală, și nimic în plus', () => {
  assert.deepEqual(setariAplicatieCerute({ pragZoomCote: 6 }), { pragZoomCote: 6 });
  assert.deepEqual(setariAplicatieCerute({ pragZoomCote: 1 }), { pragZoomCote: 1 });
  assert.deepEqual(setariAplicatieCerute({ pragZoomCote: 100 }), { pragZoomCote: 100 });
  assert.deepEqual(setariAplicatieCerute({ pragZoomCote: 7.5 }), { pragZoomCote: 7.5 });
  assert.deepEqual(setariAplicatieCerute({ pragZoomCote: 12.3 }), { pragZoomCote: 12.3 });
  for (const rau of [0, 0.9, 100.1, 101, -6, 7.25, Number.NaN, Number.POSITIVE_INFINITY, '6', null, undefined, true, [6]]) {
    assert.equal(setariAplicatieCerute({ pragZoomCote: rau }), null, `${String(rau)}`);
  }
  assert.equal(setariAplicatieCerute({ pragZoomCote: 6, altceva: 1 }), null);
  assert.equal(setariAplicatieCerute({}), null);
  assert.equal(setariAplicatieCerute(null), null);
  assert.equal(setariAplicatieCerute([{ pragZoomCote: 6 }]), null);
  assert.equal(setariAplicatieCerute('6'), null);
});

test('ce e ținut se citește cu îngăduință: un document lipsă sau stricat dă implicitele, cu versiunea 0', () => {
  assert.deepEqual(setariAplicatieDin(undefined), { setari: { pragZoomCote: 6 }, versiune: 0 });
  assert.deepEqual(setariAplicatieDin(null), { setari: { pragZoomCote: 6 }, versiune: 0 });
  assert.deepEqual(setariAplicatieDin('x'), { setari: { pragZoomCote: 6 }, versiune: 0 });
  assert.deepEqual(setariAplicatieDin({ pragZoomCote: 9, versiune: 3 }), { setari: { pragZoomCote: 9 }, versiune: 3 });
  // Câmpurile în plus (schema, cine, când) nu strică citirea.
  assert.deepEqual(setariAplicatieDin({ schema: 1, pragZoomCote: 12.5, versiune: 2, modificatDe: 'u' }), { setari: { pragZoomCote: 12.5 }, versiune: 2 });
  // O valoare în afara marginilor sau de alt fel: implicitul; versiunea rămâne a documentului.
  assert.deepEqual(setariAplicatieDin({ pragZoomCote: 500, versiune: 4 }), { setari: { pragZoomCote: 6 }, versiune: 4 });
  assert.deepEqual(setariAplicatieDin({ pragZoomCote: '9', versiune: 4 }), { setari: { pragZoomCote: 6 }, versiune: 4 });
  // O versiune stricată: 0.
  assert.deepEqual(setariAplicatieDin({ pragZoomCote: 9, versiune: -1 }), { setari: { pragZoomCote: 9 }, versiune: 0 });
  assert.deepEqual(setariAplicatieDin({ pragZoomCote: 9, versiune: 1.5 }), { setari: { pragZoomCote: 9 }, versiune: 0 });
  assert.deepEqual(setariAplicatieDin({ pragZoomCote: 9 }), { setari: { pragZoomCote: 9 }, versiune: 0 });
});

test('aceleași setări: după valoare', () => {
  assert.equal(aceleasiSetariAplicatie({ pragZoomCote: 6 }, { pragZoomCote: 6 }), true);
  assert.equal(aceleasiSetariAplicatie({ pragZoomCote: 6 }, { pragZoomCote: 6.5 }), false);
  assert.equal(aceleasiSetariAplicatie({ pragZoomCote: 6.5 }, { pragZoomCote: 6 }), false);
});

test('cererea owner-ului către callable-ul preferinte: „aplicatie”, cu setările bune și versiunea văzută; altfel nimic', () => {
  assert.deepEqual(cerereSetariAplicatieDin({ actiune: 'aplicatie', setari: { pragZoomCote: 8 }, versiune: 0 }), { actiune: 'aplicatie', setari: { pragZoomCote: 8 }, versiune: 0 });
  assert.deepEqual(cerereSetariAplicatieDin({ actiune: 'aplicatie', setari: { pragZoomCote: 8 }, versiune: 3 }), { actiune: 'aplicatie', setari: { pragZoomCote: 8 }, versiune: 3 });
  assert.equal(cerereSetariAplicatieDin({ actiune: 'aplicatie', setari: { pragZoomCote: 0 }, versiune: 0 }), null);
  assert.equal(cerereSetariAplicatieDin({ actiune: 'aplicatie', setari: { pragZoomCote: 8 } }), null);
  assert.equal(cerereSetariAplicatieDin({ actiune: 'aplicatie', setari: { pragZoomCote: 8 }, versiune: -1 }), null);
  assert.equal(cerereSetariAplicatieDin({ actiune: 'aplicatie', setari: { pragZoomCote: 8 }, versiune: 1.5 }), null);
  assert.equal(cerereSetariAplicatieDin({ actiune: 'aplicatie', versiune: 0 }), null);
  assert.equal(cerereSetariAplicatieDin({ actiune: 'citeste', cheie: 'cote' }), null);
  assert.equal(cerereSetariAplicatieDin(null), null);
  // Cererile editorului rămân cum erau, iar „aplicatie” nu e una dintre ele.
  assert.deepEqual(cererePreferinteDin({ actiune: 'citeste', cheie: 'cote' }), { actiune: 'citeste', cheie: 'cote' });
  assert.deepEqual(cererePreferinteDin({ actiune: 'scrie', cheie: 'cote', vazuta: 0, json: '{}' }), { actiune: 'scrie', cheie: 'cote', vazuta: 0, json: '{}' });
  assert.equal(cererePreferinteDin({ actiune: 'aplicatie', setari: { pragZoomCote: 8 }, versiune: 0 }), null);
});
