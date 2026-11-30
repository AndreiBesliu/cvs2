/**
 * Lista exactă a pieselor Easy 3Draw „în trepte” (ADR 0342, felia 3.Cs): fiecare tip al motorului, construit cu valorile lui
 * implicite (cărămida, cu o formă de 2 × 4; plus o placă și o țiglă), tăiat în straturi de 0,2 mm, cu toleranța de 0,3 mm pe
 * strat: atât iese un perete la 30° de la orizontală pe un strat de 0,2 (0,2 / tan 30° = 0,35 mm), unghiul sub care
 * OrcaSlicer pune suport în mod implicit, rotunjit în jos. O piesă e „în trepte” când niciun strat nu iese din cel de dedesubt
 * peste atât; restul au o consolă (puntea de peste locașul de dedesubt, peste cavitatea unei cărămizi, bolta arcului,
 * paletele elicelor) și merg la imprimantă ca STL pentru OrcaSlicer.
 *
 * Plasa vine în dublă precizie, ca din motor (nu prin STL): rotunjirea Float32 face pereții corpurilor suprapuse aproape
 * suprapuși, iar unirea lor nonzero îi refuză („nedecis”). Un tip nou al motorului cade aici până își are rândul.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { treptePrint } from '../../src/model3d/consola.ts';
import { L } from './ajutor-plasa-lego.ts';

const OPTIUNI = { strat: 0.2, toleranta: 0.3 } as const;

/** Verdictul fiecărui tip, cu valorile implicite ale motorului: `true` în trepte, `false` cu o consolă (unde, pe scurt). */
const VERDICT: Readonly<Record<string, boolean>> = {
  caramida: false, // acoperișul cavității
  lateral: false, panta: false, pantaInversa: false, pana: false, rotund: false, turnanta: false, caramidaTechnic: false,
  bila: false, cupa: false, // puntea de peste locașul de dedesubt
  arc: false, // bolta
  cadru: false, // puntea de peste gol
  balama: false, grinda: false, ax: false, conector: false, conectorUnghi: false, suport: false, clema: false, maner: false,
  cremaliera: false, melc: false, roata: false, fulie: false, senila: false, bradLego: false,
  elice: false, eliceBarca: false, ventilator: false, // paletele
  stiftTechnic: true, bucsa: true, bara: true, rotita: true, cama: true, conica: true, coroana: true, conicaDubla: true,
  roataPalete: true, fulg: true, stea: true, brad: true, glob: true, ornament: true,
};

const rand = (n: number, m = 1): number[][] => Array.from({ length: n * m }, (_, k) => [k % n, Math.floor(k / n)]);

/** Mostra fiecărui tip: valorile implicite ale motorului (cărămida cere o formă); `dinCvs2` cere un desen, deci lipsește. */
const mostra = (tip: string): Record<string, unknown> => (tip === 'caramida' ? { tip, celule: rand(4, 2) } : { tip });

const plasa = (d: Record<string, unknown>): Float64Array => new Float64Array(L.construieste(d).tri.flat(2));

test('fiecare tip al motorului (afară de „Din cvs2”) are verdictul lui; lista celor în trepte e cea de pe hârtie', () => {
  const tipuri = L.tipuri.filter((t) => t !== 'dinCvs2');
  assert.deepEqual([...tipuri].sort(), Object.keys(VERDICT).sort(), 'un tip nou al motorului își cere rândul în VERDICT');
  const gasit: Record<string, boolean> = {};
  for (const tip of tipuri) {
    const r = treptePrint(plasa(mostra(tip)), OPTIUNI);
    assert.ok(r.ok, `${tip}: ${r.ok ? '' : `${r.motiv} la z ${r.z} ${r.detaliu ?? ''}`}`);
    assert.ok(r.trepte.length >= 1, `${tip}: fără trepte`);
    gasit[tip] = r.consola === null;
  }
  assert.deepEqual(gasit, VERDICT);
});

test('consola cărămizii e acoperișul cavității (9,6 − 1 = 8,6: stratul 8,6–8,8); a plăcii, la 3,2 − 1 = 2,2', () => {
  const caramida = treptePrint(plasa(mostra('caramida')), OPTIUNI);
  assert.ok(caramida.ok && caramida.consola);
  assert.ok(Math.abs(caramida.consola.z - 8.7) < 1e-9, `${caramida.consola.z}`);
  const placa = treptePrint(plasa({ tip: 'caramida', celule: rand(4, 2), placi: 1 }), OPTIUNI);
  assert.ok(placa.ok && placa.consola);
  assert.ok(Math.abs(placa.consola.z - 2.3) < 1e-9, `${placa.consola.z}`);
});

test('decorațiunile sunt o singură treaptă, iar coroana, cu dinții care se subțiază spre vârf, mai multe, tot mai mici', () => {
  for (const tip of ['fulg', 'stea', 'brad', 'glob', 'ornament', 'rotita', 'cama']) {
    const r = treptePrint(plasa(mostra(tip)), OPTIUNI);
    assert.ok(r.ok);
    assert.equal(r.trepte.length, 1, tip);
  }
  const coroana = treptePrint(plasa(mostra('coroana')), OPTIUNI);
  assert.ok(coroana.ok && coroana.consola === null);
  assert.ok(coroana.trepte.length > 5, `${coroana.trepte.length}`);
  assert.ok(coroana.trepte[coroana.trepte.length - 1]!.arie < coroana.trepte[0]!.arie / 2, 'vârful dinților, sub jumătate din bază');
});

test('prin STL (Float32), cărămida se refuză la unire: de aceea plasa unei piese Easy 3Draw vine în dublă precizie', () => {
  const r = treptePrint(new Float32Array(L.construieste(mostra('caramida')).tri.flat(2)), OPTIUNI);
  assert.equal(r.ok, false);
  assert.ok(!r.ok && r.motiv === 'normalizare', r.ok ? '' : r.motiv);
});
