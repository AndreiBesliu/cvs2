/**
 * Cazurile pe hârtie ale încrucișărilor împletite (ADR 0306 §2, precizarea din 29.11 și cele trei precizări ale
 * coordonatorului; §1 pentru capete), scrise de mână din geometrie, nu socotite de oracol. ZERO importuri din `src/`.
 *
 * Implicitul (`OP`): adâncimea D = 3, pasul 1,5, freza plată Ø6, jocul 0,5, rampa la loc de 5 mm, liniară. Freza e aceeași
 * deasupra și dedesubt, deci w = Ø = 6, R_d = 3 și raza opririi R = w/2 + joc + R_d = 6,5 (cu V60 Ø12 cu vârful 0,2: w =
 * 0,2 + 2·3·tan 30° = 0,2 + 2√3, R = w + 0,5). Pe o trecere de dedesubt care taie calea de deasupra sub unghiul θ (linii
 * drepte), punctul de la t de încrucișare e la t·sin θ de ea, deci intervalul oprit e poziția ± R / sin θ; la 90°, ± R.
 * Adâncimea: d(s) = min(d₁(s), D·rampa(dist(s, U) / 5)), rampa liniară t sau lină sin(πt/2).
 *
 * Cazurile, câte unul pe rând:
 *  K1  două linii perpendiculare: (20,50)→(80,50) și (50,20)→(50,80); încrucișarea (50, 50), s = 30 pe amândouă, 90°;
 *      deasupra prima cale (prima trecere a primei căi); dedesubt, U = [30 − 6,5, 30 + 6,5] = [23,5; 36,5], rampa până la
 *      18,5 și de la 41,5;
 *  K1l la fel, cu rampa lină: d(21) = 3·sin(π/4), d(20) = 3·sin(0,35π), d(38) = 3·sin(0,15π);
 *  K2  două linii la 45°: (0,0)→(100,0) și (30,−20)→(70,20); încrucișarea (50, 0), s = 50 și 20√2; U = 20√2 ± 6,5√2;
 *  K3  „opt”, o cale închisă (0,0)→(40,40)→(40,0)→(0,40): diagonalele se taie în (20, 20), la s = 20√2 și 60√2 + 40;
 *      deasupra trecerea întâi; U = 60√2 + 40 ± 6,5; K3b același „opt” pornit din (22, 18), cu încrucișarea întoarsă:
 *      U = 2√2 ± 6,5 trece peste primul vârf (distanța ciclică);
 *  K4  trei linii care se taie două câte două: L0 (0,0)→(120,0), L1 (20,−20)→(90,50), L2 (100,−20)→(30,50); încrucișările
 *      (40, 0) L0×L1 la 45°, (80, 0) L0×L2 la 45°, (60, 20) L1×L2 la 90°; alternarea: L0 sus, jos; L1 jos, sus; L2 sus, jos;
 *  K5  un cerc (centrul (50, 50), raza 20, două semicercuri cu bulge 1 din (30, 50)) tăiat de linia (50,10)→(50,90): jos
 *      (50, 30) la s = 10π pe cerc și 20 pe linie, sus (50, 70) la 30π și 60; pe linie U = [13,5; 26,5], pe cerc
 *      30π ± 20·asin(6,5 / 20) (punctul cercului de la unghiul 90° ± α e la 20·sin α de linie); K5b un sfert de cerc
 *      (bulge √2 − 1, centrul pe stânga coardei) tăiat de x = 60 la 60°;
 *  K6  inversarea: K1 cu (50,3; 50,2) (la 0,36 mm): deasupra trece a doua cale, U pe prima; K6b (60, 60) și (50; 50,6),
 *      nicio încrucișare la 0,5 mm: nimic întors, două avertismente; K6c (50,5; 50), la exact 0,5: întoarsă; K6d două
 *      puncte pe aceeași încrucișare: întoarsă de două ori (ÎNTREBARE din oracol);
 *  K7  refuzurile: tangenta (cercul din K5 și linia y = 70; un colț care atinge o linie fără s-o taie), 9° (refuz), 10° și 11° (permise, U = 40 ± 6,5 / sin θ), tripla
 *      (trei linii prin (50, 0)), capătul (o linie care pornește la 0,005 mm sub cealaltă; la 0,02 mm, permisă, cu U de la
 *      capăt), capetele de la §1 pe o cale închisă și cu rampe care nu încap, „prea aproape” (două verticale la 8 mm pe o
 *      orizontală: intervalul de la x = 58, lărgit cu 5, cuprinde trecerea de deasupra de la x = 50; o buclă de 4 mm a
 *      unei căi cu ea însăși);
 *  K8  freza în V60 Ø12 cu vârful 0,2 pe K1: w = 0,2 + 2√3, U = 30 ± (0,7 + 2√3);
 *  K9  capetele „amândouă” cu rampa de 10 pe K1: d₁ = min(3s/10, 3(60 − s)/10, 3) pe ambele căi;
 *  K10 capătul „început” cu rampa de 40, V60: pe calea de deasupra d(30) = 2,25, dar w rămâne la D (precizarea 1);
 *      K10i cu Direcția inversă: începutul e la s = 60;
 *  K11 „fus” cu rampa lină pe K1: L = 30, d₁(15) = 3·sin(π/4);
 *  K12 pentagrama {5/2} cu vârfurile pe cercul de rază 50 la 90° + 144°·k: cinci încrucișări ale aceleiași căi, pe cercul
 *      de rază 50·cos 72° / cos 36°, la 72°; alternarea perfectă: sus, jos, … pe toate cele zece treceri;
 *  K13 o orizontală dedesubt la două verticale la 10 mm (una întoarsă): [23,5; 36,5] ∪ [33,5; 46,5] = [23,5; 46,5].
 */
import type { Cale, CaneluraO, Freza, IncrucisariO, MotivRefuz, OperatieIncrucisari, Pct, Trecere } from './incrucisari.ts';

export const R2 = Math.SQRT2;
const RAD = Math.PI / 180;

export const PLATA6: Freza = { tip: 'plata', diametru: 6 };
export const V60: Freza = { tip: 'v', diametru: 12, unghi: 60, varf: 0.2 };
export const INC: IncrucisariO = { joc: 0.5, lungimeRampa: 5 };

export const linie = (x1: number, y1: number, x2: number, y2: number): Cale =>
  ({ inchis: false, varfuri: [{ p: { x: x1, y: y1 }, s: { tip: 'L' } }, { p: { x: x2, y: y2 }, s: { tip: 'L' } }] });
export const poligon = (puncte: readonly (readonly [number, number])[], inchis: boolean): Cale =>
  ({ inchis, varfuri: puncte.map(([x, y]) => ({ p: { x, y }, s: { tip: 'L' as const } })) });
/** Cercul din două semicercuri trigonometrice (bulge 1), din (cx − r, cy). */
export const cerc = (cx: number, cy: number, r: number): Cale =>
  ({ inchis: true, varfuri: [{ p: { x: cx - r, y: cy }, s: { tip: 'A', bulge: 1 } }, { p: { x: cx + r, y: cy }, s: { tip: 'A', bulge: 1 } }] });

/** O operație cu implicitul de mai sus. */
export const op = (cai: readonly Cale[], x: { readonly freza?: Freza; readonly incrucisari?: IncrucisariO; readonly canelura?: CaneluraO; readonly directieInversa?: boolean } = {}): OperatieIncrucisari => {
  const o: OperatieIncrucisari = { cai, adancime: 3, pas: 1.5, freza: x.freza ?? PLATA6, incrucisari: x.incrucisari ?? INC };
  return {
    ...o,
    ...(x.canelura ? { canelura: x.canelura } : {}),
    ...(x.directieInversa ? { directieInversa: true } : {}),
  };
};

export type IncrucisareHartie = {
  readonly punct: Pct;
  readonly treceri: readonly [Trecere, Trecere];
  /** Grade. */
  readonly unghi: number;
  /** Trecerea de deasupra. */
  readonly deasupra: Trecere;
};

export type CazIncrucisari = {
  readonly nume: string;
  readonly op: OperatieIncrucisari;
  /** Motivele refuzurilor, în ordine alfabetică (lipsă = nu se verifică; [] = niciunul). */
  readonly refuzuri?: readonly MotivRefuz[];
  readonly incrucisari?: readonly IncrucisareHartie[];
  /** Pe cale, intervalele oprite unite [a, b]. */
  readonly unite?: readonly (readonly (readonly [number, number])[])[];
  /** [calea, s, d(s)]. */
  readonly adancimi?: readonly (readonly [number, number, number])[];
  readonly avertismente?: number;
  /** w și R, ale tuturor încrucișărilor. */
  readonly latime?: number;
  readonly raza?: number;
  /** Rolurile trecerilor unei căi, în ordinea lui s. */
  readonly alternare?: readonly { readonly cale: number; readonly roluri: string }[];
  /** Câte încrucișări (fără să le dea pe toate). */
  readonly numar?: number;
  /** Fiecare încrucișare la raza aceasta de origine și la unghiul acesta (pentagrama). */
  readonly peCerc?: { readonly raza: number; readonly unghi: number };
};

const K1_CAI = [linie(20, 50, 80, 50), linie(50, 20, 50, 80)];
const K1_INC: readonly IncrucisareHartie[] = [{ punct: { x: 50, y: 50 }, treceri: [{ cale: 0, s: 30 }, { cale: 1, s: 30 }], unghi: 90, deasupra: { cale: 0, s: 30 } }];
const K1_INV: readonly IncrucisareHartie[] = [{ punct: { x: 50, y: 50 }, treceri: [{ cale: 0, s: 30 }, { cale: 1, s: 30 }], unghi: 90, deasupra: { cale: 1, s: 30 } }];
const RV = 0.7 + 2 * Math.sqrt(3);
const ALFA = Math.asin(6.5 / 20);

/** O linie de 80 mm prin (50, 0), la unghiul dat față de orizontală. */
const inclinata = (grade: number): Cale =>
  linie(50 - 40 * Math.cos(grade * RAD), -40 * Math.sin(grade * RAD), 50 + 40 * Math.cos(grade * RAD), 40 * Math.sin(grade * RAD));

/** Pentagrama: vârfurile la 90° + 144°·k pe cercul de rază 50. */
const PENTAGRAMA = poligon([0, 1, 2, 3, 4].map((k) => [50 * Math.cos((90 + 144 * k) * RAD), 50 * Math.sin((90 + 144 * k) * RAD)] as const), true);

export const CAZURI: readonly CazIncrucisari[] = [
  {
    nume: 'K1 două linii perpendiculare',
    op: op(K1_CAI),
    refuzuri: [],
    incrucisari: K1_INC,
    latime: 6,
    raza: 6.5,
    unite: [[], [[23.5, 36.5]]],
    adancimi: [
      [0, 0, 3], [0, 30, 3], [0, 60, 3],
      [1, 0, 3], [1, 18.5, 3], [1, 20, 2.1], [1, 21, 1.5], [1, 23.5, 0], [1, 30, 0], [1, 36.5, 0], [1, 38, 0.9], [1, 39, 1.5], [1, 41.5, 3], [1, 60, 3],
    ],
    avertismente: 0,
  },
  {
    nume: 'K1l două linii perpendiculare, rampa lină',
    op: op(K1_CAI, { incrucisari: { ...INC, forma: 'lin' } }),
    refuzuri: [],
    unite: [[], [[23.5, 36.5]]],
    adancimi: [[1, 18.5, 3], [1, 20, 3 * Math.sin(0.35 * Math.PI)], [1, 21, 3 * Math.sin(Math.PI / 4)], [1, 23.5, 0], [1, 38, 3 * Math.sin(0.15 * Math.PI)], [1, 41.5, 3]],
  },
  {
    nume: 'K2 două linii la 45°',
    op: op([linie(0, 0, 100, 0), linie(30, -20, 70, 20)]),
    refuzuri: [],
    incrucisari: [{ punct: { x: 50, y: 0 }, treceri: [{ cale: 0, s: 50 }, { cale: 1, s: 20 * R2 }], unghi: 45, deasupra: { cale: 0, s: 50 } }],
    unite: [[], [[13.5 * R2, 26.5 * R2]]],
    adancimi: [[1, 13.5 * R2, 0], [1, 13.5 * R2 - 2.5, 1.5], [1, 26.5 * R2 + 5, 3], [1, 0, 3], [0, 50, 3]],
  },
  {
    nume: 'K3 un „opt” închis, încrucișat cu el însuși',
    op: op([poligon([[0, 0], [40, 40], [40, 0], [0, 40]], true)]),
    refuzuri: [],
    incrucisari: [{ punct: { x: 20, y: 20 }, treceri: [{ cale: 0, s: 20 * R2 }, { cale: 0, s: 60 * R2 + 40 }], unghi: 90, deasupra: { cale: 0, s: 20 * R2 } }],
    unite: [[[60 * R2 + 33.5, 60 * R2 + 46.5]]],
    adancimi: [[0, 60 * R2 + 40, 0], [0, 20 * R2, 3], [0, 60 * R2 + 49, 1.5], [0, 60 * R2 + 31, 1.5], [0, 0, 3]],
    alternare: [{ cale: 0, roluri: 'sus jos' }],
  },
  {
    nume: 'K4 trei linii care se taie două câte două',
    op: op([linie(0, 0, 120, 0), linie(20, -20, 90, 50), linie(100, -20, 30, 50)]),
    refuzuri: [],
    incrucisari: [
      { punct: { x: 40, y: 0 }, treceri: [{ cale: 0, s: 40 }, { cale: 1, s: 20 * R2 }], unghi: 45, deasupra: { cale: 0, s: 40 } },
      { punct: { x: 80, y: 0 }, treceri: [{ cale: 0, s: 80 }, { cale: 2, s: 20 * R2 }], unghi: 45, deasupra: { cale: 2, s: 20 * R2 } },
      { punct: { x: 60, y: 20 }, treceri: [{ cale: 1, s: 40 * R2 }, { cale: 2, s: 40 * R2 }], unghi: 90, deasupra: { cale: 1, s: 40 * R2 } },
    ],
    unite: [[[80 - 6.5 * R2, 80 + 6.5 * R2]], [[13.5 * R2, 26.5 * R2]], [[40 * R2 - 6.5, 40 * R2 + 6.5]]],
    alternare: [{ cale: 0, roluri: 'sus jos' }, { cale: 1, roluri: 'jos sus' }, { cale: 2, roluri: 'sus jos' }],
    adancimi: [[0, 40, 3], [0, 80, 0], [1, 20 * R2, 0], [2, 40 * R2, 0], [1, 40 * R2, 3], [2, 20 * R2, 3]],
  },
  {
    nume: 'K5 un cerc tăiat de o linie (arc × linie)',
    op: op([cerc(50, 50, 20), linie(50, 10, 50, 90)]),
    refuzuri: [],
    incrucisari: [
      { punct: { x: 50, y: 30 }, treceri: [{ cale: 0, s: 10 * Math.PI }, { cale: 1, s: 20 }], unghi: 90, deasupra: { cale: 0, s: 10 * Math.PI } },
      { punct: { x: 50, y: 70 }, treceri: [{ cale: 0, s: 30 * Math.PI }, { cale: 1, s: 60 }], unghi: 90, deasupra: { cale: 1, s: 60 } },
    ],
    unite: [[[30 * Math.PI - 20 * ALFA, 30 * Math.PI + 20 * ALFA]], [[13.5, 26.5]]],
    alternare: [{ cale: 0, roluri: 'sus jos' }, { cale: 1, roluri: 'jos sus' }],
    adancimi: [[1, 20, 0], [1, 29, 1.5], [1, 60, 3], [0, 30 * Math.PI, 0], [0, 30 * Math.PI + 20 * ALFA + 2.5, 1.5], [0, 10 * Math.PI, 3]],
  },
  {
    nume: 'K5b un sfert de cerc (bulge √2 − 1) tăiat de o verticală la 60°',
    op: op([{ inchis: false, varfuri: [{ p: { x: 70, y: 50 }, s: { tip: 'A', bulge: R2 - 1 } }, { p: { x: 50, y: 70 }, s: { tip: 'L' } }] }, linie(60, 40, 60, 90)]),
    refuzuri: [],
    // Centrul (50, 50), raza 20; x = 60 taie cercul în (60, 50 + 10√3), la unghiul 60° (s = 20·π/3); tangenta acolo face
    // 60° cu verticala. Punctul (60, y) e la |√(100 + (y − 50)²) − 20| de arc: < 6,5 pentru (y − 50)² între 13,5² − 100 și
    // 26,5² − 100, iar pe linie s = y − 40.
    incrucisari: [{ punct: { x: 60, y: 50 + 10 * Math.sqrt(3) }, treceri: [{ cale: 0, s: (20 * Math.PI) / 3 }, { cale: 1, s: 10 + 10 * Math.sqrt(3) }], unghi: 60, deasupra: { cale: 0, s: (20 * Math.PI) / 3 } }],
    unite: [[], [[10 + Math.sqrt(13.5 ** 2 - 100), 10 + Math.sqrt(26.5 ** 2 - 100)]]],
  },
  {
    nume: 'K3b „optul” pornit din (22, 18): intervalul oprit trece peste primul vârf',
    op: op([poligon([[22, 18], [0, 40], [0, 0], [40, 40], [40, 0]], true)], { incrucisari: { ...INC, inversate: [{ x: 20, y: 20 }] } }),
    refuzuri: [],
    // Lungimea: 22√2 + 40 + 40√2 + 40 + 18√2 = 80√2 + 80. Încrucișarea (20, 20) e la 2√2 pe prima latură și la 42√2 + 40
    // pe diagonală; întoarsă, prima latură trece dedesubt: U = 2√2 ± 6,5, peste vârful 0.
    incrucisari: [{ punct: { x: 20, y: 20 }, treceri: [{ cale: 0, s: 2 * R2 }, { cale: 0, s: 42 * R2 + 40 }], unghi: 90, deasupra: { cale: 0, s: 42 * R2 + 40 } }],
    unite: [[[80 * R2 + 80 + 2 * R2 - 6.5, 80 * R2 + 80 + 2 * R2 + 6.5]]],
    adancimi: [[0, 0, 0], [0, 80 * R2 + 79, 0], [0, 2 * R2 + 9, 1.5], [0, 80 * R2 + 80 + 2 * R2 - 9, 1.5], [0, 42 * R2 + 40, 3]],
  },
  {
    nume: 'K13 două intervale ale aceleiași căi se unesc',
    op: op([linie(20, 50, 100, 50), linie(50, 20, 50, 80), linie(60, 20, 60, 80)], { incrucisari: { ...INC, inversate: [{ x: 50, y: 50 }] } }),
    refuzuri: [],
    // Orizontala trece dedesubt la amândouă: [23,5; 36,5] ∪ [33,5; 46,5].
    unite: [[[23.5, 46.5]], [], []],
    adancimi: [[0, 35, 0], [0, 48.5, 1.2], [0, 21, 1.5]],
    alternare: [{ cale: 0, roluri: 'jos jos' }],
  },
  {
    nume: 'K7 refuz: un colț care atinge linia fără s-o taie',
    op: op([linie(0, 0, 100, 0), poligon([[40, 10], [50, 0], [60, 10]], false)]),
    refuzuri: ['tangenta'],
  },
  {
    nume: 'K6 inversarea la 0,36 mm întoarce încrucișarea',
    op: op(K1_CAI, { incrucisari: { ...INC, inversate: [{ x: 50.3, y: 50.2 }] } }),
    refuzuri: [],
    incrucisari: K1_INV,
    unite: [[[23.5, 36.5]], []],
    adancimi: [[0, 30, 0], [1, 30, 3], [0, 18.5, 3]],
    avertismente: 0,
  },
  {
    nume: 'K6b inversările fără încrucișare la 0,5 mm nu întorc nimic și se spun',
    op: op(K1_CAI, { incrucisari: { ...INC, inversate: [{ x: 60, y: 60 }, { x: 50, y: 50.6 }] } }),
    refuzuri: [],
    incrucisari: K1_INC,
    unite: [[], [[23.5, 36.5]]],
    avertismente: 2,
  },
  {
    nume: 'K6c inversarea la exact 0,5 mm întoarce',
    op: op(K1_CAI, { incrucisari: { ...INC, inversate: [{ x: 50.5, y: 50 }] } }),
    incrucisari: K1_INV,
    avertismente: 0,
  },
  {
    nume: 'K6d două inversări pe aceeași încrucișare o întorc de două ori',
    op: op(K1_CAI, { incrucisari: { ...INC, inversate: [{ x: 50.3, y: 50.2 }, { x: 49.8, y: 50.1 }] } }),
    incrucisari: K1_INC,
    avertismente: 0,
  },
  { nume: 'K7 refuz: linia tangentă la cerc', op: op([cerc(50, 50, 20), linie(20, 70, 80, 70)]), refuzuri: ['tangenta'] },
  { nume: 'K7 refuz: 9° între căi', op: op([linie(0, 0, 100, 0), inclinata(9)]), refuzuri: ['unghi'] },
  {
    nume: 'K7 10° între căi e permis',
    op: op([linie(0, 0, 100, 0), inclinata(10)]),
    refuzuri: [],
    incrucisari: [{ punct: { x: 50, y: 0 }, treceri: [{ cale: 0, s: 50 }, { cale: 1, s: 40 }], unghi: 10, deasupra: { cale: 0, s: 50 } }],
    unite: [[], [[40 - 6.5 / Math.sin(10 * RAD), 40 + 6.5 / Math.sin(10 * RAD)]]],
  },
  {
    nume: 'K7 11° între căi e permis',
    op: op([linie(0, 0, 100, 0), inclinata(11)]),
    refuzuri: [],
    incrucisari: [{ punct: { x: 50, y: 0 }, treceri: [{ cale: 0, s: 50 }, { cale: 1, s: 40 }], unghi: 11, deasupra: { cale: 0, s: 50 } }],
    unite: [[], [[40 - 6.5 / Math.sin(11 * RAD), 40 + 6.5 / Math.sin(11 * RAD)]]],
  },
  { nume: 'K7 refuz: încrucișare triplă', op: op([linie(0, 0, 100, 0), linie(50, -50, 50, 50), linie(0, -50, 100, 50)]), refuzuri: ['tripla'] },
  { nume: 'K7 refuz: încrucișarea la 0,005 mm de capătul unei căi', op: op([linie(0, 0, 100, 0), linie(50, -0.005, 50, 50)]), refuzuri: ['capat'] },
  {
    nume: 'K7 încrucișarea la 0,02 mm de capăt e permisă; intervalul ajunge la capăt',
    op: op([linie(0, 0, 100, 0), linie(50, -0.02, 50, 50)]),
    refuzuri: [],
    incrucisari: [{ punct: { x: 50, y: 0 }, treceri: [{ cale: 0, s: 50 }, { cale: 1, s: 0.02 }], unghi: 90, deasupra: { cale: 0, s: 50 } }],
    unite: [[], [[0, 6.52]]],
  },
  {
    nume: 'K7 refuz: capete în rampă pe o cale închisă',
    op: op([poligon([[0, 0], [40, 40], [40, 0], [0, 40]], true)], { canelura: { capete: 'amandoua', lungimeRampa: 10 } }),
    refuzuri: ['capete'],
  },
  { nume: 'K7 refuz: rampele capetelor nu încap (2 × 31 > 60)', op: op(K1_CAI, { canelura: { capete: 'amandoua', lungimeRampa: 31 } }), refuzuri: ['capete', 'capete'] },
  {
    nume: 'K7 refuz: încrucișările prea aproape (precizarea 3)',
    op: op([linie(0, 0, 100, 0), linie(50, -30, 50, 30), linie(58, -30, 58, 30)]),
    refuzuri: ['aproape'],
  },
  { nume: 'K7 refuz: bucla prea mică a unei căi cu ea însăși', op: op([poligon([[0, 0], [4, 4], [4, 0], [0, 4]], true)]), refuzuri: ['aproape'] },
  {
    nume: 'K8 freza în V60 Ø12 cu vârful 0,2: w din unghi și adâncime',
    op: op(K1_CAI, { freza: V60 }),
    refuzuri: [],
    latime: 0.2 + 2 * Math.sqrt(3),
    raza: RV,
    unite: [[], [[30 - RV, 30 + RV]]],
  },
  {
    nume: 'K9 capetele „amândouă” (10 mm) cu intervalul oprit',
    op: op(K1_CAI, { canelura: { capete: 'amandoua', lungimeRampa: 10 } }),
    refuzuri: [],
    unite: [[], [[23.5, 36.5]]],
    adancimi: [[1, 5, 1.5], [1, 20, 2.1], [1, 55, 1.5], [1, 10, 3], [1, 60, 0], [1, 30, 0], [0, 0, 0], [0, 2, 0.6], [0, 30, 3]],
  },
  {
    nume: 'K10 capătul „început” (40 mm) cu V60: w rămâne la D, deși deasupra e 2,25',
    op: op(K1_CAI, { freza: V60, canelura: { capete: 'inceput', lungimeRampa: 40 } }),
    refuzuri: [],
    latime: 0.2 + 2 * Math.sqrt(3),
    raza: RV,
    unite: [[], [[30 - RV, 30 + RV]]],
    adancimi: [[0, 30, 2.25], [1, 10, 0.75], [1, 30 - RV - 2.5, 1.5], [1, 50, 3], [1, 30, 0]],
  },
  {
    nume: 'K10i capătul „început” cu Direcția inversă: începutul e la s = 60',
    op: op(K1_CAI, { freza: V60, canelura: { capete: 'inceput', lungimeRampa: 40 }, directieInversa: true }),
    refuzuri: [],
    adancimi: [[0, 30, 2.25], [1, 10, 3], [1, 55, 0.375], [1, 0, 3], [1, 60, 0]],
  },
  {
    nume: 'K11 capetele „fus” cu rampa lină',
    op: op(K1_CAI, { canelura: { capete: 'fus', forma: 'lin' } }),
    refuzuri: [],
    adancimi: [[0, 15, 3 * Math.sin(Math.PI / 4)], [0, 30, 3], [0, 45, 3 * Math.sin(Math.PI / 4)], [1, 20, 2.1], [1, 15, 3 * Math.sin(Math.PI / 4)], [0, 0, 0]],
  },
  {
    nume: 'K12 pentagrama: cinci încrucișări ale aceleiași căi, alternarea perfectă',
    op: op([PENTAGRAMA]),
    refuzuri: [],
    numar: 5,
    peCerc: { raza: (50 * Math.cos(72 * RAD)) / Math.cos(36 * RAD), unghi: 72 },
    alternare: [{ cale: 0, roluri: 'sus jos sus jos sus jos sus jos sus jos' }],
  },
];

/** Lățimea la față, pe hârtie: [freza, adâncimea, w]. */
export const LATIMI: readonly (readonly [Freza, number, number])[] = [
  [PLATA6, 3, 6],
  [PLATA6, 0.5, 6],
  [V60, 3, 0.2 + 2 * Math.sqrt(3)],
  [V60, 20, 12],
  [{ tip: 'v', diametru: 12, unghi: 90 }, 2, 4],
  [{ tip: 'bila', diametru: 6 }, 2, 2 * Math.sqrt(8)],
  [{ tip: 'bila', diametru: 6 }, 3, 6],
  [{ tip: 'bila', diametru: 6 }, 4, 6],
  [{ tip: 'toroidala', diametru: 6, raza: 1 }, 0.5, 2 * (2 + Math.sqrt(0.75))],
  [{ tip: 'toroidala', diametru: 6, raza: 1 }, 2, 6],
  [{ tip: 'profil', diametru: 6, puncte: [[0, 0], [1, 0.5], [3, 3]] }, 1.5, 3.6],
  [{ tip: 'profil', diametru: 6, puncte: [[0, 0], [1, 0.5], [3, 3]] }, 0.25, 1],
  [{ tip: 'profil', diametru: 6, puncte: [[0, 0], [1, 0.5], [3, 3]] }, 5, 6],
];
