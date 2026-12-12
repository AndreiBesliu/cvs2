/**
 * Postul băncii de burghie (ADR 0309 §5, felia 17.C↑d), pe hârtie: programul întreg pe grblHAL, cu banca întâi (motorul,
 * coborârea, pauza pistonului, ciocănirea capului, ridicarea), apoi freza din ax, cu axul pornit abia după bancă. Înaintea
 * fiecărei schimbări a burghielor, `G4 P0`: GRBL golește planificatorul la o pauză, deci ieșirile nu se schimbă cât mașina
 * încă merge. Refuzurile: contractul fără ieșiri (GRBL 1.1 și restul), un burghiu necunoscut, o coborâre în afara băncii,
 * un cod rezervat, banca lăsată pornită sau burghiele lăsate jos. Regula codurilor e aceeași cu a modelului. Cu fișiere
 * separate, banca are fișierul ei, primul. Fără bancă, programul de azi, octet cu octet (corpusul CAM, în probele postului).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AXE_XYZ, type BancaIR, type Miscare, type Program } from '../../src/ir/ir.ts';
import type { Montaj } from '../../src/ir/montaj.ts';
import { codBancaBun } from '../../src/model/bancaBurghie.ts';
import { codBancaPost } from '../../src/post/banca.ts';
import { CONTRACTE, ID_CONTRACTE } from '../../src/post/contracte/index.ts';
import { FLUIDNC } from '../../src/post/contracte/fluidnc.ts';
import { GRBL_11 } from '../../src/post/contracte/grbl11.ts';
import { GRBLHAL } from '../../src/post/contracte/grblhal.ts';
import { exporta, numeFisier } from '../../src/post/export.ts';
import { posteaza, posteazaPeScule } from '../../src/post/post.ts';
import { PROFIL_GRBL_11H } from '../../src/ir/masini/grbl11h.ts';
import { coduriBanca } from '../../src/jobs/rezumat.ts';
import { estimeazaTimp } from '../../src/sim/timp.ts';
import { incarcaProgram, montajDeclarat } from '../../src/machine/program.ts';
import { textProgram } from '../../src/post/octeti.ts';

const MONTAJ: Montaj = { foaie: { latime: 300, inaltime: 200, grosime: 18 }, origine: 'stanga-jos', z0: 'sus' };
const OPT = { asteptareAx: 3 };
const BANCA: BancaIR = {
  burghie: [
    { numar: 1, dx: 0, dy: 0, dz: -30, diametru: 5, unghi: 118, coboara: 'M64 P1', ridica: 'M65 P1' },
    { numar: 2, dx: 32, dy: 0, dz: -30, diametru: 5, unghi: 118, coboara: 'M64 P2', ridica: 'M65 P2' },
  ],
  pornire: 'M10', oprire: 'M11',
};
const BANCA_MISCARI: readonly Miscare[] = [
  { tip: 'banca', pornita: true },
  { tip: 'eticheta', text: 'banca: coborarea 1' },
  { tip: 'rapida', la: { Z: 35 } },
  { tip: 'rapida', la: { X: 50, Y: 100 } },
  { tip: 'burghie', jos: [1, 2] },
  { tip: 'pauza', secunde: 0.5 },
  { tip: 'taiere', la: { Z: 24 }, avans: 300 },
  { tip: 'rapida', la: { Z: 35 } },
  { tip: 'burghie', jos: [] },
  { tip: 'pauza', secunde: 0.5 },
  { tip: 'banca', pornita: false },
];
const FREZA_MISCARI: readonly Miscare[] = [
  { tip: 'rapida', la: { X: 10, Y: 10 } },
  { tip: 'taiere', la: { Z: -3 }, avans: 300 },
  { tip: 'rapida', la: { Z: 5 } },
];
const program = (miscari: readonly Miscare[], banca: BancaIR | null = BANCA): Program => ({
  axe: AXE_XYZ, scula: { numar: 1, nume: 'freza plata', diametru: 6 }, turatie: 18000, zSigur: 5, miscari,
  ...(banca ? { banca } : {}),
});
const ANTET = [
  '(CNC Vector Studio)', '(post grblHAL)', '(origine stanga-jos, Z0 sus, foaia 300.000 x 200.000 x 18.000 mm)',
  '(scula T1 freza plata D6.000)',
  '(banca B1 D5.000 unghi 118 dx 0.000 dy 0.000 dz -30.000)', '(banca B2 D5.000 unghi 118 dx 32.000 dy 0.000 dz -30.000)',
  'G90 G17 G21 G94', 'G40 G49 G80', 'G54', 'G0 Z5.000',
];
// Pe hârtie: capul la Z35 ține vârfurile coborâte (dz −30) la Z5, Z-ul sigur; la Z24, vârfurile sunt la −6.
const BANCA_TEXT = [
  'M10', 'G4 P3.000', '(banca: coborarea 1)', 'G0 Z35.000', 'G0 X50.000 Y100.000',
  'G4 P0.000', 'M64 P1', 'M64 P2', 'G4 P0.500', 'G1 Z24.000 F300.0', 'G0 Z35.000',
  'G4 P0.000', 'M65 P1', 'M65 P2', 'G4 P0.500', 'M11',
];

function linii(r: ReturnType<typeof posteaza>): string[] {
  assert.ok(r.ok, r.ok ? '' : r.motiv);
  return r.ok ? textProgram(r).slice(0, -1).split('\n') : [];
}
const motiv = (r: ReturnType<typeof posteaza>): string => (r.ok ? '' : r.motiv);

test('pe hârtie, grblHAL: banca întâi (motorul, coborârea după G4 P0, pauza, capul, ridicarea), apoi axul și freza', () => {
  assert.deepEqual(linii(posteaza(program([...BANCA_MISCARI, ...FREZA_MISCARI]), MONTAJ, GRBLHAL, OPT)), [
    ...ANTET, ...BANCA_TEXT, 'M3 S18000', 'G4 P3.000', 'G0 X10.000 Y10.000', 'G1 Z-3.000', 'G0 Z5.000', 'M5', 'M30',
  ]);
  // O bancă fără motor al ei: niciun cod și nicio așteptare pentru el. Doar banca: axul nu pornește deloc, iar capul coboară
  // la Z-ul sigur înaintea finalului.
  const faraMotor = linii(posteaza(program(BANCA_MISCARI, { ...BANCA, pornire: '', oprire: '' }), MONTAJ, GRBLHAL, OPT));
  assert.deepEqual(faraMotor, [...ANTET, ...BANCA_TEXT.slice(2, -1), 'G0 Z5.000', 'M5', 'M30']);
  // Același program pe FluidNC.
  assert.ok(posteaza(program([...BANCA_MISCARI, ...FREZA_MISCARI]), MONTAJ, FLUIDNC, OPT).ok);
});

test('o coborâre schimbă doar burghiele care se schimbă, în ordinea numerelor; G4 P0 înaintea fiecărei schimbări', () => {
  const t = linii(posteaza(program([
    { tip: 'banca', pornita: true }, { tip: 'rapida', la: { Z: 35 } }, { tip: 'rapida', la: { X: 0, Y: 0 } },
    { tip: 'burghie', jos: [2, 1] }, { tip: 'burghie', jos: [2] }, { tip: 'burghie', jos: [] }, { tip: 'banca', pornita: false },
  ]), MONTAJ, GRBLHAL, OPT));
  const corp = t.slice(t.indexOf('G0 X0.000 Y0.000') + 1, t.indexOf('M11'));
  assert.deepEqual(corp, ['G4 P0.000', 'M64 P1', 'M64 P2', 'G4 P0.000', 'M65 P1', 'G4 P0.000', 'M65 P2']);
});

test('refuzurile: contractul fără ieșiri, banca lipsă, un burghiu necunoscut, coborârea în afara băncii, burghiele lăsate jos, banca lăsată pornită, scula schimbată', () => {
  const p = program([...BANCA_MISCARI, ...FREZA_MISCARI]);
  assert.match(motiv(posteaza(p, MONTAJ, GRBL_11, OPT)), /GRBL 1\.1 n-are ieșiri pentru banca de burghie/);
  for (const id of ID_CONTRACTE) {
    assert.equal(posteaza(p, MONTAJ, CONTRACTE[id], OPT).ok, CONTRACTE[id].banca, id);
  }
  assert.deepEqual(ID_CONTRACTE.filter((id) => CONTRACTE[id].banca), ['grblhal', 'fluidnc']);
  assert.match(motiv(posteaza(program(BANCA_MISCARI, null), MONTAJ, GRBLHAL, OPT)), /fără bancă/);
  const cu = (m: readonly Miscare[]): string => motiv(posteaza(program(m), MONTAJ, GRBLHAL, OPT));
  assert.match(cu([{ tip: 'banca', pornita: true }, { tip: 'burghie', jos: [3] }, { tip: 'burghie', jos: [] }, { tip: 'banca', pornita: false }]), /burghiul B3 nu e în bancă/);
  assert.match(cu([{ tip: 'burghie', jos: [1] }, { tip: 'burghie', jos: [] }]), /cu banca oprită/);
  assert.match(cu([{ tip: 'banca', pornita: true }, { tip: 'burghie', jos: [1] }, { tip: 'banca', pornita: false }]), /burghiele B1 sunt încă jos/);
  assert.match(cu([{ tip: 'banca', pornita: true }]), /banca rămâne pornită/);
  assert.match(cu([{ tip: 'banca', pornita: true }, { tip: 'banca', pornita: true }]), /deja pornită/);
  assert.match(cu([
    { tip: 'banca', pornita: true }, { tip: 'schimba-scula', scula: { numar: 2, nume: 'x', diametru: 3 }, turatie: 9000 },
    { tip: 'banca', pornita: false },
  ]), /scula nu se schimbă cu banca pornită/);
  for (const cod of ['M30', 'M6', 'M64 P1 X2', 'M0']) {
    const b: BancaIR = { ...BANCA, burghie: [{ ...BANCA.burghie[0]!, coboara: cod }] };
    assert.match(motiv(posteaza(program(BANCA_MISCARI.filter((m) => !(m.tip === 'burghie' && m.jos.length > 0)), b), MONTAJ, GRBLHAL, OPT)), /codul/, cod);
  }
  assert.match(motiv(posteaza(program(BANCA_MISCARI, { ...BANCA, pornire: 'M3' }), MONTAJ, GRBLHAL, OPT)), /codul „M3”/);
});

test('regula codurilor e aceeași în post și în model (o singură regulă, în două locuri care nu se pot importa)', () => {
  const coduri = [
    'M62 P1', 'M63 P12', 'M64 P3 Q1', 'M65 P0', 'M101', 'M7', 'M8', 'M9', 'M10', 'M31', 'M100', 'M999', 'M62 E2',
    '', 'M', 'M1234', 'G0 X1', 'M62 P1.5', 'M62 P-1', 'M62 X1', 'M62 P1; G0', 'M62 P1\nM5', 'm62 p1', ' M62 P1', 'M62  P1',
    '(M62)', 'M0', 'M00', 'M1', 'M2', 'M3', 'M4', 'M5', 'M6', 'M06', 'M30', 'M030', 'M60', 'M61 Q2', 'M3 S1000', 'M62 P12345',
  ];
  for (const c of coduri) assert.equal(codBancaPost(c), codBancaBun(c), JSON.stringify(c));
});

test('cu fișiere separate pe sculă, banca are fișierul ei, primul; numele îl spune', async () => {
  const p = program([...BANCA_MISCARI, ...FREZA_MISCARI]);
  const r = posteazaPeScule(p, MONTAJ, GRBLHAL, OPT);
  assert.ok(r.ok, r.ok ? '' : r.motiv);
  if (!r.ok) return;
  assert.deepEqual(r.fisiere.map((f) => f.banca === true), [true, false]);
  const banca = textProgram(r.fisiere[0]!).slice(0, -1).split('\n');
  assert.deepEqual(banca, [...ANTET, ...BANCA_TEXT, 'G0 Z5.000', 'M5', 'M30']);
  const freza = textProgram(r.fisiere[1]!).slice(0, -1).split('\n');
  assert.equal(freza.some((l) => l.startsWith('M64') || l.startsWith('(banca')), false);
  assert.ok(freza.includes('M3 S18000'));
  const e = await exporta(p, MONTAJ, GRBLHAL, { ...OPT, strategieScula: 'fisiere-separate' });
  assert.ok(e.ok);
  if (e.ok) assert.deepEqual(e.fisiere.map((f) => f.nume), ['cncvs2-stanga-jos-1-banca.nc', 'cncvs2-stanga-jos-2-T1.nc']);
  assert.equal(numeFisier(GRBLHAL, 'stanga-jos', 0, null, true), 'cncvs2-stanga-jos-1-banca.nc');
});

test('fără bancă, nimic nou în program: aceleași linii ca înainte (antetul fără rândurile băncii, axul pornit de la început)', () => {
  assert.deepEqual(linii(posteaza(program(FREZA_MISCARI, null), MONTAJ, GRBLHAL, OPT)), [
    '(CNC Vector Studio)', '(post grblHAL)', '(origine stanga-jos, Z0 sus, foaia 300.000 x 200.000 x 18.000 mm)',
    '(scula T1 freza plata D6.000)', 'G90 G17 G21 G94', 'G40 G49 G80', 'G54', 'G0 Z5.000', 'M3 S18000', 'G4 P3.000',
    'G0 X10.000 Y10.000', 'G1 Z-3.000 F300.0', 'G0 Z5.000', 'M5', 'M30',
  ]);
});

test('estimarea: codurile băncii fără timp, pauzele numărate (motorul, pistonul, axul); fără lista codurilor, refuzate', () => {
  const p = program([...BANCA_MISCARI, ...FREZA_MISCARI]);
  const r = posteaza(p, MONTAJ, GRBLHAL, OPT);
  assert.ok(r.ok);
  if (!r.ok) return;
  assert.deepEqual(coduriBanca(p), ['M64 P1', 'M65 P1', 'M64 P2', 'M65 P2', 'M10', 'M11']);
  const cu = estimeazaTimp(textProgram(r), PROFIL_GRBL_11H, [], undefined, { opriri: true, banca: coduriBanca(p) });
  assert.ok(cu.ok, cu.ok ? '' : cu.motiv);
  // Pe hârtie: motorul 3 s, pistonul 0,5 s la coborâre și la ridicare, axul 3 s; G4 P0 nu așteaptă nimic.
  if (cu.ok) assert.ok(Math.abs(cu.total.pauze - 7) < 0.02, String(cu.total.pauze));
  assert.equal(estimeazaTimp(textProgram(r), PROFIL_GRBL_11H, [], undefined, { opriri: true }).ok, false);
  assert.deepEqual(coduriBanca(program(FREZA_MISCARI, null)), []);
});

test('senderul primește programul băncii întreg: codurile ei nu sunt bariere, montajul e cel declarat', async () => {
  const r = posteaza(program([...BANCA_MISCARI, ...FREZA_MISCARI]), MONTAJ, GRBLHAL, OPT);
  assert.ok(r.ok);
  if (!r.ok) return;
  const p = await incarcaProgram(new TextEncoder().encode(textProgram(r)), { sursa: 'export' });
  assert.ok(p.ok, p.ok ? '' : p.cod);
  if (!p.ok) return;
  assert.equal(p.program.linii.length, r.linii);
  assert.deepEqual(p.program.linii.filter((l) => l.bariera !== null).map((l) => l.text), []);
  assert.deepEqual(montajDeclarat(p.program), { origine: 'stanga-jos', z0: 'sus' });
  // Și ca fișier străin (adus cu „Fișier…”): la fel.
  assert.ok((await incarcaProgram(new TextEncoder().encode(textProgram(r)), { sursa: 'fisier' })).ok);
});
