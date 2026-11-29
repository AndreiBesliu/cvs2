/**
 * Lanțul șenilei tipărit dintr-o bucată (ADR 0286, felia 3.Co), pe plasele reale:
 * - zalele legate, tipărite la pasul 12 − joc; fiecare zală, afară de ultima, e zala separată cu clema lărgită: golul din
 *   jurul bolțului zalei următoare e chiar jocul (inelul de rază 1,6 + joc, centrat la y −12 + joc), iar capătul aripilor e
 *   scurtat cu jocul, ca obrazul zalei următoare să stea deasupra lui cât la zalele separate (0,28 mm pe teșitură);
 * - ultima zală e chiar zala separată (aceeași plasă, mutată): clema ei din calibrare se prinde pe bolțul primei zale;
 * - tipărite, zalele vecine nu se ating, cu cel puțin 0,25 mm între ele (în jurul bolțului, cât jocul); sub tragere, bolțul
 *   stă în spatele clemei, la pasul de 12, iar zalele se îndoaie spre pinion până la 60° și înapoi 8°, fără atingeri; pe
 *   pinioanele de 6, 10 și 14, nimic nu atinge pinionul;
 * - lungimea pe hârtie, 12·n − joc·(n − 1) + 5,2; cât încape pe pat, pe latura lui mai lungă (fără margini); împărțirea unei
 *   șenile lungi în bucăți cât mai egale.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

type P3 = [number, number, number];
type Tri = [P3, P3, P3];
type Prindere = { fel: string; p: P3; d: P3; lung: number };
type Piesa = { tri: Tri[]; dim: number[]; avert: string[]; baza: number[]; prinderi: Prindere[] };
type Lego = {
  efective(): Record<string, number>;
  construieste(d: Record<string, unknown>): Piesa;
  senilaLant(zale: unknown, joc: unknown): { max: number; bucati: number[]; joc: number };
  aseaza(p: readonly { nume: string; tri: Tri[]; dim: readonly number[] }[]): unknown[];
  seteaza(s: Record<string, unknown> | null): void;
};

const cere = createRequire(import.meta.url);
const { motoare } = cere('../../extensii/trenulet/sursa/teste/incarca.js') as { motoare(): { L: Lego } };
const { L } = motoare();
const lant = (d: Record<string, unknown> = {}) => L.construieste({ tip: 'senila', piesa: 'lant', ...d });
const zala = (d: Record<string, unknown> = {}) => L.construieste({ tip: 'senila', piesa: 'zala', ...d });
const pinion = (d: Record<string, unknown> = {}) => L.construieste({ tip: 'senila', piesa: 'pinion', ...d });
const simplu = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
const JOCURI = [0.2, 0.4, 0.6] as const;

function muchiiRele(tri: readonly Tri[]): number {
  const k = (p: P3) => p.map((v) => v.toFixed(5)).join(',');
  const m = new Map<string, number>();
  for (const t of tri) for (let i = 0; i < 3; i++) { const e = k(t[i]!) + '>' + k(t[(i + 1) % 3]!); m.set(e, (m.get(e) ?? 0) + 1); }
  let rele = 0;
  for (const [e, n] of m) { const [a, b] = e.split('>'); if (n !== 1 || m.get(b + '>' + a) !== 1) rele++; }
  return rele;
}
/** „E material în (x, y, z)?”: numărul de înfășurare pe o rază în sus (+z), cu un index pe grilă în xy (corpurile se suprapun). */
function inauntru(tri: readonly Tri[], c = 0.4): (x: number, y: number, z: number) => boolean {
  const g = new Map<number, number[]>();
  tri.forEach(([A, B, C], i) => {
    const x0 = Math.floor(Math.min(A[0], B[0], C[0]) / c), x1 = Math.floor(Math.max(A[0], B[0], C[0]) / c);
    const y0 = Math.floor(Math.min(A[1], B[1], C[1]) / c), y1 = Math.floor(Math.max(A[1], B[1], C[1]) / c);
    for (let a = x0; a <= x1; a++) for (let b = y0; b <= y1; b++) { const k = a * 100003 + b; (g.get(k) ?? g.set(k, []).get(k)!).push(i); }
  });
  return (x, y, z) => {
    let w = 0;
    for (const i of g.get(Math.floor(x / c) * 100003 + Math.floor(y / c)) ?? []) {
      const [A, B, C] = tri[i]!, d = (B[1] - C[1]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[1] - C[1]);
      if (Math.abs(d) < 1e-12) continue;
      const l1 = ((B[1] - C[1]) * (x - C[0]) + (C[0] - B[0]) * (y - C[1])) / d, l2 = ((C[1] - A[1]) * (x - C[0]) + (A[0] - C[0]) * (y - C[1])) / d;
      if (l1 < 0 || l2 < 0 || l1 + l2 > 1) continue;
      if (l1 * A[2] + l2 * B[2] + (1 - l1 - l2) * C[2] <= z) continue;
      w += (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]) > 0 ? 1 : -1;
    }
    return w > 0;
  };
}
type Corp = { tri: Tri[]; vf: P3[]; in: (x: number, y: number, z: number) => boolean };
/** Un corp din triunghiuri în coordonatele lui: vârfurile și „e material aici?” (mișcat puțin de pe muchii și fețe). */
function corp(tri: Tri[]): Corp {
  const f = inauntru(tri), vf: P3[] = [];
  for (const t of tri) for (const q of t) vf.push(q);
  return { tri, vf, in: (x, y, z) => f(x + 1.3e-4, y + 1.7e-4, z + 1.1e-4) };
}
const muta = (tri: readonly Tri[], dx: number, dy: number, dz: number): Tri[] => tri.map((t) => t.map(([a, b, c]) => [a + dx, b + dy, c + dz]) as Tri);
const rot = (y: number, z: number, u: number): [number, number] => [y * Math.cos(u) - z * Math.sin(u), y * Math.sin(u) + z * Math.cos(u)];

/**
 * Zalele lanțului, fiecare în cadrul ei (bolțul la y 0, z 5,6), luate din plasa lanțului: motorul pune zalele una după
 * alta, deci numărul de triunghiuri al unei zale de lanț e diferența dintre lanțul de 3 și cel de 2.
 */
function zale(n: number, joc: number, d: Record<string, unknown> = {}) {
  const t2 = lant({ zale: 2, joc, ...d }).tri.length, t3 = lant({ zale: 3, joc, ...d }).tri.length, tl = t3 - t2, tu = t2 - tl;
  const p = lant({ zale: n, joc, ...d }), b = p.baza, pas = 12 - joc;
  const lucru = muta(p.tri, b[0]!, b[1]!, b[2]!);
  assert.ok(tl > 100 && tu > 100, `zalele lanțului au plasă: ${tl} și ${tu} triunghiuri`);
  assert.equal(p.tri.length, (n - 1) * tl + tu, `lanțul de ${n}: triunghiurile, ${n - 1} zale de lanț și una separată`);
  return {
    piesa: p, tl, tu, pas,
    zala: (i: number): Tri[] => muta(lucru.slice(i * tl, i < n - 1 ? (i + 1) * tl : p.tri.length), 0, i * pas, 0),
  };
}
/**
 * Câte vârfuri ale uneia intră în cealaltă, cu B mutată față de A: rotită cu u în jurul bolțului ei (x, la y 0, z 5,6), apoi
 * dusă cu bolțul la (dx, dy, 5,6 + dz) în cadrul lui A. u < 0: spre pinion.
 */
function atingeri(A: Corp, B: Corp, dy: number, u = 0, dx = 0, dz = 0): number {
  let n = 0;
  for (const [x, y, z] of B.vf) { const [yy, zq] = rot(y, z - 5.6, u); if (A.in(x + dx, yy + dy, zq + 5.6 + dz)) n++; }
  for (const [x, y, z] of A.vf) { const [yy, zq] = rot(y - dy, z - 5.6 - dz, -u); if (B.in(x - dx, yy, zq + 5.6)) n++; }
  return n;
}

test('corpul e închis (zalele, jocul, găurile, calibrarea); lungimea pe hârtie 12·n − joc·(n − 1) + 5,2', () => {
  for (const n of [2, 3, 10]) for (const joc of JOCURI) for (const gauriStift of ['da', 'nu']) {
    const p = lant({ zale: n, joc, gauriStift });
    assert.equal(muchiiRele(p.tri), 0, `${n} zale, jocul ${joc}, găuri ${gauriStift}`);
    assert.deepEqual(simplu(p.avert), [], `${n} zale, jocul ${joc}: fără avertismente`);
    // (corpurile zalei sunt mișcate cu câteva zecimi de micron, ca să nu-și împartă muchii: cotele, la 0,001)
    assert.ok(Math.abs(p.dim[0]! - 38.4) < 1e-3, `lățimea ${p.dim[0]}`);
    assert.ok(Math.abs(p.dim[1]! - (12 * n - joc * (n - 1) + 5.2)) < 1e-3, `${n} zale, jocul ${joc}: lungimea ${p.dim[1]}`);
    // înălțimea: pereții canalului (8,4) sau, la un joc mare, vârful inelului lărgit, la marginea gurii (2,5 mm)
    const varf = 5.6 + Math.sqrt((1.6 + joc + 1.1) ** 2 - 1.25 ** 2);
    assert.ok(Math.abs(p.dim[2]! - Math.max(8.4, varf)) < 1e-3, `${n} zale, jocul ${joc}: înălțimea ${p.dim[2]}`);
  }
  for (const v of [1, 5]) {
    L.seteaza({ varianta_bara: v });
    try { assert.equal(muchiiRele(lant({ zale: 3 }).tri), 0, `varianta ${v}`); } finally { L.seteaza(null); }
  }
  // implicit: 10 zale, jocul 0,4
  assert.ok(Math.abs(lant().dim[1]! - (120 - 3.6 + 5.2)) < 1e-3, `lanțul implicit: ${lant().dim[1]}`);
});

test('ultima zală e chiar zala separată; celelalte sunt aceeași zală de lanț, mutate cu pasul 12 − joc', () => {
  for (const joc of JOCURI) for (const gauriStift of ['da', 'nu']) {
    const Z = zale(4, joc, { gauriStift }), s = zala({ gauriStift }), ss = muta(s.tri, s.baza[0]!, s.baza[1]!, s.baza[2]!);
    assert.equal(Z.tu, s.tri.length, 'ultima zală are triunghiurile zalei separate');
    const egale = (a: Tri[], b: Tri[], ce: string) => {
      assert.equal(a.length, b.length, ce);
      for (let i = 0; i < a.length; i++) for (let k = 0; k < 3; k++) for (let c = 0; c < 3; c++) {
        assert.ok(Math.abs(a[i]![k]![c]! - b[i]![k]![c]!) < 1e-9, `${ce}: triunghiul ${i}`);
      }
    };
    egale(Z.zala(3), ss, `jocul ${joc}, găuri ${gauriStift}: ultima zală`);
    for (const i of [1, 2]) egale(Z.zala(i), Z.zala(0), `jocul ${joc}: zala ${i} e zala 0`);
  }
});

test('prinderile, pe hârtie: găurile fiecărei zale, bolțul primei (y 0), clema ultimei (y −(n − 1)·(12 − joc) − 12)', () => {
  for (const joc of JOCURI) {
    const n = 4, p = lant({ zale: n, joc }), b = p.baza, pas = 12 - joc;
    // în cadrul lanțului (bolțul primei zale la y 0, z 5,6); rotunjite la 0,001 (corpurile sunt mișcate cu ~1e-4)
    // (tablourile motorului vin din alt context: copiate întâi)
    const loc = (fel: string) => Array.from(p.prinderi).filter((c) => c.fel === fel).map((c) => [c.p[0] + b[0]!, c.p[1] + b[1]!, c.p[2] + b[2]!].map((v) => Math.round(v * 1000) / 1000 + 0));
    const ys = (fel: string) => [...new Set(loc(fel).map((q) => q[1]!))].sort((u, v) => v - u);
    assert.deepEqual(ys('bara'), [0], `jocul ${joc}: bolțul liber e al primei zale`);
    assert.deepEqual(loc('bara').map((q) => q[2]), [5.6, 5.6]);
    assert.deepEqual(ys('clema'), [Math.round((-(n - 1) * pas - 12) * 1000) / 1000], `jocul ${joc}: clema liberă e a ultimei zale`);
    assert.deepEqual(ys('gauraStift'), Array.from({ length: n }, (_, i) => Math.round((-6.8 - i * pas) * 1000) / 1000), `jocul ${joc}: găurile fiecărei zale`);
    assert.deepEqual([...new Set(loc('gauraStift').map((q) => Math.abs(q[0]!)))], [8], 'găurile, la x ±8');
  }
});

test('zala de lanț: clema lărgită, cu golul cât jocul în jurul bolțului; aripile scurtate cu jocul; restul, ca zala separată', () => {
  for (const joc of JOCURI) {
    const Z = zale(3, joc), z = corp(Z.zala(0)), s = corp(Z.zala(2)), ri = 1.6 + joc, ro = ri + 1.1, yc = -12 + joc;
    // inelul, centrat la (y −12 + joc, z 5,6): golul de rază 1,6 + joc e liber; inelul, până la 1,1 mm mai încolo; gura în sus
    for (const x of [-4.3, 4.3]) for (let u = 0; u < 360; u += 10) {
      // gura, lată de 2,5, în sus: la raza r, unde |r·cos| < 1,25 (cu 0,05 mm de margine)
      const a = (u * Math.PI) / 180, gura = (r: number) => Math.abs(r * Math.cos(a)) < 1.25 + 0.05 && Math.sin(a) > 0;
      assert.equal(z.in(x, yc + (ri - 0.03) * Math.cos(a), 5.6 + (ri - 0.03) * Math.sin(a)), false, `jocul ${joc}: golul clemei la ${u}°`);
      if (!gura(ri + 0.03)) assert.equal(z.in(x, yc + (ri + 0.03) * Math.cos(a), 5.6 + (ri + 0.03) * Math.sin(a)), true, `jocul ${joc}: inelul la ${u}°`);
      if (!gura(ro - 0.03)) assert.equal(z.in(x, yc + (ro - 0.03) * Math.cos(a), 5.6 + (ro - 0.03) * Math.sin(a)), true, `jocul ${joc}: inelul, spre margine, la ${u}°`);
      // în spatele inelului, deasupra limbii (spre bolț se lipesc de el pereții canalului, dedesubt e limba)
      if (u > 95 && u < 200) assert.equal(z.in(x, yc + (ro + 0.03) * Math.cos(a), 5.6 + (ro + 0.03) * Math.sin(a)), false, `jocul ${joc}: peste inel la ${u}°`);
    }
    // capătul aripilor, la −12,4 + joc
    assert.equal(z.in(8, -12.4 + joc + 0.1, 1.6), true, `jocul ${joc}: aripa`);
    assert.equal(z.in(8, -12.4 + joc - 0.1, 1.6), false, `jocul ${joc}: după capătul aripii`);
    assert.equal(z.in(18, -12.4 + joc - 0.1, 1.6), false);
    // în rest, zala de lanț e zala separată: pe o grilă, în afara clemei (fălcile, gâtul, capătul pereților) și a capătului aripilor
    const schimbat = (x: number, y: number, zz: number) =>
      (Math.abs(x) > 3.1 && Math.abs(x) < 5.55 && y > -15.3 && y < -7.8 && zz > 1.9) || (Math.abs(x) > 5.6 && y > -12.5 && y < -12.3 + joc);
    let n = 0, dif = 0;
    for (let x = -19.95; x < 20; x += 0.7) for (let y = -15.95; y < 3; y += 0.37) for (let zz = 0.07; zz < 9; zz += 0.53) {
      if (schimbat(x, y, zz)) continue;
      n++;
      if (z.in(x, y, zz) !== s.in(x, y, zz)) dif++;
    }
    assert.equal(dif, 0, `jocul ${joc}: ${dif} din ${n} puncte diferă de zala separată`);
    assert.ok(n > 40000, `puncte: ${n}`);
  }
});

test('tipărite, zalele vecine nu se ating: cel puțin 0,25 mm între ele, iar în jurul bolțului, cât jocul', () => {
  const dir: P3[] = [];
  for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) for (const c of [-1, 0, 1]) if (a || b || c) { const l = Math.hypot(a, b, c); dir.push([a / l, b / l, c / l]); }
  for (const joc of JOCURI) {
    const Z = zale(3, joc), z0 = corp(Z.zala(0)), z1 = corp(Z.zala(1)), z2 = corp(Z.zala(2)), m = Math.min(0.25, joc - 0.03);
    for (const [A, B, ce] of [[z0, z1, 'zalele 0 și 1'], [z1, z2, 'zalele 1 și 2 (ultima)']] as const) {
      assert.equal(atingeri(A, B, -Z.pas), 0, `jocul ${joc}, ${ce}: tipărite`);
      for (const [dx, dy, dz] of dir) assert.equal(atingeri(A, B, -Z.pas + m * dy, 0, m * dx, m * dz), 0, `jocul ${joc}, ${ce}: mutate cu ${m} spre (${dx.toFixed(2)}, ${dy.toFixed(2)}, ${dz.toFixed(2)})`);
    }
    // zala 0 și zala 2 (la doi pași) nu se ating nici ele
    assert.equal(atingeri(z0, z2, -2 * Z.pas), 0, `jocul ${joc}: zalele 0 și 2`);
  }
});

test('sub tragere, bolțul ajunge în spatele clemei la pasul de 12; zalele se îndoaie spre pinion până la 60° și înapoi 8°', () => {
  for (const joc of JOCURI) {
    const Z = zale(3, joc), z0 = corp(Z.zala(0)), z1 = corp(Z.zala(1));
    // sub 12, bolțul e încă liber în clemă; peste 12, intră în inel
    assert.equal(atingeri(z0, z1, -11.95), 0, `jocul ${joc}: la pasul 11,95`);
    assert.ok(atingeri(z0, z1, -12.05) > 0, `jocul ${joc}: la pasul 12,05 bolțul trebuie să intre în inel`);
    for (const g of [0, -12, -24, -36, -48, -60, 4, 8]) assert.equal(atingeri(z0, z1, -11.95, (g * Math.PI) / 180), 0, `jocul ${joc}: îndoite cu ${g}°`);
    // înapoi, aripile se opresc tot (cu aripa scurtată, mai târziu decât la zalele separate)
    assert.ok(atingeri(z0, z1, -11.95, (24 * Math.PI) / 180) > 0, `jocul ${joc}: înapoi cu 24°, aripile trebuie să se oprească`);
  }
});

test('lanțul întins pe pinioanele de 6, 10, 14: zalele de lanț nu ating pinionul', () => {
  for (const joc of JOCURI) {
    const z = corp(zale(2, joc).zala(0));
    for (const zz of [6, 10, 14]) {
      const p = inCadru(pinion({ dinti: zz, gaura: 'nu' })), R = 6 / Math.sin(Math.PI / zz), zm = 2;
      let pInZ = 0, zInP = 0;
      for (let k = 0; k < zz; k++) {
        const t0 = (2 * Math.PI * k) / zz, t1 = (2 * Math.PI * (k + 1)) / zz;
        const P0 = [R * Math.cos(t0), R * Math.sin(t0)] as const, ey = [(P0[0] - R * Math.cos(t1)) / 12, (P0[1] - R * Math.sin(t1)) / 12] as const;
        const mj = [(P0[0] + R * Math.cos(t1)) / 2, (P0[1] + R * Math.sin(t1)) / 2], s = -ey[1] * -mj[0]! + ey[0] * -mj[1]! < 0 ? -1 : 1, ez = [-ey[1] * s, ey[0] * s] as const;
        for (const [X, Y, Zs] of p.vf) {
          const dx = X - P0[0], dy = Y - P0[1], q: P3 = [Zs - zm, dx * ey[0] + dy * ey[1], dx * ez[0] + dy * ez[1] + 5.6];
          if (Math.abs(q[1] + 6) < 12 && z.in(...q)) pInZ++;
        }
        for (const [x, y, q] of z.vf) if (p.in(P0[0] + y * ey[0] + (q - 5.6) * ez[0], P0[1] + y * ey[1] + (q - 5.6) * ez[1], zm + x)) zInP++;
      }
      assert.deepEqual([pInZ, zInP], [0, 0], `jocul ${joc}, pinionul de ${zz}: pinion în zale, zale în pinion`);
    }
  }
});
function inCadru(p: Piesa): Corp { return corp(muta(p.tri, p.baza[0]!, p.baza[1]!, p.baza[2]!)); }

test('patul: câte zale încap pe latura lui mai lungă; o șenilă lungă, în bucăți cât mai egale', () => {
  // pe hârtie, patul implicit 180 × 180, marginea 5: latura 170; n zale au (n − 1)·(12 − joc) + 17,2
  // jocul 0,4: 14 zale au 168,0 (încap), 15 au 179,6; jocul 0,2: 13 au 158,8, 14 au 170,6 (nu încap); jocul 0,6: 14 au 165,4
  assert.equal(L.senilaLant(22, 0.4).max, 14);
  assert.equal(L.senilaLant(22, 0.2).max, 13);
  assert.equal(L.senilaLant(22, 0.6).max, 14);
  assert.deepEqual(simplu(L.senilaLant(22, 0.4).bucati), [11, 11]);
  assert.deepEqual(simplu(L.senilaLant(14, 0.4).bucati), [14]);
  assert.deepEqual(simplu(L.senilaLant(15, 0.4).bucati), [8, 7]);
  assert.deepEqual(simplu(L.senilaLant(27, 0.4).bucati), [14, 13]);
  assert.deepEqual(simplu(L.senilaLant(29, 0.4).bucati), [10, 10, 9]);
  assert.deepEqual(simplu(L.senilaLant(27, 0.2).bucati), [9, 9, 9]);
  // pe plase: bucata cea mai mare încape pe pat, una cu o zală în plus nu
  const pePat = (n: number, joc: number) => { try { L.aseaza([{ nume: 'lant', tri: lant({ zale: n, joc }).tri, dim: lant({ zale: n, joc }).dim }]); return true; } catch { return false; } };
  for (const joc of JOCURI) {
    const max = L.senilaLant(30, joc).max;
    assert.equal(pePat(max, joc), true, `jocul ${joc}: ${max} zale pe pat`);
    assert.equal(pePat(max + 1, joc), false, `jocul ${joc}: ${max + 1} zale nu încap`);
  }
  // un pat mai mare: 220 × 220 (latura 210): jocul 0,4, (210 − 17,2) / 11,6 + 1 = 17,6, deci 17
  L.seteaza({ pat: [220, 220] });
  try {
    assert.equal(L.senilaLant(22, 0.4).max, 17);
    assert.deepEqual(simplu(L.senilaLant(22, 0.4).bucati), [11, 11]);
    assert.deepEqual(simplu(L.senilaLant(34, 0.4).bucati), [17, 17]);
    assert.equal(pePat(17, 0.4), true);
    assert.equal(pePat(18, 0.4), false);
  } finally { L.seteaza(null); }
  // dreptunghiular: latura mai lungă (256 × 180: 246)
  L.seteaza({ pat: [180, 256] });
  try { assert.equal(L.senilaLant(22, 0.4).max, 20); assert.equal(pePat(20, 0.4), true); } finally { L.seteaza(null); }
  // jocul din afara plajei se ia la margine, ca în piesă
  assert.equal(L.senilaLant(22, 0.9).joc, 0.6);
  assert.equal(L.senilaLant(22, 'x').joc, 0.4);
});

test('marginile: zalele, jocul, lanțul care nu încape pe pat', () => {
  assert.deepEqual(simplu(lant({ zale: 1 }).avert), ['Un lanț de șenilă are între 2 și 40 de zale: l-am făcut cu 2.']);
  assert.ok(lant({ zale: 50 }).avert.includes('Un lanț de șenilă are între 2 și 40 de zale: l-am făcut cu 40.'));
  assert.deepEqual(simplu(lant({ zale: 3, joc: 0.1 }).avert), ['Jocul încheieturilor e între 0,2 și 0,6 mm: l-am făcut de 0,2 mm.']);
  assert.deepEqual(simplu(lant({ zale: 3, joc: 0.9 }).avert), ['Jocul încheieturilor e între 0,2 și 0,6 mm: l-am făcut de 0,6 mm.']);
  // 20 de zale, jocul 0,4: 19 · 11,6 + 17,2 = 237,6 mm
  assert.deepEqual(simplu(lant({ zale: 20 }).avert), ['Lanțul are 20 de zale (237,6 mm) și nu încape pe patul de 180 × 180 mm: pe el încap cel mult 14 zale.']);
  assert.deepEqual(simplu(lant({ zale: 14 }).avert), []);
  // zalele, întregi: 3,4 și 2,6 dau lanțul de 3 (cu clema ultimei zale libere)
  for (const z of [3.4, 2.6]) {
    const p = lant({ zale: z });
    assert.equal(p.tri.length, lant({ zale: 3 }).tri.length, `${z} zale: lanțul de 3`);
    assert.equal(p.prinderi.filter((c) => c.fel === 'clema').length, 4, `${z} zale: clema ultimei zale`);
  }
  assert.equal(lant({ zale: 15 }).avert.length, 1, '15 zale (179,6 mm) nu încap pe latura de 170');
});
