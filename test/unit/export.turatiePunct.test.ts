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
 * - **valorile sugerate** (`sugestieRegim`): fără gruparea miilor, în ambele limbi; scrise cum se văd, dau exact valorile
 *   lucrării, deci programul de azi, octet cu octet;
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
import { citesteNumar, citesteViteza, faraMii, pareMii } from '../../src/ui/numar.ts';
import { campuriRegimGresite, regimDinRand, sugestieRegim, turatiiSubPrag, type RegimRand } from '../../src/ui/exportRand.ts';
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

test('valorile sugerate: fără gruparea miilor; scrise cum se văd, dau valorile lucrării', () => {
  for (const virgula of [true, false]) {
    const s = sugestieRegim(virgula);
    assert.deepEqual(s, R(String(TURATIE_IMPLICITA), String(AVANS_IMPLICIT), String(PLONJARE_IMPLICITA)));
    for (const v of [s.turatie, s.avans, s.plonjare]) assert.equal(pareMii(v), false, v);
    assert.deepEqual(regimDinRand(s), { turatie: TURATIE_IMPLICITA, avans: AVANS_IMPLICIT, plonjare: PLONJARE_IMPLICITA });
  }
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
    const regim = regimDinRand(sugestieRegim(virgula));
    assert.ok(regim);
    const r = await calculeazaExport(document(operatieDinDialog(OP, undefined, { numar: 1, diametru: 6, origine: null, regim })), { origine: 'stanga-jos', z0: 'sus' });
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
