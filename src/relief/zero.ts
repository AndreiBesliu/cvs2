/**
 * Zero și Zero Rest (ADR 0325 §2, răspunsul 3a, felia 19.1↑d): pe un strat, celulele din regiune (Zero) sau din afara ei (Zero
 * Rest) devin goale (implicit: nu mai ating compusul) sau 0 (atinge compusul după modul stratului: la „înlocuiește”, coboară
 * compusul la planul zero). Toate celulele din partea aleasă, și cele goale: „pune la zero” le face 0. Restul rămân neatinse,
 * bit cu bit. Pur.
 */

/** Partea regiunii: înăuntru (Zero) sau în afară (Zero Rest). */
export type UndeZero = 'inauntru' | 'afara';
/** Ce devin celulele: goale sau 0. */
export type FelZero = 'gol' | 'zero';

/** Valorile stratului după Zero sau Zero Rest, cu masca regiunii (1 înăuntru) pe aceeași grilă. */
export function zeroPeStrat(valori: ArrayLike<number>, masca: Uint8Array, unde: UndeZero, fel: FelZero): Float32Array {
  const n = valori.length, out = new Float32Array(n), v = fel === 'gol' ? NaN : 0, inauntru = unde === 'inauntru' ? 1 : 0;
  for (let k = 0; k < n; k++) out[k] = masca[k] === inauntru ? v : (valori[k] ?? NaN);
  return out;
}
