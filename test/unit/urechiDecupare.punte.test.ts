/**
 * Puntea fiecărei urechi a decupării 3D, judecată independent (feliile 20.2↑a-3, 20.2↑a-4; ADR 0352 §3): pe un fund tot legat
 * (fără paza lemnului legat), pe drumuri scrise aici sau decalate cu R din piese scrise aici, cu urechi multe (locurile se strâng
 * lângă colțuri și în fante), fiecare ureche dată de `urechiDecupareBucla` are, socotit aici pe o grilă de 0,1 mm, puntea la
 * grosimea plină: punctele la cel mult R de palierul ei și la mai mult de R de orice punct al buclei din afara palierelor
 * tuturor urechilor (flancurile coboară sub vârf). Puntea are o bucată legată (4-vecini) care atinge ambii pereți (la R − 0,15
 * mm de axă, de o parte și de alta; partea, după direcția buclei din punctele vecine celui mai apropiat, deci și în evantaiul
 * unui vârf) și cel puțin jumătate din aria de pe o latură dreaptă, (2RW − πR²) / 2. Golul pe buclă dintre două urechi vecine
 * e cel puțin W / 0,9. Formele recenziilor lui 20.2↑a-3: pieptenele rotit cu −22° (dinții 5,39 / 2,46 / 4,08 / 4,45 / 2,09,
 * fantele 6,11 / 7,85 / 9,58 / 11,36), unde partea peretelui luată din tangenta segmentului alegea o ureche cu puntea ruptă;
 * siluetele k17 și k29, unde fără aria minimă ieșeau punți din aliasul grilei; U-ul cu fanta de 11 mm, unde pragul peretelui
 * mai larg lua drept ureche o punte tăiată de peretele de peste fantă.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { urechiDecupareBucla } from '../../src/cam/urechiDecupare.ts';
import { offsetInchis } from '../../src/geom/offset.ts';
import { LINIE, type Contur } from '../../src/geom/conturBaza.ts';

const R = 3, D = 6, CEL = 0.25, G = 0.1, PAS = 0.05;

function fundTotLegat(): { readonly s: Uint8Array; readonly nx: number; readonly ny: number; readonly celula: number } {
  const nx = Math.ceil(300 / CEL), ny = nx;
  return { s: new Uint8Array(nx * ny).fill(2), nx, ny, celula: CEL };
}

type P = { readonly x: number; readonly y: number };
const poligon = (p: ReadonlyArray<readonly [number, number]>): Contur => ({ inchis: true, varfuri: p.map(([x, y]) => ({ p: { x, y }, s: LINIE })) });

/** Bucla ca listă de puncte la pasul PAS (liniile și arcele, din bulge: baleiajul 4·atan(b), pozitiv trigonometric). */
function esantioane(c: Contur): { readonly P: number; readonly pct: P[]; readonly s: number[] } {
  const v = c.varfuri, pct: P[] = [], s: number[] = [];
  let t = 0;
  for (let i = 0; i < v.length; i++) {
    const a = v[i]!.p, b = v[(i + 1) % v.length]!.p, seg = v[i]!.s;
    let L: number, pt: (f: number) => P;
    if (seg.tip === 'A' && seg.bulge !== 0) {
      const th = 4 * Math.atan(seg.bulge), ch = Math.hypot(b.x - a.x, b.y - a.y), r = ch / (2 * Math.abs(Math.sin(th / 2)));
      const ux = (b.x - a.x) / ch, uy = (b.y - a.y) / ch, h = r * Math.cos(th / 2) * Math.sign(seg.bulge);
      const cx = (a.x + b.x) / 2 - uy * h, cy = (a.y + b.y) / 2 + ux * h, a0 = Math.atan2(a.y - cy, a.x - cx);
      L = r * Math.abs(th);
      pt = (f) => ({ x: cx + r * Math.cos(a0 + th * f), y: cy + r * Math.sin(a0 + th * f) });
    } else {
      L = Math.hypot(b.x - a.x, b.y - a.y);
      pt = (f) => ({ x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f });
    }
    const k = Math.max(1, Math.ceil(L / PAS));
    for (let j = 0; j < k; j++) { pct.push(pt(j / k)); s.push(t + (L * j) / k); }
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
function punte(c: Contur, centre: readonly number[], k: number, W: number): { readonly aria: number; readonly ambiiPereti: boolean } {
  const { P, pct, s } = esantioane(c), n = pct.length;
  const inPalier = (t: number, ck: number): boolean => peBucla(P, t, ck) <= W / 2;
  const ePal: number[] = [], jos: P[] = [];
  for (let i = 0; i < n; i++) {
    if (inPalier(s[i]!, centre[k]!)) ePal.push(i);
    else if (!centre.some((ck) => inPalier(s[i]!, ck))) jos.push(pct[i]!);
  }
  const xs = ePal.map((i) => pct[i]!.x), ys = ePal.map((i) => pct[i]!.y);
  const x0 = Math.min(...xs) - R, x1 = Math.max(...xs) + R, y0 = Math.min(...ys) - R, y1 = Math.max(...ys) + R;
  const nx = Math.ceil((x1 - x0) / G), ny = Math.ceil((y1 - y0) / G);
  const punteC = new Uint8Array(nx * ny), perete = new Int8Array(nx * ny);
  let nr = 0;
  for (let jj = 0; jj < ny; jj++) {
    for (let ii = 0; ii < nx; ii++) {
      const qx = x0 + (ii + 0.5) * G, qy = y0 + (jj + 0.5) * G;
      let dP = Infinity, jP = -1;
      for (const i of ePal) { const d = (pct[i]!.x - qx) ** 2 + (pct[i]!.y - qy) ** 2; if (d < dP) { dP = d; jP = i; } }
      if (dP > R * R) continue;
      let taiat = false;
      for (const q of jos) if ((q.x - qx) ** 2 + (q.y - qy) ** 2 <= R * R) { taiat = true; break; }
      if (taiat) continue;
      const i = jj * nx + ii;
      punteC[i] = 1;
      nr++;
      if (Math.sqrt(dP) >= R - 0.15) {
        const a = pct[(jP - 1 + n) % n]!, b = pct[(jP + 1) % n]!, m = pct[jP]!;
        perete[i] = (b.x - a.x) * (qy - m.y) - (b.y - a.y) * (qx - m.x) >= 0 ? 1 : -1;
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
    let st = false, dr = false, cnt = 0;
    while (coada.length > 0) {
      const i = coada.pop()!;
      cnt++;
      if (perete[i] === 1) dr = true; else if (perete[i] === -1) st = true;
      const ii = i % nx, jj = (i - ii) / nx;
      for (const v of [ii > 0 ? i - 1 : -1, ii < nx - 1 ? i + 1 : -1, jj > 0 ? i - nx : -1, jj < ny - 1 ? i + nx : -1]) {
        if (v >= 0 && punteC[v] === 1 && vazut[v] === 0) { vazut[v] = 1; coada.push(v); }
      }
    }
    ambii = st && dr && cnt * G * G >= ariaMin;
  }
  return { aria: nr * G * G, ambiiPereti: ambii };
}

/**
 * Lemnul a două urechi se unește? Zonele din ADR 0352 §3 (palierul și flancurile ℓ = min(W / 2; 0,45 · (gol − W)), golul spre
 * vecina cea mai apropiată pe buclă), benzile lor (la cel mult R de zonă) și lemnul benzilor: ce nu e la cel mult R de un punct
 * al buclei din afara tuturor zonelor. O bucată legată (4-vecini, pe grila g) a lemnului cu celule din benzile a două urechi
 * înseamnă unire: o punte numărată de două ori.
 */
function unite(c: Contur, centre: readonly number[], W: number): boolean {
  const { P, pct, s } = esantioane(c), n = pct.length, cs = [...centre].sort((a, b) => a - b), k = cs.length;
  if (k < 2) return false;
  const fl = cs.map((ck, i) => {
    const urm = i === k - 1 ? cs[0]! + P : cs[i + 1]!, ant = i === 0 ? cs[k - 1]! - P : cs[i - 1]!;
    return Math.max(0, Math.min(W / 2, 0.45 * (Math.min(urm - ck, ck - ant) - W)));
  });
  const zona = new Int32Array(n).fill(-1);
  for (let j = 0; j < n; j++) for (let i = 0; i < k; i++) if (peBucla(P, s[j]!, cs[i]!) <= W / 2 + fl[i]!) zona[j] = i;
  const gal = new Map<string, number[]>();
  for (let j = 0; j < n; j++) { const q = `${Math.floor(pct[j]!.x / R)},${Math.floor(pct[j]!.y / R)}`; const l = gal.get(q); if (l) l.push(j); else gal.set(q, [j]); }
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let j = 0; j < n; j++) if (zona[j]! >= 0) { x0 = Math.min(x0, pct[j]!.x); x1 = Math.max(x1, pct[j]!.x); y0 = Math.min(y0, pct[j]!.y); y1 = Math.max(y1, pct[j]!.y); }
  x0 -= R + 1; y0 -= R + 1; x1 += R + 1; y1 += R + 1;
  const nx = Math.ceil((x1 - x0) / G), ny = Math.ceil((y1 - y0) / G), N = nx * ny;
  const banda = new Int32Array(N).fill(-1);
  for (let jj = 0; jj < ny; jj++) {
    for (let ii = 0; ii < nx; ii++) {
      const qx = x0 + (ii + 0.5) * G, qy = y0 + (jj + 0.5) * G, gx = Math.floor(qx / R), gy = Math.floor(qy / R);
      let taiat = false, z = -1, doua = false;
      for (let a = gx - 1; a <= gx + 1 && !taiat; a++) for (let b = gy - 1; b <= gy + 1 && !taiat; b++) {
        for (const j of gal.get(`${a},${b}`) ?? []) {
          if ((pct[j]!.x - qx) ** 2 + (pct[j]!.y - qy) ** 2 > R * R) continue;
          if (zona[j]! < 0) { taiat = true; break; }
          if (z < 0) z = zona[j]!; else if (z !== zona[j]) doua = true;
        }
      }
      if (taiat || z < 0) continue;
      if (doua) return true;
      banda[jj * nx + ii] = z;
    }
  }
  for (let q = 0; q < N; q++) {
    if (banda[q]! < 0) continue;
    const ii = q % nx, jj = (q - ii) / nx;
    for (const v of [ii < nx - 1 ? q + 1 : -1, jj < ny - 1 ? q + nx : -1]) if (v >= 0 && banda[v]! >= 0 && banda[v] !== banda[q]) return true;
  }
  return false;
}

/** Bucla frezei în jurul piesei: decalarea cu R (cea mai lungă buclă). */
function drum(p: ReadonlyArray<readonly [number, number]>): Contur {
  const o = offsetInchis(poligon(p), R);
  if (!o.ok) assert.fail(o.motiv);
  return o.contururi.reduce((a, b) => (b.varfuri.length > a.varfuri.length ? b : a));
}

/** Piesa rotită cu `grade` în jurul originii, apoi mutată cu (150, 150). */
const rotita = (p: ReadonlyArray<readonly [number, number]>, grade: number): Array<readonly [number, number]> => {
  const t = (grade * Math.PI) / 180, co = Math.cos(t), si = Math.sin(t);
  return p.map(([x, y]) => [150 + co * x - si * y, 150 + si * x + co * y] as const);
};

/** Fiecare ureche ține (puntea socotită aici) și golul dintre vecine e cel puțin W / 0,9. */
function toateTin(c: Contur, W: number, n: number, cuEgale: boolean, minim = 2): void {
  const r = urechiDecupareBucla(c, 'urcare', fundTotLegat(), D, R, W, n, CEL, cuEgale);
  assert.ok(r.cate >= minim, `${r.cate} urechi`);
  const P = esantioane(c).P, cs = [...r.centre].sort((a, b) => a - b);
  for (let k = 0; k < cs.length && cs.length > 1; k++) {
    const g = k === cs.length - 1 ? cs[0]! + P - cs[k]! : cs[k + 1]! - cs[k]!;
    assert.ok(W <= 0.9 * g + 1e-9, `golul ${g.toFixed(3)} dintre două urechi vecine e sub W / 0,9`);
  }
  for (let k = 0; k < cs.length; k++) {
    const p = punte(c, cs, k, W);
    assert.ok(p.ambiiPereti, `urechea de la ${cs[k]!.toFixed(2)}: puntea de ${p.aria.toFixed(2)} mm² nu ține piesa de lemn (ambii pereți, aria)`);
  }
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
    toateTin(c, 8, n, false);
  });
}

/** Pieptenele recenziei lui 20.2↑a-3: baza 53,371 × 3,163, dinții până la 21,295. */
const PIEPTENE_REC: ReadonlyArray<readonly [number, number]> = [
  [0, 0], [53.371, 0], [53.371, 21.295], [47.98, 21.295], [47.98, 3.163], [41.874, 3.163], [41.874, 21.295], [39.417, 21.295],
  [39.417, 3.163], [31.565, 3.163], [31.565, 21.295], [27.477, 21.295], [27.477, 3.163], [17.9, 3.163], [17.9, 21.295],
  [13.45, 21.295], [13.45, 3.163], [2.09, 3.163], [2.09, 21.295], [0, 21.295],
];

test('pieptenele recenziei, rotit cu −22°, 10 urechi: partea peretelui din evantaiul vârfurilor, fiecare punte ține', () => {
  toateTin(drum(rotita(PIEPTENE_REC, -22)), 8, 10, true, 8);
});

test('siluetele k17 (W = 10, 16 urechi) și k29 (W = 6, 4 urechi): fără punți ținute doar de aliasul grilei', () => {
  toateTin(drum([[101.733, 100], [100, 100], [100, 120.315], [158.173, 120.315], [158.173, 100], [107.833, 100], [107.833, 110.778], [101.733, 110.778]]), 10, 16, true, 8);
  toateTin(drum([
    [104.638, 100], [100, 100], [100, 120.431], [100.842, 120.431], [100.842, 127.248], [108.842, 127.248], [108.842, 120.431], [114.499, 120.431],
    [114.499, 125.415], [122.499, 125.415], [122.499, 120.431], [129.634, 120.431], [129.634, 100], [117.638, 100], [117.638, 108.135], [104.638, 108.135],
  ]), 6, 4, true, 1);
});

/** Un U cu doi dinți de 5 mm, lungi `lung`, cu fanta de `w` mm între ei (baza de 4 mm), mutat cu (150, 150). */
const uFanta = (w: number, lung: number): Array<readonly [number, number]> => (
  [[0, 0], [10 + w, 0], [10 + w, lung], [5 + w, lung], [5 + w, 4], [5, 4], [5, lung], [0, lung]] as const
).map(([x, y]) => [150 + x, 150 + y] as const);

for (const n of [4, 8, 14]) {
  test(`U-ul cu fanta de 11 mm (axele la 5 mm), ${n} urechi: peretele de peste fantă taie puntea până la 2 mm de axă, deci acolo nu e ureche`, () => {
    toateTin(drum(uFanta(11, 24)), 8, n, false);
  });
}

/**
 * Un pieptene rotit, din căutarea la întâmplare a recenziei (cazul 26): 12 urechi cerute, locurile alese în plan. Lemnul benzii
 * unei urechi ajunge la al alteia prin flancurile ei, în afara cutiei palierului (cu fereastra judecății luată doar din palier,
 * unirea nu se vedea): fiecare punte ține, iar lemnul a două urechi nu se unește.
 */
test('pieptenele rotit (cazul 26), 12 urechi: nicio punte unită cu a altei urechi prin flancuri', () => {
  const c = drum([
    [150, 150], [197.08, 96.252], [215.291, 112.204], [214.231, 113.415], [198.597, 99.722], [189.513, 110.093], [205.146, 123.786],
    [203.018, 126.215], [187.385, 112.522], [179.005, 122.089], [194.638, 135.783], [190.606, 140.386], [174.973, 126.692], [167.68, 135.018],
    [183.313, 148.711], [178.102, 154.661], [162.468, 140.968], [156.271, 148.043], [171.905, 161.736], [168.212, 165.952],
  ]);
  const r = urechiDecupareBucla(c, 'urcare', fundTotLegat(), D, R, 8, 12, CEL, false);
  assert.ok(r.cate >= 8, `${r.cate} urechi`);
  assert.ok(!unite(c, r.centre, 8), `lemnul a două urechi se unește: ${r.centre.map((x) => x.toFixed(2)).join(' ')}`);
});

/**
 * Motivul avertismentului (felia 20.2↑a-4): pe U-ul cu fanta de 11 mm, cu 14 urechi cerute, pe un fund tot legat, lemnul e
 * peste tot, dar locurile din fantă cad la judecata punții: mai puține decât încap pe buclă, cu locurile respinse numărate
 * (avertismentul spune puntea). Pe un pătrat de 10 mm, cu 12 cerute, încap doar 6, toate bune: motivul e locul.
 */
test('motivul: pe U-ul cu fanta de 11 mm, 14 cerute, locuri respinse la punte; pe pătratul de 10 mm, 12 cerute, nu încap mai multe', () => {
  const u = urechiDecupareBucla(drum(uFanta(11, 24)), 'urcare', fundTotLegat(), D, R, 8, 14, CEL, false);
  assert.ok(u.cate < 14 && u.cate < u.incap, `${u.cate} urechi, încap ${u.incap}`);
  assert.ok(u.respinse > 0, `${u.respinse} locuri respinse`);
  const p = urechiDecupareBucla(drum([[150, 150], [160, 150], [160, 160], [150, 160]]), 'urcare', fundTotLegat(), D, R, 8, 12, CEL, false);
  assert.equal(p.cate, p.incap);
  assert.ok(p.cate >= 5 && p.cate < 12, `${p.cate} urechi`);
});
