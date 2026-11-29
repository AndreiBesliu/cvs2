/**
 * ORACOLUL ÎNCRUCIȘĂRILOR ÎMPLETITE (felia 16.B↑c, ADR 0306 §2 cu „Precizarea (29.11, înaintea feliei 16.B↑c …)” și cele
 * trei precizări următoare ale coordonatorului; §1 pentru capetele în rampă). Scris de o sesiune separată, înaintea codului
 * de producție, doar din ADR-uri (0306, 0034 forma „cale”, 0037 căile deschise, 0092 freza în V cu vârful plat, 0303 bila și
 * toroidala, 0304 profilul desenat) și din oracolele din `test/oracles/` (PLAN.md §4.1; ADR 0306 §6, răspunsul 6a). ZERO
 * importuri din `src/`; din oracole, doar cititorul, silueta și judecata oracolului simulării (`simulare.ts`) și poarta
 * invariantelor (`poarta.ts`, pentru pasul pe trecere).
 *
 * Ce primește (`OperatieIncrucisari`): căile operației (ADR 0034: vârfuri cu segmentul care pleacă din ele, linie sau arc
 * cu `bulge` = tan(baleiaj / 4), pozitiv trigonometric; la o cale deschisă, segmentul ultimului vârf nu se taie), toate în
 * același cadru cu programul și cu punctele inversărilor (coordonatele piesei puse pe foaie; ALEGERE: cadrul îl alege
 * apelantul), adâncimea D, pasul pe trecere, freza operației, câmpul `incrucisari` și, opțional, `canelura` (§1).
 *
 * Ce socotește pe hârtie (`peHartie`), în ordinea ADR-ului:
 *  1. ÎNCRUCIȘĂRILE (§2, „Încrucișările”): intersecțiile exacte, analitic, între toate bucățile tuturor căilor (linie ×
 *     linie, linie × arc, arc × arc), și ale unei căi cu ea însăși (fără vârful comun a două bucăți vecine). Punctele la
 *     sub `TOL.grupare` sunt aceeași încrucișare; fiecare are două TRECERI (calea, poziția s pe ea). Refuzurile, fiecare
 *     cu motivul ei: mai mult de două treceri prin același punct (`tripla`); o încrucișare la sub 0,01 mm de capătul unei
 *     căi deschise care trece prin ea (`capat`); o atingere fără tăiere, adică direcțiile căilor la fel sau ramurile pe
 *     aceeași parte (`tangenta`; tot aici, două căi care se suprapun pe o porțiune); un unghi sub 10° (`unghi`).
 *     Unghiul dintre căi e cel mai mic unghi dintre o rază a unei treceri și o rază a celeilalte (razele: înapoi și înainte
 *     pe cale; la un vârf, tangentele celor două bucăți), deci în [0°, 90°].
 *  2. ALTERNAREA IMPLICITĂ (răspunsul 3a), deterministă: căile în ordinea lor; pe fiecare, trecerile în ordinea lui s (de
 *     la primul vârf), cu „următoarea” = deasupra la începutul căii; o trecere a cărei încrucișare n-are încă un sus ia
 *     „următoarea”, iar cealaltă trecere opusul; altfel își păstrează rolul; apoi „următoarea” devine opusul ei.
 *  3. INVERSĂRILE: fiecare punct întoarce încrucișarea cea mai apropiată de el, dacă e la cel mult 0,5 mm; altfel un
 *     avertisment („încrucișarea de la (x, y) nu mai e pe desen”).
 *  4. LĂȚIMEA la față a frezei la adâncimea operației D (precizarea 1 a coordonatorului): plata Ø; V-ul 2·D·tan(θ/2) +
 *     vârful plat (cel mult Ø); bila 2·√(D·(2R − D)) sub R; toroidala 2·(a + √(ρ² − (ρ − D)²)) sub ρ; profilul 2·r(D).
 *     w e lățimea frezei de deasupra la D, R_d jumătatea lățimii frezei de dedesubt la D (aceeași freză: R_d = w/2), iar
 *     raza opririi e R = w/2 + joc + R_d.
 *  5. BUCATA DE DEASUPRA (precizarea 2): arcul căii de deasupra din jurul poziției ei, de lungime h = R / sin 10° de
 *     fiecare parte (tăiat la capetele unei căi deschise; pe una închisă, ciclic, peste primul vârf). INTERVALUL OPRIT al
 *     trecerii de dedesubt e componenta conexă, care conține poziția ei, a lui {s : dist(punctul căii în s, bucata) < R};
 *     capetele lui se caută pe cale cu pași de R / 200 și se strâng prin bisecție, la ~1e-12 mm.
 *  6. REFUZUL „PREA APROAPE” (precizarea 3): o trecere de deasupra a cărei poziție cade într-un interval oprit al căii ei,
 *     lărgit cu `incrucisari.lungimeRampa` de fiecare parte (`aproape`). O buclă prea mică a unei căi cu ea însăși
 *     ajunge tot aici (intervalul trecerii de dedesubt acoperă și bucata de deasupra).
 *  7. ADÂNCIMEA pe fiecare cale: d(s) = min(d₁(s), D·rampa(dist(s, U) / L)), unde U e reuniunea intervalelor oprite ale
 *     căii (două care se ating se unesc; la o cale închisă, distanța e ciclică), L = `incrucisari.lungimeRampa`, rampa
 *     liniară (t) sau lină (sin(πt/2)), iar d₁ e adâncimea capetelor de la §1 (drept: D; început, sfârșit, amândouă, fus,
 *     cu L = P / 2 la fus). Capetele în rampă cer o cale deschisă, o lungime pozitivă și rampe care încap (`capete`).
 *
 * Ce judecă pe program (`judecaProgramul`; ADR 0306 §2, „Ce verifică oracolul”), pe textul G-code (GRBL, mm, Z0 = fața):
 *  A. INELUL: celulele grilei cu centrul între w/2 + `TOL.inelMargine` și w/2 + joc − `TOL.inelMargine` de bucata de
 *     deasupra, cu piciorul pe ea la cel mult w de încrucișare (pe cale), în câmpul simulat de `judeca`, sunt netăiate
 *     (cel mult `TOL.inel`), afară de cele pe care hârtia însăși le taie (altă cale trece pe acolo).
 *  B. ADÂNCIMEA PE LINIA FIECĂREI CĂI: celulele străbătute de fiecare cale, simulate, față de suprafața de pe hârtie,
 *     z(q) = min(0, min pe căi și pe s de −d(s) + h(|P(s) − q|)) pentru |P(s) − q| ≤ D_freză / 2 (h = silueta frezei; cu
 *     freza plată, exact cea mai mare d(s′) de sub freză), în toleranța `tolAdancime` (rotunjirea programului, marja de
 *     eșantionare a simulării și cea a eșantionării hârtiei, derivate la `judecaProgramul`). Pe pereții simulării
 *     (`RezultatOracol.perete`) se acceptă și marginea lor de jos. Mai adânc decât hârtia, pe un interval oprit: `oprit`;
 *     altfel `adancime`.
 *  C. FREZA SUB HÂRTIE: niciun eșantion al unei mutări sub față nu are vârful mai jos decât suprafața de pe hârtie de sub
 *     el; lângă linia unei căi, pe un interval oprit al ei: `oprit` (nimic tăiat de trecerea de dedesubt acolo), altfel
 *     `sub-hartie`.
 *  D. PASUL PE TRECERE, prin poarta invariantelor (`poarta.ts`, invarianta 1, cu freza ca disc plat de Ø), plus rapidele
 *     prin material (3) și programul necitibil (6) ale aceleiași porți.
 * Alternarea și inversările se judecă pe hârtie (`incrucisari.cazuri.ts`). O operație cu refuzuri nu trebuia să aibă
 * program: judecata spune doar `refuz`.
 *
 * ÎNTREBĂRI (alegerile prudente, marcate în cod cu „ÎNTREBARE”): ordinea trecerilor la alternare urmează vârfurile din
 * document, nu Direcția frezei; capătul de la „la mai puțin de 0,01 mm de capăt” e distanța în plan până la capetele căilor
 * care trec prin încrucișare; două inversări pe aceeași încrucișare o întorc de două ori; capătul „început” de la §1
 * urmează Direcția (ADR 0306, implementarea 16.B↑b), dat aici de `directieInversa`.
 *
 * Ce NU judecă: ordinea trecerilor și a bucăților în program, avansurile, plonjarea în aer, intrările și ieșirile, freza
 * care iese din foaie (le are poarta întreagă), ușa documentului (câmpul `incrucisari`, `document.ts`).
 */
import { citesteGcode, dimensiuni, judeca, pantaUtila, silueta, unghiArc, type GrilaOracol, type SculaOracol } from './simulare.ts';
import { poarta, type ContextPoarta } from './poarta.ts';

// ---------------------------------------------------------------------------------------------------------------
// Tipurile.

export type Pct = { readonly x: number; readonly y: number };
/** ADR 0034: linia, sau arcul cu `bulge` = tan(baleiaj / 4), pozitiv trigonometric (cubicele nu intră aici). */
export type SegmentCale = { readonly tip: 'L' } | { readonly tip: 'A'; readonly bulge: number };
export type VarfCale = { readonly p: Pct; readonly s: SegmentCale };
/** Segmentul vârfului i merge la vârful i + 1; la o cale închisă, ultimul se închide la primul. */
export type Cale = { readonly inchis: boolean; readonly varfuri: readonly VarfCale[] };

/** Unghiul V e cel inclus, în grade; `varf` e diametrul vârfului plat (ADR 0092); profilul, puncte (r, h) ca în ADR 0304. */
export type Freza =
  | { readonly tip: 'plata'; readonly diametru: number }
  | { readonly tip: 'v'; readonly diametru: number; readonly unghi: number; readonly varf?: number }
  | { readonly tip: 'bila'; readonly diametru: number }
  | { readonly tip: 'toroidala'; readonly diametru: number; readonly raza: number }
  | { readonly tip: 'profil'; readonly diametru: number; readonly puncte: readonly (readonly [number, number])[] };

export type FormaRampa = 'liniar' | 'lin';
export type Capete = 'drept' | 'inceput' | 'sfarsit' | 'amandoua' | 'fus';
/** §1, câmpul `canelura`: lipsa lui înseamnă capete drepte. */
export type CaneluraO = { readonly capete: Capete; readonly lungimeRampa?: number; readonly forma?: FormaRampa };
/** §2, câmpul `incrucisari`. */
export type IncrucisariO = {
  readonly joc: number;
  readonly lungimeRampa: number;
  readonly forma?: FormaRampa;
  readonly inversate?: readonly Pct[];
};

export type OperatieIncrucisari = {
  readonly cai: readonly Cale[];
  /** D, mm, pozitiv. */
  readonly adancime: number;
  /** Pasul pe trecere, mm. */
  readonly pas: number;
  readonly freza: Freza;
  readonly incrucisari: IncrucisariO;
  readonly canelura?: CaneluraO;
  /**
   * Direcția „invers”: freza pornește din ultimul vârf. Schimbă doar capetele de la §1 (ADR 0306, implementarea 16.B↑b:
   * „Începutul e capătul de unde pornește freza”); alternarea rămâne pe ordinea vârfurilor.
   */
  readonly directieInversa?: boolean;
};

export type Trecere = { readonly cale: number; readonly s: number };
export type Incrucisare = {
  readonly punct: Pct;
  /** Ordonate după (calea, s). */
  readonly treceri: readonly [Trecere, Trecere];
  /** Unghiul dintre căi, în grade, în (0°, 90°]. */
  readonly unghi: number;
};
export type MotivRefuz = 'tangenta' | 'unghi' | 'tripla' | 'capat' | 'aproape' | 'capete';
export type Refuz = { readonly motiv: MotivRefuz; readonly mesaj: string; readonly punct?: Pct };
export type Avertisment = { readonly fel: 'inversare'; readonly punct: Pct; readonly mesaj: string };

/** Intervalul oprit al trecerii de dedesubt a unei încrucișări, pe calea ei (la o cale închisă, a și b pot ieși din [0, P)). */
export type IntervalOprit = {
  readonly incrucisare: number;
  readonly cale: number;
  readonly a: number;
  readonly b: number;
  /** w: lățimea la față a frezei de deasupra, la D. */
  readonly latime: number;
  /** R = w/2 + joc + R_d. */
  readonly raza: number;
};

// ---------------------------------------------------------------------------------------------------------------
// Toleranțele (mm, afară de unde se spune).

export const TOL = {
  /** Geometria exactă: parametrii pe bucăți (relativ) și distanțele de coincidență. */
  geometrie: 1e-9,
  /** Două intersecții la sub atât sunt aceeași încrucișare; două treceri la sub atât pe aceeași cale, aceeași trecere. */
  grupare: 1e-6,
  /** §2: încrucișarea la mai puțin de atât de capătul unei căi deschise e refuzată. */
  capat: 0.01,
  /** §2: unghiul minim dintre căi, în grade (10° e permis: abaterea numerică de 1e-9° nu-l refuză). */
  unghiMinim: 10,
  /** Sub atât (rad) direcțiile sunt aceleași: atingere. */
  tangenta: 1e-7,
  /** §2: o inversare întoarce încrucișarea de la cel mult atât. */
  inversare: 0.5,
  /** Inelul: o celulă e tăiată dacă e sub fața de sus cu peste atât. */
  inel: 1e-4,
  /** Inelul se strânge cu atât la fiecare margine (marginea benzii de deasupra și a frezei de dedesubt). */
  inelMargine: 1e-3,
  /** Rotunjirea programului la 3 zecimale (±0,0005 pe axă) și coardele rampei line (≤ 0,001, ADR 0306, 16.B↑b). */
  program: 0.002,
  /** Un eșantion e „pe linia” unei căi la cel mult atât de ea (clasificarea `oprit`). */
  aproape: 0.05,
} as const;

const SIN_UNGHI_MINIM = Math.sin((TOL.unghiMinim * Math.PI) / 180);

// ---------------------------------------------------------------------------------------------------------------
// Geometria căilor.

const DOI_PI = 2 * Math.PI;
const mod = (a: number, m: number): number => ((a % m) + m) % m;
const dist = (a: Pct, b: Pct): number => Math.hypot(a.x - b.x, a.y - b.y);
const scrie = (p: Pct): string => `(${p.x.toFixed(3)}, ${p.y.toFixed(3)})`;

export type BucataLinie = { readonly tip: 'L'; readonly a: Pct; readonly b: Pct; readonly s0: number; readonly l: number };
/** Arcul: centrul, raza, unghiul de start și baleiajul cu semn (pozitiv = trigonometric). */
export type BucataArc = { readonly tip: 'A'; readonly c: Pct; readonly r: number; readonly u0: number; readonly u: number; readonly s0: number; readonly l: number };
export type Bucata = BucataLinie | BucataArc;

export type CaleGeom = {
  readonly inchis: boolean;
  readonly bucati: readonly Bucata[];
  readonly lungime: number;
  readonly start: Pct;
  readonly capat: Pct;
};

/**
 * Bucățile căii, cu lungimea cumulată s0. Arcul (ADR 0034 §1): baleiajul θ = 4·atan(bulge), raza c·(1 + b²) / (4|b|),
 * centrul pe normala stângă a coardei, la c·(1 − b²) / (4b) de mijlocul ei (la θ > 0, mersul trigonometric are centrul în
 * stânga). Un segment de linie de lungime 0 se sare; un arc cu bulge 0 sau cu capetele în același punct aruncă.
 */
export function geometrie(cale: Cale): CaleGeom {
  const V = cale.varfuri;
  if (V.length < 2) throw new Error('calea are mai puțin de două vârfuri');
  const n = cale.inchis ? V.length : V.length - 1;
  const bucati: Bucata[] = [];
  let s = 0;
  for (let k = 0; k < n; k++) {
    const v = V[k]!, w = V[(k + 1) % V.length]!;
    const a = v.p, b = w.p;
    if (![a.x, a.y, b.x, b.y].every(Number.isFinite)) throw new Error(`vârful ${k}: coordonate nefinite`);
    const c = dist(a, b);
    if (v.s.tip === 'L') {
      if (c === 0) continue;
      bucati.push({ tip: 'L', a, b, s0: s, l: c });
      s += c;
      continue;
    }
    const bulge = v.s.bulge;
    if (!(Number.isFinite(bulge) && bulge !== 0) || c === 0) throw new Error(`arcul vârfului ${k} n-are cerc`);
    const u = 4 * Math.atan(bulge);
    const r = (c * (1 + bulge * bulge)) / (4 * Math.abs(bulge));
    const dc = (c * (1 - bulge * bulge)) / (4 * bulge);
    const ux = (b.x - a.x) / c, uy = (b.y - a.y) / c;
    const centru = { x: (a.x + b.x) / 2 - uy * dc, y: (a.y + b.y) / 2 + ux * dc };
    const l = r * Math.abs(u);
    bucati.push({ tip: 'A', c: centru, r, u0: Math.atan2(a.y - centru.y, a.x - centru.x), u, s0: s, l });
    s += l;
  }
  if (bucati.length === 0) throw new Error('calea n-are nicio bucată de lungime pozitivă');
  const ultim = cale.inchis ? V[0]!.p : V[V.length - 1]!.p;
  return { inchis: cale.inchis, bucati, lungime: s, start: V[0]!.p, capat: ultim };
}

function punctBucata(b: Bucata, t: number): Pct {
  if (b.tip === 'L') return { x: b.a.x + (b.b.x - b.a.x) * t, y: b.a.y + (b.b.y - b.a.y) * t };
  const u = b.u0 + b.u * t;
  return { x: b.c.x + b.r * Math.cos(u), y: b.c.y + b.r * Math.sin(u) };
}

/** Tangenta unitară în sensul mersului. */
function tangentaBucata(b: Bucata, t: number): Pct {
  if (b.tip === 'L') return { x: (b.b.x - b.a.x) / b.l, y: (b.b.y - b.a.y) / b.l };
  const u = b.u0 + b.u * t, sg = b.u > 0 ? 1 : -1;
  return { x: -sg * Math.sin(u), y: sg * Math.cos(u) };
}

/** s adus pe cale: ciclic pe una închisă (în [0, P), cu P ≈ 0), prins în [0, P] pe una deschisă. */
function normS(g: CaleGeom, s: number): number {
  if (!g.inchis) return Math.min(g.lungime, Math.max(0, s));
  const m = mod(s, g.lungime);
  return g.lungime - m < TOL.geometrie ? 0 : m;
}

/** Diferența dintre două poziții pe cale (ciclică pe o cale închisă). */
function difS(g: CaleGeom, s1: number, s2: number): number {
  const d = Math.abs(s1 - s2);
  if (!g.inchis) return d;
  const m = mod(d, g.lungime);
  return Math.min(m, g.lungime - m);
}

/** Bucata care conține s (cea cu s0 ≤ s, ultima la capăt) și parametrul pe ea. */
function bucataLa(g: CaleGeom, s: number): { readonly k: number; readonly t: number } {
  const x = normS(g, s);
  const B = g.bucati;
  let lo = 0, hi = B.length - 1;
  while (lo < hi) {
    const m = (lo + hi + 1) >> 1;
    if (B[m]!.s0 <= x) lo = m;
    else hi = m - 1;
  }
  const b = B[lo]!;
  return { k: lo, t: Math.min(1, Math.max(0, (x - b.s0) / b.l)) };
}

export function punctLa(g: CaleGeom, s: number): Pct {
  const { k, t } = bucataLa(g, s);
  return punctBucata(g.bucati[k]!, t);
}

/** Parametrul pe arc al unui punct de pe cercul lui (poate ieși puțin din [0, 1]: apelantul judecă). */
function paramArc(b: BucataArc, q: Pct): number {
  const phi = Math.atan2(q.y - b.c.y, q.x - b.c.x);
  const sg = b.u > 0 ? 1 : -1;
  const delta = mod(sg * (phi - b.u0), DOI_PI);
  const t = delta / Math.abs(b.u);
  if (t <= 1) return t;
  const t2 = (delta - DOI_PI) / Math.abs(b.u);
  return t - 1 < -t2 ? t : t2;
}

/** Bucata restrânsă la parametrii [t0, t1] (cu s0 pe calea întreagă, deplasat cu `deplasare` la o fereastră ciclică). */
function restrange(b: Bucata, t0: number, t1: number, deplasare: number): Bucata {
  if (b.tip === 'L') {
    return { tip: 'L', a: punctBucata(b, t0), b: punctBucata(b, t1), s0: b.s0 + t0 * b.l + deplasare, l: (t1 - t0) * b.l };
  }
  return { tip: 'A', c: b.c, r: b.r, u0: b.u0 + b.u * t0, u: b.u * (t1 - t0), s0: b.s0 + t0 * b.l + deplasare, l: (t1 - t0) * b.l };
}

/**
 * Bucățile căii din fereastra [s1, s2] (pe o cale închisă, ciclic: s-urile bucăților întoarse continuă fereastra, deci pot
 * ieși din [0, P)). Pe o cale deschisă, fereastra se taie la capete.
 */
function fereastra(g: CaleGeom, s1: number, s2: number): Bucata[] {
  const P = g.lungime;
  const rez: Bucata[] = [];
  const adauga = (a: number, b: number, deplasare: number): void => {
    for (const x of g.bucati) {
      const lo = Math.max(a, x.s0), hi = Math.min(b, x.s0 + x.l);
      if (hi - lo <= 0) continue;
      rez.push(restrange(x, (lo - x.s0) / x.l, (hi - x.s0) / x.l, deplasare));
    }
  };
  if (!g.inchis) {
    adauga(Math.max(0, s1), Math.min(P, s2), 0);
    return rez;
  }
  if (s2 - s1 >= P) {
    adauga(0, P, 0);
    return rez;
  }
  // Fereastra ciclică, în bucăți de [0, P): fiecare cu deplasarea care o pune la locul ei în fereastră.
  const k0 = Math.floor(s1 / P);
  for (let k = k0; k * P < s2; k++) adauga(Math.max(s1, k * P) - k * P, Math.min(s2, (k + 1) * P) - k * P, k * P);
  return rez;
}

/** Distanța de la q la bucăți și poziția s a piciorului (pe calea întreagă, cu deplasarea ferestrei). */
function distantaLa(q: Pct, bucati: readonly Bucata[]): { readonly d: number; readonly s: number } {
  let best = Infinity, sb = Number.NaN;
  for (const b of bucati) {
    let d: number, s: number;
    if (b.tip === 'L') {
      const dx = b.b.x - b.a.x, dy = b.b.y - b.a.y;
      let t = ((q.x - b.a.x) * dx + (q.y - b.a.y) * dy) / (b.l * b.l);
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      d = Math.hypot(q.x - b.a.x - t * dx, q.y - b.a.y - t * dy);
      s = b.s0 + t * b.l;
    } else {
      const rq = dist(q, b.c);
      const t = rq === 0 ? 0 : paramArc(b, q);
      if (t >= 0 && t <= 1) {
        d = Math.abs(rq - b.r);
        s = b.s0 + t * b.l;
      } else {
        const d0 = dist(q, punctBucata(b, 0)), d1 = dist(q, punctBucata(b, 1));
        d = Math.min(d0, d1);
        s = d0 <= d1 ? b.s0 : b.s0 + b.l;
      }
    }
    if (d < best) {
      best = d;
      sb = s;
    }
  }
  return { d: best, s: sb };
}

// ---------------------------------------------------------------------------------------------------------------
// Intersecțiile bucăților, exact.

type Atingere = { readonly p: Pct; readonly t1: number; readonly t2: number };
type Intersectie = { readonly puncte: Atingere[]; readonly suprapunere: Pct | null };

const cruce = (ax: number, ay: number, bx: number, by: number): number => ax * by - ay * bx;
const inInterval = (t: number): boolean => t >= -TOL.geometrie && t <= 1 + TOL.geometrie;
const prinde = (t: number): number => (t < 0 ? 0 : t > 1 ? 1 : t);

function linieLinie(b1: BucataLinie, b2: BucataLinie): Intersectie {
  const d1x = b1.b.x - b1.a.x, d1y = b1.b.y - b1.a.y, d2x = b2.b.x - b2.a.x, d2y = b2.b.y - b2.a.y;
  const wx = b2.a.x - b1.a.x, wy = b2.a.y - b1.a.y;
  const den = cruce(d1x, d1y, d2x, d2y);
  if (Math.abs(den) <= 1e-12 * b1.l * b2.l) {
    // Paralele: doar pe aceeași dreaptă se ating (într-un punct) sau se suprapun (pe o porțiune).
    if (Math.abs(cruce(d1x, d1y, wx, wy)) / b1.l > TOL.geometrie) return { puncte: [], suprapunere: null };
    const l2 = b1.l * b1.l;
    const ta = (wx * d1x + wy * d1y) / l2, tb = ((b2.b.x - b1.a.x) * d1x + (b2.b.y - b1.a.y) * d1y) / l2;
    const lo = Math.max(0, Math.min(ta, tb)), hi = Math.min(1, Math.max(ta, tb));
    if ((hi - lo) * b1.l > TOL.geometrie) return { puncte: [], suprapunere: punctBucata(b1, (lo + hi) / 2) };
    if (hi - lo < -TOL.geometrie) return { puncte: [], suprapunere: null };
    const t = (lo + hi) / 2, p = punctBucata(b1, t);
    const t2 = ((p.x - b2.a.x) * d2x + (p.y - b2.a.y) * d2y) / (b2.l * b2.l);
    return { puncte: [{ p, t1: t, t2: prinde(t2) }], suprapunere: null };
  }
  const t = cruce(wx, wy, d2x, d2y) / den, v = cruce(wx, wy, d1x, d1y) / den;
  if (!inInterval(t) || !inInterval(v)) return { puncte: [], suprapunere: null };
  return { puncte: [{ p: punctBucata(b1, prinde(t)), t1: prinde(t), t2: prinde(v) }], suprapunere: null };
}

function linieArc(l: BucataLinie, a: BucataArc): Atingere[] {
  const dx = l.b.x - l.a.x, dy = l.b.y - l.a.y, fx = l.a.x - a.c.x, fy = l.a.y - a.c.y;
  const A = dx * dx + dy * dy, B = 2 * (fx * dx + fy * dy), C = fx * fx + fy * fy - a.r * a.r;
  const disc = B * B - 4 * A * C;
  const zero = 1e-12 * (B * B + Math.abs(4 * A * C));
  if (disc < -zero) return [];
  const radacini = disc <= zero ? [-B / (2 * A)] : [(-B - Math.sqrt(disc)) / (2 * A), (-B + Math.sqrt(disc)) / (2 * A)];
  const rez: Atingere[] = [];
  for (const t of radacini) {
    if (!inInterval(t)) continue;
    const p = punctBucata(l, prinde(t));
    const ta = paramArc(a, p);
    if (inInterval(ta)) rez.push({ p, t1: prinde(t), t2: prinde(ta) });
  }
  return rez;
}

/** Intervalul unghiular trigonometric [start, start + |baleiaj|] al arcului. */
const intervalUnghi = (a: BucataArc): readonly [number, number] => {
  const st = a.u > 0 ? a.u0 : a.u0 + a.u;
  return [st, st + Math.abs(a.u)];
};

function arcArc(a1: BucataArc, a2: BucataArc): Intersectie {
  const dd = dist(a1.c, a2.c);
  if (dd <= TOL.geometrie && Math.abs(a1.r - a2.r) <= TOL.geometrie) {
    // Același cerc: se suprapun pe o porțiune, sau se ating la un capăt.
    const [s1, e1] = intervalUnghi(a1), [s2, e2] = intervalUnghi(a2);
    const puncte: Atingere[] = [];
    for (const k of [-2, -1, 0, 1, 2]) {
      const lo = Math.max(s1, s2 + k * DOI_PI), hi = Math.min(e1, e2 + k * DOI_PI);
      if ((hi - lo) * a1.r > TOL.geometrie) {
        const m = (lo + hi) / 2;
        return { puncte: [], suprapunere: { x: a1.c.x + a1.r * Math.cos(m), y: a1.c.y + a1.r * Math.sin(m) } };
      }
      if ((hi - lo) * a1.r >= -TOL.geometrie) {
        const p = { x: a1.c.x + a1.r * Math.cos(lo), y: a1.c.y + a1.r * Math.sin(lo) };
        puncte.push({ p, t1: prinde(paramArc(a1, p)), t2: prinde(paramArc(a2, p)) });
      }
    }
    return { puncte, suprapunere: null };
  }
  if (dd > a1.r + a2.r + TOL.geometrie || dd < Math.abs(a1.r - a2.r) - TOL.geometrie || dd === 0) return { puncte: [], suprapunere: null };
  const ex = (a2.c.x - a1.c.x) / dd, ey = (a2.c.y - a1.c.y) / dd;
  const x = (a1.r * a1.r - a2.r * a2.r + dd * dd) / (2 * dd);
  const h2 = a1.r * a1.r - x * x;
  const h = h2 > 0 ? Math.sqrt(h2) : 0;
  const baza = { x: a1.c.x + x * ex, y: a1.c.y + x * ey };
  const candidati = h <= TOL.geometrie ? [baza] : [{ x: baza.x - h * ey, y: baza.y + h * ex }, { x: baza.x + h * ey, y: baza.y - h * ex }];
  const puncte: Atingere[] = [];
  for (const p of candidati) {
    const t1 = paramArc(a1, p), t2 = paramArc(a2, p);
    if (inInterval(t1) && inInterval(t2)) puncte.push({ p, t1: prinde(t1), t2: prinde(t2) });
  }
  return { puncte, suprapunere: null };
}

function intersecteaza(b1: Bucata, b2: Bucata): Intersectie {
  if (b1.tip === 'L' && b2.tip === 'L') return linieLinie(b1, b2);
  if (b1.tip === 'L' && b2.tip === 'A') return { puncte: linieArc(b1, b2), suprapunere: null };
  if (b1.tip === 'A' && b2.tip === 'L') return { puncte: linieArc(b2, b1).map((x) => ({ p: x.p, t1: x.t2, t2: x.t1 })), suprapunere: null };
  return arcArc(b1 as BucataArc, b2 as BucataArc);
}

// ---------------------------------------------------------------------------------------------------------------
// Încrucișările (§2, „Încrucișările”).

/** Razele care pleacă din punctul de la s pe cale: înapoi și înainte (la un vârf, tangentele celor două bucăți). */
function raze(g: CaleGeom, s: number): Pct[] {
  const { k, t } = bucataLa(g, s);
  const B = g.bucati, b = B[k]!;
  const opus = (v: Pct): Pct => ({ x: -v.x, y: -v.y });
  const n = B.length;
  const laStart = (s - b.s0) <= TOL.geometrie * Math.max(1, b.l) || t <= 0;
  const laCapat = t >= 1;
  const rez: Pct[] = [];
  if (laStart) {
    const prev = k > 0 ? B[k - 1] : g.inchis ? B[n - 1] : undefined;
    if (prev) rez.push(opus(tangentaBucata(prev, 1)));
    rez.push(tangentaBucata(b, 0));
  } else if (laCapat) {
    rez.push(opus(tangentaBucata(b, 1)));
    const urm = k + 1 < n ? B[k + 1] : g.inchis ? B[0] : undefined;
    if (urm) rez.push(tangentaBucata(urm, 0));
  } else {
    const tg = tangentaBucata(b, t);
    rez.push(opus(tg), tg);
  }
  return rez;
}

const unghiDe = (v: Pct): number => Math.atan2(v.y, v.x);
/** |α − β| pe cerc, în [0, π]. */
const departare = (a: number, b: number): number => {
  const d = mod(a - b, DOI_PI);
  return Math.min(d, DOI_PI - d);
};
/** x e strict în arcul trigonometric de la a la b. */
const intre = (x: number, a: number, b: number): boolean => {
  const lung = mod(b - a, DOI_PI), poz = mod(x - a, DOI_PI);
  return poz > 0 && poz < lung;
};

export type ListaIncrucisari = { readonly incrucisari: readonly Incrucisare[]; readonly refuzuri: readonly Refuz[] };

/** Încrucișările căilor (§2), cu refuzurile lor. Calea i e „calea i + 1” în mesaje. */
export function gasesteIncrucisarile(cai: readonly Cale[]): ListaIncrucisari {
  return incrucisariDinGeometrie(cai.map(geometrie));
}

function incrucisariDinGeometrie(G: readonly CaleGeom[]): ListaIncrucisari {
  type Brut = { readonly p: Pct; readonly t: readonly [Trecere, Trecere] };
  const brute: Brut[] = [];
  const refuzuri: Refuz[] = [];
  const sDe = (b: Bucata, t: number): number => b.s0 + t * b.l;
  for (let i = 0; i < G.length; i++) {
    for (let j = i; j < G.length; j++) {
      const gi = G[i]!, gj = G[j]!;
      for (let k = 0; k < gi.bucati.length; k++) {
        for (let m = i === j ? k + 1 : 0; m < gj.bucati.length; m++) {
          const bk = gi.bucati[k]!, bm = gj.bucati[m]!;
          const x = intersecteaza(bk, bm);
          if (x.suprapunere) {
            refuzuri.push({ motiv: 'tangenta', punct: x.suprapunere, mesaj: `căile ${i + 1} și ${j + 1} se suprapun pe o porțiune, lângă ${scrie(x.suprapunere)}` });
          }
          for (const at of x.puncte) {
            // Vârful comun a două bucăți vecine ale aceleiași căi nu e o încrucișare.
            if (i === j) {
              const n = gi.bucati.length;
              const vecinDupa = m === k + 1 && dist(at.p, punctBucata(bk, 1)) <= TOL.grupare;
              const vecinInainte = gi.inchis && k === 0 && m === n - 1 && dist(at.p, punctBucata(bk, 0)) <= TOL.grupare;
              if (vecinDupa || vecinInainte) continue;
            }
            brute.push({ p: at.p, t: [{ cale: i, s: normS(gi, sDe(bk, at.t1)) }, { cale: j, s: normS(gj, sDe(bm, at.t2)) }] });
          }
        }
      }
    }
  }
  // Grupele: punctele la sub TOL.grupare; în fiecare, trecerile distincte.
  const grupe: { p: Pct; treceri: Trecere[] }[] = [];
  for (const b of brute) {
    let g = grupe.find((x) => dist(x.p, b.p) < TOL.grupare);
    if (!g) {
      g = { p: b.p, treceri: [] };
      grupe.push(g);
    }
    for (const t of b.t) {
      if (!g.treceri.some((u) => u.cale === t.cale && difS(G[t.cale]!, u.s, t.s) < TOL.grupare)) g.treceri.push(t);
    }
  }
  const incrucisari: Incrucisare[] = [];
  for (const g of grupe) {
    const T = [...g.treceri].sort((a, b) => a.cale - b.cale || a.s - b.s);
    if (T.length < 2) continue;
    const nume = [...new Set(T.map((t) => t.cale + 1))].join(', ');
    if (T.length > 2) {
      refuzuri.push({ motiv: 'tripla', punct: g.p, mesaj: `încrucișare triplă la ${scrie(g.p)}: ${T.length} treceri prin același punct (căile ${nume})` });
      continue;
    }
    // ÎNTREBARE: „la mai puțin de 0,01 mm de capătul unei căi deschise” = distanța în plan până la capetele căilor care
    // trec prin încrucișare (nu în lungul căii, nici capetele altor căi).
    let capat: { readonly d: number; readonly cale: number } | null = null;
    for (const t of T) {
      const gc = G[t.cale]!;
      if (gc.inchis) continue;
      const d = Math.min(dist(g.p, gc.start), dist(g.p, gc.capat));
      if (d < TOL.capat && (!capat || d < capat.d)) capat = { d, cale: t.cale };
    }
    if (capat) {
      refuzuri.push({ motiv: 'capat', punct: g.p, mesaj: `încrucișarea de la ${scrie(g.p)} e la ${capat.d.toFixed(4)} mm de capătul căii ${capat.cale + 1} (cel puțin ${TOL.capat} mm)` });
      continue;
    }
    const A = raze(G[T[0]!.cale]!, T[0]!.s).map(unghiDe), B = raze(G[T[1]!.cale]!, T[1]!.s).map(unghiDe);
    let minim = Math.PI;
    for (const a of A) for (const b of B) minim = Math.min(minim, departare(a, b));
    const alterneaza = A.length === 2 && B.length === 2 && intre(B[0]!, A[0]!, A[1]!) !== intre(B[1]!, A[0]!, A[1]!);
    if (minim < TOL.tangenta || !alterneaza) {
      refuzuri.push({ motiv: 'tangenta', punct: g.p, mesaj: `căile ${nume} se ating la ${scrie(g.p)} fără să se taie` });
      continue;
    }
    const unghi = (minim * 180) / Math.PI;
    if (unghi < TOL.unghiMinim - 1e-9) {
      refuzuri.push({ motiv: 'unghi', punct: g.p, mesaj: `căile ${nume} se taie la ${scrie(g.p)} sub ${unghi.toFixed(2)}° (cel puțin ${TOL.unghiMinim}°)` });
      continue;
    }
    incrucisari.push({ punct: g.p, treceri: [T[0]!, T[1]!], unghi });
  }
  incrucisari.sort((a, b) => a.treceri[0].cale - b.treceri[0].cale || a.treceri[0].s - b.treceri[0].s);
  return { incrucisari, refuzuri };
}

// ---------------------------------------------------------------------------------------------------------------
// Alternarea (răspunsul 3a) și inversările.

/**
 * Indicele trecerii de deasupra (0 sau 1, în `treceri`) al fiecărei încrucișări, după regula din precizare.
 * ÎNTREBARE: „de la începutul căii” e primul vârf din document (ca la calea închisă), nu capătul din care pornește freza.
 */
export function alternareaImplicita(nrCai: number, incrucisari: readonly Incrucisare[]): (0 | 1)[] {
  const sus: (boolean | undefined)[][] = incrucisari.map(() => [undefined, undefined]);
  for (let cale = 0; cale < nrCai; cale++) {
    const pe: { readonly c: number; readonly k: 0 | 1; readonly s: number }[] = [];
    incrucisari.forEach((x, c) => x.treceri.forEach((t, k) => { if (t.cale === cale) pe.push({ c, k: k as 0 | 1, s: t.s }); }));
    pe.sort((a, b) => a.s - b.s);
    let urmatoarea = true;
    for (const { c, k } of pe) {
      const r = sus[c]!;
      if (r[k] === undefined) {
        r[k] = urmatoarea;
        r[1 - k] = !urmatoarea;
      }
      urmatoarea = !r[k];
    }
  }
  return sus.map((r) => (r[0] ? 0 : 1));
}

/**
 * Inversările (§2, `incrucisari.inversate`), după alternare: fiecare punct întoarce încrucișarea cea mai apropiată de el
 * (la egalitate, prima din listă), dacă e la cel mult 0,5 mm; altfel avertismentul.
 * ÎNTREBARE: două puncte pe aceeași încrucișare o întorc de două ori (citirea literală: „fiecare întoarce …”).
 */
export function cuInversarile(
  incrucisari: readonly Incrucisare[], deasupra: readonly (0 | 1)[], inversate: readonly Pct[],
): { readonly deasupra: (0 | 1)[]; readonly avertismente: Avertisment[] } {
  const rez = [...deasupra];
  const avertismente: Avertisment[] = [];
  for (const p of inversate) {
    let best = -1, bd = Infinity;
    incrucisari.forEach((x, c) => {
      const d = dist(x.punct, p);
      if (d < bd) {
        bd = d;
        best = c;
      }
    });
    if (best >= 0 && bd <= TOL.inversare + 1e-12) rez[best] = rez[best] === 0 ? 1 : 0;
    else avertismente.push({ fel: 'inversare', punct: p, mesaj: `încrucișarea de la ${scrie(p)} nu mai e pe desen` });
  }
  return { deasupra: rez, avertismente };
}

// ---------------------------------------------------------------------------------------------------------------
// Freza și rampele.

/** Aruncă pe o freză fără sens. */
export function valideazaFreza(f: Freza): void {
  const D = f.diametru;
  if (!(Number.isFinite(D) && D > 0)) throw new Error(`freza: diametrul ${D} nu e pozitiv`);
  if (f.tip === 'v') {
    if (!(f.unghi > 0 && f.unghi < 180)) throw new Error(`freza V: unghiul ${f.unghi}° nu e în (0°, 180°)`);
    const v = f.varf ?? 0;
    if (!(v >= 0 && v < D)) throw new Error(`freza V: vârful ${v} nu e în [0, Ø)`);
  }
  if (f.tip === 'toroidala' && !(f.raza > 0 && f.raza < D / 2)) throw new Error(`freza toroidală: raza ${f.raza} nu e în (0, Ø/2)`);
  if (f.tip === 'profil') {
    const P = f.puncte;
    if (P.length < 2 || P[0]![0] !== 0 || P[0]![1] !== 0) throw new Error('freza profil: cel puțin două puncte, primul (0, 0)');
    for (let k = 1; k < P.length; k++) {
      if (!(P[k]![0] > P[k - 1]![0] && P[k]![1] >= P[k - 1]![1])) throw new Error(`freza profil: punctul ${k} nu e după cel dinainte`);
    }
    if (Math.abs(P[P.length - 1]![0] - D / 2) > 1e-9) throw new Error('freza profil: ultimul r nu e Ø/2');
  }
}

/**
 * Lățimea la față a frezei cu vârful la adâncimea d (§2, „Trecerea de deasupra”; precizarea 1: se ia la D): plata Ø;
 * V-ul vârful + 2·d·tan(θ/2), cel mult Ø; bila 2·√(d·(2R − d)) sub R, Ø peste; toroidala 2·(a + √(ρ² − (ρ − d)²)) sub ρ
 * (a = R − ρ), Ø peste; profilul 2·r(d), cu r(d) cea mai mică rază la care silueta urcă la d (Ø peste vârful ei).
 */
export function latimeLaFata(f: Freza, d: number): number {
  valideazaFreza(f);
  const D = f.diametru, R = D / 2;
  const x = Math.max(0, d);
  switch (f.tip) {
    case 'plata':
      return D;
    case 'v':
      return Math.min(D, (f.varf ?? 0) + 2 * x * Math.tan(((f.unghi / 2) * Math.PI) / 180));
    case 'bila':
      return x >= R ? D : 2 * Math.sqrt(x * (2 * R - x));
    case 'toroidala': {
      const rho = f.raza, a = R - rho;
      return x >= rho ? D : 2 * (a + Math.sqrt(rho * rho - (rho - x) * (rho - x)));
    }
    case 'profil': {
      const P = f.puncte;
      for (let k = 0; k + 1 < P.length; k++) {
        const [r0, h0] = P[k]!, [r1, h1] = P[k + 1]!;
        if (h0 < x && x <= h1) return 2 * (r0 + ((x - h0) / (h1 - h0)) * (r1 - r0));
        if (h0 >= x) return 2 * r0;
      }
      return D;
    }
  }
}

/** Freza ca sculă a oracolului simulării (V-ul cu vârful plat ca profil: conul trunchiat, ADR 0092). */
export function sculaSimulare(f: Freza): SculaOracol {
  valideazaFreza(f);
  switch (f.tip) {
    case 'plata':
    case 'bila':
      return { tip: f.tip, diametru: f.diametru };
    case 'toroidala':
      return { tip: 'toroidala', diametru: f.diametru, raza: f.raza };
    case 'profil':
      return { tip: 'profil', diametru: f.diametru, puncte: f.puncte.map((p) => [p[0], p[1]] as const) };
    case 'v': {
      const a = (f.varf ?? 0) / 2, R = f.diametru / 2;
      if (a === 0) return { tip: 'v', diametru: f.diametru, unghi: f.unghi };
      const cot = 1 / Math.tan(((f.unghi / 2) * Math.PI) / 180);
      return { tip: 'profil', diametru: f.diametru, puncte: [[0, 0], [a, 0], [R, (R - a) * cot]] };
    }
  }
}

/** Rampa pe [0, 1] (§1): liniar t, lin sin(πt/2); sub 0 e 0, peste 1 e 1. */
export function rampa(t: number, forma: FormaRampa = 'liniar'): number {
  if (!(t > 0)) return 0;
  if (t >= 1) return 1;
  return forma === 'lin' ? Math.sin((Math.PI * t) / 2) : t;
}

/** d₁(s), adâncimea capetelor de la §1, pe o cale de lungime P (s de la capătul din care pornește freza). */
export function adancimeCapete(D: number, P: number, s: number, canelura: CaneluraO | undefined): number {
  if (!canelura || canelura.capete === 'drept') return D;
  const forma = canelura.forma ?? 'liniar';
  const L = canelura.capete === 'fus' ? P / 2 : (canelura.lungimeRampa ?? 0);
  if (!(L > 0)) return D;
  const inceput = D * rampa(s / L, forma), sfarsit = D * rampa((P - s) / L, forma);
  switch (canelura.capete) {
    case 'inceput':
      return inceput;
    case 'sfarsit':
      return sfarsit;
    default:
      return Math.min(inceput, sfarsit);
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Hârtia.

export type Hartie = {
  readonly geom: readonly CaleGeom[];
  readonly incrucisari: readonly Incrucisare[];
  readonly refuzuri: readonly Refuz[];
  /** Indicele trecerii de deasupra, pe încrucișare, după alternare și inversări. */
  readonly deasupra: readonly (0 | 1)[];
  readonly avertismente: readonly Avertisment[];
  /** Câte unul pe încrucișare, în ordinea lor. */
  readonly intervale: readonly IntervalOprit[];
  /** Pe cale, intervalele unite (la o cale închisă, a în [0, P), b = a + lungimea). */
  readonly unite: readonly (readonly { readonly a: number; readonly b: number }[])[];
  /** Bucata de deasupra a fiecărei încrucișări (precizarea 2). */
  readonly bucatiDeasupra: readonly (readonly Bucata[])[];
  /** Distanța de la s la reuniunea intervalelor oprite ale căii (0 pe ele; Infinity fără intervale). */
  readonly distantaOprit: (cale: number, s: number) => number;
  /** d(s) pe cale (§2: minimul dintre rampa la loc și capetele de la §1). */
  readonly adancime: (cale: number, s: number) => number;
  /** d₁(s), doar capetele de la §1. */
  readonly adancimeCapete: (cale: number, s: number) => number;
};

function valideazaOperatia(op: OperatieIncrucisari): void {
  if (!(Number.isFinite(op.adancime) && op.adancime > 0)) throw new Error(`adâncimea ${op.adancime} nu e pozitivă`);
  if (!(Number.isFinite(op.pas) && op.pas > 0)) throw new Error(`pasul ${op.pas} nu e pozitiv`);
  const x = op.incrucisari;
  if (!(Number.isFinite(x.joc) && x.joc >= 0 && x.joc <= 50)) throw new Error(`incrucisari.joc ${x.joc} nu e în [0, 50]`);
  if (!(Number.isFinite(x.lungimeRampa) && x.lungimeRampa > 0 && x.lungimeRampa <= 10_000)) throw new Error(`incrucisari.lungimeRampa ${x.lungimeRampa} nu e în (0, 10 000]`);
  if (x.forma !== undefined && x.forma !== 'liniar' && x.forma !== 'lin') throw new Error(`incrucisari.forma ${String(x.forma)} necunoscută`);
  valideazaFreza(op.freza);
}

/** §1: capetele în rampă cer o cale deschisă, o lungime pozitivă și rampe care încap (refuzurile lucrării, 16.B↑b). */
function refuzuriCapete(op: OperatieIncrucisari, G: readonly CaleGeom[]): Refuz[] {
  const c = op.canelura;
  if (!c || c.capete === 'drept') return [];
  const rez: Refuz[] = [];
  G.forEach((g, i) => {
    if (g.inchis) {
      rez.push({ motiv: 'capete', mesaj: `calea ${i + 1} e închisă: capetele în rampă cer o cale deschisă` });
      return;
    }
    if (c.capete === 'fus') return;
    const L = c.lungimeRampa;
    if (L === undefined || !(L > 0)) rez.push({ motiv: 'capete', mesaj: `calea ${i + 1}: capetele în rampă cer lungimea rampei` });
    else if ((c.capete === 'amandoua' ? 2 * L : L) > g.lungime + TOL.geometrie) {
      rez.push({ motiv: 'capete', mesaj: `calea ${i + 1}: rampele (${L} mm) trec de calea de ${g.lungime.toFixed(3)} mm` });
    }
  });
  return rez;
}

/**
 * Capătul componentei {f < 0} care conține s0 (f(s0) < 0), spre `limita`: pași de `pas`, apoi bisecție până la ~1e-12 mm.
 * Întoarce limita dacă f rămâne negativă până acolo.
 */
function capatComponenta(f: (s: number) => number, s0: number, limita: number, pas: number): number {
  const dir = limita >= s0 ? 1 : -1;
  let a = s0;
  while (dir * (limita - a) > 0) {
    const b = dir > 0 ? Math.min(a + pas, limita) : Math.max(a - pas, limita);
    if (f(b) >= 0) {
      let lo = a, hi = b;
      for (let it = 0; it < 100 && Math.abs(hi - lo) > 1e-12; it++) {
        const m = (lo + hi) / 2;
        if (f(m) >= 0) hi = m;
        else lo = m;
      }
      return hi;
    }
    a = b;
  }
  return limita;
}

/** Totul pe hârtie (antetul, pașii 1–7). */
export function peHartie(op: OperatieIncrucisari): Hartie {
  valideazaOperatia(op);
  const G = op.cai.map(geometrie);
  const D = op.adancime;
  const { incrucisari, refuzuri: refInc } = incrucisariDinGeometrie(G);
  const refuzuri: Refuz[] = [...refInc, ...refuzuriCapete(op, G)];
  const { deasupra, avertismente } = cuInversarile(incrucisari, alternareaImplicita(G.length, incrucisari), op.incrucisari.inversate ?? []);

  const adCapete = (i: number, s: number): number => {
    const g = G[i]!;
    const x = normS(g, s);
    return adancimeCapete(D, g.lungime, op.directieInversa ? g.lungime - x : x, op.canelura);
  };

  // Precizarea 1: w și R_d la D (aceeași freză), R = w/2 + joc + R_d.
  const w = latimeLaFata(op.freza, D);
  const R = w / 2 + op.incrucisari.joc + w / 2;
  const h = R / SIN_UNGHI_MINIM;

  const intervale: IntervalOprit[] = [];
  const bucatiDeasupra: Bucata[][] = [];
  incrucisari.forEach((x, c) => {
    const sus = x.treceri[deasupra[c]!]!, jos = x.treceri[1 - deasupra[c]!]!;
    // Precizarea 2: bucata de deasupra, h de fiecare parte (tăiată la capete; ciclic pe o cale închisă).
    const bucata = fereastra(G[sus.cale]!, sus.s - h, sus.s + h);
    bucatiDeasupra.push(bucata);
    const gj = G[jos.cale]!;
    const f = (s: number): number => distantaLa(punctLa(gj, s), bucata).d - R;
    const pas = R / 200;
    let a: number, b: number;
    if (!gj.inchis) {
      a = capatComponenta(f, jos.s, 0, pas);
      b = capatComponenta(f, jos.s, gj.lungime, pas);
    } else {
      // Pe o cale închisă, componenta poate ocoli toată calea: înainte cel mult o tură, înapoi cât a rămas din ea.
      b = capatComponenta(f, jos.s, jos.s + gj.lungime, pas);
      a = b - jos.s >= gj.lungime ? b - gj.lungime : capatComponenta(f, jos.s, b - gj.lungime, pas);
    }
    intervale.push({ incrucisare: c, cale: jos.cale, a, b, latime: w, raza: R });
  });

  // Reuniunile pe căi (pentru raport); distanța la reuniune e minimul distanțelor la intervale.
  const peCale: { a: number; b: number }[][] = G.map(() => []);
  for (const iv of intervale) peCale[iv.cale]!.push({ a: iv.a, b: iv.b });
  const distantaOprit = (i: number, s: number): number => {
    const g = G[i]!, L = peCale[i]!;
    let best = Infinity;
    for (const iv of L) {
      if (!g.inchis) {
        best = Math.min(best, Math.max(0, iv.a - s, s - iv.b));
        continue;
      }
      if (iv.b - iv.a >= g.lungime) return 0;
      const x = normS(g, s);
      for (const k of [-2, -1, 0, 1, 2]) best = Math.min(best, Math.max(0, iv.a + k * g.lungime - x, x - iv.b - k * g.lungime));
    }
    return best;
  };
  const unite = G.map((g, i) => uneste(g, peCale[i]!));

  // Precizarea 3: o trecere de deasupra în intervalul oprit al căii ei, lărgit cu lungimea rampei.
  const L = op.incrucisari.lungimeRampa;
  incrucisari.forEach((x, c) => {
    const sus = x.treceri[deasupra[c]!]!;
    for (const iv of intervale) {
      if (iv.cale !== sus.cale) continue;
      const g = G[sus.cale]!;
      const s = normS(g, sus.s);
      const inauntru = g.inchis
        ? (iv.b - iv.a + 2 * L >= g.lungime || [-2, -1, 0, 1, 2].some((k) => s + k * g.lungime >= iv.a - L && s + k * g.lungime <= iv.b + L))
        : s >= iv.a - L && s <= iv.b + L;
      if (inauntru) {
        const alta = incrucisari[iv.incrucisare]!.punct;
        refuzuri.push({ motiv: 'aproape', punct: x.punct, mesaj: `încrucișările de la ${scrie(x.punct)} și ${scrie(alta)} sunt prea aproape` });
      }
    }
  });

  const forma = op.incrucisari.forma ?? 'liniar';
  const adancime = (i: number, s: number): number => Math.min(adCapete(i, s), D * rampa(distantaOprit(i, s) / L, forma));
  return { geom: G, incrucisari, refuzuri, deasupra, avertismente, intervale, unite, bucatiDeasupra, distantaOprit, adancime, adancimeCapete: adCapete };
}

/** Intervalele unite (se ating sau se suprapun); pe o cale închisă, a adus în [0, P), iar ultimul se poate uni cu primul. */
function uneste(g: CaleGeom, L: readonly { a: number; b: number }[]): { a: number; b: number }[] {
  if (L.length === 0) return [];
  const P = g.lungime;
  const x = L.map((iv) => {
    if (!g.inchis) return { a: iv.a, b: iv.b };
    const len = Math.min(P, iv.b - iv.a);
    const a = normS(g, iv.a);
    return { a, b: a + len };
  }).sort((p, q) => p.a - q.a);
  const rez: { a: number; b: number }[] = [];
  for (const iv of x) {
    const u = rez[rez.length - 1];
    if (u && iv.a <= u.b + TOL.geometrie) u.b = Math.max(u.b, iv.b);
    else rez.push({ ...iv });
  }
  if (g.inchis && rez.length > 1) {
    const prim = rez[0]!, ultim = rez[rez.length - 1]!;
    if (ultim.b >= prim.a + P - TOL.geometrie) {
      ultim.b = Math.max(ultim.b, prim.b + P);
      rez.shift();
    }
  }
  if (g.inchis && rez.length === 1 && rez[0]!.b - rez[0]!.a >= P - TOL.geometrie) return [{ a: 0, b: P }];
  return rez;
}

// ---------------------------------------------------------------------------------------------------------------
// Suprafața de pe hârtie.

/**
 * z(q) = min(0, min pe căi și pe s de −d(s) + h(|P(s) − q|)) pe |P(s) − q| ≤ R_freză, cu s eșantionat la cel mult δ
 * (capetele incluse). Eșantionarea stă deasupra minimului exact cu cel mult Lip·δ/2, Lip = panta lui d în s plus panta
 * siluetei (|d/ds |P(s) − q|| ≤ 1); `lip` o dă.
 */
export function suprafataPeHartie(hartie: Hartie, op: OperatieIncrucisari, delta: number): { readonly z: (x: number, y: number) => number; readonly lip: number } {
  const scula = sculaSimulare(op.freza);
  const S = silueta(scula);
  const R = S.raza;
  const xs: number[] = [], ys: number[] = [], ds: number[] = [];
  hartie.geom.forEach((g, i) => {
    const n = Math.max(1, Math.ceil(g.lungime / delta));
    const ultim = g.inchis ? n - 1 : n;
    for (let k = 0; k <= ultim; k++) {
      const s = (k * g.lungime) / n;
      const d = hartie.adancime(i, s);
      if (!(d > 0)) continue;
      const p = punctLa(g, s);
      xs.push(p.x);
      ys.push(p.y);
      ds.push(d);
    }
  });
  const cutii = new Map<string, number[]>();
  const cheie = (i: number, j: number): string => `${i},${j}`;
  for (let k = 0; k < xs.length; k++) {
    const c = cheie(Math.floor(xs[k]! / R), Math.floor(ys[k]! / R));
    let l = cutii.get(c);
    if (!l) cutii.set(c, (l = []));
    l.push(k);
  }
  const z = (x: number, y: number): number => {
    let best = 0;
    const ci = Math.floor(x / R), cj = Math.floor(y / R);
    for (let di = -1; di <= 1; di++) {
      for (let dj = -1; dj <= 1; dj++) {
        const l = cutii.get(cheie(ci + di, cj + dj));
        if (!l) continue;
        for (const k of l) {
          const r = Math.hypot(xs[k]! - x, ys[k]! - y);
          if (r > R) continue;
          const v = -ds[k]! + S.h(r);
          if (v < best) best = v;
        }
      }
    }
    return best;
  };
  const D = op.adancime;
  const panta = (forma: FormaRampa | undefined, L: number): number => (D / L) * (forma === 'lin' ? Math.PI / 2 : 1);
  let pantaD = panta(op.incrucisari.forma, op.incrucisari.lungimeRampa);
  const c = op.canelura;
  if (c && c.capete !== 'drept') {
    const L = c.capete === 'fus' ? Math.min(...hartie.geom.map((g) => g.lungime / 2)) : (c.lungimeRampa ?? Infinity);
    pantaD += panta(c.forma, L);
  }
  return { z, lip: pantaD + pantaUtila(scula, D, delta) };
}

// ---------------------------------------------------------------------------------------------------------------
// Judecata programului.

export type FelIncalcare = 'refuz' | 'program' | 'inel' | 'oprit' | 'adancime' | 'sub-hartie' | 'pas' | 'rapida';

export type IncalcareIncrucisari = {
  readonly fel: FelIncalcare;
  readonly mesaj: string;
  /** Câte celule sau eșantioane au căzut în grupa ei (cel mai rău e în mesaj). */
  readonly cate: number;
  readonly x?: number;
  readonly y?: number;
  readonly linia?: number;
  /** Cel mai rău: cât e tăiat în inel, sau abaterea față de hârtie (mm). */
  readonly valoare?: number;
};

export type IntrareJudecata = {
  readonly op: OperatieIncrucisari;
  readonly text: string;
  /** Fereastra simulării (Z0 = fața de sus: `sus` lipsă sau 0), în cadrul căilor și al programului. */
  readonly grila: GrilaOracol;
  /** Foaia porții (pasul pe trecere): originea în stânga-jos, Z0 sus. */
  readonly foaie: { readonly latime: number; readonly inaltime: number; readonly grosime: number };
  /** Diviziunea eșantionării simulării (`judeca`); implicit 4. */
  readonly div?: number;
};

export type JudecataIncrucisari = {
  readonly incalcari: readonly IncalcareIncrucisari[];
  readonly hartie: Hartie;
  readonly masuri: {
    /** Celulele inelului judecate (în inel și netăiate de hârtie). */
    readonly celuleInel: number;
    /** Celulele de pe liniile căilor judecate. */
    readonly celuleLinie: number;
    /** Eșantioanele mutărilor sub față judecate. */
    readonly esantioane: number;
    readonly tolAdancime: number;
    readonly tolSub: number;
  };
};

type Grupa = { fel: FelIncalcare; mesaj: string; cate: number; valoare: number; x: number; y: number; linia?: number };

/** Judecata (antetul, A–D). Gol = programul trece. */
export function judecaProgramul(x: IntrareJudecata): JudecataIncrucisari {
  const { op, text, grila } = x;
  const hartie = peHartie(op);
  const goale = { celuleInel: 0, celuleLinie: 0, esantioane: 0, tolAdancime: 0, tolSub: 0 };
  if (hartie.refuzuri.length) {
    const mesaj = `operația trebuia refuzată: ${hartie.refuzuri.map((r) => r.mesaj).join('; ')}`;
    return { incalcari: [{ fel: 'refuz', mesaj, cate: hartie.refuzuri.length }], hartie, masuri: goale };
  }
  if ((grila.sus ?? 0) !== 0) throw new Error('grila: fața de sus e Z0');

  let sim: ReturnType<typeof judeca>;
  let mutari: ReturnType<typeof citesteGcode>;
  try {
    sim = judeca(text, grila, sculaSimulare(op.freza), { div: x.div ?? 4 });
    mutari = citesteGcode(text);
  } catch (e) {
    return { incalcari: [{ fel: 'program', mesaj: `programul nu se poate simula: ${(e as Error).message}`, cate: 1 }], hartie, masuri: goale };
  }

  const { nx, ny } = dimensiuni(grila);
  const c = grila.celula;
  const delta = Math.min(c / 4, 0.01);
  const { z: zH, lip } = suprafataPeHartie(hartie, op, delta);
  // B: rotunjirea programului, marja simulării (oracolul ≥ exactul cu cel mult atât) și eșantionarea hârtiei.
  const tolAdancime = TOL.program + sim.marja + lip * delta;
  // C: vârful e exact; doar rotunjirea și eșantionarea hârtiei.
  const tolSub = TOL.program + (lip * delta) / 2;
  const perete = new Map<number, number>();
  sim.perete.celule.forEach((k, i) => perete.set(k, sim.perete.jos[i]!));
  const centru = (i: number, j: number): Pct => ({ x: grila.x0 + (i + 0.5) * c, y: grila.y0 + (j + 0.5) * c });

  const grupe = new Map<string, Grupa>();
  const noteaza = (cheie: string, fel: FelIncalcare, valoare: number, p: Pct, mesaj: () => string, linia?: number): void => {
    const g = grupe.get(cheie);
    if (!g) {
      const n: Grupa = { fel, mesaj: mesaj(), cate: 1, valoare, x: p.x, y: p.y };
      if (linia !== undefined) n.linia = linia;
      grupe.set(cheie, n);
      return;
    }
    g.cate++;
    if (valoare > g.valoare) {
      g.valoare = valoare;
      g.mesaj = mesaj();
      g.x = p.x;
      g.y = p.y;
      if (linia !== undefined) g.linia = linia;
    }
  };

  // A. Inelul din jurul trecerii de deasupra, pe w de o parte și de alta a încrucișării.
  let celuleInel = 0;
  const joc = op.incrucisari.joc;
  hartie.incrucisari.forEach((inc, k) => {
    const iv = hartie.intervale[k]!;
    const w = iv.latime;
    const lo = w / 2 + TOL.inelMargine, hi = w / 2 + joc - TOL.inelMargine;
    if (!(hi > lo)) return;
    const sus = inc.treceri[hartie.deasupra[k]!]!;
    const gSus = hartie.geom[sus.cale]!;
    const bucata = hartie.bucatiDeasupra[k]!;
    const raza = w + hi + 2 * c;
    const i0 = Math.max(0, Math.floor((inc.punct.x - raza - grila.x0) / c)), i1 = Math.min(nx - 1, Math.floor((inc.punct.x + raza - grila.x0) / c));
    const j0 = Math.max(0, Math.floor((inc.punct.y - raza - grila.y0) / c)), j1 = Math.min(ny - 1, Math.floor((inc.punct.y + raza - grila.y0) / c));
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) {
        const q = centru(i, j);
        const { d, s } = distantaLa(q, bucata);
        if (d < lo || d > hi || difS(gSus, s, sus.s) > w) continue;
        if (zH(q.x, q.y) < -TOL.inel) continue; // hârtia însăși taie aici (altă cale)
        celuleInel++;
        const zs = sim.z[j * nx + i]!;
        if (zs < -TOL.inel) {
          noteaza(`inel|${k}`, 'inel', -zs, q, () => `inelul încrucișării de la ${scrie(inc.punct)} e tăiat: ${(-zs).toFixed(3)} mm la ${scrie(q)}, la ${d.toFixed(3)} mm de calea de deasupra (inelul: ${(w / 2).toFixed(3)}…${(w / 2 + joc).toFixed(3)})`);
        }
      }
    }
  });

  // B. Adâncimea pe linia fiecărei căi, celulă cu celulă.
  let celuleLinie = 0;
  const vazute = new Set<number>();
  hartie.geom.forEach((g, cale) => {
    const n = Math.max(1, Math.ceil(g.lungime / (c / 2)));
    for (let k = 0; k <= n; k++) {
      const s = (k * g.lungime) / n;
      const p = punctLa(g, s);
      const i = Math.floor((p.x - grila.x0) / c), j = Math.floor((p.y - grila.y0) / c);
      if (i < 0 || j < 0 || i >= nx || j >= ny) continue;
      const idx = j * nx + i;
      if (vazute.has(idx)) continue;
      vazute.add(idx);
      celuleLinie++;
      const q = centru(i, j);
      const ze = zH(q.x, q.y), zs = sim.z[idx]!;
      if (zs - ze > tolAdancime) {
        const jos = perete.get(idx);
        if (jos !== undefined && jos - ze <= tolAdancime) continue;
        noteaza(`adancime|${cale}`, 'adancime', zs - ze, q, () => `calea ${cale + 1}, s ${s.toFixed(3)}: tăiat ${(-zs).toFixed(3)} mm la ${scrie(q)}, pe hârtie ${(-ze).toFixed(3)} (prea puțin)`);
      } else if (ze - zs > tolAdancime) {
        const fel: FelIncalcare = hartie.distantaOprit(cale, s) <= 0 ? 'oprit' : 'adancime';
        noteaza(`${fel}|${cale}`, fel, ze - zs, q, () => `calea ${cale + 1}, s ${s.toFixed(3)}: tăiat ${(-zs).toFixed(3)} mm la ${scrie(q)}, pe hârtie ${(-ze).toFixed(3)} (prea adânc${fel === 'oprit' ? ', pe intervalul oprit' : ''})`);
      }
    }
  });

  // C. Niciun vârf sub hârtie (pe intervalul oprit: nimic tăiat de trecerea de dedesubt).
  let esantioane = 0;
  const pePeOprit = (p: Pct): boolean => hartie.geom.some((g, cale) => {
    const { d, s } = distantaLa(p, g.bucati);
    return d <= TOL.aproape && hartie.distantaOprit(cale, s) <= 0;
  });
  for (const m of mutari) {
    const [ax, ay, az] = m.a, [bx, by, bz] = m.b;
    if (Math.min(az, bz) >= -TOL.inel) continue;
    let punct: (t: number) => readonly [number, number];
    let lxy: number;
    if (m.tip === 'linie') {
      lxy = Math.hypot(bx - ax, by - ay);
      punct = (t) => [ax + (bx - ax) * t, ay + (by - ay) * t];
    } else {
      const [cx, cy] = m.centru;
      const r0 = Math.hypot(ax - cx, ay - cy), r1 = Math.hypot(bx - cx, by - cy);
      const u0 = Math.atan2(ay - cy, ax - cx), du = unghiArc(m);
      lxy = Math.abs(du) * Math.max(r0, r1);
      punct = (t) => {
        const u = u0 + du * t, r = r0 + (r1 - r0) * t;
        return [cx + r * Math.cos(u), cy + r * Math.sin(u)];
      };
    }
    const n = Math.max(1, Math.ceil(Math.max(lxy, Math.abs(bz - az)) / delta));
    for (let k = 0; k <= n; k++) {
      const t = k / n;
      const zt = az + (bz - az) * t;
      if (zt >= -TOL.inel) continue;
      const [px, py] = punct(t);
      esantioane++;
      const ze = zH(px, py);
      if (zt < ze - tolSub) {
        const p = { x: px, y: py };
        const fel: FelIncalcare = pePeOprit(p) ? 'oprit' : 'sub-hartie';
        noteaza(`${fel}|m`, fel, ze - zt, p, () => `linia ${m.linie}: vârful la Z ${zt.toFixed(3)} în ${scrie(p)}, sub hârtie (${ze.toFixed(3)})${fel === 'oprit' ? ', pe intervalul oprit' : ''}`, m.linie);
      }
    }
  }

  // D. Pasul pe trecere, rapidele prin material, programul necitibil: poarta invariantelor (1, 3, 6).
  const ctx: ContextPoarta = {
    foaie: x.foaie, origine: 'stanga-jos', z0: 'sus', diametruScula: op.freza.diametru, pas: op.pas, supracursa: 0, asteptareAx: 0,
  };
  const incalcari: IncalcareIncrucisari[] = [];
  for (const v of poarta(text, ctx)) {
    const fel: FelIncalcare | null = v.invarianta === 1 ? 'pas' : v.invarianta === 3 ? 'rapida' : v.invarianta === 6 ? 'program' : null;
    if (fel) incalcari.push({ fel, mesaj: `[${v.invarianta}] ${v.mesaj}`, cate: 1, linia: v.linia });
  }
  for (const g of grupe.values()) {
    const v: IncalcareIncrucisari = { fel: g.fel, mesaj: g.cate > 1 ? `${g.mesaj} (și încă ${g.cate - 1})` : g.mesaj, cate: g.cate, x: g.x, y: g.y, valoare: g.valoare };
    incalcari.push(g.linia === undefined ? v : { ...v, linia: g.linia });
  }
  return { incalcari, hartie, masuri: { celuleInel, celuleLinie, esantioane, tolAdancime, tolSub } };
}
