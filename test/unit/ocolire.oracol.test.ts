/**
 * Oracolul ocolirii (ADR 0395 §2, felia 21.D↑b), probat singur, pe programe scrise de mână, înaintea ocolirii aplicației: pe fiecare
 * invariant, un program ocolit bun (nimic semnalat) și unul stricat anume (semnalat exact acolo). Ansamblul de probă e al oracolului
 * coliziunii: freza plată Ø6, L = 25, mandrina Ø32 × 20, motorul Ø80, marja 1; grila 60 × 60 la 0,5.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { citesteMutari, judecaOcolirea, type PerecheO } from '../oracles/ocolire.ts';
import type { AnsambluO, MasinaO } from '../oracles/coliziune.ts';
import type { GrilaOracol } from '../oracles/simulare.ts';
import { gcodeDinBucati, gcodeDinPuncte, type Punct } from './ajutor-coliziune.ts';

const MASINA: MasinaO = { mandrina: { fel: 'cilindru', diametru: 32, inaltime: 20 }, motor: 80, marja: 1 };
const L25: AnsambluO = { scula: { tip: 'plata', diametru: 6 }, lungime: 25 };
const GRILA: GrilaOracol = { x0: 0, y0: 0, latime: 60, inaltime: 60, celula: 0.5 };
const pereche = (azi: string, ocolit: string, pas = 30, ansamblu = L25): PerecheO => ({ azi, ocolit, ansamblu, pas });
const curat = (r: ReturnType<typeof judecaOcolirea>): void => {
  assert.deepEqual(r.drum, [], 'drumul');
  assert.deepEqual(r.atingeri, [], 'atingerile');
  assert.deepEqual(r.subTraseu, [], 'sub traseul de azi');
  assert.deepEqual(r.muscaturi, [], 'mușcăturile');
  assert.deepEqual(r.rapide, [], 'rapidele');
  assert.deepEqual(r.schimbate, [], 'schimbate fără atingeri');
};

test('cititorul: G0 / G1 cu pozițiile, pauza și codurile M trecute, arcele și G91 refuzate', () => {
  const m = citesteMutari('(antet)\nG90 G17 G21 G94\nG0 Z5.000\nM3 S18000\nG4 P3.000\nG0 X10 Y20\nG1 Z-1.5 F300.0\nG1 X12.5 Y20 Z-1.5\nX15\nM2\n');
  // Prima mutare cunoscută e coborârea (G0 X Y pornește dintr-un XY necunoscut).
  assert.deepEqual(m.map((u) => [u.rapida, u.a[0], u.a[1], u.a[2], u.b[0], u.b[1], u.b[2]]), [
    [false, 10, 20, 5, 10, 20, -1.5],
    [false, 10, 20, -1.5, 12.5, 20, -1.5],
    [false, 12.5, 20, -1.5, 15, 20, -1.5],
  ]);
  assert.throws(() => citesteMutari('G21\nG0 X0 Y0 Z5\nG2 X1 Y1 I1 J0\n'), /arcul/);
  assert.throws(() => citesteMutari('G91\n'), /relative/);
});

test('plonjarea la −30 (mandrina lipsește cu 6), ocolită la −24: nimic semnalat, ridicarea 6', () => {
  const azi = gcodeDinPuncte([[30, 30, 5], [30, 30, -30], [30, 30, 5]]);
  const bun = gcodeDinPuncte([[30, 30, 5], [30, 30, -24], [30, 30, 5]]);
  const r = judecaOcolirea(GRILA, [pereche(azi, bun)], MASINA);
  curat(r);
  assert.equal(r.ridicari.length, 1);
  assert.ok(Math.abs(r.ridicari[0]!.max - 6) < 1e-9, `ridicarea ${r.ridicari[0]!.max}`);
  assert.equal(r.ridicari[0]!.lungime, 0, 'o plonjare n-are drum XY ridicat');
});

test('ocolirea care nu urcă destul (−25): mandrina tot atinge, cu 1', () => {
  const azi = gcodeDinPuncte([[30, 30, 5], [30, 30, -30], [30, 30, 5]]);
  const putin = gcodeDinPuncte([[30, 30, 5], [30, 30, -25], [30, 30, 5]]);
  const r = judecaOcolirea(GRILA, [pereche(azi, putin)], MASINA);
  assert.deepEqual(r.atingeri.map((a) => a.parte), ['mandrina']);
  assert.ok(Math.abs(r.atingeri[0]!.lipsa - 1) < 1e-6, `lipsa ${r.atingeri[0]!.lipsa}`);
  // Programul neocolit: lipsa 6, și nu e „schimbat fără atingeri” (azi atingea).
  const neocolit = judecaOcolirea(GRILA, [pereche(azi, azi)], MASINA);
  assert.ok(Math.abs(neocolit.atingeri[0]!.lipsa - 6) < 1e-6);
  assert.deepEqual(neocolit.schimbate, []);
});

test('sub traseul de azi: plonjarea ocolită la −31 e semnalată, cu Z-ul de azi alături', () => {
  const azi = gcodeDinPuncte([[30, 30, 5], [30, 30, -30], [30, 30, 5]]);
  const jos = gcodeDinPuncte([[30, 30, 5], [30, 30, -31], [30, 30, 5]]);
  const r = judecaOcolirea(GRILA, [pereche(azi, jos)], MASINA);
  // Punctul de jos e capătul coborârii și începutul urcării: semnalat de amândouă.
  assert.deepEqual(r.subTraseu.map((a) => [a.x, a.y, a.z, a.zAzi]), [[30, 30, -31, -30], [30, 30, -31, -30]]);
});

test('sub traseul de azi, pe o coborâre abruptă tăiată în bucăți: rotunjirea XY a postului (0,001) nu e semnalată; 0,1 mm sub, da', () => {
  // Coborârea de azi are panta 50 (0,25 în XY, 12,5 în Z), ca la marginea jgheabului plăcii 21 (felia 21.D↑d): o eroare de
  // 0,0005 în X mută Z-ul de pe dreaptă cu 0,025, de zece ori cât `tolZ`.
  const A: Punct = [36.875, 30, 0.5], B: Punct = [37.125, 30, -12], C: Punct = [42, 30, -12];
  const azi = gcodeDinPuncte([A, B, C]);
  const r3 = (v: number): number => Math.round(v * 1000) / 1000;
  const bucati = (jos: (k: number) => number): Punct[] => Array.from({ length: 14 }, (_, k) => {
    const t = k / 13;
    return [r3(A[0] + (B[0] - A[0]) * t), 30, r3(A[2] + (B[2] - A[2]) * t - jos(k))] as Punct;
  });
  const bine = judecaOcolirea(GRILA, [pereche(azi, gcodeDinPuncte([...bucati(() => 0), C]))], MASINA);
  assert.deepEqual(bine.drum, [], 'drumul');
  assert.deepEqual(bine.subTraseu, [], 'rotunjirea postului nu e sub traseu');
  const sub = judecaOcolirea(GRILA, [pereche(azi, gcodeDinPuncte([...bucati((k) => (k === 6 ? 0.1 : 0)), C]))], MASINA);
  assert.deepEqual(sub.drum, [], 'drumul, cu punctul coborât');
  assert.ok(sub.subTraseu.length > 0 && sub.subTraseu.every((a) => a.zAzi - a.z > 0.05), JSON.stringify(sub.subTraseu));
});

/** Două treceri pe aceeași linie (y 30, x 10 → 50): la −1, apoi la −2; pasul 1. */
const DOUA_TRECERI: Punct[][] = [[[10, 30, -1], [50, 30, -1]], [[10, 30, -2], [50, 30, -2]]];
/**
 * Pe o placă de 100 × 100, departe de linie (mandrina are raza 16), o plonjare la −30 care atinge (lipsa 6), ocolită la −24: așa
 * programul atinge azi, deci invariantul 5 nu-i cere să rămână același text.
 */
const GRILA2: GrilaOracol = { ...GRILA, latime: 100, inaltime: 100 };
const PLONJARE: Punct[] = [[80, 80, -30]], PLONJARE_OCOLITA: Punct[] = [[80, 80, -24]];

test('mușcătura: prima trecere ridicată la 0 între x 20 și 30, a doua tot la −2 acolo: mușcă 2 > pasul 1', () => {
  const azi = gcodeDinBucati([PLONJARE, ...DOUA_TRECERI]);
  const prima: Punct[] = [[10, 30, -1], [20, 30, -1], [20, 30, 0], [30, 30, 0], [30, 30, -1], [50, 30, -1]];
  const rau = gcodeDinBucati([PLONJARE_OCOLITA, prima, DOUA_TRECERI[1]!]);
  const r = judecaOcolirea(GRILA2, [pereche(azi, rau, 1)], MASINA);
  assert.deepEqual(r.drum, []);
  assert.deepEqual(r.subTraseu, []);
  assert.ok(r.muscaturi.length > 0, 'a doua trecere mușcă 2 în lemnul lăsat');
  for (const m of r.muscaturi) {
    assert.ok(m.x >= 17 - 1e-9 && m.x <= 33 + 1e-9, `mușcătura la x ${m.x}`);
    assert.ok(m.musc > 1.9 && m.musc <= 2 + 1e-9, `mușcătura ${m.musc}`);
  }
  // Bună: a doua trecere urcă la −1 acolo (cu legăturile pe Z): mușcă cel mult 1.
  const adoua: Punct[] = [[10, 30, -2], [20, 30, -2], [20, 30, -1], [30, 30, -1], [30, 30, -2], [50, 30, -2]];
  const bun = judecaOcolirea(GRILA2, [pereche(azi, gcodeDinBucati([PLONJARE_OCOLITA, prima, adoua]), 1)], MASINA);
  curat(bun);
  assert.ok(Math.abs(bun.ridicari[0]!.max - 6) < 1e-9, 'ridicarea cea mai mare e a plonjării');
  assert.ok(Math.abs(bun.ridicari[0]!.lungime - 20) < 1e-9, `lungimea ridicată ${bun.ridicari[0]!.lungime}`);
  // Fără plonjare, programul de azi nu atinge nimic: atunci ocolitul trebuie să fie același text.
  const faraPlonjare = judecaOcolirea(GRILA, [pereche(gcodeDinBucati(DOUA_TRECERI), gcodeDinBucati([prima, adoua]), 1)], MASINA);
  assert.deepEqual(faraPlonjare.schimbate, [0]);
});

test('mușcătura e a mutării întregi: o plonjare de 2 în lemnul lăsat, chiar tăiată în bucăți de 0,25, mușcă 2 > pasul 1', () => {
  // Azi: trecerea la −1 (pasul 1), apoi plonjarea la −2 la x 25 (mușcă 1). Ocolit: trecerea urcă la 0 între x 20 și 30, iar plonjarea
  // coboară tot la −2 acolo, o dată întreagă, apoi în bucăți de 0,25 mm: fiecare eșantion mușcă puțin, mutarea mușcă 2.
  const trecere: Punct[] = [[10, 30, -1], [50, 30, -1]];
  const trecereOcolita: Punct[] = [[10, 30, -1], [20, 30, -1], [20, 30, 0], [30, 30, 0], [30, 30, -1], [50, 30, -1]];
  const azi = gcodeDinBucati([PLONJARE, trecere, [[25, 30, -2]]]);
  const intreaga = gcodeDinBucati([PLONJARE_OCOLITA, trecereOcolita, [[25, 30, -2]]]);
  const r = judecaOcolirea(GRILA2, [pereche(azi, intreaga, 1)], MASINA);
  assert.deepEqual(r.drum, []);
  assert.ok(r.muscaturi.some((m) => m.x === 25 && m.musc > 1.9), 'plonjarea întreagă mușcă 2');
  const bucati: Punct[] = [0, -0.25, -0.5, -0.75, -1, -1.25, -1.5, -1.75, -2].map((z) => [25, 30, z]);
  const inBucati = gcodeDinBucati([PLONJARE_OCOLITA, trecereOcolita, bucati]);
  const r2 = judecaOcolirea(GRILA2, [pereche(azi, inBucati, 1)], MASINA);
  assert.deepEqual(r2.drum, []);
  assert.ok(r2.muscaturi.some((m) => m.x === 25 && m.musc > 1.9), 'și în bucăți: tot 2');
});

test('rapida sub față prin lemnul lăsat: semnalată; prin lemnul deja tăiat, nu', () => {
  // Azi: linia la −2, apoi o rapidă înapoi la −1 deasupra ei (prin aer: lemnul e la −2 sub sculă).
  const text = (linie: readonly Punct[]): string => [
    'G21', 'G90', 'G94', 'G0 Z5', `G0 X10 Y30`,
    ...linie.map(([x, y, z], k) => `G1 X${x} Y${y} Z${z}${k === 0 ? ' F1000' : ''}`),
    'G0 Z-1', 'G0 X10 Y30', 'G0 Z5', 'M2', '',
  ].join('\n');
  const azi = text([[10, 30, -2], [50, 30, -2]]);
  assert.deepEqual(judecaOcolirea(GRILA, [pereche(azi, azi, 5)], MASINA).rapide, []);
  const rau = text([[10, 30, -2], [20, 30, -2], [20, 30, 0], [30, 30, 0], [30, 30, -2], [50, 30, -2]]);
  const r = judecaOcolirea(GRILA, [pereche(azi, rau, 5)], MASINA);
  assert.deepEqual(r.drum, []);
  assert.ok(r.rapide.length > 0, 'rapida trece prin lemnul lăsat între x 20 și 30');
  for (const m of r.rapide) assert.ok(m.x >= 17 - 1e-9 && m.x <= 33 + 1e-9 && m.musc > 0.9, `${m.x} ${m.musc}`);
});

test('drumul: un punct mutat în XY (0,5 mm) se semnalează și oprește restul judecății', () => {
  const azi = gcodeDinBucati(DOUA_TRECERI);
  const mutat = gcodeDinBucati([[[10, 30, -1], [30, 30.5, -1], [50, 30, -1]], DOUA_TRECERI[1]!]);
  const r = judecaOcolirea(GRILA, [pereche(azi, mutat, 1)], MASINA);
  assert.equal(r.drum.length, 1);
  assert.match(r.drum[0]!, /iese de pe mutarea de azi/);
  const scurt = gcodeDinBucati([DOUA_TRECERI[0]!]);
  assert.match(judecaOcolirea(GRILA, [pereche(azi, scurt, 1)], MASINA).drum[0]!, /se oprește înaintea/);
});

test('fără atingeri azi, programul ocolit trebuie să fie același text; după o freză atinsă, nu se mai cere', () => {
  const azi = gcodeDinBucati(DOUA_TRECERI);
  const alt = gcodeDinBucati([[[10, 30, -1], [30, 30, -1], [30, 30, 0], [50, 30, 0]], DOUA_TRECERI[1]!]);
  assert.deepEqual(judecaOcolirea(GRILA, [pereche(azi, alt, 1)], MASINA).schimbate, [0]);
  assert.deepEqual(judecaOcolirea(GRILA, [pereche(azi, azi, 1)], MASINA).schimbate, []);
  // Prima freză atinge (plonjarea la −30), a doua e schimbată: nu se cere identică.
  const plonjare = gcodeDinPuncte([[30, 30, 5], [30, 30, -30], [30, 30, 5]]);
  const plonjareBuna = gcodeDinPuncte([[30, 30, 5], [30, 30, -24], [30, 30, 5]]);
  const r = judecaOcolirea(GRILA, [pereche(plonjare, plonjareBuna), pereche(azi, alt, 1)], MASINA);
  assert.deepEqual(r.schimbate, []);
  // Invers: prima neatinsă și schimbată, a doua atinsă: prima se semnalează.
  const r2 = judecaOcolirea(GRILA, [pereche(azi, alt, 1), pereche(plonjare, plonjareBuna)], MASINA);
  assert.deepEqual(r2.schimbate, [0]);
});

test('o rapidă se judecă pe lemnul de acum: urcarea din gaura tăiată chiar de coborârea dinainte nu mușcă; coborârea ca rapidă, da', () => {
  // T1 (L 25) ocolită lasă gaura din (80, 80) la −24. T2 (L 40, nu atinge, pasul 30) coboară acolo la −30 (mușcă 6 ≤ 30), apoi
  // urcă cu o rapidă din aceeași gaură: rapida nu atinge niciun lemn, deși e în același loc cu coborârea (lemnul de dinaintea
  // coborârii era la −24).
  const L40: AnsambluO = { ...L25, lungime: 40 };
  const t1 = pereche(gcodeDinBucati([PLONJARE]), gcodeDinBucati([PLONJARE_OCOLITA]));
  const taiat = 'G21\nG90\nG94\nG0 Z5\nG0 X80 Y80\nG1 Z-30 F300\nG0 Z5\nM2\n';
  curat(judecaOcolirea(GRILA2, [t1, pereche(taiat, taiat, 30, L40)], MASINA));
  // Aceeași coborâre, ca rapidă: azi trece prin gaura goală, ocolit prin 6 mm de lemn lăsat.
  const rapid = 'G21\nG90\nG94\nG0 Z5\nG0 X80 Y80\nG0 Z-30\nG0 Z5\nM2\n';
  const r = judecaOcolirea(GRILA2, [t1, pereche(rapid, rapid, 30, L40)], MASINA);
  assert.ok(r.rapide.length > 0 && r.rapide.every((m) => m.program === 1 && m.x === 80 && m.y === 80), JSON.stringify(r.rapide.slice(0, 2)));
  // Pe lemnul de acum, fiecare eșantion mușcă doar cât a coborât de la cel dinainte (0,125), dar toți cei de la −24 la −30.
  const z = r.rapide.map((m) => m.z);
  assert.ok(Math.max(...z) <= -24 && Math.max(...z) > -24.25 && Math.min(...z) === -30, `${Math.max(...z)} … ${Math.min(...z)}`);
});
