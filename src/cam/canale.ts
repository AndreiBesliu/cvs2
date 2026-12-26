import { segmenteCuCutii, type SegmentContur } from '../geom/apropiere.ts';
import type { Contur, Punct } from '../geom/contur.ts';
import { distantaLaContur, distantaLaSegment, inRegiune } from '../geom/distanta.ts';
import { indexCutii, offsetRegiune, type IndexCutii } from '../geom/offset.ts';
import type { Miscare } from '../ir/ir.ts';
import { EPS_LEGATURA, type InelBuzunar } from './buzunar.ts';
import { capatBucata, lungimeBucla } from './parcurgere.ts';

/**
 * Canalele cât freza ale unui buzunar (ADR 0153, „Ce rămâne”, varianta (a), aleasă de owner pe 26.12; felia 3.Bt-10). Un canal
 * lat cât freza (6,000 mm cu Ø6) sau cu cel mult 2ε mai îngust, care leagă două zone ale aceluiași buzunar, desparte regiunea
 * centrului frezei de la R în două rădăcini: niciun inel nu trece prin el, iar dacă nicio legătură nu-l străbate, mijlocul lui
 * rămâne netăiat, fără niciun semn. Regiunea de la R − ε (ε, toleranța oricărei legături) îl cuprinde: o bucată a ei care ține
 * cel puțin două rădăcini are, între ele, un culoar pe care inelele nu-l acoperă. Locul lui: pe marginea acelei bucăți, punctul
 * depărtat cu mai mult de `DEPARTE` de toate rădăcinile și la fel de departe de cele mai apropiate două (mijlocul culoarului, nu
 * vârful unui colț ascuțit, care e departe doar de una), găsit prin înjumătățire între două eșantioane; mijlocul punctelor din
 * jurul fiecărui loc (cele două maluri ale culoarului, la ±ε de axă). Se spune doar dacă frezele operației nu scot lemnul din
 * jurul locului (`canaleNetaiate`): un canal străbătut de o legătură îl scoate legătura. Programul nu se schimbă: doar se spune.
 */

/** Pasul eșantioanelor pe marginea bucății de la R − ε (mm). */
const PAS = 0.1;
/** Cât de departe de toate rădăcinile trebuie să fie un punct al culoarului (mm): pe lângă pereți, marginea e la ε de ele. */
const DEPARTE = 0.05;
/** Punctele aceluiași canal stau la cel mult atât unul de altul (mm): cele două maluri ale culoarului, la 2ε. */
const ACELASI = 1;
/** Cu cât poate trece de raza frezei distanța de la un punct la drumul ei, ca punctul să fie scos (mm). */
const TOL_ACOPERIRE = 1e-6;

type Radacina = { readonly segmente: ReadonlyArray<{ readonly s: SegmentContur }>; readonly index: IndexCutii };

/** Distanța de la q la rădăcina r, dacă e cel mult `pana` (altfel Infinity). */
function laRadacina(q: Punct, r: Radacina, pana: number): number {
  let d = Infinity;
  r.index.vizita({ minX: q.x - pana, minY: q.y - pana, maxX: q.x + pana, maxY: q.y + pana }, (i) => {
    const s = r.segmente[i]!.s;
    d = Math.min(d, distantaLaSegment(q, s.a, s.b, s.s));
  });
  return d <= pana ? d : Infinity;
}

/** Distanța de la q la rădăcina r, toată. */
function laRadacinaToata(q: Punct, r: Radacina): number {
  let d = Infinity;
  for (const { s } of r.segmente) d = Math.min(d, distantaLaSegment(q, s.a, s.b, s.s));
  return d;
}

/**
 * Mijloacele canalelor cât freza (sau mai înguste, cu cel mult 2ε) dintre rădăcinile buzunarului (`radacini`: bucățile de la
 * d = R, cu buclele lor). Cu mai puțin de două rădăcini, nimic (și fără niciun offset în plus).
 */
export function canaleCatFreza(contur: Contur, insule: readonly Contur[], raza: number, radacini: readonly InelBuzunar[]): Punct[] {
  if (radacini.length < 2) return [];
  const o = offsetRegiune(contur, insule, -(raza - EPS_LEGATURA));
  if (!o.ok) return [];
  const rad: Radacina[] = radacini.map((x) => {
    const segmente = x.bucle.flatMap((b) => segmenteCuCutii(b));
    return { segmente, index: indexCutii(segmente.map((s) => s.cutie)) };
  });
  const rez: Punct[] = [];
  for (const r of o.regiuni) {
    const bucla = [r.exterior, ...r.gauri];
    const aici = radacini.map((x, i) => ({ i, q: x.bucle[0]?.varfuri[0]?.p })).filter((x) => x.q && inRegiune(x.q, bucla)).map((x) => x.i);
    if (aici.length < 2) continue;
    const puncte: Punct[] = [];
    for (const m of bucla) {
      const P = lungimeBucla(m), capat = capatBucata(m);
      const n = Math.max(16, Math.ceil(P / PAS)), h = P / n;
      const la = (u: number): Punct => capat(((u % P) + P) % P);
      for (let k = 0; k < n; k++) {
        const L = (P * k) / n, q = la(L);
        if (aici.some((i) => laRadacina(q, rad[i]!, DEPARTE) < Infinity)) continue;
        let a = -1, b = -1, da = Infinity, db = Infinity;
        for (const i of aici) {
          const d = laRadacinaToata(q, rad[i]!);
          if (d < da) { b = a; db = da; a = i; da = d; } else if (d < db) { b = i; db = d; }
        }
        // La mijlocul culoarului: la fel de departe de cele două capete (eșantionul cel mai apropiat de mijloc are |db − da| ≤ h).
        if (b < 0 || db - da > 2 * h) continue;
        // Mijlocul, prin înjumătățire între eșantioanele vecine, pe diferența distanțelor la aceleași două rădăcini.
        const g = (u: number): number => { const p = la(u); return laRadacinaToata(p, rad[a]!) - laRadacinaToata(p, rad[b]!); };
        let u0 = L - h, u1 = L + h;
        const s0 = Math.sign(g(u0));
        if (s0 === Math.sign(g(u1))) { puncte.push(q); continue; }
        for (let it = 0; it < 40; it++) {
          const um = (u0 + u1) / 2;
          if (Math.sign(g(um)) === s0) u0 = um; else u1 = um;
        }
        puncte.push(la((u0 + u1) / 2));
      }
    }
    // Locurile: punctele la cel mult `ACELASI` unul de altul sunt același canal; mijlocul lor.
    const sef = puncte.map((_, i) => i);
    const radacina = (i: number): number => { while (sef[i] !== i) i = sef[i] = sef[sef[i]!]!; return i; };
    for (let i = 0; i < puncte.length; i++) {
      for (let j = i + 1; j < puncte.length; j++) {
        if (Math.hypot(puncte[i]!.x - puncte[j]!.x, puncte[i]!.y - puncte[j]!.y) <= ACELASI) sef[radacina(i)] = radacina(j);
      }
    }
    const grupe = new Map<number, Punct[]>();
    for (let i = 0; i < puncte.length; i++) {
      const g = grupe.get(radacina(i)) ?? [];
      g.push(puncte[i]!);
      grupe.set(radacina(i), g);
    }
    for (const g of grupe.values()) rez.push({ x: g.reduce((s, p) => s + p.x, 0) / g.length, y: g.reduce((s, p) => s + p.y, 0) / g.length });
  }
  return rez;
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

/** Câte puncte pe fiecare cerc al discului de judecat (`discTaiat`): pe marginea lui și la jumătatea razei. */
const PUNCTE_DISC = [24, 12] as const;

/**
 * E scos tot discul de rază ρ din jurul lui p? Un punct e scos când trece pe lângă el, la cel mult raza ei, o tăiere (linie sau
 * arc) a unei freze a operației, cu un capăt sub față (pe trecerea ei; din felia 3.Bt-9, un loc tăiat pe o trecere e tăiat pe
 * toate). Punctele: p, apoi `PUNCTE_DISC` pe marginea discului și la jumătatea razei.
 */
export function discTaiat(p: Punct, rho: number, taieturi: readonly TaieturaFrezei[]): boolean {
  const puncte: Punct[] = [p];
  for (const [j, n] of PUNCTE_DISC.entries()) {
    const r = rho / (j + 1);
    for (let i = 0; i < n; i++) puncte.push({ x: p.x + r * Math.cos((2 * Math.PI * i) / n), y: p.y + r * Math.sin((2 * Math.PI * i) / n) });
  }
  // Doar tăierile care trec la cel mult ρ + raza de p pot scoate ceva din disc.
  const aproape: Array<(q: Punct) => number> = [], raze: number[] = [];
  for (const { miscari, raza } of taieturi) {
    let x = Number.NaN, y = Number.NaN, z = Number.NaN;
    for (const m of miscari) {
      if (m.tip !== 'rapida' && m.tip !== 'taiere' && m.tip !== 'arc') continue;
      const nx = m.la.X ?? x, ny = m.la.Y ?? y, nz = m.la.Z ?? z;
      if (m.tip !== 'rapida' && (z < 0 || nz < 0) && Number.isFinite(x) && Number.isFinite(y)) {
        const a = { x, y }, b = { x: nx, y: ny };
        const d = m.tip === 'taiere' ? (q: Punct): number => laSegment(q, a, b)
          : ((c, t) => (q: Punct): number => laArc(q, a, b, c, t))(m.centru, m.sens === 'trigonometric');
        if (d(p) <= rho + raza + TOL_ACOPERIRE) { aproape.push(d); raze.push(raza); }
      }
      x = nx; y = ny; z = nz;
    }
  }
  return puncte.every((q) => aproape.some((d, i) => d(q) <= raze[i]! + TOL_ACOPERIRE));
}

/**
 * Lângă perete, cât nu se judecă (mm): o fâșie mai subțire rămasă pe perete nu se spune. În canalul cât freza, o legătură stă la
 * cel mult ε de axă, deci discul ei ajunge până la ε de perete; între capetele rădăcinilor unui canal scurt, de lungime l, fără
 * legătură, rămâne pe perete o fâșie de √((l/2)² + R²) − R (la Ø6, 0,05 mm abia de la l ≈ 1,1 mm).
 */
const PERETE_LIBER = 0.05;

/**
 * Locurile canalelor cât freza ale buzunarului pe care frezele operației nu le scot: discul din jurul locului, până la
 * `PERETE_LIBER` de perete, nu e tot scos (`discTaiat`). Un canal de 6,000 mm cu Ø6 nu-l scot discurile de pe inelele camerelor
 * (între capetele rădăcinilor rămân colțuri la pereți); îl scoate o legătură pe axa lui sau o freză de rest mai mică.
 */
export function canaleNetaiate(contur: Contur, insule: readonly Contur[], raza: number, radacini: readonly InelBuzunar[], taieturi: readonly TaieturaFrezei[]): Punct[] {
  return canaleCatFreza(contur, insule, raza, radacini).filter((q) => {
    const perete = Math.min(distantaLaContur(q, contur), ...insule.map((c) => distantaLaContur(q, c)));
    return !discTaiat(q, Math.max(0, perete - PERETE_LIBER), taieturi);
  });
}

const mm = (v: number): string => (Math.abs(v) < 0.0005 ? 0 : v).toFixed(3);

/**
 * Avertismentul canalului de la q, cu freza de rază R. Coordonatele, despărțite de „;” (în română, virgula zecimală le-ar
 * amesteca cu despărțitorul), ca la refuzul buclei scurte; lățimea de la care se taie: 2R + 0,001 mm (ADR 0153, „Ce rămâne”).
 */
export function textCanal(q: Punct, raza: number): string {
  return `canalul de lângă (${mm(q.x)}; ${mm(q.y)}) e cât freza (Ø${2 * raza}) sau mai îngust: nu se taie; `
    + `lărgește-l la cel puțin ${mm(2 * raza + 0.001)} mm sau alege o freză mai mică`;
}
