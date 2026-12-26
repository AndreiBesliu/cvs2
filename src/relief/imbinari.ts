/**
 * Îmbinările reliefului (ADR 0382), pure: operații pe un strat ales, care îl coc (ADR 0325, răspunsul 2a), cerute workerului
 * reliefului (`imbinare`). Golul (NaN) nu atinge compusul.
 *
 * - **Oglindirea** (§1, felia 22.B↑a): jumătatea aleasă se copiază, oglindită, peste cealaltă, față de mijlocul grilei: celula i
 *   a jumătății acoperite ia valoarea celulei nx − 1 − i (pe rânduri, ny − 1 − j), bit cu bit; cu o latură impară, coloana
 *   (rândul) din mijloc rămâne. „Stânga peste dreapta” e jumătatea din stânga copiată peste cea din dreapta; jos e rândul 0.
 * - **Decuparea** (§2, felia 22.B↑b): în afara regiunii contururilor închise (par-impar, ca stratul din formă), gol; înăuntru,
 *   cu marginea dreaptă, neatins; cu cea teșită la α, |z| cel mult d · tan α, cu semnul lui z (d, distanța exactă la contur).
 * - **Îmbinarea spre contur** (§3, felia 22.B↑c): înăuntru, z′ = h + (z − h) · f(min(1, d / w)), cu f liniar (t), lin
 *   (t²(3 − 2t)) sau rotunjit (√(1 − (1 − t)²)); în afara regiunii, neatins.
 * - **Trecerea** (§4, felia 22.B↑f): z′ = w · A + (1 − w) · B, cu B al doilea strat și w = t (liniar) sau t²(3 − 2t) (lin), unde
 *   t e masca estompării (ADR 0325 §5: liniară, radială sau între contururi; 1 la primul reper); golul unuia, cu celălalt plin,
 *   e 0; al amândurora, gol.
 * - **Anvelopa** (§5, felia 22.B↑d) și **relieful pe vector** (§6, felia 22.B↑e): în `anvelopaRelief.ts`.
 *
 * Doar + − × ÷ √ și comparații: aceeași hartă în Node și în browser (ADR 0310 §3).
 */

import type { Contur } from '../geom/conturBaza.ts';
import { PLAFON } from '../model/document.ts';
import { distanteForma, tanGrade } from './forme.ts';
import { anvelopaPeStrat, peVectorStrat, type GhidareRelief } from './anvelopaRelief.ts';
import { mascaContururi, mascaEstompare, motivEstompare, type Estompare, type MatriceFoaie } from './estompare.ts';

type Grila = { readonly nx: number; readonly ny: number; readonly celula: number };

/** Ce jumătate se copiază peste cealaltă: stânga peste dreapta, dreapta peste stânga, jos peste sus, sus peste jos. */
export type DirectieOglinda = 'stanga-dreapta' | 'dreapta-stanga' | 'jos-sus' | 'sus-jos';
export const DIRECTII_OGLINDA: readonly DirectieOglinda[] = ['stanga-dreapta', 'dreapta-stanga', 'jos-sus', 'sus-jos'];

/** Marginea decupării: dreaptă, sau teșită cu unghiul față de planul plăcii. */
export type MargineDecupare = 'dreapta' | 'tesita';
/** Profilul îmbinării spre contur (și al trecerii, liniar sau lin). */
export type ProfilImbinare = 'liniar' | 'lin' | 'rotunjit';
export const PROFILURI_IMBINARE: readonly ProfilImbinare[] = ['liniar', 'lin', 'rotunjit'];

/** O îmbinare pe stratul ales (contururile, în grila reliefului la scara foii, ca la stratul din formă). */
export type Imbinare =
  | { readonly fel: 'oglinda'; readonly directie: DirectieOglinda }
  /** `unghi` (grade, față de planul plăcii) contează doar la marginea teșită. */
  | { readonly fel: 'decupare'; readonly contururi: readonly Contur[]; readonly margine: MargineDecupare; readonly unghi: number }
  /** Banda de lățimea `latime` (mm, de la contur spre interior) se apropie de înălțimea `inaltime` (mm). */
  | { readonly fel: 'contur'; readonly contururi: readonly Contur[]; readonly latime: number; readonly inaltime: number; readonly profil: ProfilImbinare }
  /** Anvelopa (§5): stratul întins între două căi deschise, în orice ordine (jos, cea cu media y mai mică pe lungime). */
  | { readonly fel: 'anvelopa'; readonly ghiduri: readonly [Contur, Contur]; readonly ghidare: GhidareRelief }
  /** Relieful pe vector (§6): stratul întins de-a lungul unei căi deschise, centrat pe ea; cu `proportii`, banda e H · L / W. */
  | { readonly fel: 'pe-vector'; readonly cale: Contur; readonly proportii: boolean }
  /** Trecerea (§4) spre al doilea strat (dat alături), cu ponderea estompării. */
  | { readonly fel: 'trecere'; readonly pondere: PondereTrecere; readonly profil: 'liniar' | 'lin' };

/**
 * Ponderea trecerii (1: stratul ales, 0: al doilea): estomparea liniară sau radială (reperele pe foaie, cu matricea reliefului
 * din grila nescalată pe foaie), sau între contururi (în grila la scara foii; întreg pe primele, șters pe ultimele).
 */
export type PondereTrecere =
  | { readonly fel: 'estompare'; readonly matrice: MatriceFoaie; readonly estompare: Estompare }
  | { readonly fel: 'contururi'; readonly contururi1: readonly Contur[]; readonly contururi2: readonly Contur[]; readonly intoarce: boolean };

const finit = (x: number): boolean => Number.isFinite(x);

/** De ce nu se poate face îmbinarea (fără valorile stratului), sau null. */
/**
 * Plafonul înălțimii la contur (mm, în valoare absolută; felia 22.B↑-2): cât grosimea cea mai mare a foii din document. Peste el,
 * cotele n-ar mai avea sens pentru CAM (și de la ~3,4 · 10³⁸ n-ar mai încăpea într-o dală).
 */
export const INALTIME_IMBINARE_MAXIMA = PLAFON.grosime;

export function motivImbinare(o: Imbinare): string | null {
  switch (o.fel) {
    case 'oglinda': return DIRECTII_OGLINDA.includes(o.directie) ? null : 'direcția oglindirii trebuie să fie una din cele patru';
    case 'decupare':
      if (o.contururi.length === 0) return 'decuparea cere cel puțin un contur închis';
      if (o.margine !== 'dreapta' && o.margine !== 'tesita') return 'marginea decupării trebuie să fie dreaptă sau teșită';
      return o.margine === 'dreapta' || (finit(o.unghi) && o.unghi > 0 && o.unghi < 90) ? null : 'unghiul teșiturii trebuie să fie între 0° și 90° (fără capete)';
    case 'contur':
      if (o.contururi.length === 0) return 'îmbinarea spre contur cere cel puțin un contur închis';
      if (!(finit(o.latime) && o.latime > 0)) return 'lățimea benzii trebuie să fie un număr pozitiv';
      if (!finit(o.inaltime)) return 'înălțimea conturului trebuie să fie un număr';
      if (!(Math.abs(o.inaltime) <= INALTIME_IMBINARE_MAXIMA)) return `înălțimea conturului trebuie să fie între −${INALTIME_IMBINARE_MAXIMA} și ${INALTIME_IMBINARE_MAXIMA} mm`;
      return PROFILURI_IMBINARE.includes(o.profil) ? null : 'profilul trebuie să fie liniar, lin sau rotunjit';
    case 'anvelopa':
      if (!Array.isArray(o.ghiduri) || o.ghiduri.length !== 2) return 'anvelopa cere două ghiduri: două căi deschise';
      return o.ghidare === 'lungime' || o.ghidare === 'x' ? null : 'ghidarea trebuie să fie pe lungime sau pe X';
    case 'pe-vector': return typeof o.proportii === 'boolean' ? null : 'proporțiile trebuie să fie da sau nu';
    case 'trecere':
      if (o.profil !== 'liniar' && o.profil !== 'lin') return 'profilul trecerii trebuie să fie liniar sau lin';
      if (o.pondere.fel === 'estompare') return motivEstompare(o.pondere.estompare);
      if (o.pondere.fel === 'contururi') {
        return o.pondere.contururi1.length > 0 && o.pondere.contururi2.length > 0 ? null : 'trecerea între contururi cere contururi pe ambele părți';
      }
      return 'ponderea trecerii nu e cunoscută';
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
 * (trecerea); `celulaGrila`, celula nescalată (estomparea, cu matricea reliefului). Judecată întâi cu `motivImbinare`; aici,
 * refuzurile care țin de geometrie sau de valori.
 */
export function aplicaImbinare(v: Float32Array, g: Grila, o: Imbinare, b?: Float32Array, celulaGrila = g.celula): RezultatImbinare {
  switch (o.fel) {
    case 'oglinda': return { ok: true, valori: oglindeste(v, g, o.directie) };
    case 'decupare': case 'contur': {
      const d = distanteForma(g, o.contururi);
      if (!d.some((x) => x === x)) return { ok: false, motiv: 'regiunea nu cuprinde centrul niciunei celule a reliefului (doar contururile închise fac regiunea)' };
      return { ok: true, valori: o.fel === 'decupare' ? decupeaza(v, d, o.margine === 'tesita' ? tanGrade(o.unghi) : null) : spreContur(v, d, o.latime, o.inaltime, o.profil) };
    }
    case 'anvelopa': return anvelopaPeStrat(v, g, o.ghiduri[0], o.ghiduri[1], o.ghidare);
    case 'pe-vector': return peVectorStrat(v, g, o.cale, o.proportii);
    case 'trecere': {
      if (!b || b.length !== v.length) return { ok: false, motiv: 'trecerea cere al doilea strat, pe aceeași grilă' };
      const p = o.pondere;
      let t: Float32Array;
      if (p.fel === 'estompare') t = mascaEstompare({ nx: g.nx, ny: g.ny, celula: celulaGrila }, p.matrice, p.estompare);
      else {
        const m = mascaContururi(g, p.contururi1, p.contururi2, p.intoarce);
        if (!m.ok) return { ok: false, motiv: m.motiv };
        t = m.valori;
      }
      return { ok: true, valori: trecere(v, b, t, o.profil) };
    }
  }
}

/** Trecerea: w · A + (1 − w) · B, cu w = t sau t²(3 − 2t); golul unuia, cu celălalt plin, e 0; al amândurora, gol. */
export function trecere(a: ArrayLike<number>, b: ArrayLike<number>, t: ArrayLike<number>, profil: 'liniar' | 'lin'): Float32Array {
  const out = new Float32Array(a.length);
  for (let k = 0; k < a.length; k++) {
    const za = a[k] ?? NaN, zb = b[k] ?? NaN;
    if (za !== za && zb !== zb) { out[k] = NaN; continue; }
    const t0 = t[k] ?? 0, w = profil === 'lin' ? t0 * t0 * (3 - 2 * t0) : t0;
    out[k] = w * (za === za ? za : 0) + (1 - w) * (zb === zb ? zb : 0);
  }
  return out;
}

/** Decuparea, cu distanțele la contur `d` (NaN în afara regiunii) și panta teșiturii `tan` (null: marginea dreaptă). */
export function decupeaza(v: ArrayLike<number>, d: ArrayLike<number>, tan: number | null): Float32Array {
  const out = new Float32Array(v.length);
  for (let k = 0; k < v.length; k++) {
    const dk = d[k] ?? NaN, z = v[k] ?? NaN;
    if (dk !== dk || z !== z) { out[k] = NaN; continue; }
    if (tan === null) { out[k] = z; continue; }
    const lim = dk * tan;
    out[k] = z > lim ? lim : z < -lim ? -lim : z;
  }
  return out;
}

/** Profilul f(t), t în [0, 1]: 0 la contur, 1 la capătul benzii. */
export function profilImbinare(p: ProfilImbinare, t: number): number {
  if (p === 'liniar') return t;
  if (p === 'lin') return t * t * (3 - 2 * t);
  const u = 1 - t;
  return Math.sqrt(1 - u * u);
}

/** Îmbinarea spre contur, cu distanțele la contur `d` (NaN în afara regiunii): banda w, înălțimea conturului h. */
export function spreContur(v: ArrayLike<number>, d: ArrayLike<number>, w: number, h: number, p: ProfilImbinare): Float32Array {
  const out = new Float32Array(v.length);
  for (let k = 0; k < v.length; k++) {
    const dk = d[k] ?? NaN, z = v[k] ?? NaN;
    out[k] = dk !== dk || z !== z ? z : h + (z - h) * profilImbinare(p, dk >= w ? 1 : dk / w);
  }
  return out;
}
