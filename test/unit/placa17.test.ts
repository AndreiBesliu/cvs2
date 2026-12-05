/**
 * Placa etapei 17, partea texturii (placa 17; `docs/etape/placa-17.md`, felia 17.A↑e, ADR 0307): fiecare cotă a fișei, prezisă
 * de oracolul independent al simulării (`test/oracles/simulare.ts`) pe exportul de acum, față de modelul pe hârtie, scris din ADR
 * (§1–§3, §8), nu din cod. Pe hârtie, cu bila R = 3 (Ø6):
 * - **A, textura regulată**: 6 rânduri, la y = 102,5 + 5j (j = 0…5: primul la jumătate de distanță, ⌈30 / 5⌉ rânduri); pe fiecare,
 *   10 scobituri de 10, de la x = 20 + 10k la 30 + 10k („Centrul pe desen”, fără fază); centrul bilei coboară pe parabola
 *   z = −4u(1 − u), tăiată pe N = 2·⌈√(1 / 0,005) / 2⌉ = 16 bucăți drepte (vârfurile pe parabolă). Bila taie în (x, y) cel mai
 *   adânc max pe drum de d(s) − R + √(R² − (y − y_r)² − (x − x(s))²). Șanțul unui rând e lat de 2·√(2R·1 − 1) = 4,472 la față,
 *   deci între rânduri rămâne o creastă neatinsă de 0,528;
 *   Valorile fișei: 0,80 la un sfert de scobitură, 0,19 pe creasta dintre două scobituri, șanțul de 2,03 pe creastă, rândul
 *   de la x = 19,44 la 120,56 la față;
 * - **B, textura rolului** și **C, textura în V**: nimic sub −1 (adâncimea operației), nimic tăiat în afara desenului
 *   („Înăuntru”), cel puțin o scobitură plină; rândurile fișei (B: 9 la 3,95; C: 16 la 45°, la 3).
 * - **D, ghilotina** (ADR 0308, felia 17.B↑c): fiecare dreptunghi tăiat exact pe margini, prin toată foaia (inelul de la 0,3 la 2,7
 *   în afară), nimic înăuntrul lui; opt linii (pe hârtie: ajustarea lui d4 la y = 92, două la x = 163, una la y = 113, conturul).
 * Plus invariantele: nimic tăiat în afara celor patru părți, niciun bloc mai adânc pe material decât pasul lui (1,5; 6 la D), nicio coborâre
 * mai repede decât plonjarea (300), nicio rapidă în lemn; scobiturile din etichete (60, 46, 60).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PROFIL_GRBL_11H } from '../../src/ir/masini/grbl11h.ts';
import { estimeazaTimp } from '../../src/sim/timp.ts';
import { judeca, type GrilaOracol, type SculaOracol } from '../oracles/simulare.ts';
import { coborariRepeziO, materialSecventaO, pasiDinGcodeO, type FrezaO } from '../oracles/relief3d.ts';
import './limbi.ts';
import { fisierePlaca17, FOAIA, GHILOTINA as D, IN_V as C, REGULATA as A, ROL as B } from '../placi/placa-17/genereaza.ts';

// Pe exportul proaspăt, ca la plăcile 11, 16 și 18: o schimbare în generator sau în CAM cade pe cote, nu doar pe octeți.
const TEXTE = (await fisierePlaca17()).map((f) => f.text);
const R = 3;
const SCULE: SculaOracol[] = [{ tip: 'bila', diametru: 6 }, { tip: 'v', diametru: 6, unghi: 90 }, { tip: 'plata', diametru: 6 }];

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

// --- A pe hârtie ---

const N = 2 * Math.ceil(Math.sqrt(A.adancime / 0.005) / 2);
const RANDURI = Array.from({ length: Math.ceil(A.inaltime / A.pasLateral) }, (_, j) => A.y + A.pasLateral / 2 + j * A.pasLateral);
/** Adâncimea drumului la distanța s de începutul rândului (0…100): parabola pe N bucăți drepte, pe fiecare scobitură. */
function drum(s: number): number {
  if (s < 0 || s > A.latime) return -Infinity;
  const u = (s % A.lungime) / A.lungime, j = Math.min(N - 1, Math.floor(u * N));
  const p = (v: number): number => 4 * A.adancime * v * (1 - v);
  const u0 = j / N, u1 = (j + 1) / N;
  return p(u0) + ((p(u1) - p(u0)) * (u - u0)) / (u1 - u0);
}
/** Textura regulată: bila coborâtă pe drumul celui mai apropiat rând, eșantionat la 0,005 mm. */
function hartieA(x: number, y: number): number {
  let m = 0;
  for (const yr of RANDURI) {
    const v2 = (y - yr) ** 2;
    if (v2 >= R * R) continue;
    for (let s = Math.max(0, x - A.x - R); s <= Math.min(A.latime, x - A.x + R); s += 0.005) {
      const r2 = R * R - v2 - (x - A.x - s) ** 2;
      if (r2 >= 0) m = Math.max(m, drum(s) - R + Math.sqrt(r2));
    }
  }
  return m;
}
const LATIME_SANT = 2 * Math.sqrt(2 * R * A.adancime - A.adancime ** 2);

test('etichetele: 60 de scobituri pe A (6 rânduri × 10), 46 pe B, 60 pe C, toate până la 1 mm; trei fișiere (T2, T3 și T1, al ghilotinei); arcul pe 16 bucăți (A), V-ul pe două (C)', () => {
  assert.equal(TEXTE.length, 3);
  // D: opt linii, toate despărțiri pe linie, prin foaie, într-un singur fișier (T1).
  assert.deepEqual([...TEXTE[2]!.matchAll(/\((e\d+\/l\d+): cale, pe-linie, 18 mm\)/g)].map((m) => m[1]), Array.from({ length: 8 }, (_, k) => `e8/l${k + 1}`));
  assert.match(TEXTE[0]!, /\(ia\/a1: textura, 60 scobituri, pana la 1 mm\)/);
  assert.match(TEXTE[0]!, /\(ib\/b1: textura, 46 scobituri, pana la 1 mm\)/);
  assert.match(TEXTE[1]!, /\(ic\/c1: textura, 60 scobituri, pana la 1 mm\)/);
  assert.equal(N, 16);
  assert.deepEqual(RANDURI, [102.5, 107.5, 112.5, 117.5, 122.5, 127.5]);
  // Mișcările de tăiere ale fiecărei scobituri: coborârea la față, apoi arcul pe N = 16 bucăți (A) sau V-ul pe două (C).
  const g1 = (text: string, eticheta: string): number => {
    let in_ = false, n = 0;
    for (const l of text.split('\n')) {
      if (l.startsWith('(')) { if (l.startsWith(`(${eticheta}:`)) in_ = true; else if (in_ && /^\(\w+\/\w+:/.test(l)) in_ = false; continue; }
      if (in_ && l.startsWith('G1')) n++;
    }
    return n;
  };
  assert.equal(g1(TEXTE[0]!, 'ia/a1'), 60 * (1 + 16));
  assert.equal(g1(TEXTE[1]!, 'ic/c1'), 60 * (1 + 2));
});

/** Profilul unui rând (y = yr), de la x = 18 la 122, la 0,02 (o singură simulare). */
function profil(yr: number): (x: number) => number {
  const p = sim(A.x - 2, yr - 0.01, A.latime + 4, 0.02, 0.02);
  return (x) => -p.z[Math.round((x - p.g.x0) / 0.02 - 0.5)]!;
}
/** O bandă verticală (x = xv), de la y = 98 la 132, la 0,02 (o singură simulare). */
function banda(xv: number): (y: number) => number {
  const p = sim(xv - 0.01, A.y - 2, 0.02, A.inaltime + 4, 0.02);
  return (y) => -p.z[Math.round((y - p.g.y0) / 0.02 - 0.5) * p.nx]!;
}

test('A: pe fiecare rând, 10 scobituri de 10 (perioada 10 pe 100), adânci de 1,00 la mijloc; creasta dintre scobituri pe hârtie', () => {
  for (const yr of RANDURI) {
    const pr = profil(yr);
    for (let k = 0; k < 10; k++) {
      const mijloc = A.x + 10 * k + 5;
      const a = pr(mijloc);
      assert.ok(Math.abs(a - 1) < 0.003, `rândul ${yr}, scobitura ${k + 1}: ${a} la mijloc`);
      // Cel mai adânc punct al scobiturii e la mijlocul ei (±0,2): perioada 10.
      let cel = 0, x0 = 0;
      for (let x = mijloc - 4; x <= mijloc + 4; x += 0.02) { const b = pr(x); if (b > cel) { cel = b; x0 = x; } }
      assert.ok(Math.abs(x0 - mijloc) <= 0.2, `rândul ${yr}, scobitura ${k + 1}: cel mai adânc la x = ${x0}`);
    }
    for (let k = 1; k < 10; k++) {
      const x = A.x + 10 * k, a = pr(x), h = hartieA(x, yr);
      assert.ok(Math.abs(a - h) < 0.006 && a < 0.3, `creasta dintre scobiturile ${k} și ${k + 1}, rândul ${yr}: ${a} (pe hârtie ${h})`);
    }
  }
});

test(`A: șanțul fiecărui rând e lat de ${LATIME_SANT.toFixed(3)} la mijlocul scobiturii; între rânduri rămâne lemn neatins`, () => {
  const benzi = new Map([25, 52, 75, 115].map((x) => [x, banda(x)] as const));
  for (const x of [25, 75]) {
    const b = benzi.get(x)!;
    for (const yr of RANDURI) {
      // Marginea șanțului: la ±(lățimea / 2 − 0,02) e tăiat, la ±(lățimea / 2 + 0,02), nu.
      for (const sem of [-1, 1]) {
        assert.ok(b(yr + sem * (LATIME_SANT / 2 - 0.02)) > 0, `rândul ${yr}, x ${x}: înăuntrul șanțului`);
        assert.ok(b(yr + sem * (LATIME_SANT / 2 + 0.02)) < 1e-3, `rândul ${yr}, x ${x}: în afara șanțului`);
      }
    }
  }
  for (const [x, b] of benzi) {
    for (let j = 1; j < RANDURI.length; j++) assert.ok(b((RANDURI[j - 1]! + RANDURI[j]!) / 2) < 1e-3, `între rândurile ${j} și ${j + 1}, la x = ${x}`);
  }
});

test('A: toată fereastra, pe modelul de pe hârtie (bila pe drumul fiecărui rând), la 0,01', () => {
  const c = sim(A.x - 4, A.y - 4, A.latime + 8, A.inaltime + 8, 0.25);
  const tol = Math.max(c.marja, 0.002) + 0.008;
  for (let k = 0; k < c.z.length; k++) {
    const [x, y] = xy(c, k);
    const h = hartieA(x, y);
    assert.ok(Math.abs(-c.z[k]! - h) <= tol, `la (${x.toFixed(2)}, ${y.toFixed(2)}): ${-c.z[k]!} (pe hârtie ${h})`);
  }
});

test('valorile fișei pentru A, pe oracol: 0,80 la un sfert, 0,19 pe creastă, șanțul de 2,03 pe creastă, rândul de la 19,44 la 120,56', () => {
  const pr = profil(RANDURI[0]!), b = banda(30);
  // Valorile din fișă, rotunjite la 0,01 (pe hârtie: 0,796, 0,186).
  assert.ok(Math.abs(pr(27.5) - 0.80) < 0.01, `un sfert: ${pr(27.5)}`);
  assert.ok(Math.abs(pr(30) - 0.19) < 0.01, `creasta: ${pr(30)}`);
  // Capetele rândului la față: tăiat la 0,06 înăuntru, netăiat la 0,06 în afară.
  for (const [x, sem] of [[19.44, 1], [120.56, -1]] as const) {
    assert.ok(pr(x + sem * 0.06) > 1e-3, `capătul ${x}: tăiat înăuntru`);
    assert.ok(pr(x - sem * 0.06) < 1e-3, `capătul ${x}: netăiat în afară`);
  }
  // Șanțul pe creastă: lat de 2,03 (±0,06).
  const y0 = RANDURI[0]!;
  assert.ok(b(y0 + 1.015 - 0.03) > 0 && b(y0 - 1.015 + 0.03) > 0, 'înăuntrul șanțului, pe creastă');
  assert.ok(b(y0 + 1.015 + 0.03) < 1e-3 && b(y0 - 1.015 - 0.03) < 1e-3, 'în afara șanțului, pe creastă');
});

/** Punctele mișcărilor de tăiere (G1 cu Z sub față) ale unei operații, din eticheta ei până la următoarea etichetă. */
function puncteTaiere(text: string, eticheta: string): [number, number][] {
  const linii = text.split('\n'), out: [number, number][] = [];
  let in_ = false, x = 0, y = 0;
  for (const l of linii) {
    if (l.startsWith('(')) { if (l.startsWith(`(${eticheta}:`)) in_ = true; else if (in_ && /^\(\w+\/\w+:/.test(l)) in_ = false; continue; }
    const mx = /X(-?[\d.]+)/.exec(l), my = /Y(-?[\d.]+)/.exec(l), mz = /Z(-?[\d.]+)/.exec(l);
    if (mx) x = Number(mx[1]);
    if (my) y = Number(my[1]);
    if (in_ && l.startsWith('G1') && mz && Number(mz[1]) < -0.01) out.push([x, y]);
  }
  return out;
}

test('rândurile fișei: B, 9 la 3,95 de la y = 24,21; C, 16 la 45°, la 3 unul de altul', () => {
  const ysB = [...new Set(puncteTaiere(TEXTE[0]!, 'ib/b1').map(([, y]) => y.toFixed(2)))].map(Number).sort((a, b) => a - b);
  assert.equal(ysB.length, 9, `B: ${ysB}`);
  assert.ok(Math.abs(ysB[0]! - 24.21) < 0.01 && Math.abs(ysB[8]! - 55.79) < 0.01, `B: ${ysB}`);
  for (let j = 1; j < 9; j++) assert.ok(Math.abs(ysB[j]! - ysB[j - 1]! - 3.95) < 0.01, `B: ${ysB}`);
  // C: pe un rând la 45°, x − y e același; rândurile, la 3 perpendicular pe ele, deci la 3·√2 în x − y.
  // Rândurile se strâng după x − y (punctele unui rând diferă doar prin rotunjirea la 0,001 a coordonatelor).
  const v = puncteTaiere(TEXTE[1]!, 'ic/c1').map(([x, y]) => x - y).sort((a, b) => a - b);
  const randuri: number[][] = [];
  for (const w of v) { const r = randuri.at(-1); if (r && w - r.at(-1)! < 1) r.push(w); else randuri.push([w]); }
  const d = randuri.map((r) => r.reduce((a, b) => a + b, 0) / r.length);
  assert.equal(d.length, 16, `C: ${d}`);
  for (let j = 1; j < d.length; j++) assert.ok(Math.abs((d[j]! - d[j - 1]!) / Math.SQRT2 - 3) < 0.01, `C: ${d}`);
});

test('B și C: nimic sub −1, nimic în afara desenului („Înăuntru”), cel puțin o scobitură plină', () => {
  const b = sim(B.x - 3, B.y - 3, B.latime + 6, B.inaltime + 6, 0.2);
  const c = sim(C.cx - C.raza - 3, C.cy - C.raza - 3, 2 * C.raza + 6, 2 * C.raza + 6, 0.2);
  for (const [nume, s, inauntru] of [
    ['B', b, (x: number, y: number) => x > B.x - 0.15 && x < B.x + B.latime + 0.15 && y > B.y - 0.15 && y < B.y + B.inaltime + 0.15],
    ['C', c, (x: number, y: number) => Math.hypot(x - C.cx, y - C.cy) < C.raza + 0.15],
  ] as const) {
    let celMai = 0, afara = 0, taiate = 0, unde = '';
    for (let k = 0; k < s.z.length; k++) {
      const [x, y] = xy(s, k);
      const z = s.z[k]!;
      celMai = Math.min(celMai, z);
      if (z < -1e-3) taiate++;
      if (!inauntru(x, y) && z < -s.marja - 1e-3) { afara++; unde ||= `(${x.toFixed(2)}, ${y.toFixed(2)}): ${z}`; }
    }
    assert.ok(celMai >= -1 - s.marja - 1e-3, `${nume}: ${celMai} sub −1`);
    // Pe grila de 0,2, cel mai adânc punct al unei scobituri poate cădea între celule: la V90 (panta 1), cu cel mult o jumătate de
    // celulă pe diagonală mai sus.
    assert.ok(celMai <= -1 + s.g.celula, `${nume}: nicio scobitură plină (${celMai})`);
    assert.equal(afara, 0, `${nume}: tăiat în afara desenului: ${unde}`);
    assert.ok(taiate > 5_000, `${nume}: textura taie (${taiate} celule)`);
  }
});

test('D, ghilotina: liniile, în ordinea de pe hârtie (de la treapta cea mai adâncă la contur), fiecare în trei treceri până la −18', () => {
  // Pe hârtie, din dreptunghiuri și R = 3: d4 (jos la 95, mai sus decât d3) se ajustează pe y = 92, între x = 163 (golul de 6
  // dintre d3 și d4) și marginea zonei (191 + 3); x = 163, jos și sus de y = 113 (golul de 6 dintre rânduri); y = 113 pe toată
  // zona; apoi conturul zonei, 132…194 × 82…144.
  const PE_HARTIE = [
    [163, 92, 194, 92], [163, 82, 163, 113], [163, 113, 163, 144], [132, 113, 194, 113],
    [132, 82, 194, 82], [194, 82, 194, 144], [194, 144, 132, 144], [132, 144, 132, 82],
  ];
  const linii: { start: [number, number]; capat: [number, number]; z: number[] }[] = [];
  let x = NaN, y = NaN;
  for (const l of TEXTE[2]!.split('\n')) {
    if (/^\(e8\/l\d+:/.test(l)) { linii.push({ start: [NaN, NaN], capat: [NaN, NaN], z: [] }); continue; }
    const c = linii.at(-1);
    const mx = /X(-?[\d.]+)/.exec(l), my = /Y(-?[\d.]+)/.exec(l), mz = /^G1 Z(-?[\d.]+)/.exec(l);
    if (mz && c) { c.z.push(Number(mz[1])); if (c.z.length === 1) c.start = [x, y]; }
    if (mx) x = Number(mx[1]);
    if (my) y = Number(my[1]);
    if (c && /^G1 /.test(l) && (mx || my)) c.capat = [x, y];
  }
  assert.deepEqual(linii.map((c) => [...c.start, ...c.capat]), PE_HARTIE);
  for (const c of linii) assert.deepEqual(c.z, [-6, -12, -18]);
});

test('D, ghilotina: fiecare dreptunghi tăiat exact pe margini, prin toată foaia; nimic înăuntrul lui', () => {
  const s = sim(128, 78, 70, 70, 0.25);
  let rau = '';
  for (let k = 0; k < s.z.length && !rau; k++) {
    const [x, y] = xy(s, k);
    const z = s.z[k]!;
    for (const d of D.dreptunghiuri) {
      const x0 = d.x, y0 = d.y, x1 = d.x + d.latime, y1 = d.y + d.inaltime;
      const inauntru = x > x0 + 0.3 && x < x1 - 0.3 && y > y0 + 0.3 && y < y1 - 0.3;
      const inel = x > x0 - 2.7 && x < x1 + 2.7 && y > y0 - 2.7 && y < y1 + 2.7 && !(x > x0 - 0.3 && x < x1 + 0.3 && y > y0 - 0.3 && y < y1 + 0.3);
      if (inauntru && z < -s.marja - 1e-3) rau = `${d.id}: tăiat înăuntru la (${x}, ${y}): ${z}`;
      if (inel && z > -FOAIA.grosime + s.marja + 1e-3) rau = `${d.id}: netăiat lângă margine la (${x}, ${y}): ${z}`;
    }
  }
  assert.equal(rau, '');
});

test('nimic tăiat în afara celor patru părți, pe toată foaia (la 0,5)', () => {
  const c = sim(0, 0, 200, 150, 0.5);
  const raza = Math.sqrt(2 * R * A.adancime - A.adancime ** 2);
  let n = 0, unde = '';
  for (let k = 0; k < c.z.length; k++) {
    const [x, y] = xy(c, k);
    const inA = x > A.x - 0.6 && x < A.x + A.latime + 0.6 && y > A.y + A.pasLateral / 2 - raza - 0.6 && y < A.y + A.inaltime - A.pasLateral / 2 + raza + 0.6;
    const inB = x > B.x - 0.6 && x < B.x + B.latime + 0.6 && y > B.y - 0.6 && y < B.y + B.inaltime + 0.6;
    const inC = Math.hypot(x - C.cx, y - C.cy) < C.raza + 0.6;
    // D: zona liniilor (cutia dreptunghiurilor lărgită cu R, drumul), plus raza frezei.
    const inD = x > 135 - 2 * R - 0.6 && x < 191 + 2 * R + 0.6 && y > 85 - 2 * R - 0.6 && y < 141 + 2 * R + 0.6;
    if (!inA && !inB && !inC && !inD && c.z[k]! < -1e-3) { n++; unde ||= `(${x}, ${y}): ${c.z[k]}`; }
  }
  assert.equal(n, 0, `tăiat în afară: ${unde}`);
});

test('pasul pe material: fiecare fișier, pe lemnul lăsat de cel dinainte, cel mult pasul (1,5; 6 la ghilotină); nicio rapidă în lemn', () => {
  const F: FrezaO[] = [{ fel: 'bila', R }, { fel: 'v', R, alfa: Math.PI / 4 }, { fel: 'plata', R }];
  const PAS = [1.5, 1.5, 6];
  const m = materialSecventaO(TEXTE.map((t, k) => ({ pasi: pasiDinGcodeO(t), f: F[k]! })), { x0: 0, y0: 0, x1: 200, y1: 150 }, 0.25, 0, 0.05);
  // Pasul fișei, scris de mână (nu din generator).
  for (const [k, b] of m.blocuri.entries()) {
    assert.ok(b.taiere <= PAS[k]! + 0.06, `fișierul ${k + 1}: ${b.taiere} în lemn, la ${b.unde?.x}, ${b.unde?.y}`);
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
