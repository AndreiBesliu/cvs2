/**
 * Piesele trimise la imprimantă, de la ușă la fereastră (felia 3.Bu-14; recenziile lui 3.Bu-13): plasele se citesc după ușa
 * porții, iar după fiecare așteptare pasul următor trece iar prin ea (`laImprimanta`, `deOm` din `PoartaUi`). Pe 3.Bu-13, fereastra
 * Imprimanta se deschidea după `await piese()` fără să mai întrebe poarta, deci și peste o mașină pornită cât se citeau plasele
 * (proba recenzentului, cu logica de atunci din `App.tsx`, cădea). Plasele stricate, găsite abia după ușă, se spun în bandă.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { masinaSeMisca } from '../../src/app/masinaExtensii.ts';
import { laImprimanta, LIMITE_IMPRIMANTA, servesteImprimanta, type CitirePiese, type PiesaTrimisa } from '../../src/extensii/imprimanta.ts';
import { creeazaPoarta, usa } from '../../src/extensii/poarta.ts';
import { gazdePrinPoarta, type CarcasaExtensii } from '../../src/extensii/poartaGazde.ts';
import { TRIUNGHIURI_MAXIME } from '../../src/model3d/retea.ts';
import { cutie } from './ajutor-sectiuni.ts';
import { clipa, lume, raport } from './ajutor-masina-extensii.ts';

function cvd(numere: readonly number[]): Uint8Array<ArrayBuffer> {
  const o = new Uint8Array(8 + 8 * numere.length), d = new DataView(o.buffer);
  for (let i = 0; i < 4; i++) o[i] = 'CVD1'.charCodeAt(i);
  d.setUint32(4, numere.length / 9, true);
  numere.forEach((x, k) => { d.setFloat64(8 + 8 * k, x, true); });
  return o;
}
const PLASA = cutie(0, 0, 0, 20, 10, 5).map((x) => x + 1e-9);

/** O plasă a cărei citire întreagă (după ușă) e ținută până la `elibereaza`. */
function plasaTinuta() {
  let elibereaza!: () => void;
  const tinut = new Promise<void>((r) => { elibereaza = r; });
  let citita = false;
  class BlobTinut extends Blob { override arrayBuffer(): Promise<ArrayBuffer> { citita = true; return tinut.then(() => super.arrayBuffer()); } }
  return { date: new BlobTinut([cvd(PLASA)]), elibereaza, citita: () => citita };
}

function carcasa() {
  const aratate: (readonly PiesaTrimisa[])[] = [];
  let ocupata = false;
  return { c: { ocupata: () => ocupata, arata: (p: readonly PiesaTrimisa[]) => { aratate.push(p); } }, aratate, ocupa: (x: boolean) => { ocupata = x; } };
}

test('ușa deschisă pe loc, un jog pornit cât se citesc plasele: fereastra Imprimanta nu se deschide; piesele așteaptă în bandă, până la clicul omului', async () => {
  const w = lume();
  const poarta = creeazaPoarta(() => masinaSeMisca(w.stare()));
  const k = carcasa();
  let stricate = 0;
  const trimite = laImprimanta(k.c, usa(poarta, 'imprimanta', { id: 'ext', nume: 'Ext' }), () => { stricate++; });
  const t = plasaTinuta();
  assert.deepEqual(await servesteImprimanta(['imprimanta'], 'Ext', 'trimite', [[{ nume: 'mare', bucati: 1, date: t.date }]], trimite, () => false, 'ext'),
    { ok: true, rezultat: 'deschis' });
  assert.equal(poarta.elemente().length, 0, 'ușa s-a deschis pe loc');
  assert.ok(t.citita());
  w.schimba({ raport: raport('Jog'), proaspat: true });
  t.elibereaza();
  await clipa(30);
  assert.deepEqual(k.aratate, [], 'nicio fereastră peste mașina în mișcare');
  assert.deepEqual(poarta.elemente().map((e) => e.fel), ['imprimanta']);
  poarta.deschide('imprimanta');
  assert.equal(k.aratate.length, 1, 'la clicul omului, piesele ajung în fereastră');
  assert.equal((k.aratate as (readonly PiesaTrimisa[])[])[0]?.[0]?.nume, 'mare');
  assert.equal(stricate, 0);
});

test('clic pe bandă cu mașina oprită, jog pornit cât se citesc plasele: fereastra Imprimanta nu se deschide; piesele se întorc în bandă (felia 3.Bu-15)', async () => {
  const w = lume();
  const poarta = creeazaPoarta(() => masinaSeMisca(w.stare()));
  const k = carcasa();
  const trimite = laImprimanta(k.c, usa(poarta, 'imprimanta', { id: 'ext', nume: 'Ext' }), () => {});
  w.schimba({ raport: raport('Jog'), proaspat: true });
  const t = plasaTinuta();
  await servesteImprimanta(['imprimanta'], 'Ext', 'trimite', [[{ nume: 'mare', bucati: 1, date: t.date }]], trimite, () => false, 'ext');
  assert.deepEqual(poarta.elemente().map((e) => e.fel), ['imprimanta']);
  w.schimba({ raport: raport('Idle'), proaspat: true });
  poarta.deschide('imprimanta');
  await clipa();
  w.schimba({ raport: raport('Jog'), proaspat: true });
  t.elibereaza();
  await clipa(30);
  assert.deepEqual(k.aratate, [], 'clicul s-a dat cu mașina oprită: nicio fereastră peste jog-ul pornit după el');
  assert.deepEqual(poarta.elemente().map((e) => e.fel), ['imprimanta']);
  poarta.deschide('imprimanta');
  assert.equal(k.aratate.length, 1, 'al doilea clic, cu mașina în mișcare: omul cere fereastra');
});

test('piesele din bandă ale unei extensii care se închide pleacă, cu o veste: „… s-a închis; piesele n-au mai fost trimise” (felia 3.Bu-15)', async () => {
  const w = lume({ raport: raport('Jog') });
  const poarta = creeazaPoarta(() => masinaSeMisca(w.stare()));
  const k = carcasa();
  let aratata = 0;
  const c: CarcasaExtensii = { propune: () => null, imprimanta: k.c, arataExtensia: () => { aratata++; }, descarca: () => {} };
  const g = gazdePrinPoarta(poarta, { id: 'ext', nume: 'Ext' }, c);
  let oprita = false;
  await servesteImprimanta(['imprimanta'], 'Ext', 'trimite', [[{ nume: 'p', bucati: 1, date: cvd(PLASA) }]], g.trimitePiese, () => oprita, 'ext');
  assert.deepEqual(poarta.elemente().map((e) => e.fel), ['imprimanta']);
  oprita = true;
  poarta.opresteExtensia('ext');
  assert.deepEqual(poarta.elemente().map((e) => `${e.fel}:${e.detaliu?.ce}:${e.extensie.id}`), ['veste:inchisa:ext'], 'vestea ține locul pieselor');
  poarta.deschide('veste:ext');
  await clipa(30);
  assert.deepEqual([k.aratate.length, aratata, poarta.elemente().length], [0, 0, 0], 'vestea se închide; nicio fereastră, nicio extensie arătată');
});

test('un dialog deschis cât se citesc plasele: piesele așteaptă în bandă (nu se pierd); după dialog, clicul le arată', async () => {
  const w = lume();
  const poarta = creeazaPoarta(() => masinaSeMisca(w.stare()));
  const k = carcasa();
  const trimite = laImprimanta(k.c, usa(poarta, 'imprimanta', { id: 'ext', nume: 'Ext' }), () => {});
  const t = plasaTinuta();
  await servesteImprimanta(['imprimanta'], 'Ext', 'trimite', [[{ nume: 'p', bucati: 1, date: t.date }]], trimite, () => false, 'ext');
  k.ocupa(true);
  t.elibereaza();
  await clipa(30);
  assert.deepEqual(k.aratate, []);
  assert.equal(poarta.elemente().length, 1, 'în bandă, nu pierdute');
  // Un clic cu dialogul încă deschis (banda e inertă sub el; aici, direct): piesele rămân în bandă.
  poarta.deschide('imprimanta');
  assert.deepEqual(k.aratate, []);
  assert.equal(poarta.elemente().length, 1);
  k.ocupa(false);
  poarta.deschide('imprimanta');
  assert.equal(k.aratate.length, 1);
});

test('piese în bandă după citire: o trimitere nouă a aceleiași extensii le înlocuiește (locul ei de citire e liber), nu primește „ocupat”', async () => {
  const w = lume();
  const poarta = creeazaPoarta(() => masinaSeMisca(w.stare()));
  const k = carcasa();
  const trimite = laImprimanta(k.c, usa(poarta, 'imprimanta', { id: 'ext', nume: 'Ext' }), () => {});
  const t = plasaTinuta();
  await servesteImprimanta(['imprimanta'], 'Ext', 'trimite', [[{ nume: 'vechi', bucati: 1, date: t.date }]], trimite, () => false, 'ext');
  w.schimba({ raport: raport('Jog'), proaspat: true });
  t.elibereaza();
  await clipa(30);
  assert.equal(poarta.elemente().length, 1);
  assert.deepEqual(await servesteImprimanta(['imprimanta'], 'Ext', 'trimite', [[{ nume: 'nou', bucati: 1, date: cvd(PLASA) }]], trimite, () => false, 'ext'),
    { ok: true, rezultat: 'deschis' });
  await clipa(30);
  assert.deepEqual(poarta.elemente().map((e) => e.dinNou), [true], 'cererea nouă a luat locul celei vechi');
  // Clicul omului pornește citirea plaselor cererii noi (venită cât mașina se mișca); mașina se mișcă și la capătul ei, deci
  // piesele rămân gata în bandă, iar fereastra vine abia la clicul următor, în pasul lui (felia 3.Bu-16).
  poarta.deschide('imprimanta');
  await clipa(30);
  assert.deepEqual(poarta.elemente().map((e) => e.stare), ['gata']);
  assert.deepEqual(k.aratate, []);
  poarta.deschide('imprimanta');
  assert.deepEqual((k.aratate as (readonly PiesaTrimisa[])[]).map((p) => p[0]?.nume), ['nou']);
});

test('plasele stricate (un număr nefinit, ori o plasă care nu se mai poate citi), găsite după ușă: vestea în bandă, și cu mașina oprită', async () => {
  for (const fel of ['nefinit', 'necitibila'] as const) {
    const w = lume();
    const poarta = creeazaPoarta(() => masinaSeMisca(w.stare()));
    const k = carcasa();
    let aratata = 0;
    const c: CarcasaExtensii = {
      propune: () => null, imprimanta: k.c, arataExtensia: () => { aratata++; }, descarca: () => {},
    };
    const g = gazdePrinPoarta(poarta, { id: 'ext', nume: 'Ext' }, c);
    let date: Blob | Uint8Array;
    if (fel === 'nefinit') {
      const rea = cvd(PLASA);
      new DataView(rea.buffer).setFloat64(8 + 8 * 4, Number.NaN, true);
      date = rea;
    } else {
      class BlobPierdut extends Blob { override arrayBuffer(): Promise<ArrayBuffer> { return Promise.reject(new Error('citirea a căzut')); } }
      date = new BlobPierdut([cvd(PLASA)]);
    }
    assert.deepEqual(await servesteImprimanta(['imprimanta'], 'Ext', 'trimite', [[{ nume: 'rea', bucati: 1, date }]], g.trimitePiese, () => false, 'ext'),
      { ok: true, rezultat: 'deschis' });
    await clipa(30);
    assert.deepEqual(k.aratate, [], fel);
    assert.deepEqual(poarta.elemente().map((e) => `${e.fel}:${e.detaliu?.ce}`), ['veste:stricate'], fel);
    assert.equal(aratata, 0, 'o veste, nu fereastra extensiei peste om');
    poarta.deschide('veste:ext');
    assert.equal(aratata, 1, '„Arată extensia”');
  }
});

test('antetul cu zero triunghiuri (I02) se refuză înaintea ușii; 64 MB țin mai puține triunghiuri decât plafonul rețelelor', async () => {
  const gol = new Uint8Array(8);
  gol.set([0x43, 0x56, 0x44, 0x31]);
  assert.deepEqual(await servesteImprimanta(['imprimanta'], 'Ext', 'trimite', [[{ nume: 'gol', bucati: 1, date: gol }]], () => null, () => false, 'ext'),
    { ok: false, eroare: 'imprimanta:date' });
  assert.ok(Math.floor((LIMITE_IMPRIMANTA.octeti - 8) / 72) < TRIUNGHIURI_MAXIME, 'un antet nu poate trece de plafonul rețelelor în 64 MB');
});

test('două citiri deodată ale aceleiași cereri (I03): a doua nu citește nimic', async () => {
  let citeste: CitirePiese | null = null;
  const t = plasaTinuta();
  await servesteImprimanta(['imprimanta'], 'Ext', 'trimite', [[{ nume: 'p', bucati: 1, date: t.date }]], (c) => { citeste = c; return null; }, () => false, 'ext');
  assert.ok(citeste);
  const c = citeste as CitirePiese;
  const prima = c();
  assert.equal(await Promise.race([c(), clipa(500).then(() => 'blocat')]), null, 'cât se citește prima, a doua nu');
  t.elibereaza();
  assert.equal(((await prima) as readonly PiesaTrimisa[]).length, 1);
});
