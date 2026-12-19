/**
 * Conturul vectorial al reliefului (ADR 0328, felia 19.1↑m-1; rândul 69 din prag): pe un interval de înălțime și din baghetă.
 * Valorile sunt pe hârtie: conul cu baza Ø50 și înălțimea 10, tăiat la 2, e cercul de Ø40 (50 · (1 − 2/10)); un platou pătrat
 * e pătratul lui; două platouri despărțite de un șanț dau, din baghetă, doar pe cel apăsat.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { conturRelief } from '../../src/jobs/conturRelief.ts';
import type { Contur, Punct } from '../../src/geom/contur.ts';

/** O grilă nx × ny, cu celula c, cu înălțimea din funcția dată în centrul fiecărei celule (j în sus, originea stânga-jos). */
function grila(nx: number, ny: number, c: number, z: (x: number, y: number) => number): Float32Array {
  const g = new Float32Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) g[j * nx + i] = z((i + 0.5) * c, (j + 0.5) * c);
  return g;
}

/** Puncte dese pe contur: vârfurile, și pe fiecare cubică câte 16 puncte. */
function puncte(k: Contur): Punct[] {
  const out: Punct[] = [];
  const n = k.varfuri.length;
  for (let v = 0; v < n; v++) {
    const a = k.varfuri[v]!, b = k.varfuri[(v + 1) % n]!;
    out.push(a.p);
    if (a.s.tip !== 'C') continue;
    for (let t = 1; t < 16; t++) {
      const u = t / 16, w = 1 - u;
      out.push({
        x: w * w * w * a.p.x + 3 * w * w * u * a.s.c1.x + 3 * w * u * u * a.s.c2.x + u * u * u * b.p.x,
        y: w * w * w * a.p.y + 3 * w * w * u * a.s.c1.y + 3 * w * u * u * a.s.c2.y + u * u * u * b.p.y,
      });
    }
  }
  return out;
}

const C = 0.1;
// Conul: centrul la (30, 30), baza Ø50, vârful la 10.
const con = (x: number, y: number): number => Math.max(0, 10 * (1 - Math.hypot(x - 30, y - 30) / 25));

test('19.1↑m-1: conul Ø50 × 10 tăiat la înălțimea 2 e cercul de Ø40, sub o zecime de celulă', () => {
  const z = grila(600, 600, C, con);
  const r = conturRelief(z, 600, 600, C, { fel: 'interval', jos: 2, sus: null });
  assert.ok(r.ok, JSON.stringify(r));
  assert.equal(r.contururi.length, 1);
  const k = r.contururi[0]!;
  assert.equal(k.inchis, true);
  let n = 0;
  for (const p of puncte(k)) {
    const raza = Math.hypot(p.x - 30, p.y - 30);
    assert.ok(Math.abs(raza - 20) <= 0.03, `(${p.x}, ${p.y}): raza ${raza}`);
    n++;
  }
  assert.ok(n > 40, `${n} puncte`);
  // Abaterea spusă e în mm, cel mult cât cea a trasării pe treapta „fidel” (0,22 px).
  assert.ok(r.abatere >= 0 && r.abatere <= 0.22 * C + 1e-9, `abaterea ${r.abatere}`);
});

test('19.1↑m-1: pe un contur ondulat, curbele rămân la cel mult o cincime de celulă de nivelul adevărat (treapta „fidel”)', () => {
  // r(θ) = 15 + 0,3 · sin(24θ), cu panta în jur de 1: f = 15 + 0,3 sin(24θ) − r, deci |f| e aproape distanța la nivel
  // (gradientul e √(1 + (7,2 / 15)²) ≈ 1,11). Pe treapta „fidel” (0,22 px) curbele stau la ~0,017; pe „neted”, la ~0,037.
  const f = (x: number, y: number): number => 15 + 0.3 * Math.sin(24 * Math.atan2(y - 20, x - 20)) - Math.hypot(x - 20, y - 20);
  const z = grila(400, 400, C, f);
  const r = conturRelief(z, 400, 400, C, { fel: 'interval', jos: 1e-4, sus: null });
  assert.ok(r.ok, JSON.stringify(r));
  assert.equal(r.contururi.length, 1);
  let max = 0;
  for (const p of puncte(r.contururi[0]!)) max = Math.max(max, Math.abs(f(p.x, p.y)));
  assert.ok(max <= 0.025, `cel mult ${max} față de nivel`);
  assert.ok(r.abatere <= 0.22 * C + 1e-9, `abaterea ${r.abatere}`);
});

test('19.1↑m-1: un interval închis dă un inel: cercul de afară și cel dinăuntru, la razele de pe hârtie', () => {
  const z = grila(600, 600, C, con);
  // Între 2 și 6: r de la 25 · (1 − 6/10) = 10 până la 20.
  const r = conturRelief(z, 600, 600, C, { fel: 'interval', jos: 2, sus: 6 });
  assert.ok(r.ok, JSON.stringify(r));
  assert.equal(r.contururi.length, 2);
  const raze = r.contururi.map((k) => {
    const ps = puncte(k).map((p) => Math.hypot(p.x - 30, p.y - 30));
    return { min: Math.min(...ps), max: Math.max(...ps) };
  }).sort((a, b) => a.min - b.min);
  assert.ok(Math.abs(raze[0]!.min - 10) <= 0.03 && Math.abs(raze[0]!.max - 10) <= 0.03, JSON.stringify(raze[0]));
  assert.ok(Math.abs(raze[1]!.min - 20) <= 0.03 && Math.abs(raze[1]!.max - 20) <= 0.03, JSON.stringify(raze[1]));
});

test('19.1↑m-1: un relief care atinge marginea grilei se închide pe marginea ei, nu dincolo', () => {
  // Un platou pe toată jumătatea de jos: de la y = 0 până la y = 20, pe toată lățimea (40 mm).
  const z = grila(400, 400, C, (_x, y) => (y < 20 ? 3 : 0));
  const r = conturRelief(z, 400, 400, C, { fel: 'interval', jos: 1, sus: null });
  assert.ok(r.ok, JSON.stringify(r));
  assert.equal(r.contururi.length, 1);
  const ps = puncte(r.contururi[0]!);
  const xs = ps.map((p) => p.x), ys = ps.map((p) => p.y);
  assert.ok(Math.min(...xs) >= -1e-9 && Math.max(...xs) <= 40 + 1e-9, `x între ${Math.min(...xs)} și ${Math.max(...xs)}`);
  assert.ok(Math.min(...ys) >= -1e-9, `y de la ${Math.min(...ys)}`);
  assert.ok(Math.abs(Math.min(...xs)) <= 1e-9 && Math.abs(Math.max(...xs) - 40) <= 1e-9, 'pe marginile grilei');
  assert.ok(Math.abs(Math.max(...ys) - 20) <= C, `marginea platoului la ${Math.max(...ys)}`);
});

test('19.1↑m-1: înălțimea fix la capătul de jos al intervalului rămâne afară (planul zero nu e conturul reliefului)', () => {
  const z = grila(300, 300, C, (x, y) => (Math.hypot(x - 15, y - 15) < 5 ? 2 : 0));
  const r = conturRelief(z, 300, 300, C, { fel: 'interval', jos: 0, sus: null });
  assert.ok(r.ok, JSON.stringify(r));
  assert.equal(r.contururi.length, 1, 'doar discul, nu și planul zero');
  for (const p of puncte(r.contururi[0]!)) assert.ok(Math.hypot(p.x - 15, p.y - 15) <= 5 + C, `(${p.x}, ${p.y})`);
});

test('19.1↑m-1: bagheta ia zona legată de punct cu înălțimea în toleranță, nu și pe cea de aceeași înălțime de alături', () => {
  // Două platouri la 5 (pătratele 10–30 și 40–60 pe x, 10–30 pe y), cu șanțul la 0 între ele.
  const plat = (x: number, y: number): number => (y > 10 && y < 30 && ((x > 10 && x < 30) || (x > 40 && x < 60)) ? 5 : 0);
  const z = grila(700, 400, C, plat);
  const r = conturRelief(z, 700, 400, C, { fel: 'bagheta', i: 200, j: 200, toleranta: 0.5 });
  assert.ok(r.ok, JSON.stringify(r));
  assert.equal(r.contururi.length, 1);
  const ps = puncte(r.contururi[0]!);
  const xs = ps.map((p) => p.x), ys = ps.map((p) => p.y);
  assert.ok(Math.min(...xs) > 9.8 && Math.max(...xs) < 30.2, `x între ${Math.min(...xs)} și ${Math.max(...xs)}`);
  assert.ok(Math.min(...ys) > 9.8 && Math.max(...ys) < 30.2, `y între ${Math.min(...ys)} și ${Math.max(...ys)}`);
});

test('19.1↑m-1: bagheta pe o pantă ia banda din jurul înălțimii apăsate, la razele de pe hârtie', () => {
  const z = grila(600, 600, C, con);
  // Apăsat la r = 15 (înălțimea 4), cu toleranța 1: înălțimile 3–5, deci r de la 12,5 la 17,5.
  const i = Math.floor((30 + 15) / C), j = Math.floor(30 / C);
  const r = conturRelief(z, 600, 600, C, { fel: 'bagheta', i, j, toleranta: 1 });
  assert.ok(r.ok, JSON.stringify(r));
  assert.equal(r.contururi.length, 2);
  const raze = r.contururi.map((k) => {
    const ps = puncte(k).map((p) => Math.hypot(p.x - 30, p.y - 30));
    return { min: Math.min(...ps), max: Math.max(...ps) };
  }).sort((a, b) => a.min - b.min);
  const z0 = con((i + 0.5) * C, (j + 0.5) * C);
  const rJos = 25 * (1 - (z0 + 1) / 10), rSus = 25 * (1 - (z0 - 1) / 10);
  assert.ok(Math.abs(raze[0]!.min - rJos) <= 0.03 && Math.abs(raze[0]!.max - rJos) <= 0.03, `${JSON.stringify(raze[0])} față de ${rJos}`);
  assert.ok(Math.abs(raze[1]!.min - rSus) <= 0.03 && Math.abs(raze[1]!.max - rSus) <= 0.03, `${JSON.stringify(raze[1])} față de ${rSus}`);
});

test('19.1↑m-1: refuzurile: intervalul întors, nicio celulă în el, punctul baghetei în afara grilei, toleranța rea', () => {
  const z = grila(100, 100, C, con);
  assert.deepEqual(conturRelief(z, 100, 100, C, { fel: 'interval', jos: 5, sus: 5 }), { ok: false, cod: 'interval' });
  assert.deepEqual(conturRelief(z, 100, 100, C, { fel: 'interval', jos: Number.NaN, sus: null }), { ok: false, cod: 'interval' });
  assert.deepEqual(conturRelief(z, 100, 100, C, { fel: 'interval', jos: 50, sus: null }), { ok: false, cod: 'gol' });
  assert.deepEqual(conturRelief(z, 100, 100, C, { fel: 'bagheta', i: 100, j: 0, toleranta: 1 }), { ok: false, cod: 'punct' });
  assert.deepEqual(conturRelief(z, 100, 100, C, { fel: 'bagheta', i: 0, j: 0, toleranta: -1 }), { ok: false, cod: 'toleranta' });
});

test('19.1↑m-1: în worker, conturul e chiar funcția pură pe compusul decodat; refuzul are codul conturului', async () => {
  const { reliefInBazin } = await import('../../src/jobs/bazinRelief.ts');
  const { stratDinGrila, daleDinHarta, grilaDinDale } = await import('../../src/relief/strat.ts');
  const { hartaDinText } = await import('../../src/relief/harta.ts');
  const { compune } = await import('../../src/relief/compunere.ts');
  const nx = 200, ny = 200, celula = 0.3;
  const v = grila(nx, ny, celula, con);
  const st = await stratDinGrila(v, nx, ny), octeti = Object.fromEntries(st.octeti);
  const straturi = [{ mod: 'aduna' as const, vizibil: true, harta: st.text, octeti }];
  const h = hartaDinText(st.text), d = h ? daleDinHarta(h, (a) => octeti[a]) : null;
  assert.ok(d?.ok);
  const compus = compune(nx * ny, [{ mod: 'aduna', vizibil: true, valori: grilaDinDale(nx, ny, d.dale) }]);
  const cerere = { fel: 'interval' as const, jos: 2, sus: null };
  const r = await reliefInBazin({ tip: 'contur', nx, ny, celula, straturi: straturi.map((s) => ({ ...s, octeti: { ...s.octeti } })), cerere });
  assert.ok(r.ok && r.tip === 'contur', JSON.stringify(r));
  const p = conturRelief(compus, nx, ny, celula, cerere);
  assert.ok(p.ok);
  assert.deepEqual(r.contururi, p.contururi);
  assert.equal(r.abatere, p.abatere);
  assert.equal(r.celule, p.celule);
  const rau = await reliefInBazin({ tip: 'contur', nx, ny, celula, straturi: straturi.map((s) => ({ ...s, octeti: { ...s.octeti } })), cerere: { fel: 'interval', jos: 50, sus: null } });
  assert.deepEqual(rau, { ok: false, cod: 'contur', detaliu: 'gol' });
});

// 19.1↑m-4 (recenzia 49858504171): câmpul stă în Float32Array, iar 1e-6 în float32 e puțin sub 1e-6. O celulă exact la
// limita de sus a intervalului, sau exact la toleranța baghetei, trebuie să rămână înăuntru (ADR 0328 §2, §3).
// Relieful de probă: jumătatea stângă (x < 3,2) la 5 mm, cea dreaptă la 0, pe 64 × 32 de celule de 0,1 mm.
const jumatati = (x: number): number => (x < 3.2 ? 5 : 0);

/** Cutia tuturor punctelor contururilor, în mm. */
function cutie(r: { contururi: readonly Contur[] }): { x0: number; x1: number; y0: number; y1: number } {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const k of r.contururi) for (const p of puncte(k)) {
    x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y);
  }
  return { x0, x1, y0, y1 };
}

test('19.1↑m-4: intervalul care se oprește exact la înălțimea platoului îl cuprinde (De la 2, Până la 5)', () => {
  const z = grila(64, 32, C, jumatati);
  const r = conturRelief(z, 64, 32, C, { fel: 'interval', jos: 2, sus: 5 });
  assert.ok(r.ok, JSON.stringify(r));
  assert.equal(r.celule, 32 * 32);
  const b = cutie(r);
  assert.ok(Math.abs(b.x0) < 1e-9 && Math.abs(b.y0) < 1e-9 && Math.abs(b.y1 - 3.2) < 1e-9, JSON.stringify(b));
  assert.ok(b.x1 > 3.2 && b.x1 < 3.3, JSON.stringify(b));
});

test('19.1↑m-4: o înălțime pe care float32 o rotunjește în sus (1,1) e cuprinsă de intervalul care se oprește la 1,1', () => {
  assert.ok(Math.fround(1.1) > 1.1); // altfel cazul nu probează nimic
  const z = grila(64, 32, C, (x) => (x < 3.2 ? 1.1 : 0));
  const r = conturRelief(z, 64, 32, C, { fel: 'interval', jos: 0.5, sus: 1.1 });
  assert.ok(r.ok, JSON.stringify(r));
  assert.equal(r.celule, 32 * 32);
});

test('19.1↑m-4: bagheta cu toleranța 0 pe un platou plat alege platoul', () => {
  const z = grila(64, 32, C, jumatati);
  const r = conturRelief(z, 64, 32, C, { fel: 'bagheta', i: 5, j: 5, toleranta: 0 });
  assert.ok(r.ok, JSON.stringify(r));
  assert.equal(r.celule, 32 * 32);
  // Pe marginea grilei, conturul se închide pe ea; spre jumătatea joasă, rampa dintre centre trece de |z − z0| = 0 chiar
  // în centrul ultimei celule a platoului (x = 3,15), cum cere interpolarea liniară între centre (ADR 0328 §2).
  const b = cutie(r);
  assert.ok(Math.abs(b.x0) < 1e-9 && Math.abs(b.y0) < 1e-9 && Math.abs(b.y1 - 3.2) < 1e-9, JSON.stringify(b));
  assert.ok(Math.abs(b.x1 - 3.15) < 1e-3, JSON.stringify(b));
});

test('19.1↑m-4: bagheta cu toleranța exact cât diferența de înălțime alege tot relieful', () => {
  const z = grila(64, 32, C, jumatati);
  const r = conturRelief(z, 64, 32, C, { fel: 'bagheta', i: 5, j: 5, toleranta: 5 });
  assert.ok(r.ok, JSON.stringify(r));
  assert.equal(r.celule, 64 * 32);
  const b = cutie(r);
  assert.ok(Math.abs(b.x1 - 6.4) < 1e-9 && Math.abs(b.x0) < 1e-9, JSON.stringify(b));
});

test('19.1↑m-4: o treaptă exact la „sus”, lângă una mai înaltă, rămâne toată în zonă (câmpul ei e chiar pragul)', () => {
  // Trei trepte pe 64 × 32: x < 2 la 5 mm, 2 ≤ x < 4 la 3 mm, restul la 0. „De la 1, Până la 3” ia treapta din mijloc, de
  // 20 × 32 de celule. Spre treapta de 5, sus − z = 0, deci câmpul primei ei coloane e chiar pragul; marginea stă în centrul
  // acelei coloane (x = 2,05). Spre 0, marginea e unde rampa dintre centre trece de 1: la 2/3 din drum, x = 4,0167.
  const z = grila(64, 32, C, (x) => (x < 2 ? 5 : x < 4 ? 3 : 0));
  const r = conturRelief(z, 64, 32, C, { fel: 'interval', jos: 1, sus: 3 });
  assert.ok(r.ok, JSON.stringify(r));
  assert.equal(r.celule, 20 * 32);
  const b = cutie(r);
  assert.ok(Math.abs(b.x0 - 2.05) < 1e-3 && Math.abs(b.x1 - (3.95 + 0.1 * 2 / 3)) < 1e-3, JSON.stringify(b));
  assert.ok(Math.abs(b.y0) < 1e-9 && Math.abs(b.y1 - 3.2) < 1e-9, JSON.stringify(b));
});

// 19.1↑m-5 (recenzia 50480956926): toleranța zecimală și colțurile de pe marginea grilei.
test('19.1↑m-5: bagheta cu toleranța 0,1 între platourile de 1,0 și 1,1 le ia pe amândouă (înălțimile sunt float32)', () => {
  assert.ok(Math.abs(Math.fround(1.1) - 1) > 0.1); // în float32, diferența trece puțin de 0,1: altfel cazul nu probează nimic
  const z = grila(64, 32, C, (x) => (x < 3.2 ? 1 : 1.1));
  const r = conturRelief(z, 64, 32, C, { fel: 'bagheta', i: 5, j: 5, toleranta: 0.1 });
  assert.ok(r.ok, JSON.stringify(r));
  assert.equal(r.celule, 64 * 32);
});

/** Un vârf al conturului lângă punctul (x, y), la cel mult 1e-3 mm. */
function areVarf(r: { contururi: readonly Contur[] }, x: number, y: number): boolean {
  return r.contururi.some((k) => puncte(k).some((p) => Math.abs(p.x - x) < 1e-3 && Math.abs(p.y - y) < 1e-3));
}

test('19.1↑m-5: o celulă cu câmpul chiar pragul își închide conturul pe marginea grilei, cu colțul întreg', () => {
  // Treapta de 3 dintre treptele de 5 și 0 (ca mai sus): colțurile ei de pe marginea grilei, (2,05; 0) și (2,05; 3,2), sunt
  // vârfuri ale conturului, nu teșite (spre marginea grilei, marginea e chiar marginea, oricât de mic e câmpul celulei).
  const z = grila(64, 32, C, (x) => (x < 2 ? 5 : x < 4 ? 3 : 0));
  const r = conturRelief(z, 64, 32, C, { fel: 'interval', jos: 1, sus: 3 });
  assert.ok(r.ok, JSON.stringify(r));
  assert.ok(areVarf(r, 2.05, 0) && areVarf(r, 2.05, 3.2), JSON.stringify(cutie(r)));
  // Bagheta cu toleranța 0 pe platoul de 5: colțurile dinspre partea joasă, (3,15; 0) și (3,15; 3,2).
  const z2 = grila(64, 32, C, jumatati);
  const b = conturRelief(z2, 64, 32, C, { fel: 'bagheta', i: 5, j: 5, toleranta: 0 });
  assert.ok(b.ok, JSON.stringify(b));
  assert.ok(areVarf(b, 3.15, 0) && areVarf(b, 3.15, 3.2), JSON.stringify(cutie(b)));
});

test('19.1↑m-5: un rând exact la „sus”, lipit de marginea grilei și sub o zonă mai înaltă, dă banda de la margine la centrul lui', () => {
  // Rândul de jos (y < 0,1) la 3 mm, restul la 5. „De la 1, Până la 3” ia rândul de jos: marginea grilei închide conturul
  // pe ea (y = 0), iar spre zona mai înaltă, rampa dintre centre trece de 3 chiar în centrul rândului (y = 0,05).
  const z = grila(64, 32, C, (_x, y) => (y < 0.1 ? 3 : 5));
  const r = conturRelief(z, 64, 32, C, { fel: 'interval', jos: 1, sus: 3 });
  assert.ok(r.ok, JSON.stringify(r));
  assert.equal(r.celule, 64);
  const b = cutie(r);
  assert.ok(Math.abs(b.y0) < 1e-3 && Math.abs(b.y1 - 0.05) < 1e-3, JSON.stringify(b));
  assert.ok(Math.abs(b.x0) < 1e-6 && Math.abs(b.x1 - 6.4) < 1e-6, JSON.stringify(b));
});

test('19.1↑m-5: o celulă cu 0,6 µm peste „jos” rămâne afară, și în contur, nu doar la numărat', () => {
  // Jumătatea stângă la 1,0000006 (float32), dreapta la 2. „De la 1” cere z ≥ 1 + PRAG (1 µm): stânga e afară, deși
  // câmpul ei (0,6 µm) trece de pragul conturului (PRAG / 2); celulele din afară se coboară la cel mult 0, deci conturul
  // ia doar dreapta, de la marginea zonei până la marginea grilei. Între centrele 3,15 și 3,25 (pasul de 0,1 mm), câmpul
  // urcă de la 0 (celula din afară, coborâtă) la 1 (z − jos al celei din zonă), iar conturul se caută la PRAG / 2: marginea
  // cade la o fracțiune de 5·10⁻⁷ din pas, practic pe centrul celulei din afară, x0 ≈ 3,15 + 5·10⁻⁸ mm.
  const z = grila(64, 32, C, (x) => (x < 3.2 ? Math.fround(1.0000006) : 2));
  const r = conturRelief(z, 64, 32, C, { fel: 'interval', jos: 1, sus: null });
  assert.ok(r.ok, JSON.stringify(r));
  assert.equal(r.celule, 32 * 32);
  const b = cutie(r);
  assert.ok(Math.abs(b.x0 - 3.15) < 1e-4 && Math.abs(b.x1 - 6.4) < 1e-6, JSON.stringify(b));
});
