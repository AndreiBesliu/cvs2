/**
 * Rândul decupării 3D în fereastra exportului (felia 20.2↑a, ADR 0352): fișa unui profil pe un model sau pe un relief n-are
 * grupul degajărilor (colțurile siluetei sunt trepte, iar lucrarea le refuză), dar are rampa, intrările și urechile, ca orice
 * profil pe dinafară.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { grupuriOperatie } from '../../src/ui/exportGrupuri.ts';

const fel = { tip: 'profil' as const, deschis: false, inele: false, incrustatie: false, banda: false, incrustatieDreapta: false };

test('fișa decupării 3D: fără degajări; rampa, intrările și urechile rămân', () => {
  const dec = grupuriOperatie({ ...fel, decupare3d: true });
  assert.ok(!dec.includes('colturi'));
  for (const g of ['taietura', 'freza', 'adancime', 'sens', 'rampa', 'intrari', 'urechi'] as const) assert.ok(dec.includes(g), g);
  // Un profil pe dinafară obișnuit are degajările.
  assert.ok(grupuriOperatie(fel).includes('colturi'));
});
