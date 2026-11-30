/**
 * Placa etapei 16 (placa 16; `docs/etape/placa-16.md`, felia 16.B↑f, ADR 0306): fiecare cotă a fișei, prezisă de oracolul
 * independent al simulării (`test/oracles/simulare.ts`) pe exportul de acum, față de modelul pe hârtie, scris din ADR, nu din
 * cod. Pe hârtie, cu R = 3 (Ø6):
 * - **A, canelura** (§1): pe linia y = 120, d(s) = 3·min(1, s / 20, (90 − s) / 20); bila taie în (x, y) cel mai adânc
 *   max pe s' de d(s') − R + √(R² − u² − (x − x(s'))²), u = |y − 120|. Pe rampă (panta g = 0,15), pe axă: d(s) + R(√(1 + g²) − 1)
 *   = d(s) + 0,0336; lățimea la față, 2·√(R² − ((R − g·s) / √(1 + g²))²): 4,02 la s = 5, 5,22 la s = 10; la mijloc, 3 și 6;
 * - **B, încrucișările** (§2): b1 (prima cale) deasupra, b2 dedesubt; V90 la D = 2, deci w = 4, R_d = 2 și R = w/2 + joc + R_d = 5.
 *   Pe b2, la distanța t de cruce (unghiul de 90°: distanța la b1 e |t|), adâncimea e 0 pe |t| < 5, apoi 2·(|t| − 5) / 5 până la
 *   2, la |t| = 10. V90 taie în p cel mai adânc max pe cale de d(s) − dist(p, punctul căii);
 * - **C, teșirea** (§3): în cercul Ø50, la distanța σ = 25 − r de margine, adâncimea min(2,5, σ) (peretele la 45°), fundul plat
 *   Ø45; nimic în afară;
 * - **D, perna ridicată** (§4): cu σ distanța cu semn la dreptunghi (pozitivă înăuntru), adâncimea min(3, S(3 − σ)) pe 0 < σ < 3,
 *   S(d) = 3 − √(9 − d²) (sfertul de cerc convex), 0 pe σ ≥ 3, 3 pe banda −12 ≤ σ ≤ 0 și 0 dincolo. Bila nu ajunge sub σ = 0,402
 *   (stă pe fundul benzii și atinge sfertul de cerc acolo, la adâncimea 1,5): între contur și 0,402 rămâne racordul ei, cu centrul
 *   la σ = 3 − √27 = −2,196, deasupra țintei.
 * Plus invariantele: nicăieri sub țintă, nimic tăiat în afara celor patru părți, niciun bloc mai adânc pe material decât pasul
 * lui, nicio coborâre mai repede decât plonjarea (300), nicio rapidă în lemn.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PROFIL_GRBL_11H } from '../../src/ir/masini/grbl11h.ts';
import { estimeazaTimp } from '../../src/sim/timp.ts';
import { judeca, type GrilaOracol, type SculaOracol } from '../oracles/simulare.ts';
import { coborariRepeziO, materialSecventaO, pasiDinGcodeO, type FrezaO } from '../oracles/relief3d.ts';
import './limbi.ts';
import { CANELURA as A, fisierePlaca16, INCRUCISARI as B, PERNA as D, TESIRE as C } from '../placi/placa-16/genereaza.ts';

// Pe exportul proaspăt, ca la plăcile 11 și 18: o schimbare în generator sau în CAM cade pe cote, nu doar pe octeți.
const TEXTE = (await fisierePlaca16()).map((f) => f.text);
const R = 3;
const SCULE: SculaOracol[] = [{ tip: 'plata', diametru: 6 }, { tip: 'v', diametru: 6, unghi: 90 }, { tip: 'plata', diametru: 6 }, { tip: 'bila', diametru: 6 }];

type Sim = { readonly g: GrilaOracol; readonly nx: number; readonly z: Float64Array; readonly marja: number };
/** Lemnul după toate fișierele (minimul lor), pe o fereastră. */
function sim(x0: number, y0: number, latime: number, inaltime: number, celula: number): Sim {
  const g: GrilaOracol = { x0, y0, latime, inaltime, celula };
  let z: Float64Array | null = null, nx = 0, marja = 0;
  TEXTE.forEach((t, k) => {
    const o = judeca(t, g, SCULE[k]!);
    nx = o.nx; marja = Math.max(marja, o.marja);
    z = z === null ? Float64Array.from(o.z) : z.map((v, i) => Math.min(v, o.z[i]!));
  });
  return { g, nx, z: z as unknown as Float64Array, marja };
}
const xy = (s: Sim, k: number): [number, number] => [s.g.x0 + ((k % s.nx) + 0.5) * s.g.celula, s.g.y0 + (Math.floor(k / s.nx) + 0.5) * s.g.celula];
/** Adâncimea într-un punct (o celulă de 0,02 centrată în el). */
const adancime = (x: number, y: number): number => -sim(x - 0.01, y - 0.01, 0.02, 0.02, 0.02).z[0]!;

// --- Modelele pe hârtie ---

const LA = A.x1 - A.x0, G_A = A.adancime / A.lungimeRampa;
const dA = (s: number): number => (s < 0 || s > LA ? -Infinity : A.adancime * Math.min(1, s / A.lungimeRampa, (LA - s) / A.lungimeRampa));
/** Canelura: bila coborâtă pe cale, eșantionată la 0,005 mm. */
function hartieA(x: number, y: number): number {
  const u2 = (y - A.y) ** 2;
  let m = 0;
  for (let s = Math.max(0, x - A.x0 - R); s <= Math.min(LA, x - A.x0 + R); s += 0.005) {
    const r2 = R * R - u2 - (x - A.x0 - s) ** 2;
    if (r2 >= 0) m = Math.max(m, dA(s) - R + Math.sqrt(r2));
  }
  return m;
}
const latimeA = (s: number): number => 2 * Math.sqrt(R * R - ((R - G_A * s) / Math.sqrt(1 + G_A * G_A)) ** 2);
const CX = B.x + B.latura / 2, CY = B.y + B.latura / 2, L_B = Math.SQRT2 * B.latura;
/** Adâncimea pe b2 la distanța t de cruce, pe cale. */
/** V90 la D: jumătatea lățimii la față, w/2 = R_d = D·tan 45°; banda oprită, R = w/2 + joc + R_d. */
const W2 = B.adancime * Math.tan(Math.PI / 4), R_B = W2 + B.joc + W2;
const d2 = (t: number): number => B.adancime * Math.min(1, Math.max(0, (Math.abs(t) - R_B) / B.lungimeRampa));
/**
 * Încrucișările: V90 (adâncimea scade cu 1 pe mm), pe b1 la D, pe b2 cu d2, eșantionat la 0,005 mm; doar la cel mult D + 0,1 de
 * proiecția punctului pe fiecare cale (mai departe, conul nu mai ajunge la el).
 */
function hartieB(x: number, y: number): number {
  let m = 0;
  const caile = [[(x - CX + (y - CY)) * Math.SQRT1_2, 1, () => B.adancime], [(x - CX - (y - CY)) * Math.SQRT1_2, -1, d2]] as const;
  for (const [tp, sy, d] of caile) {
    for (let t = Math.max(-L_B / 2, tp - B.adancime - 0.1); t <= Math.min(L_B / 2, tp + B.adancime + 0.1); t += 0.005) {
      const q = t * Math.SQRT1_2;
      m = Math.max(m, d(t) - Math.hypot(x - (CX + q), y - (CY + sy * q)));
    }
  }
  return m;
}
const hartieC = (x: number, y: number): number => Math.max(0, Math.min(C.adancime, C.raza - Math.hypot(x - C.cx, y - C.cy)));
/** σ, distanța cu semn la dreptunghiul pernei (pozitivă înăuntru). */
function sigma(x: number, y: number): number {
  const x1 = D.x + D.latime, y1 = D.y + D.inaltime;
  const dx = Math.max(D.x - x, 0, x - x1), dy = Math.max(D.y - y, 0, y - y1);
  if (dx > 0 || dy > 0) return -Math.hypot(dx, dy);
  return Math.min(x - D.x, x1 - x, y - D.y, y1 - y);
}
const S = (d: number): number => D.raza - Math.sqrt(Math.max(0, D.raza * D.raza - d * d));
const hartieD = (o: number): number => (o >= D.raza ? 0 : o > 0 ? Math.min(D.h, S(D.raza - o)) : o >= -D.margine ? D.h : 0);
/** σ unde bila de pe fundul benzii atinge sfertul de cerc: la jumătatea înălțimii, 3 − 3·cos 30°. */
const SIGMA_ATINGE = D.raza - Math.sqrt(D.raza * D.raza - (D.raza / 2) ** 2);
const CENTRU_RACORD = D.raza - Math.sqrt(27);
const racord = (o: number): number => Math.sqrt(Math.max(0, R * R - (o - CENTRU_RACORD) ** 2));

test('pe hârtie: rampa canelurii (+0,0336 pe axă; 4,02 și 5,22 la față), banda încrucișării (R = 5) și racordul pernei', () => {
  assert.ok(Math.abs(R * (Math.sqrt(1 + G_A * G_A) - 1) - 0.0336) < 1e-4);
  assert.ok(Math.abs(latimeA(5) - 4.024) < 1e-3 && Math.abs(latimeA(10) - 5.215) < 1e-3);
  assert.ok(Math.abs(R_B - 5) < 1e-12);
  assert.ok(Math.abs(SIGMA_ATINGE - 0.402) < 1e-3 && Math.abs(CENTRU_RACORD + 2.196) < 1e-3 && Math.abs(racord(SIGMA_ATINGE) - 1.5) < 1e-3);
});

test('A, canelura: pe axă la 5 (0,78), la 10 (1,53) și la 20 de capăt (3), la mijloc 3, ca pe hârtie; lățimea la față 4,02, 5,22 și 6', () => {
  for (const [x, h] of [[A.x0 + 5, 0.7836], [A.x0 + 10, 1.5336], [A.x1 - 10, 1.5336], [A.x0 + 20, 3], [(A.x0 + A.x1) / 2, 3]] as const) {
    const a = adancime(x, A.y);
    assert.ok(Math.abs(a - h) < 0.002 && Math.abs(a - hartieA(x, A.y)) < 0.002, `la x = ${x}: ${a} (pe hârtie ${h})`);
  }
  // Lățimea la față: coloana x, celulele tăiate (sub 0,005).
  for (const [s, l] of [[5, latimeA(5)], [10, latimeA(10)], [45, 6]] as const) {
    const c = sim(A.x0 + s - 0.01, A.y - 4, 0.02, 8, 0.01);
    const n = c.z.filter((v) => v < -0.005).length;
    assert.ok(Math.abs((n * 0.01) / c.nx - l) < 0.06, `lățimea la s = ${s}: ${(n * 0.01) / c.nx} (pe hârtie ${l.toFixed(3)})`);
  }
});

test('A, canelura: toată fereastra, pe modelul de pe hârtie (bila pe d(s)), la 0,01; nimic dincolo de capete (19,77 și 110,23)', () => {
  const c = sim(A.x0 - 2, A.y - 4, LA + 4, 8, 0.1);
  const tol = Math.max(c.marja, 0.002) + 0.008;
  for (let k = 0; k < c.z.length; k++) {
    const [x, y] = xy(c, k);
    const h = hartieA(x, y);
    assert.ok(Math.abs(-c.z[k]! - h) <= tol, `la (${x.toFixed(2)}, ${y.toFixed(2)}): ${-c.z[k]!} (pe hârtie ${h})`);
  }
  assert.ok(adancime(A.x0 - 0.3, A.y) <= 0 && adancime(A.x1 + 0.3, A.y) <= 0);
});

test('B, încrucișările: b1 trece neîntreruptă (2), b2 se oprește la 5 de b1 (3 de lemn de la marginea lui b1) și coboară pe rampă până la 10', () => {
  const p2 = (t: number): [number, number] => [CX + t * Math.SQRT1_2, CY - t * Math.SQRT1_2];
  const p1 = (t: number): [number, number] => [CX + t * Math.SQRT1_2, CY + t * Math.SQRT1_2];
  for (const t of [-12.5, -7.5, 0, 7.5, 12.5]) assert.ok(Math.abs(adancime(...p1(t)) - 2) < 0.003, `b1 la t = ${t}: ${adancime(...p1(t))}`);
  // Pe b2: banda lui b1 (|t| ≤ 2, adâncimea 2 − |t|), lemnul (2 < |t| < 5), rampa (până la 10), apoi 2.
  for (const t of [-12.5, -9, -7.5, -6, -4.9, -3.5, -2.5, 2.5, 3.5, 4.9, 6, 7.5, 9, 12.5]) {
    const h = Math.max(Math.max(0, 2 - Math.abs(t)), d2(t));
    const a = adancime(...p2(t));
    assert.ok(Math.abs(a - h) < 0.003, `b2 la t = ${t}: ${a} (pe hârtie ${h})`);
  }
});

test('B, încrucișările: toată fereastra, pe modelul de pe hârtie (V90 pe cele două căi), la 0,01', () => {
  const c = sim(B.x - 3, B.y - 3, B.latura + 6, B.latura + 6, 0.25);
  const tol = Math.max(c.marja, 0.002) + 0.008;
  for (let k = 0; k < c.z.length; k++) {
    const [x, y] = xy(c, k);
    const h = hartieB(x, y);
    assert.ok(Math.abs(-c.z[k]! - h) <= tol, `la (${x.toFixed(2)}, ${y.toFixed(2)}): ${-c.z[k]!} (pe hârtie ${h})`);
  }
});

test('C, teșirea: Ø50 la față, peretele la 45° (1,00 la r = 24, 1,50 la 23,5), fundul plat la 2,50 pe Ø45; toată fereastra pe hârtie', () => {
  for (const [r, h] of [[0, 2.5], [21, 2.5], [22.4, 2.5], [23.5, 1.5], [24, 1], [24.9, 0.1], [25.1, 0]] as const) {
    const a = adancime(C.cx + r, C.cy);
    assert.ok(Math.abs(a - h) < 0.003, `la r = ${r}: ${a} (pe hârtie ${h})`);
  }
  const c = sim(C.cx - C.raza - 2, C.cy - C.raza - 2, 2 * C.raza + 4, 2 * C.raza + 4, 0.25);
  const tol = Math.max(c.marja, 0.002) + 0.008;
  for (let k = 0; k < c.z.length; k++) {
    const [x, y] = xy(c, k);
    const h = hartieC(x, y);
    assert.ok(Math.abs(-c.z[k]! - h) <= tol, `la (${x.toFixed(2)}, ${y.toFixed(2)}): ${-c.z[k]!} (pe hârtie ${h})`);
  }
});

test('D, perna: banda la 3 (de la x 108 la 120), muchia pe sfertul de cerc de la σ = 0,402 (0,40 la 1,5; 1,34 la 0,5), fața insulei neatinsă', () => {
  for (const [x, h] of [[107.9, 0], [108.1, 3], [114, 3], [119.9, 3], [120.5, S(2.5)], [121.5, S(1.5)], [122.5, S(0.5)], [123.2, 0], [145, 0]] as const) {
    const a = adancime(x, 40);
    assert.ok(Math.abs(a - h) < 0.002, `la x = ${x}: ${a} (pe hârtie ${h})`);
  }
  // Racordul bilei, sub 0,402: deasupra țintei, pe cercul de rază 3 cu centrul la σ = −2,196.
  for (const o of [0.1, 0.2, 0.3]) {
    const a = adancime(D.x + o, 40);
    assert.ok(a < hartieD(o) && Math.abs(a - racord(o)) < 0.01, `racordul la σ = ${o}: ${a} (racordul ${racord(o)}, ținta ${hartieD(o)})`);
  }
});

test('D, perna: toată fereastra, niciodată sub țintă; pe ținta pe hârtie, la 0,01, peste tot afară de racordul bilei (0 < σ < 0,402)', () => {
  const c = sim(D.x - D.margine - 2, D.y - D.margine - 2, D.latime + 2 * D.margine + 4, D.inaltime + 2 * D.margine + 4, 0.25);
  const tol = Math.max(c.marja, 0.002) + 0.008;
  let sub = 0, unde = '';
  for (let k = 0; k < c.z.length; k++) {
    const [x, y] = xy(c, k);
    const o = sigma(x, y), h = hartieD(o), a = -c.z[k]!;
    if (a > h + tol) { sub++; unde ||= `(${x.toFixed(2)}, ${y.toFixed(2)}): ${a} > ${h}`; }
    // Lângă colțurile dreptunghiului, banda și muchia se întâlnesc în unghi: acolo doar „nu sub țintă”.
    const colt = Math.min(Math.abs(x - D.x), Math.abs(x - D.x - D.latime)) < 3.5 && Math.min(Math.abs(y - D.y), Math.abs(y - D.y - D.inaltime)) < 3.5;
    if ((o <= 0 || o >= SIGMA_ATINGE + 0.05) && Math.abs(o + D.margine) > 0.3 && !colt) {
      assert.ok(Math.abs(a - h) <= tol, `la (${x.toFixed(2)}, ${y.toFixed(2)}), σ = ${o.toFixed(3)}: ${a} (pe hârtie ${h})`);
    }
  }
  assert.equal(sub, 0, `sub țintă: ${unde}`);
});

test('nimic tăiat în afara celor patru părți, pe toată foaia (la 0,5)', () => {
  const c = sim(0, 0, 200, 150, 0.5);
  let n = 0, unde = '';
  for (let k = 0; k < c.z.length; k++) {
    const [x, y] = xy(c, k);
    const inA = Math.abs(y - A.y) < R + 0.6 && x > A.x0 - 1 && x < A.x1 + 1;
    const inB = x > B.x - 3 && x < B.x + B.latura + 3 && y > B.y - 3 && y < B.y + B.latura + 3;
    const inC = Math.hypot(x - C.cx, y - C.cy) < C.raza + 0.6;
    const inD = sigma(x, y) > -D.margine - 0.6;
    if (!inA && !inB && !inC && !inD && c.z[k]! < -1e-3) { n++; unde ||= `(${x}, ${y}): ${c.z[k]}`; }
  }
  assert.equal(n, 0, `tăiat în afară: ${unde}`);
});

test('pasul pe material: fiecare fișier, pe lemnul lăsat de cel dinainte, cel mult pasul lui (2,5; 2,5; 1,5; 1,5); nicio rapidă în lemn', () => {
  const F: FrezaO[] = [{ fel: 'plata', R }, { fel: 'v', R, alfa: Math.PI / 4 }, { fel: 'plata', R }, { fel: 'bila', R }];
  const m = materialSecventaO(TEXTE.map((t, k) => ({ pasi: pasiDinGcodeO(t), f: F[k]! })), { x0: 0, y0: 0, x1: 200, y1: 150 }, 0.25, 0, 0.05);
  // Pașii fișei, scriși de mână (nu din generator: o operație cu alt pas și-ar muta singură pragul).
  const pas = [2.5, 2.5, 1.5, 1.5];
  for (const [k, b] of m.blocuri.entries()) {
    assert.ok(b.taiere <= pas[k]! + 0.06, `fișierul ${k + 1}: ${b.taiere} în lemn, la ${b.unde?.x}, ${b.unde?.y}`);
    assert.equal(b.rapida, 0, `fișierul ${k + 1}: o rapidă în lemn`);
  }
});

test('coborârea: nicio mutare nu coboară mai repede decât avansul de plonjare (300)', () => {
  for (const t of TEXTE) assert.deepEqual(coborariRepeziO(pasiDinGcodeO(t), 300, 0.01, 0.001).slice(0, 3), []);
});

test('timpul fiecărui fișier, estimat pe GRBL 1.1h din fabrică: îl compară cronometrul (±10 %)', () => {
  const s = TEXTE.map((t) => { const e = estimeazaTimp(t, PROFIL_GRBL_11H); assert.ok(e.ok); return e.ok ? e.total.secunde : 0; });
  assert.ok(s.every((x) => x > 10), `${s}`);
});
