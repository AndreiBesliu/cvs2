/**
 * Anvelopa pe relief (ADR 0382 §5, felia 22.B↑d) și relieful lipit pe vector (§6, felia 22.B↑e), față de oracolul independent
 * (`test/oracles/imbinari.ts`: inversa căutată prin înjumătățire pe ghidurile exacte) și pe hârtie:
 * - două linii pe marginile cutiei: identitatea; un trapez și un cort, pe lungime și pe X; două arce concentrice: harta polară;
 * - pe vector: linia prin mijlocul cutiei, identitatea; un arc: banda dintre arcele Rc ∓ H / 2; cu proporțiile, banda H · L / W;
 * - aplatizarea ghidurilor: arcele și cubicele sub toleranță; refuzurile (ghidul, pe X, pliul, stratul gol);
 * - în worker, pe un relief mărit, cu ghidurile de pe foaie.
 * Sursa e liniară pe cutie, deci biliniarul nucleului o dă exact: diferența vine doar din aplatizare (sub 0,001 mm).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Contur, Punct } from '../../src/geom/conturBaza.ts';
import { reliefInBazin } from '../../src/jobs/bazinRelief.ts';
import { contururiPeGrila } from '../../src/relief/formaPeGrila.ts';
import { anvelopaPeStrat, cutiePlina, peVectorStrat, polilinie, TOLERANTA_GHID } from '../../src/relief/anvelopaRelief.ts';
import { anvelopaO, arcO, segmentO, type CutieO, type GhidO } from '../oracles/imbinari.ts';
import { aplica, mat, strat, valori } from './ajutor-imbinari.ts';

const linie = (pts: readonly (readonly [number, number])[]): Contur => ({ inchis: false, varfuri: pts.map(([x, y]) => ({ p: { x, y }, s: { tip: 'L' } })) });
/** Arcul trigonometric de rază R din centrul (cx, cy), de la a0 la a1 (radiani), ca un singur segment cu bulge. */
const arc = (cx: number, cy: number, R: number, a0: number, a1: number): Contur => ({
  inchis: false,
  varfuri: [
    { p: { x: cx + R * Math.cos(a0), y: cy + R * Math.sin(a0) }, s: { tip: 'A', bulge: Math.tan((a1 - a0) / 4) } },
    { p: { x: cx + R * Math.cos(a1), y: cy + R * Math.sin(a1) }, s: { tip: 'L' } },
  ],
});

/** Stratul liniar f pe celulele cutiei [i0, i1] × [j0, j1], gol în rest. */
function stratCutie(g: { nx: number; ny: number; celula: number }, i0: number, i1: number, j0: number, j1: number, f: (x: number, y: number) => number): Float32Array {
  const v = new Float32Array(g.nx * g.ny).fill(NaN);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) v[j * g.nx + i] = f((i + 0.5) * g.celula, (j + 0.5) * g.celula);
  return v;
}

/**
 * Nucleul față de oracol, celulă cu celulă: golurile la fel (afară de celulele aflate la `margine` de fâșie, unde aplatizarea
 * mută granița), valorile la `tol`. Întoarce câte celule pline s-au comparat.
 */
function laFelAnvelopa(a: ArrayLike<number>, e: ArrayLike<number>, g: { nx: number; celula: number }, tol: number, ce: string, langaGranita: (x: number, y: number) => boolean): number {
  let n = 0;
  for (let k = 0; k < e.length; k++) {
    const i = k % g.nx, j = (k - i) / g.nx, x = (i + 0.5) * g.celula, y = (j + 0.5) * g.celula;
    if (langaGranita(x, y)) continue;
    const z = a[k]!, w = e[k]!;
    if (w !== w) { assert.ok(z !== z, `${ce}: (${i}, ${j}) trebuia gol, e ${z}`); continue; }
    assert.ok(z === z && Math.abs(z - w) <= tol, `${ce}: (${i}, ${j}) are ${z}, oracolul ${w}`);
    n++;
  }
  return n;
}

const g = { nx: 120, ny: 60, celula: 0.5 };
const f = (x: number, y: number): number => 1 + 0.1 * x - 0.05 * y;
// Cutia celulelor 10…49 × 5…24: [5, 25] × [2,5, 12,5] mm.
const sursa = stratCutie(g, 10, 49, 5, 24, f), K: CutieO = { x0: 5, y0: 2.5, x1: 25, y1: 12.5 };
/**
 * Sursa citită de nucleu: biliniar între centrele celulelor, cu punctul ținut între centrele celulelor de la marginea cutiei
 * (spre margine, ultima celulă plină). Pe o sursă liniară: f în punctul ținut.
 */
const tine = (x: number, a: number, b: number): number => Math.min(Math.max(x, a), b);
const fc = (x: number, y: number): number => f(tine(x, 5.25, 24.75), tine(y, 2.75, 12.25));

test('cutia celulelor pline; stratul gol nu are cutie', () => {
  assert.deepEqual(cutiePlina(sursa, g), K);
  assert.equal(cutiePlina(new Float32Array(g.nx * g.ny).fill(NaN), g), null);
});

test('aplatizarea: linia rămâne, arcul și cubica stau sub toleranță; capătul cu x mai mic întâi', () => {
  assert.deepEqual(polilinie(linie([[3, 1], [1, 2], [0, 0]]), TOLERANTA_GHID), [{ x: 0, y: 0 }, { x: 1, y: 2 }, { x: 3, y: 1 }]);
  const a = polilinie(arc(30, 4, 10, 0, Math.PI), TOLERANTA_GHID);
  if (!a) assert.fail('arcul');
  assert.ok(Math.abs(a[0]!.x - 20) < 1e-9 && Math.abs(a[a.length - 1]!.x - 40) < 1e-9, 'pornit din stânga');
  for (let k = 0; k + 1 < a.length; k++) {
    const p: Punct = a[k]!, q: Punct = a[k + 1]!, m: Punct = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 };
    assert.ok(Math.abs(Math.hypot(p.x - 30, p.y - 4) - 10) < 1e-9, `vârful ${k} pe cerc`);
    assert.ok(10 - Math.hypot(m.x - 30, m.y - 4) <= TOLERANTA_GHID + 1e-12, `coarda ${k} la cel mult toleranța`);
  }
  const c: Contur = { inchis: false, varfuri: [{ p: { x: 0, y: 0 }, s: { tip: 'C', c1: { x: 2, y: 8 }, c2: { x: 8, y: -6 } } }, { p: { x: 10, y: 0 }, s: { tip: 'L' } }] };
  const p = polilinie(c, TOLERANTA_GHID);
  if (!p) assert.fail('cubica');
  const B = (t: number): Punct => {
    const u = 1 - t;
    return { x: 3 * u * u * t * 2 + 3 * u * t * t * 8 + t * t * t * 10, y: 3 * u * u * t * 8 + 3 * u * t * t * -6 };
  };
  // Fiecare punct al cubicei stă la cel mult toleranța de polilinie.
  for (let s = 0; s <= 1000; s++) {
    const q = B(s / 1000);
    let d = Infinity;
    for (let k = 0; k + 1 < p.length; k++) {
      const a0 = p[k]!, b0 = p[k + 1]!, dx = b0.x - a0.x, dy = b0.y - a0.y, L2 = dx * dx + dy * dy;
      const t = Math.max(0, Math.min(1, ((q.x - a0.x) * dx + (q.y - a0.y) * dy) / L2));
      d = Math.min(d, Math.hypot(a0.x + t * dx - q.x, a0.y + t * dy - q.y));
    }
    assert.ok(d <= TOLERANTA_GHID + 1e-12, `cubica la ${s / 1000}: ${d}`);
  }
  // O cale închisă e o tură întreagă, în sensul desenat, cu segmentul ultimului vârf dus în primul (felia 22.B↑-6).
  assert.deepEqual(polilinie({ inchis: true, varfuri: linie([[0, 0], [1, 0], [1, 1]]).varfuri }, TOLERANTA_GHID), [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 0 }], 'o cale închisă e o tură');
});

test('două linii pe marginile cutiei: identitatea, celulă cu celulă (și cu ghidurile alese invers, scrise invers)', () => {
  for (const [a, b] of [[linie([[5, 2.5], [25, 2.5]]), linie([[5, 12.5], [25, 12.5]])], [linie([[25, 12.5], [5, 12.5]]), linie([[25, 2.5], [5, 2.5]])]] as const) {
    for (const ghidare of ['lungime', 'x'] as const) {
      const r = anvelopaPeStrat(sursa, g, a, b, ghidare);
      if (!r.ok) assert.fail(r.motiv);
      for (let k = 0; k < sursa.length; k++) {
        const z: number = r.valori[k]!, w: number = sursa[k]!;
        if (w !== w) assert.ok(z !== z, `${k} gol`); else assert.ok(Math.abs(z - w) < 1e-5, `${k}: ${z} față de ${w}`);
      }
    }
  }
});

test('un trapez (pe lungime) și un cort nesimetric (pe lungime și pe X), față de oracol', () => {
  const J = segmentO({ x: 10, y: 3 }, { x: 50, y: 6 }), S = segmentO({ x: 15, y: 20 }, { x: 45, y: 28 });
  const r = anvelopaPeStrat(sursa, g, linie([[10, 3], [50, 6]]), linie([[45, 28], [15, 20]]), 'lungime');
  if (!r.ok) assert.fail(r.motiv);
  const nimic = (): boolean => false;
  assert.ok(laFelAnvelopa(r.valori, anvelopaO(g, J, S, K, fc), g, 2e-5, 'trapezul', nimic) > 1500);
  // Cortul de jos: (8, 2) → (20, 9) → (52, 2); sus, o linie dreaptă la y = 26, peste toată lățimea cutiei (pe X).
  const cort = linie([[8, 2], [20, 9], [52, 2]]), sus = linie([[0, 26], [60, 26]]);
  const L1 = Math.hypot(12, 7), L2 = Math.hypot(32, 7), L = L1 + L2;
  const Jl: GhidO = (u) => (u * L <= L1 ? { x: 8 + (12 * u * L) / L1, y: 2 + (7 * u * L) / L1 } : { x: 20 + (32 * (u * L - L1)) / L2, y: 9 - (7 * (u * L - L1)) / L2 });
  const r1 = anvelopaPeStrat(sursa, g, cort, sus, 'lungime');
  if (!r1.ok) assert.fail(r1.motiv);
  assert.ok(laFelAnvelopa(r1.valori, anvelopaO(g, Jl, segmentO({ x: 0, y: 26 }, { x: 60, y: 26 }), K, fc), g, 2e-5, 'cortul, pe lungime', nimic) > 1500);
  // Pe X, x-ul punctului rămâne x-ul cutiei: J(u) e punctul cortului de la x = 5 + 20 u (cortul acoperă [8, 52]: nu acoperă
  // cutia [5, 25], deci refuzul); cu cortul mutat să o acopere, harta e coloană cu coloană.
  const r2 = anvelopaPeStrat(sursa, g, cort, sus, 'x');
  assert.ok(!r2.ok && /ghid/.test(r2.motiv) && /lățime|X/.test(r2.motiv), JSON.stringify(r2));
  const cort2 = linie([[2, 2], [14, 9], [30, 2]]);
  const Jx: GhidO = (u) => { const x = 5 + 20 * u; return { x, y: x <= 14 ? 2 + (7 * (x - 2)) / 12 : 9 - (7 * (x - 14)) / 16 }; };
  const Sx: GhidO = (u) => ({ x: 5 + 20 * u, y: 26 });
  const r3 = anvelopaPeStrat(sursa, g, cort2, sus, 'x');
  if (!r3.ok) assert.fail(r3.motiv);
  assert.ok(laFelAnvelopa(r3.valori, anvelopaO(g, Jx, Sx, K, fc), g, 2e-5, 'cortul, pe X', nimic) > 1500);
});

test('un strat cu o gaură, pe trapez: unde celula cea mai apropiată din sursă e goală, gol; lângă gaură, doar celulele pline', () => {
  // Gaura: celulele 20…22 × 12…14 ale sursei (golul nu se umple din vecini). Oracolul: gol unde celula cea mai apropiată a
  // punctului citit e în gaură; plin unde doar una dintre celelalte celule ale biliniarului e în gaură (golul nu intră în
  // medie); sărit unde punctul cade la 1e-4 de granița dintre două celule; altfel, f în punctul ținut.
  const cuGaura = Float32Array.from(sursa), gaura = new Set<number>();
  for (let j = 12; j <= 14; j++) for (let i = 20; i <= 22; i++) { cuGaura[j * g.nx + i] = NaN; gaura.add(j * g.nx + i); }
  const J = segmentO({ x: 10, y: 3 }, { x: 50, y: 6 }), S = segmentO({ x: 15, y: 20 }, { x: 45, y: 28 });
  const r = anvelopaPeStrat(cuGaura, g, linie([[10, 3], [50, 6]]), linie([[45, 28], [15, 20]]), 'lungime');
  if (!r.ok) assert.fail(r.motiv);
  const SARIT = 1e9, LANGA = 2e9;
  const asteptat = anvelopaO(g, J, S, K, (x, y) => {
    const fx = tine(x, 5.25, 24.75) / g.celula - 0.5, fy = tine(y, 2.75, 12.25) / g.celula - 0.5;
    if (Math.abs(fx - Math.floor(fx) - 0.5) < 1e-4 || Math.abs(fy - Math.floor(fy) - 0.5) < 1e-4) return SARIT;
    const i0 = Math.floor(fx), j0 = Math.floor(fy);
    if (gaura.has(Math.floor(fy + 0.5) * g.nx + Math.floor(fx + 0.5))) return NaN;
    for (const [i, j] of [[i0, j0], [i0 + 1, j0], [i0, j0 + 1], [i0 + 1, j0 + 1]] as const) if (gaura.has(j * g.nx + i)) return LANGA;
    return fc(x, y);
  });
  const faraGaura = anvelopaO(g, J, S, K, fc);
  let goale = 0, pline = 0, langa = 0;
  for (let k = 0; k < asteptat.length; k++) {
    const w = asteptat[k]!, z: number = r.valori[k]!;
    if (w === SARIT) continue;
    if (w === LANGA) { assert.ok(z === z, `${k % g.nx}, ${Math.floor(k / g.nx)}: lângă gaură, trebuia plin`); langa++; continue; }
    if (w !== w) {
      assert.ok(z !== z, `${k % g.nx}, ${Math.floor(k / g.nx)}: trebuia gol, e ${z}`);
      if (faraGaura[k] === faraGaura[k]) goale++;
      continue;
    }
    assert.ok(Math.abs(z - w) <= 2e-5, `${k % g.nx}, ${Math.floor(k / g.nx)}: ${z}, oracolul ${w}`);
    pline++;
  }
  assert.ok(goale >= 9 && langa >= 9 && pline > 1500, `${goale} goale din gaură, ${langa} lângă ea, ${pline} pline`);
});

test('două arce concentrice (R 10 și 20, din (30, 4)), pe lungime: harta polară, față de oracol și pe hârtie', () => {
  const cx = 30, cy = 4, R1 = 10, R2 = 20;
  const r = anvelopaPeStrat(sursa, g, arc(cx, cy, R2, 0, Math.PI), arc(cx, cy, R1, 0, Math.PI), 'lungime');
  if (!r.ok) assert.fail(r.motiv);
  // Pornite din capătul cu x mai mic: unghiul merge de la π la 0.
  const J = arcO(cx, cy, R1, Math.PI, 0), S = arcO(cx, cy, R2, Math.PI, 0);
  const langa = (x: number, y: number): boolean => {
    const rr = Math.hypot(x - cx, y - cy);
    return Math.abs(rr - R1) < 0.01 || Math.abs(rr - R2) < 0.01 || Math.abs(y - cy) < 0.01;
  };
  const e = anvelopaO(g, J, S, K, fc);
  assert.ok(laFelAnvelopa(r.valori, e, g, 2e-4, 'arcele', langa) > 1500);
  // Pe hârtie: o celulă din inel, la unghiul θ și raza r, ia sursa în (5 + 20 (π − θ) / π, 2,5 + 10 (r − R1) / (R2 − R1)).
  for (const [i, j] of [[60, 30], [40, 24], [80, 12]] as const) {
    const x = (i + 0.5) * g.celula, y = (j + 0.5) * g.celula, rr = Math.hypot(x - cx, y - cy), th = Math.atan2(y - cy, x - cx);
    const u = (Math.PI - th) / Math.PI, v = (rr - R1) / (R2 - R1);
    assert.ok(Math.abs(r.valori[j * g.nx + i]! - fc(5 + 20 * u, 2.5 + 10 * v)) < 2e-4, `(${i}, ${j})`);
  }
});

/** Arcul de la a0 la a1 (radiani), în `n` bucăți egale, câte un segment cu bulge (merge și peste o tură întreagă). */
function arcuri(cx: number, cy: number, R: number, a0: number, a1: number, n: number): Contur {
  const d = (a1 - a0) / n, varfuri: Contur['varfuri'][number][] = [];
  for (let k = 0; k <= n; k++) {
    const a = a0 + k * d;
    varfuri.push({ p: { x: cx + R * Math.cos(a), y: cy + R * Math.sin(a) }, s: k < n ? { tip: 'A', bulge: Math.tan(d / 4) } : { tip: 'L' } });
  }
  return { inchis: false, varfuri };
}

test('suprapunerea fără pliu se refuză: vectorul care se încrucișează, arcele de 400°; arcele de 350°, de 360° (cusătura) și vectorul pe 350°, nu', () => {
  const g2 = { nx: 160, ny: 160, celula: 0.5 }, sursa2 = stratCutie(g2, 0, 39, 0, 19, (x) => x);
  // Vectorul trece de două ori prin (30, 30): banda de 10 mm s-ar suprapune peste ea însăși, fără niciun patrulater întors.
  const r1 = peVectorStrat(sursa2, g2, linie([[10, 30], [50, 30], [50, 55], [30, 55], [30, 10]]), false);
  assert.ok(!r1.ok && /de două ori/.test(r1.motiv), JSON.stringify(r1.ok ? 'ok' : r1.motiv));
  // Două arce concentrice de 400°: fâșia se înfășoară peste ea.
  const r2 = anvelopaPeStrat(sursa2, g2, arcuri(40, 40, 15, 0, (400 * Math.PI) / 180, 4), arcuri(40, 40, 25, 0, (400 * Math.PI) / 180, 4), 'lungime');
  assert.ok(!r2.ok && /de două ori/.test(r2.motiv), JSON.stringify(r2.ok ? 'ok' : r2.motiv));
  // De 350°: capetele aproape, fără nicio celulă comună; cu golul dintre ele gol.
  const r3 = anvelopaPeStrat(sursa2, g2, arcuri(40, 40, 15, 0, (350 * Math.PI) / 180, 4), arcuri(40, 40, 25, 0, (350 * Math.PI) / 180, 4), 'lungime');
  assert.ok(r3.ok, r3.ok ? '' : r3.motiv);
  assert.ok(r3.valori[Math.floor(38 / 0.5) * g2.nx + Math.floor(60 / 0.5)]! !== r3.valori[Math.floor(38 / 0.5) * g2.nx + Math.floor(60 / 0.5)]!, 'golul dintre capete');
  // Vectorul pe un arc de 350° (raza 20, banda 10): banda nu atinge capătul celălalt.
  const r4 = peVectorStrat(sursa2, g2, arcuri(40, 40, 20, (-85 * Math.PI) / 180, (265 * Math.PI) / 180, 4), false);
  assert.ok(r4.ok, r4.ok ? '' : r4.motiv);
  // O tură întreagă, pornită de jos, cu cusătura verticală (x = 40,25) chiar pe centrele celulelor: primul și ultimul patrulater
  // se ating pe ea, pe laturile amândurora (ultimul o vede prin toleranța rândului): se primește, iar celulele cusăturii au
  // valoare (din primul).
  const r5 = anvelopaPeStrat(sursa2, g2, arcuri(40.25, 40.25, 15, -Math.PI / 2, (3 * Math.PI) / 2, 4), arcuri(40.25, 40.25, 25, -Math.PI / 2, (3 * Math.PI) / 2, 4), 'lungime');
  assert.ok(r5.ok, r5.ok ? '' : r5.motiv);
  for (let j = 31; j <= 49; j++) assert.ok(r5.valori[j * g2.nx + 80]! === r5.valori[j * g2.nx + 80]!, `cusătura, (80, ${j})`);
  // Un inel închis exact, din (50,25, 50,25), pornit la 135°, cu 4 arce pe ghid: cusătura, pe diagonală, trece chiar prin centrele
  // celulelor; acolo inversa dă laturile cu zgomotul de rotunjire, deci doar marja (MARJA) le ține „pe latură”.
  const inel = (R: number): Contur => {
    const c = arcuri(50.25, 50.25, R, (3 * Math.PI) / 4, (3 * Math.PI) / 4 + 2 * Math.PI, 4), v = c.varfuri.slice();
    v[v.length - 1] = { p: { ...v[0]!.p }, s: { tip: 'L' } };
    return { inchis: false, varfuri: v };
  };
  const r6 = anvelopaPeStrat(sursa2, g2, inel(15), inel(25), 'lungime');
  assert.ok(r6.ok, r6.ok ? '' : r6.motiv);
  // Spirala care trece peste ea însăși cu 0,05 mm (pe vector, banda de 10, pasul de 9,95 pe tură), refuzată; cu un gol de 0,05 mm
  // (pasul de 10,05), primită.
  const spirala = (pas: number): Contur => linie(Array.from({ length: 541 }, (_, k) => {
    const t = (k * Math.PI) / 180, r = 20 + (pas * t) / (2 * Math.PI);
    return [40 + r * Math.cos(t), 40 + r * Math.sin(t)] as const;
  }));
  const r7 = peVectorStrat(sursa2, g2, spirala(9.95), false);
  assert.ok(!r7.ok && /de două ori/.test(r7.motiv), JSON.stringify(r7.ok ? 'ok' : r7.motiv));
  const r8 = peVectorStrat(sursa2, g2, spirala(10.05), false);
  assert.ok(r8.ok, r8.ok ? '' : r8.motiv);
  // O spirală dreptunghiulară, pe vector cu banda de 10: ultima latură (y = 39,75, banda 34,75…44,75) trece cu 0,25 mm peste
  // latura de jos (banda 25…35). Singurele celule comune, pe rândul y = 34,75, sunt strict înăuntrul laturii de jos și chiar pe
  // marginea ultimei: tot suprapunere (o luare strictă ajunge). Capătul de intrare, (10, 40) → (10, 30), ține primul patrulater
  // departe de ultimul, deci refuzul vine din celule, nu din capetele fâșiei (22.B↑-4).
  const r9 = peVectorStrat(sursa2, g2, linie([[10, 40], [10, 30], [70, 30], [70, 70], [20, 70], [20, 39.75], [60, 39.75]]), false);
  assert.ok(!r9.ok && /de două ori/.test(r9.motiv), JSON.stringify(r9.ok ? 'ok' : r9.motiv));
  // Cu ultima latură la y = 40 (banda 35…45): se ating pe y = 35, fără niciun centru de celulă comun; primită.
  const r10 = peVectorStrat(sursa2, g2, linie([[10, 40], [10, 30], [70, 30], [70, 70], [20, 70], [20, 40], [60, 40]]), false);
  assert.ok(r10.ok, r10.ok ? '' : r10.motiv);
});

/** Cercul de rază R, din (cx, cy), deschis la unghiul a0 (cu foarfeca): două semicercuri, capătul exact începutul. */
function cercDeschis(cx: number, cy: number, R: number, a0: number): Contur {
  const p0 = { x: cx + R * Math.cos(a0), y: cy + R * Math.sin(a0) }, p1 = { x: cx - R * Math.cos(a0), y: cy - R * Math.sin(a0) };
  return { inchis: false, varfuri: [{ p: p0, s: { tip: 'A', bulge: 1 } }, { p: p1, s: { tip: 'A', bulge: 1 } }, { p: { ...p0 }, s: { tip: 'L' } }] };
}

test('o tură întreagă pe vector (felia 22.B↑-3): cercul deschis oriunde, la benzile de 2, 10 și 20 mm, și pătratul închis într-un colț se primesc; pe hârtie, harta polară', () => {
  const g2 = { nx: 160, ny: 160, celula: 0.5 };
  // Cutiile de 20 × 2, 20 × 10 și 20 × 20 mm: banda (înălțimea cutiei) de 2, 10 și 20 mm; sursa e x.
  const surse = [3, 19, 39].map((j1) => stratCutie(g2, 0, 39, 0, j1, (x) => x));
  const refuzate: string[] = [];
  for (const [b, src] of surse.entries()) {
    for (let grad = 0; grad < 360; grad++) {
      const a0 = (grad * Math.PI) / 180, r = peVectorStrat(src, g2, cercDeschis(40, 40, 20, a0), false);
      if (!r.ok) refuzate.push(`banda ${[2, 10, 20][b]}, ${grad}°: ${r.motiv}`);
      // Și închis doar până la zgomotul de rotunjire (capătul din cos / sin la a0 + 2π; 22.B↑-4).
      const r2 = peVectorStrat(src, g2, arcuri(40, 40, 20, a0, a0 + 2 * Math.PI, 2), false);
      if (!r2.ok) refuzate.push(`banda ${[2, 10, 20][b]}, ${grad}°, cu zgomot: ${r2.motiv}`);
    }
  }
  assert.deepEqual(refuzate.slice(0, 5), [], `${refuzate.length} refuzate`);
  // Pe hârtie, banda de 10 pornită la 0°, 135° și 271°: celula la raza r și unghiul φ (măsurat de la tăietură, în sensul
  // desenului) ia sursa la u = φ / 2π, deci x = 20 u, ținut între centrele celulelor de margine (0,25 și 19,75); departe de
  // cusătură și de marginile benzii (aplatizarea le mută cu cel mult 0,001 mm).
  for (const grad of [0, 135, 271]) {
    const a0 = (grad * Math.PI) / 180, r = peVectorStrat(surse[1]!, g2, cercDeschis(40, 40, 20, a0), false);
    if (!r.ok) assert.fail(`${grad}°: ${r.motiv}`);
    let n = 0;
    for (let j = 0; j < g2.ny; j++) for (let i = 0; i < g2.nx; i++) {
      const x = (i + 0.5) * 0.5 - 40, y = (j + 0.5) * 0.5 - 40, rr = Math.hypot(x, y), z: number = r.valori[j * g2.nx + i]!;
      let phi = Math.atan2(y, x) - a0;
      phi -= 2 * Math.PI * Math.floor(phi / (2 * Math.PI));
      if (Math.abs(rr - 15) < 0.01 || Math.abs(rr - 25) < 0.01 || phi * rr < 0.05 || (2 * Math.PI - phi) * rr < 0.05) continue;
      if (rr < 15 || rr > 25) { assert.ok(z !== z, `${grad}°: (${i}, ${j}) gol`); continue; }
      const xs = Math.min(Math.max((20 * phi) / (2 * Math.PI), 0.25), 19.75);
      assert.ok(Math.abs(z - xs) < 2e-3, `${grad}°: (${i}, ${j}) are ${z}, pe hârtie ${xs}`);
      n++;
    }
    assert.ok(n > 2000, `${grad}°: ${n} celule`);
  }
  // Pătratul închis, pornit dintr-un colț, cu banda de 10: colțul de pornire e tăiat pe bisectoare, ca celelalte trei.
  const r = peVectorStrat(surse[1]!, g2, linie([[30, 30], [50, 30], [50, 50], [30, 50], [30, 30]]), false);
  assert.ok(r.ok, r.ok ? '' : r.motiv);
  // Colțul de pornire (25…35)²: plin, ca cele de pe celelalte colțuri.
  for (const [x, y] of [[26, 26], [34, 34], [26, 34], [34, 26], [54, 54], [46, 46]] as const) {
    assert.ok(r.valori[Math.floor(y / 0.5) * g2.nx + Math.floor(x / 0.5)]! === r.valori[Math.floor(y / 0.5) * g2.nx + Math.floor(x / 0.5)]!, `(${x}, ${y}) plin`);
  }
});

test('o tură întreagă între ghiduri închise până la zgomotul de rotunjire (capetele din cos / sin la a0 și a0 + 2π): sensul desenat rămâne, deci nu iese pliu, oriunde ar fi tăietura', () => {
  const g2 = { nx: 160, ny: 160, celula: 0.5 }, src = stratCutie(g2, 0, 39, 0, 19, (x) => x), refuzate: string[] = [];
  for (let grad = 0; grad < 360; grad++) {
    const a0 = (grad * Math.PI) / 180;
    const r = anvelopaPeStrat(src, g2, arcuri(40, 40, 15, a0, a0 + 2 * Math.PI, 4), arcuri(40, 40, 25, a0, a0 + 2 * Math.PI, 4), 'lungime');
    if (!r.ok) refuzate.push(`${grad}°: ${r.motiv}`);
  }
  assert.deepEqual(refuzate.slice(0, 5), [], `${refuzate.length} refuzate`);
  // Un ghid închis păstrează sensul desenat și capătul lipit de început; unul deschis pornește tot din capătul cu x mai mic.
  const a = arcuri(40, 40, 15, 2, 2 + 2 * Math.PI, 4), p = polilinie(a, TOLERANTA_GHID);
  if (!p) assert.fail('ghidul închis');
  assert.deepEqual(p[0], a.varfuri[0]!.p);
  assert.deepEqual(p[p.length - 1], p[0]);
  assert.ok((p[0]!.x - 40) * (p[1]!.y - p[0]!.y) - (p[0]!.y - 40) * (p[1]!.x - p[0]!.x) > 0, 'în sensul desenat (trigonometric, de la 2 rad)');
});

/** Ghidul exact al unei polilinii, pe lungime, pornit din capătul cu x mai mic (ca nucleul, scris din nou). */
function ghidFrant(pts: readonly (readonly [number, number])[]): GhidO {
  const z = pts[pts.length - 1]!, a = pts[0]!, p = z[0] < a[0] || (z[0] === a[0] && z[1] < a[1]) ? pts.slice().reverse() : pts.slice();
  const L = [0];
  for (let k = 1; k < p.length; k++) L.push(L[k - 1]! + Math.hypot(p[k]![0] - p[k - 1]![0], p[k]![1] - p[k - 1]![1]));
  const T = L[L.length - 1]!;
  return (u) => {
    const s = u * T;
    let k = 1;
    while (k < p.length - 1 && L[k]! < s) k++;
    const w = (s - L[k - 1]!) / (L[k]! - L[k - 1]!);
    return { x: p[k - 1]![0] + w * (p[k]![0] - p[k - 1]![0]), y: p[k - 1]![1] + w * (p[k]![1] - p[k - 1]![1]) };
  };
}

test('fără refuzuri false: 40 de perechi de ghiduri frânte la întâmplare, evantaiul spre un ghid scurt; față de oracol', () => {
  let seed = 12345;
  const rnd = (): number => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  let n = 0;
  for (let caz = 0; caz < 40; caz++) {
    const nJ = 2 + Math.floor(rnd() * 5), nS = 2 + Math.floor(rnd() * 6), J: [number, number][] = [], S: [number, number][] = [];
    for (let k = 0; k < nJ; k++) J.push([5 + (50 * k) / (nJ - 1) + (rnd() - 0.5) * 4, 3 + rnd() * 10]);
    for (let k = 0; k < nS; k++) S.push([3 + (54 * k) / (nS - 1) + (rnd() - 0.5) * 4, 16 + rnd() * 12]);
    const r = anvelopaPeStrat(sursa, g, linie(J), linie(rnd() < 0.5 ? S : S.slice().reverse()), 'lungime');
    if (!r.ok) assert.fail(`cazul ${caz}: ${r.motiv}`);
    n += laFelAnvelopa(r.valori, anvelopaO(g, ghidFrant(J), ghidFrant(S), K, fc), g, 2e-5, `cazul ${caz}`, () => false);
  }
  assert.ok(n > 40 * 500, `${n} celule comparate`);
  // Evantaiul (felia 22.B↑-3): un semicerc de rază 15 și un ghid scurt de ε în centrul lui, chiar pe centrul unei celule (30,25,
  // 10,25); fiecare latură a semicercului face un patrulater, iar toate se ating în vârf (pe laturile lor, nu înăuntru).
  const C = { x: 30.25, y: 10.25 }, pa = polilinie(arc(C.x, C.y, 15, 0, Math.PI), TOLERANTA_GHID);
  assert.ok(pa && pa.length > 100, `${pa?.length} de vârfuri pe semicerc`);
  for (const eps of [0.01, 1e-4, 1e-6]) {
    const r = anvelopaPeStrat(sursa, g, linie([[C.x, C.y], [C.x + eps, C.y]]), arc(C.x, C.y, 15, 0, Math.PI), 'lungime');
    if (!r.ok) assert.fail(`evantaiul de ${eps}: ${r.motiv}`);
    assert.ok(r.valori[Math.floor(C.y / 0.5) * g.nx + Math.floor(C.x / 0.5)]! === r.valori[Math.floor(C.y / 0.5) * g.nx + Math.floor(C.x / 0.5)]!, `evantaiul de ${eps}: vârful plin`);
    // Față de oracol, afară de vârf (acolo u nu e definit) și de marginile fâșiei (aplatizarea le mută).
    const langa = (x: number, y: number): boolean => Math.hypot(x - C.x, y - C.y) < 0.3 || Math.abs(Math.hypot(x - C.x, y - C.y) - 15) < 0.01 || Math.abs(y - C.y) < 0.01;
    assert.ok(laFelAnvelopa(r.valori, anvelopaO(g, segmentO(C, { x: C.x + eps, y: C.y }), arcO(C.x, C.y, 15, Math.PI, 0), K, fc), g, 1e-3, `evantaiul de ${eps}`, langa) > 1000);
  }
});

test('refuzurile: un ghid închis sau fără lungime, pe X un ghid care se întoarce, ghidurile încrucișate (pliul), stratul gol', () => {
  const sus = linie([[0, 26], [60, 26]]);
  const r1 = anvelopaPeStrat(sursa, g, { inchis: true, varfuri: linie([[0, 0], [10, 0], [10, 10]]).varfuri }, sus, 'lungime');
  assert.ok(!r1.ok && /ghid/.test(r1.motiv), JSON.stringify(r1));
  const r2 = anvelopaPeStrat(sursa, g, linie([[3, 3], [3, 3]]), sus, 'lungime');
  assert.ok(!r2.ok && /ghid/.test(r2.motiv), JSON.stringify(r2));
  const r3 = anvelopaPeStrat(sursa, g, linie([[0, 2], [30, 6], [20, 9], [60, 2]]), sus, 'x');
  assert.ok(!r3.ok && /X/.test(r3.motiv), JSON.stringify(r3));
  const r4 = anvelopaPeStrat(sursa, g, linie([[5, 2], [55, 28]]), linie([[5, 28], [55, 2]]), 'lungime');
  assert.ok(!r4.ok && /pli/.test(r4.motiv), JSON.stringify(r4));
  const r5 = anvelopaPeStrat(new Float32Array(g.nx * g.ny).fill(NaN), g, linie([[5, 2], [55, 2]]), sus, 'lungime');
  assert.ok(!r5.ok && /gol/.test(r5.motiv), JSON.stringify(r5));
});

test('pe vector: linia prin mijlocul cutiei, cât lățimea ei, dă identitatea; un arc dă banda dintre arcele Rc ∓ H / 2', () => {
  const r = peVectorStrat(sursa, g, linie([[5, 7.5], [25, 7.5]]), false);
  if (!r.ok) assert.fail(r.motiv);
  for (let k = 0; k < sursa.length; k++) {
    const z: number = r.valori[k]!, w: number = sursa[k]!;
    if (w !== w) assert.ok(z !== z, `${k} gol`); else assert.ok(Math.abs(z - w) < 1e-5, `${k}: ${z} față de ${w}`);
  }
  const cx = 30, cy = 4, Rc = 15, H = 10;
  const r2 = peVectorStrat(sursa, g, arc(cx, cy, Rc, 0, Math.PI), false);
  if (!r2.ok) assert.fail(r2.motiv);
  const langa = (x: number, y: number): boolean => {
    const rr = Math.hypot(x - cx, y - cy);
    return Math.abs(rr - (Rc - H / 2)) < 0.01 || Math.abs(rr - (Rc + H / 2)) < 0.01 || Math.abs(y - cy) < 0.01;
  };
  const e = anvelopaO(g, arcO(cx, cy, Rc - H / 2, Math.PI, 0), arcO(cx, cy, Rc + H / 2, Math.PI, 0), K, fc);
  assert.ok(laFelAnvelopa(r2.valori, e, g, 2e-4, 'pe arc', langa) > 1500);
  // Cu proporțiile: banda e H · L / W = 10 · 15π / 20 (lățimea cutiei e 20).
  const Hp = (H * Rc * Math.PI) / 20;
  const r3 = peVectorStrat(sursa, g, arc(cx, cy, Rc, 0, Math.PI), true);
  // Banda ar trece de centrul arcului (Hp / 2 > Rc): pliul.
  assert.ok(Hp / 2 > Rc ? !r3.ok && /pli/.test(r3.motiv) : r3.ok, JSON.stringify(r3.ok ? 'ok' : r3.motiv));
  const r4 = peVectorStrat(sursa, g, linie([[5, 7.5], [45, 7.5]]), true);
  if (!r4.ok) assert.fail(r4.motiv);
  // Linia de 40 mm: banda are 10 · 40 / 20 = 20 mm, centrată pe y = 7,5: (u, v) → (5 + 40 u, 7,5 − 10 + 20 v).
  const e4 = anvelopaO(g, segmentO({ x: 5, y: -2.5 }, { x: 45, y: -2.5 }), segmentO({ x: 5, y: 17.5 }, { x: 45, y: 17.5 }), K, fc);
  assert.ok(laFelAnvelopa(r4.valori, e4, g, 2e-5, 'pe linie, cu proporțiile', () => false) > 1500);
});

test('în worker, pe relieful rotit cu 25° și mărit de 1,5 ori: anvelopa între două linii de pe foaie, pe hârtie', async () => {
  const m = mat(25, 1.5, false, 60, 20), nx = 48, ny = 40, c = 0.5, gg = { nx, ny, celula: c };
  const src = stratCutie(gg, 8, 31, 6, 21, (x, y) => 2 + 0.2 * x + 0.1 * y), st = await strat(src, nx, ny);
  // Ghidurile, pe foaie: marginea de jos a cutiei și o linie paralelă la 1,5 · 12 = 18 mm (sus), duse în grilă: cu cutia de
  // 8 · 1,5 = 12 mm înălțime pe foaie, stratul se întinde de 1,5 ori pe verticală (în axele reliefului).
  const [ax, ay] = aplica(m, 4, 3), [bx, by] = aplica(m, 16, 3), [cx1, cy1] = aplica(m, 4, 3 + 12), [dx, dy] = aplica(m, 16, 3 + 12);
  const gr = contururiPeGrila([linie([[ax, ay], [bx, by]]), linie([[cx1, cy1], [dx, dy]])], m);
  if (!gr.ok) assert.fail('ghidurile');
  const r = await reliefInBazin({
    tip: 'imbinare', nx, ny, celula: c, celulaFoaie: c * gr.scara, strat: { mod: 'aduna', vizibil: true, harta: st.harta, octeti: { ...st.octeti } },
    imbinare: { fel: 'anvelopa', ghiduri: [gr.contururi[0]!, gr.contururi[1]!], ghidare: 'lungime' },
  });
  const v = valori(r, nx, ny).v;
  // În grilă (mm de grilă): cutia [4, 16] × [3, 11], ghidurile la y = 3 și y = 15: o celulă (x, y) cu 3 < y < 15 ia sursa la
  // (x, 3 + (y − 3) · 8 / 12).
  let n = 0;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const x = (i + 0.5) * c, y = (j + 0.5) * c, z = v[j * nx + i]!;
    if (x < 4 || x > 16 || y < 3 || y > 15) { assert.ok(z !== z, `(${i}, ${j}) gol`); continue; }
    const ys = 3 + ((y - 3) * 8) / 12;
    // Biliniarul pe celulele cuantizate: aceeași sursă liniară, la marginea de jumătate de celulă tăiată la cutie.
    const xs = Math.min(Math.max(x, 4.25), 15.75), yc = Math.min(Math.max(ys, 3.25), 10.75);
    assert.ok(Math.abs(z - (2 + 0.2 * xs + 0.1 * yc)) < 2e-3, `(${i}, ${j}): ${z}`);
    n++;
  }
  assert.ok(n > 500, `${n} celule`);
});
