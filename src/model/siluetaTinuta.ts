/**
 * Silueta ținută a unei freze (ADR 0304 §5, feliile 16.A↑f-5 și 16.A↑f-6): punctele (r, h) cum le ține biblioteca într-o freză
 * „Desenată”, rotunjite la `PAS_PUNCT`. Stă separat de `profilFreza.ts` (desenul siluetelor parametrice), ca lucrarea să judece
 * „aceeași siluetă” fără să ducă în workerul CAM tot desenul profilurilor.
 */

/**
 * Pasul la care se țin punctele unei siluete desenate (ADR 0304 §5, felia 16.A↑f-5): 0,0001 mm. Așa, o freză de 200 de puncte
 * încape în cont (`OCTETI_FREZA`, 8 kB), iar abaterea adusă de rotunjire (cel mult 0,00007 mm) rămâne mult sub `ABATERE_PROFIL`.
 */
export const PAS_PUNCT = 1e-4;
/** Cel mult atâtea puncte într-o siluetă (ca `PLAFON.puncteProfil`, fără importul documentului). */
export const PUNCTE_MAXIM = 200;

const finit = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
// Împărțit la 10 000, nu înmulțit cu `PAS_PUNCT`: împărțirea dă exact numărul zecimal scris (1,2346, nu 1,2346000000000001).
const rotunjit = (x: number): number => Math.round(x / PAS_PUNCT) / 1e4;

/**
 * Punctele rotunjite la `PAS_PUNCT`, ca într-o freză ținută: toate, afară de raza capătului (aceea e jumătatea diametrului, cu
 * oricâte zecimale ar avea el). Un punct care nu e o pereche de numere rămâne cum e (îl refuză judecata).
 */
export function puncteRotunjite(puncte: ReadonlyArray<readonly [number, number]>): Array<[number, number]> {
  return puncte.map((p, i): [number, number] => {
    if (!Array.isArray(p) || p.length !== 2 || !finit(p[0]) || !finit(p[1])) return p as unknown as [number, number];
    return [i === puncte.length - 1 ? p[0] : rotunjit(p[0]), rotunjit(p[1])];
  });
}

/**
 * Silueta ținută din liniile `linii` (r, h), cu capătul la raza `R`: rotunjite la `PAS_PUNCT` (`puncteRotunjite`); un punct al
 * cărui r nu mai crește strict după rotunjire pleacă (afară de capăt), iar h nu scade; capătul e exact la `R`. Null dacă silueta
 * nu se poate scrie așa (sub 2 sau peste 200 de puncte, valori care nu sunt numere, `R` ≤ 0).
 */
export function siluetaDinLinii(linii: ReadonlyArray<readonly [number, number]>, R: number): Array<[number, number]> | null {
  if (!finit(R) || !(R > 0) || linii.length < 2) return null;
  const rot = puncteRotunjite(linii);
  const rez: Array<[number, number]> = [[0, 0]];
  for (let i = 1; i < rot.length; i++) {
    const [r, h] = rot[i]!;
    if (!finit(r) || !finit(h)) return null;
    const ultim = i === rot.length - 1;
    while (ultim && rez.length > 1 && rez[rez.length - 1]![0] >= R) rez.pop();
    const [rl, hl] = rez[rez.length - 1]!;
    if (!ultim && !(r > rl)) continue;
    rez.push([ultim ? R : r, Math.max(h, hl)]);
  }
  return rez.length >= 2 && rez.length <= PUNCTE_MAXIM ? rez : null;
}
