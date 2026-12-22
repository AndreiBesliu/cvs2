/**
 * Turația, avansul și plonjarea scrise cu punct sau cu virgulă între mii (constatarea 1 din auditul din 21.12; felia 28.9↑f), pe
 * hârtie:
 *
 * - **cititorul vitezelor** (`citesteViteza`, `pareMii`): „18.000” sau „18,000” (și „1.000.000”) arată a separator de mii, deci
 *   e refuzat, în ambele limbi: cititorul primește oricum și punctul, și virgula ca zecimală, deci „18,000” în română ar fi tot
 *   18. Un număr cu altă formă se citește ca până acum („1,5”, „0.250”, „1.25”). Câmpurile de milimetri nu se schimbă
 *   (`citesteNumar("1.250")` rămâne 1,25: acolo o zecimală cu trei cifre e obișnuită);
 * - **câmpurile frezei scrise de mână** (`campuriRegimGresite`, `regimDinRand`): o viteză care arată a mii e greșită, deci
 *   Exportă e oprit, nu scrie `M3 S18`;
 * - **valorile sugerate și cele din document** (`textViteza`, chemat de fișa operației, de fereastră și de „Frezele mele”): fără
 *   gruparea miilor, în ambele limbi, și fără forma care arată a mii: o viteză cu exact trei zecimale („98,425” mm/min, un avans
 *   din inch) se arată „98,4250”, deci, neatinsă, rămâne bună (28.9↑f-2); scrise cum se văd, dau exact aceleași valori, deci
 *   programul, octet cu octet;
 * - **motivul** (`citiriMii`): spune ambele citiri când amândouă sunt valori bune ale câmpului, nu doar ×1000 (28.9↑f-2), și
 *   doar pe cele bune: o citire cu mii peste plafon nu se propune (28.9↑f-3);
 * - **CSV-ul frezelor** (`vitezaCuMii`, `citesteFisierFreze`): aceeași regulă, și cu semn; rândul cu „18.000” sau „1.000” se
 *   sare, numărat separat, nu se citește 18 rot/min sau 1 mm/min (28.9↑f-2); un rând cu celule pline în plus (un număr cu
 *   virgulă, rupt) se sare, nu intră cu valorile deplasate pe coloana vecină (28.9↑f-3);
 * - **turația mică** (`turatieMaximaDin`, `pragTuratieMica`, `turatiiSubPrag`): pragul e o zecime din `$30` (din `$$`-ul ținut),
 *   altfel 1000 rot/min; sub el, fereastra cere o confirmare (nu refuză: pe `$30=1000`, S e o scară, iar S500 e bun).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { operatieDinDialog } from '../../src/app/valoriOperatii.ts';
import type { Operatie } from '../../src/model/document.ts';
import { incarca } from '../../src/model/incarcare.ts';
import { calculeazaExport } from '../../src/ui/actiuniExportCalcul.ts';
import { AVANS_IMPLICIT, PLONJARE_IMPLICITA, TURATIE_IMPLICITA } from '../../src/cam/regimExport.ts';
import { pragTuratieMica, turatieMaximaDin } from '../../src/ir/masina.ts';
import { citesteNumar, citesteViteza, citiriMii, faraAmbiguitate, faraMii, pareMii, textNumar, textViteza } from '../../src/ui/numar.ts';
import { campuriRegimGresite, regimDinRand, turatiiSubPrag, type RegimRand } from '../../src/ui/exportRand.ts';
import { citesteFisierFreze, vitezaCuMii } from '../../src/io/frezeFisier.ts';
import { docDin, ID } from './ajutor-document.ts';
import { textProgram } from '../../src/post/octeti.ts';

const R = (turatie: string, avans: string, plonjare: string): RegimRand => ({ turatie, avans, plonjare });

test('cititorul vitezelor: o grupare a miilor e refuzată, în ambele limbi; restul se citește ca până acum', () => {
  for (const s of ['18.000', '18,000', '1.000', '1,000', '100.000', '1.000.000', '1,000,000', ' 18.000 ', '24,000']) {
    assert.equal(pareMii(s), true, s);
    assert.equal(citesteViteza(s), null, s);
  }
  // Ce nu arată a mii: întregul, zecimala cu alt număr de cifre, zero în față (nicio grupare nu începe cu 0).
  for (const [s, x] of [['18000', 18_000], ['1,5', 1.5], ['1.25', 1.25], ['0.250', 0.25], ['0,125', 0.125], ['300', 300], ['1.2345', 1.2345],
    ['12.5', 12.5], ['800,5', 800.5]] as const) {
    assert.equal(pareMii(s), false, s);
    assert.equal(citesteViteza(s), x, s);
  }
  // Fără semn și fără exponent, ca dimensiunile; „1.000.000” era deja refuzat de cititorul comun.
  for (const s of ['-500', '+500', '1e4', 'repede', '', ' ']) assert.equal(citesteViteza(s), null, s);
  // Câmpurile de milimetri nu se schimbă: acolo „1.250” e 1,25.
  assert.equal(citesteNumar('1.250'), 1.25);
  assert.equal(citesteNumar('18.000'), 18);
  // Forma de scris, pentru motiv: doar cifrele.
  assert.equal(faraMii('18.000'), '18000');
  assert.equal(faraMii(' 1,000,000 '), '1000000');
});

test('câmpurile frezei scrise de mână: „18.000” și „18,000” sunt greșite, deci nu ajung `M3 S18`', () => {
  for (const s of ['18.000', '18,000', '24.000']) {
    assert.deepEqual(campuriRegimGresite(R(s, '', '')), ['turatie'], s);
    assert.equal(regimDinRand(R(s, '', '')), undefined, s);
  }
  assert.deepEqual(campuriRegimGresite(R('', '1.000', '')), ['avans']);
  assert.deepEqual(campuriRegimGresite(R('', '', '1,500')), ['plonjare']);
  assert.deepEqual(campuriRegimGresite(R('18.000', '1.000', '300')), ['turatie', 'avans']);
  // Restul, ca înainte.
  assert.deepEqual(regimDinRand(R('16000', '800,5', '1.5')), { turatie: 16_000, avans: 800.5, plonjare: 1.5 });
});

/** Valorile sugerate, cum le arată fișa operației (`faraAmbiguitate` peste textul ei, ca `textViteza`). */
const sugestie = (virgula: boolean): RegimRand => R(textViteza(TURATIE_IMPLICITA, virgula), textViteza(AVANS_IMPLICIT, virgula), textViteza(PLONJARE_IMPLICITA, virgula));

test('valorile sugerate: fără gruparea miilor; scrise cum se văd, dau valorile lucrării', () => {
  for (const virgula of [true, false]) {
    const s = sugestie(virgula);
    assert.deepEqual(s, R(String(TURATIE_IMPLICITA), String(AVANS_IMPLICIT), String(PLONJARE_IMPLICITA)));
    for (const v of [s.turatie, s.avans, s.plonjare]) assert.equal(pareMii(v), false, v);
    assert.deepEqual(regimDinRand(s), { turatie: TURATIE_IMPLICITA, avans: AVANS_IMPLICIT, plonjare: PLONJARE_IMPLICITA });
  }
});

test('o viteză din document cu exact trei zecimale (98,425 mm/min, un avans din inch) se arată „98,4250” și, neatinsă, rămâne bună', () => {
  // 3,875 in/min = 98,425 mm/min: `textNumar` o scrie ca o grupare a miilor, pe care `citesteViteza` o refuză.
  assert.equal(textNumar(98.425, true), '98,425');
  assert.equal(citesteViteza('98,425'), null);
  assert.equal(textViteza(98.425, true), '98,4250');
  assert.equal(textViteza(98.425, false), '98.4250');
  for (const virgula of [true, false]) {
    for (const x of [98.425, 1.875, 999.999, 100.125, 18_000, 1000, 300, 0.125, 12.5, 1234.567, 0.001, 1e-7, 50_000, 1.1]) {
      const s = textViteza(x, virgula);
      assert.equal(pareMii(s), false, s);
      assert.equal(citesteViteza(s), x, s);
    }
    // Rândul frezei scrise de mână, cum îl umple fereastra din document: bun, cu exact valorile documentului.
    const r = R(textViteza(16_000, virgula), textViteza(98.425, virgula), textViteza(1.875, virgula));
    assert.deepEqual(campuriRegimGresite(r), []);
    assert.deepEqual(regimDinRand(r), { turatie: 16_000, avans: 98.425, plonjare: 1.875 });
  }
  // `faraAmbiguitate` atinge doar forma care arată a mii.
  for (const s of ['18000', '98,42', '0,125', '1.25', '12.5']) assert.equal(faraAmbiguitate(s), s);
  assert.equal(faraAmbiguitate('100.125'), '100.1250');
});

test('motivul unei viteze care arată a mii: doar citirile care sunt valori bune ale câmpului', () => {
  const MAX = 100_000;
  assert.deepEqual(citiriMii('98,425', true, false, MAX), { mii: '98425', zecimale: '98,4250' });
  assert.deepEqual(citiriMii('98,425', false, false, MAX), { mii: '98425', zecimale: '98.4250' });
  assert.deepEqual(citiriMii(' 1,500 ', true, false, MAX), { mii: '1500', zecimale: '1,5' });
  assert.deepEqual(citiriMii('1.000', true, false, MAX), { mii: '1000', zecimale: '1' });
  // Turația e întreagă: „18.000” poate fi 18000 sau 18; „98,425” rot/min nu e o turație, deci doar mii.
  assert.deepEqual(citiriMii('18.000', true, true, MAX), { mii: '18000', zecimale: '18' });
  assert.deepEqual(citiriMii('98,425', true, true, MAX), { mii: '98425', zecimale: null });
  // Citirea cu mii, doar până la plafon (28.9↑f-3): „150,500” la avans e 150,5, nu 150500.
  assert.deepEqual(citiriMii('150,500', true, false, MAX), { mii: null, zecimale: '150,5' });
  assert.deepEqual(citiriMii('100.000', true, false, MAX), { mii: '100000', zecimale: '100' });
  assert.deepEqual(citiriMii('150.000', true, true, MAX), { mii: null, zecimale: '150' });
  // Nicio citire bună: motivul obișnuit. Cu mai multe grupe nu e o zecimală, iar mii trec de plafon.
  assert.equal(citiriMii('1.000.000', true, false, MAX), null);
  assert.equal(citiriMii('150,500', true, true, MAX), null);
  for (const s of ['18000', '98,4250', '1,5', '']) assert.equal(citiriMii(s, true, false, MAX), null, s);
});

test('CSV-ul frezelor: o viteză care arată a mii sare rândul, numărat separat; aceeași regulă ca în câmpuri', () => {
  for (const s of ['18.000', '18,000', '1.000', '1,000', '100.000', '1.000.000', ' 18.000 ', '24,000', '18000', '1,5', '1.25', '0.250', '98,4250', '', '-500', '12.5']) {
    assert.equal(vitezaCuMii(s), pareMii(s), s);
  }
  // Cu semn (28.9↑f-3): celula CSV primește semnul, deci „+18.000” ar fi tot 18; câmpurile aplicației refuză oricum semnul.
  for (const s of ['+18.000', '-1,000', ' +1.000 ']) assert.equal(vitezaCuMii(s), true, s);
  assert.equal(citesteViteza('+18.000'), null);
  const enc = (s: string): Uint8Array => new TextEncoder().encode(s);
  const antet = 'nume;fel;diametru;turatie;avans;plonjare\r\n';
  const r = citesteFisierFreze(enc(`${antet}A;plata;6;18.000;1000;300\r\nB;plata;6;18000;1.000;300\r\nC;plata;6;18000;1000;1,500\r\n`
    + 'D;plata;6;18000;98,4250;300\r\nE;plata;6;16000;800,5;1,5\r\nF;plata;0;18000;1000;300\r\n'));
  assert.ok(r.ok);
  if (!r.ok) return;
  // A, B, C au o viteză cu mii; F e o freză greșită (diametrul 0): patru sărite, trei pentru viteze.
  assert.equal(r.sarite, 4);
  assert.equal(r.vitezeMii, 3);
  assert.deepEqual(r.freze.map((f) => [f.nume, f.turatie, f.avans, f.plonjare]), [['D', 18_000, 98.425, 300], ['E', 16_000, 800.5, 1.5]]);
  // Cu `,` ca separator, „18,000” e între ghilimele; tot cu mii.
  const v = citesteFisierFreze(enc('nume,fel,diametru,turatie\r\nA,plata,6,"18,000"\r\nB,plata,6,18.000\r\nC,plata,6,18000\r\n'));
  assert.ok(v.ok);
  if (!v.ok) return;
  assert.equal(v.vitezeMii, 2);
  assert.deepEqual(v.freze.map((f) => f.nume), ['C']);
  // Semnul nu ocolește regula (28.9↑f-3): „+18.000” sare rândul.
  const semn = citesteFisierFreze(enc(`${antet}A;plata;6;+18.000;1000;300\r\nB;plata;6;18000;+1.000;300\r\nC;plata;6;+18000;1000;300\r\n`));
  assert.ok(semn.ok);
  if (!semn.ok) return;
  assert.equal(semn.vitezeMii, 2);
  assert.deepEqual(semn.freze.map((f) => [f.nume, f.turatie]), [['C', 18_000]]);
  // Un rând cu mai multe celule pline decât antetul (28.9↑f-3): un număr cu virgulă, rupt de separatorul virgulă; luat cum e,
  // avansul „98,4250” ar fi intrat ca 98, iar plonjarea ca 4250. Se sare, numărat separat; cu punct, merge. Cu separatorul
  // virgulă, orice rând mai lung decât antetul se sare (28.9↑f-4), și cel care se termină cu o celulă goală: D are separatorul
  // la capăt, iar antetul nu, deci nu se știe dacă celula goală e un capăt sau o plonjare lăsată goală după un număr rupt.
  const cel = citesteFisierFreze(enc('nume,fel,diametru,turatie,avans,plonjare\r\nA,plata,6,18000,98,4250,300\r\n'
    + 'B,plata,6,18,000,1000,300\r\nC,plata,6,18000,98.4250,300\r\nD,plata,6,18000,1000,300,\r\n'));
  assert.ok(cel.ok);
  if (!cel.ok) return;
  assert.equal(cel.celuleMulte, 3);
  assert.equal(cel.sarite, 3);
  assert.deepEqual(cel.freze.map((f) => [f.nume, f.turatie, f.avans, f.plonjare]), [['C', 18_000, 98.425, 300]]);
  // Cele trei rânduri rupte care se termină cu o celulă goală (recenzia lui 28.9↑f-3), toate sărite, nu primite cu plonjarea
  // 4250 sau 500: (1) antetul cu nota, iar „300” ar fi căzut în notă; (2) plonjarea lăsată goală, la 98,4250 și la 1,500.
  const cuNota = citesteFisierFreze(enc('nume,fel,diametru,turatie,avans,plonjare,nota\r\nA,plata,6,18000,98,4250,300,\r\n'
    + 'B,plata,6,18000,98.4250,300,ok\r\n'));
  assert.ok(cuNota.ok);
  if (!cuNota.ok) return;
  assert.equal(cuNota.celuleMulte, 1);
  assert.deepEqual(cuNota.freze.map((f) => [f.nume, f.avans, f.plonjare, f.nota]), [['B', 98.425, 300, 'ok']]);
  const golLaCapat = citesteFisierFreze(enc('nume,fel,diametru,turatie,avans,plonjare\r\nA,plata,6,18000,98,4250,\r\n'
    + 'B,plata,6,18000,1,500,\r\nC,plata,6,18000,1.5,\r\n'));
  assert.ok(golLaCapat.ok);
  if (!golLaCapat.ok) return;
  assert.equal(golLaCapat.celuleMulte, 2);
  assert.deepEqual(golLaCapat.freze.map((f) => [f.nume, f.avans, f.plonjare]), [['C', 1.5, 300]]);
  // (3) Separatorul la capătul fiecărui rând, și în antet: coloana de după el n-are nume. „300” ar fi căzut sub ea (7 celule
  // pline, câte 6 coloane cu nume): se sare. Din 28.9↑f-5, separatorul de la capătul antetului nu mai lărgește rândul: nici C,
  // cu separatorul la capăt, nu intră. Altfel, cine adaugă o virgulă doar la antet lasă să intre `…,98,4250,` deplasat (ultima
  // celulă goală e plonjarea, nu un separator); proba pe proprietate, `frezeFisier.proprietate.test.ts`, le încearcă pe toate.
  // D, fără separatorul de la capăt, are cât antetul, dar tot cu „300” sub coloana fără nume: se sare și el.
  const capat = citesteFisierFreze(enc('nume,fel,diametru,turatie,avans,plonjare,\r\nA,plata,6,18000,98,4250,300,\r\n'
    + 'C,plata,6,18000,1000,300,\r\nD,plata,6,18000,98,4250,300\r\nE,plata,6,18000,98,4250,\r\n'));
  assert.ok(capat.ok);
  if (!capat.ok) return;
  assert.equal(capat.celuleMulte, 4);
  assert.deepEqual(capat.freze, []);
  // Același avans cu punct, într-un CSV cu `;`: tot 98,425.
  const pv = citesteFisierFreze(enc(`${antet}A;plata;6;18000;98.4250;300\r\n`));
  assert.ok(pv.ok);
  if (!pv.ok) return;
  assert.equal(pv.freze[0]?.avans, 98.425);
  // JSON-ul n-are separatoare: niciun rând sărit pentru viteze.
  const j = citesteFisierFreze(enc(JSON.stringify({ format: 'cncvs2-freze', v: 1, freze: [{ nume: 'X', fel: 'plata', diametru: 6, numar: 1, turatie: 18000, avans: 98.425, plonjare: 300, pas: 3, pasLateral: 40 }] })));
  assert.ok(j.ok);
  if (!j.ok) return;
  assert.equal(j.vitezeMii, 0);
  assert.equal(j.celuleMulte, 0);
  assert.equal(j.freze[0]?.avans, 98.425);
});

const OP: Operatie = {
  id: 'e1', tip: 'profil', noduri: ['e1'], latura: 'exterior', sens: 'urcare', adancime: 6, pas: 3, urechi: null, rampa: null, intrari: null, colturi: null,
  scula: { numar: 1, nume: 'freza plata', diametru: 6 },
} as Operatie;

function document(o: Operatie) {
  const d = docDin({ latime: 300, inaltime: 200, grosime: 18 }, { id: 'a', forma: { tip: 'dreptunghi', latime: 100, inaltime: 60, razaColt: 0 }, matrice: { ...ID, e: 20, f: 20 } });
  const p = d.piese[0]!;
  const brut = { ...d, piese: [{ ...p, operatii: [{ ...o, id: 'a', noduri: [p.radacina.tip === 'grup' ? p.radacina.copii[0]!.id : p.radacina.id] }] }] };
  const r = incarca(JSON.parse(JSON.stringify(brut)));
  if (!r.ok) assert.fail(r.motiv);
  return r.doc;
}

test('programul: cu valorile sugerate scrise cum se văd, programul câmpurilor goale, octet cu octet (S18000)', async () => {
  const gol = await calculeazaExport(document(operatieDinDialog(OP, undefined, { numar: 1, diametru: 6, origine: null, regim: null })), { origine: 'stanga-jos', z0: 'sus' });
  assert.ok(gol.ok);
  if (!gol.ok) return;
  const azi = textProgram(gol.fisiere[0]!);
  assert.match(azi, /^M3 S18000$/m);
  for (const virgula of [true, false]) {
    const regim = regimDinRand(sugestie(virgula));
    assert.ok(regim);
    const r = await calculeazaExport(document(operatieDinDialog(OP, undefined, { numar: 1, diametru: 6, origine: null, regim })), { origine: 'stanga-jos', z0: 'sus' });
    assert.ok(r.ok);
    if (!r.ok) return;
    assert.equal(textProgram(r.fisiere[0]!), azi);
  }
});

test('programul: un avans din document de 98,425, arătat și citit înapoi neatins, dă același program', async () => {
  const regim = { turatie: 16_000, avans: 98.425, plonjare: 1.875 };
  const direct = await calculeazaExport(document(operatieDinDialog(OP, undefined, { numar: 1, diametru: 6, origine: null, regim })), { origine: 'stanga-jos', z0: 'sus' });
  assert.ok(direct.ok);
  if (!direct.ok) return;
  const azi = textProgram(direct.fisiere[0]!);
  // Postul scrie avansul cu o zecimală (F98.4); valoarea ținută rămâne exactă, deci programul e același.
  assert.match(azi, / F98\.4$/m);
  for (const virgula of [true, false]) {
    const inapoi = regimDinRand(R(textViteza(regim.turatie, virgula), textViteza(regim.avans, virgula), textViteza(regim.plonjare, virgula)));
    assert.deepEqual(inapoi, regim);
    const r = await calculeazaExport(document(operatieDinDialog(OP, undefined, { numar: 1, diametru: 6, origine: null, regim: inapoi! })), { origine: 'stanga-jos', z0: 'sus' });
    assert.ok(r.ok);
    if (!r.ok) return;
    assert.equal(textProgram(r.fisiere[0]!), azi);
  }
});

test('turația maximă: `$30` din `$$`, cu formatul 1.1 și cel vechi; lipsă, zero sau greșită, necunoscută', () => {
  assert.equal(turatieMaximaDin('$0=10\n$30=24000.000\n$31=0.000\nok'), 24_000);
  assert.equal(turatieMaximaDin('$30=1000 (spindle max, rpm)'), 1000);
  assert.equal(turatieMaximaDin('  $30 = 12000\r\n'), 12_000);
  for (const s of ['', '$31=1000', '$300=24000', '$30=0', '$30=abc', '$30=-5', '$130=1000']) assert.equal(turatieMaximaDin(s), null, s);
  // Scris de două ori: nu se știe care e bun.
  assert.equal(turatieMaximaDin('$30=24000\n$30=12000'), null);
});

test('pragul turației mici: o zecime din `$30` când e știut, altfel 1000 rot/min', () => {
  assert.equal(pragTuratieMica(24_000), 2400);
  assert.equal(pragTuratieMica(1000), 100);
  assert.equal(pragTuratieMica(null), 1000);
});

test('turațiile sub prag: o dată fiecare, după T; turația necunoscută (a lucrării) nu e sub prag', () => {
  const scule = new Map<number, Map<string, { readonly turatie: number | undefined }>>([
    [2, new Map([['a', { turatie: 500 }], ['b', { turatie: 18_000 }]])],
    [1, new Map([['c', { turatie: 18 }], ['d', { turatie: undefined }]])],
    [3, new Map([['e', { turatie: 999 }], ['f', { turatie: 999 }]])],
    [4, new Map([['g', { turatie: 1000 }]])],
  ]);
  assert.deepEqual(turatiiSubPrag(scule, 1000), [{ numar: 1, turatie: 18 }, { numar: 2, turatie: 500 }, { numar: 3, turatie: 999 }]);
  // Pe un controler cu `$30=1000` (pragul 100), S500 e bun.
  assert.deepEqual(turatiiSubPrag(scule, 100), [{ numar: 1, turatie: 18 }]);
});
