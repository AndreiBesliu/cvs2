/**
 * Urechile feliei, neatinse de degroșare și finisare (ADR 0394, întrebarea 7, a; felia 21.C↑e). Locul unei urechi e un cilindru
 * (centrul, raza, vârful) pe care traseul reliefului nu-l taie: CL-ul lui, pentru o freză de rază R, e vârful minus urcarea frezei
 * la distanța de la marginea lui, max(0, d − ρ), până la ρ + R (la degroșare, cu freza de rază R + a, ridicat cu adaosul a).
 * Judecat de oracolul 3D independent (`test/oracles/relief3d.ts`), cu cilindrul ca prismă înscrisă adăugată modelului: nicio
 * scobitură; martorul, fără cilindru, scobește prisma (deci cazul chiar îl cere). Pe hârtie: pe o placă plană la −8, cu
 * cilindrul ρ = 3 cu vârful la −4, freza plată de rază 3 stă la −4 până la 6 mm de centru și coboară la −8 departe de el.
 * Fără cilindri (sau cu lista goală), traseul de azi, octet cu octet; cu cotele date (bazinul cotelor), același traseu.
 * Urechea poate fi și un culoar (segmentul (x, y)–(x2, y2), cu raza în jur), ca lemnul ei să ajungă la foaia întreagă: la fel,
 * pe oracol (prismele înscrise de-a lungul lui) și pe hârtie (distanța la segment, nu la centru); martorul, doar cu cilindrul
 * de la capăt, scobește culoarul.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  coteLot, degrosareRelief, distSegmente, finisareRelief, planFinisare, type FrezaFinisare, type ObstacolRelief, type ParametriFinisare,
} from '../../src/cam/reliefFinisare.ts';
import { IndexO, judecaTraseul } from '../oracles/relief3d.ts';
import { concat, frezaO, grila, judeca, pasi, relief, T, triunghiuriLume, Z_SIGUR } from './ajutor-relief-finisare.ts';

/** Distanța de la (x, y) la segmentul urechii (sau la centru, fără capătul al doilea). */
function laUreche(o: ObstacolRelief, x: number, y: number): number {
  const bx = o.x2 ?? o.x, by = o.y2 ?? o.y, dx = bx - o.x, dy = by - o.y, L2 = dx * dx + dy * dy;
  const u = L2 > 0 ? Math.min(1, Math.max(0, ((x - o.x) * dx + (y - o.y) * dy) / L2)) : 0;
  return Math.hypot(x - (o.x + u * dx), y - (o.y + u * dy));
}

const C = 0.5, N = 30;
/** O placă plană la −8 (15 × 15 mm, din (10, 10)), freza trece de margine. */
const PLACA = relief(grila(N, N, C, () => 0), N, N, C, T(10, 10), -8);
/** Urechea: un cilindru de rază 3 cu vârful la −4, cu centrul la 1,5 mm dincolo de marginea din dreapta (x = 25). */
const U: ObstacolRelief = { x: 26.5, y: 17.5, raza: 3, z: -4 };

/** Prisma înscrisă în cilindru (64 de laturi), cu pereții până sub placă: o margine de jos a CL-ului lui. */
function prisma(o: ObstacolRelief, jos = -9): Float64Array {
  const n = 64, r = o.raza * Math.cos(Math.PI / n), out: number[] = [];
  for (let k = 0; k < n; k++) {
    const a0 = (2 * Math.PI * k) / n, a1 = (2 * Math.PI * (k + 1)) / n;
    const x0 = o.x + r * Math.cos(a0), y0 = o.y + r * Math.sin(a0), x1 = o.x + r * Math.cos(a1), y1 = o.y + r * Math.sin(a1);
    out.push(o.x, o.y, o.z, x0, y0, o.z, x1, y1, o.z);
    out.push(x0, y0, jos, x1, y1, jos, x1, y1, o.z, x0, y0, jos, x1, y1, o.z, x0, y0, o.z);
  }
  return Float64Array.from(out);
}

const baza = (freza: FrezaFinisare, obstacole?: readonly ObstacolRelief[]): ParametriFinisare => ({
  reliefuri: [PLACA], freza, unghi: 0, nealiniat: false, margine: 'trece', pasLateral: 1, pas: 3, adancime: 8, zSigur: Z_SIGUR,
  avans: 1000, avansPlonjare: 300, ...(obstacole ? { obstacole } : {}),
});

for (const freza of [{ fel: 'plata', raza: 3 } as const, { fel: 'bila', raza: 2 } as const]) {
  test(`${freza.fel}: oracolul 3D nu găsește nicio scobitură în cilindrul urechii; martorul, fără el, îl scobește`, () => {
    const tri = concat(triunghiuriLume(PLACA), prisma(U));
    judeca({ nume: `urechea, ${freza.fel}`, reliefuri: [PLACA], freza, margine: 'trece', pasLateral: 1, pas: 3, adancime: 8, triunghiuri: tri, obstacole: [U] });
    const fara = finisareRelief(baza(freza));
    if (!fara.ok) assert.fail(fara.motiv);
    const probleme = judecaTraseul(new IndexO(tri, 2), frezaO(freza), pasi(fara.miscari, 0, 0), { tol: 1e-6, sub: 16 });
    assert.ok(probleme.length > 0, 'martorul: fără cilindru, traseul nu-l atinge, deci proba n-ar spune nimic');
  });
}

test('pe hârtie, plata Ø6: vârful stă la −4 până la ρ + R = 6 mm de centru și coboară la −8 departe', () => {
  const r = finisareRelief(baza({ fel: 'plata', raza: 3 }, [U]));
  if (!r.ok) assert.fail(r.motiv);
  const p = pasi(r.miscari, 0, 0).filter((q) => !q.rapida && q.z < Z_SIGUR - 1e-9);
  const lang = p.filter((q) => Math.hypot(q.x - U.x, q.y - U.y) < 6 - 1e-6);
  assert.ok(lang.length > 0);
  assert.ok(lang.every((q) => q.z >= -4 - 1e-9), `sub vârful urechii: ${Math.min(...lang.map((q) => q.z))}`);
  assert.equal(Math.min(...lang.map((q) => q.z)), -4, 'freza trece chiar pe vârful urechii');
  const departe = p.filter((q) => Math.hypot(q.x - U.x, q.y - U.y) > 7);
  assert.equal(Math.min(...departe.map((q) => q.z)), -8);
});

test('degroșarea, plata Ø6 cu adaosul 0,5: deasupra urechii rămâne adaosul (−3,5) până la ρ + R + a = 6,5 mm', () => {
  const r = degrosareRelief({
    reliefuri: [PLACA], raza: 3, adaos: 0.5, unghi: 0, margine: 'trece', pasLateral: 2, pas: 3, adancime: 8, zSigur: Z_SIGUR,
    avans: 1000, avansPlonjare: 300, obstacole: [U],
  });
  if (!r.ok) assert.fail(r.motiv);
  const p = pasi(r.miscari, 0, 0).filter((q) => !q.rapida && q.z < Z_SIGUR - 1e-9);
  const lang = p.filter((q) => Math.hypot(q.x - U.x, q.y - U.y) < 6.5 - 1e-6);
  assert.ok(lang.length > 0);
  assert.ok(lang.every((q) => q.z >= -3.5 - 1e-9), `sub adaosul urechii: ${Math.min(...lang.map((q) => q.z))}`);
  assert.equal(Math.min(...lang.map((q) => q.z)), -3.5);
});

test('fără cilindri sau cu lista goală: traseul de azi, octet cu octet; cu cotele date, același traseu ca fără ele', () => {
  for (const freza of [{ fel: 'plata', raza: 3 } as const, { fel: 'bila', raza: 2 } as const]) {
    const azi = finisareRelief(baza(freza)), gol = finisareRelief(baza(freza, []));
    assert.deepEqual(gol, azi);
    const cu = finisareRelief(baza(freza, [U]));
    if (!cu.ok || !azi.ok) assert.fail('finisarea');
    assert.notDeepEqual(cu.miscari, azi.miscari);
    // Cotele făcute dinainte (ca bazinul cotelor, fără cilindri): cilindrul se pune și peste ele.
    const pl = planFinisare(baza(freza, [U]));
    if (!pl.ok) assert.fail(pl.motiv);
    const cote = pl.plan.liniiPe.flatMap(({ ip, linii }) => coteLot(pl.plan, ip, 0, linii.length).map((l) => l.z));
    assert.deepEqual(finisareRelief({ ...baza(freza, [U]), cote }), cu);
  }
});

/** Culoarul: de-a lungul marginii din dreapta, în afara plăcii (x = 26,5), de la y = 12 la y = 23. */
const CUL: ObstacolRelief = { x: 26.5, y: 12, x2: 26.5, y2: 23, raza: 3, z: -4 };

/** Prismele înscrise de-a lungul culoarului, la 0,25 mm: reuniunea lor e în culoar. */
function prismeCuloar(o: ObstacolRelief): Float64Array {
  const bx = o.x2 ?? o.x, by = o.y2 ?? o.y, n = Math.max(1, Math.ceil(Math.hypot(bx - o.x, by - o.y) / 0.25));
  const parti: Float64Array[] = [];
  for (let k = 0; k <= n; k++) parti.push(prisma({ x: o.x + ((bx - o.x) * k) / n, y: o.y + ((by - o.y) * k) / n, raza: o.raza, z: o.z }));
  return concat(...parti);
}

for (const freza of [{ fel: 'plata', raza: 3 } as const, { fel: 'bila', raza: 2 } as const]) {
  test(`${freza.fel}, culoarul: nicio scobitură în el; martorul, doar cu cilindrul de la capăt, îl scobește`, () => {
    const tri = concat(triunghiuriLume(PLACA), prismeCuloar(CUL));
    judeca({ nume: `culoarul, ${freza.fel}`, reliefuri: [PLACA], freza, margine: 'trece', pasLateral: 1, pas: 3, adancime: 8, triunghiuri: tri, obstacole: [CUL] });
    const cap = finisareRelief(baza(freza, [{ x: CUL.x, y: CUL.y, raza: CUL.raza, z: CUL.z }]));
    if (!cap.ok) assert.fail(cap.motiv);
    const probleme = judecaTraseul(new IndexO(tri, 2), frezaO(freza), pasi(cap.miscari, 0, 0), { tol: 1e-6, sub: 16 });
    assert.ok(probleme.length > 0, 'martorul: doar cu cilindrul de la capăt, traseul nu atinge culoarul, deci proba n-ar spune nimic');
  });
}

test('pe hârtie, plata Ø6, culoarul: vârful stă la −4 până la 6 mm de segment, oriunde de-a lungul lui; departe coboară la −8', () => {
  const r = finisareRelief(baza({ fel: 'plata', raza: 3 }, [CUL]));
  if (!r.ok) assert.fail(r.motiv);
  const p = pasi(r.miscari, 0, 0).filter((q) => !q.rapida && q.z < Z_SIGUR - 1e-9);
  const lang = p.filter((q) => laUreche(CUL, q.x, q.y) < 6 - 1e-6);
  // Și departe de capete: la mijlocul culoarului, unde cilindrul de la capăt n-ar ajunge.
  assert.ok(lang.some((q) => q.y > 19 && q.y < 21), 'freza trece și pe lângă mijlocul culoarului');
  assert.ok(lang.every((q) => q.z >= -4 - 1e-9), `sub vârful culoarului: ${Math.min(...lang.map((q) => q.z))}`);
  const departe = p.filter((q) => laUreche(CUL, q.x, q.y) > 7);
  assert.equal(Math.min(...departe.map((q) => q.z)), -8);
});

test('distanța dintre două segmente, pe hârtie: 0 când se taie (și când un capăt stă pe celălalt), altfel cea mai mică dintre capete', () => {
  // În cruce, prin mijloc: capetele sunt la 5 de celălalt segment, dar se taie.
  assert.equal(distSegmente(-5, 0, 5, 0, 0, -5, 0, 5), 0);
  // Un capăt chiar pe celălalt segment (în T).
  assert.equal(distSegmente(0, 0, 0, 5, -5, 0, 5, 0), 0);
  // Paralele, la 3.
  assert.equal(distSegmente(0, 0, 10, 0, 2, 3, 8, 3), 3);
  // Coliniare, despărțite de 2.
  assert.equal(distSegmente(0, 0, 1, 0, 3, 0, 6, 0), 2);
  // Oblice, care nu se ating: capătul (4, 4) la √2 de (5, 5)–(9, 5)? Nu: cel mai apropiat e de la (5, 5) la segmentul A.
  assert.ok(Math.abs(distSegmente(0, 0, 4, 4, 5, 5, 9, 5) - Math.SQRT2) < 1e-12);
  // Un punct (segment degenerat) pe segment și lângă el.
  assert.equal(distSegmente(2, 0, 2, 0, 0, 0, 4, 0), 0);
  assert.equal(distSegmente(2, 1.5, 2, 1.5, 0, 0, 4, 0), 1.5);
});
