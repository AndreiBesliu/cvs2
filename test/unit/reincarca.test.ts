/**
 * „Reîncarcă” cu muncă nesalvată (felia 3.Bv, 3.Bv-3): omul confirmă, pleacă acordul; dacă reîncărcarea nu pornește,
 * primul gest al omului pe pagină îl ia înapoi.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { reincarca } from '../../src/app/reincarca.ts';
import { ro } from '../../src/i18n/mesaje.ro.ts';
import { incarcaLimba } from '../../src/i18n/t.ts';

await incarcaLimba('ro', async () => ro);

for (const gest of ['keydown', 'pointerdown']) {
  test(`acordul de plecare se ia înapoi la primul gest pe pagina rămasă (${gest})`, async () => {
    const gesturi = new EventTarget();
    Object.assign(globalThis, {
      addEventListener: gesturi.addEventListener.bind(gesturi), window: { confirm: () => true },
    });
    const plecare = { current: false };
    let aplicari = 0;
    reincarca(Promise.resolve(), () => true, plecare, () => { aplicari += 1; });
    await new Promise((r) => setTimeout(r, 10));
    assert.deepEqual([aplicari, plecare.current], [1, true]);
    gesturi.dispatchEvent(new Event(gest));
    assert.equal(plecare.current, false);
  });
}
