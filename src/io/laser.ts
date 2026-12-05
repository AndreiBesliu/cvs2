/**
 * Laserul ca export vectorial (ADR 0390, felia 17.D↑a): un fișier de vectori pentru LightBurn sau RDWorks, nu un program.
 * Fiecare formă a foii primește un strat al laserului după ce face pe lemn (§2, rolul CNC al primei operații care o taie, ca
 * exportul 2D): profilul pe o parte TAIE, profilul pe linie MARCHEAZĂ, golirile (buzunarul, V-carve-ul, teșirea, textura)
 * GRAVEAZĂ; găurirea, relieful, modelul 3D și formele fără operație nu ies. Culorile (§3) sunt ale straturilor (`CULORI_SVG`,
 * negru, albastru, roșu), cum le citește programul laserului; puterea și viteza rămân ale lui.
 *
 * Geometria e chiar a exportului 2D (ADR 0088): aceleași entități exacte, pe linia desenului (decalajul fasciculului e al
 * stratului în programul laserului). Ordinea (§4): gravarea, marcarea, apoi tăierea, iar în tăiere contururile dinăuntru
 * înaintea celor de afară (ce cade dintr-o piesă se taie întâi), după adâncimea lor de imbricare. Foaia și cotele nu ies.
 */
import { adancimiImbricare } from '../geom/imbricare.ts';
import type { Contur } from '../geom/conturBaza.ts';
import type { Document, Operatie } from '../model/document.ts';
import { faraContur } from '../model/document.ts';
import { conturElement } from '../model/forme.ts';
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

/** Stratul laserului al unei forme, după operația ei (null: nu iese). */
export function stratLaser(o: Operatie | undefined): StratLaser | null {
  if (!o) return null;
  switch (o.tip) {
    case 'profil': return o.latura === 'pe-linie' ? 'MARCARE' : 'TAIERE';
    case 'buzunar': case 'vcarve': case 'tesire': case 'textura': return 'GRAVARE';
    default: return null;
  }
}

/** Vectorii laserului ai foii `indexFoaie`: gravarea, marcarea, tăierea (dinăuntru în afară). */
export function vectoriLaser(doc: Document, indexFoaie: number): VectoriFoaie {
  const v = vectoriFoaie(doc, indexFoaie, false, stratLaser);
  // Adâncimea de imbricare a contururilor tăiate: cu cât mai adânc, cu atât mai devreme (un contur deschis, ca unul de afară).
  const piese = new Map(doc.piese.map((p) => [p.id, p]));
  const ids: string[] = [];
  const contururi: Contur[] = [];
  for (const e of elementeFoaie(doc, indexFoaie)) {
    if (faraContur(e.forma)) continue;
    if (stratLaser(piese.get(e.piesa)?.operatii.find((o) => o.noduri.includes(e.nod))) !== 'TAIERE') continue;
    ids.push(e.idLume);
    contururi.push(conturElement({ forma: e.forma, matrice: e.matrice }));
  }
  const adancimi = adancimiImbricare(contururi, (_p, vizita) => { for (let j = 0; j < contururi.length; j++) vizita(j); }) ?? [];
  const adancime = new Map(ids.map((id, k) => [id, Math.max(0, adancimi[k] ?? 0)]));
  const pe = (s: StratLaser): Entitate[] => v.entitati.filter((e) => e.strat === s);
  const taiere = pe('TAIERE').map((e, k) => ({ e, k, a: adancime.get(e.element) ?? 0 }))
    .sort((x, y) => y.a - x.a || x.k - y.k).map((x) => x.e);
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
