import { apropiereContururi, distantaCutii } from '../geom/apropiere.ts';
import { cerculArcului, inverseaza, LINIE, numarSegmente, segment, type Contur, type Punct } from '../geom/contur.ts';
import { cutieContur, type Cutie } from '../geom/cutie.ts';
import { distantaLaContur, inRegiune, peArc } from '../geom/distanta.ts';
import { offsetRegiune } from '../geom/offset.ts';
import type { Miscare } from '../ir/ir.ts';
import { COBORARE_MINIME, type Coborare } from '../model/document.ts';
import { bucataBuclei, incepeLa, lungimeBucla, punctLa } from './parcurgere.ts';
import type { Sens } from './profil.ts';
import { intrareElice, intrarePlonjare, intrareRampa, intrareZigzag, refuzCoborare, type Intrare } from './coborare.ts';
import { taieBucla, type ParametriTraseu } from './traseu.ts';

/**
 * Buzunarul (ADR 0069): materialul dinăuntrul unui contur închis, scos până la adâncime, în inele paralele cu conturul.
 * Inelul k e bucla centrului frezei la d_k = R + k · s de contur (offsetul interior exact, `offsetInchis`); inelele se
 * opresc când freza nu mai încape. Cu s ≤ R, orice punct al deschiderii conturului (ce poate atinge discul frezei) stă la
 * mai puțin de s de un inel (§3), deci e scos: rămân doar colțurile pe care nicio freză de raza R nu le atinge.
 * Insulele (ADR 0073): contururile dinăuntru pe care buzunarul le ocolește. Marginea e atunci conturul cu insulele, iar
 * distanța e la cea mai apropiată dintre ele (`offsetRegiune`); acoperirea rămâne aceeași, cu δ distanța la margine.
 */

/** Câte inele poate avea un buzunar (T23): peste, pasul lateral e greșit (0,001 mm pe un metru), nu lucrarea. */
export const PLAFON_INELE = 20_000;

/**
 * Cât poate veni o legătură la adâncime mai aproape de contur decât raza frezei (mm): rotunjirea postului plus toleranța
 * offsetului, ca la regiunea păstrată (`EPS_REGIUNE`, ADR 0026 §6). Mai aproape, freza se ridică.
 */
export const EPS_LEGATURA = 0.005;
/**
 * Cea mai scurtă buclă pe care coboară rampa sau zigzagul (auditul din 21.12, constatarea 9; ADR 0153 §2): cercul celei mai mici
 * elice primite, 2π · 0,5 mm. Pe o buclă mai scurtă, rampa s-ar înfășura de mii de ori pe loc: o plonjare deghizată, cu sute de
 * mii de linii. Coborârea se face pe primul inel destul de lung, iar bucla scurtă se taie după, la adâncime, legată de el (de
 * unde a rămas freza sau mergând pe bucla tăiată, felia 3.Bt-5); una la care nu se ajunge legat oprește programul (decizia
 * owner-ului din 24.12): pe ea, coborârea ar fi o plonjare.
 */
export const BUCLA_COBORARE_MINIMA = 2 * Math.PI * COBORARE_MINIME.raza;
/** Semnul lui `intra`: bucla e prea scurtă pentru coborâre, deci se taie după, legată de pe o buclă tăiată (ADR 0153 §2). */
const SCURTA = Symbol('bucla scurtă');
/**
 * Căutarea punctului de pe bucla tăiată de unde se leagă o buclă amânată (felia 3.Bt-5, ADR 0153 §2, a patra recenzie): pe
 * bucla tăiată, puncte la cel mult `PAS_PE_BUCLA` mm unul de altul (între `PUNCTE_PE_BUCLA_MINIM` și `PUNCTE_PE_BUCLA_MAXIM`
 * pe buclă), apoi, între ultimul punct de unde legătura nu e liberă și primul de unde e, înjumătățirea până la
 * `EPS_PE_BUCLA` mm: primul punct, în sensul tăierii, de unde freza leagă bucla.
 */
const PAS_PE_BUCLA = 0.5, PUNCTE_PE_BUCLA_MINIM = 16, PUNCTE_PE_BUCLA_MAXIM = 1000, EPS_PE_BUCLA = 1e-4;

/**
 * Cât se apropie de contur un inel al cărui offset cade pe un prag de topologie (mm): inelul degenerat (d exact cât raza
 * cercului înscris, unde regiunea e o linie) sau un gât lat exact cât 2d. Mai aproape de contur, golul până la inelul
 * dinainte scade, deci acoperirea (§3) rămâne; inelele următoare pornesc de acolo. Măsurat pe 25.10: dreptunghiul 40 × 30
 * cu Ø6 și pasul 2,4 are inelul 6 exact la 15 mm, iar offsetul îl refuză („se atinge singur”).
 */
const APROPIERI = [0.001, 0.01, 0.05] as const;

/**
 * Un inel: o bucată a regiunii centrului frezei la distanța `d` de margine. Buclele ei: întâi cea exterioară (sensul
 * trigonometric), apoi cele din jurul insulelor (orar), fiecare cu regiunea în stânga mersului. `copii`: inelele dinăuntru.
 */
export type InelBuzunar = { readonly d: number; readonly bucle: readonly Contur[]; readonly copii: InelBuzunar[] };

export type RezultatInele =
  | { readonly ok: true; readonly radacini: readonly InelBuzunar[]; readonly numar: number }
  | { readonly ok: false; readonly motiv: string };

/**
 * Inelele buzunarului, ca arbore: rădăcinile la d = R (câte una pe fiecare bucată în care încape freza), iar fiecare inel
 * la d_k + s stă în cel de la d_k care îl cuprinde: regiunea de la d_k + s e în cea de la d_k, deci fiecare bucată a ei e
 * într-o singură bucată de dinainte. `insule`: contururile închise din buzunar, care nu se ating (le judecă lucrarea).
 * `numar` numără buclele.
 */
export function ineleBuzunar(contur: Contur, raza: number, pasLateral: number, insule: readonly Contur[] = []): RezultatInele {
  if (!contur.inchis) return { ok: false, motiv: 'un buzunar cere un contur închis' };
  if (!(raza > 0 && Number.isFinite(raza))) return { ok: false, motiv: `raza frezei trebuie să fie pozitivă (${raza})` };
  if (!(pasLateral > 0 && pasLateral <= raza)) {
    return { ok: false, motiv: `pasul lateral de ${pasLateral} mm trebuie să fie în (0, ${raza}] (raza frezei): altfel rămâne material între inele` };
  }
  const radacini: InelBuzunar[] = [];
  let nivel: InelBuzunar[] = [];
  let numar = 0;
  const nuIncape = (o: ReturnType<typeof offsetRegiune>): boolean => !o.ok && o.motiv.startsWith('scula nu încape');
  for (let k = 0, d = raza; ; k++, d += pasLateral) {
    let o = offsetRegiune(contur, insule, -d);
    // Pe un prag de topologie, inelul puțin mai aproape de contur (`APROPIERI`); peretele (k = 0) nu, ca la profil: acolo
    // freza ar intra în perete.
    for (const a of APROPIERI) {
      if (o.ok || nuIncape(o) || k === 0 || a >= pasLateral / 2) break;
      const x = offsetRegiune(contur, insule, -(d - a));
      if (x.ok) { o = x; d -= a; }
    }
    // Freza nu mai încape: inelele s-au terminat (la k = 0, buzunarul e prea îngust).
    if (nuIncape(o)) break;
    if (!o.ok) return { ok: false, motiv: `inelul la ${d.toFixed(3)} mm de contur: ${o.motiv}` };
    if (o.regiuni.length === 0) break;
    const noi: InelBuzunar[] = o.regiuni.map((r) => ({ d, bucle: [r.exterior, ...r.gauri], copii: [] }));
    numar += noi.reduce((n, x) => n + x.bucle.length, 0);
    if (numar > PLAFON_INELE) {
      return { ok: false, motiv: `peste ${PLAFON_INELE} de inele: pasul lateral de ${pasLateral} mm e prea mic pentru buzunar` };
    }
    if (k === 0) {
      radacini.push(...noi);
    } else {
      for (const x of noi) {
        const p = x.bucle[0]?.varfuri[0]?.p;
        const parinte = p ? nivel.find((y) => inRegiune(p, y.bucle)) : undefined;
        if (!parinte) return { ok: false, motiv: `inelul la ${d.toFixed(3)} mm de contur nu stă în niciun inel de dinainte` };
        parinte.copii.push(x);
      }
    }
    nivel = noi;
  }
  if (radacini.length === 0) return { ok: false, motiv: `freza (Ø${2 * raza}) nu încape în buzunar` };
  return { ok: true, radacini, numar };
}

/**
 * Ordinea tăierii: dinăuntru în afară (§4), fiecare inel după toate inelele dinăuntrul lui (postordine, cu stivă: un
 * buzunar mare are mii de niveluri). Ultimul inel al fiecărei rădăcini e chiar peretele (cu buclele din jurul insulelor).
 */
export function ordineInele(radacini: readonly InelBuzunar[]): InelBuzunar[] {
  const rez: InelBuzunar[] = [];
  const stiva: Array<{ readonly x: InelBuzunar; readonly gata: boolean }> = [...radacini].reverse().map((x) => ({ x, gata: false }));
  for (let v = stiva.pop(); v !== undefined; v = stiva.pop()) {
    if (v.gata) { rez.push(v.x); continue; }
    stiva.push({ x: v.x, gata: true });
    for (let k = v.x.copii.length - 1; k >= 0; k--) {
      const c = v.x.copii[k];
      if (c) stiva.push({ x: c, gata: false });
    }
  }
  return rez;
}

/** Poziția (mm de la vârful 0, pe buclă) a punctului buclei celui mai apropiat de p: pe linii și arce, exact. */
export function pozitiaCeaMaiApropiata(c: Contur, p: Punct): number {
  return celMaiApropiat(c, p).s;
}

/** Punctul buclei cel mai apropiat de p: poziția lui (mm de la vârful 0) și distanța până la el. */
function celMaiApropiat(c: Contur, p: Punct): { readonly s: number; readonly distanta: number } {
  let cea = Infinity, s = 0, s0 = 0;
  for (let i = 0; i < numarSegmente(c); i++) {
    const { a, b, s: seg } = segment(c, i);
    let f: number, L: number;
    if (seg.tip === 'A') {
      const cerc = cerculArcului(a, b, seg.bulge);
      L = cerc.raza * Math.abs(cerc.baleiaj);
      const u = Math.atan2(p.y - cerc.centru.y, p.x - cerc.centru.x);
      if (peArc(u, cerc.start, cerc.baleiaj)) {
        const rel = cerc.baleiaj >= 0 ? u - cerc.start : cerc.start - u;
        const doiPi = 2 * Math.PI;
        f = Math.min(1, (((rel % doiPi) + doiPi) % doiPi) / Math.abs(cerc.baleiaj));
      } else {
        f = Math.hypot(p.x - a.x, p.y - a.y) <= Math.hypot(p.x - b.x, p.y - b.y) ? 0 : 1;
      }
    } else {
      const dx = b.x - a.x, dy = b.y - a.y;
      const l2 = dx * dx + dy * dy;
      L = Math.sqrt(l2);
      f = l2 === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2));
    }
    const q = seg.tip === 'A' ? punctPeArc(a, b, seg.bulge, f) : { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
    const d = Math.hypot(p.x - q.x, p.y - q.y);
    if (d < cea) { cea = d; s = s0 + f * L; }
    s0 += L;
  }
  return { s, distanta: cea };
}

function punctPeArc(a: Punct, b: Punct, bulge: number, f: number): Punct {
  const cerc = cerculArcului(a, b, bulge);
  const u = cerc.start + cerc.baleiaj * f;
  return { x: cerc.centru.x + cerc.raza * Math.cos(u), y: cerc.centru.y + cerc.raza * Math.sin(u) };
}

/**
 * Legătura dreaptă de la a la b rămâne la adâncime (§5) dacă discul frezei nu iese din buzunar pe drum: segmentul stă la
 * cel puțin R − ε de contur și de fiecare insulă, iar mijlocul lui e în buzunar (în contur, în afara insulelor). Departe de
 * toată marginea, segmentul n-o trece, deci e întreg de aceeași parte cu mijlocul.
 */
export function legaturaInBuzunar(a: Punct, b: Punct, contur: Contur, raza: number, insule: readonly Contur[] = []): boolean {
  return legaturaLibera(a, b, marginea(contur, insule), raza);
}

/** Marginea buzunarului (conturul și insulele), cu cutiile lor, calculate o dată pentru toate legăturile. */
type Margine = ReadonlyArray<{ readonly c: Contur; readonly cutie: Cutie }>;

function marginea(contur: Contur, insule: readonly Contur[]): Margine {
  return [contur, ...insule].map((c) => ({ c, cutie: cutieContur(c) }));
}

function legaturaLibera(a: Punct, b: Punct, margine: Margine, raza: number): boolean {
  const drum: Contur = { inchis: false, varfuri: [{ p: a, s: LINIE }, { p: b, s: LINIE }] };
  const prag = raza - EPS_LEGATURA;
  // Par-impar pe toată marginea: un contur a cărui cutie nu cuprinde mijlocul nu-l cuprinde nici el.
  const m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  let inBuzunar = false;
  for (const x of margine) {
    if (m.x >= x.cutie.minX && m.x <= x.cutie.maxX && m.y >= x.cutie.minY && m.y <= x.cutie.maxY && inRegiune(m, [x.c])) inBuzunar = !inBuzunar;
  }
  if (!inBuzunar) return false;
  const cd = cutieContur(drum);
  return margine.every((x) => distantaCutii(cd, x.cutie) >= prag || apropiereContururi(drum, x.c, prag).distanta >= prag);
}

/**
 * O legătură a unei bucle amânate de pe bucla tăiată (felia 3.Bt-5): `drum`, bucata buclei tăiate de la punctul în care e
 * freza până la Q (capătul ei), în sensul tăierii; bucla amânată, pornită din punctul ei cel mai apropiat de Q (`start`).
 */
type LegareDePeBucla = { readonly drum: Contur; readonly q: Punct; readonly b: Contur; readonly start: Punct };

/**
 * Freza merge `s` mm pe bucla `c0` (pornită din punctul în care e freza, tăiată deja la adâncime): de la capătul drumului, Q,
 * legătura dreaptă până la punctul buclei `tinta` cel mai apropiat de Q e liberă (`legaturaLibera`, ca între inele)? Q e
 * chiar capătul bucății tăiate, deci legătura judecată e cea scrisă.
 */
function legareDePeBucla(c0: Contur, s: number, tinta: Contur, margine: Margine, raza: number): LegareDePeBucla | null {
  const drum = bucataBuclei(c0, 0, s);
  const q = drum.varfuri[drum.varfuri.length - 1]?.p;
  if (!q) return null;
  const b = incepeLa(tinta, celMaiApropiat(tinta, q).s);
  const start = b.varfuri[0]?.p;
  return start && legaturaLibera(q, start, margine, raza) ? { drum, q, b, start } : null;
}

export type ParametriBuzunar = ParametriTraseu & {
  readonly sens: Sens;
  /** Raza frezei (mm). */
  readonly raza: number;
  /** Adâncimile trecerilor (`adancimiTreceri`), în ordine. */
  readonly adancimi: readonly number[];
  /** Coborârea la fiecare intrare (ADR 0076); lipsă = plonjarea dreaptă. */
  readonly coborare?: Coborare;
};

/** Traseul buzunarului și ce n-a putut face fără să fie o greșeală (elicea care nu încape, ADR 0076 §4). */
export type RezultatBuzunar =
  | { readonly ok: true; readonly miscari: readonly Miscare[]; readonly avertismente: readonly string[] }
  | { readonly ok: false; readonly motiv: string };

/** Două puncte mai apropiate de atât (mm) sunt același: legătura lipsește. */
const EPS_PUNCT = 1e-9;
/** Câte puncte pe latură are grila în care se caută centrul elicei, în cutia bucății. */
const GRILA_ELICE = 9;

/**
 * Centrul elicei de rază `razaElice` în bucata `inel` (ADR 0076 §3), sau null dacă nu încape: un punct al bucății (în bucla
 * exterioară, în afara celor ale insulelor) la cel puțin `razaElice` de toate buclele ei, adunat cu ce are bucata în plus față
 * de raza frezei (d − R): în bucata de la d, distanța la margine a unui punct e d plus distanța lui la buclele bucății, deci
 * tot cercul elicei stă la cel puțin R de margine. Dintre centrul de greutate al vârfurilor și o grilă în cutia bucății, cel
 * cu cel mai mult loc.
 */
export function centruElice(inel: InelBuzunar, razaFrezei: number, razaElice: number): Punct | null {
  const ext = inel.bucle[0];
  if (!ext || ext.varfuri.length === 0) return null;
  const k = cutieContur(ext);
  const candidati: Punct[] = [{
    x: ext.varfuri.reduce((a, v) => a + v.p.x, 0) / ext.varfuri.length, y: ext.varfuri.reduce((a, v) => a + v.p.y, 0) / ext.varfuri.length,
  }];
  for (let i = 0; i < GRILA_ELICE; i++) {
    for (let j = 0; j < GRILA_ELICE; j++) {
      candidati.push({ x: k.minX + ((i + 0.5) * (k.maxX - k.minX)) / GRILA_ELICE, y: k.minY + ((j + 0.5) * (k.maxY - k.minY)) / GRILA_ELICE });
    }
  }
  let cel: { readonly c: Punct; readonly loc: number } | null = null;
  for (const c of candidati) {
    if (!inRegiune(c, inel.bucle)) continue;
    const loc = Math.min(...inel.bucle.map((b) => distantaLaContur(c, b))) + (inel.d - razaFrezei);
    if (!cel || loc > cel.loc) cel = { c, loc };
  }
  return cel && cel.loc >= razaElice ? cel.c : null;
}

/**
 * Traseul buzunarului: pe fiecare trecere, inelele în ordinea dată (`ordineInele`), iar buclele unui inel de la cea mai
 * apropiată de freză. Fiecare buclă după prima pornește din punctul ei cel mai apropiat de freză, la care se ajunge la
 * adâncime, în linie dreaptă, dacă drumul rămâne în buzunar (departe de contur și de insule). Altfel (și la prima buclă a
 * trecerii) e o intrare: freza se ridică, vine deasupra și coboară cu `coborare` (ADR 0076; lipsă = plonjarea dreaptă, de la
 * vârful 0). Elicea care nu încape în bucata ei (sau nu se poate lega la buclă) coboară pe inel, cu același unghi, și spune
 * asta. O buclă mai scurtă decât `BUCLA_COBORARE_MINIMA` nu poartă coborârea (ADR 0153 §2): se taie după, legată de pe o buclă
 * tăiată (de unde a rămas freza sau mergând pe bucla-ancoră, `taieMergand`), iar fără legătură programul se refuză. Sensul
 * (ADR 0027): buclele vin cu regiunea în stânga, deci cu materialul de scos (peretele, insula) în dreapta mersului: urcarea le
 * ia așa, opoziția le întoarce (și elicea merge la fel). După fiecare trecere, freza se ridică la Z-ul de siguranță.
 */
export function traseuBuzunar(contur: Contur, inele: readonly InelBuzunar[], p: ParametriBuzunar, insule: readonly Contur[] = []): RezultatBuzunar {
  if (!(p.zSigur > 0)) return { ok: false, motiv: `Z-ul de siguranță trebuie să fie deasupra materialului (${p.zSigur})` };
  if (!(p.avans > 0 && p.avansPlonjare > 0)) return { ok: false, motiv: 'avansurile trebuie să fie pozitive' };
  const cob: Coborare = p.coborare ?? { fel: 'plonjare' };
  const refuz = refuzCoborare(cob);
  if (refuz) return { ok: false, motiv: refuz };
  const margine = marginea(contur, insule);
  const componente = inele.map((x) => x.bucle.map((b) => (p.sens === 'urcare' ? b : inverseaza(b))));
  const m: Miscare[] = [];
  const avertismente = new Set<string>();
  const centre = new Map<InelBuzunar, Punct | null>();
  /**
   * Intrarea pe bucla b (pornită din punctul ei de intrare) a bucății `inel`, la trecerea de la −dp la −d: unde rămâne freza.
   * `SCURTA`: rampa sau zigzagul (și elicea care nu încape) ar coborî pe o buclă mai scurtă decât `BUCLA_COBORARE_MINIMA`.
   */
  const intra = (b: Contur, inel: InelBuzunar, d: number, dp: number): Punct | string | typeof SCURTA => {
    const pun = (r: Intrare | string): Punct | string => {
      if (typeof r === 'string') return r;
      for (const x of r.miscari) m.push(x);
      return r.la;
    };
    if (cob.fel === 'plonjare') {
      const la = pun(intrarePlonjare(b, d, p));
      if (typeof la === 'string') return la;
      return taieBucla(m, b, d, p, undefined) ?? la;
    }
    const scurta = lungimeBucla(b) < BUCLA_COBORARE_MINIMA;
    if (cob.fel === 'zigzag') return scurta ? SCURTA : pun(intrareZigzag(b, dp, d, cob.unghi, cob.lungime, p));
    if (cob.fel === 'elice') {
      if (!centre.has(inel)) centre.set(inel, centruElice(inel, p.raza, cob.raza));
      const c = centre.get(inel);
      if (c) {
        // Punctul buclei cel mai apropiat de centru: acolo duce raza pe care se termină elicea, apoi bucla pornește din el.
        const q = celMaiApropiat(b, c);
        const qp = punctLa(b, q.s)?.p;
        const e = qp ? intrareElice(c, cob.raza, qp, dp, d, cob.unghi, p.sens === 'urcare', p) : 'bucla n-are lungime';
        if (qp && typeof e !== 'string' && (Math.hypot(e.la.x - qp.x, e.la.y - qp.y) <= EPS_PUNCT || legaturaLibera(e.la, qp, margine, p.raza))) {
          pun(e);
          if (Math.hypot(e.la.x - qp.x, e.la.y - qp.y) > EPS_PUNCT) m.push({ tip: 'taiere', la: { X: qp.x, Y: qp.y }, avans: p.avans });
          return taieBucla(m, incepeLa(b, q.s), d, p, undefined) ?? qp;
        }
      }
      if (scurta) return SCURTA;
      avertismente.add(`elicea de rază ${cob.raza} mm nu încape în bucata de la ${inel.d.toFixed(3)} mm de contur: acolo coboară pe inel, cu ${cob.unghi}°`);
    }
    if (scurta) return SCURTA;
    return pun(intrareRampa(b, dp, d, cob.unghi, p));
  };
  for (const [kp, d] of p.adancimi.entries()) {
    const dp = kp === 0 ? 0 : (p.adancimi[kp - 1] ?? 0);
    let la: Punct | null = null;
    // Buclele prea scurte pentru coborâre (ADR 0153 §2), cu bucata lor, și inelul pe care a coborât freza la trecerea asta.
    const amanate: Array<{ readonly b: Contur; readonly inel: InelBuzunar }> = [];
    let inelIntrare: InelBuzunar | null = null;
    // Bucla-ancoră (felia 3.Bt-5): ultima buclă pe care freza a coborât sau la care a ajuns legată de pe alta, nu amânată,
    // tăiată deja la adâncime, și punctul în care a lăsat-o. `inapoi`: originile legăturilor spre buclele amânate de după,
    // în ordine; pe ele, în sens invers, freza se poate întoarce pe ancoră (sunt tăiate deja, la adâncime).
    let ancora: { readonly b: Contur; readonly p: Punct } | null = null;
    let inapoi: Punct[] = [];
    const textLegata = (x: { readonly b: Contur; readonly inel: InelBuzunar }): string =>
      `bucla de la ${x.inel.d.toFixed(3)} mm de contur are ${lungimeBucla(x.b).toFixed(3)} mm, mai puțin de `
      + `${BUCLA_COBORARE_MINIMA.toFixed(3)} mm: coborârea se face pe inelul de la ${(inelIntrare ?? x.inel).d.toFixed(3)} mm, `
      + 'iar bucla se taie după, la adâncime';
    /** Buclele amânate la care se ajunge de unde e freza, la adâncime, în linie dreaptă prin buzunar: tăiate acum. */
    const taieAmanate = (): string | null => {
      for (let k = 0; k < amanate.length && la;) {
        const x = amanate[k]!;
        const q = celMaiApropiat(x.b, la);
        const b = incepeLa(x.b, q.s);
        const start = b.varfuri[0]?.p;
        if (!start || !legaturaLibera(la, start, margine, p.raza)) { k++; continue; }
        if (Math.hypot(start.x - la.x, start.y - la.y) > EPS_PUNCT) m.push({ tip: 'taiere', la: { X: start.x, Y: start.y }, avans: p.avans });
        const e = taieBucla(m, b, d, p, undefined);
        if (e) return e;
        avertismente.add(textLegata(x));
        if (ancora) inapoi.push(la);
        la = start;
        amanate.splice(k, 1);
      }
      return null;
    };
    /**
     * Buclele amânate rămase, la care nu se ajunge legat de unde e freza (felia 3.Bt-5, ADR 0153 §2): freza se întoarce pe
     * legăturile pe care a venit până pe bucla-ancoră, merge pe ea în sensul tăierii până la primul punct de unde legătura spre
     * una dintre ele e liberă (`legareDePeBucla`) și o leagă de acolo; apoi, de pe ea, celelalte (`taieAmanate`). Bucla-ancoră
     * și legăturile sunt tăiate deja la adâncime: drumul pe ele nu scoate material nou.
     */
    const taieMergand = (): string | null => {
      while (amanate.length > 0 && ancora && la) {
        const c0 = incepeLa(ancora.b, celMaiApropiat(ancora.b, ancora.p).s);
        const P = lungimeBucla(c0);
        const n = Math.min(PUNCTE_PE_BUCLA_MAXIM, Math.max(PUNCTE_PE_BUCLA_MINIM, Math.ceil(P / PAS_PE_BUCLA)));
        let gasit: { readonly k: number; readonly g: LegareDePeBucla } | null = null;
        for (let i = 0; i < n && !gasit; i++) {
          for (const [k, x] of amanate.entries()) {
            let g = legareDePeBucla(c0, (P * i) / n, x.b, margine, p.raza);
            if (!g) continue;
            // Între punctul de dinainte (de unde nu se leagă nicio buclă rămasă) și acesta, primul de unde se leagă.
            for (let lo = (P * (i - 1)) / n, hi = (P * i) / n; i > 0 && hi - lo > EPS_PE_BUCLA;) {
              const mij = (lo + hi) / 2, h = legareDePeBucla(c0, mij, x.b, margine, p.raza);
              if (h) { g = h; hi = mij; } else lo = mij;
            }
            gasit = { k, g };
            break;
          }
        }
        if (!gasit) return null;
        // Înapoi pe legături, până în punctul în care freza a lăsat bucla-ancoră; apoi pe ea, până în Q; apoi legătura.
        let aici = la;
        for (let j = inapoi.length - 1; j >= 0; j--) {
          const u = inapoi[j]!;
          if (Math.hypot(u.x - aici.x, u.y - aici.y) > EPS_PUNCT) m.push({ tip: 'taiere', la: { X: u.x, Y: u.y }, avans: p.avans });
          aici = u;
        }
        const { k, g } = gasit;
        const x = amanate[k]!;
        let e = taieBucla(m, g.drum, d, p, undefined);
        if (e) return e;
        if (Math.hypot(g.start.x - g.q.x, g.start.y - g.q.y) > EPS_PUNCT) m.push({ tip: 'taiere', la: { X: g.start.x, Y: g.start.y }, avans: p.avans });
        e = taieBucla(m, g.b, d, p, undefined);
        if (e) return e;
        avertismente.add(textLegata(x));
        ancora = { b: ancora.b, p: g.q };
        inapoi = [g.q];
        la = g.start;
        amanate.splice(k, 1);
        e = taieAmanate();
        if (e) return e;
      }
      return null;
    };
    for (const [ic, bucle] of componente.entries()) {
      const inel = inele[ic];
      if (!inel) continue;
      const ramase = [...bucle];
      while (ramase.length > 0) {
        // Bucla cea mai apropiată de freză (prima a trecerii: cea exterioară, de la vârful 0).
        let k = 0, poz = 0;
        if (la) {
          let cea = Infinity;
          for (const [j, x] of ramase.entries()) {
            const q = celMaiApropiat(x, la);
            if (q.distanta < cea) { cea = q.distanta; k = j; poz = q.s; }
          }
        }
        const b0 = ramase.splice(k, 1)[0];
        if (!b0) break;
        const b: Contur = la ? incepeLa(b0, poz) : b0;
        const start: Punct | undefined = b.varfuri[0]?.p;
        if (!start) continue;
        if (la && legaturaLibera(la, start, margine, p.raza)) {
          if (Math.hypot(start.x - la.x, start.y - la.y) > EPS_PUNCT) m.push({ tip: 'taiere', la: { X: start.x, Y: start.y }, avans: p.avans });
          const e = taieBucla(m, b, d, p, undefined);
          if (e) return { ok: false, motiv: e };
          la = start;
          ancora = { b, p: start };
          inapoi = [];
          continue;
        }
        const r = intra(b, inel, d, dp);
        if (r === SCURTA) { amanate.push({ b: b0, inel }); continue; }
        if (typeof r === 'string') return { ok: false, motiv: r };
        la = r;
        inelIntrare = inel;
        ancora = { b, p: r };
        inapoi = [];
      }
      const e = taieAmanate();
      if (e) return { ok: false, motiv: e };
    }
    // Ce n-a legat nimic de unde a rămas freza: mergând pe bucla tăiată (felia 3.Bt-5).
    const em = taieMergand();
    if (em) return { ok: false, motiv: em };
    // O buclă scurtă la care nu se ajunge legat de pe nicio buclă tăiată oprește programul (decizia owner-ului din 24.12, ADR
    // 0153 §2): coborârea pe ea ar fi o plonjare deghizată, oricât de mic ar fi unghiul.
    const ramasa = amanate[0];
    if (ramasa) {
      return {
        ok: false, motiv: `bucla de la ${ramasa.inel.d.toFixed(3)} mm de contur are ${lungimeBucla(ramasa.b).toFixed(3)} mm, mai puțin de `
          + `${BUCLA_COBORARE_MINIMA.toFixed(3)} mm (cât cea mai mică elice): pe ea, coborârea ar fi o plonjare, iar freza nu ajunge `
          + 'la ea de pe un inel tăiat; alege plonjarea sau o freză mai mică',
      };
    }
    m.push({ tip: 'rapida', la: { Z: p.zSigur } });
  }
  return { ok: true, miscari: m, avertismente: [...avertismente] };
}
