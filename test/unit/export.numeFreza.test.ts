/**
 * Numele implicit al frezei, la afișare (audit, felia 28.9↑h-2: M9; decizia 5a a owner-ului): în program rămâne ASCII
 * („freza plata”), iar pe ecran și pe fișă e în limba omului, cu diacritice. Un nume dat de om (din bibliotecă) rămâne cum e.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './limbi.ts';
import { adaugaMesaje, schimbaLimba } from '../../src/i18n/t.ts';
import { enExport } from '../../src/i18n/export.en.ts';
import { roExport } from '../../src/i18n/export.ro.ts';
import { numeFrezaAfisat } from '../../src/ui/numeFreza.ts';

adaugaMesaje({ ro: roExport, en: enExport });

const CAZURI: ReadonlyArray<readonly [string, string, string]> = [
  ['freza plata', 'freză plată', 'flat end mill'],
  ['freza dreapta', 'freză dreaptă', 'straight bit'],
  ['freza bila', 'freză bilă', 'ball end mill'],
  ['freza profilata', 'freză profilată', 'profile bit'],
  ['freza toroidala r1.5', 'freză toroidală r1,5', 'bull nose end mill r1.5'],
  ['freza V90', 'freză în V de 90°', '90° V-bit'],
  ['freza V60.5 varf 0.25', 'freză în V de 60,5°, vârf 0,25', '60.5° V-bit, tip 0.25'],
];

test('numele implicite se traduc; numele omului rămân cum sunt', () => {
  const omului = ['Plată Ø6 aluminiu', 'freza plata mea', 'freza Vasile'];
  for (const [nume, inRo] of CAZURI) assert.equal(numeFrezaAfisat(nume), inRo);
  for (const nume of omului) assert.equal(numeFrezaAfisat(nume), nume);
  schimbaLimba('en');
  for (const [nume, , inEn] of CAZURI) assert.equal(numeFrezaAfisat(nume), inEn);
  for (const nume of omului) assert.equal(numeFrezaAfisat(nume), nume);
  schimbaLimba('ro');
});
