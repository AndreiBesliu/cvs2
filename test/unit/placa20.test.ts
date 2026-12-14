/**
 * Placa modelelor 3D (placa 20; `docs/etape/placa-20.md`, felia 20.1↑h, ADR 0350 §4, §8, întrebarea 8a): fiecare cotă a
 * fișei, prezisă de oracolul independent al simulării (`test/oracles/simulare.ts`) pe exportul de acum, față de valoarea pe
 * hârtie și toleranța ei. Modelele sunt rețelele din generator, în lume, cu vârful la fața plăcii (treptele: vârful la 9,
 * semisfera: la 15). Pe hârtie:
 * - pe terasele treptelor și pe baza semisferei (plane), după T1 (freza plată, adaosul a = 0,5) exact a deasupra; după T2
 *   (bila Ø6, liniile la 1,5) pe plan, cu creasta 3 − √(3² − 0,75²) = 0,0953 între linii; terasa de sus rămâne fața plăcii;
 * - vârful semisferei rămâne la fața plăcii; pe flancul ei, în lungul liniilor, după T2, peste rețea, cel mult creasta pe plan
 *   plus surplusul câmpului conservativ: cam două celule în lat, deci 2 · c · panta (c = 0,05, „Precizia” aleasă de aplicație);
 * - nicăieri sub rețea (pe amândouă cutiile, la 0,25 mm); nimic tăiat în afara cutiilor modelelor;
 * - pe material, nicio trecere mai adâncă de 3; nicio rapidă în lemn; nicio coborâre mai repede decât plonjarea (300).
 * Timpul fiecărui fișier, estimat pe GRBL 1.1h din fabrică, îl compară cronometrul (±10 %).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PROFIL_GRBL_11H } from '../../src/ir/masini/grbl11h.ts';
import { estimeazaTimp } from '../../src/sim/timp.ts';
import { judeca, type GrilaOracol, type RezultatOracol, type SculaOracol } from '../oracles/simulare.ts';
import { clExact, coborariRepeziO, IndexO, materialSecventaO, pasiDinGcodeO } from '../oracles/relief3d.ts';
import './limbi.ts';
import { celulaAutomata } from '../../src/model3d/camp.ts';
import { CELULA, cotaSemisfera, cotaTrepte, fisierePlaca20, reteaSemisfera, reteaTrepte, SEMISFERA, TREPTE } from '../placi/placa-20/genereaza.ts';

const [T1, T2] = (await fisierePlaca20()).map((f) => f.text) as [string, string];
const PLATA: SculaOracol = { tip: 'plata', diametru: 6 };
const BILA: SculaOracol = { tip: 'bila', diametru: 6 };
const A = 0.5, R = 3, S2 = 1.5;
const CREASTA = R - Math.sqrt(R * R - (S2 / 2) ** 2);
const VARF_T = TREPTE.n * TREPTE.h, VARF_S = SEMISFERA.raza, C_S = SEMISFERA.latura / 2;

/** Rețelele în lume: mutate la locul lor pe foaie, cu vârful la fața plăcii. */
function inLume(T: Float32Array, dx: number, dy: number, dz: number): Float64Array {
  const r = Float64Array.from(T);
  for (let k = 0; k < r.length; k += 3) { r[k] = r[k]! + dx; r[k + 1] = r[k + 1]! + dy; r[k + 2] = r[k + 2]! + dz; }
  return r;
}
const LUME_T = inLume(reteaTrepte(), TREPTE.x, TREPTE.y, -VARF_T);
const LUME_S = inLume(reteaSemisfera(), SEMISFERA.x, SEMISFERA.y, -VARF_S);
const CUTIE_T = { x0: TREPTE.x, y0: TREPTE.y, x1: TREPTE.x + TREPTE.L, y1: TREPTE.y + TREPTE.L };
const CUTIE_S = { x0: SEMISFERA.x, y0: SEMISFERA.y, x1: SEMISFERA.x + SEMISFERA.latura, y1: SEMISFERA.y + SEMISFERA.latura };
/** Modelul pe hârtie în coordonatele foii (Z sub fața plăcii): treptele exacte, sfera exactă; −vârful în afara cutiilor. */
const model = (x: number, y: number): number => {
  if (x >= CUTIE_T.x0 && x <= CUTIE_T.x1 && y >= CUTIE_T.y0 && y <= CUTIE_T.y1) return cotaTrepte(x - TREPTE.x, y - TREPTE.y) - VARF_T;
  return cotaSemisfera(x - SEMISFERA.x, y - SEMISFERA.y) - VARF_S;
};

type Fereastra = { readonly g: GrilaOracol; readonly t1: RezultatOracol; readonly fin: Float64Array };
function fereastra(x0: number, y0: number, latime: number, inaltime: number, c: number, div = 4): Fereastra {
  const g: GrilaOracol = { x0, y0, latime, inaltime, celula: c };
  const t1 = judeca(T1, g, PLATA, { div }), t2 = judeca(T2, g, BILA, { div });
  return { g, t1, fin: t1.z.map((v, i) => Math.min(v, t2.z[i]!)) };
}
const xy = (f: Fereastra, k: number): [number, number] => [f.g.x0 + ((k % f.t1.nx) + 0.5) * f.g.celula, f.g.y0 + (Math.floor(k / f.t1.nx) + 0.5) * f.g.celula];
function peste(f: Fereastra, z: ArrayLike<number>, m: (x: number, y: number) => number = model): { readonly min: number; readonly max: number } {
  let min = Infinity, max = -Infinity;
  for (let k = 0; k < z.length; k++) { const [x, y] = xy(f, k); const d = Number(z[k]) - m(x, y); min = Math.min(min, d); max = Math.max(max, d); }
  return { min, max };
}

test('pe hârtie: treptele 3, 6, 9 (terasele late de 10, peste Ø6), semisfera 15, creasta 0,0953', () => {
  assert.deepEqual([1, 2, 3].map((k) => cotaTrepte(TREPTE.w * (k - 0.5), TREPTE.L / 2)), [3, 6, 9]);
  assert.ok(TREPTE.w > 2 * R);
  assert.equal(cotaSemisfera(C_S, C_S), 15);
  assert.ok(C_S - VARF_S > 2 * R);
  assert.ok(Math.abs(CREASTA - 0.0953) < 1e-4);
  // „Precizia” plăcii e cea pe care aplicația o alege singură la import: owner-ul n-are nimic de schimbat.
  assert.equal(CELULA, celulaAutomata([TREPTE.L, TREPTE.L, VARF_T]));
  assert.equal(CELULA, celulaAutomata([SEMISFERA.latura, SEMISFERA.latura, VARF_S]));
});

// Planele: la mijlocul inelului fiecărei terase, pe o fâșie de 2 pe latura dinspre stânga a treptelor, și baza semisferei, în
// colțul ei; departe de pereți cu cel puțin R + a (liniile la 0°, pe X).
for (const [nume, x, y, adancime] of [
  ['treptele, terasa de jos', TREPTE.x + 5, TREPTE.y + TREPTE.L / 2, VARF_T - 3],
  ['treptele, terasa din mijloc', TREPTE.x + 15, TREPTE.y + TREPTE.L / 2, VARF_T - 6],
  ['baza semisferei', SEMISFERA.x + 5, SEMISFERA.y + 5, VARF_S],
] as const) {
  test(`${nume} (${x}, ${y}): după T1 la ${(adancime - A).toFixed(2)} sub față (adaosul 0,5), după T2 la ${adancime.toFixed(2)}, cu creasta`, () => {
    const f = fereastra(x - 1, y - 2, 2, 4, 0.05);
    const d1 = peste(f, f.t1.z);
    assert.ok(Math.abs(d1.min - A) < 0.002 && Math.abs(d1.max - A) < 0.002, `${nume}, după T1: ${d1.min} … ${d1.max}`);
    assert.ok(Math.abs(model(x, y) + adancime) < 1e-9);
    const d2 = peste(f, f.fin);
    assert.ok(d2.min > -0.002 && d2.min < 0.002, `${nume}, după T2, cel mai jos: ${d2.min}`);
    assert.ok(d2.max > CREASTA - 0.01 && d2.max < CREASTA + 0.005, `${nume}, după T2, creasta: ${d2.max}`);
  });
}

test('crestele finisării sunt în lungul X (liniile la 0°), la 1,5 pe Y: pe terasa de jos, lemnul nu variază pe X', () => {
  // Bila merge pe X: pe un rând (y fix) suprafața e plană; pe o coloană (x fix), crestele vin la fiecare 1,5.
  const f = fereastra(TREPTE.x + 4, TREPTE.y + TREPTE.L / 2 - 3, 2, 6, 0.05);
  let peX = 0;
  for (let j = 0; j < f.t1.ny; j++) {
    let mn = Infinity, mx = -Infinity;
    for (let i = 0; i < f.t1.nx; i++) { const v = f.fin[j * f.t1.nx + i]!; mn = Math.min(mn, v); mx = Math.max(mx, v); }
    peX = Math.max(peX, mx - mn);
  }
  assert.ok(peX < 0.005, `pe un rând (în lungul X), lemnul variază cu ${peX}`);
  // Pe coloana din mijloc: vârfurile crestelor (maximele locale) la 1,5 unul de altul.
  const i = Math.floor(f.t1.nx / 2), col = Array.from({ length: f.t1.ny }, (_, j) => f.fin[j * f.t1.nx + i]!);
  const varfuri: number[] = [];
  for (let j = 1; j + 1 < col.length; j++) if (col[j]! > col[j - 1]! && col[j]! >= col[j + 1]! && col[j]! - Math.min(...col) > CREASTA / 2) varfuri.push(j * f.g.celula);
  assert.ok(varfuri.length >= 3, `crestele pe Y: ${varfuri.join(', ')}`);
  for (let k = 1; k < varfuri.length; k++) assert.ok(Math.abs(varfuri[k]! - varfuri[k - 1]! - S2) < 0.06, `distanța dintre creste: ${varfuri.join(', ')}`);
});

test('terasa de sus a treptelor și vârful semisferei rămân la fața plăcii, după amândouă', () => {
  for (const [x, y] of [[TREPTE.x + TREPTE.L / 2, TREPTE.y + TREPTE.L / 2], [SEMISFERA.x + C_S, SEMISFERA.y + C_S]] as const) {
    const f = fereastra(x - 1, y - 1, 2, 2, 0.05);
    let max = -Infinity;
    for (const v of f.fin) max = Math.max(max, v);
    assert.equal(max, 0, `cel mai sus în (${x}, ${y}): ${max}`);
    // Pe semisferă, față de rețea (stă sub sfera exactă cu săgeata coardelor, ~0,008), nu față de sfera de pe hârtie.
    const ix = new IndexO(x > CUTIE_S.x0 ? LUME_S : LUME_T, 2);
    const d = peste(f, f.fin, (u, v) => clExact(ix, { fel: 'plata', R: 1e-6 }, u, v));
    assert.ok(d.min > -0.002, `sub model în (${x}, ${y}): ${d.min}`);
  }
});

test('flancul semisferei, în lungul liniilor (y = centrul, x de la 6 la 9 de centru): după T2, peste rețea cel mult creasta plus 2 · c · panta', () => {
  // Panta e în lungul liniilor, deci distanța dintre ele, pe suprafață, rămâne 1,5: creasta, cel mult cea pe plan. Peste ea,
  // câmpul conservativ (maximul rețelei pe celulă, ADR 0351) ține suprafața cam două celule în lat deasupra pantei.
  const ix = new IndexO(LUME_S, 2), punct = { fel: 'plata' as const, R: 1e-6 };
  const panta = 9 / Math.sqrt(VARF_S ** 2 - 81);
  const f = fereastra(SEMISFERA.x + C_S + 6, SEMISFERA.y + C_S - 1, 3, 2, 0.05);
  let min = Infinity, max = -Infinity;
  for (let k = 0; k < f.fin.length; k++) {
    const [x, y] = xy(f, k), d = f.fin[k]! - clExact(ix, punct, x, y);
    min = Math.min(min, d); max = Math.max(max, d);
  }
  assert.ok(min > -0.003, `sub rețea pe flanc: ${min}`);
  assert.ok(max < CREASTA + 2 * CELULA * panta + 0.01, `pe flanc, peste rețea: ${max} (panta ${panta})`);
});

test('nicăieri sub rețea, pe amândouă cutiile (la 0,25 mm), după amândouă; nimic tăiat în afara cutiilor', () => {
  const punct = { fel: 'plata' as const, R: 1e-6 };
  for (const [lume, c] of [[LUME_T, CUTIE_T], [LUME_S, CUTIE_S]] as const) {
    const ix = new IndexO(lume, 2);
    const f = fereastra(c.x0 - 2, c.y0 - 2, c.x1 - c.x0 + 4, c.y1 - c.y0 + 4, 0.25, 2);
    const tol = Math.max(f.t1.marja, 0.002) + 1e-3;
    let sub = 0, unde: [number, number] | null = null, afara = 0, cel = Infinity;
    for (let k = 0; k < f.fin.length; k++) {
      const [x, y] = xy(f, k);
      const inauntru = x > c.x0 && x < c.x1 && y > c.y0 && y < c.y1;
      if (!inauntru) { if (f.fin[k]! < -1e-3) afara++; continue; }
      const jos = Math.max(clExact(ix, punct, x, y), c === CUTIE_S ? -VARF_S : -Infinity);
      const d = f.fin[k]! - jos;
      cel = Math.min(cel, d);
      if (d < -tol) { sub++; unde ??= [x, y]; }
    }
    assert.equal(sub, 0, `sub rețea, prima la ${unde?.join(', ')} (cel mai jos: ${cel})`);
    assert.equal(afara, 0);
  }
});

test('pasul pe material: T1, apoi T2, nu intră nicăieri mai adânc de 3; nicio rapidă în lemn', () => {
  const zona = { x0: 10, y0: 15, x1: 145, y1: 85 };
  const m = materialSecventaO([
    { pasi: pasiDinGcodeO(T1), f: { fel: 'plata', R } }, { pasi: pasiDinGcodeO(T2), f: { fel: 'bila', R } },
  ], zona, 0.25, 0, 0.05);
  for (const [k, b] of m.blocuri.entries()) {
    assert.ok(b.taiere <= 3 + 0.06, `T${k + 1}: ${b.taiere} în lemn, la ${b.unde?.x}, ${b.unde?.y}`);
    assert.equal(b.rapida, 0, `T${k + 1}: o rapidă în lemn`);
  }
});

test('coborârea: nicio mutare a celor două fișiere nu coboară mai repede decât avansul de plonjare (300)', () => {
  for (const t of [T1, T2]) assert.deepEqual(coborariRepeziO(pasiDinGcodeO(t), 300, 0.01, 0.001).slice(0, 3), []);
});

test('timpul fiecărui fișier, estimat pe GRBL 1.1h din fabrică: îl compară cronometrul (±10 %)', () => {
  const s = [T1, T2].map((t) => { const e = estimeazaTimp(t, PROFIL_GRBL_11H); assert.ok(e.ok); return e.ok ? e.total.secunde : 0; });
  assert.ok(s.every((x) => x > 30), `${s}`);
});
