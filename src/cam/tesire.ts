/**
 * Teșirea cu profil (ADR 0306 §3, precizarea din 29.11; felia 16.B↑d). Pură. Regiunea (contururile închise, citite par-impar)
 * coboară până la −D, cu pereții de secțiunea S: ținta e z = −min(D, S(d)), cu d distanța exactă la contur.
 *
 * - Freza merge pe inelele regiunii decalate cu δ (`offsetRegiune`): toate punctele unui inel stau la δ de contur, deci cota e una
 *   pe inel, Z(δ) = max pe r în [0, R] de −min(D, S(max(0, δ − r))) − h(r) (`cotaInel`), exact cota cea mai joasă la care freza
 *   nu trece sub țintă. Maximul îl găsește înjumătățirea cu margini sigure; cota e marginea de sus, la cel mult `PRAG_COTA` peste el.
 * - Inelele, la δ = j·s, până la δ_D (cea mai mică cu Z = −D), inclusiv el; mai departe, fundul: cu freza dreaptă (ca la V-carve,
 *   ADR 0091: pe fiecare nivel L, buzunarul ei în {d ≥ w(L) + 0,002}), apoi inelele teșirii la −D doar unde ea n-a ajuns; fără
 *   ea, inelele teșirii la −D, cât există.
 * - Trecerile: pe trecerea k, un inel doar dacă Z e sub nivelul k − 1, la max(Z, −nivel k): fiecare trecere scoate cel mult pasul.
 */
import type { Contur, Punct } from '../geom/conturBaza.ts';
import { inverseaza } from '../geom/contur.ts';
import type { Miscare } from '../ir/ir.ts';
import { inaltimeConV, type FormaSculaDoc } from '../model/document.ts';
import { inaltimeFreza } from '../model/creasta.ts';
import { inaltimeProfil } from '../model/profilMargine.ts';
import { indexContururi } from './axaMediala.ts';
import { ineleBuzunar, ordineInele, traseuBuzunar } from './buzunar.ts';
import { lungimeBucla, parcurge } from './parcurgere.ts';
import type { Sens } from './profil.ts';
import { bucatiNeatinse, offsetDepartat } from './rest.ts';
import { adancimiTreceri } from './treceri.ts';
import { grupeRegiune, MARJA_FUND } from './vcarve.ts';

/** Secțiunea peretelui (precizarea din 29.11): după capătul ei, peretele coboară vertical. */
export type SectiuneTesire =
  | { readonly fel: 'v'; readonly unghi: number }
  | { readonly fel: 'rotund'; readonly raza: number; readonly spre: 'convex' | 'concav' }
  | { readonly fel: 'puncte'; readonly puncte: readonly (readonly [number, number])[] };

export type SculaTesire = { readonly diametru: number; readonly forma?: FormaSculaDoc };

export type ParametriTesire = {
  readonly contururi: readonly Contur[];
  readonly sectiune: SectiuneTesire;
  readonly adancime: number;
  readonly pas: number;
  /** Distanța dintre inele (mm), în (0, R]. */
  readonly pasLateral: number;
  readonly scula: SculaTesire;
  readonly sens: Sens;
  readonly avans: number;
  readonly avansPlonjare: number;
  readonly zSigur: number;
  readonly fundPlat?: { readonly diametru: number; readonly pasLateral: number; readonly sens: Sens; readonly avans?: number; readonly avansPlonjare?: number } | undefined;
};

export type RezultatTesire =
  | {
    readonly ok: true; readonly fund: readonly Miscare[]; readonly miscari: readonly Miscare[]; readonly avertismente: readonly string[];
    readonly statistici: {
      readonly adancime: number; readonly inele: number; readonly treceri: number;
      /** Indicele, în `miscari`, de după fiecare trecere; în `fund`, de după fiecare nivel al frezei drepte. */
      readonly sfarsitTreceri: readonly number[]; readonly sfarsitFund: readonly number[];
    };
    /**
     * La perna ridicată (ADR 0306 §4, 16.B↑e-4): buclele centrului frezei în afara conturului (δ < 0), pe toată banda; discurile
     * lor acoperă tot ce taie operația dincolo de desen, deci pe ele se judecă regiunea păstrată.
     */
    readonly banda?: readonly Contur[];
  }
  | { readonly ok: false; readonly motiv: string };

/** Câte bucle poate avea o trecere (T23: peste, pasul lateral e greșit, nu o lucrare). */
export const BUCLE_MAXIME = 2000;
/** Cât poate trece cota peste maxim (mm): sub rotunjirea G-code-ului; niciodată sub el. */
export const PRAG_COTA = 5e-4;

const fix3 = (x: number): string => String(Math.round(x * 1000) / 1000);

/** De ce secțiunea nu se poate tăia, sau null. */
export function motivSectiune(s: SectiuneTesire): string | null {
  if (s.fel === 'v') return s.unghi > 0 && s.unghi < 180 ? null : `unghiul peretelui trebuie să fie în (0°, 180°) (${s.unghi}°)`;
  if (s.fel === 'rotund') return s.raza > 0 && Number.isFinite(s.raza) ? null : `raza peretelui rotund trebuie să fie pozitivă (${s.raza} mm)`;
  const p = s.puncte;
  if (p.length < 2 || p.length > 200) return `secțiunea cere 2–200 de puncte (are ${p.length})`;
  if (p.some(([d, z]) => !Number.isFinite(d) || !Number.isFinite(z))) return 'punctele secțiunii trebuie să fie finite';
  if (p[0]![0] !== 0 || p[0]![1] !== 0) return 'secțiunea pornește din (0, 0), de pe contur, de la față';
  for (let k = 1; k < p.length; k++) {
    if (p[k]![0] < p[k - 1]![0]) return `d scade la punctul ${k + 1} al secțiunii: distanța de la contur nu se întoarce`;
    if (p[k]![1] < p[k - 1]![1]) return `z scade la punctul ${k + 1} al secțiunii: peretele nu urcă înapoi`;
  }
  return null;
}

/** S(d): adâncimea peretelui la distanța d de contur; ∞ după capătul secțiunii (peretele vertical). */
export function adancimeSectiune(s: SectiuneTesire, d: number): number {
  if (!(d > 0)) return 0;
  if (s.fel === 'v') return d / Math.tan((s.unghi * Math.PI) / 360);
  if (s.fel === 'rotund') {
    const r = s.raza;
    if (d > r) return Infinity;
    return s.spre === 'convex' ? r - Math.sqrt(Math.max(0, r * r - d * d)) : Math.sqrt(Math.max(0, r * r - (r - d) * (r - d)));
  }
  const p = s.puncte;
  if (d > p[p.length - 1]![0]) return Infinity;
  // Pe un pas vertical, partea de sus (cea mai puțin adâncă): ținta sigură.
  for (let k = 0; k + 1 < p.length; k++) {
    const [da, za] = p[k]!, [db, zb] = p[k + 1]!;
    if (d <= db) return db > da ? za + ((zb - za) * (d - da)) / (db - da) : za;
  }
  return p[p.length - 1]![1];
}

/** w(L): cel mai mic d cu S(d) ≥ L (infimumul, la un pas vertical); peste capăt, capătul. */
export function latimeSectiune(s: SectiuneTesire, L: number): number {
  if (!(L > 0)) return 0;
  if (s.fel === 'v') return L * Math.tan((s.unghi * Math.PI) / 360);
  if (s.fel === 'rotund') {
    const r = s.raza;
    if (L >= r) return r;
    return s.spre === 'convex' ? Math.sqrt(r * r - (r - L) * (r - L)) : r - Math.sqrt(r * r - L * L);
  }
  const p = s.puncte;
  for (let k = 0; k + 1 < p.length; k++) {
    const [da, za] = p[k]!, [db, zb] = p[k + 1]!;
    if (zb >= L) return zb > za ? da + ((db - da) * (L - za)) / (zb - za) : da;
  }
  return p[p.length - 1]![0];
}

/** Silueta frezei: înălțimea capătului deasupra vârfului la distanța r de axă (0 ≤ r ≤ R). */
export function silueta(s: SculaTesire): (r: number) => number {
  const f = s.forma;
  if (f?.tip === 'profil') {
    const p = f.puncte;
    return (r) => {
      for (let k = 0; k + 1 < p.length; k++) {
        const [ra, ha] = p[k]!, [rb, hb] = p[k + 1]!;
        if (r <= rb) return rb > ra ? ha + ((hb - ha) * (r - ra)) / (rb - ra) : hb;
      }
      return p[p.length - 1]![1];
    };
  }
  const sc = { diametru: s.diametru, ...(f ? { forma: f } : {}) };
  return (r) => inaltimeFreza(sc, r);
}

/**
 * Z(δ): cota frezei pe inelul la δ de contur. Funcția de maximizat are o parte crescătoare în r (ținta, −min(D, S(δ − r))) și
 * una descrescătoare (silueta, −h(r)), deci pe [a, b] e cel mult ținta în b plus silueta în a: înjumătățirea păstrează doar
 * bucățile a căror margine trece de cel mai bun punct găsit, iar cota e cea mai mare margine rămasă (niciodată sub maxim).
 */
export function cotaInel(s: SculaTesire, sec: SectiuneTesire, D: number, delta: number): number {
  if (!(delta > 0)) return 0;
  const R = s.diametru / 2, h = silueta(s);
  const A = (r: number): number => -Math.min(D, adancimeSectiune(sec, Math.max(0, delta - r)));
  const B = (r: number): number => -h(r);
  const z = Math.min(0, maximSigur(R, A, B));
  return z === 0 ? 0 : z;
}

/**
 * Maximul pe r în [0, R] al lui A(r) + B(r), cu A nedescrescătoare și B necrescătoare: pe [a, b], cel mult A(b) + B(a), deci
 * înjumătățirea păstrează doar bucățile a căror margine trece de cel mai bun punct găsit. Întoarce cea mai mare margine
 * rămasă: niciodată sub maxim, cel mult `PRAG_COTA` peste el (afară de bucățile oprite la 200 000 de pași, care rămân sus).
 */
export function maximSigur(R: number, A: (r: number) => number, B: (r: number) => number): number {
  const N = 64;
  let jos = -Infinity;
  const stiva: [number, number][] = [];
  for (let i = 0; i <= N; i++) {
    const r = (R * i) / N;
    jos = Math.max(jos, A(r) + B(r));
    if (i < N) stiva.push([r, (R * (i + 1)) / N]);
  }
  let sus = jos, pasi = 0;
  while (stiva.length > 0) {
    const [a, b] = stiva.pop()!;
    const u = A(b) + B(a);
    if (u <= jos + PRAG_COTA || b - a < 1e-12 || ++pasi > 200_000) { sus = Math.max(sus, u); continue; }
    const m = (a + b) / 2;
    jos = Math.max(jos, A(m) + B(m));
    stiva.push([a, m], [m, b]);
  }
  return Math.max(sus, jos);
}

/** δ_D: cel mai mic δ cu Z(δ) = −D (Z nu crește cu δ), prin înjumătățire. */
function distantaFund(s: SculaTesire, sec: SectiuneTesire, D: number): number {
  let lo = 0, hi = latimeSectiune(sec, D) + s.diametru / 2 + 1e-6;
  while (cotaInel(s, sec, D, hi) > -D + 1e-9) hi *= 2;
  for (let i = 0; i < 60; i++) {
    const m = (lo + hi) / 2;
    if (cotaInel(s, sec, D, m) <= -D + 1e-9) hi = m; else lo = m;
  }
  return hi;
}

type Grupa = { readonly exterior: Contur; readonly gauri: readonly Contur[] };
const nuIncape = (motiv: string): boolean => motiv.startsWith('scula nu încape');

/** Buclele inelului la δ de contur (exteriorul și găurile fiecărei regiuni), sau motivul; goale: nu mai încape. */
function bucleLa(grupe: readonly Grupa[], delta: number): Contur[] | string {
  const b: Contur[] = [];
  for (const g of grupe) {
    const o = offsetDepartat(g, delta);
    if (!o.ok) {
      if (nuIncape(o.motiv)) continue;
      return `inelul la ${fix3(delta)} mm de contur: ${o.motiv}`;
    }
    for (const r of o.regiuni) b.push(r.exterior, ...r.gauri);
  }
  return b;
}

/** Traseul teșirii: `fund` (freza dreaptă, întâi; gol dacă nu se montează) și `miscari` (freza teșirii). */
/** De ce teșirea (sau perna, ADR 0306 §4) nu se poate tăia, înaintea fundului plat: secțiunea, adâncimea, pasul, freza, contururile. */
export function motivComun(p: ParametriTesire): string | null {
  const ms = motivSectiune(p.sectiune);
  if (ms) return ms;
  const D = p.adancime, R = p.scula.diametru / 2, s = p.pasLateral;
  if (!(D > 0 && Number.isFinite(D))) return `adâncimea teșirii trebuie să fie pozitivă (${D} mm)`;
  if (!(p.pas > 0)) return `pasul pe trecere trebuie să fie pozitiv (${p.pas} mm)`;
  if (!(R > 0 && Number.isFinite(R))) return `diametrul frezei trebuie să fie pozitiv (${p.scula.diametru} mm)`;
  if (!(s > 0 && s <= R)) return `pasul lateral, de ${s} mm, trebuie să fie în (0, ${R}] (raza frezei): altfel rămâne material între inele`;
  if (p.contururi.length === 0 || p.contururi.some((c) => !c.inchis)) return 'teșirea cere contururi închise';
  const f = p.scula.forma;
  if (f?.tip === 'v') {
    const con = inaltimeConV(p.scula.diametru, f.unghi, f.varf ?? 0);
    if (D > con + 1e-9) return `teșirea cere ${fix3(D)} mm, iar conul frezei în V (Ø${p.scula.diametru}, ${f.unghi}°) are ${fix3(con)} mm: coada ar freca peretele`;
  }
  if (f?.tip === 'profil' && D > inaltimeProfil(f.puncte) + 1e-9) {
    return `teșirea cere ${fix3(D)} mm, iar profilul frezei are ${fix3(inaltimeProfil(f.puncte))} mm: coada ar freca peretele`;
  }
  return null;
}

/** De ce freza dreaptă a fundului nu se poate folosi (pasul ei lateral în afara (0, raza ei]), sau null. */
export function motivFundPlat(p: ParametriTesire): string | null {
  const fp = p.fundPlat;
  if (!fp) return null;
  const Rf = fp.diametru / 2;
  if (!(Rf > 0 && fp.pasLateral > 0 && fp.pasLateral <= Rf)) {
    return `freza dreaptă a fundului (Ø${fp.diametru}, pasul lateral ${fp.pasLateral} mm): pasul trebuie să fie în (0, raza ei]`;
  }
  return null;
}

export function traseuTesire(p: ParametriTesire): RezultatTesire {
  const mc = motivComun(p);
  if (mc) return { ok: false, motiv: mc };
  const D = p.adancime, R = p.scula.diametru / 2, s = p.pasLateral;
  const Rf = p.fundPlat ? p.fundPlat.diametru / 2 : 0;
  const mf = motivFundPlat(p);
  if (mf) return { ok: false, motiv: mf };
  const grupe = grupeRegiune(p.contururi);
  const sec = p.sectiune;
  const dD = distantaFund(p.scula, sec, D);
  /** Inelele peretelui: cota și buclele, până la δ_D inclusiv. */
  const inele: { readonly z: number; readonly bucle: readonly Contur[] }[] = [];
  const avertismente: string[] = [];
  let ajungeLaFund = false;
  for (let j = 1; ; j++) {
    const delta = Math.min(j * s, dD);
    const b = bucleLa(grupe, delta);
    if (typeof b === 'string') return { ok: false, motiv: b };
    if (b.length === 0) {
      if (j === 1) return { ok: false, motiv: `regiunea e prea îngustă: nici primul inel, la ${fix3(s)} mm de contur, nu încape` };
      break;
    }
    if (b.length > BUCLE_MAXIME) return { ok: false, motiv: `inelul la ${fix3(delta)} mm are ${b.length} de bucle (cel mult ${BUCLE_MAXIME})` };
    const z = cotaInel(p.scula, sec, D, delta);
    if (z < -1e-9) inele.push({ z, bucle: b });
    if (delta >= dD) { ajungeLaFund = true; break; }
  }
  // Fundul: zona frezei drepte la −D, apoi bucățile inelelor la −D pe care ea nu le atinge (toate, fără ea).
  const wD = latimeSectiune(sec, D);
  const bucatiFund: Punct[][] = [];
  const buclefund: Contur[] = [];
  let cuFreza = false;
  if (ajungeLaFund) {
    let atins: (q: Punct) => boolean = () => false;
    let pana = Infinity;
    if (p.fundPlat) {
      const zona = bucleLa(grupe, wD + MARJA_FUND + Rf);
      if (typeof zona === 'string') return { ok: false, motiv: `zona frezei drepte: ${zona}` };
      if (zona.length > 0) {
        cuFreza = true;
        const iz = indexContururi(zona);
        atins = (q) => iz.inauntru(q) || iz.distanta(q, Rf) <= Rf - s / 2;
        pana = wD + MARJA_FUND + Rf + s;
      } else {
        avertismente.push(`freza dreaptă (Ø${p.fundPlat.diametru}) nu încape în fundul plat: îl fac inelele frezei teșirii, la ${fix3(s)} mm unul de altul`);
      }
    }
    let n = 0;
    for (let j = 1; dD + j * s <= pana; j++) {
      const b = bucleLa(grupe, dD + j * s);
      if (typeof b === 'string') return { ok: false, motiv: b };
      if (b.length === 0) break;
      for (const c of b) {
        if (cuFreza) { for (const x of bucatiNeatinse(c, atins, s)) bucatiFund.push(x); } else { buclefund.push(c); n++; }
      }
    }
    if (!p.fundPlat && n > 0) avertismente.push(`fundul îl fac inelele frezei teșirii, la ${fix3(s)} mm unul de altul (creasta cel mult h(${fix3(s)})): mai lent decât cu o freză dreaptă`);
  } else if (p.fundPlat) {
    avertismente.push(`regiunea nu ajunge nicăieri la ${fix3(D)} mm: n-are fund plat, deci freza dreaptă nu se montează`);
  }
  const adancimeMax = ajungeLaFund ? D : Math.max(0, ...inele.map((x) => -x.z));
  const niveluri = adancimiTreceri(adancimeMax, p.pas);
  if (typeof niveluri === 'string') return { ok: false, motiv: niveluri };
  // Freza dreaptă: pe fiecare nivel L, buzunarul în {d ≥ w(L) + m}; zona fiecărui nivel e în a celui dinainte.
  const fund: Miscare[] = [];
  const sfarsitFund: number[] = [];
  if (cuFreza && p.fundPlat) {
    const fp = p.fundPlat;
    for (const nivel of niveluri) {
      const w = latimeSectiune(sec, nivel) + MARJA_FUND;
      for (const g of grupe) {
        const o = offsetDepartat(g, w);
        if (!o.ok) {
          if (nuIncape(o.motiv)) continue;
          return { ok: false, motiv: `fundul plat la ${fix3(w)} mm de contur: ${o.motiv}` };
        }
        for (const r of o.regiuni) {
          const ib = ineleBuzunar(r.exterior, Rf, fp.pasLateral, r.gauri);
          if (!ib.ok) {
            if (/nu încape/.test(ib.motiv)) continue;
            return { ok: false, motiv: `fundul plat la ${fix3(w)} mm de contur: ${ib.motiv}` };
          }
          const t = traseuBuzunar(r.exterior, ordineInele(ib.radacini), {
            zSigur: p.zSigur, avans: fp.avans ?? p.avans, avansPlonjare: fp.avansPlonjare ?? p.avansPlonjare, sens: fp.sens, raza: Rf, adancimi: [nivel],
          }, r.gauri);
          if (!t.ok) return { ok: false, motiv: `fundul plat la ${fix3(w)} mm de contur: ${t.motiv}` };
          for (const x of t.miscari) fund.push(x);
        }
      }
      sfarsitFund.push(fund.length);
    }
  }
  // Freza teșirii, pe fiecare trecere: întâi fundul (dinăuntru), apoi inelele, dinăuntru în afară.
  const m: Miscare[] = [{ tip: 'rapida', la: { Z: p.zSigur } }];
  const sfarsitTreceri: number[] = [];
  const orientat = (c: Contur): Contur => (p.sens === 'urcare' ? c : inverseaza(c));
  const coboara = (q: Punct, z: number): void => {
    m.push({ tip: 'rapida', la: { Z: p.zSigur } }, { tip: 'rapida', la: { X: q.x, Y: q.y } }, { tip: 'taiere', la: { Z: z }, avans: p.avansPlonjare });
  };
  const bucla = (c0: Contur, z: number): string | null => {
    const c = orientat(c0);
    const L = lungimeBucla(c);
    const r = parcurge(c, [{ s: 0, z }, { s: L, z }], p.avans, p.avansPlonjare);
    if (!r.ok) return r.motiv;
    coboara(c.varfuri[0]!.p, z);
    for (const x of r.miscari) m.push(x);
    return null;
  };
  for (let k = 0; k < niveluri.length; k++) {
    const deasupra = k === 0 ? 0 : niveluri[k - 1]!, nivel = niveluri[k]!;
    if (D > deasupra + 1e-9) {
      const z = -Math.min(D, nivel);
      for (const c of buclefund) { const e = bucla(c, z); if (e) return { ok: false, motiv: e }; }
      for (const b of bucatiFund) {
        if (b.length < 2) continue;
        coboara(b[0]!, z);
        for (let i = 1; i < b.length; i++) m.push({ tip: 'taiere', la: { X: b[i]!.x, Y: b[i]!.y }, avans: p.avans });
      }
    }
    for (let i = inele.length - 1; i >= 0; i--) {
      const x = inele[i]!;
      if (!(-x.z > deasupra + 1e-9)) continue;
      const z = Math.max(x.z, -nivel);
      for (const c of x.bucle) { const e = bucla(c, z); if (e) return { ok: false, motiv: e }; }
    }
    m.push({ tip: 'rapida', la: { Z: p.zSigur } });
    sfarsitTreceri.push(m.length);
  }
  return {
    ok: true, fund, miscari: m, avertismente,
    statistici: { adancime: adancimeMax, inele: inele.length, treceri: niveluri.length, sfarsitTreceri, sfarsitFund },
  };
}
