/**
 * Sculptura reliefului, felia 22.A↑-2 (recenzia lui 22.A↑a–c): la egalitatea dintre două segmente ale tușei câștigă primul
 * (ADR 0381 §1), oricât zgomot de rotunjire ar avea distanțele; la Întinde, direcția și σ țin de segment, deci o egalitate
 * pierdută dă salturi pe care CAM-ul le taie. Față de oracolul de pe hârtie (`test/oracles/sculptura.ts`, `intindeO`):
 * - tușa dusă și întoarsă pe același drum, pe panta z = x: totul tras înainte, cu R;
 * - colțul de 90°: pana exterioară ține de primul segment;
 * - o direcție oblică și una verticală (în sus și în jos: semnul lui u), cu dus-întors = dus pe fiecare (din 22.A↑-3: pe codul
 *   de dinainte de 22.A↑-2, 585 de celule diferă pe oblică);
 * - tușe la întâmplare, celulă cu celulă;
 * - punctul q în afara grilei: valoarea marginii se prelungește; lângă goluri, biliniarul doar pe centrele pline;
 * - media netezirii la marginea din stânga, pe fereastra tăiată: o probă de acoperire cerută de recenzie, nu a reparației (trece
 *   și pe codul de dinainte).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { valoriDala } from '../../src/relief/dala.ts';
import { dale as numarDale } from '../../src/relief/grila.ts';
import { aplicaTusa, type Cadere, type Pensula, type TusaDate } from '../../src/relief/sculptura.ts';
import type { ModRelief } from '../../src/model/document.ts';
import { intindeO } from '../oracles/sculptura.ts';

type G = { readonly nx: number; readonly ny: number; readonly celula: number };
const pensula = (p: Partial<Pensula>): Pensula => ({ fel: 'intinde', raza: 6, taria: 1, inaltime: 1, cadere: 'plata', spre: 'dedesubt', ...p });
const centru = (i: number, c: number): number => (i + 0.5) * c;

function dupa(v: Float32Array, g: G, d: TusaDate): Float32Array {
  const { tx } = numarDale(g.nx, g.ny);
  const t = aplicaTusa(g, d, { strat: (k) => valoriDala(v, g.nx, g.ny, k % tx, Math.floor(k / tx)) });
  const out = Float32Array.from(v);
  for (const [k, nou] of t.dale()) {
    const ti = k % tx, tj = Math.floor(k / tx);
    for (let b = 0; b < 256; b++) for (let a = 0; a < 256; a++) {
      const i = ti * 256 + a, j = tj * 256 + b;
      if (i < g.nx && j < g.ny) out[j * g.nx + i] = nou[b * 256 + a]!;
    }
  }
  return out;
}

function grila(g: G, z: (x: number, y: number) => number): Float32Array {
  const v = new Float32Array(g.nx * g.ny);
  for (let j = 0; j < g.ny; j++) for (let i = 0; i < g.nx; i++) v[j * g.nx + i] = z(centru(i, g.celula), centru(j, g.celula));
  return v;
}

/** Fiecare celulă față de `intindeO`; întoarce celulele schimbate de tușă (ca să nu treacă goală). */
function caOracolul(v: Float32Array, g: G, d: TusaDate, cuGol0: boolean, tol = 1e-5): number {
  const r = dupa(v, g, d);
  let mutate = 0;
  for (let j = 0; j < g.ny; j++) for (let i = 0; i < g.nx; i++) {
    const e = intindeO(v, g.nx, g.ny, g.celula, cuGol0, d.pensula, d.puncte, i, j), x = r[j * g.nx + i]!, z = v[j * g.nx + i]!;
    const ok = (e !== e && x !== x) || Math.abs(x - e) <= tol * (1 + Math.abs(e));
    assert.ok(ok, `(${i}, ${j}): ${x}, pe hârtie ${e} (era ${z})`);
    if (!(x === z || (x !== x && z !== z))) mutate++;
  }
  return mutate;
}

test('întinde: tușa dusă și întoarsă pe același drum ține direcția primului segment (totul tras înainte cu R)', () => {
  const g: G = { nx: 64, ny: 64, celula: 1 }, v = grila(g, (x) => x), R = 6;
  const puncte = [8.3, 32.3, 40.3, 32.3, 8.3, 32.3];
  const r = dupa(v, g, { pensula: pensula({ raza: R }), mod: 'inlocuieste', puncte });
  // Pe rândurile 28 … 36 (la mai puțin de R de tușă), coloanele 15 … 40: σ ≥ R pe primul segment, deci z(p − R · (1, 0)) = x − 6.
  for (let j = 28; j <= 36; j++) for (let i = 15; i <= 40; i++) {
    const x = centru(i, 1), w = r[j * g.nx + i]!;
    assert.ok(Math.abs(w - (x - R)) <= 1e-5, `(${i}, ${j}): ${w}, pe hârtie ${x - R}`);
  }
  assert.ok(caOracolul(v, g, { pensula: pensula({ raza: R }), mod: 'inlocuieste', puncte }, false) > 200);
  // Și de trei ori pe același drum, cu căderea netedă.
  assert.ok(caOracolul(v, g, { pensula: pensula({ raza: R, cadere: 'neteda', taria: 0.7 }), mod: 'aduna', puncte: [...puncte, 40.3, 32.3] }, true) > 200);
});

test('întinde: în pana exterioară a unui colț de 90°, celulele țin de primul segment', () => {
  const g: G = { nx: 64, ny: 64, celula: 1 }, v = grila(g, (x) => x), R = 8;
  const puncte = [8.3, 32.3, 40.3, 32.3, 40.3, 60.3];
  const r = dupa(v, g, { pensula: pensula({ raza: R }), mod: 'inlocuieste', puncte });
  let pana = 0;
  for (let j = 0; j < g.ny; j++) for (let i = 0; i < g.nx; i++) {
    const px = centru(i, 1), py = centru(j, 1);
    if (!(px > 40.3 && py < 32.3 && Math.hypot(px - 40.3, py - 32.3) < R)) continue;
    pana++;
    const w = r[j * g.nx + i]!;
    assert.ok(Math.abs(w - (px - R)) <= 1e-5, `(${i}, ${j}): ${w}; primul segment dă ${px - R}, al doilea ${px}`);
  }
  assert.equal(pana, 51);
  for (const cadere of ['plata', 'neteda', 'sferica'] as const) {
    assert.ok(caOracolul(v, g, { pensula: pensula({ raza: R, cadere }), mod: 'inlocuieste', puncte }, false) > 300, cadere);
  }
});

test('întinde: o direcție oblică (30°) și una verticală, în sus și în jos (semnul lui u)', () => {
  const g: G = { nx: 90, ny: 90, celula: 0.5 }, R = 4;
  const v = grila(g, (x, y) => x + 2 * y);
  const ux = Math.cos(Math.PI / 6), uy = Math.sin(Math.PI / 6), x0 = 6, y0 = 6;
  const oblic = [x0, y0, x0 + 30 * ux, y0 + 30 * uy].map((x) => Math.round(x * 1e6) / 1e6);
  const r = dupa(v, g, { pensula: pensula({ raza: R }), mod: 'inlocuieste', puncte: oblic });
  // O celulă de lângă mijlocul tușei: σ ≥ R, deci z(p − R · u) = z − R · (ux + 2 · uy).
  const i = 36, j = 22, w = r[j * g.nx + i]!, z = v[j * g.nx + i]!;
  assert.ok(Math.abs(w - (z - R * (ux + 2 * uy))) <= 1e-4, `oblic: ${w}, pe hârtie ${z - R * (ux + 2 * uy)}`);
  assert.ok(caOracolul(v, g, { pensula: pensula({ raza: R }), mod: 'inlocuieste', puncte: oblic }, false) > 300);
  const vy = grila(g, (_x, y) => y);
  const sus = [22.1, 5, 22.1, 40], jos = [22.1, 40, 22.1, 5];
  const rs = dupa(vy, g, { pensula: pensula({ raza: R }), mod: 'inlocuieste', puncte: sus });
  const rj = dupa(vy, g, { pensula: pensula({ raza: R }), mod: 'inlocuieste', puncte: jos });
  // Rândul 50 (y = 25,25), coloana 44 (x = 22,25): în sus trage de jos (y − R), în jos trage de sus (y + R).
  assert.ok(Math.abs(rs[50 * g.nx + 44]! - (25.25 - R)) <= 1e-5, `în sus: ${rs[50 * g.nx + 44]}`);
  assert.ok(Math.abs(rj[50 * g.nx + 44]! - (25.25 + R)) <= 1e-5, `în jos: ${rj[50 * g.nx + 44]}`);
  for (const p of [sus, jos]) assert.ok(caOracolul(vy, g, { pensula: pensula({ raza: R, cadere: 'liniara', taria: 0.6 }), mod: 'aduna', puncte: p }, true) > 200);
  // Dus-întors pe aceeași direcție = dus, bit cu bit: pe oblică, distanțele dusului și ale întorsului diferă cu zgomotul
  // rotunjirii (pe codul de dinainte de 22.A↑-2, ținute în Float32, întorsul lua celulele de lângă tușă: totul tras înapoi).
  for (const [vv, drum] of [[v, oblic], [vy, sus], [vy, jos]] as const) {
    for (const cadere of ['plata', 'neteda'] as const) {
      const d1 = dupa(vv, g, { pensula: pensula({ raza: R, cadere }), mod: 'inlocuieste', puncte: drum });
      const d2 = dupa(vv, g, { pensula: pensula({ raza: R, cadere }), mod: 'inlocuieste', puncte: [...drum, drum[0]!, drum[1]!] });
      let n = 0;
      for (let q = 0; q < d1.length; q++) if (!(d1[q] === d2[q] || (d1[q] !== d1[q] && d2[q] !== d2[q]))) n++;
      assert.equal(n, 0, `${drum.join(', ')}, ${cadere}: ${n} celule diferă între dus și dus-întors`);
    }
  }
});

test('întinde: tușe la întâmplare, celulă cu celulă, ca oracolul (egalitățile la colțurile tușei, golurile, marginea)', () => {
  let seed = 20261226;
  const rnd = (): number => { seed = (seed * 1103515245 + 12345) >>> 0; return seed / 4294967296; };
  const caderi: readonly Cadere[] = ['neteda', 'sferica', 'liniara', 'plata'];
  let mutate = 0;
  for (let caz = 0; caz < 24; caz++) {
    const c = [0.5, 1, 0.25][Math.floor(rnd() * 3)]!, nx = 60 + Math.floor(rnd() * 70), ny = 60 + Math.floor(rnd() * 70);
    const mod: ModRelief = rnd() < 0.5 ? 'aduna' : 'inlocuieste';
    const R = c / 2 + rnd() * 16 * c, taria = rnd() < 0.4 ? 1 : 0.1 + rnd() * 0.9;
    const v = new Float32Array(nx * ny);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) v[j * nx + i] = rnd() < 0.05 ? NaN : Math.fround(0.3 * i * c + Math.sin(j * c * 0.2) * 2);
    const np = 2 + Math.floor(rnd() * 7), puncte: number[] = [];
    for (let q = 0; q < np; q++) {
      // Uneori înapoi pe același drum (ca frecatul cu pensula), uneori în afara grilei.
      if (q >= 2 && rnd() < 0.3) { puncte.push(puncte[puncte.length - 4]!, puncte[puncte.length - 3]!); continue; }
      puncte.push(Math.round((-R + rnd() * (nx * c + 2 * R)) * 1e6) / 1e6, Math.round((-R + rnd() * (ny * c + 2 * R)) * 1e6) / 1e6);
    }
    mutate += caOracolul(v, { nx, ny, celula: c }, { pensula: pensula({ raza: R, taria, cadere: caderi[Math.floor(rnd() * 4)]! }), mod, puncte }, mod === 'aduna', 2e-5);
  }
  assert.ok(mutate > 5000, `${mutate} celule mutate`);
});

test('întinde: q în afara grilei ia valoarea marginii (prelungită); lângă goluri, biliniarul doar pe centrele pline', () => {
  const g: G = { nx: 40, ny: 20, celula: 1 }, R = 15;
  // Tușa intră din stânga, din afara grilei: la x = 5,5, σ = 25,5 ≥ R, deci q.x = −9,5: valoarea celulei de margine, 0,5 · 2.
  const v = grila(g, (x) => 2 * x);
  const r = dupa(v, g, { pensula: pensula({ raza: R }), mod: 'inlocuieste', puncte: [-20, 10.5, 30, 10.5] });
  for (const i of [0, 3, 5, 9]) assert.ok(Math.abs(r[10 * g.nx + i]! - 1) <= 1e-6, `celula ${i}: ${r[10 * g.nx + i]}, pe hârtie 1`);
  // Celula 20 (x = 20,5): q.x = 5,5, înăuntru, z = 11.
  assert.ok(Math.abs(r[10 * g.nx + 20]! - 11) <= 1e-5);
  // O coloană goală (x = 9,5) pe un strat care înlocuiește: q.x = 9,8 cade între ea și coloana 10 (pondere 0,3), deci ia doar
  // coloana 10 (21), nu media cu golul.
  const w = Float32Array.from(v);
  for (let j = 0; j < g.ny; j++) w[j * g.nx + 9] = NaN;
  const rw = dupa(w, g, { pensula: pensula({ raza: 3.2 }), mod: 'inlocuieste', puncte: [9.8 - 3.2 + 5, 10.5, 30, 10.5] });
  // Celula 16 (x = 16,5): σ = 16,5 − 11,6 = 4,9 ≥ R = 3,2, deci q.x = 13,3: între coloanele 12 (25) și 13 (27), 0,8 / 0,2: 26,6.
  assert.ok(Math.abs(rw[10 * g.nx + 16]! - 26.6) <= 1e-4, `${rw[10 * g.nx + 16]}`);
  const lang = dupa(w, g, { pensula: pensula({ raza: 3.2 }), mod: 'inlocuieste', puncte: [6.6, 10.5, 30, 10.5] });
  // Celula 13 (x = 13,5): q.x = 10,3: între coloanele 9 (goală) și 10 (21): doar 21.
  assert.ok(Math.abs(lang[10 * g.nx + 13]! - 21) <= 1e-5, `${lang[10 * g.nx + 13]}`);
  assert.ok(caOracolul(w, g, { pensula: pensula({ raza: 3.2, cadere: 'neteda' }), mod: 'inlocuieste', puncte: [6.6, 10.5, 30, 10.5] }, false) > 50);
});

test('netezește: la marginea din stânga, media pe fereastra tăiată (doar celulele din grilă)', () => {
  const g: G = { nx: 30, ny: 30, celula: 1 }, v = grila(g, (x) => x - 0.5);
  // Panta z = i, k = round(4 / 2) = 2, tușa pe marginea din stânga: celula 0 ia media coloanelor 0 … 2 (1), celula 1 a lui 0 … 3
  // (1,5), celula 2 a lui 0 … 4 (2), celula 3 a lui 1 … 5 (3: neschimbată).
  const r = dupa(v, g, { pensula: pensula({ fel: 'netezeste', raza: 4 }), mod: 'inlocuieste', puncte: [0.5, 5, 0.5, 25] });
  for (const [i, e] of [[0, 1], [1, 1.5], [2, 2], [3, 3]] as const) assert.ok(Math.abs(r[15 * g.nx + i]! - e) <= 1e-6, `celula ${i}: ${r[15 * g.nx + i]}, pe hârtie ${e}`);
});
