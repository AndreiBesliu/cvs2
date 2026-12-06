/**
 * Placa etapei 10, partea traseelor (placa 10; `docs/etape/placa-10.md`, felia 10.5↑c, ADR 0183): cotele fișei, prezise de
 * oracolul independent al simulării (`test/oracles/simulare.ts`) pe exportul de acum, față de modelul pe hârtie, scris din
 * fișă, nu din cod. Pe hârtie, cu freza plată Ø6 la adâncimea 2, pe fiecare loc (originalul, oglinda față de x = 150,
 * rotitul cu 90°), în coordonatele piesei (L-ul și gaura):
 * - șanțul conturului: lemnul din afara L-ului, la cel mult 6 mm de el, e la −2 (drumul frezei, la 3 mm, cu discul ei), afară
 *   de colțul dinăuntru al nișei, (25, 25), unde freza lasă racordul ei, de rază 3, cu centrul în (28, 28);
 * - gaura: discul de rază 6 e la −2 (freza Ø6, pe un cerc de rază 3);
 * - în rest, fața (0): L-ul, departe de gaură, și foaia la peste 6 mm de L.
 * Plus: oglinda are același sens de tăiere (urcarea: bucla conturului merge orar, ca la original), nu imaginea literală.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PROFIL_GRBL_11H } from '../../src/ir/masini/grbl11h.ts';
import { estimeazaTimp } from '../../src/sim/timp.ts';
import { judeca } from '../oracles/simulare.ts';
import { coborariRepeziO, pasiDinGcodeO } from '../oracles/relief3d.ts';
import './limbi.ts';
import { fisierePlaca10 } from '../placi/placa-10/genereaza.ts';

// Pe hârtie, din fișă (`docs/etape/placa-10.md`), nu din generator: o schimbare a documentului cade pe cote.
const ADANCIME = 2;
const L = [[0, 0], [70, 0], [70, 25], [25, 25], [25, 60], [0, 60]] as const;
const GAURA = { x: 12.5, y: 45, raza: 6 } as const;
const ORIGINAL = { x: 30, y: 110 } as const;
const AXA_OGLINZII = 150;
const FOAIE = { latime: 300, inaltime: 200 } as const;
const PLONJARE = 300;
/** Timpul din fișă (4 min 12 s), estimat pe GRBL 1.1h din fabrică. */
const TIMP_FISA = 4 * 60 + 12;
const ROTIT = { x: 180, y: 20 } as const;

const TEXT = (await fisierePlaca10()).map((f) => f.text);
const SCULA = { tip: 'plata', diametru: 6 } as const;
const LATIME_SANT = 6;

/** Din lume în piesă, pe fiecare loc (inversa locului, pe hârtie). */
const DIN_LUME = {
  original: (x: number, y: number): [number, number] => [x - ORIGINAL.x, y - ORIGINAL.y],
  oglinda: (x: number, y: number): [number, number] => [2 * AXA_OGLINZII - x - ORIGINAL.x, y - ORIGINAL.y],
  rotit: (x: number, y: number): [number, number] => [y - ROTIT.y, ROTIT.x - x],
} as const;
type Loc = keyof typeof DIN_LUME;

/** Distanța de la (x, y) la marginea L-ului și dacă e înăuntru (par-impar). */
function laL(x: number, y: number): { readonly d: number; readonly inauntru: boolean } {
  let d = Infinity, inauntru = false;
  for (let i = 0; i < L.length; i++) {
    const [ax, ay] = L[i]!, [bx, by] = L[(i + 1) % L.length]!;
    const dx = bx - ax, dy = by - ay;
    const u = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
    d = Math.min(d, Math.hypot(x - (ax + u * dx), y - (ay + u * dy)));
    if ((ay > y) !== (by > y) && x < ax + ((y - ay) * dx) / dy) inauntru = !inauntru;
  }
  return { d, inauntru };
}

/** Adâncimea pe hârtie într-un punct al piesei, și cât e de departe de o margine a modelului (unde celula poate cădea oricum). */
function hartie(x: number, y: number): { readonly adancime: number; readonly margine: number } {
  const l = laL(x, y), g = Math.hypot(x - GAURA.x, y - GAURA.y);
  // Colțul dinăuntru al nișei, (25, 25): freza de rază 3 nu intră în el, ci lasă racordul de rază 3, cu centrul în (28, 28).
  const [cx, cy] = [L[3]![0] + LATIME_SANT / 2, L[3]![1] + LATIME_SANT / 2];
  const dRacord = Math.hypot(x - cx, y - cy);
  const inRacord = x > L[3]![0] && x < cx && y > L[3]![1] && y < cy && dRacord > LATIME_SANT / 2;
  const inGaura = g <= GAURA.raza, inSant = !l.inauntru && l.d <= LATIME_SANT && !inRacord;
  const pragRacord = x > L[3]![0] && x < cx && y > L[3]![1] && y < cy ? Math.abs(dRacord - LATIME_SANT / 2) : Infinity;
  const margine = Math.min(l.d, Math.abs(l.d - LATIME_SANT), Math.abs(g - GAURA.raza), pragRacord);
  return { adancime: inGaura || inSant ? ADANCIME : 0, margine };
}

/** Lemnul simulat pe o fereastră a foii (celula dată), după program. */
function sim(x0: number, y0: number, latime: number, inaltime: number, celula: number) {
  return judeca(TEXT[0]!, { x0, y0, latime, inaltime, celula }, SCULA);
}

/** Ferestrele locurilor (cu șanțul de 6 mm și o margine de 4 mm). */
const FERESTRE: Readonly<Record<Loc, readonly [number, number, number, number]>> = {
  original: [ORIGINAL.x - 10, ORIGINAL.y - 10, 90, 80],
  oglinda: [2 * AXA_OGLINZII - ORIGINAL.x - 80, ORIGINAL.y - 10, 90, 80],
  rotit: [ROTIT.x - 70, ROTIT.y - 10, 80, 90],
};

test('placa 10: un singur fișier, cu freza plată Ø6, la 2 mm, în trei locuri: originalul, oglinda și rotitul', () => {
  assert.equal(TEXT.length, 1);
  for (const e of ['i/l', 'i/g', 'o/l', 'o/g', 'r/l', 'r/g']) assert.ok(TEXT[0]!.includes(`(${e}:`), `lipsește ${e}`);
});

for (const loc of ['original', 'oglinda', 'rotit'] as const) {
  test(`placa 10, ${loc}: fiecare celulă a ferestrei e adâncimea de pe hârtie (șanțul, gaura, fața), la 0,1 mm`, () => {
    const [x0, y0, w, h] = FERESTRE[loc];
    const c = 0.25;
    const o = sim(x0, y0, w, h, c);
    const tol = Math.max(o.marja, 0.002) + 0.008;
    let judecate = 0, sant = 0, fata = 0;
    const gresite: string[] = [];
    for (let k = 0; k < o.z.length; k++) {
      const wx = x0 + ((k % o.nx) + 0.5) * c, wy = y0 + (Math.floor(k / o.nx) + 0.5) * c;
      const [px, py] = DIN_LUME[loc](wx, wy);
      const p = hartie(px, py);
      // O celulă mai aproape de 0,2 mm de o margine a modelului poate cădea în oricare parte (grila, eșantionarea).
      if (p.margine < 0.2) continue;
      judecate++;
      const a = -o.z[k]!;
      if (p.adancime > 0) sant++; else fata++;
      if (Math.abs(a - p.adancime) > tol && gresite.length < 8) gresite.push(`(${wx}, ${wy}) = piesa (${px.toFixed(2)}, ${py.toFixed(2)}): ${a.toFixed(3)}, nu ${p.adancime}`);
    }
    assert.deepEqual(gresite, []);
    assert.ok(judecate > 50_000 && sant > 10_000 && fata > 10_000, `${judecate} celule, ${sant} în șanț, ${fata} pe față`);
    // Niciodată sub țintă: cel mai adânc punct al ferestrei e la −2.
    assert.ok(Math.abs(Math.min(...o.z) + ADANCIME) <= tol, `cel mai jos: ${Math.min(...o.z)}`);
  });
}

test('placa 10, cotele fișei: același punct al piesei, în cele trei locuri, are aceeași adâncime; L-ul se vede întors și rotit', () => {
  const adancime = (x: number, y: number): number => -sim(x - 0.05, y - 0.05, 0.1, 0.1, 0.1).z[0]!;
  // Pe hârtie, în piesă: șanțul din stânga brațului vertical (−3, 30), gaura (12,5, 45), nișa L-ului (45, 45), brațul (50, 12).
  const cote: readonly [string, number, number, number][] = [
    ['șanțul stâng', -3, 30, 2], ['gaura', 12.5, 45, 2], ['nișa, departe de L', 45, 45, 0], ['brațul de jos', 50, 12, 0],
    ['șanțul din colțul nișei', 27, 27, 2], ['racordul din colțul nișei', 25.3, 25.3, 0],
  ];
  const lume = {
    original: (x: number, y: number): [number, number] => [ORIGINAL.x + x, ORIGINAL.y + y],
    oglinda: (x: number, y: number): [number, number] => [2 * AXA_OGLINZII - (ORIGINAL.x + x), ORIGINAL.y + y],
    rotit: (x: number, y: number): [number, number] => [ROTIT.x - y, ROTIT.y + x],
  };
  for (const [nume, px, py, d] of cote) {
    for (const loc of ['original', 'oglinda', 'rotit'] as const) {
      const [x, y] = lume[loc](px, py);
      assert.ok(Math.abs(adancime(x, y) - d) < 0.02, `${nume}, ${loc}, în (${x}, ${y}): ${adancime(x, y)}, nu ${d}`);
    }
  }
  // Distanța din fișă: marginile din afară ale șanțurilor stângi ale lui I și O, pe y = 140, la x = 24 și x = 276 (252).
  assert.ok(adancime(24.3, 140) > 1.98 && adancime(23.7, 140) < 0.02, 'marginea din afară a șanțului lui I, la x = 24');
  assert.ok(adancime(275.7, 140) > 1.98 && adancime(276.3, 140) < 0.02, 'marginea din afară a șanțului lui O, la x = 276');
  // Cotele fișei, în lume: centrul găurii și colțul nișei, pe fiecare loc.
  assert.deepEqual([lume.original(12.5, 45), lume.oglinda(12.5, 45), lume.rotit(12.5, 45)], [[42.5, 155], [257.5, 155], [135, 32.5]]);
  assert.deepEqual([lume.original(25, 25), lume.oglinda(25, 25), lume.rotit(25, 25)], [[55, 135], [245, 135], [155, 45]]);
});

/** Aria cu semn a buclei conturului unui element, din capetele mișcărilor G1 / G2 ale secțiunii lui (pozitivă: trigonometric). */
function arieBucla(element: string): number {
  const linii = TEXT[0]!.split('\n');
  const i = linii.findIndex((l) => l.startsWith(`(${element}:`));
  const pct: [number, number][] = [];
  for (const l of linii.slice(i + 1)) {
    if (l.startsWith('(') || l.startsWith('M5')) break;
    const x = /X(-?[\d.]+)/.exec(l), y = /Y(-?[\d.]+)/.exec(l);
    if (/^G[0123] /.test(l) && x && y) pct.push([Number(x[1]), Number(y[1])]);
  }
  let a = 0;
  for (let k = 0; k < pct.length; k++) {
    const [ax, ay] = pct[k]!, [bx, by] = pct[(k + 1) % pct.length]!;
    a += ax * by - bx * ay;
  }
  return a / 2;
}

test('placa 10: oglinda păstrează sensul de tăiere (urcarea): bucla conturului merge orar pe toate trei locurile', () => {
  const a = { original: arieBucla('i/l'), oglinda: arieBucla('o/l'), rotit: arieBucla('r/l') };
  for (const [loc, v] of Object.entries(a)) assert.ok(v < 0, `${loc}: aria cu semn ${v} (orar = negativă)`);
  // Aria drumului (L-ul decalat cu 3, colțurile fără arce, din capete): aceeași pe toate trei, deci același drum, mutat.
  assert.ok(Math.abs(a.original - a.oglinda) < 1e-6 && Math.abs(a.original - a.rotit) < 1e-6, JSON.stringify(a));
});

test('placa 10: niciodată sub țintă pe toată foaia: cel mai jos punct al foii e la −2, iar în afara celor trei locuri nimic nu e tăiat', () => {
  const c = 0.5;
  const o = sim(0, 0, FOAIE.latime, FOAIE.inaltime, c);
  const tol = Math.max(o.marja, 0.002) + 0.008;
  let jos = Infinity;
  for (const z of o.z) if (z < jos) jos = z;
  assert.ok(Math.abs(jos + ADANCIME) <= tol, `cel mai jos: ${jos}`);
  // Doar celulele din cele trei ferestre au lemn scos: în afara lor, foaia e întreagă.
  let afara = 0;
  for (let k = 0; k < o.z.length; k++) {
    const x = ((k % o.nx) + 0.5) * c, y = (Math.floor(k / o.nx) + 0.5) * c;
    const inFereastra = Object.values(FERESTRE).some(([x0, y0, w, h]) => x >= x0 && x <= x0 + w && y >= y0 && y <= y0 + h);
    if (!inFereastra && o.z[k]! < -tol) afara++;
  }
  assert.equal(afara, 0, `${afara} celule tăiate în afara celor trei locuri`);
});

test('placa 10, coborârea: nicio mutare nu coboară mai repede decât avansul de plonjare (300)', () => {
  assert.deepEqual(coborariRepeziO(pasiDinGcodeO(TEXT[0]!), PLONJARE, 0.01, 0.001).slice(0, 3), []);
});

test('placa 10, timpul din fișă: 4 min 12 s, estimat pe GRBL 1.1h din fabrică (îl compară cronometrul owner-ului, ±10 %)', () => {
  const e = estimeazaTimp(TEXT[0]!, PROFIL_GRBL_11H);
  assert.ok(e.ok);
  if (!e.ok) return;
  assert.equal(Math.round(e.total.secunde), TIMP_FISA, `${e.total.secunde} s`);
});
