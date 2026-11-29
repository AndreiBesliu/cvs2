import { cerculArcului, LINIE, numarSegmente, segment, type Contur, type Punct, type Varf } from '../geom/contur.ts';
import type { Miscare } from '../ir/ir.ts';
import { EPS_RUPTURA, lungimeBucla, parcurge, punctLa, type Nod } from './parcurgere.ts';
import type { ParametriTraseu, RezultatTraseu } from './traseu.ts';

/**
 * Canelura cu capetele în rampă (ADR 0306 §1, felia 16.B↑b): pe un profil pe linie, pe o cale deschisă, adâncimea în lungul
 * căii, d(s), crește de la 0 la adâncimea operației D pe lungimea rampei Lr (la „fus”, pe toată lungimea, până la mijloc),
 * liniar sau după un sfert de sinus (lin: d = D·sin(π·s / 2Lr), fără muchie la capătul rampei). Fiecare trecere k merge la
 * max(−d(s), −a_k), deci niciuna nu taie mai mult decât pasul sub cea de dinainte, și doar unde d(s) > a_{k−1}: în rest,
 * trecerea dinainte a scos deja tot.
 */
export type CapeteCanelura = 'drept' | 'inceput' | 'sfarsit' | 'amandoua' | 'fus';
export type FormaRampa = 'liniar' | 'lin';
export type ParametriCanelura = { readonly capete: CapeteCanelura; readonly lungimeRampa?: number; readonly forma?: FormaRampa };

/** Cât se abate o coardă de curbă (rampa lină în Z, arcul căii în plan), cel mult (mm). */
export const TOL_CANELURA = 1e-3;

/** Fracțiunea din adâncime la fracțiunea t a rampei. */
const rampa = (t: number, forma: FormaRampa): number => (forma === 'lin' ? Math.sin((Math.PI / 2) * t) : t);
/** Inversa: fracțiunea rampei la care adâncimea e fracțiunea f. */
const inversa = (f: number, forma: FormaRampa): number => (forma === 'lin' ? (2 / Math.PI) * Math.asin(Math.min(1, Math.max(0, f))) : f);

/** Lungimile rampelor de la început și de la sfârșit (0 = capăt drept). */
function rampe(c: ParametriCanelura, P: number): { readonly inceput: number; readonly sfarsit: number } {
  const L = c.lungimeRampa ?? 0;
  switch (c.capete) {
    case 'inceput': return { inceput: L, sfarsit: 0 };
    case 'sfarsit': return { inceput: 0, sfarsit: L };
    case 'amandoua': return { inceput: L, sfarsit: L };
    case 'fus': return { inceput: P / 2, sfarsit: P / 2 };
    default: return { inceput: 0, sfarsit: 0 };
  }
}

/** Adâncimea canelurii la poziția s pe o cale de lungime P (pozitivă, în jos de la față). */
export function adancimeCanelura(c: ParametriCanelura, D: number, P: number, s: number): number {
  const forma = c.forma ?? 'liniar';
  const r = rampe(c, P);
  const urca = (x: number, L: number): number => (L <= 0 || x >= L ? D : D * rampa(Math.max(0, x) / L, forma));
  return Math.min(urca(s, r.inceput), urca(P - s, r.sfarsit));
}

/** De ce nu se poate tăia canelura pe o cale de lungime P (sau `null`). */
export function motivCanelura(c: ParametriCanelura, P: number, inchis: boolean): string | null {
  if (c.capete === 'drept') return null;
  if (inchis) return 'capetele canelurii cer o cale deschisă: o buclă închisă n-are capete';
  if (c.capete !== 'fus') {
    const L = c.lungimeRampa;
    if (L === undefined) return 'lungimea rampei canelurii lipsește';
    if (!(L > 0)) return `lungimea rampei canelurii trebuie să fie pozitivă (e ${L} mm)`;
    if (c.capete === 'amandoua' && 2 * L > P + EPS_RUPTURA) {
      return `cele două rampe ale canelurii (2 × ${L} mm) trec de lungimea căii (${round3(P)} mm): scurtează rampele sau alege „fus”`;
    }
    if (L > P + EPS_RUPTURA) return `rampa canelurii, de ${L} mm, trece de lungimea căii (${round3(P)} mm)`;
  }
  return null;
}

const round3 = (x: number): number => Math.round(x * 1000) / 1000;

/**
 * Nodurile trecerii care merge la max(−d(s), −aLa), pe intervalul unde d(s) > aDe (trecerea dinainte a mers la aDe): la
 * capetele intervalului Z = −aDe (pe fundul trecerii dinainte), apoi rampa, palierul la −aLa, rampa la loc. Pe rampa lină,
 * coardele cu săgeata sub `TOL_CANELURA` (o coardă a sinusului concav stă deasupra lui: nu taie mai adânc). Gol dacă
 * trecerea n-are ce tăia.
 */
export function noduriTrecere(c: ParametriCanelura, D: number, P: number, aDe: number, aLa: number): Nod[] {
  const forma = c.forma ?? 'liniar';
  const r = rampe(c, P);
  const sA = r.inceput > 0 && aDe > 0 ? inversa(aDe / D, forma) * r.inceput : 0;
  const sB = r.sfarsit > 0 && aDe > 0 ? P - inversa(aDe / D, forma) * r.sfarsit : P;
  if (!(sB - sA > EPS_RUPTURA)) return [];
  const puncte = [sA, sB];
  const peRampa = (L: number, spre: (u: number) => number): void => {
    if (L <= 0) return;
    puncte.push(spre(L), spre(inversa(Math.min(1, aLa / D), forma) * L));
    if (forma === 'lin') {
      // Săgeata coardei de lungime h pe D·sin(π·s / 2L): h²/8 · D·(π / 2L)² ≤ TOL ⇒ n = ⌈(π/2)·√(D / 8·TOL)⌉ bucăți.
      const n = Math.max(1, Math.ceil((Math.PI / 2) * Math.sqrt(D / (8 * TOL_CANELURA))));
      for (let j = 1; j < n; j++) puncte.push(spre((j / n) * L));
    }
  };
  peRampa(r.inceput, (u) => u);
  peRampa(r.sfarsit, (u) => P - u);
  const sortate = puncte.filter((s) => s >= sA - 1e-12 && s <= sB + 1e-12).sort((a, b) => a - b);
  const noduri: Nod[] = [];
  // Cota la s; la fața plăcii, 0 (nu −0, din −d(0)).
  const cota = (s: number): number => { const z = Math.max(-adancimeCanelura(c, D, P, s), -aLa); return z === 0 ? 0 : z; };
  for (const s of sortate) {
    const ultim = noduri[noduri.length - 1];
    if (ultim && s - ultim.s <= EPS_RUPTURA) continue;
    noduri.push({ s, z: cota(s) });
  }
  // Capătul exact al intervalului (după deduplicare, ultimul nod poate fi cu până la EPS înaintea lui sB).
  const ultim = noduri[noduri.length - 1];
  if (ultim && ultim.s !== sB && sB - ultim.s <= EPS_RUPTURA) noduri[noduri.length - 1] = { s: sB, z: cota(sB) };
  return noduri;
}

/**
 * Calea cu arcele tăiate în coarde, fiecare cu săgeata sub `tol`: freza în V și cea profilată nu se simulează pe elice
 * (`src/sim/program.ts`), iar pe rampă Z se schimbă pe arc. Vârfurile coardelor stau pe cerc; liniile rămân.
 */
export function cuCoarde(c: Contur, tol = TOL_CANELURA): Contur {
  const varfuri: Varf[] = [];
  const n = numarSegmente(c);
  for (let i = 0; i < n; i++) {
    const { a, b, s } = segment(c, i);
    if (s.tip !== 'A') { varfuri.push({ p: a, s }); continue; }
    const { centru, raza, start, baleiaj } = cerculArcului(a, b, s.bulge);
    const pas = raza > tol ? 2 * Math.acos(1 - tol / raza) : Math.PI;
    const k = Math.max(1, Math.ceil(Math.abs(baleiaj) / pas));
    varfuri.push({ p: a, s: LINIE });
    for (let j = 1; j < k; j++) {
      const u = start + (baleiaj * j) / k;
      varfuri.push({ p: { x: centru.x + raza * Math.cos(u), y: centru.y + raza * Math.sin(u) }, s: LINIE });
    }
  }
  if (!c.inchis) {
    const ultim = c.varfuri[c.varfuri.length - 1];
    if (ultim) varfuri.push({ p: ultim.p, s: LINIE });
  }
  return { inchis: c.inchis, varfuri };
}

/**
 * Trecerile canelurii pe calea c (deschisă), la adâncimile `adancimi` (în ordine, ultima D): pe fiecare, rapid deasupra
 * începutului intervalului, coborâre cu avansul de plonjare până la cota de acolo (în aer, pe fundul trecerii dinainte;
 * la prima, fața plăcii), drumul cu Z-ul nodurilor (elice pe arce, `parcurge`), ridicare la Z-ul de siguranță.
 */
export function traseuCanelura(
  c: Contur, adancimi: readonly number[], param: ParametriCanelura, p: ParametriTraseu,
): RezultatTraseu {
  const P = lungimeBucla(c);
  const D = adancimi[adancimi.length - 1] ?? 0;
  const m: Miscare[] = [];
  let aDe = 0;
  for (const aLa of adancimi) {
    const noduri = noduriTrecere(param, D, P, aDe, aLa);
    aDe = aLa;
    const primul = noduri[0];
    if (!primul) continue;
    const start: Punct | undefined = punctLa(c, primul.s)?.p;
    if (!start) return { ok: false, motiv: 'canelura n-are unde porni pe cale' };
    m.push({ tip: 'rapida', la: { Z: p.zSigur } });
    m.push({ tip: 'rapida', la: { X: start.x, Y: start.y } });
    m.push({ tip: 'taiere', la: { Z: primul.z }, avans: p.avansPlonjare });
    const r = parcurge(c, noduri, p.avans, p.avansPlonjare);
    if (!r.ok) return r;
    for (const x of r.miscari) m.push(x);
    m.push({ tip: 'rapida', la: { Z: p.zSigur } });
  }
  return { ok: true, miscari: m };
}
