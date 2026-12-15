/**
 * Suprafața, volumul și lemnul scos ale unui relief (ADR 0325 §7, felia 19.1↑j), pure, exacte pe grilă (date pentru ofertă).
 * Pe o grilă nx × ny cu celula c (mm), valorile în mm (NaN: gol, adică planul zero în modelul tăiat, ADR 0311 §7):
 *
 * - **aria proiectată:** celulele pline × c² (`plin`, dacă e dat: 1 pe celulele pline, ca acoperirea compusului; altfel,
 *   celulele negoale);
 * - **aria suprafeței:** triunghiurile dintre centre. Fiecare pătrat de patru centre vecine se împarte pe ambele diagonale;
 *   fiecare colț plin ia un sfert din aria împărțirii pe diagonala care trece prin el (deci, pe o grilă plină, media celor
 *   două împărțiri, fără direcție preferată). Un triunghi drept cu catetele c și diferențele dz₁, dz₂ are aria
 *   (c / 2)·√(c² + dz₁² + dz₂²). În afara grilei, valoarea celulei de la margine (marginea reliefului e a finisării, ADR 0310
 *   §6), deci o placă plată are suprafața egală cu proiecția;
 * - **volumul piesei:** Σ min(max(z, 0), T)·c² pe celulele pline, unde T e înălțimea feței plăcii deasupra planului zero:
 *   vârful compusului (implicit, ADR 0310 §6) sau planul zero ales (`planZero`, mm sub față); ce trece de față se taie la ea;
 * - **lemnul scos:** Σ max(0, T − z)·c² pe toată grila (golul la planul zero), cât scoate finisarea de la fața plăcii.
 *
 * Doar + − × ÷ și √, însumate în aceeași ordine, deci aceleași numere în browser și în Node.
 *
 * **Pe o felie** (ADR 0394, felia 21.C↑c-5), `masuraReliefFelie`: valorile sunt z′ ale ferestrei ei (`fereastraFelie`, aceeași
 * funcție ca lucrarea), iar celulele pline sunt urma feliei, z ≥ jos + `EPS_FELIE` (ca în conturul ei): fața plăcii e la vârful
 * ferestrei (ori la planul zero al finisării feliei, fundul ei), deci volumul, suprafața și lemnul scos sunt ale feliei.
 */

import { EPS_FELIE, fereastraFelie, type FereastraFelie } from '../model/fereastraFelie.ts';

export type MasuraRelief = {
  /** mm². */
  readonly ariaProiectata: number;
  /** mm². */
  readonly ariaSuprafetei: number;
  /** mm³, deasupra planului zero, tăiat la fața plăcii. */
  readonly volumPiesa: number;
  /** mm³, de la fața plăcii în jos, pe toată grila. */
  readonly lemnScos: number;
  /** Cu planul zero ales, o parte a reliefului trece de fața plăcii și se taie la ea. */
  readonly taiatLaFata: boolean;
};

/** Măsura reliefului (valorile pe grila nx × ny, celula în mm), cu celulele pline date sau negoale și planul zero ales sau nu. */
export function masuraRelief(
  valori: ArrayLike<number>, nx: number, ny: number, celula: number, plin: ArrayLike<number> | null, planZero?: number,
): MasuraRelief {
  const n = nx * ny, c = celula, c2 = c * c;
  // Valoarea tăiată (golul = 0) și celulele pline, o singură dată.
  const z = new Float64Array(n), p = new Uint8Array(n);
  let max = -Infinity, pline = 0;
  for (let k = 0; k < n; k++) {
    const v = valori[k] ?? NaN, gol = Number.isNaN(v);
    z[k] = gol ? 0 : v;
    p[k] = plin ? (plin[k] === 1 ? 1 : 0) : gol ? 0 : 1;
    pline += p[k]!;
    if (z[k]! > max) max = z[k]!;
  }
  const T = planZero ?? (n > 0 ? max : 0);
  let volum = 0, scos = 0;
  for (let k = 0; k < n; k++) {
    const v = z[k]!;
    if (p[k] === 1) volum += Math.max(0, Math.min(v, T));
    if (v < T) scos += T - v;
  }
  return {
    ariaProiectata: pline * c2,
    ariaSuprafetei: suprafata(z, p, nx, ny, c),
    volumPiesa: volum * c2,
    lemnScos: scos * c2,
    taiatLaFata: planZero !== undefined && max > planZero,
  };
}

/**
 * Măsura unei felii a reliefului: aceeași măsură, pe z′ = `fereastraFelie(valori, felie)`, cu celulele pline (date sau negoale)
 * doar unde modelul ajunge la jos + `EPS_FELIE` (urma feliei).
 */
export function masuraReliefFelie(
  valori: ArrayLike<number>, nx: number, ny: number, celula: number, plin: ArrayLike<number> | null, felie: FereastraFelie,
  planZero?: number,
): MasuraRelief {
  const n = nx * ny, prag = felie.jos + EPS_FELIE, p = new Uint8Array(n);
  for (let k = 0; k < n; k++) p[k] = (plin ? plin[k] === 1 : true) && (valori[k] ?? NaN) >= prag ? 1 : 0;
  return masuraRelief(fereastraFelie(valori, felie), nx, ny, celula, p, planZero);
}

/** Aria suprafeței pe celulele pline (`p`), cu valorile tăiate `z` (fără goluri), ca în comentariul modulului. */
function suprafata(z: Float64Array, p: Uint8Array, nx: number, ny: number, c: number): number {
  if (nx === 0 || ny === 0) return 0;
  const c2 = c * c;
  let s = 0;
  for (let qj = -1; qj < ny; qj++) {
    const j0 = qj < 0 ? 0 : qj, j1 = qj + 1 >= ny ? ny - 1 : qj + 1;
    const r0 = j0 * nx, r1 = j1 * nx, in0 = qj >= 0, in1 = qj + 1 < ny;
    for (let qi = -1; qi < nx; qi++) {
      const i0 = qi < 0 ? 0 : qi, i1 = qi + 1 >= nx ? nx - 1 : qi + 1;
      // Colțurile pătratului: a (stânga-jos), b (dreapta-jos), d (stânga-sus), e (dreapta-sus); câte unul din grilă și plin.
      const pa = in0 && qi >= 0 ? p[r0 + i0]! : 0, pb = in0 && qi + 1 < nx ? p[r0 + i1]! : 0;
      const pd = in1 && qi >= 0 ? p[r1 + i0]! : 0, pe = in1 && qi + 1 < nx ? p[r1 + i1]! : 0;
      if (pa + pb + pd + pe === 0) continue;
      const za = z[r0 + i0]!, zb = z[r0 + i1]!, zd = z[r1 + i0]!, ze = z[r1 + i1]!;
      if (pa + pe > 0) {
        // Diagonala a–e: triunghiurile (a, b, e), drept în b, și (a, d, e), drept în d.
        const t1 = Math.sqrt(c2 + (za - zb) * (za - zb) + (ze - zb) * (ze - zb));
        const t2 = Math.sqrt(c2 + (za - zd) * (za - zd) + (ze - zd) * (ze - zd));
        s += (pa + pe) * (t1 + t2);
      }
      if (pb + pd > 0) {
        // Diagonala b–d: triunghiurile (a, b, d), drept în a, și (b, e, d), drept în e.
        const t3 = Math.sqrt(c2 + (zb - za) * (zb - za) + (zd - za) * (zd - za));
        const t4 = Math.sqrt(c2 + (zb - ze) * (zb - ze) + (zd - ze) * (zd - ze));
        s += (pb + pd) * (t3 + t4);
      }
    }
  }
  // Fiecare triunghi are aria (c / 2)·t, iar colțul ia un sfert din cele două de pe diagonala lui: c / 8 pe sumă.
  return (s * c) / 8;
}
