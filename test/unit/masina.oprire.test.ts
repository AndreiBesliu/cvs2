/**
 * Legătura pierdută fără o oprire confirmată (felia 3.Bu-12, ADR 0154): poarta extensiilor socotește mașina în mișcare până la o
 * reconectare cu un raport `Idle` proaspăt și axul oprit, ori până la confirmarea omului. Pe mașina simulată, cu ceasul fals.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { masinaSeMisca } from '../../src/app/masinaExtensii.ts';
import { deschideSimulata } from '../../src/machine/MasinaSimulata.ts';
import { incarcaProgram } from '../../src/machine/program.ts';
import { oprireConfirmata, SesiuneMasina } from '../../src/machine/sesiune.ts';
import { CeasFals, octeti, pornesteCandSePoate } from './ajutor-sender.ts';

async function legata(viteza = 1) {
  const ceas = new CeasFals();
  const s = new SesiuneMasina(ceas);
  await s.conecteaza(deschideSimulata({ ceas, viteza: () => viteza }));
  await ceas.avanseaza(400);
  return { ceas, s };
}

test('o lucrare în mers, legătura închisă: mașina rămâne „în mișcare” pentru poartă; reconectată și oprită, nu mai e', async () => {
  const { ceas, s } = await legata();
  const p = await incarcaProgram(octeti('G90\nG54\nG1 X50 F30\nG1 X0 F30\n'), { sursa: 'fisier' });
  assert.ok(p.ok);
  if (!p.ok) return;
  s.eveniment({ tip: 'incarca', program: p.program });
  await pornesteCandSePoate(s, ceas);
  await ceas.avanseaza(600);
  assert.equal(masinaSeMisca(s.stare()), true);
  await s.deconecteaza();
  assert.equal(s.stare().conexiune, 'deconectat');
  assert.equal(s.stare().oprireNeconfirmata, true);
  assert.equal(masinaSeMisca(s.stare()), true, 'fără o oprire confirmată, poarta rămâne închisă');
  // Reconectată: bannerul (axul oprit) și un Idle proaspăt deschid poarta din nou.
  await s.conecteaza(deschideSimulata({ ceas, viteza: () => 1 }));
  await ceas.avanseaza(600);
  assert.equal(s.stare().oprireNeconfirmata, false);
  assert.equal(masinaSeMisca(s.stare()), false);
});

test('legătura închisă cu mașina oprită: oprirea e confirmată, poarta se deschide (fără nimic de confirmat)', async () => {
  const { s } = await legata();
  assert.equal(oprireConfirmata(s.stare()), true);
  await s.deconecteaza();
  assert.notEqual(s.stare().oprireNeconfirmata, true);
  assert.equal(masinaSeMisca(s.stare()), false);
});

test('axul pornit (sau nespus), legătura închisă: nicio oprire confirmată; omul o confirmă cu „Mașina s-a oprit”', async () => {
  const { ceas, s } = await legata();
  s.eveniment({ tip: 'manual', id: 'ax', text: 'M3 S1000' });
  await ceas.avanseaza(800);
  assert.equal(s.stare().flux.ax, true);
  await s.deconecteaza();
  assert.equal(masinaSeMisca(s.stare()), true);
  // Omul, care vede mașina oprită, o confirmă: poarta se deschide.
  s.confirmaOprirea();
  assert.equal(s.stare().oprireNeconfirmata, false);
  assert.equal(masinaSeMisca(s.stare()), false);
});

test('confirmarea omului nu atinge o mașină legată', async () => {
  const { s } = await legata();
  s.confirmaOprirea();
  assert.notEqual(s.stare().oprireNeconfirmata, true);
  assert.equal(s.stare().conexiune, 'conectat');
});
