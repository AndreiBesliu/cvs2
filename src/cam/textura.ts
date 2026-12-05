/**
 * Textura din freză (ADR 0307, felia 17.A↑a). Pură. Regiunea (contururile închise, citite par-impar) se umple cu rânduri la
 * unghiul θ; pe fiecare interval al unui rând stau scobituri scurte, cu lungimea, suprapunerea și adâncimea la întâmplare, din
 * sămânță. Fiecare scobitură e un drum drept pe rând, cu Z după o formă (arcul: parabola; V-ul: două rampe), de la față până la
 * −d și înapoi la față.
 *
 * - „Înăuntru”: centrul frezei stă în regiunea decalată spre interior cu r(d_max) (`razaTaieturii`), deci tot ce taie stă în
 *   desen; „Centrul pe desen”: în regiunea desenului.
 * - Rândurile: ⌈H / s⌉, la distanța H / n, primul la jumătate de distanță de margine (H, înălțimea regiunii pe direcția lor).
 * - Pe un interval [a, b]: lungimea în [L_min, L_max]; prima, cu faza (1 − u)·L, doar când textura nu e regulată; ultima se
 *   oprește la b, iar un rest sub L_min / 2 se lipește de ea; o scobitură sub L_min / 2 nu se taie; una sub L_min e mai puțin
 *   adâncă, cu d · L / L_min. Suprapunerea cu cea de dinainte, în [0, o_max].
 * - Valorile la întâmplare, în ordinea rândurilor, a intervalelor (de la stânga la dreapta, în rândul rotit) și a scobiturilor,
 *   oricare ar fi sensul de mers: zigzagul doar întoarce rândurile impare.
 * - Drumul: între scobiturile unui interval, la `RIDICARE` deasupra feței (drumul stă deasupra desenului); între intervale, la
 *   Z sigur. O coborâre mai abruptă decât lasă plonjarea merge cu avansul de plonjare (ca la finisarea reliefului, ADR 0313).
 * - O singură trecere: d_max cel mult pasul.
 */
import type { Contur, Punct, Segment, Varf } from '../geom/conturBaza.ts';
import { cerculArcului, numarSegmente, segment } from '../geom/conturBaza.ts';
import { DISTANTA_MINIMA } from '../geom/offset.ts';
import type { Miscare } from '../ir/ir.ts';
import { inaltimeConV, type FormaSculaDoc } from '../model/document.ts';
import { offsetDepartat } from './rest.ts';
import { grupeRegiune } from './vcarve.ts';

export type FormaScobitura = 'arc' | 'v';
export type MargineTextura = 'inauntru' | 'centru';
export type SculaTextura = { readonly diametru: number; readonly forma?: FormaSculaDoc };

export type ParametriTextura = {
  readonly contururi: readonly Contur[];
  readonly scula: SculaTextura;
  /** Adâncimea cea mai mare, d_max (mm). */
  readonly adancime: number;
  /** Adâncimea cea mai mică, d_min (mm), în (0, d_max]. */
  readonly adancimeMin: number;
  /** Pasul pe trecere (mm): d_max cel mult el. */
  readonly pas: number;
  /** Distanța dintre rânduri, s (mm). */
  readonly pasLateral: number;
  /** Unghiul rândurilor (grade, trigonometric, față de axa X). */
  readonly unghi: number;
  readonly lungimeMin: number;
  readonly lungimeMax: number;
  /** Suprapunerea cea mai mare cu scobitura de dinainte, o_max (mm), în [0, L_min). */
  readonly suprapunere: number;
  /** Sămânța (un întreg în [0, 2³²)). */
  readonly samanta: number;
  readonly forma: FormaScobitura;
  readonly margine: MargineTextura;
  readonly avans: number;
  readonly avansPlonjare: number;
  readonly zSigur: number;
};

/** O scobitură, în coordonatele documentului: de la `a` la `b` (în sensul de mers), adâncă de `adancime`, pe rândul `rand`. */
export type Taietura = { readonly rand: number; readonly a: Punct; readonly b: Punct; readonly adancime: number };

export type RezultatTextura =
  | {
    readonly ok: true; readonly miscari: readonly Miscare[]; readonly taieturi: readonly Taietura[];
    readonly avertismente: readonly string[];
    readonly statistici: { readonly randuri: number; readonly intervale: number; readonly taieturi: number };
  }
  | { readonly ok: false; readonly motiv: string };

/** Cât urcă freza deasupra feței între scobiturile unui interval (mm). */
export const RIDICARE = 1;
/** Abaterea scobiturii în arc de la parabolă (mm): N = 2·⌈√(d / ABATERE) / 2⌉ segmente. */
export const ABATERE = 0.005;
/** Câte scobituri poate avea o textură (T23: peste, pasul lateral sau lungimea sunt greșite, nu o lucrare). */
export const TAIETURI_MAXIME = 50_000;

const EPS = 1e-9;
const fix3 = (x: number): string => String(Math.round(x * 1000) / 1000);

/** Raza tăieturii la față, la adâncimea d: cea mai mare rază r a frezei cu h(r) ≤ d, cel mult R. */
export function razaTaieturii(s: SculaTextura, d: number): number {
  const R = s.diametru / 2;
  const f = s.forma;
  if (f?.tip === 'bila') return d >= R ? R : Math.sqrt(2 * R * d - d * d);
  if (f?.tip === 'toroidala') {
    const rho = f.raza;
    return d >= rho ? R : R - rho + Math.sqrt(2 * rho * d - d * d);
  }
  if (f?.tip === 'v') return Math.min(R, (f.varf ?? 0) / 2 + d * Math.tan((f.unghi * Math.PI) / 360));
  return R;
}

/** De ce parametrii nu se pot tăia, sau null. */
function motivParametri(p: ParametriTextura): string | null {
  const f = p.scula.forma;
  if (f?.tip === 'profil') return 'textura nu se face încă cu o freză profilată (profilul desenat)';
  if (!(p.scula.diametru > 0)) return `diametrul frezei trebuie să fie pozitiv (${p.scula.diametru} mm)`;
  if (!(p.adancime > 0) || !Number.isFinite(p.adancime)) return `adâncimea trebuie să fie pozitivă (${p.adancime} mm)`;
  if (!(p.adancimeMin > 0) || p.adancimeMin > p.adancime) {
    return `adâncimea minimă trebuie să fie în (0, ${fix3(p.adancime)}] mm (${p.adancimeMin} mm)`;
  }
  if (!(p.pas > 0)) return `pasul pe trecere trebuie să fie pozitiv (${p.pas} mm)`;
  if (p.adancime > p.pas + EPS) {
    return `textura e o singură trecere: adâncimea ${fix3(p.adancime)} mm trece de pasul pe trecere (${fix3(p.pas)} mm)`;
  }
  if (f?.tip === 'v' && p.adancime > inaltimeConV(p.scula.diametru, f.unghi, f.varf) + EPS) {
    return `adâncimea ${fix3(p.adancime)} mm trece de conul frezei în V`;
  }
  if (!(p.pasLateral > 0) || !Number.isFinite(p.pasLateral)) return `pasul lateral trebuie să fie pozitiv (${p.pasLateral} mm)`;
  if (!(p.lungimeMin > 0) || !(p.lungimeMax >= p.lungimeMin) || !Number.isFinite(p.lungimeMax)) {
    return `lungimea scobiturii: minima pozitivă, maxima cel puțin cât ea (${p.lungimeMin}–${p.lungimeMax} mm)`;
  }
  if (!(p.suprapunere >= 0) || !(p.suprapunere < p.lungimeMin)) {
    return `suprapunerea trebuie să fie în [0, ${fix3(p.lungimeMin)}) mm (${p.suprapunere} mm)`;
  }
  if (!Number.isInteger(p.samanta) || p.samanta < 0 || p.samanta >= 2 ** 32) return `sămânța e un întreg în [0, 2³²) (${p.samanta})`;
  if (!Number.isFinite(p.unghi)) return `unghiul rândurilor trebuie să fie un număr (${p.unghi})`;
  if (!(p.avans > 0) || !(p.avansPlonjare > 0)) return 'avansul și avansul de plonjare trebuie să fie pozitive';
  if (!(p.zSigur > RIDICARE)) return `Z-ul sigur trebuie să fie peste ${RIDICARE} mm (${p.zSigur} mm)`;
  return null;
}

/** Generatorul cu sămânță (mulberry32): doar operații întregi pe 32 de biți, deci același șir pe orice motor. */
function generator(samanta: number): () => number {
  let s = samanta >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Conturul rotit cu −θ (cos, sin ale lui θ): punctele se rotesc, arcele își păstrează bulge-ul. */
function roteste(c: Contur, cs: number, sn: number): Contur {
  const r = (p: Punct): Punct => ({ x: p.x * cs + p.y * sn, y: -p.x * sn + p.y * cs });
  const varfuri: Varf[] = c.varfuri.map((v) => {
    const s: Segment = v.s.tip === 'C' ? { tip: 'C', c1: r(v.s.c1), c2: r(v.s.c2) } : v.s;
    return { p: r(v.p), s };
  });
  return { inchis: c.inchis, varfuri };
}

const peCubica = (a: Punct, c1: Punct, c2: Punct, b: Punct, t: number): Punct => {
  const u = 1 - t;
  return {
    x: u * u * u * a.x + 3 * u * u * t * c1.x + 3 * u * t * t * c2.x + t * t * t * b.x,
    y: u * u * u * a.y + 3 * u * u * t * c1.y + 3 * u * t * t * c2.y + t * t * t * b.y,
  };
};

/** Rădăcinile din (0, 1) ale derivatei unei coordonate a cubicei (unde își schimbă sensul). */
function intoarceri(p0: number, p1: number, p2: number, p3: number): number[] {
  const a = -p0 + 3 * p1 - 3 * p2 + p3, b = 2 * (p0 - 2 * p1 + p2), c = p1 - p0;
  const r: number[] = [];
  if (Math.abs(a) < 1e-15) { if (Math.abs(b) > 1e-15) r.push(-c / b); } else {
    const D = b * b - 4 * a * c;
    if (D >= 0) { const q = Math.sqrt(D); r.push((-b - q) / (2 * a), (-b + q) / (2 * a)); }
  }
  return r.filter((t) => t > 0 && t < 1).sort((u, v) => u - v);
}

/**
 * Abscisele în care conturul taie dreapta orizontală y, cu regula semideschisă a lui `inRegiune` (un capăt contează o dată):
 * linia exact, arcul pe cercul lui, cubica prin înjumătățire pe bucățile ei monotone pe Y.
 */
function abscise(c: Contur, y: number, out: number[]): void {
  for (let i = 0; i < numarSegmente(c); i++) {
    const { a, b, s } = segment(c, i);
    if (s.tip === 'L' || (s.tip === 'A' && !(Math.abs(s.bulge) > 1e-12))) {
      if ((a.y > y) !== (b.y > y)) out.push(a.x + ((y - a.y) * (b.x - a.x)) / (b.y - a.y));
    } else if (s.tip === 'A') {
      // Pe bucățile monotone pe Y (rupte în vârful și în fundul cercului), cu regula semideschisă a liniei: un capăt aflat
      // exact pe rând contează o singură dată. Înainte, unghiul primea ambele capete, deci un rând prin capetele unui cerc
      // din două semicercuri avea abscisele dublate și rămânea netăiat (recenzia 47550282349).
      const k = cerculArcului(a, b, s.bulge);
      const doiPi = 2 * Math.PI, sens = k.baleiaj >= 0 ? 1 : -1, tot = Math.abs(k.baleiaj);
      const rel = (u: number): number => (((sens * (u - k.start)) % doiPi) + doiPi) % doiPi;
      const pct: { u: number; p: Punct }[] = [{ u: 0, p: a }, { u: tot, p: b }];
      for (const u of [Math.PI / 2, -Math.PI / 2]) {
        const r = rel(u);
        if (r > 0 && r < tot) pct.push({ u: r, p: { x: k.centru.x, y: k.centru.y + k.raza * Math.sin(u) } });
      }
      pct.sort((p, q) => p.u - q.u);
      for (let j = 0; j + 1 < pct.length; j++) {
        const p0 = pct[j]!, p1 = pct[j + 1]!;
        if ((p0.p.y > y) === (p1.p.y > y)) continue;
        if (p0.p.y === y) { out.push(p0.p.x); continue; }
        if (p1.p.y === y) { out.push(p1.p.x); continue; }
        const h = y - k.centru.y, w = Math.sqrt(Math.max(0, k.raza * k.raza - h * h));
        out.push(Math.cos(k.start + (sens * (p0.u + p1.u)) / 2) >= 0 ? k.centru.x + w : k.centru.x - w);
      }
    } else {
      const ts = [0, ...intoarceri(a.y, s.c1.y, s.c2.y, b.y), 1];
      for (let j = 0; j + 1 < ts.length; j++) {
        let t0 = ts[j]!, t1 = ts[j + 1]!;
        const sus0 = peCubica(a, s.c1, s.c2, b, t0).y > y;
        if (sus0 === (peCubica(a, s.c1, s.c2, b, t1).y > y)) continue;
        for (let it = 0; it < 64 && t1 - t0 > 0; it++) {
          const tm = (t0 + t1) / 2;
          if (tm === t0 || tm === t1) break;
          if ((peCubica(a, s.c1, s.c2, b, tm).y > y) === sus0) t0 = tm; else t1 = tm;
        }
        out.push(peCubica(a, s.c1, s.c2, b, (t0 + t1) / 2).x);
      }
    }
  }
}

/** Marginile pe Y ale conturului (vârfurile, capetele cercurilor arcelor și cubicele pe bucăți monotone). */
function marginiY(c: Contur, m: { lo: number; hi: number }): void {
  for (let i = 0; i < numarSegmente(c); i++) {
    const { a, b, s } = segment(c, i);
    const ia = (y: number) => { if (y < m.lo) m.lo = y; if (y > m.hi) m.hi = y; };
    ia(a.y); ia(b.y);
    if (s.tip === 'A' && Math.abs(s.bulge) > 1e-12) {
      const k = cerculArcului(a, b, s.bulge);
      const doiPi = 2 * Math.PI;
      for (const u of [Math.PI / 2, -Math.PI / 2]) {
        const rel = k.baleiaj >= 0 ? (((u - k.start) % doiPi) + doiPi) % doiPi : (((k.start - u) % doiPi) + doiPi) % doiPi;
        if (rel <= Math.abs(k.baleiaj)) ia(k.centru.y + k.raza * Math.sin(u));
      }
    } else if (s.tip === 'C') {
      for (const t of intoarceri(a.y, s.c1.y, s.c2.y, b.y)) ia(peCubica(a, s.c1, s.c2, b, t).y);
    }
  }
}

/** Scobiturile unui interval [a, b], în rândul rotit: [început, sfârșit, adâncime], de la stânga la dreapta. */
function scobituri(a: number, b: number, p: ParametriTextura, aleator: () => number, regulata: boolean): [number, number, number][] {
  const rez: [number, number, number][] = [];
  const { lungimeMin: Lmin, lungimeMax: Lmax } = p;
  let s = a, prima = true;
  while (s < b - EPS) {
    let L = Lmin + (Lmax - Lmin) * aleator();
    if (prima && !regulata) L *= 1 - aleator();
    prima = false;
    let e = Math.min(s + L, b);
    if (e < b && b - e < Lmin / 2 - EPS) e = b;
    const lung = e - s;
    const d = (p.adancimeMin + (p.adancime - p.adancimeMin) * aleator()) * (lung >= Lmin - EPS ? 1 : lung / Lmin);
    if (lung >= Lmin / 2 - EPS) rez.push([s, e, d]);
    if (e >= b) break;
    s = Math.max(a, e - p.suprapunere * aleator());
  }
  return rez;
}

/** Textura: rândurile, scobiturile și drumul frezei. */
export function traseuTextura(p: ParametriTextura): RezultatTextura {
  const inchise = p.contururi.filter((c) => c.inchis && c.varfuri.length >= 2);
  if (inchise.length === 0) return { ok: false, motiv: 'textura cere cel puțin un contur închis' };
  const m0 = motivParametri(p);
  if (m0) return { ok: false, motiv: m0 };

  // Regiunea în care stă centrul frezei.
  const avertismente: string[] = [];
  let contururi: Contur[] = [];
  const raza = p.margine === 'inauntru' ? razaTaieturii(p.scula, p.adancime) : 0;
  for (const g of grupeRegiune(inchise)) {
    if (raza < DISTANTA_MINIMA) { contururi.push(g.exterior, ...g.gauri); continue; }
    const o = offsetDepartat(g, raza);
    if (!o.ok) {
      if (o.motiv.startsWith('scula nu încape')) { avertismente.push(`freza nu încape într-o parte a desenului, la ${fix3(raza)} mm de margine`); continue; }
      return { ok: false, motiv: `regiunea texturii: ${o.motiv}` };
    }
    for (const r of o.regiuni) contururi.push(r.exterior, ...r.gauri);
  }
  if (contururi.length === 0) return { ok: false, motiv: `freza nu încape în desen, cu toată tăietura înăuntru (raza ${fix3(raza)} mm la față)` };

  // Rândul rotit: x pe direcția rândurilor, y peste ele.
  const th = (p.unghi * Math.PI) / 180, cs = Math.cos(th), sn = Math.sin(th);
  contururi = contururi.map((c) => roteste(c, cs, sn));
  const mY = { lo: Infinity, hi: -Infinity };
  for (const c of contururi) marginiY(c, mY);
  const H = mY.hi - mY.lo;
  const n = Math.max(1, Math.ceil(H / p.pasLateral - EPS));
  const dist = H / n;
  const regulata = p.lungimeMin === p.lungimeMax && p.suprapunere === 0 && p.adancimeMin === p.adancime;
  const aleator = generator(p.samanta);

  const randuri: { y: number; intervale: [number, number, number][][] }[] = [];
  let numar = 0, intervale = 0;
  for (let k = 0; k < n; k++) {
    const y = mY.lo + (k + 0.5) * dist;
    const xs: number[] = [];
    for (const c of contururi) abscise(c, y, xs);
    xs.sort((u, v) => u - v);
    const ale: [number, number, number][][] = [];
    for (let i = 0; i + 1 < xs.length; i += 2) {
      const a = xs[i]!, b = xs[i + 1]!;
      if (!(b - a > EPS)) continue;
      const sc = scobituri(a, b, p, aleator, regulata);
      if (sc.length === 0) continue;
      ale.push(sc);
      intervale++;
      numar += sc.length;
      if (numar > TAIETURI_MAXIME) {
        return { ok: false, motiv: `textura ar avea peste ${TAIETURI_MAXIME} de scobituri: pasul lateral sau lungimea sunt prea mici` };
      }
    }
    randuri.push({ y, intervale: ale });
  }
  if (numar === 0) return { ok: false, motiv: 'nicio scobitură nu încape în desen' };

  // Drumul. Înapoi în coordonatele documentului: (x, y) rotit cu +θ.
  const lume = (x: number, y: number): Punct => ({ x: x * cs - y * sn, y: x * sn + y * cs });
  const m: Miscare[] = [];
  const taieturi: Taietura[] = [];
  let z = p.zSigur;
  let cx = NaN, cy = NaN;
  const taie = (q: Punct, nz: number) => {
    const dz = z - nz, l = Math.hypot(q.x - cx, q.y - cy, dz);
    const avans = dz > EPS && (p.avans * dz) / l > p.avansPlonjare ? p.avansPlonjare : p.avans;
    m.push({ tip: 'taiere', la: { X: q.x, Y: q.y, Z: nz }, avans });
    cx = q.x; cy = q.y; z = nz;
  };
  randuri.forEach((r, k) => {
    const invers = k % 2 === 1;
    const ints = invers ? [...r.intervale].reverse() : r.intervale;
    for (const sc of ints) {
      const ordine = invers ? [...sc].reverse() : sc;
      let primaInInterval = true;
      for (const [s0, e0, d] of ordine) {
        const [x0, x1] = invers ? [e0, s0] : [s0, e0];
        const A = lume(x0, r.y), B = lume(x1, r.y);
        if (primaInInterval) {
          if (z < p.zSigur) m.push({ tip: 'rapida', la: { Z: p.zSigur } });
          m.push({ tip: 'rapida', la: { X: A.x, Y: A.y } });
          m.push({ tip: 'rapida', la: { Z: RIDICARE } });
          primaInInterval = false;
        } else {
          m.push({ tip: 'rapida', la: { Z: RIDICARE } });
          m.push({ tip: 'rapida', la: { X: A.x, Y: A.y } });
        }
        cx = A.x; cy = A.y; z = RIDICARE;
        m.push({ tip: 'taiere', la: { Z: 0 }, avans: p.avansPlonjare });
        z = 0;
        if (p.forma === 'v') {
          taie(lume((x0 + x1) / 2, r.y), -d);
          taie(B, 0);
        } else {
          const N = 2 * Math.ceil(Math.sqrt(d / ABATERE) / 2);
          for (let j = 1; j <= N; j++) {
            const u = j / N;
            taie(j === N ? B : lume(x0 + (x1 - x0) * u, r.y), j === N ? 0 : -4 * d * u * (1 - u));
          }
        }
        taieturi.push({ rand: k, a: A, b: B, adancime: d });
      }
      m.push({ tip: 'rapida', la: { Z: p.zSigur } });
      z = p.zSigur;
    }
  });
  return { ok: true, miscari: m, taieturi, avertismente, statistici: { randuri: n, intervale, taieturi: numar } };
}
