/**
 * Niciun permis purtat peste o așteptare (felia 3.Bu-16, decizia owner-ului din 02.01.2027, „Oprește peste tot”; ADR 0154,
 * „A cincisprezecea recenzie”). Clicul omului pe o cerere din bandă doar îi pornește pregătirea (citirea și verificarea); la
 * capătul ei, poarta judecă sincron: mașina oprită (după un raport proaspăt), fereastra se deschide; mașina în mișcare sau
 * starea neștiută (un raport vechi, `$G`-ul sesiunii în drum), cererea rămâne în bandă, gata, iar fereastra vine abia la un clic,
 * în chiar pasul lui. Scenariile celor două recenzii ale lui 3.Bu-15 (R1–R6, RA–RC), apoi interclasări la întâmplare: ori de
 * câte ori o fereastră a porții se deschide cu mașina în mișcare, a deschis-o un clic, în același pas.
 */
import { test, type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { invelisMasina, masinaSeMisca } from '../../src/app/masinaExtensii.ts';
import { creeazaPoarta, usa, type Poarta } from '../../src/extensii/poarta.ts';
import { laImprimanta, servesteImprimanta, type PiesaTrimisa } from '../../src/extensii/imprimanta.ts';
import { alOmului, clipa, lume, oct, raport, tinuta } from './ajutor-masina-extensii.ts';
import { cutie } from './ajutor-sectiuni.ts';

const pana = <T>(p: Promise<T>, ms = 1000): Promise<T | 'blocat'> => Promise.race([p, clipa(ms).then(() => 'blocat' as const)]);

/** Amprenta (SHA-256, capătul verificării) ținută până la `elibereaza`; `cereri` numără verificările ajunse la ea. */
function amprentaTinuta(t: TestContext): { elibereaza: () => void; cereri: () => number } {
  const digest = crypto.subtle.digest.bind(crypto.subtle);
  let elibereaza!: () => void;
  const tinut = new Promise<void>((r) => { elibereaza = r; });
  let n = 0;
  t.mock.method(crypto.subtle, 'digest', async (...a: Parameters<SubtleCrypto['digest']>) => { n++; await tinut; return digest(...a); });
  return { elibereaza, cereri: () => n };
}

/** Clicul omului, însemnat: o fereastră deschisă în chiar pasul lui e „de la clic”. */
function clicuri(p: Poarta): { clic: (cheie: string) => void; inClic: () => boolean } {
  let inClic = false;
  return {
    clic: (cheie) => { inClic = true; try { p.deschide(cheie); } finally { inClic = false; } },
    inClic: () => inClic,
  };
}

async function pesteAlOmului() {
  const w = lume();
  const p0 = await alOmului();
  w.s.eveniment({ tip: 'incarca', program: p0 });
  const poarta = creeazaPoarta(() => masinaSeMisca(w.stare()));
  const k = clicuri(poarta);
  // Fiecare confirmare arătată: dacă mașina se mișca atunci și dacă a deschis-o un clic, în același pas.
  const deschise: { readonly misca: boolean; readonly clic: boolean }[] = [];
  const confirmare = w.fi.confirmare;
  const fi = { ...w.fi, confirmare: (c: Parameters<typeof confirmare>[0]) => { if (c) deschise.push({ misca: masinaSeMisca(w.stare()), clic: k.inClic() }); confirmare(c); } };
  const m = invelisMasina(w.s, fi);
  const u = usa(poarta, 'confirmare', { id: 'ext', nume: 'Ext' }, { ce: 'incarca' });
  return { w, m, p0, poarta, u, k, deschise };
}

const pesteMiscare = (d: readonly { readonly misca: boolean; readonly clic: boolean }[]): number => d.filter((x) => x.misca && !x.clic).length;

// R1 (recenzia Opus a lui 3.Bu-15): clicul dat pe un raport vechi (un `Idle` venit înaintea ultimului `ok`, ori `$G`-ul sesiunii
// în drum): până la 3.Bu-15, „se mișcă” la clic dădea un permis pe toată cererea, iar confirmarea se deschidea peste un jog
// pornit cât se citeau datele sau cât se calcula amprenta.
for (const faza of ['citire', 'amprenta'] as const) {
  for (const cum of ['idle-vechi', 'G-in-drum'] as const) {
    test(`R1 ${cum} la clic, jog pornit cât se face ${faza}: confirmarea nu se deschide peste jog; cererea rămâne gata, iar un clic o deschide în pasul lui`, async (t) => {
      const { w, m, poarta, k, u, deschise } = await pesteAlOmului();
      w.schimba({ raport: raport('Jog'), proaspat: true });
      const c = tinuta('G54\nG0 X1\n');
      const a = faza === 'amprenta' ? amprentaTinuta(t) : null;
      const cerere = m.incarca('ext.nc', c.date, 'Ext', 'ext', u);
      await clipa();
      assert.equal(poarta.elemente().length, 1, 'în bandă');
      w.schimba({ raport: raport('Idle'), proaspat: true });
      if (cum === 'idle-vechi') w.schimba({ proaspat: false });
      else w.s.eveniment({ tip: 'manual', id: '#G1', text: '$G' });
      k.clic('confirmare');
      if (cum === 'G-in-drum') w.s.eveniment({ tip: 'primit', linie: '[GC:G0 G54 G17 G21 G90 G94 M5 M9 T0 F0 S0]' });
      w.s.eveniment({ tip: 'primit', linie: 'ok' });
      w.schimba({ raport: raport('Idle'), proaspat: true });
      if (a) {
        c.elibereaza();
        for (let i = 0; i < 100 && a.cereri() === 0; i++) await clipa(2);
      } else await clipa();
      // Omul pornește un jog.
      w.schimba({ raport: raport('Jog'), proaspat: true });
      if (a) a.elibereaza(); else c.elibereaza();
      await clipa(60);
      assert.equal(pesteMiscare(deschise), 0, 'o confirmare peste jog, fără clic');
      assert.equal(deschise.length, 0);
      assert.deepEqual(poarta.elemente().map((e) => `${e.fel}:${e.stare}`), ['confirmare:gata']);
      // Clicul de acum o deschide, în chiar pasul lui (peste jog: omul a cerut-o acum, iar fereastra are Oprește).
      k.clic('confirmare');
      assert.deepEqual(deschise, [{ misca: true, clic: true }]);
      w.confirmari.at(-1)?.raspunde(false);
      assert.deepEqual(await pana(cerere, 300), { ok: false, cod: 'renuntat' });
    });
  }
}

/** Plasele de probă, ținute până la `elibereaza`. */
function plasaTinuta() {
  const PLASA = cutie(0, 0, 0, 20, 10, 5).map((x) => x + 1e-9);
  const o = new Uint8Array(8 + 8 * PLASA.length), d = new DataView(o.buffer);
  for (let i = 0; i < 4; i++) o[i] = 'CVD1'.charCodeAt(i);
  d.setUint32(4, PLASA.length / 9, true);
  PLASA.forEach((x, kk) => { d.setFloat64(8 + 8 * kk, x, true); });
  let elibereaza!: () => void;
  const tinut = new Promise<void>((r) => { elibereaza = r; });
  class BlobTinut extends Blob { override arrayBuffer(): Promise<ArrayBuffer> { return tinut.then(() => super.arrayBuffer()); } }
  return { date: new BlobTinut([o]), elibereaza };
}

async function laImprimantaDe(w: ReturnType<typeof lume>) {
  const poarta = creeazaPoarta(() => masinaSeMisca(w.stare()));
  const k = clicuri(poarta);
  const aratate: { readonly misca: boolean; readonly clic: boolean; readonly piese: readonly PiesaTrimisa[] }[] = [];
  const trimite = laImprimanta({ ocupata: () => false, arata: (p) => { aratate.push({ misca: masinaSeMisca(w.stare()), clic: k.inClic(), piese: p }); } },
    usa(poarta, 'imprimanta', { id: 'ext', nume: 'Ext' }), () => {});
  const t = plasaTinuta();
  await servesteImprimanta(['imprimanta'], 'Ext', 'trimite', [[{ nume: 'p', bucati: 1, date: t.date }]], trimite, () => false, 'ext');
  return { poarta, k, aratate, t };
}

// R2 (recenzia Opus): la imprimantă, clicul dat cu un Idle vechi, iar un jog pornit cât se citesc plasele.
test('R2 imprimanta: clic cu Idle vechi, jog pornit cât se citesc plasele: fereastra nu se deschide; piesele rămân gata, iar un clic o deschide', async () => {
  const w = lume({ raport: raport('Jog') });
  const { poarta, k, aratate, t } = await laImprimantaDe(w);
  assert.deepEqual(poarta.elemente().map((e) => e.fel), ['imprimanta']);
  w.schimba({ raport: raport('Idle'), proaspat: false });
  k.clic('imprimanta');
  w.schimba({ raport: raport('Idle'), proaspat: true });
  await clipa();
  w.schimba({ raport: raport('Jog'), proaspat: true });
  t.elibereaza();
  await clipa(40);
  assert.equal(aratate.length, 0, 'fereastra Imprimanta peste jog');
  assert.deepEqual(poarta.elemente().map((e) => `${e.fel}:${e.stare}`), ['imprimanta:gata']);
  k.clic('imprimanta');
  assert.deepEqual(aratate.map((x) => ({ misca: x.misca, clic: x.clic })), [{ misca: true, clic: true }]);
});

// RB (recenzia „def”): clicul dat cu mașina în mișcare (un jog), apoi oprită și pornită iar cât se citesc plasele.
test('RB imprimanta: clic în mișcare, oprire și pornire nouă cât se citesc plasele: fereastra nu se deschide până la clicul de acum', async () => {
  const w = lume({ raport: raport('Jog') });
  const { poarta, k, aratate, t } = await laImprimantaDe(w);
  k.clic('imprimanta');
  w.schimba({ raport: raport('Idle'), proaspat: true });
  await clipa();
  w.schimba({ raport: raport('Jog'), proaspat: true });
  t.elibereaza();
  await clipa(30);
  assert.equal(aratate.length, 0);
  assert.deepEqual(poarta.elemente().map((e) => `${e.fel}:${e.stare}`), ['imprimanta:gata']);
});

test('imprimanta, fără mișcare după clic: la capătul citirii fereastra se deschide singură (mașina oprită, raport proaspăt)', async () => {
  const w = lume({ raport: raport('Jog') });
  const { poarta, k, aratate, t } = await laImprimantaDe(w);
  k.clic('imprimanta');
  assert.deepEqual(poarta.elemente().map((e) => `${e.fel}:${e.stare}`), ['imprimanta:pregatire']);
  w.schimba({ raport: raport('Idle'), proaspat: true });
  t.elibereaza();
  await clipa(30);
  assert.deepEqual(aratate.map((x) => ({ misca: x.misca, clic: x.clic })), [{ misca: false, clic: false }]);
  assert.equal(poarta.elemente().length, 0);
});

// R3 / RA (ambele recenzii): clicul cu mașina în mișcare, oprirea, apoi alt jog cât se calculează amprenta.
for (const cum of ['R3', 'RA'] as const) {
  test(`${cum}: clic în mișcare, mașina oprită, alt jog cât se calculează amprenta: nicio confirmare peste jog-ul nou`, async (t) => {
    const { w, m, poarta, k, u, deschise } = await pesteAlOmului();
    w.schimba({ raport: raport('Jog'), proaspat: true });
    const c = tinuta('G54\nG0 X1\n');
    const a = amprentaTinuta(t);
    const cerere = m.incarca('ext.nc', cum === 'RA' ? c.date : oct('G54\nG0 X1\n'), 'Ext', 'ext', u);
    await clipa();
    assert.equal(poarta.elemente().length, 1);
    k.clic('confirmare');
    w.schimba({ raport: raport('Idle'), proaspat: true });
    c.elibereaza();
    for (let i = 0; i < 100 && a.cereri() === 0; i++) await clipa(2);
    assert.equal(a.cereri(), 1, 'verificarea a trecut, amprenta se calculează');
    w.schimba({ raport: raport('Jog'), proaspat: true });
    a.elibereaza();
    await clipa(60);
    assert.equal(deschise.length, 0, 'confirmarea peste jog-ul nou');
    w.confirmari.at(-1)?.raspunde(false);
    poarta.renunta('confirmare');
    assert.deepEqual(await pana(cerere, 300), { ok: false, cod: 'renuntat' });
  });
}

// RC (recenzia „def”): mașina stă, dar raportul e vechi (după un `ok`): clicul, apoi un jog cât se calculează amprenta.
test('RC: clic cu raportul vechi, jog cât se calculează amprenta: nicio confirmare peste jog', async (t) => {
  const { w, m, poarta, k, u, deschise } = await pesteAlOmului();
  w.schimba({ raport: raport('Jog'), proaspat: true });
  const a = amprentaTinuta(t);
  const cerere = m.incarca('ext.nc', oct('G54\nG0 X1\n'), 'Ext', 'ext', u);
  await clipa();
  w.schimba({ raport: raport('Idle'), proaspat: false });
  k.clic('confirmare');
  w.schimba({ raport: raport('Idle'), proaspat: true });
  for (let i = 0; i < 100 && a.cereri() === 0; i++) await clipa(2);
  w.schimba({ raport: raport('Jog'), proaspat: true });
  a.elibereaza();
  await clipa(50);
  assert.equal(deschise.length, 0);
  poarta.renunta('confirmare');
  assert.deepEqual(await pana(cerere, 300), { ok: false, cod: 'renuntat' });
});

// R6 (recenzia Opus): locul extensiei e ținut pe toată pregătirea (citirea, verificarea, amprenta), și după un clic.
test('R6: o a doua cerere a aceleiași extensii, cât se calculează amprenta primei (pregătirea pornită de clic), primește „ocupat”', async (t) => {
  const { w, m, poarta, k, u } = await pesteAlOmului();
  w.schimba({ raport: raport('Jog'), proaspat: true });
  const prima = m.incarca('ext.nc', oct('G54\nG0 X1\n'), 'Ext', 'ext', u);
  await clipa();
  const a = amprentaTinuta(t);
  k.clic('confirmare');
  for (let i = 0; i < 100 && a.cereri() === 0; i++) await clipa(2);
  const aDoua = await pana(m.incarca('ext2.nc', oct('G54\nG0 X2\n'), 'Ext', 'ext', u), 200);
  assert.deepEqual(aDoua, { ok: false, cod: 'ocupat' });
  a.elibereaza();
  await clipa(40);
  poarta.renunta('confirmare');
  w.confirmari.at(-1)?.raspunde(false);
  assert.deepEqual(await pana(prima, 300), { ok: false, cod: 'renuntat' });
});

// P2 / W3 (ambele recenzii): verificarea (și amprenta, capătul ei) nu rulează pentru un program deja schimbat ori peste o lucrare
// pornită între citire și verificare; iar pornită, se oprește când se schimbă.
for (const ce of ['schimbat', 'in-lucru'] as const) {
  test(`verificarea nu rulează cu ${ce === 'schimbat' ? 'programul schimbat' : 'o lucrare pornită'} între citire și ea`, async (t) => {
    const { w, m, u } = await pesteAlOmului();
    const a = amprentaTinuta(t);
    a.elibereaza();
    const c = tinuta('G54\nG0 X1\n');
    const cerere = m.incarca('ext.nc', c.date, 'Ext', 'ext', u);
    await clipa();
    if (ce === 'schimbat') w.s.eveniment({ tip: 'incarca', program: await alOmului('G54\nG0 X9\n') });
    else w.schimba({ faza: 'trimite' });
    const inainte = a.cereri();
    c.elibereaza();
    assert.deepEqual(await pana(cerere, 300), { ok: false, cod: ce });
    assert.equal(a.cereri(), inainte, 'verificarea a rulat degeaba');
    assert.equal(w.confirmari.length, 0);
  });
}

// P2 / W3, pe drumul direct (sender gol): mașina pornită cât se citesc datele dă „in-miscare” înaintea verificării, nu după ea
// (abonarea la sesiune oprește pregătirea doar la program schimbat ori la o lucrare pornită; mișcarea o judecă judecata de după
// citire).
test('drumul direct: un jog pornit cât se citesc datele dă „in-miscare” fără verificare', async (t) => {
  const w = lume();
  const m = invelisMasina(w.s, w.fi);
  const a = amprentaTinuta(t);
  a.elibereaza();
  const c = tinuta('G54\nG0 X1\n');
  const cerere = m.incarca('ext.nc', c.date, 'Ext', 'ext');
  await clipa();
  w.schimba({ raport: raport('Jog'), proaspat: true });
  const inainte = a.cereri();
  c.elibereaza();
  assert.deepEqual(await pana(cerere, 300), { ok: false, cod: 'in-miscare' });
  assert.equal(a.cereri(), inainte, 'verificarea a rulat degeaba');
  assert.equal(w.stare().flux.program, null);
});

// Cererea gata în bandă (pregătită cât mașina se mișca), apoi omul își încarcă alt program: clicul de după n-o mai arată spre
// confirmare (ar înlocui alt program decât cel arătat la cerere), ci dă „schimbat”.
test('confirmarea gata în bandă, programul schimbat de om între timp: clicul nu mai deschide confirmarea, ci dă „schimbat”', async () => {
  const { w, m, poarta, k, u, deschise } = await pesteAlOmului();
  w.schimba({ raport: raport('Jog'), proaspat: true });
  const cerere = m.incarca('ext.nc', oct('G54\nG0 X1\n'), 'Ext', 'ext', u);
  await clipa();
  k.clic('confirmare');
  for (let i = 0; i < 100 && poarta.elemente()[0]?.stare !== 'gata'; i++) await clipa(2);
  assert.deepEqual(poarta.elemente().map((e) => `${e.fel}:${e.stare}`), ['confirmare:gata']);
  w.s.eveniment({ tip: 'incarca', program: await alOmului('G54\nG0 X9\n') });
  k.clic('confirmare');
  assert.equal(deschise.length, 0, 'confirmarea s-a deschis pentru un program schimbat');
  assert.deepEqual(await pana(cerere, 300), { ok: false, cod: 'schimbat' });
});

for (const ce of ['schimbat', 'in-lucru'] as const) test(`verificarea pornită se oprește când ${ce === 'schimbat' ? 'programul de acum se schimbă' : 'pornește o lucrare'} (workerul închis), fără confirmare`, async (t) => {
  const vechi = (globalThis as { Worker?: unknown }).Worker;
  const inchise: string[] = [];
  class WorkerFals {
    onmessage: ((e: MessageEvent) => void) | null = null;
    onerror: ((e: ErrorEvent) => void) | null = null;
    onmessageerror: (() => void) | null = null;
    postMessage(): void { inchise.push('trimis'); }
    terminate(): void { inchise.push('inchis'); }
  }
  (globalThis as { Worker?: unknown }).Worker = WorkerFals;
  t.after(() => { (globalThis as { Worker?: unknown }).Worker = vechi; });
  const { w, m, u } = await pesteAlOmului();
  const cerere = m.incarca('ext.nc', oct('G54\nG0 X1\n'), 'Ext', 'ext', u);
  for (let i = 0; i < 50 && inchise.length === 0; i++) await clipa(2);
  assert.deepEqual(inchise, ['trimis'], 'verificarea a pornit în worker');
  if (ce === 'schimbat') w.s.eveniment({ tip: 'incarca', program: await alOmului('G54\nG0 X9\n') });
  else w.schimba({ faza: 'trimite' });
  assert.deepEqual(await pana(cerere, 300), { ok: false, cod: ce });
  assert.deepEqual(inchise, ['trimis', 'inchis']);
  assert.equal(w.confirmari.length, 0);
});

test('extensia oprită cât se verifică programul: workerul se închide, cererea primește „renunțat”', async (t) => {
  const vechi = (globalThis as { Worker?: unknown }).Worker;
  const jurnal: string[] = [];
  class WorkerFals {
    onmessage: ((e: MessageEvent) => void) | null = null;
    onerror: ((e: ErrorEvent) => void) | null = null;
    onmessageerror: (() => void) | null = null;
    postMessage(): void { jurnal.push('trimis'); }
    terminate(): void { jurnal.push('inchis'); }
  }
  (globalThis as { Worker?: unknown }).Worker = WorkerFals;
  t.after(() => { (globalThis as { Worker?: unknown }).Worker = vechi; });
  const { m, u } = await pesteAlOmului();
  const cerere = m.incarca('ext.nc', oct('G54\nG0 X1\n'), 'Ext', 'ext', u);
  for (let i = 0; i < 50 && jurnal.length === 0; i++) await clipa(2);
  m.anuleaza('ext');
  assert.deepEqual(await pana(cerere, 300), { ok: false, cod: 'renuntat' });
  assert.deepEqual(jurnal, ['trimis', 'inchis']);
});

// R4, R5 (recenzia Opus): vestile.
test('R4: vestea „s-a închis” a unei extensii rămâne lângă cererea altei extensii, trecută pe loc; nu se pierde fără urmă', () => {
  let misca = true;
  const p = creeazaPoarta(() => misca);
  p.treci({ fel: 'imprimanta', extensie: { id: 'a', nume: 'A' }, fa: () => {}, renunta: () => {} });
  p.opresteExtensia('a');
  misca = false;
  let aratata = 0;
  p.treci({ fel: 'extensie', extensie: { id: 'b', nume: 'B' }, fa: () => { aratata++; }, renunta: () => {} });
  assert.equal(aratata, 1);
  assert.deepEqual(p.elemente().map((e) => `${e.fel}:${e.detaliu?.ce ?? ''}:${e.extensie.id}`), ['veste:inchisa:a']);
  // A doua veste, a altei extensii, stă lângă prima.
  misca = true;
  p.treci({ fel: 'imprimanta', extensie: { id: 'c', nume: 'C' }, fa: () => {}, renunta: () => {} });
  p.opresteExtensia('c');
  assert.deepEqual(p.elemente().map((e) => `${e.fel}:${e.detaliu?.ce ?? ''}:${e.extensie.id}`), ['veste:inchisa:a', 'veste:inchisa:c']);
});

test('R5: o a doua închidere a aceleiași extensii, fără piese, nu-i ia vestea', () => {
  const p = creeazaPoarta(() => true);
  p.treci({ fel: 'imprimanta', extensie: { id: 'a', nume: 'A' }, fa: () => {}, renunta: () => {} });
  p.opresteExtensia('a');
  p.opresteExtensia('a');
  assert.deepEqual(p.elemente().map((e) => `${e.fel}:${e.detaliu?.ce ?? ''}`), ['veste:inchisa']);
});

test('repornirea (`host.reporneste()`, o versiune nouă peste ea) lasă pieselor vestea „a pornit din nou”, nu „s-a închis”', () => {
  const p = creeazaPoarta(() => true);
  p.treci({ fel: 'imprimanta', extensie: { id: 'a', nume: 'A' }, fa: () => {}, renunta: () => {} });
  p.opresteExtensia('a', 'repornita');
  assert.deepEqual(p.elemente().map((e) => `${e.fel}:${e.detaliu?.ce ?? ''}`), ['veste:repornita']);
  // Fără piese, o repornire nu lasă nicio veste.
  const q = creeazaPoarta(() => true);
  q.treci({ fel: 'confirmare', extensie: { id: 'a', nume: 'A' }, fa: () => {}, renunta: () => {} });
  q.opresteExtensia('a', 'repornita');
  assert.deepEqual(q.elemente(), []);
});

test('închisă după o veste a ei (plase stricate, o repornire), fără piese în bandă: vestea spune că s-a închis', () => {
  for (const ce of ['stricate', 'repornita'] as const) {
    const p = creeazaPoarta(() => true);
    if (ce === 'stricate') p.treci({ fel: 'veste', extensie: { id: 'a', nume: 'A' }, detaliu: { ce }, fa: () => {}, renunta: () => {} }, true);
    else {
      p.treci({ fel: 'imprimanta', extensie: { id: 'a', nume: 'A' }, fa: () => {}, renunta: () => {} });
      p.opresteExtensia('a', 'repornita');
    }
    assert.deepEqual(p.elemente().map((e) => `${e.fel}:${e.detaliu?.ce ?? ''}`), [`veste:${ce}`]);
    p.opresteExtensia('a');
    assert.deepEqual(p.elemente().map((e) => `${e.fel}:${e.detaliu?.ce ?? ''}`), ['veste:inchisa'], ce);
  }
});

// O pregătire pornită pe loc (mașina oprită) se oprește (semnalul ei) când o cerere nouă de aceeași cheie îi ia locul, ori când
// extensia se oprește: citirea și verificarea (workerul) nu merg mai departe degeaba.
test('pregătirea pe loc se oprește când o cerere nouă de aceeași cheie îi ia locul ori când extensia se oprește', async () => {
  for (const cum of ['inlocuita', 'oprita'] as const) {
    const p = creeazaPoarta(() => false);
    const semnale: AbortSignal[] = [];
    const renuntari: string[] = [];
    const cerere = (id: string) => ({
      fel: 'confirmare' as const, extensie: { id, nume: id }, fa: () => {}, renunta: () => { renuntari.push(id); },
      pregateste: (semnal: AbortSignal) => { semnale.push(semnal); return new Promise<boolean>(() => {}); },
    });
    assert.equal(p.treci(cerere('a')), 'acum');
    assert.equal(semnale.length, 1);
    if (cum === 'inlocuita') p.treci(cerere('b'));
    else p.opresteExtensia('a');
    await clipa();
    assert.equal(semnale[0]!.aborted, true, `${cum}: pregătirea veche a mers mai departe`);
    assert.deepEqual(renuntari, ['a']);
  }
});

// Interclasări la întâmplare (felia 3.Bu-16): cereri ale extensiilor (încărcări peste programul omului, piese la imprimantă),
// datele și amprenta gata, clicuri, mișcarea pornită și oprită, rapoarte vechi, `$G` în drum, programul schimbat de om. Invarianta:
// nicio fereastră a porții (confirmarea, fereastra Imprimanta) nu se deschide cu mașina în mișcare decât într-un clic, în chiar
// pasul lui; și niciuna peste alta (cel mult o confirmare deschisă).
test('interclasări la întâmplare: o fereastră a porții peste mișcare doar într-un clic, în pasul lui', async (t) => {
  let s = 0x3b16;
  const aleator = (n: number): number => { s = (s * 1103515245 + 12345) >>> 0; return (s >>> 16) % n; };
  const digest = crypto.subtle.digest.bind(crypto.subtle);
  const amprente: (() => void)[] = [];
  // Doar amprentele programelor aduse de extensii se țin; ale programelor omului (puse direct) trec.
  let tine = false;
  t.mock.method(crypto.subtle, 'digest', async (...a: Parameters<SubtleCrypto['digest']>) => {
    if (tine) await new Promise<void>((r) => { amprente.push(r); });
    return digest(...a);
  });
  const alOmuluiLiber = async (text: string) => { const v = tine; tine = false; try { return await alOmului(text); } finally { tine = v; } };
  let incalcari = 0, deschideri = 0, clicuriGata = 0;
  const coduri = new Map<string, number>();
  for (let runda = 0; runda < 60; runda++) {
    tine = false;
    const { w, m, poarta, k, deschise } = await pesteAlOmului();
    tine = true;
    const aratate: { misca: boolean; clic: boolean }[] = [];
    const trimite = laImprimanta({ ocupata: () => false, arata: () => { aratate.push({ misca: masinaSeMisca(w.stare()), clic: k.inClic() }); } },
      usa(poarta, 'imprimanta', { id: 'imp', nume: 'Imp' }), () => {});
    const date: (() => void)[] = [];
    const plase: (() => void)[] = [];
    for (let pas = 0; pas < 40; pas++) {
      switch (aleator(12)) {
        case 0: {
          const c = tinuta('G54\nG0 X1\n');
          date.push(c.elibereaza);
          const id = `ext${aleator(2)}`;
          void m.incarca(`e${pas}.nc`, c.date, 'Ext', id, usa(poarta, 'confirmare', { id, nume: 'Ext' }, { ce: 'incarca' })).then((r) => { coduri.set(r.ok ? 'ok' : r.cod, (coduri.get(r.ok ? 'ok' : r.cod) ?? 0) + 1); });
          break;
        }
        case 1: { const pl = plasaTinuta(); plase.push(pl.elibereaza); void servesteImprimanta(['imprimanta'], 'Imp', 'trimite', [[{ nume: 'p', bucati: 1, date: pl.date }]], trimite, () => false, 'imp'); break; }
        case 2: for (const f of date.splice(0)) f(); break;
        case 3: for (const f of plase.splice(0)) f(); break;
        case 4: for (const f of amprente.splice(0)) f(); break;
        case 5: { const e = poarta.elemente()[aleator(poarta.elemente().length + 1)]; if (e) { if (e.stare === 'gata') clicuriGata++; k.clic(e.cheie ?? e.fel); } break; }
        case 6: w.schimba({ raport: raport('Jog'), proaspat: true }); break;
        case 7: w.schimba({ raport: raport('Idle'), proaspat: true }); break;
        case 8: w.schimba({ proaspat: false }); break;
        case 9: if (!w.stare().flux.inZbor.length) w.s.eveniment({ tip: 'manual', id: `#G${pas}`, text: '$G' }); else { w.s.eveniment({ tip: 'primit', linie: 'ok' }); } break;
        case 10: w.s.eveniment({ tip: 'incarca', program: await alOmuluiLiber(`G54\nG0 X${pas}\n`) }); break;
        case 11: w.confirmari.at(-1)?.raspunde(false); break;
      }
      await clipa(0);
    }
    for (const f of [...date, ...plase, ...amprente]) f();
    await clipa(5);
    w.confirmari.at(-1)?.raspunde(false);
    for (const e of poarta.elemente()) poarta.renunta(e.cheie);
    deschideri += deschise.length + aratate.length;
    incalcari += pesteMiscare(deschise) + aratate.filter((x) => x.misca && !x.clic).length;
    let deschisa = 0;
    for (const c of w.confirmari) { deschisa += c ? 1 : -1; assert.ok(deschisa <= 1, 'două confirmări deodată'); }
  }
  assert.equal(incalcari, 0, 'ferestre deschise peste mișcare fără clic');
  assert.ok(deschideri > 8, `destule deschideri (${deschideri})`);
  assert.ok(clicuriGata > 5, `destule clicuri pe cereri gata (${clicuriGata})`);
});
