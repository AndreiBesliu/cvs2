/**
 * Măsura reliefului pe o felie (ADR 0394, felia 21.C↑c-5; ADR 0325 §7). Pe o felie, lucrarea taie z′ = clamp(z, jos, sus) − jos
 * (`fereastraFelie`, aceeași funcție), iar piesa feliei e urma ei, celulele cu z ≥ jos + `EPS_FELIE` (ca în conturul feliei).
 * Măsura e a feliei: aria proiectată, a urmei; suprafața și volumul, pe z′; lemnul scos, de la fața plăcii feliei, pe toată
 * grila. Fără felie, cifrele de dinainte, octet cu octet.
 *
 * Pe hârtie: câteva celule de o parte și de alta a ferestrei, o placă plată peste felie, apoi cupola Ø40 × 54 din trei felii de
 * 18 (planul feliilor): volumele și lemnul scos ale celor trei felii se adună exact la ale modelului întreg tăiat la vârf.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { masuraRelief, masuraReliefFelie } from '../../src/relief/masura.ts';
import { EPS_FELIE, planFelii } from '../../src/cam/felii.ts';
import { reliefInBazin } from '../../src/jobs/bazinRelief.ts';
import { daleDinHarta, grilaDinDale, stratDinGrila } from '../../src/relief/strat.ts';
import { hartaDinText } from '../../src/relief/harta.ts';
import { compune } from '../../src/relief/compunere.ts';

const aproape = (a: number, b: number, tol: number, ce: string): void => {
  assert.ok(Math.abs(a - b) <= tol, `${ce}: ${a} față de ${b} (abaterea ${Math.abs(a - b)}, toleranța ${tol})`);
};

test('pe hârtie: celulele gol, 0, 5, 5 + ε/2, 5 + 2ε, 10, 30 pe felia 5–20 mm', () => {
  // ε pe hârtie: 1 µm, pragul conturului feliei (ADR 0394 §1), nu constanta din cod.
  const f = { jos: 5, sus: 20 }, e = 1e-6;
  const v = [NaN, 0, 5, 5 + e / 2, 5 + 2 * e, 10, 30];
  const m = masuraReliefFelie(v, v.length, 1, 1, null, f);
  // Urma feliei: doar 5 + 2ε, 10 și 30 trec de jos + ε.
  assert.equal(m.ariaProiectata, 3);
  // z′ = 0, 0, 0, ε/2, 2ε, 5, 15; volumul, pe urmă (fața la vârful ferestrei, 15): 2ε + 5 + 15.
  aproape(m.volumPiesa, 20 + 2 * e, 1e-12, 'volumul');
  // Lemnul scos, pe toată grila, de la 15: 15 + 15 + 15 + (15 − ε/2) + (15 − 2ε) + 10 + 0.
  aproape(m.lemnScos, 85 - 2.5 * e, 1e-12, 'lemnul scos');
  assert.equal(m.taiatLaFata, false);
  // Planul zero al finisării feliei e fundul ei (ADR 0394 §2): fața la t = 15, aceleași numere.
  assert.deepEqual(masuraReliefFelie(v, v.length, 1, 1, null, f, 15), m);
  // Un plan zero mai jos decât t (10): fața taie felia la 10.
  const jos = masuraReliefFelie(v, v.length, 1, 1, null, f, 10);
  aproape(jos.volumPiesa, 15 + 2 * e, 1e-12, 'volumul tăiat la 10');
  aproape(jos.lemnScos, 10 + 10 + 10 + (10 - e / 2) + (10 - 2 * e) + 5, 1e-12, 'lemnul scos de la 10');
  assert.equal(jos.taiatLaFata, true);
  // Celulele pline date (acoperirea compusului): o celulă neacoperită nu intră în urmă, oricât de sus ar fi.
  const acoperit = masuraReliefFelie([30, 30], 2, 1, 1, [1, 0], f);
  assert.equal(acoperit.ariaProiectata, 1);
  assert.equal(acoperit.volumPiesa, 15);
});

test('placa plată de 30 peste felia 5–20: suprafața = proiecția, volumul t·n·c², lemnul scos 0', () => {
  const nx = 6, ny = 4, c = 0.5, n = nx * ny, f = { jos: 5, sus: 20 };
  const m = masuraReliefFelie(new Float32Array(n).fill(30), nx, ny, c, null, f);
  assert.equal(m.ariaProiectata, n * c * c);
  aproape(m.ariaSuprafetei, n * c * c, 1e-12, 'suprafața');
  assert.equal(m.volumPiesa, 15 * n * c * c);
  assert.equal(m.lemnScos, 0);
  // Modelul întreg măsurat ca înainte: de două ori volumul feliei.
  assert.equal(masuraRelief(new Float32Array(n).fill(30), nx, ny, c, null).volumPiesa, 30 * n * c * c);
});

test('cupola Ø40 × 54 din felii de 18: suma volumelor și a lemnului scos = modelul întreg tăiat la vârf; aria fiecărei felii = urma ei', () => {
  const nx = 100, ny = 100, c = 0.5, n = nx * ny;
  const v = new Float32Array(n);
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const x = (i + 0.5) * c - 25, y = (j + 0.5) * c - 25, r2 = x * x + y * y;
      v[j * nx + i] = r2 < 400 ? 54 * Math.sqrt(1 - r2 / 400) : NaN;
    }
  }
  let varf = -Infinity;
  for (const z of v) if (z > varf) varf = z;
  const plan = planFelii(varf, { fel: 'grosime', grosime: 18 });
  assert.ok(plan.ok);
  assert.equal(plan.felii.length, 3);
  let volum = 0, scos = 0;
  for (const f of plan.felii) {
    // Finisarea feliei are planul zero la fundul ei (t = sus − jos).
    const m = masuraReliefFelie(v, nx, ny, c, null, f, f.sus - f.jos);
    let urma = 0;
    for (const z of v) if (z >= f.jos + EPS_FELIE) urma++;
    assert.equal(m.ariaProiectata, urma * c * c, `aria feliei ${f.jos}–${f.sus}`);
    assert.ok(m.volumPiesa <= (f.sus - f.jos) * m.ariaProiectata + 1e-9, `volumul feliei ${f.jos}–${f.sus} cel mult t · aria`);
    assert.equal(m.taiatLaFata, false);
    volum += m.volumPiesa;
    scos += m.lemnScos;
  }
  const intreg = masuraRelief(v, nx, ny, c, null, varf);
  aproape(volum, intreg.volumPiesa, 1e-6 * intreg.volumPiesa, 'suma volumelor');
  aproape(scos, intreg.lemnScos, 1e-6 * intreg.lemnScos, 'suma lemnului scos');
  // Măsura de dinainte (fără felie) dădea feliei de jos volumul întregii cupole.
  const jos = masuraReliefFelie(v, nx, ny, c, null, plan.felii[0]!, 18);
  assert.ok(intreg.volumPiesa > 1.5 * jos.volumPiesa, `${intreg.volumPiesa} față de ${jos.volumPiesa}`);
});

test('în worker: cu felie, compusul și fiecare strat vizibil sunt măsura feliei; fără felie, aceleași numere ca înainte', async () => {
  const nx = 40, ny = 30, c = 0.5, n = nx * ny, f = { jos: 3, sus: 7 };
  const grila = (fn: (x: number, y: number) => number): Float32Array => {
    const g = new Float32Array(n);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) g[j * nx + i] = fn((i + 0.5) * c, (j + 0.5) * c);
    return g;
  };
  const strat = async (g: Float32Array) => {
    const st = await stratDinGrila(g, nx, ny), octeti = Object.fromEntries(st.octeti), h = hartaDinText(st.text);
    const d = h ? daleDinHarta(h, (a) => octeti[a]) : null;
    assert.ok(d?.ok);
    return { harta: st.text, octeti, valori: grilaDinDale(nx, ny, d.dale) };
  };
  const a = await strat(grila((x, y) => (x < 3 && y < 3 ? NaN : 2)));
  const b = await strat(grila((x, y) => Math.max(0, 8 - Math.hypot(x - 10, y - 7.5))));
  const cerere = (felie?: { jos: number; sus: number }, planZero?: number) => reliefInBazin({
    tip: 'masura', nx, ny, celula: c, ...(planZero === undefined ? {} : { planZero }), ...(felie ? { felie } : {}),
    straturi: [
      { mod: 'aduna', vizibil: true, harta: a.harta, octeti: { ...a.octeti } },
      { mod: 'aduna', vizibil: true, harta: b.harta, octeti: { ...b.octeti } },
    ],
  });
  const compus = compune(n, [{ mod: 'aduna', vizibil: true, valori: a.valori }, { mod: 'aduna', vizibil: true, valori: b.valori }]);
  const acoperire = Uint8Array.from(compus, (_, k) => (Number.isNaN(a.valori[k]!) && Number.isNaN(b.valori[k]!) ? 0 : 1));
  for (const pz of [undefined, 4]) {
    const r = await cerere(f, pz);
    assert.ok(r.ok && r.tip === 'masura', JSON.stringify(r));
    assert.deepEqual(r.relief, masuraReliefFelie(compus, nx, ny, c, acoperire, f, pz));
    assert.deepEqual(r.straturi, [masuraReliefFelie(a.valori, nx, ny, c, null, f, pz), masuraReliefFelie(b.valori, nx, ny, c, null, f, pz)]);
    const fara = await cerere(undefined, pz);
    assert.ok(fara.ok && fara.tip === 'masura');
    assert.deepEqual(fara.relief, masuraRelief(compus, nx, ny, c, acoperire, pz));
    assert.deepEqual(fara.straturi, [masuraRelief(a.valori, nx, ny, c, null, pz), masuraRelief(b.valori, nx, ny, c, null, pz)]);
    assert.notDeepEqual(r.relief, fara.relief);
  }
});
