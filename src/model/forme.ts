import { conturCerc, conturDreptunghi, LINIE, type Contur, type Segment } from '../geom/conturBaza.ts';
import { cutieContur, type Cutie } from '../geom/cutie.ts';
import { transformaContur, type Matrice } from '../geom/matrice.ts';
import type { FormaContur, FormaDoc, Nod, SegmentDoc } from './document.ts';
import { faraContur } from './document.ts';

/** Segmentul căii, în forma geometriei: doar câmpurile cu sens (cele necunoscute rămân în document). */
function segmentCale(s: SegmentDoc): Segment {
  if (s.tip === 'A') return { tip: 'A', bulge: s.bulge };
  if (s.tip === 'C') return { tip: 'C', c1: { x: s.c1.x, y: s.c1.y }, c2: { x: s.c2.x, y: s.c2.y } };
  return LINIE;
}

/**
 * Conturul exact al unei forme așezate: forma parametrică în coordonatele ei, apoi matricea dată (pentru un element în
 * lume, matricea lui din `elementeFoaie`). Dreptunghiul are colțul stânga-jos în (0, 0), cercul centrul în (0, 0), iar
 * calea (ADR 0034) își are vârfurile chiar în coordonatele elementului. Calea își păstrează `inchis` (ADR 0037 §2): una
 * deschisă citită ca închisă ar primi coarda de închidere, iar freza ar tăia-o prin material.
 */
export function conturElement(e: { readonly forma: FormaContur; readonly matrice: Matrice }): Contur {
  const f = e.forma;
  const local: Contur = f.tip === 'dreptunghi'
    ? conturDreptunghi(0, 0, f.latime, f.inaltime, f.razaColt)
    : f.tip === 'cerc'
      ? conturCerc(0, 0, f.raza)
      : { inchis: f.inchis, varfuri: f.varfuri.map((x) => ({ p: { x: x.p.x, y: x.p.y }, s: segmentCale(x.s) })) };
  return transformaContur(local, e.matrice);
}

/** Un element cu contur (nu relief, ADR 0310 §1): doar el intră în conturul exact, în CAM-ul 2D și în ușile vectorilor. */
export function esteContur<T extends { readonly forma: FormaDoc }>(e: T): e is T & { readonly forma: FormaContur } {
  return !faraContur(e.forma);
}

/**
 * Arborele are un element `relief` sau `model` (ADR 0310, ADR 0350): verificarea ușoară din pornire, care aduce desenul
 * reliefurilor și al modelelor la cerere.
 */
export function areReliefSauModel(n: Nod): boolean {
  return n.tip === 'grup' ? n.copii.some(areReliefSauModel) : faraContur(n.forma);
}

/**
 * Chenarul unui element: conturul lui sau, la un relief, dreptunghiul grilei (nx · celula × ny · celula, din colțul stânga-jos).
 * Pentru ce privește elementul ca un obiect pe planșă (cutia, clicul pe suprafață, mânerele, alinierea), nu ca un contur de tăiat.
 */
export function chenarElement(e: { readonly forma: FormaDoc; readonly matrice: Matrice }): Contur {
  const f = e.forma;
  if (f.tip === 'relief') return transformaContur(conturDreptunghi(0, 0, f.nx * f.celula, f.ny * f.celula, 0), e.matrice);
  // Modelul 3D (ADR 0350 §1): dreptunghiul rețelei așezate, din colțul stânga-jos (ADR 0351 §2.6), și fără octeți.
  if (f.tip === 'model') return transformaContur(conturDreptunghi(0, 0, f.marime[0], f.marime[1], 0), e.matrice);
  return conturElement({ forma: f, matrice: e.matrice });
}

/** Cutiile exacte, după formă (obiectul ei) și matrice: documentul nu se schimbă pe loc, deci o formă veche nu revine. */
const CUTII = new WeakMap<FormaDoc, Map<string, Cutie>>();

/**
 * Cutia exactă a elementului în lume (cu extremele arcelor și ale cubicelor), ținută între apeluri: clicul și lista o cer
 * la fiecare gest, iar o cale are până la 50 000 de vârfuri (recenzia 2.7b).
 */
export function cutieElement(e: { readonly forma: FormaDoc; readonly matrice: Matrice }): Cutie {
  let pe = CUTII.get(e.forma);
  if (!pe) { pe = new Map(); CUTII.set(e.forma, pe); }
  const m = e.matrice;
  const cheie = `${m.a} ${m.b} ${m.c} ${m.d} ${m.e} ${m.f}`;
  let c = pe.get(cheie);
  if (!c) { c = cutieContur(chenarElement(e)); pe.set(cheie, c); }
  return c;
}
