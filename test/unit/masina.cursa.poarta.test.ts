/**
 * Poarta întrebată din nou după fiecare așteptare (felia 3.Bu-14; recenziile lui 3.Bu-13). `masinaSeMisca` se judeca o singură
 * dată, înaintea citirii programului: omul putea porni un jog, un homing, o palpare sau un G0 cât se citeau datele (un Blob de
 * 32 MB din cadru: 110–150 ms în Edge) sau cât se calcula amprenta, iar atunci programul se punea cu mașina în mișcare (drumul
 * direct), ori confirmarea (modală) se deschidea peste ea. Probele recenzenților (cursa porții, sonda T1, T2, T6), scrise întâi.
 */
import { test, type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import type { StareFlux } from '../../src/machine/flux.ts';
import type { StareSesiune } from '../../src/machine/sesiune.ts';
import { doarRaportVechi, invelisMasina, masinaSeMisca } from '../../src/app/masinaExtensii.ts';
import { creeazaPoarta, usa } from '../../src/extensii/poarta.ts';
import { servesteMasina } from '../../src/extensii/masina.ts';
import { alOmului, clipa, lume, oct, raport, tinuta } from './ajutor-masina-extensii.ts';

/** Promisiunea, ori `blocat` dacă nu se încheie în `ms` (o probă care cade repede, nu la termenul ei). */
const pana = <T>(p: Promise<T>, ms = 1000): Promise<T | 'blocat'> => Promise.race([p, clipa(ms).then(() => 'blocat' as const)]);

/** Amprenta ținută (`crypto.subtle.digest`): verificarea s-a încheiat, programul încă nu e pus. */
function amprentaTinuta(t: TestContext): { elibereaza: () => void; ceruta: () => boolean } {
  const digest = crypto.subtle.digest.bind(crypto.subtle);
  let elibereaza!: () => void;
  const tinut = new Promise<void>((r) => { elibereaza = r; });
  let ceruta = false;
  t.mock.method(crypto.subtle, 'digest', async (...a: Parameters<SubtleCrypto['digest']>) => { ceruta = true; await tinut; return digest(...a); });
  return { elibereaza, ceruta: () => ceruta };
}

test('sender gol (T1): poarta trecută, omul pornește un jog cât se citește; programul nu se pune, cererea primește „in-miscare”', async () => {
  const w = lume();
  const m = invelisMasina(w.s, w.fi);
  const c = tinuta('G54\nG0 X1\n');
  const cerere = m.incarca('ext.nc', c.date, 'Proba', 'proba');
  await clipa();
  w.schimba({ raport: raport('Jog'), proaspat: true });
  assert.equal(masinaSeMisca(w.stare()), true);
  c.elibereaza();
  assert.deepEqual(await cerere, { ok: false, cod: 'in-miscare' });
  assert.deepEqual(w.incarcatLa, [], 'nimic pus');
  assert.equal(w.stare().flux.program, null);
  assert.equal(w.numele(), null, 'numele din fereastră nu se schimbă');
});

test('sender gol: cu mașina pornită cât se citesc datele, verificarea (partea sincronă, ~3 s la 32 MB) nu mai rulează', async () => {
  const w = lume();
  const m = invelisMasina(w.s, w.fi);
  // Un program pe care verificarea îl refuză (nu se termină cu `\n`): dacă verificarea ar rula, ar veni refuzul ei.
  const c = tinuta('G54\nG0 X1');
  const cerere = m.incarca('ext.nc', c.date, 'Proba', 'proba');
  await clipa();
  w.schimba({ raport: raport('Jog'), proaspat: true });
  c.elibereaza();
  assert.deepEqual(await cerere, { ok: false, cod: 'in-miscare' });
});

test('sender gol (T2): o palpare pornește cât se citește: „in-miscare”', async () => {
  const w = lume();
  const m = invelisMasina(w.s, w.fi);
  const c = tinuta('G54\nG0 X1\n');
  const cerere = m.incarca('ext.nc', c.date, 'Proba', 'proba');
  await clipa();
  w.schimba({}, { procedura: { fel: 'palpare', stare: { pas: 'cauta' } } as unknown as StareSesiune['procedura'] });
  c.elibereaza();
  assert.deepEqual(await cerere, { ok: false, cod: 'in-miscare' });
  assert.deepEqual(w.incarcatLa, []);
});

test('sender gol: un jog pornit cât se calculează amprenta (după verificare): programul tot nu se pune', async (t) => {
  const w = lume();
  const m = invelisMasina(w.s, w.fi);
  const a = amprentaTinuta(t);
  const cerere = m.incarca('ext.nc', oct('G54\nG0 X1\n'), 'Proba', 'proba');
  for (let i = 0; i < 50 && !a.ceruta(); i++) await clipa(2);
  assert.ok(a.ceruta(), 'verificarea s-a încheiat, amprenta se calculează');
  w.schimba({ raport: raport('Jog'), proaspat: true });
  a.elibereaza();
  assert.deepEqual(await cerere, { ok: false, cod: 'in-miscare' });
  assert.deepEqual(w.incarcatLa, []);
});

test('pe drumul extensiilor (T6, Blob): omul pornește un jog cât se citește Blob-ul; „masina:in-miscare”, nimic pus', async () => {
  const w = lume();
  const m = invelisMasina(w.s, w.fi);
  const servicii = { activ: true, masina: () => m, asteapta: async () => m, oprita: () => false, trimite: async () => ({ tip: 'primit' }) };
  let elibereaza!: () => void;
  const tinut = new Promise<void>((r) => { elibereaza = r; });
  let citit = false;
  class BlobTinut extends Blob { override arrayBuffer(): Promise<ArrayBuffer> { citit = true; return tinut.then(() => super.arrayBuffer()); } }
  const cerere = servesteMasina({ id: 'proba', nume: 'Proba', permisiuni: ['masina'] }, 'incarca', ['ext.nc', new BlobTinut(['G54\nG0 X1\n'])], servicii as never);
  for (let i = 0; i < 20 && !citit; i++) await new Promise((r) => { setImmediate(r); });
  assert.ok(citit);
  w.s.eveniment({ tip: 'manual', id: 'om-j', text: '$J=G91 X50 F500' });
  w.schimba({ raport: raport('Jog'), proaspat: true });
  elibereaza();
  assert.deepEqual(await cerere, { ok: false, eroare: 'masina:in-miscare' });
  assert.deepEqual(w.incarcatLa, []);
});

/** Peste programul omului, cu poarta adevărată: ușa se deschide pe loc (mașina oprită). */
async function pesteAlOmului() {
  const w = lume();
  const m = invelisMasina(w.s, w.fi);
  const p0 = await alOmului();
  w.s.eveniment({ tip: 'incarca', program: p0 });
  const poarta = creeazaPoarta(() => masinaSeMisca(w.stare()));
  const u = usa(poarta, 'confirmare', { id: 'ext', nume: 'Ext' }, { ce: 'incarca' });
  return { w, m, p0, poarta, u };
}

test('peste programul omului: ușa deschisă pe loc, un jog pornit cât se citește; confirmarea (modală) nu se deschide, cererea se repune în bandă', async () => {
  const { w, m, poarta, u } = await pesteAlOmului();
  const c = tinuta('G54\nG0 X1\n');
  const cerere = m.incarca('ext.nc', c.date, 'Ext', 'ext', u);
  await clipa();
  assert.equal(poarta.elemente().length, 0, 'ușa s-a deschis pe loc: nimic în bandă');
  w.schimba({ raport: raport('Jog'), proaspat: true });
  c.elibereaza();
  await clipa(50);
  assert.equal(w.confirmari.filter((x) => x !== null).length, 0, 'nicio confirmare peste mașina în mișcare');
  assert.deepEqual(poarta.elemente().map((e) => `${e.fel}:${e.detaliu?.ce}`), ['confirmare:incarca'], 'cererea așteaptă în bandă');
  // Clicul omului pe bandă (cu mașina încă în mișcare): confirmarea se arată, cerută de el.
  poarta.deschide('confirmare');
  await clipa(50);
  assert.equal(w.confirmari.filter((x) => x !== null).length, 1);
  w.confirmari.at(-1)?.raspunde(false);
  assert.deepEqual(await cerere, { ok: false, cod: 'renuntat' });
});

test('peste programul omului: un jog pornit cât se calculează amprenta; confirmarea se repune în bandă, nu se deschide', async (t) => {
  const { w, m, poarta, u } = await pesteAlOmului();
  const a = amprentaTinuta(t);
  const cerere = m.incarca('ext.nc', oct('G54\nG0 X1\n'), 'Ext', 'ext', u);
  for (let i = 0; i < 50 && !a.ceruta(); i++) await clipa(2);
  assert.ok(a.ceruta());
  w.schimba({ raport: raport('Jog'), proaspat: true });
  a.elibereaza();
  await clipa(50);
  assert.equal(w.confirmari.filter((x) => x !== null).length, 0);
  assert.equal(poarta.elemente().length, 1);
  // Mașina s-a oprit și omul n-a dat clic: tot în bandă (o cerere din bandă pleacă doar la clicul lui).
  w.schimba({ raport: raport('Idle'), proaspat: true });
  await clipa(20);
  assert.equal(w.confirmari.filter((x) => x !== null).length, 0);
  poarta.renunta('confirmare');
  assert.deepEqual(await cerere, { ok: false, cod: 'renuntat' });
});

test('peste programul omului: cu mașina pornită cât se citesc datele, verificarea (în worker, felia 3.Bu-16) merge mai departe; un refuz nu deschide nimic și nu așteaptă clicul', async () => {
  const { w, m, poarta, u } = await pesteAlOmului();
  // Un program pe care verificarea îl refuză (nu se termină cu `\n`).
  const c = tinuta('G54\nG0 X1');
  const cerere = m.incarca('ext.nc', c.date, 'Ext', 'ext', u);
  await clipa();
  w.schimba({ raport: raport('Jog'), proaspat: true });
  c.elibereaza();
  assert.deepEqual(await pana(cerere), { ok: false, cod: 'program:fara-final:2' });
  assert.equal(poarta.elemente().length, 0);
  assert.equal(w.confirmari.length, 0);
});

// `deOm` e adevărat doar dacă mașina se mișca în clipa clicului (felia 3.Bu-15; recenziile lui 3.Bu-14): omul care dă clic cu
// mașina oprită n-a cerut nimic peste o mișcare, deci pasul următor se judecă din nou, ca o ușă deschisă pe loc. Probele
// recenzenților (R1 / A, R2 / B, A2), aduse în repo.
for (const clipaJogului of ['citire', 'amprenta'] as const) {
  test(`clic pe bandă cu mașina oprită (cererea rămasă de la o lucrare), jog pornit cât se ${clipaJogului === 'citire' ? 'citesc datele' : 'calculează amprenta'}: confirmarea nu se deschide, cererea se întoarce în bandă`, async (t) => {
    const { w, m, poarta, u } = await pesteAlOmului();
    w.schimba({ raport: raport('Jog'), proaspat: true });
    const c = tinuta('G54\nG0 X1\n');
    const a = clipaJogului === 'amprenta' ? amprentaTinuta(t) : null;
    const cerere = m.incarca('ext.nc', c.date, 'Ext', 'ext', u);
    await clipa();
    assert.equal(poarta.elemente().length, 1, 'în bandă');
    w.schimba({ raport: raport('Idle'), proaspat: true });
    assert.equal(masinaSeMisca(w.stare()), false, 'mașina stă la clic');
    poarta.deschide('confirmare');
    if (a) {
      c.elibereaza();
      for (let i = 0; i < 50 && !a.ceruta(); i++) await clipa(2);
      assert.ok(a.ceruta());
    } else await clipa();
    w.schimba({ raport: raport('Jog'), proaspat: true });
    if (a) a.elibereaza();
    else c.elibereaza();
    await clipa(50);
    assert.equal(w.confirmari.filter((x) => x !== null).length, 0, 'nicio confirmare (modală) peste jog-ul pornit după clic');
    assert.deepEqual(poarta.elemente().map((e) => `${e.fel}:${e.detaliu?.ce}`), ['confirmare:incarca'], 'cererea așteaptă iar în bandă');
    // Al doilea clic, cu mașina în mișcare: omul cere confirmarea peste mișcare; se arată.
    poarta.deschide('confirmare');
    await clipa(50);
    assert.equal(w.confirmari.filter((x) => x !== null).length, 1);
    w.confirmari.at(-1)?.raspunde(false);
    assert.deepEqual(await pana(cerere), { ok: false, cod: 'renuntat' });
  });
}

test('clic pe bandă cât rulează o lucrare: „in-lucru” pe loc, fără să citească și să verifice programul', async () => {
  const { w, m, poarta, u } = await pesteAlOmului();
  w.schimba({ raport: raport('Jog'), proaspat: true });
  let citiri = 0;
  const cerere = m.incarca('ext.nc', async () => { citiri++; return oct('G54\nG0 X1\n'); }, 'Ext', 'ext', u);
  await clipa();
  assert.equal(poarta.elemente().length, 1);
  w.schimba({ faza: 'trimite', raport: raport('Run'), proaspat: true });
  poarta.deschide('confirmare');
  assert.deepEqual(await pana(cerere), { ok: false, cod: 'in-lucru' });
  assert.equal(citiri, 0, 'programul nu se citește (~3 s la 32 MB, cu Oprește blocat): răspunsul era oricum „in-lucru”');
});

test('după citire, un program schimbat de om ori o lucrare pornită se spun înaintea verificării, nu după ea', async () => {
  // Un program pe care verificarea îl refuză (nu se termină cu `\n`): dacă verificarea ar rula, refuzul ei ar veni întâi.
  {
    const { w, m, u } = await pesteAlOmului();
    const c = tinuta('G54\nG0 X1');
    const cerere = m.incarca('ext.nc', c.date, 'Ext', 'ext', u);
    await clipa();
    w.s.eveniment({ tip: 'incarca', program: await alOmului('G54\nG0 X7\n') });
    c.elibereaza();
    assert.deepEqual(await pana(cerere), { ok: false, cod: 'schimbat' });
  }
  {
    // Clicul cu mașina în mișcare (omul a cerut-o), apoi o lucrare pornită cât se citește.
    const { w, m, poarta, u } = await pesteAlOmului();
    w.schimba({ raport: raport('Jog'), proaspat: true });
    const c = tinuta('G54\nG0 X1');
    const cerere = m.incarca('ext.nc', c.date, 'Ext', 'ext', u);
    await clipa();
    poarta.deschide('confirmare');
    await clipa();
    w.schimba({ faza: 'trimite', raport: raport('Run'), proaspat: true });
    c.elibereaza();
    assert.deepEqual(await pana(cerere), { ok: false, cod: 'in-lucru' });
  }
});

test('programul schimbat de om cât se calculează amprenta (după verificare): „schimbat”, fără confirmare (felia 3.Bu-15)', async (t) => {
  // Schimbarea cât se citește se prinde înaintea verificării; aceasta vine după ea, înaintea confirmării.
  const { w, m, u } = await pesteAlOmului();
  const altul = await alOmului('G54\nG0 X7\n');
  const a = amprentaTinuta(t);
  const cerere = m.incarca('ext.nc', oct('G54\nG0 X1\n'), 'Ext', 'ext', u);
  for (let i = 0; i < 50 && !a.ceruta(); i++) await clipa(2);
  assert.ok(a.ceruta());
  w.s.eveniment({ tip: 'incarca', program: altul });
  a.elibereaza();
  assert.deepEqual(await pana(cerere), { ok: false, cod: 'schimbat' });
  assert.equal(w.confirmari.filter((x) => x !== null).length, 0);
});

test('locul extensiei e ținut cât se calculează amprenta programului arătat spre confirmare: a doua cerere a ei primește „ocupat”', async (t) => {
  const { w, m, u } = await pesteAlOmului();
  const a = amprentaTinuta(t);
  const prima = m.incarca('ext.nc', oct('G54\nG0 X1\n'), 'Ext', 'ext', u);
  for (let i = 0; i < 50 && !a.ceruta(); i++) await clipa(2);
  assert.ok(a.ceruta());
  assert.deepEqual(await pana(m.incarca('ext2.nc', oct('G54\nG0 X2\n'), 'Ext', 'ext', u), 300), { ok: false, cod: 'ocupat' });
  a.elibereaza();
  await clipa(50);
  assert.equal(w.confirmari.filter((x) => x !== null).length, 1);
  w.confirmari.at(-1)?.raspunde(false);
  assert.deepEqual(await pana(prima), { ok: false, cod: 'renuntat' });
});

test('confirmarea: programul schimbat de om cât se citește (T05) dă „schimbat”, fără să se arate confirmarea', async () => {
  const { w, m, u } = await pesteAlOmului();
  const c = tinuta('G54\nG0 X1\n');
  const cerere = m.incarca('ext.nc', c.date, 'Ext', 'ext', u);
  await clipa();
  w.s.eveniment({ tip: 'incarca', program: await alOmului('G54\nG0 X7\n') });
  c.elibereaza();
  assert.deepEqual(await pana(cerere), { ok: false, cod: 'schimbat' });
  assert.equal(w.confirmari.filter((x) => x !== null).length, 0, 'nicio confirmare pentru un program care nu mai e cel arătat');
});

test('cât cererea așteaptă în bandă după citire, locul extensiei e liber: o cerere nouă a ei o înlocuiește (ca orice cerere nouă)', async () => {
  const { w, m, poarta, u } = await pesteAlOmului();
  const c = tinuta('G54\nG0 X1\n');
  const prima = m.incarca('ext.nc', c.date, 'Ext', 'ext', u);
  await clipa();
  w.schimba({ raport: raport('Jog'), proaspat: true });
  c.elibereaza();
  await clipa(50);
  assert.equal(poarta.elemente().length, 1);
  const aDoua = m.incarca('ext2.nc', oct('G54\nG0 X2\n'), 'Ext', 'ext', u);
  assert.deepEqual(await pana(prima), { ok: false, cod: 'renuntat' }, 'cererea veche din bandă e înlocuită');
  assert.deepEqual(poarta.elemente().map((e) => e.dinNou), [true]);
  // Clicul pornește pregătirea cererii noi; cu mașina încă în mișcare, rămâne gata, iar clicul următor o deschide (felia 3.Bu-16).
  poarta.deschide('confirmare');
  await clipa(50);
  assert.deepEqual(poarta.elemente().map((e) => e.stare), ['gata']);
  poarta.deschide('confirmare');
  assert.equal(w.confirmari.at(-1)?.nume, 'ext2.nc');
  w.confirmari.at(-1)?.raspunde(true);
  assert.equal((await aDoua).ok, true);
});

test('`$G`-ul sesiunii în drum (primul Idle după banner, după o lucrare): cererea așteaptă răspunsul și raportul următor, nu refuză pe loc', async () => {
  const G = [{ cost: 3, date: [], sursa: { tip: 'manual', id: '#G7' } }] as unknown as StareFlux['inZbor'];
  const w = lume({ inZbor: G });
  assert.equal(masinaSeMisca(w.stare()), true);
  assert.equal(doarRaportVechi(w.stare()), true);
  assert.equal(doarRaportVechi(lume({ inZbor: G, raport: raport('Jog') }).stare()), false, 'cu un Jog, nu');
  const omul = [{ cost: 3, date: [], sursa: { tip: 'manual', id: 'om-1' } }] as unknown as StareFlux['inZbor'];
  assert.equal(doarRaportVechi(lume({ inZbor: omul }).stare()), false, 'o comandă a omului în drum, nu');
  const m = invelisMasina(w.s, w.fi);
  const cerere = m.incarca('a.nc', oct('G54\nG0 X1\n'), 'A', 'a');
  await clipa(50);
  assert.equal(w.stare().flux.program, null);
  // Răspunsul lui `$G` (`ok` face raportul vechi), apoi raportul următor.
  w.schimba({ inZbor: [], proaspat: false });
  await clipa(20);
  assert.equal(w.stare().flux.program, null, 'după `ok`, încă raportul vechi');
  w.schimba({ proaspat: true });
  assert.equal((await cerere).ok, true);
});

test('așteptarea raportului se încheie la un raport proaspăt, nu la orice publicare (zgomotul jurnalului, al rapoartelor)', async () => {
  const w = lume({ proaspat: false });
  const m = invelisMasina(w.s, w.fi);
  const cerere = m.incarca('a.nc', oct('G54\nG0 X1\n'), 'A', 'a');
  let gata = false;
  void cerere.then(() => { gata = true; });
  for (let i = 0; i < 4; i++) { await clipa(30); w.schimba({}); }
  assert.equal(gata, false, 'zgomotul nu încheie așteptarea');
  w.schimba({ proaspat: true });
  assert.equal((await cerere).ok, true);
});
