/**
 * Relieful din vectori (ADR 0380, felia 21.E↑a): profilul ca grafic, extrudarea, Spin și Turn, pure (`src/relief/vectori.ts`).
 * Întâi valorile pe hârtie (cilindrul culcat, torul, conul, sfera, cilindrul strunjit), apoi, pe relieful rotit, oglindit și
 * mărit, fiecare celulă față de oracol (`test/oracles/reliefVectori.ts`, fără importuri din `src/`), la distanța de pe foaie.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Contur, Varf } from '../../src/geom/conturBaza.ts';
import type { Matrice } from '../../src/geom/matrice.ts';
import { inaltimeProfil, profilGrafic } from '../../src/relief/profilGrafic.ts';
import { spreGrila, stratDinVectori, type Vectori } from '../../src/relief/vectori.ts';
import {
  arcO, extrudareO, inaltimeVectoriO, spinO, turnO, type CaleO, type ExtrudareO, type ProfilFunctieO, type PunctO,
} from '../oracles/reliefVectori.ts';

const L = (x: number, y: number): Varf => ({ p: { x, y }, s: { tip: 'L' } });
const A = (x: number, y: number, bulge: number): Varf => ({ p: { x, y }, s: { tip: 'A', bulge } });
const deschis = (...v: Varf[]): Contur => ({ inchis: false, varfuri: v });
const inchis = (...v: Varf[]): Contur => ({ inchis: true, varfuri: v });

/** Semicercul de sus, de rază R, cu capătul din stânga în (x, y): un profil drept (bulge −1, orar). */
const semicerc = (x: number, y: number, R: number): Contur => deschis(A(x, y, -1), L(x + 2 * R, y));
/** Cercul de centru (cx, cy) și rază R, din patru sferturi (trigonometric). */
function cerc(cx: number, cy: number, R: number): Contur {
  const b = Math.SQRT2 - 1;
  return inchis(...[[R, 0], [0, R], [-R, 0], [0, -R]].map(([x, y]) => A(cx + x!, cy + y!, b)));
}

/** Rotire cu `grade`, oglindire pe X la cerere, scara s, apoi mutare (ca la stratul din formă). */
function mat(grade: number, s: number, oglinda: boolean, e: number, f: number): Matrice {
  const t = (grade * Math.PI) / 180, co = Math.cos(t), si = Math.sin(t), o = oglinda ? -1 : 1;
  return { a: s * co * o, b: s * si * o, c: -s * si, d: s * co, e, f };
}
const aplica = (m: Matrice, x: number, y: number): [number, number] => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f];
const ID: Matrice = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };

/** Stratul din vectori pe relieful nx × ny de celulă c în matricea m: valorile, sau eșecul. */
function strat(nx: number, ny: number, c: number, m: Matrice, v: Vectori): Float32Array {
  const G = spreGrila(m);
  if (!G) assert.fail('matricea nu e similitudine');
  const s = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c));
  const r = stratDinVectori({ nx, ny, celula: c * s }, G, v);
  if (!r.ok) assert.fail(r.motiv);
  return r.valori;
}

/** Compară fiecare celulă cu z(x, y) pe foaie (NaN = gol), în toleranța dată; întoarce câte celule pline are. */
function compara(nume: string, valori: Float32Array, nx: number, ny: number, c: number, m: Matrice, z: (x: number, y: number) => number, tol = 2e-5): number {
  let pline = 0;
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const [x, y] = aplica(m, (i + 0.5) * c, (j + 0.5) * c), e = z(x, y), v = valori[j * nx + i]!;
      if (Number.isNaN(e)) { assert.ok(Number.isNaN(v), `${nume}: celula (${i}, ${j}) la (${x.toFixed(4)}, ${y.toFixed(4)}) trebuia goală, are ${v}`); continue; }
      assert.ok(Math.abs(v - e) <= tol, `${nume}: celula (${i}, ${j}) la (${x.toFixed(4)}, ${y.toFixed(4)}) are ${v}, pe hârtie ${e}`);
      pline++;
    }
  }
  return pline;
}

test('profilul ca grafic: semicercul (în ambele sensuri), linia conului, saltul vertical, arcul de jos, cubica', () => {
  const s = profilGrafic(semicerc(5, 7, 2));
  assert.ok(s.ok, JSON.stringify(s));
  if (!s.ok) return;
  assert.ok(Math.abs(s.profil.latime - 4) < 1e-12 && Math.abs(s.profil.inaltime - 2) < 1e-12);
  assert.deepEqual(s.profil.origine, { x: 5, y: 7 });
  // Același semicerc desenat de la dreapta la stânga (trigonometric, bulge +1).
  const s2 = profilGrafic(deschis(A(9, 7, 1), L(5, 7)));
  assert.ok(s2.ok, JSON.stringify(s2));
  for (let u = 0; u <= 4; u += 0.0625) {
    const e = Math.sqrt(4 - (u - 2) ** 2);
    assert.ok(Math.abs(inaltimeProfil(s.profil, u) - e) < 1e-12, `semicercul la ${u}`);
    if (s2.ok) assert.ok(Math.abs(inaltimeProfil(s2.profil, u) - e) < 1e-12, `semicercul întors la ${u}`);
  }
  assert.ok(Number.isNaN(inaltimeProfil(s.profil, -1e-9)) && Number.isNaN(inaltimeProfil(s.profil, 4 + 1e-9)));
  // Conul: de la (0, H) la (R, 0), oriunde pe foaie.
  const con = profilGrafic(deschis(L(30, 5), L(36, 0)));
  if (!con.ok) assert.fail(con.motiv);
  assert.deepEqual(con.profil.origine, { x: 30, y: 0 });
  for (let u = 0; u <= 6; u += 0.5) assert.ok(Math.abs(inaltimeProfil(con.profil, u) - 5 * (1 - u / 6)) < 1e-12, `conul la ${u}`);
  // Laturile verticale sunt salturi: cilindrul strunjit (de pe axă, sus, pe lângă, jos pe axă).
  const cil = profilGrafic(deschis(L(2, 4), L(2, 6), L(12, 6), L(12, 4)));
  if (!cil.ok) assert.fail(cil.motiv);
  assert.ok(Math.abs(cil.profil.latime - 10) < 1e-12);
  for (const u of [0, 0.1, 5, 9.9, 10]) assert.equal(inaltimeProfil(cil.profil, u), 2, `cilindrul la ${u}`);
  // Arcul de jos: baza e fundul cercului, nu capetele.
  const jos = profilGrafic(deschis(A(0, 5, 1), L(4, 5)));
  if (!jos.ok) assert.fail(jos.motiv);
  assert.ok(Math.abs(inaltimeProfil(jos.profil, 2)) < 1e-12 && Math.abs(inaltimeProfil(jos.profil, 0) - 2) < 1e-12 && jos.profil.origine.y === 3);
  // Cubica: aplatizată la 0,001 mm (pe normală), față de curba pe hârtie; pe verticală, cu panta ei: 0,001 · √(1 + k²).
  const cub = profilGrafic(deschis({ p: { x: 0, y: 0 }, s: { tip: 'C', c1: { x: 1, y: 3 }, c2: { x: 3, y: 3 } } }, L(4, 0)));
  if (!cub.ok) assert.fail(cub.motiv);
  for (let k = 1; k < 40; k++) {
    const t = k / 40, w = 1 - t, x = 3 * w * w * t + 9 * w * t * t + 4 * t * t * t, y = 9 * w * w * t + 9 * w * t * t;
    const dx = 3 * w * w + 12 * w * t + 3 * t * t, dy = 9 * w * w - 9 * t * t, tol = 0.001 * Math.hypot(1, dy / dx) + 1e-9;
    assert.ok(Math.abs(inaltimeProfil(cub.profil, x) - y) <= tol, `cubica la ${x}: ${inaltimeProfil(cub.profil, x)} față de ${y}`);
  }
});

test('profilul: refuzurile (închis, se întoarce pe X, fără lățime, un C de arc)', () => {
  const motiv = (c: Contur): string => { const r = profilGrafic(c); return r.ok ? '' : r.motiv; };
  assert.match(motiv(inchis(L(0, 0), L(4, 0), L(2, 3))), /deschisă/);
  assert.match(motiv(deschis(L(0, 0), L(4, 1), L(2, 2))), /se întoarce/);
  assert.match(motiv(deschis(L(3, 0), L(3, 5))), /lățime/);
  // Un arc de 270° (bulge tan 67,5°) trece de capătul cercului de pe X: nu e grafic.
  assert.match(motiv(deschis(A(0, 0, Math.tan((3 * Math.PI) / 8)), L(2, 0))), /se întoarce/);
});

test('extrudarea pe hârtie: semicercul pe o linie e cilindrul culcat, cu capetele drepte', () => {
  const nx = 200, ny = 120, c = 0.25;
  const v = strat(nx, ny, c, ID, {
    fel: 'extrudare', cale: deschis(L(10, 15), L(40, 15)), profil: semicerc(100, 100, 3),
    asezare: 'mijloc', colturi: 'ascutite', capete: 'drepte', start: 0, scara: 1,
  });
  const pline = compara('cilindrul culcat', v, nx, ny, c, ID, (x, y) => (x >= 10 && x <= 40 && Math.abs(y - 15) <= 3 ? Math.sqrt(9 - (y - 15) ** 2) : NaN));
  assert.equal(pline, 120 * 24, 'aria: 30 × 6 mm');
});

test('extrudarea pe hârtie: semicercul pe un cerc e jumătatea de sus a torului (calea închisă, din arce)', () => {
  const nx = 160, ny = 160, c = 0.25;
  const v = strat(nx, ny, c, ID, {
    fel: 'extrudare', cale: cerc(20, 20, 10), profil: semicerc(0, 0, 3),
    asezare: 'mijloc', colturi: 'ascutite', capete: 'drepte', start: 1, scara: 1.5,
  });
  compara('torul', v, nx, ny, c, ID, (x, y) => {
    const q = Math.hypot(x - 20, y - 20) - 10;
    return Math.abs(q) <= 3 ? 1 + 1.5 * Math.sqrt(9 - q * q) : NaN;
  }, 1e-4);
});

test('Spin pe hârtie: linia de la (0, H) la (R, 0) e un con; sectorul de 90° îl taie', () => {
  const nx = 120, ny = 80, c = 0.125, m: Matrice = { a: 1, b: 0, c: 0, d: 1, e: 24, f: -5 };
  const con = (x: number, y: number): number => { const r = Math.hypot(x - 30, y); return r <= 6 ? 5 * (1 - r / 6) : NaN; };
  const profil = deschis(L(30, 5), L(36, 0));
  compara('conul', strat(nx, ny, c, m, { fel: 'spin', profil, start: 0, scara: 1 }), nx, ny, c, m, con);
  const sfert = strat(nx, ny, c, m, { fel: 'spin', profil, sector: { de: 0, la: 90 }, start: 0, scara: 1 });
  compara('sfertul de con', sfert, nx, ny, c, m, (x, y) => (x >= 30 && y >= 0 ? con(x, y) : NaN));
});

test('Turn pe hârtie: semicercul e o sferă, profilul de pe axă cu laturile coborâte e un cilindru culcat', () => {
  const nx = 160, ny = 96, c = 0.125, m = ID;
  compara('sfera', strat(nx, ny, c, m, { fel: 'turn', profil: semicerc(5, 6, 3), start: 0, scara: 1 }), nx, ny, c, m, (x, y) => {
    const q = 9 - (x - 8) ** 2 - (y - 6) ** 2;
    return q >= 0 ? Math.sqrt(q) : NaN;
  });
  compara('cilindrul', strat(nx, ny, c, m, { fel: 'turn', profil: deschis(L(2, 4), L(2, 6), L(12, 6), L(12, 4)), start: 0, scara: 1 }), nx, ny, c, m,
    (x, y) => (x >= 2 && x <= 12 && Math.abs(y - 4) <= 2 ? Math.sqrt(4 - (y - 4) ** 2) : NaN));
});

/** Profilurile, pe hârtie și ca vectori: rampa (nesimetrică), V-ul, semicercul. */
const PROFILURI: readonly { readonly nume: string; readonly c: Contur; readonly o: ProfilFunctieO }[] = [
  { nume: 'rampa', c: deschis(L(50, 50), L(54, 52)), o: { latime: 4, h: (u) => u / 2 } },
  { nume: 'V', c: deschis(L(-3, 2), L(0, 0), L(3, 2)), o: { latime: 6, h: (u) => (2 * Math.abs(u - 3)) / 3 } },
  { nume: 'semicercul', c: semicerc(7, -2, 2.5), o: { latime: 5, h: (u) => Math.sqrt(Math.max(0, 6.25 - (u - 2.5) ** 2)) } },
];

/** Reliefurile: drept, rotit și oglindit, rotit și mărit. */
const RELIEFURI: readonly { readonly nume: string; readonly m: Matrice; readonly nx: number; readonly ny: number; readonly c: number }[] = [
  { nume: 'drept', m: mat(0, 1, false, 0, 0), nx: 110, ny: 110, c: 0.3 },
  { nume: 'rotit cu 30° și oglindit', m: mat(30, 1, true, 30, -10), nx: 120, ny: 120, c: 0.3 },
  { nume: 'rotit cu −117° și mărit de 2', m: mat(-117, 2, false, 60, 55), nx: 70, ny: 70, c: 0.3 },
];

/**
 * Celula comparată cu oracolul, sărită doar unde oracolul însuși e nesigur (o graniță: u la capătul profilului, bisectoarea,
 * capătul drept): acolo, o mutare de 1e-7 mm îi schimbă răspunsul.
 */
function comparaOracol(nume: string, valori: Float32Array, nx: number, ny: number, c: number, m: Matrice, z: (x: number, y: number) => number, tol: number): { pline: number; sarite: number } {
  let pline = 0, sarite = 0;
  const e = 1e-7;
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const [x, y] = aplica(m, (i + 0.5) * c, (j + 0.5) * c), z0 = z(x, y), v = valori[j * nx + i]!;
      const vec = [z(x + e, y), z(x - e, y), z(x, y + e), z(x, y - e)];
      if (vec.some((q) => Number.isNaN(q) !== Number.isNaN(z0) || (!Number.isNaN(q) && Math.abs(q - z0) > 1e-4))) { sarite++; continue; }
      if (Number.isNaN(z0)) { assert.ok(Number.isNaN(v), `${nume}: celula (${i}, ${j}) la (${x.toFixed(4)}, ${y.toFixed(4)}) trebuia goală, are ${v}`); continue; }
      assert.ok(Math.abs(v - z0) <= tol, `${nume}: celula (${i}, ${j}) la (${x.toFixed(4)}, ${y.toFixed(4)}) are ${v}, oracolul ${z0}`);
      pline++;
    }
  }
  return { pline, sarite };
}

/** Calea în L, deschisă, și pătratul, închis (sens orar: s urmează tot regiunea). */
const CAI: readonly { readonly nume: string; readonly c: Contur; readonly o: CaleO }[] = [
  { nume: 'L deschis', c: deschis(L(6, 8), L(24, 8), L(24, 26)), o: { puncte: [[6, 8], [24, 8], [24, 26]], inchisa: false } },
  { nume: 'zigzag de 60°', c: deschis(L(5, 10), L(15, 10), L(20, 18.660254037844386), L(30, 18.660254037844386)),
    o: { puncte: [[5, 10], [15, 10], [20, 18.660254037844386], [30, 18.660254037844386]], inchisa: false } },
  { nume: 'pătratul orar', c: inchis(L(8, 8), L(8, 26), L(26, 26), L(26, 8)), o: { puncte: [[8, 8], [8, 26], [26, 26], [26, 8]], inchisa: true } },
];

for (const r of RELIEFURI) {
  for (const cale of CAI) {
    for (const pr of PROFILURI) {
      const variante: ExtrudareO[] = [
        { asezare: 'mijloc', colturi: 'ascutite', capete: 'drepte' },
        { asezare: 'mijloc', colturi: 'rotunjite', capete: 'rotunjite' },
        { asezare: 'stanga', colturi: 'rotunjite', capete: 'drepte' },
        { asezare: 'dreapta', colturi: 'ascutite', capete: 'drepte' },
      ];
      for (const o of variante) {
        test(`extrudarea, ${r.nume}, ${cale.nume}, ${pr.nume}, ${o.asezare}, ${o.colturi}, capete ${o.capete}: fiecare celulă ca oracolul`, () => {
          // Calea, pusă pe relief: coordonatele locale ale reliefului, duse pe foaie.
          const pe = (q: PunctO): PunctO => aplica(r.m, q[0], q[1]);
          const lume: Contur = { inchis: cale.c.inchis, varfuri: cale.c.varfuri.map((x) => ({ p: (([a, b]) => ({ x: a, y: b }))(pe([x.p.x, x.p.y])), s: x.s })) };
          const oc: CaleO = { puncte: cale.o.puncte.map(pe), inchisa: cale.o.inchisa };
          const v = strat(r.nx, r.ny, r.c, r.m, { fel: 'extrudare', cale: lume, profil: pr.c, ...o, start: 0.5, scara: 1.25 });
          const { pline, sarite } = comparaOracol(`${r.nume}, ${cale.nume}, ${pr.nume}`, v, r.nx, r.ny, r.c, r.m,
            (x, y) => inaltimeVectoriO(extrudareO(x, y, oc, pr.o, o), 0.5, 1.25), 2e-5);
          assert.ok(pline > 200, `prea puține celule pline (${pline})`);
          // Doar granițele oracolului se sar: o fâșie subțire, nu o parte a stratului.
          assert.ok(sarite <= 0.02 * r.nx * r.ny, `prea multe celule sărite (${sarite} din ${r.nx * r.ny})`);
        });
      }
    }
  }
}

test('extrudarea pe o curbă din arce (un S), rotunjit, față de oracolul pe arcele eșantionate dens', () => {
  const m = mat(15, 1, true, 40, 5), nx = 80, ny = 80, c = 0.4;
  const lc: PunctO[] = [[5, 15]];
  lc.push(...arcO([5, 15], [17, 15], -0.6, 240), ...arcO([17, 15], [29, 15], 0.6, 240));
  const pe = (q: PunctO): PunctO => aplica(m, q[0], q[1]);
  const lume = deschis(A(...pe([5, 15]), m.a * m.d - m.b * m.c < 0 ? 0.6 : -0.6), A(...pe([17, 15]), m.a * m.d - m.b * m.c < 0 ? -0.6 : 0.6), L(...pe([29, 15])));
  const pr = PROFILURI[1]!, o: ExtrudareO = { asezare: 'mijloc', colturi: 'rotunjite', capete: 'rotunjite' };
  const v = strat(nx, ny, c, m, { fel: 'extrudare', cale: lume, profil: pr.c, ...o, start: 0, scara: 1 });
  // Arcele eșantionate în 240 de bucăți: săgeata cel mult ~7e-5 mm, deci h (panta V-ului, 2/3) cu cel mult ~5e-5.
  const { pline } = comparaOracol('S', v, nx, ny, c, m, (x, y) => extrudareO(x, y, { puncte: lc.map(pe), inchisa: false }, pr.o, o), 2e-4);
  assert.ok(pline > 600, `${pline}`);
});

test('Spin și Turn pe relieful rotit, oglindit și mărit: fiecare celulă ca oracolul (sectorul își păstrează sensul pe foaie)', () => {
  for (const r of RELIEFURI) {
    const pr = PROFILURI[2]!, O = aplica(r.m, 15, 15);
    // Profilul pus pe foaie cu originea în O: semicercul de la (O.x, O.y) la dreapta.
    const profil = semicerc(O[0], O[1], 2.5);
    for (const sector of [undefined, { de: 30, la: 150 }, { de: 300, la: 30 }, { de: -45, la: 200 }]) {
      const v = strat(r.nx, r.ny, r.c, r.m, { fel: 'spin', profil, ...(sector ? { sector } : {}), start: 0, scara: 1 });
      comparaOracol(`spin ${r.nume} ${JSON.stringify(sector)}`, v, r.nx, r.ny, r.c, r.m, (x, y) => spinO(x, y, O, { latime: 5, h: (u) => pr.o.h(u) }, sector), 2e-5);
    }
    const t = strat(r.nx, r.ny, r.c, r.m, { fel: 'turn', profil, start: 0, scara: 1 });
    comparaOracol(`turn ${r.nume}`, t, r.nx, r.ny, r.c, r.m, (x, y) => turnO(x, y, O, [1, 0], pr.o), 2e-5);
  }
});

test('refuzurile: înălțimea greșită, profilul închis, calea fără laturi, sectorul fără deschidere, vectorii în afara reliefului', () => {
  const G = ID, g = { nx: 20, ny: 20, celula: 0.5 };
  const motiv = (v: Vectori): string => { const r = stratDinVectori(g, G, v); return r.ok ? '' : r.motiv; };
  const p = semicerc(0, 0, 2), cale = deschis(L(1, 5), L(9, 5)), o = { asezare: 'mijloc', colturi: 'ascutite', capete: 'drepte' } as const;
  assert.match(motiv({ fel: 'extrudare', cale, profil: p, ...o, start: 0, scara: 0 }), /scara/);
  assert.match(motiv({ fel: 'extrudare', cale, profil: p, ...o, start: Number.NaN, scara: 1 }), /start/);
  assert.match(motiv({ fel: 'extrudare', cale, profil: inchis(L(0, 0), L(2, 0), L(1, 1)), ...o, start: 0, scara: 1 }), /deschisă/);
  assert.match(motiv({ fel: 'extrudare', cale: deschis(L(1, 1), L(1, 1)), profil: p, ...o, start: 0, scara: 1 }), /latură/);
  assert.match(motiv({ fel: 'spin', profil: p, sector: { de: 10, la: 370 }, start: 0, scara: 1 }), /360/);
  assert.match(motiv({ fel: 'extrudare', cale: deschis(L(100, 100), L(120, 100)), profil: p, ...o, start: 0, scara: 1 }), /niciunei celule/);
  assert.equal(spreGrila({ a: 2, b: 0, c: 0, d: 1, e: 0, f: 0 }), null, 'o matrice neuniformă');
  // Limita taie vârful.
  const r = stratDinVectori(g, G, { fel: 'extrudare', cale, profil: p, ...o, start: 0, scara: 1, limita: 1.5 });
  assert.ok(r.ok && Math.max(...Array.from(r.valori).filter((x) => x === x)) === 1.5);
});
