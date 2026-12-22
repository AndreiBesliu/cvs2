/**
 * Fiecare refuz al senderului are textul lui în ambele limbi (3.Bn): panoul Mașina scrie `masina.jurnal.<cod>`,
 * `masina.miscare.<motiv>` și `masina.refuz.<cod>` cu o conversie de tip, deci compilatorul nu vede o cheie lipsă (s-ar
 * vedea pe ecran cheia goală). Listele de aici țin pasul cu tipurile: un cod nou fără rândul lui nu trece de compilator.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { CodRefuzFlux } from '../../src/machine/flux.ts';
import type { MotivMiscare } from '../../src/machine/proceduri.ts';
import type { CodRefuzProgram } from '../../src/machine/program.ts';
import { enMasina } from '../../src/i18n/masina.en.ts';
import { roMasina } from '../../src/i18n/masina.ro.ts';

/** Cheile cu text simplu ale unui dicționar (cele cu plural, obiecte, nu contează aici). */
const texte = (d: object): Readonly<Record<string, unknown>> => d as Readonly<Record<string, unknown>>;

const FLUX = ['fara-program', 'faza', 'punct-pierdut', 'fara-idle', 'manual-in-flux', 'manual-invalid', 'manual-lucrare'] as const satisfies readonly CodRefuzFlux[];
const MISCARE = ['neconectat', 'procedura', 'lucrare', 'ax-pornit', 'fara-raport', 'alarma', 'ocupata'] as const satisfies readonly MotivMiscare[];
const PROGRAM = ['gol', 'non-ascii', 'cr', 'fara-final', 'linie-lunga', 'fara-wcs', 'm6-strain', 'bariera-amestecata', 'hash'] as const satisfies readonly CodRefuzProgram[];
// Toate codurile tipurilor sunt în liste (altfel tipul de mai jos nu e `never`, iar atribuirea nu trece de compilator).
const toateFlux: [Exclude<CodRefuzFlux, (typeof FLUX)[number]>] extends [never] ? true : false = true;
const toateMiscare: [Exclude<MotivMiscare, (typeof MISCARE)[number]>] extends [never] ? true : false = true;
const toateProgram: [Exclude<CodRefuzProgram, (typeof PROGRAM)[number]>] extends [never] ? true : false = true;

test('fiecare refuz al senderului (fluxul, mișcările, încărcarea) are textul lui, în engleză și în română', () => {
  assert.ok(toateFlux && toateMiscare && toateProgram);
  const chei = [
    ...FLUX.map((c) => `masina.jurnal.${c}`),
    ...MISCARE.map((m) => `masina.miscare.${m}`),
    ...PROGRAM.map((c) => `masina.refuz.${c}`),
  ];
  for (const [limba, d] of [['en', enMasina], ['ro', roMasina]] as const) {
    const lipsa = chei.filter((k) => typeof texte(d)[k] !== 'string' || texte(d)[k] === '');
    assert.deepEqual(lipsa, [], `${limba}: fără text`);
  }
});

test('oprirea cu axul pornit și reluarea care așteaptă mașina au textele lor', () => {
  for (const d of [texte(enMasina), texte(roMasina)]) {
    for (const k of ['masina.faza.bariera.ax-pornit', 'masina.asteapta-idle']) assert.equal(typeof d[k], 'string', k);
    assert.match(String(d['masina.faza.bariera.ax-pornit']), /\{linie\}/);
    assert.match(String(d['masina.refuz.bariera-amestecata']), /\{linie\}/);
  }
});
