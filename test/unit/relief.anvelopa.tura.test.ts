/**
 * Capetele căii pe relief (ADR 0382 §5, §6; feliile 22.B↑-4, 22.B↑-5): tura întreagă (capătul la cel mult jumătate de celulă de
 * început, dar nu sub golul pe care îl închide importul), vârfurile de la capăt dublate până la zgomot, căile aproape închise,
 * ghidurile închise, punctele nefinite, benzile late. Regula nu ține de locul celulelor: pe un cerc deschis la fiecare din cele
 * 360 de grade, fiecare gol e primit la toate unghiurile ori refuzat la toate, departe de praguri (golul chiar cât pragul turii,
 * ori capetele benzii care chiar se ating: acolo zgomotul de rotunjire alege).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Contur } from '../../src/geom/conturBaza.ts';
import { anvelopaPeStrat, peVectorStrat, polilinie, seSuprapun, TOLERANTA_GHID } from '../../src/relief/anvelopaRelief.ts';

const g = { nx: 160, ny: 160, celula: 0.5 };
const linie = (pts: readonly (readonly [number, number])[]): Contur => ({ inchis: false, varfuri: pts.map(([x, y]) => ({ p: { x, y }, s: { tip: 'L' } })) });
/** Stratul f pe celulele cutiei [i0, i1] × [j0, j1], gol în rest. */
function stratCutie(i0: number, i1: number, j0: number, j1: number, f: (x: number, y: number) => number): Float32Array {
  const v = new Float32Array(g.nx * g.ny).fill(NaN);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) v[j * g.nx + i] = f((i + 0.5) * g.celula, (j + 0.5) * g.celula);
  return v;
}
/** Cercul de rază R din (cx, cy), din unghiul a0, în sensul `sens`, cu golul `gol` (coarda) între capăt și început (0: închis exact). */
function cerc(cx: number, cy: number, R: number, a0: number, gol: number, sens: 1 | -1 = 1): Contur {
  const pt = (a: number): { x: number; y: number } => ({ x: cx + R * Math.cos(a), y: cy + R * Math.sin(a) });
  const th = (2 * Math.PI - 2 * Math.asin(gol / (2 * R))) / 2, b = sens * Math.tan(th / 4), p0 = pt(a0);
  return { inchis: false, varfuri: [{ p: p0, s: { tip: 'A', bulge: b } }, { p: pt(a0 + sens * th), s: { tip: 'A', bulge: b } }, { p: gol === 0 ? { ...p0 } : pt(a0 + sens * 2 * th), s: { tip: 'L' } }] };
}
/** Arcele de la a0 la a1, în n bucăți (capătul din cos / sin, deci cu zgomotul de rotunjire). */
function arcuri(cx: number, cy: number, R: number, a0: number, a1: number, n: number): Contur {
  const d = (a1 - a0) / n, varfuri: Contur['varfuri'][number][] = [];
  for (let k = 0; k <= n; k++) {
    const a = a0 + k * d;
    varfuri.push({ p: { x: cx + R * Math.cos(a), y: cy + R * Math.sin(a) }, s: k < n ? { tip: 'A', bulge: Math.tan(d / 4) } : { tip: 'L' } });
  }
  return { inchis: false, varfuri };
}
const pline = (v: Float32Array): number => { let n = 0; for (const z of v) if (z === z) n++; return n; };
const plina = (v: Float32Array, x: number, y: number): boolean => { const z = v[Math.floor(y / 0.5) * g.nx + Math.floor(x / 0.5)]!; return z === z; };
// Cutiile de 20 × 2, 20 × 10, 20 × 20 și 20 × 30 mm: banda (înălțimea cutiei) de 2, 10, 20 și 30 mm; sursa e x.
const surse = new Map([2, 10, 20, 30].map((h) => [h, stratCutie(0, 39, 0, 2 * h - 1, (x) => x)] as const));
const src10 = surse.get(10)!;

test('vârfurile de la capătul unei ture, dublate până la zgomot (…, A, A + ε): aceeași bandă ca tura închisă exact, pe vector și la anvelopă', () => {
  const p = (pts: [number, number][], e: number): Contur => linie(e === 0 ? pts : [...pts, [pts[0]![0], pts[0]![1] + e]]);
  const patrat = (a: number, b: number): [number, number][] => [[a, a], [b, a], [b, b], [a, b], [a, a]];
  const exact = peVectorStrat(src10, g, p(patrat(30, 50), 0), false);
  if (!exact.ok) assert.fail(exact.motiv);
  assert.ok(plina(exact.valori, 26, 26) && plina(exact.valori, 34, 34), 'colțul de pornire, plin');
  const ea = anvelopaPeStrat(src10, g, p(patrat(30, 50), 0), p(patrat(20, 60), 0), 'lungime');
  if (!ea.ok) assert.fail(ea.motiv);
  for (const e of [1e-7, 1e-5, 5e-4, 9e-4, 0.1]) {
    const r = peVectorStrat(src10, g, p(patrat(30, 50), e), false);
    if (!r.ok) assert.fail(`pe vector, ε ${e}: ${r.motiv}`);
    assert.equal(pline(r.valori), pline(exact.valori), `pe vector, ε ${e}: celulele pline`);
    const a = anvelopaPeStrat(src10, g, p(patrat(30, 50), e), p(patrat(20, 60), e), 'lungime');
    if (!a.ok) assert.fail(`anvelopa, ε ${e}: ${a.motiv}`);
    assert.equal(pline(a.valori), pline(ea.valori), `anvelopa, ε ${e}: celulele pline`);
  }
  // Polilinia turii: capătul e chiar începutul, o singură dată (fără vârful dublat), iar vârfurile lipite de început (la cel
  // mult toleranța ghidului), la capăt și după început, pleacă (22.B↑-5: doar ele; unul aflat la 0,1 mm e geometrie și rămâne).
  const q = polilinie(p(patrat(30, 50), 1e-7), TOLERANTA_GHID, 0.25);
  if (!q) assert.fail('polilinia');
  assert.deepEqual(q, [{ x: 30, y: 30 }, { x: 50, y: 30 }, { x: 50, y: 50 }, { x: 30, y: 50 }, { x: 30, y: 30 }]);
  const q2 = polilinie(linie([[30, 30], [30.1, 30], [50, 30], [50, 50], [30, 50], [30, 30.05]]), TOLERANTA_GHID, 0.25);
  assert.deepEqual(q2, [{ x: 30, y: 30 }, { x: 30.1, y: 30 }, { x: 50, y: 30 }, { x: 50, y: 50 }, { x: 30, y: 50 }, { x: 30, y: 30 }]);
  const q3 = polilinie(linie([[30, 30], [30.0003, 30], [30.0006, 30], [50, 30], [50, 50], [30, 50], [30, 30.2], [30, 30.0004]]), TOLERANTA_GHID, 0.25);
  assert.deepEqual(q3, [{ x: 30, y: 30 }, { x: 50, y: 30 }, { x: 50, y: 50 }, { x: 30, y: 50 }, { x: 30, y: 30.2 }, { x: 30, y: 30 }]);
});

test('pragul turii: golul sub jumătate de celulă (0,24 mm, la celula de 0,5) face tura, peste ea (0,26) nu; fără celulă, toleranța ghidului', () => {
  const c = (gol: number): Contur => linie([[30, 30], [50, 30], [50, 50], [30, 50], [30, 30 + gol]]);
  const q = polilinie(c(0.24), TOLERANTA_GHID, 0.25), q2 = polilinie(c(0.26), TOLERANTA_GHID, 0.25);
  assert.deepEqual(q?.[q.length - 1], { x: 30, y: 30 });
  assert.deepEqual(q2?.[q2.length - 1], { x: 30, y: 30.26 });
  // Fără al treilea parametru, pragul e toleranța: 0,0009 face tura, 0,0011 nu.
  assert.deepEqual(polilinie(c(0.0009), TOLERANTA_GHID)?.at(-1), { x: 30, y: 30 });
  assert.deepEqual(polilinie(c(0.0011), TOLERANTA_GHID)?.at(-1), { x: 30, y: 30.0011 });
  // Pe vector, banda de 10: cu 0,24, pătratul închis (colțul tăiat pe bisectoare); cu 0,26 și cu 0,4, capetele benzii se
  // suprapun în colț (5 × 5 mm), deci refuzul, cu motivul capetelor.
  const r = peVectorStrat(src10, g, c(0.24), false);
  assert.ok(r.ok && plina(r.valori, 26, 26) && plina(r.valori, 34, 34), r.ok ? 'colțul' : r.motiv);
  for (const gol of [0.26, 0.4]) {
    const r2 = peVectorStrat(src10, g, c(gol), false);
    assert.ok(!r2.ok && /capetele căii/.test(r2.motiv), `${gol}: ${r2.ok ? 'primit' : r2.motiv}`);
  }
});

test('un cerc deschis la fiecare din cele 360 de grade, cu golurile de 0,002 și 0,1 mm (sub jumătate de celulă: tura), la benzile de 2, 10 și 20 mm: primit la toate unghiurile', () => {
  const abateri: string[] = [];
  for (const h of [2, 10, 20]) {
    for (const gol of [0.002, 0.1]) {
      let primite = 0, motiv = '';
      for (let grad = 0; grad < 360; grad++) {
        const r = peVectorStrat(surse.get(h)!, g, cerc(40, 40, 20, (grad * Math.PI) / 180, gol), false);
        if (r.ok) primite++; else motiv = r.motiv;
      }
      if (primite !== 360) abateri.push(`banda ${h}, golul ${gol}: ${primite} / 360 primite (${motiv})`);
    }
  }
  assert.deepEqual(abateri, []);
});

test('peste jumătate de celulă, golul e primit ori refuzat după geometrie, nu după celule: 0,3 mm la benzile de 2, 10, 20, și 0,3, 0,7, 1 mm la banda de 30, la 120 de unghiuri (din 3 în 3 grade)', () => {
  // La banda de 30 (raza 20, jumătatea benzii 15), capetele benzii se taie la ~g / (g / R + pasul aplatizării) de cerc: la
  // 0,3 mm pe la 11 mm, la 0,7 pe la 14,8 (o pană de câteva sutimi, care nu prinde mereu un centru de celulă), la 1 mm pe la 16,
  // deci afară. La benzile mai mici, 0,3 nu ajunge.
  const caz: [number, number, boolean][] = [[2, 0.3, true], [10, 0.3, true], [20, 0.3, true], [30, 0.3, false], [30, 0.7, false], [30, 1, true]];
  const abateri: string[] = [];
  for (const [h, gol, primit] of caz) {
    let primite = 0, motiv = '';
    for (let grad = 0; grad < 360; grad += 3) {
      const r = peVectorStrat(surse.get(h)!, g, cerc(40, 40, 20, (grad * Math.PI) / 180, gol), false);
      if (r.ok) primite++; else motiv = r.motiv;
    }
    if (primite !== (primit ? 120 : 0)) abateri.push(`banda ${h}, golul ${gol}: ${primite} / 120 primite (${motiv})`);
    if (!primit) assert.ok(/capetele căii/.test(motiv), `banda ${h}, golul ${gol}: ${motiv}`);
  }
  assert.deepEqual(abateri, []);
});

test('marja, între 10⁻⁶ și 10⁻³: o suprapunere de 0,005 mm chiar pe un rând de centre, la 0,0025 mm înăuntrul ambelor laturi, se refuză', () => {
  // O spirală dreptunghiulară, pe vector, banda de 10, cu un capăt de intrare (ca primul și ultimul patrulater să nu se atingă):
  // latura de jos ține banda până la y = 34,7525, ultima până jos la 34,7475; rândul y = 34,75 e la 0,0025 mm (v = 2,5 · 10⁻⁴)
  // înăuntrul amândurora.
  const r = peVectorStrat(src10, g, linie([[10, 39.7525], [10, 29.7525], [70, 29.7525], [70, 70], [20, 70], [20, 39.7475], [60, 39.7475]]), false);
  assert.ok(!r.ok && /de două ori/.test(r.motiv), JSON.stringify(r.ok ? 'ok' : r.motiv));
  // Cu ultima latură la 39,7575 (banda de la 34,7575): niciun centru comun; primită.
  const r2 = peVectorStrat(src10, g, linie([[10, 39.7525], [10, 29.7525], [70, 29.7525], [70, 70], [20, 70], [20, 39.7575], [60, 39.7575]]), false);
  assert.ok(r2.ok, r2.ok ? '' : r2.motiv);
});

test('inelele închise: jos e cel din dreapta sensului desenat (ca pe vector), oricum ar fi alese; tăiate în locuri depărtate, refuzul spune tăieturile', () => {
  const src = stratCutie(0, 39, 0, 19, (_x, y) => y);
  for (const sens of [1, -1] as const) {
    for (let grad = 0; grad < 360; grad += 7) {
      const a0 = (grad * Math.PI) / 180, i = cerc(40, 40, 15, a0, 0, sens), e = cerc(40, 40, 25, a0, 0, sens);
      for (const [a, b] of [[i, e], [e, i]] as const) {
        const r = anvelopaPeStrat(src, g, a, b, 'lungime');
        if (!r.ok) assert.fail(`${sens}, ${grad}°: ${r.motiv}`);
        // La raza 16 (lângă inelul interior), sursa e jos (y mic, v ≈ 0,1) dacă interiorul e jos: la sensul orar.
        const x = 40 + 16 * Math.cos(a0 + Math.PI), y = 40 + 16 * Math.sin(a0 + Math.PI), z = r.valori[Math.floor(y / 0.5) * g.nx + Math.floor(x / 0.5)]!;
        assert.ok(sens === 1 ? z > 5 : z < 5, `${sens}, ${grad}°: ${z}`);
      }
    }
  }
  // Tăiate la 90° unul de altul: harta pe lungime leagă tăietură de tăietură, deci fâșia se pliază; motivul spune de ce.
  const r = anvelopaPeStrat(src, g, cerc(40, 40, 15, 0, 0), cerc(40, 40, 25, Math.PI / 2, 0), 'lungime');
  assert.ok(!r.ok && /tăiate/.test(r.motiv), JSON.stringify(r.ok ? 'ok' : r.motiv));
  // În sensuri opuse (ariile de semne diferite): pliul, nu motivul tăieturilor (22.B↑-5), oriunde ar fi tăieturile.
  for (const d of [0, Math.PI / 2]) {
    const r2 = anvelopaPeStrat(src, g, cerc(40, 40, 15, 0, 0, 1), cerc(40, 40, 25, d, 0, -1), 'lungime');
    assert.ok(!r2.ok && /^fâșia se pliază/.test(r2.motiv) && !/tăiate/.test(r2.motiv), JSON.stringify(r2.ok ? 'ok' : r2.motiv));
  }
});

test('un vârf nefinit (NaN, ∞), pe vector și într-un ghid: refuzul, nu un rezultat (gol ori pe jumătate)', () => {
  for (const rau of [NaN, Infinity]) {
    const r = peVectorStrat(src10, g, linie([[10, 30], [30, rau], [60, 30]]), false);
    assert.ok(!r.ok, `pe vector, ${rau}: primit`);
    const a = anvelopaPeStrat(src10, g, linie([[5, 5], [30, rau], [60, 5]]), linie([[5, 40], [60, 40]]), 'lungime');
    assert.ok(!a.ok, `anvelopa, ${rau}: primită, cu ${a.ok ? pline(a.valori) : 0} celule pline`);
  }
});

/** Grila pătrată de L mm cu celula c, stratul liniar x pe o cutie de w × h mm din colț (banda e h). */
function pe(L: number, c: number, w: number, h: number): { g: { nx: number; ny: number; celula: number }; v: Float32Array } {
  const n = Math.round(L / c), gg = { nx: n, ny: n, celula: c }, v = new Float32Array(n * n).fill(NaN);
  for (let j = 0; j < Math.round(h / c); j++) for (let i = 0; i < Math.round(w / c); i++) v[j * n + i] = (i + 0.5) * c;
  return { g: gg, v };
}

test('benzile late, aproape cât raza, pe cercuri de raze diferite și la celule diferite: tura întreagă se primește (22.B↑-5: lipirea nu mai șterge laturile de lângă tăietură)', () => {
  // [raza, celula, banda]: la R 20, laturile aplatizate au ~0,245 mm, deci la c 0,5 ștergerea vârfurilor până la jumătate de
  // celulă le făcea o coardă de 0,49 mm, cu cotitura dublă, iar banda de peste ~32 mm se răsucea lângă ea.
  const cazuri: [number, number, number][] = [[20, 0.5, 32], [20, 0.5, 34], [20, 0.5, 36], [20, 0.5, 38], [20, 0.25, 34], [20, 0.25, 36],
    [5, 0.1, 7], [5, 0.1, 8], [5, 0.25, 6], [5, 0.25, 8], [5, 0.5, 7], [5, 0.5, 8], [40, 0.5, 60], [40, 1, 50], [40, 1, 60], [40, 2, 60]];
  const abateri: string[] = [];
  for (const [R, c, h] of cazuri) {
    const L = 2 * (R + h / 2) + 4, { g: gg, v } = pe(L, c, 20, h);
    for (let k = 0; k < 12; k++) {
      const r = peVectorStrat(v, gg, cerc(L / 2, L / 2, R, (2 * Math.PI * k) / 12 + 0.013, 0), false);
      if (!r.ok) { abateri.push(`R ${R}, c ${c}, banda ${h}, ${30 * k}°: ${r.motiv}`); continue; }
      // Banda plină: aria inelului dintre R ∓ h / 2, în celule, cu cel mult 2 % abatere (marginile).
      const asteptat = (Math.PI * ((R + h / 2) ** 2 - (R - h / 2) ** 2)) / (c * c);
      if (Math.abs(pline(r.valori) - asteptat) > 0.02 * asteptat) abateri.push(`R ${R}, c ${c}, banda ${h}, ${30 * k}°: ${pline(r.valori)} celule din ~${asteptat.toFixed(0)}`);
    }
  }
  assert.deepEqual(abateri.slice(0, 5), [], `${abateri.length} abateri`);
});

test('golurile mici la celulele fine: pragul turii e jumătate de celulă (nu sub golul închis de import, 0,01 mm); un gol peste el, cu capetele benzii suprapuse, se refuză cu motivul capetelor, la toate unghiurile', () => {
  // R 5, banda 4: capetele benzii se taie la ~g / (g / R + pasul aplatizării, π / 128) de cerc, deci la golul de 0,05 pe la 1,45 mm.
  const cazuri: [number, number, boolean][] = [[0.05, 0.02, true], [0.05, 0.05, false], [0.1, 0.04, true], [0.01, 0.009, true]];
  const abateri: string[] = [];
  for (const [c, gol, primit] of cazuri) {
    const { g: gg, v } = pe(16, c, 4, 4);
    let primite = 0, motiv = '';
    for (let k = 0; k < 24; k++) {
      const r = peVectorStrat(v, gg, cerc(8, 8, 5, (2 * Math.PI * k) / 24 + 0.013, gol), false);
      if (r.ok) primite++; else motiv = r.motiv;
    }
    if (primite !== (primit ? 24 : 0)) abateri.push(`c ${c}, golul ${gol}: ${primite} / 24 primite (${motiv})`);
    if (!primit) assert.ok(/capetele căii/.test(motiv), motiv);
  }
  assert.deepEqual(abateri, []);
});

test('un punct nefinit oriunde pe cale (la capăt, al doilea, la mijloc, un bulge, un punct de control al unei cubice): refuzul pe loc, cu motivul lui, pe vector și la anvelopă', () => {
  const sq: [number, number][] = [[30, 30], [50, 30], [50, 50], [30, 50]];
  const cai: [string, Contur][] = [];
  for (const rau of [NaN, Infinity, -Infinity]) {
    cai.push([`capăt (${rau}, 40)`, linie([...sq, [rau, 40]])], [`capăt (30, ${rau})`, linie([...sq, [30, rau]])]);
    cai.push([`al doilea, ${rau}`, linie([[30, 30], [rau, 30], [50, 30], [50, 50], [30, 50], [30, 30]])], [`la mijloc, ${rau}`, linie([[30, 30], [50, 30], [50, rau], [30, 50], [30, 30]])]);
    cai.push([`bulge ${rau}`, { inchis: false, varfuri: [{ p: { x: 20, y: 40 }, s: { tip: 'A', bulge: rau } }, { p: { x: 60, y: 40 }, s: { tip: 'L' } }] }]);
    cai.push([`controlul cubicei, ${rau}`, { inchis: false, varfuri: [{ p: { x: 20, y: 40 }, s: { tip: 'C', c1: { x: rau, y: 50 }, c2: { x: 40, y: 50 } } }, { p: { x: 60, y: 40 }, s: { tip: 'L' } }] }]);
  }
  const t0 = performance.now();
  for (const [ce, c] of cai) {
    const r = peVectorStrat(src10, g, c, false);
    assert.ok(!r.ok && /nefinit/.test(r.motiv), `pe vector, ${ce}: ${r.ok ? `primit, ${pline(r.valori)} celule` : r.motiv}`);
    const a = anvelopaPeStrat(src10, g, c, linie([[10, 70], [70, 70]]), 'lungime');
    assert.ok(!a.ok && /nefinit/.test(a.motiv), `anvelopa, ${ce}: ${a.ok ? `primită, ${pline(a.valori)} celule` : a.motiv}`);
  }
  // Pe loc: cubica cu un control nefinit cobora la adâncimea 24 a aplatizării (secunde, gigaocteți) înaintea refuzului.
  assert.ok(performance.now() - t0 < 2000, `${(performance.now() - t0).toFixed(0)} ms`);
});

test('coordonatele uriașe, finite (1,7·10³⁰⁸, mult în afara documentului): o fâșie cu puncte nefinite din depășire se refuză, nu iese goală', () => {
  // Punctele căii trec de verificarea lor, dar diferențele de ±1,7·10³⁰⁸ depășesc: fâșia pe lungime are puncte nefinite, iar
  // patrulaterele lor s-ar sări pe tăcute (rezultatul, gol). Documentul ține coordonatele în ±10⁷ mm (PLAFON.translatie).
  const M = 1.7e308;
  for (const [ce, jos, sus] of [
    ['jos dus-întors pe ±M', [[-M, 5], [M, 5]], [[5, 40], [60, 40]]],
    ['sus pe ±M', [[5, 5], [60, 5]], [[-M, 40], [M, 40]]],
    ['jos prin (M, M)', [[5, 5], [M, M], [60, 5]], [[5, 40], [60, 40]]],
  ] as [string, [number, number][], [number, number][]][]) {
    const a = anvelopaPeStrat(src10, g, linie(jos), linie(sus), 'lungime');
    assert.ok(!a.ok, `${ce}: primită, cu ${a.ok ? pline(a.valori) : 0} celule pline`);
  }
});

test('testul axelor despărțitoare: axele vin din laturile amândurora, și din cele scurte; atingerea nu e suprapunere', () => {
  const pat = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }];
  // Un romb lângă colț: proiecțiile pe x și pe y se suprapun, dar o latură a rombului îi desparte (deci și axele lui b contează).
  const romb = [{ x: 1.3, y: 0.8 }, { x: 1.8, y: 1.3 }, { x: 1.3, y: 1.8 }, { x: 0.8, y: 1.3 }];
  assert.equal(seSuprapun(pat, romb), false);
  assert.equal(seSuprapun(romb, pat), false);
  // Un dreptunghi de 0,0005 mm înălțime, despărțit de un romb doar pe normala laturilor lui scurte (pe x, cu 0,0002 mm).
  const fir = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 0.0005 }, { x: 0, y: 0.0005 }];
  const varf = [{ x: 1.0002, y: 0.00025 }, { x: 2, y: -0.8 }, { x: 2.8, y: 0 }, { x: 2, y: 0.8 }];
  assert.equal(seSuprapun(fir, varf), false);
  // Suprapuse cu 0,005 mm: da; doar atinse pe o latură comună: nu.
  assert.equal(seSuprapun(pat, pat.map((q) => ({ x: q.x + 0.995, y: q.y }))), true);
  assert.equal(seSuprapun(pat, pat.map((q) => ({ x: q.x + 1, y: q.y }))), false);
});

test('capetele fâșiei, pe geometrie, și la trei patrulatere; și când doar un ghid e închis', () => {
  // Pe vector, banda de 10, trei laturi: ultima (y 39,8 → 40,2) trece cu cel mult 0,2 mm peste prima (banda 25…35), între
  // rândurile de centre (34,75 și 35,25): doar geometria o vede.
  const r = peVectorStrat(src10, g, linie([[10, 30], [60, 30], [60, 40.2], [10, 39.8]]), false);
  assert.ok(!r.ok && /de două ori|capetele/.test(r.motiv), JSON.stringify(r.ok ? 'ok' : r.motiv));
  // La anvelopă, un inel închis (jos, în sens orar, din vârf) și unul deschis, în același sens, care trece de tăietură cu 0,3 mm
  // (peste pragul turii, deci rămâne deschis): J₀ = Jₙ, dar S₀ ≠ Sₙ, iar pana dintre capete (cel mult 0,3 mm, la x 39,8…40,1) nu
  // prinde niciun centru (39,75 și 40,25): tura nu ține doar de J. Inelul deschis aproape se închide, deci merge în sensul desenat
  // (felia 22.B↑-7): desenat în sensul celălalt, fâșia se pliază, ca între două inele închise în sensuri opuse.
  const cx = 40.1, cy = 40, src = stratCutie(0, 39, 0, 19, (x) => x);
  const inchis = cerc(cx, cy, 15, Math.PI / 2, 0, -1);
  const d = 0.3 / 25, deschis = arcuri(cx, cy, 25, Math.PI / 2, Math.PI / 2 - 2 * Math.PI - d, 4);
  const a = anvelopaPeStrat(src, g, inchis, deschis, 'lungime');
  assert.ok(!a.ok && /de două ori|capetele/.test(a.motiv), JSON.stringify(a.ok ? 'ok' : a.motiv));
  // Închis cu linia, inelul trecut de tăietură s-ar întoarce pe el însuși: motivul nu trimite la „Închide” (felia 22.B↑-7).
  assert.ok(!a.ok && !/Închide/.test(a.motiv), JSON.stringify(a.ok ? 'ok' : a.motiv));
  const opus = anvelopaPeStrat(src, g, inchis, arcuri(cx, cy, 25, Math.PI / 2, Math.PI / 2 + 2 * Math.PI + d, 4), 'lungime');
  assert.ok(!opus.ok && /^fâșia se pliază/.test(opus.motiv), JSON.stringify(opus.ok ? 'ok' : opus.motiv));
  // La anvelopă, pragul turii e tot jumătate de celulă: un inel pătrat (jos) cu golul de 0,24 face tura, cu 0,3 și 0,4 rămâne
  // deschis, iar între capetele fâșiei (latura de la (30, 30) la (20, 25) a inelului de sus, închis) rămâne o pană goală, cu
  // centrul (29,25, 29,75) în ea; capetele nu se suprapun (laturile de capăt se despart), deci nu e refuz.
  const sus = linie([[20, 25], [60, 25], [60, 60], [20, 60], [20, 25]]), la = (v: Float32Array): number => v[Math.floor(29.75 / 0.5) * g.nx + Math.floor(29.25 / 0.5)]!;
  for (const [gol, tura] of [[0.24, true], [0.3, false], [0.4, false]] as const) {
    const s1 = anvelopaPeStrat(src, g, linie([[30, 30], [50, 30], [50, 50], [30, 50], [30, 30 + gol]]), sus, 'lungime');
    if (!s1.ok) assert.fail(`${gol}: ${s1.motiv}`);
    assert.equal(la(s1.valori) === la(s1.valori), tura, `${gol}: celula din pană, ${tura ? 'plină' : 'goală'}`);
  }
});

// ---- Felia 22.B↑-6 ----

test('banda lată pe un cerc cu golul de la o zecime până la pragul turii: primită și plină, nu pliată (22.B↑-6: reluată cu linia de închidere, apoi ca o cale deschisă)', () => {
  // La R 20 cu banda 36, marginea dinăuntru are raza 2: mutarea capătului în început strâmbă colțul de lângă cusătură și pliază
  // banda. Reluată închisă cu linia dintre capăt și început (ca de „Închide”): inelul plin, fără nicio celulă goală înăuntru;
  // unde și aceea se pliază, ca o cale deschisă, cum era înainte de tură: cu pana golului goală (cel mult de trei ori pana de pe
  // hârtie, g / R · ((R + h / 2)² − (R − h / 2)²) / 2, în celule, plus câteva pe margini).
  // [raza, celula, banda, golurile închise cu linia, golurile rămase deschise]
  const cazuri: [number, number, number, number[], number[]][] = [[20, 0.5, 34, [0.1, 0.2, 0.24], []], [20, 0.5, 36, [0.1, 0.24], [0.2]],
    [20, 0.5, 38, [0.24], [0.1, 0.2]], [5, 0.25, 9, [0.12], [0.06]], [2, 0.5, 3, [0.2], [0.24]]];
  for (const [R, c, h, cuLinie, deschise] of cazuri) {
    const L = Math.max(2 * (R + h / 2) + 4, 24), o = L / 2, { g: gg, v } = pe(L, c, 20, h), aria = (Math.PI * ((R + h / 2) ** 2 - (R - h / 2) ** 2)) / (c * c);
    const goale = (z: Float32Array): number => {
      let n = 0;
      for (let j = 0; j < gg.ny; j++) {
        for (let i = 0; i < gg.nx; i++) {
          const r = Math.hypot((i + 0.5) * c - o, (j + 0.5) * c - o);
          if (r > R - h / 2 + c && r < R + h / 2 - c && z[j * gg.nx + i] !== z[j * gg.nx + i]) n++;
        }
      }
      return n;
    };
    for (const gol of [...cuLinie, ...deschise]) {
      const pana = ((gol / R) * ((R + h / 2) ** 2 - (R - h / 2) ** 2)) / 2 / (c * c);
      for (let k = 0; k < 12; k++) {
        // Ultimul vârf poartă un arc (nefolosit de o cale deschisă): linia de închidere e o linie, nu arcul lui.
        const cc = cerc(o, o, R, (2 * Math.PI * k) / 12 + 0.0137, gol), z = cc.varfuri[cc.varfuri.length - 1]!;
        const r = peVectorStrat(v, gg, { ...cc, varfuri: [...cc.varfuri.slice(0, -1), { ...z, s: { tip: 'A', bulge: 1 } }] }, false);
        assert.ok(r.ok, `R ${R}, c ${c}, banda ${h}, golul ${gol}, unghiul ${k}: ${r.ok ? '' : r.motiv}`);
        assert.ok(Math.abs(pline(r.valori) / aria - 1) < 0.025, `R ${R}, banda ${h}, golul ${gol}: ${pline(r.valori)} celule, inelul ${aria.toFixed(0)}`);
        const n = goale(r.valori);
        if (cuLinie.includes(gol)) assert.equal(n, 0, `R ${R}, banda ${h}, golul ${gol}, ${k}: ${n} celule goale în inel`);
        else assert.ok(n <= 3 * pana + 4, `R ${R}, banda ${h}, golul ${gol}, ${k}: ${n} celule goale, pana ${pana.toFixed(1)}`);
      }
    }
  }
});

test('o cale închisă (un cerc, o cale închisă cu „Închide”) e o tură întreagă, pe vector și la anvelopă (22.B↑-6)', () => {
  const inchis = (c: Contur): Contur => ({ inchis: true, varfuri: c.varfuri.slice(0, -1) });
  // Cercul din două arce, închis (fără vârful de capăt), și pătratul închis: ca o tură întreagă, plini.
  for (let k = 0; k < 12; k++) {
    const c = inchis(cerc(40, 40, 15, (2 * Math.PI * k) / 12 + 0.0137, 0));
    const r = peVectorStrat(src10, g, c, false), aria = (Math.PI * (20 * 20 - 10 * 10)) / 0.25;
    assert.ok(r.ok && Math.abs(pline(r.valori) / aria - 1) < 0.01, `cercul închis, ${k}: ${r.ok ? pline(r.valori) : r.motiv}`);
  }
  const p = polilinie({ inchis: true, varfuri: linie([[30, 30], [50, 30], [50, 50], [30, 50]]).varfuri }, TOLERANTA_GHID);
  assert.deepEqual(p, [{ x: 30, y: 30 }, { x: 50, y: 30 }, { x: 50, y: 50 }, { x: 30, y: 50 }, { x: 30, y: 30 }]);
  const q = peVectorStrat(src10, g, { inchis: true, varfuri: linie([[30, 30], [50, 30], [50, 50], [30, 50]]).varfuri }, false);
  assert.ok(q.ok && pline(q.valori) === 80 * 10 * 4, `pătratul închis: ${q.ok ? pline(q.valori) : q.motiv}`);
  // „Închide” din Verifică vectorii, cu golul peste toleranța lui: ultimul vârf rămâne, iar segmentul lui e linia de închidere.
  const deschis = cerc(40, 40, 15, 0.3, 0.2), cuInchide: Contur = { inchis: true, varfuri: [...deschis.varfuri.slice(0, -1), { ...deschis.varfuri[deschis.varfuri.length - 1]!, s: { tip: 'L' } }] };
  const ri = peVectorStrat(src10, g, cuInchide, false);
  assert.ok(ri.ok && Math.abs(pline(ri.valori) / ((Math.PI * 300) / 0.25) - 1) < 0.01, `calea închisă cu „Închide”: ${ri.ok ? pline(ri.valori) : ri.motiv}`);
  // La anvelopă: două cercuri închise, concentrice, în același sens: jos e cel din dreapta sensului (cel mare, trigonometric).
  const a = anvelopaPeStrat(src10, g, inchis(cerc(40, 40, 10, 0.2, 0)), inchis(cerc(40, 40, 20, 0.2, 0)), 'lungime');
  assert.ok(a.ok && Math.abs(pline(a.valori) / ((Math.PI * 300) / 0.25) - 1) < 0.01, `anvelopa, cercurile închise: ${a.ok ? pline(a.valori) : a.motiv}`);
});

test('capătul dus puțin peste început (până la pragul turii): tura întreagă, plină, cu stratul întins pe tura adevărată; peste prag, refuzul suprapunerii (22.B↑-6)', () => {
  // Stratul e x (0,25 … 19,75 pe centrele celulelor), deci pe tură celula de la unghiul θ de la început ia 20 · θ / 2π. Ca o cale
  // deschisă (capătul trecut rămas), stratul s-ar întinde pe tura plus bucata trecută: 20 · θ · R / (2πR + δ), cu 0,05 mai puțin
  // la δ = 0,15, pe la jumătatea turii. La δ = 0,24, la unele unghiuri ultimul vârf rămas dinaintea începutului e la câteva
  // sutimi de el, deci tura tot se pliază lângă cusătură: atunci calea deschisă, ca pe `main` (stratul întins și pe bucata trecută).
  const { g: gg, v } = pe(80, 0.5, 20, 4), aria = (Math.PI * (7 * 7 - 3 * 3)) / 0.25;
  for (const [peste, primita] of [[0.05, true], [0.15, true], [0.24, true], [0.4, false]] as const) {
    for (let k = 0; k < 12; k++) {
      const a0 = (2 * Math.PI * k) / 12 + 0.0137, c = arcuri(40, 40, 5, a0, a0 + 2 * Math.PI + peste / 5, 4);
      const r = peVectorStrat(v, gg, c, false);
      if (!primita) { assert.ok(!r.ok && /de două ori/.test(r.motiv), `trecut cu ${peste}, ${k}: ${r.ok ? 'primit' : r.motiv}`); continue; }
      assert.ok(r.ok && Math.abs(pline(r.valori) / aria - 1) < 0.02, `trecut cu ${peste}, ${k}: ${r.ok ? pline(r.valori) : r.motiv}`);
      if (peste > 0.2) continue;
      let rea = 0, judecate = 0;
      for (let j = 0; j < gg.ny; j++) {
        for (let i = 0; i < gg.nx; i++) {
          const x = (i + 0.5) * 0.5 - 40, y = (j + 0.5) * 0.5 - 40, raza = Math.hypot(x, y);
          if (raza < 4 || raza > 6) continue;
          let th = Math.atan2(y, x) - a0;
          th -= 2 * Math.PI * Math.floor(th / (2 * Math.PI));
          if (th < 1 || th > 2 * Math.PI - 1) continue;
          judecate++;
          if (!(Math.abs(r.valori[j * gg.nx + i]! - (20 * th) / (2 * Math.PI)) < 0.03)) rea++;
        }
      }
      assert.ok(judecate > 100 && rea === 0, `trecut cu ${peste}, ${k}: ${rea} din ${judecate} celule nu iau stratul pe tura adevărată`);
    }
  }
});

test('o cale închisă cu vârfuri lipite de început la cusătură (un capăt dublat la închidere): pleacă, iar tura e plină (22.B↑-6)', () => {
  const sq: [number, number][] = [[30, 30], [50, 30], [50, 50], [30, 50]];
  for (const lipite of [[[30.0004, 29.9997]], [[30.0003, 30.0004], [30.0006, 29.9998]]] as [number, number][][]) {
    const r = peVectorStrat(src10, g, { inchis: true, varfuri: linie([...sq, ...lipite]).varfuri }, false);
    assert.ok(r.ok && pline(r.valori) === 3200, `capătul ${JSON.stringify(lipite)}: ${r.ok ? pline(r.valori) : r.motiv}`);
    const d = peVectorStrat(src10, g, { inchis: true, varfuri: linie([sq[0]!, ...lipite.slice().reverse(), ...sq.slice(1)]).varfuri }, false);
    assert.ok(d.ok && pline(d.valori) === 3200, `după început ${JSON.stringify(lipite)}: ${d.ok ? pline(d.valori) : d.motiv}`);
  }
});

test('motivul capetelor doar cu capetele căii la cel mult pragul lui „Închide” (1 mm); mai departe, al suprapunerii (22.B↑-6)', () => {
  // Pătratul cu capătul pe latura de început, la d de el: capetele benzii (banda 10) se suprapun la fiecare d de mai jos.
  for (const [d, motiv] of [[0.5, /^capetele căii/], [0.9, /^capetele căii/], [1.2, /^fâșia trece de două ori/], [3, /^fâșia trece de două ori/]] as const) {
    const r = peVectorStrat(src10, g, linie([[30, 30], [60, 30], [60, 60], [30, 60], [30, 30 + d]]), false);
    assert.ok(!r.ok && motiv.test(r.motiv), `d ${d}: ${r.ok ? 'primit' : r.motiv}`);
  }
});

test('pragul turii nu coboară sub 0,01 mm, golul închis de import: la celula de 0,01, golul 0,009 e o tură plină, 0,018 nu (22.B↑-6)', () => {
  // R 1, banda 0,1: capetele benzii unei căi deschise nu se ating (se depărtează), deci calea e primită, cu pana golului goală.
  const { g: gg, v } = pe(3, 0.01, 1, 0.1);
  for (const [gol, plinaPana] of [[0.009, true], [0.018, false]] as const) {
    for (const a0 of [0.3, 1.9, 4.1]) {
      const r = peVectorStrat(v, gg, cerc(1.5, 1.5, 1, a0, gol), false);
      assert.ok(r.ok, `golul ${gol}, ${a0}: ${r.ok ? '' : r.motiv}`);
      // Celula de pe cerc, la mijlocul golului (dinaintea începutului, pe unghiul a0 − gol / 2).
      const x = 1.5 + Math.cos(a0 - gol / 2), y = 1.5 + Math.sin(a0 - gol / 2), z = r.valori[Math.floor(y / 0.01) * gg.nx + Math.floor(x / 0.01)]!;
      assert.equal(z === z, plinaPana, `golul ${gol}, ${a0}: celula din pană ${z}`);
    }
  }
});

test('trei vârfuri lipite de început la capăt, pe direcții diferite: pleacă toate, iar tura e plină (22.B↑-6)', () => {
  const r = peVectorStrat(src10, g, linie([[30, 30], [50, 30], [50, 50], [30, 50], [30, 30], [30.0008, 30.0003], [30.0004, 29.9999], [30.0002, 30.0001]]), false);
  assert.ok(r.ok && pline(r.valori) === 3200, `trei vârfuri lipite: ${r.ok ? pline(r.valori) : r.motiv}`);
});

test('controlul c2 nefinit al unei cubice: refuzul pe loc, nu secunde și gigaocteți (22.B↑-6)', () => {
  for (const rau of [NaN, Infinity]) {
    for (const c2 of [{ x: 40, y: rau }, { x: rau, y: 50 }]) {
      const t0 = performance.now();
      const r = peVectorStrat(src10, g, { inchis: false, varfuri: [{ p: { x: 20, y: 40 }, s: { tip: 'C', c1: { x: 30, y: 50 }, c2 } }, { p: { x: 60, y: 40 }, s: { tip: 'L' } }] }, false);
      assert.ok(!r.ok && /nefinit/.test(r.motiv), `c2 ${JSON.stringify(c2)}: ${r.ok ? 'primit' : r.motiv}`);
      assert.ok(performance.now() - t0 < 500, `${(performance.now() - t0).toFixed(0)} ms`);
    }
  }
});

test('o cubică cu controalele coliniare dincolo de coardă se aplatizează până la ele și înapoi: nu o linie de 2 puncte; pe vector, pliul (22.B↑-6)', () => {
  // x(t) = 20 (1 − t)³ + 70 · 3t (1 − t)² + 80 · 3t² (1 − t) + 60 t³, pe y = 40: merge până la x ≈ 70,5, apoi se întoarce la 60.
  const c: Contur = { inchis: false, varfuri: [{ p: { x: 20, y: 40 }, s: { tip: 'C', c1: { x: 70, y: 40 }, c2: { x: 80, y: 40 } } }, { p: { x: 60, y: 40 }, s: { tip: 'L' } }] };
  const p = polilinie(c, TOLERANTA_GHID);
  if (!p) assert.fail('cubica');
  let xm = -Infinity;
  for (let s = 0; s <= 100000; s++) { const t = s / 100000, u = 1 - t; xm = Math.max(xm, 20 * u * u * u + 210 * t * u * u + 240 * t * t * u + 60 * t * t * t); }
  const xp = Math.max(...p.map((q) => q.x));
  assert.ok(p.length > 2 && Math.abs(xp - xm) <= TOLERANTA_GHID, `polilinia: ${p.length} puncte, x maxim ${xp}, pe hârtie ${xm}`);
  const r = peVectorStrat(src10, g, c, false);
  assert.ok(!r.ok && /se pliază/.test(r.motiv), `pe vector: ${r.ok ? 'primit' : r.motiv}`);
});

test('pătratul pornit la d după un colț, cu banda mai lată decât 2 · d: motivul pliului spune latura scurtă de lângă colț (22.B↑-6)', () => {
  for (const d of [0.002, 0.1, 3]) {
    const r = peVectorStrat(src10, g, linie([[30 + d, 30], [50, 30], [50, 50], [30, 50], [30, 30], [30 + d, 30]]), false);
    assert.ok(!r.ok && /latură de lângă un colț/.test(r.motiv), `d ${d}: ${r.ok ? 'primit' : r.motiv}`);
  }
});

// ---- Felia 22.B↑-7 ----

/** Grila pătrată de L mm cu celula c și stratul f(x, y) pe o cutie de w × h mm din colț (banda e h). */
function peF(L: number, c: number, w: number, h: number, f: (x: number, y: number) => number): { g: { nx: number; ny: number; celula: number }; v: Float32Array } {
  const n = Math.round(L / c), gg = { nx: n, ny: n, celula: c }, v = new Float32Array(n * n).fill(NaN);
  for (let j = 0; j < Math.round(h / c); j++) for (let i = 0; i < Math.round(w / c); i++) v[j * n + i] = f((i + 0.5) * c, (j + 0.5) * c);
  return { g: gg, v };
}
/** Media stratului `z` pe celulele din inelul de centru (o, o), dinăuntrul razei r0 (ori, cu `afara`, de peste ea). */
function media(z: Float32Array, gg: { nx: number; ny: number; celula: number }, o: number, r0: number, afara: boolean, r1 = Infinity): number {
  let s = 0, n = 0;
  for (let j = 0; j < gg.ny; j++) {
    for (let i = 0; i < gg.nx; i++) {
      const w = z[j * gg.nx + i]!, r = Math.hypot((i + 0.5) * gg.celula - o, (j + 0.5) * gg.celula - o);
      if (w === w && (afara ? r > r0 && r < r1 : r < r0)) { s += w; n++; }
    }
  }
  return n > 0 ? s / n : NaN;
}

test('treapta a treia (calea deschisă, după o tură care se pliază) și capătul dus peste început păstrează sensul desenat: sus la stânga căii, stratul pornit pe drumul desenat, la toate unghiurile (22.B↑-7)', () => {
  // Stratul de-a curmezișul benzii (valoarea e y, 0 … h) și de-a lungul ei (valoarea e x, 0 … 20). Cercul trigonometric: stânga e
  // înăuntru, deci sus (y mare) e înăuntru; la 90° de început (un sfert din drum) stratul e la x ≈ 5, la 270° la x ≈ 15. Orar, pe
  // dos. [raza, celula, banda, golul, sensul]: cele de la R 20 cu banda 36 și 38 cad pe treapta a treia, cea cu banda 30 pe prima.
  const cazuri: [number, number, number, number, 1 | -1][] = [[20, 0.5, 36, 0.2, 1], [20, 0.5, 38, 0.1, 1], [20, 0.5, 36, 0.2, -1], [20, 0.5, 38, 0.1, -1],
    [20, 0.5, 30, 0.2, 1], [5, 0.25, 9, 0.06, 1]];
  const abateri: string[] = [];
  for (const [R, c, h, gol, sens] of cazuri) {
    const L = Math.max(2 * (R + h / 2) + 4, 24), o = L / 2, y = peF(L, c, 20, h, (_x, yy) => yy), x = peF(L, c, 20, h, (xx) => xx);
    for (let k = 0; k < 12; k++) {
      const a0 = (2 * Math.PI * k) / 12 + 0.0137, cc = cerc(o, o, R, a0, gol, sens), nume = `R ${R}, banda ${h}, golul ${gol}, sensul ${sens}, ${k}`;
      const ry = peVectorStrat(y.v, y.g, cc, false), rx = peVectorStrat(x.v, x.g, cc, false);
      if (!ry.ok || !rx.ok) { abateri.push(`${nume}: ${ry.ok ? '' : ry.motiv}${rx.ok ? '' : rx.motiv}`); continue; }
      const inauntru = media(ry.valori, y.g, o, R - h / 4, false), afara = media(ry.valori, y.g, o, R + h / 4, true);
      if (sens === 1 ? !(inauntru > afara) : !(inauntru < afara)) abateri.push(`${nume}: înăuntru ${inauntru.toFixed(1)}, afară ${afara.toFixed(1)}`);
      const la = (t: number): number => { const px = o + R * Math.cos(a0 + sens * t), py = o + R * Math.sin(a0 + sens * t); return rx.valori[Math.floor(py / c) * x.g.nx + Math.floor(px / c)]!; };
      if (!(Math.abs(la(Math.PI / 2) - 5) < 1 && Math.abs(la((3 * Math.PI) / 2) - 15) < 1)) abateri.push(`${nume}: la 90° ${la(Math.PI / 2)}, la 270° ${la((3 * Math.PI) / 2)}`);
    }
  }
  // La celula mare (3,25 mm: pragul turii 1,625), golul de 1,3 mm e tot o tură, dar peste pragul căii aproape închise (1 mm):
  // calea deschisă a treptei a treia se întoarce în sensul desenat doar după primul ei vârf (cazul de la R 20, mărit de 6,5 ori).
  {
    const R = 130, c = 3.25, h = 234, L = 2 * (R + h / 2) + 26, o = L / 2, y = peF(L, c, 20, h, (_x, yy) => yy);
    for (let k = 0; k < 12; k++) {
      const r = peVectorStrat(y.v, y.g, cerc(o, o, R, (2 * Math.PI * k) / 12 + 0.0137, 1.3), false);
      if (!r.ok) { abateri.push(`celula 3,25, ${k}: ${r.motiv}`); continue; }
      const inauntru = media(r.valori, y.g, o, R - h / 4, false), afara = media(r.valori, y.g, o, R + h / 4, true);
      if (!(inauntru > afara)) abateri.push(`celula 3,25, ${k}: înăuntru ${inauntru.toFixed(1)}, afară ${afara.toFixed(1)}`);
    }
  }
  // Capătul dus 0,22 … 0,24 peste început (R 5, banda 4): tura, ori, unde se pliază, calea deschisă; oricum, sus înăuntru.
  const y4 = peF(80, 0.5, 20, 4, (_x, yy) => yy);
  for (const peste of [0.2, 0.22, 0.24]) {
    for (let k = 0; k < 24; k++) {
      const a0 = (2 * Math.PI * k) / 24 + 0.0137, r = peVectorStrat(y4.v, y4.g, arcuri(40, 40, 5, a0, a0 + 2 * Math.PI + peste / 5, 4), false);
      if (!r.ok) { abateri.push(`peste ${peste}, ${k}: ${r.motiv}`); continue; }
      const inauntru = media(r.valori, y4.g, 40, 4.5, false), afara = media(r.valori, y4.g, 40, 5.5, true);
      if (!(inauntru > afara)) abateri.push(`peste ${peste}, ${k}: înăuntru ${inauntru.toFixed(2)}, afară ${afara.toFixed(2)}`);
    }
  }
  assert.deepEqual(abateri, []);
});

test('anvelopa pe inele deschise, cu golul peste pragul turii (0,3 … 0,9 mm): sensul desenat, primită la toate cele 24 de unghiuri, jos e inelul din dreapta sensului, oricum ar fi alese (22.B↑-7)', () => {
  const n = 200, gg = { nx: n, ny: n, celula: 0.5 }, v = new Float32Array(n * n).fill(NaN);
  for (let j = 0; j < 20; j++) for (let i = 0; i < 40; i++) v[j * n + i] = (j + 0.5) * 0.5;
  const abateri: string[] = [];
  for (const [r1, r2, gol] of [[10, 20, 0.3], [5, 30, 0.6], [10, 20, 0.9], [8, 14, 0.5]] as const) {
    for (const sens of [1, -1] as const) {
      for (let k = 0; k < 24; k++) {
        const a0 = (2 * Math.PI * k) / 24 + 0.0137, i = cerc(50, 50, r1, a0, gol, sens), e = cerc(50, 50, r2, a0, gol, sens);
        for (const [a, b] of [[i, e], [e, i]] as const) {
          const r = anvelopaPeStrat(v, gg, a, b, 'lungime');
          if (!r.ok) { abateri.push(`${r1}/${r2}, golul ${gol}, sensul ${sens}, ${k}: ${r.motiv}`); continue; }
          // Lângă inelul mic (la 1 mm de el, pe partea opusă începutului): sus (y mare) la sensul trigonometric, jos la cel orar.
          const x = 50 + (r1 + 1) * Math.cos(a0 + Math.PI), y = 50 + (r1 + 1) * Math.sin(a0 + Math.PI), z = r.valori[Math.floor(y / 0.5) * n + Math.floor(x / 0.5)]!;
          if (sens === 1 ? !(z > 5) : !(z < 5)) abateri.push(`${r1}/${r2}, golul ${gol}, sensul ${sens}, ${k}: lângă inelul mic ${z}`);
        }
      }
    }
  }
  // Inele mici departe de originea grilei (la ~190 mm): aria unui inel deschis se socotește închis cu latura dintre capăt și
  // început; fără ea, termenul lipsă (de ordinul distanței la origine · golul) întoarce semnul ori ordinea ariilor.
  const N = 400, g4 = { nx: N, ny: N, celula: 0.5 }, v4 = new Float32Array(N * N).fill(NaN);
  for (let j = 0; j < 20; j++) for (let i = 0; i < 40; i++) v4[j * N + i] = (j + 0.5) * 0.5;
  for (const [r1, r2, gol, cx] of [[3, 6, 0.8, 180], [2, 5, 0.9, 190], [4, 7, 0.6, 150]] as const) {
    for (const sens of [1, -1] as const) {
      for (let k = 0; k < 24; k++) {
        const a0 = (2 * Math.PI * k) / 24 + 0.0137, r = anvelopaPeStrat(v4, g4, cerc(cx, cx, r1, a0, gol, sens), cerc(cx, cx, r2, a0, gol, sens), 'lungime');
        if (!r.ok) { abateri.push(`${r1}/${r2} la ${cx}, sensul ${sens}, ${k}: ${r.motiv}`); continue; }
        const x = cx + (r1 + 0.7) * Math.cos(a0 + Math.PI), y = cx + (r1 + 0.7) * Math.sin(a0 + Math.PI), z = r.valori[Math.floor(y / 0.5) * N + Math.floor(x / 0.5)]!;
        if (sens === 1 ? !(z > 5) : !(z < 5)) abateri.push(`${r1}/${r2} la ${cx}, sensul ${sens}, ${k}: lângă inelul mic ${z}`);
      }
    }
  }
  assert.deepEqual(abateri.slice(0, 6), [], `${abateri.length} abateri`);
});

test('„Închide” nu mai e o fundătură: o cale deschisă primită ori refuzată cu trimiterea la „Închide” e primită închisă; închisă și refuzată, motivul nu mai trimite acolo; fără cifra pragului (22.B↑-7)', () => {
  // Calea închisă cu „Închide” (golul peste toleranța lui): ultimul vârf rămâne, iar segmentul lui e linia de închidere. Latura de
  // închidere, sub pragul lui „Închide”, pliază banda lată; tura (latura scoasă) ori calea deschisă cu fereastra cusăturii, nu.
  const inchide = (c: Contur): Contur => ({ inchis: true, varfuri: [...c.varfuri.slice(0, -1), { ...c.varfuri[c.varfuri.length - 1]!, s: { tip: 'L' } }] });
  const abateri: string[] = [];
  const primiteInchise = new Map<string, number>();
  for (const [R, c, h] of [[20, 0.5, 36], [20, 0.5, 34], [20, 0.5, 30], [5, 0.25, 9], [2, 0.5, 3]] as const) {
    const L = Math.max(2 * (R + h / 2) + 4, 24), o = L / 2, { g: gg, v } = pe(L, c, 20, h);
    for (const gol of [0.3, 0.5, 0.8, 1]) {
      let primite = 0;
      for (let k = 0; k < 12; k++) {
        const cc = cerc(o, o, R, (2 * Math.PI * k) / 12 + 0.0137, gol), nume = `R ${R}, banda ${h}, golul ${gol}, ${k}`;
        const rd = peVectorStrat(v, gg, cc, false), ri = peVectorStrat(v, gg, inchide(cc), false);
        if (ri.ok) primite++;
        if (rd.ok && !ri.ok) abateri.push(`${nume}: deschisă primită, închisă refuzată (${ri.motiv})`);
        if (!rd.ok && /Închide/.test(rd.motiv) && !ri.ok) abateri.push(`${nume}: trimite la „Închide”, dar închisă e refuzată (${ri.motiv})`);
        if (!ri.ok && /Închide/.test(ri.motiv)) abateri.push(`${nume}: închisă și refuzată, tot trimite la „Închide”`);
        for (const r of [rd, ri]) if (!r.ok && /^capetele/.test(r.motiv) && /\d/.test(r.motiv)) abateri.push(`${nume}: motivul capetelor cu o cifră (${r.motiv})`);
      }
      primiteInchise.set(`${R}/${h}/${gol}`, primite);
    }
  }
  assert.deepEqual(abateri.slice(0, 6), [], `${abateri.length} abateri`);
  // Banda lată de la R 20, cu golul de la 0,5 la 1 mm: închisă, primită la toate unghiurile (înainte: pliul, la toate).
  for (const h of [34, 36]) for (const gol of [0.5, 0.8, 1]) assert.equal(primiteInchise.get(`20/${h}/${gol}`), 12, `R 20, banda ${h}, golul ${gol}`);
});

test('proba negativă a treptei a treia: lacrima cu vârful de 20 … 36° și golul de 0,02 sau 0,1 se refuză (fereastra cusăturii nu primește o fâșie care trece de două ori); cu vârful de 40 și 60°, primită (22.B↑-7)', () => {
  // Lacrima: vârful T, o linie spre P1, arcul de peste cerc (raza 10) până la P2, linia înapoi spre T, oprită la golul dat.
  const lacrima = (grade: number, gol: number): Contur => {
    const rho = 10, C = { x: 40, y: 50 }, al = (grade * Math.PI) / 180, T = { x: C.x, y: C.y - rho / Math.sin(al / 2) };
    const phi = Math.PI / 2 - al / 2, rot = (a: number): { x: number; y: number } => ({ x: C.x + rho * Math.sin(a), y: C.y - rho * Math.cos(a) });
    const P1 = rot(phi), P2 = rot(-phi), dx = T.x - P2.x, dy = T.y - P2.y, d = Math.hypot(dx, dy);
    return { inchis: false, varfuri: [{ p: T, s: { tip: 'L' } }, { p: P1, s: { tip: 'A', bulge: Math.tan((Math.PI + al) / 4) } }, { p: P2, s: { tip: 'L' } }, { p: { x: T.x - (dx / d) * gol, y: T.y - (dy / d) * gol }, s: { tip: 'L' } }] };
  };
  const { g: gg, v } = pe(50, 0.25, 20, 4);
  for (const [grade, primita] of [[20, false], [30, false], [36, false], [40, true], [60, true]] as const) {
    for (const gol of [0.02, 0.1]) {
      const r = peVectorStrat(v, gg, lacrima(grade, gol), false);
      assert.equal(r.ok, primita, `vârful ${grade}°, golul ${gol}: ${r.ok ? `primită, ${pline(r.valori)} celule` : r.motiv}`);
    }
  }
  // Cu golul peste pragul turii (0,3 … 1 mm), capetele benzii se suprapun. Motivul trimite la „Închide” doar unde, închisă cu
  // linia, lacrima e primită (vârful de 40°, 60°); la vârful de 20° și 30°, închisă se pliază, deci motivul n-o mai cere.
  const inchide = (c: Contur): Contur => ({ inchis: true, varfuri: [...c.varfuri.slice(0, -1), { ...c.varfuri[c.varfuri.length - 1]!, s: { tip: 'L' } }] });
  for (const [grade, ajuta] of [[20, false], [30, false], [40, true], [60, true]] as const) {
    for (const gol of [0.3, 0.5, 1]) {
      const r = peVectorStrat(v, gg, lacrima(grade, gol), false), ri = peVectorStrat(v, gg, inchide(lacrima(grade, gol)), false);
      assert.ok(!r.ok && /^capetele căii/.test(r.motiv) && /Închide/.test(r.motiv) === ajuta, `vârful ${grade}°, golul ${gol}: ${r.ok ? 'primită' : r.motiv}`);
      assert.equal(ri.ok, ajuta, `vârful ${grade}°, golul ${gol}, închisă: ${ri.ok ? 'primită' : ri.motiv}`);
    }
  }
});

test('latura de închidere scoasă doar când e o linie (ca de „Închide”): o buclă mică desenată la cusătură (un semicerc) rămâne, deci banda se pliază (22.B↑-7)', () => {
  // Cercul R 15 din (40, 40), din A (unghiul 0) aproape toată tura până la C (la 0,6 mm de A pe cerc), apoi închis cu un semicerc
  // de diametru |CA|, spre afară. Fără el (cum ar fi o linie de închidere), tura ar fi primită; cu el, bucla de rază 0,3 pliază
  // banda de 10.
  const A = { x: 55, y: 40 }, t = -0.6 / 15, C = { x: 40 + 15 * Math.cos(t), y: 40 + 15 * Math.sin(t) }, th = 2 * Math.PI + t;
  const c: Contur = { inchis: true, varfuri: [{ p: A, s: { tip: 'A', bulge: Math.tan(th / 4) } }, { p: C, s: { tip: 'A', bulge: -1 } }] };
  const r = peVectorStrat(src10, g, c, false);
  assert.ok(!r.ok && /se pliază/.test(r.motiv), r.ok ? `primită, ${pline(r.valori)} celule` : r.motiv);
  const cuLinie = peVectorStrat(src10, g, { inchis: true, varfuri: [c.varfuri[0]!, { p: C, s: { tip: 'L' } }] }, false);
  assert.ok(cuLinie.ok, cuLinie.ok ? '' : cuLinie.motiv);
});

test('o cale închisă pornită aproape de un colț (latura de închidere sub 1 mm): tura fără ea, plină; cu latura de 3 mm, pliul cu motivul laturii scurte; o formă mică închisă nu-și pierde latura (22.B↑-7)', () => {
  const inchisa = (pts: [number, number][]): Contur => ({ inchis: true, varfuri: linie(pts).varfuri });
  for (const [d, celule] of [[0.002, 3200], [0.1, 3200], [0.5, 3180], [0.9, 3164]] as const) {
    const r = peVectorStrat(src10, g, inchisa([[30 + d, 30], [50, 30], [50, 50], [30, 50], [30, 30]]), false);
    assert.ok(r.ok && pline(r.valori) === celule, `d ${d}: ${r.ok ? pline(r.valori) : r.motiv}`);
  }
  const r3 = peVectorStrat(src10, g, inchisa([[33, 30], [50, 30], [50, 50], [30, 50], [30, 30]]), false);
  assert.ok(!r3.ok && /latură de lângă un colț/.test(r3.motiv), r3.ok ? 'primit' : r3.motiv);
  // Triunghiul cu laturile de 0,3 … 1 mm, banda de 10: nu e un inel (nu se depărtează de început de două ori cât latura de
  // închidere), deci latura rămâne, iar banda se pliază.
  for (const s of [0.3, 0.5, 1]) {
    const r = peVectorStrat(src10, g, inchisa([[40, 40], [40 + s, 40], [40 + s / 2, 40 + s * 0.866]]), false);
    assert.ok(!r.ok && /se pliază/.test(r.motiv), `triunghiul ${s}: ${r.ok ? `primit, ${pline(r.valori)} celule` : r.motiv}`);
  }
});
