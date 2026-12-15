/**
 * Urechea feliei tăiată la golul dintre insule (felia 21.C↑j, varianta b a lui 21.C↑i; ADR 0394). Cilindrul unei urechi alese
 * (punctele la cel mult `raza` de segmentul ei, cu culoarul) poate intra pe altă insulă a feliei; acolo nu mai e ocrotit. Rămâne
 * partea din gol, S \ I, cu I regiunea par-impar a celorlalte insule (ca la culoar și la măsura lui 21.C↑i). Aici se face marginea
 * lui S \ I, în bucăți de cel mult `PAS_URECHE_TAIATA`, pe care `reliefFinisare.ts` ia distanța de la segmentul frezei.
 *
 * Bucățile marginii insulelor se taie exact la cilindru (felia 21.C↑j-2, recenzia lui 21.C↑j): rămâne doar partea lor din el, deci
 * nici marginea unei insule care îmbracă cilindrul pe dinafară nu intră, nici dinții unei margini mai dese decât o bucată nu se
 * pierd. Totul doar cu + − × ÷ √ (arcele prin împărțirea bulge-ului, cubicele prin de Casteljau, distanțele cu `Math.sqrt`), ca
 * marginea să fie aceeași în Node și în browser; apartenența la insule e `inRegiune`, ca la culoar.
 */
import { numarSegmente, segment, type Contur, type Punct, type Segment } from '../geom/conturBaza.ts';
import { cutieContur } from '../geom/cutie.ts';
import { inRegiune } from '../geom/distanta.ts';
import type { UrecheTaiata } from './reliefFinisare.ts';

/**
 * Lungimea cea mai mare a unei bucăți a marginii (mm): distanța folosită e cel mult cu trei bucăți mai mică decât cea adevărată
 * (două scăzute anume, plus o jumătate de bucată a cilindrului ținută pe insulă, lângă trecerea dintre ele).
 */
export const PAS_URECHE_TAIATA = 0.05;

/** Punctele de după `a` până la `b` (inclusiv), la cel mult `h` unul de altul pe drum: linia, arcul (bulge) sau cubica. */
function esantioane(a: Punct, b: Punct, s: Segment, h: number, out: number[]): void {
  if (s.tip === 'L') {
    const n = Math.max(1, Math.ceil(lungime(b.x - a.x, b.y - a.y) / h));
    for (let k = 1; k <= n; k++) out.push(a.x + ((b.x - a.x) * k) / n, a.y + ((b.y - a.y) * k) / n);
  } else if (s.tip === 'A') {
    arc(a.x, a.y, b.x, b.y, s.bulge, h, out, 0);
  } else {
    cubica(a.x, a.y, s.c1.x, s.c1.y, s.c2.x, s.c2.y, b.x, b.y, h, out, 0);
  }
}

/** Lungimea vectorului (dx, dy), doar cu √ (nu `Math.hypot`, care poate diferi între motoare). */
function lungime(dx: number, dy: number): number {
  return Math.sqrt(dx * dx + dy * dy);
}

/**
 * Arcul de la (ax, ay) la (bx, by), cu bulge-ul β (pozitiv: trigonometric): lungimea lui e cel mult coarda · (1 + β²), deci sub
 * `h` ajunge capătul; altfel se împarte în două, prin mijlocul arcului (săgeata, β · coarda / 2, spre dreapta coardei), cu
 * bulge-ul jumătăților β / (1 + √(1 + β²)). La |β| uriaș (un cerc aproape întreg pe o coardă minusculă, β² peste double), forma
 * fără pătrat, semnul lui β / (1/|β| + √(1/β² + 1)), ca în `cerculArcului` (recenzia lui 21.C↑j: arcul ieșea o singură coardă).
 */
function arc(ax: number, ay: number, bx: number, by: number, beta: number, h: number, out: number[], adancime: number): void {
  const dx = bx - ax, dy = by - ay, c = lungime(dx, dy), b2s = beta * beta, finit = Number.isFinite(b2s);
  if (c === 0 || (finit && c * (1 + b2s) <= h) || adancime > 40) { out.push(bx, by); return; }
  const mx = (ax + bx) / 2 + (dy * beta) / 2, my = (ay + by) / 2 - (dx * beta) / 2;
  const b2 = finit ? beta / (1 + Math.sqrt(1 + b2s)) : Math.sign(beta) / (1 / Math.abs(beta) + Math.sqrt(1 / b2s + 1));
  arc(ax, ay, mx, my, b2, h, out, adancime + 1);
  arc(mx, my, bx, by, b2, h, out, adancime + 1);
}

/** Cubica, împărțită la jumătate cât poligonul de control (care o cuprinde ca lungime) trece de `h`. */
function cubica(
  x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, x3: number, y3: number, h: number, out: number[], adancime: number,
): void {
  const L = lungime(x1 - x0, y1 - y0) + lungime(x2 - x1, y2 - y1) + lungime(x3 - x2, y3 - y2);
  if (L <= h || adancime > 40) { out.push(x3, y3); return; }
  const ax = (x0 + x1) / 2, ay = (y0 + y1) / 2, bx = (x1 + x2) / 2, by = (y1 + y2) / 2, cx = (x2 + x3) / 2, cy = (y2 + y3) / 2;
  const dx = (ax + bx) / 2, dy = (ay + by) / 2, ex = (bx + cx) / 2, ey = (by + cy) / 2, mx = (dx + ex) / 2, my = (dy + ey) / 2;
  cubica(x0, y0, ax, ay, dx, dy, mx, my, h, out, adancime + 1);
  cubica(mx, my, ex, ey, cx, cy, x3, y3, h, out, adancime + 1);
}

/** Distanța de la (px, py) la segmentul (ax, ay)–(bx, by). */
function distLaSegment(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy;
  const u = L2 > 0 ? Math.min(1, Math.max(0, ((px - ax) * dx + (py - ay) * dy) / L2)) : 0;
  return lungime(px - (ax + u * dx), py - (ay + u * dy));
}

/**
 * Partea bucății P → Q aflată în cilindrul urechii (punctele la cel mult `r` de segmentul A → B), ca parametri [t0, t1] pe ea, sau
 * null când nu-l atinge. Distanța la segmentul urechii e convexă pe P → Q, deci partea e un singur interval: minimul prin
 * împărțirea în trei, capetele prin înjumătățire, cu punctele găsite înăuntru (partea ținută nu iese din cilindru).
 */
function parteInCilindru(px: number, py: number, qx: number, qy: number, ax: number, ay: number, bx: number, by: number, r: number): [number, number] | null {
  const f = (t: number): number => distLaSegment(px + (qx - px) * t, py + (qy - py) * t, ax, ay, bx, by) - r;
  const f0 = f(0), f1 = f(1);
  if (f0 <= 0 && f1 <= 0) return [0, 1];
  let lo = 0, hi = 1;
  for (let k = 0; k < 60; k++) {
    const m1 = lo + (hi - lo) / 3, m2 = hi - (hi - lo) / 3;
    if (f(m1) <= f(m2)) hi = m2; else lo = m1;
  }
  const tm = (lo + hi) / 2;
  if (f(tm) > 0) return null;
  let t0 = 0, t1 = 1;
  if (f0 > 0) {
    let a = 0, b = tm;
    for (let k = 0; k < 60; k++) { const m = (a + b) / 2; if (f(m) > 0) a = m; else b = m; }
    t0 = b;
  }
  if (f1 > 0) {
    let a = tm, b = 1;
    for (let k = 0; k < 60; k++) { const m = (a + b) / 2; if (f(m) > 0) b = m; else a = m; }
    t1 = a;
  }
  return [t0, t1];
}

/**
 * Partea din gol a cilindrului urechii `u` (S \ I, cu I regiunea par-impar a lui `insule`), sau null când cilindrul nu intră pe
 * nicio insulă (urechea rămâne întreagă, ca în 21.C↑e). Marginea lui S \ I: marginea cilindrului din afara insulelor (bucățile cu
 * mijlocul în afara lor) și marginea insulelor dinăuntrul cilindrului (tăiată exact la el). Cutia cuprinde S ∩ I, așa cum o arată
 * bucățile (vezi `UrecheTaiata`).
 */
export function urecheTaiata(
  u: { readonly x: number; readonly y: number; readonly x2?: number; readonly y2?: number; readonly raza: number },
  insule: readonly Contur[], h = PAS_URECHE_TAIATA,
): UrecheTaiata | null {
  const ax = u.x, ay = u.y, bx = u.x2 ?? u.x, by = u.y2 ?? u.y, r = u.raza;
  const sx0 = Math.min(ax, bx) - r - h, sx1 = Math.max(ax, bx) + r + h, sy0 = Math.min(ay, by) - r - h, sy1 = Math.max(ay, by) + r + h;
  // Doar contururile a căror cutie atinge cutia cilindrului: unul care nu-l cuprinde nu schimbă paritatea în el.
  const aproape = insule.filter((c) => {
    if (!c.inchis) return false;
    const k = cutieContur(c);
    return k.maxX >= sx0 && k.minX <= sx1 && k.maxY >= sy0 && k.minY <= sy1;
  });
  if (aproape.length === 0) return null;
  const bucati: number[] = [];
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const cuprinde = (px: number, py: number, qx: number, qy: number): void => {
    x0 = Math.min(x0, px, qx); x1 = Math.max(x1, px, qx); y0 = Math.min(y0, py, qy); y1 = Math.max(y1, py, qy);
  };
  // Marginea insulelor: partea fiecărei bucăți din cilindru (tăiată exact la el) e marginea golului și spune că urechea intră pe
  // insulă. O bucată al cărei mijloc e mai departe decât jumătatea ei de cilindru nu-l atinge.
  let taie = false;
  for (const c of aproape) {
    for (let i = 0; i < numarSegmente(c); i++) {
      const sg = segment(c, i), pts: number[] = [];
      esantioane(sg.a, sg.b, sg.s, h, pts);
      let px = sg.a.x, py = sg.a.y;
      for (let k = 0; k < pts.length; k += 2) {
        const qx = pts[k]!, qy = pts[k + 1]!, jum = lungime(qx - px, qy - py) / 2;
        const d = distLaSegment((px + qx) / 2, (py + qy) / 2, ax, ay, bx, by);
        const t: [number, number] | null = d > r + jum ? null : d <= r - jum ? [0, 1] : parteInCilindru(px, py, qx, qy, ax, ay, bx, by, r);
        if (t) {
          const x0p = px + (qx - px) * t[0], y0p = py + (qy - py) * t[0], x1p = px + (qx - px) * t[1], y1p = py + (qy - py) * t[1];
          bucati.push(x0p, y0p, x1p, y1p);
          taie = true;
          cuprinde(x0p, y0p, x1p, y1p);
        }
        px = qx; py = qy;
      }
    }
  }
  if (!taie) return null;
  const peInsula = (x: number, y: number): boolean => inRegiune({ x, y }, aproape);
  // Marginea cilindrului: două laturi și două semicercuri (bulge −1: spre înainte, apoi spre înapoi), sau un cerc.
  const L = lungime(bx - ax, by - ay), m: Array<{ a: Punct; b: Punct; s: Segment }> = [];
  if (L > 1e-12) {
    const nx = -(by - ay) / L * r, ny = (bx - ax) / L * r;
    const p1 = { x: ax + nx, y: ay + ny }, p2 = { x: bx + nx, y: by + ny }, p3 = { x: bx - nx, y: by - ny }, p4 = { x: ax - nx, y: ay - ny };
    m.push({ a: p1, b: p2, s: { tip: 'L' } }, { a: p2, b: p3, s: { tip: 'A', bulge: -1 } }, { a: p3, b: p4, s: { tip: 'L' } }, { a: p4, b: p1, s: { tip: 'A', bulge: -1 } });
  } else {
    const p1 = { x: ax + r, y: ay }, p3 = { x: ax - r, y: ay };
    m.push({ a: p1, b: p3, s: { tip: 'A', bulge: 1 } }, { a: p3, b: p1, s: { tip: 'A', bulge: 1 } });
  }
  for (const sg of m) {
    const pts: number[] = [];
    esantioane(sg.a, sg.b, sg.s, h, pts);
    let px = sg.a.x, py = sg.a.y;
    for (let k = 0; k < pts.length; k += 2) {
      const qx = pts[k]!, qy = pts[k + 1]!;
      if (peInsula((px + qx) / 2, (py + qy) / 2)) cuprinde(px, py, qx, qy);
      else bucati.push(px, py, qx, qy);
      px = qx; py = qy;
    }
  }
  return { bucati: Float64Array.from(bucati), cutie: { x0: x0 - 2 * h, y0: y0 - 2 * h, x1: x1 + 2 * h, y1: y1 + 2 * h }, peInsula, pas: h };
}
