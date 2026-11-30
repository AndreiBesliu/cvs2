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
import type { Contur, Punct } from '../geom/conturBaza.ts';
import { DISTANTA_MINIMA, offsetFigura, offsetRegiune } from '../geom/offset.ts';
import type { Miscare } from '../ir/ir.ts';
import { indexContururi } from './axaMediala.ts';
import { ineleBuzunar, ordineInele, traseuBuzunar } from './buzunar.ts';
import { lungimeBucla, parcurge } from './parcurgere.ts';
import { bucatiNeatinse } from './rest.ts';
import {
  adancimeSectiune, BUCLE_MAXIME, latimeSectiune, maximSigur, motivComun, motivFundPlat, PRAG_COTA, silueta, traseuTesire,
  type ParametriTesire, type RezultatTesire, type SculaTesire, type SectiuneTesire,
} from './tesire.ts';
import { adancimiTreceri } from './treceri.ts';
import { grupeRegiune, MARJA_FUND } from './vcarve.ts';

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
type Inel = { readonly z: number; readonly bucle: readonly Contur[]; readonly bucati: readonly (readonly Punct[])[] };
const nuIncape = (motiv: string): boolean => motiv.startsWith('scula nu încape');

/**
 * Buclele figurii la distanța cu semn δ, fiecare cu distanța la care a ieșit; goale: nu încape. A doua încercare a unui offset
 * merge mereu spre δ mai mic (înăuntru, mai aproape de contur; în afară, cel mult 0,0001 mm mai departe): la perna ridicată,
 * acolo cota e tot cea de la δ sau mai jos, iar o zonă a frezei drepte nu urcă spre insulă.
 */
function bucleSemn(contururi: readonly Contur[], grupe: readonly Grupa[], delta: number): { readonly d: number; readonly bucle: readonly Contur[] }[] | string {
  if (Math.abs(delta) < DISTANTA_MINIMA) return [{ d: 0, bucle: grupe.flatMap((g) => [g.exterior, ...g.gauri]) }];
  if (delta < 0) {
    const o = offsetFigura(contururi, -delta);
    if (!o.ok) return nuIncape(o.motiv) ? [] : `inelul la ${fix3(-delta)} mm în afara conturului: ${o.motiv}`;
    return [{ d: delta, bucle: o.regiuni.flatMap((r) => [r.exterior, ...r.gauri]) }];
  }
  const rez: { d: number; bucle: Contur[] }[] = [];
  for (const g of grupe) {
    let ultim = '';
    for (const a of PRAGURI_INAUNTRU) {
      const d = delta - a;
      if (d < DISTANTA_MINIMA) break;
      const o = offsetRegiune(g.exterior, g.gauri, -d);
      if (o.ok) {
        rez.push({ d, bucle: o.regiuni.flatMap((r) => [r.exterior, ...r.gauri]) });
        ultim = '';
        break;
      }
      ultim = o.motiv;
      if (nuIncape(o.motiv)) break;
    }
    if (ultim && !nuIncape(ultim)) return `inelul la ${fix3(delta)} mm de contur: ${ultim}`;
  }
  return rez;
}

/**
 * Zona dintre două distanțe cu semn, {jos ≤ σ ≤ sus}, ca regiuni (exteriorul și găurile): buclele celor două margini, citite
 * par-impar (curbele de nivel nu se ating), sau motivul; goală: nu încape.
 */
function zonaIntre(contururi: readonly Contur[], grupe: readonly Grupa[], jos: number, sus: number): Grupa[] | string {
  if (!(sus > jos + DISTANTA_MINIMA)) return [];
  const a = bucleSemn(contururi, grupe, jos), b = bucleSemn(contururi, grupe, sus);
  if (typeof a === 'string') return a;
  if (typeof b === 'string') return b;
  const bucle = [...a.flatMap((x) => x.bucle), ...b.flatMap((x) => x.bucle)];
  return bucle.length === 0 ? [] : grupeRegiune(bucle);
}

/** Traseul pernei: perna adâncită pe distanță e teșirea; perna ridicată pe distanță, inelele de la creastă până la bandă. */
export function traseuPerna(p: ParametriPerna): RezultatTesire {
  const pr = p.perna;
  if (pr.inaltime === 'latime') return { ok: false, motiv: 'înălțimea scalată pe lățimea locală nu se taie încă: alege înălțimea din distanța la margine' };
  if (pr.sens === 'adancit') return traseuTesire(p);
  const mc = motivComun(p) ?? motivFundPlat(p);
  if (mc) return { ok: false, motiv: mc };
  const H = p.adancime, R = p.scula.diametru / 2, s = p.pasLateral, M = pr.margine;
  if (M === undefined || !Number.isFinite(M)) return { ok: false, motiv: `perna ridicată cere marginea benzii coborâte (cel puțin diametrul frezei, ${fix3(2 * R)} mm)` };
  if (M < 2 * R - 1e-9) return { ok: false, motiv: `marginea benzii, de ${fix3(M)} mm, e sub diametrul frezei (${fix3(2 * R)} mm): freza n-ar încăpea în bandă` };
  const sec = p.sectiune;
  const grupe = grupeRegiune(p.contururi);
  const w = latimePerna(sec, H);
  const dH = distantaFund(p.scula, sec, H);
  const margineInele = -(M - R);
  const avertismente: string[] = [];
  // Freza dreaptă (16.B↑e-2): pe nivelul L, buzunarul ei în {−M ≤ σ ≤ a(L)}, a(L) = w − w(L) − 0,002, unde ținta e la cel
  // puțin L; zona centrelor ei la −H, {−M + Rf ≤ σ ≤ a(H) − Rf}, spune ce bucăți ale benzii nu mai coboară bila.
  const fp = p.fundPlat, Rf = fp ? fp.diametru / 2 : 0;
  const nivelZona = (L: number): number => w - latimeSectiune(sec, L) - MARJA_FUND;
  let atins: ((q: Punct) => boolean) | null = null;
  if (fp) {
    const zona = zonaIntre(p.contururi, grupe, -(M - Rf), nivelZona(H) - Rf);
    if (typeof zona === 'string') return { ok: false, motiv: `zona frezei drepte: ${zona}` };
    if (zona.length > 0) {
      const iz = indexContururi(zona.flatMap((g) => [g.exterior, ...g.gauri]));
      atins = (q) => iz.inauntru(q) || iz.distanta(q, Rf) <= Rf - s / 2;
    } else {
      avertismente.push(`freza dreaptă (Ø${fp.diametru}) nu încape în bandă: banda o fac inelele frezei pernei, la ${fix3(s)} mm unul de altul`);
    }
  }
  // Distanțele inelelor, de la creastă în afară: δ = w − j·s (peste δ_H), δ_H, apoi banda până la −(M − R), inclusiv el.
  const distante: number[] = [];
  for (let j = 1; w - j * s > dH + 1e-9; j++) distante.push(w - j * s);
  distante.push(dH);
  for (let j = 1; dH - j * s > margineInele + 1e-9; j++) distante.push(dH - j * s);
  if (margineInele < dH - 1e-9) distante.push(margineInele);
  // Insula e materialul care rămâne: la urcare, în dreapta mersului (exteriorul orar), invers decât la teșire.
  const orientat = (c: Contur): Contur => (p.sens === 'urcare' ? inverseaza(c) : c);
  const inele: Inel[] = [];
  for (const delta of distante) {
    const r = bucleSemn(p.contururi, grupe, delta);
    if (typeof r === 'string') return { ok: false, motiv: r };
    const bucle = r.reduce((n, x) => n + x.bucle.length, 0);
    if (bucle > BUCLE_MAXIME) return { ok: false, motiv: `inelul la ${fix3(delta)} mm are ${bucle} de bucle (cel mult ${BUCLE_MAXIME})` };
    for (const x of r) {
      const z = cotaPerna(p.scula, sec, H, x.d);
      if (!(z < -1e-9) || x.bucle.length === 0) continue;
      // Pe bandă (dincolo de δ_H, la −H), cu freza dreaptă, doar bucățile pe care ea nu le atinge.
      if (atins && delta < dH - 1e-9) {
        const at = atins;
        const bucati = x.bucle.flatMap((c) => bucatiNeatinse(orientat(c), at, s)).filter((b) => b.length >= 2);
        if (bucati.length > 0) inele.push({ z, bucle: [], bucati });
      } else {
        inele.push({ z, bucle: x.bucle, bucati: [] });
      }
    }
  }
  const niveluri = adancimiTreceri(H, p.pas);
  if (typeof niveluri === 'string') return { ok: false, motiv: niveluri };
  // Freza dreaptă, întâi: pe fiecare nivel, buzunarul în zona lui (zona unui nivel e în a celui dinainte).
  const fund: Miscare[] = [];
  const sfarsitFund: number[] = [];
  if (fp && atins) {
    for (const nivel of niveluri) {
      const zona = zonaIntre(p.contururi, grupe, -M, nivelZona(nivel));
      if (typeof zona === 'string') return { ok: false, motiv: `banda la ${fix3(nivel)} mm: ${zona}` };
      for (const g of zona) {
        const ib = ineleBuzunar(g.exterior, Rf, fp.pasLateral, g.gauri);
        if (!ib.ok) {
          if (/nu încape/.test(ib.motiv)) continue;
          return { ok: false, motiv: `banda la ${fix3(nivel)} mm: ${ib.motiv}` };
        }
        const t = traseuBuzunar(g.exterior, ordineInele(ib.radacini), {
          zSigur: p.zSigur, avans: fp.avans ?? p.avans, avansPlonjare: fp.avansPlonjare ?? p.avansPlonjare, sens: fp.sens, raza: Rf, adancimi: [nivel],
        }, g.gauri);
        if (!t.ok) return { ok: false, motiv: `banda la ${fix3(nivel)} mm: ${t.motiv}` };
        for (const x of t.miscari) fund.push(x);
      }
      sfarsitFund.push(fund.length);
    }
  }
  const m: Miscare[] = [{ tip: 'rapida', la: { Z: p.zSigur } }];
  const sfarsitTreceri: number[] = [];
  const coboara = (q: Punct, z: number): void => {
    m.push({ tip: 'rapida', la: { Z: p.zSigur } }, { tip: 'rapida', la: { X: q.x, Y: q.y } }, { tip: 'taiere', la: { Z: z }, avans: p.avansPlonjare });
  };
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
        coboara(c.varfuri[0]!.p, z);
        for (const y of r.miscari) m.push(y);
      }
      for (const b of x.bucati) {
        coboara(b[0]!, z);
        for (let i = 1; i < b.length; i++) m.push({ tip: 'taiere', la: { X: b[i]!.x, Y: b[i]!.y }, avans: p.avans });
      }
    }
    m.push({ tip: 'rapida', la: { Z: p.zSigur } });
    sfarsitTreceri.push(m.length);
  }
  return {
    ok: true, fund, miscari: m, avertismente,
    statistici: { adancime: H, inele: inele.length, treceri: niveluri.length, sfarsitTreceri, sfarsitFund },
  };
}
