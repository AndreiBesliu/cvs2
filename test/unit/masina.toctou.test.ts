/**
 * Programul cerut de o extensie, citit după judecata porții (felia 3.Bu-13; recenziile lui 3.Bu-12): hotărârea „sender gol /
 * programul e chiar al ei” se ia înaintea citirii, deci după citire se judecă din nou. Programul omului (încărcat cu „Fișier…”)
 * sau al altei extensii, venit între timp, nu se înlocuiește fără confirmare: cererea primește „schimbat”. Plus așteptarea
 * raportului următor, când singura piedică a porții e un raport vechi (după un `ok`).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { doarRaportVechi, invelisMasina, masinaSeMisca } from '../../src/app/masinaExtensii.ts';
import { servesteMasina } from '../../src/extensii/masina.ts';
import { alOmului, lume, oct, raport, tinuta } from './ajutor-masina-extensii.ts';

for (const pesteAlEi of [false, true]) {
  test(`${pesteAlEi ? 'peste programul aceleiași extensii' : 'sender gol'}: programul omului, încărcat cât extensia își citește programul, rămâne; cererea primește „schimbat”`, async () => {
    const { s, fi, confirmari, stare } = lume();
    const m = invelisMasina(s, fi);
    if (pesteAlEi) assert.ok((await m.incarca('vechi.nc', oct('G54\nG0 X9\n'), 'Proba', 'proba')).ok);
    const c = tinuta('G54\nG0 X1\n');
    const cerere = m.incarca('ext.nc', c.date, 'Proba', 'proba');
    const p = await alOmului();
    s.eveniment({ tip: 'incarca', program: p });
    c.elibereaza();
    assert.deepEqual(await cerere, { ok: false, cod: 'schimbat' });
    assert.equal(stare().flux.program, p, 'programul omului rămâne');
    assert.equal(confirmari.length, 0);
    // Cerut din nou, programul trece pe calea confirmării (e al omului acum).
    const din = m.incarca('ext.nc', oct('G54\nG0 X1\n'), 'Proba', 'proba');
    // Pe timp, nu pe o clipă fixă: amprenta SHA-256 ține mai mult pe o mașină încărcată.
    for (const t0 = Date.now(); confirmari.length === 0 && Date.now() - t0 < 3000;) await new Promise((r) => { setTimeout(r, 5); });
    assert.equal(confirmari.length, 1);
    assert.equal(confirmari[0]?.fel, 'incarca');
    confirmari[0]?.raspunde(false);
    assert.deepEqual(await din, { ok: false, cod: 'renuntat' });
    assert.equal(stare().flux.program, p);
  });
}

test('două extensii în sender gol: A citește, B citește; programul pus de una nu e înlocuit de cealaltă fără întrebare', async () => {
  const { s, fi, confirmari, stare } = lume();
  const m = invelisMasina(s, fi);
  const a = tinuta('G54\nG0 X1\n');
  const b = tinuta('G54\nG0 X2\n');
  const ca = m.incarca('a.nc', a.date, 'A', 'a');
  const cb = m.incarca('b.nc', b.date, 'B', 'b');
  a.elibereaza();
  const ra = await ca;
  assert.equal(ra.ok, true);
  const programA = stare().flux.program;
  b.elibereaza();
  assert.deepEqual(await cb, { ok: false, cod: 'schimbat' });
  assert.equal(stare().flux.program, programA, 'B n-a înlocuit programul lui A');
  assert.equal(confirmari.length, 0);
});

test('pe drumul extensiilor (servesteMasina, Blob): omul încarcă cât se citește Blob-ul; programul lui rămâne', async () => {
  const { s, fi, stare } = lume();
  const m = invelisMasina(s, fi);
  const servicii = { activ: true, masina: () => m, asteapta: async () => m, oprita: () => false, trimite: async () => ({ tip: 'primit' }) };
  // Blob-ul se citește ținut la poartă (un fișier mare): omul încarcă exact cât se citește.
  let elibereaza!: () => void;
  const tinut = new Promise<void>((r) => { elibereaza = r; });
  let citit = false;
  class BlobTinut extends Blob {
    override arrayBuffer(): Promise<ArrayBuffer> { citit = true; return tinut.then(() => super.arrayBuffer()); }
  }
  const cerere = servesteMasina({ id: 'proba', nume: 'Proba', permisiuni: ['masina'] }, 'incarca', ['ext.nc', new BlobTinut(['G54\nG0 X1\n'])], servicii as never);
  for (let i = 0; i < 20 && !citit; i++) await new Promise((r) => { setImmediate(r); });
  assert.ok(citit, 'cererea a trecut de judecata porții și citește');
  const p = await alOmului();
  s.eveniment({ tip: 'incarca', program: p });
  elibereaza();
  assert.deepEqual(await cerere, { ok: false, eroare: 'masina:schimbat' });
  assert.equal(stare().flux.program, p, 'programul omului rămâne');
});

test('o extensie care cere mereu peste propriul program nu ține fereastra deschisă: a doua cerere, cât se citește prima, e „ocupat”', async () => {
  const { s, fi } = lume();
  const m = invelisMasina(s, fi);
  const c = tinuta('G54\nG0 X1\n');
  const prima = m.incarca('a.nc', c.date, 'A', 'a');
  assert.deepEqual(await m.incarca('a.nc', oct('G54\nG0 X2\n'), 'A', 'a'), { ok: false, cod: 'ocupat' });
  c.elibereaza();
  assert.equal((await prima).ok, true);
});

test('raportul vechi după un `ok` e singura piedică: `doarRaportVechi`; un Run vechi sau axul pornit nu sunt', () => {
  const st = lume({ proaspat: false }).stare();
  assert.equal(masinaSeMisca(st), true);
  assert.equal(doarRaportVechi(st), true);
  assert.equal(doarRaportVechi(lume({ proaspat: true }).stare()), false, 'proaspăt: nicio piedică');
  assert.equal(doarRaportVechi(lume({ proaspat: false, raport: raport('Run') }).stare()), false, 'Run vechi: se mișcă');
  assert.equal(doarRaportVechi(lume({ proaspat: false, ax: true }).stare()), false, 'axul pornit');
  assert.equal(doarRaportVechi(lume({ proaspat: false, raport: null }).stare()), false, 'niciun raport');
});

test('`incarca` cu un Idle vechi așteaptă raportul următor și încarcă; fără raport în 1 s, refuză „in-miscare”', async () => {
  const { s, fi, schimba, stare } = lume({ proaspat: false });
  const m = invelisMasina(s, fi);
  const cerere = m.incarca('ext.nc', oct('G54\nG0 X1\n'), 'Proba', 'proba');
  await new Promise((r) => { setTimeout(r, 150); });
  assert.equal(stare().flux.program, null, 'nimic înainte de raport');
  // A doua cerere a aceleiași extensii, cât se așteaptă raportul: „ocupat”.
  assert.deepEqual(await m.incarca('ext.nc', oct('G54\nG0 X2\n'), 'Proba', 'proba'), { ok: false, cod: 'ocupat' });
  schimba({ proaspat: true });
  const r = await cerere;
  assert.equal(r.ok, true);
  // Fără raport proaspăt: refuzul vine după cel mult o secundă (nu așteaptă la nesfârșit).
  const alta = lume({ proaspat: false });
  const m2 = invelisMasina(alta.s, alta.fi);
  const t0 = Date.now();
  assert.deepEqual(await m2.incarca('ext.nc', oct('G54\nG0 X1\n'), 'Proba', 'proba'), { ok: false, cod: 'in-miscare' });
  const dt = Date.now() - t0;
  assert.ok(dt >= 900 && dt < 2000, `refuzul după ~1 s (${dt} ms)`);
  // Un Run proaspăt: refuz pe loc, fără așteptare.
  const run = lume({ raport: raport('Run') });
  const t1 = Date.now();
  assert.deepEqual(await invelisMasina(run.s, run.fi).incarca('ext.nc', oct('G54\nG0 X1\n'), 'Proba', 'proba'), { ok: false, cod: 'in-miscare' });
  assert.ok(Date.now() - t1 < 300);
});
