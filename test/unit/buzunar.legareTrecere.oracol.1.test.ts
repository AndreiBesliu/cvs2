/**
 * Partea 1 din 4 a probei prin oracol a legării de pe orice buclă tăiată în trecere (felia 3.Bt-6, ADR 0153 §2, a cincea
 * recenzie; cazurile în `ajutor-buzunar-legare.ts`, împărțirea în `ajutor-parti.ts`): pe fiecare caz, pe fiecare rotire a
 * vârfurilor, cu câte o coborâre, programul se exportă, iar oracolul buzunarului e curat pe G-code (peretele neatins, acoperirea,
 * pasul pe trecere, sensul, nicio coborâre în material mai abruptă decât unghiul).
 */
import { test } from 'node:test';
import { cazurilePartii, cereImpartirea } from './ajutor-parti.ts';
import { CORPUS_ORACOL } from './ajutor-buzunar-legare.ts';
import { programCurat } from './ajutor-buzunar-legare-oracol.ts';

const PARTE = 1, PARTI = 4;

test('împărțirea probei prin oracol: câte un fișier pe parte, părțile acoperă corpusul, fiecare caz o dată', () => {
  cereImpartirea(import.meta.dirname, /^buzunar\.legareTrecere\.oracol\.\d+\.test\.ts$/, (k) => `buzunar.legareTrecere.oracol.${k}.test.ts`, PARTI, CORPUS_ORACOL.map((c) => c.nume));
});

for (const c of cazurilePartii(CORPUS_ORACOL, PARTE, PARTI)) {
  test(`${c.nume}: programul se face, iar oracolul buzunarului e curat pe G-code`, async () => {
    await programCurat(c.caz, c.k, c.coborare);
  });
}
