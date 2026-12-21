/**
 * Chenarul vectorial (ADR 0187, felia 10.8↑a-1), pur: un motiv de latură repetat de-a lungul unui contur, umplut exact pe
 * fiecare latură dintre colțuri, cu un motiv de colț (opțional) la colțuri.
 *
 * - **Laturile:** conturul se rupe în colțurile lui (vârfurile unde tangenta se rotește cu peste `unghiColt` grade); un contur
 *   închis fără colțuri e o singură latură, fără cusătură. Pe o cale deschisă, capetele nu sunt colțuri.
 * - **Partea:** conturul se parcurge așa încât partea aleasă să fie mereu în stânga (închis: înăuntru = sens trigonometric,
 *   în afară = invers; deschis: înăuntru = stânga, în afară = dreapta, deci calea întoarsă); așa motivul nu iese oglindit.
 *   Baza motivului (marginea lui de jos) stă pe contur, depărtată cu `decalaj`; la „centru”, mijlocul lui pe înălțime.
 * - **Numărul pe latură:** `intins`, cel mai apropiat număr întreg, cu motivele întinse sau strânse pe lungime ca să umple
 *   latura exact (cel mult ±50 %); `latime`, lățimea păstrată, cu golul împărțit egal (jumătate la fiecare capăt al motivului);
 *   `ales`, numărul dat, întinse ca la `intins`.
 * - **Îndoit** (implicit): fiecare motiv trece prin harta pe normală a laturii, P = C(u) + v · n(u), cu u pe lungime și v pe
 *   înălțime; ∂P/∂x = s · (1 − v · κ) · T, ∂P/∂y = n. Unde 1 − v · κ ajunge la 0 (raza de curbură cât înălțimea, pe partea
 *   dinăuntru a curbei), coloanele s-ar încrucișa: refuz (`pliu`). **Rigid:** motivul se rotește după tangenta din mijlocul
 *   lui și se întinde pe lungime cu același factor.
 * - **Colțurile:** motivul de colț e desenat pentru un colț drept: la 90° stă ca latura de dinainte (susul pe normala ei), la
 *   alt unghi φ rotit cu (φ ∓ 90°) / 2, deci diagonala lui rămâne pe bisectoare; centrul, la `decalaj` + jumătate din
 *   înălțimea lui de ambele laturi (la „centru”, în vârf); laturile pornesc de la marginea lui (proiecția cutiei lui pe
 *   latură, dacă intră peste ea).
 *   Fără motiv de colț (10.8↑a-3), laturile se întâlnesc în colț: fiecare latură se prelungește drept dincolo de vârf cât
 *   cere banda (cu −min(v · tan(φ / 2)) pe înălțimea motivului, φ cotitura; înăuntru, cu banda depărtată, se scurtează),
 *   motivele se așază pe lungimea astfel prelungită,
 *   iar motivele de capăt se taie pe bisectoarea colțului (dreapta prin vârf și prin punctul de teșitură al benzii): în
 *   afară, colțul se umple ca o teșitură; înăuntru, suprapunerea pleacă. Un motiv rămas întreg dincolo de bisectoare pleacă.
 *
 * Curbele ies prin `anvelopaContur` (linii și cubice Hermite sub toleranță), deci rigidul și colțurile, prin hărți afine.
 */
import { arieCuSemn, inverseaza, numarSegmente, segment, type Contur, type Punct } from '../geom/contur.ts';
import { cutieContur, type Cutie } from '../geom/cutie.ts';
import { derivataPe, punctPe, type Seg } from '../geom/segPunct.ts';
import { anvelopaContur, curburaPe, ghidDinSegmente, laLungime, lungimiImbinari, tangentaCapat, type Ghid, type Harta, type StareAnvelopa } from './anvelopa.ts';
import type { VarfDoc } from './document.ts';

export type FormaChenar = 'indoit' | 'rigid';
export type NumarChenar = { readonly fel: 'intins' } | { readonly fel: 'latime' } | { readonly fel: 'ales'; readonly n: number };
/** Pe o cale deschisă, `inauntru` e stânga (în sensul căii), `afara` dreapta. */
export type ParteChenar = 'centru' | 'inauntru' | 'afara';

export type OptiuniChenar = {
  readonly forma: FormaChenar;
  readonly numar: NumarChenar;
  readonly parte: ParteChenar;
  /** Distanța bazei motivului de contur (mm, ≥ 0). */
  readonly decalaj: number;
  /** Peste câte grade se rotește tangenta într-un vârf ca vârful să fie colț (0 < unghi < 180). */
  readonly unghiColt: number;
  /** Abaterea curbelor ieșite față de harta exactă (mm). */
  readonly toleranta: number;
};

export const OPTIUNI_CHENAR: OptiuniChenar = { forma: 'indoit', numar: { fel: 'intins' }, parte: 'afara', decalaj: 0, unghiColt: 30, toleranta: 0.01 };

/** Cel mult atâtea motive (de latură și de colț) într-un chenar; peste, refuz (`prea-multe`). */
export const MOTIVE_MAXIME = 5000;
/** Cât se poate întinde sau strânge un motiv pe lungime (`intins`, `ales`): factorul în [1 − x, 1 + x]. */
export const INTINDERE_MAXIMA = 0.5;
/** Cel mult atâtea motive cerute pe o latură (`ales`). */
export const NUMAR_MAXIM = 1000;

/**
 * De ce chenarul nu se poate face: conturul gol sau fără lungime (`contur`); motivul gol sau fără lățime (`motiv`); o latură
 * mai scurtă decât un motiv, cu lățimea păstrată (`motiv-lat`); motivele ar trebui întinse peste ±50 % (`intindere`); un număr
 * cerut greșit (`numar`); coloanele s-ar încrucișa pe o curbă strânsă (`pliu`); cu motivul îndoit, un vârf al conturului sub
 * unghiul colțurilor ar lăsa un gol sau o suprapunere peste toleranță (`varf`: coboară unghiul colțurilor, ca vârful să fie
 * colț, sau alege rigid); motivele de colț nu lasă loc laturii dintre
 * ele, sau colțul se întoarce pe sine (`colt`); prea multe motive sau segmente (`prea-multe`); opțiunile greșite (`optiuni`).
 * Garda de la capăt (10.8↑a-5): o curbă ieșită peste toleranță față de harta exactă (`abatere`), sau un motiv care iese din
 * banda laturii lui ori ajunge mai aproape de contur decât înălțimea lui, adică peste banda altei laturi (`banda`: de
 * pildă, înăuntru, o bandă mai înaltă decât jumătate din lățimea conturului). Orice caz rămas devine refuz, nu un desen stricat.
 */
export type MotivChenar =
  | 'contur' | 'motiv' | 'motiv-lat' | 'intindere' | 'numar' | 'pliu' | 'varf' | 'colt' | 'prea-multe' | 'optiuni' | 'abatere' | 'banda';

export type FormaIesita = { readonly inchis: boolean; readonly varfuri: VarfDoc[] };

export type RezultatChenar =
  | {
    readonly ok: true;
    /** Motivele de latură, câte o listă de forme pe motiv (formele motivului, în ordinea lor), latură cu latură. */
    readonly laturi: ReadonlyArray<ReadonlyArray<readonly FormaIesita[]>>;
    /** Motivele de colț, câte o listă de forme pe colț. */
    readonly colturi: ReadonlyArray<readonly FormaIesita[]>;
    /** Câte motive pe fiecare latură și factorul lor pe lungime. */
    readonly numere: ReadonlyArray<{ readonly n: number; readonly s: number; readonly lungime: number }>;
    readonly abatere: number;
  }
  | { readonly ok: false; readonly motiv: MotivChenar };

type P = Punct;
const dot = (a: P, b: P): number => a.x * b.x + a.y * b.y;
const cruce = (a: P, b: P): number => a.x * b.y - a.y * b.x;
const unit = (a: P): P => { const l = Math.hypot(a.x, a.y); return l > 0 ? { x: a.x / l, y: a.y / l } : { x: 1, y: 0 }; };

function cutieForme(forme: readonly Contur[]): Cutie | null {
  let k: Cutie | null = null;
  for (const c of forme) {
    if (numarSegmente(c) === 0 && c.varfuri.length < 2) continue;
    const q = cutieContur(c);
    k = k ? { minX: Math.min(k.minX, q.minX), minY: Math.min(k.minY, q.minY), maxX: Math.max(k.maxX, q.maxX), maxY: Math.max(k.maxY, q.maxY) } : q;
  }
  return k;
}

/** Conturul parcurs cu partea aleasă în stânga. */
function orientat(c: Contur, parte: ParteChenar): Contur {
  if (c.inchis) {
    const a = arieCuSemn(c);
    if (parte === 'inauntru') return a < 0 ? inverseaza(c) : c;
    // La „centru”, ca în afară: decalajul pozitiv depărtează motivul spre exterior, oricum ar fi desenat conturul.
    return a > 0 ? inverseaza(c) : c;
  }
  return parte === 'afara' ? inverseaza(c) : c;
}

type Colt = { readonly varf: number; readonly ti: P; readonly to: P };

/** Derivata a doua a unei cubice la t. */
function derivata2Cubica(g: Seg, t: number): P {
  if (g.s.tip !== 'C') return { x: 0, y: 0 };
  const { c1, c2 } = g.s, u = 1 - t;
  return { x: 6 * u * (c2.x - 2 * c1.x + g.a.x) + 6 * t * (g.b.x - 2 * c2.x + c1.x), y: 6 * u * (c2.y - 2 * c1.y + g.a.y) + 6 * t * (g.b.y - 2 * c2.y + c1.y) };
}

/** Lungimea derivatei cubicei la t. */
function vitezaCubica(g: Seg, t: number): number { const d = derivataPe(g, t); return Math.hypot(d.x, d.y); }

/** Cubica [t0, t1] a unui segment cubic (de Casteljau). */
function subCubica(g: Seg, t0: number, t1: number): Seg {
  if (g.s.tip !== 'C') return g;
  const l = (a: P, b: P, t: number): P => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
  const imparte = (q: [P, P, P, P], t: number): [[P, P, P, P], [P, P, P, P]] => {
    const [p0, p1, p2, p3] = q;
    const a = l(p0, p1, t), b = l(p1, p2, t), cc = l(p2, p3, t), d = l(a, b, t), e = l(b, cc, t), f = l(d, e, t);
    return [[p0, a, d, f], [f, e, cc, p3]];
  };
  let q: [P, P, P, P] = [g.a, g.s.c1, g.s.c2, g.b];
  q = imparte(q, t1)[0];
  if (t0 > 0) q = imparte(q, t0 / t1)[1];
  return { a: q[0], b: q[3], s: { tip: 'C', c1: q[1], c2: q[2] } };
}

/**
 * Capetele retrase ale unei cubice (viteza în capăt sub 1e-3 din poligonul de control): bucata de lângă capăt, [0, t] sau
 * [1 − t, 1], devine coarda ei, cu t cel mai mare (cel mult ½) pentru care unghiul dintre coardă și tangenta din t ori
 * depărtarea curbei de coardă, înmulțite cu înălțimea benzii, rămân sub `eps`. Celelalte segmente rămân cum sunt.
 */
function capeteRetrase(g: Seg, vabs: number, eps: number): Seg[] {
  if (g.s.tip !== 'C') return [g];
  const { c1, c2 } = g.s;
  const poli = Math.hypot(c1.x - g.a.x, c1.y - g.a.y) + Math.hypot(c2.x - c1.x, c2.y - c1.y) + Math.hypot(g.b.x - c2.x, g.b.y - c2.y);
  if (!(poli > 0)) return [g];
  const retras0 = vitezaCubica(g, 0) < 1e-3 * poli, retras1 = vitezaCubica(g, 1) < 1e-3 * poli;
  if (!retras0 && !retras1) return [g];
  // Cât strică înlocuirea bucății [0, t] (sau, oglindit, [1 − t, 1]) cu coarda ei.
  const eroare = (t: number, laSfarsit: boolean): number => {
    const ta = laSfarsit ? 1 - t : 0, tb = laSfarsit ? 1 : t;
    const A = punctPe(g, ta), B = punctPe(g, tb);
    const cx = B.x - A.x, cy = B.y - A.y, lc = Math.hypot(cx, cy);
    if (!(lc > 0)) return Infinity;
    let sag = 0;
    for (let k = 1; k < 8; k++) { const q = punctPe(g, ta + ((tb - ta) * k) / 8); sag = Math.max(sag, Math.abs((q.x - A.x) * cy - (q.y - A.y) * cx) / lc); }
    const d = derivataPe(g, laSfarsit ? ta : tb), ld = Math.hypot(d.x, d.y);
    if (!(ld > 0)) return Infinity;
    const alfa = Math.abs(Math.atan2(cx * d.y - cy * d.x, cx * d.x + cy * d.y));
    return Math.max(sag, vabs * alfa);
  };
  const cauta = (laSfarsit: boolean): number => {
    if (eroare(0.5, laSfarsit) <= eps) return 0.5;
    let lo = 0, hi = 0.5;
    for (let it = 0; it < 60; it++) { const mid = (lo + hi) / 2; if (eroare(mid, laSfarsit) <= eps) lo = mid; else hi = mid; }
    return lo;
  };
  // Lângă capătul retras, partea dinăuntru a curbei s-ar plia (raza de curbură sub înălțimea benzii, ca √t): coarda se
  // întinde și peste ea, până unde |κ| · |v| ≤ 0,9, dacă abaterea rămâne sub dublul pragului (altfel, refuzul `pliu`).
  const curbura = (t: number): number => {
    const d = derivataPe(g, t), dd = derivata2Cubica(g, t), l = Math.hypot(d.x, d.y);
    return l > 0 ? Math.abs(d.x * dd.y - d.y * dd.x) / (l * l * l) : Infinity;
  };
  const pliuPana = (laSfarsit: boolean): number => {
    const k = (t: number): number => vabs * curbura(laSfarsit ? 1 - t : t);
    if (k(0.5) > 0.9) return 0;
    let lo = 0, hi = 0.5;
    for (let it = 0; it < 60; it++) { const mid = (lo + hi) / 2; if (k(mid) <= 0.9) hi = mid; else lo = mid; }
    return hi;
  };
  const lung = (laSfarsit: boolean): number => {
    const tA = cauta(laSfarsit), tK = pliuPana(laSfarsit);
    return tK > tA && eroare(tK, laSfarsit) <= 2 * eps ? tK : tA;
  };
  const t0 = retras0 ? lung(false) : 0, t1 = retras1 ? lung(true) : 0;
  const rez: Seg[] = [];
  const linie = (a: P, b: P): Seg => ({ a, b, s: { tip: 'L' } });
  const p0 = punctPe(g, t0), p1 = punctPe(g, 1 - t1);
  if (t0 > 0) rez.push(linie(g.a, p0));
  if (1 - t1 > t0) rez.push({ ...subCubica(g, t0, 1 - t1), a: t0 > 0 ? p0 : g.a, b: t1 > 0 ? p1 : g.b });
  if (t1 > 0) rez.push(linie(p1, g.b));
  return rez.filter((x) => !faraLungime(x));
}

const FARA_LUNGIME = 1e-9;
function faraLungime(g: Seg): boolean {
  const d = (q: P): number => Math.hypot(q.x - g.a.x, q.y - g.a.y);
  if (d(g.b) > FARA_LUNGIME) return false;
  if (g.s.tip === 'C') return d(g.s.c1) <= FARA_LUNGIME && d(g.s.c2) <= FARA_LUNGIME;
  return true;
}

function colturi(c: Contur, segs: readonly Seg[], unghi: number): Colt[] {
  const m = segs.length, rez: Colt[] = [];
  const prag = (unghi * Math.PI) / 180;
  for (let j = c.inchis ? 0 : 1; j < m; j++) {
    const a = segs[(j - 1 + m) % m] as Seg, b = segs[j] as Seg;
    const ti = tangentaCapat(a, 1), to = tangentaCapat(b, 0);
    if (Math.abs(Math.atan2(cruce(ti, to), dot(ti, to))) > prag) rez.push({ varf: j, ti, to });
  }
  return rez;
}

const afina = (o: P, ex: P, ey: P, x0: number, y0: number): Harta => ({
  rupturiX: [],
  la: (q) => ({ p: { x: o.x + (q.x - x0) * ex.x + (q.y - y0) * ey.x, y: o.y + (q.x - x0) * ex.y + (q.y - y0) * ey.y }, dx: ex, dy: ey }),
});

function treceForme(forme: readonly Contur[], H: Harta, tol: number, st: StareAnvelopa): FormaIesita[] | 'prea-multe' | null {
  const rez: FormaIesita[] = [];
  for (const c of forme) {
    if (numarSegmente(c) === 0) continue;
    const v = anvelopaContur(c, H, tol, st);
    if (v === 'prea-multe' || v === null) return v;
    rez.push({ inchis: c.inchis, varfuri: v });
  }
  return rez;
}

/** Punctul, tangenta și curbura la lungimea u pe latură; în afara ei, pe prelungirea dreaptă din capăt. */
function colPe(G: Ghid, u: number): { readonly p: P; readonly t: P; readonly kappa: number } {
  if (u < 0) {
    const c = laLungime(G, 0);
    return { p: { x: c.p.x + u * c.t.x, y: c.p.y + u * c.t.y }, t: c.t, kappa: 0 };
  }
  if (u > G.lungime) {
    const c = laLungime(G, G.lungime), d = u - G.lungime;
    return { p: { x: c.p.x + d * c.t.x, y: c.p.y + d * c.t.y }, t: c.t, kappa: 0 };
  }
  return laLungime(G, u);
}

/** Bisectoarea unui colț fără motiv (exportată pentru probe): dreapta prin V, cu direcția m; se păstrează partea cu semn · (m × (p − V)) ≥ 0. */
export type Bisectoare = { readonly V: P; readonly m: P; readonly semn: number; /** Cât se întinde tăietura pe lungime, de o parte și de alta a vârfului (|v| · |tan(φ / 2)|). */ readonly raza: number };

type Bucata = { readonly a: P; readonly b: P; readonly c1?: P; readonly c2?: P };
const EPS_TAIERE = 1e-9;

function lerp(a: P, b: P, t: number): P { return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }; }

/** Bucata [t0, t1] a unui segment (linie sau cubică), prin de Casteljau. */
function subBucata(g: Bucata, t0: number, t1: number): Bucata {
  if (!g.c1 || !g.c2) return { a: lerp(g.a, g.b, t0), b: lerp(g.a, g.b, t1) };
  const imparte = (q: [P, P, P, P], t: number): [[P, P, P, P], [P, P, P, P]] => {
    const [p0, p1, p2, p3] = q;
    const a = lerp(p0, p1, t), b = lerp(p1, p2, t), c = lerp(p2, p3, t), d = lerp(a, b, t), e = lerp(b, c, t), f = lerp(d, e, t);
    return [[p0, a, d, f], [f, e, c, p3]];
  };
  let q: [P, P, P, P] = [g.a, g.c1, g.c2, g.b];
  q = imparte(q, t1)[0];
  if (t0 > 0) q = imparte(q, t0 / t1)[1];
  return { a: q[0], c1: q[1], c2: q[2], b: q[3] };
}

function punctBucata(g: Bucata, t: number): P {
  if (!g.c1 || !g.c2) return lerp(g.a, g.b, t);
  const u = 1 - t;
  return {
    x: u * u * u * g.a.x + 3 * u * u * t * g.c1.x + 3 * u * t * t * g.c2.x + t * t * t * g.b.x,
    y: u * u * u * g.a.y + 3 * u * u * t * g.c1.y + 3 * u * t * t * g.c2.y + t * t * t * g.b.y,
  };
}

/**
 * Taie formele unui motiv (linii și cubice, cum ies din `anvelopaContur`) cu semiplanul păstrat al bisectoarei. O formă
 * închisă se închide la loc pe bisectoare: punctele de trecere, ordonate pe dreaptă, se leagă două câte două (o curbă simplă
 * intră și iese alternativ). Un punct pe dreaptă (sub 1e-9 mm) e păstrat, de ambele părți. `null`: trecerile nu se împerechează.
 */
export function taieForme(forme: readonly FormaIesita[], bi0: Bisectoare): FormaIesita[] | null {
  const bi = { ...bi0, m: unit(bi0.m) };
  const g = (p: P): number => bi.semn * cruce(bi.m, { x: p.x - bi.V.x, y: p.y - bi.V.y });
  const pastrat = (p: P): boolean => g(p) >= -EPS_TAIERE;
  const peDreapta = (p: P): P => { const l = dot(bi.m, { x: p.x - bi.V.x, y: p.y - bi.V.y }); return { x: bi.V.x + l * bi.m.x, y: bi.V.y + l * bi.m.y }; };
  const rez: FormaIesita[] = [];
  for (const f of forme) {
    const v = f.varfuri, n = v.length;
    const ns = f.inchis ? n : n - 1;
    if (ns < 1) continue;
    // Bucățile, fiecare de o singură parte, cu punctele de trecere între ele.
    type Piesa = { readonly b: Bucata; readonly tine: boolean };
    const piese: Piesa[] = [];
    let toatePastrate = true, niciuna = true;
    for (let i = 0; i < ns; i++) {
      const a = (v[i] as VarfDoc).p, b = (v[(i + 1) % n] as VarfDoc).p, sd = (v[i] as VarfDoc).s;
      if (sd.tip === 'A') return null;
      const seg: Bucata = sd.tip === 'C' ? { a, b, c1: sd.c1, c2: sd.c2 } : { a, b };
      const N = sd.tip === 'C' ? 48 : 1;
      const radacini: number[] = [];
      let tPrec = 0, sPrec = pastrat(a);
      for (let k = 1; k <= N; k++) {
        const t = k / N, sk = pastrat(punctBucata(seg, t));
        if (sk !== sPrec) {
          let lo = tPrec, hi = t;
          for (let it = 0; it < 60; it++) { const mid = (lo + hi) / 2; if (pastrat(punctBucata(seg, mid)) === sPrec) lo = mid; else hi = mid; }
          radacini.push(sPrec ? lo : hi);
        }
        tPrec = t; sPrec = sk;
      }
      const ts = [0, ...radacini, 1];
      for (let k = 0; k + 1 < ts.length; k++) {
        let b0 = subBucata(seg, ts[k] as number, ts[k + 1] as number);
        // Punctele de trecere se pun exact pe dreaptă (bisecția le lasă la sub 1e-9 mm de ea).
        if (k > 0) b0 = { ...b0, a: peDreapta(b0.a) };
        if (k + 2 < ts.length) b0 = { ...b0, b: peDreapta(b0.b) };
        const tine = pastrat(punctBucata(b0, 0.5));
        if (tine) niciuna = false; else toatePastrate = false;
        piese.push({ b: b0, tine });
      }
    }
    if (toatePastrate) { rez.push(f); continue; }
    if (niciuna) continue;
    const varfuriDin = (bs: readonly Bucata[]): VarfDoc[] => bs.map((b) => ({ p: { x: b.a.x, y: b.a.y }, s: b.c1 && b.c2 ? { tip: 'C', c1: { x: b.c1.x, y: b.c1.y }, c2: { x: b.c2.x, y: b.c2.y } } : { tip: 'L' } }));
    const lungimeMica = (b: Bucata): boolean => Math.hypot(b.b.x - b.a.x, b.b.y - b.a.y) < 1e-12 && (!b.c1 || Math.hypot(b.c1.x - b.a.x, b.c1.y - b.a.y) < 1e-12);
    if (!f.inchis) {
      let run: Bucata[] = [];
      const inchide = (): void => {
        const bs = run.filter((b) => !lungimeMica(b));
        if (bs.length > 0) { const u = bs[bs.length - 1] as Bucata; rez.push({ inchis: false, varfuri: [...varfuriDin(bs), { p: { x: u.b.x, y: u.b.y }, s: { tip: 'L' } }] }); }
        run = [];
      };
      for (const q of piese) { if (q.tine) run.push(q.b); else inchide(); }
      inchide();
      continue;
    }
    // Închis: rotit ca să înceapă cu o bucată păstrată, de după una aruncată.
    const k0 = piese.findIndex((q, i) => q.tine && !(piese[(i - 1 + piese.length) % piese.length] as Piesa).tine);
    const rot = [...piese.slice(k0), ...piese.slice(0, k0)];
    const runs: Bucata[][] = [];
    let cur: Bucata[] | null = null;
    for (const q of rot) {
      if (q.tine) { if (!cur) { cur = []; runs.push(cur); } cur.push(q.b); } else cur = null;
    }
    // Fiecare rulare intră și iese pe dreaptă; cele fără lungime (o atingere) pleacă.
    const bune = runs.map((r) => r.filter((b) => !lungimeMica(b))).filter((r) => r.length > 0);
    const lam = (p: P): number => dot(bi.m, { x: p.x - bi.V.x, y: p.y - bi.V.y });
    type Trec = { readonly run: number; readonly intrare: boolean; readonly l: number };
    const trec: Trec[] = [];
    bune.forEach((r, i) => { trec.push({ run: i, intrare: true, l: lam((r[0] as Bucata).a) }, { run: i, intrare: false, l: lam((r[r.length - 1] as Bucata).b) }); });
    if (trec.length % 2 !== 0) return null;
    const ord = [...trec].sort((x, y) => x.l - y.l);
    // Ieșirea unei rulări se leagă de intrarea cu care e împerecheată pe dreaptă.
    const urm = new Map<number, number>();
    for (let k = 0; k < ord.length; k += 2) {
      const x = ord[k] as Trec, y = ord[k + 1] as Trec;
      if (x.intrare === y.intrare) return null;
      const iesire = x.intrare ? y : x, intrare = x.intrare ? x : y;
      urm.set(iesire.run, intrare.run);
    }
    const vazut = new Set<number>();
    for (let i = 0; i < bune.length; i++) {
      if (vazut.has(i)) continue;
      const bs: Bucata[] = [];
      let j = i;
      while (!vazut.has(j)) {
        vazut.add(j);
        const r = bune[j] as Bucata[];
        bs.push(...r);
        const nx = urm.get(j);
        if (nx === undefined) return null;
        const capat = (r[r.length - 1] as Bucata).b, start = ((bune[nx] as Bucata[])[0] as Bucata).a;
        if (Math.hypot(start.x - capat.x, start.y - capat.y) > 1e-12) bs.push({ a: capat, b: start });
        j = nx;
      }
      if (j !== i) return null;
      rez.push({ inchis: true, varfuri: varfuriDin(bs) });
    }
  }
  return rez;
}

export type LaturaJudecata = {
  readonly G: Ghid; readonly t0: number; readonly t1: number; readonly inchisa: boolean;
  readonly motive: ReadonlyArray<{ readonly u0: number; readonly u1: number; readonly forme: readonly FormaIesita[] }>;
};

/**
 * Banda, judecată pe ieșire (10.8↑a-5), la motivul îndoit:
 * - fiecare punct al fiecărui motiv de latură (vârfurile și câte 7 puncte pe segment) are, față de latura lui (cu
 *   prelungirile ei drepte), înălțimea în [vmin, vmax]; latura se citește ca linie frântă, cu pasul după curbură (abaterea
 *   sub un sfert din toleranță);
 * - niciun punct al unui motiv (de latură sau de colț) nu e înăuntrul altui motiv, mai departe de marginea lui decât
 *   toleranța: motivele nu se suprapun (de pildă laturile opuse ale unei benzi prea înalte, sau două laturi lângă un colț
 *   ascuțit pe care motivul de colț nu-l acoperă).
 * Toleranța judecății e a chenarului plus a liniei frânte. Exportată pentru probe.
 */
export function inBanda(laturi: readonly LaturaJudecata[], colturi: ReadonlyArray<readonly FormaIesita[]>, vmin: number, vmax: number, tol: number): boolean {
  // Linia frântă a laturii, la cel mult max(¼ toleranță, 1 µm) de curbă: sub 1 µm, pasul n-ar mai scădea decât costul.
  const tolPoli = Math.max(tol / 4, 1e-3), tolB = tol + tolPoli + 1e-7;
  const vabs = Math.max(Math.abs(vmin), Math.abs(vmax)), M = vabs + 1;
  const esantioane = (f: FormaIesita): P[] => {
    const v = f.varfuri, n = v.length, ns = f.inchis ? n : n - 1, pct: P[] = [];
    for (let i = 0; i < ns; i++) {
      const a = (v[i] as VarfDoc).p, b = (v[(i + 1) % n] as VarfDoc).p, sd = (v[i] as VarfDoc).s;
      const bc: Bucata = sd.tip === 'C' ? { a, b, c1: sd.c1, c2: sd.c2 } : { a, b };
      pct.push(a);
      for (let j = 1; j < 8; j++) pct.push(punctBucata(bc, j / 8));
    }
    if (!f.inchis && n > 0) pct.push((v[n - 1] as VarfDoc).p);
    if (ns === 0 && n > 0) pct.push((v[0] as VarfDoc).p);
    return pct;
  };
  const distSeg = (q: P, a: P, b: P): { d: number; s: number } => {
    const dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy;
    const t = l2 > 0 ? Math.max(0, Math.min(1, ((q.x - a.x) * dx + (q.y - a.y) * dy) / l2)) : 0;
    const ex = q.x - a.x - t * dx, ey = q.y - a.y - t * dy;
    return { d: Math.hypot(ex, ey), s: dx * ey - dy * ex };
  };
  // 1. Înălțimea față de latura proprie.
  for (const L of laturi) {
    const len = L.G.lungime;
    const col = (u: number): { p: P; t: P; kappa: number } => (L.inchisa ? laLungime(L.G, ((u % len) + len) % len) : colPe(L.G, u));
    const sus = len - L.t1 + M;
    const U: number[] = [], Q: P[] = [];
    let x = L.t0 - M;
    for (let n = 0; n < 1e6; n++) {
      const c = col(x);
      U.push(x); Q.push(c.p);
      if (x >= sus) break;
      const h = Math.min(0.5, Math.max(1e-3, Math.sqrt((8 * tolPoli) / Math.max(Math.abs(c.kappa), 1e-12))));
      let nx = x + h;
      if (x < 0 && nx > 0) nx = 0; else if (x < len && nx > len) nx = len;
      x = Math.min(nx, sus);
    }
    const indice = (u: number): number => { let lo = 0, hi = U.length - 1; while (hi - lo > 1) { const mid = (lo + hi) >> 1; if ((U[mid] as number) <= u) lo = mid; else hi = mid; } return lo; };
    for (const mo of L.motive) {
      const k0 = indice(mo.u0 - M), k1 = Math.min(U.length - 1, indice(mo.u1 + M) + 1);
      for (const f of mo.forme) for (const q of esantioane(f)) {
        let best = Infinity, sgn = 0;
        for (let k = k0; k < k1; k++) { const r = distSeg(q, Q[k] as P, Q[k + 1] as P); if (r.d < best) { best = r.d; sgn = r.s; } }
        const vq = sgn >= 0 ? best : -best;
        if (vq < vmin - tolB || vq > vmax + tolB) return false;
      }
    }
  }
  // 2. Suprapunerile: fiecare motiv, ca forme închise (par-impar), cu cutia lui, într-o rețea.
  type Mo = { readonly poli: P[][]; readonly pct: P[]; readonly k: { x0: number; y0: number; x1: number; y1: number } };
  const toate: Mo[] = [];
  const adaugaMotiv = (forme: readonly FormaIesita[]): void => {
    const inchise = forme.filter((f) => f.inchis);
    if (inchise.length === 0) return;
    const poli = inchise.map(esantioane), pct = poli.flat();
    let k = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
    for (const q of pct) k = { x0: Math.min(k.x0, q.x), y0: Math.min(k.y0, q.y), x1: Math.max(k.x1, q.x), y1: Math.max(k.y1, q.y) };
    toate.push({ poli, pct, k });
  };
  for (const L of laturi) for (const mo of L.motive) adaugaMotiv(mo.forme);
  for (const c of colturi) adaugaMotiv(c);
  const celula = Math.max(1, vabs);
  const grila = new Map<string, number[]>();
  toate.forEach((mo, i) => {
    for (let a = Math.floor(mo.k.x0 / celula); a <= Math.floor(mo.k.x1 / celula); a++) for (let b = Math.floor(mo.k.y0 / celula); b <= Math.floor(mo.k.y1 / celula); b++) {
      const kk = `${a},${b}`, l = grila.get(kk);
      if (l) l.push(i); else grila.set(kk, [i]);
    }
  });
  const inauntru = (q: P, mo: Mo): boolean => {
    let par = false;
    for (const p of mo.poli) {
      for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
        const a = p[j] as P, b = p[i] as P;
        if (distSeg(q, a, b).d <= tolB) return false;
        if ((a.y > q.y) !== (b.y > q.y) && q.x < a.x + ((q.y - a.y) * (b.x - a.x)) / (b.y - a.y)) par = !par;
      }
    }
    return par;
  };
  for (let i = 0; i < toate.length; i++) {
    for (const q of (toate[i] as Mo).pct) {
      for (const j of grila.get(`${Math.floor(q.x / celula)},${Math.floor(q.y / celula)}`) ?? []) {
        if (j === i) continue;
        const mo = toate[j] as Mo;
        if (q.x < mo.k.x0 || q.x > mo.k.x1 || q.y < mo.k.y0 || q.y > mo.k.y1) continue;
        if (inauntru(q, mo)) return false;
      }
    }
  }
  return true;
}

export function chenar(contur0: Contur, motiv: readonly Contur[], colt: readonly Contur[] | null, o: OptiuniChenar): RezultatChenar {
  if (!(o.decalaj >= 0) || !(o.unghiColt > 0 && o.unghiColt < 180) || !(o.toleranta > 0)) return { ok: false, motiv: 'optiuni' };
  if (o.numar.fel === 'ales' && !(Number.isInteger(o.numar.n) && o.numar.n >= 1 && o.numar.n <= NUMAR_MAXIM)) return { ok: false, motiv: 'numar' };
  const m0 = numarSegmente(contur0);
  if (m0 === 0) return { ok: false, motiv: 'contur' };
  const km = cutieForme(motiv);
  if (!km || !(km.maxX - km.minX > 1e-9)) return { ok: false, motiv: 'motiv' };
  const kc = colt && colt.length > 0 ? cutieForme(colt) : null;
  if (colt && colt.length > 0 && !kc) return { ok: false, motiv: 'motiv' };

  const c = orientat(contur0, o.parte);
  // Segmentele fără lungime (un vârf pus de două ori, o cubică strânsă într-un punct) se scot: n-au tangentă, deci ar ascunde
  // colțul din jurul lor (recenzia lui 10.8↑a-2).
  const w = km.maxX - km.minX;
  const yb = o.parte === 'centru' ? (km.minY + km.maxY) / 2 : km.minY;
  const vmin = o.decalaj + km.minY - yb, vmax = o.decalaj + km.maxY - yb;
  const vabs = Math.max(Math.abs(vmin), Math.abs(vmax));
  const segs0: Seg[] = Array.from({ length: numarSegmente(c) }, (_, i) => segment(c, i)).filter((g) => !faraLungime(g));
  if (segs0.length === 0) return { ok: false, motiv: 'contur' };
  // O cubică cu un mâner retras în capăt are acolo curbura nemărginită (ca 1 / t): harta îndoită ar avea derivata uriașă, iar
  // Hermite ar face un pinten. Bucata de lângă capăt devine coarda ei, cât abaterea benzii rămâne sub un sfert din toleranță.
  const segs: Seg[] = segs0.flatMap((g) => capeteRetrase(g, vabs, o.toleranta / 4));
  const m = segs.length;
  const cs = colturi(c, segs, o.unghiColt);

  // Motivele de colț și cât iau din laturile vecine.
  const tai = new Map<number, { inainte: number; dupa: number }>();
  const colturiIesite: FormaIesita[][] = [];
  const st: StareAnvelopa = { abatere: 0, curbe: 0, linii: 0 };
  if (kc && colt) {
    const hc = kc.maxY - kc.minY;
    const d = o.parte === 'centru' ? o.decalaj : o.decalaj + hc / 2;
    for (const k of cs) {
      const ni = { x: -k.ti.y, y: k.ti.x }, no = { x: -k.to.y, y: k.to.x };
      const den = 1 + dot(ni, no);
      if (den < 1e-6) return { ok: false, motiv: 'colt' };
      const V = (segs[k.varf] as Seg).a;
      const C = { x: V.x + (d * (ni.x + no.x)) / den, y: V.y + (d * (ni.y + no.y)) / den };
      // Motivul de colț e desenat pentru un colț drept: la 90°, stă ca latura de dinainte (susul pe normala ei); la alt unghi
      // φ, rotit cu (φ ∓ 90°) / 2, deci diagonala lui rămâne pe bisectoare.
      const phi = Math.atan2(cruce(k.ti, k.to), dot(k.ti, k.to));
      const rot = (phi - Math.sign(phi) * (Math.PI / 2)) / 2;
      const e1 = { x: k.ti.x * Math.cos(rot) - k.ti.y * Math.sin(rot), y: k.ti.x * Math.sin(rot) + k.ti.y * Math.cos(rot) };
      const b = { x: -e1.y, y: e1.x };
      const xc = (kc.minX + kc.maxX) / 2, yc = (kc.minY + kc.maxY) / 2;
      const H = afina(C, e1, b, xc, yc);
      const f = treceForme(colt, H, o.toleranta, st);
      if (f === 'prea-multe') return { ok: false, motiv: 'prea-multe' };
      if (!f) return { ok: false, motiv: 'colt' };
      colturiIesite.push(f);
      // Proiecția cutiei motivului de colț pe fiecare latură, dincolo de vârf.
      let inainte = 0, dupa = 0;
      for (const [x, y] of [[kc.minX, kc.minY], [kc.maxX, kc.minY], [kc.minX, kc.maxY], [kc.maxX, kc.maxY]] as const) {
        const q = H.la({ x, y });
        if (!q) continue;
        const r = { x: q.p.x - V.x, y: q.p.y - V.y };
        dupa = Math.max(dupa, dot(r, k.to));
        inainte = Math.max(inainte, -dot(r, k.ti));
      }
      tai.set(k.varf, { inainte, dupa });
    }
  }

  // Fără motiv de colț: prelungirea laturilor și bisectoarea fiecărui colț.
  // `inceput`: unde încep motivele față de vârf, pe lungime: min(v · tan(φ / 2)) pe înălțimea benzii; negativ, latura se
  // prelungește dincolo de vârf (colțul din afară); pozitiv, se scurtează (colțul dinăuntru, cu banda depărtată de contur).
  const bis = new Map<number, { inceput: number; raza: number; V: P; m: P; ti: P; to: P }>();
  if (!kc) {
    for (const k of cs) {
      const ni = { x: -k.ti.y, y: k.ti.x }, no = { x: -k.to.y, y: k.to.x };
      if (1 + dot(ni, no) < 1e-6) return { ok: false, motiv: 'colt' };
      const t = Math.tan(Math.atan2(cruce(k.ti, k.to), dot(k.ti, k.to)) / 2);
      bis.set(k.varf, { inceput: Math.min(vmin * t, vmax * t), raza: Math.max(Math.abs(vmin), Math.abs(vmax)) * Math.abs(t), V: (segs[k.varf] as Seg).a, m: unit({ x: ni.x + no.x, y: ni.y + no.y }), ti: k.ti, to: k.to });
    }
  }
  const taiInainte = (j: number): Bisectoare | undefined => {
    const b = bis.get(j);
    return b && { V: b.V, m: b.m, semn: Math.sign(cruce(b.m, { x: -b.ti.x, y: -b.ti.y })), raza: b.raza };
  };
  const taiDupa = (j: number): Bisectoare | undefined => {
    const b = bis.get(j);
    return b && { V: b.V, m: b.m, semn: Math.sign(cruce(b.m, b.to)), raza: b.raza };
  };

  // Laturile: între colțuri (închis, cu colțuri: de la un colț la următorul; fără colțuri: tot conturul).
  type Latura = {
    readonly seg: readonly Seg[]; readonly t0: number; readonly t1: number; readonly inchisa?: boolean;
    readonly bi0?: Bisectoare | undefined; readonly bi1?: Bisectoare | undefined;
  };
  const laturi: Latura[] = [];
  if (c.inchis && cs.length === 0) laturi.push({ seg: segs, t0: 0, t1: 0, inchisa: true });
  else if (c.inchis) {
    for (let i = 0; i < cs.length; i++) {
      const a = (cs[i] as Colt).varf, b = (cs[(i + 1) % cs.length] as Colt).varf;
      const seg: Seg[] = [];
      for (let j = a; seg.length === 0 || j !== b; j = (j + 1) % m) seg.push(segs[j] as Seg);
      laturi.push({ seg, t0: tai.get(a)?.dupa ?? (bis.get(a)?.inceput ?? 0), t1: tai.get(b)?.inainte ?? (bis.get(b)?.inceput ?? 0), bi0: taiDupa(a), bi1: taiInainte(b) });
    }
  } else {
    const rupturi = [0, ...cs.map((k) => k.varf), m];
    for (let i = 0; i + 1 < rupturi.length; i++) {
      const a = rupturi[i] as number, b = rupturi[i + 1] as number;
      laturi.push({
        seg: segs.slice(a, b),
        t0: a === 0 ? 0 : tai.get(a)?.dupa ?? (bis.get(a)?.inceput ?? 0),
        t1: b === m ? 0 : tai.get(b)?.inainte ?? (bis.get(b)?.inceput ?? 0),
        bi0: a === 0 ? undefined : taiDupa(a),
        bi1: b === m ? undefined : taiInainte(b),
      });
    }
  }

  const laturiIesite: FormaIesita[][][] = [];
  const deJudecat: LaturaJudecata[] = [];
  const numere: { n: number; s: number; lungime: number }[] = [];
  let total = colturiIesite.length;
  for (const lat of laturi) {
    const G: Ghid | null = ghidDinSegmente(lat.seg);
    if (!G) return { ok: false, motiv: 'contur' };
    const L = G.lungime - lat.t0 - lat.t1;
    if (!(L > 1e-9)) return { ok: false, motiv: 'colt' };
    let n: number, s: number, gol = 0;
    if (o.numar.fel === 'latime') {
      n = Math.floor(L / w + 1e-9);
      if (n < 1) return { ok: false, motiv: 'motiv-lat' };
      s = 1;
      gol = (L - n * w) / n;
    } else {
      n = o.numar.fel === 'ales' ? o.numar.n : Math.max(1, Math.round(L / w));
      s = L / (n * w);
      if (s < 1 - INTINDERE_MAXIMA - 1e-12 || s > 1 + INTINDERE_MAXIMA + 1e-12) return { ok: false, motiv: 'intindere' };
    }
    total += n;
    if (total > MOTIVE_MAXIME) return { ok: false, motiv: 'prea-multe' };
    numere.push({ n, s, lungime: L });
    const pas = w * s + gol;
    const imbinari = [...lungimiImbinari(G), ...(lat.t0 < 0 ? [0] : []), ...(lat.t1 < 0 ? [G.lungime] : [])];
    if (o.forma === 'indoit') {
      // Un vârf al laturii (sub unghiul colțurilor): normala sare cu α, deci motivul îndoit lasă acolo un gol (pe partea
      // dinafară a vârfului) sau o suprapunere (pe cea dinăuntru) de până la 2 · |v| · tan(α / 2). Peste toleranță, refuz.
      const imb = lat.seg.length - 1 + (lat.inchisa ? 1 : 0);
      for (let k = 1; k <= imb; k++) {
        const ti = tangentaCapat(lat.seg[k - 1] as Seg, 1), to = tangentaCapat(lat.seg[k % lat.seg.length] as Seg, 0);
        const alfa = Math.abs(Math.atan2(cruce(ti, to), dot(ti, to)));
        if (2 * vabs * Math.tan(alfa / 2) > o.toleranta) return { ok: false, motiv: 'varf' };
      }
      // Pliul: 1 − v · κ > 0 pe toată înălțimea motivului, pe fiecare segment al laturii: exact pe arce (curbura
      // constantă), pe 256 de puncte pe cubice; liniile n-au curbură.
      for (const g of lat.seg) {
        if (g.s.tip === 'L') continue;
        const N = g.s.tip === 'A' ? 1 : 256;
        for (let j = 0; j <= N; j++) {
          const kappa = curburaPe(g, N === 1 ? 0.5 : j / N);
          if (1 - vmin * kappa <= 1e-9 || 1 - vmax * kappa <= 1e-9) return { ok: false, motiv: 'pliu' };
        }
      }
    }
    const motive: FormaIesita[][] = [];
    const intinderi: { u0: number; u1: number; forme: FormaIesita[] }[] = [];
    for (let i = 0; i < n; i++) {
      const u0 = lat.t0 + i * pas + gol / 2;
      let H: Harta;
      if (o.forma === 'rigid') {
        const col = colPe(G, u0 + (w * s) / 2);
        const nn = { x: -col.t.y, y: col.t.x };
        const ex = { x: col.t.x * s, y: col.t.y * s };
        const base = { x: col.p.x + o.decalaj * nn.x, y: col.p.y + o.decalaj * nn.y };
        H = afina(base, ex, nn, (km.minX + km.maxX) / 2, yb);
      } else {
        const x0 = km.minX;
        H = {
          rupturiX: imbinari.filter((sj) => sj > u0 && sj < u0 + w * s).map((sj) => x0 + (sj - u0) / s),
          la: (q) => {
            const u = u0 + (q.x - x0) * s, v = o.decalaj + q.y - yb;
            const col = colPe(G, u);
            const nn = { x: -col.t.y, y: col.t.x }, f = s * (1 - v * col.kappa);
            return { p: { x: col.p.x + v * nn.x, y: col.p.y + v * nn.y }, dx: { x: f * col.t.x, y: f * col.t.y }, dy: nn };
          },
        };
      }
      let f = treceForme(motiv, H, o.toleranta, st);
      if (f === 'prea-multe') return { ok: false, motiv: 'prea-multe' };
      if (!f) return { ok: false, motiv: 'pliu' };
      // Motivele care ajung dincolo de bisectoarea unui colț fără motiv se taie pe ea (doar cele de lângă colț).
      const u1 = u0 + w * s;
      for (const [bi, aproape] of [[lat.bi0, lat.bi0 && u0 < lat.bi0.raza + 1e-9], [lat.bi1, lat.bi1 && u1 > G.lungime - lat.bi1.raza - 1e-9]] as const) {
        if (!bi || !aproape) continue;
        const t = taieForme(f, bi);
        if (!t) return { ok: false, motiv: 'colt' };
        f = t;
      }
      if (f.length === 0) continue;
      motive.push(f);
      intinderi.push({ u0, u1, forme: f });
    }
    laturiIesite.push(motive);
    deJudecat.push({ G, t0: lat.t0, t1: lat.t1, inchisa: lat.inchisa === true, motive: intinderi });
  }
  // Garda de la capăt (10.8↑a-5): orice curbă peste toleranță sau orice ieșire din bandă e refuz, nu un desen stricat.
  if (st.abatere > o.toleranta * (1 + 1e-9)) return { ok: false, motiv: 'abatere' };
  if (o.forma === 'indoit' && !inBanda(deJudecat, colturiIesite, vmin, vmax, o.toleranta)) return { ok: false, motiv: 'banda' };
  return { ok: true, laturi: laturiIesite, colturi: colturiIesite, numere, abatere: st.abatere };
}
