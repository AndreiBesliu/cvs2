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
  // La anvelopă, un inel închis (jos, în sens orar, din vârf) și unul deschis, care trece de tăietură cu 0,3 mm (peste pragul
  // turii, deci rămâne deschis): J₀ = Jₙ, dar S₀ ≠ Sₙ, iar pana dintre capete (cel mult 0,3 mm, la x 39,8…40,1) nu prinde niciun
  // centru (39,75 și 40,25): tura nu ține doar de J.
  const cx = 40.1, cy = 40, src = stratCutie(0, 39, 0, 19, (x) => x);
  const inchis = cerc(cx, cy, 15, Math.PI / 2, 0, -1);
  const d = 0.3 / 25, deschis = arcuri(cx, cy, 25, Math.PI / 2, Math.PI / 2 + 2 * Math.PI + d, 4);
  const a = anvelopaPeStrat(src, g, inchis, deschis, 'lungime');
  assert.ok(!a.ok && /de două ori|capetele/.test(a.motiv), JSON.stringify(a.ok ? 'ok' : a.motiv));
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
