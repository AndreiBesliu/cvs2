/**
 * Laserul ca export vectorial (ADR 0390, felia 17.D↑a): un fișier de vectori pentru LightBurn sau RDWorks, nu un program.
 * Fiecare formă a foii primește un strat al laserului după ce face pe lemn (§2, rolul CNC al primei operații care o taie, ca
 * exportul 2D): profilul (pe o parte sau pe linie) cât foaia sau mai adânc TAIE, iar mai puțin adânc MARCHEAZĂ; buzunarul
 * cât foaia (o gaură) TAIE, iar mai puțin adânc GRAVEAZĂ, ca V-carve-ul, teșirea și textura; gaura unei incrustații cu
 * pereți drepți TAIE; găurirea, relieful, modelul 3D și formele fără operație nu ies (felia 17.D↑a-2, recenzia 47577853477).
 * Culorile (§3) sunt ale straturilor (`CULORI_SVG`: negru, albastru, roșu), cum le citește programul laserului; puterea și
 * viteza rămân ale lui.
 *
 * Geometria e chiar a exportului 2D (ADR 0088): aceleași entități exacte, pe linia desenului (decalajul fasciculului e al
 * stratului în programul laserului). Ordinea (§4): gravarea, marcarea, apoi tăierea, iar în tăiere contururile dinăuntru
 * înaintea celor de afară (ce cade dintr-o piesă se taie întâi): `ordineTaiere`. Foaia și cotele nu ies.
 */
import type { Contur } from '../geom/conturBaza.ts';
import { cutieContur, type Cutie } from '../geom/cutie.ts';
import { inRegiune } from '../geom/distanta.ts';
import type { Document, Operatie } from '../model/document.ts';
import { faraContur } from '../model/document.ts';
import { conturElement } from '../model/forme.ts';
import { esteGaura } from '../model/incrustatie.ts';
import { elementeFoaie } from '../model/lume.ts';
import { scrieDxf } from './dxfExport.ts';
import { CULORI_SVG, scrieSvg } from './svgExport.ts';
import { vectoriFoaie, type Entitate, type VectoriFoaie } from './vectori.ts';

export type StratLaser = 'GRAVARE' | 'MARCARE' | 'TAIERE';
/** Ordinea în care se scriu (și în care le face laserul): gravarea, marcarea, tăierea. */
export const STRATURI_LASER: readonly StratLaser[] = ['GRAVARE', 'MARCARE', 'TAIERE'];
/** Culorile straturilor laserului (ADR 0390 §3), aceleași cu ale scriitorilor. */
export const CULORI_LASER: Readonly<Record<StratLaser, string>> = {
  TAIERE: CULORI_SVG.TAIERE, MARCARE: CULORI_SVG.MARCARE, GRAVARE: CULORI_SVG.GRAVARE,
};

/** „Cât foaia”: adâncimea scrisă e grosimea foii (numere zecimale scrise de om, deci practic egale), ca `catFoaia`. */
const EPS_FOAIE = 1e-9;

/**
 * Stratul laserului al unei forme, după operația ei și grosimea foii (null: nu iese). Prin foaie (cel puțin grosimea ei):
 * profilul și buzunarul taie; mai puțin adânc, profilul marchează (o linie arsă la locul ei), iar buzunarul gravează.
 */
export function stratLaser(o: Operatie | undefined, grosime: number): StratLaser | null {
  if (!o) return null;
  const prin = o.adancime >= grosime - EPS_FOAIE;
  switch (o.tip) {
    case 'profil': return prin || esteGaura(o) ? 'TAIERE' : 'MARCARE';
    case 'buzunar': return prin || esteGaura(o) ? 'TAIERE' : 'GRAVARE';
    case 'vcarve': case 'tesire': case 'textura': return 'GRAVARE';
    default: return null;
  }
}

/**
 * Câtă muncă primește judecata imbricării: fiecare cutie comparată și vârfurile fiecărui contur măsurat (ca în rolurile
 * piesei, ADR 0112, unde recenzia 2.7c a găsit 334 s pe 50 000 de dreptunghiuri identice). Ajunge pentru câteva mii de
 * contururi tăiate; peste el, ordinea după aria cutiei.
 */
export const BUGET_LASER = 20_000_000;

/**
 * Ordinea tăierii (§4): indicii contururilor, cele dinăuntru înaintea celor care le cuprind. Adâncimea unui contur, închis
 * sau deschis, e câte contururi închise (altele) îi conțin primul vârf; candidații sunt cele cu cutia peste el, iar
 * includerea exactă decide. Peste `buget`, ordinea după aria cutiei, crescătoare: un contur cuprins de altul are cutia
 * înăuntrul cutiei lui, deci nu mai mare. La egalitate, ordinea dată.
 */
export function ordineTaiere(contururi: readonly Contur[], buget = BUGET_LASER): number[] {
  const cutii: Cutie[] = contururi.map(cutieContur);
  const indici = contururi.map((_c, k) => k);
  const arie = (k: number): number => (cutii[k]!.maxX - cutii[k]!.minX) * (cutii[k]!.maxY - cutii[k]!.minY);
  let ramas = buget;
  const adancimi: number[] = [];
  for (const [i, c] of contururi.entries()) {
    const p = c.varfuri[0]?.p;
    let a = 0;
    for (const [j, alt] of p ? contururi.entries() : []) {
      const b = cutii[j]!;
      const candidat = j !== i && alt.inchis && p!.x >= b.minX && p!.x <= b.maxX && p!.y >= b.minY && p!.y <= b.maxY;
      ramas -= 1 + (candidat ? alt.varfuri.length : 0);
      if (ramas < 0) return indici.sort((x, y) => arie(x) - arie(y) || x - y);
      if (candidat && inRegiune(p!, [alt])) a++;
    }
    adancimi.push(a);
  }
  return indici.sort((x, y) => adancimi[y]! - adancimi[x]! || x - y);
}

/** Vectorii laserului ai foii `indexFoaie`: gravarea, marcarea, tăierea (dinăuntru în afară, `ordineTaiere`). */
export function vectoriLaser(doc: Document, indexFoaie: number, buget = BUGET_LASER): VectoriFoaie {
  const grosime = doc.foi[indexFoaie]?.stoc.grosime ?? 0;
  const strat = (o: Operatie | undefined): StratLaser | null => stratLaser(o, grosime);
  const v = vectoriFoaie(doc, indexFoaie, false, strat);
  const piese = new Map(doc.piese.map((p) => [p.id, p]));
  const ids: string[] = [];
  const contururi: Contur[] = [];
  for (const e of elementeFoaie(doc, indexFoaie)) {
    if (faraContur(e.forma)) continue;
    if (strat(piese.get(e.piesa)?.operatii.find((o) => o.noduri.includes(e.nod))) !== 'TAIERE') continue;
    ids.push(e.idLume);
    contururi.push(conturElement({ forma: e.forma, matrice: e.matrice }));
  }
  // Locul fiecărui element tăiat; bucățile aceluiași element (un contur amestecat) rămân împreună, în ordinea lor.
  const loc = new Map(ordineTaiere(contururi, buget).map((k, r) => [ids[k]!, r]));
  const pe = (s: StratLaser): Entitate[] => v.entitati.filter((e) => e.strat === s);
  const taiere = pe('TAIERE').map((e, k) => ({ e, k, r: loc.get(e.element) ?? 0 }))
    .sort((x, y) => x.r - y.r || x.k - y.k).map((x) => x.e);
  return { ...v, entitati: [...pe('GRAVARE'), ...pe('MARCARE'), ...taiere] };
}

export type FormatLaser = 'svg' | 'dxf';
export type FisierLaser = {
  readonly nume: string;
  readonly tip: string;
  readonly text: string;
  readonly entitati: number;
  readonly straturi: number;
};

/** Fișierul laserului al foii: SVG (LightBurn) sau DXF (RDWorks, și LightBurn). */
export function exportaLaser(doc: Document, indexFoaie: number, format: FormatLaser): FisierLaser {
  const v = vectoriLaser(doc, indexFoaie);
  return {
    nume: `cncvs2-laser-foaia-${indexFoaie + 1}.${format}`,
    tip: format === 'svg' ? 'image/svg+xml' : 'application/dxf',
    text: format === 'svg' ? scrieSvg(v) : scrieDxf(v),
    entitati: v.entitati.length,
    straturi: new Set(v.entitati.map((e) => e.strat)).size,
  };
}
