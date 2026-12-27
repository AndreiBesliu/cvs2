/**
 * Extrudarea pe o parte, golurile de pe granițele părților și costul (ADR 0380 §2, felia 21.E↑-3, după recenzia lui 21.E↑-2):
 * - **Partea:** la stânga sau la dreapta căii, nicio celulă plină pe partea greșită. Proba independentă: punctul cel mai
 *   apropiat de polilinie (forța brută, proiecția pe fiecare latură), partea din produsul vectorial cu latura lui, doar unde e
 *   fără echivoc; pe cazurile recenziei (întoarcerea de 90°, zigzagul, latura scurtă după o întoarcere, semicercul cu capete
 *   rotunjite) și, pe un corpus din sămânță (întoarceri, zigzaguri, arce, laturi scurte, ambele părți), fiecare celulă față de
 *   oracolul scris din nou (`test/oracles/reliefVectori.ts`: punctul cel mai apropiat al fiecărei bucăți, partea din tangenta
 *   lui, partea vârfului din sensul întoarcerii).
 * - **Golurile:** nicio celulă goală cu toți cei patru vecini plini unde oracolul e plin (cazul 34 al recenziei, vârfurile pe
 *   grila de 0,5 / 1 mm, pante raționale cu vârfurile în centrele celulelor, întoarcerea completă pe o latură oblică).
 * - **Costul:** câte laturi judecă extrudarea pe celulă (numărate, nu cronometrate), pe un cerc de 2 000 de laturi, un zigzag
 *   de 5 000 și un S din cubice, cu ambele feluri de colțuri.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Contur, Varf } from '../../src/geom/conturBaza.ts';
import { statisticaExtrudare, stratDinVectori, type Vectori } from '../../src/relief/vectori.ts';
import { extrudareO, type CaleO, type ExtrudareO, type ProfilFunctieO, type PunctO } from '../oracles/reliefVectori.ts';

const L = (x: number, y: number): Varf => ({ p: { x, y }, s: { tip: 'L' } });
const A = (x: number, y: number, bulge: number): Varf => ({ p: { x, y }, s: { tip: 'A', bulge } });
const C = (x: number, y: number, c1: { x: number; y: number }, c2: { x: number; y: number }): Varf => ({ p: { x, y }, s: { tip: 'C', c1, c2 } });
const ID = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };

/** Semicercul de 8 mm (h = √(16 − (u − 4)²)) și rampa de 8 mm (h = u / 4, nesimetrică). */
const PROFIL_SEMICERC = { c: { inchis: false, varfuri: [A(100, 100, -1), L(108, 100)] } as Contur, o: { latime: 8, h: (u: number): number => Math.sqrt(Math.max(0, 16 - (u - 4) ** 2)) } };
const PROFIL_RAMPA = { c: { inchis: false, varfuri: [L(50, 50), L(58, 52)] } as Contur, o: { latime: 8, h: (u: number): number => u / 4 } };
type Profil = { readonly c: Contur; readonly o: ProfilFunctieO };

function strat(nx: number, ny: number, c: number, v: Vectori): Float32Array {
  const r = stratDinVectori({ nx, ny, celula: c }, ID, v);
  if (!r.ok) assert.fail(r.motiv);
  return r.valori;
}

/** Calea ca vectori și ca oracol: punctele, cu bulge-ul bucății care pleacă din fiecare (0 = latură). */
function cale(pts: readonly PunctO[], inchisa: boolean, bulge?: readonly number[]): { c: Contur; o: CaleO } {
  return {
    c: { inchis: inchisa, varfuri: pts.map(([x, y], i) => (bulge?.[i] ? A(x, y, bulge[i]) : L(x, y))) },
    o: { puncte: pts, inchisa, ...(bulge ? { bulge } : {}) },
  };
}
const extrudare = (c: Contur, p: Profil, o: ExtrudareO): Vectori => ({ fel: 'extrudare', cale: c, profil: p.c, ...o, start: 0, scara: 1 });

/** Celulele goale cu toți cei patru vecini plini. */
function gauri(v: Float32Array, nx: number, ny: number): number[] {
  const out: number[] = [];
  for (let j = 1; j < ny - 1; j++) {
    for (let i = 1; i < nx - 1; i++) {
      const k = j * nx + i;
      if (v[k] !== v[k] && [v[k - 1]!, v[k + 1]!, v[k - nx]!, v[k + nx]!].every((x) => x === x)) out.push(k);
    }
  }
  return out;
}

/**
 * Fiecare celulă față de oracol. O nepotrivire se iartă doar dacă celula stă chiar pe o discontinuitate a oracolului (o mutare
 * de 1e-6 mm îi schimbă răspunsul: marginea benzii, u la capătul profilului, ori două părți la egalitate cu valori diferite);
 * câte se iartă e întors, ca proba să ceară să fie puține. Golurile izolate unde oracolul e plin nu se iartă niciodată.
 */
function fataDeOracol(v: Float32Array, nx: number, ny: number, c: number, oc: CaleO, p: ProfilFunctieO, o: ExtrudareO): { dif: string[]; iertate: number; pline: number } {
  const dif: string[] = [];
  let iertate = 0, pline = 0;
  const g = new Set(gauri(v, nx, ny));
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const x = (i + 0.5) * c, y = (j + 0.5) * c, e = extrudareO(x, y, oc, p, o), w = v[j * nx + i]!;
      if (!Number.isNaN(w)) pline++;
      if (Number.isNaN(e) === Number.isNaN(w) && (Number.isNaN(e) || Math.abs(e - w) <= 1e-4)) continue;
      const q = 1e-6, vec = [extrudareO(x + q, y, oc, p, o), extrudareO(x - q, y, oc, p, o), extrudareO(x, y + q, oc, p, o), extrudareO(x, y - q, oc, p, o)];
      const discontinuu = vec.some((z) => Number.isNaN(z) !== Number.isNaN(e) || (!Number.isNaN(z) && Math.abs(z - e) > 1e-3));
      if (discontinuu && !g.has(j * nx + i)) { iertate++; continue; }
      dif.push(`(${x.toFixed(3)}, ${y.toFixed(3)}): ${w}, oracolul ${e}`);
    }
  }
  return { dif, iertate, pline };
}

// ---- Partea, proba independentă ----

/**
 * Partea căii de care e (x, y), fără echivoc: piciorul pe cea mai apropiată latură strict înăuntrul ei, a doua latură cu cel
 * puțin 0,05 mm mai departe, distanța cel puțin 0,15 mm; altfel 0.
 */
function parteaSigura(pts: readonly PunctO[], x: number, y: number): -1 | 0 | 1 {
  let d1 = Infinity, d2 = Infinity, s = 0;
  for (let k = 0; k + 1 < pts.length; k++) {
    const [ax, ay] = pts[k]!, [bx, by] = pts[k + 1]!, dx = bx - ax, dy = by - ay;
    const t = ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy), tc = Math.max(0, Math.min(1, t));
    const d = Math.hypot(x - ax - tc * dx, y - ay - tc * dy), cr = dx * (y - ay) - dy * (x - ax);
    if (d < d1) { d2 = d1; d1 = d; s = t > 0 && t < 1 ? Math.sign(cr) : 0; } else if (d < d2) d2 = d;
  }
  return d2 - d1 > 0.05 && d1 >= 0.15 ? (s as -1 | 0 | 1) : 0;
}

const CAZURI_PARTE: readonly { readonly nume: string; readonly pts: readonly PunctO[] }[] = [
  { nume: 'întoarcerea de 90°', pts: [[5, 20], [20, 20], [20, 35]] },
  { nume: 'zigzagul cu trei vârfuri', pts: [[5, 25], [15, 15], [25, 25], [35, 15], [45, 25]] },
  { nume: 'latura scurtă după întoarcere', pts: [[5, 20], [30, 20], [30, 22]] },
];

test('extrudarea pe o parte: nicio celulă plină pe partea greșită (întoarcerea, zigzagul, latura scurtă; colțuri, capete, ambele părți)', () => {
  const nx = 250, ny = 250, c = 0.2, rau: string[] = [];
  for (const cz of CAZURI_PARTE) {
    for (const asezare of ['stanga', 'dreapta'] as const) {
      for (const colturi of ['rotunjite', 'ascutite'] as const) {
        for (const capete of ['drepte', 'rotunjite'] as const) {
          const v = strat(nx, ny, c, extrudare(cale(cz.pts, false).c, PROFIL_SEMICERC, { asezare, colturi, capete }));
          const vrea = asezare === 'stanga' ? 1 : -1;
          let n = 0, ex = '';
          for (let j = 0; j < ny; j++) {
            for (let i = 0; i < nx; i++) {
              const k = j * nx + i, x = (i + 0.5) * c, y = (j + 0.5) * c;
              if (v[k] === v[k] && parteaSigura(cz.pts, x, y) === -vrea) { n++; if (!ex) ex = ` (${x.toFixed(1)}, ${y.toFixed(1)}) = ${v[k]!.toFixed(3)}`; }
            }
          }
          if (n > 0) rau.push(`${cz.nume}, ${asezare}, ${colturi}, capete ${capete}: ${n} celule (${(n * c * c).toFixed(1)} mm²)${ex}`);
        }
      }
    }
  }
  assert.deepEqual(rau, []);
});

test('extrudarea pe o parte: punctul de la 1 mm la dreapta laturii, lângă vârful rotunjit, e gol (cazul recenziei, (15; 19))', () => {
  const v = strat(250, 250, 0.2, extrudare(cale([[5, 20], [20, 20], [20, 35]], false).c, PROFIL_SEMICERC, { asezare: 'stanga', colturi: 'rotunjite', capete: 'drepte' }));
  // Celula cu centrul în (15,1; 19,1): la dreapta laturii (5, 20) → (20, 20), cu piciorul pe ea. Înainte, vârful îi dădea h(5,1).
  assert.ok(Number.isNaN(v[95 * 250 + 75]!), `(15,1; 19,1): ${v[95 * 250 + 75]}`);
});

test('extrudarea pe o parte: semicercul cu capete rotunjite, la stânga (înăuntru), nu umple nimic în afara arcului', () => {
  const nx = 250, ny = 250, c = 0.2;
  for (const asezare of ['stanga', 'dreapta'] as const) {
    // Semicercul trigonometric de la (30, 25) la (10, 25), centrul (20, 25), raza 10: stânga = înăuntru.
    const v = strat(nx, ny, c, extrudare({ inchis: false, varfuri: [A(30, 25, 1), L(10, 25)] }, PROFIL_SEMICERC, { asezare, colturi: 'rotunjite', capete: 'rotunjite' }));
    let n = 0;
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) {
        const x = (i + 0.5) * c, y = (j + 0.5) * c, r = Math.hypot(x - 20, y - 25);
        if (y <= 25.15) continue;
        const gresit = asezare === 'stanga' ? r > 10.15 : r < 9.85;
        if (gresit && v[j * nx + i] === v[j * nx + i]) n++;
      }
    }
    assert.equal(n, 0, `${asezare}: ${n} celule pline pe partea greșită a arcului`);
  }
});

// ---- Partea, față de oracolul scris din nou ----

/** Cazurile recenziei și câteva cu arce, față de oracol (cu acul de păr: o latură acoperă și dincolo de cealaltă, §2). */
const CAZURI_ORACOL: readonly { readonly nume: string; readonly pts: readonly PunctO[]; readonly bulge?: readonly number[]; readonly inchisa?: boolean }[] = [
  ...CAZURI_PARTE,
  { nume: 'acul de păr', pts: [[5, 20], [30, 20], [5, 22]] },
  { nume: 'latura, apoi două arce', pts: [[5, 10], [20, 10], [32, 14], [40, 8]], bulge: [0, 0.7, -0.5, 0] },
  { nume: 'arcul mare, apoi latura scurtă', pts: [[12, 20], [28, 20], [28, 23]], bulge: [-1.4, 0, 0] },
  { nume: 'semicercul cu centrul pe o celulă', pts: [[12.25, 10.25], [8.25, 10.25]], bulge: [1, 0] },
  { nume: 'calea închisă cu un arc', pts: [[8, 8], [30, 8], [30, 26], [8, 26]], bulge: [0, 0.4, 0, -0.3], inchisa: true },
];

for (const cz of CAZURI_ORACOL) {
  test(`extrudarea, ${cz.nume}: fiecare celulă ca oracolul, la stânga, la dreapta și centrat (rampa nesimetrică)`, () => {
    const nx = 125, ny = 125, c = 0.4, cl = cale(cz.pts, cz.inchisa ?? false, cz.bulge), rau: string[] = [];
    for (const [asezare, p] of [['stanga', PROFIL_SEMICERC], ['dreapta', PROFIL_SEMICERC], ['mijloc', PROFIL_RAMPA], ['stanga', PROFIL_RAMPA]] as const) {
      for (const colturi of ['rotunjite', 'ascutite'] as const) {
        for (const capete of ['drepte', 'rotunjite'] as const) {
          const o: ExtrudareO = { asezare, colturi, capete };
          const v = strat(nx, ny, c, extrudare(cl.c, p, o));
          const { dif, iertate, pline } = fataDeOracol(v, nx, ny, c, cl.o, p.o, o);
          if (dif.length > 0) rau.push(`${asezare} (${p === PROFIL_RAMPA ? 'rampa' : 'semicercul'}), ${colturi}, capete ${capete}: ${dif.length}, ${dif[0]}`);
          assert.ok(iertate <= Math.max(4, 0.01 * pline), `${asezare}, ${colturi}, ${capete}: ${iertate} celule iertate din ${pline}`);
        }
      }
    }
    assert.deepEqual(rau, []);
  });
}

test('extrudarea: semicercul cu centrul chiar pe centrul unei celule, la stânga: celula din centru e la distanța razei, înăuntru', () => {
  const v = strat(125, 125, 0.5, extrudare(cale([[12.25, 10.25], [8.25, 10.25]], false, [1, 0]).c, PROFIL_RAMPA, { asezare: 'stanga', colturi: 'rotunjite', capete: 'drepte' }));
  // Centrul (10,25; 10,25) = celula (20, 20): u = raza = 2, h = 2 / 4.
  assert.equal(v[20 * 125 + 20], 0.5);
});

let samanta = 2026;
const rnd = (): number => { samanta = (samanta * 1103515245 + 12345) % 2147483648; return samanta / 2147483648; };

test('extrudarea pe un corpus din sămânță (întoarceri, zigzaguri, arce, laturi scurte; toate așezările): ca oracolul, fără goluri', () => {
  samanta = 2026;
  const nx = 100, ny = 100, c = 0.4, rau: string[] = [];
  let cazuri = 0;
  for (let caz = 0; caz < 36; caz++) {
    // Un drum cu pași de lungimi și unghiuri la întâmplare: unii scurți (0,5–2 mm), unele întoarceri aproape complete,
    // un sfert dintre bucăți arce.
    const n = 3 + Math.floor(rnd() * 4), pts: PunctO[] = [], bulge: number[] = [];
    let x = 12 + rnd() * 16, y = 12 + rnd() * 16, dir = rnd() * 2 * Math.PI;
    pts.push([x, y]);
    for (let k = 1; k < n; k++) {
      const lung = rnd() < 0.25 ? 0.5 + 1.5 * rnd() : 4 + 10 * rnd();
      dir += rnd() < 0.2 ? Math.PI * (0.85 + 0.14 * rnd()) * (rnd() < 0.5 ? -1 : 1) : (rnd() - 0.5) * 2.4;
      x = Math.min(36, Math.max(4, x + lung * Math.cos(dir))); y = Math.min(36, Math.max(4, y + lung * Math.sin(dir)));
      pts.push([x, y]);
    }
    for (let k = 0; k < n; k++) bulge.push(rnd() < 0.25 ? (rnd() - 0.5) * 1.6 : 0);
    const inchisa = n > 3 && rnd() < 0.2, cl = cale(pts, inchisa, bulge);
    for (const [asezare, p] of [['stanga', PROFIL_SEMICERC], ['dreapta', PROFIL_RAMPA], ['mijloc', PROFIL_RAMPA]] as const) {
      for (const colturi of ['rotunjite', 'ascutite'] as const) {
        const capete = rnd() < 0.5 ? 'drepte' : 'rotunjite', o: ExtrudareO = { asezare, colturi, capete };
        const r = stratDinVectori({ nx, ny, celula: c }, ID, extrudare(cl.c, p, o));
        if (!r.ok) continue;
        cazuri++;
        const { dif, iertate, pline } = fataDeOracol(r.valori, nx, ny, c, cl.o, p.o, o);
        if (dif.length > 0 || iertate > Math.max(4, 0.01 * pline)) {
          rau.push(`${caz} ${inchisa ? 'închisă' : 'deschisă'} ${asezare} ${colturi} ${capete}: ${dif.length} altfel, ${iertate} iertate; ${dif[0] ?? ''} ${JSON.stringify(pts.map(([a, b]) => [+a.toFixed(3), +b.toFixed(3)]))} ${JSON.stringify(bulge)}`);
        }
      }
    }
  }
  assert.ok(cazuri > 180, `doar ${cazuri} cazuri`);
  assert.deepEqual(rau, []);
});

// ---- Golurile de pe granițele părților ----

/** Golurile izolate unde oracolul (ori un vecin al centrului, la 1e-7 mm) e plin: crăpăturile, nu golurile oracolului. */
function crapaturi(v: Float32Array, nx: number, ny: number, c: number, oc: CaleO, p: ProfilFunctieO, o: ExtrudareO): string[] {
  const q = 1e-7;
  return gauri(v, nx, ny).filter((k) => {
    const x = ((k % nx) + 0.5) * c, y = (Math.floor(k / nx) + 0.5) * c;
    return [[0, 0], [q, 0], [-q, 0], [0, q], [0, -q]].some(([a, b]) => !Number.isNaN(extrudareO(x + a!, y + b!, oc, p, o)));
  }).map((k) => `(${(((k % nx) + 0.5) * c).toFixed(4)}, ${((Math.floor(k / nx) + 0.5) * c).toFixed(4)})`);
}

test('extrudarea: cazul 34 al recenziei, celula pe perpendiculara dintr-un vârf, e plină', () => {
  const pts: PunctO[] = [[5.075, 5.375], [4.775, 5.075], [5.475, 5.425], [5.375, 5.425]], n = 160, c = 0.05;
  const o: ExtrudareO = { asezare: 'mijloc', colturi: 'ascutite', capete: 'drepte' };
  const v = strat(n, n, c, extrudare(cale(pts, false).c, PROFIL_SEMICERC, o));
  // Celula (82, 127), centrul (4,125; 6,375): t = −5,4e-16 pe a doua latură, chiar pe perpendiculara din vârful al doilea.
  assert.ok(!Number.isNaN(v[127 * n + 82]!), `(4,125; 6,375): ${v[127 * n + 82]}`);
  assert.deepEqual(crapaturi(v, n, n, c, { puncte: pts, inchisa: false }, PROFIL_SEMICERC.o, o), []);
});

test('extrudarea: căi cu vârfurile pe grila de 0,5 / 1 mm, celula de 0,1 mm, nicio crăpătură', () => {
  samanta = 99;
  const n = 200, c = 0.1, rau: string[] = [];
  for (let caz = 0; caz < 40; caz++) {
    const pas = caz % 2 ? 1 : 0.5, pts: PunctO[] = [], m = 3 + Math.floor(rnd() * 4);
    for (let k = 0; k < m; k++) pts.push([Math.round((4 + rnd() * 12) / pas) * pas, Math.round((4 + rnd() * 12) / pas) * pas]);
    for (const asezare of ['mijloc', 'stanga'] as const) {
      for (const colturi of ['ascutite', 'rotunjite'] as const) {
        const o: ExtrudareO = { asezare, colturi, capete: 'drepte' }, v = strat(n, n, c, extrudare(cale(pts, false).c, PROFIL_SEMICERC, o));
        const g = crapaturi(v, n, n, c, { puncte: pts, inchisa: false }, PROFIL_SEMICERC.o, o);
        if (g.length > 0) rau.push(`${caz} ${asezare} ${colturi}: ${g.length}, ${g[0]} ${JSON.stringify(pts)}`);
      }
    }
  }
  assert.deepEqual(rau, []);
});

test('extrudarea: vârfurile în centrele celulelor, pante raționale (centrele pe perpendicularele din vârfuri), și departe de origine: nicio crăpătură', () => {
  samanta = 7;
  const rau: string[] = [];
  let cazuri = 0;
  for (let caz = 0; caz < 160; caz++) {
    const c = [0.1, 0.2, 0.25, 0.5, 0.05][caz % 5]!, n = 120, departe = caz % 4 === 1 && c >= 0.25, off = departe ? 1990 : 0;
    const rotunde = caz % 3 !== 2, pts: PunctO[] = [];
    let x = n * c * (0.3 + 0.4 * rnd()), y = n * c * (0.3 + 0.4 * rnd());
    if (rotunde) { x = (Math.floor(x / c) + 0.5) * c; y = (Math.floor(y / c) + 0.5) * c; }
    pts.push([x, y]);
    const m = 2 + Math.floor(rnd() * 4);
    for (let k = 0; k < m; k++) {
      const a = Math.floor(rnd() * 9) - 4, b = Math.floor(rnd() * 9) - 4, s = 2 + Math.floor(rnd() * 8);
      if (a === 0 && b === 0) continue;
      if (rotunde) { x += a * s * c; y += b * s * c; } else { x += (rnd() - 0.5) * n * c * 0.5; y += (rnd() - 0.5) * n * c * 0.5; }
      pts.push([x, y]);
    }
    if (pts.length < 2) continue;
    const inchisa = caz % 4 === 3, W = [4, 8, 6.4][caz % 3]!;
    const p: Profil = { c: { inchis: false, varfuri: [A(0, 0, -1), L(W, 0)] }, o: { latime: W, h: (u) => Math.sqrt(Math.max(0, (W / 2) ** 2 - (u - W / 2) ** 2)) } };
    const nx = n + Math.ceil(off / c), lume: PunctO[] = pts.map(([a, b]) => [a + off, b]);
    for (const colturi of ['ascutite', 'rotunjite'] as const) {
      for (const capete of ['drepte', 'rotunjite'] as const) {
        for (const asezare of ['mijloc', 'stanga', 'dreapta'] as const) {
          const o: ExtrudareO = { asezare, colturi, capete }, r = stratDinVectori({ nx, ny: n, celula: c }, ID, extrudare(cale(lume, inchisa).c, p, o));
          if (!r.ok) continue;
          cazuri++;
          // Doar fereastra căii (lângă off), cu oracolul în coordonatele ei.
          const i0 = Math.ceil(off / c), sub = new Float32Array(n * n);
          for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) sub[j * n + i] = r.valori[j * nx + i0 + i]!;
          const oc: CaleO = { puncte: lume.map(([a, b]) => [a - i0 * c, b]), inchisa };
          const g = crapaturi(sub, n, n, c, oc, p.o, o);
          if (g.length > 0) rau.push(`${caz} c=${c} off=${off} ${inchisa ? 'închisă' : 'deschisă'} ${colturi}/${capete}/${asezare}: ${g.length}, ${g[0]} ${JSON.stringify(pts.map(([a, b]) => [+a.toFixed(4), +b.toFixed(4)]))}`);
        }
      }
    }
  }
  assert.ok(cazuri > 1500, `doar ${cazuri} cazuri`);
  assert.deepEqual(rau.slice(0, 5), [], `${rau.length} extrudări cu crăpături`);
});

test('extrudarea: întoarcerea completă pe o latură oblică (t_out = −t_in), fără goluri în fața vârfului', () => {
  const nx = 160, ny = 160, c = 0.25, pts: PunctO[] = [[17.875, 14.625], [24.625, 10.125], [21.625, 12.125]], rau: string[] = [];
  for (const asezare of ['stanga', 'dreapta', 'mijloc'] as const) {
    for (const colturi of ['rotunjite', 'ascutite'] as const) {
      const o: ExtrudareO = { asezare, colturi, capete: 'drepte' }, v = strat(nx, ny, c, extrudare(cale(pts, false).c, PROFIL_RAMPA, o));
      const g = gauri(v, nx, ny);
      if (g.length > 0) rau.push(`${asezare} ${colturi}: ${g.length} goluri izolate`);
      const { dif } = fataDeOracol(v, nx, ny, c, { puncte: pts, inchisa: false }, PROFIL_RAMPA.o, o);
      if (dif.length > 0) rau.push(`${asezare} ${colturi}: ${dif.length} altfel, ${dif[0]}`);
    }
  }
  assert.deepEqual(rau, []);
});

// ---- Costul, numărat ----

/** Laturile judecate pe celula atinsă de arbore, la o extrudare de 10 mm pe grila 400 × 400 de 0,25 mm. */
function cost(c0: Contur, colturi: 'ascutite' | 'rotunjite', asezare: 'mijloc' | 'stanga'): { pe: number; pline: number } {
  const W = 10, p: Contur = { inchis: false, varfuri: [A(0, 0, -1), L(W, 0)] };
  statisticaExtrudare.laturi = 0; statisticaExtrudare.celule = 0;
  const v = strat(400, 400, 0.25, { fel: 'extrudare', cale: c0, profil: p, asezare, colturi, capete: 'drepte', start: 0, scara: 1 });
  let pline = 0;
  for (const z of v) if (z === z) pline++;
  return { pe: statisticaExtrudare.laturi / Math.max(1, statisticaExtrudare.celule), pline };
}

test('extrudarea: costul pe celulă (laturile judecate, numărate) pe un cerc de 2 000 de laturi, un zigzag de 5 000 și un S din cubice', () => {
  const cerc: Varf[] = [];
  for (let k = 0; k < 2000; k++) { const t = (2 * Math.PI * k) / 2000; cerc.push(L(50 + 40 * Math.cos(t), 50 + 40 * Math.sin(t))); }
  const zig: Varf[] = [];
  for (let k = 0; k <= 5000; k++) zig.push(L(10 + k * 0.016, 50 + (k % 2) * 0.1));
  const s: Varf[] = [];
  for (let k = 0; k < 8; k++) s.push(C(10 + 10 * k, 50, { x: 13 + 10 * k, y: k % 2 ? 20 : 80 }, { x: 17 + 10 * k, y: k % 2 ? 20 : 80 }));
  s.push(L(90, 50));
  const rau: string[] = [];
  // Măsurat la 21.E↑-3 (centrat / la stânga): cercul 14,4–15,7, zigzagul 37,7–125,8, S-ul 6,0–7,2; înainte (21.E↑-2, centrat),
  // 75,6 și 961 pe cerc, 514,8 și 3 412 pe zigzag, 34,9 și 733 pe S (rotunjit și în colț).
  for (const [nume, c0, maxim] of [['cercul', { inchis: true, varfuri: cerc }, 20], ['zigzagul', { inchis: false, varfuri: zig }, 160], ['S-ul', { inchis: false, varfuri: s }, 9]] as const) {
    for (const colturi of ['rotunjite', 'ascutite'] as const) {
      for (const asezare of ['mijloc', 'stanga'] as const) {
        const { pe, pline } = cost(c0, colturi, asezare);
        assert.ok(pline > 10_000, `${nume}, ${colturi}, ${asezare}: doar ${pline} celule pline`);
        if (pe > maxim) rau.push(`${nume}, ${colturi}, ${asezare}: ${pe.toFixed(1)} laturi pe celulă (cel mult ${maxim})`);
      }
    }
  }
  assert.deepEqual(rau, []);
});
