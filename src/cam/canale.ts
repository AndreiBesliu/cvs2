import { segmenteCuCutii, type SegmentContur } from '../geom/apropiere.ts';
import { apropiat } from '../geom/apropiat.ts';
import { segment, type Contur, type Punct } from '../geom/contur.ts';
import type { Cutie } from '../geom/cutie.ts';
import { distantaLaSegment } from '../geom/distanta.ts';
import { indexCutii, offsetRegiune, type IndexCutii } from '../geom/offset.ts';
import { punctPe } from '../geom/segPunct.ts';
import type { Miscare } from '../ir/ir.ts';
import { EPS_LEGATURA } from './buzunar.ts';
import { offsetRegiuneTinut } from './offsetTinut.ts';
import { capatBucata, lungimeBucla } from './parcurgere.ts';

/**
 * Canalele cât freza ale unui buzunar (ADR 0153 §5: varianta (a) din „Ce rămâne”, aleasă de owner pe 26.12, felia 3.Bt-10;
 * regula generală, felia 3.Bt-11). Un canal lat cât freza (6,000 mm cu Ø6) sau mai îngust cu mai puțin de 2ε lipsește din regiunea
 * centrului frezei de la R (rădăcinile): niciun inel nu trece prin el, iar dacă nicio legătură nu-l străbate, rămâne netăiat,
 * fără niciun semn. Regiunea de la R − ε (ε, toleranța oricărei legături) îl cuprinde: un culoar a cărui margine e departe de
 * rădăcini, oricâte ar fi și oricare ar fi la capetele lui (două camere, o insulă lângă perete, două insule, o fantă oarbă). În
 * rest, marginea de la R − ε stă la ε de rădăcini.
 *
 * Deci: eșantioanele marginii de la R − ε depărtate cu mai mult de `DEPARTE` de toate rădăcinile se adună pe bucăți ale marginii;
 * o bucată mai lungă de `BUCATA_MINIMA` e un canal (un colț mai ascuțit de ~11° lasă și el vârful marginii departe, dar pe o
 * bucată scurtă: abia sub 2,9°, una de peste 0,3 mm). Locul lui: punctul bucății cel mai depărtat de rădăcini (mijlocul
 * canalului, capătul fantei oarbe), găsit pe eșantioane (doar câteva distanțe socotite: marginile de jos și de sus 1-Lipschitz),
 * apoi prin secțiunea de aur între vecinii lui. Se caută la raza fiecărei freze a operației (și a celor de rest), fiecare loc se
 * judecă singur: se spune doar dacă frezele nu scot lemnul din jurul lui (`canaleNetaiate`), iar locurile netăiate ale
 * aceleiași freze ale căror bucăți se apropie sub pragul malurilor (cele două maluri ale culoarului, la 2ε, oriunde pe lungimea
 * lor) sunt un singur avertisment, pe axa culoarului (felia 3.Bt-14; pe 3.Bt-13, locurile însele, la 2·`DEPARTE`; pe 3.Bt-12, la
 * raza frezei, pe lanț).
 * Programul nu se schimbă: doar se spune.
 */

/** Pasul eșantioanelor pe marginea de la R − ε (mm). */
const PAS = 0.1;
/** Cât de departe de toate rădăcinile trebuie să fie un punct al culoarului (mm): în rest, marginea e la ε de ele. */
const DEPARTE = 0.05;
/** Cât de lungă trebuie să fie o bucată de margine depărtată de rădăcini ca să fie un canal, nu vârful unui colț ascuțit (mm). */
const BUCATA_MINIMA = 0.3;
/** Cu cât poate trece de raza frezei distanța de la un punct la drumul ei, ca punctul să fie scos (mm). */
const TOL_ACOPERIRE = 1e-6;
/** Pașii secțiunii de aur pe locul cel mai depărtat (între doi vecini la ±PAS: sub 1e-7 mm). */
const PASI_AUR = 32;
/** Câte locuri se spun pe tăietură; restul, numărate într-un singur avertisment. */
const CANALE_SPUSE = 5;

/**
 * Câte distanțe de la un punct la un segment al rădăcinilor s-au socotit, pe tot procesul (pentru proba costului: un index al
 * tuturor segmentelor, nu toate segmentele tuturor rădăcinilor pentru fiecare eșantion).
 */
export const numaratoareCanale = { distante: 0 };

type Margine = { readonly segmente: readonly SegmentContur[]; readonly index: IndexCutii };

function margine(bucle: readonly Contur[]): Margine {
  const toate = bucle.flatMap((b) => segmenteCuCutii(b));
  return { segmente: toate.map((x) => x.s), index: indexCutii(toate.map((x) => x.cutie)) };
}

/** Distanța de la q la margine și segmentul ei, dacă e cel mult `pana` (altfel Infinity și -1). */
function celMaiAproape(q: Punct, m: Margine, pana: number): { readonly d: number; readonly i: number } {
  let d = Infinity, j = -1;
  m.index.vizita({ minX: q.x - pana, minY: q.y - pana, maxX: q.x + pana, maxY: q.y + pana }, (i) => {
    const s = m.segmente[i]!;
    numaratoareCanale.distante++;
    const di = distantaLaSegment(q, s.a, s.b, s.s);
    if (di < d) { d = di; j = i; }
  });
  return d <= pana ? { d, i: j } : { d: Infinity, i: -1 };
}

/**
 * Distanța de la q la margine (nevidă) și segmentul ei, căutate în cutii tot mai mari, de la `cat`: un segment mai aproape decât
 * latura cutiei intră în ea, deci prima cutie în care e unul dă distanța. Cu `cat` dintr-o distanță știută la un punct vecin, plus
 * distanța până la el (1-Lipschitz), prima cutie o găsește.
 */
function aproapeDe(q: Punct, m: Margine, cat: number): { readonly d: number; readonly i: number } {
  for (let r = Math.max(cat, PAS); ; r *= 2) {
    const c = celMaiAproape(q, m, r);
    if (c.i >= 0) return c;
  }
}

/** O margine de rotunjire pe marginile de jos și de sus (1-Lipschitz) ale distanței dintre eșantioane (mm). */
const MARJA_LIPSCHITZ = 1e-9;

/**
 * Locul cel mai depărtat de rădăcini al unei bucăți (indicii eșantioanelor, în ordinea ei) și distanța lui: primul eșantion cu
 * distanța cea mai mare, ca pe 3.Bt-11 (care le socotea pe toate). Distanța unui eșantion nesocotit (NaN) e mărginită de cea a
 * vecinilor socotiți plus drumul pe buclă până la ei (1-Lipschitz: coarda nu trece de arc); vecinii bucății, apropiați, au cel mult
 * `DEPARTE`. Se socotește doar unde marginea de sus ajunge la cea mai mare distanță știută (ramificare și mărginire).
 */
function celMaiDeparte(b: readonly number[], dist: Float64Array, h: number, exacta: (k: number, cat: number) => number): { readonly k: number; readonly d: number } {
  const L = b.length;
  const v = Array.from(b, (k) => dist[k]!);
  let best = -Infinity, poz = -1;
  for (let i = 0; i < L; i++) if (!Number.isNaN(v[i]!) && v[i]! > best) { best = v[i]!; poz = i; }
  // Pozițiile știute, cu capetele bucății (−1 și L, vecinii apropiați: cel mult DEPARTE).
  const stiute = [-1];
  for (let i = 0; i < L; i++) if (!Number.isNaN(v[i]!)) stiute.push(i);
  stiute.push(L);
  const val = (i: number): number => (i < 0 || i >= L ? DEPARTE : v[i]!);
  const sus = (a: number, c: number): number => (val(a) + val(c) + (c - a) * h) / 2 + MARJA_LIPSCHITZ;
  const intervale: Array<readonly [number, number]> = [];
  for (let j = 1; j < stiute.length; j++) if (stiute[j]! - stiute[j - 1]! >= 2) intervale.push([stiute[j - 1]!, stiute[j]!]);
  while (intervale.length > 0) {
    let m = 0;
    for (let j = 1; j < intervale.length; j++) if (sus(...intervale[j]!) > sus(...intervale[m]!)) m = j;
    const [a, c] = intervale[m]!;
    if (sus(a, c) < best) break;
    intervale.splice(m, 1);
    // Unde se întâlnesc marginile de sus ale celor doi vecini.
    const i = Math.min(c - 1, Math.max(a + 1, Math.round((val(c) - val(a)) / (2 * h) + (a + c) / 2)));
    const cat = Math.min(val(a) + (i - a) * h, val(c) + (c - i) * h) + MARJA_LIPSCHITZ;
    const d = exacta(b[i]!, cat);
    v[i] = d;
    if (d > best || (d === best && i < poz)) { best = d; poz = i; }
    if (i - a >= 2) intervale.push([a, i]);
    if (c - i >= 2) intervale.push([i, c]);
  }
  return { k: b[poz]!, d: best };
}

/** Un loc al unui canal: punctul cel mai depărtat de rădăcini și bucata marginii de la R − ε pe care stă (eșantioanele ei). */
export type LocCanal = { readonly q: Punct; readonly piesa: readonly Punct[] };

/**
 * Locurile canalelor cât freza de rază `raza` (sau mai înguste cu mai puțin de 2ε) din buzunarul conturului cu insulele lui: câte
 * unul pe fiecare bucată a marginii de la R − ε departe de rădăcini (pe un canal între două camere, câte unul pe fiecare mal, la
 * 2ε unul de altul, fiecare cu bucata lui). Nu se unesc aici: fiecare se judecă singur (`canaleNetaiate`; recenzia lui 3.Bt-11:
 * unite pe lanț la 1 mm, se judeca doar media lor, deci două canale scurte apropiate tăceau). Regiunea de la R e a inelelor
 * (`offsetRegiuneTinut`), deci nu se socotește a doua oară.
 */
export function canaleCatFreza(contur: Contur, insule: readonly Contur[], raza: number): LocCanal[] {
  const oR = offsetRegiuneTinut(contur, insule, -raza);
  if (!oR.ok || oR.regiuni.length === 0) return [];
  const oE = offsetRegiune(contur, insule, -(raza - EPS_LEGATURA));
  if (!oE.ok) return [];
  const radacini = margine(oR.regiuni.flatMap((r) => [r.exterior, ...r.gauri]));
  const locuri: LocCanal[] = [];
  for (const m of oE.regiuni.flatMap((r) => [r.exterior, ...r.gauri])) {
    const P = lungimeBucla(m), capat = capatBucata(m);
    const n = Math.max(16, Math.ceil(P / PAS)), h = P / n;
    const la = (u: number): Punct => capat(((u % P) + P) % P);
    // Distanța fiecărui eșantion la rădăcini: −1, aproape (după segmentul celui dinainte, de cele mai multe ori același); NaN,
    // departe fără s-o socotim: ultimul eșantion socotit era departe cu d, iar acesta stă la cel mult (k − kPrec)·h pe buclă de el,
    // deci la cel puțin d − (k − kPrec)·h de rădăcini (pe o fantă lungă, ~log din eșantioane socotite, nu toate).
    const dist = new Float64Array(n);
    let ultim = -1, dPrec = DEPARTE, kPrec = -1;
    for (let k = 0; k < n; k++) {
      if (kPrec >= 0 && dPrec > DEPARTE && dPrec - (k - kPrec) * h - MARJA_LIPSCHITZ > DEPARTE) { dist[k] = Number.NaN; continue; }
      const q = la((P * k) / n);
      const cat = dPrec + (kPrec >= 0 ? (k - kPrec) * h : h);
      kPrec = k;
      if (ultim >= 0) {
        const s = radacini.segmente[ultim]!;
        numaratoareCanale.distante++;
        if (distantaLaSegment(q, s.a, s.b, s.s) <= DEPARTE) { dist[k] = -1; dPrec = DEPARTE; continue; }
      }
      const c = aproapeDe(q, radacini, cat);
      dist[k] = c.d; ultim = c.i; dPrec = c.d;
    }
    const departe = Array.from(dist, (d) => Number.isNaN(d) || d > DEPARTE);
    // Bucățile: șirurile de eșantioane depărtate, pe bucla închisă (pornind de după un eșantion apropiat, dacă e vreunul).
    const k0 = departe.indexOf(false);
    const bucati: number[][] = [];
    if (k0 < 0) {
      // Toată bucla e departe: nicio margine apropiată de care să ne sprijinim, deci distanțele tuturor.
      for (let k = 0; k < n; k++) if (Number.isNaN(dist[k]!)) dist[k] = aproapeDe(la((P * k) / n), radacini, PAS).d;
      bucati.push(Array.from({ length: n }, (_, k) => k));
    } else {
      let bucata: number[] = [];
      for (let i = 1; i <= n; i++) {
        const k = (k0 + i) % n;
        if (departe[k]) bucata.push(k);
        else if (bucata.length > 0) { bucati.push(bucata); bucata = []; }
      }
    }
    for (const b of bucati) {
      if (b.length * h < BUCATA_MINIMA) continue;
      // Eșantionul cel mai depărtat.
      const { k: cel, d: dMax } = celMaiDeparte(b, dist, h, (k, cat) => aproapeDe(la((P * k) / n), radacini, cat).d);
      // Între vecinii lui, prin secțiunea de aur (distanța la rădăcini e unimodală lângă vârf). Pe tot intervalul (±h), distanța e
      // cel mult dMax + h, deci cel mai apropiat segment stă la cel mult dMax + 2h de eșantion: doar segmentele acelea, o dată
      // căutate (aceeași distanță: minimul peste o mulțime care îl cuprinde pe cel adevărat).
      const qc = la((P * cel) / n), pana = dMax + 2 * h + MARJA_LIPSCHITZ, aproape: SegmentContur[] = [];
      radacini.index.vizita({ minX: qc.x - pana, minY: qc.y - pana, maxX: qc.x + pana, maxY: qc.y + pana }, (i) => {
        const s = radacini.segmente[i]!;
        numaratoareCanale.distante++;
        if (distantaLaSegment(qc, s.a, s.b, s.s) <= pana) aproape.push(s);
      });
      const f = (u: number): number => {
        const q = la(u);
        let d = Infinity;
        for (const s of aproape) { numaratoareCanale.distante++; d = Math.min(d, distantaLaSegment(q, s.a, s.b, s.s)); }
        return d;
      };
      const fi = (Math.sqrt(5) - 1) / 2;
      let u0 = (P * cel) / n - h, u1 = (P * cel) / n + h;
      let x1 = u1 - fi * (u1 - u0), x2 = u0 + fi * (u1 - u0), f1 = f(x1), f2 = f(x2);
      for (let it = 0; it < PASI_AUR; it++) {
        if (f1 < f2) { u0 = x1; x1 = x2; f1 = f2; x2 = u0 + fi * (u1 - u0); f2 = f(x2); }
        else { u1 = x2; x2 = x1; f2 = f1; x1 = u1 - fi * (u1 - u0); f1 = f(x1); }
      }
      const u = (u0 + u1) / 2;
      locuri.push({ q: f(u) >= dMax ? la(u) : la((P * cel) / n), piesa: b.map((k) => la((P * k) / n)) });
    }
  }
  return locuri;
}

/** Distanța de la p la segmentul ab, în plan. */
function laSegment(p: Punct, a: Punct, b: Punct): number {
  const dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy;
  const t = l2 > 0 ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2)) : 0;
  return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
}

/** Distanța de la p la arcul de cerc din a spre b, în jurul lui c, în sensul dat (trigonometric sau orar), în plan. */
function laArc(p: Punct, a: Punct, b: Punct, c: Punct, trigonometric: boolean): number {
  const r = Math.hypot(a.x - c.x, a.y - c.y);
  const ua = Math.atan2(a.y - c.y, a.x - c.x), tura = 2 * Math.PI;
  const inainte = (u: number): number => ((((trigonometric ? u - ua : ua - u) % tura) + tura) % tura);
  const total = Math.hypot(a.x - b.x, a.y - b.y) <= 1e-12 ? tura : inainte(Math.atan2(b.y - c.y, b.x - c.x));
  if (inainte(Math.atan2(p.y - c.y, p.x - c.x)) <= total) return Math.abs(Math.hypot(p.x - c.x, p.y - c.y) - r);
  return Math.min(Math.hypot(p.x - a.x, p.y - a.y), Math.hypot(p.x - b.x, p.y - b.y));
}

/** Mutările unei freze a operației, cu raza ei. */
export type TaieturaFrezei = { readonly miscari: readonly Miscare[]; readonly raza: number };

/** O tăiere (linie sau arc) a unei freze, sub față: distanța de la un punct la drumul ei și raza frezei. */
type Taiere = { readonly d: (q: Punct) => number; readonly raza: number };
/** Tăierile frezelor operației, cu un index al cutiilor lor (lărgite cu raza frezei). */
export type TaieriFrezelor = { readonly taieri: readonly Taiere[]; readonly index: IndexCutii };

/**
 * Tăierile frezelor: liniile și arcele cu un capăt sub față (pe trecerea lor; din felia 3.Bt-9, un loc tăiat pe o trecere e tăiat
 * pe toate), fiecare cu cutia ei, lărgită cu raza frezei (arcul, cu cutia cercului întreg).
 */
export function taieriFrezelor(taieturi: readonly TaieturaFrezei[]): TaieriFrezelor {
  const taieri: Taiere[] = [], cutii: Cutie[] = [];
  for (const { miscari, raza } of taieturi) {
    let x = Number.NaN, y = Number.NaN, z = Number.NaN;
    for (const m of miscari) {
      if (m.tip !== 'rapida' && m.tip !== 'taiere' && m.tip !== 'arc') continue;
      const nx = m.la.X ?? x, ny = m.la.Y ?? y, nz = m.la.Z ?? z;
      if (m.tip !== 'rapida' && (z < 0 || nz < 0) && Number.isFinite(x) && Number.isFinite(y)) {
        const a = { x, y }, b = { x: nx, y: ny };
        if (m.tip === 'taiere') {
          taieri.push({ d: (q) => laSegment(q, a, b), raza });
          cutii.push({ minX: Math.min(a.x, b.x) - raza, minY: Math.min(a.y, b.y) - raza, maxX: Math.max(a.x, b.x) + raza, maxY: Math.max(a.y, b.y) + raza });
        } else {
          const c = m.centru, t = m.sens === 'trigonometric', rc = Math.hypot(a.x - c.x, a.y - c.y) + raza;
          taieri.push({ d: (q) => laArc(q, a, b, c, t), raza });
          cutii.push({ minX: c.x - rc, minY: c.y - rc, maxX: c.x + rc, maxY: c.y + rc });
        }
      }
      x = nx; y = ny; z = nz;
    }
  }
  return { taieri, index: indexCutii(cutii) };
}

/** Câte puncte pe fiecare cerc al discului de judecat (`discTaiat`): pe marginea lui și la jumătatea razei. */
const PUNCTE_DISC = [24, 12] as const;

/**
 * E scos tot discul de rază ρ din jurul lui p? Un punct e scos când trece pe lângă el, la cel mult raza ei, o tăiere a unei
 * freze a operației. Punctele: p, `PUNCTE_DISC` pe marginea discului și la jumătatea razei, apoi `alte` (punctele marginii cele mai
 * apropiate de fiecare perete, `canaleNetaiate`).
 */
export function discTaiat(p: Punct, rho: number, t: TaieriFrezelor, alte: readonly Punct[] = []): boolean {
  const puncte: Punct[] = [p];
  for (const [j, n] of PUNCTE_DISC.entries()) {
    const r = rho / (j + 1);
    for (let i = 0; i < n; i++) puncte.push({ x: p.x + r * Math.cos((2 * Math.PI * i) / n), y: p.y + r * Math.sin((2 * Math.PI * i) / n) });
  }
  puncte.push(...alte);
  // Doar tăierile care trec la cel mult ρ + raza de p pot scoate ceva din disc (cutia lor, lărgită cu raza, atinge discul).
  const aproape: Taiere[] = [];
  t.index.vizita({ minX: p.x - rho, minY: p.y - rho, maxX: p.x + rho, maxY: p.y + rho }, (i) => {
    const x = t.taieri[i]!;
    if (x.d(p) <= rho + x.raza + TOL_ACOPERIRE) aproape.push(x);
  });
  return puncte.every((q) => aproape.some((x) => x.d(q) <= x.raza + TOL_ACOPERIRE));
}

/**
 * Lângă perete, cât nu se judecă (mm): o fâșie mai subțire rămasă pe perete nu se spune. În canalul cât freza, o legătură stă la
 * cel mult ε de axă, deci discul ei ajunge până la ε de perete; între capetele rădăcinilor unui canal scurt, de lungime l, fără
 * legătură, rămâne pe perete o fâșie de √((l/2)² + R²) − R (la Ø6, 0,05 mm abia de la l ≈ 1,1 mm).
 */
const PERETE_LIBER = 0.05;

/** Pereții buzunarului (conturul și insulele): segmentele, cu un index al cutiilor, și locul fiecăruia (conturul, indicele). */
type Pereti = Margine & { readonly sursa: ReadonlyArray<readonly [Contur, number]> };

function peretii(contur: Contur, insule: readonly Contur[]): Pereti {
  const toate = [contur, ...insule].flatMap((c) => segmenteCuCutii(c).map((x, i) => ({ ...x, c, i })));
  return { segmente: toate.map((x) => x.s), index: indexCutii(toate.map((x) => x.cutie)), sursa: toate.map((x) => [x.c, x.i] as const) };
}

/**
 * E scos discul locului q (până la `PERETE_LIBER` de perete)? Pe lângă punctele lui fixe, pe margine chiar punctul cel mai
 * apropiat de fiecare perete din jur (recenzia lui 3.Bt-11, Opus: din 15° în 15°, un canal scurt rotit cu 7,5° lăsa 0,14 mm pe
 * perete între două puncte). Distanța la pereți și pereții din jur vin din index.
 */
function locTaiat(q: Punct, raza: number, pereti: Pereti, t: TaieriFrezelor): boolean {
  const perete = aproapeDe(q, pereti, raza + PAS).d;
  const rho = Math.max(0, perete - PERETE_LIBER);
  const alte: Punct[] = [];
  const pana = perete + rho;
  pereti.index.vizita({ minX: q.x - pana, minY: q.y - pana, maxX: q.x + pana, maxY: q.y + pana }, (i) => {
    const s = pereti.segmente[i]!;
    if (distantaLaSegment(q, s.a, s.b, s.s) > pana) return;
    const [c, j] = pereti.sursa[i]!;
    const f = punctPe(segment(c, j), apropiat(c, j, q).t);
    const l = Math.hypot(f.x - q.x, f.y - q.y);
    if (l > 1e-12) alte.push({ x: q.x + (rho * (f.x - q.x)) / l, y: q.y + (rho * (f.y - q.y)) / l });
  });
  return discTaiat(q, rho, t, alte);
}

/** Un canal netăiat: locul și raza frezei la care s-a găsit (a operației sau una de rest). */
export type CanalNetaiat = { readonly q: Punct; readonly raza: number };

/**
 * Pragul malurilor (mm): două locuri netăiate ale aceleiași freze sunt malurile aceluiași canal când bucățile lor (eșantioanele)
 * se apropie sub el. Un eșantion al unei bucăți stă la peste `DEPARTE` de rădăcini, deci segmentul dintre două eșantioane mai
 * apropiate de 2·`DEPARTE` nu atinge nicio rădăcină (un punct al lui ar sta la sub `DEPARTE` de un capăt): nu le desparte o
 * lărgire tăiată. Și nici un perete: eșantioanele stau la R − ε de pereți, deci peste un perete sunt cel puțin 2(R − ε). Malurile
 * unui canal stau la 2ε, iar eșantioanele lor, la pasul h ≤ `PAS`, la cel mult √((2ε)² + (h/2)²) ≈ 0,051 mm (sub prag de la
 * R ≈ 0,031). Pe bucăți, nu pe locuri: pe un canal pe care distanța la rădăcini are un platou (o insulă subțire paralelă cu
 * peretele), locul cel mai depărtat cade oriunde pe fiecare mal, deci locurile malurilor pot sta la capete diferite (recenziile
 * lui 3.Bt-13, felia 3.Bt-14).
 */
const pragMaluri = (raza: number): number => Math.min(2 * DEPARTE, 2 * (raza - EPS_LEGATURA));

/** Cel mai apropiat punct al bucății (ca linie frântă prin eșantioane) de q și distanța lui. */
function peBucata(q: Punct, piesa: readonly Punct[]): { readonly p: Punct; readonly d: number } {
  let best = { p: piesa[0]!, d: Math.hypot(q.x - piesa[0]!.x, q.y - piesa[0]!.y) };
  for (let i = 1; i < piesa.length; i++) {
    const a = piesa[i - 1]!, b = piesa[i]!, dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy;
    const t = l2 > 0 ? Math.max(0, Math.min(1, ((q.x - a.x) * dx + (q.y - a.y) * dy) / l2)) : 0;
    const p = { x: a.x + t * dx, y: a.y + t * dy }, d = Math.hypot(q.x - p.x, q.y - p.y);
    if (d < best.d) best = { p, d };
  }
  return best;
}

/**
 * Avertismentele locurilor netăiate: malurile aceluiași canal (bucăți ale aceleiași freze cu eșantioane la sub `pragMaluri`
 * unele de altele, căutate pe o grilă a eșantioanelor cu latura cât pragul cel mai mare) sunt unul singur. Grupa e închiderea
 * relației (malul de sus atinge malul de jos), dar canalele unui lanț nu se ating: o lărgire tăiată le desparte cu peste prag.
 * Locul: primul loc al grupei, mutat la jumătatea drumului spre cel mai apropiat punct al celorlalte bucăți (pe axa culoarului,
 * la același capăt al platoului); fără niciunul sub prag, primul loc.
 */
function unesteMalurile(netaiate: ReadonlyArray<LocCanal & { readonly raza: number }>): CanalNetaiat[] {
  const sef = netaiate.map((_, i) => i);
  const sus = (i: number): number => { while (sef[i] !== i) i = sef[i] = sef[sef[i]!]!; return i; };
  // Latura grilei: pragul cel mai mare (al frezelor mari), deci eșantioanele sub prag stau în celule vecine.
  const latura = pragMaluri(Infinity), celule = new Map<string, Array<readonly [number, Punct]>>();
  const cheie = (x: number, y: number): string => `${x},${y}`;
  netaiate.forEach((l, i) => {
    const prag = pragMaluri(l.raza);
    for (const p of l.piesa) {
      const cx = Math.floor(p.x / latura), cy = Math.floor(p.y / latura);
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
        for (const [j, r] of celule.get(cheie(cx + dx, cy + dy)) ?? []) {
          if (netaiate[j]!.raza === l.raza && sus(j) !== sus(i) && Math.hypot(p.x - r.x, p.y - r.y) < prag) sef[sus(j)] = sus(i);
        }
      }
    }
    for (const p of l.piesa) {
      const k = cheie(Math.floor(p.x / latura), Math.floor(p.y / latura)), c = celule.get(k);
      if (c) c.push([i, p]); else celule.set(k, [[i, p]]);
    }
  });
  const g = new Map<number, number[]>();
  netaiate.forEach((_, i) => { const x = g.get(sus(i)); if (x) x.push(i); else g.set(sus(i), [i]); });
  return [...g.values()].map((m) => {
    const l = netaiate[m[0]!]!;
    let cel: { readonly p: Punct; readonly d: number } | undefined;
    for (const j of m.slice(1)) { const c = peBucata(l.q, netaiate[j]!.piesa); if (!cel || c.d < cel.d) cel = c; }
    const q = cel && cel.d < pragMaluri(l.raza) ? { x: (l.q.x + cel.p.x) / 2, y: (l.q.y + cel.p.y) / 2 } : l.q;
    return { q, raza: l.raza };
  });
}

/**
 * Locurile canalelor cât una dintre frezele operației (`taieturi`: a buzunarului, apoi cele de rest) pe care frezele nu le scot:
 * discul din jurul locului, până la `PERETE_LIBER` de perete, nu e tot scos (`locTaiat`). Un canal de 6,000 mm cu Ø6 nu-l scot
 * discurile de pe inelele de la capete (rămân colțuri la pereți); îl scoate o legătură pe axa lui sau o freză de rest mai mică.
 * Fiecare loc se judecă singur; abia cele netăiate se unesc, pentru avertismente: doar malurile aceluiași canal, ale aceleiași
 * freze (`unesteMalurile`), cu locul pe axa canalului. Pe 3.Bt-11 se unea pe lanț tot ce era la 1 mm, iar pe 3.Bt-12 la raza
 * frezei: un lanț de canale scurte, despărțite de lărgiri tăiate, ieșea un singur avertisment, pe o lărgire (felia 3.Bt-13). Pe
 * 3.Bt-13, locurile la 2·`DEPARTE`: malurile unui canal pe platou ieșeau două avertismente (felia 3.Bt-14).
 */
export function canaleNetaiate(contur: Contur, insule: readonly Contur[], taieturi: readonly TaieturaFrezei[]): CanalNetaiat[] {
  const locuri: Array<LocCanal & { readonly raza: number }> = [];
  for (const raza of [...new Set(taieturi.map((t) => t.raza))]) for (const l of canaleCatFreza(contur, insule, raza)) locuri.push({ ...l, raza });
  if (locuri.length === 0) return [];
  const t = taieriFrezelor(taieturi);
  const pereti = peretii(contur, insule);
  return unesteMalurile(locuri.filter(({ q, raza }) => !locTaiat(q, raza, pereti, t)));
}

const mm = (v: number): string => (Math.abs(v) < 0.0005 ? 0 : v).toFixed(3);

/**
 * Nivelul tăiat, când nu e desenul (incrustația în trepte, ADR 0175 §3): desenul mutat cu `delta` (spre exterior, pozitiv), deci
 * un canal lat de w pe nivel e lat de w − 2·delta în desen; `unde` îl numește în avertisment.
 */
export type NivelCanal = { readonly delta: number; readonly unde: string };

/**
 * Avertismentul canalului de la q, cu freza de rază R, pe nivelul dat (lipsă, desenul). Locul ca la celelalte avertismente ale
 * lucrării, „(x, y)”, cu punctul zecimal; lățimea de la care se taie, în desen: 2R + 0,001 mm, minus 2·delta pe un nivel mutat.
 */
export function textCanal(q: Punct, raza: number, nivel?: NivelCanal): string {
  const latime = Math.max(0.001, 2 * raza + 0.001 - 2 * (nivel?.delta ?? 0));
  return `canalul de lângă (${mm(q.x)}, ${mm(q.y)}) e cât freza (Ø${2 * raza}) sau mai îngust${nivel ? ` ${nivel.unde}` : ''}: nu se taie; `
    + `lărgește-l în desen la cel puțin ${mm(latime)} mm sau alege o freză mai mică`;
}

/**
 * Avertismentele canalelor netăiate ale unei tăieturi: primele `CANALE_SPUSE`, fiecare cu locul lui, apoi, dacă mai sunt, câte
 * (pe o grilă de insule la 6,000 mm, sute de canale aproape la fel).
 */
export function avertismenteCanale(canale: readonly CanalNetaiat[], nivel?: NivelCanal): string[] {
  const rez = canale.slice(0, CANALE_SPUSE).map((c) => textCanal(c.q, c.raza, nivel));
  const n = canale.length - CANALE_SPUSE;
  if (n > 0) {
    const cate = n === 1 ? 'un canal cât freza sau mai îngust nu se taie'
      : `${n} ${n % 100 === 0 || n % 100 >= 20 ? 'de ' : ''}canale cât freza sau mai înguste nu se taie`;
    rez.push(`încă ${cate}${nivel ? ` ${nivel.unde}` : ''}: ${n === 1 ? 'lărgește-l' : 'lărgește-le'} în desen sau alege o freză mai mică`);
  }
  return rez;
}
