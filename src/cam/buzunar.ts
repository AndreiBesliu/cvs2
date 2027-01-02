import { apropiereSegmente, distantaCutii, segmenteCuCutii } from '../geom/apropiere.ts';
import { cerculArcului, inverseaza, LINIE, numarSegmente, segment, type Contur, type Punct } from '../geom/contur.ts';
import { cutieContur, largita, type Cutie } from '../geom/cutie.ts';
import { distantaLaContur, inRegiune, peArc } from '../geom/distanta.ts';
import { indexCutii, offsetRegiune } from '../geom/offset.ts';
import { offsetRegiuneTinut } from './offsetTinut.ts';
import type { Miscare } from '../ir/ir.ts';
import { COBORARE_MINIME, type Coborare } from '../model/document.ts';
import { bucataBuclei, capatBucata, incepeLa, lungimeBucla, punctLa } from './parcurgere.ts';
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
 * Cu cât sub R se taie regiunea centrului frezei când se aleg rădăcinile între care se poate lega (mm; felia 3.Bt-8, ADR 0153
 * §2): două rădăcini de la R din aceeași bucată de la R − δ sunt una. Offsetul la R desparte un canal lat exact cât freza (6,000
 * mm cu Ø6, și 6,000005), deși freza încape; la R − δ, canalul e o singură bucată, iar un gât mai îngust decât freza cu mai mult
 * de 2δ rămâne despărțit. δ e sub rotunjirea G-code-ului (0,001 mm).
 */
export const DELTA_RADACINA = 1e-4;
/**
 * Cea mai scurtă buclă pe care coboară rampa sau zigzagul (auditul din 21.12, constatarea 9; ADR 0153 §2): cercul celei mai mici
 * elice primite, 2π · 0,5 mm. Pe o buclă mai scurtă, rampa s-ar înfășura de mii de ori pe loc: o plonjare deghizată, cu sute de
 * mii de linii. Coborârea se face pe primul inel destul de lung, iar bucla scurtă se taie după, la adâncime, legată de el (de
 * unde a rămas freza sau mergând pe bucla tăiată, felia 3.Bt-5) sau, la capătul trecerii, de pe orice buclă tăiată în trecere,
 * cu freza ridicată și coborâtă pe drumul ei (felia 3.Bt-6), mereu doar de pe o buclă a aceleiași rădăcini (felia 3.Bt-7); una
 * la care nu se ajunge legat de pe nicio buclă tăiată a rădăcinii ei oprește programul (decizia owner-ului din 24.12): pe ea,
 * coborârea ar fi o plonjare.
 */
export const BUCLA_COBORARE_MINIMA = 2 * Math.PI * COBORARE_MINIME.raza;
/** Semnul lui `intra`: bucla e prea scurtă pentru coborâre, deci se taie după, legată de pe o buclă tăiată (ADR 0153 §2). */
const SCURTA = Symbol('bucla scurtă');
/**
 * Căutarea punctului de pe bucla tăiată de unde se leagă o buclă amânată (ADR 0153 §2). Mergând pe bucla pe care e freza
 * (felia 3.Bt-5): n = min(`PUNCTE_PE_BUCLA_MAXIM`, max(`PUNCTE_PE_BUCLA_MINIM`, ⌈P / `PAS_PE_BUCLA`⌉)) puncte la distanțe
 * egale pe bucla de lungime P, deci la P / n unul de altul: P / 16 sub 8 mm, cel mult 0,5 mm de la 8 la 500 mm, P / 1000 peste
 * 500 mm. Între ultimul punct de unde legătura nu e liberă și primul de unde e, înjumătățirea până la `EPS_PE_BUCLA` mm: primul
 * punct, în sensul tăierii, de unde freza leagă bucla. Pe o buclă mai lungă de 500 mm, o fereastră mai îngustă decât P / 1000
 * poate scăpa aici; una de cel puțin `PAS_PE_BUCLA` mm o prinde căutarea de la capătul trecerii (felia 3.Bt-6, `puncteDeCautare`),
 * cu n = max(16, ⌈P / 0,5⌉) puncte, deci la cel mult 0,5 mm (P / 16 sub 8 mm), fără plafon, pe fiecare buclă tăiată.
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
 * Cât e regiunea unui buzunar față de desenul lui, pentru sfatul refuzului (ca `NivelCanal` al canalelor): desenul mutat cu
 * `delta` (spre exterior, pozitiv), deci un șanț lat de w aici e lat de w − 2·delta în desen; `unde` numește nivelul.
 */
export type DesenSant = { readonly delta: number; readonly unde?: string };

/**
 * Refuzul regiunii de la R, pe înțeles: un șanț lat exact cât freza (o coroană de 6,000 mm cu Ø6, sau un canal închis de ambele
 * părți de regiunea frezei, atinsă prin el) dă la R o regiune de grosime zero, pe care offsetul o refuză („se atinge singur”, și la
 * a doua încercare). Dacă la R + 0,001 mm regiunea iese (sau freza nu mai încape), șanțul e de vină, iar refuzul spune ce e de
 * făcut (recenziile lui 3.Bt-13, felia 3.Bt-14); altfel rămâne al offsetului. Lățimea de la care se taie o spune doar când
 * conturul e buzunarul desenat, sau desenul mutat cu o lățime știută (`desen`, din lucrare); altfel (fundul plat al unui V-carve,
 * al teșirii sau al pernei: desenul decalat) sfatul rămâne fără cifră (recenziile lui 3.Bt-14, felia 3.Bt-15: pe fundul plat al
 * unui V-carve, „cel puțin 6,001 mm” era fals, iar „al buzunarului” nu era al lui). Tăierea lui e altă decizie (ADR 0153, „Ce
 * rămâne”).
 */
export function refuzLaRaza(contur: Contur, insule: readonly Contur[], raza: number, motiv: string, desen?: DesenSant): string {
  const x = offsetRegiune(contur, insule, -(raza + 0.001));
  if (!x.ok && !x.motiv.startsWith('scula nu încape')) return motiv;
  if (!desen) return `un șanț lat exact cât freza (Ø${2 * raza}) nu se poate tăia: lărgește-l în desen sau alege o freză mai mică`;
  const latime = Math.max(0.001, 2 * raza + 0.001 - 2 * desen.delta);
  return `un șanț al buzunarului${desen.unde ? ` ${desen.unde}` : ''} e lat exact cât freza (Ø${2 * raza}): nu se poate tăia; `
    + `lărgește-l în desen la cel puțin ${latime.toFixed(3)} mm sau alege o freză mai mică`;
}

/**
 * Inelele buzunarului, ca arbore: rădăcinile la d = R (câte una pe fiecare bucată în care încape freza), iar fiecare inel
 * la d_k + s stă în cel de la d_k care îl cuprinde: regiunea de la d_k + s e în cea de la d_k, deci fiecare bucată a ei e
 * într-o singură bucată de dinainte. `insule`: contururile închise din buzunar, care nu se ating (le judecă lucrarea).
 * `numar` numără buclele. `desen`: cât e conturul față de desen, pentru sfatul refuzului (`refuzLaRaza`).
 */
export function ineleBuzunar(contur: Contur, raza: number, pasLateral: number, insule: readonly Contur[] = [], desen?: DesenSant): RezultatInele {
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
    // Prima regiune (la R, rădăcinile) o cer și canalele cât freza și zona frezei dinainte a celei de rest: ținută (felia 3.Bt-12).
    let o = k === 0 ? offsetRegiuneTinut(contur, insule, -d) : offsetRegiune(contur, insule, -d);
    // Pe un prag de topologie, inelul puțin mai aproape de contur (`APROPIERI`); peretele (k = 0) nu, ca la profil: acolo
    // freza ar intra în perete.
    for (const a of APROPIERI) {
      if (o.ok || nuIncape(o) || k === 0 || a >= pasLateral / 2) break;
      const x = offsetRegiune(contur, insule, -(d - a));
      if (x.ok) { o = x; d -= a; }
    }
    // Freza nu mai încape: inelele s-au terminat (la k = 0, buzunarul e prea îngust).
    if (nuIncape(o)) break;
    if (!o.ok) {
      const motiv = `inelul la ${d.toFixed(3)} mm de contur: ${o.motiv}`;
      return { ok: false, motiv: k === 0 ? refuzLaRaza(contur, insule, raza, motiv, desen) : motiv };
    }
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

/**
 * Marginea buzunarului (conturul și insulele), cu cutiile lor și segmentele lor indexate, calculate o dată pentru toate
 * legăturile unui traseu (felia 3.Bt-6: `apropiereContururi` făcea indexul conturului la fiecare legătură, iar pe un contur cu
 * mii de segmente legăturile căutate erau cea mai mare parte din timp; felia 3.Bt-7: și liniile paralele, `traseuParalel`, care
 * chemau `legaturaInBuzunar` la fiecare capăt candidat).
 */
export type Margine = ReadonlyArray<{
  readonly c: Contur; readonly cutie: Cutie;
  readonly segmente: ReturnType<typeof segmenteCuCutii>; readonly index: ReturnType<typeof indexCutii>;
}>;

export function marginea(contur: Contur, insule: readonly Contur[]): Margine {
  return [contur, ...insule].map((c) => {
    const segmente = segmenteCuCutii(c);
    return { c, cutie: cutieContur(c), segmente, index: indexCutii(segmente.map((x) => x.cutie)) };
  });
}

/** `legaturaInBuzunar`, pe marginea calculată o dată (`marginea`): același răspuns. */
export function legaturaLibera(a: Punct, b: Punct, margine: Margine, raza: number): boolean {
  const drum: Contur = { inchis: false, varfuri: [{ p: a, s: LINIE }, { p: b, s: LINIE }] };
  const prag = raza - EPS_LEGATURA;
  // Distanța la margine, întâi (ieftină, cu indexul): aceeași judecată ca `apropiereContururi(drum, c, prag).distanta >= prag`,
  // pe segmentele din cutia drumului lărgită cu pragul (oricare mai aproape decât pragul e printre ele).
  const cd = cutieContur(drum);
  const ds = segmenteCuCutii(drum)[0];
  if (!ds) return false;
  for (const x of margine) {
    if (distantaCutii(cd, x.cutie) >= prag) continue;
    let aproape = false;
    x.index.vizita(largita(ds.cutie, prag), (j) => {
      const y = x.segmente[j];
      if (!aproape && y && apropiereSegmente(ds.s, y.s).distanta < prag) aproape = true;
    });
    if (aproape) return false;
  }
  // Par-impar pe toată marginea: un contur a cărui cutie nu cuprinde mijlocul nu-l cuprinde nici el.
  const m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  let inBuzunar = false;
  for (const x of margine) {
    if (m.x >= x.cutie.minX && m.x <= x.cutie.maxX && m.y >= x.cutie.minY && m.y <= x.cutie.maxY && inRegiune(m, [x.c])) inBuzunar = !inBuzunar;
  }
  return inBuzunar;
}

/**
 * O legătură a unei bucle amânate de pe bucla tăiată (felia 3.Bt-5): `drum`, bucata buclei tăiate de la punctul în care e
 * freza până la Q (capătul ei), în sensul tăierii; bucla amânată, pornită din punctul ei cel mai apropiat de Q (`start`).
 */
type LegareDePeBucla = { readonly drum: Contur; readonly q: Punct; readonly b: Contur; readonly start: Punct };

/**
 * De la punctul q, legătura dreaptă până la punctul buclei `tinta` cel mai apropiat de q e liberă (`legaturaLibera`, ca între
 * inele)? Bucla, pornită din acel punct, și punctul.
 */
function legaturaDin(q: Punct, tinta: Contur, margine: Margine, raza: number): { readonly b: Contur; readonly start: Punct } | null {
  const b = incepeLa(tinta, celMaiApropiat(tinta, q).s);
  const start = b.varfuri[0]?.p;
  return start && legaturaLibera(q, start, margine, raza) ? { b, start } : null;
}

/**
 * Punctele buclei închise b pe care se caută Q la capătul trecerii (felia 3.Bt-6, `cautaLegareaDeSus`): n = max(16, ⌈P / 0,5⌉)
 * la distanțe egale de la vârful 0, deci la cel mult `PAS_PE_BUCLA` mm unul de altul (P / 16 sub 8 mm), fără plafon: o fereastră
 * de cel puțin 0,5 mm de unde se vede bucla amânată are mereu un punct în ea, oricât de lungă ar fi bucla.
 */
export function puncteDeCautare(b: Contur): Punct[] {
  const P = lungimeBucla(b), capat = capatBucata(b);
  const n = Math.max(PUNCTE_PE_BUCLA_MINIM, Math.ceil(P / PAS_PE_BUCLA));
  return Array.from({ length: n }, (_, i) => capat((P * i) / n));
}

/**
 * Rădăcinile între care se poate lega (felia 3.Bt-8, ADR 0153 §2): pentru fiecare rădăcină din arbore (bucata de la d = R),
 * prima rădăcină din `radacini` care stă în aceeași bucată a regiunii de la R − δ (`DELTA_RADACINA`). Cu o singură rădăcină,
 * fără offset; dacă offsetul nu se poate face, fiecare rădăcină e a ei.
 */
export function grupeRadacini(contur: Contur, insule: readonly Contur[], raza: number, radacini: readonly InelBuzunar[]): ReadonlyMap<InelBuzunar, InelBuzunar> {
  const g = new Map<InelBuzunar, InelBuzunar>();
  for (const x of radacini) g.set(x, x);
  if (radacini.length < 2) return g;
  const o = offsetRegiune(contur, insule, -(raza - DELTA_RADACINA));
  if (!o.ok) return g;
  const primul = new Map<number, InelBuzunar>();
  for (const x of radacini) {
    const q = x.bucle[0]?.varfuri[0]?.p;
    const i = q ? o.regiuni.findIndex((r) => inRegiune(q, [r.exterior, ...r.gauri])) : -1;
    if (i < 0) continue;
    const r = primul.get(i);
    if (r) g.set(x, r);
    else primul.set(i, x);
  }
  return g;
}

/** Cutia fiecărei bucle cerute de `cautaLegareaDeSus`, ținută cât trăiește bucla (buclele nu se schimbă după `ineleBuzunar`). */
const cutiiBucle = new WeakMap<Contur, Cutie>();
const cutiaBuclei = (b: Contur): Cutie => {
  let c = cutiiBucle.get(b);
  if (!c) { c = cutieContur(b); cutiiBucle.set(b, c); }
  return c;
};

/**
 * Legarea de sus (felia 3.Bt-6): de pe ce buclă dintre `candidati` (buclele tăiate în trecere ale rădăcinii buclei amânate x,
 * felia 3.Bt-7) se leagă x. Buclele, de la cea mai apropiată de x (cutiile; la egalitate, în ordinea dată), iar pe fiecare
 * buclă punctele ei (`puncte`, de obicei `puncteDeCautare`), de la cel mai apropiat de mijlocul cutiei lui x: primul Q de unde
 * legătura până la punctul lui x cel mai apropiat de Q e liberă (`legaturaDin`). `k`: indicele buclei lui Q în `candidati`.
 */
export function cautaLegareaDeSus(x: Contur, candidati: readonly Contur[], puncte: (b: Contur) => readonly Punct[], margine: Margine, raza: number):
  { readonly k: number; readonly q: Punct; readonly b: Contur; readonly start: Punct } | null {
  const cx = cutiaBuclei(x);
  const centru = { x: (cx.minX + cx.maxX) / 2, y: (cx.minY + cx.maxY) / 2 };
  const ordine = candidati.map((c, k) => ({ k, dc: distantaCutii(cutiaBuclei(c), cx) })).sort((u, v) => u.dc - v.dc);
  for (const { k } of ordine) {
    const pe = puncte(candidati[k]!).map((q) => ({ q, dd: Math.hypot(q.x - centru.x, q.y - centru.y) })).sort((a, b) => a.dd - b.dd);
    for (const { q } of pe) {
      const h = legaturaDin(q, x, margine, raza);
      if (h) return { k, q, ...h };
    }
  }
  return null;
}

export type ParametriBuzunar = ParametriTraseu & {
  readonly sens: Sens;
  /** Raza frezei (mm). */
  readonly raza: number;
  /** Adâncimile trecerilor (`adancimiTreceri`), în ordine. */
  readonly adancimi: readonly number[];
  /**
   * De unde începe materialul (mm sub față; lipsă = 0): prima trecere coboară cu avansul de plonjare până acolo, apoi cu coborârea
   * cerută. Deschiderea de sub umărul incrustației în trepte pornește de la d (deasupra, nivelul de sus e scos; felia 3.Bt-9).
   */
  readonly adancimeStart?: number;
  /** Coborârea la fiecare intrare (ADR 0076); lipsă = plonjarea dreaptă. */
  readonly coborare?: Coborare;
};

/** Traseul buzunarului și ce n-a putut face fără să fie o greșeală (elicea care nu încape, ADR 0076 §4). */
export type RezultatBuzunar =
  | { readonly ok: true; readonly miscari: readonly Miscare[]; readonly avertismente: readonly string[] }
  | { readonly ok: false; readonly motiv: string };

/** Două puncte mai apropiate de atât (mm) sunt același: legătura lipsește. */
const EPS_PUNCT = 1e-9;
/** O coordonată în mesaje, la 0,001 mm (fără „-0.000”). */
const mm = (v: number): string => (Math.abs(v) < 0.0005 ? 0 : v).toFixed(3);
/** Două bucle rămase la mai puțin de atât (mm) pe X sunt la fel de „din stânga” în refuz: decide Y (felia 3.Bt-7). */
const TOL_LOC = 1e-6;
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
  const start = p.adancimeStart ?? 0;
  const d1 = p.adancimi[0];
  if (d1 !== undefined && !(start >= 0 && start < d1)) {
    return { ok: false, motiv: `adâncimea de pornire (${start} mm) trebuie să fie între 0 și prima trecere (${d1} mm)` };
  }
  // Cea mai mare coborâre dintre treceri (felia 3.Bt-9, ADR 0153 §4): rampa, zigzagul și elicea iau lungimea pentru ea pe fiecare
  // trecere, deci fiecare trecere are, mutare cu mutare, același drum în plan (doar Z-ul diferă). Așa, o mutare a trecerii k trece
  // pe unde a trecut aceeași mutare a trecerii k − 1, care a lăsat acolo cel mult −d_{k−1}: nicio mutare nu scoate mai mult decât
  // coborârea trecerii ei, nici printr-un culoar pe care nu-l acoperă niciun inel (canalul cât freza, legat la R − δ). Cu treceri
  // egale (`adancimiTreceri`), aceeași lungime ca înainte; cu una mai mică decât cea mai mare, panta iese mai mică decât unghiul.
  const lungimePe = p.adancimi.reduce((a, d, k) => Math.max(a, d - (k === 0 ? start : p.adancimi[k - 1]!)), 0);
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
    if (cob.fel === 'zigzag') return scurta ? SCURTA : pun(intrareZigzag(b, dp, d, cob.unghi, cob.lungime, p, lungimePe));
    if (cob.fel === 'elice') {
      if (!centre.has(inel)) centre.set(inel, centruElice(inel, p.raza, cob.raza));
      const c = centre.get(inel);
      if (c) {
        // Punctul buclei cel mai apropiat de centru: acolo duce raza pe care se termină elicea, apoi bucla pornește din el.
        const q = celMaiApropiat(b, c);
        const qp = punctLa(b, q.s)?.p;
        const e = qp ? intrareElice(c, cob.raza, qp, dp, d, cob.unghi, p.sens === 'urcare', p, lungimePe) : 'bucla n-are lungime';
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
    return pun(intrareRampa(b, dp, d, cob.unghi, p, lungimePe));
  };
  // Rădăcina fiecărui inel, pentru legături: bucata de la d = R în care stă (felia 3.Bt-6), iar rădăcinile din aceeași bucată de
  // la R − δ sunt una (`grupeRadacini`, felia 3.Bt-8). O buclă amânată se leagă doar de pe o buclă a rădăcinii ei, iar un inel
  // doar dintr-o legătură în rădăcina lui (felia 3.Bt-7, ADR 0153 §2, a șasea recenzie): o legătură liberă între două rădăcini ar
  // trece printr-un gât mai îngust decât freza, pe un culoar de cel mult 2ε, găsit din noroc, ca un șanț plin.
  const parinte = new Map<InelBuzunar, InelBuzunar>();
  for (const x of inele) for (const c of x.copii) parinte.set(c, x);
  let grupe: ReadonlyMap<InelBuzunar, InelBuzunar> | null = null;
  const radacini = new Map<InelBuzunar, InelBuzunar>();
  const radacina = (x: InelBuzunar): InelBuzunar => {
    let r = radacini.get(x);
    if (r) return r;
    r = x;
    for (let q = parinte.get(r); q; q = parinte.get(r)) r = q;
    grupe ??= grupeRadacini(contur, insule, p.raza, inele.filter((y) => !parinte.has(y)));
    r = grupe.get(r) ?? r;
    radacini.set(x, r);
    return r;
  };
  // Punctele fiecărei bucle tăiate (`puncteDeCautare`), ținute între treceri.
  const puncteBucla = new Map<Contur, readonly Punct[]>();
  const puncte = (b: Contur): readonly Punct[] => {
    let r = puncteBucla.get(b);
    if (!r) { r = puncteDeCautare(b); puncteBucla.set(b, r); }
    return r;
  };
  /** O buclă a trecerii, cu bucata ei și rădăcina bucății. */
  type BuclaTrecerii = { readonly b: Contur; readonly inel: InelBuzunar; readonly r: InelBuzunar };
  for (const [kp, d] of p.adancimi.entries()) {
    const dp = kp === 0 ? start : (p.adancimi[kp - 1] ?? start);
    let la: Punct | null = null;
    // Buclele prea scurte pentru coborâre (ADR 0153 §2), cu bucata lor, și inelul pe care a coborât freza la trecerea asta.
    const amanate: BuclaTrecerii[] = [];
    let inelIntrare: InelBuzunar | null = null;
    // Rădăcina buclei pe care e freza (felia 3.Bt-7): de unde a rămas, freza leagă doar bucle amânate ale ei.
    let laR: InelBuzunar | null = null;
    // Bucla-ancoră (felia 3.Bt-5): ultima buclă pe care freza a coborât sau la care a ajuns legată de pe alta, nu amânată,
    // tăiată deja la adâncime, punctul în care a lăsat-o și rădăcina ei. `inapoi`: originile legăturilor spre buclele amânate de
    // după, în ordine; pe ele, în sens invers, freza se poate întoarce pe ancoră (sunt tăiate deja, la adâncime).
    let ancora: { readonly b: Contur; readonly p: Punct; readonly r: InelBuzunar } | null = null;
    let inapoi: Punct[] = [];
    // Buclele tăiate la adâncime în trecerea asta (felia 3.Bt-6), cu bucata lor, în sensul tăierii: de pe oricare dintre ele, din
    // aceeași rădăcină, se poate lega, la capătul trecerii, o buclă amânată rămasă (`taieDeSus`).
    const taiate: BuclaTrecerii[] = [];
    const textLegata = (x: BuclaTrecerii): string =>
      `bucla de la ${x.inel.d.toFixed(3)} mm de contur are ${lungimeBucla(x.b).toFixed(3)} mm, mai puțin de `
      + `${BUCLA_COBORARE_MINIMA.toFixed(3)} mm: coborârea se face pe inelul de la ${(inelIntrare ?? x.inel).d.toFixed(3)} mm, `
      + 'iar bucla se taie după, la adâncime';
    /**
     * Buclele amânate ale rădăcinii pe care e freza, la care se ajunge de unde e ea, la adâncime, în linie dreaptă prin buzunar:
     * tăiate acum.
     */
    const taieAmanate = (): string | null => {
      for (let k = 0; k < amanate.length && la;) {
        const x = amanate[k]!;
        if (x.r !== laR) { k++; continue; }
        const q = celMaiApropiat(x.b, la);
        const b = incepeLa(x.b, q.s);
        const start = b.varfuri[0]?.p;
        if (!start || !legaturaLibera(la, start, margine, p.raza)) { k++; continue; }
        if (Math.hypot(start.x - la.x, start.y - la.y) > EPS_PUNCT) m.push({ tip: 'taiere', la: { X: start.x, Y: start.y }, avans: p.avans });
        const e = taieBucla(m, b, d, p, undefined);
        if (e) return e;
        avertismente.add(textLegata(x));
        taiate.push(x);
        if (ancora) inapoi.push(la);
        la = start;
        amanate.splice(k, 1);
      }
      return null;
    };
    /**
     * Buclele amânate rămase ale rădăcinii ancorei, la care nu se ajunge legat de unde e freza (felia 3.Bt-5, ADR 0153 §2): freza
     * se întoarce pe legăturile pe care a venit până pe bucla-ancoră, merge pe ea în sensul tăierii până la primul punct de unde
     * legătura spre una dintre ele e liberă (`legaturaDin`) și o leagă de acolo; apoi, de pe ea, celelalte (`taieAmanate`).
     * Bucla-ancoră și legăturile sunt tăiate deja la adâncime: drumul pe ele nu scoate material nou. Fără bucle amânate ale
     * rădăcinii ancorei, nimic de căutat (felia 3.Bt-7: căutarea pe cele până la 1 000 de puncte ale ancorei, cu buclele din alte
     * rădăcini, costa ~N² după fiecare legare de sus).
     */
    const taieMergand = (): string | null => {
      while (ancora && la && amanate.some((x) => x.r === ancora!.r)) {
        const c0 = incepeLa(ancora.b, celMaiApropiat(ancora.b, ancora.p).s);
        const P = lungimeBucla(c0);
        const n = Math.min(PUNCTE_PE_BUCLA_MAXIM, Math.max(PUNCTE_PE_BUCLA_MINIM, Math.ceil(P / PAS_PE_BUCLA)));
        // Q la s mm pe bucla-ancoră: capătul bucății `bucataBuclei(c0, 0, s)`, fără s-o construiască la fiecare punct.
        const capat = capatBucata(c0);
        let gasit: { readonly k: number; readonly g: LegareDePeBucla } | null = null;
        for (let i = 0; i < n && !gasit; i++) {
          for (const [k, x] of amanate.entries()) {
            if (x.r !== ancora.r || !legaturaDin(capat((P * i) / n), x.b, margine, p.raza)) continue;
            // Între punctul de dinainte (de unde nu se leagă nicio buclă rămasă) și acesta, primul de unde se leagă.
            let sQ = (P * i) / n;
            for (let lo = (P * (i - 1)) / n, hi = sQ; i > 0 && hi - lo > EPS_PE_BUCLA;) {
              const mij = (lo + hi) / 2;
              if (legaturaDin(capat(mij), x.b, margine, p.raza)) { sQ = mij; hi = mij; } else lo = mij;
            }
            const drum = bucataBuclei(c0, 0, sQ);
            const q = drum.varfuri[drum.varfuri.length - 1]?.p;
            const h = q ? legaturaDin(q, x.b, margine, p.raza) : null;
            if (!q || !h) continue;
            gasit = { k, g: { drum, q, ...h } };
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
        taiate.push(x);
        ancora = { b: ancora.b, p: g.q, r: ancora.r };
        inapoi = [g.q];
        la = g.start;
        laR = x.r;
        amanate.splice(k, 1);
        e = taieAmanate();
        if (e) return e;
      }
      return null;
    };
    /**
     * Buclele amânate pe care nu le-a legat nici bucla-ancoră (felia 3.Bt-6, ADR 0153 §2, a cincea recenzie): fiecare se leagă de
     * pe oricare buclă tăiată în trecere a rădăcinii ei de pe care se vede (`cautaLegareaDeSus`). Freza se ridică la Z-ul de
     * siguranță, vine deasupra punctului Q al acelei bucle și coboară acolo până la adâncime, cu avansul de plonjare: Q e pe drumul
     * tăiat deja la −d, deci coborârea nu atinge lemn. Apoi legătura liberă, bucla, iar de pe ea celelalte (`taieAmanate`, apoi
     * `taieMergand`, cu bucla lui Q ca ancoră). O buclă legată poate face să se vadă alta: căutarea se reia de la prima rămasă.
     */
    const taieDeSus = (): string | null => {
      for (let k = 0; k < amanate.length;) {
        const x = amanate[k]!;
        const sursa = taiate.filter((t) => t.r === x.r);
        const h = cautaLegareaDeSus(x.b, sursa.map((t) => t.b), puncte, margine, p.raza);
        const g = h ? { de: sursa[h.k]!, q: h.q, b: h.b, start: h.start } : null;
        if (!g) { k++; continue; }
        m.push({ tip: 'rapida', la: { Z: p.zSigur } });
        m.push({ tip: 'rapida', la: { X: g.q.x, Y: g.q.y } });
        m.push({ tip: 'taiere', la: { Z: -d }, avans: p.avansPlonjare });
        if (Math.hypot(g.start.x - g.q.x, g.start.y - g.q.y) > EPS_PUNCT) m.push({ tip: 'taiere', la: { X: g.start.x, Y: g.start.y }, avans: p.avans });
        let e = taieBucla(m, g.b, d, p, undefined);
        if (e) return e;
        avertismente.add(`bucla de la ${x.inel.d.toFixed(3)} mm de contur are ${lungimeBucla(x.b).toFixed(3)} mm, mai puțin de `
          + `${BUCLA_COBORARE_MINIMA.toFixed(3)} mm: se taie după, la adâncime, legată de pe inelul de la ${g.de.inel.d.toFixed(3)} mm, `
          + 'tăiat deja (freza se ridică și coboară pe drumul lui)');
        taiate.push(x);
        amanate.splice(k, 1);
        ancora = { b: g.de.b, p: g.q, r: x.r };
        inapoi = [g.q];
        la = g.start;
        laR = x.r;
        e = taieAmanate() ?? taieMergand();
        if (e) return e;
        k = 0;
      }
      return null;
    };
    for (const [ic, bucle] of componente.entries()) {
      const inel = inele[ic];
      if (!inel) continue;
      const rad = radacina(inel);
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
        // Legată de unde a rămas freza doar din aceeași rădăcină (felia 3.Bt-7): între rădăcini, o legătură liberă ar trece printr-un
        // gât mai îngust decât freza; acolo bucla e o intrare (iar una scurtă se amână).
        if (la && laR === rad && legaturaLibera(la, start, margine, p.raza)) {
          if (Math.hypot(start.x - la.x, start.y - la.y) > EPS_PUNCT) m.push({ tip: 'taiere', la: { X: start.x, Y: start.y }, avans: p.avans });
          const e = taieBucla(m, b, d, p, undefined);
          if (e) return { ok: false, motiv: e };
          la = start;
          ancora = { b, p: start, r: rad };
          inapoi = [];
          taiate.push({ b: b0, inel, r: rad });
          continue;
        }
        const r = intra(b, inel, d, dp);
        if (r === SCURTA) { amanate.push({ b: b0, inel, r: rad }); continue; }
        if (typeof r === 'string') return { ok: false, motiv: r };
        la = r;
        laR = rad;
        inelIntrare = inel;
        ancora = { b, p: r, r: rad };
        inapoi = [];
        taiate.push({ b: b0, inel, r: rad });
      }
      const e = taieAmanate();
      if (e) return { ok: false, motiv: e };
    }
    // Ce n-a legat nimic de unde a rămas freza: mergând pe bucla tăiată (felia 3.Bt-5), apoi de pe oricare buclă tăiată în
    // trecere (felia 3.Bt-6).
    const em = taieMergand() ?? taieDeSus();
    if (em) return { ok: false, motiv: em };
    // O buclă scurtă la care nu se ajunge legat de pe nicio buclă tăiată a rădăcinii ei oprește programul (decizia owner-ului din
    // 24.12, ADR 0153 §2): coborârea pe ea ar fi o plonjare deghizată, oricât de mic ar fi unghiul. Refuzul spune și unde e:
    // mijlocul cutiei buclei, iar dintre mai multe, cea mai din stânga, apoi cea mai de jos, cu `TOL_LOC` (felia 3.Bt-7: doi lobi
    // aliniați pe hârtie diferă la x cu ~5e-16 după offset), aceeași oricare ar fi vârful de pornire. Coordonatele, despărțite de
    // „;”: în română, virgula zecimală (`motivPeInteles`) le-ar amesteca cu despărțitorul.
    if (amanate.length > 0) {
      const unde = amanate.map((x) => ({ x, c: cutieContur(x.b) })).map(({ x, c }) => ({ x, cx: (c.minX + c.maxX) / 2, cy: (c.minY + c.maxY) / 2 }));
      const stanga = Math.min(...unde.map((u) => u.cx));
      const { x: ramasa, cx, cy } = unde.filter((u) => u.cx <= stanga + TOL_LOC).reduce((a, u) => (u.cy < a.cy ? u : a));
      return {
        ok: false, motiv: `bucla de la ${ramasa.inel.d.toFixed(3)} mm de contur, lângă (${mm(cx)}; ${mm(cy)}), are ${lungimeBucla(ramasa.b).toFixed(3)} mm, `
          + `mai puțin de ${BUCLA_COBORARE_MINIMA.toFixed(3)} mm (cât cea mai mică elice): pe ea, coborârea ar fi o plonjare, iar freza nu `
          + 'ajunge la ea de pe niciun inel tăiat; alege plonjarea sau o freză mai mică',
      };
    }
    m.push({ tip: 'rapida', la: { Z: p.zSigur } });
  }
  return { ok: true, miscari: m, avertismente: [...avertismente] };
}
