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
import { cerculArcului, numarSegmente, segment, type Contur, type Punct } from '../geom/conturBaza.ts';
import { cutieContur, type Cutie } from '../geom/cutie.ts';
import { distantaLaContur, inRegiune } from '../geom/distanta.ts';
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
 * Felurile formelor pentru laser (ADR 0390 §2, felia 17.D↑b), în ordinea tabelului din fereastră: profilul și buzunarul prin
 * foaie sau mai puțin adânci, V-carve-ul, teșirea, textura. Fereastra schimbă stratul unui fel întreg, doar pentru export.
 */
export type FelLaser = 'profil-prin' | 'profil' | 'buzunar-prin' | 'buzunar' | 'vcarve' | 'tesire' | 'textura';
export const FELURI_LASER: readonly FelLaser[] = ['profil-prin', 'profil', 'buzunar-prin', 'buzunar', 'vcarve', 'tesire', 'textura'];
/** Stratul fiecărui fel fără nicio schimbare (ADR 0390 §2, cu precizarea din 17.D↑a-2). */
export const STRAT_IMPLICIT: Readonly<Record<FelLaser, StratLaser>> = {
  'profil-prin': 'TAIERE', profil: 'MARCARE', 'buzunar-prin': 'TAIERE', buzunar: 'GRAVARE', vcarve: 'GRAVARE', tesire: 'GRAVARE',
  textura: 'GRAVARE',
};
/** Schimbările stratului, doar pentru export (nu intră în document): un fel → alt strat, sau null (nu iese). */
export type SchimbariLaser = Readonly<Partial<Record<FelLaser, StratLaser | null>>>;

/**
 * Felul laserului al unei forme, după operația ei și grosimea foii (null: nu iese). Prin foaie (cel puțin grosimea ei), profilul
 * și buzunarul (și gaura unei incrustații) sunt „prin”; mai puțin adânci, nu.
 */
export function felLaser(o: Operatie | undefined, grosime: number): FelLaser | null {
  if (!o) return null;
  const prin = o.adancime >= grosime - EPS_FOAIE;
  switch (o.tip) {
    case 'profil': return prin || esteGaura(o) ? 'profil-prin' : 'profil';
    case 'buzunar': return prin || esteGaura(o) ? 'buzunar-prin' : 'buzunar';
    case 'vcarve': case 'tesire': case 'textura': return o.tip;
    default: return null;
  }
}

/**
 * Stratul laserului al unei forme (null: nu iese): al felului ei, din `schimbari` dacă fereastra l-a schimbat, altfel cel
 * implicit. Prin foaie, profilul și buzunarul taie; mai puțin adânc, profilul marchează (o linie arsă), iar buzunarul gravează.
 */
export function stratLaser(o: Operatie | undefined, grosime: number, schimbari: SchimbariLaser = {}): StratLaser | null {
  const f = felLaser(o, grosime);
  if (f === null) return null;
  return Object.hasOwn(schimbari, f) ? schimbari[f] ?? null : STRAT_IMPLICIT[f];
}

/** Un rând al tabelului straturilor: felul, câte forme ale foii îl au și pe ce strat merg (null: nu ies). */
export type RandLaser = { readonly fel: FelLaser; readonly forme: number; readonly strat: StratLaser | null };

/** Rezumatul foii pe feluri, în ordinea `FELURI_LASER`, doar felurile prezente (formele fără contur nu se numără). */
export function rezumatLaser(doc: Document, indexFoaie: number, schimbari: SchimbariLaser = {}): RandLaser[] {
  const grosime = doc.foi[indexFoaie]?.stoc.grosime ?? 0;
  const piese = new Map(doc.piese.map((p) => [p.id, p]));
  const n = new Map<FelLaser, number>();
  for (const e of elementeFoaie(doc, indexFoaie)) {
    if (faraContur(e.forma)) continue;
    const f = felLaser(piese.get(e.piesa)?.operatii.find((o) => o.noduri.includes(e.nod)), grosime);
    if (f !== null) n.set(f, (n.get(f) ?? 0) + 1);
  }
  return FELURI_LASER.filter((f) => n.has(f)).map((fel) => ({
    fel, forme: n.get(fel)!, strat: Object.hasOwn(schimbari, fel) ? schimbari[fel] ?? null : STRAT_IMPLICIT[fel],
  }));
}

/**
 * Câtă muncă primește judecata imbricării: fiecare pereche de contururi, vârfurile fiecărui contur măsurat și, pentru o cale
 * deschisă, corzile ei înmulțite cu vârfurile conturului (ca în rolurile piesei, ADR 0112, unde recenzia 2.7c a găsit 334 s
 * pe 50 000 de dreptunghiuri identice). Ajunge pentru câteva mii de contururi tăiate; peste el, ordinea după aria cutiei.
 */
export const BUGET_LASER = 20_000_000;

/** Cât se pot depărta corzile unui arc sau ale unei cubice ale unei căi deschise de curba lor (mm), în judecata ordinii. */
export const ABATERE_COARDA = 1e-3;
/** Cel mult atâtea corzi pe un arc sau pe o cubică (un arc uriaș rămâne în buget). */
const CORZI_MAXIM = 4096;

/**
 * Punctele unei căi deschise: vârfurile, iar pe arce și pe cubice capetele corzilor, la cel mult `ABATERE_COARDA` de curbă
 * (arcul: săgeata r(1 − cos(φ/2)); cubica, pe n bucăți egale ale parametrului: cel mult max|B''| / (8n²), cu
 * max|B''| ≤ 6·max(|P0 − 2P1 + P2|, |P1 − 2P2 + P3|)).
 */
function corzi(c: Contur): Punct[] {
  const puncte: Punct[] = [];
  const n = numarSegmente(c);
  for (let i = 0; i < n; i++) {
    const { a, b, s } = segment(c, i);
    puncte.push(a);
    if (s.tip === 'A' && Math.abs(s.bulge) > 1e-12) {
      const k = cerculArcului(a, b, s.bulge);
      const pas = k.raza > ABATERE_COARDA ? 2 * Math.acos(1 - ABATERE_COARDA / k.raza) : Math.PI / 2;
      const m = Math.min(CORZI_MAXIM, Math.max(1, Math.ceil(Math.abs(k.baleiaj) / pas)));
      for (let j = 1; j < m; j++) {
        const u = k.start + (k.baleiaj * j) / m;
        puncte.push({ x: k.centru.x + k.raza * Math.cos(u), y: k.centru.y + k.raza * Math.sin(u) });
      }
    } else if (s.tip === 'C') {
      const d = (p: Punct, q: Punct, r: Punct): number => Math.hypot(p.x - 2 * q.x + r.x, p.y - 2 * q.y + r.y);
      const M = 6 * Math.max(d(a, s.c1, s.c2), d(s.c1, s.c2, b));
      const m = Math.min(CORZI_MAXIM, Math.max(1, Math.ceil(Math.sqrt(M / (8 * ABATERE_COARDA)))));
      for (let j = 1; j < m; j++) {
        const t = j / m, u = 1 - t;
        const w0 = u * u * u, w1 = 3 * u * u * t, w2 = 3 * u * t * t, w3 = t * t * t;
        puncte.push({ x: w0 * a.x + w1 * s.c1.x + w2 * s.c2.x + w3 * b.x, y: w0 * a.y + w1 * s.c1.y + w2 * s.c2.y + w3 * b.y });
      }
    }
  }
  const ultim = c.varfuri[c.varfuri.length - 1];
  if (ultim) puncte.push(ultim.p);
  return puncte;
}

/** Cât de aproape de margine (mm) un punct e pe margine: nu spune partea (vârful unei crestături, o latură atinsă). */
const PE_MARGINE = 1e-6;
/** Toleranța parametrilor: o atingere chiar în capătul coardei sau al unui arc. */
const EPS_T = 1e-12;

/** Valorile s din (0, 1) în care un polinom Bernstein de gradul 3 (coeficienții h0…h3) își schimbă sensul. */
function intoarceri(h0: number, h1: number, h2: number, h3: number): number[] {
  const d0 = h1 - h0, d1 = h2 - h1, d2 = h3 - h2;
  const A = d0 - 2 * d1 + d2, B = 2 * (d1 - d0), C = d0;
  const r: number[] = [];
  if (Math.abs(A) < 1e-15) {
    if (Math.abs(B) > 1e-15) r.push(-C / B);
  } else {
    const D = B * B - 4 * A * C;
    if (D >= 0) {
      const q = -(B + Math.sign(B || 1) * Math.sqrt(D)) / 2;
      r.push(q / A);
      if (q !== 0) r.push(C / q);
    }
  }
  return r.filter((x) => x > 0 && x < 1).sort((x, y) => x - y);
}

const bernstein = (h0: number, h1: number, h2: number, h3: number, s: number): number => {
  const u = 1 - s;
  return u * u * u * h0 + 3 * u * u * s * h1 + 3 * u * s * s * h2 + s * s * s * h3;
};

/**
 * Parametrii t din [0, 1] ai coardei p → q în care ea atinge marginea conturului `alt` (recenzia 47614420078): trecerile,
 * atingerile în vârfuri și capetele bucăților coliniare cu o latură, deci fiecare bucată dintre doi parametri vecini stă
 * toată de o parte a marginii sau toată pe ea. Laturile și arcele, exact (dreapta cu cercul, apoi unghiul pe arc); cubicele,
 * pe bucăți monotone față de dreapta coardei, prin înjumătățire. Un vârf la cel mult `PE_MARGINE` de dreaptă e o atingere
 * (un parametru în plus nu strică nimic: doar împarte coarda). Întoarce și munca: un segment al conturului, o unitate, plus
 * pașii înjumătățirii pe cubice.
 */
function atingeri(p: Punct, q: Punct, alt: Contur): { t: number[]; munca: number } {
  const dx = q.x - p.x, dy = q.y - p.y, L2 = dx * dx + dy * dy, L = Math.sqrt(L2);
  const t: number[] = [];
  let munca = 0;
  const adauga = (x: number): void => { if (x >= -EPS_T && x <= 1 + EPS_T) t.push(Math.min(1, Math.max(0, x))); };
  const proiectie = (x: Punct): number => ((x.x - p.x) * dx + (x.y - p.y) * dy) / L2;
  const lateral = (x: Punct): number => (dx * (x.y - p.y) - dy * (x.x - p.x)) / L;
  const peDreapta = (x: Punct): boolean => Math.abs(lateral(x)) <= PE_MARGINE;
  for (let i = 0; i < numarSegmente(alt); i++) {
    const { a, b, s } = segment(alt, i);
    munca++;
    if (peDreapta(a)) adauga(proiectie(a));
    if (peDreapta(b)) adauga(proiectie(b));
    if (s.tip === 'L' || (s.tip === 'A' && Math.abs(s.bulge) <= 1e-12)) {
      const ha = lateral(a), hb = lateral(b);
      if (Math.abs(ha) > PE_MARGINE && Math.abs(hb) > PE_MARGINE && (ha > 0) !== (hb > 0)) {
        const u = ha / (ha - hb);
        adauga(proiectie({ x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u }));
      }
    } else if (s.tip === 'A') {
      const k = cerculArcului(a, b, s.bulge);
      if (Math.abs(lateral(k.centru)) > k.raza + PE_MARGINE) continue;
      const fx = p.x - k.centru.x, fy = p.y - k.centru.y;
      const B = 2 * (dx * fx + dy * fy), D = B * B - 4 * L2 * (fx * fx + fy * fy - k.raza * k.raza);
      const rad = D > 0 ? Math.sqrt(D) : 0;
      for (const u of [(-B - rad) / (2 * L2), (-B + rad) / (2 * L2)]) {
        const x = { x: p.x + dx * u, y: p.y + dy * u };
        const unghi = Math.atan2(x.y - k.centru.y, x.x - k.centru.x);
        const doiPi = 2 * Math.PI;
        const rel = k.baleiaj >= 0 ? (((unghi - k.start) % doiPi) + doiPi) % doiPi : (((k.start - unghi) % doiPi) + doiPi) % doiPi;
        if (rel <= Math.abs(k.baleiaj) + 1e-9 || rel >= doiPi - 1e-9) adauga(u);
      }
    } else {
      const h = [lateral(a), lateral(s.c1), lateral(s.c2), lateral(b)] as const;
      const punct = (u: number): Punct => {
        const v = 1 - u, k0 = v * v * v, k1 = 3 * v * v * u, k2 = 3 * v * u * u, k3 = u * u * u;
        return { x: k0 * a.x + k1 * s.c1.x + k2 * s.c2.x + k3 * b.x, y: k0 * a.y + k1 * s.c1.y + k2 * s.c2.y + k3 * b.y };
      };
      if (h.every((x) => Math.abs(x) <= PE_MARGINE)) {
        // Cubica dreaptă, pe dreapta coardei: capetele ei și întoarcerile de-a lungul coardei.
        const px = [a, s.c1, s.c2, b].map(proiectie) as [number, number, number, number];
        for (const u of intoarceri(...px)) adauga(proiectie(punct(u)));
        continue;
      }
      const capete = [0, ...intoarceri(...h), 1];
      for (let k = 0; k + 1 < capete.length; k++) {
        let s0 = capete[k]!, s1 = capete[k + 1]!;
        const h0 = bernstein(...h, s0), h1 = bernstein(...h, s1);
        if (Math.abs(h0) <= PE_MARGINE) adauga(proiectie(punct(s0)));
        if (Math.abs(h1) <= PE_MARGINE) adauga(proiectie(punct(s1)));
        if (Math.abs(h0) <= PE_MARGINE || Math.abs(h1) <= PE_MARGINE || (h0 > 0) === (h1 > 0)) continue;
        const sus0 = h0 > 0;
        for (let it = 0; it < 64; it++) {
          munca++;
          const sm = (s0 + s1) / 2;
          if (sm === s0 || sm === s1) break;
          if ((bernstein(...h, sm) > 0) === sus0) s0 = sm; else s1 = sm;
        }
        adauga(proiectie(punct((s0 + s1) / 2)));
      }
    }
  }
  return { t, munca };
}

/**
 * O cale deschisă taie în conturul închis `alt` (felia 17.D↑a-3; regula de acum din recenzia 47614420078, aceeași în ambele
 * sensuri): fiecare coardă se împarte în parametrii în care atinge marginea (`atingeri`), iar calea taie dacă vreo bucată stă
 * strict înăuntru: mijlocul ei la peste `PE_MARGINE` de margine (o bucată pe margine, de-a lungul unei laturi, se sare) și
 * înăuntru după `inRegiune`. Între doi parametri vecini, bucata nu atinge marginea, deci mijlocul ei îi spune partea. O coardă
 * cu cutia în afara cutiei conturului se sare. Munca se scade din `buget.ramas` cât se face: o unitate pe coardă, `atingeri`,
 * apoi două treceri prin contur pe fiecare bucată judecată; peste buget, `null`. O cale dintr-un singur punct, după punctul ei.
 */
function taieIn(puncte: readonly Punct[], alt: Contur, cutie: Cutie, buget: { ramas: number }): boolean | null {
  const n = numarSegmente(alt);
  const inauntru = (m: Punct): boolean => distantaLaContur(m, alt) > PE_MARGINE && inRegiune(m, [alt]);
  if (puncte.length === 1) {
    buget.ramas -= 2 * n;
    return buget.ramas < 0 ? null : inauntru(puncte[0]!);
  }
  for (let k = 1; k < puncte.length; k++) {
    const a = puncte[k - 1]!, b = puncte[k]!;
    if (--buget.ramas < 0) return null;
    if (Math.max(a.x, b.x) < cutie.minX || Math.min(a.x, b.x) > cutie.maxX
      || Math.max(a.y, b.y) < cutie.minY || Math.min(a.y, b.y) > cutie.maxY) continue;
    const at = atingeri(a, b, alt);
    buget.ramas -= at.munca;
    if (buget.ramas < 0) return null;
    const t = [0, 1, ...at.t].sort((x, y) => x - y);
    for (let i = 1; i < t.length; i++) {
      if (t[i]! - t[i - 1]! <= EPS_T) continue;
      buget.ramas -= 2 * n;
      if (buget.ramas < 0) return null;
      const u = (t[i - 1]! + t[i]!) / 2;
      if (inauntru({ x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u })) return true;
    }
  }
  return false;
}

const seSuprapun = (a: Cutie, b: Cutie): boolean => a.minX <= b.maxX && b.minX <= a.maxX && a.minY <= b.maxY && b.minY <= a.maxY;

/**
 * Ordinea tăierii (§4): indicii contururilor, cele dinăuntru înaintea celor care le cuprind. Adâncimea unui contur închis e
 * câte contururi închise (altele) îi conțin primul vârf (candidații: cele cu cutia peste el; includerea exactă decide); a
 * unei căi deschise, câte contururi închise taie (`taieIn`, candidații: cele cu cutia peste a ei). Peste `buget`, ordinea
 * după aria cutiei, crescătoare: un contur cuprins de altul are cutia înăuntrul cutiei lui, deci nu mai mare. La egalitate,
 * ordinea dată.
 */
export function ordineTaiere(contururi: readonly Contur[], buget = BUGET_LASER): number[] {
  const cutii: Cutie[] = contururi.map(cutieContur);
  const indici = contururi.map((_c, k) => k);
  const arie = (k: number): number => (cutii[k]!.maxX - cutii[k]!.minX) * (cutii[k]!.maxY - cutii[k]!.minY);
  const rest = { ramas: buget };
  const rezerva = (): number[] => indici.sort((x, y) => arie(x) - arie(y) || x - y);
  const adancimi: number[] = [];
  for (const [i, c] of contururi.entries()) {
    const p = c.varfuri[0]?.p;
    const puncte = c.inchis || !p ? [] : corzi(c);
    let a = 0;
    for (const [j, alt] of p ? contururi.entries() : []) {
      const b = cutii[j]!;
      const deschisa = !c.inchis;
      const candidat = j !== i && alt.inchis
        && (deschisa ? seSuprapun(cutii[i]!, b) : p!.x >= b.minX && p!.x <= b.maxX && p!.y >= b.minY && p!.y <= b.maxY);
      rest.ramas -= 1 + (candidat && !deschisa ? numarSegmente(alt) : 0);
      if (rest.ramas < 0) return rezerva();
      if (!candidat) continue;
      const taie = deschisa ? taieIn(puncte, alt, b, rest) : inRegiune(p!, [alt]);
      if (taie === null) return rezerva();
      if (taie) a++;
    }
    adancimi.push(a);
  }
  return indici.sort((x, y) => adancimi[y]! - adancimi[x]! || x - y);
}

/**
 * Vectorii laserului ai foii `indexFoaie`: gravarea, marcarea, tăierea (dinăuntru în afară, `ordineTaiere`), cu straturile
 * schimbate de fereastră (`schimbari`, doar pentru export).
 */
export function vectoriLaser(doc: Document, indexFoaie: number, schimbari: SchimbariLaser = {}, buget = BUGET_LASER): VectoriFoaie {
  const grosime = doc.foi[indexFoaie]?.stoc.grosime ?? 0;
  const strat = (o: Operatie | undefined): StratLaser | null => stratLaser(o, grosime, schimbari);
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

/** Fișierul laserului al foii: SVG (LightBurn) sau DXF (RDWorks, și LightBurn), cu straturile schimbate de fereastră. */
export function exportaLaser(doc: Document, indexFoaie: number, format: FormatLaser, schimbari: SchimbariLaser = {}): FisierLaser {
  const v = vectoriLaser(doc, indexFoaie, schimbari);
  return {
    nume: `cncvs2-laser-foaia-${indexFoaie + 1}.${format}`,
    tip: format === 'svg' ? 'image/svg+xml' : 'application/dxf',
    text: format === 'svg' ? scrieSvg(v) : scrieDxf(v),
    entitati: v.entitati.length,
    straturi: new Set(v.entitati.map((e) => e.strat)).size,
  };
}
