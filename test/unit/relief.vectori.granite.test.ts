/**
 * Granițele domeniilor extrudării, oracolul par-impar și costul pe arce dese (ADR 0380 §2, §5, felia 21.E↑-4, după recenzia
 * lui 21.E↑-3):
 * - **Suprapunerea:** domeniile vecine se suprapun cel mult cât 4 rotunjiri ale coordonatelor (`zero`), ca distanță, nu cu
 *   1e-9 · L; în suprapunerea de dincolo de un capăt, pe o parte, banda nu umple o celulă strict de partea greșită a bucății
 *   vecine. Pe reproducerile recenziei (vârful la 4e-6 … 1e-8 mm de centrul coloanei 8 000, cu latura de 7 990 mm; la 100 mm,
 *   coloana de lângă a doua latură și rândul de sub prima) și pe o întoarcere ascuțită (150°), celulele de dincolo de graniță
 *   sunt goale, în cod și în oracol; cele de dinainte, cu h pe hârtie.
 * - **Oracolul, par-impar:** un rând care trece printr-un capăt de arc al unei căi închise se numără semideschis, ca la
 *   laturi: înăuntrul oracolului e cel al poligonului eșantionat, departe de cale; codul și oracolul, celulă cu celulă, pe căi
 *   închise cu arce și vârfuri pe rânduri (exemplul recenziei, cazurile 40 și 66 ale corpusului ei).
 * - **Capetele rotunjite lângă arce mici, pe o parte, cu W mult mai mare decât calea:** ca oracolul (prinde G21 și G22 din
 *   21.E↑-3, care nu sunt echivalente).
 * - **Costul** pe o spirală de 4 000 de arce dese, numărat (laturile judecate pe celulă).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Contur, Varf } from '../../src/geom/conturBaza.ts';
import { ordineDupaMargine, statisticaExtrudare, stratDinVectori } from '../../src/relief/vectori.ts';
import { arcO, extrudareO, inauntruCaleO, inPoligonO, type CaleO, type ExtrudareO, type PunctO } from '../oracles/reliefVectori.ts';
import { A, cale, extrudare, fataDeOracol, ID, L, PROFIL_RAMPA, PROFIL_SEMICERC, rampa, samanta, strat } from './ajutor-relief-vectori.ts';

// ---- Suprapunerea domeniilor ----

test('extrudarea la stânga, latura de 7 990 mm: celulele de dincolo de vârf (la 4e-6 … 1e-8 mm de el) sunt goale, cele de dinainte au h pe hârtie', () => {
  const W = 8, nx = 8192, ny = 24, c = 1, p = rampa(W), rau: string[] = [];
  for (const colturi of ['ascutite', 'rotunjite'] as const) {
    for (const off of [4e-6, 2e-6, 5e-7, 1e-8]) {
      // Vârful la off mm la stânga centrului coloanei 8000 (x = 8000,5): coloana 8000 e la dreapta laturii a doua (partea
      // greșită, cu off peste rotunjirea coordonatelor, ~8e-9); coloana 7999, la stânga ei, la 1 mm.
      const XV = 8000.5 - off, pts: PunctO[] = [[10, 5.5], [XV, 5.5], [XV, 20.5]], o: ExtrudareO = { asezare: 'stanga', colturi, capete: 'drepte' };
      const v = strat(nx, ny, c, extrudare(cale(pts, false).c, p, o));
      for (let j = 6; j <= 13; j++) {
        const y = j + 0.5, oc: CaleO = { puncte: pts, inchisa: false };
        const a = v[j * nx + 8000]!, ea = extrudareO(8000.5, y, oc, p.o, o);
        if (!Number.isNaN(a) || !Number.isNaN(ea)) rau.push(`${colturi}, off ${off}, coloana 8000, rândul ${j}: ${a}, oracolul ${ea}`);
        // La stânga laturii a doua: cea mai apropiată parte e ea (la XV − 7999,5 mm) sau prima latură (la y − 5,5).
        const b = v[j * nx + 7999]!, hb = Math.min(y - 5.5, XV - 7999.5) / 4, eb = extrudareO(7999.5, y, oc, p.o, o);
        if (Math.abs(b - hb) > 1e-5 || Math.abs(eb - hb) > 1e-9) rau.push(`${colturi}, off ${off}, coloana 7999, rândul ${j}: ${b}, oracolul ${eb}, pe hârtie ${hb}`);
      }
    }
  }
  assert.deepEqual(rau, []);
});

test('extrudarea la stânga, la 100 mm: coloana de lângă a doua latură (5e-8 mm la dreapta ei) și rândul de sub prima latură sunt goale', () => {
  const W = 2, c = 0.1, nx = 1100, ny = 300, p = rampa(W), rau: string[] = [];
  const cazuri: { nume: string; pts: PunctO[]; celule: [number, number][] }[] = [
    // Coloana 1000 (x = 100,05), vârful la 100,05 − 5e-8; latura a doua în sus.
    { nume: 'coloana', pts: [[0.05, 5.05], [100.05 - 5e-8, 5.05], [100.05 - 5e-8, 25]], celule: [[1000, 52], [1000, 55], [1000, 60], [1000, 69]] },
    // Rândul 50 (y = 5,05), prima latură la 5e-8 mm deasupra lui; banda celei de-a doua, lungită înapoi, nu-l umple.
    { nume: 'rândul', pts: [[0.05, 5.05 + 5e-8], [100.05, 5.05 + 5e-8], [100.05, 105]], celule: [[999, 50], [995, 50], [990, 50], [982, 50]] },
  ];
  for (const cz of cazuri) {
    for (const colturi of ['ascutite', 'rotunjite'] as const) {
      const o: ExtrudareO = { asezare: 'stanga', colturi, capete: 'drepte' }, v = strat(nx, ny, c, extrudare(cale(cz.pts, false).c, p, o));
      for (const [i, j] of cz.celule) {
        const w = v[j * nx + i]!, e = extrudareO((i + 0.5) * c, (j + 0.5) * c, { puncte: cz.pts, inchisa: false }, p.o, o);
        if (!Number.isNaN(w) || !Number.isNaN(e)) rau.push(`${cz.nume}, ${colturi}, (${i}, ${j}): ${w}, oracolul ${e}`);
      }
    }
  }
  assert.deepEqual(rau, []);
});

test('extrudarea la stânga, întoarcerea ascuțită (150°), vârful la 5e-8 mm de centrul unei coloane: dincolo, gol; dinainte, h pe hârtie', () => {
  const W = 2, c = 0.1, nx = 1100, ny = 200, p = rampa(W), XV = 100.05 - 5e-8, rau: string[] = [];
  const pts: PunctO[] = [[0.05, 5.05], [XV, 5.05], [XV - 20 * Math.cos(Math.PI / 6), 5.05 + 10]];
  for (const colturi of ['ascutite', 'rotunjite'] as const) {
    const o: ExtrudareO = { asezare: 'stanga', colturi, capete: 'drepte' }, v = strat(nx, ny, c, extrudare(cale(pts, false).c, p, o));
    for (let j = 51; j <= 68; j++) {
      const y = (j + 0.5) * c, oc: CaleO = { puncte: pts, inchisa: false };
      // Coloana 1000: dincolo de capătul primei laturi, la dreapta celei de-a doua (partea greșită): gol.
      const a = v[j * nx + 1000]!, ea = extrudareO(100.05, y, oc, p.o, o);
      if (!Number.isNaN(a) || !Number.isNaN(ea)) rau.push(`${colturi}, coloana 1000, rândul ${j}: ${a}, oracolul ${ea}`);
      // Coloana 999: banda primei laturi, h = (y − 5,05) / 4 (a doua latură e mai departe și de partea greșită).
      const b = v[j * nx + 999]!, hb = (y - 5.05) / 4, eb = extrudareO(99.95, y, oc, p.o, o);
      if (Math.abs(b - hb) > 1e-5 || Math.abs(eb - hb) > 1e-9) rau.push(`${colturi}, coloana 999, rândul ${j}: ${b}, oracolul ${eb}, pe hârtie ${hb}`);
    }
  }
  assert.deepEqual(rau, []);
});

test('extrudarea la stânga, chiar în suprapunere (vârful la 2,5 rotunjiri de centrul unei celule): latura sau arcul vecin hotărăște partea', () => {
  const W = 2, c = 0.1, nx = 1100, ny = 200, p = rampa(W), rau: string[] = [];
  // 2,5 · zero lângă (100; 6): în suprapunere (cel mult 4 · zero), dar strict de partea greșită a bucății vecine (peste zero).
  const off = 2.5e-12 * (1 + 100.05 + 6), XV = 100.05 - off, ch = (195 * Math.PI) / 180, b90 = Math.tan(Math.PI / 8);
  // Arcul de 90° pe coarda de 10 mm: raza 10 / (2 sin 45°); centrul, la stânga tangentei din start (150°).
  const r7 = 10 / (2 * Math.sin(Math.PI / 4));
  const coloana1000: [number, number][] = Array.from({ length: 20 }, (_, q) => [1000, 51 + q]);
  const cazuri: { nume: string; pts: PunctO[]; bulge?: number[]; goale: [number, number][]; pline: [number, number, (x: number, y: number) => number][] }[] = [
    // Latura, apoi latura în sus: coloana 1000, dincolo de capătul primei, e la dreapta celei de-a doua.
    { nume: 'latură → latură', pts: [[0.05, 5.05], [XV, 5.05], [XV, 25]], goale: [[1000, 52], [1000, 60]], pline: [[999, 52, (x, y) => Math.min(y - 5.05, XV - x)], [999, 60, (x, y) => Math.min(y - 5.05, XV - x)]] },
    // Prima latură la off deasupra rândului 50; banda celei de-a doua, lungită înapoi, nu umple rândul (de partea greșită a primei).
    { nume: 'latură → latură, înapoi', pts: [[0.05, 5.05 + off], [100.05, 5.05 + off], [100.05, 105]], goale: [[999, 50], [990, 50]], pline: [[999, 51, (x, y) => Math.min(y - 5.05 - off, 100.05 - x)], [990, 51, (x, y) => Math.min(y - 5.05 - off, 100.05 - x)]] },
    // Latura, apoi un arc de 90° care pleacă la 150° (în sens trigonometric): dincolo de capătul laturii, în afara cercului lui.
    { nume: 'latură → arc', pts: [[0.05, 5.05], [XV, 5.05], [XV + 10 * Math.cos(ch), 5.05 + 10 * Math.sin(ch)]], bulge: [0, b90, 0], goale: [[1000, 52], [1000, 60]], pline: [[999, 52, (_x, y) => y - 5.05], [999, 60, (_x, y) => y - 5.05]] },
    // Arcul de 90° (centrul la (XV; 10,05), raza 5) se termină jos pe cerc, apoi latura la 150°: dincolo de raza capătului.
    { nume: 'arc → latură', pts: [[XV - 5, 10.05], [XV, 5.05], [XV - 20 * Math.cos(Math.PI / 6), 15.05]], bulge: [b90, 0, 0], goale: [[1000, 52], [1000, 58]], pline: [[999, 52, (x, y) => 5 - Math.hypot(x - XV, y - 10.05)], [999, 58, (x, y) => 5 - Math.hypot(x - XV, y - 10.05)]] },
    // Începutul arcului după latură (latura la off deasupra rândului 50): sub vârf, înaintea razei startului, de partea greșită
    // a laturii; lângă el, pe arc, înăuntrul cercului.
    { nume: 'începutul arcului', pts: [[0.05, 5.05 + off], [100.05, 5.05 + off], [100.05 + 10 * Math.cos(ch), 5.05 + off + 10 * Math.sin(ch)]], bulge: [0, b90, 0], goale: [[1000, 50]], pline: [[999, 50, (x, y) => r7 - Math.hypot(x - (100.05 - r7 / 2), y - (5.05 + off - (r7 * Math.sqrt(3)) / 2))]] },
    // Latura, apoi un arc orar care pleacă la 150° (a doua recenzie, Q06): dincolo de capătul laturii, în cercul arcului, adică
    // la dreapta lui (partea față de un arc orar e întoarsă); coloana 1000, rândurile 51–70.
    ...[-0.3, -0.8].map((b) => {
      const sw = 4 * Math.atan(b), cd = (150 * Math.PI) / 180 + sw / 2;
      return { nume: `latură → arc orar (bulge ${b})`, pts: [[0.05, 5.05], [XV, 5.05], [XV + 10 * Math.cos(cd), 5.05 + 10 * Math.sin(cd)]] as PunctO[], bulge: [0, b, 0], goale: coloana1000, pline: [[999, 52, (_x: number, y: number) => y - 5.05]] as [number, number, (x: number, y: number) => number][] };
    }),
    // Un arc mai mare de 180° (centrul la (XV; 8,05), raza 3) se termină jos, spre est, apoi latura la 150° (a doua recenzie,
    // Q08): dincolo de raza capătului, la dreapta laturii; coloana 1000, rândurile 51–70.
    ...[1.5, 3].map((b) => {
      const a0 = -Math.PI / 2 - 4 * Math.atan(b), P: PunctO = [XV + 3 * Math.cos(a0), 8.05 + 3 * Math.sin(a0)];
      return { nume: `arc de ${Math.round((4 * Math.atan(b) * 180) / Math.PI)}° → latură`, pts: [P, [XV, 5.05], [XV - 20 * Math.cos(Math.PI / 6), 15.05]] as PunctO[], bulge: [b, 0, 0], goale: coloana1000, pline: [[999, 52, (x: number, y: number) => 3 - Math.hypot(x - XV, y - 8.05)]] as [number, number, (x: number, y: number) => number][] };
    }),
  ];
  for (const cz of cazuri) {
    for (const colturi of ['ascutite', 'rotunjite'] as const) {
      const o: ExtrudareO = { asezare: 'stanga', colturi, capete: 'drepte' }, cl = cale(cz.pts, false, cz.bulge), v = strat(nx, ny, c, extrudare(cl.c, p, o));
      for (const [i, j] of cz.goale) {
        const w = v[j * nx + i]!, e = extrudareO((i + 0.5) * c, (j + 0.5) * c, cl.o, p.o, o);
        if (!Number.isNaN(w) || !Number.isNaN(e)) rau.push(`${cz.nume}, ${colturi}, (${i}, ${j}): ${w}, oracolul ${e} (gol)`);
      }
      for (const [i, j, u] of cz.pline) {
        const x = (i + 0.5) * c, y = (j + 0.5) * c, h = u(x, y) / 4, w = v[j * nx + i]!, e = extrudareO(x, y, cl.o, p.o, o);
        if (Math.abs(w - h) > 1e-5 || Math.abs(e - h) > 1e-9) rau.push(`${cz.nume}, ${colturi}, (${i}, ${j}): ${w}, oracolul ${e}, pe hârtie ${h}`);
      }
    }
  }
  assert.deepEqual(rau, []);
});

test('extrudarea centrată, capătul drept la 5,5 rotunjiri de centrul unei coloane: coloana de dincolo e goală (suprapunerea, cel mult 4 · zero)', () => {
  const W = 2, c = 0.1, nx = 1100, ny = 120, p = rampa(W), rau: string[] = [];
  // Capătul la 5,5 · zero(100,05; 6,05) înaintea centrului coloanei 1000: dincolo de suprapunere pe toate rândurile judecate.
  const XE = 100.05 - 5.5e-12 * (1 + 100.05 + 6.05), pts: PunctO[] = [[0.05, 5.05], [XE, 5.05]];
  for (const colturi of ['ascutite', 'rotunjite'] as const) {
    const o: ExtrudareO = { asezare: 'mijloc', colturi, capete: 'drepte' }, cl = cale(pts, false), v = strat(nx, ny, c, extrudare(cl.c, p, o));
    for (let j = 41; j <= 60; j++) {
      const y = (j + 0.5) * c, a = v[j * nx + 1000]!, ea = extrudareO(100.05, y, cl.o, p.o, o);
      if (!Number.isNaN(a) || !Number.isNaN(ea)) rau.push(`${colturi}, coloana 1000, rândul ${j}: ${a}, oracolul ${ea}`);
      // Coloana 999, în bandă: u = W / 2 − (y − 5,05), de ambele părți.
      const h = (W / 2 - (y - 5.05)) / 4, b = v[j * nx + 999]!, eb = extrudareO(99.95, y, cl.o, p.o, o);
      if (Math.abs(b - h) > 1e-5 || Math.abs(eb - h) > 1e-9) rau.push(`${colturi}, coloana 999, rândul ${j}: ${b}, oracolul ${eb}, pe hârtie ${h}`);
    }
  }
  assert.deepEqual(rau, []);
});

test('extrudarea centrată, capătul drept la 2,5 rotunjiri de centrul unei coloane: coloana de dincolo e plină (suprapunerea, cel puțin 2,5 · zero)', () => {
  // Proba de jos a suprapunerii (cea de sus: la 5,5 rotunjiri, goală): cu 4 · zero, banda acoperă coloana 1000, h pe hârtie
  // (rândul 60, la y = 6,05, e chiar marginea profilului, u = 0: lăsat afară).
  const W = 2, c = 0.1, nx = 1100, ny = 120, p = rampa(W), rau: string[] = [];
  const XE = 100.05 - 2.5e-12 * (1 + 100.05 + 6.05), pts: PunctO[] = [[0.05, 5.05], [XE, 5.05]];
  for (const colturi of ['ascutite', 'rotunjite'] as const) {
    const o: ExtrudareO = { asezare: 'mijloc', colturi, capete: 'drepte' }, cl = cale(pts, false), v = strat(nx, ny, c, extrudare(cl.c, p, o));
    for (let j = 41; j <= 59; j++) {
      const y = (j + 0.5) * c, h = (W / 2 - (y - 5.05)) / 4, a = v[j * nx + 1000]!, e = extrudareO(100.05, y, cl.o, p.o, o);
      if (!(Math.abs(a - h) <= 1e-5) || !(Math.abs(e - h) <= 1e-9)) rau.push(`${colturi}, coloana 1000, rândul ${j}: ${a}, oracolul ${e}, pe hârtie ${h}`);
    }
  }
  assert.deepEqual(rau, []);
});

test('extrudarea centrată, un arc de 90° cu capătul drept la 2,5 (plin) și la 5,5 (gol) rotunjiri de centrul unei coloane: suprapunerea arcului, de jos și de sus', () => {
  // Proba lui Q01, pe arc (recenzia lui 21.E↑-5: banda arcului cu 1 · zero în loc de 4 · zero trecea de toate probele). Arcul,
  // în sens trigonometric, de la (XE − 5; 10,05) la (XE; 5,05), se termină jos pe cercul cu centrul (XE; 10,05), spre est: raza
  // capătului e verticala x = XE. La 2,5 rotunjiri dincolo de ea, banda acoperă coloana 1000 (u = W / 2 − (5 − ρ), cu ρ la
  // centru); la 5,5, coloana e goală.
  const W = 2, c = 0.1, nx = 1100, ny = 160, p = rampa(W), rau: string[] = [], b90 = Math.tan(Math.PI / 8);
  for (const [rot, plina] of [[2.5, true], [5.5, false]] as const) {
    const XE = 100.05 - rot * 1e-12 * (1 + 100.05 + 6.05), pts: PunctO[] = [[XE - 5, 10.05], [XE, 5.05]];
    for (const colturi of ['ascutite', 'rotunjite'] as const) {
      const o: ExtrudareO = { asezare: 'mijloc', colturi, capete: 'drepte' }, cl = cale(pts, false, [b90, 0]), v = strat(nx, ny, c, extrudare(cl.c, p, o));
      for (let j = 41; j <= 59; j++) {
        const y = (j + 0.5) * c, a = v[j * nx + 1000]!, e = extrudareO(100.05, y, cl.o, p.o, o);
        if (plina) {
          const h = (W / 2 - (5 - Math.hypot(100.05 - XE, 10.05 - y))) / 4;
          if (!(Math.abs(a - h) <= 1e-5) || !(Math.abs(e - h) <= 1e-9)) rau.push(`${rot} rotunjiri, ${colturi}, rândul ${j}: ${a}, oracolul ${e}, pe hârtie ${h}`);
        } else if (!Number.isNaN(a) || !Number.isNaN(e)) rau.push(`${rot} rotunjiri, ${colturi}, rândul ${j}: ${a}, oracolul ${e} (gol)`);
      }
    }
  }
  assert.deepEqual(rau, []);
});

test('extrudarea, o latură de 30 000 mm cu capătul (sau începutul) lângă originea grilei: celulele chiar pe normala lui sunt ale benzii, h pe hârtie', () => {
  // Recenzia lui 21.E↑-5: t se socotea din începutul îndepărtat, deci (t − 1) · L greșea cu până la 6 · zero față de zero-ul
  // celulei; (4; 2), (7; 3), (13; 5) ieșeau goale. Latura pe (1; −3) / √10 până la (0,15; 0,15), apoi în sus: centrele
  // (0,15 + 0,3 m; 0,15 + 0,1 m) sunt pe normala capătului, la stânga, de partea greșită a celei de-a doua laturi.
  const c = 0.1, n = 100, l = Math.hypot(1, 3), tx = 1 / l, ty = -3 / l, L = 30_000, rau: string[] = [];
  // Și calea întoarsă, la dreapta: aceleași celule, pe normala începutului laturii lungi, după o latură scurtă.
  const dus: PunctO[] = [[0.15 - L * tx, 0.15 - L * ty], [0.15, 0.15], [0.15, 12.15]], p = rampa(4);
  for (const [pts, asezare] of [[dus, 'stanga'], [[...dus].reverse(), 'dreapta']] as const) {
    const cl = cale(pts, false);
    for (const colturi of ['ascutite', 'rotunjite'] as const) {
      const o: ExtrudareO = { asezare, colturi, capete: 'drepte' }, v = strat(n, n, c, extrudare(cl.c, p, o));
      // m ≤ 12: la m = 13, distanța (13 · 0,1 · √10 ≈ 4,11) trece de profil.
      for (let m = 1; m <= 12; m++) {
        const i = 1 + 3 * m, j = 1 + m, x = (i + 0.5) * c, y = (j + 0.5) * c, h = Math.hypot(x - 0.15, y - 0.15) / 4;
        const w = v[j * n + i]!, e = extrudareO(x, y, cl.o, p.o, o);
        if (!(Math.abs(w - h) <= 1e-5) || !(Math.abs(e - h) <= 1e-9)) rau.push(`${asezare}, ${colturi}, (${i}, ${j}): ${w}, oracolul ${e}, pe hârtie ${h}`);
      }
    }
  }
  assert.deepEqual(rau, []);
});

test('extrudarea la stânga, laturi de 12 … 30 000 mm care se termină lângă originea grilei, pe 20 de direcții: fiecare celulă de pe normala capătului, ca pe hârtie, în cod și în oracol', () => {
  // Întoarcerea spre stânga (de partea așezării), deci celulele de pe normala capătului sunt de partea greșită a laturii a doua și
  // le acoperă doar banda primei (u = distanța la vârf). În cod și în oracol, distanța de dincolo de capăt se socotește din capăt.
  const c = 0.1, n = 60, W = 4, p = rampa(W), rau: string[] = [], dirs: PunctO[] = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [-1, -1], [1, -1], [2, 1], [1, 2], [-1, 2], [-2, 1], [-2, -1], [-1, -2], [1, -2], [2, -1], [3, 1], [-1, 3], [1, -3], [3, -1]];
  let judecate = 0;
  for (const L of [12, 1000, 8000, 30_000]) {
    for (const [iv, jv] of [[2, 2], [5, 3]] as const) {
      for (const [ax, ay] of [[1, -1], [2, -1], [1, -2], [3, -1], [1, -3]] as const) {
        const la = Math.hypot(ax, ay), ti: PunctO = [ax / la, ay / la];
        for (const [bx, by] of dirs) {
          const lb = Math.hypot(bx, by), to: PunctO = [bx / lb, by / lb], dot = ti[0] * to[0] + ti[1] * to[1], cr = ti[0] * to[1] - ti[1] * to[0];
          if (!(dot < -0.05 && cr > 0)) continue;
          const V: PunctO = [(iv + 0.5) * c, (jv + 0.5) * c], pts: PunctO[] = [[V[0] - L * ti[0], V[1] - L * ti[1]], V, [V[0] + 12 * to[0], V[1] + 12 * to[1]]], cl = cale(pts, false);
          for (const colturi of ['ascutite', 'rotunjite'] as const) {
            const o: ExtrudareO = { asezare: 'stanga', colturi, capete: 'drepte' }, v = strat(n, n, c, extrudare(cl.c, p, o));
            for (let m = 1; ; m++) {
              const i = iv - m * ay, j = jv + m * ax, x = (i + 0.5) * c, y = (j + 0.5) * c, u = Math.hypot(x - V[0], y - V[1]);
              if (u > W - 1e-9 || i < 0 || j < 0 || i >= n || j >= n) break;
              judecate++;
              const w = v[j * n + i]!, e = extrudareO(x, y, cl.o, p.o, o), h = u / 4;
              if (!(Math.abs(w - h) <= 1e-5) || !(Math.abs(e - h) <= 1e-9)) rau.push(`L = ${L}, V (${iv}, ${jv}), (${ax}, ${ay}) → (${bx}, ${by}), ${colturi}, (${i}, ${j}): ${w}, oracolul ${e}, pe hârtie ${h}`);
            }
          }
        }
      }
    }
  }
  assert.ok(judecate >= 3000, `doar ${judecate} celule`);
  assert.deepEqual(rau.slice(0, 4), [], `${rau.length} celule altfel`);
});

// ---- Celulele chiar pe normala unui capăt (a doua recenzie a lui 21.E↑-4) ----

test('extrudarea la stânga, latura la 45° cu vârfurile pe grilă: fiecare celulă chiar pe normala capătului ei e acoperită de bandă, h pe hârtie', () => {
  // (20; 20) → (30; 30) → (10; 30), rampa de 8 mm la stânga, celula de 0,1: centrele (29,95 − 0,1 m; 30,05 + 0,1 m) sunt chiar
  // pe normala capătului primei laturi (t = 1, calculat 1 ± ulp), la stânga ei, de partea greșită a celei de-a doua. Domeniul
  // benzii e închis: banda le acoperă, u = distanța la (30; 30). (Cu regula vecinei aplicată și în rotunjire, 38 din 57 erau goale.)
  const c = 0.1, n = 400, p = rampa(8), cl = cale([[20, 20], [30, 30], [10, 30]], false), rau: string[] = [];
  for (const colturi of ['ascutite', 'rotunjite'] as const) {
    const o: ExtrudareO = { asezare: 'stanga', colturi, capete: 'drepte' }, v = strat(n, n, c, extrudare(cl.c, p, o));
    let pe = 0;
    for (let m = 0; m < 200; m++) {
      const i = 299 - m, j = 300 + m, x = (i + 0.5) * c, y = (j + 0.5) * c, d = Math.hypot(x - 30, y - 30);
      if (d > 8) break;
      pe++;
      const h = d / 4, w = v[j * n + i]!, e = extrudareO(x, y, cl.o, p.o, o);
      if (!(Math.abs(w - h) <= 1e-5) || !(Math.abs(e - h) <= 1e-9)) rau.push(`${colturi}, (${i}, ${j}): ${w}, oracolul ${e}, pe hârtie ${h}`);
    }
    assert.equal(pe, 57);
  }
  assert.deepEqual(rau.slice(0, 6), [], `${rau.length} celule altfel`);
});

test('extrudarea la stânga, latura apoi un arc orar: celula chiar pe normala capătului laturii e a benzii ei, h pe hârtie', () => {
  // (4; 6) → (7; 5) → arcul de bulge −0,2 → (7; 10) → (4; 9): (7,55; 6,65) − (7; 5) = (0,55; 1,65) e perpendicular pe (3; −1),
  // la stânga laturii, la 5,5 / √10 de ea; de partea greșită a arcului (în cercul lui orar).
  const c = 0.1, n = 120, pts: PunctO[] = [[4, 6], [7, 5], [7, 10], [4, 9]], bulge = [0, -0.2, 0, 0], h = 5.5 / Math.sqrt(10) / 4, rau: string[] = [];
  for (const W of [2, 4, 8]) {
    for (const colturi of ['ascutite', 'rotunjite'] as const) {
      for (const capete of ['drepte', 'rotunjite'] as const) {
        const p = rampa(W), o: ExtrudareO = { asezare: 'stanga', colturi, capete }, cl = cale(pts, false, bulge), v = strat(n, n, c, extrudare(cl.c, p, o));
        const w = v[66 * n + 75]!, e = extrudareO(7.55, 6.65, cl.o, p.o, o);
        if (!(Math.abs(w - h) <= 1e-5) || !(Math.abs(e - h) <= 1e-9)) rau.push(`W = ${W}, ${colturi}, ${capete}: ${w}, oracolul ${e}, pe hârtie ${h}`);
      }
    }
  }
  assert.deepEqual(rau, []);
});

/** Bucățile căii (ca la oracol), doar cât trebuie pentru normalele capetelor: capetele și, la arc, centrul. */
function normaleCapete(pts: readonly PunctO[], bulge: readonly number[], inchisa: boolean): { px: number; py: number; nx: number; ny: number }[] {
  const out: { px: number; py: number; nx: number; ny: number }[] = [], n = pts.length, m = inchisa ? n : n - 1;
  for (let i = 0; i < m; i++) {
    const [ax, ay] = pts[i]!, [bx, by] = pts[(i + 1) % n]!, L = Math.hypot(bx - ax, by - ay), beta = bulge[i] ?? 0;
    if (!(L > 0)) continue;
    if (!beta) { for (const [px, py] of [[ax, ay], [bx, by]] as const) out.push({ px, py, nx: (bx - ax) / L, ny: (by - ay) / L }); continue; }
    // La arc, normala capătului e raza: distanța la ea, din produsul vectorial cu raza unitară.
    const f = (1 - beta * beta) / (4 * beta), cx = (ax + bx) / 2 - f * (by - ay), cy = (ay + by) / 2 + f * (bx - ax);
    for (const [px, py] of [[ax, ay], [bx, by]] as const) { const r = Math.hypot(px - cx, py - cy); out.push({ px, py, nx: -(py - cy) / r, ny: (px - cx) / r }); }
  }
  return out;
}

test('extrudarea: pe un corpus cu vârfurile pe grilă și arce, fiecare celulă chiar pe normala unui capăt (în 10 rotunjiri), ca oracolul', () => {
  // Corpusul recenziei (vârfurile pe grila de 1, 0,5 sau 0,1 mm, ori oriunde; arce; toate așezările): celulele de pe normalele
  // capetelor, unde calculul lui t (sau al zonei arcului) cade de o parte sau de alta a lui 1 cu un ulp. Fără iertare.
  const rnd = samanta(1), n = 120, rau: string[] = [];
  let judecate = 0;
  for (let caz = 0; caz < 70; caz++) {
    const c = [0.1, 0.2, 0.25, 0.5][Math.floor(rnd() * 4)]!, S = n * c, pas = [1, 0.5, 0.1, 0][Math.floor(rnd() * 4)]!;
    const rot = (v: number): number => (pas ? Math.round(v / pas) * pas : v);
    const k = 2 + Math.floor(rnd() * 4), pts: PunctO[] = [], bulge: number[] = [];
    for (let q = 0; q < k; q++) { pts.push([rot(S * (0.15 + 0.7 * rnd())), rot(S * (0.15 + 0.7 * rnd()))]); bulge.push(rnd() < 0.35 ? [0.3, -0.5, 1, -1, 1.5, -0.2][Math.floor(rnd() * 6)]! : 0); }
    const inchisa = rnd() < 0.3, W = [2, 4, 8][Math.floor(rnd() * 3)]!, p = rampa(W), cl = cale(pts, inchisa, bulge), nrm = normaleCapete(pts, bulge, inchisa);
    for (const asezare of ['stanga', 'dreapta', 'mijloc'] as const) {
      for (const colturi of ['ascutite', 'rotunjite'] as const) {
        for (const capete of ['drepte', 'rotunjite'] as const) {
          if (inchisa && capete === 'rotunjite') continue;
          const o: ExtrudareO = { asezare, colturi, capete }, r = stratDinVectori({ nx: n, ny: n, celula: c }, ID, extrudare(cl.c, p, o));
          if (!r.ok) continue;
          for (let j = 0; j < n; j++) {
            for (let i = 0; i < n; i++) {
              const x = (i + 0.5) * c, y = (j + 0.5) * c, zero = 1e-12 * (1 + x + y);
              if (!nrm.some((q) => Math.abs((x - q.px) * q.nx + (y - q.py) * q.ny) <= 10 * zero)) continue;
              judecate++;
              const w = r.valori[j * n + i]!, e = extrudareO(x, y, cl.o, p.o, o);
              if (Number.isNaN(w) !== Number.isNaN(e) || (!Number.isNaN(w) && Math.abs(w - e) > 1e-4)) rau.push(`${caz} c=${c} W=${W} ${asezare} ${colturi} ${capete} (${x}, ${y}): ${w}, oracolul ${e}; ${JSON.stringify(pts)} ${JSON.stringify(bulge)} ${inchisa}`);
            }
          }
        }
      }
    }
  }
  assert.ok(judecate >= 8_000, `doar ${judecate} celule pe normale`);
  assert.deepEqual(rau.slice(0, 4), [], `${rau.length} celule altfel`);
});

test('extrudarea: vârfurile în centrele celulelor, pe 8 direcții, arce de 53°–254°: fiecare celulă chiar pe raza unui capăt de arc (în 10 rotunjiri), ca oracolul', () => {
  // Razele capetelor arcelor trec prin centre de celule (a doua recenzie: Q05, banda arcului fără suprapunere, și Q11, capătul
  // arcului fără suprapunere, nu sunt echivalente: aici lasă goale celule pe care oracolul le umple). Se iartă doar golul față
  // de un plin chiar la marginea profilului (u = 0 sau W), unde oracolul sare la ±1e-6 (ca în `fataDeOracol`): cel mult 50 de
  // celule (21.E↑-6: 21 din 82 314, toate la u = W, ca în main). Două valori pline diferite nu se iartă niciodată.
  const rnd = samanta(1), n = 100, rau: string[] = [];
  let judecate = 0, margine = 0;
  for (let caz = 0; caz < 60; caz++) {
    const c = [0.1, 0.2, 0.25, 0.5, 1][Math.floor(rnd() * 5)]!, S = n * c, centru = (v: number): number => (Math.floor(v / c) + 0.5) * c;
    const k = 2 + Math.floor(rnd() * 3), pts: PunctO[] = [], bulge: number[] = [];
    let x = centru(S * (0.3 + 0.4 * rnd())), y = centru(S * (0.3 + 0.4 * rnd()));
    for (let q = 0; q < k; q++) {
      pts.push([x, y]);
      const arc = rnd() < 0.6, lung = c * (2 + Math.floor(rnd() * 30)), d = Math.floor(rnd() * 8);
      bulge.push(arc ? [1, -1, Math.tan(Math.PI / 8), -Math.tan(Math.PI / 8), 0.5, -0.5, 2, -2][Math.floor(rnd() * 8)]! : 0);
      x += [1, 1, 0, -1, -1, -1, 0, 1][d]! * lung; y += [0, 1, 1, 1, 0, -1, -1, -1][d]! * lung;
    }
    pts.push([x, y]); bulge.push(0);
    const W = [1, 2, 4, 8][Math.floor(rnd() * 4)]!, inchisa = rnd() < 0.25, p = rampa(W), cl = cale(pts, inchisa, bulge);
    const nrm = normaleCapete(pts, bulge, inchisa).filter((_, q) => bulge[Math.floor(q / 2)]);
    for (const asezare of ['stanga', 'dreapta', 'mijloc'] as const) {
      for (const colturi of ['ascutite', 'rotunjite'] as const) {
        for (const capete of ['drepte', 'rotunjite'] as const) {
          if (inchisa && capete === 'rotunjite') continue;
          const o: ExtrudareO = { asezare, colturi, capete }, r = stratDinVectori({ nx: n, ny: n, celula: c }, ID, extrudare(cl.c, p, o));
          if (!r.ok) continue;
          for (let j = 0; j < n; j++) {
            for (let i = 0; i < n; i++) {
              const xc = (i + 0.5) * c, yc = (j + 0.5) * c, zero = 1e-12 * (1 + xc + yc);
              if (!nrm.some((q) => Math.abs((xc - q.px) * q.nx + (yc - q.py) * q.ny) <= 10 * zero)) continue;
              judecate++;
              const w = r.valori[j * n + i]!, e = extrudareO(xc, yc, cl.o, p.o, o);
              if (!(Number.isNaN(w) !== Number.isNaN(e) || (!Number.isNaN(w) && Math.abs(w - e) > 1e-4))) continue;
              // Gol față de plin, cu plinul chiar la marginea profilului (u = 0 sau u = W: distanța la cale e W / 2, centrat, ori 0
              // sau W, pe o parte), unde oracolul sare la ±1e-6: golul și plinul sunt la egalitate (altă discontinuitate decât
              // razele capetelor); iertată, dar numărată.
              if (Number.isNaN(w) !== Number.isNaN(e)) {
                const plin = Number.isNaN(w) ? e : w, q = 1e-6;
                const sare = [extrudareO(xc + q, yc, cl.o, p.o, o), extrudareO(xc - q, yc, cl.o, p.o, o), extrudareO(xc, yc + q, cl.o, p.o, o), extrudareO(xc, yc - q, cl.o, p.o, o)].some((z) => Number.isNaN(z) !== Number.isNaN(e));
                if (sare && (Math.abs(plin) <= 1e-6 || Math.abs(plin - W / 4) <= 1e-6)) { margine++; continue; }
              }
              rau.push(`${caz} c=${c} W=${W} ${asezare} ${colturi} ${capete} (${xc}, ${yc}): ${w}, oracolul ${e}; ${JSON.stringify(pts)} ${JSON.stringify(bulge)} ${inchisa}`);
            }
          }
        }
      }
    }
  }
  assert.ok(judecate >= 5_000, `doar ${judecate} celule pe razele capetelor`);
  assert.ok(margine <= 50, `${margine} celule la marginea profilului (cel mult 50)`);
  assert.deepEqual(rau.slice(0, 4), [], `${rau.length} celule altfel`);
});

// ---- Oracolul, par-impar ----

/** Poligonul eșantionat al căii închise (arcele din câte 96 de puncte). */
function poligon(pts: readonly PunctO[], bulge: readonly number[]): PunctO[] {
  const out: PunctO[] = [];
  for (let i = 0; i < pts.length; i++) {
    out.push(pts[i]!);
    if (bulge[i]) out.push(...arcO(pts[i]!, pts[(i + 1) % pts.length]!, bulge[i]!, 96).slice(0, -1));
  }
  return out;
}

/** Distanța de la (x, y) la poligon (la laturile lui). */
function laPoligon(x: number, y: number, p: readonly PunctO[]): number {
  let d = Infinity;
  for (let i = 0; i < p.length; i++) {
    const [ax, ay] = p[i]!, [bx, by] = p[(i + 1) % p.length]!, dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
    const t = l2 > 0 ? Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / l2)) : 0;
    d = Math.min(d, Math.hypot(x - ax - t * dx, y - ay - t * dy));
  }
  return d;
}

test('oracolul: înăuntrul unei căi închise cu arce, pe rândurile care trec prin capete de arc, e cel al poligonului eșantionat', () => {
  const rnd = samanta(31), c = 0.5, n = 100, rau: string[] = [];
  let judecate = 0;
  for (let caz = 0; caz < 60; caz++) {
    // Vârfurile în centrele celulelor, deci rândurile celulelor trec prin ele; arcele de ±0,5, ±1, ±0,3.
    const m = 3 + Math.floor(rnd() * 5), pts: PunctO[] = [], bulge: number[] = [];
    for (let k = 0; k < m; k++) pts.push([(Math.floor(8 + rnd() * 84) + 0.5) * c, (Math.floor(8 + rnd() * 84) + 0.5) * c]);
    for (let k = 0; k < m; k++) bulge.push(rnd() < 0.5 ? [0.5, -0.5, 1, -1, 0.3, -0.3][Math.floor(rnd() * 6)]! : 0);
    const pol = poligon(pts, bulge), oc: CaleO = { puncte: pts, inchisa: true, bulge };
    // Rândurile prin vârfuri (unde greșea oracolul) și, din 9 în 9, celelalte.
    const randuri = new Set(pts.map(([, y]) => Math.floor(y / c)));
    for (let j = 0; j < n; j += 9) randuri.add(j);
    let n0 = 0, ex = '';
    for (const j of randuri) {
      for (let i = 0; i < n; i++) {
        const x = (i + 0.5) * c, y = (j + 0.5) * c;
        if (laPoligon(x, y, pol) < 0.05) continue;
        judecate++;
        if (inauntruCaleO(x, y, oc) !== inPoligonO(x, y, pol)) { n0++; if (!ex) ex = ` (${x}, ${y})`; }
      }
    }
    if (n0 > 0) rau.push(`${caz}: ${n0}${ex} ${JSON.stringify(pts)} ${JSON.stringify(bulge)}`);
  }
  assert.ok(judecate > 80_000, `doar ${judecate} celule judecate`);
  assert.deepEqual(rau.slice(0, 4), [], `${rau.length} căi cu diferențe`);
});

const INCHISE_CU_ARCE: readonly { readonly nume: string; readonly pts: readonly PunctO[]; readonly bulge: readonly number[]; readonly c: number; readonly n: number }[] = [
  { nume: 'exemplul recenziei', pts: [[39.5, 37.5], [27.5, 37.5], [45.5, 37.5], [81.5, 28.5], [87.5, 32.5], [66.5, 32.5]], bulge: [0, -0.5, 0, 0, 0, -1], c: 1, n: 100 },
  { nume: 'cazul 40 (c = 1)', pts: [[63.5, 64.5], [75.5, 76.5], [61.5, 69.5], [65.5, 65.5]], bulge: [0, -0.5, 0, 0], c: 1, n: 100 },
  { nume: 'cazul 66 (c = 0,25)', pts: [[10.375, 14.625], [12.375, 20.625], [12.875, 20.125], [17.375, 26.125], [21.375, 30.125], [14.375, 24.875]], bulge: [0, 0, 1, 0, 0, -0.5], c: 0.25, n: 160 },
];

for (const cz of INCHISE_CU_ARCE) {
  test(`extrudarea închisă cu arce, ${cz.nume}: fiecare celulă ca oracolul (rândurile prin capetele arcelor)`, () => {
    const cl = cale(cz.pts, true, cz.bulge), rau: string[] = [];
    for (const [asezare, p] of [['dreapta', PROFIL_SEMICERC], ['stanga', PROFIL_SEMICERC], ['mijloc', PROFIL_RAMPA]] as const) {
      const o: ExtrudareO = { asezare, colturi: 'rotunjite', capete: 'drepte' }, v = strat(cz.n, cz.n, cz.c, extrudare(cl.c, p, o));
      const { dif, iertate, pline } = fataDeOracol(v, cz.n, cz.n, cz.c, cl.o, p.o, o);
      if (dif.length > 0) rau.push(`${asezare}: ${dif.length}, ${dif[0]}`);
      assert.ok(iertate <= Math.max(4, 0.01 * pline), `${asezare}: ${iertate} celule iertate din ${pline}`);
    }
    assert.deepEqual(rau, []);
  });
}

test('extrudarea: exemplul recenziei, celula (23,5; 37,5), vădit în afară, la dreapta (în afară) e plină, h pe hârtie', () => {
  const cz = INCHISE_CU_ARCE[0]!, o: ExtrudareO = { asezare: 'dreapta', colturi: 'rotunjite', capete: 'drepte' };
  const v = strat(cz.n, cz.n, cz.c, extrudare(cale(cz.pts, true, cz.bulge).c, PROFIL_SEMICERC, o));
  // Cel mai apropiat punct al căii e vârful (27,5; 37,5), la 4 mm: în afară, u = 4, h = √(16 − 0) = 4.
  assert.equal(v[37 * cz.n + 23], 4);
  assert.equal(extrudareO(23.5, 37.5, { puncte: cz.pts, inchisa: true, bulge: cz.bulge }, PROFIL_SEMICERC.o, o), 4);
});

// ---- Capetele rotunjite lângă arce mici, pe o parte ----

test('extrudarea pe o parte, cu capete rotunjite și arce la capetele căii, W mult mai mare decât calea: ca oracolul', () => {
  const rnd = samanta(5), n = 60, rau: string[] = [];
  let cazuri = 0;
  for (let caz = 0; caz < 260; caz++) {
    // Calea de 1–3 bucăți, arce la capete (bulge până la ±3), mică față de profil (W până la 15 mm).
    const c = [0.1, 0.25, 0.5, 1][Math.floor(rnd() * 4)]!, lat = n * c, k = 1 + Math.floor(rnd() * 3), pts: PunctO[] = [], bulge: number[] = [];
    let x = lat * (0.3 + 0.4 * rnd()), y = lat * (0.3 + 0.4 * rnd());
    for (let q = 0; q <= k; q++) {
      const b = (rnd() - 0.5) * (rnd() < 0.5 ? 1 : 6), esteArc = q === 0 || q === k - 1 || rnd() < 0.5;
      pts.push([x, y]); bulge.push(q < k && esteArc ? b : 0);
      x += (rnd() - 0.5) * lat * (rnd() < 0.5 ? 0.1 : 0.5); y += (rnd() - 0.5) * lat * (rnd() < 0.5 ? 0.1 : 0.5);
    }
    const W = [0.5, 2, 6, 15][Math.floor(rnd() * 4)]!, p = rampa(W), cl = cale(pts, false, bulge);
    for (const asezare of ['stanga', 'dreapta'] as const) {
      for (const colturi of ['rotunjite', 'ascutite'] as const) {
        const o: ExtrudareO = { asezare, colturi, capete: 'rotunjite' }, r = stratDinVectori({ nx: n, ny: n, celula: c }, ID, extrudare(cl.c, p, o));
        if (!r.ok) continue;
        cazuri++;
        const { dif, iertate, pline } = fataDeOracol(r.valori, n, n, c, cl.o, p.o, o);
        if (dif.length > 0 || iertate > Math.max(4, 0.01 * pline)) rau.push(`${caz} c=${c} W=${W} ${asezare} ${colturi}: ${dif.length} altfel, ${iertate} iertate; ${dif[0] ?? ''} ${JSON.stringify(pts)} ${JSON.stringify(bulge)}`);
      }
    }
  }
  assert.ok(cazuri >= 1000, `doar ${cazuri} extrudări`);
  assert.deepEqual(rau.slice(0, 4), [], `${rau.length} extrudări altfel`);
});

// ---- Costul pe arce dese și ordinea candidaților ----

test('ordinea candidaților unui bloc: o permutare, crescătoare după margine (și margini egale, 0, mici, mari; prin inserție până la 8, peste 65 536)', () => {
  const rnd = samanta(77), rau: string[] = [];
  for (const n of [1, 2, 3, 7, 8, 9, 150, 4000, 70_000]) {
    const m = new Float64Array(n);
    for (let a = 0; a < n; a++) m[a] = rnd() < 0.1 ? 0 : rnd() < 0.2 ? 1.5 : rnd() * 10 ** (6 * rnd() - 3);
    const ord = Array.from(ordineDupaMargine(m, n).subarray(0, n));
    if (ord.slice().sort((p, q) => p - q).some((v, i) => v !== i)) rau.push(`n = ${n}: nu e o permutare`);
    // Cheile au numărul în cei 16 biți de jos ai mantisei: două margini la sub 2⁻³⁶ relativ pot ieși inversate, nu mai mult.
    for (let a = 0; a + 1 < n; a++) if (m[ord[a]!]! > m[ord[a + 1]!]! * (1 + 2 ** -35)) { rau.push(`n = ${n}, locul ${a}: ${m[ord[a]!]} înaintea lui ${m[ord[a + 1]!]}`); break; }
  }
  assert.deepEqual(rau, []);
});


test('extrudarea: costul pe celulă (laturile judecate, numărate) pe o spirală de 4 000 de arce dese', () => {
  // Arcele de bulge 0,3 (66,8° fiecare), cu pasul crescând de la 0,5 la 8,5 mm: ~740 de spire în jurul lui (50, 50).
  const v: Varf[] = [];
  let x = 50, y = 50, a = 0;
  for (let k = 0; k <= 4000; k++) { v.push(A(x, y, 0.3)); a += 4 * Math.atan(0.3); const l = 0.5 + k * 0.002; x += l * Math.cos(a); y += l * Math.sin(a); }
  v.push(L(x, y));
  const W = 10, profil: Contur = { inchis: false, varfuri: [A(0, 0, -1), L(W, 0)] }, rau: string[] = [];
  // Măsurat la 21.E↑-3: 416 (centrat) și 162–173 (la stânga) de laturi pe celulă: arborele dădea fiecărui bloc banda tuturor
  // arcelor al căror cerc trecea pe lângă el, și ale celor al căror domeniu (între razele capetelor) nu-l atinge. La 21.E↑-4,
  // 80–100. (Blocuri mai mici, până la 2 × 2, coborau la ~20, dar arborele costa mai mult decât câștiga: 0,55 s față de 0,23 s
  // pe 1 000², centrat.)
  for (const asezare of ['mijloc', 'stanga'] as const) {
    for (const colturi of ['rotunjite', 'ascutite'] as const) {
      statisticaExtrudare.laturi = 0; statisticaExtrudare.celule = 0;
      const z = strat(400, 400, 0.25, { fel: 'extrudare', cale: { inchis: false, varfuri: v }, profil, asezare, colturi, capete: 'drepte', start: 0, scara: 1 });
      let pline = 0;
      for (const q of z) if (q === q) pline++;
      const pe = statisticaExtrudare.laturi / Math.max(1, statisticaExtrudare.celule);
      assert.ok(pline > 2000, `${asezare}, ${colturi}: doar ${pline} celule pline`);
      if (pe > 120) rau.push(`${asezare}, ${colturi}: ${pe.toFixed(1)} laturi pe celulă (cel mult 120)`);
    }
  }
  assert.deepEqual(rau, []);
});
