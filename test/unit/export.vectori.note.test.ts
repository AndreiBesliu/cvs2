/**
 * Notele operațiilor și găurile numărate în exportul vectorilor (ADR 0332, felia 10.4↑z-6), pe hârtie. Fără note (sau cu
 * lista goală), fișierele de până acum, octet cu octet, în toate cele patru formate. Cu ele, pe stratul cotelor (numele,
 * culoarea și grosimea din Setări), aceleași entități ca în raportul foilor (`entitatiNote`): nota ca text deasupra piesei,
 * găurile cu săgeata, umărul și textul; în DXF, textele sunt MTEXT; în PDF și EPS, un semn pe care Helvetica nu-l are se
 * spune lipsă.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './limbi.ts';
import { exportaVectori, type NoteCerute } from '../../src/io/exportVectori.ts';
import type { NotaRaport } from '../../src/io/raportCote.ts';
import { CORPUS_CAM } from './ajutor-corpus-cam.ts';

const caz = CORPUS_CAM.find((c) => c.id === 'placa-01');
if (!caz) throw new Error('placa 1');
const doc = caz.doc;
const NOTA: NotaRaport = { fel: 'nota', cutie: { minX: 20, minY: 20, maxX: 120, maxY: 80 }, text: 'Exterior 3 mm' };
const GAURI: NotaRaport = { fel: 'gauri', centru: { x: 70, y: 50 }, raza: 15, text: '2× Ø30 adânc 8 mm' };
const STRAT = { nume: 'DIM_1', culoare: '#ff8800', grosime: 0.25 };
const note = (n: readonly NotaRaport[]): NoteCerute => ({ note: n, inaltime: 3.5, strat: STRAT });
const FORMATE = ['dxf', 'svg', 'pdf', 'eps'] as const;

test('fără note, sau cu lista goală: fișierul de până acum, octet cu octet, în fiecare format', () => {
  for (const f of FORMATE) {
    const azi = exportaVectori(doc, 0, f, true);
    const gol = exportaVectori(doc, 0, f, true, undefined, note([]));
    assert.equal(gol.text, azi.text, f);
    assert.equal(gol.note, 0, f);
  }
});

test('DXF: cele două texte ca MTEXT pe stratul cotelor, cu săgeata găurilor; trei entități în plus, un strat în plus', () => {
  const azi = exportaVectori(doc, 0, 'dxf', true);
  const x = exportaVectori(doc, 0, 'dxf', true, undefined, note([NOTA, GAURI]));
  assert.equal(x.note, 2);
  assert.equal(x.entitati, azi.entitati + 3);
  assert.equal(x.straturi, azi.straturi + 1);
  assert.equal(x.text.match(/\nMTEXT\r?\n/g)?.length, 2);
  assert.ok(x.text.includes('Exterior 3 mm'));
  assert.ok(x.text.includes('2\\U+00D7 \\U+00D830 ad\\U+00E2nc 8 mm'));
  assert.ok(x.text.includes('\nDIM_1\r\n') || x.text.includes('\nDIM_1\n'));
  assert.deepEqual(x.lipsa, []);
});

test('SVG: textele scrise, stratul cu culoarea din Setări', () => {
  const x = exportaVectori(doc, 0, 'svg', true, undefined, note([NOTA, GAURI]));
  assert.ok(x.text.includes('>Exterior 3 mm<'));
  assert.ok(x.text.includes('>2&#215; &#216;30 ad&#226;nc 8 mm<'));
  assert.ok(x.text.includes('#ff8800'));
  assert.deepEqual(x.lipsa, []);
});

test('PDF și EPS: â, î, ă, ș, ț au loc (felia 10.4↑z-7: ă, ș, ț pe codurile 128–133, în codarea fontului); în DXF și SVG, nimic lipsă', () => {
  const ș: NotaRaport = { ...NOTA, text: 'Ștanțare 3 mm' };
  for (const f of ['pdf', 'eps'] as const) {
    const x = exportaVectori(doc, 0, f, true, undefined, note([ș]));
    assert.deepEqual(x.lipsa, [], f);
    assert.ok(x.text.includes('(\\203tan\\204are 3 mm)'), f);
    const g = exportaVectori(doc, 0, f, true, undefined, note([GAURI]));
    assert.deepEqual(g.lipsa, [], f);
    assert.ok(g.text.includes('(2\\327 \\33030 ad\\342nc 8 mm)'), f);
  }
  for (const f of ['dxf', 'svg'] as const) assert.deepEqual(exportaVectori(doc, 0, f, true, undefined, note([ș])).lipsa, [], f);
});

test('PDF: pagina se lărgește cât ies notele din foaie (ca la cote; SVG-ul rămâne cât foaia)', () => {
  const sus: NotaRaport = { ...NOTA, cutie: { minX: 20, minY: 20, maxX: 120, maxY: 400 } };
  const cutie = (t: string): number[] => (t.match(/MediaBox \[([^\]]+)\]/)?.[1] ?? '').trim().split(/\s+/).map(Number);
  const azi = cutie(exportaVectori(doc, 0, 'pdf', true).text);
  const cu = cutie(exportaVectori(doc, 0, 'pdf', true, undefined, note([sus])).text);
  assert.equal(cu.length, 4);
  const K = 72 / 25.4;
  assert.ok((cu[3]! - cu[1]!) / K >= 400 + 0.6 * 3.5 + 3.5 - 1e-6, String(cu));
  assert.ok(cu[3]! - cu[1]! > azi[3]! - azi[1]!);
});

test('codarea cu literele românești: doar când un text le folosește (felia 10.4↑z-7)', () => {
  const pdf = (n: readonly NotaRaport[]): string => exportaVectori(doc, 0, 'pdf', true, undefined, note(n)).text;
  const eps = (n: readonly NotaRaport[]): string => exportaVectori(doc, 0, 'eps', true, undefined, note(n)).text;
  const cu: NotaRaport = { ...NOTA, text: 'Găurire · Teșire · ȘȚĂ · şţ' };
  assert.ok(pdf([cu]).includes('/Encoding << /Type /Encoding /BaseEncoding /WinAnsiEncoding /Differences [128 /abreve /Abreve /scommaaccent /Scommaaccent /tcommaaccent /Tcommaaccent] >>'));
  assert.ok(eps([cu]).includes('/Encoding ISOLatin1Encoding 256 array copy dup 128 /abreve put dup 129 /Abreve put dup 130 /scommaaccent put dup 131 /Scommaaccent put dup 132 /tcommaaccent put dup 133 /Tcommaaccent put def'));
  // Sedila se scrie ca virgulă: ş și ţ pe codurile lui ș și ț.
  assert.ok(pdf([cu]).includes('\\202\\204)'));
  // â, î și majusculele lor stau pe codurile lor din WinAnsi / ISOLatin1 (226, 238, 194, 206), nu pe 128–133: singure, nu
  // cer codarea; Ș majuscul își are codul lui (131 = /Scommaaccent), lângă ele.
  const ai: NotaRaport = { ...NOTA, text: 'âîÂÎ' };
  for (const f of [pdf, eps]) {
    const x = f([ai]);
    assert.ok(x.includes('(\\342\\356\\302\\316)') && !x.includes('Differences') && !x.includes('256 array copy'));
  }
  const aiS: NotaRaport = { ...NOTA, text: 'âîÂÎȘ' };
  for (const f of [pdf, eps]) assert.ok(f([aiS]).includes('(\\342\\356\\302\\316\\203)'));
  assert.ok(pdf([aiS]).includes('/Differences [128 /abreve /Abreve /scommaaccent /Scommaaccent'));
  assert.ok(eps([aiS]).includes('dup 131 /Scommaaccent put'));
  // Un text doar cu ă (codul 128, primul): tot cere codarea.
  const doarA: NotaRaport = { ...NOTA, text: 'Textură 2 mm' };
  assert.ok(pdf([doarA]).includes('/Differences [128 /abreve'));
  assert.ok(eps([doarA]).includes('dup 128 /abreve put'));
  for (const f of [pdf, eps]) {
    const fara = f([NOTA, GAURI]);
    assert.ok(!fara.includes('Differences') && !fara.includes('256 array copy'));
  }
  assert.ok(pdf([NOTA]).includes('/Encoding /WinAnsiEncoding'));
  assert.ok(eps([NOTA]).includes('/Encoding ISOLatin1Encoding def'));
});
