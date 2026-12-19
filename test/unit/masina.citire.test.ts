/**
 * „Ia setările de la mașină” (ADR 0295, alegerea 6a; felia 28.9↑d): sesiunea senderului citește `$$` pe canalul manual și
 * întoarce liniile `$N=…`, cu rezultatul; controlerului nu-i pleacă nimic altceva (nicio scriere de setări). Pe mașina simulată
 * (emulatorul GRBL 1.1h), fără port, într-o lucrare, cu portul închis înaintea răspunsului. Învelișul ferestrei Mașina judecă
 * întâi dacă se poate citi (legată, fără lucrare, fără alarmă, oprită) și dă Setărilor doar liniile de setări; extensiile nu-l
 * primesc (serviciul `masina` nu știe de el).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deschideSimulata } from '../../src/machine/MasinaSimulata.ts';
import { EmulatorGrbl } from '../../src/machine/emulator.ts';
import { fluxNou, type Faza, type StareFlux } from '../../src/machine/flux.ts';
import { incarcaProgram } from '../../src/machine/program.ts';
import type { Raport, StareMasina } from '../../src/machine/raspunsuri.ts';
import { SesiuneMasina, type CodControler, type RezultatComanda, type StareSesiune } from '../../src/machine/sesiune.ts';
import { invelisMasina, refuzCitire, type FereastraInvelis, type SesiuneInvelis } from '../../src/app/masinaExtensii.ts';
import { servesteMasina } from '../../src/extensii/masina.ts';
import { CeasFals, octeti, primitiFaraTimpReal, programDeLinii } from './ajutor-sender.ts';

/** Ce răspunde un GRBL 1.1h din fabrică la `$$`, citit direct de la un emulator, fără sesiune. */
function setariDinFabrica(): string[] {
  const e = new EmulatorGrbl();
  e.scrie('$$\n');
  return e.citeste().filter((l) => /^\$\d+=/.test(l));
}

/** Așteaptă promisiunea cât ceasul fals merge înainte (răspunsurile mașinii simulate vin doar pe timere). O citire agățată cade aici. */
async function cuCeas<T>(ceas: CeasFals, p: Promise<T>, pasMs = 50, pasi = 200): Promise<T> {
  let gata = false, rez: T | undefined;
  void p.then((x) => { gata = true; rez = x; });
  for (let k = 0; k < pasi && !gata; k++) await ceas.avanseaza(pasMs);
  assert.ok(gata, 'răspunsul n-a venit');
  return rez as T;
}

async function simulataIdle(): Promise<{ s: SesiuneMasina; ceas: CeasFals; sim: ReturnType<typeof deschideSimulata> }> {
  const ceas = new CeasFals();
  const s = new SesiuneMasina(ceas);
  const sim = deschideSimulata({ ceas, viteza: () => 100 });
  await s.conecteaza(sim);
  for (let k = 0; k < 20 && (s.stare().flux.raport?.stare !== 'Idle' || s.stare().wcsActiv === null); k++) await ceas.avanseaza(100);
  assert.equal(s.stare().flux.raport?.stare, 'Idle');
  return { s, ceas, sim };
}

test('sesiunea citește $$ de la mașina simulată: liniile $N=… și ok; controlerului îi pleacă doar „$$” (după $G-ul propriu)', { timeout: 10_000 }, async () => {
  const { s, ceas, sim } = await simulataIdle();
  const r = await cuCeas(ceas, s.citesteSetari());
  assert.equal(r.rezultat, 'ok');
  const fabrica = setariDinFabrica();
  assert.ok(fabrica.length > 20, `${fabrica.length} setări`);
  assert.deepEqual(r.date.filter((l) => /^\$\d+=/.test(l)), fabrica);
  // Ce a primit emulatorul, fără octeții de timp real: citirea WCS-ului a sesiunii, apoi citirea noastră. Nicio scriere `$N=…`.
  assert.equal(primitiFaraTimpReal(sim.emulator), '$G\n$$\n');
  // Citirea e o comandă a omului, la vedere în jurnal: trimis „$$”, apoi liniile și „ok”.
  const jurnal = s.stare().jurnal;
  const i = jurnal.findIndex((l) => l.fel === 'trimis' && l.text === '$$');
  assert.ok(i >= 0, 'citirea nu e în jurnal');
  assert.deepEqual(jurnal.slice(i + 1).filter((l) => l.fel === 'raspuns').map((l) => l.text), [...fabrica, 'ok']);
  // O a doua citire dă aceleași setări: prima n-a schimbat nimic în controler.
  const r2 = await cuCeas(ceas, s.citesteSetari());
  assert.deepEqual(r2.date.filter((l) => /^\$\d+=/.test(l)), fabrica);
  assert.equal(primitiFaraTimpReal(sim.emulator), '$G\n$$\n$$\n');
  await s.deconecteaza();
});

test('fără port, citirea se refuză pe loc (pierdut), cu refuzul în jurnal, fără nimic scris', { timeout: 10_000 }, async () => {
  const s = new SesiuneMasina(new CeasFals());
  const r = await s.citesteSetari();
  assert.deepEqual(r, { rezultat: 'pierdut', date: [] });
  assert.deepEqual(s.stare().jurnal.map((l) => [l.fel, l.cod]), [['refuz', 'neconectat']]);
});

test('într-o lucrare, fluxul refuză citirea (regula 7): pierdut pe loc; controlerului nu-i pleacă „$$”', { timeout: 10_000 }, async () => {
  const { s, ceas, sim } = await simulataIdle();
  const p = await incarcaProgram(octeti('G90\nG54\nG1 X40 F100\nG1 X0\n'), { sursa: 'fisier' });
  assert.ok(p.ok);
  if (!p.ok) return;
  s.eveniment({ tip: 'incarca', program: p.program });
  s.eveniment({ tip: 'start' });
  await ceas.avanseaza(50);
  assert.equal(s.stare().flux.faza !== 'terminat', true);
  const r = await s.citesteSetari();
  assert.deepEqual(r, { rezultat: 'pierdut', date: [] });
  for (let k = 0; k < 400 && s.stare().flux.faza !== 'terminat'; k++) await ceas.avanseaza(100);
  assert.ok(!primitiFaraTimpReal(sim.emulator).includes('$$'));
  await s.deconecteaza();
});

test('portul se închide înainte de răspuns: citirea se încheie cu pierdut, nu așteaptă la nesfârșit', { timeout: 10_000 }, async () => {
  const { s, ceas } = await simulataIdle();
  const p = s.citesteSetari();
  let rez: { rezultat: RezultatComanda; date: readonly string[] } | null = null;
  void p.then((x) => { rez = x; });
  await s.deconecteaza();
  await ceas.avanseaza(0);
  assert.deepEqual(rez, { rezultat: 'pierdut', date: [] });
});

/* ── Învelișul ferestrei Mașina ─────────────────────────────────────────────────────────────────────────────────────── */

const raport = (stare: StareMasina): Raport => ({ stare, sub: null, pozitie: { cadru: 'masina', valori: [0, 0, 0] }, wco: null, buffer: null, avans: null, turatie: null, override: null });
const alarma = (cod: number): CodControler => ({ nr: 1, fel: 'alarma', cod, la: { tip: 'controler' } });

function sesiune(flux: Partial<StareFlux>, alte: Partial<StareSesiune> = {}): StareSesiune {
  return {
    conexiune: 'conectat', transport: 'simulat', flux: { ...fluxNou(), raport: raport('Idle'), ...flux }, jurnal: [], eroare: null,
    wcsActiv: 'G54', procedura: null, familie: null, cod: null, alarma: null, repornire: false, ...alte,
  };
}

test('refuzCitire: legată și oprită (Idle sau fără raport încă) se poate; altfel motivul', () => {
  assert.equal(refuzCitire(sesiune({})), null);
  assert.equal(refuzCitire(sesiune({ raport: null })), null);
  assert.equal(refuzCitire(sesiune({}, { conexiune: 'deconectat', transport: null })), 'neconectat');
  for (const faza of ['trimite', 'golire', 'bariera', 'terminare', 'suspendat'] as Faza[]) {
    assert.equal(refuzCitire(sesiune({ faza, program: programDeLinii(10), raport: raport('Idle') })), 'in-lucru', faza);
  }
  assert.equal(refuzCitire(sesiune({ raport: raport('Alarm') })), 'alarma');
  assert.equal(refuzCitire(sesiune({}, { alarma: alarma(1) })), 'alarma');
  for (const st of ['Run', 'Hold', 'Jog', 'Home', 'Door', 'Check', 'Sleep'] as StareMasina[]) {
    assert.equal(refuzCitire(sesiune({ raport: raport(st) })), 'ocupat', st);
  }
  assert.equal(refuzCitire(sesiune({ coada: [{ id: 'x', text: '$G' }] })), 'ocupat');
  assert.equal(refuzCitire(sesiune({}, { procedura: { fel: 'wcs', wcs: 'G55', rezultat: 'in-curs' } })), 'ocupat');
  // O procedură încheiată nu mai ține mașina.
  assert.equal(refuzCitire(sesiune({}, { procedura: { fel: 'wcs', wcs: 'G55', rezultat: 'ok' } })), null);
});

/** O sesiune falsă pentru înveliș: starea dată de probă, citirea cu răspunsul dat, numărate. */
function sesiuneFalsa(st: StareSesiune, raspuns: { rezultat: RezultatComanda; date: readonly string[] }) {
  let citiri = 0;
  const s: SesiuneInvelis = {
    stare: () => st,
    aboneaza: () => () => {},
    eveniment: () => {},
    citesteSetari: () => { citiri++; return Promise.resolve(raspuns); },
  };
  return { s, citiri: () => citiri };
}
const fereastra = (): FereastraInvelis => ({ nume: () => null, permis: () => true, confirmare: () => {}, incarcat: () => {}, avertizat: () => {} });

test('învelișul: Setările primesc doar liniile $N=… ale răspunsului; erorile, pierderea și golul ca motive', async () => {
  const date = ['$0=10', '[MSG:ceva]', '$110=500.000', 'Grbl ceva', '$130=200.000'];
  let f = sesiuneFalsa(sesiune({}), { rezultat: 'ok', date });
  assert.equal(invelisMasina(f.s, fereastra()).motivCitire(), null);
  assert.deepEqual(await invelisMasina(f.s, fereastra()).citesteSetari(), { ok: true, rezultat: '$0=10\n$110=500.000\n$130=200.000' });
  f = sesiuneFalsa(sesiune({}), { rezultat: 9, date: [] });
  assert.deepEqual(await invelisMasina(f.s, fereastra()).citesteSetari(), { ok: false, cod: 'eroare:9' });
  f = sesiuneFalsa(sesiune({}), { rezultat: 'pierdut', date: [] });
  assert.deepEqual(await invelisMasina(f.s, fereastra()).citesteSetari(), { ok: false, cod: 'pierdut' });
  f = sesiuneFalsa(sesiune({}), { rezultat: 'ok', date: ['[MSG:nimic]'] });
  assert.deepEqual(await invelisMasina(f.s, fereastra()).citesteSetari(), { ok: false, cod: 'gol' });
});

test('învelișul: cu un motiv, citirea nu ajunge la sesiune; cât așteaptă o confirmare, e ocupat', async () => {
  for (const [st, cod] of [
    [sesiune({}, { conexiune: 'deconectat', transport: null }), 'neconectat'],
    [sesiune({ faza: 'trimite', program: programDeLinii(10), raport: raport('Run') }), 'in-lucru'],
    [sesiune({ raport: raport('Alarm') }), 'alarma'],
    [sesiune({ raport: raport('Jog') }), 'ocupat'],
  ] as const) {
    const f = sesiuneFalsa(st, { rezultat: 'ok', date: ['$0=10'] });
    const m = invelisMasina(f.s, fereastra());
    assert.equal(m.motivCitire(), cod);
    assert.deepEqual(await m.citesteSetari(), { ok: false, cod });
    assert.equal(f.citiri(), 0, cod);
  }
  // O pornire cerută de o extensie așteaptă confirmarea omului: citirea nu se strecoară între ele.
  const f = sesiuneFalsa(sesiune({ faza: 'pregatit', program: programDeLinii(10) }), { rezultat: 'ok', date: ['$0=10'] });
  const m = invelisMasina(f.s, fereastra());
  void m.porneste('Extensia');
  assert.equal(m.motivCitire(), 'ocupat');
  assert.deepEqual(await m.citesteSetari(), { ok: false, cod: 'ocupat' });
  assert.equal(f.citiri(), 0);
  m.anuleaza();
});

test('extensiile nu primesc citirea: serviciul `masina` n-o știe', async () => {
  const f = sesiuneFalsa(sesiune({}), { rezultat: 'ok', date: ['$0=10'] });
  const m = invelisMasina(f.s, fereastra());
  const r = await servesteMasina({ id: 'x', nume: 'X', permisiuni: ['masina'] }, 'citesteSetari', [],
    { activ: true, masina: () => m, asteapta: () => Promise.resolve(m), trimite: () => Promise.resolve(null) });
  assert.deepEqual(r, { ok: false, eroare: 'masina:necunoscut' });
  assert.equal(f.citiri(), 0);
});
