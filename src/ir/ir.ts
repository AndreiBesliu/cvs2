/**
 * IR-ul traseului (T8, ADR 0008): un singur program de mișcări, în coordonatele DOCUMENTULUI.
 * - X și Y: milimetri, cu originea în colțul stânga-jos al foii și Y în sus.
 * - Z: milimetri față de fața de sus a materialului (0), negativ în material.
 * Postul aplică montajul (colțul de origine, Z0 sus sau jos) și dialectul controlerului. CAM-ul nu știe de niciunul.
 *
 * Axele sunt o listă din prima zi (T22, ADR 0022): v1 taie pe XYZ, dar tipurile au loc și pentru A.
 */
export type Axa = 'X' | 'Y' | 'Z' | 'A';

export const AXE_XYZ: readonly Axa[] = ['X', 'Y', 'Z'];

/**
 * Plafonul programului pe artefact (T23, ADR 0023): cel mult atâtea linii de program, în orice contract. Se reglează cu capacitatea
 * senderului (etapa 3, ADR 0324). Stă în IR, nu în post: îl citesc și postul (refuzul la scriere), și CAM-ul (refuzul reliefului
 * înaintea mișcărilor, felia 18.1↑h-10).
 */
export const PLAFON_LINII = 2_000_000;

/** Ținta unei mișcări: doar axele care se mișcă. */
export type Pozitie = { readonly [K in Axa]?: number };

export type SensArc = 'trigonometric' | 'orar';

/**
 * Baleiajul cu semn al unui arc, de la `start` la `capat` în jurul centrului: în (0, 2π] trigonometric, în [−2π, 0) orar.
 * Startul egal cu capătul înseamnă cercul întreg. O singură definiție, folosită de post (pe coordonatele mașinii) și de
 * CAM (pe ale documentului).
 */
export function baleiajArc(
  start: { readonly x: number; readonly y: number }, capat: { readonly x: number; readonly y: number },
  centru: { readonly x: number; readonly y: number }, trigonometric: boolean,
): number {
  let b = Math.atan2(capat.y - centru.y, capat.x - centru.x) - Math.atan2(start.y - centru.y, start.x - centru.x);
  if (trigonometric) { while (b <= 1e-12) b += 2 * Math.PI; } else { while (b >= -1e-12) b -= 2 * Math.PI; }
  return b;
}

export type Miscare =
  /** G0: deplasare rapidă, prin aer. */
  | { readonly tip: 'rapida'; readonly la: Pozitie }
  /** G1: tăiere în linie, cu avansul în mm/min. */
  | { readonly tip: 'taiere'; readonly la: Pozitie; readonly avans: number }
  /**
   * Un bloc de tăieri (ADR 0324, felia 18.1↑h-11): exact șirul de n mișcări `taiere` cu `la: { X, Y, Z }` și avansul
   * fiecăreia, ținut compact. `puncte` are 3n numere (X, Y, Z ale tăierii k la 3k, 3k + 1, 3k + 2), `avansuri` are n. Îl scriu
   * doar finisarea și degroșarea reliefului, câte unul pe linie (felia 18.1↑h-12). Pentru orice consumator, programul cu blocuri
   * e programul desfăcut (`desfa`, `src/ir/blocuri.ts`): aceleași linii, aceleași mutări, aceiași timpi. Indicele unei mișcări
   * (refuzurile, liniile mișcărilor, timpii animației) e cel din programul desfăcut.
   */
  | { readonly tip: 'taieri'; readonly puncte: Float64Array; readonly avansuri: Float64Array }
  /** G2 / G3: arc în planul XY, cu centrul în XY; cu Z în țintă devine elice. */
  | {
    readonly tip: 'arc'; readonly la: Pozitie; readonly centru: { readonly x: number; readonly y: number };
    readonly sens: SensArc; readonly avans: number;
  }
  | { readonly tip: 'ax-pornit'; readonly turatie: number }
  | { readonly tip: 'ax-oprit' }
  | { readonly tip: 'pauza'; readonly secunde: number }
  /**
   * O etichetă de lucrare (intrare, punte, finisaj…), scrisă ca comentariu. `element`: id-ul elementului documentului
   * căruia îi aparțin mișcările de după ea, pentru mesajele interfeței; `operatie`: cheia operației lor
   * (`<piesă>/<operație>`), pentru rezumatul jobului (ADR 0046). Postul nu le scrie, doar le trece în secțiunile lui.
   */
  | { readonly tip: 'eticheta'; readonly text: string; readonly element?: string; readonly operatie?: string }
  /**
   * Schimbarea sculei (ADR 0083, s8 §5.4): un eveniment, nu G-code; contractul o traduce într-una din cele 4 strategii.
   * După ea, poziția XY nu se mai știe (omul a mutat freza ca s-o schimbe), iar axul pornește cu turația noii scule.
   */
  | { readonly tip: 'schimba-scula'; readonly scula: Scula; readonly turatie: number }
  /**
   * Banca de burghie (ADR 0309 §5): motorul ei pornit sau oprit. Programul o pornește înaintea primei coborâri și o oprește
   * după ultima; între ele, scula din ax rămâne deasupra feței, iar axul principal stă oprit (îl pornește oprirea băncii).
   */
  | { readonly tip: 'banca'; readonly pornita: boolean }
  /**
   * Burghiele coborâte de acum (numerele băncii, ADR 0309 §5); lista goală le ridică pe toate. Poziția din program rămâne a
   * vârfului sculei din ax: vârful burghiului b e la (x + dx_b, y + dy_b, z + dz_b). Pauza pistonului e o `pauza` separată.
   */
  | { readonly tip: 'burghie'; readonly jos: readonly number[] };

/**
 * Un burghiu al băncii, cum îl scrie postul (codurile, deja judecate de CAM) și îl taie simularea (decalajul, forma vârfului:
 * un V cu unghiul lui, diametrul). Numărul e al băncii, nu T.
 */
export type BurghiuIR = {
  readonly numar: number; readonly dx: number; readonly dy: number; readonly dz: number;
  readonly diametru: number; readonly unghi: number; readonly coboara: string; readonly ridica: string;
};

/** Banca programului: burghiele și codurile motorului (goale: fără motor al ei). */
export type BancaIR = { readonly burghie: readonly BurghiuIR[]; readonly pornire: string; readonly oprire: string };

/**
 * Forma muchiei tăietoare a sculei (ADR 0047): freza plată (fără `forma`), bila sau V-ul cu unghiul inclus, în grade, cu
 * diametrul vârfului plat (`varf`, ADR 0092: freza de gravare, conul trunchiat; lipsă = ascuțit), toroidala cu raza
 * colțului (`raza`, ADR 0303 §2: 0 < raza < diametru / 2) sau profilul desenat (`puncte`, ADR 0304 §1: linii de la (0, 0) la
 * (diametru / 2, h), r strict crescător, h nedescrescător). Postul n-o scrie; o citește simularea.
 */
export type FormaScula =
  | { readonly tip: 'plata' } | { readonly tip: 'bila' } | { readonly tip: 'v'; readonly unghi: number; readonly varf?: number }
  | { readonly tip: 'toroidala'; readonly raza: number }
  | { readonly tip: 'profil'; readonly puncte: readonly (readonly [number, number])[] };

export type Scula = { readonly numar: number; readonly nume: string; readonly diametru: number; readonly forma?: FormaScula };

export type Program = {
  readonly axe: readonly Axa[];
  readonly scula: Scula;
  readonly turatie: number;
  /** Z-ul de siguranță, față de fața de sus a materialului (pozitiv, deasupra). */
  readonly zSigur: number;
  readonly miscari: readonly Miscare[];
  /** Banca de burghie a programului (ADR 0309 §5); lipsă = fără bancă (atunci `banca` și `burghie` se refuză). */
  readonly banca?: BancaIR;
};
