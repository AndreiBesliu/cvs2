/**
 * Regula codurilor băncii de burghie în post (ADR 0309 §2, §5): aceeași cu a modelului (`codBancaBun`, în
 * `src/model/bancaBurghie.ts`), scrisă a doua oară fiindcă postul importă doar IR-ul (regula `post-doar-ir`); proba
 * `banca.post.test.ts` le cere egale pe aceeași listă. Postul o judecă din nou înainte să scrie un cod: o linie a băncii
 * ajunge direct la ieșirile controlerului.
 */

/** Oprirea, sfârșitul programului, axul și scula: codurile pe care banca nu le poate folosi. */
const REZERVATE: readonly number[] = [0, 1, 2, 3, 4, 5, 6, 30, 60, 61];

export function codBancaPost(c: string): boolean {
  const m = /^M(\d{1,3})(?: [PQE]\d{1,4})*$/.exec(c);
  return m !== null && !REZERVATE.includes(Number(m[1]));
}
