/**
 * Puntea fiecărei urechi a decupării 3D, judecată independent (felia 20.2↑a-3, ADR 0352 §3): pe un fund tot legat (fără paza
 * lemnului legat), pe drumuri scrise aici, cu urechi multe (locurile se strâng lângă colțuri), fiecare ureche dată de
 * `urechiDecupareBucla` are, socotit aici pe o grilă de 0,1 mm, puntea la grosimea plină: punctele la cel mult R de palierul
 * ei și la mai mult de R de orice punct al buclei din afara palierelor tuturor urechilor (flancurile coboară sub vârf). Puntea
 * are o bucată legată (4-vecini) care atinge ambii pereți (la R − 0,15 mm de axă, de o parte și de alta) și cel puțin jumătate
 * din aria de pe o latură dreaptă, (2RW − πR²) / 2. Și golul pe buclă dintre două urechi vecine e cel puțin W / 0,9.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { urechiDecupareBucla } from '../../src/cam/urechiDecupare.ts';
import { LINIE, type Contur } from '../../src/geom/conturBaza.ts';

const R = 3, D = 6, W = 8, CEL = 0.25, G = 0.1, PAS = 0.05;

function fundTotLegat(): { readonly s: Uint8Array; readonly nx: number; readonly ny: number; readonly celula: number } {
  const nx = Math.ceil(200 / CEL), ny = nx;
  return { s: new Uint8Array(nx * ny).fill(2), nx, ny, celula: CEL };
}

type P = { readonly x: number; readonly y: number };
const poligon = (p: ReadonlyArray<readonly [number, number]>): Contur => ({ inchis: true, varfuri: p.map(([x, y]) => ({ p: { x, y }, s: LINIE })) });

/** Bucla ca listă de puncte la pasul PAS, cu lungimea fiecăruia de la vârful 0. */
function esantioane(c: Contur): { readonly P: number; readonly pct: P[]; readonly s: number[] } {
  const v = c.varfuri, pct: P[] = [], s: number[] = [];
  let t = 0;
  for (let i = 0; i < v.length; i++) {
    const a = v[i]!.p, b = v[(i + 1) % v.length]!.p, L = Math.hypot(b.x - a.x, b.y - a.y), k = Math.max(1, Math.ceil(L / PAS));
    for (let j = 0; j < k; j++) {
      pct.push({ x: a.x + ((b.x - a.x) * j) / k, y: a.y + ((b.y - a.y) * j) / k });
      s.push(t + (L * j) / k);
    }
    t += L;
  }
  return { P: t, pct, s };
}

/** Distanța pe buclă (cea mai scurtă) dintre două lungimi. */
const peBucla = (P: number, a: number, b: number): number => {
  const d = Math.abs(a - b) % P;
  return Math.min(d, P - d);
};

/** Aria punții urechii k și dacă o bucată legată a ei atinge ambii pereți cu aria cerută. */
function punte(c: Contur, centre: readonly number[], k: number): { readonly aria: number; readonly ambiiPereti: boolean } {
  const { P, pct, s } = esantioane(c);
  const inPalier = (t: number, ck: number): boolean => peBucla(P, t, ck) <= W / 2;
  const palier = pct.filter((_, i) => inPalier(s[i]!, centre[k]!));
  const jos = pct.filter((_, i) => !centre.some((ck) => inPalier(s[i]!, ck)));
  const xs = palier.map((q) => q.x), ys = palier.map((q) => q.y);
  const x0 = Math.min(...xs) - R, x1 = Math.max(...xs) + R, y0 = Math.min(...ys) - R, y1 = Math.max(...ys) + R;
  const nx = Math.ceil((x1 - x0) / G), ny = Math.ceil((y1 - y0) / G);
  const punteC = new Uint8Array(nx * ny), perete = new Int8Array(nx * ny);
  let nr = 0;
  const minD = (q: P, l: readonly P[]): { readonly d: number; readonly j: number } => {
    let d = Infinity, j = -1;
    for (let i = 0; i < l.length; i++) {
      const e = (l[i]!.x - q.x) ** 2 + (l[i]!.y - q.y) ** 2;
      if (e < d) { d = e; j = i; }
    }
    return { d: Math.sqrt(d), j };
  };
  for (let jj = 0; jj < ny; jj++) {
    for (let ii = 0; ii < nx; ii++) {
      const q = { x: x0 + (ii + 0.5) * G, y: y0 + (jj + 0.5) * G };
      const p = minD(q, palier);
      if (p.d > R) continue;
      if (minD(q, jos).d <= R) continue;
      const i = jj * nx + ii;
      punteC[i] = 1;
      nr++;
      if (p.d >= R - 0.15) {
        // Partea: produsul vectorial cu direcția palierului în punctul cel mai apropiat.
        const a = palier[Math.max(0, p.j - 1)]!, b = palier[Math.min(palier.length - 1, p.j + 1)]!;
        perete[i] = (b.x - a.x) * (q.y - a.y) - (b.y - a.y) * (q.x - a.x) >= 0 ? 1 : -1;
      }
    }
  }
  const ariaMin = (2 * R * W - Math.PI * R * R) / 2;
  const vazut = new Uint8Array(nx * ny);
  let ambii = false;
  for (let k0 = 0; k0 < nx * ny && !ambii; k0++) {
    if (punteC[k0] !== 1 || vazut[k0] === 1) continue;
    const coada = [k0];
    vazut[k0] = 1;
    let st = false, dr = false, n = 0;
    while (coada.length > 0) {
      const i = coada.pop()!;
      n++;
      if (perete[i] === 1) dr = true; else if (perete[i] === -1) st = true;
      const ii = i % nx, jj = (i - ii) / nx;
      for (const v of [ii > 0 ? i - 1 : -1, ii < nx - 1 ? i + 1 : -1, jj > 0 ? i - nx : -1, jj < ny - 1 ? i + nx : -1]) {
        if (v >= 0 && punteC[v] === 1 && vazut[v] === 0) { vazut[v] = 1; coada.push(v); }
      }
    }
    ambii = st && dr && n * G * G >= ariaMin;
  }
  return { aria: nr * G * G, ambiiPereti: ambii };
}

/**
 * Axa frezei în jurul unui L (brațele de 6 mm, 30 mm lungi), mutat cu (50, 50): colțul concav dă un vârf spre piesă, unde
 * brațul celălalt taie puntea unei urechi puse lângă el.
 */
const L = poligon([[47, 47], [47, 83], [59, 83], [59, 59], [83, 59], [83, 47]]);
/** Un pieptene: trei dinți de 6 mm cu golurile de 14 mm (peste 4R: lemnul din gol rămâne, legat pe la gură). */
const PIEPTENE = poligon([
  [47, 47], [47, 83], [59, 83], [59, 59], [67, 59], [67, 83], [79, 83], [79, 59], [87, 59], [87, 83], [99, 83], [99, 47],
]);

for (const [nume, c, n] of [['L', L, 8], ['L', L, 11], ['pieptenele', PIEPTENE, 14], ['pieptenele', PIEPTENE, 20]] as const) {
  test(`${nume}, ${n} urechi cerute (locurile strânse): fiecare punte, socotită aici, ține piesa cu aria cerută`, () => {
    const r = urechiDecupareBucla(c, 'urcare', fundTotLegat(), D, R, W, n, CEL, false);
    assert.ok(r.cate >= 2, `${r.cate} urechi`);
    // Golul pe buclă dintre urechile vecine, cel puțin W / 0,9 (refuzul lucrării la locuri alese, `urecheCareNuIncape`).
    const P = esantioane(c).P, cs = [...r.centre].sort((a, b) => a - b);
    for (let k = 0; k < cs.length; k++) {
      const g = k === cs.length - 1 ? cs[0]! + P - cs[k]! : cs[k + 1]! - cs[k]!;
      assert.ok(W <= 0.9 * g + 1e-9, `golul ${g.toFixed(3)} dintre două urechi vecine e sub W / 0,9`);
    }
    for (let k = 0; k < r.centre.length; k++) {
      const p = punte(c, r.centre, k);
      assert.ok(p.ambiiPereti, `urechea de la ${r.centre[k]!.toFixed(2)}: puntea de ${p.aria.toFixed(2)} mm² nu ține piesa de lemn (ambii pereți, aria)`);
    }
  });
}
