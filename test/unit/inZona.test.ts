import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mutareInZona } from '../../src/app/inZona.ts';

/**
 * Un cip plutitor al pânzei (măsura, cu butoanele ei) rămâne în zona liberă, între panouri (ADR 0330, „Implementarea
 * (10.4↑k)”, reparația din 29.11): cât trebuie mutat un dreptunghi ca să încapă în zonă, cu o margine.
 */
const zona = { left: 272, top: 158, right: 1008, bottom: 660 };
const cip = (left: number, top: number, latime = 540, inaltime = 38) => ({ left, top, right: left + latime, bottom: top + inaltime });

test('un cip din zonă nu se mută', () => {
  assert.deepEqual(mutareInZona(cip(300, 200), zona, 8), { dx: 0, dy: 0 });
  // Chiar la margine: tot pe loc.
  assert.deepEqual(mutareInZona(cip(280, 166, 720, 486), zona, 8), { dx: 0, dy: 0 });
});

test('un cip care iese pe dreapta sau jos vine înapoi exact cât iese, până la margine', () => {
  // Cazul din CI: cipul 561–1139, zona până la 1008, marginea 8.
  assert.deepEqual(mutareInZona(cip(561, 421, 578), zona, 8), { dx: 1000 - 1139, dy: 0 });
  assert.deepEqual(mutareInZona(cip(300, 640), zona, 8), { dx: 0, dy: 652 - 678 });
});

test('un cip care iese și pe dreapta, și jos nu vine peste punctul lui: se mută la stânga și sare deasupra punctului', () => {
  // Cipul stă la 12 px de punct, în dreapta-jos: mutat pe amândouă axele, l-ar acoperi (iar clicul următor ar cădea pe cip).
  // Deasupra: marginea de jos la 12 px peste punct, adică mutat cu înălțimea lui și de două ori decalajul.
  assert.deepEqual(mutareInZona(cip(900, 650), zona, 8), { dx: 1000 - 1440, dy: -(38 + 24) });
  // Fără loc deasupra (zona prea scundă): rămâne mutarea simplă.
  assert.deepEqual(mutareInZona(cip(900, 190, 540, 60), { ...zona, bottom: 240 }, 8), { dx: 1000 - 1440, dy: 232 - 250 });
});

test('un cip care iese pe stânga sau sus vine înăuntru; unul mai lat decât zona se lipește de marginea stângă', () => {
  assert.deepEqual(mutareInZona(cip(200, 100), zona, 8), { dx: 80, dy: 66 });
  // Mai lat decât zona: stânga câștigă (începutul textului se vede).
  assert.deepEqual(mutareInZona(cip(600, 300, 900), zona, 8), { dx: 280 - 600, dy: 0 });
  // Mai înalt decât zona: sus câștigă.
  assert.deepEqual(mutareInZona(cip(300, 300, 100, 600), zona, 8), { dx: 0, dy: 166 - 300 });
});
