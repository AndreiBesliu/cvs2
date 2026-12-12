/**
 * Notele operațiilor și găurile numărate în raportul foilor (ADR 0332, răspunsul 3a; felia 10.4↑z-5), pe hârtie. Fără note
 * (sau cu lista goală), desenul de până acum, octet cu octet. Cu ele, pe stratul cotelor, la înălțimea cifrelor raportului:
 * nota deasupra piesei, centrată la 0,6 · h de latura de sus; la găuri, săgeata din cerc la 45°, umărul de h / 2 și textul
 * care începe la 0,7 · h după cotul săgeții.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './limbi.ts';
import { entitatiNote, laturaRaport, PARTE_CIFRE_RAPORT, svgFoaieRaport, type NotaRaport } from '../../src/io/raportCote.ts';
import { inHelvetica, marimeHelvetica } from '../../src/io/helvetica.ts';
import { STIL_IMPLICIT } from '../../src/model/desenCota.ts';
import { CORPUS_CAM } from './ajutor-corpus-cam.ts';

const caz = CORPUS_CAM.find((c) => c.id === 'placa-01');
if (!caz) throw new Error('placa 1');
const NOTA: NotaRaport = { fel: 'nota', cutie: { minX: 20, minY: 20, maxX: 120, maxY: 80 }, text: 'Exterior 3 mm' };
const GAURI: NotaRaport = { fel: 'gauri', centru: { x: 70, y: 50 }, raza: 15, text: '2× Ø30 adânc 8 mm' };

test('fără note, sau cu lista goală: desenul de până acum, octet cu octet', () => {
  const azi = svgFoaieRaport(caz.doc, 0);
  assert.equal(svgFoaieRaport(caz.doc, 0, undefined, { note: [], stil: STIL_IMPLICIT, culoare: '#ab1234' }), azi);
});

test('nota: textul centrat deasupra piesei, la 0,6 · h; cutia cât textul', () => {
  const h = 5;
  const { entitati, cutie } = entitatiNote([NOTA], h);
  assert.equal(entitati.length, 1);
  const e = entitati[0]!;
  assert.ok(e.fel === 'text');
  assert.equal(e.strat, 'COTE');
  assert.equal(e.text, 'Exterior 3 mm');
  assert.deepEqual(e.p, { x: 70, y: 83 });
  assert.equal(e.inaltime, 5);
  const w = (inHelvetica('Exterior 3 mm').latime / 1000) * marimeHelvetica(5);
  assert.ok(cutie);
  assert.ok(Math.abs(cutie.minX - (70 - w / 2)) < 1e-9 && Math.abs(cutie.maxX - (70 + w / 2)) < 1e-9);
  assert.equal(cutie.minY, 83);
  assert.equal(cutie.maxY, 88);
});

test('găurile: săgeata din cerc la 45°, umărul, textul după cot', () => {
  const h = 4, u = Math.SQRT1_2;
  const { entitati, cutie } = entitatiNote([GAURI], h);
  assert.equal(entitati.length, 2);
  const [l, tx] = entitati;
  assert.ok(l?.fel === 'polilinie' && tx?.fel === 'text');
  assert.equal(l.inchis, false);
  const a = { x: 70 + 15 * u, y: 50 + 15 * u }, b = { x: 70 + 19 * u, y: 50 + 19 * u };
  const v = l.varfuri;
  assert.equal(v.length, 3);
  for (const [q, p] of [[v[0]!, a], [v[1]!, b], [v[2]!, { x: b.x + 2, y: b.y }]] as const) {
    assert.ok(Math.abs(q.x - p.x) < 1e-9 && Math.abs(q.y - p.y) < 1e-9 && q.bulge === 0);
  }
  const w = (inHelvetica(GAURI.text).latime / 1000) * marimeHelvetica(4);
  assert.ok(Math.abs(tx.p.x - (b.x + 2.8 + w / 2)) < 1e-9, 'textul începe la 0,7 · h după cot');
  assert.ok(Math.abs(tx.p.y - (b.y - 1.4)) < 1e-9);
  assert.ok(cutie && Math.abs(cutie.maxX - (b.x + 2.8 + w)) < 1e-9 && Math.abs(cutie.minX - a.x) < 1e-9);
});

test('pe desenul foii: textele pe stratul cotelor, cu culoarea dată, la înălțimea cifrelor raportului; pagina le cuprinde', () => {
  const svg = svgFoaieRaport(caz.doc, 0, undefined, { note: [NOTA, GAURI], stil: STIL_IMPLICIT, culoare: '#ab1234' });
  assert.notEqual(svg, svgFoaieRaport(caz.doc, 0));
  assert.match(svg, /#ab1234/);
  assert.match(svg, />Exterior 3 mm</);
  assert.match(svg, />2&#215; &#216;30 ad&#226;nc 8 mm</);
  // Cifrele raportului: cel puțin a 60-a parte din latura mare a foii (aici, mai mari decât 3,5 mm).
  const h = Math.max(STIL_IMPLICIT.inaltime, laturaRaport(caz.doc, 0) / PARTE_CIFRE_RAPORT);
  const marime = marimeHelvetica(h).toFixed(6).replace(/\.?0+$/, '');
  assert.match(svg, new RegExp(`font-size="${marime.replace('.', '\\.')}"`));
});
