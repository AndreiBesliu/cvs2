/**
 * Așezarea pe benzi („ghilotină”, ADR 0308 §1, felia 17.B↑a), pe hârtie și pe oracolul independent al ghilotinei
 * (`test/oracles/ghilotina.ts`): cele mai înalte piese întâi, fiecare în prima bandă în care încape, benzile de-a lungul laturii
 * lungi a foii, piesele rămase pe foaie ocupă o bandă întreagă. Fiecare foaie așezată pe benzi se desparte cu ghilotina în cel mult
 * două trepte, la distanța aleasă. Așezarea liberă rămâne cea de azi.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ASEZARE_IMPLICITA, comenziAsezare, optiuniValide, planAsezare, type OptiuniAsezare, type PlanAsezare } from '../../src/model/asezare.ts';
import { optiuniTinute, CHEIE_ASEZARE } from '../../src/app/asezareTinuta.ts';
import { documentNou, operatieImplicita, type Document, type Foaie, type Instanta, type Operatie, type Piesa } from '../../src/model/document.ts';
import { incarca } from '../../src/model/incarcare.ts';
import { jsonCanonic } from '../../src/model/jsonCanonic.ts';
import { anuleaza, executa, istoricNou, type Comanda } from '../../src/model/jurnal.ts';
import { preaAproape, separabila, trepte, type CutieG } from '../oracles/ghilotina.ts';

const ID = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };

function dreptunghi(id: string, l: number, h: number, freza = 0): Piesa {
  const forma = { tip: 'dreptunghi', latime: l, inaltime: h, razaColt: 0 } as const;
  const o = operatieImplicita(id, forma);
  const operatii: Operatie[] = freza > 0 ? [{ ...o, latura: 'exterior', scula: { ...o.scula, diametru: freza } }] : [];
  return { id, radacina: { tip: 'element', id, forma, matrice: ID }, operatii };
}
const inst = (id: string, piesa: string, x = 0, y = 0): Instanta => ({ id, piesa, x, y, rotire: 0 });
const foaie = (id: string, instante: Instanta[] = [], latime = 300, inaltime = 200): Foaie => ({ id, stoc: { latime, inaltime, grosime: 10 }, instante });
const proiect = (foi: Foaie[], piese: Piesa[]): Document => ({ ...documentNou({ latime: 300, inaltime: 200, grosime: 10 }), piese, foi });
const benzi = (o: Partial<OptiuniAsezare> = {}): OptiuniAsezare => ({ ...ASEZARE_IMPLICITA, colt: 'stanga-jos', asezarea: 'benzi', ...o });
const bun = (p: PlanAsezare): Extract<PlanAsezare, { ok: true }> => {
  if (!p.ok) throw new Error(`refuz: ${p.motiv}`);
  return p;
};
const loc = (p: Extract<PlanAsezare, { ok: true }>): Record<string, [number, number, string | number]> =>
  Object.fromEntries(p.locuri.map((l) => [l.id, [l.x, l.y, l.foaie]]));

/** Cutiile pieselor așezate pe o foaie (dreptunghiuri cu colțul stânga-jos în origine, fără rotire). */
function cutii(doc: Document, p: Extract<PlanAsezare, { ok: true }>, f: string | number): CutieG[] {
  const piese = new Map(doc.piese.map((x) => [x.id, x]));
  const inst0 = new Map(doc.foi.flatMap((x) => x.instante).map((i) => [i.id, i]));
  return p.locuri.filter((l) => l.foaie === f).map((l) => {
    const r = piese.get(inst0.get(l.id)!.piesa)!.radacina;
    const forma = r.tip === 'element' ? r.forma : null;
    assert.ok(forma?.tip === 'dreptunghi' && l.rotire === 0);
    return { x0: l.x, y0: l.y, x1: l.x + forma.latime, y1: l.y + forma.inaltime };
  });
}

function aplica(doc: Document, comenzi: Comanda[]): Document {
  const h = executa(istoricNou(doc), { tip: 'lot', comenzi });
  assert.ok(incarca(JSON.parse(JSON.stringify(h.doc))).ok, 'documentul de după trece de ușă');
  assert.equal(jsonCanonic({ ...anuleaza(h).doc, rev: doc.rev }), jsonCanonic(doc), 'anularea dă documentul de dinainte');
  return h.doc;
}

test('oracolul, pe hârtie: grila 2 × 2 în 2 trepte, o bandă în 1, roata („pinwheel”) de 5 nu se desparte', () => {
  const r = (x0: number, y0: number, x1: number, y1: number): CutieG => ({ x0, y0, x1, y1 });
  const grila = [r(0, 0, 10, 10), r(15, 0, 25, 10), r(0, 15, 10, 25), r(15, 15, 25, 25)];
  assert.equal(separabila(grila), true);
  assert.equal(trepte(grila), 2);
  assert.equal(trepte([r(0, 0, 10, 10), r(10, 0, 30, 5), r(35, 0, 40, 10)]), 1, 'atingerea nu oprește tăietura');
  const roata = [r(0, 0, 20, 10), r(20, 0, 30, 20), r(10, 20, 30, 30), r(0, 10, 10, 30), r(10, 10, 20, 20)];
  assert.equal(separabila(roata), false);
  assert.equal(trepte(roata), Infinity);
  assert.deepEqual(preaAproape(grila, 5, 5), null);
  assert.deepEqual(preaAproape(grila, 6, 6), [0, 1]);
});

test('pe hârtie, foaia culcată (300 × 200): benzile pe orizontală, cele mai înalte întâi, fiecare în prima bandă în care încape', () => {
  // A 100 × 60, B 80 × 40, C 120 × 60, D 50 × 30, E 150 × 40, F 60 × 25; marginea 10, distanța 5, din stânga-jos.
  // Cele mai înalte întâi: A, C (60), B, E (40), D (30), F (25). Banda 1 (y 10, 60): A la 10, C la 115; B nu încape (240 + 80 >
  // 290). Banda 2 (y 75, 40): B la 10, E la 95. D încape în banda 1, la 240 (240 + 50 = 290). F nu încape nicăieri: banda 3, la
  // y 120 (75 + 40 + 5), x 10.
  const mari: Array<[string, number, number]> = [['A', 100, 60], ['B', 80, 40], ['C', 120, 60], ['D', 50, 30], ['E', 150, 40], ['F', 60, 25]];
  const doc = proiect([foaie('f1', mari.map(([n]) => inst(`i${n}`, n)))], mari.map(([n, l, h]) => dreptunghi(n, l, h)));
  const ids = mari.map(([n]) => `i${n}`);
  const p = bun(planAsezare(doc, ids, 'f1', benzi()));
  assert.deepEqual(p.locuri.map((l) => l.id), ['iA', 'iC', 'iB', 'iE', 'iD', 'iF']);
  assert.deepEqual(loc(p), {
    iA: [10, 10, 'f1'], iC: [115, 10, 'f1'], iD: [240, 10, 'f1'], iB: [10, 75, 'f1'], iE: [95, 75, 'f1'], iF: [10, 120, 'f1'],
  });
  const c = cutii(doc, p, 'f1');
  assert.equal(trepte(c), 2);
  assert.equal(preaAproape(c, 5, 5), null);
  // Liberă, aceleași piese, în ordinea listei: rând cu rând, ca azi (A, B; apoi C, D; apoi E, F).
  const l = bun(planAsezare(doc, ids, 'f1', benzi({ asezarea: 'libera' })));
  assert.deepEqual(loc(l).iD, [135, 75, 'f1']);
  aplica(doc, comenziAsezare(doc, 'f1', p));
});

test('pe hârtie, foaia în picioare (200 × 300): benzile pe verticală, cele mai late întâi', () => {
  // P1 60 × 100, P2 60 × 120, P3 40 × 80, P4 40 × 150, P5 30 × 50; banda 1 (x 10, lată de 60): P1 la y 10, P2 la 115; P3 nu
  // încape (240 + 80 > 290). Banda 2 (x 75, 40): P3 la 10, P4 la 95. P5 încape în banda 1, la 240.
  const p0: Array<[string, number, number]> = [['P1', 60, 100], ['P2', 60, 120], ['P3', 40, 80], ['P4', 40, 150], ['P5', 30, 50]];
  const doc = proiect([foaie('f1', p0.map(([n]) => inst(`i${n}`, n)), 200, 300)], p0.map(([n, l, h]) => dreptunghi(n, l, h)));
  const p = bun(planAsezare(doc, p0.map(([n]) => `i${n}`), 'f1', benzi()));
  assert.deepEqual(loc(p), { iP1: [10, 10, 'f1'], iP2: [10, 115, 'f1'], iP5: [10, 240, 'f1'], iP3: [75, 10, 'f1'], iP4: [75, 95, 'f1'] });
  assert.equal(trepte(cutii(doc, p, 'f1')), 2);
});

test('colțul dreapta-sus: aceleași benzi, oglindite față de colț', () => {
  const doc = proiect([foaie('f1', [inst('iA', 'A'), inst('iB', 'B')])], [dreptunghi('A', 100, 60), dreptunghi('B', 80, 40)]);
  const p = bun(planAsezare(doc, ['iA', 'iB'], 'f1', benzi({ colt: 'dreapta-sus' })));
  // A: x = 300 − 10 − 100, y = 200 − 10 − 60; B, în aceeași bandă, la 10 + 100 + 5 de margine, sus: y = 200 − 10 − 40.
  assert.deepEqual(loc(p), { iA: [190, 130, 'f1'], iB: [105, 150, 'f1'] });
});

test('piesele rămase pe foaie ocupă o bandă întreagă (cu freza lor); benzile noi vin după ea, apoi pe o foaie nouă', () => {
  // R (50 × 50, freza 6) rămâne la (200, 100): banda ei merge de la marginea de jos până la 150 + max(5, 6) = 156.
  const doc = proiect(
    [foaie('f1', [inst('iR', 'R', 200, 100), inst('i1', 'Q'), inst('i2', 'Q'), inst('i3', 'Q')])],
    [dreptunghi('R', 50, 50, 6), dreptunghi('Q', 100, 30)],
  );
  const p = bun(planAsezare(doc, ['i1', 'i2', 'i3'], 'f1', benzi()));
  // Două pe banda de la 156 (156 + 30 = 186 ≤ 190); a treia nu mai încape (220 + 100 > 290; banda următoare, 191 + 30 > 190).
  assert.deepEqual(loc(p), { i1: [10, 156, 'f1'], i2: [115, 156, 'f1'], i3: [10, 10, 0] });
  assert.equal(p.foiNoi, 1);
});

test('pe hârtie, o foaie goală următoare cu altă orientare: cele mai groase întâi după orientarea ei (recenzia 47557740877)', () => {
  // f1 (300 × 200, culcată) e plină: R (280 × 180) rămâne la (10, 10), deci banda ei merge până la 195 și nimic nu mai încape.
  // f2 (200 × 300, în picioare, goală): benzile pe verticală, deci grosimea e lățimea. P1 40 × 60, P2 80 × 50, Q1…Q4 40 × 50,
  // Q5 40 × 70. După f1 (cele mai înalte întâi: Q5, P1, P2, Q1…Q4), Q5 ar deschide banda 1 groasă de 40, P2 ar intra în ea pe
  // lungime (u 10…90), iar banda 2 ar începe la 55, peste P2. Pe f2, cele mai late întâi, iar la egalitate ordinea listei (P1,
  // Q1…Q5): P2 deschide banda 1 (x 10, lată de 80): P2 la y 10, P1 la 65, Q1 la 130, Q2 la 185, Q3 la 240 (240 + 50 = 290);
  // Q4 nu mai încape (295 + 50 > 290): banda 2, la x 10 + 80 + 5 = 95: Q4 la 10, Q5 la 65.
  const p0: Array<[string, number, number]> = [
    ['P1', 40, 60], ['P2', 80, 50], ...[1, 2, 3, 4].map((k): [string, number, number] => [`Q${k}`, 40, 50]), ['Q5', 40, 70],
  ];
  const doc = proiect(
    [foaie('f1', [inst('iR', 'R', 10, 10), ...p0.map(([n]) => inst(`i${n}`, n))]), foaie('f2', [], 200, 300)],
    [dreptunghi('R', 280, 180), ...p0.map(([n, l, h]) => dreptunghi(n, l, h))],
  );
  const p = bun(planAsezare(doc, p0.map(([n]) => `i${n}`), 'f1', benzi()));
  assert.deepEqual(loc(p), {
    iP2: [10, 10, 'f2'], iP1: [10, 65, 'f2'], iQ1: [10, 130, 'f2'], iQ2: [10, 185, 'f2'], iQ3: [10, 240, 'f2'],
    iQ4: [95, 10, 'f2'], iQ5: [95, 65, 'f2'],
  });
  assert.equal(p.foiNoi, 0);
  const c = cutii(doc, p, 'f2');
  assert.equal(preaAproape(c, 5, 5), null);
  assert.ok(trepte(c) <= 2);
});

test('rotirea pe benzi: încearcă ambele orientări și o ia pe cea care pune mai multe pe prima foaie', () => {
  // Foaia în picioare (200 × 300), 8 piese 40 × 150. Fără rotire: benzile verticale, groase de 40 (x 10, 55, 100, 145), câte o
  // piesă pe bandă (165 + 150 > 290): 4 + 4. Rotite (150 × 40): o bandă groasă de 150, piesele la y 10, 55, 100, 145, 190, 235:
  // 6 + 2. Rotirea „90” o alege pe a doua (tot două foi, mai multe pe prima).
  const doc = proiect([foaie('f1', Array.from({ length: 8 }, (_, k) => inst(`i${k}`, 'P')), 200, 300)], [dreptunghi('P', 40, 150)]);
  const ids = Array.from({ length: 8 }, (_, k) => `i${k}`);
  const fara = bun(planAsezare(doc, ids, 'f1', benzi()));
  assert.deepEqual([fara.locuri.filter((l) => l.foaie === 'f1').length, fara.rotite], [4, 0]);
  const cu = bun(planAsezare(doc, ids, 'f1', benzi({ rotirea: '90' })));
  assert.deepEqual([cu.locuri.filter((l) => l.foaie === 'f1').length, cu.foiNoi, cu.rotite], [6, 1, 8]);
});

test('pe foi la întâmplare: fiecare foaie așezată pe benzi se desparte cu ghilotina în cel mult 2 trepte, la distanța aleasă, în margini', () => {
  let s = 12345;
  const r = (): number => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
  for (let caz = 0; caz < 60; caz++) {
    const W = 200 + Math.floor(r() * 400), H = 200 + Math.floor(r() * 400);
    const n = 3 + Math.floor(r() * 25);
    const piese = Array.from({ length: n }, (_, k) => dreptunghi(`p${k}`, 10 + Math.floor(r() * 150), 10 + Math.floor(r() * 150)));
    const doc = proiect([foaie('f1', piese.map((x) => inst(`i${x.id}`, x.id)), W, H)], piese);
    const colt = (['stanga-sus', 'dreapta-sus', 'stanga-jos', 'dreapta-jos'] as const)[caz % 4]!;
    const o = benzi({ colt, margineX: Math.floor(r() * 15), margineY: Math.floor(r() * 15), distantaX: 3 + Math.floor(r() * 8), distantaY: 3 + Math.floor(r() * 8) });
    const p = bun(planAsezare(doc, piese.map((x) => `i${x.id}`), 'f1', o));
    assert.equal(p.locuri.length + p.preaMari.length, n, `cazul ${caz}`);
    for (const f of new Set(p.locuri.map((l) => l.foaie))) {
      const c = cutii(doc, p, f);
      assert.ok(trepte(c) <= 2, `cazul ${caz}, foaia ${f}: ${trepte(c)} trepte`);
      assert.equal(preaAproape(c, o.distantaX, o.distantaY), null, `cazul ${caz}, foaia ${f}: prea aproape`);
      for (const b of c) {
        assert.ok(b.x0 >= o.margineX - 1e-6 && b.x1 <= W - o.margineX + 1e-6 && b.y0 >= o.margineY - 1e-6 && b.y1 <= H - o.margineY + 1e-6, `cazul ${caz}: în afara marginilor`);
      }
    }
  }
});

test('la întâmplare, cu foaia țintă ocupată pe alocuri și o foaie goală următoare de altă mărime și orientare: fără suprapuneri, în 2 trepte', () => {
  let s = 777;
  const r = (): number => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
  for (let caz = 0; caz < 80; caz++) {
    const W1 = 200 + Math.floor(r() * 300), H1 = 200 + Math.floor(r() * 300);
    const W2 = 150 + Math.floor(r() * 350), H2 = 150 + Math.floor(r() * 350);
    const n = 4 + Math.floor(r() * 30);
    const piese = Array.from({ length: n }, (_, k) => dreptunghi(`p${k}`, 10 + Math.floor(r() * 120), 10 + Math.floor(r() * 120)));
    // R rămâne pe foaia țintă, lipit de colțul de la care se așază, cât o parte din foaie (uneori toată).
    const rw = 40 + Math.floor(r() * (W1 - 60)), rh = 40 + Math.floor(r() * (H1 - 60));
    const colt = (['stanga-sus', 'dreapta-sus', 'stanga-jos', 'dreapta-jos'] as const)[caz % 4]!;
    const rx = colt.startsWith('stanga') ? 10 : W1 - 10 - rw, ry = colt.endsWith('jos') ? 10 : H1 - 10 - rh;
    const doc = proiect(
      [foaie('f1', [inst('iR', 'R', rx, ry), ...piese.map((x) => inst(`i${x.id}`, x.id))], W1, H1), foaie('f2', [], W2, H2)],
      [dreptunghi('R', rw, rh), ...piese],
    );
    const o = benzi({ colt, margineX: Math.floor(r() * 12), margineY: Math.floor(r() * 12), distantaX: 3 + Math.floor(r() * 8), distantaY: 3 + Math.floor(r() * 8) });
    const p = bun(planAsezare(doc, piese.map((x) => `i${x.id}`), 'f1', o));
    assert.equal(p.locuri.length + p.preaMari.length, n, `cazul ${caz}`);
    for (const f of new Set(p.locuri.map((l) => l.foaie))) {
      const [W, H] = f === 'f2' ? [W2, H2] : [W1, H1];
      const c = cutii(doc, p, f);
      assert.ok(trepte(c) <= 2, `cazul ${caz}, foaia ${f}: ${trepte(c)} trepte`);
      const cuR = f === 'f1' ? [...c, { x0: rx, y0: ry, x1: rx + rw, y1: ry + rh }] : c;
      assert.equal(preaAproape(cuR, o.distantaX, o.distantaY), null, `cazul ${caz}, foaia ${f}: prea aproape`);
      for (const b of c) {
        assert.ok(b.x0 >= o.margineX - 1e-6 && b.x1 <= W - o.margineX + 1e-6 && b.y0 >= o.margineY - 1e-6 && b.y1 <= H - o.margineY + 1e-6, `cazul ${caz}: în afara marginilor`);
      }
    }
  }
});

test('alegerea se judecă și se ține în browser: „libera” implicit, „benzi” ținută, altceva refuzat', () => {
  assert.equal(ASEZARE_IMPLICITA.asezarea, 'libera');
  assert.equal(optiuniValide(benzi()), true);
  assert.equal(optiuniValide({ ...benzi(), asezarea: 'alta' as never }), false);
  const mem = new Map<string, string>();
  const st = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => { mem.set(k, v); } };
  assert.equal(optiuniTinute(st).asezarea, 'libera');
  mem.set(CHEIE_ASEZARE, JSON.stringify({ ...ASEZARE_IMPLICITA, asezarea: 'benzi' }));
  assert.equal(optiuniTinute(st).asezarea, 'benzi');
  // O alegere ținută de dinainte de felie (fără câmp) dă așezarea liberă.
  const { asezarea: _a, ...vechi } = ASEZARE_IMPLICITA;
  mem.set(CHEIE_ASEZARE, JSON.stringify({ ...vechi, colt: 'dreapta-jos' }));
  assert.deepEqual([optiuniTinute(st).asezarea, optiuniTinute(st).colt], ['libera', 'dreapta-jos']);
});
