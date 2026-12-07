/**
 * Mandrina și motorul mașinii (ADR 0392 §1, §4, felia 21.A↑b-3): ale mașinii, nu ale documentului, ca banca de burghie (o
 * setare a aplicației, ținută în browser). Mandrina e un cilindru (implicit) sau un con, cu înălțimea ei de la fața piuliței;
 * motorul e un cilindru deasupra ei; marja lărgește fiecare parte. Valorile de pornire sunt doar de început: se măsoară pe
 * mașina omului. Mașina judecății coliziunii (`MasinaSim`, `src/sim/coliziune.ts`) iese din ele (`masinaColiziune`), cu aceeași
 * formă, fără import (modelul nu știe de simulare). Fără importuri.
 */

export type FelMandrina = 'cilindru' | 'con';

/**
 * Setările: felul, diametrul cilindrului, diametrele conului (jos, la fața piuliței; sus, spre motor), înălțimea, diametrul
 * motorului și marja (mm). Le ține pe toate, deci schimbarea felului nu pierde nimic.
 */
export type SetariMandrina = {
  readonly fel: FelMandrina;
  readonly diametru: number;
  readonly jos: number;
  readonly sus: number;
  readonly inaltime: number;
  readonly motor: number;
  readonly marja: number;
};

export type CampMandrina = Exclude<keyof SetariMandrina, 'fel'>;

export const MANDRINA_IMPLICITA: SetariMandrina = { fel: 'cilindru', diametru: 32, jos: 22, sus: 32, inaltime: 20, motor: 80, marja: 1 };

/** Marginile, închise la ambele capete (ca în câmpurile din Setări). */
export const MARGINI_MANDRINA = {
  diametru: [1, 300], inaltime: [1, 200], motor: [1, 500], marja: [0, 10],
} as const satisfies Record<string, readonly [number, number]>;

const MARGINE: Readonly<Record<CampMandrina, readonly [number, number]>> = {
  diametru: MARGINI_MANDRINA.diametru, jos: MARGINI_MANDRINA.diametru, sus: MARGINI_MANDRINA.diametru,
  inaltime: MARGINI_MANDRINA.inaltime, motor: MARGINI_MANDRINA.motor, marja: MARGINI_MANDRINA.marja,
};

export const CAMPURI_MANDRINA: readonly CampMandrina[] = ['diametru', 'jos', 'sus', 'inaltime', 'motor', 'marja'];

const finit = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);

/** Câmpurile în afara marginilor (sau nefinite), în ordinea lor. */
export function problemeMandrina(s: SetariMandrina): CampMandrina[] {
  return CAMPURI_MANDRINA.filter((c) => {
    const v = s[c];
    const [a, b] = MARGINE[c];
    return !(finit(v) && v >= a && v <= b);
  });
}

export const eMandrinaImplicita = (s: SetariMandrina): boolean =>
  s.fel === MANDRINA_IMPLICITA.fel && CAMPURI_MANDRINA.every((c) => s[c] === MANDRINA_IMPLICITA[c]);

const obiect = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);

/** Setările din date (din browser): forma bună, în margini, trece (fără câmpurile în plus); altceva dă null. */
export function mandrinaDinDate(x: unknown): SetariMandrina | null {
  if (!obiect(x) || (x['fel'] !== 'cilindru' && x['fel'] !== 'con')) return null;
  if (!CAMPURI_MANDRINA.every((c) => finit(x[c]))) return null;
  const s: SetariMandrina = {
    fel: x['fel'], diametru: x['diametru'] as number, jos: x['jos'] as number, sus: x['sus'] as number,
    inaltime: x['inaltime'] as number, motor: x['motor'] as number, marja: x['marja'] as number,
  };
  return problemeMandrina(s).length === 0 ? s : null;
}

/** Mașina judecății coliziunii (ADR 0392 §2), cu forma lui `MasinaSim`. */
export type MasinaColiziune = {
  readonly mandrina:
    | { readonly fel: 'cilindru'; readonly diametru: number; readonly inaltime: number }
    | { readonly fel: 'con'; readonly jos: number; readonly sus: number; readonly inaltime: number };
  readonly motor: number;
  readonly marja: number;
};

export function masinaColiziune(s: SetariMandrina): MasinaColiziune {
  const mandrina = s.fel === 'cilindru'
    ? { fel: 'cilindru' as const, diametru: s.diametru, inaltime: s.inaltime }
    : { fel: 'con' as const, jos: s.jos, sus: s.sus, inaltime: s.inaltime };
  return { mandrina, motor: s.motor, marja: s.marja };
}
