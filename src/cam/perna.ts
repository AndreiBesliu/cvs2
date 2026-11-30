/**
 * Raised Round (ADR 0306 §4, precizarea din 30.11; felia 16.B↑e). Pură. Perna e teșirea cu forma „rotund”: secțiunea teșirii,
 * citită de la față, pe muchia de sus a insulei (ridicat) sau a găurii (adâncit, chiar teșirea).
 *
 * - **Ținta pernei ridicate, înălțimea din distanță:** σ e distanța cu semn la contur (pozitivă în regiune), w = w(H) lățimea
 *   secțiunii până la H. Adâncimea sub față: min(H, S(w − σ)) pe 0 < σ < w, 0 pe σ ≥ w, H pe bandă (−M ≤ σ ≤ 0), 0 dincolo.
 * - **Cota pe un inel la δ** (cu semn): Z(δ) = max pe r în [0, R] de T(δ + r) − h(r), T fiind minus adâncimea (−H pe σ ≤ 0):
 *   margine de sus sigură, exactă cât normala spre interior nu atinge axa medială; fiecare punct al suprafeței e atins exact de
 *   inelul de la δ = σ − r*, deci și pe o parte îngustă iese doar creasta dintre inele.
 * - **Inelele**, de la creastă în afară: δ = w − j·s cât Z e sub față, δ_H (cel mai mare δ cu Z = −H), apoi banda, la δ_H − j·s,
 *   până la −(M − R), inclusiv el. Înăuntru, regiunea decalată (a doua încercare spre contur: Z e mai jos acolo, deci cota
 *   rămâne sigură); pe contur, conturul; în afară, figura decalată în afară (a doua încercare în afară, la fel de sigură).
 * - **Trecerile** ca la teșire; pe trecere, inelele în ordinea δ descrescător. Sensul e întors față de teșire: la urcare, insula
 *   în dreapta mersului.
 */
import { inverseaza } from '../geom/contur.ts';
import type { Contur } from '../geom/conturBaza.ts';
import { DISTANTA_MINIMA, offsetFigura, offsetRegiune } from '../geom/offset.ts';
import type { Miscare } from '../ir/ir.ts';
import { lungimeBucla, parcurge } from './parcurgere.ts';
import {
  adancimeSectiune, BUCLE_MAXIME, latimeSectiune, maximSigur, motivComun, PRAG_COTA, silueta, traseuTesire,
  type ParametriTesire, type RezultatTesire, type SculaTesire, type SectiuneTesire,
} from './tesire.ts';
import { adancimiTreceri } from './treceri.ts';
import { grupeRegiune } from './vcarve.ts';

/** Forma pernei (ADR 0306 §4): sensul, felul înălțimii și, la ridicat, marginea benzii (mm). */
export type Perna = {
  readonly sens: 'ridicat' | 'adancit';
  readonly inaltime: 'distanta' | 'latime';
  readonly margine?: number;
};

export type ParametriPerna = ParametriTesire & { readonly perna: Perna };

/** A doua încercare a unui offset spre interior, mai aproape de contur (mm): acolo cota pernei ridicate e mai jos. */
const PRAGURI_INAUNTRU = [0, 0.001, 0.002, 0.005] as const;

const fix3 = (x: number): string => String(Math.round(x * 1000) / 1000);

/** w = w(H): lățimea secțiunii până la H (la capătul ei, dacă nu ajunge la H). */
export function latimePerna(sec: SectiuneTesire, H: number): number {
  return latimeSectiune(sec, H);
}

/** Adâncimea pe insulă (σ > 0): secțiunea oglindită de la σ = w, unde începe fața neatinsă. */
function adancimeInsula(sec: SectiuneTesire, H: number, w: number, sigma: number): number {
  if (sigma >= w) return 0;
  return Math.min(H, adancimeSectiune(sec, w - sigma));
}

/** Adâncimea țintei pernei ridicate (mm sub față) la distanța cu semn σ, cu marginea benzii M. */
export function adancimePerna(sec: SectiuneTesire, H: number, M: number, sigma: number): number {
  if (sigma < -M) return 0;
  if (sigma <= 0) return H;
  return adancimeInsula(sec, H, latimePerna(sec, H), sigma);
}

/** Z(δ): cota frezei pe inelul la distanța cu semn δ (banda, fără marginea ei: freza nu ajunge acolo). */
export function cotaPerna(s: SculaTesire, sec: SectiuneTesire, H: number, delta: number): number {
  const R = s.diametru / 2, h = silueta(s), w = latimePerna(sec, H);
  const A = (r: number): number => -(delta + r <= 0 ? H : adancimeInsula(sec, H, w, delta + r));
  const B = (r: number): number => -h(r);
  const z = Math.min(0, maximSigur(R, A, B));
  return z === 0 ? 0 : z;
}

/**
 * δ_H: cel mai mare δ cu Z(δ) = −H (Z nu scade cu δ; Z(−R) = −H, Z(w) = 0), prin înjumătățire. Cota e cel mult `PRAG_COTA`
 * peste cea adevărată, deci pragul e ea: așa, δ_H nu iese sub cel adevărat (pe palierul de la −H, cota calculată mai sare cu
 * câteva zecimi de micron), ci cel mult `PRAG_COTA` / pantă peste el.
 */
function distantaFund(s: SculaTesire, sec: SectiuneTesire, H: number): number {
  let lo = -s.diametru / 2, hi = latimePerna(sec, H);
  for (let i = 0; i < 60; i++) {
    const m = (lo + hi) / 2;
    if (cotaPerna(s, sec, H, m) <= -H + PRAG_COTA) lo = m; else hi = m;
  }
  return lo;
}

type Grupa = { readonly exterior: Contur; readonly gauri: readonly Contur[] };
type Inel = { readonly z: number; readonly bucle: readonly Contur[] };
const nuIncape = (motiv: string): boolean => motiv.startsWith('scula nu încape');

/** Buclele inelelor la distanța cu semn δ, fiecare cu cota de la distanța la care a ieșit; goale: nu încape. */
function inelLa(contururi: readonly Contur[], grupe: readonly Grupa[], delta: number, cota: (d: number) => number): Inel[] | string {
  if (Math.abs(delta) < DISTANTA_MINIMA) return [{ z: cota(0), bucle: grupe.flatMap((g) => [g.exterior, ...g.gauri]) }];
  if (delta < 0) {
    const o = offsetFigura(contururi, -delta);
    if (!o.ok) return nuIncape(o.motiv) ? [] : `inelul la ${fix3(-delta)} mm în afara conturului: ${o.motiv}`;
    // A doua încercare iese cel mult 0,0001 mm mai departe, unde cota e tot cea de aici sau mai sus (Z nu scade cu δ).
    return [{ z: cota(delta), bucle: o.regiuni.flatMap((r) => [r.exterior, ...r.gauri]) }];
  }
  const inele: Inel[] = [];
  for (const g of grupe) {
    let ultim = '';
    for (const a of PRAGURI_INAUNTRU) {
      const d = delta - a;
      if (d < DISTANTA_MINIMA) break;
      const o = offsetRegiune(g.exterior, g.gauri, -d);
      if (o.ok) {
        inele.push({ z: cota(d), bucle: o.regiuni.flatMap((r) => [r.exterior, ...r.gauri]) });
        ultim = '';
        break;
      }
      ultim = o.motiv;
      if (nuIncape(o.motiv)) break;
    }
    if (ultim && !nuIncape(ultim)) return `inelul la ${fix3(delta)} mm de contur: ${ultim}`;
  }
  return inele;
}

/** Traseul pernei: perna adâncită pe distanță e teșirea; perna ridicată pe distanță, inelele de la creastă până la bandă. */
export function traseuPerna(p: ParametriPerna): RezultatTesire {
  const pr = p.perna;
  if (pr.inaltime === 'latime') return { ok: false, motiv: 'înălțimea scalată pe lățimea locală nu se taie încă: alege înălțimea din distanța la margine' };
  if (pr.sens === 'adancit') return traseuTesire(p);
  const mc = motivComun(p);
  if (mc) return { ok: false, motiv: mc };
  const H = p.adancime, R = p.scula.diametru / 2, s = p.pasLateral, M = pr.margine;
  if (p.fundPlat) return { ok: false, motiv: 'freza dreaptă pe banda pernei ridicate nu se taie încă: banda o face freza pernei' };
  if (M === undefined || !Number.isFinite(M)) return { ok: false, motiv: `perna ridicată cere marginea benzii coborâte (cel puțin diametrul frezei, ${fix3(2 * R)} mm)` };
  if (M < 2 * R - 1e-9) return { ok: false, motiv: `marginea benzii, de ${fix3(M)} mm, e sub diametrul frezei (${fix3(2 * R)} mm): freza n-ar încăpea în bandă` };
  const sec = p.sectiune;
  const grupe = grupeRegiune(p.contururi);
  const w = latimePerna(sec, H);
  const dH = distantaFund(p.scula, sec, H);
  const margineInele = -(M - R);
  const cota = (d: number): number => cotaPerna(p.scula, sec, H, d);
  // Distanțele inelelor, de la creastă în afară: δ = w − j·s (peste δ_H), δ_H, apoi banda până la −(M − R), inclusiv el.
  const distante: number[] = [];
  for (let j = 1; w - j * s > dH + 1e-9; j++) distante.push(w - j * s);
  distante.push(dH);
  for (let j = 1; dH - j * s > margineInele + 1e-9; j++) distante.push(dH - j * s);
  if (margineInele < dH - 1e-9) distante.push(margineInele);
  const inele: Inel[] = [];
  for (const delta of distante) {
    const r = inelLa(p.contururi, grupe, delta, cota);
    if (typeof r === 'string') return { ok: false, motiv: r };
    const bucle = r.reduce((n, x) => n + x.bucle.length, 0);
    if (bucle > BUCLE_MAXIME) return { ok: false, motiv: `inelul la ${fix3(delta)} mm are ${bucle} de bucle (cel mult ${BUCLE_MAXIME})` };
    for (const x of r) if (x.z < -1e-9 && x.bucle.length > 0) inele.push(x);
  }
  const niveluri = adancimiTreceri(H, p.pas);
  if (typeof niveluri === 'string') return { ok: false, motiv: niveluri };
  const m: Miscare[] = [{ tip: 'rapida', la: { Z: p.zSigur } }];
  const sfarsitTreceri: number[] = [];
  // Insula e materialul care rămâne: la urcare, în dreapta mersului (exteriorul orar), invers decât la teșire.
  const orientat = (c: Contur): Contur => (p.sens === 'urcare' ? inverseaza(c) : c);
  for (let k = 0; k < niveluri.length; k++) {
    const deasupra = k === 0 ? 0 : niveluri[k - 1]!, nivel = niveluri[k]!;
    for (const x of inele) {
      if (!(-x.z > deasupra + 1e-9)) continue;
      const z = Math.max(x.z, -nivel);
      for (const c0 of x.bucle) {
        const c = orientat(c0);
        const L = lungimeBucla(c);
        const r = parcurge(c, [{ s: 0, z }, { s: L, z }], p.avans, p.avansPlonjare);
        if (!r.ok) return { ok: false, motiv: r.motiv };
        const q = c.varfuri[0]!.p;
        m.push({ tip: 'rapida', la: { Z: p.zSigur } }, { tip: 'rapida', la: { X: q.x, Y: q.y } }, { tip: 'taiere', la: { Z: z }, avans: p.avansPlonjare });
        for (const y of r.miscari) m.push(y);
      }
    }
    m.push({ tip: 'rapida', la: { Z: p.zSigur } });
    sfarsitTreceri.push(m.length);
  }
  return {
    ok: true, fund: [], miscari: m, avertismente: [],
    statistici: { adancime: H, inele: inele.length, treceri: niveluri.length, sfarsitTreceri, sfarsitFund: [] },
  };
}
