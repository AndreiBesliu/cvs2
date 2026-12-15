/**
 * Refuzul față de plafonul programului, înaintea mișcărilor (ADR 0324, răspunsul 1a; felia 18.1↑h-10). Postul nu scrie peste
 * `PLAFON_LINII` linii (T23). Liniile programului nu se pot ști înaintea cotelor: o trecere scrie doar bucățile de sub nivelul
 * celei dinainte, iar punctele de mijloc ale unui palier drept se sar (un relief plat de milioane de puncte are câteva linii pe
 * linie). Deci, după cote, înaintea oricărei mișcări, numărul punctelor scrise se socotește cu aceleași reguli ca scrierea, iar
 * peste plafon finisarea e refuzată: fără GB de mișcări și fără post.
 *
 * Marginea de jos: în fiecare bucată, punctele scrise de după primul sunt mișcări `taiere` pe aceeași dreaptă, la cel puțin
 * pasul liniei unul de altul; peste 0,0015 mm, X sau Y se schimbă cu peste √2 · 0,001 mm, deci în orice contract (3 zecimale în
 * mm, 5 în inch) cel puțin o coordonată rotunjită e alta: postul le scrie câte o linie. Pe liniile mai dese, nimic: verdictul
 * rămâne al postului.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { degrosareRelief, finisareRelief, plafonLiniiDe, type ParametriFinisare, type RezultatFinisare } from '../../src/cam/reliefFinisare.ts';
import { numarMiscari } from '../../src/ir/blocuri.ts';
import { PLAFON_LINII as PLAFON_IR, type Miscare } from '../../src/ir/ir.ts';
import { CONTRACTE } from '../../src/post/contracte/index.ts';
import { GRBL_11 } from '../../src/post/contracte/grbl11.ts';
import { PLAFON_LINII, posteaza } from '../../src/post/post.ts';
import { grila, relief, rot, T } from './ajutor-relief-finisare.ts';
import { textProgram } from '../../src/post/octeti.ts';

const C = 0.5;
const ondulat = (n: number): Float64Array => grila(n, n, C, (x, y) => -2 + 1.5 * Math.sin(x / 4) * Math.cos(y / 5));

const parametri = (alte: Partial<ParametriFinisare> = {}): ParametriFinisare => ({
  reliefuri: [relief(ondulat(48), 48, 48, C, T(0, 0), 0)], unghi: 0, nealiniat: false, margine: 'perete', pas: 20, adancime: 12, zSigur: 5,
  avans: 1000, avansPlonjare: 300, pasLateral: 0.5, freza: { fel: 'bila', raza: 1.5 }, ...alte,
});

const motiv = (r: RezultatFinisare): string => (r.ok ? '' : r.motiv);
/** Liniile de tăiere (G1) ale programului scris de GRBL 1.1, cu montajul din stânga-jos. */
function liniiG1(miscari: Miscare[]): number {
  const r = posteaza({ axe: ['X', 'Y', 'Z'], scula: { numar: 1, nume: 'bila', diametru: 3, forma: { tip: 'bila' } }, turatie: 18000, zSigur: 5, miscari },
    { foaie: { latime: 400, inaltime: 400, grosime: 18 }, origine: 'stanga-jos', z0: 'sus' }, GRBL_11, { asteptareAx: 3 });
  if (!r.ok) assert.fail(r.motiv);
  return textProgram(r).split('\n').filter((l) => l.startsWith('G1')).length;
}
/** Marginea de jos spusă în motiv („cel puțin N”). */
const ceaMaiMica = (m: string): number => Number(/cel puțin (\d+)/.exec(m)?.[1] ?? NaN);

test('plafonul e al artefactului: același în IR și în post, 2 000 000 de linii; finisarea îl ia când nu i se dă altul', () => {
  assert.equal(PLAFON_LINII, 2_000_000);
  assert.equal(PLAFON_IR, PLAFON_LINII);
  assert.equal(plafonLiniiDe({}), PLAFON_LINII);
  assert.equal(plafonLiniiDe({ plafonLinii: 7 }), 7);
});

test('orice contract scrie X și Y cel puțin la 0,001 mm: un pas de peste 0,0015 mm schimbă sigur o coordonată rotunjită', () => {
  for (const [nume, k] of Object.entries(CONTRACTE)) {
    assert.ok(10 ** -k.zecimaleMm <= 0.001 + 1e-15, `${nume}: ${k.zecimaleMm} zecimale în mm`);
    assert.ok(25.4 * 10 ** -k.zecimaleInch <= 0.001 + 1e-15, `${nume}: ${k.zecimaleInch} zecimale în inch`);
  }
  assert.ok(0.0015 > Math.SQRT2 * 0.001);
});

test('niciun refuz fals, iar marginea e strânsă: la plafonul cât liniile G1 programul iese, la 70 % e refuzat, înaintea mișcărilor', () => {
  const z = ondulat(48), r0 = relief(z, 48, 48, C, T(0, 0), 0), r1 = relief(z, 48, 48, C, rot(30, 70, 10), 0);
  const cazuri: [string, ParametriFinisare][] = [
    ['0°', parametri()],
    ['90°, pasul 0,7', parametri({ unghi: 90, pasLateral: 0.7 })],
    ['30°', parametri({ unghi: 30, pasLateral: 0.6 })],
    ['nealiniat', parametri({ nealiniat: true, pasLateral: 0.45 })],
    ['două reliefuri, unul rotit', parametri({ reliefuri: [r0, r1] })],
    ['trei treceri, cu V-ul (trecerile de sus sar palierele)', parametri({ pas: 1.2, freza: { fel: 'v', raza: 1.5, unghi: 90, varf: 0.2 } })],
    ['marginea trecută, toroidala', parametri({ margine: 'trece', freza: { fel: 'toroidala', raza: 1.5, colt: 0.5 } })],
  ];
  for (const [nume, o] of cazuri) {
    const p = finisareRelief({ ...o, plafonLinii: Infinity });
    assert.ok(p.ok && p.treceri > 0, `${nume}: ${motiv(p)}`);
    if (!p.ok) continue;
    const g1 = liniiG1(p.miscari);
    const la = finisareRelief({ ...o, plafonLinii: g1 });
    assert.ok(la.ok, `${nume}: refuz fals la ${g1} de linii G1: ${motiv(la)}`);
    if (la.ok) assert.deepEqual(la.miscari, p.miscari, `${nume}: sub plafon, același program`);
    const sub = Math.floor(0.7 * g1), r = finisareRelief({ ...o, plafonLinii: sub });
    assert.match(motiv(r), new RegExp(`^finisarea ar avea peste ${sub} de linii de program \\(cel puțin \\d+; plafonul programului\\)`), `${nume}: ${g1} de linii G1`);
    const n = ceaMaiMica(motiv(r));
    assert.ok(n > sub && n <= g1, `${nume}: marginea ${n}, plafonul ${sub}, liniile G1 ${g1}`);
  }
});

test('un relief plat are multe puncte, dar puține linii: nu e refuzat (de aceea refuzul nu poate veni înaintea cotelor)', () => {
  // 160 × 160 de celule (80 mm): 160 de linii a câte 1 280 de puncte, 204 800 de puncte. Plat, palierul din mijlocul fiecărei
  // linii se sare; rămân doar punctele de lângă pereți (bila urcă pe ei, pe raza ei: ~2 · 1,5 / 0,0625 = 48 pe linie).
  const n = 160, plat = grila(n, n, C, () => -1);
  const p = finisareRelief(parametri({ reliefuri: [relief(plat, n, n, C, T(0, 0), 0)], plafonLinii: 20_000 }));
  assert.ok(p.ok, motiv(p));
  if (p.ok) assert.ok(liniiG1(p.miscari) < 20_000, `${liniiG1(p.miscari)} de linii G1`);
});

test('motivul spune pasul lateral în jur de care ar încăpea, după numărul liniilor, și pasul pe trecere cu mai multe treceri', () => {
  const o = parametri();
  const p = finisareRelief({ ...o, plafonLinii: Infinity });
  if (!p.ok) assert.fail(p.motiv);
  const g1 = liniiG1(p.miscari), plafon = Math.floor(g1 / 3);
  const m = motiv(finisareRelief({ ...o, plafonLinii: plafon })), n = ceaMaiMica(m);
  // Aliniat, la celule întregi: cel mai mic număr de celule k cu 0,5 · k ≥ 0,5 · n / plafon.
  const k = Math.ceil(n / plafon - 1e-9);
  assert.equal(m, `finisarea ar avea peste ${plafon} de linii de program (cel puțin ${n}; plafonul programului): mărește pasul lateral (în jur de ${C * k} mm)`);
  // Cu trei treceri, și pasul pe trecere.
  const v = parametri({ pas: 1.2 }), pv = finisareRelief({ ...v, plafonLinii: Infinity });
  if (!pv.ok) assert.fail(pv.motiv);
  assert.ok(pv.treceri > 1);
  assert.match(motiv(finisareRelief({ ...v, plafonLinii: Math.floor(liniiG1(pv.miscari) / 2) })), /: mărește pasul lateral \(în jur de [\d.]+ mm\) sau pasul pe trecere$/);
});

test('nici cu pasul lateral cât diametrul frezei nu ar încăpea: pasul pe trecere, ori relieful prea mare', () => {
  assert.match(motiv(finisareRelief(parametri({ plafonLinii: 100 }))),
    /^finisarea ar avea peste 100 de linii de program \(cel puțin \d+; plafonul programului\), chiar cu pasul lateral cât diametrul frezei \(3 mm\): micșorează relieful$/);
  assert.match(motiv(finisareRelief(parametri({ pas: 0.5, plafonLinii: 100 }))),
    /^finisarea ar avea peste 100 de linii de program \(cel puțin \d+; plafonul programului\), chiar cu pasul lateral cât diametrul frezei \(3 mm\): mărește pasul pe trecere sau micșorează relieful$/);
});

test('punctele mai dese de 0,0015 mm nu intră în margine: verdictul rămâne al postului (fără refuz fals)', () => {
  // Celula de 0,001 mm (cea mai mică a ușii): punctele la 0,001 mm, deci postul poate scrie două puncte vecine pe aceeași linie.
  const n = 120, mic = grila(n, n, 0.001, (x, y) => -0.2 - 0.01 * Math.sin(x * 90) * Math.cos(y * 70));
  const r = finisareRelief(parametri({ reliefuri: [relief(mic, n, n, 0.001, T(0, 0), 0)], pasLateral: 0.05, freza: { fel: 'bila', raza: 0.05 }, plafonLinii: 10 }));
  assert.ok(r.ok, motiv(r));
  if (r.ok) assert.ok(numarMiscari(r.miscari) > 100);
});

test('degroșarea are același refuz, cu numele ei', () => {
  const r = degrosareRelief({
    reliefuri: [relief(ondulat(48), 48, 48, C, T(0, 0), 0)], raza: 1.5, adaos: 0.2, unghi: 0, margine: 'trece', pasLateral: 0.5, pas: 20,
    adancime: 12, zSigur: 5, avans: 1000, avansPlonjare: 300, plafonLinii: 1000,
  });
  assert.match(motiv(r), /^degroșarea ar avea peste 1000 de linii de program \(cel puțin \d+; plafonul programului\)/);
});
