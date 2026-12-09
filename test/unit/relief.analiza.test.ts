/**
 * Analiza reliefului (ADR 0325 §6, felia 19.1↑i-1), pe hârtie: unghiul (atanGrade, doar + − × ÷ √), panta fiecărei celule
 * (gradientul centrat, cu golul ca planul zero, ca în modelul tăiat, ADR 0311 §7; în afara grilei, diferența pe o parte),
 * pragul frezei V (90° − α / 2, strict), numerele, culorile celor două hărți (înălțimile luminate, pantele fără lumină, maximul
 * pe bloc la reducere).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { atanGrade } from '../../src/relief/forme.ts';
import {
  CULOARE_PESTE, OPRIRI_INALTIMI, OPRIRI_PANTE, culoarePaleta, hartaInaltimi, hartaPante, numereAnaliza, pragDinFreza,
} from '../../src/relief/analiza.ts';
import { factorReducere, lumina, reduce, umbreste } from '../../src/relief/umbrire.ts';
import { reliefInBazin } from '../../src/jobs/bazinRelief.ts';
import { daleDinHarta, grilaDinDale, stratDinGrila } from '../../src/relief/strat.ts';
import { hartaDinText } from '../../src/relief/harta.ts';
import { compune } from '../../src/relief/compunere.ts';

const GRD = 180 / Math.PI;
const octet = (x: number): number => Math.round(255 * x);
/** Aceiași octeți; altfel, doar primul loc diferit (un diff întreg al unei imagini ar umple memoria). */
const aceiasi = (a: ArrayLike<number>, b: ArrayLike<number>, ce: string): void => {
  assert.equal(a.length, b.length, `${ce}: lungimea`);
  for (let k = 0; k < a.length; k++) if (a[k] !== b[k]) assert.fail(`${ce}: octetul ${k} e ${a[k]}, nu ${b[k]}`);
};
/** Pixelul (i, rândul de sus = 0) al imaginii, RGBA. */
const px = (u: { latime: number; rgba: Uint8ClampedArray }, i: number, rand: number): number[] => [...u.rgba.slice(4 * (rand * u.latime + i), 4 * (rand * u.latime + i) + 4)];
/** Grila nx × ny din funcția (i, j) → z, j în sus. */
const grila = (nx: number, ny: number, f: (i: number, j: number) => number): Float32Array => {
  const v = new Float32Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) v[j * nx + i] = f(i, j);
  return v;
};

test('atanGrade: aproape de Math.atan în tot domeniul, exact la 0 și la ∞, impar, 45° la 1', () => {
  for (const x of [1e-9, 0.001, 0.1, 0.19891, 0.5, 0.99, 1, 1.0001, 2, 3, 10, 57.29, 1e3, 1e8, 1e300]) {
    assert.ok(Math.abs(atanGrade(x) - Math.atan(x) * GRD) < 1e-11, `x = ${x}: ${atanGrade(x)} față de ${Math.atan(x) * GRD}`);
    assert.equal(atanGrade(-x), -atanGrade(x));
  }
  for (let k = 0; k < 2000; k++) {
    const x = Math.exp((k - 1000) / 80);
    assert.ok(Math.abs(atanGrade(x) - Math.atan(x) * GRD) < 1e-11, `x = ${x}`);
  }
  assert.equal(atanGrade(0), 0);
  assert.equal(atanGrade(Infinity), 90);
  assert.ok(Math.abs(atanGrade(1) - 45) < 1e-13);
});

test('pragul frezei: V-ul urmează pantele până la 90° − α / 2; bila, toroidala, plata și profilul n-au prag', () => {
  assert.equal(pragDinFreza({ tip: 'v', unghi: 90 }), 45);
  assert.equal(pragDinFreza({ tip: 'v', unghi: 60 }), 60);
  assert.equal(pragDinFreza({ tip: 'v', unghi: 30, varf: 0.2 }), 75);
  assert.equal(pragDinFreza({ tip: 'bila' }), null);
  assert.equal(pragDinFreza({ tip: 'toroidala', raza: 1 }), null);
  assert.equal(pragDinFreza(undefined), null);
  assert.equal(pragDinFreza({ tip: 'profil', puncte: [[0, 0], [3, 3]] }), null);
});

test('numerele pe un plan înclinat z = 0,3·x + 0,4·y: panta peste tot atan(0,5), și pe margini (diferența pe o parte e exactă)', () => {
  const c = 0.5, v = grila(6, 5, (i, j) => 0.3 * (i + 0.5) * c + 0.4 * (j + 0.5) * c);
  const n = numereAnaliza(v, 6, 5, c, null);
  assert.ok(n.z !== null && Math.abs(n.z.min - (0.3 * 0.25 + 0.4 * 0.25)) < 1e-6 && Math.abs(n.z.max - (0.3 * 2.75 + 0.4 * 2.25)) < 1e-6, JSON.stringify(n.z));
  assert.ok(Math.abs(n.pantaMaxima - Math.atan(0.5) * GRD) < 1e-4, String(n.pantaMaxima));
  assert.equal(n.ariaPlina, 30 * c * c);
  assert.equal(n.peste, 0);
});

test('peretele spre un gol: golul e planul zero (modelul tăiat), deci celula de lângă el are panta z / 2c; în afara grilei, nimic', () => {
  // Rândul [gol, gol, 4, 4, 4], c = 1: celula 2 are (4 − 0) / 2 = 2; celula 4, la marginea grilei, (4 − 4) / 1 = 0.
  const v = Float32Array.from([NaN, NaN, 4, 4, 4]);
  const n = numereAnaliza(v, 5, 1, 1, null);
  assert.ok(Math.abs(n.pantaMaxima - Math.atan(2) * GRD) < 1e-9, String(n.pantaMaxima));
  assert.equal(n.ariaPlina, 3);
  assert.deepEqual(n.z, { min: 4, max: 4 });
  // Toate goale: nicio înălțime, nicio pantă, nicio arie.
  assert.deepEqual(numereAnaliza(Float32Array.from([NaN, NaN]), 2, 1, 1, 30), { z: null, pantaMaxima: 0, ariaPlina: 0, peste: 0 });
});

test('aria plină, din acoperire: celulele acoperite de un strat vizibil, nu toată grila compusului (care n-are goluri)', () => {
  const v = Float32Array.from([0, 0, 2, 2]), a = Uint8Array.from([0, 1, 1, 1]);
  assert.equal(numereAnaliza(v, 4, 1, 0.5, null, a).ariaPlina, 3 * 0.25);
  assert.equal(numereAnaliza(v, 4, 1, 0.5, null).ariaPlina, 4 * 0.25);
  // Pantele și Z-ul rămân ale compusului întreg (suprafața tăiată), cu tot cu celula neacoperită.
  assert.deepEqual(numereAnaliza(v, 4, 1, 0.5, null, a).z, { min: 0, max: 2 });
  assert.equal(numereAnaliza(v, 4, 1, 0.5, 30, a).peste, numereAnaliza(v, 4, 1, 0.5, 30).peste);
});

test('pragul, strict: panta de 45° fix nu trece de pragul V90; puțin peste, toate celulele pline trec (aria lor)', () => {
  const c = 0.25;
  const la = (a: number): Float32Array => grila(8, 3, (i) => a * (i + 0.5) * c);
  assert.equal(numereAnaliza(la(1), 8, 3, c, 45).peste, 0);
  assert.equal(numereAnaliza(la(1.01), 8, 3, c, 45).peste, 24 * c * c);
  // Un gol în mijloc: nu e numărat, dar celulele de lângă el au peretele (z / 2c) peste prag.
  const v = grila(5, 1, (i) => (i === 2 ? NaN : 1));
  const n = numereAnaliza(v, 5, 1, 1, 20);
  // Celulele 1 și 3: (0 − 1) / 2 și (1 − 0) / 2 → 26,57° > 20°; 0 și 4: 0.
  assert.equal(n.peste, 2);
  assert.ok(Math.abs(n.pantaMaxima - Math.atan(0.5) * GRD) < 1e-9);
});

test('paleta: capetele sunt opririle de la capăt, între ele liniar; în afara [0, 1], tăiată', () => {
  const p = OPRIRI_INALTIMI, m = p.length - 1;
  assert.deepEqual(culoarePaleta(p, 0), p[0]);
  assert.deepEqual(culoarePaleta(p, 1), p[m]);
  assert.deepEqual(culoarePaleta(p, -3), p[0]);
  assert.deepEqual(culoarePaleta(p, 7), p[m]);
  const t = 0.5 / m, a = p[0]!, b = p[1]!;
  culoarePaleta(p, t).forEach((x, k) => { assert.ok(Math.abs(x - (a[k]! + b[k]!) / 2) < 1e-12); });
});

test('harta înălțimilor: culoarea după Z în intervalul compusului, înmulțită cu lumina umbririi; golul transparent', () => {
  // Un plan z = x (c = 1) pe 3 × 1, plus un gol: panta 1 peste tot pe x, deci aceeași lumină; culorile, la t = 0, 0,5 și 1.
  const v = Float32Array.from([0, 1, 2, NaN]);
  const u = hartaInaltimi(v, 4, 1, 1, { min: 0, max: 2 });
  assert.equal(u.latime, 4);
  assert.equal(u.inaltime, 1);
  const l0 = lumina(1, 0), l1 = lumina(1, 0), l2 = lumina(1, 0);
  const cu = (t: number, l: number): number[] => [...culoarePaleta(OPRIRI_INALTIMI, t).map((x) => octet(x * l)), 255];
  assert.deepEqual(px(u, 0, 0), cu(0, l0));
  assert.deepEqual(px(u, 1, 0), cu(0.5, l1));
  // Celula 2 are vecinul 3 gol: pe desen, ca la umbrire, diferența pe o parte (golul nu e un perete în desen).
  assert.deepEqual(px(u, 2, 0), cu(1, l2));
  assert.deepEqual(px(u, 3, 0), [0, 0, 0, 0]);
  // Un relief plat (min = max): culoarea de jos a scării.
  const plat = hartaInaltimi(Float32Array.from([5, 5]), 2, 1, 1, { min: 5, max: 5 });
  assert.deepEqual(px(plat, 0, 0), cu(0, lumina(0, 0)));
});

test('harta pantelor: maximul pe fiecare bloc k × k, culoarea după unghi / 90°, peste prag roșul; rândul de sus = j cel mai mare', () => {
  // Rândul j = 0: [0, 0, 0, 3] (c = 1): pantele 0, 0, (3 − 0) / 2 = 1,5, (3 − 0) / 1 = 3. Rândul j = 1: gol.
  const v = Float32Array.from([0, 0, 0, 3, NaN, NaN, NaN, NaN]);
  const u = hartaPante(v, 4, 2, 1, 2, null);
  assert.equal(u.latime, 2);
  assert.equal(u.inaltime, 1);
  const cu = (gr: number): number[] => [...culoarePaleta(OPRIRI_PANTE, gr / 90).map(octet), 255];
  // Pe y: dedesubt e afara grilei (lipsă), deasupra golul (planul zero), deci (0 − z) / c. Celula 3: dx = (3 − 0) / 1 (dreapta,
  // în afara grilei), dy = −3, deci √18; celula 2: dx = 1,5, dy = 0; celulele 0 și 1: 0. Blocurile 2 × 2: 0 și √18.
  assert.deepEqual(px(u, 0, 0), cu(0));
  assert.deepEqual(px(u, 1, 0), cu(atanGrade(Math.sqrt(18))));
  // Cu pragul 70°: atan(√18) = 76,7° > 70° → roșul.
  const r = hartaPante(v, 4, 2, 1, 2, 70);
  assert.deepEqual(px(r, 1, 0), [...CULOARE_PESTE.map(octet), 255]);
  assert.deepEqual(px(r, 0, 0), cu(0));
  // Fără reducere: o imagine cât grila, cu rândul gol transparent, sus.
  const f = hartaPante(v, 4, 2, 1, 1, null);
  assert.equal(f.inaltime, 2);
  assert.deepEqual(px(f, 0, 0), [0, 0, 0, 0]);
  assert.deepEqual(px(f, 2, 1), cu(atanGrade(1.5)));
  assert.deepEqual(px(f, 3, 1), cu(atanGrade(Math.sqrt(18))));
  // Maximul blocului, oriunde ar fi în el: [0, 4, 4, 4] are pantele 4, 2, 0, 0, deci blocul întreg ia atan(4).
  assert.deepEqual(px(hartaPante(Float32Array.from([0, 4, 4, 4]), 4, 1, 1, 4, null), 0, 0), cu(atanGrade(4)));
  // Pragul, strict, și pe hartă: un plan de exact 45° nu e roșu la pragul de 45°, ci culoarea de la 45°.
  assert.deepEqual(px(hartaPante(Float32Array.from([0, 1, 2]), 3, 1, 1, 1, 45), 1, 0), cu(atanGrade(1)));
  assert.deepEqual(px(hartaPante(Float32Array.from([0, 1, 2]), 3, 1, 1, 1, 44.9), 1, 0), [...CULOARE_PESTE.map(octet), 255]);
});

test('în worker: harta desenată (umbrirea, înălțimile, pantele) și numerele sunt funcțiile pure pe compusul decodat; pragul rău, refuzat', async () => {
  // O cupolă peste un platou, cu un gol într-un colț: are pante de toate felurile și un perete spre gol.
  const nx = 90, ny = 70, celula = 0.4;
  const v = grila(nx, ny, (i, j) => {
    if (i < 6 && j < 6) return NaN;
    const x = (i + 0.5) * celula - 18, y = (j + 0.5) * celula - 14, r2 = x * x + y * y;
    return 1 + (r2 < 100 ? Math.sqrt(100 - r2) : 0);
  });
  const st = await stratDinGrila(v, nx, ny), octeti = Object.fromEntries(st.octeti);
  const straturi = [{ mod: 'aduna' as const, vizibil: true, harta: st.text, octeti }];
  const h = hartaDinText(st.text), d = h ? daleDinHarta(h, (a) => octeti[a]) : null;
  assert.ok(d?.ok);
  // Compusul pornește de la planul zero: golul stratului e 0 în el (ADR 0311 §7); aria plină, a celulelor acoperite.
  const strat = grilaDinDale(nx, ny, d.dale), compus = compune(nx * ny, [{ mod: 'aduna', vizibil: true, valori: strat }]);
  const k = factorReducere(nx, ny), r = reduce(compus, nx, ny, k), acoperire = Uint8Array.from(strat, (x) => (Number.isNaN(x) ? 0 : 1));
  assert.equal(compus[0], 0);
  const z = numereAnaliza(compus, nx, ny, celula, null).z;
  const cere = async (harta?: Parameters<typeof reliefInBazin>[0] extends infer C ? C extends { tip: 'desen'; harta?: infer H } ? H : never : never) => {
    const x = await reliefInBazin({ tip: 'desen', nx, ny, celula, straturi: straturi.map((s) => ({ ...s, octeti: { ...s.octeti } })), ...(harta ? { harta } : {}) });
    assert.ok(x.ok && x.tip === 'desen', JSON.stringify(x));
    return x.umbrit.rgba;
  };
  aceiasi(await cere(), umbreste(r.valori, r.nx, r.ny, celula * k).rgba, 'umbrirea');
  aceiasi(await cere({ fel: 'inaltimi' }), hartaInaltimi(r.valori, r.nx, r.ny, celula * k, z).rgba, 'înălțimile');
  aceiasi(await cere({ fel: 'pante', prag: 35 }), hartaPante(compus, nx, ny, celula, k, 35).rgba, 'pantele cu prag');
  aceiasi(await cere({ fel: 'pante', prag: null }), hartaPante(compus, nx, ny, celula, k, null).rgba, 'pantele fără prag');
  const n = await reliefInBazin({ tip: 'analiza', nx, ny, celula, straturi: straturi.map((s) => ({ ...s, octeti: { ...s.octeti } })), prag: 35 });
  assert.ok(n.ok && n.tip === 'analiza');
  assert.deepEqual(n.numere, numereAnaliza(compus, nx, ny, celula, 35, acoperire));
  assert.equal(n.numere.ariaPlina, (nx * ny - 36) * celula * celula);
  assert.ok(n.numere.peste > 0 && n.numere.peste < n.numere.ariaPlina && n.numere.pantaMaxima > 70, JSON.stringify(n.numere));
  for (const prag of [0, 90, -5, Number.NaN]) {
    const rau = await reliefInBazin({ tip: 'analiza', nx, ny, celula, straturi: straturi.map((s) => ({ ...s, octeti: { ...s.octeti } })), prag });
    assert.ok(!rau.ok && rau.cod === 'operatie' && /strict între 0° și 90°/.test(rau.detaliu ?? ''), `${prag}: ${JSON.stringify(rau)}`);
    const rauD = await reliefInBazin({ tip: 'desen', nx, ny, celula, straturi: straturi.map((s) => ({ ...s, octeti: { ...s.octeti } })), harta: { fel: 'pante', prag } });
    assert.ok(!rauD.ok && rauD.cod === 'operatie', `${prag}: ${JSON.stringify(rauD)}`);
  }
});

test('în worker, pe o felie (ADR 0394 §4, felia 21.C↑c-3): umbrirea, hărțile, Z-ul și numerele, pe fereastra z′ a compusului', async () => {
  // Aceeași cupolă peste un platou, feliată la [3, 8]: compusul trece prin ambele margini (platoul la 1, vârful cupolei la 11).
  const nx = 90, ny = 70, celula = 0.4, felie = { jos: 3, sus: 8 };
  const v = grila(nx, ny, (i, j) => {
    if (i < 6 && j < 6) return NaN;
    const x = (i + 0.5) * celula - 18, y = (j + 0.5) * celula - 14, r2 = x * x + y * y;
    return 1 + (r2 < 100 ? Math.sqrt(100 - r2) : 0);
  });
  const st = await stratDinGrila(v, nx, ny), octeti = Object.fromEntries(st.octeti);
  const straturi = [{ mod: 'aduna' as const, vizibil: true, harta: st.text, octeti }];
  const h = hartaDinText(st.text), d = h ? daleDinHarta(h, (a) => octeti[a]) : null;
  assert.ok(d?.ok);
  const strat = grilaDinDale(nx, ny, d.dale), compus = compune(nx * ny, [{ mod: 'aduna', vizibil: true, valori: strat }]);
  const w = Float32Array.from(compus, (x) => Math.min(Math.max(x, felie.jos), felie.sus) - felie.jos);
  assert.ok(compus.some((x) => x < felie.jos) && compus.some((x) => x > felie.sus));
  const k = factorReducere(nx, ny), r = reduce(w, nx, ny, k), acoperire = Uint8Array.from(strat, (x) => (Number.isNaN(x) ? 0 : 1));
  const z = numereAnaliza(w, nx, ny, celula, null).z;
  const cere = async (harta?: { fel: 'inaltimi' } | { fel: 'pante'; prag: number | null }) => {
    const x = await reliefInBazin({ tip: 'desen', nx, ny, celula, straturi: straturi.map((s) => ({ ...s, octeti: { ...s.octeti } })), felie, ...(harta ? { harta } : {}) });
    assert.ok(x.ok && x.tip === 'desen', JSON.stringify(x));
    assert.deepEqual(x.z, { min: 0, max: felie.sus - felie.jos }, 'Z-ul ferestrei');
    return x.umbrit.rgba;
  };
  aceiasi(await cere(), umbreste(r.valori, r.nx, r.ny, celula * k).rgba, 'umbrirea');
  aceiasi(await cere({ fel: 'inaltimi' }), hartaInaltimi(r.valori, r.nx, r.ny, celula * k, z).rgba, 'înălțimile');
  aceiasi(await cere({ fel: 'pante', prag: 35 }), hartaPante(w, nx, ny, celula, k, 35).rgba, 'pantele');
  const n = await reliefInBazin({ tip: 'analiza', nx, ny, celula, straturi: straturi.map((s) => ({ ...s, octeti: { ...s.octeti } })), prag: 35, felie });
  assert.ok(n.ok && n.tip === 'analiza');
  assert.deepEqual(n.numere, numereAnaliza(w, nx, ny, celula, 35, acoperire));
});
