/**
 * Ascunsul de sus al unui model 3D (ADR 0393 §1–§2, felia 21.B↑a): pe linia verticală prin centrul fiecărei celule, aerul de sub
 * suprafața văzută de sus, din numărul de înfășurare (nu din paritate), cu coloanele care nu se închid nejudecate.
 *
 * Valorile pe hârtie (ciuperca, masa, octaedrul, gaura, cutiile suprapuse, cutia întoarsă, foaia deschisă, o muchie și un vârf
 * chiar pe centrul celulei), apoi oracolul independent (`test/oracles/ascunse.ts`) pe rețele la întâmplare și pe corpusul STL,
 * iar oracolul față de volumul dat de `trimesh` (`test/fixtures/model3d/asteptat.json`).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ascunse, ascunseBanda, NEJUDECAT, numereAscunse, PRAG_ASCUNS } from '../../src/model3d/ascunse.ts';
import { campConservativ, grilaModel } from '../../src/model3d/camp.ts';
import { cutieAsezata, pregateste, type Asezare3D } from '../../src/model3d/asezare.ts';
import { citesteFisierModel, formatModel } from '../../src/app/citireModel.ts';
import { ascunseO, coloanaO, type ColoanaO } from '../oracles/ascunse.ts';
import { asazaO } from '../oracles/model3d.ts';

type P = readonly [number, number, number];

/** O cutie închisă, cu normalele în afară (12 triunghiuri). */
function cutie(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): number[] {
  const p: P[] = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]];
  const fete = [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]] as const;
  const t: number[] = [];
  for (const [a, b, c, d] of fete) t.push(...p[a]!, ...p[b]!, ...p[c]!, ...p[a]!, ...p[c]!, ...p[d]!);
  return t;
}

/** Octaedrul cu centrul (cx, cy, r) și „raza” r: vârful de jos în (cx, cy, 0), de sus în (cx, cy, 2r). */
function octaedru(cx: number, cy: number, r: number): number[] {
  const T: P = [cx, cy, 2 * r], B: P = [cx, cy, 0];
  const E: P[] = [[cx + r, cy, r], [cx, cy + r, r], [cx - r, cy, r], [cx, cy - r, r]];
  const t: number[] = [];
  for (let k = 0; k < 4; k++) {
    const a = E[k]!, b = E[(k + 1) % 4]!;
    t.push(...T, ...a, ...b, ...B, ...b, ...a);
  }
  return t;
}

/** Aceleași triunghiuri, cu ordinea vârfurilor întoarsă (normalele înăuntru). */
function intoarsa(t: readonly number[]): number[] {
  const r: number[] = [];
  for (let o = 0; o < t.length; o += 9) r.push(...t.slice(o, o + 3), ...t.slice(o + 6, o + 9), ...t.slice(o + 3, o + 6));
  return r;
}

const f32 = (t: readonly number[]): Float32Array => Float32Array.from(t);

/** Valoarea celulei (i, j) a grilei întregi. */
function celula(r: ReturnType<typeof ascunse>, i: number, j: number): number {
  return r.v[j * r.nx + i]!;
}

/** Celula aplicației, ca oracolul: null, 'nejudecat' sau aerul. */
function caOracol(v: number): null | 'nejudecat' | number {
  return Number.isNaN(v) ? null : v === NEJUDECAT ? 'nejudecat' : v;
}

test('ascunsul: o cutie n-are aer; în afara ei, nicio trecere (NaN)', () => {
  const r = ascunse(f32(cutie(0, 0, 0, 10, 10, 10)), {}, 1);
  assert.equal(r.nx, 10);
  assert.equal(r.ny, 10);
  for (const v of r.v) assert.equal(v, 0);
  // O cutie mai mică pe o bază lată, pusă alături: grila e a cutiei comune, iar centrele din afara amândurora sunt NaN.
  const s = ascunse(f32([...cutie(0, 0, 0, 4, 4, 2), ...cutie(6, 6, 0, 10, 10, 2)]), {}, 1);
  assert.ok(Number.isNaN(celula(s, 5, 5)));
  assert.equal(celula(s, 1, 1), 0);
  assert.equal(celula(s, 8, 8), 0);
});

test('ascunsul: sub borul ciupercii, aerul e înălțimea borului; prin picior, nimic (corpurile ating și se suprapun)', () => {
  for (const jos of [8, 7.5]) {
    // Piciorul [4, 6]² × [0, 8] și borul [0, 10]² × [jos, 10]: la jos = 8 se ating, la 7,5 se suprapun cu 0,5 mm.
    const r = ascunse(f32([...cutie(4, 4, 0, 6, 6, 8), ...cutie(0, 0, jos, 10, 10, 10)]), {}, 1);
    for (let j = 0; j < 10; j++) {
      for (let i = 0; i < 10; i++) {
        const picior = i >= 4 && i < 6 && j >= 4 && j < 6;
        assert.ok(Math.abs(celula(r, i, j) - (picior ? 0 : jos)) < 1e-6, `jos ${jos}, celula (${i}, ${j}): ${celula(r, i, j)}`);
      }
    }
    const n = numereAscunse(r.v, 1);
    assert.equal(n.aria, 96, 'inelul de sub bor: 100 − 4 celule');
    assert.ok(Math.abs(n.volum - 96 * jos) < 1e-4);
    assert.equal(n.nejudecate, 0);
  }
});

test('ascunsul: sub tăblia mesei, aerul până jos; prin picioare, nimic', () => {
  const masa = [...cutie(0, 0, 8, 20, 10, 10), ...cutie(0, 0, 0, 2, 2, 8), ...cutie(18, 0, 0, 20, 2, 8), ...cutie(0, 8, 0, 2, 10, 8), ...cutie(18, 8, 0, 20, 10, 8)];
  const r = ascunse(f32(masa), {}, 1);
  assert.equal(r.nx, 20);
  assert.equal(celula(r, 10, 5), 8);
  assert.equal(celula(r, 0, 0), 0);
  assert.equal(celula(r, 19, 9), 0);
  assert.equal(numereAscunse(r.v, 1).aria, 200 - 16);
});

test('ascunsul: octaedrul, aerul de sub jumătatea de jos e |dx| + |dy| (pe hârtie); plinul nu se socotește ca aer', () => {
  const R = 5, c = 0.5, r = ascunse(f32(octaedru(R, R, R)), {}, c);
  let verificate = 0;
  for (let j = 0; j < r.ny; j++) {
    for (let i = 0; i < r.nx; i++) {
      const dx = (i + 0.5) * c - R, dy = (j + 0.5) * c - R, s = Math.abs(dx) + Math.abs(dy), v = celula(r, i, j);
      if (s < R - 1e-9) { assert.ok(Math.abs(v - s) < 1e-5, `(${i}, ${j}): ${v} ≠ ${s}`); verificate++; } else if (s > R + 1e-9) assert.ok(Number.isNaN(v));
    }
  }
  assert.ok(verificate > 150);
});

test('ascunsul: gaura orizontală prin cutie (patru cutii care se ating) dă aerul ei; pereții, nimic', () => {
  const t = [...cutie(0, 0, 0, 10, 10, 3), ...cutie(0, 0, 7, 10, 10, 10), ...cutie(0, 0, 3, 10, 4, 7), ...cutie(0, 6, 3, 10, 10, 7)];
  const r = ascunse(f32(t), {}, 1);
  for (let j = 0; j < 10; j++) for (let i = 0; i < 10; i++) assert.equal(celula(r, i, j), j === 4 || j === 5 ? 4 : 0, `(${i}, ${j})`);
});

test('ascunsul: o cutie care plutește peste alta lasă aerul dintre ele; două cutii suprapuse nu (suma, nu paritatea)', () => {
  const plutind = ascunse(f32([...cutie(0, 0, 0, 10, 10, 3), ...cutie(0, 0, 6, 10, 10, 10)]), {}, 1);
  for (const v of plutind.v) assert.equal(v, 3);
  const suprapuse = ascunse(f32([...cutie(0, 0, 0, 10, 10, 6), ...cutie(0, 0, 4, 10, 10, 10)]), {}, 1);
  for (const v of suprapuse.v) assert.equal(v, 0);
  // Controlul: paritatea (o trecere da, una nu) ar fi văzut aer între 4 și 6.
  const o = coloanaO(Float64Array.from([...cutie(0, 0, 0, 10, 10, 6), ...cutie(0, 0, 4, 10, 10, 10)]), 5.1, 5.2);
  assert.deepEqual(o, { aer: 0, plin: 10 });
});

test('ascunsul: o rețea întoarsă (normalele înăuntru) se judecă la fel; o foaie deschisă e nejudecată', () => {
  const r = ascunse(f32(intoarsa([...cutie(4, 4, 0, 6, 6, 8), ...cutie(0, 0, 8, 10, 10, 10)])), {}, 1);
  assert.equal(celula(r, 0, 0), 8);
  assert.equal(celula(r, 5, 5), 0);
  const foaie = ascunse(f32([0, 0, 1, 10, 0, 1, 10, 10, 1, 0, 0, 1, 10, 10, 1, 0, 10, 1, 0, 0, 0, 10, 0, 0, 10, 10, 0.5]), {}, 1);
  assert.ok(foaie.v.every((v) => v === NEJUDECAT || Number.isNaN(v)));
  assert.ok(foaie.v.filter((v) => v === NEJUDECAT).length >= 50);
  assert.equal(numereAscunse(foaie.v, 1).nejudecate, foaie.v.filter((v) => v === NEJUDECAT).length);
});

test('ascunsul: o muchie și un vârf chiar pe centrul celulei se trec o singură dată (regula marginii)', () => {
  // Fața de sus a cutiei [0, 10]² × [0, 10], la celula 1: diagonala (0, 0)–(10, 10) trece prin toate centrele (k + ½, k + ½).
  const cub = ascunse(f32(cutie(0, 0, 0, 10, 10, 10)), {}, 1);
  for (const v of cub.v) assert.equal(v, 0, 'diagonala');
  // Fața de sus ca evantai în jurul unui vârf pus pe centrul (5,5; 5,5), iar fața de jos ca evantai în jurul lui (2,5; 7,5).
  const V: P[] = [[0, 0, 0], [10, 0, 0], [10, 10, 0], [0, 10, 0]];
  const evantai = (cx: number, cy: number, z: number, sus: boolean): number[] => {
    const t: number[] = [];
    for (let k = 0; k < 4; k++) {
      const a = V[k]!, b = V[(k + 1) % 4]!;
      if (sus) t.push(cx, cy, z, a[0], a[1], z, b[0], b[1], z); else t.push(cx, cy, z, b[0], b[1], z, a[0], a[1], z);
    }
    return t;
  };
  const pereti = cutie(0, 0, 0, 10, 10, 10).slice(36);
  const r = ascunse(f32([...evantai(5.5, 5.5, 10, true), ...evantai(2.5, 7.5, 0, false), ...pereti]), {}, 1);
  for (const v of r.v) assert.equal(v, 0, 'vârful pe centru');
});

test('ascunsul: așezarea (fața de sus întoarsă) mută borul ciupercii la bază, deci nu mai e nimic ascuns', () => {
  const ciuperca = f32([...cutie(4, 4, 0, 6, 6, 8), ...cutie(0, 0, 8, 10, 10, 10)]);
  const r = ascunse(ciuperca, { fata: 'jos' }, 1);
  for (const v of r.v) assert.equal(v, 0);
  // Cu un unghi liber oarecare, oracolul (care așază singur rețeaua) dă aceleași celule.
  const a: Asezare3D = { unghiuri: [20, 35, 10] }, s = ascunse(ciuperca, a, 0.5), o = ascunseO(asazaO(ciuperca, a).T, 0.5, s.nx, s.ny);
  comparaCuOracolul(s.v, o, 'ciuperca rotită');
});

/** Celulele aplicației față de ale oracolului: aceeași stare, aerul la 1e-5 mm (Float32). */
function comparaCuOracolul(v: ArrayLike<number>, o: readonly ColoanaO[], nume: string): void {
  assert.equal(v.length, o.length, nume);
  let nepotriviri = 0;
  for (let k = 0; k < o.length; k++) {
    const a = caOracol(v[k]!), b = o[k]!;
    const bine = b === null ? a === null : b === 'nejudecat' ? a === 'nejudecat' : typeof a === 'number' && Math.abs(a - b.aer) <= 1e-5 * Math.max(1, b.aer);
    if (!bine) nepotriviri++;
  }
  assert.equal(nepotriviri, 0, `${nume}: ${nepotriviri} celule altfel decât oracolul`);
}

/** Un generator de numere deterministe (Mulberry32). */
function aleator(samanta: number): () => number {
  let s = samanta >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

test('ascunsul: oracolul independent pe rețele la întâmplare (cutii și octaedre care se suprapun, unele întoarse), rotite', () => {
  let celule = 0, aer = 0;
  for (let caz = 0; caz < 40; caz++) {
    const r = aleator(1000 + caz), t: number[] = [];
    const n = 1 + Math.floor(r() * 5);
    for (let k = 0; k < n; k++) {
      const x = r() * 20, y = r() * 20, z = r() * 10, l = 2 + r() * 10, w = 2 + r() * 10, h = 1 + r() * 8;
      t.push(...(r() < 0.6 ? cutie(x, y, z, x + l, y + w, z + h) : octaedru(x + l / 2, y + w / 2, Math.min(l, w) / 2).map((v, q) => (q % 3 === 2 ? v + z : v))));
    }
    const T = f32(caz % 7 === 3 ? intoarsa(t) : t);
    const a: Asezare3D = caz % 3 === 0 ? {} : { unghiuri: [r() * 40 - 20, r() * 40 - 20, r() * 360] };
    const c = 0.3 + r() * 0.9, s = ascunse(T, a, c), o = ascunseO(asazaO(T, a).T, c, s.nx, s.ny);
    comparaCuOracolul(s.v, o, `cazul ${caz}`);
    celule += s.v.length;
    aer += s.v.filter((v) => v > PRAG_ASCUNS).length;
  }
  assert.ok(celule > 20_000 && aer > 1000, `${celule} celule, ${aer} cu aer`);
});

test('ascunsul: o bandă de rânduri e chiar rândurile ei din grila întreagă', () => {
  const T = f32([...cutie(4, 4, 0, 6, 6, 8), ...cutie(0, 0, 7.5, 10, 10, 10), ...octaedru(12, 5, 4)]);
  const a: Asezare3D = { unghiuri: [0, 0, 30] }, c = 0.4, tot = ascunse(T, a, c);
  const p = pregateste(a), cut = cutieAsezata(T, p);
  for (const [j0, j1] of [[0, 7], [7, 20], [20, tot.ny]] as const) {
    const b = ascunseBanda(T, p, cut.min, c, tot.nx, j0, j1);
    assert.equal(b.length, tot.nx * (j1 - j0));
    for (let k = 0; k < b.length; k++) assert.ok(Object.is(b[k], tot.v[j0 * tot.nx + k]) || b[k] === tot.v[j0 * tot.nx + k], `banda ${j0}–${j1}, ${k}`);
  }
});

test('ascunsul: grila e a câmpului conservativ (aceeași celulă, aceeași așezare); aerul e 0 sub o suprafață fără streașină', () => {
  const T = f32([...cutie(0, 0, 0, 10, 7, 5), ...octaedru(14, 3, 3)]);
  for (const a of [{}, { unghiuri: [10, 0, 25] }] as Asezare3D[]) {
    const c = 0.7, s = ascunse(T, a, c), camp = campConservativ(T, a, c);
    assert.equal(s.nx, camp.nx);
    assert.equal(s.ny, camp.ny);
    assert.deepEqual(grilaModel(cutieAsezata(T, pregateste(a)).marime, c), { nx: s.nx, ny: s.ny });
    // Unde linia prin centru atinge rețeaua, câmpul (maximul pe pătrat) e și el plin.
    for (let k = 0; k < s.v.length; k++) if (!Number.isNaN(s.v[k]!)) assert.ok(!Number.isNaN(camp.v[k]!), `celula ${k}`);
  }
});

// ── Corpusul STL (scris de test/oracles-py/model3d_corpus.py, cu trimesh ca martor) ───────────────────────────────────────

type Fisier = { nume: string; martor?: { volum: number }; hartie: { volum?: number } };
const DOSAR = new URL('../fixtures/model3d/', import.meta.url);
const ASTEPTAT = JSON.parse(readFileSync(new URL('asteptat.json', DOSAR), 'utf8')) as { fisiere: Fisier[] };
/** Fișierele închise, cu corpuri care nu se suprapun: volumul lui trimesh e volumul plinului. */
const INCHISE = ['cub.stl', 'cub-ascii.stl', 'tetraedru-solid-binar.stl', 'tetraedru-crlf.stl', 'semisfera.stl', 'inch.stl', 'cub.obj', 'tetraedru-negativ.obj', 'cub.3mf', 'inch.3mf', 'productie.3mf'];

async function citeste(nume: string) {
  const f = formatModel(nume);
  assert.ok(f !== null && f !== 'cvd', nume);
  const r = await citesteFisierModel(f, new Uint8Array(readFileSync(new URL(nume, DOSAR))));
  assert.ok(r.ok, nume);
  return r;
}

test('ascunsul pe corpusul STL: aplicația ca oracolul, iar plinul oracolului ca volumul lui trimesh (fișierele închise)', async () => {
  let fisiere = 0;
  for (const f of ASTEPTAT.fisiere) {
    if (!INCHISE.includes(f.nume)) continue;
    const r = await citeste(f.nume), a: Asezare3D = {}, asezat = asazaO(r.T, a);
    const L = Math.max(asezat.marime[0], asezat.marime[1]), c = L / 60;
    const s = ascunse(r.T, a, c), o = ascunseO(asezat.T, c, s.nx, s.ny);
    comparaCuOracolul(s.v, o, f.nume);
    let plin = 0, aer = 0;
    for (const x of o) if (x !== null && x !== 'nejudecat') { plin += x.plin * c * c; aer += x.aer; }
    // Rețeaua citită e în mm (3MF-ul în inch e scalat la citire), la fel volumul scris de corpus.
    const volum = f.martor!.volum;
    assert.ok(Math.abs(plin - volum) <= 0.03 * volum, `${f.nume}: plinul ${plin} față de volumul ${volum}`);
    assert.ok(aer < 1e-6 * s.v.length, `${f.nume}: niciun aer (n-au streașini)`);
    fisiere++;
  }
  assert.equal(fisiere, INCHISE.length);
});


test('ascunsul prin workerul modelului (cererea `ascunse`, pe benzi): aceleași celule ca întregul; refuzurile, ca date', async () => {
  const { modelInBazin } = await import('../../src/jobs/bazinModel.ts');
  const T = f32([...cutie(4, 4, 0, 6, 6, 8), ...cutie(0, 0, 7.5, 10, 10, 10), ...octaedru(14, 5, 4)]);
  const a: Asezare3D = { tura: 1 }, c = 0.5, tot = ascunse(T, a, c), v = new Float32Array(tot.nx * tot.ny);
  for (let j0 = 0; j0 < tot.ny; j0 += 7) {
    const j1 = Math.min(tot.ny, j0 + 7), b = await modelInBazin({ tip: 'ascunse', retea: T.slice(), asezare: a, celula: c, j0, j1 }, { transfera: true });
    assert.ok(b.tip === 'ascunse' && b.ok);
    assert.deepEqual([b.nx, b.ny, b.j0, b.j1], [tot.nx, tot.ny, j0, j1]);
    v.set(b.v, j0 * tot.nx);
  }
  for (let k = 0; k < v.length; k++) assert.ok(Object.is(v[k], tot.v[k]), `celula ${k}`);
  assert.deepEqual(await modelInBazin({ tip: 'ascunse', retea: T.slice(), asezare: {}, celula: 0.001, j0: 0, j1: 1 }), { tip: 'ascunse', ok: false, motiv: 'latura' });
  assert.deepEqual(await modelInBazin({ tip: 'ascunse', retea: T.slice(), asezare: { scara: [1, 0, 1] }, celula: 1, j0: 0, j1: 1 }), { tip: 'ascunse', ok: false, motiv: 'scara' });
  assert.deepEqual(await modelInBazin({ tip: 'ascunse', retea: T.slice(), asezare: {}, celula: 1, j0: 5, j1: 500 }), { tip: 'ascunse', ok: false, motiv: 'banda' });
});

test('numerele ascunsului: pragul și mărimile pe foaie, cu scara elementului (s = 2: celula de 2 mm, pragul de 0,025 pe model)', () => {
  const v = Float32Array.from([0.03, 0.08, NEJUDECAT, NaN, 1, 0]);
  const unu = numereAscunse(v, 1);
  assert.equal(unu.aria, 2);
  assert.ok(Math.abs(unu.volum - 1.08) < 1e-6);
  assert.equal(unu.nejudecate, 1);
  const doi = numereAscunse(v, 1, 2);
  assert.equal(doi.aria, 12, 'trei celule peste 0,025 mm, câte 4 mm² pe foaie');
  assert.ok(Math.abs(doi.volum - (0.03 + 0.08 + 1) * 4 * 2) < 1e-5, `volumul ${doi.volum}`);
  assert.equal(PRAG_ASCUNS, 0.05);
});

test('ascunsul: o muchie orizontală comună chiar pe un rând de centre se trece o singură dată (regula marginii, dy = 0)', () => {
  // Fața de sus a cutiei [0, 10]² × [0, 10], tăiată în două dreptunghiuri de muchia orizontală y = 5,5: la celula 1, muchia trece
  // prin toate centrele rândului j = 5. Jos nu e nicio muchie acolo, deci o trecere în plus sau în minus face coloana nejudecată.
  const z = 10, ym = 5.5;
  const sus = (ya: number, yb: number): number[] => [0, ya, z, 10, ya, z, 10, yb, z, 0, ya, z, 10, yb, z, 0, yb, z];
  const cub = cutie(0, 0, 0, 10, 10, z);
  const r = ascunse(f32([...cub.slice(0, 18), ...sus(0, ym), ...sus(ym, 10), ...cub.slice(36)]), {}, 1);
  for (let k = 0; k < r.v.length; k++) assert.equal(r.v[k], 0, `celula ${k} (rândul ${Math.floor(k / 10)})`);
});

test('ascunsul: două corpuri suprapuse, unul cu normalele înăuntru, sunt nejudecate pe coloanele comune (normale amestecate)', () => {
  const r = ascunse(f32([...cutie(0, 0, 0, 10, 10, 6), ...intoarsa(cutie(0, 0, 4, 10, 10, 10))]), {}, 1);
  for (const v of r.v) assert.equal(v, NEJUDECAT);
});

// ── Pe o felie (ADR 0394 §4, felia 21.C↑c-4): aerul doar din fereastra [jos, sus] a feliei ────────────────────────────────

test('pe felie: sub borul ciupercii, aerul din fereastră (6 pe [0, 6], 2 pe [6, 9], nimic pe [9, 10]); suma, aerul întreg', () => {
  // Piciorul [4, 6]² × [0, 8], borul [0, 10]² × [8, 10]: aerul de sub bor e de la 0 la 8.
  const T = f32([...cutie(4, 4, 0, 6, 6, 8), ...cutie(0, 0, 8, 10, 10, 10)]);
  const asteptat: [number, number, number][] = [[0, 6, 6], [6, 9, 2], [9, 10, 0]];
  const suma = new Float64Array(100);
  for (const [jos, sus, aer] of asteptat) {
    const r = ascunse(T, {}, 1, { jos, sus });
    for (let j = 0; j < 10; j++) {
      for (let i = 0; i < 10; i++) {
        const picior = i >= 4 && i < 6 && j >= 4 && j < 6;
        assert.ok(Math.abs(celula(r, i, j) - (picior ? 0 : aer)) < 1e-6, `[${jos}, ${sus}], celula (${i}, ${j}): ${celula(r, i, j)}`);
        suma[j * 10 + i] = suma[j * 10 + i]! + celula(r, i, j);
      }
    }
    const n = numereAscunse(r.v, 1);
    assert.equal(n.aria, aer > PRAG_ASCUNS ? 96 : 0);
    assert.ok(Math.abs(n.volum - 96 * aer) < 1e-4, `[${jos}, ${sus}]: volumul ${n.volum}`);
  }
  const tot = ascunse(T, {}, 1);
  for (let k = 0; k < 100; k++) assert.ok(Math.abs(suma[k]! - tot.v[k]!) < 1e-6, `celula ${k}: suma feliilor ${suma[k]} față de ${tot.v[k]}`);
  // Fără trecere, tot NaN (o celulă din afara rețelei: grila e cutia ei, deci una cu un gol între cutii).
  const doua = f32([...cutie(0, 0, 0, 4, 4, 2), ...cutie(6, 6, 0, 10, 10, 2)]);
  assert.ok(Number.isNaN(celula(ascunse(doua, {}, 1, { jos: 0, sus: 1 }), 5, 5)));
});

test('pe felie: o coloană nejudecată rămâne nejudecată; fără fereastră, același aer ca înainte (bit cu bit)', () => {
  const foaie = f32([0, 0, 5, 10, 0, 5, 10, 10, 5, 0, 0, 5, 10, 10, 5, 0, 10, 5]);
  const r = ascunse(foaie, {}, 1, { jos: 0, sus: 3 });
  for (const v of r.v) assert.equal(v, NEJUDECAT);
  const T = f32([...cutie(4, 4, 0, 6, 6, 8), ...cutie(0, 0, 7.5, 10, 10, 10), ...octaedru(14, 5, 4)]);
  const a: Asezare3D = { unghiuri: [10, 0, 30] }, fara = ascunse(T, a, 0.4), larga = ascunse(T, a, 0.4, { jos: -100, sus: 100 });
  for (let k = 0; k < fara.v.length; k++) assert.ok(Object.is(fara.v[k], larga.v[k]), `celula ${k}: ${fara.v[k]} / ${larga.v[k]}`);
});

test('pe felie: oracolul independent cu fereastra, pe rețele la întâmplare; feliile lipite dau aerul întreg', () => {
  let celule = 0, aer = 0;
  for (let caz = 0; caz < 24; caz++) {
    const r = aleator(5000 + caz), t: number[] = [];
    const n = 1 + Math.floor(r() * 5);
    for (let k = 0; k < n; k++) {
      const x = r() * 20, y = r() * 20, z = r() * 10, l = 2 + r() * 10, w = 2 + r() * 10, h = 1 + r() * 8;
      t.push(...(r() < 0.6 ? cutie(x, y, z, x + l, y + w, z + h) : octaedru(x + l / 2, y + w / 2, Math.min(l, w) / 2).map((v, q) => (q % 3 === 2 ? v + z : v))));
    }
    const T = f32(caz % 5 === 2 ? intoarsa(t) : t);
    const a: Asezare3D = caz % 3 === 0 ? {} : { unghiuri: [r() * 40 - 20, r() * 40 - 20, r() * 360] };
    const c = 0.4 + r() * 0.8, tot = ascunse(T, a, c), As = asazaO(T, a).T;
    let varf = 0;
    for (let q = 2; q < As.length; q += 3) varf = Math.max(varf, As[q]!);
    // Trei felii lipite, cu tăieturile la întâmplare: fiecare ca oracolul, iar suma lor, aerul întreg.
    const t1 = varf * (0.2 + 0.3 * r()), t2 = t1 + (varf - t1) * (0.2 + 0.6 * r()), ferestre = [[0, t1], [t1, t2], [t2, varf]] as const;
    const suma = new Float64Array(tot.v.length);
    for (const [jos, sus] of ferestre) {
      const s = ascunse(T, a, c, { jos, sus });
      comparaCuOracolul(s.v, ascunseO(As, c, s.nx, s.ny, { jos, sus }), `cazul ${caz}, [${jos.toFixed(2)}, ${sus.toFixed(2)}]`);
      for (let k = 0; k < s.v.length; k++) if (s.v[k]! > 0) suma[k] = suma[k]! + s.v[k]!;
      aer += s.v.filter((v) => v > PRAG_ASCUNS).length;
    }
    for (let k = 0; k < tot.v.length; k++) {
      if (!(tot.v[k]! > 0)) continue;
      assert.ok(Math.abs(suma[k]! - tot.v[k]!) <= 1e-4 * Math.max(1, tot.v[k]!), `cazul ${caz}, celula ${k}: ${suma[k]} față de ${tot.v[k]}`);
    }
    celule += tot.v.length;
  }
  assert.ok(celule > 10_000 && aer > 1000, `${celule} celule, ${aer} cu aer pe felii`);
});

test('pe felie: o bandă e rândurile ei din grila întreagă a feliei; prin workerul modelului, la fel', async () => {
  const { modelInBazin } = await import('../../src/jobs/bazinModel.ts');
  const T = f32([...cutie(4, 4, 0, 6, 6, 8), ...cutie(0, 0, 7.5, 10, 10, 10), ...octaedru(14, 5, 4)]);
  const a: Asezare3D = { unghiuri: [0, 0, 30] }, c = 0.4, felie = { jos: 3, sus: 8.5 }, tot = ascunse(T, a, c, felie);
  const p = pregateste(a), cut = cutieAsezata(T, p), v = new Float32Array(tot.nx * tot.ny);
  for (const [j0, j1] of [[0, 9], [9, tot.ny]] as const) {
    const b = ascunseBanda(T, p, cut.min, c, tot.nx, j0, j1, felie);
    for (let k = 0; k < b.length; k++) assert.ok(Object.is(b[k], tot.v[j0 * tot.nx + k]), `banda ${j0}–${j1}, ${k}`);
    const w = await modelInBazin({ tip: 'ascunse', retea: T.slice(), asezare: a, celula: c, j0, j1, felie }, { transfera: true });
    assert.ok(w.tip === 'ascunse' && w.ok);
    v.set(w.v, j0 * tot.nx);
  }
  for (let k = 0; k < v.length; k++) assert.ok(Object.is(v[k], tot.v[k]), `workerul, celula ${k}`);
  const intreg = ascunse(T, a, c).v;
  assert.ok(tot.v.some((x) => x > 1) && tot.v.some((x, k) => !Object.is(x, intreg[k])), 'fereastra schimbă aerul');
});
