/**
 * Culoarul unei urechi a feliei (ADR 0394, felia 21.C↑h), pe hârtie: de la ureche spre afară, cât de departe merge discul lui
 * fără să intre în altă insulă a feliei, nici înapoi în insula urechii.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lungimeCuloar } from '../../src/cam/culoarFelie.ts';
import type { Contur } from '../../src/geom/conturBaza.ts';

const patrat = (x0: number, y0: number, x1: number, y1: number): Contur => ({
  inchis: true, varfuri: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => ({ p: { x: x!, y: y! }, s: { tip: 'L' as const } })),
});

test('fără altă insulă: culoarul merge cât i se cere (L)', () => {
  const A = patrat(0, 0, 20, 20);
  assert.equal(lungimeCuloar({ x: 23, y: 10 }, { x: 1, y: 0 }, 7.5, A, [], 300), 300);
});

test('o insulă în cale: culoarul se oprește cu discul la cel puțin raza de ea', () => {
  // A = [0, 20]², ureche la (23, 10), spre +x. B începe la x = 50: discul de 7,5 o atinge la 50 − 7,5 = 42,5 de la origine,
  // adică la 19,5 de c; pașii de 0,25 cu marginea de 0,125 opresc culoarul cel mult un pas mai devreme.
  const A = patrat(0, 0, 20, 20), B = patrat(50, -40, 80, 60);
  const l = lungimeCuloar({ x: 23, y: 10 }, { x: 1, y: 0 }, 7.5, A, [B], 300);
  assert.ok(l <= 19.5 - 0.125 + 1e-9 && l >= 19.5 - 0.125 - 0.25 - 1e-9, `${l}`);
});

test('insula alături, nu în cale: culoarul trece pe lângă ea', () => {
  const A = patrat(0, 0, 20, 20), B = patrat(30, 30, 60, 60);
  // Pe y = 10, discul de 7,5 ajunge cel mult la y = 17,5, sub B (de la y = 30).
  assert.equal(lungimeCuloar({ x: 23, y: 10 }, { x: 1, y: 0 }, 7.5, A, [B], 300), 300);
});

test('insula proprie, concavă: după ce a ieșit, culoarul nu intră înapoi în ea', () => {
  // Un U deschis spre +y: brațele [0, 10] și [30, 40], fundul [0, 40] × [0, 10]. Urechea pe brațul stâng, spre +x, la y = 30:
  // discul iese din braț, apoi ar intra în brațul drept (de la x = 30): culoarul se oprește la 30 − 7,5 − 13 = 9,5 de c.
  const U: Contur = {
    inchis: true,
    varfuri: [[0, 0], [40, 0], [40, 50], [30, 50], [30, 10], [10, 10], [10, 50], [0, 50]].map(([x, y]) => ({ p: { x: x!, y: y! }, s: { tip: 'L' as const } })),
  };
  const l = lungimeCuloar({ x: 13, y: 30 }, { x: 1, y: 0 }, 7.5, U, [], 300);
  assert.ok(l <= 9.5 - 0.125 + 1e-9 && l >= 9.5 - 0.375 - 1e-9, `${l}`);
});

const U = (x0: number, x1: number): Contur => ({
  // Un U deschis spre +y: brațul stâng [0, x0], brațul drept [x1, x1 + 10], fundul [0, x1 + 10] × [0, 10], înalt de 50.
  inchis: true,
  varfuri: [[0, 0], [x1 + 10, 0], [x1 + 10, 50], [x1, 50], [x1, 10], [x0, 10], [x0, 50], [0, 50]]
    .map(([x, y]) => ({ p: { x: x!, y: y! }, s: { tip: 'L' as const } })),
});

test('insula proprie, fanta mai îngustă decât discul: culoarul se oprește la mijlocul fantei, nu trece prin brațul opus', () => {
  // Fanta x = 10…20 (fără bandă, sub 2 · raza + pas = 15,25): discul nu iese niciodată din insula urechii. Urechea la x = 13, spre +x:
  // distanța la insulă crește până la mijlocul fantei (x = 15, la 2 de c), apoi scade. Culoarul se oprește lângă mijloc (cel
  // mult un pas dincolo, toleranța zgomotului din 21.C↑h-4), deci discul lui nu intră în brațul drept mai adânc decât intră
  // discul urechii în brațul stâng (raza − 3).
  const l = lungimeCuloar({ x: 13, y: 30 }, { x: 1, y: 0 }, 7.5, U(10, 20), [], 300);
  assert.ok(l >= 2 - 0.25 - 1e-9 && l <= 2 + 0.25 + 1e-9, `${l}`);
  assert.ok(20 - (13 + l) >= 3 - 1e-9, `${l}`);
  // Aceeași fantă cu o freză Ø10 (raza 11,5; pragul 23,25): tot lângă mijloc.
  const l10 = lungimeCuloar({ x: 15, y: 30 }, { x: 1, y: 0 }, 11.5, U(10, 30), [], 400);
  assert.ok(l10 >= 5 - 0.25 - 1e-9 && l10 <= 5 + 0.25 + 1e-9, `${l10}`);
  assert.ok(30 - (15 + l10) >= 5 - 1e-9, `${l10}`);
  // Urechea chiar lângă mijloc (x = 14,9): distanța scade de la primul pas, sub cea de la ureche, deci culoarul are 0; o
  // toleranță socotită doar față de cea mai mare distanță l-ar duce cu un pas mai aproape de brațul drept decât urechea.
  const m = lungimeCuloar({ x: 14.9, y: 30 }, { x: 1, y: 0 }, 7.5, U(10, 20), [], 300);
  assert.ok(20 - (14.9 + m) >= 4.9 - 1e-9, `${m}`);
});

test('insula proprie, fanta de 16 (fără bandă, peste 2 · raza + pas): discul iese, apoi se oprește înaintea brațului opus', () => {
  const l = lungimeCuloar({ x: 13, y: 30 }, { x: 1, y: 0 }, 7.5, U(10, 26), [], 300);
  assert.ok(l <= 26 - 7.625 - 13 + 1e-9 && l >= 26 - 7.625 - 13 - 0.25 - 1e-9, `${l}`);
});

test('insula proprie, culoarul de-a lungul fantei: distanța rămâne aceeași între brațe, iar culoarul iese pe gura ei', () => {
  // Urechea pe fundul U-ului, între brațe (q = (15, 10), c = (15, 13)), spre +y. Distanța crește până la 5 (jumătatea
  // fantei), rămâne 5 până la gura ei (y = 50), apoi crește iar: nicio apropiere de insulă, deci culoarul merge cât L.
  assert.equal(lungimeCuloar({ x: 15, y: 13 }, { x: 0, y: 1 }, 7.5, U(10, 20), [], 300), 300);
});

const cale = (pts: readonly (readonly [number, number])[]): Contur => ({
  inchis: true, varfuri: pts.map(([x, y]) => ({ p: { x, y }, s: { tip: 'L' as const } })),
});

test('21.C↑h-4: brațe aproape paralele (marching squares) nu opresc culoarul: o apropiere sub un pas e zgomot, nu o fantă', () => {
  // Recenzia reparațiilor (15.12): cu toleranța absolută de 1e-9, orice scădere oprea culoarul. U-ul de-a lungul fantei, cu
  // brațul drept apropiat cu 1e-6 la gură (y = 50), și cu un zigzag de 0,01 mm pe brațul drept: culoarul iese tot pe gura lui.
  const apropiat = cale([[0, 0], [30, 0], [30, 50], [20 - 1e-6, 50], [20, 10], [10, 10], [10, 50], [0, 50]]);
  assert.equal(lungimeCuloar({ x: 15, y: 13 }, { x: 0, y: 1 }, 7.5, apropiat, [], 300), 300);
  const zig: [number, number][] = [[0, 0], [30, 0], [30, 50]];
  for (let y = 50; y >= 10; y -= 1) zig.push([y % 2 === 0 ? 20 : 19.99, y]);
  zig.push([10, 10], [10, 50], [0, 50]);
  assert.equal(lungimeCuloar({ x: 15, y: 13 }, { x: 0, y: 1 }, 7.5, cale(zig), [], 300), 300);
  // Un L cu brațul înclinat cu 1e-6, pe lângă care culoarul trece fără ca discul să-l atingă (la 9 mm, peste raza de 7,5):
  // cu banda de 3, distanța stă sub prag, iar culoarul nu trebuie să se oprească.
  for (const e of [0, 1e-6]) {
    const L = cale([[0, 0], [60, 0], [60, 10], [10, 10], [10 + e, 50], [0, 50]]);
    assert.equal(lungimeCuloar({ x: 19, y: 13 }, { x: 0, y: 1 }, 7.5, L, [], 300, { banda: 3 }), 300, `e = ${e}`);
  }
});

test('21.C↑h-4: banda mută oprirea înaintea altei insule cu raza frezei', () => {
  // Ca „o insulă în cale”, cu banda 3: discul se oprește la cel puțin raza + 3 + 0,125 de B, deci cu 3 mai devreme.
  const A = patrat(0, 0, 20, 20), B = patrat(50, -40, 80, 60);
  const l = lungimeCuloar({ x: 23, y: 10 }, { x: 1, y: 0 }, 7.5, A, [B], 300, { banda: 3 });
  assert.ok(l <= 16.5 - 0.125 + 1e-9 && l >= 16.5 - 0.125 - 0.25 - 1e-9, `${l}`);
  // Și ieșirea din insula urechii o ține: în fanta de 16 (sub 2 · (7,5 + 3) + 0,25 = 21,25), discul nu mai iese, deci culoarul
  // se oprește lângă mijlocul ei (x = 18, la 5 de c), nu lângă brațul opus.
  const f = lungimeCuloar({ x: 13, y: 30 }, { x: 1, y: 0 }, 7.5, U(10, 26), [], 300, { banda: 3 });
  assert.ok(f >= 5 - 0.25 - 1e-9 && f <= 5 + 0.25 + 1e-9, `${f}`);
});

test('o insulă mai aproape de ureche decât raza: culoarul are lungimea 0 (rămâne doar discul urechii)', () => {
  const A = patrat(0, 0, 20, 20), B = patrat(27, 0, 40, 20);
  assert.equal(lungimeCuloar({ x: 23, y: 10 }, { x: 1, y: 0 }, 7.5, A, [B], 300), 0);
});

test('o insulă cu gol în jurul urechii (un inel): golul nu e insulă; culoarul merge până la marginea golului, minus raza', () => {
  // A = [0, 20]², ureche la (23, 10), spre +x. Inelul B: afară [-60, 80]², golul [-30, 50]². Discul de 7,5 atinge marginea
  // golului (x = 50) la 50 − 7,5 = 42,5, adică la 19,5 de c. Fără citirea par-impar, B ar fi plin, iar culoarul ar avea 0.
  const A = patrat(0, 0, 20, 20), Bafara = patrat(-60, -60, 80, 80), Bgol = patrat(-30, -30, 50, 50);
  const l = lungimeCuloar({ x: 23, y: 10 }, { x: 1, y: 0 }, 7.5, A, [Bafara, Bgol], 300);
  assert.ok(l <= 19.5 - 0.125 + 1e-9 && l >= 19.5 - 0.375 - 1e-9, `${l}`);
});

test('urechea înăuntrul altei insule (departe de marginile ei): culoarul are 0', () => {
  const A = patrat(0, 0, 20, 20), B = patrat(-100, -100, 200, 200);
  assert.equal(lungimeCuloar({ x: 23, y: 10 }, { x: 1, y: 0 }, 7.5, A, [B], 300), 0);
});

// Urechile golurilor (ADR 0394, întrebarea 8, b; felia 21.C↑l): culoarul pleacă de pe peretele golului spre interiorul lui
// (`dinauntru`): „insula urechii” e tot ce e în afara golului, deci culoarul se oprește înainte ca discul lui să ajungă la
// peretele opus al golului sau la o insulă din gol.
test('gol fără insule (dinăuntru): culoarul se oprește înainte de peretele opus, nu trece în piesă', () => {
  // Golul [0, 40]², urechea la (3, 20), spre +x: discul de 7,5 ar atinge peretele x = 40 la 40 − 7,5 − 3 = 29,5 de c.
  const G = patrat(0, 0, 40, 40);
  const l = lungimeCuloar({ x: 3, y: 20 }, { x: 1, y: 0 }, 7.5, G, [], 300, { dinauntru: true });
  assert.ok(l <= 29.5 - 0.125 + 1e-9 && l >= 29.5 - 0.125 - 0.25 - 1e-9, `${l}`);
});

test('gol cu o insulă în cale (dinăuntru): culoarul se oprește cu discul la cel puțin raza de ea', () => {
  // Insula [20, 25] × [15, 25]: discul o atinge la 20 − 7,5 − 3 = 9,5 de c.
  const G = patrat(0, 0, 40, 40), B = patrat(20, 15, 25, 25);
  const l = lungimeCuloar({ x: 3, y: 20 }, { x: 1, y: 0 }, 7.5, G, [B], 300, { dinauntru: true });
  assert.ok(l <= 9.5 - 0.125 + 1e-9 && l >= 9.5 - 0.125 - 0.25 - 1e-9, `${l}`);
});

test('gol îngust (dinăuntru): discul nu iese de lângă perete, iar culoarul nu trece prin peretele opus', () => {
  // Golul [0, 12] × [0, 40] e mai îngust decât 2 · (7,5 + 0,125): discul nu iese niciodată de lângă pereți; culoarul se oprește
  // când discul se apropie de peretele opus mai mult decât de cel de plecare.
  const G = patrat(0, 0, 12, 40);
  const l = lungimeCuloar({ x: 3, y: 20 }, { x: 1, y: 0 }, 7.5, G, [], 300, { dinauntru: true });
  assert.ok(l <= 6 + 1e-9, `${l}`);
});

test('gol (dinăuntru), cu urechea în afara lui: culoarul are 0 (nu pleacă prin piesă)', () => {
  const G = patrat(0, 0, 40, 40);
  assert.equal(lungimeCuloar({ x: -3, y: 20 }, { x: 1, y: 0 }, 7.5, G, [], 300, { dinauntru: true }), 0);
});
