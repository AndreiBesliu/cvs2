/**
 * Felia 10.9↑g-6 (ADR 0032 §5 a): o degajare stă la cel puțin (D + D_buclei) / 2 + 1 mm de traseul altei bucle, ca între
 * crestătură și fanta vecină să rămână 1 mm de material și când frezele diferă. Înainte, pragul era D + 1, cu D freza
 * degajării: lângă o vecină mai groasă, crestătura intra în fanta ei.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { programDinDocument } from '../../src/cam/job.ts';
import type { Document } from '../../src/model/document.ts';
import { docDin, ID } from './ajutor-document.ts';

/**
 * A, o gaură 30 × 60 la (2; 20), tăiată pe interior cu Ø3 și cu degajări dog-bone; B, un dreptunghi 30 × 60 la (xB; 20),
 * tăiat pe exterior cu freza dată, cu urechi. Pe hârtie: colțul din dreapta-sus al găurii e în (32; 80); drumul degajării
 * merge din Q = (30,5; 78,5) spre colț, până în E = (32 − 1,5/√2; 80 − 1,5/√2) = (30,9393; 78,9393), unde discul atinge
 * colțul. Traseul lui B, pe stânga, e la x = xB − D_B / 2; deci E e la xB − D_B / 2 − 30,9393 mm de el (la fel jos).
 */
function documentGauraB(xB: number, dB: number): Document {
  const d = docDin({ latime: 120, inaltime: 100, grosime: 12 },
    { id: 'A', forma: { tip: 'dreptunghi', latime: 30, inaltime: 60, razaColt: 0 }, matrice: { ...ID, e: 2, f: 20 } },
    { id: 'B', forma: { tip: 'dreptunghi', latime: 30, inaltime: 60, razaColt: 0 }, matrice: { ...ID, e: xB, f: 20 } });
  return {
    ...d,
    piese: d.piese.map((p) => ({
      ...p,
      operatii: p.operatii.map((o) => p.id === 'A'
        ? { ...o, latura: 'interior' as const, adancime: 12, pas: 6, scula: { ...o.scula, diametru: 3, numar: 1 }, colturi: { tip: 'dog-bone' as const } }
        : { ...o, latura: 'exterior' as const, adancime: 12, pas: 6, scula: { ...o.scula, diametru: dB, numar: dB === 3 ? 1 : 2 }, urechi: { numar: 2, latime: 16, grosime: 2 } }),
    })),
  };
}

/** Colțurile lui A ale căror degajări se omit „prea aproape de altă buclă”. */
function omise(xB: number, dB: number): string[] {
  const j = programDinDocument(documentGauraB(xB, dB));
  assert.ok(j.ok, j.ok ? '' : j.motiv);
  if (!j.ok) return [];
  return j.avertismente.filter((a) => a.startsWith('A/A') && a.includes('prea aproape de altă buclă')).map((a) => a.replace(/^.*colțul /, '').replace(/:.*$/, ''));
}

const DREAPTA = ['(32.000, 20.000)', '(32.000, 80.000)'];

test('felia 10.9↑g-6: lângă o buclă Ø12, degajările Ø3 țin 1 mm de material, deci pragul e (3 + 12) / 2 + 1 = 8,5', () => {
  // xB = 43: E la 43 − 6 − 30,9393 = 6,06 mm de traseul lui B. Peste pragul vechi (4), sub cel nou: crestătura (până la
  // 6,06 − 1,5 = 4,56 de traseu) ar intra 1,44 mm în fanta lui B (lată de 6 de o parte). Se omit colțurile din dreapta.
  assert.deepEqual(omise(43, 12), DREAPTA);
  // xB = 45: la 8,06 mm, între (3 + 12) / 2 = 7,5 și 8,5: între fante ar rămâne 0,56 mm, sub 1. Tot omise.
  assert.deepEqual(omise(45, 12), DREAPTA);
  // xB = 46: la 9,06 mm, peste 8,5: degajările rămân (pragul nu e cel al frezei celei mai groase, 13, nici doar al vecinei).
  assert.deepEqual(omise(46, 12), []);
});

test('felia 10.9↑g-6: cu freze egale, pragul degajărilor rămâne D + 1 (ca înainte)', () => {
  // B tăiat tot cu Ø3, la 43: traseul lui e la 41,5, deci E la 10,56 mm, peste D + 1 = 4. La 36: la 3,56, sub 4: omise.
  assert.deepEqual(omise(43, 3), []);
  assert.deepEqual(omise(36, 3), DREAPTA);
});

test('felia 10.9↑g-6: între degajările a două bucle cu freze diferite, tot (D_A + D_B) / 2 + 1, nu freza fiecăreia', () => {
  // A ca mai sus (gaura Ø3, colțul din dreapta-sus în V_A = (32; 80), drumul până în E_A = (30,9393; 78,9393)); B, o gaură
  // 30 × 60 la (33; 85), tăiată pe interior cu Ø12 și cu dog-bone: colțul din stânga-jos în V_B = (33; 85), drumul din
  // Q_B = (39; 91) până în E_B = V_B + 6/√2·(1; 1) = (37,2426; 89,2426). Pe hârtie: E_A–E_B = √(6,3033² + 10,3033²) =
  // 12,08 mm, iar E_B e la √(6,7426² + 10,7426²) = 12,68 mm de colțul traseului lui A, (30,5; 78,5). Amândouă peste
  // (3 + 12) / 2 + 1 = 8,5, deci nicio degajare nu se omite. Cu pragul frezei lui B (12 + 1 = 13), ambele ar cădea.
  const d = docDin({ latime: 150, inaltime: 200, grosime: 12 },
    { id: 'A', forma: { tip: 'dreptunghi', latime: 30, inaltime: 60, razaColt: 0 }, matrice: { ...ID, e: 2, f: 20 } },
    { id: 'B', forma: { tip: 'dreptunghi', latime: 30, inaltime: 60, razaColt: 0 }, matrice: { ...ID, e: 33, f: 85 } });
  const doc: Document = {
    ...d,
    piese: d.piese.map((p) => ({
      ...p,
      operatii: p.operatii.map((o) => ({
        ...o, latura: 'interior' as const, adancime: 12, pas: 6, colturi: { tip: 'dog-bone' as const },
        scula: { ...o.scula, diametru: p.id === 'A' ? 3 : 12, numar: p.id === 'A' ? 1 : 2 },
      })),
    })),
  };
  const j = programDinDocument(doc);
  assert.ok(j.ok, j.ok ? '' : j.motiv);
  if (!j.ok) return;
  assert.deepEqual(j.avertismente.filter((a) => a.includes('degajarea omisă')), []);
});
