/**
 * Îmbinările reliefului (ADR 0382), pure: operații pe un strat ales, care îl coc (ADR 0325, răspunsul 2a), cerute workerului
 * reliefului (`imbinare`). Golul (NaN) nu atinge compusul.
 *
 * - **Oglindirea** (§1, felia 22.B↑a): jumătatea aleasă se copiază, oglindită, peste cealaltă, față de mijlocul grilei: celula i
 *   a jumătății acoperite ia valoarea celulei nx − 1 − i (pe rânduri, ny − 1 − j), bit cu bit; cu o latură impară, coloana
 *   (rândul) din mijloc rămâne. „Stânga peste dreapta” e jumătatea din stânga copiată peste cea din dreapta; jos e rândul 0.
 *
 * Doar + − × ÷ √ și comparații: aceeași hartă în Node și în browser (ADR 0310 §3).
 */

type Grila = { readonly nx: number; readonly ny: number; readonly celula: number };

/** Ce jumătate se copiază peste cealaltă: stânga peste dreapta, dreapta peste stânga, jos peste sus, sus peste jos. */
export type DirectieOglinda = 'stanga-dreapta' | 'dreapta-stanga' | 'jos-sus' | 'sus-jos';
export const DIRECTII_OGLINDA: readonly DirectieOglinda[] = ['stanga-dreapta', 'dreapta-stanga', 'jos-sus', 'sus-jos'];

/** O îmbinare pe stratul ales (contururile, în grila reliefului la scara foii, ca la stratul din formă). */
export type Imbinare =
  | { readonly fel: 'oglinda'; readonly directie: DirectieOglinda };

/** De ce nu se poate face îmbinarea (fără valorile stratului), sau null. */
export function motivImbinare(o: Imbinare): string | null {
  switch (o.fel) {
    case 'oglinda': return DIRECTII_OGLINDA.includes(o.directie) ? null : 'direcția oglindirii trebuie să fie una din cele patru';
    default: return 'îmbinarea nu e cunoscută';
  }
}

/** Stratul oglindit față de mijlocul grilei `g`, în direcția `d`. */
export function oglindeste(v: ArrayLike<number>, g: Grila, d: DirectieOglinda): Float32Array {
  const { nx, ny } = g, out = new Float32Array(nx * ny);
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      let si = i, sj = j;
      if (d === 'stanga-dreapta') { if (2 * i >= nx) si = nx - 1 - i; }
      else if (d === 'dreapta-stanga') { if (2 * i < nx - 1) si = nx - 1 - i; }
      else if (d === 'jos-sus') { if (2 * j >= ny) sj = ny - 1 - j; }
      else if (2 * j < ny - 1) sj = ny - 1 - j;
      out[j * nx + i] = v[sj * nx + si] ?? NaN;
    }
  }
  return out;
}

export type RezultatImbinare = { readonly ok: true; readonly valori: Float32Array } | { readonly ok: false; readonly motiv: string };

/**
 * Îmbinarea `o` pe valorile `v` ale stratului, pe grila `g` (celula, la scara foii: contururile sunt în ea); `b`, al doilea strat
 * (trecerea). Judecată întâi cu `motivImbinare`; aici, refuzurile care țin de geometrie sau de valori.
 */
export function aplicaImbinare(v: Float32Array, g: Grila, o: Imbinare, _b?: Float32Array): RezultatImbinare {
  switch (o.fel) {
    case 'oglinda': return { ok: true, valori: oglindeste(v, g, o.directie) };
  }
}
