/**
 * Feliile pe Z ale laserului (ADR 0390 §5, precizarea din 06.12, felia 17.D↑d-1): pe grila suprafeței (cotele CAM-ului, sub fața
 * plăcii), adâncimea d = min(podeaua, max(0, −z)); felia k e regiunea {d ≥ (k − ½)·Δ}; conturul ei e izolinia pragului, cu un
 * inel „în afară” de jur împrejur, vârfurile pe laturile dintre centrele celulelor, la interpolarea liniară. Probele: valorile
 * pe hârtie (platoul, șaua, podeaua, matricea) și proprietatea §5.4 pe grile la întâmplare: fiecare centru e în felie (par-impar,
 * cu un test al probei, nu al aplicației) exact când d ≥ prag, iar fiecare vârf stă la prag pe latura lui.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { feliiPeZ, type GrilaZ } from '../../src/io/feliiZ.ts';

const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 } as const;
type P = { readonly x: number; readonly y: number };
const puncte = (c: { readonly varfuri: readonly { readonly p: P }[] }): P[] => c.varfuri.map((v) => v.p);

/** Aria cu semn (formula pantofului), a probei. */
function arie(p: readonly P[]): number {
  let s = 0;
  for (let i = 0; i < p.length; i++) {
    const a = p[i]!, b = p[(i + 1) % p.length]!;
    s += a.x * b.y - b.x * a.y;
  }
  return s / 2;
}

/** Par-impar: de câte ori taie raza spre +x laturile contururilor (proba, independentă de aplicație). */
function inauntru(contururi: readonly (readonly P[])[], q: P): boolean {
  let n = 0;
  for (const c of contururi) {
    for (let i = 0; i < c.length; i++) {
      const a = c[i]!, b = c[(i + 1) % c.length]!;
      if ((a.y > q.y) !== (b.y > q.y)) {
        const x = a.x + ((q.y - a.y) / (b.y - a.y)) * (b.x - a.x);
        if (x > q.x) n++;
      }
    }
  }
  return n % 2 === 1;
}

const grila = (nx: number, ny: number, celula: number, z: (i: number, j: number) => number, m: GrilaZ['m'] = I): GrilaZ => {
  const v = new Float64Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) v[j * nx + i] = z(i, j);
  return { nx, ny, celula, z: v, m };
};

const aproape = (a: number, b: number, tol = 1e-9): boolean => Math.abs(a - b) <= tol;

test('platoul 3 × 3 la −2 (pas 1): două felii, octogoane cu colțurile tăiate, cu vârfurile și aria pe hârtie', () => {
  const g = grila(5, 5, 1, (i, j) => (i >= 1 && i <= 3 && j >= 1 && j <= 3 ? -2 : 0));
  const f = feliiPeZ(g, 10, 1);
  assert.deepEqual(f.map((x) => [x.k, x.prag]), [[1, 0.5], [2, 1.5]]);
  // Pragul 0,5: de la centrul dinăuntru (d = 2) spre cel de afară (d = 0), la 0,75 din drum: x = 1,5 − 0,75 = 0,75.
  const c1 = f[0]!.contururi;
  assert.equal(c1.length, 1);
  const p1 = puncte(c1[0]!);
  assert.equal(p1.length, 8, 'vârfurile coliniare se unesc: un octogon');
  const asteptat1 = [[1.5, 0.75], [3.5, 0.75], [4.25, 1.5], [4.25, 3.5], [3.5, 4.25], [1.5, 4.25], [0.75, 3.5], [0.75, 1.5]];
  for (const [x, y] of asteptat1) assert.ok(p1.some((p) => aproape(p.x, x!) && aproape(p.y, y!)), `lipsește (${x}, ${y})`);
  assert.ok(aproape(arie(p1), 3.5 * 3.5 - 4 * 0.75 * 0.75 / 2), `aria ${arie(p1)}`);
  // Pragul 1,5: la 0,25 din drum: pătratul [1,25; 3,75], colțurile cu catetele 0,25.
  const p2 = puncte(f[1]!.contururi[0]!);
  assert.equal(f[1]!.contururi.length, 1);
  assert.ok(aproape(arie(p2), 2.5 * 2.5 - 4 * 0.25 * 0.25 / 2), `aria ${arie(p2)}`);
});

test('fără adâncime (z ≥ 0 peste tot): nicio felie', () => {
  assert.deepEqual(feliiPeZ(grila(4, 3, 0.5, () => 0), 10, 0.5), []);
  assert.deepEqual(feliiPeZ(grila(4, 3, 0.5, () => 1.2), 10, 0.5), []);
});

test('podeaua taie adâncimea: z = −5 sub podeaua 3, pas 1: trei felii, toate cât platoul', () => {
  const g = grila(3, 3, 2, (i, j) => (i === 1 && j === 1 ? -5 : 0));
  const f = feliiPeZ(g, 3, 1);
  assert.deepEqual(f.map((x) => x.k), [1, 2, 3]);
  assert.deepEqual(f.map((x) => x.prag), [0.5, 1.5, 2.5]);
});

test('pragul la jumătate și inclus: d = 1,4 dă o felie; un platou chiar la 1,5 intră în felia 2; un singur centru, fără arie, nu', () => {
  assert.equal(feliiPeZ(grila(3, 3, 1, (i, j) => (i === 1 && j === 1 ? -1.4 : 0)), 10, 1).length, 1);
  // Un platou 2 × 2 chiar la pragul 1,5: felia 2 e pătratul prin cele patru centre (aria 1).
  const platou = feliiPeZ(grila(4, 4, 1, (i, j) => (i >= 1 && i <= 2 && j >= 1 && j <= 2 ? -1.5 : 0)), 10, 1);
  assert.equal(platou.length, 2);
  assert.equal(platou[1]!.contururi.length, 1);
  const p = puncte(platou[1]!.contururi[0]!);
  assert.equal(p.length, 4);
  assert.ok(aproape(arie(p), 1), `aria ${arie(p)}`);
  // Un singur centru la 1,5: felia 2 ar fi un punct (fără arie), deci nu iese.
  const unul = feliiPeZ(grila(3, 3, 1, (i, j) => (i === 1 && j === 1 ? -1.5 : 0)), 10, 1);
  assert.equal(unul.length, 1);
  // Un „L” din trei centre chiar la 1,5: pătratul dintre ele are trei colțuri înăuntru, deci felia 2 e triunghiul lor (aria ½).
  const L3 = feliiPeZ(grila(4, 4, 1, (i, j) => ((i === 1 && j === 1) || (i === 2 && j === 1) || (i === 2 && j === 2) ? -1.5 : 0)), 10, 1);
  assert.equal(L3.length, 2);
  const t = puncte(L3[1]!.contururi[0]!);
  assert.equal(t.length, 3);
  assert.ok(aproape(arie(t), 0.5), `aria ${arie(t)}`);
});

test('șaua se hotărăște după media colțurilor: unite sub medie, despărțite peste ea', () => {
  // Două celule pe diagonală, la −2, celelalte două la 0: media celor patru colțuri e 1.
  const g = grila(2, 2, 1, (i, j) => (i === j ? -2 : 0));
  const f = feliiPeZ(g, 10, 1);
  assert.equal(f.length, 2);
  assert.equal(f[0]!.contururi.length, 1, 'pragul 0,5 < media 1: un singur contur, prin mijloc');
  assert.equal(f[1]!.contururi.length, 2, 'pragul 1,5 > media 1: două contururi');
});

test('o gaură (inelul): conturul de afară e trigonometric, cel dinăuntru orar, ca la CAM', () => {
  // 5 × 5 la −1, cu centrul la 0.
  const g = grila(5, 5, 1, (i, j) => (i === 2 && j === 2 ? 0 : -1));
  const f = feliiPeZ(g, 10, 1);
  assert.equal(f.length, 1);
  const arii = f[0]!.contururi.map((c) => arie(puncte(c))).sort((a, b) => a - b);
  assert.equal(arii.length, 2);
  assert.ok(arii[0]! < 0 && arii[1]! > 0, `ariile ${arii}`);
});

test('matricea: rotirea cu 90° și mutarea, pe vârfuri; oglindirea păstrează conturul de afară trigonometric', () => {
  const z = (i: number, j: number): number => (i === 1 && j === 0 ? -2 : 0);
  const baza = feliiPeZ(grila(3, 2, 1, z), 10, 2)[0]!.contururi[0]!;
  const rot = { a: 0, b: 1, c: -1, d: 0, e: 10, f: 20 };
  const r = feliiPeZ(grila(3, 2, 1, z, rot), 10, 2)[0]!.contururi[0]!;
  const pb = puncte(baza), pr = puncte(r);
  assert.equal(pr.length, pb.length);
  for (const p of pb) {
    const q = { x: -p.y + 10, y: p.x + 20 };
    assert.ok(pr.some((x) => aproape(x.x, q.x) && aproape(x.y, q.y)), `lipsește (${q.x}, ${q.y})`);
  }
  const oglinda = { a: -1, b: 0, c: 0, d: 1, e: 0, f: 0 };
  const o = feliiPeZ(grila(3, 2, 1, z, oglinda), 10, 2)[0]!.contururi[0]!;
  assert.ok(arie(puncte(o)) > 0, 'după oglindire, tot trigonometric');
  assert.ok(aproape(arie(puncte(o)), arie(pb)));
});

test('pasul trebuie să fie pozitiv și finit', () => {
  const g = grila(2, 2, 1, () => -1);
  for (const pas of [0, -1, Number.NaN, Infinity]) assert.throws(() => feliiPeZ(g, 10, pas), RangeError);
});

/** Generatorul probei (xorshift), ca grilele să fie aceleași la fiecare rulare. */
function aleator(samanta: number): () => number {
  let s = samanta >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0;
    return s / 0x1_0000_0000;
  };
}

test('proprietatea §5.4 pe 60 de grile la întâmplare: centrele în felie exact cât d ≥ prag; vârfurile la prag, pe laturi', () => {
  let verificate = 0;
  for (let caz = 0; caz < 60; caz++) {
    const r = aleator(1000 + caz);
    const nx = 2 + Math.floor(r() * 14), ny = 2 + Math.floor(r() * 14), celula = 0.25 + r() * 2;
    const pas = 0.3 + r() * 1.5, podea = 1 + r() * 6;
    // Valori cu platouri (egalități exacte cu pragul nu, ca să nu stea un centru pe contur).
    const z = new Float64Array(nx * ny);
    for (let k = 0; k < z.length; k++) z[k] = r() < 0.25 ? 0 : -(Math.round(r() * 80) / 10 + 0.0137);
    const g: GrilaZ = { nx, ny, celula, z, m: I };
    const felii = feliiPeZ(g, podea, pas);
    const d = (i: number, j: number): number =>
      i < 0 || j < 0 || i >= nx || j >= ny ? 0 : Math.min(podea, Math.max(0, -z[j * nx + i]!));
    let dmax = 0;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) dmax = Math.max(dmax, d(i, j));
    // Valorile nu cad chiar pe un prag, deci nicio felie nu e doar un punct.
    const K = dmax >= pas / 2 ? Math.floor(dmax / pas + 0.5) : 0;
    assert.equal(felii.length, K, `cazul ${caz}: K`);
    for (const f of felii) {
      assert.ok(aproape(f.prag, (f.k - 0.5) * pas), `cazul ${caz}: pragul feliei ${f.k}`);
      const cs = f.contururi.map(puncte);
      for (const c of f.contururi) assert.equal(c.inchis, true);
      for (let j = -1; j <= ny; j++) {
        for (let i = -1; i <= nx; i++) {
          const q = { x: (i + 0.5) * celula, y: (j + 0.5) * celula };
          assert.equal(inauntru(cs, q), d(i, j) >= f.prag, `cazul ${caz}, felia ${f.k}, celula (${i}, ${j})`);
          verificate++;
        }
      }
      assert.ok(cs.length > 0, `cazul ${caz}: felia ${f.k} fără contur`);
      for (const c of cs) {
        assert.ok(Math.abs(arie(c)) > 1e-12 * celula * celula, `cazul ${caz}: un contur fără arie`);
        for (const p of c) {
          // Pe o latură orizontală (y pe un rând de centre) sau verticală (x pe o coloană), între două centre vecine.
          const fx = p.x / celula - 0.5, fy = p.y / celula - 0.5;
          const peRand = aproape(fy, Math.round(fy), 1e-9), peColoana = aproape(fx, Math.round(fx), 1e-9);
          assert.ok(peRand || peColoana, `cazul ${caz}: vârful (${p.x}, ${p.y}) nu e pe o latură`);
          const [a, b, t] = peRand
            ? [d(Math.floor(fx), Math.round(fy)), d(Math.floor(fx) + 1, Math.round(fy)), fx - Math.floor(fx)]
            : [d(Math.round(fx), Math.floor(fy)), d(Math.round(fx), Math.floor(fy) + 1), fy - Math.floor(fy)];
          const val = a + (b - a) * t;
          assert.ok((a >= f.prag) !== (b >= f.prag), `cazul ${caz}: vârful pe o latură fără trecere`);
          assert.ok(aproape(val, f.prag, 1e-7), `cazul ${caz}: vârful la ${val}, pragul ${f.prag}`);
        }
        // Fără vârfuri coliniare la rând (unite).
        for (let k = 0; k < c.length; k++) {
          const a = c[(k + c.length - 1) % c.length]!, b = c[k]!, e = c[(k + 1) % c.length]!;
          const cr = (b.x - a.x) * (e.y - b.y) - (b.y - a.y) * (e.x - b.x);
          assert.ok(Math.abs(cr) > 1e-12 * celula * celula, `cazul ${caz}: vârf coliniar rămas`);
        }
      }
    }
  }
  assert.ok(verificate > 5_000, `${verificate} de centre verificate`);
});
