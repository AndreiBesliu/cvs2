/**
 * Îmbinările reliefului (ADR 0382), pure, față de oracolul independent (`test/oracles/imbinari.ts`) și pe hârtie:
 * - oglindirea (§1, felia 22.B↑a): fiecare direcție, cu nx și ny pare și impare, golul copiat; rampa devine acoperiș;
 * - decuparea (§2, felia 22.B↑b): în afara cercului, gol; dreaptă, înăuntru neatins; teșită, platoul devine min(H, (R − r) tan α);
 * - îmbinarea spre contur (§3, felia 22.B↑c): platoul spre h pe banda w, cu cele trei profiluri; în afară, neatins;
 * - trecerea (§4, felia 22.B↑f): t · A + (1 − t) · B, golul unuia luat 0; liniar, A = 0 și B = H dau rampa H (i + ½) / nx;
 * apoi în worker, pe un relief rotit și mărit, celulă cu celulă, în toleranța cuantizării dalei.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reliefInBazin } from '../../src/jobs/bazinRelief.ts';
import { hartaDinText } from '../../src/relief/harta.ts';
import { aplicaImbinare, INALTIME_IMBINARE_MAXIMA, motivImbinare, oglindeste, trecere, type DirectieOglinda, type Imbinare } from '../../src/relief/imbinari.ts';
import { daleDinHarta, grilaDinDale } from '../../src/relief/strat.ts';
import { conturCerc } from '../../src/geom/conturBaza.ts';
import { contururiPeGrila } from '../../src/relief/formaPeGrila.ts';
import { aplica, laFel, mat, strat, valori } from './ajutor-imbinari.ts';
import { cercO, decupareO, oglindaO, spreConturO, trecereO, type DirectieO, type ProfilO } from '../oracles/imbinari.ts';

const sir = (a: ArrayLike<number>): (number | 'gol')[] => Array.from(a, (x) => (x !== x ? 'gol' : x));
const DIRECTII: readonly DirectieOglinda[] = ['stanga-dreapta', 'dreapta-stanga', 'jos-sus', 'sus-jos'];

test('oglindirea: fiecare direcție, cu laturile pare și impare, bit cu bit față de oracol; golul copiat', () => {
  for (const [nx, ny] of [[4, 3], [5, 4], [7, 7], [1, 2]] as const) {
    const g = { nx, ny, celula: 0.5 }, v = new Float32Array(nx * ny);
    for (let k = 0; k < v.length; k++) v[k] = k % 5 === 3 ? NaN : Math.fround(0.25 * k - 1);
    for (const d of DIRECTII) {
      assert.deepEqual(sir(oglindeste(v, g, d)), sir(oglindaO(v, g, d as DirectieO)), `${nx} × ${ny}, ${d}`);
    }
  }
});

test('oglindirea pe hârtie, pe grile mici, pară și impară: fiecare direcție, valorile scrise de mână', () => {
  const g5 = { nx: 5, ny: 1, celula: 1 }, g4 = { nx: 4, ny: 1, celula: 1 }, s5 = Float32Array.of(1, 2, 3, 4, 5), s4 = Float32Array.of(1, 2, 3, 4);
  assert.deepEqual(sir(oglindeste(s5, g5, 'stanga-dreapta')), [1, 2, 3, 2, 1]);
  assert.deepEqual(sir(oglindeste(s5, g5, 'dreapta-stanga')), [5, 4, 3, 4, 5]);
  assert.deepEqual(sir(oglindeste(s4, g4, 'stanga-dreapta')), [1, 2, 2, 1]);
  assert.deepEqual(sir(oglindeste(s4, g4, 'dreapta-stanga')), [4, 3, 3, 4]);
  // Pe coloană (j în sus: rândul 0 e jos).
  const c5 = { nx: 1, ny: 5, celula: 1 }, c4 = { nx: 1, ny: 4, celula: 1 };
  assert.deepEqual(sir(oglindeste(s5, c5, 'jos-sus')), [1, 2, 3, 2, 1]);
  assert.deepEqual(sir(oglindeste(s5, c5, 'sus-jos')), [5, 4, 3, 4, 5]);
  assert.deepEqual(sir(oglindeste(s4, c4, 'jos-sus')), [1, 2, 2, 1]);
  assert.deepEqual(sir(oglindeste(s4, c4, 'sus-jos')), [4, 3, 3, 4]);
  // Același lucru, din oracol (permutarea de indici).
  assert.deepEqual(sir(oglindaO(s5, g5, 'stanga-dreapta')), [1, 2, 3, 2, 1]);
  assert.deepEqual(sir(oglindaO(s4, c4, 'sus-jos')), [4, 3, 3, 4]);
});

test('oglindirea pe hârtie: rampa z = u, stânga peste dreapta, dă acoperișul min(u, W − u); jos peste sus, z = v', () => {
  const nx = 8, ny = 3, c = 2, g = { nx, ny, celula: c }, v = new Float32Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) v[j * nx + i] = (i + 0.5) * c;
  const o = oglindeste(v, g, 'stanga-dreapta');
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const u = (i + 0.5) * c;
    assert.equal(o[j * nx + i], Math.min(u, nx * c - u), `(${i}, ${j})`);
  }
  // Pe o rampă pe X, jos peste sus nu schimbă nimic; pe una pe Y, sus devine oglinda de jos.
  assert.deepEqual(sir(oglindeste(v, g, 'jos-sus')), sir(v));
  const w = new Float32Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) w[j * nx + i] = j;
  assert.deepEqual(sir(oglindeste(w, g, 'jos-sus')).slice(2 * nx), Array(nx).fill(0));
  assert.deepEqual(sir(oglindeste(w, g, 'sus-jos')).slice(0, nx), Array(nx).fill(2));
});

test('motivul: o direcție necunoscută se refuză; cele patru, nu', () => {
  for (const d of DIRECTII) assert.equal(motivImbinare({ fel: 'oglinda', directie: d }), null, d);
  assert.match(motivImbinare({ fel: 'oglinda', directie: 'diagonal' } as unknown as Imbinare) ?? '', /direc/);
});

test('în worker: oglindirea pe un strat cu goluri, celulă cu celulă față de oracol, în toleranța dalei; harta altei grile, refuzul', async () => {
  const nx = 37, ny = 26, c = 0.5, n = nx * ny, sursa = new Float64Array(n);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) sursa[j * nx + i] = (i * 3 + j) % 23 === 0 ? NaN : 1 + 0.05 * i - 0.04 * j;
  const st = await strat(sursa, nx, ny);
  const cere = (o: Imbinare, x = nx) => reliefInBazin({ tip: 'imbinare', nx: x, ny, celula: c, celulaFoaie: c, strat: { mod: 'aduna', vizibil: true, harta: st.harta, octeti: { ...st.octeti } }, imbinare: o });
  const vechi = grilaDinDale(nx, ny, (() => { const h = hartaDinText(st.harta); const d = h && daleDinHarta(h, (a) => st.octeti[a]); if (!d || !d.ok) assert.fail('dale'); return d.dale; })());
  for (const d of DIRECTII) {
    const v = valori(await cere({ fel: 'oglinda', directie: d }), nx, ny).v, e = oglindaO(vechi, { nx, ny, celula: c }, d);
    for (let k = 0; k < n; k++) {
      if (e[k] !== e[k]) { assert.ok(v[k] !== v[k], `${d}: ${k} gol`); continue; }
      assert.ok(Math.abs(v[k]! - e[k]!) <= 8 / 65535 + 1e-6, `${d}: ${k} are ${v[k]}, oracolul ${e[k]}`);
    }
  }
  const r = await cere({ fel: 'oglinda', directie: 'jos-sus' }, nx + 1);
  assert.ok(!r.ok && r.cod === 'harta', JSON.stringify(r));
  const r2 = await cere({ fel: 'oglinda', directie: 'x' } as unknown as Imbinare);
  assert.ok(!r2.ok && r2.cod === 'operatie', JSON.stringify(r2));
});

/** Platoul de H pe grila g, cu câteva goluri (și o celulă negativă, pentru semnul teșiturii). */
function platou(g: { readonly nx: number; readonly ny: number }, H: number): Float32Array {
  const v = new Float32Array(g.nx * g.ny).fill(H);
  for (let k = 0; k < v.length; k += 41) v[k] = NaN;
  v[17 * g.nx + 21] = -H;
  // Lângă contur (d ≈ 1,25 pe cercul probelor): la teșire, −H urcă la −d · tan α.
  v[17 * g.nx + 34] = -H;
  return v;
}
test('decuparea: în afara cercului, gol; dreaptă, înăuntru neatins; teșită la 45° și la 30°, |z| ≤ (R − r) tan α, cu semnul', () => {
  const g = { nx: 44, ny: 34, celula: 0.5 }, H = 3, v = platou(g, H), R = 7.3, cx = 11.2, cy = 8.6, cer = [conturCerc(cx, cy, R)];
  const dreapta = aplicaImbinare(v, g, { fel: 'decupare', contururi: cer, margine: 'dreapta', unghi: 45 });
  if (!dreapta.ok) assert.fail(dreapta.motiv);
  assert.ok(laFel(dreapta.valori, decupareO(v, g, cercO(cx, cy, R), null), 0, 'dreaptă') > 600);
  for (const unghi of [45, 30, 72.5]) {
    const r = aplicaImbinare(v, g, { fel: 'decupare', contururi: cer, margine: 'tesita', unghi });
    if (!r.ok) assert.fail(r.motiv);
    // Float32 în strat; tan-ul nucleului e la câteva ulp de Math.tan.
    laFel(r.valori, decupareO(v, g, cercO(cx, cy, R), unghi), 1e-5, `teșită ${unghi}°`);
  }
  // Pe hârtie, la 45°: chiar platoul min(H, R − r) pe o rază, de la contur spre centru.
  const r = aplicaImbinare(v, g, { fel: 'decupare', contururi: cer, margine: 'tesita', unghi: 45 });
  if (!r.ok) assert.fail(r.motiv);
  const j = Math.floor(cy / g.celula);
  for (let i = 0; i < g.nx; i++) {
    const x = (i + 0.5) * g.celula, y = (j + 0.5) * g.celula, rr = Math.hypot(x - cx, y - cy);
    const z: number = r.valori[j * g.nx + i]!;
    if (rr >= R) assert.ok(z !== z, `(${i}) în afară`); else if (v[j * g.nx + i] === H) assert.ok(Math.abs(z - Math.min(H, R - rr)) < 1e-5, `(${i}): ${z}`);
  }
});

test('decuparea, refuzurile: unghiul în afara lui (0°, 90°), o regiune fără nicio celulă, niciun contur închis', () => {
  const g = { nx: 20, ny: 20, celula: 0.5 }, v = platou(g, 2), cer = [conturCerc(5, 5, 3)];
  for (const unghi of [0, 90, -5, Number.NaN]) {
    assert.match(motivImbinare({ fel: 'decupare', contururi: cer, margine: 'tesita', unghi }) ?? '', /unghi/, String(unghi));
  }
  assert.equal(motivImbinare({ fel: 'decupare', contururi: cer, margine: 'dreapta', unghi: 0 }), null, 'la marginea dreaptă, unghiul nu contează');
  assert.match(motivImbinare({ fel: 'decupare', contururi: [], margine: 'dreapta', unghi: 45 }) ?? '', /contur/);
  const mic = aplicaImbinare(v, g, { fel: 'decupare', contururi: [conturCerc(5.1, 5.1, 0.05)], margine: 'dreapta', unghi: 45 });
  assert.ok(!mic.ok && /regiunea/.test(mic.motiv), JSON.stringify(mic));
});

for (const [profil, h] of [['liniar', 0], ['lin', 0], ['rotunjit', 0], ['liniar', 4.5], ['lin', -1]] as const) {
  test(`îmbinarea spre contur, ${profil}, h = ${h}: înăuntru h + (z − h) f(min(1, d / w)), în afară neatins (oracolul și hârtia)`, () => {
    const g = { nx: 44, ny: 34, celula: 0.5 }, H = 3, v = platou(g, H), R = 7.3, cx = 11.2, cy = 8.6, w = 2.5;
    const r = aplicaImbinare(v, g, { fel: 'contur', contururi: [conturCerc(cx, cy, R)], latime: w, inaltime: h, profil });
    if (!r.ok) assert.fail(r.motiv);
    assert.ok(laFel(r.valori, spreConturO(v, g, cercO(cx, cy, R), w, h, profil as ProfilO), 1e-5, profil) > 1000);
    if (profil === 'liniar' && h === 0) {
      // Pe hârtie: z(r) = H · min(1, (R − r) / w) pe platou.
      for (let k = 0; k < v.length; k++) {
        const i = k % g.nx, j = (k - i) / g.nx, rr = Math.hypot((i + 0.5) * g.celula - cx, (j + 0.5) * g.celula - cy);
        if (v[k] === H && rr < R) assert.ok(Math.abs(r.valori[k]! - H * Math.min(1, (R - rr) / w)) < 1e-5, `${k}`);
        if (rr >= R) assert.equal(r.valori[k], v[k]!, `${k} în afară`);
      }
    }
  });
}

test('îmbinarea spre contur, refuzurile: lățimea benzii, înălțimea, profilul', () => {
  const cer = [conturCerc(5, 5, 3)];
  for (const latime of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
    assert.match(motivImbinare({ fel: 'contur', contururi: cer, latime, inaltime: 0, profil: 'lin' }) ?? '', /lățime/, String(latime));
  }
  assert.match(motivImbinare({ fel: 'contur', contururi: cer, latime: 1, inaltime: Number.NaN, profil: 'lin' }) ?? '', /înălțime/);
  assert.match(motivImbinare({ fel: 'contur', contururi: cer, latime: 1, inaltime: 0, profil: 'x' } as unknown as Imbinare) ?? '', /profil/);
  // Plafonul înălțimii la contur: cât grosimea cea mai mare a foii (1 000 mm), în valoare absolută; 1e30 ar da cote absurde,
  // iar 1e39 nu mai încape într-o dală.
  assert.equal(INALTIME_IMBINARE_MAXIMA, 1000);
  for (const inaltime of [1000.001, -1000.001, 1e30, 1e39]) {
    assert.match(motivImbinare({ fel: 'contur', contururi: cer, latime: 1, inaltime, profil: 'lin' }) ?? '', /1000 mm/, String(inaltime));
  }
  for (const inaltime of [1000, -1000, 0]) assert.equal(motivImbinare({ fel: 'contur', contururi: cer, latime: 1, inaltime, profil: 'lin' }), null, String(inaltime));
});

// Oglinda unei rotații e o matrice simetrică: doar relieful rotit fără oglindă deosebește matricea de transpusa ei.
for (const [numeCaz, m] of [['rotit cu 30°, oglindit și mărit de 1,5 ori', mat(30, 1.5, true, 80, 15)], ['rotit cu −40° și mărit de 1,25 ori', mat(-40, 1.25, false, 80, 15)]] as const) {
  test(`în worker, pe relieful ${numeCaz}: decuparea și îmbinarea spre contur cu un cerc de pe foaie, celulă cu celulă pe hârtie`, async () => {
    const nx = 40, ny = 32, c = 0.5, n = nx * ny, sursa = new Float64Array(n);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) sursa[j * nx + i] = (i * 3 + j) % 23 === 0 ? NaN : 1 + 0.05 * i - 0.04 * j;
    const st = await strat(sursa, nx, ny), [cx, cy] = aplica(m, 10, 8), R = 6.5;
    const g = contururiPeGrila([conturCerc(cx, cy, R)], m);
    if (!g.ok) assert.fail('cercul în grilă');
    const s = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c));
    const cere = (o: Imbinare) => reliefInBazin({ tip: 'imbinare', nx, ny, celula: c, celulaFoaie: c * g.scara, strat: { mod: 'aduna', vizibil: true, harta: st.harta, octeti: { ...st.octeti } }, imbinare: o });
    const peFoaie = (k: number): { readonly z0: number; readonly r: number } => {
      const i = k % nx, j = (k - i) / nx, [x, y] = aplica(m, (i + 0.5) * c, (j + 0.5) * c);
      return { z0: st.citit[k]!, r: Math.hypot(x - cx, y - cy) };
    };
    const tol = 8 / 65535 + 1e-5;
    const tes = valori(await cere({ fel: 'decupare', contururi: g.contururi, margine: 'tesita', unghi: 20 }), nx, ny).v;
    const t20 = Math.tan((20 * Math.PI) / 180);
    const e1 = Float64Array.from({ length: n }, (_, k) => { const { z0, r } = peFoaie(k); return r >= R || z0 !== z0 ? NaN : Math.min(z0, (R - r) * t20); });
    assert.ok(laFel(tes, e1, tol, 'teșită 20°') > 150);
    const bl = valori(await cere({ fel: 'contur', contururi: g.contururi, latime: 2, inaltime: 3, profil: 'lin' }), nx, ny).v;
    const e2 = Float64Array.from({ length: n }, (_, k) => {
      const { z0, r } = peFoaie(k);
      if (r >= R || z0 !== z0) return z0;
      const t = Math.min(1, (R - r) / 2);
      return 3 + (z0 - 3) * t * t * (3 - 2 * t);
    });
    assert.ok(laFel(bl, e2, tol, 'spre contur, lin') > 1000, 'în afară, neatins');
    assert.ok(s > 1.2, 'relieful e mărit');
    const gol = await cere({ fel: 'decupare', contururi: [conturCerc(-500, -500, 1)], margine: 'dreapta', unghi: 45 });
    assert.ok(!gol.ok && gol.cod === 'operatie' && /regiunea/.test(gol.detaliu ?? ''), JSON.stringify(gol));
  });
}

test('trecerea: față de oracol (ponderea din distanțe), cu golurile (unul gol: 0; amândouă: gol), liniar și lin; pe hârtie, rampa H (i + ½) / nx', () => {
  const nx = 16, ny = 3, g = { nx, ny, celula: 1 }, n = nx * ny, H = 6;
  const a = new Float32Array(n).fill(0), b = new Float32Array(n).fill(H);
  for (let k = 0; k < n; k++) { a[k] = 0.1 * (k % 7); b[k] = H - 0.2 * (k % 5); }
  a[3] = NaN; b[3] = NaN; a[20] = NaN; b[37] = NaN;
  const ID = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
  // Liniară de la (0, 1) la (16, 1): t = 1 − x / 16, din proiecție; radială din (6, 1,5), raza 5: t = max(0, 1 − d / 5).
  const ponderi = [
    [{ fel: 'liniara', a: { x: 0, y: 1 }, b: { x: 16, y: 1 }, intoarce: false }, (x: number) => 1 - Math.min(1, Math.max(0, x / 16))],
    [{ fel: 'radiala', centru: { x: 6, y: 1.5 }, plina: 0, raza: 5, intoarce: false }, (x: number, y: number) => Math.max(0, 1 - Math.hypot(x - 6, y - 1.5) / 5)],
  ] as const;
  for (const [estompare, t] of ponderi) {
    for (const profil of ['liniar', 'lin'] as const) {
      const r = aplicaImbinare(a, g, { fel: 'trecere', profil, pondere: { fel: 'estompare', matrice: ID, estompare } }, b);
      if (!r.ok) assert.fail(r.motiv);
      const e = trecereO(a, b, g, t, profil === 'lin');
      for (let k = 0; k < n; k++) {
        if (e[k] !== e[k]) { assert.ok(r.valori[k] !== r.valori[k], `${estompare.fel}, ${profil}: ${k} gol`); continue; }
        assert.ok(Math.abs(r.valori[k]! - e[k]!) < 1e-5, `${estompare.fel}, ${profil}: ${k} are ${r.valori[k]}, oracolul ${e[k]}`);
      }
    }
  }
  // Pe hârtie: A = 0, B = H, liniar, reperele de la mijlocul laturilor: z = H (i + ½) / nx; golul unuia, 0; al amândurora, gol.
  const a0 = new Float32Array(n).fill(0), bH = new Float32Array(n).fill(H), t = new Float32Array(n);
  for (let k = 0; k < n; k++) t[k] = 1 - ((k % nx) + 0.5) / nx;
  a0[3] = NaN; bH[3] = NaN; a0[20] = NaN; bH[37] = NaN;
  const r = trecere(a0, bH, t, 'liniar');
  for (let k = 0; k < n; k++) {
    if (k === 3) { assert.ok(r[k] !== r[k], 'gol în amândouă'); continue; }
    const e = k === 37 ? 0 : H * ((k % nx) + 0.5) / nx;
    assert.ok(Math.abs(r[k]! - e) < 1e-6, `${k}: ${r[k]} față de ${e}`);
  }
  // Fără al doilea strat, refuzul; un profil sau o pondere necunoscute, motivul.
  const fara = aplicaImbinare(a, g, { fel: 'trecere', profil: 'liniar', pondere: { fel: 'estompare', matrice: { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }, estompare: { fel: 'liniara', a: { x: 0, y: 1 }, b: { x: 16, y: 1 }, intoarce: false } } });
  assert.ok(!fara.ok && /al doilea strat/.test(fara.motiv), JSON.stringify(fara));
  assert.match(motivImbinare({ fel: 'trecere', profil: 'rotunjit', pondere: { fel: 'contururi', contururi1: [conturCerc(1, 1, 1)], contururi2: [conturCerc(5, 5, 1)], intoarce: false } } as unknown as Imbinare) ?? '', /profil/);
  assert.match(motivImbinare({ fel: 'trecere', profil: 'lin', pondere: { fel: 'contururi', contururi1: [], contururi2: [conturCerc(5, 5, 1)], intoarce: false } }) ?? '', /contur/);
  assert.match(motivImbinare({ fel: 'trecere', profil: 'lin', pondere: { fel: 'estompare', matrice: { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }, estompare: { fel: 'liniara', a: { x: 1, y: 1 }, b: { x: 1, y: 1 }, intoarce: false } } }) ?? '', /puncte/);
});

test('în worker, pe un relief rotit cu 30° și mărit de 1,5 ori: trecerea între cercurile R10 și R4 de pe foaie, pe hârtie', async () => {
  const m = mat(30, 1.5, false, 80, 15), nx = 48, ny = 40, c = 0.5, n = nx * ny;
  const A = await strat(new Float64Array(n).fill(1), nx, ny), B = await strat(new Float64Array(n).fill(4), nx, ny);
  const [cx, cy] = aplica(m, 12, 10);
  const gr = contururiPeGrila([conturCerc(cx, cy, 10), conturCerc(cx, cy, 4)], m);
  if (!gr.ok) assert.fail('cercurile');
  const r = await reliefInBazin({
    tip: 'imbinare', nx, ny, celula: c, celulaFoaie: c * gr.scara,
    strat: { mod: 'aduna', vizibil: true, harta: A.harta, octeti: { ...A.octeti } }, cu: { mod: 'aduna', vizibil: true, harta: B.harta, octeti: { ...B.octeti } },
    imbinare: { fel: 'trecere', profil: 'liniar', pondere: { fel: 'contururi', contururi1: [gr.contururi[0]!], contururi2: [gr.contururi[1]!], intoarce: false } },
  });
  const v = valori(r, nx, ny).v;
  // Pe hârtie: A întreg în afara cercului mare, B în cel mic, între ele t = (r − 4) / 6: z = 4 − 3 t.
  for (let k = 0; k < n; k++) {
    const i = k % nx, j = (k - i) / nx, [x, y] = aplica(m, (i + 0.5) * c, (j + 0.5) * c), rr = Math.hypot(x - cx, y - cy);
    const t = rr >= 10 ? 1 : rr <= 4 ? 0 : (rr - 4) / 6;
    assert.ok(Math.abs(v[k]! - (4 - 3 * t)) < 1e-3, `${k}: ${v[k]} la r = ${rr}`);
  }
  // Fără al doilea strat: refuzul.
  const r2 = await reliefInBazin({ tip: 'imbinare', nx, ny, celula: c, celulaFoaie: c, strat: { mod: 'aduna', vizibil: true, harta: A.harta, octeti: { ...A.octeti } },
    imbinare: { fel: 'trecere', profil: 'lin', pondere: { fel: 'estompare', matrice: m, estompare: { fel: 'radiala', centru: { x: cx, y: cy }, plina: 0, raza: 10, intoarce: false } } } });
  assert.ok(!r2.ok && r2.cod === 'operatie', JSON.stringify(r2));
});
