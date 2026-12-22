/**
 * Raportarea în inch (felia 3.Bo, ADR 0152; `docs/linii/audit-21-12.md`, constatarea 2): cu `$13=1` (la FluidNC,
 * `$Report/Inches`), GRBL raportează pozițiile, decalajele (`$#`), atingerea (`PRB`) și avansul în inch. Palparea scădea grosimea
 * plăcii, în mm, din aceste valori: o atingere la +10 mm (0,3937 in) dădea Z0 = −19,606 în loc de −10, deci programul tăia cu
 * 9,6 mm mai adânc. Acum palparea citește unitatea raportării (`$$`, apoi `$Report/Inches` dacă `$13` lipsește) și convertește în
 * mm înainte de `G10 L2` (trimis cu G21 activ, deci în mm); fără unitate știută, nu scrie nimic. Sesiunea ține unitatea, iar
 * panoul arată poziția în mm.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EmulatorGrbl } from '../../src/machine/emulator.ts';
import { deschideSimulata } from '../../src/machine/MasinaSimulata.ts';
import { PALPARE_IMPLICITA, pasPalpare, pornestePalpare, type ParametriPalpare, type StarePalpare } from '../../src/machine/proceduri.ts';
import { citesteRaspuns, pozitieInMm, unitatiDinSetari } from '../../src/machine/raspunsuri.ts';
import { SesiuneMasina, type Transport } from '../../src/machine/sesiune.ts';
import { incarcaProgram } from '../../src/machine/program.ts';
import { CeasFals, primitiFaraTimpReal } from './ajutor-sender.ts';

const P: ParametriPalpare = { wcs: 'G55', ...PALPARE_IMPLICITA };
const ok = (...date: string[]) => ({ tip: 'raspuns', date, rezultat: 'ok' }) as const;
const GC = '[GC:G1 G55 G17 G21 G90 G94 M5 M9 T0 F0 S0]';

// ——— Cititorul setării ———

test('unitatea raportării: $13 (GRBL, grblHAL) și $Report/Inches (FluidNC), cu 0 / 1, On / Off, true / false; altfel necunoscută', () => {
  assert.equal(unitatiDinSetari(['$10=1', '$13=1', '$20=0']), 'inch');
  assert.equal(unitatiDinSetari(['$13=0']), 'mm');
  assert.equal(unitatiDinSetari(['$Report/Inches=On']), 'inch');
  assert.equal(unitatiDinSetari(['$report/inches=off']), 'mm');
  assert.equal(unitatiDinSetari(['$Report/Inches=true']), 'inch');
  assert.equal(unitatiDinSetari(['$Report/Inches=false']), 'mm');
  assert.equal(unitatiDinSetari(['$130=200.000', '$131=200.000']), null, 'fără $13');
  assert.equal(unitatiDinSetari(['$13=2']), null, 'o valoare necunoscută nu e ghicită');
  assert.equal(unitatiDinSetari(['$130=1']), null, '$130 nu e $13');
  assert.equal(unitatiDinSetari([]), null);
});

test('poziția în mm: raportată în inch, înmulțită cu 25,4; în mm sau necunoscută, neschimbată', () => {
  const p = { cadru: 'lucru', valori: [1, -0.5, 0.3937] } as const;
  assert.deepEqual(pozitieInMm(p, 'inch')?.valori.map((v) => Math.round(v * 1e4) / 1e4), [25.4, -12.7, 10]);
  assert.equal(pozitieInMm(p, 'mm'), p);
  assert.equal(pozitieInMm(p, null), p);
  assert.equal(pozitieInMm(null, 'inch'), null);
});

// ——— Palparea, pe hârtie ———

test('palparea în mm: $G, $$ (cu $13=0), $#, apoi pașii de până acum; Z0 = −25,010 − 20 − 2 = −47,010', () => {
  const a = pornestePalpare(P);
  assert.equal(a.comanda, '$G');
  const b = pasPalpare(a.stare, ok(GC));
  assert.equal(b.comanda, '$$');
  const c = pasPalpare(b.stare, ok('$10=1', '$13=0', '$20=0'));
  assert.equal(c.comanda, '$#');
  assert.equal(c.stare.unitati, 'mm');
  const d = pasPalpare(c.stare, ok('[G92:0.000,0.000,1.500]', '[TLO:0.500]'));
  assert.equal(d.comanda, 'G91 G21 G38.2 Z-30.000 F100');
  const e = pasPalpare(d.stare, ok('[PRB:0.000,0.000,-25.140:1]'));
  const f = pasPalpare(pasPalpare(e.stare, ok()).stare, ok('[PRB:0.000,0.000,-25.010:1]'));
  assert.equal(f.comanda, 'G10 L2 P2 Z-47.010');
});

test('palparea în inch (pe hârtie): PRB, G92 și TLO în inch, convertite; G10 L2 în mm: −0,9846·25,4 − 20 − (0,0591 + 0,0197)·25,4 = −47,010', () => {
  const b = pasPalpare(pornestePalpare(P).stare, ok(GC));
  const c = pasPalpare(b.stare, ok('$13=1'));
  assert.equal(c.stare.unitati, 'inch');
  const d = pasPalpare(c.stare, ok('[G92:0.0000,0.0000,0.0591]', '[TLO:0.0197]'));
  assert.ok(Math.abs((d.stare.decalajZ ?? 0) - 2.00152) < 1e-9, `decalajul în mm: ${d.stare.decalajZ}`);
  const e = pasPalpare(d.stare, ok('[PRB:0.0000,0.0000,-0.9898:1]'));
  assert.ok(Math.abs((e.stare.zAtingere ?? 0) + 25.14092) < 1e-9, 'atingerea în mm');
  assert.equal(e.comanda, '$J=G91 G21 Z2.000 F500', 'retragerea rămâne în mm (G21)');
  const f = pasPalpare(pasPalpare(e.stare, ok()).stare, ok('[PRB:0.0000,0.0000,-0.9846:1]'));
  // −0,9846 · 25,4 = −25,00884; − 20 − 2,00152 = −47,01036.
  assert.equal(f.comanda, 'G10 L2 P2 Z-47.010');
  assert.ok(Math.abs((f.stare.zScris ?? 0) + 47.01036) < 1e-9);
  assert.ok(Math.abs((f.stare.zAtingere ?? 0) + 25.00884) < 1e-9);
});

test('palparea la FluidNC: $$ fără $13, apoi $Report/Inches; On → inch, Off → mm', () => {
  for (const [v, u] of [['On', 'inch'], ['Off', 'mm']] as const) {
    const b = pasPalpare(pornestePalpare(P).stare, ok(GC));
    const c = pasPalpare(b.stare, ok('$0=10', '$1=25'));
    assert.equal(c.comanda, '$Report/Inches');
    const d = pasPalpare(c.stare, ok(`$Report/Inches=${v}`));
    assert.equal(d.comanda, '$#');
    assert.equal(d.stare.unitati, u);
  }
});

test('palparea fără unitate știută: nicio căutare și nimic scris; eșuată „unitati”', () => {
  const b = pasPalpare(pornestePalpare(P).stare, ok(GC));
  const c = pasPalpare(b.stare, ok('$0=10'));
  assert.equal(c.comanda, '$Report/Inches');
  // GRBL 1.1 nu știe $Report/Inches (error:3); un răspuns fără valoare, la fel.
  for (const r of [{ tip: 'raspuns', date: [], rezultat: 3 } as const, ok(), ok('$Report/Inches=Poate')]) {
    const d = pasPalpare(c.stare, r);
    assert.deepEqual([d.stare.pas, d.stare.motiv, d.comanda], ['esuat', 'unitati', null]);
  }
  // `$$` refuzat: tot fără unitate.
  const e = pasPalpare(b.stare, { tip: 'raspuns', date: [], rezultat: 9 });
  assert.deepEqual([e.stare.pas, e.comanda], ['esuat', null]);
});

// ——— Emulatorul ———

const citeste = (e: EmulatorGrbl, cmd: string): string[] => { e.citeste(); e.scrie(`${cmd}\n`); return e.citeste(); };

test('emulatorul cu $13=1: rapoartele, $# și PRB în inch (4 zecimale), avansul în inch/min; $13=0 le readuce în mm', () => {
  const e = new EmulatorGrbl(undefined, { placa: { z: -25.4 } });
  assert.deepEqual(citeste(e, '$13=1'), ['ok']);
  assert.deepEqual(citeste(e, 'G10 L2 P1 X25.4 Y-12.7 Z5.08'), ['ok']);
  e.scrie('?');
  const r = e.citeste().find((l) => l.startsWith('<')) ?? '';
  assert.match(r, /MPos:0\.0000,0\.0000,0\.0000/);
  assert.match(r, /WCO:1\.0000,-0\.5000,0\.2000/);
  assert.ok(citeste(e, '$#').includes('[G54:1.0000,-0.5000,0.2000]'));
  assert.ok(citeste(e, '$$').includes('$13=1'));
  e.scrie('G91 G21 G38.2 Z-30 F100\n');
  for (let i = 0; i < 4; i++) e.timp(50);
  e.scrie('?');
  assert.match(e.citeste().find((l) => l.startsWith('<')) ?? '', /FS:3\.9,/, 'avansul de 100 mm/min, în inch/min: 3,9');
  for (let i = 0; i < 400; i++) e.timp(50);
  assert.ok(e.citeste().includes('[PRB:0.0000,0.0000,-1.0000:1]'), 'atingerea la −25,4 mm = −1 in');
  citeste(e, '$13=0');
  e.scrie('?');
  assert.match(e.citeste().find((l) => l.startsWith('<')) ?? '', /MPos:0\.000,0\.000,-25\.400/);
});

// ——— Prin sesiune ———

async function conectata(placa: { readonly z: number }) {
  const ceas = new CeasFals();
  const s = new SesiuneMasina(ceas);
  const sim = deschideSimulata({ ceas, viteza: () => 100, placa });
  await s.conecteaza(sim);
  await ceas.avanseaza(400);
  return { ceas, s, emu: sim.emulator };
}
async function pana(ceas: CeasFals, f: () => boolean, maxMs = 20_000): Promise<void> {
  for (let t = 0; t < maxMs && !f(); t += 50) await ceas.avanseaza(50);
  assert.ok(f(), 'condiția n-a venit');
}
const palparea = (s: SesiuneMasina): StarePalpare | null => { const p = s.stare().procedura; return p?.fel === 'palpare' ? p.stare : null; };
const linii = (e: EmulatorGrbl): string[] => primitiFaraTimpReal(e).split('\n').filter((x) => x !== '');

test('sesiunea: fără nicio comandă în plus; un $$ al omului spune unitatea, un $13=1 / $13=0 confirmat cu ok o schimbă', async () => {
  const { ceas, s, emu } = await conectata({ z: -25 });
  // Nimic în plus la conectare: o citire tăcută ar ține drumul ocupat, iar Pornește sau o citire a omului ar fi refuzate.
  assert.equal(s.stare().unitatiRaport, null);
  assert.deepEqual(linii(emu), ['$G']);
  s.eveniment({ tip: 'manual', id: 'c0', text: '$$' });
  await pana(ceas, () => s.stare().unitatiRaport === 'mm');
  s.eveniment({ tip: 'manual', id: 'c1', text: '$13=1' });
  await pana(ceas, () => s.stare().unitatiRaport === 'inch');
  s.eveniment({ tip: 'manual', id: 'c2', text: '$13=0' });
  await pana(ceas, () => s.stare().unitatiRaport === 'mm');
  // O valoare refuzată de controler (error:2) nu schimbă nimic.
  s.eveniment({ tip: 'manual', id: 'c3', text: '$13=abc' });
  await pana(ceas, () => s.stare().cod?.fel === 'eroare' && s.stare().cod?.cod === 2);
  assert.equal(s.stare().unitatiRaport, 'mm');
  // Una primită, dar pe care n-o putem citi (GRBL ia orice număr nenul drept inch), o face neștiută: nu ghicim.
  s.eveniment({ tip: 'manual', id: 'c4', text: '$13=7' });
  await pana(ceas, () => s.stare().unitatiRaport === null);
  assert.deepEqual(linii(emu), ['$G', '$$', '$13=1', '$13=0', '$13=abc', '$13=7']);
});

test('sesiunea: palparea cu $13=1 scrie același Z0 ca în mm (G54 Z −45 pe placa de la Z −25, grosimea 20)', async () => {
  const { ceas, s, emu } = await conectata({ z: -25 });
  s.eveniment({ tip: 'manual', id: 'c1', text: '$13=1' });
  await pana(ceas, () => s.stare().unitatiRaport === 'inch');
  const start = linii(emu).length;
  assert.equal(s.palpeaza({ ...PALPARE_IMPLICITA, wcs: 'G54' }), true);
  await pana(ceas, () => palparea(s)?.pas === 'gata');
  const g10 = linii(emu).slice(start).find((l) => l.startsWith('G10 L2')) ?? '';
  const m = /^G10 L2 P1 Z(-?\d+\.\d{3})$/.exec(g10);
  assert.ok(m, `G10 L2 P1 Z… cu trei zecimale, nu „${g10}”`);
  // Raportul în inch are 4 zecimale (0,00254 mm): −25 / 25,4 = −0,98425 vine −0,9843 = −25,0012 mm. Un GRBL adevărat face la fel.
  // Deci Z0 e −45 cu precizia raportului (0,00127) și a G-code-ului (0,0005), nu −20,98 (inch luat drept mm).
  assert.ok(Math.abs(Number(m[1]) + 45) <= 0.00127 + 0.0005, `Z0 în mm, nu ${m[1]}`);
  assert.equal(palparea(s)?.unitati, 'inch');
  await pana(ceas, () => emu.stare === 'Idle');
  citeste(emu, '$13=0');
  const g54 = /\[G54:0\.000,0\.000,(-?\d+\.\d{3})\]/.exec(citeste(emu, '$#').join('\n'));
  assert.ok(g54 && Math.abs(Number(g54[1]) + 45) <= 0.00127 + 0.0005, 'G54 Z −45 pe controler');
});

// ——— Cu un transport fals: FluidNC, repornirea, deconectarea ———

function transportFals() {
  let primit: ((o: Uint8Array) => void) | null = null;
  let pierdut: (() => void) | undefined;
  const scrise: string[] = [];
  let inchideri = 0;
  const t: Transport = {
    fel: 'serial',
    scrie: (o) => { const x = new TextDecoder().decode(o); if (x.endsWith('\n')) scrise.push(x.trim()); return Promise.resolve(); },
    porneste: (p, _i, l) => { primit = p; pierdut = l; },
    inchide: () => { inchideri++; return Promise.resolve(); },
  };
  return {
    t, scrise, inchideri: () => inchideri,
    spune: (l: string) => { primit?.(new TextEncoder().encode(`${l}\r\n`)); },
    /** Octeți fără capăt de linie (o bucată dintr-o linie). */
    bucata: (x: string) => { primit?.(new TextEncoder().encode(x)); },
    /** O eroare trecătoare a portului: octeții de pe linie s-au pierdut. */
    pierde: () => { pierdut?.(); },
  };
}
async function clipa(): Promise<void> { for (let k = 0; k < 10; k++) await Promise.resolve(); }

test('sesiunea: $Report/Inches=On cu ok o face inch (FluidNC); repornirea și deconectarea o uită', async () => {
  const s = new SesiuneMasina(new CeasFals());
  const f = transportFals();
  await s.conecteaza(f.t);
  f.spune('<Idle|MPos:0.000,0.000,0.000|FS:0,0>');
  f.spune('[GC:G0 G54 G17 G21 G90 G94 M5 M9 T0 F0 S0]');
  f.spune('ok');
  f.spune('<Idle|MPos:0.000,0.000,0.000|FS:0,0>');
  await clipa();
  s.eveniment({ tip: 'manual', id: 'c1', text: '$Report/Inches=On' });
  await clipa();
  f.spune('ok');
  await clipa();
  assert.equal(s.stare().unitatiRaport, 'inch');
  // O repornire (Ctrl-X, `$RST`) poate schimba setările: unitatea se uită până o aflăm din nou.
  f.spune("Grbl 3.0 [FluidNC v3.7.8 (wifi) '$' for help]");
  await clipa();
  assert.equal(s.stare().unitatiRaport, null);
  f.spune('<Idle|MPos:0.000,0.000,0.000|FS:0,0>');
  f.spune('[GC:G0 G54 G17 G21 G90 G94 M5 M9 T0 F0 S0]');
  f.spune('ok');
  f.spune('<Idle|MPos:0.000,0.000,0.000|FS:0,0>');
  await clipa();
  s.eveniment({ tip: 'manual', id: 'c2', text: '$13=1' });
  await clipa();
  f.spune('ok');
  await clipa();
  assert.equal(s.stare().unitatiRaport, 'inch');
  await s.deconecteaza();
  assert.equal(s.stare().unitatiRaport, null, 'altă conexiune poate fi alt controler');
});

// ——— Drumul FluidNC prin sesiune și octeții pierduți (recenziile 51038638745 și 51038651965, felia 3.Bo-2) ———

test('cititorul: o setare cu nume ($Report/Inches=Off, $N0=…, $/axes/x/…=) e date, ca $13=1; o linie oarecare rămâne necunoscută', () => {
  for (const l of ['$Report/Inches=Off', '$N0=G20', '$/axes/x/steps_per_mm=80.000', '$13=1']) {
    assert.deepEqual(citesteRaspuns(l), { tip: 'date', text: l }, l);
  }
  assert.equal(citesteRaspuns('$ x').tip, 'necunoscut');
  assert.equal(citesteRaspuns('Report/Inches=On').tip, 'necunoscut');
});

const IDLE = '<Idle|MPos:0.000,0.000,0.000|FS:0,0>';
async function sesiuneFalsa() {
  const s = new SesiuneMasina(new CeasFals());
  const f = transportFals();
  await s.conecteaza(f.t);
  f.spune(IDLE);
  await clipa();
  if (f.scrise.at(-1) === '$G') { f.spune('[GC:G0 G54 G17 G21 G90 G94 M5 M9 T0 F0 S0]'); f.spune('ok'); f.spune(IDLE); await clipa(); }
  return { s, f };
}

test('sesiunea: palparea la FluidNC fără $13 în $$ citește $Report/Inches prin flux și merge mai departe cu $#', async () => {
  for (const [raspuns, unitate] of [['$Report/Inches=Off', 'mm'], ['$Report/Inches=On', 'inch']] as const) {
    const { s, f } = await sesiuneFalsa();
    assert.equal(s.palpeaza({ ...PALPARE_IMPLICITA, wcs: 'G54' }), true);
    await clipa();
    assert.equal(f.scrise.at(-1), '$G');
    f.spune('[GC:G0 G54 G17 G21 G90 G94 M5 M9 T0 F0 S0]');
    f.spune('ok');
    f.spune(IDLE);
    await clipa();
    assert.equal(f.scrise.at(-1), '$$');
    for (const l of ['$Stepping/Pulse_us=4', '$Stepping/IdleMsecs=255', '$Firmware/Build=b1']) f.spune(l);
    f.spune('ok');
    f.spune(IDLE);
    await clipa();
    assert.equal(f.scrise.at(-1), '$Report/Inches');
    f.spune(raspuns);
    f.spune('ok');
    f.spune(IDLE);
    await clipa();
    const p = s.stare().procedura;
    assert.ok(p?.fel === 'palpare' && p.stare.pas === 'offset', `${raspuns}: ${JSON.stringify(p)}`);
    assert.equal(f.scrise.at(-1), '$#', raspuns);
    assert.equal(s.stare().unitatiRaport, unitate, raspuns);
    await s.deconecteaza();
  }
});

test('sesiunea: un $Report/Inches citit de om în consolă spune unitatea (FluidNC)', async () => {
  const { s, f } = await sesiuneFalsa();
  s.eveniment({ tip: 'manual', id: 'c1', text: '$Report/Inches' });
  await clipa();
  assert.equal(f.scrise.at(-1), '$Report/Inches');
  f.spune('$Report/Inches=On');
  f.spune('ok');
  await clipa();
  assert.equal(s.stare().unitatiRaport, 'inch');
  assert.ok(s.stare().jurnal.some((l) => l.fel === 'raspuns' && l.text === '$Report/Inches=On'), 'răspunsul ajunge la comanda omului');
});

test('sesiunea: octeți pierduți fără nimic în drum: bucata ruptă nu se lipește de cea de după, legătura rămâne', async () => {
  const { s, f } = await sesiuneFalsa();
  f.spune('<Idle|MPos:1.000,0.000,0.000|FS:0,0>');
  await clipa();
  // „-25.010” rupt în „-2” și „.010”: lipite, ar face un raport valid cu Z −2,010.
  f.bucata('<Idle|MPos:0.000,0.000,-2');
  f.pierde();
  f.spune('.010|FS:0,0>');
  await clipa();
  assert.equal(s.stare().conexiune, 'conectat');
  assert.deepEqual(s.stare().flux.raport?.pozitie?.valori, [1, 0, 0], 'linia lipită nu e citită');
  assert.ok(s.stare().jurnal.some((l) => l.cod === 'date-pierdute'), 'pierderea e în jurnal');
  f.spune('<Idle|MPos:2.000,0.000,0.000|FS:0,0>');
  await clipa();
  assert.deepEqual(s.stare().flux.raport?.pozitie?.valori, [2, 0, 0], 'liniile întregi de după se citesc');
});

test('sesiunea: octeți pierduți cât o comandă așteaptă răspuns (un ok, o atingere s-ar putea pierde): legătura se închide, cu motivul', async () => {
  const { s, f } = await sesiuneFalsa();
  assert.equal(s.jog({ Z: 1 }, 1000), true);
  await clipa();
  assert.equal(s.stare().flux.inZbor.length, 1);
  f.bucata('o');
  f.pierde();
  f.spune('k');
  await clipa();
  assert.equal(s.stare().conexiune, 'deconectat');
  assert.equal(s.stare().eroare, 'date-pierdute');
  assert.equal(f.inchideri(), 1, 'portul se închide, ca „Conectează” să-l poată deschide din nou');
  assert.ok(s.stare().jurnal.some((l) => l.cod === 'port-inchis' && l.motiv === 'date-pierdute'));
});

test('emulatorul: după $13=1 (și $13=0), raportul următor are WCO, în unitatea nouă (GRBL: system_flag_wco_change)', () => {
  const e = new EmulatorGrbl();
  assert.deepEqual(citeste(e, 'G10 L2 P1 Z-45'), ['ok']);
  e.scrie('?');
  assert.match(e.citeste().find((l) => l.startsWith('<')) ?? '', /WCO:0\.000,0\.000,-45\.000/);
  e.scrie('?');
  assert.doesNotMatch(e.citeste().find((l) => l.startsWith('<')) ?? '', /WCO/, 'apoi doar o dată la câteva rapoarte');
  assert.deepEqual(citeste(e, '$13=1'), ['ok']);
  e.scrie('?');
  assert.match(e.citeste().find((l) => l.startsWith('<')) ?? '', /WCO:0\.0000,0\.0000,-1\.7717/, 'imediat, în inch');
  assert.deepEqual(citeste(e, '$13=0'), ['ok']);
  e.scrie('?');
  assert.match(e.citeste().find((l) => l.startsWith('<')) ?? '', /WCO:0\.000,0\.000,-45\.000/, 'imediat, în mm');
});

test('sesiunea: o unitate nouă a raportării uită WCO-ul de dinainte (alt fel de număr), până vine unul nou', async () => {
  const { s, f } = await sesiuneFalsa();
  f.spune('<Idle|MPos:0.000,0.000,0.000|FS:0,0|WCO:0.000,0.000,-45.000>');
  await clipa();
  assert.deepEqual(s.stare().flux.wco, [0, 0, -45]);
  // Unitatea aflată prima dată (un $$ cu $13=0) nu e o schimbare: WCO-ul rămâne.
  s.eveniment({ tip: 'manual', id: 'c0', text: '$$' });
  await clipa();
  f.spune('$13=0');
  f.spune('ok');
  await clipa();
  assert.equal(s.stare().unitatiRaport, 'mm');
  assert.deepEqual(s.stare().flux.wco, [0, 0, -45]);
  f.spune(IDLE);
  await clipa();
  s.eveniment({ tip: 'manual', id: 'c1', text: '$13=1' });
  await clipa();
  f.spune('ok');
  await clipa();
  assert.equal(s.stare().unitatiRaport, 'inch');
  assert.equal(s.stare().flux.wco, null, 'un WCO în mm scăzut dintr-un MPos în inch ar da o poziție greșită');
  f.spune('<Idle|MPos:0.0000,0.0000,0.0000|FS:0,0|WCO:0.0000,0.0000,-1.7717>');
  await clipa();
  assert.deepEqual(s.stare().flux.wco, [0, 0, -1.7717]);
  // Aceeași unitate spusă din nou (un $$ cu $13=1) nu-l uită.
  s.eveniment({ tip: 'manual', id: 'c2', text: '$$' });
  await clipa();
  f.spune('$13=1');
  f.spune('ok');
  await clipa();
  assert.deepEqual(s.stare().flux.wco, [0, 0, -1.7717]);
});

// ——— Recenziile lui 3.Bo-2 (51045708002, 51045712730), felia 3.Bo-3 ———

test('sesiunea: octeți pierduți cât sesiunea așteaptă bannerul de după Oprește: legătura se închide (pierdut putea fi chiar bannerul)', async () => {
  const { s, f } = await sesiuneFalsa();
  s.eveniment({ tip: 'opreste' });
  await clipa();
  assert.equal(s.stare().flux.asteaptaBanner, true);
  f.bucata('Grbl 1.1h [');
  f.pierde();
  await clipa();
  assert.equal(s.stare().conexiune, 'deconectat', 'altfel sesiunea ar aștepta la nesfârșit un banner pierdut, cu Pornește oprit');
  assert.equal(s.stare().eroare, 'date-pierdute');
  assert.equal(f.inchideri(), 1);
});

test('sesiunea: octeți pierduți la o oprire M0 (o repornire a plăcii cu bannerul pierdut): legătura se închide, Continuă nu mai trimite', async () => {
  const { s, f } = await sesiuneFalsa();
  const rez = await incarcaProgram(new TextEncoder().encode('G54\nG21 G90\nM0\nG1 X1 F100\nM30\n'), { sursa: 'fisier' });
  assert.ok(rez.ok, JSON.stringify(rez));
  s.eveniment({ tip: 'incarca', program: rez.program });
  s.eveniment({ tip: 'start' });
  await clipa();
  f.spune('ok');
  f.spune('ok');
  f.spune(IDLE);
  await clipa();
  assert.equal(s.stare().flux.faza, 'bariera', f.scrise.join(' | '));
  f.bucata('Grbl 1.1h [');
  f.pierde();
  await clipa();
  assert.equal(s.stare().conexiune, 'deconectat', 'placa repornită a pierdut poziția: restul programului nu mai are voie să plece');
  assert.equal(s.stare().eroare, 'date-pierdute');
});

test('sesiunea: un $13=1 scris imediat după conectare, cu unitatea încă neștiută, uită WCO-ul primit în mm', async () => {
  const { s, f } = await sesiuneFalsa();
  f.spune('<Idle|MPos:0.000,0.000,0.000|FS:0,0|WCO:0.000,0.000,-45.000>');
  await clipa();
  assert.equal(s.stare().unitatiRaport, null);
  assert.deepEqual(s.stare().flux.wco, [0, 0, -45]);
  s.eveniment({ tip: 'manual', id: 'c1', text: '$13=1' });
  await clipa();
  f.spune('ok');
  await clipa();
  assert.equal(s.stare().unitatiRaport, 'inch');
  assert.equal(s.stare().flux.wco, null, 'scrisă, unitatea e alta decât cea în care venise WCO-ul');
});
