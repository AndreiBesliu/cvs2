/**
 * Felia 10.9↑g-6 (recenzia lui 10.9↑g-4, pre-existent): condiția c a intrărilor (ADR 0030 §3 c) promite „măcar 1 mm de
 * material între cele două fante”. Fanta intrării e lată cât freza ei, iar a buclei vecine cât freza aceleia, deci pragul
 * dintre trasee e (D + D_buclei) / 2 + 1, nu D + 1: cu o vecină mai groasă, D + 1 lăsa fantele să se suprapună.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { programDinDocument } from '../../src/cam/job.ts';
import type { Document } from '../../src/model/document.ts';
import { alegerileAcceptate, buclaAnalitica, candidatii, incapeTot, lumea, parteDeseu, semicercul, type Lumea } from '../oracles/intrari.ts';
import { regiuneDinDocument } from '../oracles/regiune.ts';
import { docDin, ID } from './ajutor-document.ts';

/**
 * A, un dreptunghi 30 × 60 la (2; 20), exterior, cu Ø3, urechi și intrări cu raza 3; B, același la (48; 20), exterior, cu
 * Ø12 și urechi de 16 mm. Traseul lui A trece pe dreapta la x = 33,5, al lui B pe stânga la x = 42.
 */
function documentAB(xB = 48): Document {
  const d = docDin({ latime: 120, inaltime: 100, grosime: 12 },
    { id: 'A', forma: { tip: 'dreptunghi', latime: 30, inaltime: 60, razaColt: 0 }, matrice: { ...ID, e: 2, f: 20 } },
    { id: 'B', forma: { tip: 'dreptunghi', latime: 30, inaltime: 60, razaColt: 0 }, matrice: { ...ID, e: xB, f: 20 } });
  return {
    ...d,
    piese: d.piese.map((p) => ({
      ...p,
      operatii: p.operatii.map((o) => p.id === 'A'
        ? { ...o, latura: 'exterior' as const, adancime: 12, pas: 6, scula: { ...o.scula, diametru: 3, numar: 1 }, urechi: { numar: 2, latime: 8, grosime: 2 }, intrari: { raza: 3 } }
        : { ...o, latura: 'exterior' as const, adancime: 12, pas: 6, scula: { ...o.scula, diametru: 12, numar: 2 }, urechi: { numar: 2, latime: 16, grosime: 2 } }),
    })),
  };
}

test('felia 10.9↑g-6: lângă o vecină cu freza mai groasă, intrarea lasă 1 mm de material între fante (pe hârtie, prin oracol)', () => {
  const doc = documentAB();
  const reg = regiuneDinDocument(doc as unknown as Parameters<typeof regiuneDinDocument>[0]);
  const iA = reg.inele.findIndex((x) => x.idLume === 'A/A');
  const drumB = reg.taieturi.get('B/B')?.contur?.drumIdeal(6, 'exterior');
  assert.ok(iA >= 0 && drumB);
  const sens = doc.piese.find((p) => p.id === 'A')?.operatii[0]?.sens ?? 'urcare';
  const parte = parteDeseu(sens);
  // Lumea lui A (Ø3), cu bucla cu urechi a lui B tăiată cu Ø12; fără `D` pe ea, pragul ar fi cel vechi, D + 1 = 4.
  const lume = (cuD: boolean): Lumea => ({ W: 120, H: 100, D: 3, urechite: [{ id: 'B/B', latura: 'exterior', drum: drumB, ...(cuD ? { D: 12 } : {}) }] });
  const judeca = (p0: { x: number; y: number }, t0: { x: number; y: number }, cuD: boolean) =>
    incapeTot(reg, iA, semicercul(p0, t0, parte, 3).arc, 1.5, lume(cuD), [], 'A/A', 'exterior', false).verdict;
  // Bucla merge pe dreapta în jos, pe sus spre dreapta (sensul operației), deci deșeul e în afara lui A.
  // Mijlocul laturii din dreapta (33,5; 50), în jos: semicercul ajunge la x = 36,5, la 5,5 mm de traseul lui B. Peste
  // pragul vechi (4), sub cel nou ((3 + 12) / 2 + 1 = 8,5): fanta intrării (până la 38) ar intra 2 mm în a lui B (de la 36).
  assert.equal(judeca({ x: 33.5, y: 50 }, { x: 0, y: -1 }, false), 'da', 'cu pragul vechi, intrarea din dreapta trecea');
  assert.equal(judeca({ x: 33.5, y: 50 }, { x: 0, y: -1 }, true), 'nu');
  // Mijlocul laturii de sus (17; 81,5): semicercul, cu centrul în (17; 84,5), e la peste 20 mm de B.
  assert.equal(judeca({ x: 17, y: 81.5 }, { x: 1, y: 0 }, true), 'da');
  assert.deepEqual(semicercul({ x: 17, y: 81.5 }, { x: 1, y: 0 }, parte, 3).C, { x: 17, y: 84.5 }, 'centrul semicercului de sus, ca în program');

  // Programul: intrarea lui A pornește de pe latura de sus, nu din dreapta (unde pornea înainte, cu A în 36,5; 53).
  const j = programDinDocument(doc);
  assert.ok(j.ok, j.ok ? '' : j.motiv);
  if (!j.ok) return;
  const m = j.program.miscari;
  const i = m.findIndex((x) => x.tip === 'eticheta' && x.element === 'A/A');
  const rapid = m.slice(i).find((x) => x.tip === 'rapida' && 'la' in x && x.la.X !== undefined);
  const arc = m.slice(i).find((x) => x.tip === 'arc');
  assert.ok(rapid && 'la' in rapid && arc && arc.tip === 'arc');
  assert.deepEqual([rapid.la.X, rapid.la.Y], [14, 84.5]);
  assert.deepEqual([arc.la.X, arc.la.Y, arc.centru.x, arc.centru.y], [17, 81.5, 17, 84.5]);
});

test('felia 10.9↑g-6: cu freze egale, pragul rămâne exact D + 1 (aceleași programe)', () => {
  // (D + D) / 2 e chiar D în virgulă mobilă (dublarea și înjumătățirea sunt exacte), deci cu freze egale nimic nu se mută;
  // corpusul CAM și aurul plăcilor o cer octet cu octet. Aici, la orice diametru al probei: A și B cu aceeași freză.
  for (const D of [3, 6, 6.35, 12, 3.175, 0.8]) assert.equal((D + D) / 2, D);
  const d = documentAB();
  const egal: Document = { ...d, piese: d.piese.map((p) => ({ ...p, operatii: p.operatii.map((o) => ({ ...o, scula: { ...o.scula, diametru: 3, numar: 1 } })) })) };
  const j = programDinDocument(egal);
  assert.ok(j.ok, j.ok ? '' : j.motiv);
  if (!j.ok) return;
  const m = j.program.miscari;
  const i = m.findIndex((x) => x.tip === 'eticheta' && x.element === 'A/A');
  const rapid = m.slice(i).find((x) => x.tip === 'rapida' && 'la' in x && x.la.X !== undefined);
  assert.ok(rapid && 'la' in rapid);
  // Cu B tăiat tot cu Ø3, traseul lui B e la x = 46,5: intrarea din dreapta (până la 36,5) are 10 mm, peste D + 1 = 4.
  assert.deepEqual([rapid.la.X, rapid.la.Y], [36.5, 53]);
});

test('felia 10.9↑g-6: pragul nu e mai strict decât cere 1 mm de material (nici cea mai groasă freză, nici doar a vecinei)', () => {
  // B mutat cu 4,5 mm la dreapta: traseul lui e la x = 46,5, iar intrarea din dreapta a lui A (până la 36,5) la 10 mm de el.
  // Peste (3 + 12) / 2 + 1 = 8,5: intrarea rămâne în dreapta. Cu pragul pe freza cea mai groasă (12 + 1 = 13), s-ar muta.
  const j = programDinDocument(documentAB(52.5));
  assert.ok(j.ok, j.ok ? '' : j.motiv);
  if (!j.ok) return;
  const m = j.program.miscari;
  const i = m.findIndex((x) => x.tip === 'eticheta' && x.element === 'A/A');
  const rapid = m.slice(i).find((x) => x.tip === 'rapida' && 'la' in x && x.la.X !== undefined);
  assert.ok(rapid && 'la' in rapid);
  assert.deepEqual([rapid.la.X, rapid.la.Y], [36.5, 53]);
});

test('felia 10.9↑g-6: la 8 mm de traseul vecinei, sub (3 + 12) / 2 + 1, intrarea tot se mută: 1 mm de material, nu mai puțin', () => {
  // B mutat cu 2,5 mm la dreapta: traseul lui e la x = 44,5, intrarea din dreapta a lui A la 8 mm de el. Între fante ar
  // rămâne 8 − 1,5 − 6 = 0,5 mm, sub 1 mm, deci intrarea pornește de pe latura de sus. Fără 1 mm (pragul 7,5), ar rămâne.
  const j = programDinDocument(documentAB(50.5));
  assert.ok(j.ok, j.ok ? '' : j.motiv);
  if (!j.ok) return;
  const m = j.program.miscari;
  const i = m.findIndex((x) => x.tip === 'eticheta' && x.element === 'A/A');
  const rapid = m.slice(i).find((x) => x.tip === 'rapida' && 'la' in x && x.la.X !== undefined);
  assert.ok(rapid && 'la' in rapid);
  assert.deepEqual([rapid.la.X, rapid.la.Y], [14, 84.5]);
});

test('felia 10.9↑g-6: alegerea oracolului intrărilor: cel vechi (un singur D pe foaie) refuză programul, cel nou îl primește', () => {
  // Oracolul vechi socotește bucla lui B cu raza lui A (1,5) și pragul D + 1 = 4: alege intrarea din dreapta. Cel nou ia
  // bucla lui B cu raza ei (6) și pragul (3 + 12) / 2 + 1 = 8,5: alege latura de sus, ca programul.
  const doc = documentAB();
  const reg = regiuneDinDocument(doc as unknown as Parameters<typeof regiuneDinDocument>[0]);
  const iA = reg.inele.findIndex((x) => x.idLume === 'A/A');
  const drumB = reg.taieturi.get('B/B')?.contur?.drumIdeal(6, 'exterior');
  const sens = doc.piese.find((p) => p.id === 'A')?.operatii[0]?.sens ?? 'urcare';
  const b = buclaAnalitica(reg, iA, 'exterior', 1.5, sens);
  assert.ok(iA >= 0 && drumB && b);
  const vechi = lumea(reg, { latime: 120, inaltime: 100 }, 3);
  const nou: Lumea = { ...vechi, urechite: vechi.urechite.map((u) => (u.id === 'B/B' ? { ...u, drum: drumB, D: 12 } : u)) };
  // A are urechi: bucla ei se sare o dată, iar coloanele urechilor ei proprii se judecă (ADR 0031, precizarea din 10.10).
  const proprii = { numar: 2, latime: 8, grosime: 2 };
  const alege = (l: Lumea) => alegerileAcceptate((a) => incapeTot(reg, iA, a, 1.5, l, b, 'A/A', 'exterior', true, proprii).verdict, 3, parteDeseu(sens), candidatii(b));
  const av = alege(vechi), an = alege(nou);
  assert.equal(av.length, 1);
  assert.equal(an.length, 1);
  assert.deepEqual(av[0] && [av[0].p0.x, av[0].p0.y, av[0].rho], [33.5, 50, 3], 'oracolul vechi: intrarea din dreapta, deci refuză programul');
  assert.deepEqual(an[0] && [an[0].p0.x, an[0].p0.y, an[0].rho], [17, 81.5, 3], 'oracolul nou: latura de sus, ca programul');
});
