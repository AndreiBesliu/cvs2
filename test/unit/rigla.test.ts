import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cutieFormelor } from '../../src/app/editareCalcul.ts';
import { capatRigla, cotePeste, EPS_COTA, pozitiaRiglelor, subCapat, textCapat } from '../../src/canvas/gradatii.ts';
import { docDin, ID } from './ajutor-document.ts';

/**
 * Rigla pe marginea foii (ADR 0060): lipită de marginea de sus și din stânga a foii, lungă cât foaia, mutată cu ea oriunde,
 * și pe sub bare și panouri; tăiată doar la marginile pânzei. Cotele: cât ies formele din foaie, pe fiecare parte.
 */

const G = 20;
const pana = { x: 0, y: 0, w: 1280, h: 720 };
const foaie = { latime: 300, inaltime: 200 };

test('rigla de sus deasupra foii, cât foaia; rigla din stânga la stânga ei; colțul nu se suprapune', () => {
  // Foaia de 300 × 200 la 2 px/mm, cu colțul stânga-jos în (300, 600): de la x 300 la 900, de la y 200 la 600.
  const v = { scara: 2, tx: 300, ty: 600 };
  const { sus, stanga } = pozitiaRiglelor(v, pana, foaie, G);
  assert.deepEqual(sus, { x0: 300, x1: 900, y: 180 });
  assert.deepEqual(stanga, { y0: 200, y1: 600, x: 280 });
});

test('foaia trasă sub bare și panouri: rigla o urmează acolo; se taie doar la marginile pânzei', () => {
  // Foaia împinsă în sus-stânga: marginea de sus la y 50 (sub bara de sus), marginea din stânga la x 100 (sub panou).
  const v = { scara: 2, tx: 100, ty: 450 };
  assert.deepEqual(pozitiaRiglelor(v, pana, foaie, G), { sus: { x0: 100, x1: 700, y: 30 }, stanga: { y0: 50, y1: 450, x: 80 } });
  // Marginea de sus a foii deasupra pânzei: rigla de sus a ieșit din pânză; cea din stânga se taie la marginea de sus.
  const sus = pozitiaRiglelor({ scara: 2, tx: 100, ty: 300 }, pana, foaie, G);
  assert.equal(sus.sus, null);
  assert.deepEqual(sus.stanga, { y0: 0, y1: 300, x: 80 });
  // Foaia cu totul în dreapta pânzei: nicio riglă.
  assert.deepEqual(pozitiaRiglelor({ scara: 2, tx: 1300, ty: 600 }, pana, foaie, G), { sus: null, stanga: null });
  // La un zoom mare, întinderea se taie la pânză.
  const zoom = pozitiaRiglelor({ scara: 100, tx: -5000, ty: 20000 }, pana, foaie, G);
  assert.deepEqual(zoom.sus, null, 'marginea de sus e departe, sus');
  assert.equal(pozitiaRiglelor({ scara: 100, tx: -5000, ty: 20500 }, pana, foaie, G).sus?.x1, 1280);
});

test('cotele: cât ies formele din foaie pe fiecare parte; nimic sub zgomot, nimic fără forme', () => {
  assert.deepEqual(cotePeste(null, foaie), { stanga: null, dreapta: null, jos: null, sus: null });
  assert.deepEqual(cotePeste({ minX: 10, minY: 10, maxX: 290, maxY: 190 }, foaie), { stanga: null, dreapta: null, jos: null, sus: null });
  assert.deepEqual(cotePeste({ minX: -12, minY: -3, maxX: 350, maxY: 225.5 }, foaie), { stanga: 12, dreapta: 50, jos: 3, sus: 25.5 });
  assert.deepEqual(cotePeste({ minX: -EPS_COTA / 2, minY: 0, maxX: 300 + EPS_COTA / 2, maxY: 200 }, foaie), { stanga: null, dreapta: null, jos: null, sus: null });
});

test('cutia formelor: toate formele foii (cercul după rază), goală fără forme', () => {
  const d = docDin({ latime: 300, inaltime: 200, grosime: 18 },
    { id: 'r', forma: { tip: 'dreptunghi', latime: 100, inaltime: 60, razaColt: 0 }, matrice: { ...ID, e: 250, f: 20 } },
    { id: 'c', forma: { tip: 'cerc', raza: 15 }, matrice: { ...ID, e: -5, f: 50 } });
  const k = cutieFormelor(d);
  assert.ok(k);
  assert.deepEqual([k.minX, k.minY, k.maxX, k.maxY].map((x) => Math.round(x * 1e9) / 1e9), [-20, 20, 350, 80]);
  assert.deepEqual(cotePeste(k, foaie), { stanga: 20, dreapta: 50, jos: null, sus: null });
  assert.equal(cutieFormelor(docDin({ latime: 300, inaltime: 200, grosime: 18 })), null);
});

/**
 * Mărimea foii la capătul riglei (felia 6.W↑, cererea owner-ului din 29.11.2026): rigla își scrie și capătul (lățimea foii,
 * respectiv înălțimea ei), chiar dacă nu cade pe o gradație rotundă. Eticheta stă în riglă, înaintea capătului, la 3 px de el;
 * o cifră are 5,5 px (9 px monospațiat). Eticheta unei gradații care ar ajunge sub ea se sare.
 */
test('capătul riglei: mărimea foii, scurtă, fără zerouri de coadă', () => {
  assert.equal(textCapat(3500), '3500');
  assert.equal(textCapat(300), '300');
  assert.equal(textCapat(297.3), '297.3');
  assert.equal(textCapat(12.5), '12.5');
  assert.equal(textCapat(0.75), '0.75');
  assert.equal(textCapat(300.004), '300', 'la sutimi');
  assert.equal(textCapat(1220.126), '1220.13');
});

test('capătul riglei: eticheta stă înaintea capătului, la 3 px de el; nu se scrie pe o riglă prea scurtă pentru ea', () => {
  // Foaia de 3500 mm la 0,3 px pe mm: capătul la 1050 px; „3500” are 4 · 5,5 = 22 px, deci stă între 1025 și 1047.
  assert.deepEqual(capatRigla(3500, 0.3), { text: '3500', de: 1025, la: 1047 });
  // Foaia de 300 mm la 2 px pe mm: capătul la 600; „300” are 16,5 px.
  assert.deepEqual(capatRigla(300, 2), { text: '300', de: 580.5, la: 597 });
  // O riglă de 24 px: „3500” (22 px), cu 3 px la capăt și 3 la început, nu încape.
  assert.equal(capatRigla(3500, 24 / 3500), null);
  assert.deepEqual(capatRigla(3500, 28 / 3500), { text: '3500', de: 3, la: 25 });
  // Mărimi sau scări care nu sunt numere pozitive: nimic.
  for (const [m, s] of [[0, 1], [-5, 1], [300, 0], [300, Number.NaN], [Number.NaN, 1]] as const) assert.equal(capatRigla(m, s), null);
});

test('capătul riglei: eticheta unei gradații care ar ajunge sub el se sare; celelalte rămân', () => {
  // Foaia de 3500 la 0,22 px pe mm, gradații mari din 500 în 500: „3000” începe la 660 + 3 și ține până la 685; capătul
  // („3500”) stă între 745 și 767: se văd amândouă.
  const c = capatRigla(3500, 0.22);
  assert.ok(c);
  assert.equal(subCapat(3000, '3000', c, 0.22), false);
  assert.equal(subCapat(0, '0', c, 0.22), false);
  // Gradația chiar din capăt (3500) și-ar scrie eticheta după riglă: o ține locul eticheta capătului.
  assert.equal(subCapat(3500, '3500', c, 0.22), true);
  // Foaia de 3050 la 0,3: „3000” ar sta între 903 și 925, iar capătul („3050”) între 890 și 912: „3000” se sare.
  const d = capatRigla(3050, 0.3);
  assert.ok(d);
  assert.equal(subCapat(3000, '3000', d, 0.3), true);
  assert.equal(subCapat(2500, '2500', d, 0.3), false);
  // Între ele rămân cel puțin 3 px: la jumătate de pixel peste (eticheta se termină la 3,5 px de capăt), se vede; cu un pixel mai aproape, nu.
  const e = capatRigla(1000, 1);
  assert.ok(e);
  assert.deepEqual(e, { text: '1000', de: 975, la: 997 });
  assert.equal(subCapat(957.5, '00', e, 1), false, '957,5 + 3 + 11 = 971,5 = 975 − 3,5: se vede');
  assert.equal(subCapat(958.5, '00', e, 1), true, 'un pixel mai aproape: se sare');
});
