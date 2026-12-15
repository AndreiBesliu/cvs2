/**
 * Partea ocolirii a plăcii 21 (`docs/etape/placa-21.md`, „Partea a doua”; felia 21.D↑d, ADR 0395): un jgheab lat de 14 și adânc
 * de 14, într-un bloc de 60 × 40 cu vârful la fața plăcii (MDF 18), tăiat cu plata Ø6 (degroșarea) și cu bila Ø6 (finisarea),
 * amândouă scoase 10 mm din mandrina implicită (cilindru Ø32, marja 1). Pe hârtie:
 * - jgheabul e mai îngust decât mandrina (14 < 32 + 2 · 1), iar în jurul lui fața plăcii e întreagă: mandrina nu coboară sub
 *   fața plăcii + marja, deci vârful frezei nu trece de L − marja = 9 sub față;
 * - fără ocolire, degroșarea ar merge până la 14 − 0,5 = 13,5 (adaosul), finisarea până la 14: lipsa cea mai mare e 4,5, respectiv
 *   5, iar refuzul nu se poate confirma (e pe un model);
 * - cu ocolirea, fundul jgheabului rămâne la 9, cu 5 mm de lemn lăsat față de model.
 * Cotele fișei sunt ale oracolului independent al simulării, pe exportul proaspăt; programul ocolit e judecat de oracolul
 * independent al ocolirii față de programul fără judecată. Fără mașină nu se pot dovedi: lungimea reală scoasă din mandrină,
 * piulița reală, timpul.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculeazaExportul } from '../../src/jobs/calculCam.ts';
import { PROFIL_GRBL_11H } from '../../src/ir/masini/grbl11h.ts';
import { estimeazaTimp } from '../../src/sim/timp.ts';
import { judecaOcolirea } from '../oracles/ocolire.ts';
import { coborariRepeziO, materialSecventaO, pasiDinGcodeO } from '../oracles/relief3d.ts';
import { judeca, type GrilaOracol } from '../oracles/simulare.ts';
import './limbi.ts';
import { BLOC, documentOcolire, exportOcolire, FOAIA_O, JGHEAB, LUNGIME, MANDRINA, MASINA, PARAMETRI_O } from '../placi/placa-21/ocolire.ts';
import { textProgram } from '../../src/post/octeti.ts';

const E = await exportOcolire();
const [T1, T2] = E.fisiere.map((f) => f.text) as [string, string];
/** Mijlocul jgheabului pe foaie. */
const XC = BLOC.x + JGHEAB.centru, YC = BLOC.y + BLOC.lungime / 2;
/** Cât coboară cel mult vârful, pe hârtie: mandrina stă la fața plăcii + marja. */
const PRAG = LUNGIME - MANDRINA.marja;

/** Lemnul după cele două fișiere (minimul lor), pe o fereastră. */
function lemn(g: GrilaOracol): Float64Array {
  const a = judeca(T1, g, { tip: 'plata', diametru: 6 }, { div: 1 }), b = judeca(T2, g, { tip: 'bila', diametru: 6 }, { div: 1 });
  return a.z.map((v, i) => Math.min(v, b.z[i]!));
}
/** Adâncimea lemnului sub fața plăcii, într-un punct. */
const adancime = (x: number, y: number): number => -lemn({ x0: x - 0.025, y0: y - 0.025, latime: 0.05, inaltime: 0.05, celula: 0.05 })[0]!;
/** Cât din profil (la 0,05 mm) e mai adânc decât `prag`, pe X prin mijloc sau pe Y prin mijloc. */
function intindere(peX: boolean, prag: number): number {
  const g: GrilaOracol = peX
    ? { x0: XC - 15, y0: YC - 0.025, latime: 30, inaltime: 0.05, celula: 0.05 }
    : { x0: XC - 0.025, y0: YC - 25, latime: 0.05, inaltime: 50, celula: 0.05 };
  return lemn(g).filter((z) => z < -prag).length * 0.05;
}

/** Ce spune fișa: adâncimile de măsurat (mm sub față) și întinderea jgheabului la față, prezise de oracol. */
export const COTE_OCOLIRE = {
  adancimi: [
    { unde: 'fundul, la mijloc', x: XC, y: YC, prezisa: 9.0 },
    { unde: 'fundul, spre un capăt', x: XC, y: YC - 10, prezisa: 9.0 },
    { unde: 'fundul, spre celălalt capăt', x: XC, y: YC + 10, prezisa: 9.0 },
    { unde: 'la 1 mm de peretele din stânga', x: XC - 6, y: YC, prezisa: 7.58 },
    { unde: 'la 1 mm de peretele din dreapta', x: XC + 6, y: YC, prezisa: 7.58 },
    { unde: 'fața, lângă jgheab', x: XC - 20, y: YC, prezisa: 0 },
  ],
  latime: 13.2,
  lungime: 40.0,
} as const;

test('pe hârtie: jgheabul e mai îngust decât mandrina, deci vârful nu trece de L − marja = 9; modelul are fundul la 14', () => {
  assert.equal(MANDRINA.fel, 'cilindru');
  assert.ok(JGHEAB.latime < MANDRINA.diametru + 2 * MANDRINA.marja);
  assert.equal(PRAG, 9);
  assert.equal(BLOC.inaltime - (BLOC.inaltime - JGHEAB.adancime), 14);
  assert.deepEqual([FOAIA_O.grosime, BLOC.x + BLOC.latime <= FOAIA_O.latime, BLOC.y + BLOC.lungime <= FOAIA_O.inaltime], [18, true, true]);
});

test('fără ocolire: refuzul are două atingeri ale mandrinei, pe model, cu lipsa 4,5 (degroșarea) și 5 (finisarea)', () => {
  const r = E.coliziuni.map((c) => [c.operatie, c.parte, c.numar, c.treiD, Math.round(c.maxima.lipsa * 1000) / 1000]);
  assert.deepEqual(r, [['jgheab/degrosare', 'mandrina', 1, true, 4.5], ['jgheab/finisare', 'mandrina', 2, true, 5]]);
});

test('cu ocolirea: două fișiere (T1, T2), antetul spune locurile, niciun punct sub 9; ridicarea, 4,5 și 5', () => {
  assert.deepEqual(E.fisiere.map((f) => f.nume), ['placa-21-ocolire-1-T1.nc', 'placa-21-ocolire-2-T2.nc']);
  for (const t of [T1, T2]) {
    assert.ok(t.split('\n').includes('(ocolire: 2 locuri, cel mult 5.000 mm)'), 'antetul');
    const z = [...t.matchAll(/Z(-?[\d.]+)/g)].map((m) => Number(m[1]));
    assert.equal(Math.min(...z), -PRAG);
  }
  assert.deepEqual(E.ocolite.map((l) => [l.operatie, l.numar, l.parti, l.ridicare]), [
    ['jgheab/degrosare', 1, ['mandrina'], 4.5], ['jgheab/finisare', 2, ['mandrina'], 5],
  ]);
});

test('oracolul ocolirii: față de programul fără judecată, nimic nu atinge, nimic sub el, nicio mușcătură peste pas, nicio rapidă prin lemn', async () => {
  const { doc, resurse } = await documentOcolire();
  const { masina: _m, ...fara } = PARAMETRI_O;
  const azi = await calculeazaExportul(doc, fara, resurse);
  assert.ok(azi.ok, azi.ok ? '' : azi.motiv);
  if (!azi.ok) return;
  const [a1, a2] = azi.fisiere.map((f) => textProgram(f)) as [string, string];
  assert.ok(!a1.includes('(ocolire') && !a2.includes('(ocolire'), 'fără mașină, antetul de azi');
  const grila: GrilaOracol = { x0: 0, y0: 0, latime: FOAIA_O.latime, inaltime: FOAIA_O.inaltime, celula: 0.25 };
  const j = judecaOcolirea(grila, [
    { azi: a1, ocolit: T1, ansamblu: { scula: { tip: 'plata', diametru: 6 }, lungime: LUNGIME }, pas: 3 },
    { azi: a2, ocolit: T2, ansamblu: { scula: { tip: 'bila', diametru: 6 }, lungime: LUNGIME }, pas: 3 },
  ], MASINA, { tolAtingere: 0.1 });
  assert.deepEqual(j.drum, [], 'drumul');
  assert.deepEqual(j.atingeri.map((a) => [a.parte, a.lipsa]), [], 'atingerile');
  assert.deepEqual(j.subTraseu.slice(0, 3), [], 'sub traseul de azi');
  assert.deepEqual(j.muscaturi.slice(0, 3), [], 'mușcăturile');
  assert.deepEqual(j.rapide.slice(0, 3), [], 'rapidele');
  assert.ok(Math.abs(Math.max(...j.ridicari.map((x) => x.max)) - 5) < 0.01, `ridicarea văzută de oracol ${Math.max(...j.ridicari.map((x) => x.max))}`);
  // Fără ocolire, fundul ar fi la 14 (modelul, la fundul jgheabului); cu ea, la 9: 5 mm de lemn lăsat, pe care îl măsori.
  const fund = (t1: string, t2: string): number => {
    const g: GrilaOracol = { x0: XC - 0.025, y0: YC - 0.025, latime: 0.05, inaltime: 0.05, celula: 0.05 };
    return -Math.min(judeca(t1, g, { tip: 'plata', diametru: 6 }, { div: 1 }).z[0]!, judeca(t2, g, { tip: 'bila', diametru: 6 }, { div: 1 }).z[0]!);
  };
  // Fără ocolire, între două linii ale bilei rămâne creasta: cel mult 3 − √(3² − 0,75²) = 0,095 la pasul lateral 1,5.
  assert.ok(fund(a1, a2) <= 14 + 1e-6 && fund(a1, a2) > 14 - 0.096, `fără ocolire, fundul la ${fund(a1, a2)}`);
  assert.ok(Math.abs(fund(T1, T2) - PRAG) < 0.01, `cu ocolirea, fundul la ${fund(T1, T2)}`);
});

for (const c of COTE_OCOLIRE.adancimi) {
  test(`cota fișei: ${c.unde} (${c.x}, ${c.y}), adâncimea ${c.prezisa}`, () => {
    const d = adancime(c.x, c.y);
    assert.ok(Math.abs(d - c.prezisa) < 0.01, `${d}`);
  });
}

test(`cotele fișei: jgheabul la față, lat de ${COTE_OCOLIRE.latime} pe X și lung de ${COTE_OCOLIRE.lungime} pe Y`, () => {
  assert.ok(Math.abs(intindere(true, 0.005) - COTE_OCOLIRE.latime) < 0.06, `lățimea ${intindere(true, 0.005)}`);
  assert.ok(Math.abs(intindere(false, 0.005) - COTE_OCOLIRE.lungime) < 0.06, `lungimea ${intindere(false, 0.005)}`);
});

test('pasul pe material: T1, apoi T2, nu intră nicăieri mai adânc de 3; nicio rapidă în lemn; nicio coborâre mai repede decât plonjarea', () => {
  const zona = { x0: 0, y0: 0, x1: FOAIA_O.latime, y1: FOAIA_O.inaltime };
  const m = materialSecventaO([
    { pasi: pasiDinGcodeO(T1), f: { fel: 'plata', R: 3 } }, { pasi: pasiDinGcodeO(T2), f: { fel: 'bila', R: 3 } },
  ], zona, 0.25, 0, 0.05);
  for (const [q, b] of m.blocuri.entries()) {
    assert.ok(b.taiere <= 3 + 0.06, `fișierul ${q + 1}: ${b.taiere} în lemn, la ${b.unde?.x}, ${b.unde?.y}`);
    assert.equal(b.rapida, 0, `fișierul ${q + 1}: o rapidă în lemn`);
  }
  for (const f of E.fisiere) assert.deepEqual(coborariRepeziO(pasiDinGcodeO(f.text), 300, 0.01, 0.001).slice(0, 3), [], f.nume);
});

test('timpul celor două fișiere, estimat pe GRBL 1.1h din fabrică: îl compară cronometrul (±10 %)', () => {
  for (const f of E.fisiere) {
    const e = estimeazaTimp(f.text, PROFIL_GRBL_11H);
    assert.ok(e.ok && e.total.secunde > 30, f.nume);
  }
});
