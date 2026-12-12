/**
 * Suprafața, volumul și greutatea reliefului (ADR 0325 §7, felia 19.1↑j), pe hârtie. Pe grilă, totul e exact după definiție:
 *
 * - **aria proiectată:** celulele pline × c²;
 * - **aria suprafeței:** triunghiurile dintre centre: fiecare pătrat de patru centre vecine se împarte pe ambele diagonale, iar
 *   fiecare colț plin ia un sfert din aria împărțirii pe diagonala lui (deci media celor două împărțiri, fără o direcție
 *   preferată); golul e planul zero (modelul tăiat, ADR 0311 §7), în afara grilei, valoarea celulei de la margine;
 * - **volumul piesei:** Σ min(max(z, 0), T) · c² pe celulele pline, unde T e fața plăcii deasupra planului zero (vârful
 *   compusului, ori planul zero ales; ce trece de față se taie la ea, ADR 0310 §6);
 * - **lemnul scos:** Σ max(0, T − z) · c² pe toată grila (golul la planul zero);
 * - **greutatea:** volumul piesei × densitatea.
 *
 * Pe hârtie: o placă plată, un plan înclinat (cu margini), o singură celulă ridicată, valorile sub planul zero, apoi calota și
 * conul, unde grila se apropie de valorile analitice odată cu celula; densitatea din materialul foii.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { masuraRelief } from '../../src/relief/masura.ts';
import { DENSITATI, densitateBuna, densitateDinMaterial, greutateGrame } from '../../src/model/densitati.ts';
import { reliefInBazin } from '../../src/jobs/bazinRelief.ts';
import { daleDinHarta, grilaDinDale, stratDinGrila } from '../../src/relief/strat.ts';
import { hartaDinText } from '../../src/relief/harta.ts';
import { compune } from '../../src/relief/compunere.ts';

/** Grila nx × ny din funcția (x, y) a centrului celulei (mm) → z (NaN: gol), j în sus. */
const grila = (nx: number, ny: number, c: number, f: (x: number, y: number) => number): Float32Array => {
  const v = new Float32Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) v[j * nx + i] = f((i + 0.5) * c, (j + 0.5) * c);
  return v;
};
const aproape = (a: number, b: number, tol: number, ce: string): void => {
  assert.ok(Math.abs(a - b) <= tol, `${ce}: ${a} față de ${b} (abaterea ${Math.abs(a - b)}, toleranța ${tol})`);
};

test('placa plată de înălțime h: suprafața = proiecția; volumul h·n·c²; lemnul scos 0; cu planul zero mai jos sau mai sus', () => {
  const nx = 6, ny = 4, c = 0.5, h = 3, n = nx * ny, v = grila(nx, ny, c, () => h);
  const m = masuraRelief(v, nx, ny, c, null);
  assert.equal(m.ariaProiectata, n * c * c);
  aproape(m.ariaSuprafetei, n * c * c, 1e-12, 'suprafața');
  assert.equal(m.volumPiesa, h * n * c * c);
  assert.equal(m.lemnScos, 0);
  assert.equal(m.taiatLaFata, false);
  // Planul zero la 5 mm sub față (sub vârf): fața e la 5 deasupra lui, deci 2 mm de lemn scoși peste tot.
  const jos = masuraRelief(v, nx, ny, c, null, 5);
  assert.equal(jos.volumPiesa, h * n * c * c);
  assert.equal(jos.lemnScos, (5 - h) * n * c * c);
  assert.equal(jos.taiatLaFata, false);
  // Planul zero la 2 mm: fața taie relieful la 2 (ADR 0310 §6), deci piesa are 2 mm, iar lemnul scos e 0.
  const sus = masuraRelief(v, nx, ny, c, null, 2);
  assert.equal(sus.volumPiesa, 2 * n * c * c);
  assert.equal(sus.lemnScos, 0);
  assert.equal(sus.taiatLaFata, true);
});

test('planul z = α·x + β·y: pătratele dinăuntru au exact c²·√(1+α²+β²), cele de la margine sunt plate spre afară', () => {
  const nx = 7, ny = 5, c = 0.5, a = 0.3, b = 0.4, v = grila(nx, ny, c, (x, y) => a * x + b * y);
  const m = masuraRelief(v, nx, ny, c, null);
  // Pătratele de patru centre, de la (−1, −1) la (nx − 1, ny − 1): fiecare dă câte un sfert fiecărui colț din grilă. Dinăuntru:
  // patru colțuri, aria c²·k; pe laturile stânga / dreapta (coloana dublată), două colțuri, aria c²·√(1+β²); jos / sus, c²·√(1+α²);
  // în cele patru colțuri ale grilei, un colț, aria c².
  const k = Math.sqrt(1 + a * a + b * b);
  const asteptat = c * c * ((nx - 1) * (ny - 1) * k + (ny - 1) * Math.sqrt(1 + b * b) + (nx - 1) * Math.sqrt(1 + a * a) + 1);
  aproape(m.ariaSuprafetei, asteptat, 1e-5, 'suprafața planului');
  assert.equal(m.ariaProiectata, nx * ny * c * c);
  // Volumul: Σ (α·xᵢ + β·yⱼ)·c², cu Σ xᵢ = c·nx²/2: c³·nx·ny·(α·nx + β·ny) / 2.
  const vol = (c ** 3 * nx * ny * (a * nx + b * ny)) / 2;
  aproape(m.volumPiesa, vol, 1e-5, 'volumul planului');
  // Lemnul scos: vârful (colțul de sus-dreapta) la fața plăcii, deci T·n·c² − volumul.
  const varf = a * (nx - 0.5) * c + b * (ny - 0.5) * c;
  aproape(m.lemnScos, varf * nx * ny * c * c - vol, 1e-5, 'lemnul scos');
});

test('o singură celulă ridicată la h, golul în jur: aria ei e c·√(c² + h²), lemnul scos h pe celelalte opt', () => {
  for (const [c, h] of [[1, 1], [2, 3], [0.25, 0.7]] as const) {
    const v = Float32Array.from([NaN, NaN, NaN, NaN, h, NaN, NaN, NaN, NaN]);
    const m = masuraRelief(v, 3, 3, c, null);
    // În fiecare din cele patru pătrate, diagonala prin celulă dă două triunghiuri drepte în colțurile goale, de arie
    // (c / 2)·√(c² + h²) fiecare; celula ia un sfert din cele două, din fiecare pătrat.
    aproape(m.ariaSuprafetei, c * Math.sqrt(c * c + h * h), 1e-5 * c * c, `suprafața, c = ${c}, h = ${h}`);
    assert.equal(m.ariaProiectata, c * c);
    aproape(m.volumPiesa, h * c * c, 1e-6, 'volumul');
    aproape(m.lemnScos, 8 * h * c * c, 1e-6, 'lemnul scos');
  }
});

test('suprafața n-are direcție preferată: aceeași pe grila oglindită și pe cea transpusă (ambele diagonale, în medie)', () => {
  // O grilă din sămânță, cu goluri: diferențele mari dintre vecini fac cele două diagonale să dea arii diferite.
  const nx = 9, ny = 7, c = 0.7;
  let x = 12345;
  const urm = (): number => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; };
  const v = new Float32Array(nx * ny);
  for (let k = 0; k < v.length; k++) v[k] = urm() < 0.15 ? NaN : 8 * urm();
  const oglinda = new Float32Array(nx * ny), transpus = new Float32Array(nx * ny);
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      oglinda[j * nx + (nx - 1 - i)] = v[j * nx + i]!;
      transpus[i * ny + j] = v[j * nx + i]!;
    }
  }
  const s = masuraRelief(v, nx, ny, c, null).ariaSuprafetei;
  aproape(masuraRelief(oglinda, nx, ny, c, null).ariaSuprafetei, s, 1e-9 * s, 'oglinda');
  aproape(masuraRelief(transpus, ny, nx, c, null).ariaSuprafetei, s, 1e-9 * s, 'transpusa');
  assert.ok(s > nx * ny * c * c, String(s));
});

test('aria plină din acoperire (compusul n-are goluri); sub planul zero nu e piesă, dar e lemn scos', () => {
  // Compusul [−2, 0, 3, 3] (c = 1), acoperit doar în ultimele trei: proiecția 3; piesa 0 + 3 + 3; vârful 3, deci lemnul scos
  // 5 + 3 + 0 + 0 (prima celulă coboară sub planul zero).
  const v = Float32Array.from([-2, 0, 3, 3]), plin = Uint8Array.from([0, 1, 1, 1]);
  const m = masuraRelief(v, 4, 1, 1, plin);
  assert.equal(m.ariaProiectata, 3);
  assert.equal(m.volumPiesa, 6);
  assert.equal(m.lemnScos, 8);
  // Fără nicio celulă plină: nimic, iar lemnul scos tot se socotește (grila întreagă e tăiată).
  const gol = masuraRelief(Float32Array.from([NaN, NaN]), 2, 1, 1, null);
  assert.deepEqual(gol, { ariaProiectata: 0, ariaSuprafetei: 0, volumPiesa: 0, lemnScos: 0, taiatLaFata: false });
  // Tot compusul sub planul zero (vârful sub 0): piesa e 0, lemnul scos față de vârf.
  const sub = masuraRelief(Float32Array.from([-1, -3]), 2, 1, 1, null);
  assert.equal(sub.volumPiesa, 0);
  assert.equal(sub.lemnScos, 2);
});

/** Calota sferei de rază R, înaltă h (raza bazei a = √(2Rh − h²)), golul în afara bazei. */
const calota = (R: number, h: number, cx: number, cy: number) => (x: number, y: number): number => {
  const r2 = (x - cx) ** 2 + (y - cy) ** 2, a2 = 2 * R * h - h * h;
  return r2 <= a2 ? Math.sqrt(R * R - r2) - (R - h) : NaN;
};
const conul = (a: number, h: number, cx: number, cy: number) => (x: number, y: number): number => {
  const r = Math.sqrt((x - cx) ** 2 + (y - cy) ** 2);
  return r <= a ? h * (1 - r / a) : NaN;
};

test('calota R 25, h 10: grila se apropie de πa², 2πRh și πh²(3R − h)/3, iar abaterea scade cu celula', () => {
  const R = 25, h = 10, a = Math.sqrt(2 * R * h - h * h), L = 44;
  const proiectie = Math.PI * a * a, suprafata = 2 * Math.PI * R * h, volum = (Math.PI * h * h * (3 * R - h)) / 3;
  const abateri: number[][] = [];
  for (const c of [0.4, 0.2, 0.1]) {
    const n = Math.round(L / c), v = grila(n, n, c, calota(R, h, L / 2, L / 2)), m = masuraRelief(v, n, n, c, null);
    // Marginea calotei taie celule: aria cel mult cât fâșia de lățime c de pe cerc (2πa·c); volumul și suprafața la fel de
    // aproape (calota coboară lin până la marginea ei, cu panta 4/3).
    aproape(m.ariaProiectata, proiectie, 2 * Math.PI * a * c, `proiecția, c = ${c}`);
    aproape(m.ariaSuprafetei, suprafata, 2 * Math.PI * a * c, `suprafața, c = ${c}`);
    aproape(m.volumPiesa, volum, 2 * Math.PI * a * c * 0.5, `volumul, c = ${c}`);
    // Fața plăcii e la vârful grilei (centrul calotei poate cădea între celule): lemnul scos e vârful pe toată grila, fără piesă.
    const varf = v.reduce((m, x) => (x > m ? x : m), -Infinity);
    aproape(m.lemnScos, varf * L * L - m.volumPiesa, 1e-6 * h * L * L, `lemnul scos, c = ${c}`);
    abateri.push([Math.abs(m.ariaSuprafetei - suprafata), Math.abs(m.volumPiesa - volum)]);
  }
  // La c = 0,1, suprafața la sub 0,2 % de cea analitică (scade liniar cu celula: 0,57 %, 0,28 %, 0,15 %), volumul la sub 0,01 %.
  assert.ok(abateri[2]![0]! < 0.002 * suprafata && abateri[2]![1]! < 0.0001 * volum, JSON.stringify(abateri));
  assert.ok(abateri[2]![0]! < abateri[0]![0]! && abateri[2]![1]! < abateri[0]![1]!, JSON.stringify(abateri));
});

test('calota tăiată de fața plăcii: planul zero la 6 mm, piesa e calota fără vârful ei de 4 mm', () => {
  const R = 25, h = 10, p = 6, L = 44, c = 0.1, n = Math.round(L / c);
  const capac = (k: number): number => (Math.PI * k * k * (3 * R - k)) / 3;
  const m = masuraRelief(grila(n, n, c, calota(R, h, L / 2, L / 2)), n, n, c, null, p);
  assert.equal(m.taiatLaFata, true);
  const piesa = capac(h) - capac(h - p);
  aproape(m.volumPiesa, piesa, 0.0005 * piesa, 'piesa tăiată la față');
  aproape(m.lemnScos, p * L * L - m.volumPiesa, 1e-6 * p * L * L, 'lemnul scos');
});

test('conul a 20, h 15: aria laterală πa·√(a² + h²) și volumul πa²h/3', () => {
  const a = 20, h = 15, L = 44, c = 0.1, n = Math.round(L / c);
  const m = masuraRelief(grila(n, n, c, conul(a, h, L / 2, L / 2)), n, n, c, null);
  const laterala = Math.PI * a * Math.sqrt(a * a + h * h), volum = (Math.PI * a * a * h) / 3;
  aproape(m.ariaProiectata, Math.PI * a * a, 2 * Math.PI * a * c, 'proiecția');
  aproape(m.ariaSuprafetei, laterala, 0.001 * laterala, 'aria laterală');
  aproape(m.volumPiesa, volum, 0.0001 * volum, 'volumul');
});

test('densitatea din materialul foii: cuvintele numelui printre ale etichetei, fără majuscule și diacritice; altfel nimic', () => {
  assert.deepEqual(densitateDinMaterial('MDF alb 18'), { id: 'mdf', kgM3: 750 });
  assert.equal(densitateDinMaterial('PAL melaminat 18')?.id, 'pal');
  assert.equal(densitateDinMaterial('Stejar masiv')?.id, 'stejar');
  assert.equal(densitateDinMaterial('placaj de FAG')?.id, 'fag');
  assert.equal(densitateDinMaterial('Plexiglas transparent 3')?.id, 'plexi');
  assert.equal(densitateDinMaterial('oak board')?.id, 'stejar');
  assert.equal(densitateDinMaterial('Tei')?.kgM3, 530);
  // Două potriviri de câte un cuvânt: prima din listă (MDF-ul e miezul unui MDF furniruit).
  assert.equal(densitateDinMaterial('MDF furniruit stejar')?.id, 'mdf');
  assert.equal(densitateDinMaterial('Wenge 20'), null);
  assert.equal(densitateDinMaterial(null), null);
  assert.equal(densitateDinMaterial('  '), null);
  // Lista: cele nouă din ADR 0325 §7, fiecare cu o densitate de lemn (sau plexi) obișnuită, în kg/m³.
  assert.deepEqual(DENSITATI.map((d) => d.id), ['mdf', 'pal', 'pin', 'molid', 'tei', 'fag', 'stejar', 'nuc', 'plexi']);
  for (const d of DENSITATI) assert.ok(densitateBuna(d.kgM3), d.id);
});

test('greutatea: mm³ × kg/m³ ÷ 10⁶ dă gramele; densitatea scrisă e un număr strict pozitiv, cel mult 25 000', () => {
  assert.equal(greutateGrame(1000, 750), 0.75);
  assert.equal(greutateGrame(1e6, 1000), 1000);
  assert.equal(greutateGrame(0, 750), 0);
  for (const x of [1, 450, 1190, 25000]) assert.equal(densitateBuna(x), true, String(x));
  for (const x of [0, -5, 25001, NaN, Infinity]) assert.equal(densitateBuna(x), false, String(x));
});

test('în worker: compusul (pe celulele acoperite) și fiecare strat vizibil, singur, sunt funcția pură pe straturile decodate', async () => {
  // O calotă adunată peste un platou cu un gol într-un colț, plus un strat ascuns care n-ar trebui să conteze.
  const nx = 80, ny = 60, c = 0.5;
  const platou = grila(nx, ny, c, (x, y) => (x < 4 && y < 4 ? NaN : 2));
  const cupola = grila(nx, ny, c, calota(12, 6, 20, 15));
  const strat = async (v: Float32Array) => {
    const st = await stratDinGrila(v, nx, ny), octeti = Object.fromEntries(st.octeti), h = hartaDinText(st.text);
    const d = h ? daleDinHarta(h, (a) => octeti[a]) : null;
    assert.ok(d?.ok);
    return { harta: st.text, octeti, valori: grilaDinDale(nx, ny, d.dale) };
  };
  const a = await strat(platou), b = await strat(cupola), ascuns = await strat(grila(nx, ny, c, () => 50));
  const cerere = (planZero?: number) => reliefInBazin({
    tip: 'masura', nx, ny, celula: c, ...(planZero === undefined ? {} : { planZero }),
    straturi: [
      { mod: 'aduna', vizibil: true, harta: a.harta, octeti: { ...a.octeti } },
      { mod: 'aduna', vizibil: false, harta: ascuns.harta, octeti: { ...ascuns.octeti } },
      { mod: 'aduna', vizibil: true, harta: b.harta, octeti: { ...b.octeti } },
    ],
  });
  const n = nx * ny, compus = compune(n, [{ mod: 'aduna', vizibil: true, valori: a.valori }, { mod: 'aduna', vizibil: true, valori: b.valori }]);
  const acoperire = Uint8Array.from(compus, (_, k) => (Number.isNaN(a.valori[k]!) && Number.isNaN(b.valori[k]!) ? 0 : 1));
  for (const pz of [undefined, 5, 20]) {
    const r = await cerere(pz);
    assert.ok(r.ok && r.tip === 'masura', JSON.stringify(r));
    assert.deepEqual(r.relief, masuraRelief(compus, nx, ny, c, acoperire, pz));
    assert.deepEqual(r.straturi, [masuraRelief(a.valori, nx, ny, c, null, pz), masuraRelief(b.valori, nx, ny, c, null, pz)]);
  }
  const r = await cerere();
  assert.ok(r.ok && r.tip === 'masura');
  // Golul platoului e în afara calotei: toată grila e acoperită, mai puțin colțul de 8 × 8 celule (centrele sub 4 mm);
  // vârful e 2 + 6 = 8, deci planul zero la 5 mm taie relieful la față, iar la 20 nu.
  assert.equal(r.relief.ariaProiectata, (n - 64) * c * c);
  assert.equal(r.relief.taiatLaFata, false);
  const r5 = await cerere(5), r20 = await cerere(20);
  assert.ok(r5.ok && r5.tip === 'masura' && r5.relief.taiatLaFata && r20.ok && r20.tip === 'masura' && !r20.relief.taiatLaFata);
  for (const pz of [-1, Number.NaN, Infinity]) {
    const rau = await cerere(pz);
    assert.ok(!rau.ok && rau.cod === 'operatie' && /planul zero/.test(rau.detaliu ?? ''), `${pz}: ${JSON.stringify(rau)}`);
  }
});
