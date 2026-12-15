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
  // Fanta x = 10…20 (sub 2 · raza + pas = 15,25): discul nu iese niciodată din insula urechii. Urechea la x = 13, spre +x:
  // distanța la insulă crește până la mijlocul fantei (x = 15, la 2 de c), apoi scade. Culoarul se oprește acolo, deci
  // discul lui nu intră în brațul drept mai adânc decât intră discul urechii în brațul stâng (raza − 3).
  const l = lungimeCuloar({ x: 13, y: 30 }, { x: 1, y: 0 }, 7.5, U(10, 20), [], 300);
  assert.ok(l <= 2 + 1e-9 && l >= 2 - 0.25 - 1e-9, `${l}`);
  // Aceeași fantă cu o freză Ø10 (raza 11,5; pragul 23,25): tot la mijloc.
  const l10 = lungimeCuloar({ x: 15, y: 30 }, { x: 1, y: 0 }, 11.5, U(10, 30), [], 400);
  assert.ok(l10 <= 5 + 1e-9 && l10 >= 5 - 0.25 - 1e-9, `${l10}`);
});

test('insula proprie, fanta de 16 (peste 2 · raza + pas): discul iese, apoi se oprește înaintea brațului opus', () => {
  const l = lungimeCuloar({ x: 13, y: 30 }, { x: 1, y: 0 }, 7.5, U(10, 26), [], 300);
  assert.ok(l <= 26 - 7.625 - 13 + 1e-9 && l >= 26 - 7.625 - 13 - 0.25 - 1e-9, `${l}`);
});

test('insula proprie, culoarul de-a lungul fantei: distanța rămâne aceeași între brațe, iar culoarul iese pe gura ei', () => {
  // Urechea pe fundul U-ului, între brațe (q = (15, 10), c = (15, 13)), spre +y. Distanța crește până la 5 (jumătatea
  // fantei), rămâne 5 până la gura ei (y = 50), apoi crește iar: nicio apropiere de insulă, deci culoarul merge cât L.
  assert.equal(lungimeCuloar({ x: 15, y: 13 }, { x: 0, y: 1 }, 7.5, U(10, 20), [], 300), 300);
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
