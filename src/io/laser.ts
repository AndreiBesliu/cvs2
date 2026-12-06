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
import { distantaLaContur, inRegiune, peArc } from '../geom/distanta.ts';
import type { Document, Operatie } from '../model/document.ts';
import { faraContur } from '../model/document.ts';
import { conturElement } from '../model/forme.ts';
import { degrosariFoaie, finisariFoaie } from '../model/finisare.ts';
import { esteGaura } from '../model/incrustatie.ts';
import { elementeFoaie } from '../model/lume.ts';
import { scrieDxf } from './dxfExport.ts';
import { scriePdf } from './pdfExport.ts';
import { profilLaser, stilDinProfil, type FormatProfil, type ProfilLaser } from './profilLaser.ts';
import { scrieZip } from './scrieZip.ts';
import { CULORI_SVG, scrieSvg } from './svgExport.ts';
import type { FeliiLaser } from './feliiZ.ts';
import { straturiScrise, vectoriFoaie, type Entitate, type StilLaser, type StratLaser, type StratScris, type VectoriFoaie } from './vectori.ts';

export type { StratLaser } from './vectori.ts';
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
 * Câtă muncă primește judecata imbricării (ca în rolurile piesei, ADR 0112, unde recenzia 2.7c a găsit 334 s pe 50 000 de
 * dreptunghiuri identice): o unitate pe fiecare pereche de contururi și segmentele conturului măsurat pentru un contur închis;
 * pentru o cale deschisă (`taieIn`), o unitate pe coardă, apoi, la o coardă care trece de cutia conturului, segmentele lui la
 * atingeri și pașii înjumătățirii pe cubice, plus două unități pe segment pentru fiecare bucată judecată. Ajunge pentru câteva
 * mii de contururi tăiate; peste el, ordinea după aria cutiei.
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
 * (un parametru în plus nu strică nimic: doar împarte coarda; unul lipsă, da). O cubică dreaptă, pe dreapta coardei, dă
 * capetele ei (vârfuri). Întoarce și munca: un segment al conturului, o unitate, plus pașii înjumătățirii pe cubice.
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
      // Capetele arcului sunt vârfuri, deci prinse mai sus când sunt pe dreaptă: unghiul nu cere toleranță.
      for (const u of [(-B - rad) / (2 * L2), (-B + rad) / (2 * L2)]) {
        if (peArc(Math.atan2(p.y + dy * u - k.centru.y, p.x + dx * u - k.centru.x), k.start, k.baleiaj)) adauga(u);
      }
    } else {
      const h = [lateral(a), lateral(s.c1), lateral(s.c2), lateral(b)] as const;
      const punct = (u: number): Punct => {
        const v = 1 - u, k0 = v * v * v, k1 = 3 * v * v * u, k2 = 3 * v * u * u, k3 = u * u * u;
        return { x: k0 * a.x + k1 * s.c1.x + k2 * s.c2.x + k3 * b.x, y: k0 * a.y + k1 * s.c1.y + k2 * s.c2.y + k3 * b.y };
      };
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
  // Grupa umplerii (ADR 0391 §5): operația elementului (aceeași care îi dă stratul), în instanța lui.
  const grupeUmplere: Record<string, string> = {};
  for (const e of elementeFoaie(doc, indexFoaie)) {
    const o = piese.get(e.piesa)?.operatii.find((x) => x.noduri.includes(e.nod));
    if (o) grupeUmplere[e.idLume] = `${e.instanta}/${o.id}`;
  }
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
  return { ...v, entitati: [...pe('GRAVARE'), ...pe('MARCARE'), ...taiere], grupeUmplere };
}

/**
 * Culorile feliilor pe Z (ADR 0390 §5), în ordine: după cele trei culori pure ale straturilor, restul paletei de 30 de culori a
 * lui LightBurn (de la a patra), ca fiecare felie să cadă pe un strat al lui. Valorile exacte ale paletei sunt de verificat pe
 * LightBurn-ul owner-ului (ADR 0391); un profil care folosește una dintre ele o sare.
 */
export const PALETA_FELII: readonly string[] = [
  '#00e000', '#d0d000', '#ff8000', '#00e0e0', '#ff00ff', '#b4b4b4', '#0000a0', '#a00000', '#00a000', '#a0a000', '#c08000',
  '#00a0ff', '#a000a0', '#808080', '#7d87b9', '#bb7784', '#4a6fe3', '#d33f6a', '#8cd78c', '#f0b98d', '#f6c4e1', '#fa9ed4',
  '#500a78', '#b45a00', '#004754', '#86fa88', '#ffdb66',
];
/** Cele mai multe felii care încap într-un singur fișier (ADR 0390 §5), la un profil fără nicio culoare a paletei: toată paleta. */
export const FELII_PE_FISIER = PALETA_FELII.length;

/** Culorile feliilor pentru un stil: paleta, fără culorile celor trei straturi (un Personalizat poate lua una dintre ele). */
function culoriFelii(stil: StilLaser): string[] {
  const ale = new Set(Object.values(stil.culori).map((c) => c.toLowerCase()));
  return PALETA_FELII.filter((c) => !ale.has(c.toLowerCase()));
}

/**
 * Câte felii încap într-un singur fișier al profilului (ADR 0390 §5, recenzia 47662658644): câte o culoare pe felie, deci
 * culorile paletei rămase după cele ale profilului (27 la profilurile gata; mai puține la un Personalizat care ia o culoare a
 * paletei). Peste ele, două felii ar avea aceeași culoare, deci în LightBurn și Glowforge ar cădea pe același strat: arhiva.
 */
export function feliiPeFisier(profil: ProfilLaser): number {
  return culoriFelii(stilDinProfil(profil)).length;
}
/** Numele stratului feliei k (1…): `FELIA-01`. */
export const numeFelie = (k: number): string => `FELIA-${String(k).padStart(2, '0')}`;

/**
 * Entitățile feliilor (ADR 0390 §5): câte o polilinie închisă pe contur, cu stratul GRAVARE și felia ei, elementul fiind
 * relieful sau modelul (o grupă de umplere pe element). Și stilul straturilor lor: numele și culoarea, din paletă, fără culorile
 * profilului.
 */
function cuFelii(v: VectoriFoaie, felii: FeliiLaser, stil: StilLaser): VectoriFoaie {
  const K = felii.reduce((m, e) => Math.max(m, ...e.felii.map((f) => f.k)), 0);
  if (K === 0) return v;
  const culori = culoriFelii(stil);
  const entitati: Entitate[] = [];
  for (let k = 1; k <= K; k++) {
    for (const e of felii) {
      for (const f of e.felii) {
        if (f.k !== k) continue;
        for (const c of f.contururi) {
          entitati.push({ fel: 'polilinie', strat: 'GRAVARE', element: e.element, inchis: true, varfuri: c.varfuri.map((x) => ({ x: x.p.x, y: x.p.y, bulge: 0 })), felie: k });
        }
      }
    }
  }
  // Feliile gravează: chiar după gravare, înaintea marcării și a tăierii, deci tăierea rămâne ultima (§4) și în scriitorii care
  // urmează ordinea entităților (DXF). Sortarea e stabilă: în fiecare strat, ordinea de până acum.
  const rang = (e: Entitate): number => (e.fel === 'polilinie' && e.felie !== undefined ? 1 : e.strat === 'GRAVARE' ? 0 : e.strat === 'MARCARE' ? 2 : 3);
  return {
    ...v, entitati: [...v.entitati, ...entitati].sort((a, b) => rang(a) - rang(b)),
    felii: Array.from({ length: K }, (_, i) => ({ nume: numeFelie(i + 1), culoare: culori[i % culori.length]! })),
  };
}

/** Câte reliefuri și modele 3D se feliază pe foaie (ADR 0390 §5): cele cu o finisare sau o degroșare, fiecare o dată. */
export function reliefuriLaser(doc: Document, indexFoaie: number): number {
  const ids = new Set<string>();
  for (const f of [...finisariFoaie(doc, indexFoaie), ...degrosariFoaie(doc, indexFoaie)]) for (const r of f.reliefuri) ids.add(r.idLume);
  return ids.size;
}

/** Formatul de dinainte de profiluri (17.D↑b): SVG înseamnă profilul LightBurn, DXF profilul RDWorks. */
export type FormatLaser = 'svg' | 'dxf';
export type FisierLaser = {
  readonly nume: string;
  readonly tip: string;
  /** Textul fișierului unic; la o arhivă (câte un fișier pe strat), gol. */
  readonly text: string;
  /** Arhiva stocată, cu câte un fișier pe strat (ADR 0391 §6); lipsă: un singur fișier. */
  readonly arhiva?: Uint8Array;
  /** Fișierele, cu numele și textul lor: fișierul unic sau cele din arhivă, în ordine. */
  readonly fisiere: readonly { readonly nume: string; readonly text: string }[];
  readonly entitati: number;
  readonly straturi: number;
};

const TIP: Readonly<Record<FormatProfil, string>> = { svg: 'image/svg+xml', dxf: 'application/dxf', pdf: 'application/pdf' };

/**
 * Fișierul laserului al foii, pentru programul dat de profil (ADR 0391): formatul, culorile și numele straturilor, grosimea,
 * gravarea umplută, un fișier sau câte unul pe strat (o arhivă stocată, `1-GRAVARE.svg`, …, doar straturile cu forme), cu
 * straturile schimbate de fereastră. Un format scris (`'svg'`, `'dxf'`) e profilul LightBurn, respectiv RDWorks.
 */
export function exportaLaser(
  doc: Document, indexFoaie: number, profil: FormatLaser | ProfilLaser, schimbari: SchimbariLaser = {}, felii: FeliiLaser = [],
): FisierLaser {
  const p = typeof profil === 'string' ? profilLaser(profil === 'svg' ? 'lightburn' : 'rdworks')! : profil;
  const stil = stilDinProfil(p);
  const v: VectoriFoaie = cuFelii({ ...vectoriLaser(doc, indexFoaie, schimbari), stilLaser: stil }, felii, stil);
  const scrie = (x: VectoriFoaie): string => (p.format === 'svg' ? scrieSvg(x) : p.format === 'dxf' ? scrieDxf(x) : scriePdf(x));
  const baza = `cncvs2-laser-foaia-${indexFoaie + 1}`;
  const scrise = straturiScrise(v);
  const entitati = v.entitati.length, straturi = scrise.length;
  // Un strat scris, ca fișier al lui: doar entitățile lui (ale unei felii, sau ale stratului fără felii).
  const doar = (x: StratScris): VectoriFoaie => ({ ...v, entitati: x.entitati });
  const numeStrat = (x: StratScris): string => (x.felie !== undefined ? numeFelie(x.felie) : p.nume[x.strat as StratLaser]);
  const K = v.felii?.length ?? 0;
  if (p.fisiere === 'unul' && K <= feliiPeFisier(p)) {
    const nume = `${baza}.${p.format}`, text = scrie(v);
    return { nume, tip: TIP[p.format], text, fisiere: [{ nume, text }], entitati, straturi };
  }
  // Câte un fișier pe strat (ADR 0391 §6), și pe felie, numerotate în ordinea tăierii (tăierea, ultimul); la fel cu mai multe
  // felii decât culorile rămase ale paletei (ADR 0390 §5).
  const fisiere = scrise.map((x, k) => ({ nume: `${k + 1}-${numeStrat(x)}.${p.format}`, text: scrie(doar(x)) }));
  const z = scrieZip(fisiere.map((f) => ({ nume: f.nume, octeti: new TextEncoder().encode(f.text) })));
  if (!z.ok) throw new Error(`arhiva laserului: ${z.motiv}`);
  return { nume: `${baza}.zip`, tip: 'application/zip', text: '', arhiva: z.octeti, fisiere, entitati, straturi };
}
