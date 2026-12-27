/**
 * Gărzile opririi confirmate (felia 3.Bu-13; recenziile lui 3.Bu-12): câte o probă pe fiecare condiție a lui `oprireConfirmata`
 * (raportul proaspăt, Idle / Alarm, procedura, comenzile în drum și în coadă), axul spus pe legătura veche (șters la deconectare),
 * axul spus de `$G` (`M3` / `M5`), Deconectează cerut de om, „Mașina s-a oprit” cu mașina legată și poarta după Oprește.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { masinaSeMisca } from '../../src/app/masinaExtensii.ts';
import { deschideSimulata } from '../../src/machine/MasinaSimulata.ts';
import { EmulatorGrbl } from '../../src/machine/emulator.ts';
import { incarcaProgram } from '../../src/machine/program.ts';
import { axDinGc, PALPARE_IMPLICITA } from '../../src/machine/proceduri.ts';
import { fluxNou, type StareFlux } from '../../src/machine/flux.ts';
import { oprireConfirmata, PERIOADA_RAPORT_MS, SesiuneMasina, type StareSesiune, type Transport } from '../../src/machine/sesiune.ts';
import { CeasFals, octeti, pornesteCandSePoate } from './ajutor-sender.ts';

const IDLE = '<Idle|MPos:0.000,0.000,0.000|FS:0,0>';
const GC5 = '[GC:G0 G54 G17 G21 G90 G94 M5 M9 T0 F0 S0]';
const GC3 = '[GC:G0 G54 G17 G21 G90 G94 M3 M9 T0 F0 S1000]';
async function clipa(): Promise<void> { for (let k = 0; k < 10; k++) await Promise.resolve(); }

/** Un controler în care spunem noi ce răspunde; ține minte liniile scrise; `cade` închide legătura din afară (cablul). */
function controlerFals(fel: Transport['fel'] = 'retea') {
  let primit: ((o: Uint8Array) => void) | null = null;
  let inchis: ((m: string | null) => void) | null = null;
  const scrise: string[] = [];
  const t: Transport = {
    fel,
    scrie: (o) => { const x = new TextDecoder().decode(o); if (x.endsWith('\n')) scrise.push(x.trim()); return Promise.resolve(); },
    porneste: (p, i) => { primit = p; inchis = i; },
    inchide: () => Promise.resolve(),
  };
  return {
    t, scrise,
    spune: (l: string) => { primit?.(new TextEncoder().encode(`${l}\r\n`)); },
    cade: () => { const i = inchis; primit = null; inchis = null; i?.('cablu'); },
  };
}
/** Legat, cu `$G`-ul sesiunii răspuns (`gc`), apoi un Idle proaspăt. */
async function legat(s: SesiuneMasina, gc: string | null = GC5, fel: Transport['fel'] = 'retea') {
  const c = controlerFals(fel);
  await s.conecteaza(c.t);
  c.spune(IDLE);
  await clipa();
  if (c.scrise.at(-1) === '$G') { if (gc !== null) c.spune(gc); c.spune('ok'); c.spune(IDLE); await clipa(); }
  return c;
}

test('`oprireConfirmata`, condiție cu condiție, pe stări construite: fiecare piedică o face falsă', () => {
  const raport = (stare: 'Idle' | 'Alarm' | 'Run' | 'Jog' | 'Hold'): StareFlux['raport'] => ({
    stare, sub: null, pozitie: { cadru: 'masina', valori: [0, 0, 0] }, wco: null, buffer: null, avans: null, turatie: null, override: null,
  });
  const baza: StareSesiune = {
    conexiune: 'conectat', transport: 'retea', flux: { ...fluxNou(), faza: 'liber', raport: raport('Idle'), proaspat: true, ax: false },
    jurnal: [], eroare: null, wcsActiv: 'G54', procedura: null, familie: null, cod: null, alarma: null, repornire: false, unitatiRaport: null,
  };
  const cu = (f: Partial<StareFlux>, alt: Partial<StareSesiune> = {}): StareSesiune => ({ ...baza, ...alt, flux: { ...baza.flux, ...f } });
  assert.equal(oprireConfirmata(baza), true);
  assert.equal(oprireConfirmata(cu({ raport: raport('Alarm') })), true, 'Alarm: GRBL a oprit tot');
  assert.equal(oprireConfirmata(cu({}, { conexiune: 'deconectat' })), false, 'deconectată');
  assert.equal(oprireConfirmata(cu({ proaspat: false })), false, 'raportul vechi');
  assert.equal(oprireConfirmata(cu({ raport: raport('Jog') })), false, 'Jog');
  assert.equal(oprireConfirmata(cu({ raport: raport('Run') })), false, 'Run');
  assert.equal(oprireConfirmata(cu({ raport: null })), false, 'niciun raport');
  assert.equal(oprireConfirmata(cu({ ax: true })), false, 'axul pornit');
  assert.equal(oprireConfirmata(cu({ ax: null })), false, 'axul nespus');
  assert.equal(oprireConfirmata(cu({ ax: null }), true), true, 'axul nespus, la Deconectează cerut de om');
  assert.equal(oprireConfirmata(cu({ ax: true }), true), false, 'axul pornit, chiar la Deconectează');
  assert.equal(oprireConfirmata(cu({ inZbor: [{ cost: 1, date: [], sursa: { tip: 'manual', id: 'x' } }] as unknown as StareFlux['inZbor'] })), false, 'o comandă în drum');
  assert.equal(oprireConfirmata(cu({ coada: [{ id: 'x', text: 'G0 X1' }] as unknown as StareFlux['coada'] })), false, 'o comandă în coadă');
  assert.equal(oprireConfirmata(cu({ faza: 'trimite' })), false, 'o lucrare în flux');
  assert.equal(oprireConfirmata(cu({ faza: 'suspendat' })), false, 'o lucrare oprită, cu punctul de reluare');
  const palpare = { fel: 'palpare', stare: { pas: 'cauta' } } as unknown as StareSesiune['procedura'];
  assert.equal(oprireConfirmata(cu({}, { procedura: palpare })), false, 'o palpare în curs');
  const gata = { fel: 'palpare', stare: { pas: 'gata' } } as unknown as StareSesiune['procedura'];
  assert.equal(oprireConfirmata(cu({}, { procedura: gata })), true, 'o palpare încheiată');
});

test('`axDinGc`: M3 și M4 pornit, M5 oprit, fără `[GC:…]` nespus', () => {
  assert.equal(axDinGc([GC3]), true);
  assert.equal(axDinGc(['[GC:G0 G54 G17 G21 G90 G94 M4 M9 T0 F0 S1]']), true);
  assert.equal(axDinGc([GC5]), false);
  assert.equal(axDinGc(['ok']), null);
  // `[GC:…]` fără M3 / M4 / M5 (un controler care nu-și spune axul în starea modală): nespus, nu oprit (R06, felia 3.Bu-14).
  assert.equal(axDinGc(['[GC:G0 G54 G17 G21 G90 G94 M9 T0 F0 S0]']), null);
});

test('`$G`-ul de la legare spune axul: un controler fără `A:` / `Ov:` ajunge cu axul știut oprit', async () => {
  const s = new SesiuneMasina(new CeasFals());
  await legat(s, GC5);
  assert.equal(s.stare().flux.ax, false);
  assert.equal(oprireConfirmata(s.stare()), true);
  const s3 = new SesiuneMasina(new CeasFals());
  await legat(s3, GC3);
  assert.equal(s3.stare().flux.ax, true);
  assert.equal(oprireConfirmata(s3.stare()), false);
});

test('legătura căzută ridică steagul; reconectată, `$G` cu M5 și un Idle proaspăt îl coboară; fără `[GC:…]`, rămâne', async () => {
  const s = new SesiuneMasina(new CeasFals());
  const c = await legat(s);
  c.spune('<Run|MPos:1.000,0.000,0.000|FS:500,0>');
  await clipa();
  c.cade();
  assert.equal(s.stare().oprireNeconfirmata, true);
  assert.equal(s.stare().flux.ax, null, 'axul legăturii vechi nu mai e al mașinii de acum');
  // Reconectată, controlerul nu spune axul (niciun `[GC:…]`): poarta rămâne închisă.
  const c2 = await legat(s, null);
  for (let i = 0; i < 5; i++) { c2.spune(IDLE); await clipa(); }
  assert.equal(s.stare().oprireNeconfirmata, true);
  assert.equal(masinaSeMisca(s.stare()), true);
  c2.cade();
  // Reconectată din nou, `$G` spune M5: primul Idle proaspăt de după coboară steagul.
  await legat(s, GC5);
  assert.notEqual(s.stare().oprireNeconfirmata, true);
  assert.equal(masinaSeMisca(s.stare()), false);
});

test('reconectată cu axul pornit din buffer (`$G` spune M3): steagul rămâne', async () => {
  const s = new SesiuneMasina(new CeasFals());
  const c = await legat(s);
  c.spune('<Run|MPos:1.000,0.000,0.000|FS:500,0>');
  await clipa();
  c.cade();
  await legat(s, GC3);
  assert.equal(s.stare().flux.ax, true);
  assert.equal(s.stare().oprireNeconfirmata, true);
});

test('Deconectează cerut de om, mașina oprită, raportul proaspăt, axul nespus: steagul nu se pune; căzută așa, da', async () => {
  const s = new SesiuneMasina(new CeasFals());
  await legat(s, null);
  assert.equal(s.stare().flux.ax, null);
  await s.deconecteaza();
  assert.notEqual(s.stare().oprireNeconfirmata, true, 'omul a deconectat o mașină oprită');
  const s2 = new SesiuneMasina(new CeasFals());
  const c = await legat(s2, null);
  c.cade();
  assert.equal(s2.stare().oprireNeconfirmata, true, 'căzută cu axul nespus: nimic confirmat');
});

test('jog pornit, legătura închisă după `ok` și înaintea raportului următor (raportul vechi): steagul pus', async () => {
  const ceas = new CeasFals();
  const s = new SesiuneMasina(ceas);
  await s.conecteaza(deschideSimulata({ ceas, viteza: () => 1 }));
  await ceas.avanseaza(600);
  assert.ok(s.jog({ X: 50 }, 100));
  await ceas.avanseaza(5);
  assert.equal(s.stare().flux.proaspat, false);
  await s.deconecteaza();
  assert.equal(s.stare().oprireNeconfirmata, true);
});

test('legătura căzută în timpul unui jog, cu un raport Jog proaspăt: steagul pus (Idle / Alarm cerute)', async () => {
  const s = new SesiuneMasina(new CeasFals());
  const c = await legat(s);
  c.spune('<Jog|MPos:1.000,0.000,0.000|FS:500,0|A:>');
  await clipa();
  assert.equal(s.stare().flux.proaspat, true);
  await s.deconecteaza();
  assert.equal(s.stare().oprireNeconfirmata, true);
});

test('legătura căzută în timpul unei palpări (procedura în curs, Idle proaspăt): steagul pus', async () => {
  const s = new SesiuneMasina(new CeasFals());
  const c = await legat(s);
  assert.equal(s.palpeaza({ ...PALPARE_IMPLICITA, wcs: 'G54' }), true);
  await clipa();
  // Procedura citește întâi `$G`; răspunsul încă nu a venit, dar un Idle proaspăt da.
  c.spune(IDLE);
  await clipa();
  assert.ok(s.stare().procedura !== null);
  await s.deconecteaza();
  assert.equal(s.stare().oprireNeconfirmata, true);
});

test('legătura închisă cu o comandă în drum (fără `ok` încă), Idle proaspăt: steagul pus', async () => {
  const s = new SesiuneMasina(new CeasFals());
  const c = await legat(s);
  s.eveniment({ tip: 'manual', id: 'o1', text: 'G0 X10' });
  await clipa();
  c.spune(IDLE);
  await clipa();
  assert.equal(s.stare().flux.inZbor.length, 1);
  await s.deconecteaza();
  assert.equal(s.stare().oprireNeconfirmata, true);
});

test('„Mașina s-a oprit” cu mașina legată și steagul pus: nu schimbă nimic (doar deconectată)', async () => {
  const s = new SesiuneMasina(new CeasFals());
  const c = await legat(s);
  c.spune('<Run|MPos:1.000,0.000,0.000|FS:500,0>');
  await clipa();
  c.cade();
  const c2 = await legat(s, null);
  assert.equal(s.stare().oprireNeconfirmata, true);
  assert.equal(s.stare().conexiune, 'conectat');
  s.confirmaOprirea();
  assert.equal(s.stare().oprireNeconfirmata, true, 'legată, oprirea o spune mașina, nu butonul');
  void c2;
});

test('după Oprește (din Hold:0), poarta se deschide în cel mult o perioadă de raport după primul Idle de după reset', async () => {
  for (const viteza of [1, 10]) {
    const ceas = new CeasFals();
    const s = new SesiuneMasina(ceas);
    await s.conecteaza(deschideSimulata({ ceas, viteza: () => viteza }));
    await ceas.avanseaza(600);
    const linii = ['G90', 'G54'];
    for (let i = 0; i < 40; i++) linii.push(`G1 X${i % 2 ? 0 : 50} F300`);
    const p = await incarcaProgram(octeti(`${linii.join('\n')}\n`), { sursa: 'fisier' });
    assert.ok(p.ok); if (!p.ok) return;
    s.eveniment({ tip: 'incarca', program: p.program });
    await pornesteCandSePoate(s, ceas);
    await ceas.avanseaza(1000);
    s.eveniment({ tip: 'hold' });
    for (let i = 0; i < 200 && !(s.stare().flux.raport?.stare === 'Hold' && s.stare().flux.raport?.sub === 0); i++) await ceas.avanseaza(20);
    const t0 = ceas.t;
    s.eveniment({ tip: 'opreste' });
    let primulIdle = -1, liber = -1;
    for (let i = 0; i < 300; i++) {
      await ceas.avanseaza(10);
      const st = s.stare();
      if (primulIdle < 0 && st.flux.raport?.stare === 'Idle') primulIdle = ceas.t - t0;
      if (primulIdle >= 0 && !masinaSeMisca(st)) { liber = ceas.t - t0; break; }
    }
    assert.ok(primulIdle > 0 && liber > 0, `viteza ${viteza}: Idle la ${primulIdle} ms, poarta liberă la ${liber} ms`);
    assert.ok(liber - primulIdle <= PERIOADA_RAPORT_MS, `viteza ${viteza}: ${liber - primulIdle} ms după primul Idle`);
    assert.equal(s.stare().flux.faza, 'pierdut', '„pierdut” e faza fluxului (motivul `oprit`), nu legătura');
    assert.equal(s.stare().conexiune, 'conectat');
  }
});

test('reconectare WiFi după o pierdere cu axul pornit din buffer (și alt cititor al rapoartelor): poarta nu se deschide cât merge axul', async () => {
  const bytes = (t: string): Uint8Array => Uint8Array.from(t, (c) => c.charCodeAt(0) & 0xff);
  for (const altCititor of [false, true]) {
    const ceas = new CeasFals();
    const emu = new EmulatorGrbl(undefined, { laNemodelat: 'eroare', placa: null });
    let activ: { tic: () => void } | null = null;
    ceas.setInterval(() => { emu.timp(10); activ?.tic(); }, 10);
    const transport = (banner: boolean, fel: Transport['fel']) => {
      let primit: ((o: Uint8Array) => void) | null = null, inchis: ((m: string | null) => void) | null = null;
      const trimite = (): void => { const l = emu.citeste(); if (l.length && primit) primit(bytes(l.map((x) => `${x}\r\n`).join(''))); };
      const t: Transport = {
        fel,
        scrie: (o) => { emu.scrie(o); trimite(); return Promise.resolve(); },
        porneste(p, i) { primit = p; inchis = i; if (banner) p(bytes(`\r\n${emu.contract.banner}\r\n`)); },
        inchide() { primit = null; return Promise.resolve(); },
      };
      return { t, tic: trimite, pierde: () => { const i = inchis; primit = null; inchis = null; i?.('cablu'); } };
    };
    const s = new SesiuneMasina(ceas);
    const t1 = transport(true, 'serial');
    activ = t1;
    await s.conecteaza(t1.t);
    await ceas.avanseaza(600);
    const p = await incarcaProgram(octeti('G90\nG54\nG1 X40 F600\nM3 S1000\nG1 X0 F600\n'), { sursa: 'fisier' });
    assert.ok(p.ok); if (!p.ok) return;
    s.eveniment({ tip: 'incarca', program: p.program });
    await pornesteCandSePoate(s, ceas);
    await ceas.avanseaza(300);
    t1.pierde();
    activ = null;
    assert.equal(s.stare().oprireNeconfirmata, true);
    for (let i = 0; i < 100; i++) { await ceas.avanseaza(200); if (altCititor) { emu.scrie('?'); emu.citeste(); } }
    assert.ok(emu.ax > 0, 'axul pornit din buffer');
    const t2 = transport(false, 'retea');
    activ = t2;
    await s.conecteaza(t2.t);
    let deschisa = false;
    for (let i = 0; i < 400; i++) {
      await ceas.avanseaza(10);
      if (s.stare().oprireNeconfirmata !== true && emu.ax > 0 && !masinaSeMisca(s.stare())) deschisa = true;
    }
    assert.equal(deschisa, false, `alt cititor: ${altCititor}`);
  }
});
