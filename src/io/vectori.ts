/**
 * Vectorii unei foi, pentru exportul 2D (ADR 0088): formele așezate, în mm, în coordonatele foii (originea în colțul
 * stânga-jos), ca entitățile pe care le scriu DXF-ul și SVG-ul, fără nicio aproximare:
 * - cercul (forma `cerc`, sub o asemănare: ușa refuză arcele sub o matrice neuniformă) e un cerc, cu centrul și raza;
 * - liniile și arcele vecine ale unui contur sunt o polilinie cu `bulge` (ca LWPOLYLINE), închisă dacă tot conturul e așa;
 * - cubicele vecine sunt o curbă Bézier în lanț (3k + 1 puncte), adică o SPLINE de grad 3 cu nodurile triple, exactă.
 * Stratul e rolul formei: felul primei operații a piesei care o taie (în ordinea documentului), sau „fără operație”; cotele,
 * la cerere, au stratul lor (COTE, `coteExport.ts`).
 * Conturul foii intră doar la cerere, pe stratul lui. Cutia e foaia, lărgită exact cât iese o formă din ea (cu extremele
 * arcelor și ale cubicelor): pagina PDF / EPS și întinderea DXF-ului.
 */
import { numarSegmente, segment, type Contur, type Punct } from '../geom/conturBaza.ts';
import type { Cutie } from '../geom/cutie.ts';
import type { FormatCifre, StilCota } from '../model/desenCota.ts';
import type { Document, Operatie } from '../model/document.ts';
import { conturElement, cutieElement } from '../model/forme.ts';
import { elementeFoaie } from '../model/lume.ts';
import { faraContur } from '../model/document.ts';

/**
 * Straturile, în ordinea în care se scriu; numele sunt ASCII, ca orice program să le citească la fel. Ultimele trei sunt ale
 * laserului (ADR 0390 §2, `laser.ts`): gravarea, marcarea, tăierea, în ordinea în care le face un laser; exportul 2D nu le
 * folosește, deci fișierele lui nu le au.
 */
export const STRATURI = [
  'EXTERIOR', 'INTERIOR', 'PE_LINIE', 'PE_O_PARTE', 'BUZUNAR', 'GAURIRE', 'FARA_OPERATIE', 'FOAIE', 'COTE', 'GRAVARE', 'MARCARE', 'TAIERE',
] as const;
export type Strat = (typeof STRATURI)[number];
/** Straturile laserului (ADR 0390 §2): gravarea, marcarea, tăierea. */
export type StratLaser = 'GRAVARE' | 'MARCARE' | 'TAIERE';
/**
 * Stilul straturilor laserului, dat de profilul programului (ADR 0391 §4): culoarea și numele fiecăruia în fișier, grosimea
 * liniilor (mm) și gravarea ca o singură suprafață umplută par-impar (SVG, PDF; §5). Scriitorii îl citesc doar pe straturile
 * laserului; fără el, fișierele exportului 2D rămân cele de dinainte.
 */
export type StilLaser = {
  readonly culori: Readonly<Record<StratLaser, string>>;
  readonly nume: Readonly<Record<StratLaser, string>>;
  readonly grosime: number;
  readonly gravareUmpluta: boolean;
};

export type VarfPolilinie = { readonly x: number; readonly y: number; readonly bulge: number };
/**
 * O entitate a exportului. `plin` (un poligon umplut, capătul plin al unei cote), `latime` (lățimea constantă a unei
 * polilinii: punctul unei cote, un disc) și `text` (cifra unei cote scrisă ca text, felia 10.4↑c-2: mijlocul bazei, unghiul în
 * grade, majuscula în mm) le au doar cotele (ADR 0330 §7); formele foii sunt doar contururi.
 */
export type Entitate =
  | { readonly fel: 'cerc'; readonly strat: Strat; readonly element: string; readonly centru: Punct; readonly raza: number }
  | { readonly fel: 'polilinie'; readonly strat: Strat; readonly element: string; readonly inchis: boolean; readonly varfuri: readonly VarfPolilinie[]; readonly latime?: number; readonly felie?: number }
  | { readonly fel: 'spline'; readonly strat: Strat; readonly element: string; readonly puncte: readonly Punct[] }
  | { readonly fel: 'plin'; readonly strat: Strat; readonly element: string; readonly puncte: readonly Punct[] }
  | { readonly fel: 'text'; readonly strat: Strat; readonly element: string; readonly text: string; readonly p: Punct; readonly unghi: number; readonly inaltime: number };

/** Codurile DXF ale punctelor de definiție ale unei cote DIMENSION. */
export type CodPunctCota = 10 | 13 | 14 | 15 | 16;
/**
 * O cotă ca DIMENSION în DXF (ADR 0330 §7, felia 10.4↑c-2): entitățile ei (pe stratul COTE, cu `element` = id-ul cotei)
 * intră în blocul ei anonim, iar entitatea DIMENSION o descrie: felul (0 rotită, 1 aliniată, 2 unghiul din două linii,
 * 3 diametrul, 4 raza, 5 unghiul din trei puncte), steagurile (32: blocul e doar al ei; 128: cifra pusă de om), punctele de
 * definiție după codul lor, unghiul liniei rotite (50, grade), lungimea liderului (40), măsura (42; unghiul în radiani),
 * textul scris și mijlocul lui (11).
 */
export type DefinitieCota = {
  readonly element: string;
  readonly tip: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  readonly steaguri: number;
  readonly puncte: Readonly<Partial<Record<CodPunctCota, Punct>>>;
  readonly unghi?: number;
  readonly lider?: number;
  readonly masura: number;
  readonly text: string;
  readonly mijloc: Punct;
};

/** Stratul cotelor (ADR 0330 §6, §7): numele (ASCII), culoarea (#rrggbb) și grosimea liniilor în PDF și SVG, în mm. */
export type StratCote = { readonly nume: string; readonly culoare: string; readonly grosime: number };

export type VectoriFoaie = {
  readonly latime: number;
  readonly inaltime: number;
  readonly entitati: readonly Entitate[];
  /** Foaia, cu formele care ies din ea (exact). */
  readonly cutie: Cutie;
  /** Stratul cotelor, cu entitățile lui pe stratul COTE; lipsă: fără cote. */
  readonly stratCote?: StratCote;
  /**
   * Cotele DXF-ului ca DIMENSION (felia 10.4↑c-2), cu desenul și scrierea cifrelor din setări (stilul CNCVS2); lipsă: în DXF,
   * cotele ca linii și cifre. Celelalte formate nu-l citesc.
   */
  readonly dimensiuni?: { readonly definitii: readonly DefinitieCota[]; readonly stil: StilCota; readonly format: FormatCifre };
  /** Stilul straturilor laserului (ADR 0391 §4); lipsă: culorile, numele și grosimea de dinainte. */
  readonly stilLaser?: StilLaser;
  /**
   * Grupa umplerii fiecărui element (ADR 0391 §5): operația lui în instanța lui. Gravarea umplută face câte o cale par-impar pe
   * grupă (o operație cu insulele ei), ca două operații suprapuse să nu se anuleze; lipsă: câte o grupă pe element.
   */
  readonly grupeUmplere?: Readonly<Record<string, string>>;
  /**
   * Straturile feliilor pe Z ale laserului (ADR 0390 §5, felia 17.D↑d-2), după cele trei: numele și culoarea fiecăruia; felia k
   * e `felii[k − 1]`, iar entitățile ei au `felie: k` (și stratul GRAVARE, gravate ca el). Lipsă: fără felii.
   */
  readonly felii?: readonly { readonly nume: string; readonly culoare: string }[];
};

/** Un strat scris: stratul (al feliilor e GRAVARE), felia lui (dacă e una) și entitățile, în ordinea din vectori. */
export type StratScris = { readonly strat: Strat; readonly felie?: number; readonly entitati: readonly Entitate[] };

/**
 * Straturile care se scriu, în ordine: cele din `STRATURI` care au entități (fără ale feliilor), iar feliile (ADR 0390 §5), câte
 * una, doar cele cu entități, chiar după stratul gravării (și ele gravează), deci înaintea marcării și a tăierii: tăierea rămâne
 * ultima (§4), și într-un program care urmează ordinea fișierului sau a fișierelor numerotate. Fără felii, exact straturile de
 * dinainte.
 */
export function straturiScrise(v: VectoriFoaie): StratScris[] {
  const felie = (e: Entitate): number | undefined => (e.fel === 'polilinie' ? e.felie : undefined);
  const felii: StratScris[] = [];
  (v.felii ?? []).forEach((_, i) => {
    const din = v.entitati.filter((e) => felie(e) === i + 1);
    if (din.length > 0) felii.push({ strat: 'GRAVARE', felie: i + 1, entitati: din });
  });
  const rez: StratScris[] = [];
  for (const s of STRATURI) {
    const din = v.entitati.filter((e) => e.strat === s && felie(e) === undefined);
    if (din.length > 0) rez.push({ strat: s, entitati: din });
    if (s === 'GRAVARE') rez.push(...felii);
  }
  return rez;
}

/** Entitățile pe grupele umplerii (ADR 0391 §5), în ordinea primei apariții; fără grupe, câte una pe element. */
export function peGrupeUmplere(v: VectoriFoaie, din: readonly Entitate[]): Entitate[][] {
  const grupe = new Map<string, Entitate[]>();
  for (const e of din) {
    const k = v.grupeUmplere?.[e.element] ?? e.element;
    const g = grupe.get(k);
    if (g) g.push(e);
    else grupe.set(k, [e]);
  }
  return [...grupe.values()];
}

/** Rolul unei forme, după prima operație care o taie. */
export function stratOperatiei(o: Operatie | undefined): Strat {
  if (!o) return 'FARA_OPERATIE';
  if (o.tip === 'buzunar') return 'BUZUNAR';
  if (o.tip === 'gaurire') return 'GAURIRE';
  return o.latura === 'exterior' ? 'EXTERIOR' : o.latura === 'interior' ? 'INTERIOR' : o.latura === 'pe-linie' ? 'PE_LINIE' : 'PE_O_PARTE';
}

/**
 * Conturul, în bucăți: liniile și arcele vecine într-o polilinie, cubicele vecine într-o curbă. Un contur închis numai din
 * linii și arce rămâne o polilinie închisă; unul amestecat pornește de la o schimbare de fel, ca nicio bucată să nu
 * treacă peste vârful 0.
 */
export function bucatiContur(c: Contur, strat: Strat, element: string): Entitate[] {
  const m = numarSegmente(c);
  if (m === 0) return [];
  const cubica = (i: number): boolean => segment(c, i % m).s.tip === 'C';
  const toateLaFel = Array.from({ length: m }, (_, i) => cubica(i)).every((x) => x === cubica(0));
  if (c.inchis && toateLaFel && !cubica(0)) {
    return [{ fel: 'polilinie', strat, element, inchis: true, varfuri: c.varfuri.map((v) => ({ x: v.p.x, y: v.p.y, bulge: v.s.tip === 'A' ? v.s.bulge : 0 })) }];
  }
  let start = 0;
  if (c.inchis && !toateLaFel) {
    for (let i = 1; i <= m; i++) if (cubica(i) !== cubica(i - 1)) { start = i % m; break; }
  }
  const rez: Entitate[] = [];
  let i = 0;
  while (i < m) {
    const fel = cubica(start + i);
    let j = i;
    while (j + 1 < m && cubica(start + j + 1) === fel) j++;
    const seg = (k: number) => segment(c, (start + k) % m);
    if (fel) {
      const puncte: Punct[] = [seg(i).a];
      for (let k = i; k <= j; k++) {
        const { b, s } = seg(k);
        if (s.tip !== 'C') throw new Error('bucată de cubice cu altă primitivă');
        puncte.push(s.c1, s.c2, b);
      }
      rez.push({ fel: 'spline', strat, element, puncte });
    } else {
      const varfuri: VarfPolilinie[] = [];
      for (let k = i; k <= j; k++) {
        const { a, s } = seg(k);
        varfuri.push({ x: a.x, y: a.y, bulge: s.tip === 'A' ? s.bulge : 0 });
      }
      const ultim = seg(j).b;
      varfuri.push({ x: ultim.x, y: ultim.y, bulge: 0 });
      rez.push({ fel: 'polilinie', strat, element, inchis: false, varfuri });
    }
    i = j + 1;
  }
  return rez;
}

/**
 * Vectorii foii `indexFoaie`, cu conturul ei dacă `cuFoaia`. `stratDin`: stratul formei după operația ei (implicit rolul,
 * `stratOperatiei`); null o lasă afară, și din cutie (laserul, ADR 0390 §2).
 */
export function vectoriFoaie(
  doc: Document, indexFoaie: number, cuFoaia: boolean, stratDin: (o: Operatie | undefined) => Strat | null = stratOperatiei,
): VectoriFoaie {
  const foaie = doc.foi[indexFoaie];
  if (!foaie) throw new Error(`foaia ${indexFoaie} nu există`);
  const { latime, inaltime } = foaie.stoc;
  const piese = new Map(doc.piese.map((p) => [p.id, p]));
  const entitati: Entitate[] = [];
  let minX = 0, minY = 0, maxX = latime, maxY = inaltime;
  for (const e of elementeFoaie(doc, indexFoaie)) {
    const strat = stratDin(piese.get(e.piesa)?.operatii.find((o) => o.noduri.includes(e.nod)));
    if (strat === null) continue;
    if (e.forma.tip === 'cerc') {
      const m = e.matrice;
      const raza = e.forma.raza * Math.hypot(m.a, m.b);
      entitati.push({ fel: 'cerc', strat, element: e.idLume, centru: { x: m.e, y: m.f }, raza });
      minX = Math.min(minX, m.e - raza); minY = Math.min(minY, m.f - raza); maxX = Math.max(maxX, m.e + raza); maxY = Math.max(maxY, m.f + raza);
    } else if (!faraContur(e.forma)) {
      // Relieful (ADR 0310) și modelul 3D (ADR 0350) nu sunt vectori: exportul 2D îl sare (relieful pleacă prin imaginea gri pe 16 biți, felia 18.1↑g).
      for (const x of bucatiContur(conturElement({ forma: e.forma, matrice: e.matrice }), strat, e.idLume)) entitati.push(x);
      const c = cutieElement(e);
      minX = Math.min(minX, c.minX); minY = Math.min(minY, c.minY); maxX = Math.max(maxX, c.maxX); maxY = Math.max(maxY, c.maxY);
    }
  }
  if (cuFoaia) {
    entitati.push({
      fel: 'polilinie', strat: 'FOAIE', element: foaie.id, inchis: true,
      varfuri: [{ x: 0, y: 0, bulge: 0 }, { x: latime, y: 0, bulge: 0 }, { x: latime, y: inaltime, bulge: 0 }, { x: 0, y: inaltime, bulge: 0 }],
    });
  }
  return { latime, inaltime, entitati, cutie: { minX, minY, maxX, maxY } };
}
