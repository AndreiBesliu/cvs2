/**
 * Celelalte insule ale discului unei urechi a golului (recenzia lui 21.C↑l, constatarea 1; ADR 0394, 21.C↑l-2), pe hârtie: insula
 * urechii e inelul care ține golul (H, cel mai dinăuntru contur exterior care îl cuprinde) cu golurile lui directe; celelalte
 * insule sunt tot restul, citit par-impar (`inRegiune`). Probele judecă regiunea, nu lista: un punct e pe altă insulă dacă și
 * numai dacă e pe o insulă a feliei care nu e inelul.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { insuleDinAfaraInelului, type ConturInsula } from '../../src/cam/insuleUrechi.ts';
import { inRegiune } from '../../src/geom/distanta.ts';
import type { Contur } from '../../src/geom/contur.ts';

const patrat = (x0: number, y0: number, x1: number, y1: number): Contur => ({
  inchis: true,
  varfuri: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => ({ p: { x: x!, y: y! }, s: { tip: 'L' as const } })),
});
const ext = (id: string, c: Contur): ConturInsula => ({ id, latura: 'exterior', c });
const gol = (id: string, c: Contur): ConturInsula => ({ id, latura: 'interior', c });
/** Pe altă insulă (regiunea par-impar a listei întoarse)? */
const pe = (l: readonly Contur[], x: number, y: number): boolean => inRegiune({ x, y }, l);

test('21.C↑l-2: un inel cu două goluri: discul urechii golului A vede insula din A și pe cea de afară, nu inelul și nici golul B', () => {
  // Inelul H [0, 100]² cu golurile A [10, 40]² și B [60, 90]²; insula I [20, 30]² în A; insula O [110, 130]² afară.
  const H = ext('H', patrat(0, 0, 100, 100)), A = gol('A', patrat(10, 10, 40, 40)), B = gol('B', patrat(60, 60, 90, 90));
  const I = ext('I', patrat(20, 20, 30, 30)), O = ext('O', patrat(110, 110, 130, 130));
  const l = insuleDinAfaraInelului([H, A, B, I, O], 'A', A.c);
  assert.equal(pe(l, 25, 25), true, 'insula din gol');
  assert.equal(pe(l, 120, 120), true, 'insula de afară');
  assert.equal(pe(l, 5, 5), false, 'inelul');
  assert.equal(pe(l, 50, 50), false, 'inelul, între goluri');
  assert.equal(pe(l, 75, 75), false, 'golul B (deșeu, nu insulă)');
  assert.equal(pe(l, 15, 15), false, 'golul A, lângă insulă');
  assert.equal(pe(l, 105, 105), false, 'afară, între inel și insula de afară');
});

test('21.C↑l-2: o insulă cu gol în golul A: golul ei nu e un gol direct al inelului, deci rămâne deșeu', () => {
  // În A [10, 40]²: insula I [14, 36]² cu golul Ig [18, 32]², iar în Ig insula Ii [23, 27]².
  const H = ext('H', patrat(0, 0, 100, 100)), A = gol('A', patrat(10, 10, 40, 40));
  const I = ext('I', patrat(14, 14, 36, 36)), Ig = gol('Ig', patrat(18, 18, 32, 32)), Ii = ext('Ii', patrat(23, 23, 27, 27));
  const l = insuleDinAfaraInelului([H, A, I, Ig, Ii], 'A', A.c);
  assert.equal(pe(l, 16, 16), true, 'insula I');
  assert.equal(pe(l, 20, 20), false, 'golul insulei I');
  assert.equal(pe(l, 25, 25), true, 'insula din golul ei');
  assert.equal(pe(l, 12, 12), false, 'golul A');
  assert.equal(pe(l, 5, 5), false, 'inelul');
});

test('21.C↑l-2: inelul stă el însuși în golul altei insule: rama ei e altă insulă, golul ei nu', () => {
  // Rama E2 [−50, 200]² cu golul G2 [−20, 170]²; în G2, inelul H [0, 100]² cu golul A [10, 40]² și insula O [110, 130]².
  const E2 = ext('E2', patrat(-50, -50, 200, 200)), G2 = gol('G2', patrat(-20, -20, 170, 170));
  const H = ext('H', patrat(0, 0, 100, 100)), A = gol('A', patrat(10, 10, 40, 40)), O = ext('O', patrat(110, 110, 130, 130));
  const l = insuleDinAfaraInelului([E2, G2, H, A, O], 'A', A.c);
  assert.equal(pe(l, -40, -40), true, 'rama');
  assert.equal(pe(l, -10, -10), false, 'golul ramei');
  assert.equal(pe(l, 5, 5), false, 'inelul');
  assert.equal(pe(l, 120, 120), true, 'insula din golul ramei');
  assert.equal(pe(l, 25, 25), false, 'golul A');
});

test('21.C↑l-2: același contur cu două profile (același element) și un element compus nu sunt alte insule', () => {
  // Al doilea profil pe conturul inelului (același id) și golul A cu încă un contur al aceluiași element (A2).
  const H = ext('H', patrat(0, 0, 100, 100)), H2 = ext('H', patrat(0, 0, 100, 100)), A = gol('A', patrat(10, 10, 40, 40));
  const A2 = gol('A', patrat(60, 60, 90, 90)), O = ext('O', patrat(110, 110, 130, 130));
  const l = insuleDinAfaraInelului([H, H2, A, A2, O], 'A', A.c);
  assert.equal(pe(l, 5, 5), false, 'inelul');
  assert.equal(pe(l, 75, 75), false, 'celălalt gol al aceluiași element');
  assert.equal(pe(l, 120, 120), true, 'insula de afară');
});

test('21.C↑l-3: o ramă cu două profile (același element, același contur) se numără o dată: regiunea nu se întoarce', () => {
  // Recenzia lui 21.C↑l-2, constatarea 1: rama E2 [−50, 200]² are încă un profil exterior; în golul ei G2, inelul H cu golul A,
  // insula I în A și vecinul O. Numărat de două ori, perechea ramă + gol ar întoarce par-imparul: inelul și golul A „insule”.
  const E2 = ext('E2', patrat(-50, -50, 200, 200)), E2b = ext('E2', patrat(-50, -50, 200, 200)), G2 = gol('G2', patrat(-20, -20, 170, 170));
  const H = ext('H', patrat(0, 0, 100, 100)), A = gol('A', patrat(10, 10, 40, 40)), I = ext('I', patrat(20, 20, 30, 30));
  const O = ext('O', patrat(110, 110, 130, 130));
  const l = insuleDinAfaraInelului([E2, E2b, G2, H, A, I, O], 'A', A.c);
  assert.equal(pe(l, 15, 15), false, 'golul A');
  assert.equal(pe(l, 5, 5), false, 'inelul');
  assert.equal(pe(l, 25, 25), true, 'insula din gol');
  assert.equal(pe(l, 120, 120), true, 'vecinul');
  assert.equal(pe(l, -40, -40), true, 'rama');
  // Și o insulă cu două profile, nu doar rama.
  const l2 = insuleDinAfaraInelului([H, A, I, ext('I', patrat(20, 20, 30, 30)), O], 'A', A.c);
  assert.equal(pe(l2, 25, 25), true, 'insula din gol, cu două profile');
});

test('21.C↑l-3: un profil exterior pus chiar pe gol nu e inelul care îl ține', () => {
  // Recenzia lui 21.C↑l-2, constatarea 2: același contur ca golul A (al aceluiași element), cu latura „exterior”. Vârful 0 al
  // pătratului e colțul din stânga-jos, pe care `inRegiune` îl dă înăuntru: fără paza lui, H ar fi chiar golul. Profilul
  // exterior vine întâi (ordinea de mână a tăierii): pus după gol, `faraDubluri` îl scoate înaintea pazei, iar proba n-o mai
  // atinge (recenzia lui 21.C↑l-3, constatarea 1).
  const H = ext('H', patrat(0, 0, 100, 100)), A = gol('A', patrat(10, 10, 40, 40)), Ax = ext('A', patrat(10, 10, 40, 40));
  const I = ext('I', patrat(20, 20, 30, 30)), O = ext('O', patrat(110, 110, 130, 130));
  const l = insuleDinAfaraInelului([H, Ax, A, I, O], 'A', A.c);
  assert.equal(pe(l, 15, 15), false, 'golul A');
  assert.equal(pe(l, 5, 5), false, 'inelul');
  assert.equal(pe(l, 25, 25), true, 'insula din gol');
  assert.equal(pe(l, 120, 120), true, 'vecinul');
});

test('21.C↑l-2: fără niciun contur exterior în jurul golului, doar insulele din el', () => {
  const A = gol('A', patrat(10, 10, 40, 40)), I = ext('I', patrat(20, 20, 30, 30)), O = ext('O', patrat(110, 110, 130, 130));
  const l = insuleDinAfaraInelului([A, I, O], 'A', A.c);
  assert.equal(pe(l, 25, 25), true);
  assert.equal(pe(l, 120, 120), false);
});
