/**
 * Netezirea și offsetul pe un strat al reliefului (ADR 0325 §4, felia 19.1↑g), pe hârtie:
 * - netezirea gaussiană (raza r în mm = 3σ, nucleul tăiat la r, de N ori, pe i apoi pe j, cu oglinda la marginea grilei și a
 *   golului): volumul (Σ z) se păstrează în ambele feluri ale golului; o valoare constantă rămâne constantă; un vârf izolat devine
 *   produsul ponderilor gaussiene ale oracolului (exp din Math); un paraboloid cu pantă coboară, în interior, exact cu
 *   2 · a · N · m₂, unde m₂ e momentul al doilea al nucleului; „golul se umple” umple exact celulele la cel mult N · R celule (pe
 *   rând și pe coloană) de cele pline, „golul rămâne gol” nu umple niciuna;
 * - offsetul cu sfera de rază r: un platou urcă sau coboară exact cu r; o celulă singură devine o calotă de rază r; emisfera de
 *   rază R devine, îngroșată, emisfera R + r, iar subțiată, emisfera R − r (niciodată de partea greșită a sferei exacte, și cel
 *   mult cu eroarea de eșantionare, din curbura sferelor, de cealaltă); subțierea e duala îngroșării, bit cu bit; conturul crește
 *   sau scade exact ca regula spusă, verificat pe forță brută pe o grilă cu goluri.
 * Apoi, în worker (harta din Node = funcția pură pe harta decodată) și tăiat: o cupolă îngroșată și netezită, finisată, judecată de
 * oracolul 3D.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reliefInBazin } from '../../src/jobs/bazinRelief.ts';
import type { RaspunsRelief } from '../../src/jobs/calculRelief.ts';
import { hartaDinText } from '../../src/relief/harta.ts';
import { motivOperatie, operatiePeStrat, type OperatieStrat } from '../../src/relief/operatii.ts';
import { daleDinHarta, grilaDinDale, stratDinGrila } from '../../src/relief/strat.ts';
import { incarca } from '../../src/model/incarcare.ts';
import { elementeFoaie } from '../../src/model/lume.ts';
import { VERSIUNE_SCHEMA, type Document } from '../../src/model/document.ts';
import { programDinDocument, REGIM_IMPLICIT } from '../../src/cam/job.ts';
import { IndexO, judecaTraseul } from '../oracles/relief3d.ts';
import { concat, pasi, rama, triunghiuriLume } from './ajutor-relief-finisare.ts';

type G = { readonly nx: number; readonly ny: number; readonly celula: number };
const net = (raza: number, ori: number, umple: boolean): OperatieStrat => ({ fel: 'netezire', raza, ori, umple });
const off = (r: number): OperatieStrat => ({ fel: 'offset', r });
const plin = (x: number): boolean => x === x;

/** Ponderile oracolului: gaussiana cu σ = r / 3 (în mm), tăiată la R = ⌊r / c⌋ celule, împărțită la sumă (exp din Math). */
function ponderiO(raza: number, c: number): number[] {
  const R = Math.floor(raza / c + 1e-9), s = raza / 3, w: number[] = [];
  for (let k = -R; k <= R; k++) w.push(Math.exp(-((k * c) ** 2) / (2 * s * s)));
  const t = w.reduce((a, b) => a + b, 0);
  return w.map((x) => x / t);
}
const suma = (v: ArrayLike<number>): number => { let s = 0; for (let k = 0; k < v.length; k++) { const x = v[k]!; if (x === x) s += x; } return s; };

test('netezirea: volumul păstrat în ambele feluri ale golului (pe marginea grilei și cu goluri); constanta rămâne constantă', () => {
  const g: G = { nx: 37, ny: 29, celula: 0.5 }, n = g.nx * g.ny;
  // O cupolă care atinge marginea grilei, cu goluri înăuntru și în afară.
  const v = new Float32Array(n);
  for (let j = 0; j < g.ny; j++) {
    for (let i = 0; i < g.nx; i++) {
      const x = (i + 0.5) * g.celula - 6, y = (j + 0.5) * g.celula - 7, d2 = x * x + y * y;
      v[j * g.nx + i] = d2 > 81 || (i * 7 + j * 3) % 31 === 0 ? NaN : 2 + Math.sqrt(81 - d2);
    }
  }
  for (const umple of [true, false]) {
    for (const [raza, ori] of [[1, 1], [2.25, 3], [6, 2]] as const) {
      const w = operatiePeStrat(v, g, net(raza, ori, umple));
      assert.ok(Math.abs(suma(w) - suma(v)) <= 1e-6 * suma(v), `umple ${umple}, r ${raza} × ${ori}: Σ ${suma(w)} față de ${suma(v)}`);
      if (!umple) for (let k = 0; k < n; k++) assert.equal(plin(w[k]!), plin(v[k]!), `golul rămâne gol: celula ${k}`);
    }
  }
  // Constanta: pe toată grila, și pe o regiune cu goluri cu „golul rămâne gol”.
  const c = new Float32Array(n).fill(3.25), cg = Float32Array.from(v, (x) => (plin(x) ? 3.25 : NaN));
  for (const w of [operatiePeStrat(c, g, net(2, 2, true)), operatiePeStrat(c, g, net(2, 2, false)), operatiePeStrat(cg, g, net(1.5, 3, false))]) {
    for (let k = 0; k < n; k++) if (plin(w[k]!)) assert.ok(Math.abs(w[k]! - 3.25) < 1e-6, `constanta: celula ${k} are ${w[k]}`);
  }
});

test('netezirea: un vârf izolat devine produsul ponderilor gaussiene; „golul se umple” umple exact pătratul de N · R celule', () => {
  const g: G = { nx: 41, ny: 33, celula: 0.25 }, n = g.nx * g.ny, i0 = 19, j0 = 15, raza = 1.5, R = 6;
  const w = ponderiO(raza, g.celula);
  assert.equal(w.length, 2 * R + 1);
  for (const umple of [true, false]) {
    // Pe toată grila (zero în rest) și, cu „golul se umple”, singur pe grila goală.
    for (const singur of umple ? [false, true] : [false]) {
      const v = new Float32Array(n).fill(singur ? NaN : 0);
      v[j0 * g.nx + i0] = 5;
      const o = operatiePeStrat(v, g, net(raza, 1, umple));
      for (let j = 0; j < g.ny; j++) {
        for (let i = 0; i < g.nx; i++) {
          const a = i - i0, b = j - j0, z = o[j * g.nx + i]!, inauntru = Math.abs(a) <= R && Math.abs(b) <= R;
          if (singur && !inauntru) { assert.ok(!plin(z), `(${i}, ${j}) trebuia gol, are ${z}`); continue; }
          const e = inauntru ? 5 * w[a + R]! * w[b + R]! : 0;
          assert.ok(Math.abs(z - e) <= 1e-7 + 1e-6 * e, `vârful, umple ${umple}, singur ${singur}: (${i}, ${j}) are ${z}, pe hârtie ${e}`);
        }
      }
    }
  }
  // De trei ori: umplutul ajunge la 3 · R celule pe rând și pe coloană, nu mai departe; și de la prima și ultima celulă a liniei.
  const v = new Float32Array(n).fill(NaN), seminte = [[i0, j0], [i0 + 2, j0 + 1], [0, 2], [g.nx - 1, g.ny - 1]] as const;
  for (const [x, y] of seminte) v[y * g.nx + x] = 1 + x * 0.1;
  const o = operatiePeStrat(v, g, net(0.5, 3, true)), r3 = 3 * 2;
  for (let j = 0; j < g.ny; j++) {
    for (let i = 0; i < g.nx; i++) {
      const aproape = seminte.some(([x, y]) => Math.abs(i - x) <= r3 && Math.abs(j - y) <= r3);
      assert.equal(plin(o[j * g.nx + i]!), aproape, `umplutul de trei ori: (${i}, ${j})`);
    }
  }
});

test('netezirea: un paraboloid cu pantă coboară în interior exact cu 2 · a · N · m₂ (momentul al doilea al nucleului)', () => {
  const g: G = { nx: 72, ny: 64, celula: 0.4 }, n = g.nx * g.ny, a = 0.03, b = 0.11, h = 9;
  const z = (i: number, j: number): number => {
    const x = (i + 0.5) * g.celula - 13, y = (j + 0.5) * g.celula - 12;
    return h + b * x - 0.07 * y - a * (x * x + y * y);
  };
  const v = new Float32Array(n);
  for (let j = 0; j < g.ny; j++) for (let i = 0; i < g.nx; i++) v[j * g.nx + i] = z(i, j);
  for (const [raza, ori] of [[1.2, 1], [2, 2], [0.8, 4]] as const) {
    const w = ponderiO(raza, g.celula), R = (w.length - 1) / 2;
    let m2 = 0;
    for (let k = -R; k <= R; k++) m2 += w[k + R]! * (k * g.celula) ** 2;
    const o = operatiePeStrat(v, g, net(raza, ori, true)), margine = ori * R;
    let vazute = 0;
    for (let j = margine; j < g.ny - margine; j++) {
      for (let i = margine; i < g.nx - margine; i++) {
        const e = Math.fround(z(i, j)) - 2 * a * ori * m2, x = o[j * g.nx + i]!;
        assert.ok(Math.abs(x - e) < 2e-5, `r ${raza} × ${ori}: (${i}, ${j}) are ${x}, pe hârtie ${e}`);
        vazute++;
      }
    }
    assert.ok(vazute > 1000 && m2 > 0.01, `${vazute} celule, m₂ ${m2}`);
  }
});

test('netezirea și offsetul: refuzurile, cu motivul (raza sub o celulă, de câte ori, distanța 0, prea mult calcul)', () => {
  const g: G = { nx: 100, ny: 80, celula: 0.5 };
  for (const [o, re] of [
    [net(0, 1, true), /raza/], [net(-1, 1, true), /raza/], [net(Number.NaN, 1, true), /raza/],
    [net(1, 0, true), /de 1 până la 20/], [net(1, 21, true), /de 1 până la 20/], [net(1, 1.5, true), /de 1 până la 20/],
    [off(0), /distanța/], [off(Number.NaN), /distanța/], [off(Number.POSITIVE_INFINITY), /distanța/],
  ] as const) assert.match(motivOperatie(o) ?? '', re, JSON.stringify(o));
  assert.match(motivOperatie(net(0.4, 1, true), g) ?? '', /mai mică decât o celulă/);
  assert.equal(motivOperatie(net(0.5, 1, true), g), null);
  assert.equal(motivOperatie(off(0.2), g), null, 'un offset sub o celulă e o urcare a fiecărei celule');
  const mare: G = { nx: 4000, ny: 4000, celula: 0.1 };
  const m1 = motivOperatie(net(30, 2, true), mare) ?? '', m2 = motivOperatie(off(30), mare) ?? '';
  assert.match(m1, /prea mult calcul.*cel mult [\d,]+ mm/, m1);
  assert.match(m2, /prea mult calcul.*cel mult [\d,]+ mm/, m2);
  // Raza spusă trece de judecată, iar una cu o celulă mai mare, nu.
  for (const [m, fa] of [[m1, (x: number) => net(x, 2, true)], [m2, (x: number) => off(x)]] as const) {
    const x = Number(/cel mult ([\d,]+) mm/.exec(m)![1]!.replace(',', '.'));
    assert.equal(motivOperatie(fa(x), mare), null, `${x} mm trece`);
    assert.notEqual(motivOperatie(fa(x + mare.celula), mare), null, `${x + mare.celula} mm nu trece`);
  }
  assert.match(motivOperatie(net(0.1, 20, true), mare) ?? '', /chiar cu raza de o celulă: mai puține treceri/);
});

test('offsetul: platoul urcă și coboară exact cu r; o celulă singură devine o calotă de rază r; subțierea e duala îngroșării', () => {
  const g: G = { nx: 30, ny: 24, celula: 0.5 }, n = g.nx * g.ny;
  const p = new Float32Array(n).fill(4.5);
  for (const r of [0.2, 1, 2.75]) {
    for (const [s, e] of [[r, 4.5 + r], [-r, 4.5 - r]] as const) {
      const o = operatiePeStrat(p, g, off(s));
      for (let k = 0; k < n; k++) assert.equal(o[k], Math.fround(e), `platoul, r ${s}: celula ${k}`);
    }
  }
  const v = new Float32Array(n).fill(NaN), i0 = 12, j0 = 10, r = 2.2;
  v[j0 * g.nx + i0] = 1.5;
  const o = operatiePeStrat(v, g, off(r));
  for (let j = 0; j < g.ny; j++) {
    for (let i = 0; i < g.nx; i++) {
      const d2 = ((i - i0) ** 2 + (j - j0) ** 2) * g.celula * g.celula, z = o[j * g.nx + i]!;
      if (d2 > r * r) assert.ok(!plin(z), `(${i}, ${j}) trebuia gol`);
      else assert.equal(z, Math.fround(1.5 + Math.sqrt(r * r - d2)), `calota: (${i}, ${j})`);
    }
  }
  assert.ok(operatiePeStrat(v, g, off(-r)).every((x) => !plin(x)), 'o celulă singură, subțiată, dispare');
  // Dualitatea pe o grilă plină: subțierea lui f e minus îngroșarea lui −f, bit cu bit.
  const f = new Float32Array(n);
  for (let k = 0; k < n; k++) f[k] = Math.sin(k * 0.37) * 3 + (k % 7) * 0.2;
  const sub = operatiePeStrat(f, g, off(-1.7)), gros = operatiePeStrat(Float32Array.from(f, (x) => -x), g, off(1.7));
  for (let k = 0; k < n; k++) assert.equal(sub[k], -gros[k]!, `dualitatea: celula ${k}`);
});

test('offsetul pe forță brută, pe o grilă cu goluri: valorile și conturul (crește cu r la îngroșare, scade cu r la subțiere)', () => {
  const g: G = { nx: 26, ny: 21, celula: 0.3 }, n = g.nx * g.ny;
  const v = new Float32Array(n);
  let s = 12345;
  const rnd = (): number => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
  for (let k = 0; k < n; k++) v[k] = rnd() < 0.3 ? NaN : Math.fround(rnd() * 4 - 1);
  for (const r of [0.65, 1.1, -0.65, -1.1]) {
    const o = operatiePeStrat(v, g, off(r));
    for (let p = 0; p < n; p++) {
      const ip = p % g.nx, jp = (p - ip) / g.nx;
      let best = r > 0 ? -Infinity : Infinity, gol = false, vreunul = false;
      for (let q = 0; q < n; q++) {
        const iq = q % g.nx, jq = (q - iq) / g.nx, d2 = ((ip - iq) ** 2 + (jp - jq) ** 2) * g.celula * g.celula;
        if (d2 > r * r) continue;
        const z = v[q]!;
        if (!plin(z)) { gol = true; continue; }
        vreunul = true;
        const t = Math.sqrt(r * r - d2);
        best = r > 0 ? Math.max(best, z + t) : Math.min(best, z - t);
      }
      const e = r > 0 ? (vreunul ? Math.fround(best) : NaN) : gol || !vreunul ? NaN : Math.fround(best);
      if (!plin(e)) assert.ok(!plin(o[p]!), `r ${r}: (${ip}, ${jp}) trebuia gol, are ${o[p]}`);
      else assert.equal(o[p], e, `r ${r}: (${ip}, ${jp})`);
    }
  }
});

/** Emisfera de rază R din centrul grilei (golul în afară) și distanța fiecărei celule la centru. */
function emisfera(g: G, R: number): { readonly v: Float32Array; readonly rho: Float64Array } {
  const n = g.nx * g.ny, v = new Float32Array(n), rho = new Float64Array(n), cx = (g.nx * g.celula) / 2, cy = (g.ny * g.celula) / 2;
  for (let j = 0; j < g.ny; j++) {
    for (let i = 0; i < g.nx; i++) {
      const x = (i + 0.5) * g.celula - cx, y = (j + 0.5) * g.celula - cy, d = Math.hypot(x, y), k = j * g.nx + i;
      rho[k] = d;
      v[k] = d <= R ? Math.sqrt(R * R - d * d) : NaN;
    }
  }
  return { v, rho };
}

test('offsetul emisferei de rază R: îngroșată, emisfera R + r; subțiată, emisfera R − r (de partea bună a sferei, cu eroarea din curbură)', () => {
  const g: G = { nx: 160, ny: 160, celula: 0.2 }, R = 12, r = 3, { v, rho } = emisfera(g, R), n = g.nx * g.ny;
  // Eroarea de eșantionare: f = z ± b e netedă lângă punctul de atingere q*, iar centrul cel mai apropiat e la cel mult c / √2,
  // deci abaterea e cel mult ½ · κ · c² / 2, cu κ = R² / z³ + r² / b³ (curburile radiale), luate puțin spre margine.
  const tol = (zq: number, b: number): number => 0.5 * ((R * R) / zq ** 3 + (r * r) / b ** 3) * (g.celula ** 2 / 2) + 1e-5;
  const gros = operatiePeStrat(v, g, off(r));
  let vazute = 0;
  for (let k = 0; k < n; k++) {
    const p = rho[k]!, z = gros[k]!;
    if (!plin(z)) { assert.ok(p > R + r - g.celula, `îngroșată: celula ${k} (la ${p}) trebuia plină`); continue; }
    const e = Math.sqrt(Math.max(0, (R + r) ** 2 - p * p));
    assert.ok(z <= e + 1e-5, `îngroșată: celula ${k} (la ${p}) are ${z}, peste sfera R + r (${e})`);
    if (p <= 13.5) {
      const q = (p * R) / (R + r) + g.celula, zq = Math.sqrt(R * R - q * q), b = Math.sqrt(r * r - ((p * r) / (R + r)) ** 2);
      assert.ok(z >= e - tol(zq, b), `îngroșată: celula ${k} (la ${p}) are ${z}, sub sfera R + r (${e}) cu mai mult de ${tol(zq, b)}`);
      vazute++;
    }
  }
  const sub = operatiePeStrat(v, g, off(-r));
  for (let k = 0; k < n; k++) {
    const p = rho[k]!, z = sub[k]!;
    if (p <= R - r) assert.ok(plin(z), `subțiată: celula ${k} (la ${p}) trebuia plină`);
    if (p > R - r + g.celula) assert.ok(!plin(z), `subțiată: celula ${k} (la ${p}) trebuia goală, are ${z}`);
    if (!plin(z) || p > R - r) continue;
    const e = Math.sqrt((R - r) ** 2 - p * p);
    assert.ok(z >= e - 1e-5, `subțiată: celula ${k} (la ${p}) are ${z}, sub sfera R − r (${e})`);
    if (p <= 8) {
      const q = (p * R) / (R - r) + g.celula, zq = Math.sqrt(R * R - q * q), b = Math.sqrt(r * r - ((p * r) / (R - r)) ** 2);
      assert.ok(z <= e + tol(zq, b), `subțiată: celula ${k} (la ${p}) are ${z}, peste sfera R − r (${e}) cu mai mult de ${tol(zq, b)}`);
      vazute++;
    }
  }
  assert.ok(vazute > 10000, `${vazute} celule judecate`);
});

function valori(r: RaspunsRelief, nx: number, ny: number): { readonly v: Float32Array; readonly harta: string; readonly octeti: Record<string, Uint8Array<ArrayBuffer>>; readonly amprenta: string } {
  if (!r.ok || r.tip !== 'din-imagine') assert.fail(JSON.stringify(r));
  const h = hartaDinText(r.harta);
  if (!h) assert.fail('harta');
  const d = daleDinHarta(h, (a) => r.octeti[a]);
  if (!d.ok) assert.fail('dale');
  return { v: grilaDinDale(nx, ny, d.dale), harta: r.harta, octeti: { ...r.octeti }, amprenta: r.amprenta };
}
async function strat(v: ArrayLike<number>, nx: number, ny: number): Promise<{ readonly harta: string; readonly octeti: Record<string, Uint8Array<ArrayBuffer>>; readonly amprenta: string }> {
  const s = await stratDinGrila(v, nx, ny);
  return { harta: s.text, octeti: Object.fromEntries(s.octeti), amprenta: s.amprenta };
}

test('în worker: harta după netezire și după offset e funcția pură pe harta decodată; refuzul, cu motivul', async () => {
  const g: G = { nx: 60, ny: 44, celula: 0.5 }, { v: e } = emisfera(g, 9);
  const st = await strat(e, g.nx, g.ny);
  const vechi = valori({ ok: true, tip: 'din-imagine', ...g, harta: st.harta, amprenta: st.amprenta, octeti: st.octeti, z: null, umbrit: { latime: 1, inaltime: 1, rgba: new Uint8ClampedArray(4) } }, g.nx, g.ny).v;
  const cere = (o: OperatieStrat) => reliefInBazin({ tip: 'operatie', ...g, strat: { mod: 'aduna', vizibil: true, harta: st.harta, octeti: { ...st.octeti } }, operatie: o });
  for (const o of [net(2, 2, true), net(1.5, 1, false), off(1.75), off(-1.25)]) {
    const v = valori(await cere(o), g.nx, g.ny).v, p = operatiePeStrat(vechi, g, o);
    let pline = 0;
    for (let k = 0; k < v.length; k++) {
      assert.equal(plin(v[k]!), plin(p[k]!), `${JSON.stringify(o)}: golul celulei ${k}`);
      if (!plin(p[k]!)) continue;
      pline++;
      assert.ok(Math.abs(v[k]! - p[k]!) <= 16 / 65535 + 1e-5, `${JSON.stringify(o)}: celula ${k} are ${v[k]}, pur ${p[k]}`);
    }
    assert.ok(pline > 500, `${JSON.stringify(o)}: ${pline} celule`);
  }
  const r1 = await cere(net(0.25, 1, true));
  assert.ok(!r1.ok && r1.cod === 'operatie' && /celulă/.test(r1.detaliu ?? ''), JSON.stringify(r1));
});

/** Documentul cu relieful rotit, cu stratul dat, finisat cu bila Ø4. */
function doc(dale: string, nx: number, c: number): Document {
  const d = {
    schema: VERSIUNE_SCHEMA, rev: 0,
    piese: [{
      id: 'p',
      radacina: { tip: 'grup', id: 'g', matrice: { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }, copii: [
        { tip: 'element', id: 'r', forma: { tip: 'relief', nx, ny: nx, celula: c, straturi: [{ id: 's1', mod: 'aduna', vizibil: true, dale }] },
          matrice: { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 } },
      ] },
      operatii: [{
        id: 'f', tip: 'finisare', noduri: ['r'], scula: { numar: 2, nume: 'freza bila', diametru: 4, forma: { tip: 'bila' } }, latura: 'pe-linie',
        sens: 'urcare', adancime: 10, pas: 2, pasLateral: 1, finisare: { unghi: 0 }, urechi: null, rampa: null, intrari: null, colturi: null,
      }],
    }],
    foi: [{ id: 'f1', stoc: { latime: 200, inaltime: 150, grosime: 18 }, instante: [{ id: 'i', piesa: 'p', x: 50, y: 30, rotire: 15 }] }],
  };
  const r = incarca(d);
  if (!r.ok) assert.fail(r.motiv);
  return r.doc;
}

test('tăiat: emisfera de 8 mm îngroșată cu 1,5 și netezită (r 2 × 2, golul se umple), finisată, judecată de oracolul 3D', async () => {
  const g: G = { nx: 48, ny: 48, celula: 0.5 }, { v: e } = emisfera(g, 8);
  const st = await strat(e, g.nx, g.ny);
  const cere = (s: { readonly harta: string; readonly octeti: Record<string, Uint8Array<ArrayBuffer>> }, o: OperatieStrat) =>
    reliefInBazin({ tip: 'operatie', ...g, strat: { mod: 'aduna', vizibil: true, harta: s.harta, octeti: { ...s.octeti } }, operatie: o });
  const gros = valori(await cere(st, off(1.5)), g.nx, g.ny), nou = valori(await cere(gros, net(2, 2, true)), g.nx, g.ny);
  // Pe hârtie: îngroșată, vârful e 8 + 1,5 (în cuantizare); netezită, volumul e același, iar vârful coboară.
  let maxG = -Infinity, max = -Infinity;
  for (const x of gros.v) if (x > maxG) maxG = x;
  for (const x of nou.v) if (x > max) max = x;
  assert.ok(Math.abs(maxG - 9.5) < 0.02, `vârful îngroșat ${maxG}`);
  assert.ok(Math.abs(suma(nou.v) - suma(gros.v)) <= 1e-3 * suma(gros.v), `volumul: ${suma(nou.v)} față de ${suma(gros.v)}`);
  assert.ok(max < maxG - 0.01, `vârful netezit ${max} sub ${maxG}`);
  const el = elementeFoaie(doc(nou.amprenta, g.nx, g.celula), 0).find((x) => x.nod === 'r');
  if (!el) assert.fail('relieful');
  const p = programDinDocument(doc(nou.amprenta, g.nx, g.celula), REGIM_IMPLICIT, 0, false, undefined, { [nou.amprenta]: { text: nou.harta, octeti: nou.octeti } });
  if (!p.ok) assert.fail(p.motiv);
  // Modelul: golul stratului e planul zero (ADR 0311 §7), iar vârful compusului stă la fața plăcii.
  const z = Float64Array.from(nou.v, (x) => (plin(x) ? x : 0) - max);
  const rc = { ...g, z, m: el.matrice };
  const f = { fel: 'bila' as const, R: 2 };
  const traseu = pasi(p.program.miscari, 0, 0);
  assert.ok(traseu.filter((q) => !q.rapida && q.z < -1e-9).length > 100, 'finisarea taie');
  const probleme = judecaTraseul(new IndexO(concat(triunghiuriLume(rc), rama(rc, f.R + 2)), 2), f, traseu, { podea: -12, tol: 1e-6, sub: 8 });
  assert.deepEqual(probleme.slice(0, 3), [], `scobituri (${probleme.length})`);
});
