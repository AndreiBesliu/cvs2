/**
 * Gărzile senderului după auditul din 21.12 (felia 3.Bn, ADR 0151; `docs/linii/audit-21-12.md`, constatările 3–6 și citirile în
 * Alarm):
 * - pornirea, continuarea și reluarea pleacă doar pe un raport proaspăt cu mașina oprită (Idle; la reluare și `Hold:0`): cât ține
 *   un jog, GRBL refuză G-code-ul (`error:9`) și s-ar pierde antetul, WCS-ul și axul;
 * - o linie cu `M0` / `M1` și alte cuvinte se refuză la încărcare (altfel retragerea și `M5` de pe ea n-ar pleca); la o oprire
 *   `M0` / `M1` cu axul pornit de program, fluxul nu-l socotește oprit: jog-ul, palparea, zero-ul și consola se refuză;
 * - cât lucrarea are punct de reluare, consola primește doar citiri (și jog-ul, la o oprire cu axul oprit);
 * - Oprește (și o alarmă) golește coada comenzilor omului, iar după Oprește nu pleacă nimic înaintea bannerului;
 * - citirile pleacă și pe un raport Alarm proaspăt (GRBL le primește), deci `$X` nu mai așteaptă în spatele lor.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EmulatorGrbl } from '../../src/machine/emulator.ts';
import { fluxNou, pas, refuzContinua, refuzReia, refuzStart, type Actiune, type Eveniment, type StareFlux } from '../../src/machine/flux.ts';
import { incarcaProgram, type ProgramIncarcat } from '../../src/machine/program.ts';
import { motivMiscare, PALPARE_IMPLICITA, refuzLucrare } from '../../src/machine/proceduri.ts';
import { SesiuneMasina, type Transport } from '../../src/machine/sesiune.ts';
import { CeasFals, octeti, primitiFaraTimpReal, ruleaza } from './ajutor-sender.ts';

const ANTET = 'G90 G17 G21 G94\nG54\n';
async function program(text: string, sursa: 'export' | 'fisier' = 'export'): Promise<ProgramIncarcat> {
  const r = await incarcaProgram(octeti(text), { sursa });
  if (!r.ok) assert.fail(`${r.cod} la linia ${r.linie}`);
  return r.program;
}
const incarcat = (p: ProgramIncarcat): StareFlux => pas(fluxNou(), { tip: 'incarca', program: p }).stare;
const raport = (stare: string): string => `<${stare}|MPos:0.000,0.000,0.000|FS:0,0>`;
const dupa = (s: StareFlux, ...linii: string[]): StareFlux => linii.reduce((x, linie) => pas(x, { tip: 'primit', linie }).stare, s);
const refuzuri = (a: readonly Actiune[]) => a.filter((x) => x.tip === 'refuz');
const scris = (a: readonly Actiune[]): string =>
  a.filter((x): x is Extract<Actiune, { tip: 'scrie' }> => x.tip === 'scrie').map((x) => String.fromCharCode(...x.octeti)).join('');
const pierdute = (a: readonly Actiune[]): string[] =>
  a.filter((x): x is Extract<Actiune, { tip: 'raspuns' }> => x.tip === 'raspuns' && x.rezultat === 'pierdut').map((x) => x.id);
const manual = (s: StareFlux, id: string, text: string) => pas(s, { tip: 'manual', id, text });

// ——— Pornirea, continuarea, reluarea ———

test('start: doar pe un raport Idle venit după ultimul răspuns; fără raport, în Jog, Run sau Alarm se refuză (fara-idle)', async () => {
  const s0 = incarcat(await program(`${ANTET}G0 X1\n`));
  const refuz = { tip: 'refuz', eveniment: 'start', cod: 'fara-idle' };
  assert.deepEqual(pas(s0, { tip: 'start' }).actiuni, [refuz], 'fără niciun raport');
  for (const st of ['Jog', 'Run', 'Alarm', 'Hold:0', 'Door:0']) {
    assert.deepEqual(pas(dupa(s0, raport(st)), { tip: 'start' }).actiuni, [refuz], st);
    assert.equal(refuzStart(dupa(s0, raport(st))), 'fara-idle', st);
  }
  const idle = dupa(s0, raport('Idle'));
  assert.equal(refuzStart(idle), null);
  assert.deepEqual(refuzuri(pas(idle, { tip: 'start' }).actiuni), []);
  // Un jog trimis după Idle: după `ok`-ul lui, Idle-ul de dinainte nu mai dovedește nimic.
  const dupaJog = dupa(manual(idle, 'j', '$J=G91 G21 X100 F300').stare, 'ok');
  assert.deepEqual(dupaJog.inZbor, []);
  assert.equal(refuzStart(dupaJog), 'fara-idle');
  assert.equal(refuzStart(dupa(dupaJog, raport('Jog'))), 'fara-idle');
  assert.equal(refuzStart(dupa(dupaJog, raport('Jog'), raport('Idle'))), null);
  // Programul lipsă și faza rămân primele motive.
  assert.equal(refuzStart(dupa(fluxNou(), raport('Idle'))), 'fara-program');
});

test('continuă: la o oprire de sculă, cât ține jog-ul se refuză; după Idle, programul merge mai departe cu axul pornit, fără erori', async () => {
  const text = `${ANTET}M3 S9000\nG0 X5\nM5\nT2 M6\nG90 G21\nG54\nG0 Z5\nM3 S12000\nG4 P0.1\nG1 Z-1 F200\nG0 Z5\nM5\nM30\n`;
  const emu = new EmulatorGrbl();
  const r1 = ruleaza(emu, incarcat(await program(text)), { evenimente: [{ la: 1, e: { tip: 'start' } }], pana: (s) => s.faza === 'bariera' });
  assert.equal(r1.stare.faza, 'bariera');
  // Omul ridică freza cu un jog lung și apasă imediat Continuă.
  const r2 = ruleaza(emu, r1.stare, {
    evenimente: [
      { la: 0, e: { tip: 'manual', id: '#J1', text: '$J=G91 G21 Z30 F120' } },
      { la: 300, e: { tip: 'continua' } },
    ],
    pana: (s) => s.raport?.stare === 'Idle' && s.proaspat && s.inZbor.length === 0,
  });
  assert.deepEqual(refuzuri(r2.actiuni), [{ tip: 'refuz', eveniment: 'continua', cod: 'fara-idle' }]);
  assert.equal(r2.stare.faza, 'bariera', 'a rămas la oprire');
  assert.equal(refuzContinua(r2.stare), null, 'după Idle, Continuă e permisă');
  const r3 = ruleaza(emu, r2.stare, { evenimente: [{ la: 0, e: { tip: 'continua' } }] });
  assert.equal(r3.stare.faza, 'terminat');
  assert.deepEqual(r3.stare.erori, [], 'niciun error:9: antetul, WCS-ul și M3 au ajuns');
  assert.ok(/^M3 S12000$/m.test(primitiFaraTimpReal(emu)), 'M3 de după schimbarea sculei a plecat');
});

test('continuă: cât un jog abia trimis n-a primit răspuns (raportul Idle e de dinaintea lui), sau coada nu e goală, se refuză', async () => {
  const text = `${ANTET}M3 S9000\nG0 X5\nM5\nT2 M6\nG0 Z5\nM30\n`;
  const emu = new EmulatorGrbl();
  const r1 = ruleaza(emu, incarcat(await program(text)), { evenimente: [{ la: 1, e: { tip: 'start' } }], pana: (s) => s.faza === 'bariera' });
  const s = dupa(r1.stare, raport('Idle'));
  assert.equal(refuzContinua(s), null, 'pe Idle, cu nimic în drum, Continuă e permisă');
  // Jog-ul pleacă pe loc; până la ok-ul lui și la primul raport Jog, Idle-ul rămâne „proaspăt”.
  const j = manual(s, '#J1', '$J=G91 G21 Z30 F120');
  assert.equal(scris(j.actiuni), '$J=G91 G21 Z30 F120\n');
  assert.equal(j.stare.proaspat, true, 'raportul de dinainte e încă proaspăt');
  assert.equal(refuzContinua(j.stare), 'fara-idle', 'jog-ul e în drum');
  assert.deepEqual(refuzuri(pas(j.stare, { tip: 'continua' }).actiuni), [{ tip: 'refuz', eveniment: 'continua', cod: 'fara-idle' }]);
  // O comandă în coadă ține și ea Continuă. În flux coada se golește singură când nimic nu e în drum (`trimiteManuale`), deci
  // starea „nimic în drum, ceva în coadă” se face aici de mână, ca să judece chiar ramura cozii.
  const c = manual(j.stare, '#J2', '$J=G91 G21 Z1 F120');
  assert.equal(c.stare.coada.length, 1);
  const doarCoada: StareFlux = { ...dupa(s, raport('Idle')), coada: c.stare.coada };
  assert.equal(doarCoada.inZbor.length, 0);
  assert.equal(refuzContinua({ ...doarCoada, coada: [] }), null, 'fără coadă, aceeași stare e permisă');
  assert.equal(refuzContinua(doarCoada), 'fara-idle', 'coada nu e goală');
});

test('reia: după o eroare, doar pe un raport proaspăt Hold:0 sau Idle; în Hold:1, Run sau Jog se refuză (fara-idle)', async () => {
  const emu = new EmulatorGrbl();
  // G5 nu e cunoscut de GRBL 1.1: error:20 suspendă fluxul.
  const r1 = ruleaza(emu, incarcat(await program(`${ANTET}G0 X5\nG5 X1\nG0 X0\n`)), {
    evenimente: [{ la: 1, e: { tip: 'start' } }], pana: (s) => s.faza === 'suspendat',
  });
  assert.equal(r1.stare.faza, 'suspendat');
  for (const st of ['Hold:1', 'Run', 'Jog']) assert.equal(refuzReia(dupa(r1.stare, raport(st))), 'fara-idle', st);
  for (const st of ['Hold:0', 'Idle']) assert.equal(refuzReia(dupa(r1.stare, raport(st))), null, st);
  assert.deepEqual(pas(dupa(r1.stare, raport('Hold:1')), { tip: 'reia' }).actiuni, [{ tip: 'refuz', eveniment: 'reia', cod: 'fara-idle' }]);
  assert.deepEqual(refuzuri(pas(dupa(r1.stare, raport('Hold:0')), { tip: 'reia' }).actiuni), []);
});

// ——— M0 / M1 cu alte cuvinte, axul la o oprire străină ———

test('încărcarea: o linie cu M0 / M1 și alte cuvinte se refuză cu linia ei (bariera-amestecata), în orice program', async () => {
  for (const sursa of ['fisier', 'export'] as const) {
    for (const l of ['G0 Z30 M5 M0', 'M0 G0 Z30', 'M1 M5', 'G1 X1 M01']) {
      const r = await incarcaProgram(octeti(`${ANTET}G0 X1\n${l}\nG0 X0\n`), { sursa });
      assert.deepEqual(r.ok ? null : { cod: r.cod, linie: r.linie }, { cod: 'bariera-amestecata', linie: 3 }, `${sursa}: ${l}`);
    }
    // Singure (cu numărul liniei sau un comentariu), opririle rămân bariere.
    for (const l of ['M0', 'M00', 'N10 M0', 'M1 (verifica)', 'm0 ; pauza']) {
      const r = await incarcaProgram(octeti(`${ANTET}G0 X1\n${l}\nG0 X0\n`), { sursa });
      assert.ok(r.ok, `${sursa}: ${l}`);
      assert.deepEqual(r.program.bariere.get(3)?.length, 1, `${sursa}: ${l}`);
    }
  }
  // M6 cu T pe aceeași linie rămâne al postului nostru (un program exportat).
  assert.ok((await incarcaProgram(octeti(`${ANTET}M5\nT2 M6\nG0 X0\n`), { sursa: 'export' })).ok);
});

test('o oprire M0 cu axul pornit de program: senderul nu-l socotește oprit; jog-ul, palparea, zero-ul și consola se refuză, Continuă nu', async () => {
  const text = `${ANTET}M3 S10000\nG0 X1\nM0\nG0 X0\nM5\nM30\n`;
  const emu = new EmulatorGrbl();
  const r1 = ruleaza(emu, incarcat(await program(text, 'fisier')), { evenimente: [{ la: 1, e: { tip: 'start' } }], pana: (s) => s.faza === 'bariera' });
  assert.deepEqual(r1.stare.bariera, { linie: 4, ultima: 4, m6: false, ax: 'pornit' });
  assert.ok(!/^M5$/m.test(primitiFaraTimpReal(emu)), 'senderul nu oprește axul la un M0 (programul nu l-a cerut)');
  assert.equal(emu.ax, 10000, 'axul se învârte');
  const s = dupa(r1.stare, raport('Idle'));
  for (const fel of ['jog', 'palpare', 'zero-z'] as const) {
    assert.equal(motivMiscare({ conectat: true, procedura: false, faza: s.faza, stare: 'Idle', ax: s.bariera?.ax ?? null }, fel), 'ax-pornit', fel);
  }
  assert.deepEqual(refuzuri(manual(s, 'c', '$J=G91 G21 Z5 F300').actiuni), [{ tip: 'refuz', eveniment: 'manual', cod: 'manual-lucrare' }]);
  assert.deepEqual(refuzuri(manual(s, 'c', '$G').actiuni), [], 'o citire rămâne permisă');
  assert.equal(refuzContinua(s), null);
  const r2 = ruleaza(emu, s, { evenimente: [{ la: 0, e: { tip: 'continua' } }] });
  assert.equal(r2.stare.faza, 'terminat');
  assert.deepEqual(r2.stare.erori, []);
});

test('o oprire M0 după M5 (ca a postului nostru) are axul oprit: jog-ul și palparea sunt permise', async () => {
  const text = `${ANTET}M3 S10000\nG0 X1\nM5\nM0\nG0 X0\nM30\n`;
  const emu = new EmulatorGrbl();
  const r1 = ruleaza(emu, incarcat(await program(text, 'fisier')), { evenimente: [{ la: 1, e: { tip: 'start' } }], pana: (s) => s.faza === 'bariera' });
  assert.deepEqual(r1.stare.bariera, { linie: 5, ultima: 5, m6: false, ax: 'oprit' });
  assert.equal(motivMiscare({ conectat: true, procedura: false, faza: 'bariera', stare: 'Idle', ax: 'oprit' }, 'jog'), null);
  assert.equal(motivMiscare({ conectat: true, procedura: false, faza: 'bariera', stare: 'Idle', ax: 'oprit' }, 'palpare'), null);
});

// ——— Consola cât lucrarea are punct de reluare ———

test('consola la o oprire de sculă: G10 / G92 / G91 / G0 se refuză (manual-lucrare), citirile și jog-ul trec; procedurile trec', async () => {
  const text = `${ANTET}G0 X5\nM5\nT2 M6\nG90 G21\nG54\nG0 X0\nM30\n`;
  const emu = new EmulatorGrbl();
  const r1 = ruleaza(emu, incarcat(await program(text)), { evenimente: [{ la: 1, e: { tip: 'start' } }], pana: (s) => s.faza === 'bariera' });
  const s = dupa(r1.stare, raport('Idle'));
  const refuz = [{ tip: 'refuz', eveniment: 'manual', cod: 'manual-lucrare' }];
  for (const t of ['G10 L20 P1 X0 Y0', 'G92 X0 Y0', 'G91', 'G0 X-40', 'G10 L2 P1 Z-5', 'M3 S1000', '$H', '$X', 'G38.2 Z-10 F50']) {
    assert.deepEqual(refuzuri(manual(s, 'c', t).actiuni), refuz, t);
  }
  for (const t of ['$G', '$#', '$$', '$I', '$N', '$J=G91 G21 Z5 F300']) assert.deepEqual(refuzuri(manual(s, 'c', t).actiuni), [], t);
  // Procedurile (id-uri cu #) au gărzile lor (`motivMiscare`): zero-ul Z la oprire e al butonului.
  assert.deepEqual(refuzuri(manual(s, '#P1', 'G10 L20 P1 Z0').actiuni), []);
});

test('consola după o eroare (suspendat): G91 și G0 se refuză, ca jog-ul; după Reia, programul nu rulează în relativ', async () => {
  const emu = new EmulatorGrbl();
  const r1 = ruleaza(emu, incarcat(await program(`${ANTET}G0 X5\nG5 X1\nG0 X39\n`)), {
    evenimente: [{ la: 1, e: { tip: 'start' } }], pana: (s) => s.faza === 'suspendat',
  });
  const s = dupa(r1.stare, raport('Hold:0'));
  for (const t of ['G91', 'G0 X-40', '$J=G91 G21 X-40 F500', 'G20']) {
    assert.deepEqual(refuzuri(manual(s, 'c', t).actiuni), [{ tip: 'refuz', eveniment: 'manual', cod: 'manual-lucrare' }], t);
  }
  assert.deepEqual(refuzuri(manual(s, 'c', '$G').actiuni), [], 'o citire trece');
  const r2 = ruleaza(emu, s, {
    evenimente: [{ la: 0, e: { tip: 'manual', id: 'c', text: 'G91' } }, { la: 0, e: { tip: 'manual', id: 'd', text: 'G0 X-40' } }, { la: 300, e: { tip: 'reia' } }],
  });
  assert.equal(r2.stare.faza, 'terminat');
  assert.ok(Math.abs(emu.pozitie.x - 39) < 1e-6, `X ${emu.pozitie.x}`);
});

test('fără punct de reluare (un program încărcat, netrimis), consola primește orice comandă ca până acum', async () => {
  const s = dupa(incarcat(await program(`${ANTET}G0 X1\n`)), raport('Idle'));
  for (const t of ['G91', 'G10 L20 P1 X0 Y0', 'G0 X-40', '$H']) assert.deepEqual(refuzuri(manual(s, 'c', t).actiuni), [], t);
});

// ——— Oprește, alarma, bannerul ———

test('Oprește golește coada omului: după Ctrl-X nu pleacă jog-ul din coadă; o comandă nouă pleacă abia după banner', () => {
  let s = dupa(fluxNou(), raport('Idle'));
  s = manual(s, 'a', 'G4 P10').stare; // în zbor
  s = manual(s, 'b', '$J=G91 G21 X100 F500').stare; // în coadă, după G4
  assert.equal(s.coada.length, 1);
  const o = pas(s, { tip: 'opreste' });
  assert.equal(scris(o.actiuni), '\x18', 'doar resetul');
  assert.deepEqual(pierdute(o.actiuni).sort(), ['a', 'b']);
  assert.deepEqual(o.stare.coada, []);
  // Omul scrie o comandă înaintea bannerului: așteaptă.
  const m = manual(o.stare, 'c', 'G0 X1');
  assert.equal(scris(m.actiuni), '', 'nimic înaintea bannerului');
  const b = pas(m.stare, { tip: 'primit', linie: "Grbl 1.1h ['$' for help]" });
  assert.equal(scris(b.actiuni), 'G0 X1\n', 'după banner pleacă');
  assert.deepEqual(pierdute(b.actiuni), [], 'comanda de după Oprește nu se pierde la bannerul așteptat');
});

test('Oprește în lucru: nimic din program și nimic din coadă după reset; bannerul neașteptat golește coada', async () => {
  const emu = new EmulatorGrbl();
  const r1 = ruleaza(emu, incarcat(await program(`${ANTET}G1 X50 F100\nG1 X0\n`)), {
    evenimente: [{ la: 1, e: { tip: 'start' } }], pana: (s) => s.faza === 'terminare' || s.raport?.stare === 'Run',
  });
  const o = pas(r1.stare, { tip: 'opreste' });
  assert.equal(scris(o.actiuni), '\x18');
  assert.equal(o.stare.faza, 'pierdut');
  // Un banner fără Oprește (controlerul a repornit): comenzile din coadă nu mai sunt pentru el.
  let s = dupa(fluxNou(), raport('Idle'));
  s = manual(s, 'a', 'G4 P10').stare;
  s = manual(s, 'b', 'G0 X1').stare;
  const b = pas(s, { tip: 'primit', linie: "Grbl 1.1h ['$' for help]" });
  assert.deepEqual(pierdute(b.actiuni).sort(), ['a', 'b']);
  assert.equal(scris(b.actiuni), '');
});

test('Oprește în mișcare: ALARM:3 de după reset nu pierde comanda scrisă după Oprește; ea pleacă după banner', () => {
  let s = dupa(fluxNou(), raport('Idle'));
  s = manual(s, 'a', 'G4 P10').stare;
  const o = pas(s, { tip: 'opreste' });
  const x = manual(o.stare, 'x', '$X');
  assert.equal(scris(x.actiuni), '', 'nimic înaintea bannerului');
  const al = pas(x.stare, { tip: 'primit', linie: 'ALARM:3' });
  assert.deepEqual(pierdute(al.actiuni), [], '$X scris după Oprește nu se pierde la alarma resetului');
  const b = pas(al.stare, { tip: 'primit', linie: "Grbl 1.1h ['$' for help]" });
  assert.equal(scris(b.actiuni), '$X\n', 'după banner, $X pleacă');
});

test('după Oprește, Pornește așteaptă bannerul: un raport Idle venit înaintea lui nu lasă programul să plece în reset', async () => {
  const s0 = dupa(incarcat(await program(`${ANTET}G0 X1\nM30\n`)), raport('Idle'));
  const o = pas(s0, { tip: 'opreste' });
  // Un raport Idle aflat deja pe drum ajunge după Ctrl-X, înaintea bannerului.
  const s1 = dupa(o.stare, raport('Idle'));
  assert.equal(s1.proaspat, true);
  assert.equal(refuzStart(s1), 'fara-idle', 'înaintea bannerului, pornirea așteaptă');
  const st = pas(s1, { tip: 'start' });
  assert.deepEqual(refuzuri(st.actiuni), [{ tip: 'refuz', eveniment: 'start', cod: 'fara-idle' }]);
  assert.equal(scris(st.actiuni), '', 'nimic din program înaintea bannerului');
  const s2 = dupa(s1, "Grbl 1.1h ['$' for help]", raport('Idle'));
  assert.equal(refuzStart(s2), null, 'după banner și un Idle, pornirea e permisă');
});

test('o alarmă golește coada omului; comanda scrisă după alarmă pleacă', () => {
  let s = dupa(fluxNou(), raport('Idle'));
  s = manual(s, 'a', 'G4 P10').stare;
  s = manual(s, 'b', '$J=G91 G21 X100 F500').stare;
  const al = pas(s, { tip: 'primit', linie: 'ALARM:1' });
  assert.deepEqual(pierdute(al.actiuni).sort(), ['a', 'b']);
  assert.equal(scris(al.actiuni), '', 'jog-ul din coadă nu pleacă');
  const x = manual(dupa(al.stare, raport('Alarm')), 'x', '$X');
  assert.equal(scris(x.actiuni), '$X\n');
});

// ——— Citirile în Alarm ———

test('în Alarm, o citire pleacă pe un raport Alarm proaspăt, iar $X scris după ea nu rămâne blocat', () => {
  let s = dupa(fluxNou(), raport('Alarm'));
  const c = manual(s, 'r', '$$');
  assert.equal(scris(c.actiuni), '$$\n', 'citirea pleacă în Alarm');
  s = manual(c.stare, 'x', '$X').stare; // în coadă, după citire
  assert.equal(s.coada.length, 1);
  s = dupa(s, '$0=10');
  const t = pas(s, { tip: 'primit', linie: 'ok' });
  assert.equal(scris(t.actiuni), '$X\n', '$X pleacă imediat după răspunsul citirii');
  // O citire în Hold sau Run tot așteaptă (GRBL ar da error:8).
  for (const st of ['Hold:0', 'Run', 'Jog']) assert.equal(scris(manual(dupa(fluxNou(), raport(st)), 'r', '$#').actiuni), '', st);
});

test('o citire scrisă cu spații sau comentariu („$ g”, „$G (x)”) e recunoscută la fel de consolă și de coadă', async () => {
  const text = `${ANTET}M3 S10000\nG0 X1\nM0\nG0 X0\nM5\nM30\n`;
  const emu = new EmulatorGrbl();
  const r1 = ruleaza(emu, incarcat(await program(text, 'fisier')), { evenimente: [{ la: 1, e: { tip: 'start' } }], pana: (s) => s.faza === 'bariera' });
  const s = dupa(r1.stare, raport('Idle'));
  assert.equal(s.bariera?.ax, 'pornit');
  for (const t of ['$ g', '$G (x)', '$g']) {
    const r = manual(s, 'r', t);
    assert.deepEqual(refuzuri(r.actiuni), [], `${t}: primită ca citire`);
    assert.equal(scris(r.actiuni), `${t}\n`, `${t}: pleacă pe Idle-ul proaspăt, la oprirea cu axul pornit`);
  }
  // Fără niciun raport, o citire tot așteaptă unul proaspăt.
  assert.equal(scris(manual(fluxNou(), 'r', '$ g').actiuni), '', 'fără raport, citirea așteaptă');
});

// ——— Emulatorul ———

test('emulatorul: Pauza (!) în timpul unui jog îl anulează, ca GRBL 1.1 (fără Hold)', () => {
  const emu = new EmulatorGrbl();
  emu.scrie(octeti('$J=G91 G21 X100 F300\n'));
  emu.timp(100);
  assert.equal(emu.stare, 'Jog');
  emu.scrie(Uint8Array.of(0x21));
  emu.timp(200);
  assert.equal(emu.stare, 'Idle');
  const x = emu.pozitie.x;
  emu.timp(1000);
  assert.equal(emu.pozitie.x, x, 'nu se mai mișcă');
});

// Evenimentele folosite de probe au tipul lor (un nume greșit cade la compilare).
const _e: readonly Eveniment['tip'][] = ['start', 'continua', 'reia', 'opreste', 'manual'];
void _e;

test('axul la fiecare oprire, din program: M3 / M4 îl pornesc; M5, M2, M30 și schimbarea sculei (M6, unde senderul trimite M5) îl opresc', async () => {
  const p = await incarcaProgram(octeti('G54\nM3 S1000\nM0\nM5\nM0\nM03 S9000\nT2 M6\nM0\nM4 S1000\nM1\nM30\n'), { sursa: 'export' });
  assert.ok(p.ok);
  if (!p.ok) return;
  // Opririle 2 (după M3) și 9 (după M4) au axul pornit; 4 (după M5) și 7 (după M6) nu; oprirea pentru sculă nu e „pornită”.
  assert.deepEqual([...p.program.axPornit].sort((a, b) => a - b), [2, 9]);
});

// ——— Oprește în timpul unei proceduri (recenzia 51038105002) ———

/** Un transport în care spunem noi ce răspunde controlerul; ține minte liniile scrise (nu octeții de timp real). */
function transportFals() {
  let primit: ((o: Uint8Array) => void) | null = null;
  const scrise: string[] = [];
  const t: Transport = {
    fel: 'serial',
    scrie: (o) => { const x = new TextDecoder().decode(o); if (x.endsWith('\n')) scrise.push(x.trim()); return Promise.resolve(); },
    porneste: (p) => { primit = p; },
    inchide: () => Promise.resolve(),
  };
  return { t, scrise, spune: (l: string) => { primit?.(new TextEncoder().encode(`${l}\r\n`)); } };
}
async function clipa(): Promise<void> { for (let k = 0; k < 10; k++) await Promise.resolve(); }
const IDLE = '<Idle|MPos:0.000,0.000,0.000|FS:0,0>';
const GC = '[GC:G0 G54 G17 G21 G90 G94 M5 M9 T0 F0 S0]';
const DIEZ = ['[G54:0.000,0.000,-45.000]', '[G55:0.000,0.000,0.000]', '[G56:0.000,0.000,0.000]', '[G57:0.000,0.000,0.000]',
  '[G58:0.000,0.000,0.000]', '[G59:0.000,0.000,0.000]', '[G28:0.000,0.000,0.000]', '[G30:0.000,0.000,0.000]',
  '[G92:0.000,0.000,0.000]', '[TLO:0.000]', '[PRB:0.000,0.000,0.000:0]'];

async function sesiuneFalsa() {
  const s = new SesiuneMasina(new CeasFals());
  const f = transportFals();
  await s.conecteaza(f.t);
  f.spune(IDLE);
  await clipa();
  if (f.scrise.at(-1) === '$G') { f.spune(GC); f.spune('ok'); f.spune(IDLE); await clipa(); }
  return { s, f };
}
/** Oprește, apoi un raport Idle aflat deja pe drum, bannerul resetului și un Idle după el. */
async function opresteCuRaportInainteaBannerului(s: SesiuneMasina, f: ReturnType<typeof transportFals>): Promise<void> {
  s.eveniment({ tip: 'opreste' });
  await clipa();
  // Procedura se încheie la Oprește, nu abia la banner (care poate întârzia): omul vede pe loc că s-a întrerupt.
  const p = s.stare().procedura;
  assert.ok(p !== null && (p.fel === 'palpare' ? p.stare.pas === 'esuat' : p.rezultat === 'pierdut'), JSON.stringify(p));
  f.spune(IDLE);
  await clipa();
  assert.deepEqual(s.stare().flux.coada, [], 'înaintea bannerului nu se pune nimic intern în coadă (ar pleca singur după el)');
  f.spune("Grbl 1.1h ['$' for help]");
  await clipa();
  f.spune(IDLE);
  await clipa();
  f.spune(IDLE);
  await clipa();
}

test('Oprește între pașii palpării, cu un Idle venit înaintea bannerului: căutarea (G38.2) amânată nu mai pleacă', async () => {
  const { s, f } = await sesiuneFalsa();
  assert.equal(s.palpeaza({ ...PALPARE_IMPLICITA, wcs: 'G54' }), true);
  await clipa();
  assert.equal(f.scrise.at(-1), '$G');
  f.spune(GC);
  f.spune('ok');
  f.spune(IDLE);
  await clipa();
  // Unitatea raportării (felia 3.Bo): `$$`, cu `$13=0`.
  assert.equal(f.scrise.at(-1), '$$');
  f.spune('$13=0');
  f.spune('ok');
  f.spune(IDLE);
  await clipa();
  assert.equal(f.scrise.at(-1), '$#');
  for (const l of DIEZ) f.spune(l);
  f.spune('ok');
  await clipa();
  const p = s.stare().procedura;
  assert.ok(p?.fel === 'palpare' && p.stare.pas === 'cauta', JSON.stringify(p));
  assert.ok(!f.scrise.some((l) => l.includes('G38.2')), 'căutarea așteaptă un Idle proaspăt');
  await opresteCuRaportInainteaBannerului(s, f);
  assert.ok(!f.scrise.some((l) => l.includes('G38.2')), f.scrise.join(' | '));
  const dupa = s.stare().procedura;
  assert.ok(dupa?.fel === 'palpare' && dupa.stare.pas === 'esuat' && dupa.stare.motiv === 'intrerupt', JSON.stringify(dupa));
});

test('Oprește cât un zero așteaptă Idle-ul, cu un Idle venit înaintea bannerului: G10 nu mai pleacă, zero-ul e „pierdut”', async () => {
  const { s, f } = await sesiuneFalsa();
  assert.equal(s.jog({ Z: 0.1 }, 1000), true);
  await clipa();
  assert.equal(f.scrise.at(-1), '$J=G91 G21 Z0.100 F1000');
  f.spune('ok');
  await clipa();
  assert.equal(s.zero(['Z'], 'G54'), true);
  await clipa();
  assert.ok(!f.scrise.some((l) => l.startsWith('G10')), 'zero-ul așteaptă un Idle proaspăt');
  await opresteCuRaportInainteaBannerului(s, f);
  assert.ok(!f.scrise.some((l) => l.startsWith('G10')), f.scrise.join(' | '));
  assert.deepEqual(s.stare().procedura, { fel: 'zero', axe: ['Z'], wcs: 'G54', rezultat: 'pierdut' });
});

test('între Oprește și banner, cu un Idle venit înainte: zero-ul, WCS-ul, palparea și jog-ul se refuză (nimic nu pleacă după banner)', async () => {
  const { s, f } = await sesiuneFalsa();
  s.eveniment({ tip: 'opreste' });
  await clipa();
  f.spune(IDLE);
  await clipa();
  assert.equal(s.motiv('zero-z'), 'fara-raport', 'controlerul repornește: raportul de dinaintea bannerului nu mai spune nimic');
  assert.equal(s.zero(['Z'], 'G54'), false);
  assert.equal(s.alegeWcs('G55'), false);
  assert.equal(s.palpeaza({ ...PALPARE_IMPLICITA, wcs: 'G54' }), false);
  assert.equal(s.jog({ Z: 0.1 }, 1000), false);
  assert.equal(s.stare().procedura, null);
  assert.deepEqual(s.stare().flux.coada, []);
  const scriseInainte = f.scrise.length;
  f.spune("Grbl 1.1h ['$' for help]");
  await clipa();
  f.spune(IDLE);
  await clipa();
  f.spune(IDLE);
  await clipa();
  assert.ok(!f.scrise.slice(scriseInainte).some((l) => /^(G10|G5[4-9]|\$J=|G38)/.test(l)), f.scrise.slice(scriseInainte).join(' | '));
  // După banner (și citirea WCS-ului de după el), zero-ul merge din nou.
  if (f.scrise.at(-1) === '$G') { f.spune(GC); f.spune('ok'); f.spune(IDLE); await clipa(); }
  assert.equal(s.motiv('zero-z'), null);
  assert.equal(s.zero(['Z'], 'G54'), true);
  await clipa();
  assert.equal(f.scrise.at(-1), 'G10 L20 P1 Z0');
});

test('Pornește și Continuă arată întâi motivul procedurii în curs, nu „fără Idle” (regula 12)', () => {
  assert.equal(refuzLucrare(true, 'fara-idle'), 'procedura');
  assert.equal(refuzLucrare(true, null), 'procedura');
  assert.equal(refuzLucrare(false, 'fara-idle'), 'fara-idle');
  assert.equal(refuzLucrare(false, null), null);
  // Motivul procedurii înlocuiește doar „fără Idle”: fără program sau în altă fază, butonul rămâne oprit și după procedură.
  assert.equal(refuzLucrare(true, 'fara-program'), 'fara-program');
  assert.equal(refuzLucrare(true, 'faza'), 'faza');
});

test('start: o comandă în drum sau în coadă e „fără Idle”, nu „faza”; Pornește spune procedura și cât coboară palparea (3.Bo-5)', async () => {
  const idle = dupa(incarcat(await program(`${ANTET}G0 X1\n`)), raport('Idle'));
  assert.equal(refuzStart(idle), null);
  // Pasul cel mai lung al palpării: G38.2 pleacă și stă în drum până la atingere (ADR 0082 §3).
  const palpeaza = manual(idle, 'p', 'G38.2 Z-10 F100').stare;
  assert.equal(palpeaza.inZbor.length, 1);
  assert.equal(refuzStart(palpeaza), 'fara-idle', 'în drum');
  // Pasul următor, pus cât primul e încă în drum, așteaptă în coadă.
  const inCoada = manual(palpeaza, 'q', 'G91 G0 Z2').stare;
  assert.ok(inCoada.coada.length > 0);
  assert.equal(refuzStart(inCoada), 'fara-idle', 'în coadă');
  // Panoul: cu procedura în curs, butonul spune procedura pe tot drumul ei, nu doar între pași.
  for (const s of [palpeaza, inCoada, dupa(palpeaza, 'ok')]) assert.equal(refuzLucrare(true, refuzStart(s)), 'procedura');
  // Faza rămâne primul motiv: cu lucrarea pornită, o comandă în drum nu schimbă refuzul.
  const pornit = pas(idle, { tip: 'start' }).stare;
  assert.ok(pornit.inZbor.length > 0);
  assert.equal(refuzStart(pornit), 'faza');
  assert.equal(refuzLucrare(true, refuzStart(pornit)), 'faza');
});
