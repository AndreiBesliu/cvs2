/**
 * Notele operațiilor ca trăsături în exportul vectorilor (ADR 0332, felia 10.4↑z-8), pe hârtie. Fără `trasaturi`, textele
 * de până acum (MTEXT, `<text>`, Helvetica), octet cu octet. Cu ele, fiecare notă e făcută din trăsăturile fontului cu o
 * singură linie (Relief SingleLine, cel al cifrelor cotelor): nicio entitate `text`, niciun font în fișier, aceleași
 * trăsături în fiecare format, puse în locul textului (mijlocul bazei, deasupra piesei; la găuri, după umăr), ă, ș, ț și Ø
 * desenate (fontul le are), iar un semn pe care fontul nu-l are, spus lipsă.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import './limbi.ts';
import { exportaVectori, type NoteCerute } from '../../src/io/exportVectori.ts';
import { entitatiNote, type NotaRaport } from '../../src/io/raportCote.ts';
import { citesteFont } from '../../src/text/font.ts';
import { cifreDinFont } from '../../src/text/cifreCote.ts';
import { CORPUS_CAM } from './ajutor-corpus-cam.ts';

const r = citesteFont(new Uint8Array(readFileSync(new URL('../../public/fonturi/relief-singleline.ttf', import.meta.url))));
if (!r.ok) throw new Error('fontul cifrelor');
const TRASATURI = cifreDinFont(r.font);
const caz = CORPUS_CAM.find((c) => c.id === 'placa-01');
if (!caz) throw new Error('placa 1');
const doc = caz.doc;
const NOTA: NotaRaport = { fel: 'nota', cutie: { minX: 20, minY: 20, maxX: 120, maxY: 80 }, text: 'Degroșare 3 mm' };
const GAURI: NotaRaport = { fel: 'gauri', centru: { x: 70, y: 50 }, raza: 15, text: '2× Ø30 adânc 8 mm' };
const STRAT = { nume: 'DIM_1', culoare: '#ff8800', grosime: 0.25 };
const H = 3.5;
const text = (n: readonly NotaRaport[]): NoteCerute => ({ note: n, inaltime: H, strat: STRAT });
const linii = (n: readonly NotaRaport[]): NoteCerute => ({ ...text(n), trasaturi: TRASATURI });
const FORMATE = ['dxf', 'svg', 'pdf', 'eps'] as const;

test('fără trăsături: fișierul cu notele ca text, neschimbat', () => {
  for (const f of FORMATE) {
    const a = exportaVectori(doc, 0, f, true, undefined, text([NOTA, GAURI]));
    const b = exportaVectori(doc, 0, f, true, undefined, { note: [NOTA, GAURI], inaltime: H, strat: STRAT });
    assert.equal(b.text, a.text, f);
  }
});

test('cu trăsături: nicio entitate text, doar bucăți pe stratul cotelor; ă, ș, ț, Ø și × desenate, nimic lipsă', () => {
  const { entitati, lipsa } = entitatiNote([NOTA, GAURI], H, TRASATURI);
  assert.equal(entitati.filter((e) => e.fel === 'text').length, 0);
  assert.ok(entitati.length > 20, 'literele sunt făcute din multe bucăți');
  assert.ok(entitati.every((e) => e.strat === 'COTE'));
  assert.deepEqual(lipsa, []);
  for (const f of FORMATE) {
    const x = exportaVectori(doc, 0, f, true, undefined, linii([NOTA, GAURI]));
    assert.equal(x.note, 2, f);
    assert.deepEqual(x.lipsa, [], f);
    assert.ok(!x.text.includes('Degro'), `${f}: nici urmă de text`);
  }
  const dxf = exportaVectori(doc, 0, 'dxf', true, undefined, linii([NOTA]));
  assert.equal(dxf.text.match(/\nMTEXT\r?\n/g), null);
  const pdf = exportaVectori(doc, 0, 'pdf', true, undefined, linii([NOTA]));
  assert.ok(!pdf.text.includes('/Helvetica'), 'fără font în PDF');
});

test('nota stă deasupra piesei, centrată pe ea, cu baza la 0,6 h peste cutie și majuscula cât h', () => {
  const { entitati, cutie } = entitatiNote([NOTA], H, TRASATURI);
  const xs: number[] = [], ys: number[] = [];
  for (const e of entitati) {
    if (e.fel === 'polilinie') for (const v of e.varfuri) { xs.push(v.x); ys.push(v.y); }
    else if (e.fel === 'spline') for (const q of e.puncte) { xs.push(q.x); ys.push(q.y); }
  }
  assert.ok(xs.length > 0);
  const mijloc = (Math.min(...xs) + Math.max(...xs)) / 2;
  assert.ok(Math.abs(mijloc - 70) < 0.5, `centrat pe piesă: ${mijloc}`);
  const baza = 80 + H * 0.6;
  assert.ok(Math.min(...ys) > baza - H * 0.4, 'nimic mult sub bază (doar coada lui ș)');
  assert.ok(Math.max(...ys) < baza + H * 1.3, 'nimic mult peste majusculă (doar semnul lui ș)');
  assert.ok(cutie && cutie.minX <= Math.min(...xs) + 1e-9 && cutie.maxX >= Math.max(...xs) - 1e-9, 'cutia cuprinde trăsăturile');
});

test('la găuri, textul începe după umăr, ca la text', () => {
  const { entitati } = entitatiNote([GAURI], H, TRASATURI);
  const umar = entitati[0];
  assert.ok(umar && umar.fel === 'polilinie');
  const capatUmar = Math.max(...umar.varfuri.map((v) => v.x));
  let minX = Infinity;
  for (const e of entitati.slice(1)) {
    if (e.fel === 'polilinie') for (const v of e.varfuri) minX = Math.min(minX, v.x);
    else if (e.fel === 'spline') for (const q of e.puncte) minX = Math.min(minX, q.x);
  }
  assert.ok(minX > capatUmar, `textul după umăr: ${minX} > ${capatUmar}`);
  assert.ok(minX < capatUmar + H, 'dar aproape de el');
});

test('un semn pe care fontul nu-l are e spus lipsă', () => {
  const { lipsa } = entitatiNote([{ ...NOTA, text: 'Gaură ⌀ 3' }], H, TRASATURI);
  assert.deepEqual(lipsa, ['⌀']);
  for (const f of FORMATE) assert.deepEqual(exportaVectori(doc, 0, f, true, undefined, linii([{ ...NOTA, text: 'Gaură ⌀ 3' }])).lipsa, ['⌀'], f);
});
