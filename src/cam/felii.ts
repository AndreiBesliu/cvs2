/**
 * Modelul din felii (ADR 0394 §1, felia 21.C↑a), pur: un model mai înalt decât freza sau decât placa se taie din felii lipite
 * una peste alta. Pe grila suprafeței modelului (înălțimile de la baza lui în sus, pe centrele celulelor; NaN = fără model):
 *
 * - **planul:** după grosimea t, feliile [k·t, (k + 1)·t], cu ultima [(K − 1)·t, vârf] (cât rămâne); după numărul n, n felii
 *   egale; ultima se oprește chiar la vârf (sus_K = vârf, și când vârful trece de K·t cu zgomotul rotunjirii), iar fiecare felie
 *   are lemn (fundul ei la cel puțin `EPS_FELIE` sub vârf: o rămășiță mai subțire rămâne în felia de sub ea); cel mult
 *   `MAX_FELII`;
 * - **fereastra** unei felii [jos, sus]: z′ = clamp(z, jos, sus) − jos pe fiecare celulă (fără model, 0): ce rămâne de tăiat în
 *   felia aceea, de la fundul ei; feliile lipite dau clamp(z, 0, vârf), iar o felie are lemn doar unde cele de sub ea sunt pline;
 * - **conturul** feliei: {z ≥ jos + `EPS_FELIE`} (urma ei, peste fundul feliei), cu marginea pe marginea celulei unde modelul se
 *   termină, cu un colț al modelului teșit pe jumătatea celulei (`contururiPrag`).
 */
import type { Contur } from '../geom/conturBaza.ts';
import { contururiPrag, type GrilaZ } from '../io/feliiZ.ts';

export type Felie = { readonly jos: number; readonly sus: number };
export type CerereFelii = { readonly fel: 'grosime'; readonly grosime: number } | { readonly fel: 'numar'; readonly numar: number };
export type MotivFelii = 'varf' | 'grosime' | 'numar' | 'prea-multe';
export type PlanFelii = { readonly ok: true; readonly felii: readonly Felie[] } | { readonly ok: false; readonly motiv: MotivFelii };

/** Cele mai multe felii ale unui model. */
export const MAX_FELII = 100;
/** Cât trebuie să treacă modelul de fundul feliei ca celula să fie în urma ei (mm). */
export const EPS_FELIE = 1e-6;

/** Planul feliilor unui model cu vârful `varf` (mm, de la baza lui). */
export function planFelii(varf: number, c: CerereFelii): PlanFelii {
  // Sub ε, nicio felie n-ar avea lemn (conturul ei cere z ≥ jos + ε).
  if (!(varf >= EPS_FELIE) || !Number.isFinite(varf)) return { ok: false, motiv: 'varf' };
  let t: number, n: number;
  if (c.fel === 'grosime') {
    t = c.grosime;
    if (!(t > 0) || !Number.isFinite(t)) return { ok: false, motiv: 'grosime' };
    // Felia k + 1 se face doar dacă are lemn: fundul ei, k·t, cel puțin ε sub vârf.
    n = 1;
    while (n * t + EPS_FELIE <= varf) if (++n > MAX_FELII) return { ok: false, motiv: 'prea-multe' };
  } else {
    n = c.numar;
    if (!Number.isInteger(n) || n < 1) return { ok: false, motiv: 'numar' };
    if (n > MAX_FELII) return { ok: false, motiv: 'prea-multe' };
    t = varf / n;
    if (!((n - 1) * t + EPS_FELIE <= varf)) return { ok: false, motiv: 'numar' };
  }
  const felii: Felie[] = [];
  for (let k = 0; k < n; k++) felii.push({ jos: k * t, sus: k === n - 1 ? varf : (k + 1) * t });
  return { ok: true, felii };
}

/** Ce rămâne de tăiat în felie, celulă cu celulă, de la fundul ei (0 fără model). */
export function fereastraFelie(z: ArrayLike<number>, f: Felie): Float64Array {
  const r = new Float64Array(z.length);
  for (let c = 0; c < z.length; c++) {
    const v = z[c]!;
    r[c] = v === v ? Math.min(Math.max(v, f.jos), f.sus) - f.jos : 0;
  }
  return r;
}

/** Urma feliei pe grilă (contururi închise, par-impar, după matricea grilei). */
export function conturFelie(g: GrilaZ, f: Felie): Contur[] {
  return contururiPrag(g, f.jos + EPS_FELIE);
}
