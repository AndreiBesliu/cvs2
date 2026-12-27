/**
 * Proba oracolului decupării 3D (felia 20.2↑a, ADR 0352), înaintea lucrării: pe hârtie, fără cod din `src/`. Un program scris
 * de mână (o buclă în jurul unui pătrat de 20 × 20, la R + δ de el, trei treceri de câte 6 mm prin placa de 18, cu două urechi
 * de 3 mm) trece; fiecare control negativ cade pe regula lui: freza peste piesă, brâul prea lat, o trecere de 12 mm, fără
 * urechi, o ureche prea subțire, o plonjare prin piesă, o rapidă prin lemn. Și amprenta: distanța, marginea reuniunii,
 * poligonul înscris, triunghiurile reliefului.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AmprentaD, amprentaReliefD, cercInscrisD, citesteD, esantioaneD, judecaDecuparea, type CazDecupareD } from '../oracles/decupare3d.ts';

const R = 3, G = 18, g = 3;
const patrat = new AmprentaD([[{ x: 50, y: 50 }, { x: 70, y: 50 }, { x: 70, y: 70 }, { x: 50, y: 70 }]]);
const f = (v: number): string => v.toFixed(3);

/**
 * Programul: bucla în jurul pătratului [50, 70]², la o = R + δ, pornind din (50, 50 − o), pe fiecare adâncime din `treceri`; cu
 * urechi, pe laturile de jos și de sus, între x = 55 și 65 (puntea ține grosimea pe W − D = 4 mm), freza urcă la vârful lor (−(G − gU)) pe trecerile mai adânci.
 */
function program(delta: number, treceri: readonly number[], urechi: number | null, extra: readonly string[] = []): string {
  const o = R + delta, out = ['(CNC Vector Studio)', 'G90 G17 G21 G94', 'G0 Z5.000', '(i/m: decupare 3D, 18 mm)', `G0 X${f(50)} Y${f(50 - o)}`];
  for (const z of treceri) {
    const sus = urechi !== null && z < -(G - urechi) ? -(G - urechi) : null;
    out.push(`G1 Z${f(z)} F300`);
    if (sus !== null) out.push(`G1 X55.000 Y${f(50 - o)} F1000`, `G1 Z${f(sus)}`, `G1 X65.000`, `G1 Z${f(z)}`);
    out.push(`G1 X70.000 Y${f(50 - o)} F1000`, `G3 X${f(70 + o)} Y50.000 I0.000 J${f(o)}`, `G1 X${f(70 + o)} Y70.000`,
      `G3 X70.000 Y${f(70 + o)} I${f(-o)} J0.000`);
    if (sus !== null) out.push(`G1 X65.000 Y${f(70 + o)}`, `G1 Z${f(sus)}`, `G1 X55.000`, `G1 Z${f(z)}`);
    out.push(`G1 X50.000 Y${f(70 + o)}`, `G3 X${f(50 - o)} Y70.000 I0.000 J${f(-o)}`, `G1 X${f(50 - o)} Y50.000`,
      `G3 X50.000 Y${f(50 - o)} I${f(o)} J0.000`);
  }
  out.push(...extra, 'G0 Z5.000', 'M5', 'M30');
  return out.join('\n');
}

const caz = (v: Partial<CazDecupareD> = {}): CazDecupareD => ({
  amprenta: patrat, decupare: /decupare 3D/, diametru: 2 * R, pas: 6, grosime: G, urechi: { grosime: g, numar: 2 }, marja: 0.3,
  fereastra: { x0: 35, y0: 35, x1: 85, y1: 85 }, pasGrila: 0.2, ...v,
});
const feluri = (t: string, c = caz()): string[] => [...new Set(judecaDecuparea(t, c).incalcari.map((i) => i.fel))].sort();

test('cititorul: secțiunea din comentariu, arcul cu I/J, cercul întreg; eșantioanele pe arcul adevărat', () => {
  const m = citesteD('G0 X0 Y0 Z5\n(i/m: decupare 3D)\nG1 Z-1 F100\nG3 X10 Y0 I5 J0\nG2 X10 Y0 I-5 J0');
  assert.deepEqual(m.map((x) => [x.tip, x.sectiune]), [['linie', 'i/m: decupare 3D'], ['arc', 'i/m: decupare 3D'], ['arc', 'i/m: decupare 3D']]);
  const sus = esantioaneD(m[1]!, 0.05);
  // Semicercul în sens trigonometric din (0, 0) în (10, 0), în jurul lui (5, 0): pe dedesubt (y ≤ 0), cu raza 5.
  assert.ok(sus.every(([x, y]) => Math.abs(Math.hypot(x - 5, y) - 5) < 1e-9 && y <= 1e-9));
  const cerc = esantioaneD(m[2]!, 0.05);
  assert.ok(Math.abs(cerc.length * 0.05 - 2 * Math.PI * 5) < 0.1, `cercul întreg: ${cerc.length} eșantioane`);
});

test('amprenta: distanța, marginea reuniunii fără latura comună, cercul înscris, triunghiurile reliefului', () => {
  assert.equal(patrat.distanta(60, 60, 5), 0);
  assert.ok(Math.abs(patrat.distanta(73, 60, 5) - 3) < 1e-12);
  assert.ok(Math.abs(patrat.distanta(73, 73, 5) - Math.hypot(3, 3)) < 1e-12);
  assert.equal(patrat.distanta(80, 60, 5), Infinity);
  // Două pătrate lipite: latura comună (x = 10) nu e margine.
  const doua = new AmprentaD([[{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }, { x: 0, y: 10 }], [{ x: 10, y: 0 }, { x: 20, y: 0 }, { x: 20, y: 10 }, { x: 10, y: 10 }]]);
  const m = doua.margine(1);
  assert.ok(!m.some((p) => Math.abs(p.x - 10) < 1e-9 && p.y > 0.5 && p.y < 9.5), 'latura comună ieșea margine');
  assert.ok(m.some((p) => Math.abs(p.x - 20) < 1e-9));
  const c = new AmprentaD([cercInscrisD(0, 0, 10, 48)]);
  assert.ok(Math.abs(c.distanta(15, 0, 6) - 5) < 1e-9);
  // Conul de rază 2 pe o grilă de 8 × 8 cu celula 1: celulele cu centrul la sub 2 de (4, 4) urcă; triunghiurile care le ating.
  const v = Array.from({ length: 64 }, (_, k) => Math.max(0, 2 - Math.hypot((k % 8) + 0.5 - 4, Math.floor(k / 8) + 0.5 - 4)));
  const a = new AmprentaD(amprentaReliefD(v, 8, 8, 1, 100, 0));
  assert.ok(a.inauntru(104, 4) && !a.inauntru(100.2, 0.2));
  // Între centrul unei celule ridicate și cel al vecinei ei de bază, modelul exact încă urcă: e amprentă.
  assert.ok(a.inauntru(105.9, 4.5));
});

test('bucla bună trece: urechile, piesa ținută, pasul, marginea', () => {
  const j = judecaDecuparea(program(0.1, [-6, -12, -18], g), caz());
  assert.deepEqual(j.incalcari, []);
  assert.ok(Math.abs(j.masuri.minDistanta - 3.1) < 0.003, `distanța ${j.masuri.minDistanta}`);
  assert.ok(j.masuri.maxMargine <= 0.1 + 0.003, `marginea ${j.masuri.maxMargine}`);
  assert.equal(j.masuri.urechi, 2);
  assert.equal(j.masuri.fragmente, 0, 'pe un drum aliniat cu grila, nicio așchie');
  assert.ok(j.masuri.tinuta);
  assert.ok(Math.abs(j.masuri.adancimeMax - 6) < 0.01);
});

test('controalele negative: fiecare cade pe regula ei', () => {
  assert.deepEqual(feluri(program(-0.5, [-6, -12, -18], g)), ['piesa', 'strapunsa']);
  assert.deepEqual(feluri(program(2, [-6, -12, -18], g)), ['stransa']);
  assert.deepEqual(feluri(program(0.1, [-12, -18], g)), ['pas']);
  assert.deepEqual(feluri(program(0.1, [-6, -12, -18], null)), ['desprinsa', 'ureche']);
  assert.deepEqual(feluri(program(0.1, [-6, -12, -18], 1.5)), ['ureche']);
  assert.deepEqual(feluri(program(0.1, [-6, -12, -18], g, ['G0 Z5', 'G0 X60 Y60', 'G1 Z-18 F300'])), ['pas', 'piesa', 'strapunsa']);
  assert.deepEqual(feluri(program(0.1, [-6, -12, -18], g, ['G0 Z5', 'G0 X80 Y40', 'G1 Z-3 F300', 'G0 X80 Y80'])), ['rapida']);
  // Fără urechi cerute, piesa care cade nu e o greșeală: masura o spune.
  const fara = judecaDecuparea(program(0.1, [-6, -12, -18], null), caz({ urechi: null }));
  assert.deepEqual(fara.incalcari, []);
  assert.equal(fara.masuri.tinuta, false);
  // O secțiune care taie fără freză spusă (nesimulată, deci piesa rămâne legată), și un program fără decupare.
  assert.deepEqual(feluri(program(0.1, [-6, -12, -18], g).replace('decupare 3D', 'altceva')), ['gol', 'sectiune', 'stransa', 'ureche']);
});

// Recenzia lui 20.2↑a: regula „strânsă” de dinainte (fiecare punct al marginii piesei la cel mult R + marja de o poziție)
// cădea la orice colț concav, unde freza de rază R nu ajunge mai aproape de R(√2 − 1) de colț. Acum: axa trecerii de jos stă
// lângă piesă (cu intrarea și ieșirea din deșeu la capetele unei bucăți) și drumul înconjură piesa.
const L = new AmprentaD([[{ x: 50, y: 50 }, { x: 70, y: 50 }, { x: 70, y: 56 }, { x: 56, y: 56 }, { x: 56, y: 70 }, { x: 50, y: 70 }]]);

/** Bucla în jurul L-ului, la o = R + δ, cu colțul concav ascuțit (în (56 + o, 56 + o)); `inainte` / `dupa`, la fiecare trecere. */
function programL(delta: number, treceri: readonly number[], inainte: readonly string[] = [], dupa: readonly string[] = []): string {
  const o = R + delta, out = ['(CNC Vector Studio)', 'G90 G17 G21 G94', 'G0 Z5.000', '(i/m: decupare 3D, 18 mm)', `G0 X${f(50)} Y${f(50 - o)}`];
  for (const z of treceri) {
    out.push(`G1 Z${f(z)} F300`, ...inainte, `G1 X70.000 Y${f(50 - o)} F1000`, `G3 X${f(70 + o)} Y50.000 I0.000 J${f(o)}`,
      `G1 X${f(70 + o)} Y56.000`, `G3 X70.000 Y${f(56 + o)} I${f(-o)} J0.000`, `G1 X${f(56 + o)} Y${f(56 + o)}`, `G1 X${f(56 + o)} Y70.000`,
      `G3 X56.000 Y${f(70 + o)} I${f(-o)} J0.000`, `G1 X50.000 Y${f(70 + o)}`, `G3 X${f(50 - o)} Y70.000 I0.000 J${f(-o)}`,
      `G1 X${f(50 - o)} Y50.000`, `G3 X50.000 Y${f(50 - o)} I${f(o)} J0.000`, ...dupa);
  }
  out.push('G0 Z5.000', 'M5', 'M30');
  return out.join('\n');
}
const cazL = (v: Partial<CazDecupareD> = {}): CazDecupareD => caz({ amprenta: L, urechi: null, ...v });

test('un L de mână, cu colțul concav ascuțit: strâns (colțul piesei e la R(√2 − 1) + δ√2 de perete, nu e o greșeală)', () => {
  const j = judecaDecuparea(programL(0.1, [-6, -12, -18]), cazL());
  assert.deepEqual(j.incalcari, []);
  assert.ok(Math.abs(j.masuri.maxMargine - 0.1) < 0.003, `marginea ${j.masuri.maxMargine}`);
  // Brâul prea lat cade și pe L.
  assert.deepEqual(feluri(programL(1, [-6, -12, -18]), cazL()), ['stransa']);
});

test('intrarea și ieșirea din deșeu, la capetele trecerii de jos, sunt bune; o abatere în mijlocul ei, nu', () => {
  const o = R + 0.1;
  // Intrarea: din (40, 50 − o − 8), pe trecerea de jos, apoi bucla; ieșirea: înapoi, după ea.
  const intrare = [`G1 X40.000 Y${f(50 - o - 8)} F1000`, `G1 X50.000 Y${f(50 - o)}`];
  const iesire = [`G1 X40.000 Y${f(50 - o - 8)}`];
  assert.deepEqual(judecaDecuparea(programL(0.1, [-6, -12, -18], intrare, iesire), cazL()).incalcari, []);
  // O abatere de 5 mm spre deșeu, la mijlocul laturii de jos: cade.
  const abatere = [`G1 X60.000 Y${f(50 - o)} F1000`, `G1 X60.000 Y${f(50 - o - 5)}`, `G1 X60.000 Y${f(50 - o)}`];
  assert.deepEqual(feluri(programL(0.1, [-6, -12, -18], abatere), cazL()), ['stransa']);
});

test('o trecere de jos care nu înconjură piesa (dus-întors pe latura de jos) cade, deși stă lângă ea', () => {
  const o = R + 0.1, out = ['(CNC Vector Studio)', 'G90 G17 G21 G94', 'G0 Z5.000', '(i/m: decupare 3D, 18 mm)', `G0 X50.000 Y${f(50 - o)}`];
  for (const z of [-6, -12, -18]) out.push(`G1 Z${f(z)} F300`, `G1 X70.000 Y${f(50 - o)} F1000`, `G1 X50.000 Y${f(50 - o)}`);
  out.push('G0 Z5.000', 'M5', 'M30');
  const j = judecaDecuparea(out.join('\n'), cazL());
  assert.deepEqual([...new Set(j.incalcari.map((i) => i.fel))], ['stransa']);
  assert.ok(j.incalcari.some((i) => /nu înconjură/.test(i.mesaj)), JSON.stringify(j.incalcari));
});

// Recenzia lui 20.2↑a-2: acoperirea pierdută. O latură a pătratului netăiată pe trecerea de jos (freza urcă deasupra ei) trecea
// fără nicio încălcare: axa rămânea lângă piesă și drumul o înconjura.
test('acoperirea: o latură netăiată pe trecerea de jos cade („strânsă”), oricât ar sta restul drumului lângă piesă', () => {
  const o = R + 0.1;
  const t = program(0.1, [-6, -12, -18], null).split('\n');
  // Pe trecerea de jos (ultima), latura stângă (de la (50 − o, 70) la (50 − o, 50)) la −10, deasupra fundului.
  const k = t.lastIndexOf(`G1 X${f(50 - o)} Y50.000`);
  t.splice(k, 1, 'G1 Z-10.000', `G1 X${f(50 - o)} Y50.000`, 'G1 Z-18.000');
  const j = judecaDecuparea(t.join('\n'), caz({ urechi: null }));
  assert.ok(j.incalcari.some((i) => i.fel === 'stransa' && /nu e acoperită/.test(i.mesaj)), JSON.stringify(j.incalcari));
  assert.ok(j.masuri.maxAcoperire > 4, `${j.masuri.maxAcoperire}`);
  // Bucla întreagă e acoperită: colțurile pătratului (convexe) stau la o de axă.
  assert.ok(judecaDecuparea(program(0.1, [-6, -12, -18], null), caz({ urechi: null })).masuri.maxAcoperire <= 0.1 + 0.003 - (Math.SQRT2 - 1) * R);
});

// Recenzia lui 20.2↑a-2: o ureche care leagă piesa de o insulă (lemn desprins de marginea plăcii) nu e o ureche.
test('placa e lemnul legat de marginea ferestrei: urechile care țin piesa doar de o insulă nu se numără', () => {
  // Un inel tăiat prin placă în jurul decupării, la 12 mm de pătrat: lemnul dintre ele e o insulă.
  const inel: string[] = ['(i/m: inel)', 'G0 Z5.000', 'G0 X38.000 Y38.000'];
  for (const z of [-6, -12, -18]) inel.push(`G1 Z${f(z)} F300`, 'G1 X82.000 Y38.000 F1000', 'G1 X82.000 Y82.000', 'G1 X38.000 Y82.000', 'G1 X38.000 Y38.000');
  const c = caz({ alte: [{ re: /inel/, freza: { fel: 'plata', R } }] });
  const j = judecaDecuparea(program(0.1, [-6, -12, -18], g, inel), c);
  assert.equal(j.masuri.urechi, 0, 'urechile țin doar insula');
  assert.ok(j.incalcari.some((i) => i.fel === 'ureche'));
  assert.ok(j.incalcari.some((i) => i.fel === 'desprinsa'));
  // Fără inel, aceleași urechi țin piesa de placă.
  assert.equal(judecaDecuparea(program(0.1, [-6, -12, -18], g), caz()).masuri.urechi, 2);
});

test('aria urechilor la grosimea plină: măsurată pe fiecare, cerută cu `ariaMin`', () => {
  const j = judecaDecuparea(program(0.1, [-6, -12, -18], g), caz());
  assert.equal(j.masuri.ariiUrechi.length, 2);
  // Puntea ține grosimea pe W − D = 4 mm de-a lungul drumului, cât banda frezei (2R = 6) de-a curmezișul: cel puțin ~24 mm².
  for (const a of j.masuri.ariiUrechi) assert.ok(a > 20 && a < 40, `${a}`);
  assert.deepEqual(judecaDecuparea(program(0.1, [-6, -12, -18], g), caz({ urechi: { grosime: g, numar: 2, ariaMin: 50 } })).incalcari.map((i) => i.fel), ['ureche']);
});
