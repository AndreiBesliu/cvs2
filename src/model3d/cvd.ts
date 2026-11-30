/**
 * Plasa în dublă precizie (`.cvd`, ADR 0342, felia 3.Ct): ce trimite Easy 3Draw prin `forme.propune` pentru o piesă pusă în
 * foaie. Octeții: „CVD1”, numărul triunghiurilor (Uint32), apoi 9 numere Float64 pe triunghi (x, y, z de trei ori), toate
 * little-endian, în mm. De ce nu STL: motorul face o piesă din corpuri închise care se suprapun puțin, iar rotunjirea Float32
 * a STL-ului le face pereții aproape suprapuși, pe care unirea nonzero a secțiunilor îi refuză (10 din 43 de tipuri, ADR
 * 0342, „Implementarea (3.Cs)”). Plasa se citește la bit; pentru „Model 3D” trece prin rețeaua canonică (`retea.ts`).
 */
import { TRIUNGHIURI_MAXIME } from './retea.ts';

export type MotivCvd = 'format' | 'prea-mare' | 'fara-triunghiuri';

export type CvdCitit =
  | { readonly ok: true; readonly T: Float64Array<ArrayBuffer> }
  | { readonly ok: false; readonly motiv: MotivCvd; readonly triunghiuri?: number };

/** Extensia fișierului; numele trimis de o extensie se termină cu ea. */
export const EXTENSIE_CVD = 'cvd';

/** Citește un `.cvd`: un antet greșit, o lungime care nu se potrivește sau un număr nefinit dau `format`. */
export function citesteCvd(o: Uint8Array, triunghiuriMaxime = TRIUNGHIURI_MAXIME): CvdCitit {
  if (o.length < 8 || o[0] !== 0x43 || o[1] !== 0x56 || o[2] !== 0x44 || o[3] !== 0x31) return { ok: false, motiv: 'format' };
  const d = new DataView(o.buffer, o.byteOffset, o.byteLength), n = d.getUint32(4, true);
  if (o.length !== 8 + 72 * n) return { ok: false, motiv: 'format' };
  if (n === 0) return { ok: false, motiv: 'fara-triunghiuri' };
  if (n > triunghiuriMaxime) return { ok: false, motiv: 'prea-mare', triunghiuri: n };
  const T = new Float64Array(9 * n);
  for (let k = 0; k < T.length; k++) {
    const x = d.getFloat64(8 + 8 * k, true);
    if (!Number.isFinite(x)) return { ok: false, motiv: 'format' };
    T[k] = x;
  }
  return { ok: true, T };
}
