/**
 * Golurile care nu trebuie să fie (ADR 0380, felia 21.E↑-2, după recenzia lui 21.E↑; extrudarea, la zi cu 21.E↑-3):
 * - **Două șine:** două patrulatere vecine își socotesc secțiunea comună din capete opuse; o celulă cu centrul chiar pe ea nu
 *   trebuie să scape din amândouă. Pe șine oblice cu coordonate rotunde, nicio celulă goală cu toți cei patru vecini plini,
 *   și la coordonate mari (2 000 mm, cu celula de 0,1 mm; o pază, pusă înapoi în 21.E↑-4).
 * - **Extrudarea:** două părți ale aceleiași căi mai aproape decât lățimea profilului: un capăt drept (sau partea cea mai
 *   apropiată, care nu acoperă celula) nu golește o celulă pe care o acoperă altă parte (§2, precizarea din 26.12); cu
 *   ambele feluri de colțuri și ambele feluri de capete, pe hârtie și față de oracol, și pe trasee la întâmplare cu un profil
 *   de 8 mm, față de oracol (scris din nou în 21.E↑-3: punctul cel mai apropiat al fiecărei bucăți). O nepotrivire se iartă
 *   doar pe o discontinuitate a oracolului, niciodată ca gol izolat, și doar câteva.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Contur, Varf } from '../../src/geom/conturBaza.ts';
import { stratDinVectori, type Vectori } from '../../src/relief/vectori.ts';
import { extrudareO, type CaleO, type ExtrudareO, type PunctO } from '../oracles/reliefVectori.ts';

const L = (x: number, y: number): Varf => ({ p: { x, y }, s: { tip: 'L' } });
const A = (x: number, y: number, bulge: number): Varf => ({ p: { x, y }, s: { tip: 'A', bulge } });
const deschis = (...v: Varf[]): Contur => ({ inchis: false, varfuri: v });
const ID = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };

function strat(nx: number, ny: number, c: number, v: Vectori): Float32Array {
  const r = stratDinVectori({ nx, ny, celula: c }, ID, v);
  if (!r.ok) assert.fail(r.motiv);
  return r.valori;
}

/** Celulele goale cu toți cei patru vecini plini (o gaură de o celulă). */
function gauri(v: Float32Array, nx: number, ny: number): number[] {
  const out: number[] = [];
  for (let j = 1; j < ny - 1; j++) {
    for (let i = 1; i < nx - 1; i++) {
      const k = j * nx + i;
      if (v[k] === v[k]) continue;
      if ([v[k - 1]!, v[k + 1]!, v[k - nx]!, v[k + nx]!].every((x) => x === x)) out.push(k);
    }
  }
  return out;
}

const plat = deschis(L(200, 203), L(206, 203));
const sine = (a1: PunctO, z1: PunctO, a2: PunctO, z2: PunctO): Vectori => ({
  fel: 'sine', sina1: deschis(L(...a1), L(...z1)), sina2: deschis(L(...a2), L(...z2)), profil: plat, inaltimeSine: 'pastrata', start: 0, scara: 1,
});

let samanta = 5;
const rnd = (): number => { samanta = (samanta * 1103515245 + 12345) % 2147483648; return samanta / 2147483648; };
const rotund = (v: number, pas: number): number => Math.round(v / pas) * pas;

test('două șine: celula cu centrul chiar pe secțiunea dintre două patrulatere nu scapă (cazul recenziei)', () => {
  // Șina a doua desenată invers; celula (45, 53), centrul (18,2; 21,4): patrulaterul 89 îi dă xmax 18,2 (18,2 / 0,4 =
  // 45,49999999999999), al 90-lea xmin 18,200000000000003.
  const v = strat(100, 100, 0.4, sine([10, 10], [15, 10], [38, 25], [2, 25]));
  // Profilul e o linie orizontală: înălțimea 0, deasupra bazei lui, dar plin (nu gol).
  assert.equal(v[53 * 100 + 45], 0, `celula (45, 53): ${v[53 * 100 + 45]}`);
  assert.deepEqual(gauri(v, 100, 100), []);
});

test('două șine: pe șine oblice cu coordonate rotunde, nicio celulă goală cu toți vecinii plini', () => {
  samanta = 5;
  let cazuri = 0;
  const cu: string[] = [];
  for (let caz = 0; caz < 600; caz++) {
    const c = [0.1, 0.2, 0.25, 0.5][caz % 4]!, n = 160, S = n * c, pas = [1, 0.5, 0.1][Math.floor(rnd() * 3)]!;
    const pt = (): PunctO => [rotund(S * (0.1 + 0.8 * rnd()), pas), rotund(S * (0.1 + 0.8 * rnd()), pas)];
    const a1 = pt(), z1 = pt(), a2 = pt(), z2 = pt();
    const r = stratDinVectori({ nx: n, ny: n, celula: c }, ID, sine(a1, z1, a2, z2));
    if (!r.ok) continue;
    cazuri++;
    const g = gauri(r.valori, n, n);
    if (g.length > 0) cu.push(`c = ${c}: ${a1}→${z1} / ${a2}→${z2}: ${g.length}`);
  }
  assert.ok(cazuri > 500, `doar ${cazuri} cazuri`);
  assert.deepEqual(cu, []);
});

// Pază (21.E↑-4, la cererea recenziei lui 21.E↑-3): trecea și pe codul dinainte de 21.E↑-2, deci nu dovedește o reparație;
// ține ca o schimbare a granițelor (suprapunerea, rotunjirea) să nu deschidă crăpături departe de origine.
test('două șine: la coordonate mari (în jur de 2 000 mm, celula de 0,1 mm), nicio celulă goală cu toți vecinii plini', () => {
  samanta = 11;
  const nx = 20_500, ny = 60, c = 0.1, cu: string[] = [];
  for (let caz = 0; caz < 12; caz++) {
    const pt = (): PunctO => [rotund(1990 + 20 * rnd(), 0.1), rotund(0.5 + 5 * rnd(), 0.1)];
    const a1 = pt(), z1 = pt(), a2 = pt(), z2 = pt();
    const r = stratDinVectori({ nx, ny, celula: c }, ID, sine(a1, z1, a2, z2));
    if (!r.ok) continue;
    const g = gauri(r.valori, nx, ny);
    if (g.length > 0) cu.push(`${a1}→${z1} / ${a2}→${z2}: ${g.length}`);
  }
  assert.deepEqual(cu, []);
});

test('două șine care se încrucișează sau se ating: celula de pe marginea benzii, lângă secțiunea de lungime 0, e plină', () => {
  // Semicercul de 6 mm, înălțimea scalată: pe a doua șină (w = 1), h = 0. Celulele, chiar pe ea, lângă vârful benzii.
  const semicerc6 = deschis(A(200, 200, -1), L(206, 200));
  const cu = (s1: Contur, s2: Contur): Float32Array => strat(100, 100, 0.4, { fel: 'sine', sina1: s1, sina2: s2, profil: semicerc6, inaltimeSine: 'scalata', start: 0, scara: 1 });
  // Încrucișate: secțiunile verticale, de la (5 + 30t, 5 + 20t) la (5 + 30t, 25 − 20t); la x = 19,4, t = 0,48, de la 14,6 la 15,4.
  const x = cu(deschis(L(5, 5), L(35, 25)), deschis(L(5, 25), L(35, 5)));
  assert.ok(Math.abs(x[38 * 100 + 48]!) < 1e-6, `încrucișate, (19,4; 15,4): ${x[38 * 100 + 48]}`);
  // Se ating în capătul de început: la x = 5,8, secțiunea de la 5 la 5,4.
  const a = cu(deschis(L(5, 5), L(35, 5)), deschis(L(5, 5), L(35, 20)));
  assert.ok(Math.abs(a[13 * 100 + 14]!) < 1e-6, `se ating, (5,8; 5,4): ${a[13 * 100 + 14]}`);
});

test('două șine: o șină chiar pe centrele unui rând sau ale unei coloane de celule le umple, oricum s-ar rotunji împărțirea', () => {
  // 1,9 / 0,2 − 0,5 = 8,999999999999998: fără marjă, rândul (coloana) 9, cu centrul la 1,9, ar ieși din interval.
  const rampa = deschis(L(0, 0), L(4, 2)), n = 40, c = 0.2;
  const cu = (s1: Contur, s2: Contur): Float32Array => strat(n, n, c, { fel: 'sine', sina1: s1, sina2: s2, profil: rampa, inaltimeSine: 'pastrata', start: 0, scara: 1 });
  // Orizontale, la y = 1 și y = 1,9: pe a doua șină, u = W, h = 2.
  const o = cu(deschis(L(1, 1), L(6, 1)), deschis(L(1, 1.9), L(6, 1.9)));
  for (let i = 10; i < 25; i++) assert.equal(o[9 * n + i], 2, `rândul de pe a doua șină, coloana ${i}: ${o[9 * n + i]}`);
  // Verticale, la x = 1 și x = 1,9.
  const v = cu(deschis(L(1, 1), L(1, 6)), deschis(L(1.9, 1), L(1.9, 6)));
  for (let j = 10; j < 25; j++) assert.equal(v[j * n + 9], 2, `coloana de pe a doua șină, rândul ${j}: ${v[j * n + 9]}`);
});

// ---- Extrudarea: două părți ale căii mai aproape decât lățimea profilului ----

const semicerc8: Contur = deschis(A(100, 100, -1), L(108, 100));
const profil8 = { latime: 8, h: (u: number): number => Math.sqrt(Math.max(0, 16 - (u - 4) ** 2)) };
/** Calea pornește la 3 mm deasupra laturii de jos, în banda ei: (20, 13) → (20, 30) → (5, 30) → (5, 10) → (35, 10). */
const CALE: readonly PunctO[] = [[20, 13], [20, 30], [5, 30], [5, 10], [35, 10]];
const VARIANTE: readonly ExtrudareO[] = [
  { asezare: 'mijloc', colturi: 'ascutite', capete: 'drepte' }, { asezare: 'mijloc', colturi: 'rotunjite', capete: 'drepte' },
  { asezare: 'mijloc', colturi: 'ascutite', capete: 'rotunjite' }, { asezare: 'mijloc', colturi: 'rotunjite', capete: 'rotunjite' },
  { asezare: 'stanga', colturi: 'ascutite', capete: 'drepte' }, { asezare: 'dreapta', colturi: 'rotunjite', capete: 'rotunjite' },
];
const extrudare = (pts: readonly PunctO[], inchisa: boolean, o: ExtrudareO): Vectori => ({
  fel: 'extrudare', cale: { inchis: inchisa, varfuri: pts.map(([x, y]) => L(x, y)) }, profil: semicerc8, ...o, start: 0, scara: 1,
});

/**
 * Compară cu oracolul. O nepotrivire se iartă doar dacă celula stă chiar pe o discontinuitate a oracolului (o mutare de 1e-6
 * mm îi schimbă răspunsul) și nu e un gol izolat; întoarce nepotrivirile neiertate și câte s-au iertat.
 */
function faraOracol(v: Float32Array, nx: number, ny: number, c: number, oc: CaleO, o: ExtrudareO): string[] {
  const out: string[] = [], g = new Set(gauri(v, nx, ny));
  let iertate = 0, pline = 0;
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const x = (i + 0.5) * c, y = (j + 0.5) * c, e = extrudareO(x, y, oc, profil8, o), w = v[j * nx + i]!, q = 1e-6;
      if (!Number.isNaN(w)) pline++;
      if (Number.isNaN(e) === Number.isNaN(w) && (Number.isNaN(e) || Math.abs(e - w) <= 1e-4)) continue;
      const vec = [extrudareO(x + q, y, oc, profil8, o), extrudareO(x - q, y, oc, profil8, o), extrudareO(x, y + q, oc, profil8, o), extrudareO(x, y - q, oc, profil8, o)];
      if (!g.has(j * nx + i) && vec.some((z) => Number.isNaN(z) !== Number.isNaN(e) || (!Number.isNaN(z) && Math.abs(z - e) > 1e-3))) { iertate++; continue; }
      out.push(`(${x.toFixed(2)}, ${y.toFixed(2)}): ${w}, oracolul ${e}`);
    }
  }
  if (iertate > Math.max(4, 0.01 * pline)) out.push(`${iertate} celule iertate din ${pline}`);
  return out;
}

test('extrudarea: în spatele capătului de început, în banda laturii de jos, celula e plină (capătul drept nu golește ce acoperă altă parte)', () => {
  const nx = 200, ny = 200, c = 0.2;
  for (const o of VARIANTE.slice(0, 4)) {
    const v = strat(nx, ny, c, extrudare(CALE, false, o));
    // În banda laturii de jos (y ∈ (6, 14)), departe de colțuri (x ∈ (10, 30)): nicio celulă goală.
    let goale = 0;
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) {
        const x = (i + 0.5) * c, y = (j + 0.5) * c;
        if (y > 6 && y < 14 && x > 10 && x < 30 && v[j * nx + i] !== v[j * nx + i]) goale++;
      }
    }
    assert.equal(goale, 0, `${o.colturi}, capete ${o.capete}: ${goale} celule goale în banda laturii de jos`);
    // Pe hârtie, la (20,1; 12,1): cu capătul drept, latura de jos (la 2,1 mm, la stânga ei: u = 4 − 2,1), √(16 − 2,1²) = 3,40;
    // cu capătul rotunjit, capătul de început e mai aproape (0,906 mm, la dreapta căii: u = 4 + 0,906).
    const z = v[Math.floor(12.1 / c) * nx + Math.floor(20.1 / c)]!;
    const d = Math.hypot(0.1, 0.9), hartie = o.capete === 'drepte' ? Math.sqrt(16 - 2.1 * 2.1) : Math.sqrt(16 - d * d);
    assert.ok(Math.abs(z - hartie) < 1e-5, `${o.colturi}, capete ${o.capete}: ${z}, pe hârtie ${hartie}`);
  }
});

test('extrudarea: calea care se întoarce aproape de ea însăși, cu toate felurile de colțuri, capete și așezări, ca oracolul', () => {
  const nx = 200, ny = 200, c = 0.2, oc: CaleO = { puncte: CALE, inchisa: false };
  for (const o of VARIANTE) {
    const dif = faraOracol(strat(nx, ny, c, extrudare(CALE, false, o)), nx, ny, c, oc, o);
    assert.deepEqual(dif.slice(0, 3), [], `${o.asezare}, ${o.colturi}, capete ${o.capete}: ${dif.length} celule altfel`);
  }
});

test('extrudarea: pe trasee la întâmplare, cu un profil de 8 mm, fiecare celulă ca oracolul (toate felurile)', () => {
  samanta = 12345;
  const nx = 80, ny = 80, c = 0.5;
  let cazuri = 0;
  const cu: string[] = [];
  for (let caz = 0; caz < 60; caz++) {
    const n = 3 + Math.floor(rnd() * 4), pts: PunctO[] = [];
    for (let k = 0; k < n; k++) pts.push([6 + rnd() * 28, 6 + rnd() * 28]);
    const inchisa = rnd() < 0.3;
    for (const o of VARIANTE) {
      const r = stratDinVectori({ nx, ny, celula: c }, ID, extrudare(pts, inchisa, o));
      if (!r.ok) continue;
      cazuri++;
      const dif = faraOracol(r.valori, nx, ny, c, { puncte: pts, inchisa }, o);
      if (dif.length > 0) cu.push(`${caz} ${inchisa ? 'închisă' : 'deschisă'} ${o.asezare} ${o.colturi} ${o.capete}: ${dif.length}, ${dif[0]}`);
    }
  }
  assert.ok(cazuri > 300, `doar ${cazuri} cazuri`);
  assert.deepEqual(cu, []);
});
