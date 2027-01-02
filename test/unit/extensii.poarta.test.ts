/**
 * Poarta extensiilor (ADR 0154, felia 3.Bu-9), fără browser:
 * - „se mișcă mașina” (`masinaSeMisca`), citit din sesiune: o lucrare pornită (și în pauză, la barieră), o procedură a omului, o
 *   comandă în drum, un raport de mișcare (jog, homing); nu cu mașina oprită, în alarmă sau fără legătură;
 * - poarta: pe loc cât mașina stă, în bandă cât se mișcă; ultima cerere de fiecare fel o înlocuiește pe cea veche („din nou”), cea
 *   veche primește „renunțat”; „Deschide”, „Renunță”; extensia oprită își ia cererile care așteaptă un răspuns;
 * - răspunsurile „imprimanta-piese” doar cât sunt cerute;
 * - inventarul: fiecare intrare extensie → interfață cu poartă are aici proba ei (tipul `PROBE` o cere), care trece prin aceleași
 *   funcții ca `cadru.ts`: cât mașina se mișcă, interfața nu se schimbă; la clicul omului pe bandă (sau cu mașina oprită), da.
 *   Mesajele tratate de `cadru.ts` și metodele servite de `masina.ts` sunt exact cele din inventar (citite din surse).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fluxNou, pas, type Eveniment, type StareFlux } from '../../src/machine/flux.ts';
import type { ProgramIncarcat } from '../../src/machine/program.ts';
import type { Raport, StareMasina } from '../../src/machine/raspunsuri.ts';
import type { StareSesiune } from '../../src/machine/sesiune.ts';
import type { CerereConfirmare } from '../../src/app/ConfirmareMasina.tsx';
import type { PoartaUi } from '../../src/app/lucrare.ts';
import { invelisMasina, masinaSeMisca, refuzPornire, type FereastraInvelis, type SesiuneInvelis } from '../../src/app/masinaExtensii.ts';
import { servesteFormele } from '../../src/extensii/forme.ts';
import { servesteImprimanta } from '../../src/extensii/imprimanta.ts';
import { servesteDescarcarile } from '../../src/extensii/descarcari.ts';
import { servesteMasina, type ServiciiMasina } from '../../src/extensii/masina.ts';
import { cereriImprimanta, creeazaPoarta, esteMesajCadru, INTRARI_EXTENSIE, INTRARI_PAGINA, motivOprire, OPRIRI_EXTENSIE, type FelBanda, type IntrareExtensie, type Poarta } from '../../src/extensii/poarta.ts';
import { gazdePrinPoarta, intrebareaInchiderii, type CarcasaExtensii } from '../../src/extensii/poartaGazde.ts';
import { ascultaPrimirea, cereDeLaExtensie, OCUPAT, raspundeLa, type CerereLucrare } from '../../src/app/cererileLucrarii.ts';
import { ANCORA, type FereastraPrimire } from '../../src/app/primireLucrare.ts';
import { usa } from '../../src/extensii/poarta.ts';
import { cutie } from './ajutor-sectiuni.ts';
import { programDeLinii } from './ajutor-sender.ts';

/** O cerere care nu mai primește răspuns face proba să cadă în 10 s, nu s-o agațe (otrăvurile V50, V51, V58). */
const TERMEN = { timeout: 10_000 };
const program = (n: number): ProgramIncarcat => programDeLinii(n, 'ab'.repeat(32));
const raport = (stare: StareMasina): Raport => ({ stare, sub: null, pozitie: { cadru: 'masina', valori: [0, 0, 0] }, wco: null, buffer: null, avans: null, turatie: null, override: null });
function sesiune(flux: Partial<StareFlux>, alte: Partial<StareSesiune> = {}): StareSesiune {
  return {
    conexiune: 'conectat', transport: 'simulat', flux: { ...fluxNou(), ...flux }, jurnal: [], eroare: null, wcsActiv: 'G54', procedura: null,
    familie: null, cod: null, alarma: null, repornire: false, unitatiRaport: null, ...alte,
  };
}
const OPRITA = (): Partial<StareFlux> => ({ faza: 'pregatit', program: program(10), raport: raport('Idle'), proaspat: true });
const PROCEDURA = { procedura: { fel: 'wcs', wcs: 'G55', rezultat: 'in-curs' } } as const satisfies Partial<StareSesiune>;

test('se mișcă mașina: lucrarea pornită (și în pauză, la barieră), procedura, o comandă în drum, jog-ul, homing-ul', TERMEN, () => {
  assert.equal(masinaSeMisca(sesiune(OPRITA())), false);
  assert.equal(masinaSeMisca(sesiune({ ...OPRITA(), raport: raport('Alarm') })), false);
  assert.equal(masinaSeMisca(sesiune({ ...OPRITA(), faza: 'terminat' })), false);
  assert.equal(masinaSeMisca(sesiune({ ...OPRITA(), raport: raport('Run') }, { conexiune: 'deconectat', transport: null })), false);
  for (const faza of ['trimite', 'golire', 'terminare', 'suspendat', 'bariera'] as const) {
    assert.equal(masinaSeMisca(sesiune({ ...OPRITA(), faza, raport: raport('Idle') })), true, faza);
  }
  for (const stare of ['Run', 'Jog', 'Home', 'Hold', 'Door'] as const) assert.equal(masinaSeMisca(sesiune({ ...OPRITA(), raport: raport(stare) })), true, stare);
  assert.equal(masinaSeMisca(sesiune(OPRITA(), PROCEDURA)), true);
  assert.equal(masinaSeMisca(sesiune({ ...OPRITA(), inZbor: [{ cost: 3, sursa: { tip: 'manual', id: 'om-1' }, date: [] }] })), true);
  // Pornirea cerută de o extensie, cât ține o procedură: refuzată pe loc (sesiunea ar refuza-o), fără confirmare peste palpare.
  assert.equal(refuzPornire(sesiune(OPRITA(), PROCEDURA), true), 'procedura');
});

test('se mișcă mașina și cu un Idle vechi (jog-ul abia confirmat), fără raport, cu o comandă în coadă, cu axul pornit (felia 3.Bu-10)', TERMEN, () => {
  // Drumul adevărat al fluxului: `$J=` plecat și confirmat (`ok`), cu raportul încă `Idle` (GRBL a pus jog-ul în plan, iar `?`
  // vine abia peste 200 ms): mașina pleacă, deci se mișcă; abia raportul următor spune `Jog`.
  let f = fluxNou();
  f = pas(f, { tip: 'primit', linie: "Grbl 1.1h ['$' for help]" }).stare;
  f = pas(f, { tip: 'primit', linie: '<Idle|MPos:0.000,0.000,0.000|FS:0,0>' }).stare;
  assert.equal(masinaSeMisca(sesiune(f)), false, 'Idle proaspăt');
  f = pas(f, { tip: 'manual', id: 'J1', text: '$J=G91 G21 X100.000 F1000' }).stare;
  assert.equal(masinaSeMisca(sesiune(f)), true, 'jog-ul în drum');
  f = pas(f, { tip: 'primit', linie: 'ok' }).stare;
  assert.deepEqual([f.raport?.stare, f.proaspat, f.inZbor.length, masinaSeMisca(sesiune(f))], ['Idle', false, 0, true], 'jog-ul confirmat, raportul încă Idle');
  f = pas(f, { tip: 'primit', linie: '<Jog|MPos:1.000,0.000,0.000|FS:1000,0>' }).stare;
  assert.equal(masinaSeMisca(sesiune(f)), true, 'Jog');
  // Fără niciun raport încă (abia legată), cu o comandă a omului în coadă.
  assert.equal(masinaSeMisca(sesiune({ ...OPRITA(), raport: null })), true, 'fără raport');
  assert.equal(masinaSeMisca(sesiune({ ...OPRITA(), coada: [{ id: 'om-2', text: 'G0 X10' }] })), true, 'în coadă');
  // Axul: spus de `A:` (lângă `Ov:`); `Ov:` fără ax îl oprește; un raport fără `Ov:` nu schimbă ce se știe; bannerul îl oprește.
  let g = pas(fluxNou(), { tip: 'primit', linie: "Grbl 1.1h ['$' for help]" }).stare;
  g = pas(g, { tip: 'primit', linie: '<Idle|MPos:0.000,0.000,0.000|FS:0,18000|Ov:100,100,100|A:S>' }).stare;
  assert.deepEqual([g.ax, masinaSeMisca(sesiune(g))], [true, true], 'A:S');
  g = pas(g, { tip: 'primit', linie: '<Idle|MPos:0.000,0.000,0.000|FS:0,18000>' }).stare;
  assert.deepEqual([g.ax, masinaSeMisca(sesiune(g))], [true, true], 'fără Ov: axul rămâne cum era');
  g = pas(g, { tip: 'primit', linie: '<Idle|MPos:0.000,0.000,0.000|FS:0,0|Ov:100,100,100>' }).stare;
  assert.deepEqual([g.ax, masinaSeMisca(sesiune(g))], [false, false], 'Ov: fără A:');
  g = pas(g, { tip: 'primit', linie: '<Idle|MPos:0.000,0.000,0.000|FS:0,9000|Ov:100,100,100|A:CF>' }).stare;
  assert.equal(g.ax, true, 'A:C (antiorar), cu răcirea');
  g = pas(g, { tip: 'primit', linie: '<Idle|MPos:0.000,0.000,0.000|FS:0,0|Ov:100,100,100|A:F>' }).stare;
  assert.equal(g.ax, false, 'doar răcirea');
  g = pas(g, { tip: 'primit', linie: '<Idle|MPos:0.000,0.000,0.000|FS:0,9000|Ov:100,100,100|A:S>' }).stare;
  g = pas(g, { tip: 'primit', linie: "Grbl 1.1h ['$' for help]" }).stare;
  assert.equal(g.ax, false, 'bannerul');
  assert.equal(fluxNou().ax, null, 'nespus');
});

/** O cerere de probă: ce s-a făcut în interfață și ce i s-a răspuns. */
function cerere(fel: FelBanda, id = 'ext') {
  const u = { facute: 0, renuntate: 0 };
  return { u, c: { fel, extensie: { id, nume: `Ext ${id}` }, fa: () => { u.facute++; }, renunta: () => { u.renuntate++; } } };
}

test('poarta: pe loc cât mașina stă; în bandă cât se mișcă; „Deschide” și „Renunță”', TERMEN, () => {
  let misca = false, anunturi = 0;
  const p = creeazaPoarta(() => misca);
  p.asculta(() => { anunturi++; });
  const a = cerere('imprimanta');
  assert.equal(p.treci(a.c), 'acum');
  assert.deepEqual(a.u, { facute: 1, renuntate: 0 });
  assert.deepEqual(p.elemente(), []);
  misca = true;
  const b = cerere('imprimanta');
  assert.equal(p.treci(b.c), 'banda');
  assert.deepEqual(b.u, { facute: 0, renuntate: 0 });
  assert.equal(anunturi, 1);
  assert.deepEqual(p.elemente().map((e) => [e.fel, e.extensie.id, e.dinNou]), [['imprimanta', 'ext', false]]);
  // „Deschide”: cererea pleacă din bandă și se face, și cât mașina încă se mișcă (omul a ales).
  p.deschide('imprimanta');
  assert.deepEqual(b.u, { facute: 1, renuntate: 0 });
  assert.deepEqual(p.elemente(), []);
  const c = cerere('import');
  p.treci(c.c);
  p.renunta('import');
  assert.deepEqual(c.u, { facute: 0, renuntate: 1 });
  assert.deepEqual(p.elemente(), []);
  // Un „Deschide” sau „Renunță” pe un fel fără cerere nu face nimic.
  p.deschide('lucrare');
  p.renunta('lucrare');
});

test('poarta: ultima cerere de fiecare fel o înlocuiește pe cea veche, care primește „renunțat”; felurile stau alături, în ordine', TERMEN, () => {
  let misca = true;
  const p = creeazaPoarta(() => misca);
  const veche = cerere('imprimanta', 'a'), noua = cerere('imprimanta', 'b'), lucrare = cerere('lucrare', 'a'), conf = cerere('confirmare', 'a');
  p.treci(veche.c);
  p.treci(lucrare.c);
  p.treci(noua.c);
  p.treci(conf.c);
  assert.deepEqual(veche.u, { facute: 0, renuntate: 1 });
  assert.deepEqual(p.elemente().map((e) => [e.fel, e.extensie.id, e.dinNou]), [['confirmare', 'a', false], ['lucrare', 'a', false], ['imprimanta', 'b', true]]);
  // Cu mașina oprită, cererea nouă trece pe loc, iar cea veche de același fel din bandă nu se mai deschide (ar aduce mai târziu un
  // lot vechi peste cel nou; recenzia lui 3.Bu-8).
  misca = false;
  const directa = cerere('imprimanta', 'b');
  assert.equal(p.treci(directa.c), 'acum');
  assert.deepEqual(directa.u, { facute: 1, renuntate: 0 });
  assert.deepEqual(noua.u, { facute: 0, renuntate: 1 });
  assert.deepEqual(p.elemente().map((e) => e.fel), ['confirmare', 'lucrare']);
});

test('dialogul primirii are mereu o ieșire: o lucrare nouă cât e deschis primește „ocupat”, iar cea din bandă se deschide doar cu dialogul închis (felia 3.Bu-10)', TERMEN, async () => {
  const LUCRARE = (id: string) => ({
    protocol: 'cvs2-lucrare', versiune: 1, tip: 'lucrare', id, de_la: { aplicatie: 'Rea' }, titlu: id,
    fisiere: [{ nume: 'a.nc', text: 'G90\n', sha256: '8a5b2fbb7a03e4b9c62b04f1c7d62d6b7b0a6ad8e1bce6fd4a8a2bd5e5d7e7e7' }],
  });
  let misca = true;
  const p = creeazaPoarta(() => misca);
  const ext = { id: 'rea', nume: 'Rea' };
  const deschise: CerereLucrare[] = [];
  const laCerere = (c: CerereLucrare): void => { deschise.push(c); };
  const raspunsuri: unknown[] = [];
  const trimite = (id: string): void => { void cereDeLaExtensie(LUCRARE(id), 'Rea', laCerere, usa(p, 'lucrare', ext)).then((r) => { raspunsuri.push([id, r]); }); };
  const asteapta = async (): Promise<void> => { await new Promise((r) => { setTimeout(r, 0); }); };
  // Cât mașina se mișcă, lucrarea așteaptă în bandă; a doua îi ia locul, iar prima primește „renuntat”.
  trimite('l1');
  trimite('l2');
  await asteapta();
  assert.equal(deschise.length, 0);
  assert.deepEqual(raspunsuri, [['l1', { protocol: 'cvs2-lucrare', versiune: 1, tip: 'primit', id: 'l1', renuntat: true, acceptate: [], refuzate: [] }]]);
  // Omul o deschide din bandă: dialogul arată l2.
  p.deschide('lucrare');
  assert.deepEqual(deschise.map((c) => c.lucrare.id), ['l2']);
  // Lucrări noi cât dialogul e deschis: „ocupat”, fără să atingă dialogul, nici banda.
  trimite('l3');
  trimite('l4');
  await asteapta();
  assert.deepEqual(raspunsuri.slice(1), [['l3', OCUPAT], ['l4', OCUPAT]]);
  assert.deepEqual(deschise.map((c) => c.lucrare.id), ['l2']);
  assert.deepEqual(p.elemente(), []);
  // „Renunță”: cererea dialogului își primește răspunsul (o singură dată), iar dialogul se închide.
  const l2 = deschise[0]!;
  assert.equal(raspundeLa(l2, null), true);
  assert.equal(raspundeLa(l2, null), false);
  await asteapta();
  assert.deepEqual(raspunsuri.slice(3), [['l2', { protocol: 'cvs2-lucrare', versiune: 1, tip: 'primit', id: 'l2', renuntat: true, acceptate: [], refuzate: [] }]]);
  // Cu dialogul închis și mașina oprită, lucrarea următoare îl deschide pe loc.
  misca = false;
  trimite('l5');
  await asteapta();
  assert.deepEqual(deschise.map((c) => c.lucrare.id), ['l2', 'l5']);
  // O lucrare din bandă deschisă cât alt dialog e deschis (de pildă, al filei care a deschis aplicația): „ocupat”.
  misca = true;
  const l5 = deschise[1]!;
  raspundeLa(l5, null);
  trimite('l6');
  await asteapta();
  deschise.length = 0;
  void cereDeLaExtensie(LUCRARE('l7'), 'Rea', laCerere, (fa) => { fa(); });
  assert.deepEqual(deschise.map((c) => c.lucrare.id), ['l7']);
  p.deschide('lucrare');
  await asteapta();
  assert.deepEqual(raspunsuri.at(-1), ['l6', OCUPAT]);
  assert.deepEqual(deschise.map((c) => c.lucrare.id), ['l7']);
  raspundeLa(deschise[0]!, null);
});

test('lucrările aplicației care a deschis fila trec prin poartă cât mașina se mișcă; cu dialogul deschis, una nouă îl înlocuiește (felia 3.Bu-11)', TERMEN, async () => {
  const LUCRARE = (id: string) => ({
    protocol: 'cvs2-lucrare', versiune: 1, tip: 'lucrare', id, de_la: { aplicatie: 'Planificator' }, titlu: id,
    fisiere: [{ nume: 'a.nc', text: 'G90\n', sha256: '8a5b2fbb7a03e4b9c62b04f1c7d62d6b7b0a6ad8e1bce6fd4a8a2bd5e5d7e7e7' }],
  });
  const raspunsuri: unknown[] = [];
  const opener = { postMessage: (m: { tip?: string; id?: string; renuntat?: boolean }) => { if (m.tip === 'primit') raspunsuri.push([m.id, m.renuntat === true]); } };
  const asc: ((ev: Event) => void)[] = [];
  const w: FereastraPrimire = {
    opener, location: { hash: ANCORA },
    addEventListener: (t, f) => { if (t === 'message') asc.push(f); },
    removeEventListener: () => {},
  };
  const da = (data: unknown): void => { for (const f of asc) (f as (ev: unknown) => void)({ source: opener, origin: 'https://planificator.example', data }); };
  let misca = true;
  const p = creeazaPoarta(() => misca);
  const deschise: CerereLucrare[] = [];
  const opreste = ascultaPrimirea(w, (c) => { deschise.push(c); }, (c) => usa(p, 'lucrare', { id: `primire:${c.origine}`, nume: c.lucrare.de_la.aplicatie, aplicatie: true }));
  // Cât mașina se mișcă: în bandă, cu numele aplicației; a doua o înlocuiește pe prima, care primește „renuntat”.
  da(LUCRARE('a1'));
  da(LUCRARE('a2'));
  assert.equal(deschise.length, 0);
  assert.deepEqual(p.elemente().map((e) => [e.fel, e.extensie.nume, e.extensie.aplicatie, e.dinNou]), [['lucrare', 'Planificator', true, true]]);
  assert.deepEqual(raspunsuri, [['a1', true]]);
  // „Vezi lucrarea primită”: dialogul, la clicul omului.
  p.deschide('lucrare');
  assert.deepEqual(deschise.map((c) => c.lucrare.id), ['a2']);
  // Cu dialogul deschis, o lucrare nouă îl înlocuiește (cea veche primește „renuntat”), fără bandă.
  da(LUCRARE('a3'));
  assert.deepEqual(deschise.map((c) => c.lucrare.id), ['a2', 'a3']);
  assert.deepEqual(raspunsuri.slice(1), [['a2', true]]);
  assert.deepEqual(p.elemente(), []);
  raspundeLa(deschise[1]!, null);
  // Cu mașina oprită, pe loc.
  misca = false;
  da(LUCRARE('a4'));
  assert.deepEqual(deschise.map((c) => c.lucrare.id), ['a2', 'a3', 'a4']);
  raspundeLa(deschise[2]!, null);
  opreste();
});

test('poarta: extensia oprită își ia cererile care așteaptă un răspuns și piesele (cu o veste); desenul trimis rămâne', TERMEN, () => {
  const p = creeazaPoarta(() => true);
  const cereri = (['confirmare', 'lucrare', 'imprimanta', 'import', 'extensie'] as const).map((f) => cerere(f, 'a'));
  for (const x of cereri) p.treci(x.c);
  const alta = cerere('lucrare', 'b');
  p.opresteExtensia('b');
  assert.equal(p.elemente().length, 5);
  p.treci(alta.c);
  p.opresteExtensia('a');
  // Piesele se citesc abia după ușă (felia 3.Bu-13), iar o extensie oprită nu mai trimite nimic: pleacă, iar în locul lor banda
  // spune că extensia s-a închis (felia 3.Bu-15).
  assert.deepEqual(p.elemente().map((e) => [e.fel, e.extensie.id, e.detaliu?.ce]), [['lucrare', 'b', undefined], ['import', 'a', undefined], ['veste', 'a', 'inchisa']]);
  assert.deepEqual(cereri.map((x) => x.u.renuntate), [1, 1, 1, 0, 1]);
  assert.deepEqual(cereri.map((x) => x.u.facute), [0, 0, 0, 0, 0]);
  // Fără piese în bandă, nicio veste.
  const q = creeazaPoarta(() => true);
  q.treci(cerere('import', 'a').c);
  q.opresteExtensia('a');
  assert.deepEqual(q.elemente().map((e) => e.fel), ['import']);
  // Vestea stă lângă vestea altei extensii, nu în locul ei (felia 3.Bu-16: câte o veste pe extensie); cererea „extensie” a
  // altei extensii rămâne și ea.
  const r = creeazaPoarta(() => true);
  const cerereB = cerere('extensie', 'b');
  r.treci(cerereB.c);
  r.treci({ ...cerere('veste', 'c').c, detaliu: { ce: 'stricate' } });
  r.treci(cerere('imprimanta', 'a').c);
  r.opresteExtensia('a');
  assert.deepEqual(r.elemente().map((e) => [e.fel, e.extensie.id, e.detaliu?.ce]), [['extensie', 'b', undefined], ['veste', 'c', 'stricate'], ['veste', 'a', 'inchisa']]);
  assert.equal(cerereB.u.renuntate, 0);
});

test('răspunsurile „imprimanta-piese”: doar cât sunt cerute, câte unul pe cerere', TERMEN, () => {
  const r = cereriImprimanta();
  assert.equal(r.primeste(), false);
  r.cere();
  r.cere();
  assert.equal(r.primeste(), true);
  assert.equal(r.primeste(), true);
  assert.equal(r.primeste(), false);
});

// ——— Inventarul ———

const PROGRAM = 'G21\nG90\nG54\nG0 X1\nM2\n';
const SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="20mm" height="10mm" viewBox="0 0 20 10"><rect width="20" height="10"/></svg>';
function cvd(numere: readonly number[]): Uint8Array<ArrayBuffer> {
  const o = new Uint8Array(8 + 8 * numere.length), d = new DataView(o.buffer);
  for (let i = 0; i < 4; i++) o[i] = 'CVD1'.charCodeAt(i);
  d.setUint32(4, numere.length / 9, true);
  numere.forEach((x, k) => { d.setFloat64(8 + 8 * k, x, true); });
  return o;
}
const PIESA = { nume: 'Placă', bucati: 1, date: cvd(cutie(0, 0, 0, 20, 10, 2)) };
const EXT = { id: 'proba-rea', nume: 'Proba rea', permisiuni: ['masina', 'forme', 'imprimanta'] };
/** Așteaptă până ce `cond` e adevărat (cererile trec prin promisiuni și prin citirea programului). */
async function panaCand(cond: () => boolean, ce: string): Promise<void> {
  // Pe timp, nu pe un număr de pași: amprenta SHA-256 a programului ține mai mult pe o mașină încărcată.
  for (const t0 = Date.now(); !cond() && Date.now() - t0 < 5000;) await new Promise((r) => { setTimeout(r, 2); });
  assert.ok(cond(), ce);
}

/**
 * Un banc de probă: sesiunea falsă (fluxul adevărat), învelișul Mașinii, poarta legată de el (`seMisca`, din sesiune, ca în
 * aplicație), gazdele cadrului (`gazdePrinPoarta`) și ce s-a schimbat în interfață (`ui`: confirmări arătate, ferestre deschise,
 * dialoguri).
 */
/** Felurile prin care probele inventarului trec de fapt prin poartă (în bandă ori pe loc), strânse de `banc` (felia 3.Bu-15). */
let feluriPuse: Set<FelBanda> | null = null;
function banc(st0: StareSesiune) {
  let st = st0;
  const evenimente: string[] = [];
  const s: SesiuneInvelis = {
    stare: () => st, aboneaza: () => () => {},
    eveniment: (e: Eveniment) => { evenimente.push(e.tip); st = { ...st, flux: pas(st.flux, e).stare }; },
    citesteSetari: () => Promise.resolve({ rezultat: 'pierdut', date: [] }),
  };
  const ui: string[] = [];
  const confirmari: (CerereConfirmare | null)[] = [];
  const fi: FereastraInvelis = {
    nume: () => 'al-omului.nc', permis: () => true,
    confirmare: (c) => { confirmari.push(c); if (c) ui.push(`confirmare:${c.fel}`); },
    incarcat: () => {}, pornita: () => {}, faraPlan: () => {},
  };
  const m = invelisMasina(s, fi);
  const p: Poarta = creeazaPoarta(() => m.seMisca());
  const treci = p.treci.bind(p);
  p.treci = (c, inBanda) => { feluriPuse?.add(c.fel); return treci(c, inBanda); };
  // Și ce pune oprirea extensiei direct în bandă (vestea pieselor ei; felia 3.Bu-16): felurile elementelor noi de după ea.
  const opreste = p.opresteExtensia.bind(p);
  p.opresteExtensia = (id, motiv) => {
    const inainte = new Set(p.elemente().map((e) => e.nr));
    opreste(id, motiv);
    for (const e of p.elemente()) if (!inainte.has(e.nr)) feluriPuse?.add(e.fel);
  };
  const carcasa: CarcasaExtensii = {
    propune: (f, _de, usa) => { usa(() => { ui.push(`import:${f.name}`); }); return null; },
    // Plasele se citesc după ușă (felia 3.Bu-13; ușa, citirea și pașii de după ele sunt ale cadrului din 3.Bu-14): ce se vede e
    // după citire.
    imprimanta: { ocupata: () => false, arata: (piese) => { ui.push(`imprimanta:${piese.length}`); } },
    arataExtensia: () => { ui.push('extensie'); },
    descarca: (nume) => { ui.push(`descarcare:${nume}`); },
  };
  const g = gazdePrinPoarta(p, { id: EXT.id, nume: EXT.nume }, carcasa);
  const servicii: ServiciiMasina = {
    activ: true, masina: () => m, asteapta: async () => m, oprita: () => false, usa: g.usaMasina,
    // Ca în aplicație: lucrarea validă deschide dialogul primirii prin ușă; „Renunță” din bandă răspunde „renuntat”.
    trimite: (_l, _e, _o, usa: PoartaUi) => new Promise((r) => { usa(() => { ui.push('lucrare'); r({ tip: 'primit' }); }, () => { r({ tip: 'primit', renuntat: true }); }); }),
  };
  return { m, p, g, ui, confirmari, servicii, evenimente, pune: (x: Partial<StareSesiune>) => { st = { ...st, ...x }; }, stare: () => st };
}
const banda = (p: Poarta): string[] => p.elemente().map((e) => `${e.fel}${e.detaliu?.ce ? `:${e.detaliu.ce}` : ''}${e.detaliu?.fisier ? `:${e.detaliu.fisier}` : ''}`);
/** Jog-ul omului în mers: mașina se mișcă, fără lucrare pornită. */
const JOG = (): StareSesiune => sesiune({ ...OPRITA(), raport: raport('Jog') });

type CuPoarta = { [K in IntrareExtensie]: (typeof INTRARI_EXTENSIE)[K] extends readonly (FelBanda | 'fereastra-ei')[] ? K : never }[IntrareExtensie];

/**
 * O probă pe fiecare intrare cu poartă (tipul cere toate cheile: o intrare nouă cu poartă, fără probă, nu trece de compilator).
 * Fiecare: cât mașina se mișcă, interfața nu se schimbă (cererea e în bandă sau refuzată); apoi, la „Deschide” (sau cu mașina
 * oprită), se schimbă: proba trece chiar prin drumul care deschide.
 */
const PROBE: Record<CuPoarta, () => Promise<void>> = {
  'serviciu:masina.incarca': async () => {
    const b = banc(JOG());
    const r = servesteMasina(EXT, 'incarca', ['proba.nc', PROGRAM], b.servicii);
    await panaCand(() => b.p.elemente().length > 0, 'confirmarea înlocuirii, în bandă');
    assert.deepEqual(b.ui, []);
    assert.deepEqual(banda(b.p), ['confirmare:incarca:proba.nc']);
    b.p.deschide('confirmare');
    // Programul se citește abia după clic (felia 3.Bu-12): clicul doar pornește pregătirea (felia 3.Bu-16); cu mașina în mișcare
    // și la capătul ei, cererea rămâne gata în bandă, iar confirmarea vine la clicul următor, în pasul lui.
    await panaCand(() => b.p.elemente()[0]?.stare === 'gata', 'programul citit și verificat, cererea gata');
    assert.deepEqual(b.ui, []);
    b.p.deschide('confirmare');
    assert.deepEqual(b.ui, ['confirmare:incarca']);
    b.confirmari.at(-1)?.raspunde(true);
    assert.equal((await r).ok, true);
  },
  'serviciu:masina.porneste': async () => {
    // Cât mașina se mișcă, pornirea e oricum refuzată (jog-ul, o procedură, o lucrare): nicio confirmare, nimic în bandă.
    for (const st of [JOG(), sesiune(OPRITA(), PROCEDURA), sesiune({ ...OPRITA(), faza: 'trimite', raport: raport('Run') })]) {
      const b = banc(st);
      const r = await servesteMasina(EXT, 'porneste', [], b.servicii);
      assert.equal(r.ok, false);
      assert.deepEqual([b.ui, banda(b.p)], [[], []]);
    }
    // Cu mașina oprită, confirmarea se arată pe loc.
    const b = banc(sesiune(OPRITA()));
    const r = servesteMasina(EXT, 'porneste', [], b.servicii);
    await panaCand(() => b.ui.length > 0, 'confirmarea pornirii');
    assert.deepEqual(b.ui, ['confirmare:porneste']);
    b.confirmari.at(-1)?.raspunde(false);
    assert.deepEqual(await r, { ok: false, eroare: 'masina:renuntat' });
  },
  'serviciu:masina.reia': async () => {
    // Reluarea e mereu a unei lucrări pornite (în Hold): confirmarea așteaptă în bandă, cu Oprește la vedere.
    const b = banc(sesiune({ ...OPRITA(), faza: 'trimite', raport: raport('Hold'), proaspat: true }));
    const r = servesteMasina(EXT, 'reia', [], b.servicii);
    await panaCand(() => b.p.elemente().length > 0, 'confirmarea reluării, în bandă');
    assert.deepEqual([b.ui, banda(b.p)], [[], ['confirmare:reia']]);
    b.p.deschide('confirmare');
    assert.deepEqual(b.ui, ['confirmare:reia']);
    b.confirmari.at(-1)?.raspunde(true);
    assert.equal((await r).ok, true);
    assert.deepEqual(b.evenimente, ['eliberare']);
  },
  'serviciu:masina.trimite': async () => {
    const b = banc(JOG());
    const r = servesteMasina(EXT, 'trimite', [{}], b.servicii);
    await panaCand(() => b.p.elemente().length > 0, 'lucrarea, în bandă');
    assert.deepEqual([b.ui, banda(b.p)], [[], ['lucrare']]);
    b.p.deschide('lucrare');
    assert.deepEqual(b.ui, ['lucrare']);
    assert.equal((await r).ok, true);
  },
  'serviciu:forme.propune': async () => {
    const b = banc(JOG());
    assert.deepEqual(servesteFormele(EXT.permisiuni, EXT.nume, 'propune', ['rau.svg', SVG], b.g.propune), { ok: true, rezultat: 'deschis' });
    assert.deepEqual([b.ui, banda(b.p)], [[], ['import:rau.svg']]);
    b.p.deschide('import');
    assert.deepEqual(b.ui, ['import:rau.svg']);
  },
  'serviciu:imprimanta.trimite': async () => {
    const b = banc(JOG());
    assert.deepEqual(await servesteImprimanta(EXT.permisiuni, EXT.nume, 'trimite', [[PIESA]], b.g.trimitePiese), { ok: true, rezultat: 'deschis' });
    assert.deepEqual([b.ui, banda(b.p)], [[], ['imprimanta']]);
    b.p.deschide('imprimanta');
    // Plasele se citesc abia după clic (felia 3.Bu-13), iar fereastra vine la clicul de după, cu mașina încă în mișcare.
    await panaCand(() => b.p.elemente()[0]?.stare === 'gata', 'citite');
    assert.deepEqual(b.ui, []);
    b.p.deschide('imprimanta');
    assert.deepEqual(b.ui, ['imprimanta:1']);
    // O plasă stricată, găsită abia după ușă: vestea în bandă, „Arată extensia” (felia 3.Bu-14), și cu mașina oprită.
    const c = banc(sesiune(OPRITA()));
    const rea = cvd(cutie(0, 0, 0, 20, 10, 2));
    new DataView(rea.buffer).setFloat64(8 + 8 * 4, Number.NaN, true);
    assert.deepEqual(await servesteImprimanta(EXT.permisiuni, EXT.nume, 'trimite', [[{ ...PIESA, date: rea }]], c.g.trimitePiese), { ok: true, rezultat: 'deschis' });
    await panaCand(() => c.p.elemente().length > 0, 'vestea plasei stricate');
    assert.deepEqual([c.ui, banda(c.p)], [[], ['veste:stricate']]);
    c.p.deschide(`veste:${EXT.id}`);
    assert.deepEqual(c.ui, ['extensie']);
  },
  'serviciu:descarcari.salveaza': async () => {
    // Fereastra „Salvează ca” a browserului blochează pagina (felia 3.Bu-11): cât mașina se mișcă, descărcarea așteaptă în bandă,
    // cu numele fișierului; „Descarcă” o face. Răspunsul extensiei vine pe loc (numele curățat), ca înainte.
    const b = banc(JOG());
    assert.deepEqual(servesteDescarcarile(['descarcari'], 'salveaza', ['rea.txt', 'text'], b.g.descarca), { ok: true, rezultat: 'rea.txt' });
    assert.deepEqual([b.ui, banda(b.p)], [[], ['descarcare:rea.txt']]);
    b.p.deschide('descarcare');
    assert.deepEqual([b.ui, banda(b.p)], [['descarcare:rea.txt'], []]);
    // Cu mașina oprită, pe loc.
    const c = banc(sesiune(OPRITA()));
    servesteDescarcarile(['descarcari'], 'salveaza', ['a.json', '{}'], c.g.descarca);
    assert.deepEqual(c.ui, ['descarcare:a.json']);
  },
  'mesaj:inchidere-gata': async () => {
    // Întrebarea „ai lucru nesalvat”, venită după salvările extensiei (felia 3.Bu-10): cât mașina se mișcă, în bandă; „Vezi
    // întrebarea” o arată, iar „Rămâne deschisă” e „Rămân”, fără dialog.
    const b = banc(JOG());
    const urme: string[] = [];
    intrebareaInchiderii(b.p, EXT, () => { urme.push('intrebarea'); }, () => { urme.push('ramane'); });
    assert.deepEqual([urme, banda(b.p)], [[], ['inchidere']]);
    b.p.deschide('inchidere');
    assert.deepEqual([urme, banda(b.p)], [['intrebarea'], []]);
    intrebareaInchiderii(b.p, EXT, () => { urme.push('intrebarea'); }, () => { urme.push('ramane'); });
    b.p.renunta('inchidere');
    assert.deepEqual(urme, ['intrebarea', 'ramane']);
    // Extensia oprită: întrebarea pleacă odată cu ea (nu mai are ce întreba).
    intrebareaInchiderii(b.p, EXT, () => { urme.push('intrebarea'); }, () => { urme.push('ramane'); });
    b.p.opresteExtensia(EXT.id);
    assert.deepEqual([urme.slice(2), banda(b.p)], [['ramane'], []]);
    // Cu mașina oprită, întrebarea se arată pe loc.
    const c = banc(sesiune(OPRITA()));
    intrebareaInchiderii(c.p, EXT, () => { urme.push('pe loc'); }, () => { urme.push('ramane'); });
    assert.equal(urme.at(-1), 'pe loc');
  },
  'mesaj:imprimanta-piese': async () => {
    const b = banc(JOG());
    // Necerut (o extensie care își prinde portul): aruncat, oricum ar fi lista.
    assert.equal(await b.g.raspunsPiese([], EXT.permisiuni, EXT.nume, () => false), 'aruncat');
    assert.equal(await b.g.raspunsPiese([PIESA], ['stocare'], EXT.nume, () => false), 'aruncat');
    assert.deepEqual([b.ui, banda(b.p)], [[], []]);
    // Cerut și gol: extensia s-ar arăta, deci așteaptă în bandă; cerut, cu piese: imprimanta, în bandă.
    assert.equal(b.g.cerePiese(true), true);
    assert.equal(await b.g.raspunsPiese([], EXT.permisiuni, EXT.nume, () => false), 'gol');
    assert.equal(b.g.cerePiese(true), true);
    assert.equal(await b.g.raspunsPiese([PIESA], EXT.permisiuni, EXT.nume, () => false), 'piese');
    assert.deepEqual([b.ui, banda(b.p)], [[], ['imprimanta', 'extensie']]);
    b.p.deschide('extensie');
    b.p.deschide('imprimanta');
    await panaCand(() => b.p.elemente().find((e) => e.fel === 'imprimanta')?.stare === 'gata', 'citite');
    b.p.deschide('imprimanta');
    assert.deepEqual(b.ui, ['extensie', 'imprimanta:1']);
    // Fără permisiunea `imprimanta`, cererea arată extensia, tot prin poartă.
    assert.equal(b.g.cerePiese(false), false);
    assert.deepEqual(banda(b.p), ['extensie']);
    // Cerut, cu o plasă stricată (găsită abia după ușă): vestea ei în bandă, și cu mașina oprită (felia 3.Bu-14, ca veste din 3.Bu-16).
    const c = banc(sesiune(OPRITA()));
    const rea = cvd(cutie(0, 0, 0, 20, 10, 2));
    new DataView(rea.buffer).setFloat64(8 + 8 * 4, Number.NaN, true);
    assert.equal(c.g.cerePiese(true), true);
    assert.equal(await c.g.raspunsPiese([{ ...PIESA, date: rea }], EXT.permisiuni, EXT.nume, () => false), 'piese');
    await panaCand(() => c.p.elemente().length > 0, 'vestea plasei stricate');
    assert.deepEqual([c.ui, banda(c.p)], [[], ['veste:stricate']]);
  },
  // Închiderea și repornirea cerute de extensie o opresc (cadrul scos): piesele ei din bandă lasă o veste (felia 3.Bu-16), pusă
  // de oprire direct în bandă. Fereastra ei (`fereastra-ei`) e a carcasei: proba generală din browser o judecă.
  'mesaj:inchide': async () => {
    const b = banc(JOG());
    await servesteImprimanta(EXT.permisiuni, EXT.nume, 'trimite', [[PIESA]], b.g.trimitePiese);
    feluriPuse?.clear();
    b.p.opresteExtensia(EXT.id, motivOprire(EXT.id, null));
    assert.deepEqual([b.ui, banda(b.p)], [[], ['veste:inchisa']]);
  },
  'mesaj:reporneste': async () => {
    const b = banc(JOG());
    await servesteImprimanta(EXT.permisiuni, EXT.nume, 'trimite', [[PIESA]], b.g.trimitePiese);
    feluriPuse?.clear();
    b.p.opresteExtensia(EXT.id, motivOprire(EXT.id, EXT.id));
    assert.deepEqual([b.ui, banda(b.p)], [[], ['veste:repornita']]);
  },
};

test('opririle extensiei: fiecare drum (cerute de ea, ×, alta în locul ei, o versiune nouă) lasă pieselor vestea motivului lui', TERMEN, () => {
  for (const [drum, motiv] of Object.entries(OPRIRI_EXTENSIE)) {
    const urmatoarea = drum === 'om:alta-extensie' ? 'alta' : motiv === 'repornita' ? 'ext' : null;
    assert.equal(motivOprire('ext', urmatoarea), motiv, drum);
    const p = creeazaPoarta(() => true);
    p.treci(cerere('imprimanta', 'ext').c);
    p.opresteExtensia('ext', motivOprire('ext', urmatoarea));
    assert.deepEqual(p.elemente().map((e) => `${e.cheie}:${e.detaliu?.ce ?? ''}`), [`veste:ext:${motiv}`], drum);
  }
});

for (const [intrare, proba] of Object.entries(PROBE)) {
  test(`inventarul: ${intrare} trece prin poartă, exact cu felurile din inventar`, TERMEN, async () => {
    feluriPuse = new Set();
    await proba();
    const puse = [...feluriPuse].sort();
    feluriPuse = null;
    // Valorile inventarului, nu doar cheile (felia 3.Bu-15): felurile prin care intrarea a trecut de fapt prin poartă (în bandă
    // ori pe loc) sunt exact cele scrise.
    assert.deepEqual(puse, [...(INTRARI_EXTENSIE[intrare as CuPoarta] as readonly (FelBanda | 'fereastra-ei')[])].filter((f) => f !== 'fereastra-ei').sort());
  });
}

test('inventarul: fiecare intrare cu poartă are probă; mesajele cadrului și metodele Mașinii sunt exact cele din inventar', TERMEN, () => {
  const cuPoarta = Object.entries(INTRARI_EXTENSIE).filter(([, v]) => Array.isArray(v)).map(([k]) => k).sort();
  assert.deepEqual(Object.keys(PROBE).sort(), cuPoarta);
  const mesaje = Object.keys(INTRARI_EXTENSIE).filter((k) => k.startsWith('mesaj:')).map((k) => k.slice(6)).sort();
  for (const x of mesaje) assert.ok(esteMesajCadru(x), x);
  for (const x of ['raspuns', 'imprimanta', 'context', 'cvs2-extensie-porneste', 'x', 7, null]) assert.equal(esteMesajCadru(x), false, String(x));
  // `cadru.ts`: cazurile din `port.onmessage` și serviciile lui `host.cere`.
  const cadru = readFileSync(new URL('../../src/extensii/cadru.ts', import.meta.url), 'utf8');
  const corp = cadru.slice(cadru.indexOf('port.onmessage'), cadru.indexOf("f.addEventListener('load'"));
  assert.deepEqual([...new Set([...corp.matchAll(/case '([a-z-]+)'/g)].map((x) => x[1]))].sort(), mesaje);
  const servicii = [...new Set(Object.keys(INTRARI_EXTENSIE).filter((k) => k.startsWith('serviciu:')).map((k) => k.slice(9).split('.')[0]))].sort();
  assert.deepEqual([...new Set([...corp.matchAll(/serviciu === '([a-z]+)'/g)].map((x) => x[1]))].sort(), servicii);
  // `masina.ts`: metodele servite (afară de cea necunoscută).
  const masina = readFileSync(new URL('../../src/extensii/masina.ts', import.meta.url), 'utf8');
  const metode = [...masina.slice(masina.indexOf('switch (metoda)')).matchAll(/case '([a-z]+)'/g)].map((x) => x[1]).sort();
  assert.deepEqual(metode, Object.keys(INTRARI_EXTENSIE).filter((k) => k.startsWith('serviciu:masina.')).map((k) => k.slice(16)).sort());
  // Și metodele celorlalte servicii (felia 3.Bu-11): `forme`, `imprimanta`, `descarcari` servesc doar metoda lor, fiecare în
  // inventar; `stocare` nu atinge interfața deloc (o singură intrare, `nimic`), oricâte metode ar avea.
  const citesteSursa = (f: string): string => readFileSync(new URL(`../../src/extensii/${f}`, import.meta.url), 'utf8');
  for (const [serviciu, fisier] of [['forme', 'forme.ts'], ['imprimanta', 'imprimanta.ts'], ['descarcari', 'descarcari.ts']] as const) {
    const sursa = citesteSursa(fisier);
    const servite = [...new Set([...sursa.matchAll(/metoda !== '([a-z]+)'/g), ...sursa.matchAll(/case '([a-z]+)'/g)].map((x) => x[1]))].sort();
    assert.ok(servite.length > 0, serviciu);
    assert.deepEqual(servite, Object.keys(INTRARI_EXTENSIE).filter((k) => k.startsWith(`serviciu:${serviciu}.`)).map((k) => k.slice(10 + serviciu.length)).sort(), serviciu);
  }
  const stocare = citesteSursa('stocare.ts');
  assert.ok([...stocare.slice(stocare.indexOf('switch (metoda)')).matchAll(/case '([a-z]+)'/g)].length > 0);
  assert.equal(INTRARI_EXTENSIE['serviciu:stocare'], 'nimic');
  assert.deepEqual(Object.keys(INTRARI_EXTENSIE).filter((k) => k.startsWith('serviciu:stocare')), ['serviciu:stocare']);
});

test('confirmarea din bandă se judecă din nou când se arată: alt program, extensia oprită, altă confirmare deschisă', TERMEN, async () => {
  // Alt program încărcat între timp (de om): „schimbat”.
  const a = banc(sesiune({ ...OPRITA(), faza: 'trimite', raport: raport('Hold'), proaspat: true }));
  const ra = servesteMasina(EXT, 'reia', [], a.servicii);
  await panaCand(() => a.p.elemente().length > 0, 'în bandă');
  a.pune({ flux: { ...a.stare().flux, program: program(12) } });
  a.p.deschide('confirmare');
  // Întâi: nimic arătat (o confirmare arătată ar lăsa cererea fără răspuns).
  assert.deepEqual(a.ui, []);
  assert.deepEqual(await ra, { ok: false, eroare: 'masina:schimbat' });
  // Extensia oprită: cererea ei pleacă din bandă, „renuntat”.
  const b = banc(JOG());
  const rb = servesteMasina(EXT, 'incarca', ['proba.nc', PROGRAM], b.servicii);
  await panaCand(() => b.p.elemente().length > 0, 'în bandă');
  b.p.opresteExtensia(EXT.id);
  assert.deepEqual([await rb, b.ui, banda(b.p)], [{ ok: false, eroare: 'masina:renuntat' }, [], []]);
  // Extensia anulată (cadrul își cheamă `anuleaza`) cu cererea încă în bandă: deschisă, nu se mai arată.
  const d = banc(sesiune({ ...OPRITA(), faza: 'trimite', raport: raport('Hold'), proaspat: true }));
  const rd = servesteMasina(EXT, 'reia', [], d.servicii);
  await panaCand(() => d.p.elemente().length > 0, 'în bandă');
  d.m.anuleaza(EXT.id);
  d.p.deschide('confirmare');
  assert.deepEqual(d.ui, []);
  assert.deepEqual(await rd, { ok: false, eroare: 'masina:renuntat' });
  // Înlocuirea din bandă, cu alt program încărcat de om între timp: „schimbat”, nimic înlocuit.
  const e = banc(JOG());
  const re = servesteMasina(EXT, 'incarca', ['proba.nc', PROGRAM], e.servicii);
  await panaCand(() => e.p.elemente().length > 0, 'în bandă');
  const alt = program(12);
  e.pune({ flux: { ...e.stare().flux, program: alt } });
  e.p.deschide('confirmare');
  assert.deepEqual(e.ui, []);
  assert.deepEqual([await re, e.stare().flux.program === alt], [{ ok: false, eroare: 'masina:schimbat' }, true]);
  // „Renunță” din bandă: „renuntat”, nimic arătat.
  const c = banc(JOG());
  const rc = servesteMasina(EXT, 'incarca', ['proba.nc', PROGRAM], c.servicii);
  await panaCand(() => c.p.elemente().length > 0, 'în bandă');
  c.p.renunta('confirmare');
  assert.deepEqual([await rc, c.ui], [{ ok: false, eroare: 'masina:renuntat' }, []]);
});

test('o confirmare care așteaptă în bandă nu oprește Pornește-ul omului; cât fereastra încarcă un program, pornirea extensiei se refuză', TERMEN, async () => {
  const b = banc(JOG());
  const r = servesteMasina(EXT, 'incarca', ['proba.nc', PROGRAM], b.servicii);
  await panaCand(() => b.p.elemente().length > 0, 'în bandă');
  // Verificarea omului (programul lui, nu al extensiei) trece pe loc: cererea din bandă nu ține locul confirmării.
  let pornit = 0;
  b.m.verificaPornire(() => { pornit++; });
  assert.equal(pornit, 1);
  b.p.renunta('confirmare');
  await r;
  // Fereastra încarcă: pornirea și reluarea cerute de o extensie se refuză, înainte și la „Da”.
  let incarca = true;
  const confirmari: (CerereConfirmare | null)[] = [];
  const st = sesiune(OPRITA());
  const s: SesiuneInvelis = {
    stare: () => st, aboneaza: () => () => {}, eveniment: () => {}, citesteSetari: () => Promise.resolve({ rezultat: 'pierdut', date: [] }),
  };
  const m = invelisMasina(s, { nume: () => 'a.nc', permis: () => true, confirmare: (c) => { confirmari.push(c); }, incarcat: () => {}, pornita: () => {}, faraPlan: () => {}, seIncarca: () => incarca });
  assert.deepEqual(await m.porneste('Proba', 'proba'), { ok: false, cod: 'se-incarca' });
  incarca = false;
  const p = m.porneste('Proba', 'proba');
  incarca = true;
  confirmari.at(-1)?.raspunde(true);
  assert.deepEqual(await p, { ok: false, cod: 'se-incarca' });
});

test('inventarul paginii: fiecare ancoră a extensiilor (Extensii.tsx) și lucrarea aplicației care a deschis fila au locul lor în `INTRARI_PAGINA` (felia 3.Bu-12)', () => {
  const sursa = readFileSync(new URL('../../src/extensii/Extensii.tsx', import.meta.url), 'utf8');
  const ancore = [...sursa.matchAll(/^const ANCORA_[A-Z]+ = '([^']+)';/gm)].map((x) => x[1]);
  assert.deepEqual(ancore, ['#instaleaza=', '#biblioteca=', '#biblioteca']);
  assert.deepEqual(Object.keys(INTRARI_PAGINA).filter((k) => k.startsWith('ancora:')).sort(),
    ['ancora:biblioteca', 'ancora:biblioteca-fereastra', 'ancora:instaleaza']);
  // Fiecare ancoră trece prin ușa linkului: în bandă, cât mașina se mișcă.
  assert.equal([...sursa.matchAll(/usaLinkului\('(instalare|biblioteca|fereastra)'/g)].length, 3);
  assert.equal(ANCORA, '#primeste-lucrare');
  assert.deepEqual(INTRARI_PAGINA['opener:lucrare'], ['lucrare']);
});

test('`masina.incarca` peste alt program: datele se citesc abia când ușa se deschide; cât mașina se mișcă, într-un sender gol nu se citesc (felia 3.Bu-12)', async () => {
  // Peste programul omului, cu mașina în jog: confirmarea așteaptă în bandă, iar datele nu s-au citit încă.
  const b = banc(JOG());
  let citite = 0;
  const date = async (): Promise<Uint8Array> => { citite += 1; return new TextEncoder().encode(PROGRAM); };
  const r = b.m.incarca('proba.nc', date, EXT.nume, EXT.id, b.g.usaMasina('confirmare', { ce: 'incarca', fisier: 'proba.nc' }));
  await panaCand(() => b.p.elemente().length > 0, 'confirmarea, în bandă');
  assert.equal(citite, 0, 'datele nu se citesc înaintea clicului omului');
  b.p.deschide('confirmare');
  await panaCand(() => b.p.elemente()[0]?.stare === 'gata', 'citite și verificate, cererea gata');
  assert.equal(citite, 1);
  // Mașina se mișcă și la capătul pregătirii: confirmarea vine la clicul de acum (felia 3.Bu-16).
  b.p.deschide('confirmare');
  assert.equal(b.ui.length, 1);
  b.confirmari.at(-1)?.raspunde(false);
  assert.deepEqual(await r, { ok: false, cod: 'renuntat' });
  // Într-un sender gol, cât mașina se mișcă: refuzul, fără nicio citire.
  const g = banc(sesiune({ ...OPRITA(), program: null, raport: raport('Jog') }));
  let citite2 = 0;
  assert.deepEqual(await g.m.incarca('gol.nc', async () => { citite2 += 1; return new TextEncoder().encode(PROGRAM); }, EXT.nume, EXT.id), { ok: false, cod: 'in-miscare' });
  assert.equal(citite2, 0);
  // Cu mașina oprită: o singură citire în curs pe extensie; a doua cerere, cât prima citește, e „ocupat”.
  const o = banc(sesiune({ ...OPRITA(), program: null }));
  let elibereaza = (): void => {};
  const tinut = new Promise<void>((x) => { elibereaza = x; });
  const prima = o.m.incarca('a.nc', async () => { await tinut; return new TextEncoder().encode(PROGRAM); }, EXT.nume, EXT.id);
  assert.deepEqual(await o.m.incarca('b.nc', new TextEncoder().encode(PROGRAM), EXT.nume, EXT.id), { ok: false, cod: 'ocupat' });
  elibereaza();
  assert.equal((await prima).ok, true);
});

test('masinaSeMisca: legătura pierdută fără o oprire confirmată ține poarta închisă (felia 3.Bu-12)', () => {
  assert.equal(masinaSeMisca(sesiune(OPRITA(), { conexiune: 'deconectat' })), false);
  assert.equal(masinaSeMisca(sesiune(OPRITA(), { conexiune: 'deconectat', oprireNeconfirmata: true })), true);
  assert.equal(masinaSeMisca(sesiune(OPRITA(), { conexiune: 'deconectat', oprireNeconfirmata: false })), false);
});
