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
import { inRegiune } from '../geom/distanta.ts';
import { DISTANTA_MINIMA, offsetFigura, offsetRegiune } from '../geom/offset.ts';
import type { Miscare } from '../ir/ir.ts';
import { ineleBuzunar, ordineInele, traseuBuzunar } from './buzunar.ts';
import { axaMediala, indexContururi } from './axaMediala.ts';
import { lungimeBucla, parcurge, punctLa, type Nod } from './parcurgere.ts';
import { bucatiNeatinse } from './rest.ts';
import {
  adancimeSectiune, BUCLE_MAXIME, latimeSectiune, maximSigur, motivComun, motivFundPlat, PRAG_COTA, silueta, traseuTesire,
  type ParametriTesire, type RezultatTesire, type SculaTesire, type SectiuneTesire,
} from './tesire.ts';
import { adancimiTreceri } from './treceri.ts';
import { grupeRegiune, MARJA_FUND, PAS_ESANTIOANE, taieRamuri, TOLERANTA_RAMURI } from './vcarve.ts';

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

/**
 * Adâncimea țintei la înălțimea scalată (mm sub față): distanța σ se înlocuiește cu σ' = w·σ / (σ + e), e fiind distanța la axa
 * medială; ridicat, min(H, S(w − σ')) pe insulă, H pe bandă, 0 dincolo de M; adâncit, min(H, S(σ')) în gaură, 0 afară.
 */
export function adancimePernaScalata(sec: SectiuneTesire, H: number, M: number, sens: Perna['sens'], sigma: number, e: number): number {
  const w = latimePerna(sec, H);
  if (sens === 'adancit') return sigma <= 0 ? 0 : Math.min(H, adancimeSectiune(sec, distantaScalata(w, sigma, e)));
  if (sigma < -M) return 0;
  if (sigma <= 0) return H;
  return adancimeInsula(sec, H, w, distantaScalata(w, sigma, e));
}

/** σ' = w·σ / (σ + e); pe axă (e = 0), w. */
function distantaScalata(w: number, sigma: number, e: number): number {
  return e <= 0 ? w : (w * sigma) / (sigma + e);
}

/**
 * Cota la înălțimea scalată, într-un punct la distanța cu semn δ și la e de axă: marginea de sus a țintei sub discul frezei.
 * Ridicat: un punct la r de centru are σ ≤ δ + r și e ≥ e − r, deci σ' cel mult cel de acolo; adâncit: σ ≥ δ − r și e ≤ e + r,
 * deci σ' cel puțin. Ținta e monotonă în r în ambele, deci maximul se ia ca la teșire (`maximSigur`).
 */
export function cotaPernaScalata(s: SculaTesire, sec: SectiuneTesire, H: number, sens: Perna['sens'], delta: number, e: number): number {
  const R = s.diametru / 2, h = silueta(s);
  const A = sens === 'ridicat'
    ? (r: number): number => -adancimePernaScalata(sec, H, Infinity, 'ridicat', delta + r, Math.max(0, e - r))
    : (r: number): number => -adancimePernaScalata(sec, H, Infinity, 'adancit', Math.max(0, delta - r), e + r);
  const B = (r: number): number => -h(r);
  const z = Math.min(0, maximSigur(R, A, B));
  return z === 0 ? 0 : z;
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
/**
 * Un inel: cota cea mai joasă, buclele (cu profilul de cote, la înălțimea scalată; altfel la cota inelului) și, pe bandă, cu
 * freza dreaptă, doar bucățile pe care ea nu le atinge.
 */
type Inel = {
  readonly z: number;
  readonly bucle: readonly { readonly c: Contur; readonly noduri: readonly Nod[] | null }[];
  readonly bucati: readonly (readonly Punct[])[];
};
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

/** Pasul punctelor de pe un inel, la înălțimea scalată (mm): e-ul fiecăruia, micșorat (mărit) cu el, ține cota sigură între ele. */
const PAS_PUNCTE = 0.02;
/** Cât poate trece profilul simplificat peste cotele punctelor (mm); niciodată sub ele. */
const TOLERANTA_PROFIL = 0.005;
/**
 * Pasul grilei lui e pe care se ia cota (mm): cota nu scade cu e la ridicat și nu crește la adâncit, deci e-ul unui punct
 * se rotunjește în jos (ridicat) sau în sus (adâncit) la grilă, iar cota de acolo, ținută pe inel, rămâne sigură.
 */
const PAS_E = 0.01;

/**
 * Distanța la axa medială a regiunii, curățată ca la V-carve (`taieRamuri`), sau motivul. Ținta scalată se definește pe axa
 * aceasta, deci e e o distanță la o mulțime: crește cu cel mult 1 pe mm, ceea ce face cota pe puncte sigură.
 */
export function distantaAxa(contururi: readonly Contur[]): ((q: Punct) => number) | string {
  const index = indexContururi(contururi);
  let graf;
  try {
    graf = axaMediala(contururi, PAS_ESANTIOANE, index);
  } catch (e) {
    return `axa medială: ${e instanceof Error ? e.message : String(e)}`;
  }
  const R = graf.noduri.map((q) => index.distanta(q));
  const { vecini, izolate } = taieRamuri(graf.noduri, graf.vecini, R, TOLERANTA_RAMURI);
  graf.vecini.forEach((v, i) => { if (v.length === 0) izolate.add(i); });
  const bucati: Contur[] = [];
  const latura = (a: Punct, b: Punct): Contur => ({ inchis: true, varfuri: [{ p: a, s: { tip: 'L' } }, { p: b, s: { tip: 'L' } }] });
  vecini.forEach((v, i) => { for (const j of v) if (j > i) bucati.push(latura(graf.noduri[i]!, graf.noduri[j]!)); });
  for (const i of izolate) { const q = graf.noduri[i]!; bucati.push(latura(q, { x: q.x + 1e-9, y: q.y })); }
  if (bucati.length === 0) return 'axa medială a regiunii e goală';
  const ia = indexContururi(bucati);
  // Căutarea întâi până puțin peste distanța punctului de dinainte (punctele unui inel stau la sutimi unul de altul, iar e
  // crește cu cel mult 1 pe mm), apoi dublată: un rezultat sub raza căutată e exact. Fără ea, un punct din afara cutiei axei
  // (pe bandă) ar cere toată grila.
  let ultim = 0;
  return (q) => {
    for (let c = ultim + 0.05; ; c *= 2) {
      const d = ia.distanta(q, c);
      if (d <= c) { ultim = d; return d; }
      if (c > 1e7) return ia.distanta(q);
    }
  };
}

/**
 * Profilul pe care îl ia o buclă: cota în puncte la cel mult `PAS_PUNCTE` una de alta, apoi simplificat. Un punct al buclei
 * între două puncte vecine stă la cel mult pasul p de fiecare, deci are e-ul cel puțin al lor minus p: cota luată cu e-ul
 * micșorat cu p (`cota(q, p)`) e sigură pe toată bucata dintre ele, iar Z liniar între două cote sigure rămâne sigur.
 */
function profil(c: Contur, cota: (q: Punct, p: number) => number): Nod[] {
  const L = lungimeBucla(c);
  const n = Math.max(1, Math.ceil(L / PAS_PUNCTE));
  const pas = L / n;
  const s: number[] = [], z: number[] = [];
  for (let i = 0; i < n; i++) {
    const q = punctLa(c, (i * L) / n);
    s.push((i * L) / n);
    z.push(cota(q ? q.p : c.varfuri[0]!.p, pas));
  }
  s.push(L);
  z.push(z[0]!);
  return simplifica(s, z, TOLERANTA_PROFIL);
}

/**
 * Simplificarea profilului (pâlnia pantelor): de la ultimul nod păstrat, linia merge cât poate de departe trecând pe deasupra
 * fiecărui punct, la cel mult `tol` peste el. O linie peste toate punctele dintre capete e sigură: între două puncte vecine,
 * cota cerută e sub amândouă, iar linia, între ele, peste cea mai mică.
 */
function simplifica(s: readonly number[], z: readonly number[], tol: number): Nod[] {
  const noduri: Nod[] = [{ s: s[0]!, z: z[0]! }];
  let k = 0;
  while (k < s.length - 1) {
    let jos = -Infinity, sus = Infinity, bun = k + 1;
    for (let j = k + 1; j < s.length; j++) {
      const ds = s[j]! - s[k]!;
      const m = (z[j]! - z[k]!) / ds;
      if (m < jos || m > sus) break;
      bun = j;
      jos = Math.max(jos, m);
      sus = Math.min(sus, (z[j]! + tol - z[k]!) / ds);
    }
    noduri.push({ s: s[bun]!, z: z[bun]! });
    k = bun;
  }
  return noduri;
}

/** Traseul pernei: perna adâncită pe distanță e teșirea; celelalte, inelele cu cota lor (pe distanță) sau cu profil (scalată). */
export function traseuPerna(p: ParametriPerna): RezultatTesire {
  const pr = p.perna;
  const scalata = pr.inaltime === 'latime';
  if (pr.sens === 'adancit' && !scalata) return traseuTesire(p);
  const mc = motivComun(p) ?? motivFundPlat(p);
  if (mc) return { ok: false, motiv: mc };
  const H = p.adancime, R = p.scula.diametru / 2, s = p.pasLateral, M = pr.margine;
  const ridicat = pr.sens === 'ridicat';
  if (ridicat && (M === undefined || !Number.isFinite(M))) return { ok: false, motiv: `perna ridicată cere marginea benzii coborâte (cel puțin diametrul frezei, ${fix3(2 * R)} mm)` };
  if (ridicat && M !== undefined && M < 2 * R - 1e-9) return { ok: false, motiv: `marginea benzii, de ${fix3(M)} mm, e sub diametrul frezei (${fix3(2 * R)} mm): freza n-ar încăpea în bandă` };
  const Mb = ridicat ? M! : 0;
  const sec = p.sectiune;
  const grupe = grupeRegiune(p.contururi);
  const w = latimePerna(sec, H);
  const axa = scalata ? distantaAxa(p.contururi) : null;
  if (typeof axa === 'string') return { ok: false, motiv: axa };
  // δ_H: dincolo de el, cota e −H. La înălțimea scalată, pe axă (e = 0) creasta e la față până la contur (ramurile spre colțuri),
  // deci doar unde discul frezei nu ajunge pe insulă (δ ≤ −R).
  const dH = ridicat ? (scalata ? -R : distantaFund(p.scula, sec, H)) : 0;
  const margineInele = -(Mb - R);
  const avertismente: string[] = [];
  // Freza dreaptă (16.B↑e-2): pe nivelul L, buzunarul ei în {−M ≤ σ ≤ a(L)}, a(L) = w − w(L) − 0,002, unde ținta e la cel
  // puțin L (la înălțimea scalată, doar banda: a(L) = −0,002); zona centrelor ei la −H, {−M + Rf ≤ σ ≤ a(H) − Rf}, spune ce
  // bucăți ale benzii nu mai coboară bila. Perna adâncită scalată ajunge la H doar pe axă: n-are fund plat.
  const fp = p.fundPlat, Rf = fp ? fp.diametru / 2 : 0;
  const nivelZona = (L: number): number => (scalata ? -MARJA_FUND : w - latimeSectiune(sec, L) - MARJA_FUND);
  let atins: ((q: Punct) => boolean) | null = null;
  if (fp && !ridicat) {
    avertismente.push(`perna adâncită cu înălțimea scalată n-are fund plat (ajunge la ${fix3(H)} mm doar pe axă): freza dreaptă (Ø${fp.diametru}) nu se montează`);
  } else if (fp) {
    const zona = zonaIntre(p.contururi, grupe, -(Mb - Rf), nivelZona(H) - Rf);
    if (typeof zona === 'string') return { ok: false, motiv: `zona frezei drepte: ${zona}` };
    if (zona.length > 0) {
      const iz = indexContururi(zona.flatMap((g) => [g.exterior, ...g.gauri]));
      atins = (q) => iz.inauntru(q) || iz.distanta(q, Rf) <= Rf - s / 2;
    } else {
      avertismente.push(`freza dreaptă (Ø${fp.diametru}) nu încape în bandă: banda o fac inelele frezei pernei, la ${fix3(s)} mm unul de altul`);
    }
  }
  // Distanțele inelelor, de la creastă (la adâncit, de la axă) în afară.
  const distante: number[] = [];
  if (scalata) {
    // Înăuntru, la j·s de contur, cât încap (citite mai jos, în ordinea δ descrescător); apoi conturul și banda.
    for (let j = 1; ; j++) {
      const r = bucleSemn(p.contururi, grupe, j * s);
      if (typeof r === 'string') return { ok: false, motiv: r };
      if (r.length === 0) break;
      distante.unshift(j * s);
    }
    if (ridicat) {
      distante.push(0);
      for (let j = 1; -j * s > dH + 1e-9; j++) distante.push(-j * s);
      if (dH < -1e-9) distante.push(dH);
    }
  } else {
    for (let j = 1; w - j * s > dH + 1e-9; j++) distante.push(w - j * s);
    distante.push(dH);
  }
  if (ridicat) {
    for (let j = 1; dH - j * s > margineInele + 1e-9; j++) distante.push(dH - j * s);
    if (margineInele < dH - 1e-9) distante.push(margineInele);
  }
  // Insula e materialul care rămâne: la urcare, în dreapta mersului (exteriorul orar), invers decât la teșire. La adâncit,
  // ca la teșire.
  const orientat = (c: Contur): Contur => ((p.sens === 'urcare') === ridicat ? inverseaza(c) : c);
  const inele: Inel[] = [];
  const banda: Contur[] = [];
  for (const delta of distante) {
    const r = bucleSemn(p.contururi, grupe, delta);
    if (typeof r === 'string') return { ok: false, motiv: r };
    // Banda (δ < 0): toate buclele ei, tăiate sau acoperite de freza dreaptă, pentru regiunea păstrată.
    for (const x of r) if (x.d < -1e-9) banda.push(...x.bucle);
    const nrBucle = r.reduce((n, x) => n + x.bucle.length, 0);
    if (nrBucle > BUCLE_MAXIME) return { ok: false, motiv: `inelul la ${fix3(delta)} mm are ${nrBucle} de bucle (cel mult ${BUCLE_MAXIME})` };
    for (const x of r) {
      if (x.bucle.length === 0) continue;
      // Pe bandă (dincolo de δ_H, la −H), cu freza dreaptă, doar bucățile pe care ea nu le atinge.
      if (atins && delta < dH - 1e-9) {
        const z = cotaPerna(p.scula, sec, H, x.d);
        const at = atins;
        const bucati = x.bucle.flatMap((c) => bucatiNeatinse(orientat(c), at, s)).filter((b) => b.length >= 2);
        if (bucati.length > 0) inele.push({ z, bucle: [], bucati });
        continue;
      }
      if (!axa || (ridicat && x.d <= -R)) {
        const z = cotaPerna(p.scula, sec, H, x.d);
        if (!(z < -1e-9)) continue;
        inele.push({ z, bucle: x.bucle.map((c) => ({ c, noduri: null })), bucati: [] });
        continue;
      }
      // Înălțimea scalată: cota pe puncte, cu e-ul fiecăruia micșorat (ridicat) sau mărit (adâncit) cu pasul dintre ele, apoi
      // rotunjit la grila lui e în aceeași parte; cota fiecărui nod al grilei, o dată pe inel.
      const d = x.d;
      const tinute = new Map<number, number>();
      const cotaGrila = (k: number): number => {
        let z = tinute.get(k);
        if (z === undefined) { z = cotaPernaScalata(p.scula, sec, H, pr.sens, d, k * PAS_E); tinute.set(k, z); }
        return z;
      };
      const cota = ridicat
        ? (q: Punct, pas: number): number => cotaGrila(Math.floor(Math.max(0, axa(q) - pas) / PAS_E))
        : (q: Punct, pas: number): number => cotaGrila(Math.ceil((axa(q) + pas) / PAS_E));
      const bucle = x.bucle.map((c) => ({ c, noduri: profil(orientat(c), cota) }));
      const z = Math.min(...bucle.flatMap((b) => b.noduri.map((q) => q.z)));
      if (!(z < -1e-9)) continue;
      inele.push({ z, bucle, bucati: [] });
    }
  }
  const adancimeMax = ridicat ? H : Math.max(0, ...inele.map((x) => -x.z));
  const niveluri = adancimiTreceri(adancimeMax, p.pas);
  if (typeof niveluri === 'string') return { ok: false, motiv: niveluri };
  // Freza dreaptă, întâi: pe fiecare nivel, buzunarul în zona lui (zona unui nivel e în a celui dinainte).
  const fund: Miscare[] = [];
  const sfarsitFund: number[] = [];
  if (fp && atins) {
    for (const nivel of niveluri) {
      const zona = zonaIntre(p.contururi, grupe, -Mb, nivelZona(nivel));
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
      for (const b of x.bucle) {
        // Profilul scalat e luat pe bucla orientată; pe trecere, fiecare nod la cel mult nivelul ei.
        const c = orientat(b.c);
        const noduri = b.noduri ? b.noduri.map((q) => ({ s: q.s, z: Math.max(q.z, -nivel) })) : [{ s: 0, z }, { s: lungimeBucla(c), z }];
        const r = parcurge(c, noduri, p.avans, p.avansPlonjare);
        if (!r.ok) return { ok: false, motiv: r.motiv };
        coboara(c.varfuri[0]!.p, noduri[0]!.z);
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
    statistici: { adancime: adancimeMax, inele: inele.length, treceri: niveluri.length, sfarsitTreceri, sfarsitFund },
    ...(ridicat ? { banda } : {}),
  };
}

/**
 * Un punct strict înăuntrul regiunii (contururile citite par-impar), lângă primul contur: de o parte a lui, la cel mult 0,01 mm;
 * null dacă nu se găsește (un contur degenerat). Pentru regiunea păstrată: piesa în care stă perna.
 */
export function punctInauntru(contururi: readonly Contur[]): Punct | null {
  for (const c of contururi) {
    const L = lungimeBucla(c);
    if (!(L > 0)) continue;
    for (const f of [0.5, 0.25, 0.75, 0.1, 0.9]) {
      const a = punctLa(c, f * L);
      if (!a) continue;
      const n = Math.hypot(a.t.x, a.t.y);
      if (!(n > 0)) continue;
      for (const h of [1e-4, 1e-3, 1e-2]) {
        const st = { x: a.p.x - (a.t.y / n) * h, y: a.p.y + (a.t.x / n) * h };
        const dr = { x: a.p.x + (a.t.y / n) * h, y: a.p.y - (a.t.x / n) * h };
        const inSt = inRegiune(st, contururi), inDr = inRegiune(dr, contururi);
        if (inSt !== inDr) return inSt ? st : dr;
      }
    }
  }
  return null;
}
