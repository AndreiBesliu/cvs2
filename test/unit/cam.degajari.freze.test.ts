/**
 * Felia 10.9↑g-7 (ADR 0032 §5 a): o degajare stă la cel puțin (D + D_buclei) / 2 + 1 mm de traseul altei bucle, ca între
 * crestătură și fanta vecină să rămână 1 mm de material și când frezele diferă. Înainte, pragul era D + 1, cu D freza
 * degajării: lângă o vecină mai groasă, crestătura intra în fanta ei.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { programDinDocument } from '../../src/cam/job.ts';
import type { Document } from '../../src/model/document.ts';
import { docDin, ID } from './ajutor-document.ts';
import { judecaFoaia } from '../oracles/degajari.ts';
import { regiuneDinDocument } from '../oracles/regiune.ts';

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

test('felia 10.9↑g-7: lângă o buclă Ø12, degajările Ø3 țin 1 mm de material, deci pragul e (3 + 12) / 2 + 1 = 8,5', () => {
  // xB = 43: E la 43 − 6 − 30,9393 = 6,06 mm de traseul lui B. Peste pragul vechi (4), sub cel nou: crestătura (până la
  // 6,06 − 1,5 = 4,56 de traseu) ar intra 1,44 mm în fanta lui B (lată de 6 de o parte). Se omit colțurile din dreapta.
  assert.deepEqual(omise(43, 12), DREAPTA);
  // xB = 45: la 8,06 mm, între (3 + 12) / 2 = 7,5 și 8,5: între fante ar rămâne 0,56 mm, sub 1. Tot omise.
  assert.deepEqual(omise(45, 12), DREAPTA);
  // xB = 46: la 9,06 mm, peste 8,5: degajările rămân (pragul nu e cel al frezei celei mai groase, 13, nici doar al vecinei).
  assert.deepEqual(omise(46, 12), []);
});

test('felia 10.9↑g-7: cu freze egale, pragul degajărilor rămâne D + 1 (ca înainte)', () => {
  // B tăiat tot cu Ø3, la 43: traseul lui e la 41,5, deci E la 10,56 mm, peste D + 1 = 4. La 36: la 3,56, sub 4: omise.
  assert.deepEqual(omise(43, 3), []);
  assert.deepEqual(omise(36, 3), DREAPTA);
});

test('felia 10.9↑g-7: între degajările a două bucle cu freze diferite, tot (D_A + D_B) / 2 + 1, nu freza fiecăreia', () => {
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

/**
 * Felia 10.9↑g-7, cazul recenziei lui g-6: B, o piesă 60 × 60 la (10; 10), tăiată pe exterior cu freza dată și cu urechi
 * (marginea din dreapta la x = 70, traseul la 70 + D_B / 2); A, o gaură 20 × 20 în ea, tăiată pe interior cu Ø3 și
 * dog-bone, cu peretele `perete` până la marginea lui B. Colțul din dreapta-sus al găurii e V = (70 − perete; 50); E =
 * V − (1,5/√2)(1; 1), iar discul degajării ajunge la x = V.x + 1,5 − 1,5/√2 = 70 − perete + 0,4393.
 */
function documentGauraInB(perete: number, dB: number): Document {
  const xA = 70 - perete - 20;
  const d = docDin({ latime: 120, inaltime: 100, grosime: 12 },
    { id: 'B', forma: { tip: 'dreptunghi', latime: 60, inaltime: 60, razaColt: 0 }, matrice: { ...ID, e: 10, f: 10 } },
    { id: 'A', forma: { tip: 'dreptunghi', latime: 20, inaltime: 20, razaColt: 0 }, matrice: { ...ID, e: xA, f: 30 } });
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

function omiseInB(perete: number, dB: number): string[] {
  const j = programDinDocument(documentGauraInB(perete, dB));
  assert.ok(j.ok, j.ok ? '' : j.motiv);
  if (!j.ok) return [];
  return j.avertismente.filter((a) => a.startsWith('A/A') && a.includes('prea aproape de altă buclă')).map((a) => a.replace(/^.*colțul /, '').replace(/:.*$/, ''));
}

test('felia 10.9↑g-7 (recenzia lui g-6): o gaură Ø3 la 0,3 mm de marginea unei piese tăiate cu Ø12 nu-și străpunge peretele cu degajările', () => {
  const dreapta = (perete: number): string[] => [`(${(70 - perete).toFixed(3)}, 30.000)`, `(${(70 - perete).toFixed(3)}, 50.000)`];
  // Peretele 0,3: discul ar ajunge la x = 70,139, peste marginea piesei (70). E e la 70 + 6 − 68,6393 = 7,36 mm de traseul
  // lui B: peste pragul vechi (D + 1 = 4), deci crestătura trecea; sub (3 + 12) / 2 + 1 = 8,5: acum se omite.
  assert.deepEqual(omiseInB(0.3, 12), dreapta(0.3));
  // 1 mm de material între crestătură și marginea piesei (fanta lui B începe la margine): peretele cel puțin 1,4393.
  assert.deepEqual(omiseInB(1.4, 12), dreapta(1.4), 'peretele 1,4: rămân 0,96 mm, sub 1');
  assert.deepEqual(omiseInB(1.5, 12), [], 'peretele 1,5: rămân 1,06 mm');
  // Același prag față de marginea piesei, oricare ar fi freza lui B: cu Ø3, tot de la 1,4393.
  assert.deepEqual(omiseInB(1.4, 3), dreapta(1.4));
  assert.deepEqual(omiseInB(1.5, 3), []);
});

test('felia 10.9↑g-7: oracolul degajărilor, cu raza frezei fiecărei tăieturi, dă verdictul aplicației (gaura din piesă)', () => {
  for (const dB of [12, 3]) {
    for (const perete of [0.3, 1.4, 1.5, 3]) {
      const reg = regiuneDinDocument(documentGauraInB(perete, dB) as unknown as Parameters<typeof regiuneDinDocument>[0]);
      assert.deepEqual(reg.taieturi.get('B/B')?.diametre?.get('exterior'), [dB], 'diametrul lui B, din document');
      const asteptat = perete < 1.4393 ? 'nu' : 'da';
      // Raza dată oracolului e a porții (a unei bucăți de program pe o freză); fiecare tăietură se judecă totuși cu a ei.
      for (const Rpoarta of [1.5, 6]) {
        const j = judecaFoaia(reg, Rpoarta, { latime: 120, inaltime: 100 }, new Map());
        const dreapta = (j.colturi.get('A/A|interior|0') ?? []).filter((c) => c.V.x > 60);
        assert.equal(dreapta.length, 2, `Ø${dB}, peretele ${perete}, R ${Rpoarta}: colțurile din dreapta ale găurii`);
        for (const c of dreapta) {
          assert.equal(c.verdict, asteptat, `Ø${dB}, peretele ${perete}, R ${Rpoarta}, colțul (${c.V.x}, ${c.V.y}): ${c.motiv}`);
          // E pe hârtie: V − (1,5/√2)(1; 1) pe colțul de sus, cu raza lui A (1,5), nu cu a porții.
          if (c.V.y > 40) assert.ok(Math.abs(c.E.x - (c.V.x - 1.5 / Math.SQRT2)) < 1e-9, `E.x = ${c.E.x}`);
        }
      }
      assert.equal(omiseInB(perete, dB).length, asteptat === 'nu' ? 2 : 0, `Ø${dB}, peretele ${perete}: aplicația`);
    }
  }
});

test('felia 10.9↑g-8: oracolul judecă și candidații altor bucle cu (D + D_buclei) / 2 + 1, nu cu freza candidatului', () => {
  // Documentul testului de mai sus: E_A–E_B = 12,08 mm, peste (3 + 12) / 2 + 1 = 8,5, sub 12 + 1 = 13: niciun colț nu cade.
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
  const reg = regiuneDinDocument(doc as unknown as Parameters<typeof regiuneDinDocument>[0]);
  for (const Rpoarta of [1.5, 6]) {
    const j = judecaFoaia(reg, Rpoarta, { latime: 150, inaltime: 200 }, new Map());
    const toate = [...j.colturi.values()].flat();
    assert.equal(toate.length, 8, 'patru colțuri pe fiecare gaură');
    for (const c of toate) assert.equal(c.verdict, 'da', `R ${Rpoarta}, ${c.id} (${c.V.x}, ${c.V.y}): ${c.motiv}`);
  }
});
