/**
 * Traseul canelurii cu capetele în rampă (ADR 0306 §1, felia 16.B↑b): pe calea deschisă, trecerile cu Z(s) din
 * `caneluraAdancime.ts`, cu elice pe arce (`parcurge`), sau pe coarde cu freza în V și cu cea profilată.
 */
import { cerculArcului, LINIE, numarSegmente, segment, type Contur, type Punct, type Varf } from '../geom/contur.ts';
import type { Miscare } from '../ir/ir.ts';
import { noduriTrecere, TOL_CANELURA, type ParametriCanelura } from './caneluraAdancime.ts';
import { lungimeBucla, parcurge, punctLa } from './parcurgere.ts';
import type { ParametriTraseu, RezultatTraseu } from './traseu.ts';

export { adancimeCanelura, motivCanelura, noduriTrecere, TOL_CANELURA, type CapeteCanelura, type FormaRampa, type ParametriCanelura } from './caneluraAdancime.ts';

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
