/**
 * ORACOLUL DECUPĂRII 3D (ADR 0352, ADR 0350 §7; felia 20.2↑a). ZERO importuri din `src/`; din oracole, doar simulatorul de
 * material al reliefului (`relief3d.ts`: `materialSecventaO`, scris și probat acolo, cu freza plată exactă). Scris înaintea
 * lucrării, din ADR și de pe hârtie. O decupare 3D e un profil pe dinafară în jurul piesei sculptate (un model 3D sau un
 * relief), prin toată placa, cu urechi și intrări: piesa iese din placă, ținută de urechi, fără ca freza să intre în ea.
 *
 * Intrarea:
 * - textul programului exportat (dialectul GRBL al aplicației: G0 G1 G2 G3 cu X Y Z I J F, absolut, mm; comentariile între
 *   paranteze dau secțiunile, după eticheta fiecărei operații; T, M și S se sar: freza se dă pe secțiuni);
 * - amprenta piesei pe hârtie: poligoane convexe în lume, a căror reuniune e ce se vede de sus din piesă (un dreptunghi, un
 *   poligon înscris în cerc, triunghiurile modelului exact al unui relief care urcă peste baza lui);
 * - valorile decupării: diametrul frezei (plată), pasul pe trecere, grosimea plăcii, urechile (grosimea și câte), marja.
 *
 * Judecata (`judecaDecuparea`), pe secțiunea decupării și pe tot programul:
 * 1. **piesa**: nicio mutare de tăiere a decupării, cu vârful sub fața plăcii, nu aduce discul frezei peste amprentă:
 *    distanța de la axă la amprentă ≥ R − tol (tol = rotunjirea coordonatelor scrise). Coada frezei e un cilindru vertical,
 *    deci amprenta văzută de sus ajunge pe toată adâncimea: freza nu atinge piesa nicăieri.
 * 2. **strânsă**: (a) pe trecerea de jos (sub vârful urechilor), pe fiecare bucată neîntreruptă de la prima până la ultima
 *    poziție aflată la cel mult R + marja de amprentă, toate pozițiile sunt așa: decuparea merge lângă piesă, nu lasă un brâu
 *    lat de lemn în jur și nu trece peste o crestătură; înainte de prima și după ultima, intrarea și ieșirea (ADR 0030) vin din
 *    deșeu; o bucată care nu intră deloc în bandă e greșită; (b) drumul trecerii de jos înconjură piesa (numărul de înfășurare
 *    în jurul unui punct din fiecare poligon al amprentei nu e zero).
 *    Recenzia lui 20.2↑a: regula de dinainte (fiecare punct al marginii amprentei la cel mult R + marja de o poziție) cădea la
 *    orice colț concav al piesei, unde o freză de rază R nu poate ajunge mai aproape de R(√2 − 1) de colț (la un L, 1,10 față de
 *    marja 1).
 * 3. **pasul**: simulatorul de material, pe tot programul (fiecare secțiune cu freza ei), nu ia la nicio tăiere mai mult
 *    decât pasul (plus rotunjirea), iar o rapidă nu atinge lemnul.
 * 4. **străpunsă**: coloanele tăiate până la fundul plăcii stau toate la cel mult R (plus o celulă a grilei) de pozițiile de
 *    jos ale decupării, și niciuna în amprentă: placa e străpunsă doar de decupare, pe drumul ei.
 * 5. **urechile**: sub drumul decupării (la mai puțin de R de el), coloanele netăiate până la fund; o componentă a lor care
 *    leagă lemnul de la fund dinspre piesă de cel dinspre placă (o punte) e o ureche și are undeva cel puțin grosimea cerută;
 *    restul (așchiile de pe fundul canalului, la frontul de lângă flancurile urechilor) se numără deoparte. Placa e lemnul de la
 *    fund legat de marginea ferestrei prin lemn gros cel puțin cât freza (felia 20.2↑a-4: o fâșie mai îngustă, în gura unui
 *    inel sau lângă marginea foii, nu ține o insulă). Piesa e legată de placă prin lemnul de la fund al plăcii, al urechilor și
 *    al ei: cu urechi, nu cade.
 *
 * Alarma falsă știută a regulii (c): pe o crestătură a piesei puțin mai lată decât freza (6–6,7 mm cu Ø6), freza intră, dar
 * nu ajunge la R√2 + marja de colțurile fundului ei; regula o spune „neacoperită”, deși decuparea e bună (recenzia lui
 * 20.2↑a-3). Probele nu folosesc astfel de crestături.
 *
 * Ce nu judecă: frezele de alt fel pe decupare (decuparea se taie cu o freză plată), subtăierile (simulatorul are o singură
 * înălțime pe coloană), timpul.
 */
import { materialSecventaO, type FrezaO, type MaterialO, type PasO } from './relief3d.ts';

export type PctD = { readonly x: number; readonly y: number };

/** O mutare citită: linie sau arc, rapidă sau tăiere, cu secțiunea (comentariul ultimei etichete). */
export type MutareD =
  | { readonly tip: 'linie'; readonly rapida: boolean; readonly a: readonly [number, number, number]; readonly b: readonly [number, number, number]; readonly sectiune: string }
  | {
    readonly tip: 'arc'; readonly rapida: false; readonly a: readonly [number, number, number]; readonly b: readonly [number, number, number];
    readonly centru: PctD; readonly orar: boolean; readonly sectiune: string;
  };

/**
 * Cititorul: un G-code absolut, în mm, cu G0 / G1 / G2 / G3 modale, X Y Z I J (I, J față de start); F, S, T, M, G4, G17, G21,
 * G40, G49, G54, G80, G90, G94 se sar. Secțiunea e textul ultimului comentariu care începe cu o etichetă „<ceva>: …”. Pozițiile
 * încă nespuse sunt NaN; o mutare dintr-o poziție necunoscută nu se ia (prima, de la Z sigur).
 */
export function citesteD(text: string): MutareD[] {
  const out: MutareD[] = [];
  let x = NaN, y = NaN, z = NaN, g = 0, sectiune = '';
  for (const brut of text.split('\n')) {
    const com = /\(([^)]*)\)/.exec(brut);
    if (com && /^[^:]+: /.test(com[1]!)) sectiune = com[1]!;
    const l = brut.replace(/\([^)]*\)/g, '').replace(/;.*$/, '').trim().toUpperCase();
    if (l === '') continue;
    let nx = x, ny = y, nz = z, i = 0, j = 0, misca = false;
    for (const [, lit, val] of l.matchAll(/([A-Z])\s*(-?\d+(?:\.\d*)?|-?\.\d+)/g)) {
      const v = Number(val);
      if (lit === 'G' && (v === 0 || v === 1 || v === 2 || v === 3)) g = v;
      else if (lit === 'X') { nx = v; misca = true; }
      else if (lit === 'Y') { ny = v; misca = true; }
      else if (lit === 'Z') { nz = v; misca = true; }
      else if (lit === 'I') i = v;
      else if (lit === 'J') j = v;
    }
    if (!misca) continue;
    const a = [x, y, z] as const, b = [nx, ny, nz] as const;
    if (Number.isFinite(x + y + z)) {
      if (g === 2 || g === 3) out.push({ tip: 'arc', rapida: false, a, b, centru: { x: x + i, y: y + j }, orar: g === 2, sectiune });
      else out.push({ tip: 'linie', rapida: g === 0, a, b, sectiune });
    }
    x = nx; y = ny; z = nz;
  }
  return out;
}

/**
 * Punctele unei mutări, cu capătul ei (fără start), la cel mult `pas` mm unul de altul pe drum (arcul pe cercul lui adevărat,
 * cu raza trecută liniar de la start la capăt; Z liniar). Un arc cu startul în capăt e un cerc întreg.
 */
export function esantioaneD(m: MutareD, pas: number): Array<readonly [number, number, number]> {
  const [ax, ay, az] = m.a, [bx, by, bz] = m.b;
  if (m.tip === 'linie') {
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay, bz - az) / pas));
    return Array.from({ length: n }, (_, k) => {
      const u = (k + 1) / n;
      return [ax + u * (bx - ax), ay + u * (by - ay), az + u * (bz - az)] as const;
    });
  }
  const c = m.centru, ra = Math.hypot(ax - c.x, ay - c.y), rb = Math.hypot(bx - c.x, by - c.y);
  const ta = Math.atan2(ay - c.y, ax - c.x);
  let d = Math.atan2(by - c.y, bx - c.x) - ta;
  if (m.orar) { while (d >= -1e-12) d -= 2 * Math.PI; } else { while (d <= 1e-12) d += 2 * Math.PI; }
  const L = Math.max(Math.abs(d) * Math.max(ra, rb), Math.abs(bz - az));
  const n = Math.max(1, Math.ceil(L / pas));
  return Array.from({ length: n }, (_, k) => {
    const u = (k + 1) / n;
    if (k + 1 === n) return [bx, by, bz] as const;
    const t = ta + u * d, r = ra + u * (rb - ra);
    return [c.x + r * Math.cos(t), c.y + r * Math.sin(t), az + u * (bz - az)] as const;
  });
}

/** Distanța de la p la segmentul ab. */
function distSeg(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
  const t = l2 === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2));
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
}

/** Înăuntrul poligonului convex P (orice sens), cu marginea inclusă (la `e` mm). */
function inConvex(P: readonly PctD[], x: number, y: number, e = 0): boolean {
  let poz = false, neg = false;
  for (let k = 0; k < P.length; k++) {
    const a = P[k]!, b = P[(k + 1) % P.length]!;
    const L = Math.hypot(b.x - a.x, b.y - a.y);
    if (L === 0) continue;
    const s = ((b.x - a.x) * (y - a.y) - (b.y - a.y) * (x - a.x)) / L;
    if (s > e) poz = true;
    if (s < -e) neg = true;
    if (poz && neg) return false;
  }
  return true;
}

/** Amprenta piesei, reuniunea poligoanelor convexe, cu un index pe găleți (latura `h`) al cutiilor lor. */
/**
 * Numărul de înfășurare al drumului `P` (închis de la ultimul punct la primul) în jurul punctului (x, y): câte ture face în
 * sens trigonometric (negativ, orar). Zero = punctul e în afara drumului.
 */
export function infasurare(P: ReadonlyArray<readonly [number, number]>, x: number, y: number): number {
  let w = 0;
  for (let k = 0; k < P.length; k++) {
    const [ax, ay] = P[k]!, [bx, by] = P[(k + 1) % P.length]!;
    const o = (bx - ax) * (y - ay) - (x - ax) * (by - ay);
    if (ay <= y) { if (by > y && o > 0) w++; } else if (by <= y && o < 0) w--;
  }
  return w;
}

export class AmprentaD {
  readonly poligoane: ReadonlyArray<readonly PctD[]>;
  private readonly h: number;
  private readonly galeti = new Map<string, number[]>();

  constructor(poligoane: ReadonlyArray<readonly PctD[]>, h = 2) {
    this.poligoane = poligoane.filter((p) => p.length >= 3);
    this.h = h;
    this.poligoane.forEach((P, k) => {
      const xs = P.map((p) => p.x), ys = P.map((p) => p.y);
      for (let gi = Math.floor(Math.min(...xs) / h); gi <= Math.floor(Math.max(...xs) / h); gi++) {
        for (let gj = Math.floor(Math.min(...ys) / h); gj <= Math.floor(Math.max(...ys) / h); gj++) {
          const c = `${gi},${gj}`, l = this.galeti.get(c);
          if (l) l.push(k); else this.galeti.set(c, [k]);
        }
      }
    });
  }

  /** Poligoanele din gălețile la cel mult `r` de (x, y). */
  private aproape(x: number, y: number, r: number): Set<number> {
    const s = new Set<number>(), h = this.h;
    for (let gi = Math.floor((x - r) / h); gi <= Math.floor((x + r) / h); gi++) {
      for (let gj = Math.floor((y - r) / h); gj <= Math.floor((y + r) / h); gj++) for (const k of this.galeti.get(`${gi},${gj}`) ?? []) s.add(k);
    }
    return s;
  }

  /** Distanța de la (x, y) la amprentă (0 înăuntru), căutată până la `pana`; peste, `Infinity`. */
  distanta(x: number, y: number, pana: number): number {
    let d = Infinity;
    for (const k of this.aproape(x, y, pana)) {
      const P = this.poligoane[k]!;
      if (inConvex(P, x, y)) return 0;
      for (let q = 0; q < P.length; q++) {
        const a = P[q]!, b = P[(q + 1) % P.length]!;
        d = Math.min(d, distSeg(x, y, a.x, a.y, b.x, b.y));
      }
    }
    return d <= pana ? d : Infinity;
  }

  /** (x, y) e înăuntrul amprentei, la cel puțin `e` mm de marginea poligonului care îl ține. */
  inauntru(x: number, y: number, e = 0): boolean {
    for (const k of this.aproape(x, y, 0)) if (inConvex(this.poligoane[k]!, x, y, -e)) return true;
    return false;
  }

  /**
   * Punctele marginii reuniunii, la cel mult `pas` pe fiecare latură: un punct al unei laturi e pe margine dacă, mutat cu 1e-4
   * mm spre afară (normala laturii), iese din toate poligoanele.
   */
  margine(pas: number): PctD[] {
    const out: PctD[] = [];
    for (const P of this.poligoane) {
      let arie = 0;
      for (let q = 0; q < P.length; q++) { const a = P[q]!, b = P[(q + 1) % P.length]!; arie += a.x * b.y - b.x * a.y; }
      const semn = arie >= 0 ? 1 : -1;
      for (let q = 0; q < P.length; q++) {
        const a = P[q]!, b = P[(q + 1) % P.length]!, L = Math.hypot(b.x - a.x, b.y - a.y);
        if (L === 0) continue;
        const nx = (semn * (b.y - a.y)) / L, ny = (-semn * (b.x - a.x)) / L;
        const n = Math.max(1, Math.ceil(L / pas));
        for (let k = 0; k <= n; k++) {
          const x = a.x + ((b.x - a.x) * k) / n, y = a.y + ((b.y - a.y) * k) / n;
          if (!this.inauntru(x + nx * 1e-4, y + ny * 1e-4)) out.push({ x, y });
        }
      }
    }
    return out;
  }
}

/** Un index pe găleți al unor puncte (x, y), pentru cea mai apropiată distanță până la o rază. */
class PuncteD {
  private readonly galeti = new Map<string, number[]>();
  private readonly xy: readonly (readonly [number, number])[];
  private readonly h: number;
  constructor(xy: readonly (readonly [number, number])[], h: number) {
    this.xy = xy;
    this.h = h;
    xy.forEach(([x, y], k) => {
      const c = `${Math.floor(x / h)},${Math.floor(y / h)}`, l = this.galeti.get(c);
      if (l) l.push(k); else this.galeti.set(c, [k]);
    });
  }

  /** Cea mai mică distanță de la (x, y) la puncte, căutată până la `pana`; peste, `Infinity`. */
  distanta(x: number, y: number, pana: number): number {
    let d = Infinity;
    const h = this.h;
    for (let gi = Math.floor((x - pana) / h); gi <= Math.floor((x + pana) / h); gi++) {
      for (let gj = Math.floor((y - pana) / h); gj <= Math.floor((y + pana) / h); gj++) {
        for (const k of this.galeti.get(`${gi},${gj}`) ?? []) {
          const [px, py] = this.xy[k]!;
          d = Math.min(d, Math.hypot(px - x, py - y));
        }
      }
    }
    return d <= pana ? d : Infinity;
  }
}

/** O secțiune a programului, după comentariul ei, cu freza care o taie. */
export type SectiuneD = { readonly re: RegExp; readonly freza: FrezaO };

export type CazDecupareD = {
  /** Amprenta piesei, pe hârtie, în lume. */
  readonly amprenta: AmprentaD;
  /** Eticheta secțiunii decupării (comentariul ei) și diametrul frezei ei (plată). */
  readonly decupare: RegExp;
  readonly diametru: number;
  readonly pas: number;
  readonly grosime: number;
  /**
   * Urechile cerute: grosimea (mm, de la fundul plăcii), opțional câte (pe tot traseul) și aria minimă a fiecăreia la grosimea
   * plină (mm²). O ureche e o punte între piesă și placa legată de marginea ferestrei. Null = fără urechi.
   */
  readonly urechi: { readonly grosime: number; readonly numar?: number; readonly ariaMin?: number } | null;
  /** Cât poate sta peretele decupării de amprentă, cel mult (mm). */
  readonly marja: number;
  /** Celelalte secțiuni ale programului (degroșarea, finisarea), cu frezele lor; una necunoscută e o greșeală a probei. */
  readonly alte?: readonly SectiuneD[];
  /** Fereastra simulatorului de material (în lume) și pasul grilei lui. */
  readonly fereastra: { readonly x0: number; readonly y0: number; readonly x1: number; readonly y1: number };
  readonly pasGrila: number;
  /** Toleranța coordonatelor scrise (mm); implicit 0,002 (trei zecimale, rotunjite la fiecare capăt). */
  readonly tol?: number;
};

export type IncalcareD = {
  readonly fel: 'piesa' | 'stransa' | 'pas' | 'rapida' | 'strapunsa' | 'ureche' | 'desprinsa' | 'gol' | 'sectiune';
  readonly mesaj: string;
};

export type MasuriD = {
  /** Pozițiile de tăiere ale decupării sub fața plăcii. */
  readonly pozitii: number;
  /** Cea mai mică distanță de la axa frezei la amprentă, pe acele poziții. */
  readonly minDistanta: number;
  /** Cel mai mare (distanța − R) de la amprentă la axa trecerii de jos, pe pozițiile judecate. */
  readonly maxMargine: number;
  /** Cel mai mare (distanța − R√2) de la un punct al marginii amprentei la trecerea de jos (acoperirea). */
  readonly maxAcoperire: number;
  /** Cel mai adânc lemn luat de o tăiere (pe tot programul) și de o rapidă. */
  readonly adancimeMax: number;
  readonly rapidaMax: number;
  /** Coloanele străpunse, câte sunt și câte nu stau lângă decupare. */
  readonly strapunse: number;
  /** Componentele urechilor (coloane netăiate până la fund, sub drumul decupării) și cea mai mică dintre grosimile lor maxime. */
  readonly urechi: number;
  readonly grosimeUrechiMin: number;
  /** Aria fiecărei urechi la grosimea plină (coloanele cu lemn până la vârful urechii), în mm², și cea mai mică. */
  readonly ariiUrechi: readonly number[];
  readonly ariaUrechiMin: number;
  /** Componentele sub drum care nu sunt punți (nu ating lemnul de ambele părți): așchii de pe fundul canalului, nu urechi. */
  readonly fragmente: number;
  /** Piesa e legată de marginea ferestrei prin lemnul de la fund. */
  readonly tinuta: boolean;
};

/** Judecata unui program cu o decupare 3D (vezi capul fișierului). */
export function judecaDecuparea(text: string, caz: CazDecupareD): { readonly incalcari: IncalcareD[]; readonly masuri: MasuriD } {
  const inc: IncalcareD[] = [];
  const R = caz.diametru / 2, G = caz.grosime, tol = caz.tol ?? 0.002, EPS = 1e-6;
  const mutari = citesteD(text);
  const PAS_ES = Math.min(0.05, caz.pasGrila / 2);
  const fmt = (v: number): string => v.toFixed(3);
  // 1. Pozițiile decupării sub față: nu aduc discul frezei peste amprentă.
  const dec = mutari.filter((m) => caz.decupare.test(m.sectiune));
  if (!dec.some((m) => !m.rapida)) inc.push({ fel: 'gol', mesaj: 'programul n-are secțiunea decupării' });
  const jos = G - (caz.urechi?.grosime ?? 0);
  let pozitii = 0, minDistanta = Infinity;
  const deJos: Array<readonly [number, number]> = [], fund: Array<readonly [number, number]> = [];
  // Trecerea de jos, pe bucăți neîntrerupte (o rapidă sau o poziție deasupra vârfului urechilor rupe bucata).
  const bucatiJos: Array<Array<readonly [number, number]>> = [];
  let bucata: Array<readonly [number, number]> = [];
  const rupe = (): void => { if (bucata.length > 0) bucatiJos.push(bucata); bucata = []; };
  for (const m of dec) {
    if (m.rapida) { rupe(); continue; }
    for (const [x, y, z] of [m.a, ...esantioaneD(m, PAS_ES)]) {
      if (z <= -jos + EPS) bucata.push([x, y]);
      else rupe();
      if (!(z < -EPS)) continue;
      pozitii++;
      if (z <= -jos + EPS) deJos.push([x, y]);
      if (z <= -G + EPS) fund.push([x, y]);
      const d = caz.amprenta.distanta(x, y, R + 1);
      if (d < minDistanta) minDistanta = d;
      if (d < R - tol) inc.push({ fel: 'piesa', mesaj: `freza decupării ajunge la ${fmt(d)} mm de piesă (raza ${fmt(R)}), la X ${fmt(x)}, Y ${fmt(y)}, Z ${fmt(z)}` });
    }
  }
  rupe();
  // 2. Strânsă: (a) axa trecerii de jos stă la cel mult R + marja de amprentă, pe fiecare bucată a ei de la prima până la
  // ultima poziție din bandă (înainte și după, intrarea și ieșirea, ADR 0030, vin din deșeu), iar o bucată care nu intră
  // deloc în bandă e greșită; (b) drumul ei înconjură piesa.
  let maxMargine = -Infinity;
  const margine = ([x, y]: readonly [number, number]): number => caz.amprenta.distanta(x, y, R + caz.marja + 5) - R;
  const inBanda = (q: readonly [number, number]): boolean => margine(q) <= caz.marja + tol;
  for (const b of bucatiJos) {
    const i0 = b.findIndex(inBanda), i1 = b.length - 1 - [...b].reverse().findIndex(inBanda);
    const rea = i0 < 0 ? b[0]! : b.slice(i0, i1 + 1).find((q) => !inBanda(q));
    for (const q of i0 < 0 ? [] : b.slice(i0, i1 + 1)) maxMargine = Math.max(maxMargine, margine(q));
    if (rea) {
      const d = margine(rea);
      inc.push({ fel: 'stransa', mesaj: `pe trecerea de jos, peretele decupării de la X ${fmt(rea[0])}, Y ${fmt(rea[1])} stă la ${Number.isFinite(d) ? fmt(d) : 'peste 5'} mm de piesă (marja ${caz.marja})` });
      break;
    }
  }
  // (c) Acoperirea (recenzia lui 20.2↑a-2: fără ea, o latură netăiată pe trecerea de jos trecea): fiecare punct al marginii
  // piesei are o poziție a trecerii de jos la cel mult R√2 + marja (la un colț concav, axa nu ajunge mai aproape de R√2).
  const ixJos = new PuncteD(deJos, 1), RC = R * Math.SQRT2;
  let maxAcoperire = -Infinity, neacoperit: PctD | null = null;
  for (const q of deJos.length > 0 ? caz.amprenta.margine(0.25) : []) {
    const d = ixJos.distanta(q.x, q.y, RC + caz.marja + 5) - RC;
    if (d > maxAcoperire) { maxAcoperire = d; if (d > caz.marja + tol) neacoperit = q; }
  }
  if (neacoperit) {
    const d = maxAcoperire;
    inc.push({ fel: 'stransa', mesaj: `marginea piesei de la X ${fmt(neacoperit.x)}, Y ${fmt(neacoperit.y)} nu e acoperită de trecerea de jos: ${Number.isFinite(d) ? fmt(d) : 'peste 5'} mm peste R√2 (marja ${caz.marja})` });
  }
  if (deJos.length === 0) inc.push({ fel: 'stransa', mesaj: 'decuparea n-are nicio poziție sub vârful urechilor, deci nu înconjură piesa' });
  else {
    for (const P of caz.amprenta.poligoane) {
      const cx = P.reduce((a, p) => a + p.x, 0) / P.length, cy = P.reduce((a, p) => a + p.y, 0) / P.length;
      if (infasurare(deJos, cx, cy) === 0) {
        inc.push({ fel: 'stransa', mesaj: `drumul trecerii de jos nu înconjură piesa (punctul X ${fmt(cx)}, Y ${fmt(cy)} rămâne afară)` });
        break;
      }
    }
  }
  // 3. Pasul, pe tot programul, cu frezele secțiunilor.
  const frezaDe = (s: string): FrezaO | null => {
    if (caz.decupare.test(s)) return { fel: 'plata', R };
    return (caz.alte ?? []).find((x) => x.re.test(s))?.freza ?? null;
  };
  const blocuri: Array<{ pasi: PasO[]; f: FrezaO }> = [];
  let ultim: PasO | null = null;
  for (const m of mutari) {
    const f = frezaDe(m.sectiune);
    if (!f) {
      if (m.a[2] < -EPS || m.b[2] < -EPS) inc.push({ fel: 'sectiune', mesaj: `secțiunea „${m.sectiune}” taie, dar proba nu-i spune freza` });
      ultim = { x: m.b[0], y: m.b[1], z: m.b[2], rapida: true };
      continue;
    }
    let b = blocuri[blocuri.length - 1];
    if (!b || b.f !== f) {
      b = { pasi: [ultim ?? { x: m.a[0], y: m.a[1], z: m.a[2], rapida: true }], f };
      blocuri.push(b);
    }
    // O linie rămâne o singură mutare (adâncimea se măsoară pe mutare: o plonjare de 18 mm ia 18 mm, nu câte un eșantion);
    // arcul, în coarde scurte.
    for (const [x, y, z] of m.tip === 'linie' ? [m.b] : esantioaneD(m, PAS_ES)) b.pasi.push({ x, y, z, rapida: m.rapida });
    ultim = b.pasi[b.pasi.length - 1]!;
  }
  const sim = materialSecventaO(blocuri, caz.fereastra, caz.pasGrila, 0, PAS_ES);
  const adancimeMax = Math.max(0, ...sim.blocuri.map((x) => x.taiere)), rapidaMax = Math.max(0, ...sim.blocuri.map((x) => x.rapida));
  const undeMax = sim.blocuri.reduce<MaterialO | null>((a, x) => (a === null || x.taiere > a.taiere ? x : a), null)?.unde;
  if (adancimeMax > caz.pas + 0.01) inc.push({ fel: 'pas', mesaj: `o tăiere ia ${fmt(adancimeMax)} mm de lemn (pasul ${caz.pas})${undeMax ? `, la X ${fmt(undeMax.x)}, Y ${fmt(undeMax.y)}, Z ${fmt(undeMax.z)}` : ''}` });
  if (rapidaMax > 0.001) inc.push({ fel: 'rapida', mesaj: `o rapidă trece prin ${fmt(rapidaMax)} mm de lemn` });
  // 4. Străpunsă doar de decupare, pe drumul ei; 5. urechile și piesa ținută.
  const { lemn } = sim, nx = lemn.nx, ny = lemn.ny, H = lemn.H, pg = lemn.pasGrila;
  const ixFund = new PuncteD(fund, 1);
  let strapunse = 0, departe = 0;
  const cx = (i: number): number => lemn.zona.x0 + (i + 0.5) * pg, cy = (j: number): number => lemn.zona.y0 + (j + 0.5) * pg;
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      if (!(H[j * nx + i]! <= -G + EPS)) continue;
      strapunse++;
      const x = cx(i), y = cy(j);
      if (caz.amprenta.inauntru(x, y)) {
        if (departe++ === 0) inc.push({ fel: 'strapunsa', mesaj: `placa e străpunsă în piesă, la X ${fmt(x)}, Y ${fmt(y)}` });
      } else if (ixFund.distanta(x, y, R + pg + PAS_ES) === Infinity) {
        if (departe++ === 0) inc.push({ fel: 'strapunsa', mesaj: `placa e străpunsă departe de decupare, la X ${fmt(x)}, Y ${fmt(y)}` });
      }
    }
  }
  // Urechile: componentele de coloane netăiate până la fund, sub drumul de jos al decupării (pozițiile la vârful urechilor sau
  // mai jos, la mai puțin de R − o celulă de el; acolo freza a trecut, deci coloana e sub față).
  const sub = new Uint8Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (H[j * nx + i]! > -G + EPS && H[j * nx + i]! < -EPS && ixJos.distanta(cx(i), cy(j), R - pg) !== Infinity) sub[j * nx + i] = 1;
  // O ureche e o PUNTE: componenta atinge lemnul de la fund din afara benzii de ambele părți, spre piesă (o coloană la mai puțin
  // de R de amprentă) și spre placă. O așchie rămasă pe fundul canalului, la marginea frontului de lângă flancul unei urechi
  // (sub 0,2 mm, între coloane străpunse), nu leagă nimic: se numără deoparte (`fragmente`), nu ca ureche.
  // Placa: lemnul de la fund legat de marginea ferestrei, fără urechi și fără partea piesei (o insulă rămasă într-o cavitate a
  // piesei nu e placă: recenzia lui 20.2↑a-2), legat doar prin lemn gros cel puțin cât freza (recenzia lui 20.2↑a-3: o fâșie de
  // 0,5 mm între cele două treceri din gura unui inel nu ține o insulă). Pe grilă: miezul sunt celulele fără nicio celulă
  // străină (tăiată, sub drum sau lângă piesă) la mai puțin de D / 2 (în afara ferestrei, lemn); umplerea din marginea ferestrei
  // merge prin miez; placa e lemnul la cel mult D / 2 de miezul atins.
  const laPiesaK = (a: number, b: number): boolean => caz.amprenta.distanta(cx(a), cy(b), R) < R;
  const lemnPlaca = new Uint8Array(nx * ny);
  for (let k = 0; k < nx * ny; k++) { const a = k % nx, b = (k - a) / nx; if (!sub[k] && H[k]! > -G + EPS && !laPiesaK(a, b)) lemnPlaca[k] = 1; }
  const rc = R / pg, rc2 = rc * rc, ri = Math.ceil(rc);
  const miez = new Uint8Array(nx * ny);
  for (let b = 0; b < ny; b++) {
    for (let a = 0; a < nx; a++) {
      if (!lemnPlaca[b * nx + a]) continue;
      let gros = true;
      for (let dj = -ri; dj <= ri && gros; dj++) for (let di = -ri; di <= ri; di++) {
        if (di * di + dj * dj >= rc2) continue;
        const aa = a + di, bb = b + dj;
        if (aa < 0 || bb < 0 || aa >= nx || bb >= ny) continue;
        if (!lemnPlaca[bb * nx + aa]) { gros = false; break; }
      }
      if (gros) miez[b * nx + a] = 1;
    }
  }
  const atins = new Uint8Array(nx * ny), coadaP: number[] = [];
  const puneP = (k: number): void => { if (!atins[k] && miez[k]) { atins[k] = 1; coadaP.push(k); } };
  for (let i = 0; i < nx; i++) { puneP(i); puneP((ny - 1) * nx + i); }
  for (let j = 0; j < ny; j++) { puneP(j * nx); puneP(j * nx + nx - 1); }
  while (coadaP.length > 0) {
    const c = coadaP.pop()!, i = c % nx;
    if (i > 0) puneP(c - 1);
    if (i < nx - 1) puneP(c + 1);
    if (c >= nx) puneP(c - nx);
    if (c < (ny - 1) * nx) puneP(c + nx);
  }
  const placa = new Uint8Array(nx * ny);
  for (let b = 0; b < ny; b++) {
    for (let a = 0; a < nx; a++) {
      if (!atins[b * nx + a]) continue;
      for (let dj = -ri; dj <= ri; dj++) for (let di = -ri; di <= ri; di++) {
        if (di * di + dj * dj > rc2) continue;
        const aa = a + di, bb = b + dj;
        if (aa >= 0 && bb >= 0 && aa < nx && bb < ny && lemnPlaca[bb * nx + aa]) placa[bb * nx + aa] = 1;
      }
    }
  }
  const vazut = new Uint8Array(nx * ny);
  let urechi = 0, fragmente = 0, grosimeUrechiMin = Infinity, ariaUrechiMin = Infinity;
  const ariiUrechi: number[] = [];
  const spre = (k: number, a: number, b: number): 0 | 1 | 2 => {
    if (sub[k] || !(H[k]! > -G + EPS)) return 0;
    if (laPiesaK(a, b)) return 1;
    return placa[k] ? 2 : 0;
  };
  const plina = -G + (caz.urechi?.grosime ?? 0) - 0.05;
  for (let s = 0; s < nx * ny; s++) {
    if (!sub[s] || vazut[s]) continue;
    let max = 0, laPiesa = false, laPlaca = false, plin = 0;
    const stiva = [s];
    vazut[s] = 1;
    while (stiva.length > 0) {
      const c = stiva.pop()!, i = c % nx, j = (c - i) / nx;
      max = Math.max(max, H[c]! + G);
      if (H[c]! >= plina) plin++;
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const a = i + di, b = j + dj, k = b * nx + a;
        if (a < 0 || b < 0 || a >= nx || b >= ny || vazut[k]) continue;
        if (!sub[k]) {
          const d = spre(k, a, b);
          if (d === 1) laPiesa = true; else if (d === 2) laPlaca = true;
          continue;
        }
        vazut[k] = 1;
        stiva.push(k);
      }
    }
    if (!(laPiesa && laPlaca)) { fragmente++; continue; }
    urechi++;
    grosimeUrechiMin = Math.min(grosimeUrechiMin, max);
    ariiUrechi.push(plin * pg * pg);
    ariaUrechiMin = Math.min(ariaUrechiMin, plin * pg * pg);
  }
  if (caz.urechi) {
    if (urechi === 0) inc.push({ fel: 'ureche', mesaj: 'decuparea n-a lăsat nicio ureche' });
    else if (grosimeUrechiMin < caz.urechi.grosime - 0.02) inc.push({ fel: 'ureche', mesaj: `o ureche are cel mult ${fmt(grosimeUrechiMin)} mm (cerută ${caz.urechi.grosime})` });
    if (caz.urechi.numar !== undefined && urechi !== caz.urechi.numar) inc.push({ fel: 'ureche', mesaj: `decuparea a lăsat ${urechi} urechi (cerute ${caz.urechi.numar})` });
    if (caz.urechi.ariaMin !== undefined && urechi > 0 && ariaUrechiMin < caz.urechi.ariaMin) {
      inc.push({ fel: 'ureche', mesaj: `o ureche are la grosimea plină doar ${fmt(ariaUrechiMin)} mm² (cel puțin ${caz.urechi.ariaMin})` });
    }
  }
  // Piesa ținută: umplerea din placă (lemnul gros legat de marginea ferestrei), prin coloanele cu lemn la fund ale plăcii, ale
  // urechilor (sub drum) și ale piesei, ajunge la o coloană a amprentei. O fâșie subțire sau o insulă (lemn la fund în afara
  // plăcii și departe de piesă) nu leagă nimic (felia 20.2↑a-4).
  const legat = new Uint8Array(nx * ny), coada: number[] = [];
  const pune = (k: number): void => {
    if (legat[k] || !(H[k]! > -G + 0.01)) return;
    const a = k % nx, b = (k - a) / nx;
    if (!placa[k] && !sub[k] && !laPiesaK(a, b)) return;
    legat[k] = 1; coada.push(k);
  };
  for (let k = 0; k < nx * ny; k++) if (placa[k]) pune(k);
  while (coada.length > 0) {
    const c = coada.pop()!, i = c % nx, j = (c - i) / nx;
    if (i > 0) pune(c - 1);
    if (i < nx - 1) pune(c + 1);
    if (j > 0) pune(c - nx);
    if (j < ny - 1) pune(c + nx);
  }
  let tinuta = false, inPiesa = 0;
  for (let j = 0; j < ny && !tinuta; j++) {
    for (let i = 0; i < nx; i++) {
      if (!caz.amprenta.inauntru(cx(i), cy(j))) continue;
      inPiesa++;
      if (legat[j * nx + i]) { tinuta = true; break; }
    }
  }
  if (inPiesa === 0) inc.push({ fel: 'gol', mesaj: 'nicio coloană a grilei nu cade în piesă: fereastra sau amprenta e greșită' });
  if (caz.urechi && !tinuta) inc.push({ fel: 'desprinsa', mesaj: 'piesa nu mai e legată de placă: cade la decupare' });
  return {
    incalcari: inc,
    masuri: { pozitii, minDistanta, maxMargine, maxAcoperire, adancimeMax, rapidaMax, strapunse, urechi, fragmente, grosimeUrechiMin, ariiUrechi, ariaUrechiMin, tinuta },
  };
}

/** Poligonul convex înscris în cercul (cx, cy, r), cu n laturi și primul vârf la unghiul `start` (radiani). */
export function cercInscrisD(cx: number, cy: number, r: number, n: number, start = 0): PctD[] {
  return Array.from({ length: n }, (_, k) => ({ x: cx + r * Math.cos(start + (2 * Math.PI * k) / n), y: cy + r * Math.sin(start + (2 * Math.PI * k) / n) }));
}

/**
 * Amprenta unui relief pe hârtie: triunghiurile modelului exact (prin centrele celulelor, diagonala B–C, rândul de margine:
 * ca `relief3d.ts`), care urcă peste baza lui (cea mai joasă valoare) cu mai mult de `e`, aduse în lume prin rotirea `unghi`
 * (grade) și mutarea (x0, y0). `valori[j · nx + i]`, rândul j în sus, celula c.
 */
export function amprentaReliefD(valori: ArrayLike<number>, nx: number, ny: number, c: number, x0: number, y0: number, unghi = 0, e = 1e-9): PctD[][] {
  let min = Infinity;
  for (let k = 0; k < nx * ny; k++) min = Math.min(min, valori[k]!);
  const xs = (k: number, n: number): number => (k <= 0 ? 0 : k >= n + 1 ? n * c : (k - 0.5) * c);
  const v = (k: number, l: number): number => valori[Math.min(ny - 1, Math.max(0, l - 1)) * nx + Math.min(nx - 1, Math.max(0, k - 1))]!;
  const t = (unghi * Math.PI) / 180, co = Math.cos(t), si = Math.sin(t);
  const lume = (x: number, y: number): PctD => ({ x: x0 + co * x - si * y, y: y0 + si * x + co * y });
  const out: PctD[][] = [];
  for (let l = 0; l <= ny; l++) {
    for (let k = 0; k <= nx; k++) {
      for (const tri of [[[k, l], [k + 1, l], [k, l + 1]], [[k + 1, l], [k + 1, l + 1], [k, l + 1]]] as const) {
        if (!tri.some(([a, b]) => v(a, b) > min + e)) continue;
        out.push(tri.map(([a, b]) => lume(xs(a, nx), xs(b, ny))));
      }
    }
  }
  return out;
}
