/**
 * Programele de probă ale coliziunii (ADR 0392, felia 21.A↑a), scrise de mână, ca text G-code: plonjări, un buzunar în trepte și o
 * vale cu pereții în pantă, tăiată cu freza plată (vârful așezat exact pe suprafață, cu trecerile pe Z). Fără importuri din
 * `src/`: le citesc și oracolul, și probele judecății aplicației.
 */

export type Punct = readonly [number, number, number];

const f = (x: number): string => (Math.round(x * 10000) / 10000).toFixed(4);

/** Primul punct cu G0 (de deasupra feței), restul cu G1. */
export function gcodeDinPuncte(puncte: readonly Punct[]): string {
  const out = ['G21', 'G90', 'G94'];
  puncte.forEach(([x, y, z], k) => { out.push(`${k === 0 ? 'G0' : 'G1'} X${f(x)} Y${f(y)} Z${f(z)}${k === 1 ? ' F1000' : ''}`); });
  out.push('M2');
  return `${out.join('\n')}\n`;
}

/** Bucăți de puncte: fiecare bucată pornește cu G0 la Z 5 deasupra primului ei punct, apoi coboară cu G1. */
export function gcodeDinBucati(bucati: readonly (readonly Punct[])[]): string {
  const out = ['G21', 'G90', 'G94'];
  for (const b of bucati) {
    if (b.length === 0) continue;
    const [x, y] = b[0]!;
    out.push('G0 Z5', `G0 X${f(x)} Y${f(y)}`);
    for (const [px, py, pz] of b) out.push(`G1 X${f(px)} Y${f(py)} Z${f(pz)} F1000`);
    out.push('G0 Z5');
  }
  out.push('M2');
  return `${out.join('\n')}\n`;
}

/**
 * Un buzunar pătrat cu latura dată, centrat în (cx, cy), în trepte de `pas` până la adâncime: pe fiecare treaptă, o plonjare în
 * colț, rândurile în zigzag la `peste` (cel mult 2·R, deci fără lemn rămas), apoi conturul. Axa frezei stă la R de pereți.
 */
export type OptiuniBuzunar = { cx: number; cy: number; latura: number; adancime: number; pas: number; R: number; peste: number };

export function pocketRaster(o: OptiuniBuzunar): string {
  return gcodeDinBucati(bucatiBuzunar(o));
}

/** Bucățile buzunarului (vezi `pocketRaster`). */
export function bucatiBuzunar(o: OptiuniBuzunar): Punct[][] {
  const a = o.latura / 2 - o.R, x0 = o.cx - a, x1 = o.cx + a, y0 = o.cy - a, y1 = o.cy + a;
  const bucati: Punct[][] = [];
  for (let k = 1; ; k++) {
    const z = -Math.min(k * o.pas, o.adancime);
    const b: Punct[] = [[x0, y0, z]];
    const n = Math.max(1, Math.ceil((y1 - y0) / o.peste));
    for (let j = 0; j <= n; j++) {
      const y = y0 + ((y1 - y0) * j) / n;
      if (j % 2 === 0) b.push([x0, y, z], [x1, y, z]);
      else b.push([x1, y, z], [x0, y, z]);
    }
    b.push([x0, y1, z], [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]);
    bucati.push(b);
    if (-z >= o.adancime) break;
  }
  return bucati;
}

/**
 * O vale de-a lungul lui Y, cu fundul plat de lățime 2·jumFund la −adâncime și pereții cu panta dată până la fața plăcii:
 * S(x) = −H pe |x − cx| ≤ b, apoi min(0, −H + panta·(|x − cx| − b)). Freza plată de rază R se așază pe cel mai înalt punct de sub
 * ea: vârful(x) = S(|x − cx| + R), după fiecare treaptă de `pas` (max cu treapta). Rândurile în X, la `peste` în Y, de la y0 la y1.
 */
export type OptiuniVale = { cx: number; adancime: number; jumFund: number; panta: number; R: number; pas: number; y0: number; y1: number; peste: number };

export function valeaTrapez(o: OptiuniVale): string {
  return gcodeDinBucati(bucatiVale(o));
}

/** Bucățile văii (vezi `valeaTrapez`). */
export function bucatiVale(o: OptiuniVale): Punct[][] {
  const S = (d: number): number => (d <= o.jumFund ? -o.adancime : Math.min(0, -o.adancime + o.panta * (d - o.jumFund)));
  const varf = (x: number): number => S(Math.abs(x - o.cx) + o.R);
  // Peretele ajunge la față la |x − cx| = b + H / panta; freza se așază pe el cât axa e la cel mult atât minus R, iar rândurile
  // merg o jumătate de milimetru mai departe (vârful acolo e la față), ca nicio fâșie de sub buza văii să nu rămână netăiată.
  const X = o.jumFund + o.adancime / o.panta - o.R + 0.5;
  const nx = Math.ceil((2 * X) / 0.5);
  const xs = Array.from({ length: nx + 1 }, (_, i) => o.cx - X + (2 * X * i) / nx);
  const bucati: Punct[][] = [];
  for (let k = 1; ; k++) {
    const treapta = -Math.min(k * o.pas, o.adancime);
    const b: Punct[] = [];
    const ny = Math.max(1, Math.ceil((o.y1 - o.y0) / o.peste));
    for (let j = 0; j <= ny; j++) {
      const y = o.y0 + ((o.y1 - o.y0) * j) / ny;
      const rand = j % 2 === 0 ? xs : [...xs].reverse();
      for (const x of rand) b.push([x, y, Math.max(varf(x), treapta)]);
    }
    bucati.push(b);
    if (-treapta >= o.adancime) break;
  }
  return bucati;
}
