/**
 * Găurile numărate (ADR 0332 §1, felia 10.4↑z-2), pure: cercurile foii cu același diametru (la 0,01 mm) și aceeași tăiere se
 * numără împreună. Tăierea e prima operație a piesei care cuprinde cercul: felul ei (latura, la un profil), adâncimea și dacă
 * merge prin foaie (aceeași regulă ca notele, `notaOperatie`); un cerc fără operație e „fără tăiere”. Se calculează din
 * document la fiecare desen; nu se ține nicăieri. Doar se citește documentul: CAM-ul și postul nu importă acest modul.
 */
import { cerculArcului, numarSegmente, segment, type Punct } from '../geom/conturBaza.ts';
import type { Document } from './document.ts';
import { chenarElement } from './forme.ts';
import { elementeFoaie, type ElementLume } from './lume.ts';
import { notaOperatie, type NotaOperatie } from './noteOperatii.ts';

export type Cerc = { readonly centru: Punct; readonly raza: number };

/** Cercul elementului: contur închis, numai arce, cu același centru și aceeași rază (la 1e-6 mm); altfel null. */
export function cercElement(e: ElementLume): Cerc | null {
  const c = chenarElement(e);
  const m = numarSegmente(c);
  if (!c.inchis || m === 0) return null;
  let cerc: Cerc | null = null;
  for (let k = 0; k < m; k++) {
    const { a, b, s } = segment(c, k);
    if (s.tip !== 'A') return null;
    const x = cerculArcului(a, b, s.bulge);
    if (cerc && (Math.hypot(x.centru.x - cerc.centru.x, x.centru.y - cerc.centru.y) > 1e-6 || Math.abs(x.raza - cerc.raza) > 1e-6)) return null;
    cerc ??= { centru: x.centru, raza: x.raza };
  }
  return cerc;
}

export type GrupGauri = {
  readonly diametru: number;
  /** Tăierea comună, sau null: cercuri fără operație. */
  readonly taiere: NotaOperatie | null;
  /** Cercurile grupului, în ordinea de pe foaie. */
  readonly cercuri: readonly Cerc[];
  /** Cercul lângă care stă textul: cel mai de sus, apoi cel mai din stânga. */
  readonly ales: Cerc;
};

const cheie = (d: number, n: NotaOperatie | null): string =>
  `${Math.round(d * 100)}|${n ? `${n.fel}|${Math.round(n.adancime * 1e6)}|${n.prin ? 1 : 0}` : '-'}`;

/** Grupurile de găuri ale foii `indexFoaie`, în ordinea primului cerc al fiecăruia. */
export function gauriFoaie(doc: Document, indexFoaie: number): GrupGauri[] {
  const foaie = doc.foi[indexFoaie];
  if (!foaie) return [];
  const grosime = foaie.stoc.grosime;
  const piese = new Map(doc.piese.map((p) => [p.id, p]));
  const grupuri = new Map<string, { diametru: number; taiere: NotaOperatie | null; cercuri: Cerc[] }>();
  for (const e of elementeFoaie(doc, indexFoaie)) {
    const c = cercElement(e);
    if (!c) continue;
    const o = piese.get(e.piesa)?.operatii.find((x) => x.noduri.includes(e.nod));
    const taiere = o ? notaOperatie(o, grosime) : null;
    const d = 2 * c.raza, k = cheie(d, taiere);
    const g = grupuri.get(k);
    if (g) g.cercuri.push(c);
    else grupuri.set(k, { diametru: Math.round(d * 100) / 100, taiere, cercuri: [c] });
  }
  return [...grupuri.values()].map((g) => ({
    ...g,
    ales: g.cercuri.reduce((a, b) => (b.centru.y > a.centru.y + 1e-9 || (Math.abs(b.centru.y - a.centru.y) <= 1e-9 && b.centru.x < a.centru.x) ? b : a)),
  }));
}
