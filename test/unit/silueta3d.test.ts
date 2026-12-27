/**
 * Conturul decupării 3D din silueta grilei (felia 20.2↑a, ADR 0352 §2), pe hârtie: dreptunghiul celulelor iese exact (patru
 * vârfuri), discul iese cu coarde spre afară, colțurile lipite fac o singură bucată, două bucăți se refuză, golul rămâne,
 * matricea (rotită, mutată, oglindită) duce conturul în lume trigonometric. Și proprietatea, pe 300 de măști la întâmplare: conturul
 * e un inel simplu și cuprinde fiecare colț al fiecărei celule pline; verificată cu un cititor de poligoane scris aici, nu cu
 * cel al modulului.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { alegeConturul, conturSilueta, cuprindeTreptele, simplificaSpreAfara, type GrilaSilueta } from '../../src/cam/silueta3d.ts';
import type { Contur } from '../../src/geom/conturBaza.ts';
import { curataIntrare } from '../../src/geom/offset.ts';

const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };

function grila(nx: number, ny: number, celula: number, plin: (i: number, j: number) => boolean, m = I): GrilaSilueta {
  const p = new Uint8Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (plin(i, j)) p[j * nx + i] = 1;
  return { nx, ny, celula, m, plin: p };
}

const puncte = (c: Contur): Array<readonly [number, number]> => c.varfuri.map((v) => [v.p.x, v.p.y] as const);

/** Par-impar, cu marginea inclusă la `e`: scris aici, independent de modul. */
function inPoligon(P: ReadonlyArray<readonly [number, number]>, x: number, y: number, e = 1e-9): boolean {
  let in_ = false;
  for (let k = 0, l = P.length - 1; k < P.length; l = k++) {
    const [ax, ay] = P[k]!, [bx, by] = P[l]!;
    const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy;
    const t = L2 === 0 ? 0 : Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / L2));
    if (Math.hypot(x - ax - t * dx, y - ay - t * dy) <= e) return true;
    if ((ay > y) !== (by > y) && x < ax + ((y - ay) / (by - ay)) * (bx - ax)) in_ = !in_;
  }
  return in_;
}

const arie = (P: ReadonlyArray<readonly [number, number]>): number =>
  P.reduce((s, [x, y], k) => { const [u, v] = P[(k + 1) % P.length]!; return s + x * v - u * y; }, 0) / 2;

/** Laturile neînvecinate nu se taie (proba de mână, O(n²)). */
function simplu(P: ReadonlyArray<readonly [number, number]>): boolean {
  const n = P.length, o = (a: readonly [number, number], b: readonly [number, number], c: readonly [number, number]): number =>
    (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  for (let i = 0; i < n; i++) {
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      const a = P[i]!, b = P[(i + 1) % n]!, c = P[j]!, d = P[(j + 1) % n]!;
      const d1 = o(c, d, a), d2 = o(c, d, b), d3 = o(a, b, c), d4 = o(a, b, d);
      if (((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))) return false;
    }
  }
  return true;
}

/** Fiecare colț al fiecărei celule pline (cele de după legarea colțurilor) e în contur. */
function cuprinde(g: GrilaSilueta, c: Contur): boolean {
  const P = puncte(c), { a, b, c: mc, d, e, f } = g.m;
  for (let j = 0; j < g.ny; j++) {
    for (let i = 0; i < g.nx; i++) {
      if (!g.plin[j * g.nx + i]) continue;
      for (const [u, v] of [[i, j], [i + 1, j], [i, j + 1], [i + 1, j + 1], [i + 0.5, j + 0.5]] as const) {
        const x = u * g.celula, y = v * g.celula;
        if (!inPoligon(P, a * x + mc * y + e, b * x + d * y + f, 1e-7)) return false;
      }
    }
  }
  return true;
}

test('dreptunghiul celulelor iese exact, cu patru vârfuri, trigonometric', () => {
  const g = grila(10, 8, 0.5, (i, j) => i >= 2 && i <= 7 && j >= 3 && j <= 5);
  const r = conturSilueta(g);
  if (!r.ok) assert.fail(r.motiv);
  assert.equal(r.varfuri, 4);
  const P = puncte(r.contur);
  assert.ok(arie(P) > 0);
  assert.deepEqual([...P].sort(), [[1, 1.5], [1, 3], [4, 1.5], [4, 3]].sort());
});

test('discul: coardele stau afară și lângă trepte, cu mult mai puține vârfuri', () => {
  const c = 0.25, g = grila(100, 100, c, (i, j) => Math.hypot(i + 0.5 - 50, j + 0.5 - 50) <= 40);
  const r = conturSilueta(g);
  if (!r.ok) assert.fail(r.motiv);
  assert.ok(cuprinde(g, r.contur));
  assert.ok(simplu(puncte(r.contur)));
  assert.ok(r.varfuri * 3 < r.trepte, `${r.varfuri} vârfuri din ${r.trepte}`);
  // Fiecare punct al conturului (vârfurile și laturile, la 0,01 mm) stă între raza discului (centrele celulelor) și raza plus o
  // diagonală de celulă (trepte) plus 1,5 celule (coarda).
  const P = puncte(r.contur);
  for (const [k, [x, y]] of P.entries()) {
    const [u, v] = P[(k + 1) % P.length]!, n = Math.max(1, Math.ceil(Math.hypot(u - x, v - y) / 0.01));
    for (let q = 0; q <= n; q++) {
      const d = Math.hypot(x + ((u - x) * q) / n - 12.5, y + ((v - y) * q) / n - 12.5);
      assert.ok(d >= 10 - 1e-9 && d <= 10 + Math.SQRT2 * c + 1.5 * c + 1e-9, `punctul la ${d}`);
    }
  }
});

/**
 * Cât iese conturul în afara celulelor pline `orig` (cele de dinainte de legarea colțurilor), în celule: cea mai mare distanță
 * de la un punct al conturului (vârfurile și laturile, la 1/8 de celulă) la cea mai apropiată celulă plină.
 */
function afara(orig: Uint8Array, g: GrilaSilueta, c: Contur): number {
  const { a, b, c: mc, d, e, f } = g.m, det = a * d - b * mc, P = puncte(c);
  // Din lume în grilă (inversa matricei), în celule.
  const inGrila = (x: number, y: number): [number, number] => {
    const u = x - e, v = y - f;
    return [(d * u - mc * v) / det / g.celula, (-b * u + a * v) / det / g.celula];
  };
  let max = 0;
  for (const [k, [x0, y0]] of P.entries()) {
    const [x1, y1] = P[(k + 1) % P.length]!, [ax, ay] = inGrila(x0, y0), [bx, by] = inGrila(x1, y1);
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) * 8));
    for (let q = 0; q <= n; q++) {
      const x = ax + ((bx - ax) * q) / n, y = ay + ((by - ay) * q) / n;
      let dmin = Infinity;
      for (let j = Math.max(0, Math.floor(y) - 4); j <= Math.min(g.ny - 1, Math.floor(y) + 4); j++) {
        for (let i = Math.max(0, Math.floor(x) - 4); i <= Math.min(g.nx - 1, Math.floor(x) + 4); i++) {
          if (!orig[j * g.nx + i]) continue;
          dmin = Math.min(dmin, Math.hypot(Math.max(i - x, 0, x - i - 1), Math.max(j - y, 0, y - j - 1)));
        }
      }
      max = Math.max(max, dmin);
    }
  }
  return max;
}

test('colțurile lipite fac o bucată; două bucăți se refuză; golul rămâne; nimic plin se refuză', () => {
  const lipite = grila(4, 4, 1, (i, j) => (i === 1 && j === 1) || (i === 2 && j === 2));
  const r = conturSilueta(lipite);
  if (!r.ok) assert.fail(r.motiv);
  assert.ok(cuprinde(lipite, r.contur));
  assert.ok(simplu(puncte(r.contur)));
  // Legate cu o celulă (un „L” din trei celule, 6 trepte), nu un inel strâns într-un vârf comun (8, cu vârful de două ori).
  assert.equal(r.trepte, 6);
  const vazute = new Set(puncte(r.contur).map(([x, y]) => `${x},${y}`));
  assert.equal(vazute.size, r.varfuri, 'niciun vârf de două ori');
  // Și pe antidiagonală (stânga-sus cu dreapta-jos), legate la fel.
  const anti = grila(4, 4, 1, (i, j) => (i === 1 && j === 2) || (i === 2 && j === 1));
  const ra = conturSilueta(anti);
  if (!ra.ok) assert.fail(ra.motiv);
  assert.equal(ra.trepte, 6);
  assert.equal(new Set(puncte(ra.contur).map(([x, y]) => `${x},${y}`)).size, ra.varfuri, 'niciun vârf de două ori (antidiagonala)');
  assert.ok(cuprinde(anti, ra.contur) && simplu(puncte(ra.contur)));
  assert.deepEqual(conturSilueta(grila(10, 4, 1, (i) => i === 1 || i === 6)), { ok: false, motiv: 'bucati', bucati: 2 });
  const inel = grila(10, 10, 1, (i, j) => { const d = Math.hypot(i + 0.5 - 5, j + 0.5 - 5); return d <= 4 && d >= 2; });
  const ri = conturSilueta(inel);
  if (!ri.ok) assert.fail(ri.motiv);
  assert.equal(ri.goluri, 1);
  assert.ok(cuprinde(inel, ri.contur));
  assert.deepEqual(conturSilueta(grila(5, 5, 1, () => false)), { ok: false, motiv: 'goala' });
});

test('în lume: rotit cu 30°, mutat și oglindit, conturul cuprinde celulele și iese trigonometric', () => {
  const t = Math.PI / 6;
  for (const ogl of [1, -1]) {
    const m = { a: Math.cos(t), b: Math.sin(t), c: -ogl * Math.sin(t), d: ogl * Math.cos(t), e: 100, f: 40 };
    const g = grila(30, 20, 0.5, (i, j) => (i - 15) ** 2 / 100 + (j - 10) ** 2 / 36 <= 1, m);
    const r = conturSilueta(g);
    if (!r.ok) assert.fail(r.motiv);
    assert.ok(arie(puncte(r.contur)) > 0);
    assert.ok(cuprinde(g, r.contur));
  }
});

test('proprietatea, pe 300 de măști la întâmplare: inel simplu, cuprinde celulele, mai puține vârfuri', () => {
  let s = 12345;
  const rnd = (): number => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
  let incercate = 0, simplificate = 0, maxAfara = 0;
  for (let k = 0; k < 300; k++) {
    const nx = 6 + Math.floor(rnd() * 30), ny = 6 + Math.floor(rnd() * 30), c = [0.05, 0.25, 1][k % 3]!;
    // Pete din câteva discuri și dreptunghiuri, unite; uneori o bucată singură.
    const forme = Array.from({ length: 1 + Math.floor(rnd() * 4) }, () => ({ x: rnd() * nx, y: rnd() * ny, r: 1 + rnd() * nx / 3, d: rnd() < 0.5 }));
    const g = grila(nx, ny, c, (i, j) => forme.some((f) => (f.d ? Math.hypot(i + 0.5 - f.x, j + 0.5 - f.y) <= f.r : Math.abs(i + 0.5 - f.x) <= f.r && Math.abs(j + 0.5 - f.y) <= f.r / 2)));
    const orig = Uint8Array.from(g.plin);
    const r = conturSilueta(g);
    if (!r.ok) continue;
    incercate++;
    const P = puncte(r.contur);
    assert.ok(arie(P) > 0, `masca ${k}: inelul nu e trigonometric`);
    assert.ok(simplu(P), `masca ${k}: inelul se taie`);
    // Și nu se atinge singur (recenzia lui 20.2↑a: o țepușă de lățime zero trecea de `simplu`, iar offsetul o refuza).
    assert.ok(curataIntrare(r.contur).ok, `masca ${k}: offsetul refuză conturul`);
    assert.ok(cuprinde(g, r.contur), `masca ${k}: o celulă plină iese din contur`);
    if (r.varfuri < r.trepte) simplificate++;
    // Strâns (recenzia lui 20.2↑a: măsurat cel mult ~1,6 celule): niciun punct la mai mult de 2 celule de o celulă plină.
    const dAfara = afara(orig, g, r.contur);
    assert.ok(dAfara <= 2, `masca ${k}: conturul iese ${dAfara.toFixed(3)} celule în afară`);
    maxAfara = Math.max(maxAfara, dAfara);
  }
  assert.ok(maxAfara > 1, `cel mai mult în afară: ${maxAfara} celule (proba strângerii trebuie să aibă ce măsura)`);
  assert.ok(incercate > 150, `doar ${incercate} măști dintr-o bucată`);
  assert.ok(simplificate > incercate / 2, `doar ${simplificate} simplificate din ${incercate}`);
});

test('verificarea: o coardă care taie treptele, sau un inel răsucit, nu trece; simplificarea lasă vârfurile sărite în stânga', () => {
  // Un „L” (în trepte): coarda peste colțul dinăuntru ar tăia piesa.
  const L = Float64Array.from([0, 0, 3, 0, 3, 1, 1, 1, 1, 3, 0, 3]);
  assert.ok(cuprindeTreptele(L, L, 1));
  assert.ok(!cuprindeTreptele(Float64Array.from([0, 0, 3, 0, 1, 3, 0, 3]), L, 1));
  assert.ok(!cuprindeTreptele(Float64Array.from([0, 0, 3, 3, 3, 0, 0, 3]), L, 1));
  // Același „L”, orar: aceleași laturi, dar pe dinăuntru; nu trece.
  assert.ok(!cuprindeTreptele(Float64Array.from([0, 0, 0, 3, 1, 3, 1, 1, 3, 1, 3, 0]), L, 1));
  const P = simplificaSpreAfara(L, 1);
  assert.ok(cuprindeTreptele(P, L, 1), `simplificat: ${[...P].join(' ')}`);
});

test('o crestătură în piesă nu e acoperită de o coardă: conturul rămâne lângă trepte, și pe dinăuntru', () => {
  // Un „U”: pătratul [2, 18) cu crestătura [8, 12) × [8, 18), deschisă sus, lată de 4 celule și adâncă de 10.
  const g = grila(20, 20, 1, (i, j) => i >= 2 && i <= 17 && j >= 2 && j <= 17 && !(i >= 8 && i <= 11 && j >= 8));
  const r = conturSilueta(g);
  if (!r.ok) assert.fail(r.motiv);
  assert.ok(cuprinde(g, r.contur));
  const P = puncte(r.contur);
  // Fundul crestăturii, la 2 celule de fiecare perete: în afara conturului (coardele stau la cel mult 1,5 celule de trepte).
  for (const [x, y] of [[10, 15], [10, 10]] as const) assert.ok(!inPoligon(P, x, y, 0), `(${x}, ${y}) în contur`);
});

test('țepușa (recenzia lui 20.2↑a): coarda care se întoarce peste ea însăși nu e luată; conturul trece de ușa offsetului', () => {
  // Masca recenzentului: simplificarea făcea aici o țepușă de lățime zero, care nu se taie propriu-zis, dar se atinge singură.
  const SPIKE = [
    '..........#######...................', '..........####..###.................', '..........###..####.................',
    '..........##...##.#.................', '..........##.###....................', '.............#####..................',
    '...............####.................', '.................##.................', '....................................',
  ];
  const ny = SPIKE.length, nx = SPIKE[0]!.length;
  for (const celula of [0.25, 0.5, 1]) {
    for (const ogl of [1, -1]) {
      const g = grila(nx, ny, celula, (i, j) => SPIKE[ny - 1 - j]![i] === '#', { a: ogl, b: 0, c: 0, d: 1, e: 100, f: 100 });
      const r = conturSilueta(g);
      if (!r.ok) assert.fail(r.motiv);
      assert.ok(curataIntrare(r.contur).ok, `celula ${celula}, oglindit ${ogl < 0}`);
      assert.ok(cuprinde(g, r.contur));
    }
  }
});

test('alegerea: un contur simplificat curat pentru offset, dar care taie treptele, nu e luat; unul bun, da (20.2↑a-2)', () => {
  const L = Float64Array.from([0, 0, 3, 0, 3, 1, 1, 1, 1, 3, 0, 3]);
  const inLume = (P: ArrayLike<number>) => ({ inchis: true, varfuri: Array.from({ length: P.length / 2 }, (_, k) => ({ p: { x: P[2 * k]!, y: P[2 * k + 1]! }, s: { tip: 'L' as const } })) });
  // Un patrulater simplu (deci curat pentru offset) care taie colțul concav al L-ului: treptele.
  const taie = Float64Array.from([0, 0, 3, 0, 1, 3, 0, 3]);
  assert.equal(alegeConturul(taie, L, 1, inLume).varfuri.length, 6, 'treptele');
  // Pătratul care cuprinde L-ul: luat.
  const bun = Float64Array.from([0, 0, 3, 0, 3, 3, 0, 3]);
  assert.equal(alegeConturul(bun, L, 1, inLume).varfuri.length, 4, 'conturul simplificat');
});

