/**
 * Proba oracolului încrucișărilor împletite (felia 16.B↑c, ADR 0306 §2; sesiune independentă, scrisă doar din ADR), fără
 * aplicație: ZERO importuri din `src/`.
 * - (a) cazurile pe hârtie din `test/oracles/incrucisari.cazuri.ts`: încrucișările (punctul, trecerile, unghiul), cine e
 *   deasupra (alternarea și inversările), refuzurile, intervalele oprite unite, adâncimea d(s), avertismentele;
 * - (b) lățimea la față a fiecărei freze, rampele și capetele de la §1, geometria arcelor;
 * - (c) judecata pe programe G-code scrise de mână, pe două linii perpendiculare, (20,50)→(80,50) deasupra și
 *   (50,20)→(50,80) dedesubt, freza plată Ø6, D = 3, pasul 1,5, jocul 0,5, rampa la loc de 5 mm. Pe hârtie (cazul K1): pe
 *   linia de dedesubt U = [23,5; 36,5] (y de la 43,5 la 56,5), d = 1,5 la y = 41 și 59, d = 3 până la y = 38,5 și de la
 *   y = 61,5. Trecerea 1 a liniei de dedesubt: Z −1,5 de la y = 20 la 41, urcă la 0 în y = 43,5; din aer în y = 56,5,
 *   coboară la −1,5 în y = 59, apoi până la 80. Trecerea 2: Z −3 de la 20 la 38,5, urcă la −1,5 în 41; din −1,5 în 59,
 *   coboară la −3 în 61,5, apoi până la 80. Programul corect trece; fiecare stricăciune e prinsă de judecata ei.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  adancimeCapete, geometrie, judecaProgramul, latimeLaFata, peHartie, rampa,
  type FelIncalcare, type Hartie, type OperatieIncrucisari,
} from '../oracles/incrucisari.ts';
import { CAZURI, LATIMI, cerc, linie, op, PLATA6 } from '../oracles/incrucisari.cazuri.ts';
import type { GrilaOracol } from '../oracles/simulare.ts';

const TOL = 1e-6;
const aproape = (a: number, b: number, tol = TOL, cine = ''): void => {
  assert.ok(Math.abs(a - b) <= tol, `${cine}: ${a} față de ${b} (toleranța ${tol})`);
};

/** Rolurile trecerilor unei căi, în ordinea lui s: „sus jos …”. */
function roluri(h: Hartie, cale: number): string {
  const pe: { s: number; sus: boolean }[] = [];
  h.incrucisari.forEach((x, c) => x.treceri.forEach((t, k) => { if (t.cale === cale) pe.push({ s: t.s, sus: k === h.deasupra[c] }); }));
  return pe.sort((a, b) => a.s - b.s).map((p) => (p.sus ? 'sus' : 'jos')).join(' ');
}

// ── (a) Cazurile pe hârtie ───────────────────────────────────────────────────────────────────────────────────────────

for (const caz of CAZURI) {
  test(`(a) ${caz.nume}`, () => {
    const h = peHartie(caz.op);
    if (caz.refuzuri) assert.deepEqual(h.refuzuri.map((r) => r.motiv).sort(), [...caz.refuzuri].sort(), h.refuzuri.map((r) => r.mesaj).join('; '));
    if (caz.incrucisari) {
      assert.equal(h.incrucisari.length, caz.incrucisari.length, 'numărul încrucișărilor');
      caz.incrucisari.forEach((e, c) => {
        const x = h.incrucisari[c]!;
        aproape(x.punct.x, e.punct.x, TOL, `încrucișarea ${c}, x`);
        aproape(x.punct.y, e.punct.y, TOL, `încrucișarea ${c}, y`);
        aproape(x.unghi, e.unghi, TOL, `încrucișarea ${c}, unghiul`);
        e.treceri.forEach((t, k) => {
          assert.equal(x.treceri[k]!.cale, t.cale, `încrucișarea ${c}, trecerea ${k}, calea`);
          aproape(x.treceri[k]!.s, t.s, TOL, `încrucișarea ${c}, trecerea ${k}, s`);
        });
        const sus = x.treceri[h.deasupra[c]!]!;
        assert.equal(sus.cale, e.deasupra.cale, `încrucișarea ${c}: calea de deasupra`);
        aproape(sus.s, e.deasupra.s, TOL, `încrucișarea ${c}: trecerea de deasupra`);
      });
    }
    if (caz.unite) {
      caz.unite.forEach((e, cale) => {
        const u = h.unite[cale]!;
        assert.equal(u.length, e.length, `calea ${cale}: intervalele ${JSON.stringify(u)}`);
        e.forEach(([a, b], k) => {
          aproape(u[k]!.a, a, TOL, `calea ${cale}, intervalul ${k}, a`);
          aproape(u[k]!.b, b, TOL, `calea ${cale}, intervalul ${k}, b`);
        });
      });
    }
    for (const [cale, s, d] of caz.adancimi ?? []) aproape(h.adancime(cale, s), d, TOL, `d(${s}) pe calea ${cale}`);
    if (caz.avertismente !== undefined) assert.equal(h.avertismente.length, caz.avertismente, h.avertismente.map((a) => a.mesaj).join('; '));
    for (const iv of h.intervale) {
      if (caz.latime !== undefined) aproape(iv.latime, caz.latime, 1e-9, 'w');
      if (caz.raza !== undefined) aproape(iv.raza, caz.raza, 1e-9, 'R');
    }
    for (const { cale, roluri: r } of caz.alternare ?? []) assert.equal(roluri(h, cale), r, `alternarea pe calea ${cale}`);
    if (caz.numar !== undefined) assert.equal(h.incrucisari.length, caz.numar, 'numărul încrucișărilor');
    if (caz.peCerc) {
      for (const x of h.incrucisari) {
        aproape(Math.hypot(x.punct.x, x.punct.y), caz.peCerc.raza, TOL, 'raza încrucișării');
        aproape(x.unghi, caz.peCerc.unghi, TOL, 'unghiul încrucișării');
      }
    }
  });
}

test('(a) refuzurile au motivul spus în mesaj: „prea aproape” numește ambele încrucișări', () => {
  const h = peHartie(op([linie(0, 0, 100, 0), linie(50, -30, 50, 30), linie(58, -30, 58, 30)]));
  assert.deepEqual(h.refuzuri.map((r) => r.mesaj), ['încrucișările de la (50.000, 0.000) și (58.000, 0.000) sunt prea aproape']);
});

// ── (b) Lățimile, rampele, capetele, arcele ──────────────────────────────────────────────────────────────────────────

test('(b) lățimea la față a frezei, pe hârtie: plata, V cu vârf, bila, toroidala, profilul', () => {
  for (const [f, d, w] of LATIMI) aproape(latimeLaFata(f, d), w, 1e-9, `${f.tip} Ø${f.diametru} la ${d}`);
});

test('(b) rampele și capetele de la §1, pe hârtie', () => {
  aproape(rampa(0.5), 0.5, 1e-12, 'liniar 0,5');
  aproape(rampa(0.5, 'lin'), Math.sin(Math.PI / 4), 1e-12, 'lin 0,5');
  assert.equal(rampa(-1), 0);
  assert.equal(rampa(2, 'lin'), 1);
  aproape(adancimeCapete(3, 60, 10, { capete: 'inceput', lungimeRampa: 40 }), 0.75, 1e-12, 'început');
  aproape(adancimeCapete(3, 60, 50, { capete: 'sfarsit', lungimeRampa: 40 }), 0.75, 1e-12, 'sfârșit');
  aproape(adancimeCapete(3, 60, 45, { capete: 'fus' }), 1.5, 1e-12, 'fus');
  aproape(adancimeCapete(3, 60, 30, { capete: 'fus', forma: 'lin' }), 3, 1e-12, 'fus, la mijloc');
  aproape(adancimeCapete(3, 60, 1, { capete: 'drept' }), 3, 1e-12, 'drept');
  aproape(adancimeCapete(3, 60, 1, undefined), 3, 1e-12, 'fără câmp');
});

test('(b) geometria: cercul din două semicercuri are 40π și trece prin (50, 30) la s = 10π; o linie, lungimea ei', () => {
  const g = geometrie(cerc(50, 50, 20));
  assert.equal(g.bucati.length, 2);
  aproape(g.lungime, 40 * Math.PI, 1e-9, 'lungimea cercului');
  const a = g.bucati[0]!;
  assert.equal(a.tip, 'A');
  if (a.tip === 'A') {
    aproape(a.c.x, 50, 1e-12, 'centrul x');
    aproape(a.c.y, 50, 1e-12, 'centrul y');
    aproape(a.r, 20, 1e-12, 'raza');
  }
  aproape(geometrie(linie(0, 0, 3, 4)).lungime, 5, 1e-12, 'linia 3-4-5');
});

// ── (c) Judecata pe programe scrise de mână ──────────────────────────────────────────────────────────────────────────

const OP_P: OperatieIncrucisari = op([linie(20, 50, 80, 50), linie(50, 20, 50, 80)], { freza: PLATA6 });
const FOAIE = { latime: 100, inaltime: 100, grosime: 18 };
const GRILA: GrilaOracol = { x0: 15, y0: 15, latime: 70, inaltime: 70, celula: 0.1 };

const ANTET = ['G21 G90 G17', 'M3 S18000', 'G4 P1.0', 'G0 Z5.000'];
const COADA = ['M5', 'M30'];

/** Linia de deasupra, (20,50)→(80,50), în două treceri. */
const A_CORECT = [
  '(A trecerea 1)', 'G0 X20.000 Y50.000', 'G1 Z-1.500 F300.0', 'G1 X80.000 Y50.000 F1000.0', 'G0 Z5.000',
  '(A trecerea 2)', 'G0 X20.000 Y50.000', 'G1 Z-3.000 F300.0', 'G1 X80.000 Y50.000 F1000.0', 'G0 Z5.000',
];
/** Linia de deasupra într-o singură trecere, la −3: mai adâncă decât pasul. */
const A_O_TRECERE = ['(A o trecere)', 'G0 X20.000 Y50.000', 'G1 Z-3.000 F300.0', 'G1 X80.000 Y50.000 F1000.0', 'G0 Z5.000'];

/** Linia de dedesubt, oprită pe [43,5; 56,5] și rampată la loc pe 5 mm (pe hârtie, antetul probei). */
const B_CORECT = [
  '(B trecerea 1, bucata 1)', 'G0 X50.000 Y20.000', 'G1 Z-1.500 F300.0', 'G1 X50.000 Y41.000 F1000.0', 'G1 X50.000 Y43.500 Z0.000', 'G0 Z5.000',
  '(B trecerea 1, bucata 2)', 'G0 X50.000 Y56.500', 'G1 Z0.000 F300.0', 'G1 X50.000 Y59.000 Z-1.500 F1000.0', 'G1 X50.000 Y80.000', 'G0 Z5.000',
  '(B trecerea 2, bucata 1)', 'G0 X50.000 Y20.000', 'G1 Z-3.000 F300.0', 'G1 X50.000 Y38.500 F1000.0', 'G1 X50.000 Y41.000 Z-1.500', 'G0 Z5.000',
  '(B trecerea 2, bucata 2)', 'G0 X50.000 Y59.000', 'G1 Z-1.500 F300.0', 'G1 X50.000 Y61.500 Z-3.000 F1000.0', 'G1 X50.000 Y80.000', 'G0 Z5.000',
];
/** Dedesubt tăiată dreaptă, prin banda de deasupra. */
const B_DREAPTA = [
  '(B trecerea 1)', 'G0 X50.000 Y20.000', 'G1 Z-1.500 F300.0', 'G1 X50.000 Y80.000 F1000.0', 'G0 Z5.000',
  '(B trecerea 2)', 'G0 X50.000 Y20.000', 'G1 Z-3.000 F300.0', 'G1 X50.000 Y80.000 F1000.0', 'G0 Z5.000',
];
/** Jocul ignorat: oprită la w/2 + R_d = 6 de linia de deasupra (U = [24; 36]), nu la 6,5. */
const B_FARA_JOC = [
  '(B trecerea 1, bucata 1)', 'G0 X50.000 Y20.000', 'G1 Z-1.500 F300.0', 'G1 X50.000 Y41.500 F1000.0', 'G1 X50.000 Y44.000 Z0.000', 'G0 Z5.000',
  '(B trecerea 1, bucata 2)', 'G0 X50.000 Y56.000', 'G1 Z0.000 F300.0', 'G1 X50.000 Y58.500 Z-1.500 F1000.0', 'G1 X50.000 Y80.000', 'G0 Z5.000',
  '(B trecerea 2, bucata 1)', 'G0 X50.000 Y20.000', 'G1 Z-3.000 F300.0', 'G1 X50.000 Y39.000 F1000.0', 'G1 X50.000 Y41.500 Z-1.500', 'G0 Z5.000',
  '(B trecerea 2, bucata 2)', 'G0 X50.000 Y58.500', 'G1 Z-1.500 F300.0', 'G1 X50.000 Y61.000 Z-3.000 F1000.0', 'G1 X50.000 Y80.000', 'G0 Z5.000',
];
/** Fără rampă: oprită la marginile lui U, dar de la D direct la 0. */
const B_FARA_RAMPA = [
  '(B trecerea 1, bucata 1)', 'G0 X50.000 Y20.000', 'G1 Z-1.500 F300.0', 'G1 X50.000 Y43.500 F1000.0', 'G0 Z5.000',
  '(B trecerea 1, bucata 2)', 'G0 X50.000 Y56.500', 'G1 Z-1.500 F300.0', 'G1 X50.000 Y80.000 F1000.0', 'G0 Z5.000',
  '(B trecerea 2, bucata 1)', 'G0 X50.000 Y20.000', 'G1 Z-3.000 F300.0', 'G1 X50.000 Y43.500 F1000.0', 'G0 Z5.000',
  '(B trecerea 2, bucata 2)', 'G0 X50.000 Y56.500', 'G1 Z-3.000 F300.0', 'G1 X50.000 Y80.000 F1000.0', 'G0 Z5.000',
];
/** Cine e deasupra, inversat: linia orizontală oprită pe x ∈ [43,5; 56,5], cea verticală dreaptă. */
const A_OPRITA = [
  '(A trecerea 1, bucata 1)', 'G0 X20.000 Y50.000', 'G1 Z-1.500 F300.0', 'G1 X41.000 Y50.000 F1000.0', 'G1 X43.500 Y50.000 Z0.000', 'G0 Z5.000',
  '(A trecerea 1, bucata 2)', 'G0 X56.500 Y50.000', 'G1 Z0.000 F300.0', 'G1 X59.000 Y50.000 Z-1.500 F1000.0', 'G1 X80.000 Y50.000', 'G0 Z5.000',
  '(A trecerea 2, bucata 1)', 'G0 X20.000 Y50.000', 'G1 Z-3.000 F300.0', 'G1 X38.500 Y50.000 F1000.0', 'G1 X41.000 Y50.000 Z-1.500', 'G0 Z5.000',
  '(A trecerea 2, bucata 2)', 'G0 X59.000 Y50.000', 'G1 Z-1.500 F300.0', 'G1 X61.500 Y50.000 Z-3.000 F1000.0', 'G1 X80.000 Y50.000', 'G0 Z5.000',
];

const program = (...bucati: readonly (readonly string[])[]): string => [...ANTET, ...bucati.flat(), ...COADA].join('\n') + '\n';
const judecaP = (text: string): ReturnType<typeof judecaProgramul> => judecaProgramul({ op: OP_P, text, grila: GRILA, foaie: FOAIE });
const feluri = (j: ReturnType<typeof judecaProgramul>): Set<FelIncalcare> => new Set(j.incalcari.map((i) => i.fel));
const arata = (j: ReturnType<typeof judecaProgramul>): string => j.incalcari.map((i) => `[${i.fel}] ${i.mesaj}`).join('\n') || '(nimic)';

test('(c) programul corect e chiar cel de pe hârtie: capetele lui U și ale rampelor', () => {
  const h = peHartie(OP_P);
  const u = h.unite[1]![0]!;
  // Linia de dedesubt pornește din y = 20, deci y = 20 + s.
  aproape(20 + u.a, 43.5, TOL, 'începutul lui U');
  aproape(20 + u.b, 56.5, TOL, 'capătul lui U');
  aproape(h.adancime(1, 21), 1.5, TOL, 'd(y = 41)');
  aproape(h.adancime(1, 39), 1.5, TOL, 'd(y = 59)');
  aproape(h.adancime(1, 18.5), 3, TOL, 'd(y = 38,5)');
  aproape(h.adancime(1, 41.5), 3, TOL, 'd(y = 61,5)');
});

test('(c) programul corect trece toată judecata, iar judecata chiar a judecat (inelul, liniile, eșantioanele)', () => {
  const j = judecaP(program(A_CORECT, B_CORECT));
  assert.deepEqual(j.incalcari, [], arata(j));
  assert.ok(j.masuri.celuleInel > 500, `celulele inelului: ${j.masuri.celuleInel}`);
  assert.ok(j.masuri.celuleLinie > 1000, `celulele liniilor: ${j.masuri.celuleLinie}`);
  assert.ok(j.masuri.esantioane > 1000, `eșantioanele: ${j.masuri.esantioane}`);
  assert.ok(j.masuri.tolAdancime < 0.05, `toleranța adâncimii: ${j.masuri.tolAdancime}`);
});

test('(c) trecerea de dedesubt tăiată dreaptă prin bandă: inelul și intervalul oprit', () => {
  const j = judecaP(program(A_CORECT, B_DREAPTA));
  const f = feluri(j);
  assert.ok(f.has('inel'), arata(j));
  assert.ok(f.has('oprit'), arata(j));
  assert.ok(!f.has('pas'), arata(j));
});

test('(c) jocul ignorat (oprită la marginea benzii, nu la marginea + joc): inelul și adâncimea', () => {
  const j = judecaP(program(A_CORECT, B_FARA_JOC));
  const f = feluri(j);
  assert.ok(f.has('inel'), arata(j));
  assert.ok(f.has('adancime') || f.has('oprit'), arata(j));
  const inel = j.incalcari.find((i) => i.fel === 'inel')!;
  // Pe hârtie: cu U = [24; 36], freza de la y = 44 − t, la adâncimea 3t/5, ajunge la 3 + t de linia de deasupra: în inel,
  // cel mai adânc la t → 0,5, adică 0,3 mm.
  assert.ok(inel.valoare! > 0.2 && inel.valoare! < 0.31, `cât e tăiat în inel: ${inel.valoare}`);
});

test('(c) fără rampă (de la D direct la 0 la capătul intervalului): adâncimea și freza sub hârtie, inelul neatins', () => {
  const j = judecaP(program(A_CORECT, B_FARA_RAMPA));
  const f = feluri(j);
  assert.ok(f.has('adancime'), arata(j));
  assert.ok(f.has('sub-hartie'), arata(j));
  assert.ok(!f.has('inel'), arata(j));
});

test('(c) o trecere mai adâncă decât pasul: doar pasul (poarta, invarianta 1)', () => {
  const j = judecaP(program(A_O_TRECERE, B_CORECT));
  assert.deepEqual([...feluri(j)], ['pas'], arata(j));
});

test('(c) o trecere lipsă (linia de deasupra doar la −1,5): adâncimea, prea puțin, cu 1,5 mm', () => {
  const j = judecaP(program(A_CORECT.slice(0, 5), B_CORECT));
  assert.deepEqual([...feluri(j)], ['adancime'], arata(j));
  const v = j.incalcari[0]!;
  assert.match(v.mesaj, /prea puțin/);
  aproape(v.valoare!, 1.5, 0.02, 'cât lipsește');
});

test('(c) cine e deasupra, inversat față de alternare: inelul, intervalul oprit și adâncimea', () => {
  const j = judecaP(program(A_OPRITA, B_DREAPTA));
  const f = feluri(j);
  assert.ok(f.has('inel'), arata(j));
  assert.ok(f.has('oprit'), arata(j));
  assert.ok(f.has('adancime'), arata(j));
});

test('(c) același program inversat trece, dacă inversarea e pe desen (50,3; 50,2)', () => {
  const opInv = op([linie(20, 50, 80, 50), linie(50, 20, 50, 80)], { incrucisari: { joc: 0.5, lungimeRampa: 5, inversate: [{ x: 50.3, y: 50.2 }] } });
  const j = judecaProgramul({ op: opInv, text: program(A_OPRITA, B_DREAPTA), grila: GRILA, foaie: FOAIE });
  assert.deepEqual(j.incalcari, [], arata(j));
});

test('(c) o operație care trebuia refuzată n-are program: judecata spune refuzul', () => {
  const opRef = op([linie(20, 50, 80, 50), linie(50, 20, 50, 80), linie(55, 20, 55, 80)]);
  const j = judecaProgramul({ op: opRef, text: program(A_CORECT, B_CORECT), grila: GRILA, foaie: FOAIE });
  assert.deepEqual([...feluri(j)], ['refuz'], arata(j));
});
