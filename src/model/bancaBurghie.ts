/**
 * Banca de burghie (ADR 0309 §2, felia 17.C↑b): a mașinii, nu a documentului, ca Z-ul sigur (o setare a aplicației, ținută în
 * browser). Burghiele stau lângă ax, fiecare la decalajul lui (dx, dy) și cu vârful coborât la dz față de vârful sculei din ax;
 * un cod M le coboară și altul le ridică. Programul scrie doar codurile judecate aici (`codBancaBun`): o bancă e un drum spre
 * ieșirile controlerului, deci textul omului nu intră în G-code decât ca un cod M cu parametri întregi. Fără importuri.
 */

/** Un burghiu al băncii; numărul e al băncii (1–32), nu al sculei (T). */
export type BurghiuBanca = {
  readonly numar: number;
  /** Decalajul vârfului față de axul principal, în planul XY (mm). */
  readonly dx: number;
  readonly dy: number;
  /** Cât stă vârful coborât sub (negativ) sau peste vârful sculei din ax (mm). */
  readonly dz: number;
  readonly diametru: number;
  /** Unghiul vârfului, în grade (burghiele au 118–140°). */
  readonly unghi: number;
  /** Codul care îl coboară și cel care îl ridică (`M<n>`, cu P / Q / E întregi). */
  readonly coboara: string;
  readonly ridica: string;
};

export type BancaBurghie = {
  readonly pornita: boolean;
  readonly burghie: readonly BurghiuBanca[];
  /** Codurile motorului băncii; goale pentru o bancă fără motor al ei. */
  readonly pornire: string;
  readonly oprire: string;
  /** Pauza după coborârea burghielor (pistonul), în secunde. */
  readonly pauza: number;
};

export const BANCA_IMPLICITA: BancaBurghie = { pornita: false, burghie: [], pornire: '', oprire: '', pauza: 0.5 };

export const MARGINI_BANCA = {
  burghie: 32, decalaj: 2000, dz: 100, pauza: 10, unghiMinim: 100, unghiMaxim: 179, diametru: 50,
} as const;

/**
 * Codurile M pe care banca nu le poate folosi: oprirea (M0, M1), sfârșitul programului (M2, M30, M60), axul (M3, M4, M5) și
 * scula (M6, M61). Un `M30` ar încheia programul, iar un `M0` sau `M6` l-ar opri la sender (bariera, ADR 0080).
 */
export const CODURI_REZERVATE: readonly number[] = [0, 1, 2, 3, 4, 5, 6, 30, 60, 61];

/**
 * Un cod al băncii: `M` cu 1–3 cifre, urmat cel mult de `P`, `Q`, `E` cu numere întregi, despărțite de câte un spațiu; nu unul
 * rezervat (`CODURI_REZERVATE`, și cu zerouri în față). Postul are aceeași regulă (`src/post/banca.ts`), cu proba că sunt egale.
 */
export function codBancaBun(c: string): boolean {
  const m = /^M(\d{1,3})(?: [PQE]\d{1,4})*$/.exec(c);
  return m !== null && !CODURI_REZERVATE.includes(Number(m[1]));
}

export type CampBanca = 'pornire' | 'oprire' | 'pauza' | 'burghie';
export type CampBurghiu = 'numar' | 'dx' | 'dy' | 'dz' | 'diametru' | 'unghi' | 'coboara' | 'ridica';
/** O problemă, pe câmpul ei: al băncii, sau al burghiului cu indicele dat. */
export type ProblemaBanca = { readonly camp: CampBanca } | { readonly camp: CampBurghiu; readonly burghiu: number };

const finit = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const inMargini = (x: number, max: number): boolean => finit(x) && Math.abs(x) <= max;

/** Problemele băncii, în ordinea câmpurilor; o bancă oprită fără burghie n-are niciuna. */
export function problemeBanca(b: BancaBurghie): ProblemaBanca[] {
  const rez: ProblemaBanca[] = [];
  if (b.pornire !== '' && !codBancaBun(b.pornire)) rez.push({ camp: 'pornire' });
  if (b.oprire !== '' && !codBancaBun(b.oprire)) rez.push({ camp: 'oprire' });
  if (!(finit(b.pauza) && b.pauza >= 0 && b.pauza <= MARGINI_BANCA.pauza)) rez.push({ camp: 'pauza' });
  if (b.burghie.length > MARGINI_BANCA.burghie || (b.pornita && b.burghie.length === 0)) {
    rez.push({ camp: 'burghie' });
    return rez;
  }
  const numere = new Set<number>(), locuri = new Set<string>();
  b.burghie.forEach((u, k) => {
    if (!(Number.isInteger(u.numar) && u.numar >= 1 && u.numar <= MARGINI_BANCA.burghie) || numere.has(u.numar)) rez.push({ camp: 'numar', burghiu: k });
    numere.add(u.numar);
    const loc = `${u.dx} ${u.dy}`;
    if (!inMargini(u.dx, MARGINI_BANCA.decalaj) || locuri.has(loc)) rez.push({ camp: 'dx', burghiu: k });
    else if (!inMargini(u.dy, MARGINI_BANCA.decalaj)) rez.push({ camp: 'dy', burghiu: k });
    locuri.add(loc);
    if (!inMargini(u.dz, MARGINI_BANCA.dz)) rez.push({ camp: 'dz', burghiu: k });
    if (!(finit(u.diametru) && u.diametru > 0 && u.diametru <= MARGINI_BANCA.diametru)) rez.push({ camp: 'diametru', burghiu: k });
    if (!(finit(u.unghi) && u.unghi >= MARGINI_BANCA.unghiMinim && u.unghi <= MARGINI_BANCA.unghiMaxim)) rez.push({ camp: 'unghi', burghiu: k });
    if (!codBancaBun(u.coboara)) rez.push({ camp: 'coboara', burghiu: k });
    if (!codBancaBun(u.ridica)) rez.push({ camp: 'ridica', burghiu: k });
  });
  return rez;
}

const obiect = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);

function burghiuDinDate(x: unknown): BurghiuBanca | null {
  if (!obiect(x)) return null;
  const { numar, dx, dy, dz, diametru, unghi, coboara, ridica } = x;
  if (![numar, dx, dy, dz, diametru, unghi].every(finit) || typeof coboara !== 'string' || typeof ridica !== 'string') return null;
  return { numar: numar as number, dx: dx as number, dy: dy as number, dz: dz as number, diametru: diametru as number, unghi: unghi as number, coboara, ridica };
}

/**
 * Banca citită din browser: forma bună trece, cu valorile ei (greșite sau nu: omul le vede, cu problemele lor); altceva dă null
 * (atunci, banca implicită).
 */
export function bancaDinDate(x: unknown): BancaBurghie | null {
  if (!obiect(x) || typeof x['pornita'] !== 'boolean' || !Array.isArray(x['burghie'])) return null;
  if (typeof x['pornire'] !== 'string' || typeof x['oprire'] !== 'string' || !finit(x['pauza'])) return null;
  const burghie: BurghiuBanca[] = [];
  for (const u of x['burghie']) {
    const b = burghiuDinDate(u);
    if (b === null) return null;
    burghie.push(b);
  }
  return { pornita: x['pornita'], burghie, pornire: x['pornire'], oprire: x['oprire'], pauza: x['pauza'] };
}
