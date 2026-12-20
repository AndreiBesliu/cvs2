/**
 * Chenarul vectorial (ADR 0187, felia 10.8↑a-1), pur: un motiv de latură repetat de-a lungul unui contur, umplut exact pe
 * fiecare latură dintre colțuri, cu un motiv de colț (opțional) la colțuri.
 *
 * - **Laturile:** conturul se rupe în colțurile lui (vârfurile unde tangenta se rotește cu peste `unghiColt` grade); un contur
 *   închis fără colțuri e o singură latură, fără cusătură. Pe o cale deschisă, capetele nu sunt colțuri.
 * - **Partea:** conturul se parcurge așa încât partea aleasă să fie mereu în stânga (închis: înăuntru = sens trigonometric,
 *   în afară = invers; deschis: înăuntru = stânga, în afară = dreapta, deci calea întoarsă); așa motivul nu iese oglindit.
 *   Baza motivului (marginea lui de jos) stă pe contur, depărtată cu `decalaj`; la „centru”, mijlocul lui pe înălțime.
 * - **Numărul pe latură:** `intins`, cel mai apropiat număr întreg, cu motivele întinse sau strânse pe lungime ca să umple
 *   latura exact (cel mult ±50 %); `latime`, lățimea păstrată, cu golul împărțit egal (jumătate la fiecare capăt al motivului);
 *   `ales`, numărul dat, întinse ca la `intins`.
 * - **Îndoit** (implicit): fiecare motiv trece prin harta pe normală a laturii, P = C(u) + v · n(u), cu u pe lungime și v pe
 *   înălțime; ∂P/∂x = s · (1 − v · κ) · T, ∂P/∂y = n. Unde 1 − v · κ ajunge la 0 (raza de curbură cât înălțimea, pe partea
 *   dinăuntru a curbei), coloanele s-ar încrucișa: refuz (`pliu`). **Rigid:** motivul se rotește după tangenta din mijlocul
 *   lui și se întinde pe lungime cu același factor.
 * - **Colțurile:** motivul de colț e desenat pentru un colț drept: la 90° stă ca latura de dinainte (susul pe normala ei), la
 *   alt unghi φ rotit cu (φ ∓ 90°) / 2, deci diagonala lui rămâne pe bisectoare; centrul, la `decalaj` + jumătate din
 *   înălțimea lui de ambele laturi (la „centru”, în vârf); laturile pornesc de la marginea lui (proiecția cutiei lui pe
 *   latură, dacă intră peste ea).
 *   Fără motiv de colț, laturile se întâlnesc în colț (tăierea pe bisectoare vine în 10.8↑a-2).
 *
 * Curbele ies prin `anvelopaContur` (linii și cubice Hermite sub toleranță), deci rigidul și colțurile, prin hărți afine.
 */
import { arieCuSemn, inverseaza, numarSegmente, segment, type Contur, type Punct } from '../geom/contur.ts';
import { cutieContur, type Cutie } from '../geom/cutie.ts';
import type { Seg } from '../geom/segPunct.ts';
import { anvelopaContur, curburaPe, ghidDinSegmente, laLungime, lungimiImbinari, tangentaCapat, type Ghid, type Harta, type StareAnvelopa } from './anvelopa.ts';
import type { VarfDoc } from './document.ts';

export type FormaChenar = 'indoit' | 'rigid';
export type NumarChenar = { readonly fel: 'intins' } | { readonly fel: 'latime' } | { readonly fel: 'ales'; readonly n: number };
/** Pe o cale deschisă, `inauntru` e stânga (în sensul căii), `afara` dreapta. */
export type ParteChenar = 'centru' | 'inauntru' | 'afara';

export type OptiuniChenar = {
  readonly forma: FormaChenar;
  readonly numar: NumarChenar;
  readonly parte: ParteChenar;
  /** Distanța bazei motivului de contur (mm, ≥ 0). */
  readonly decalaj: number;
  /** Peste câte grade se rotește tangenta într-un vârf ca vârful să fie colț (0 < unghi < 180). */
  readonly unghiColt: number;
  /** Abaterea curbelor ieșite față de harta exactă (mm). */
  readonly toleranta: number;
};

export const OPTIUNI_CHENAR: OptiuniChenar = { forma: 'indoit', numar: { fel: 'intins' }, parte: 'afara', decalaj: 0, unghiColt: 30, toleranta: 0.01 };

/** Cel mult atâtea motive (de latură și de colț) într-un chenar; peste, refuz (`prea-multe`). */
export const MOTIVE_MAXIME = 5000;
/** Cât se poate întinde sau strânge un motiv pe lungime (`intins`, `ales`): factorul în [1 − x, 1 + x]. */
export const INTINDERE_MAXIMA = 0.5;
/** Cel mult atâtea motive cerute pe o latură (`ales`). */
export const NUMAR_MAXIM = 1000;

/**
 * De ce chenarul nu se poate face: conturul gol sau fără lungime (`contur`); motivul gol sau fără lățime (`motiv`); o latură
 * mai scurtă decât un motiv, cu lățimea păstrată (`motiv-lat`); motivele ar trebui întinse peste ±50 % (`intindere`); un număr
 * cerut greșit (`numar`); coloanele s-ar încrucișa pe o curbă strânsă (`pliu`); cu motivul îndoit, un vârf al conturului sub
 * unghiul colțurilor ar lăsa un gol sau o suprapunere peste toleranță (`varf`: coboară unghiul colțurilor, ca vârful să fie
 * colț, sau alege rigid); motivele de colț nu lasă loc laturii dintre
 * ele, sau colțul se întoarce pe sine (`colt`); prea multe motive sau segmente (`prea-multe`); opțiunile greșite (`optiuni`).
 */
export type MotivChenar = 'contur' | 'motiv' | 'motiv-lat' | 'intindere' | 'numar' | 'pliu' | 'varf' | 'colt' | 'prea-multe' | 'optiuni';

export type FormaIesita = { readonly inchis: boolean; readonly varfuri: VarfDoc[] };

export type RezultatChenar =
  | {
    readonly ok: true;
    /** Motivele de latură, câte o listă de forme pe motiv (formele motivului, în ordinea lor), latură cu latură. */
    readonly laturi: ReadonlyArray<ReadonlyArray<readonly FormaIesita[]>>;
    /** Motivele de colț, câte o listă de forme pe colț. */
    readonly colturi: ReadonlyArray<readonly FormaIesita[]>;
    /** Câte motive pe fiecare latură și factorul lor pe lungime. */
    readonly numere: ReadonlyArray<{ readonly n: number; readonly s: number; readonly lungime: number }>;
    readonly abatere: number;
  }
  | { readonly ok: false; readonly motiv: MotivChenar };

type P = Punct;
const dot = (a: P, b: P): number => a.x * b.x + a.y * b.y;
const cruce = (a: P, b: P): number => a.x * b.y - a.y * b.x;
const unit = (a: P): P => { const l = Math.hypot(a.x, a.y); return l > 0 ? { x: a.x / l, y: a.y / l } : { x: 1, y: 0 }; };

function cutieForme(forme: readonly Contur[]): Cutie | null {
  let k: Cutie | null = null;
  for (const c of forme) {
    if (numarSegmente(c) === 0 && c.varfuri.length < 2) continue;
    const q = cutieContur(c);
    k = k ? { minX: Math.min(k.minX, q.minX), minY: Math.min(k.minY, q.minY), maxX: Math.max(k.maxX, q.maxX), maxY: Math.max(k.maxY, q.maxY) } : q;
  }
  return k;
}

/** Conturul parcurs cu partea aleasă în stânga. */
function orientat(c: Contur, parte: ParteChenar): Contur {
  if (c.inchis) {
    const a = arieCuSemn(c);
    if (parte === 'inauntru') return a < 0 ? inverseaza(c) : c;
    // La „centru”, ca în afară: decalajul pozitiv depărtează motivul spre exterior, oricum ar fi desenat conturul.
    return a > 0 ? inverseaza(c) : c;
  }
  return parte === 'afara' ? inverseaza(c) : c;
}

type Colt = { readonly varf: number; readonly ti: P; readonly to: P };

function colturi(c: Contur, segs: readonly Seg[], unghi: number): Colt[] {
  const m = segs.length, rez: Colt[] = [];
  const prag = (unghi * Math.PI) / 180;
  for (let j = c.inchis ? 0 : 1; j < m; j++) {
    const a = segs[(j - 1 + m) % m] as Seg, b = segs[j] as Seg;
    const ti = tangentaCapat(a, 1), to = tangentaCapat(b, 0);
    if (Math.abs(Math.atan2(cruce(ti, to), dot(ti, to))) > prag) rez.push({ varf: j, ti, to });
  }
  return rez;
}

const afina = (o: P, ex: P, ey: P, x0: number, y0: number): Harta => ({
  rupturiX: [],
  la: (q) => ({ p: { x: o.x + (q.x - x0) * ex.x + (q.y - y0) * ey.x, y: o.y + (q.x - x0) * ex.y + (q.y - y0) * ey.y }, dx: ex, dy: ey }),
});

function treceForme(forme: readonly Contur[], H: Harta, tol: number, st: StareAnvelopa): FormaIesita[] | 'prea-multe' | null {
  const rez: FormaIesita[] = [];
  for (const c of forme) {
    if (numarSegmente(c) === 0) continue;
    const v = anvelopaContur(c, H, tol, st);
    if (v === 'prea-multe' || v === null) return v;
    rez.push({ inchis: c.inchis, varfuri: v });
  }
  return rez;
}

export function chenar(contur0: Contur, motiv: readonly Contur[], colt: readonly Contur[] | null, o: OptiuniChenar): RezultatChenar {
  if (!(o.decalaj >= 0) || !(o.unghiColt > 0 && o.unghiColt < 180) || !(o.toleranta > 0)) return { ok: false, motiv: 'optiuni' };
  if (o.numar.fel === 'ales' && !(Number.isInteger(o.numar.n) && o.numar.n >= 1 && o.numar.n <= NUMAR_MAXIM)) return { ok: false, motiv: 'numar' };
  const m0 = numarSegmente(contur0);
  if (m0 === 0) return { ok: false, motiv: 'contur' };
  const km = cutieForme(motiv);
  if (!km || !(km.maxX - km.minX > 1e-9)) return { ok: false, motiv: 'motiv' };
  const kc = colt && colt.length > 0 ? cutieForme(colt) : null;
  if (colt && colt.length > 0 && !kc) return { ok: false, motiv: 'motiv' };

  const c = orientat(contur0, o.parte);
  const m = numarSegmente(c);
  const segs: Seg[] = Array.from({ length: m }, (_, i) => segment(c, i));
  const cs = colturi(c, segs, o.unghiColt);
  const w = km.maxX - km.minX;
  const yb = o.parte === 'centru' ? (km.minY + km.maxY) / 2 : km.minY;
  const vmin = o.decalaj + km.minY - yb, vmax = o.decalaj + km.maxY - yb;

  // Motivele de colț și cât iau din laturile vecine.
  const tai = new Map<number, { inainte: number; dupa: number }>();
  const colturiIesite: FormaIesita[][] = [];
  const st: StareAnvelopa = { abatere: 0, curbe: 0, linii: 0 };
  if (kc && colt) {
    const hc = kc.maxY - kc.minY;
    const d = o.parte === 'centru' ? o.decalaj : o.decalaj + hc / 2;
    for (const k of cs) {
      const ni = { x: -k.ti.y, y: k.ti.x }, no = { x: -k.to.y, y: k.to.x };
      const den = 1 + dot(ni, no);
      if (den < 1e-6) return { ok: false, motiv: 'colt' };
      const V = (segs[k.varf] as Seg).a;
      const C = { x: V.x + (d * (ni.x + no.x)) / den, y: V.y + (d * (ni.y + no.y)) / den };
      // Motivul de colț e desenat pentru un colț drept: la 90°, stă ca latura de dinainte (susul pe normala ei); la alt unghi
      // φ, rotit cu (φ ∓ 90°) / 2, deci diagonala lui rămâne pe bisectoare.
      const phi = Math.atan2(cruce(k.ti, k.to), dot(k.ti, k.to));
      const rot = (phi - Math.sign(phi) * (Math.PI / 2)) / 2;
      const e1 = { x: k.ti.x * Math.cos(rot) - k.ti.y * Math.sin(rot), y: k.ti.x * Math.sin(rot) + k.ti.y * Math.cos(rot) };
      const b = { x: -e1.y, y: e1.x };
      const xc = (kc.minX + kc.maxX) / 2, yc = (kc.minY + kc.maxY) / 2;
      const H = afina(C, e1, b, xc, yc);
      const f = treceForme(colt, H, o.toleranta, st);
      if (f === 'prea-multe') return { ok: false, motiv: 'prea-multe' };
      if (!f) return { ok: false, motiv: 'colt' };
      colturiIesite.push(f);
      // Proiecția cutiei motivului de colț pe fiecare latură, dincolo de vârf.
      let inainte = 0, dupa = 0;
      for (const [x, y] of [[kc.minX, kc.minY], [kc.maxX, kc.minY], [kc.minX, kc.maxY], [kc.maxX, kc.maxY]] as const) {
        const q = H.la({ x, y });
        if (!q) continue;
        const r = { x: q.p.x - V.x, y: q.p.y - V.y };
        dupa = Math.max(dupa, dot(r, k.to));
        inainte = Math.max(inainte, -dot(r, k.ti));
      }
      tai.set(k.varf, { inainte, dupa });
    }
  }

  // Laturile: între colțuri (închis, cu colțuri: de la un colț la următorul; fără colțuri: tot conturul).
  type Latura = { readonly seg: readonly Seg[]; readonly t0: number; readonly t1: number; readonly inchisa?: boolean };
  const laturi: Latura[] = [];
  if (c.inchis && cs.length === 0) laturi.push({ seg: segs, t0: 0, t1: 0, inchisa: true });
  else if (c.inchis) {
    for (let i = 0; i < cs.length; i++) {
      const a = (cs[i] as Colt).varf, b = (cs[(i + 1) % cs.length] as Colt).varf;
      const seg: Seg[] = [];
      for (let j = a; seg.length === 0 || j !== b; j = (j + 1) % m) seg.push(segs[j] as Seg);
      laturi.push({ seg, t0: tai.get(a)?.dupa ?? 0, t1: tai.get(b)?.inainte ?? 0 });
    }
  } else {
    const rupturi = [0, ...cs.map((k) => k.varf), m];
    for (let i = 0; i + 1 < rupturi.length; i++) {
      const a = rupturi[i] as number, b = rupturi[i + 1] as number;
      laturi.push({ seg: segs.slice(a, b), t0: a === 0 ? 0 : tai.get(a)?.dupa ?? 0, t1: b === m ? 0 : tai.get(b)?.inainte ?? 0 });
    }
  }

  const laturiIesite: FormaIesita[][][] = [];
  const numere: { n: number; s: number; lungime: number }[] = [];
  let total = colturiIesite.length;
  for (const lat of laturi) {
    const G: Ghid | null = ghidDinSegmente(lat.seg);
    if (!G) return { ok: false, motiv: 'contur' };
    const L = G.lungime - lat.t0 - lat.t1;
    if (!(L > 1e-9)) return { ok: false, motiv: 'colt' };
    let n: number, s: number, gol = 0;
    if (o.numar.fel === 'latime') {
      n = Math.floor(L / w + 1e-9);
      if (n < 1) return { ok: false, motiv: 'motiv-lat' };
      s = 1;
      gol = (L - n * w) / n;
    } else {
      n = o.numar.fel === 'ales' ? o.numar.n : Math.max(1, Math.round(L / w));
      s = L / (n * w);
      if (s < 1 - INTINDERE_MAXIMA - 1e-12 || s > 1 + INTINDERE_MAXIMA + 1e-12) return { ok: false, motiv: 'intindere' };
    }
    total += n;
    if (total > MOTIVE_MAXIME) return { ok: false, motiv: 'prea-multe' };
    numere.push({ n, s, lungime: L });
    const pas = w * s + gol;
    const imbinari = lungimiImbinari(G);
    if (o.forma === 'indoit') {
      // Un vârf al laturii (sub unghiul colțurilor): normala sare cu α, deci motivul îndoit lasă acolo un gol (pe partea
      // dinafară a vârfului) sau o suprapunere (pe cea dinăuntru) de până la 2 · |v| · tan(α / 2). Peste toleranță, refuz.
      const vabs = Math.max(Math.abs(vmin), Math.abs(vmax));
      const imb = lat.seg.length - 1 + (lat.inchisa ? 1 : 0);
      for (let k = 1; k <= imb; k++) {
        const ti = tangentaCapat(lat.seg[k - 1] as Seg, 1), to = tangentaCapat(lat.seg[k % lat.seg.length] as Seg, 0);
        const alfa = Math.abs(Math.atan2(cruce(ti, to), dot(ti, to)));
        if (2 * vabs * Math.tan(alfa / 2) > o.toleranta) return { ok: false, motiv: 'varf' };
      }
      // Pliul: 1 − v · κ > 0 pe toată înălțimea motivului, pe fiecare segment al laturii: exact pe arce (curbura
      // constantă), pe 256 de puncte pe cubice; liniile n-au curbură.
      for (const g of lat.seg) {
        if (g.s.tip === 'L') continue;
        const N = g.s.tip === 'A' ? 1 : 256;
        for (let j = 0; j <= N; j++) {
          const kappa = curburaPe(g, N === 1 ? 0.5 : j / N);
          if (1 - vmin * kappa <= 1e-9 || 1 - vmax * kappa <= 1e-9) return { ok: false, motiv: 'pliu' };
        }
      }
    }
    const motive: FormaIesita[][] = [];
    for (let i = 0; i < n; i++) {
      const u0 = lat.t0 + i * pas + gol / 2;
      let H: Harta;
      if (o.forma === 'rigid') {
        const col = laLungime(G, u0 + (w * s) / 2);
        const nn = { x: -col.t.y, y: col.t.x };
        const ex = { x: col.t.x * s, y: col.t.y * s };
        const base = { x: col.p.x + o.decalaj * nn.x, y: col.p.y + o.decalaj * nn.y };
        H = afina(base, ex, nn, (km.minX + km.maxX) / 2, yb);
      } else {
        const x0 = km.minX;
        H = {
          rupturiX: imbinari.filter((sj) => sj > u0 && sj < u0 + w * s).map((sj) => x0 + (sj - u0) / s),
          la: (q) => {
            const u = u0 + (q.x - x0) * s, v = o.decalaj + q.y - yb;
            const col = laLungime(G, u);
            const nn = { x: -col.t.y, y: col.t.x }, f = s * (1 - v * col.kappa);
            return { p: { x: col.p.x + v * nn.x, y: col.p.y + v * nn.y }, dx: { x: f * col.t.x, y: f * col.t.y }, dy: nn };
          },
        };
      }
      const f = treceForme(motiv, H, o.toleranta, st);
      if (f === 'prea-multe') return { ok: false, motiv: 'prea-multe' };
      if (!f) return { ok: false, motiv: 'pliu' };
      motive.push(f);
    }
    laturiIesite.push(motive);
  }
  return { ok: true, laturi: laturiIesite, colturi: colturiIesite, numere, abatere: st.abatere };
}
