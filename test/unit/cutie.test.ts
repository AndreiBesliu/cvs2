/**
 * Felia 28.9↑s-2 (ADR 0297, S2), proba întâi: cutia programului scris (minimul și maximul pe X, Y și Z, în coordonatele
 * programului, peste rapide, tăieri și arcele cu extremele lor), pe hârtie și, pe corpusul CAM, față de un cititor
 * independent (`ajutor-dialecte.ts`) cu arcele eșantionate des, pe fiecare contract; cursa din `$$` ($130–$132) și
 * întinderea care o depășește (egal: nu; peste: da; fără `$$`: nimic).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cutiaProgramului, cursaDepasita, unesteCutii, type Cutie } from '../../src/post/cutie.ts';
import { cursaDin } from '../../src/ir/masina.ts';
import { GRBL_11 } from '../../src/post/contracte/grbl11.ts';
import { NCSTUDIO } from '../../src/post/contracte/ncstudio.ts';
import { RICHAUTO } from '../../src/post/contracte/richauto.ts';
import { CONTRACTE, ID_CONTRACTE } from '../../src/post/contracte/index.ts';
import type { Montaj } from '../../src/ir/montaj.ts';
import { calculeazaTraseul } from '../../src/jobs/calculCam.ts';
import { despacheteaza } from '../../src/jobs/impachetare.ts';
import { ASTEPTARE_AX } from '../../src/jobs/rezumat.ts';
import { posteaza, posteazaPeScule } from '../../src/post/post.ts';
import { textProgram } from '../../src/post/octeti.ts';
import { ORIGINI } from '../../src/ir/montaj.ts';
import { CORPUS_CAM } from './ajutor-corpus-cam.ts';
import { citesteProgram, type DialectCitit } from './ajutor-dialecte.ts';

const P = GRBL_11.comentariu;
const cutie = (text: string, comentariu = P): Cutie | null => cutiaProgramului(new TextEncoder().encode(text), comentariu);
const aproape = (a: number, b: number, eps = 1e-9): boolean => Math.abs(a - b) <= eps;
function egala(c: Cutie | null, min: readonly number[], max: readonly number[], inch = false, eps = 1e-9): void {
  assert.ok(c, 'fără cutie');
  for (let k = 0; k < 3; k++) {
    assert.ok(aproape(c.min[k] as number, min[k] as number, eps), `min[${k}]: ${c.min[k]} ≠ ${min[k]}`);
    assert.ok(aproape(c.max[k] as number, max[k] as number, eps), `max[${k}]: ${c.max[k]} ≠ ${max[k]}`);
  }
  assert.equal(c.inch, inch);
}

test('liniile: rapidele și tăierile, cu Z-ul sigur; comentariile nu sunt mișcări', () => {
  egala(cutie('G21 G90\n(X999 Y999)\nG0 Z5\nG0 X10 Y20 ; X888\nG1 Z-3 F300\nG1 X50\nG1 Y40\nG0 Z5\nM30\n'), [10, 20, -3], [50, 40, 5]);
  // O linie în coordonatele mașinii (G53, G28) nu e a programului; o axă fără nicio valoare rămâne fără întindere.
  egala(cutie('G0 X1 Y1 Z1\nG53 G0 Z-50\nG28 Z0\nG0 X2\n'), [1, 1, 1], [2, 1, 1]);
  egala(cutie('G0 Z5\nG1 Z-1 F100\n'), [0, 0, -1], [0, 0, 5]);
});

test('arcul care trece de cadrane: extremele lui, nu doar capetele', () => {
  // De la (10, 0), centrul în origine, spre (−10, 0): G3 trece prin sus (Y 10), G2 prin jos (Y −10).
  egala(cutie('G0 X10 Y0 Z0\nG3 X-10 Y0 I-10 J0 F100\n'), [-10, 0, 0], [10, 10, 0]);
  egala(cutie('G0 X10 Y0 Z0\nG2 X-10 Y0 I-10 J0 F100\n'), [-10, -10, 0], [10, 0, 0]);
  // Un sfert, de la 0° la 90°: doar capetele.
  egala(cutie('G0 X10 Y0 Z0\nG3 X0 Y10 I-10 J0 F100\n'), [0, 0, 0], [10, 10, 0]);
  // Trei sferturi, de la 0° la 270° în sens trigonometric: sus și stânga.
  egala(cutie('G0 X10 Y0 Z0\nG3 X0 Y-10 I-10 J0 F100\n'), [-10, -10, 0], [10, 10, 0]);
  // Centrul în altă parte: (100, 50), raza 5.
  egala(cutie('G0 X105 Y50 Z1\nG3 X95 Y50 I-5 J0 F100\n'), [95, 50, 1], [105, 55, 1]);
});

test('cercul întreg (capătul = startul) și elicea: tot cercul, Z între capete', () => {
  egala(cutie('G0 X10 Y0 Z0\nG2 X10 Y0 I-10 J0 F100\n'), [-10, -10, 0], [10, 10, 0]);
  egala(cutie('G0 X10 Y0 Z0\nG3 X10 Y0 Z-2 I-10 J0 F100\n'), [-10, -10, -2], [10, 10, 0]);
});

test('în inch: cutia în mm, cu `inch`; incremental (G91) se adună', () => {
  egala(cutie('G20 G90\nG0 X1 Y2 Z0.5\nG1 X3 F10\n'), [25.4, 50.8, 12.7], [76.2, 50.8, 12.7], true);
  egala(cutie('G21 G90\nG0 X10 Y10 Z5\nG91\nG1 X5 F100\nG1 Y-20\nG90\nG0 X0\n'), [0, -10, 5], [15, 10, 5]);
});

test('dialectele: apostroful (NcStudio), fără comentarii (RichAuto), `%` și `O…` (Syntec); un program fără mișcări n-are cutie', () => {
  egala(cutie("'X999\nG0 X1 Y2 Z3 'X777\n", NCSTUDIO.comentariu), [1, 2, 3], [1, 2, 3]);
  egala(cutie('G0 X1 Y2 Z3\nG1 X4 F100\n', RICHAUTO.comentariu), [1, 2, 3], [4, 2, 3]);
  egala(cutie('%\nO0001\n(cncvs2)\nG0 X1 Y2 Z3\n%\n'), [1, 2, 3], [1, 2, 3]);
  assert.equal(cutie('G21 G90\n(nimic)\nM5\nM30\n'), null);
  // O axă necunoscută până la prima ei valoare: doar axele scrise intră în cutie.
  egala(cutie('G0 Z5\nG0 X10 Y20\n'), [10, 20, 5], [10, 20, 5]);
});

test('cutiile unite: minimul minimelor și maximul maximelor; fără niciuna, nimic', () => {
  const a = cutie('G0 X0 Y0 Z5\nG1 X10 Y10 F1\n');
  const b = cutie('G0 X-5 Y3 Z-1\n');
  egala(unesteCutii([a, null, b]), [-5, 0, -1], [10, 10, 5]);
  assert.equal(unesteCutii([null]), null);
  const i = cutie('G20\nG0 X1 Y1 Z1\n');
  assert.equal(unesteCutii([i, i])?.inch, true);
  assert.equal(unesteCutii([i, a])?.inch, false);
});

test('cursa din `$$`: $130–$132 (mm); egal nu trece, peste trece; fără `$$`, nimic', () => {
  assert.deepEqual(cursaDin('$130=1300.000\n$131=1250\n$132=100 (z max travel, mm)\n$110=5000\nok\n'), { X: 1300, Y: 1250, Z: 100 });
  assert.deepEqual(cursaDin(''), {});
  assert.deepEqual(cursaDin('$130=0\n$131=abc\n$132=80\n$132=90\n'), {});
  assert.deepEqual(cursaDin('$131=600\n'), { Y: 600 });
  const c = cutie('G0 X-1220 Y-610 Z5\nG1 Z-18.3 F100\nG1 X1220 Y610\n');
  assert.ok(c);
  assert.deepEqual(cursaDepasita(c, { X: 2440, Y: 1220, Z: 23.3 }), []);
  assert.deepEqual(cursaDepasita(c, { X: 1300, Y: 1220, Z: 23.2 }).map((d) => d.axa), ['X', 'Z']);
  const x = cursaDepasita(c, { X: 1300 })[0];
  assert.ok(x && x.axa === 'X' && x.cursa === 1300 && aproape(x.intindere, 2440));
  assert.deepEqual(cursaDepasita(c, {}), []);
});

// ——— Pe corpusul CAM, pe fiecare contract, față de cititorul independent ———

const DIALECT = Object.fromEntries(ID_CONTRACTE.map((id) => {
  const k = CONTRACTE[id];
  const comentariu = k.comentariu === null ? 'niciunul' : k.comentariu.deschidere === "'" ? 'apostrof' : 'paranteze';
  return [id, { comentariu, pauza: k.pauza?.unitate ?? 's' } satisfies DialectCitit];
})) as Record<(typeof ID_CONTRACTE)[number], DialectCitit>;

/** Cutia văzută de cititorul independent: capetele fiecărei mișcări și arcele eșantionate la 0,25°, în mm. */
function cutieCitita(text: string, d: DialectCitit): { min: number[]; max: number[] } | null {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  const pune = (k: number, v: number | null): void => { if (v !== null) { min[k] = Math.min(min[k] as number, v); max[k] = Math.max(max[k] as number, v); } };
  let x: number | null = null, y: number | null = null;
  for (const e of citesteProgram(text, d).evenimente) {
    if (e.tip !== 'miscare') continue;
    if ((e.g === 2 || e.g === 3) && x !== null && y !== null && e.x !== null && e.y !== null && e.i !== undefined && e.j !== undefined) {
      const cx = x + e.i, cy = y + e.j, r = Math.hypot(e.i, e.j);
      const a0 = Math.atan2(y - cy, x - cx), a1 = Math.atan2(e.y - cy, e.x - cx);
      let s = e.g === 3 ? a1 - a0 : a0 - a1;
      while (s <= 1e-7) s += 2 * Math.PI;
      while (s > 2 * Math.PI + 1e-7) s -= 2 * Math.PI;
      const n = Math.max(1, Math.ceil(s / (Math.PI / 720)));
      for (let q = 0; q <= n; q++) {
        const a = a0 + (e.g === 3 ? 1 : -1) * s * (q / n);
        pune(0, cx + r * Math.cos(a));
        pune(1, cy + r * Math.sin(a));
      }
    }
    pune(0, e.x); pune(1, e.y); pune(2, e.z);
    x = e.x; y = e.y;
  }
  return Number.isFinite(min[0]) ? { min, max } : null;
}

test('corpusul CAM, pe fiecare contract și fiecare origine, în mm și în inch: cutia conține tot ce vede cititorul independent, la cel mult 0,01 mm', () => {
  let comparatii = 0;
  for (const caz of CORPUS_CAM) {
    const t = calculeazaTraseul(caz.doc);
    if (!t.ok) continue;
    const prog = despacheteaza(t.program);
    const foaie = caz.doc.foi[0]?.stoc;
    if (!foaie) continue;
    for (const origine of ORIGINI) {
      const montaj: Montaj = { foaie, origine, z0: 'sus' };
      for (const unitati of ['mm', 'inch'] as const) {
        for (const id of ID_CONTRACTE) {
          const k = CONTRACTE[id];
          if (unitati === 'inch' && k.unitati.inch === null) continue;
          const opt = { asteptareAx: ASTEPTARE_AX, unitati, strategieScula: k.scula.implicita };
          const separate = k.scula.implicita === 'fisiere-separate' && prog.miscari.some((m) => m.tip === 'schimba-scula');
          const r = separate ? posteazaPeScule(prog, montaj, k, opt) : posteaza(prog, montaj, k, opt);
          assert.ok(r.ok, `${caz.id} ${id}: ${r.ok ? '' : r.motiv}`);
          if (!r.ok) continue;
          for (const [f, scris] of ('fisiere' in r ? r.fisiere : [r]).entries()) {
            const text = textProgram(scris);
            const c = cutiaProgramului(scris.octeti, k.comentariu);
            const ref = cutieCitita(text, DIALECT[id]);
            const et = `${caz.id} ${id} ${origine} ${unitati} #${f}`;
            assert.ok(c && ref, et);
            if (!c || !ref) continue;
            assert.equal(c.inch, unitati === 'inch', et);
            for (let q = 0; q < 3; q++) {
              // Cutia conține eșantioanele (cu rotunjirea textului) și nu trece de ele cu mai mult decât săgeata eșantionării.
              assert.ok((c.min[q] as number) <= (ref.min[q] as number) + 1e-9 && (c.max[q] as number) >= (ref.max[q] as number) - 1e-9, `${et}: axa ${q} nu cuprinde (${c.min[q]}…${c.max[q]} față de ${ref.min[q]}…${ref.max[q]})`);
              assert.ok((ref.min[q] as number) - (c.min[q] as number) <= 0.01 && (c.max[q] as number) - (ref.max[q] as number) <= 0.01, `${et}: axa ${q} prea largă (${c.min[q]}…${c.max[q]} față de ${ref.min[q]}…${ref.max[q]})`);
            }
            comparatii++;
          }
        }
      }
    }
  }
  assert.ok(comparatii > 300, `prea puține comparații (${comparatii})`);
});

test('originea mută cutia cu exact cât mută programul: centrul foii = colțul stânga-jos − jumătate de foaie', () => {
  const caz = CORPUS_CAM.find((c) => c.id === 'placa-01');
  assert.ok(caz);
  const t = calculeazaTraseul(caz.doc);
  assert.ok(t.ok);
  const prog = despacheteaza(t.program);
  const foaie = caz.doc.foi[0]?.stoc;
  assert.ok(foaie);
  const cu = (origine: Montaj['origine']): Cutie => {
    const r = posteaza(prog, { foaie, origine, z0: 'sus' }, GRBL_11, { asteptareAx: ASTEPTARE_AX });
    assert.ok(r.ok);
    const c = cutiaProgramului(r.octeti, GRBL_11.comentariu);
    assert.ok(c);
    return c;
  };
  const sj = cu('stanga-jos'), ce = cu('centru'), ds = cu('dreapta-sus');
  for (const k of [0, 1] as const) {
    const tot: number = k === 0 ? foaie.latime : foaie.inaltime;
    const jum: number = tot / 2;
    assert.ok(aproape(ce.min[k], sj.min[k] - jum, 1e-3) && aproape(ce.max[k], sj.max[k] - jum, 1e-3), `centru, axa ${k}`);
    assert.ok(aproape(ds.min[k], sj.min[k] - tot, 1e-3) && aproape(ds.max[k], sj.max[k] - tot, 1e-3), `dreapta-sus, axa ${k}`);
  }
  // Z-ul sigur e deasupra, tăietura dedesubt.
  assert.ok(sj.max[2] > 0 && sj.min[2] < 0);
});
