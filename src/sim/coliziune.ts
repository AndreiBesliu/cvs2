/**
 * Coliziunea cu mandrina și cu motorul (ADR 0392 §1–§2, felia 21.A↑a): unde atinge lemnul ansamblul de deasupra frezei (coada,
 * mandrina, motorul) cât rulează programul. Pură, fără importuri din afara simulării și a IR-ului (regula `sim-doar-ir`):
 * - **filtrul ieftin:** lemnul nu trece de fața plăcii (Z = 0), deci o parte aflată la h_jos deasupra vârfului poate atinge doar
 *   cât vârful coboară sub −(h_jos − m). Un program fără asemenea mutări nu se simulează deloc;
 * - **simularea, mutare cu mutare:** nucleul taie câmpul unei ferestre (mutările de sub prag, lărgite cu raza ansamblului și
 *   marja) în ordinea programului; o mutare de sub prag se taie pe bucăți de cel mult 4 celule, iar înaintea fiecărei bucăți
 *   ansamblul se judecă pe lemnul de atunci;
 * - **atingerea:** o celulă cu Z-ul v, la distanța d de bucată, atinge partea p când d ≤ r + m + c·√2/2 (+ săgeata bucății de
 *   arc), cu r raza cea mai mare a părții pe înălțimile ei de sub lemn, și v > z + h_jos − m, unde z e Z-ul cel mai jos al
 *   vârfului pe porțiunea bucății aflată la acea distanță; cât lipsește: v − (z + h_jos − m).
 * Banca de burghie taie, dar nu se judecă (capul ei are altă geometrie). Oracolul independent: `test/oracles/coliziune.ts`.
 */
import { miscariPeRand } from '../ir/blocuri.ts';
import type { Program } from '../ir/ir.ts';
import { campNou, dimensiuni, M, SH, SH2, UNIFORMA, type Camp } from './camp.ts';
import { silueta, taieArc, taieLinie, type Silueta } from './nucleu.ts';
import { baleiajSimulat, pregatesteProgram } from './program.ts';
import { atan2D, cosD, sinD } from './unghi.ts';

export type MandrinaSim =
  | { readonly fel: 'cilindru'; readonly diametru: number; readonly inaltime: number }
  | { readonly fel: 'con'; readonly jos: number; readonly sus: number; readonly inaltime: number };

/** Mașina (ADR 0392 §1): mandrina, diametrul motorului, marja. */
export type MasinaSim = { readonly mandrina: MandrinaSim; readonly motor: number; readonly marja: number };

/** Ce știe judecata despre o freză: tăișul, lungimea liberă L și diametrul cozii (implicit, al frezei). */
export type AnsambluSim = { readonly tais?: number | undefined; readonly lungime: number; readonly coada?: number | undefined };

export type ParteAnsamblu = 'coada' | 'mandrina' | 'motorul';

/** Unde era vârful și cât lipsea. */
export type LocAtingere = { readonly x: number; readonly y: number; readonly z: number; readonly lipsa: number };

/** Atingerile unei părți a unei freze, pe o operație și un element: prima, în ordinea programului, și cea mai mare. */
export type AtingereSim = {
  readonly parte: ParteAnsamblu;
  readonly numar: number;
  readonly operatie?: string;
  readonly element?: string;
  readonly prima: LocAtingere;
  readonly maxima: LocAtingere;
};

export type CerereColiziune = {
  readonly foaie: { readonly latime: number; readonly inaltime: number };
  readonly program: Program;
  /** Frezele cu lungimea liberă, după numărul lor; celelalte nu se judecă. */
  readonly freze: ReadonlyMap<number, AnsambluSim>;
  readonly masina: MasinaSim;
  /**
   * Fereastra și celula câmpului, date de cine cere (ocolirea, ADR 0395, judecă programul ocolit pe aceeași grilă pe care l-a
   * făcut). Lipsă: din mutările de sub prag, ca până acum.
   */
  readonly fereastra?: FereastraColiziune;
};

/** O fereastră a câmpului judecății: colțurile, pe foaie, și celula. */
export type FereastraColiziune = { readonly x0: number; readonly y0: number; readonly x1: number; readonly y1: number; readonly celula: number };

export type RezultatColiziune =
  /** `celula`: a câmpului simulat, null când filtrul n-a lăsat nimic de simulat. */
  | { readonly judecata: true; readonly atingeri: readonly AtingereSim[]; readonly celula: number | null }
  | { readonly judecata: false; readonly motiv: string };

/** Celula judecății (mm), dublată până când fereastra încape sub `PLAFON_COLIZIUNE` celule (ca proba urechilor). */
export const CELULA_COLIZIUNE = 0.25;
export const PLAFON_COLIZIUNE = 1 << 22;
/** O bucată de mutare are cel mult atâtea celule (lemnul scos de bucățile de dinainte ale aceleiași mutări se vede). */
export const BUCATA_CELULE = 4;
/** Latura dalei, în celule, și jumătatea ei (centrul dalei, pentru mărginire). */
const SH_LAT = 1 << SH;
const LATURA_JUM = SH_LAT / 2;

/** Distanța de la (qx, qy) la segmentul A + t·e, t ∈ [0, 1] (a2 = |e|²). */
function distSegment(qx: number, qy: number, ax: number, ay: number, ex: number, ey: number, a2: number): number {
  const fx = qx - ax, fy = qy - ay;
  const t = a2 < 1e-18 ? 0 : Math.min(1, Math.max(0, (fx * ex + fy * ey) / a2));
  const dx = fx - ex * t, dy = fy - ey * t;
  return Math.sqrt(dx * dx + dy * dy);
}

/** O parte a ansamblului: de la `jos` la `sus` deasupra vârfului, cu raza pe înălțime și cea mai mare rază. */
export type ParteJudecata = {
  readonly parte: ParteAnsamblu; readonly jos: number; readonly sus: number; readonly raza: (h: number) => number; readonly rMax: number;
};
type Parte = ParteJudecata;

/** Părțile ansamblului, de jos în sus (ADR 0392 §1); `diametru` e al frezei (implicitul cozii). */
export function partiAnsamblu(a: AnsambluSim, diametru: number, m: MasinaSim): readonly Parte[] {
  const L = a.lungime;
  const out: Parte[] = [];
  if (a.tais !== undefined && L > a.tais) {
    const rc = (a.coada ?? diametru) / 2;
    out.push({ parte: 'coada', jos: a.tais, sus: L, raza: () => rc, rMax: rc });
  }
  const md = m.mandrina, H = md.inaltime;
  if (md.fel === 'cilindru') {
    const r = md.diametru / 2;
    out.push({ parte: 'mandrina', jos: L, sus: L + H, raza: () => r, rMax: r });
  } else {
    const r0 = md.jos / 2, r1 = md.sus / 2;
    out.push({ parte: 'mandrina', jos: L, sus: L + H, raza: (h) => r0 + (r1 - r0) * ((h - L) / H), rMax: Math.max(r0, r1) });
  }
  const rm = m.motor / 2;
  out.push({ parte: 'motorul', jos: L + H, sus: Infinity, raza: () => rm, rMax: rm });
  return out;
}

/** Partea cea mai joasă a ansamblului (filtrul): sub −(hMin − m) poate atinge ceva. */
export const hMinim = (P: readonly Parte[]): number => P.reduce((h, p) => Math.min(h, p.jos), Infinity);

/** Fereastra (pe foaie: afară nu e lemn), lărgită cu `ext`, și celula ei: cea a judecății, dublată până încape sub plafon. */
export function fereastraPeFoaie(
  foaie: { readonly latime: number; readonly inaltime: number }, bx0: number, by0: number, bx1: number, by1: number, ext: number,
): FereastraColiziune | null {
  const lat = foaie.latime, inalt = foaie.inaltime;
  let celula = CELULA_COLIZIUNE;
  const wx0 = Math.max(0, bx0 - ext), wy0 = Math.max(0, by0 - ext), wx1 = Math.min(lat, bx1 + ext), wy1 = Math.min(inalt, by1 + ext);
  if (!(wx1 > wx0 && wy1 > wy0)) return null;
  for (;;) {
    const d = dimensiuni(celula, wx1 - wx0, wy1 - wy0);
    if (d.nx * d.ny <= PLAFON_COLIZIUNE) break;
    celula *= 2;
  }
  return { x0: wx0, y0: wy0, x1: wx1, y1: wy1, celula };
}

/** Câmpul unei ferestre, cu maximul fiecărei dale ținut până la o tăietură peste ea (`murdar`). */
export type CampColiziune = {
  readonly F: Camp;
  /** Cea mai mare valoare a dalei d. */
  readonly maxim: (d: number) => number;
  /** Dalele de sub cutia unei tăieri devin necunoscute (maximul lor se socotește din nou la cerere). */
  readonly murdar: (x0: number, y0: number, x1: number, y1: number) => void;
};

export function campColiziune(w: FereastraColiziune): CampColiziune {
  const F = campNou({ x0: w.x0, y0: w.y0, latime: w.x1 - w.x0, inaltime: w.y1 - w.y0, celula: w.celula, sus: 0 });
  const maxDala = new Float32Array(F.ntx * F.nty).fill(Number.NaN);
  const maxim = (d: number): number => {
    const s = F.loc[d]!;
    if (s < 0) return s === UNIFORMA ? F.uniforma[d]! : F.sus;
    let v = maxDala[d]!;
    if (Number.isNaN(v)) {
      v = -Infinity;
      const o = s << SH2;
      for (let k = 0; k < 256; k++) { const w = F.atlas[o + k]!; if (w > v) v = w; }
      maxDala[d] = v;
    }
    return v;
  };
  const murdar = (x0: number, y0: number, x1: number, y1: number): void => {
    const i0 = Math.max(0, Math.floor((x0 - F.x0) / F.celula) >> SH), i1 = Math.min(F.ntx - 1, Math.floor((x1 - F.x0) / F.celula) >> SH);
    const j0 = Math.max(0, Math.floor((y0 - F.y0) / F.celula) >> SH), j1 = Math.min(F.nty - 1, Math.floor((y1 - F.y0) / F.celula) >> SH);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) maxDala[j * F.ntx + i] = Number.NaN;
  };
  return { F, maxim, murdar };
}

/**
 * Atingerile unei bucăți drepte A → B (pe arc, coarda; `sag` = săgeata), pe lemnul de acum al câmpului (ADR 0392 §2): pentru
 * fiecare atingere a unei părți, `atinge(q, loc)`. `prag(q)`: o dală se citește pentru partea q doar dacă ar putea întrece pragul
 * (o lipsă cel mult cât el nu mai interesează; 0: orice atingere).
 */
export function lipsaPeBucata(
  C: CampColiziune, P: readonly Parte[], m: number, ax: number, ay: number, az: number, bx: number, by: number, bz: number,
  sag: number, prag: (q: Parte) => number, atinge: (q: Parte, loc: LocAtingere) => void,
): void {
  const { F, maxim } = C;
  const zMin = Math.min(az, bz);
  // Părțile care pot coborî sub fața plăcii pe bucata asta (filtrul, pe parte), cea mai lată și cea mai joasă dintre ele.
  const parti = P.filter((q) => zMin < -(q.jos - m));
  if (parti.length === 0) return;
  let rq = 0, josMin = Infinity;
  for (const q of parti) { rq = Math.max(rq, q.rMax); josMin = Math.min(josMin, q.jos); }
  const pad = (F.celula * Math.SQRT2) / 2 + sag;
  rq += m + pad;
  const pragZ = zMin + josMin - m;
  const ex = bx - ax, ey = by - ay, a2 = ex * ex + ey * ey;
  const cx0 = Math.min(ax, bx) - rq, cx1 = Math.max(ax, bx) + rq, cy0 = Math.min(ay, by) - rq, cy1 = Math.max(ay, by) + rq;
  const i0 = Math.max(0, Math.floor((cx0 - F.x0) / F.celula)), i1 = Math.min(F.nx - 1, Math.floor((cx1 - F.x0) / F.celula));
  const j0 = Math.max(0, Math.floor((cy0 - F.y0) / F.celula)), j1 = Math.min(F.ny - 1, Math.floor((cy1 - F.y0) / F.celula));
  if (i0 > i1 || j0 > j1) return;
  const cel = F.celula, umbra = (cel * SH_LAT * Math.SQRT2) / 2;
  const vii: number[] = [];
  for (let tj = j0 >> SH; tj <= j1 >> SH; tj++) {
    for (let ti = i0 >> SH; ti <= i1 >> SH; ti++) {
      const d = tj * F.ntx + ti;
      const tm = maxim(d);
      if (!(tm > pragZ)) continue;
      // Mărginirea pe dală: o parte n-are ce căuta într-o dală prea departe de bucată, sau unde n-ar întrece pragul ei (lipsa e
      // cel mult maximul dalei minus Z-ul de jos al bucății).
      const tcx = F.x0 + ((ti << SH) + LATURA_JUM) * cel, tcy = F.y0 + ((tj << SH) + LATURA_JUM) * cel;
      const dt = distSegment(tcx, tcy, ax, ay, ex, ey, a2) - umbra;
      vii.length = 0;
      for (let k = 0; k < parti.length; k++) {
        const q = parti[k]!;
        const plafon = tm - (zMin + q.jos - m);
        if (!(plafon > 0) || dt > q.rMax + m + pad) continue;
        if (!(plafon > prag(q))) continue;
        vii.push(k);
      }
      if (vii.length === 0) continue;
      const s = F.loc[d]!;
      const jj0 = Math.max(j0, tj << SH), jj1 = Math.min(j1, (tj << SH) | M), ii0 = Math.max(i0, ti << SH), ii1 = Math.min(i1, (ti << SH) | M);
      for (let j = jj0; j <= jj1; j++) {
        const qy = F.y0 + (j + 0.5) * cel;
        for (let i = ii0; i <= ii1; i++) {
          const v = s >= 0 ? F.atlas[(s << SH2) | ((j & M) << SH) | (i & M)]! : s === UNIFORMA ? F.uniforma[d]! : F.sus;
          if (!(v > pragZ)) continue;
          const qx = F.x0 + (i + 0.5) * cel;
          for (const k of vii) {
            const q = parti[k]!;
            if (!(v > zMin + q.jos - m)) continue;
            const hTop = Math.min(Math.max(v - zMin, q.jos), q.sus);
            const r = Math.max(q.raza(q.jos), q.raza(hTop)) + m + pad;
            // Porțiunea bucății aflată la cel mult r de celulă: |A + t·e − q|² ≤ r², t ∈ [0, 1].
            const fx = ax - qx, fy = ay - qy, cc = fx * fx + fy * fy - r * r;
            let lo = 0, hi = 1;
            if (a2 < 1e-18) {
              if (cc > 0) continue;
            } else {
              const b = fx * ex + fy * ey, disc = b * b - a2 * cc;
              if (disc < 0) continue;
              const sq = Math.sqrt(disc);
              lo = Math.max(0, (-b - sq) / a2);
              hi = Math.min(1, (-b + sq) / a2);
              if (lo > hi) continue;
            }
            const zlo = az + (bz - az) * lo, zhi = az + (bz - az) * hi;
            const t = zlo <= zhi ? lo : hi, z = Math.min(zlo, zhi);
            const lipsa = v - (z + q.jos - m);
            if (!(lipsa > 0)) continue;
            atinge(q, { x: ax + ex * t, y: ay + ey * t, z, lipsa });
          }
        }
      }
    }
  }
}

type Unealta = { readonly numar: number; readonly T: Silueta; readonly parti: readonly Parte[] | null; readonly prag: number };

/**
 * Judecata (ADR 0392 §2). `judecata: false` doar pentru un program pe care simularea nu-l primește (atunci motivul ei).
 */
export function judecaColiziunea(c: CerereColiziune): RezultatColiziune {
  // Blocurile de tăieri (ADR 0324), citite pe rând, fără să desfacă programul (felia 18.1↑h-13).
  const p = c.program, masina = c.masina, m = masina.marja;
  const sim = pregatesteProgram(p, 0);
  if (!sim.ok) return { judecata: false, motiv: sim.motiv };
  const unealta = (s: Program['scula']): Unealta => {
    const T = silueta({ forma: s.forma ?? { tip: 'plata' }, diametru: s.diametru });
    const a = c.freze.get(s.numar);
    const parti = a ? partiAnsamblu(a, s.diametru, masina) : null;
    return { numar: s.numar, T, parti, prag: parti ? -(hMinim(parti) - m) : -Infinity };
  };

  // 1. Filtrul: mutările de sub prag ale frezelor judecate și cutia lor (arcele, cu cercul întreg), lărgită cu ansamblul.
  let u = unealta(p.scula), rExt = 0;
  let bx0 = Infinity, by0 = Infinity, bx1 = -Infinity, by1 = -Infinity;
  {
    let x: number | undefined, y: number | undefined, z: number | undefined, jos = false;
    for (const mi of miscariPeRand(p.miscari)) {
      if (mi.tip === 'schimba-scula') { u = unealta(mi.scula); continue; }
      if (mi.tip === 'burghie') { jos = mi.jos.length > 0; continue; }
      if (mi.tip !== 'rapida' && mi.tip !== 'taiere' && mi.tip !== 'arc') continue;
      const nx = mi.la.X ?? x, ny = mi.la.Y ?? y, nz = mi.la.Z ?? z;
      if (x !== undefined && y !== undefined && z !== undefined && nx !== undefined && ny !== undefined && nz !== undefined
        && u.parti && !jos && Math.min(z, nz) < u.prag) {
        let r = 0;
        // Fără `Math.hypot` în nucleu (poate diferi între motoare): doar + − × ÷ √.
        if (mi.tip === 'arc') { const ax = x - mi.centru.x, ay = y - mi.centru.y; r = Math.sqrt(ax * ax + ay * ay); }
        const cx = mi.tip === 'arc' ? mi.centru.x : 0, cy = mi.tip === 'arc' ? mi.centru.y : 0;
        if (mi.tip === 'arc') { bx0 = Math.min(bx0, cx - r); bx1 = Math.max(bx1, cx + r); by0 = Math.min(by0, cy - r); by1 = Math.max(by1, cy + r); }
        bx0 = Math.min(bx0, x, nx); bx1 = Math.max(bx1, x, nx); by0 = Math.min(by0, y, ny); by1 = Math.max(by1, y, ny);
        for (const q of u.parti) rExt = Math.max(rExt, q.rMax);
      }
      x = nx; y = ny; z = nz;
    }
  }
  if (!(bx1 >= bx0)) return { judecata: true, atingeri: [], celula: null };

  // 2. Fereastra, pe foaie (afară nu e lemn), și celula ei. Lărgirea ferestrei: raza ansamblului, marja și încă 2 mm (jumătatea
  // diagonalei, săgeata, celula dublată).
  const w = c.fereastra ?? fereastraPeFoaie(c.foaie, bx0, by0, bx1, by1, rExt + m + 2);
  if (w === null) return { judecata: true, atingeri: [], celula: null };
  const C = campColiziune(w), { F, murdar } = C;
  const atingeri = new Map<string, { parte: ParteAnsamblu; numar: number; operatie?: string; element?: string; prima: LocAtingere; maxima: LocAtingere }>();

  let operatie: string | undefined, element: string | undefined;
  /** Cheile atingerilor părților, pe unealta, operația și elementul de acum (refăcute când se schimbă vreuna). */
  let chei: { U: Unealta; operatie: string | undefined; element: string | undefined; dupa: Map<Parte, string> } | null = null;
  const prag = (q: Parte): number => atingeri.get(chei!.dupa.get(q)!)?.maxima.lipsa ?? 0;
  const atinge = (q: Parte, loc: LocAtingere): void => {
    const cheie = chei!.dupa.get(q)!, x = atingeri.get(cheie);
    if (!x) {
      atingeri.set(cheie, {
        parte: q.parte, numar: chei!.U.numar, ...(operatie !== undefined ? { operatie } : {}), ...(element !== undefined ? { element } : {}),
        prima: loc, maxima: loc,
      });
    } else if (loc.lipsa > x.maxima.lipsa) x.maxima = loc;
  };

  /** Judecata unei bucăți drepte A → B (pe arc, coarda; `sag` = săgeata). */
  const judecaBucata = (U: Unealta, ax: number, ay: number, az: number, bx: number, by: number, bz: number, sag: number): void => {
    if (!chei || chei.U !== U || chei.operatie !== operatie || chei.element !== element) {
      chei = { U, operatie, element, dupa: new Map(U.parti!.map((q) => [q, `${U.numar}|${operatie ?? ''}|${element ?? ''}|${q.parte}`])) };
    }
    lipsaPeBucata(C, U.parti!, m, ax, ay, az, bx, by, bz, sag, prag, atinge);
  };
  const taieDreapta = (T: Silueta, ax: number, ay: number, az: number, bx: number, by: number, bz: number): void => {
    if (az >= 0 && bz >= 0) return;
    taieLinie(F, T, ax, ay, az, bx, by, bz);
    const R = T.R + F.celula;
    murdar(Math.min(ax, bx) - R, Math.min(ay, by) - R, Math.max(ax, bx) + R, Math.max(ay, by) + R);
  };

  // 3. Programul, mutare cu mutare.
  u = unealta(p.scula);
  let x: number | undefined, y: number | undefined, z: number | undefined;
  let jos: { dx: number; dy: number; dz: number; T: Silueta }[] = [];
  const pas = BUCATA_CELULE * F.celula;
  for (const mi of miscariPeRand(p.miscari)) {
    if (mi.tip === 'eticheta') {
      if (mi.element !== undefined) element = mi.element;
      if (mi.operatie !== undefined) operatie = mi.operatie;
      continue;
    }
    if (mi.tip === 'schimba-scula') { u = unealta(mi.scula); continue; }
    if (mi.tip === 'burghie') {
      jos = [];
      for (const n of mi.jos) {
        const b = p.banca?.burghie.find((w) => w.numar === n);
        if (b) jos.push({ dx: b.dx, dy: b.dy, dz: b.dz, T: silueta({ forma: { tip: 'v', unghi: b.unghi }, diametru: b.diametru }) });
      }
      continue;
    }
    if (mi.tip !== 'rapida' && mi.tip !== 'taiere' && mi.tip !== 'arc') continue;
    const nx = mi.la.X ?? x, ny = mi.la.Y ?? y, nz = mi.la.Z ?? z;
    if (x === undefined || y === undefined || z === undefined || nx === undefined || ny === undefined || nz === undefined) {
      x = nx; y = ny; z = nz;
      continue;
    }
    if (z >= 0 && nz >= 0) { x = nx; y = ny; z = nz; continue; }
    for (const b of jos) taieDreapta(b.T, x + b.dx, y + b.dy, z + b.dz, nx + b.dx, ny + b.dy, nz + b.dz);
    const judecat = u.parti !== null && jos.length === 0 && Math.min(z, nz) < u.prag;
    if (mi.tip === 'arc') {
      const S = baleiajSimulat(mi, x, y, nx, ny);
      if (typeof S === 'string') return { judecata: false, motiv: S };
      const cx = mi.centru.x, cy = mi.centru.y, trig = mi.sens === 'trigonometric';
      const r = Math.sqrt((x - cx) * (x - cx) + (y - cy) * (y - cy));
      const n = judecat ? Math.max(1, Math.ceil(Math.max(r * S, Math.abs(nz - z)) / pas)) : 1;
      const th0 = atan2D(y - cy, x - cx), dth = (trig ? S : -S) / n, sag = r * (1 - cosD(S / (2 * n)));
      let px = x, py = y, pz = z;
      for (let k = 1; k <= n; k++) {
        const ux = k === n ? nx : cx + r * cosD(th0 + dth * k), uy = k === n ? ny : cy + r * sinD(th0 + dth * k);
        const uz = z + ((nz - z) * k) / n;
        if (judecat) judecaBucata(u, px, py, pz, ux, uy, uz, sag);
        if (pz < 0 || uz < 0) {
          taieArc(F, u.T, px, py, pz, ux, uy, uz, cx, cy, trig, S / n);
          const R = r + u.T.R + F.celula;
          murdar(cx - R, cy - R, cx + R, cy + R);
        }
        px = ux; py = uy; pz = uz;
      }
    } else {
      const n = judecat ? Math.max(1, Math.ceil(Math.max(Math.sqrt((nx - x) * (nx - x) + (ny - y) * (ny - y)), Math.abs(nz - z)) / pas)) : 1;
      let px = x, py = y, pz = z;
      for (let k = 1; k <= n; k++) {
        const ux = k === n ? nx : x + ((nx - x) * k) / n, uy = k === n ? ny : y + ((ny - y) * k) / n, uz = k === n ? nz : z + ((nz - z) * k) / n;
        if (judecat) judecaBucata(u, px, py, pz, ux, uy, uz, 0);
        taieDreapta(u.T, px, py, pz, ux, uy, uz);
        px = ux; py = uy; pz = uz;
      }
    }
    x = nx; y = ny; z = nz;
  }
  return { judecata: true, atingeri: [...atingeri.values()], celula: F.celula };
}
