/**
 * Partea 4 din 4 a probei prin oracol a legării de pe orice buclă tăiată în trecere (felia 3.Bt-6, ADR 0153 §2, a cincea
 * recenzie; cazurile în `ajutor-buzunar-legare.ts`, împărțirea în `ajutor-parti.ts`): pe fiecare caz, pe fiecare rotire a
 * vârfurilor, cu câte o coborâre, programul se exportă, iar oracolul buzunarului e curat pe G-code (peretele neatins, acoperirea,
 * pasul pe trecere, sensul, nicio coborâre în material mai abruptă decât unghiul).
 */
import { test } from 'node:test';
import { cazurilePartii } from './ajutor-parti.ts';
import { CORPUS_ORACOL } from './ajutor-buzunar-legare.ts';
import { programCurat } from './ajutor-buzunar-legare-oracol.ts';

const PARTE = 4, PARTI = 4;

for (const c of cazurilePartii(CORPUS_ORACOL, PARTE, PARTI)) {
  test(`${c.nume}: programul se face, iar oracolul buzunarului e curat pe G-code`, async () => {
    await programCurat(c.caz, c.k, c.coborare);
  });
}
