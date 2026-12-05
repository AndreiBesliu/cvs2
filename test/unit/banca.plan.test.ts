/**
 * Gruparea găurilor pe banca de burghie (ADR 0309 §4, felia 17.C↑c), pe hârtie și pe oracolul independent
 * (`test/oracles/banca.ts`): fiecare gaură o dată, de un burghiu cu diametrul ei, în centrul ei; niciun burghiu coborât peste
 * un loc fără gaura lui; scula din ax deasupra feței; alegerea lacomă (cele mai multe găuri întâi, apoi cea mai mică pe Y și
 * pe X); găurile fără burghiu potrivit (sau prea adânci pentru bancă) rămân frezei.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planBanca, type GauraBanca } from '../../src/cam/bancaPlan.ts';
import type { BurghiuBanca } from '../../src/model/bancaBurghie.ts';
import { judecaBanca } from '../oracles/banca.ts';

const B = (numar: number, dx: number, extra: Partial<BurghiuBanca> = {}): BurghiuBanca => ({
  numar, dx, dy: 0, dz: -30, diametru: 5, unghi: 118, coboara: `M62 P${numar}`, ridica: `M63 P${numar}`, ...extra,
});
const BANCA5 = [0, 1, 2, 3, 4].map((k) => B(k + 1, 32 * k));
const G = (id: string, x: number, y: number, extra: Partial<GauraBanca> = {}): GauraBanca => ({
  id, x, y, diametru: 5, adancime: 12, pas: 6, retragere: 1, ...extra,
});
const judeca = (g: readonly GauraBanca[], b: readonly BurghiuBanca[]): ReturnType<typeof planBanca> => {
  const p = planBanca(g, b);
  assert.equal(judecaBanca(g, b, p.coborari, p.ramase), null);
  return p;
};

test('șirul de 5 găuri Ø5 la 32, cu o bancă de 5 la 32: o singură coborâre, cu axul deasupra primei găuri', () => {
  const g = [50, 82, 114, 146, 178].map((x, k) => G(`g${k}`, x, 100));
  const p = judeca(g, BANCA5);
  assert.equal(p.coborari.length, 1);
  assert.deepEqual(p.coborari[0], {
    x: 50, y: 100, adancime: 12, dz: -30, pas: 6, retragere: 1,
    perechi: [{ burghiu: 1, gaura: 'g0' }, { burghiu: 2, gaura: 'g1' }, { burghiu: 3, gaura: 'g2' }, { burghiu: 4, gaura: 'g3' }, { burghiu: 5, gaura: 'g4' }],
  });
  assert.deepEqual(p.ramase, []);
});

test('două șiruri la adâncimi diferite: două coborâri; un burghiu fără gaură nu coboară', () => {
  const g = [...[50, 82, 114].map((x, k) => G(`a${k}`, x, 100)), ...[50, 82].map((x, k) => G(`b${k}`, x, 150, { adancime: 8 }))];
  const p = judeca(g, BANCA5);
  assert.equal(p.coborari.length, 2);
  // Cea cu cele mai multe găuri întâi.
  assert.deepEqual(p.coborari.map((c) => c.perechi.map((x) => x.burghiu)), [[1, 2, 3], [1, 2]]);
  assert.deepEqual(p.coborari.map((c) => c.adancime), [12, 8]);
});

test('găurile rămase frezei: niciun burghiu de diametrul lor, sau prea adânci (scula din ax ar intra în material)', () => {
  const g = [G('mare', 50, 100, { diametru: 8 }), G('adanca', 82, 100, { adancime: 31 }), G('buna', 114, 100)];
  const p = judeca(g, BANCA5);
  assert.deepEqual(p.ramase, ['mare', 'adanca']);
  assert.equal(p.coborari.length, 1);
  // Diametrul, cu toleranța găurii (± 0,02): Ø5,02 merge la bancă, Ø5,5 rămâne frezei.
  const d = judeca([G('in-toleranta', 50, 100, { diametru: 5.02 }), G('alaturi', 82, 100, { diametru: 5.5 })], BANCA5);
  assert.deepEqual(d.ramase, ['alaturi']);
  assert.deepEqual(d.coborari.map((c) => c.perechi.map((x) => x.gaura)), [['in-toleranta']]);
  // Cât dz: la 30 mm, capul ajunge exact la față.
  assert.equal(judeca([G('la-limita', 50, 100, { adancime: 30 })], BANCA5).ramase.length, 0);
});

test('alegerea lacomă e deterministă: la egalitate, cea mai mică pe Y, apoi pe X; găuri cu alt pas sau altă retragere nu stau împreună', () => {
  const g = [G('s', 300, 200), G('j', 300, 50), G('st', 10, 50)];
  const p = judeca(g, [B(1, 0)]);
  assert.deepEqual(p.coborari.map((c) => c.perechi[0]!.gaura), ['st', 'j', 's']);
  // Y întâi, apoi X: jos-dreapta înaintea lui sus-stânga (pe X ar fi invers).
  assert.deepEqual(judeca([G('sus-stanga', 10, 200), G('jos-dreapta', 300, 50)], [B(1, 0)]).coborari.map((c) => c.perechi[0]!.gaura), ['jos-dreapta', 'sus-stanga']);
  const q = judeca([G('a', 50, 100), G('b', 82, 100, { pas: 3 }), G('c', 114, 100, { retragere: 2 })], BANCA5);
  assert.equal(q.coborari.length, 3);
});

test('decalajele pe X și pe Y și burghiele cu alt dz: perechile cad în centrele găurilor; un dz diferit nu coboară împreună', () => {
  const banca = [B(1, 0), B(2, 0, { dy: 32 }), B(3, 32, { dz: -25 })];
  const g = [G('a', 100, 100), G('b', 100, 132), G('c', 132, 100)];
  const p = judeca(g, banca);
  assert.deepEqual(p.coborari.map((c) => c.perechi.map((x) => `${x.burghiu}:${x.gaura}`)), [['1:a', '2:b'], ['1:c']]);
});

test('la întâmplare: 300 de așezări (găuri pe grila de 32 cu goluri și cu diametre amestecate, bănci de 1–8 burghie): oracolul nu găsește nimic', () => {
  let s = 12345;
  const r = (): number => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
  for (let k = 0; k < 300; k++) {
    const n = 1 + Math.floor(r() * 8);
    const banca = Array.from({ length: n }, (_, i) => B(i + 1, 32 * (i % 4), { dy: 32 * Math.floor(i / 4), diametru: r() < 0.7 ? 5 : 8, dz: r() < 0.8 ? -30 : -20 }));
    const g: GauraBanca[] = [];
    for (let i = 0; i < 10; i++) for (let j = 0; j < 4; j++) {
      if (r() < 0.5) g.push(G(`g${i}-${j}`, 40 + 32 * i, 40 + 32 * j, { diametru: r() < 0.7 ? 5 : 8, adancime: r() < 0.8 ? 12 : 25 }));
    }
    const p = planBanca(g, banca);
    assert.equal(judecaBanca(g, banca, p.coborari, p.ramase), null, `așezarea ${k}`);
    assert.ok(p.coborari.length <= g.length - p.ramase.length);
  }
});
