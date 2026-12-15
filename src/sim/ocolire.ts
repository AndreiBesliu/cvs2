/**
 * Ocolirea mandrinei (ADR 0395 §1–§2, felia 21.D↑b): programul ridicat acolo unde ansamblul de deasupra frezei (coada, mandrina,
 * motorul) ar atinge lemnul. Pură, peste judecata coliziunii (`coliziune.ts`: aceeași fereastră, aceleași bucăți, aceeași lipsă),
 * fără interfață. Doar pe operațiile cerute (finisarea și degroșarea pe relief și pe model, §3), cu pasul pe trecere și avansul de
 * plonjare ale fiecăreia.
 *
 * Programul se parcurge în ordinea lui pe două câmpuri: lemnul programului ocolit (F) și lemnul programului de azi (F0). Pe o
 * operație ocolită, fiecare mutare de sub fața plăcii se taie în bucăți ca la judecată (cel mult 4 celule); fiecare bucată urcă
 * întreagă cu L = max(L_c, L_p), rotunjit în sus la 0,001 mm:
 * - L_c (§1): cea mai mare lipsă a ei, pe lemnul de acum: ridicată cu atât, lipsa fiecărei părți scade exact cu atât;
 * - L_p (§2.3): pe celulele unde ocolirea a lăsat lemn (F > F0), scula să nu muște mai mult decât pasul p: pentru fiecare
 *   asemenea celulă la distanța d ≤ R de bucată, v − p − h(d) − z_min (z_min, cel mai jos Z al bucății pe porțiunea ei aflată la
 *   cel mult R de celulă), o margine de sus a mușcăturii (z(t) ≥ z_min și h(d(t)) ≥ h(d_min)), deci sigură: ridicarea nu iese mai
 *   mică decât trebuie (o margine strânsă sub mușcătura adevărată ar fi nesigură); la freza plată, exactă. Mușcătura e a
 *   mutării întregi, ca în oracolul reliefului: v e lemnul de dinaintea mutării de azi, nu al bucății de dinainte (altfel o
 *   plonjare de 6 mm în lemnul lăsat, tăiată în bucăți de 1 mm, ar mușca „doar” câte 1 mm); mutările doar pe Z dintr-un loc, la
 *   rând, sunt o singură mutare (lemnul de dinaintea primei), ca două coborâri de câte 3 să nu facă împreună 6.
 * Bucățile cu L = 0 rămân unde erau; o mutare fără nicio bucată ridicată se scrie neîmpărțită (§1). Două bucăți ridicate diferit
 * se leagă pe Z: urcarea cu avansul mutării, coborârea cu avansul de plonjare. O rapidă de sub față care ar atinge sau ar trece
 * prin lemnul lăsat se rescrie (§2.4): sus la Z sigur, rapida acolo, coborârea cu avansul de plonjare, judecată ca o tăiere. Un
 * arc pe o operație ocolită se refuză (§3: programul lor are doar linii). Celelalte operații rămân cum sunt (se taie doar, pe
 * amândouă câmpurile).
 *
 * Programul ocolit se judecă din nou pe aceeași fereastră (`fereastra` din rezultat, dată judecății ca `fereastra`), deci pe
 * aceleași celule: atingerile rămase sunt cel mult de ordinul unui ulp al câmpului. Oracolul independent: `test/oracles/ocolire.ts`.
 */
import { desfa } from '../ir/blocuri.ts';
import type { Miscare, Program } from '../ir/ir.ts';
import { SH, valoare } from './camp.ts';
import {
  BUCATA_CELULE, campColiziune, fereastraPeFoaie, hMinim, lipsaPeBucata, partiAnsamblu,
  type AnsambluSim, type CampColiziune, type FereastraColiziune, type MasinaSim, type ParteAnsamblu, type ParteJudecata,
} from './coliziune.ts';
import { inaltimeSilueta, silueta, taieArc, taieLinie, type Silueta } from './nucleu.ts';
import { baleiajSimulat, pregatesteProgram } from './program.ts';
import { atan2D, cosD, sinD } from './unghi.ts';

/** O operație ocolită: pasul ei pe trecere (§2.3) și avansul de plonjare (coborârile adăugate). */
export type OperatieOcolita = { readonly pas: number; readonly avansPlonjare: number };

export type CerereOcolire = {
  readonly foaie: { readonly latime: number; readonly inaltime: number };
  readonly program: Program;
  /** Frezele cu lungimea liberă, după numărul lor (ca la judecată). */
  readonly freze: ReadonlyMap<number, AnsambluSim>;
  readonly masina: MasinaSim;
  /** Operațiile ocolite, după cheia lor din etichete (`<piesă>/<operație>`). */
  readonly operatii: ReadonlyMap<string, OperatieOcolita>;
};

/** Un loc ocolit, pe freză, operație și element: părțile care atingeau, ridicarea cea mai mare și unde, lungimea XY ridicată. */
export type LocOcolit = {
  readonly numar: number;
  readonly operatie?: string;
  readonly element?: string;
  readonly parti: readonly ParteAnsamblu[];
  readonly ridicare: number;
  readonly x: number;
  readonly y: number;
  readonly lungime: number;
};

export type RezultatOcolire =
  | { readonly ok: true; readonly program: Program; readonly locuri: readonly LocOcolit[]; readonly fereastra: FereastraColiziune | null }
  | { readonly ok: false; readonly motiv: string };

/** Zecimalele postului: o ridicare se rotunjește în sus la ele (§1), ca valoarea scrisă să nu coboare sub cea socotită. */
const ZECIMALE = 1000;
/** Sub atât, două câmpuri sunt egale (Float32 la zeci de mm: ulp-ul e de ordinul 1e-6). */
const EPS_LEMN = 1e-4;
const ORDINE_PARTI: Record<ParteAnsamblu, number> = { coada: 0, mandrina: 1, motorul: 2 };

type Unealta = { readonly numar: number; readonly T: Silueta; readonly parti: readonly ParteJudecata[] | null; readonly prag: number };

export function ocoleste(c: CerereOcolire): RezultatOcolire {
  // Blocurile de tăieri ale reliefului (ADR 0324) se parcurg ca programul desfăcut; programul scris are tăierile lor una câte una,
  // iar fără nimic de ocolit rămâne cel dat, cu blocurile lui.
  const p = desfa(c.program), masina = c.masina, m = masina.marja;
  const sim = pregatesteProgram(p, 0);
  if (!sim.ok) return { ok: false, motiv: sim.motiv };
  const unealta = (s: Program['scula']): Unealta => {
    const T = silueta({ forma: s.forma ?? { tip: 'plata' }, diametru: s.diametru });
    const a = c.freze.get(s.numar);
    const parti = a ? partiAnsamblu(a, s.diametru, masina) : null;
    return { numar: s.numar, T, parti, prag: parti ? -(hMinim(parti) - m) : -Infinity };
  };
  const ocolita = (op: string | undefined): OperatieOcolita | undefined => (op === undefined ? undefined : c.operatii.get(op));

  // 1. Fereastra: mutările de sub prag ale frezelor judecate (lărgite cu ansamblul și marja) și mutările de sub față ale
  // operațiilor ocolite (lărgite cu raza frezei), ca o singură cutie; celula, ca la judecată.
  let u = unealta(p.scula);
  let ext = 0, bx0 = Infinity, by0 = Infinity, bx1 = -Infinity, by1 = -Infinity, areOcolite = false;
  {
    let x: number | undefined, y: number | undefined, z: number | undefined, jos = false, op: string | undefined;
    for (const mi of p.miscari) {
      if (mi.tip === 'eticheta') { if (mi.operatie !== undefined) op = mi.operatie; continue; }
      if (mi.tip === 'schimba-scula') { u = unealta(mi.scula); continue; }
      if (mi.tip === 'burghie') { jos = mi.jos.length > 0; continue; }
      if (mi.tip !== 'rapida' && mi.tip !== 'taiere' && mi.tip !== 'arc') continue;
      const nx = mi.la.X ?? x, ny = mi.la.Y ?? y, nz = mi.la.Z ?? z;
      if (x !== undefined && y !== undefined && z !== undefined && nx !== undefined && ny !== undefined && nz !== undefined) {
        const judecat = u.parti !== null && !jos && Math.min(z, nz) < u.prag;
        const ocol = ocolita(op) !== undefined && Math.min(z, nz) < 0;
        if (judecat || ocol) {
          let r = 0, cx = 0, cy = 0;
          if (mi.tip === 'arc') { cx = mi.centru.x; cy = mi.centru.y; r = Math.sqrt((x - cx) * (x - cx) + (y - cy) * (y - cy)); }
          if (mi.tip === 'arc') { bx0 = Math.min(bx0, cx - r); bx1 = Math.max(bx1, cx + r); by0 = Math.min(by0, cy - r); by1 = Math.max(by1, cy + r); }
          bx0 = Math.min(bx0, x, nx); bx1 = Math.max(bx1, x, nx); by0 = Math.min(by0, y, ny); by1 = Math.max(by1, y, ny);
          if (judecat) for (const q of u.parti!) ext = Math.max(ext, q.rMax + m);
          if (ocol) { ext = Math.max(ext, u.T.R); areOcolite = true; }
        }
      }
      x = nx; y = ny; z = nz;
    }
  }
  if (!areOcolite || !(bx1 >= bx0)) return { ok: true, program: c.program, locuri: [], fereastra: null };
  const w = fereastraPeFoaie(c.foaie, bx0, by0, bx1, by1, ext + 2);
  if (w === null) return { ok: true, program: c.program, locuri: [], fereastra: null };

  // 2. Cele două câmpuri și dalele în care diferă (unde F > F0 poate fi).
  const C = campColiziune(w), C0 = campColiziune(w), F = C.F, F0 = C0.F;
  const diferit = new Uint8Array(F.ntx * F.nty);
  const marcheaza = (x0: number, y0: number, x1: number, y1: number): void => {
    const i0 = Math.max(0, Math.floor((x0 - F.x0) / F.celula) >> SH), i1 = Math.min(F.ntx - 1, Math.floor((x1 - F.x0) / F.celula) >> SH);
    const j0 = Math.max(0, Math.floor((y0 - F.y0) / F.celula) >> SH), j1 = Math.min(F.nty - 1, Math.floor((y1 - F.y0) / F.celula) >> SH);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) diferit[j * F.ntx + i] = 1;
  };
  const taie = (K: CampColiziune, T: Silueta, ax: number, ay: number, az: number, bx: number, by: number, bz: number): void => {
    if (az >= 0 && bz >= 0) return;
    taieLinie(K.F, T, ax, ay, az, bx, by, bz);
    const R = T.R + K.F.celula;
    K.murdar(Math.min(ax, bx) - R, Math.min(ay, by) - R, Math.max(ax, bx) + R, Math.max(ay, by) + R);
  };
  /** O tăietură doar pe F (programul ocolit diferă aici de cel de azi): dalele ei se marchează. */
  const taieDoarF = (T: Silueta, ax: number, ay: number, az: number, bx: number, by: number, bz: number): void => {
    if (az >= 0 && bz >= 0) return;
    taie(C, T, ax, ay, az, bx, by, bz);
    const R = T.R + F.celula;
    marcheaza(Math.min(ax, bx) - R, Math.min(ay, by) - R, Math.max(ax, bx) + R, Math.max(ay, by) + R);
  };

  /** Lemnul celulelor din jurul unui loc (F și F0), ținut la începutul mutărilor doar pe Z de acolo. */
  type Instantaneu = { readonly x: number; readonly y: number; readonly i0: number; readonly j0: number; readonly ni: number; readonly nj: number; readonly v: Float32Array; readonly v0: Float32Array };
  const instantaneu = (px: number, py: number, R: number): Instantaneu => {
    const cel = F.celula;
    const i0 = Math.max(0, Math.floor((px - R - F.x0) / cel)), i1 = Math.min(F.nx - 1, Math.floor((px + R - F.x0) / cel));
    const j0 = Math.max(0, Math.floor((py - R - F.y0) / cel)), j1 = Math.min(F.ny - 1, Math.floor((py + R - F.y0) / cel));
    const ni = Math.max(0, i1 - i0 + 1), nj = Math.max(0, j1 - j0 + 1);
    const v = new Float32Array(ni * nj), v0 = new Float32Array(ni * nj);
    for (let j = 0; j < nj; j++) for (let i = 0; i < ni; i++) { v[j * ni + i] = valoare(F, i0 + i, j0 + j); v0[j * ni + i] = valoare(F0, i0 + i, j0 + j); }
    return { x: px, y: py, i0, j0, ni, nj, v, v0 };
  };
  /** Instantaneul mutărilor doar pe Z de acum (null după o mutare în XY). */
  let varfAcum: Instantaneu | null = null;

  /**
   * Mușcătura cea mai mare a bucății A → B în lemnul lăsat de ocolire (celulele cu F > F0, la cel mult R de bucată), ca margine
   * de sus: v − h(d) − z_min (scula nu coboară sub z_min + h(d_min) pe bucată, deci mușcătura adevărată e cel mult atât); cu
   * `inst`, lemnul celulelor lui e cel ținut în el. −Infinity: nicio asemenea celulă.
   */
  const muscaturaLasat = (T: Silueta, ax: number, ay: number, az: number, bx: number, by: number, bz: number, inst: Instantaneu | null = null): number => {
    const R = T.R, ex = bx - ax, ey = by - ay, a2 = ex * ex + ey * ey, cel = F.celula;
    const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - R - F.x0) / cel)), i1 = Math.min(F.nx - 1, Math.floor((Math.max(ax, bx) + R - F.x0) / cel));
    const j0 = Math.max(0, Math.floor((Math.min(ay, by) - R - F.y0) / cel)), j1 = Math.min(F.ny - 1, Math.floor((Math.max(ay, by) + R - F.y0) / cel));
    let best = -Infinity;
    for (let tj = j0 >> SH; tj <= j1 >> SH; tj++) {
      for (let ti = i0 >> SH; ti <= i1 >> SH; ti++) {
        if (diferit[tj * F.ntx + ti] === 0) continue;
        const jj0 = Math.max(j0, tj << SH), jj1 = Math.min(j1, ((tj + 1) << SH) - 1), ii0 = Math.max(i0, ti << SH), ii1 = Math.min(i1, ((ti + 1) << SH) - 1);
        for (let j = jj0; j <= jj1; j++) {
          const qy = F.y0 + (j + 0.5) * cel;
          for (let i = ii0; i <= ii1; i++) {
            const ii = inst ? i - inst.i0 : -1, jj = inst ? j - inst.j0 : -1;
            const dinInst = inst !== null && ii >= 0 && jj >= 0 && ii < inst.ni && jj < inst.nj;
            const v = dinInst ? inst.v[jj * inst.ni + ii]! : valoare(F, i, j);
            if (!(v > (dinInst ? inst.v0[jj * inst.ni + ii]! : valoare(F0, i, j)) + EPS_LEMN)) continue;
            const qx = F.x0 + (i + 0.5) * cel;
            // Porțiunea bucății la cel mult R de celulă: |A + t·e − q|² ≤ R², t ∈ [0, 1]; d_min, cea mai mică distanță.
            const fx = ax - qx, fy = ay - qy, cc = fx * fx + fy * fy - R * R;
            let lo = 0, hi = 1, tm = 0;
            if (a2 < 1e-18) {
              if (cc > 0) continue;
            } else {
              const b = fx * ex + fy * ey, disc = b * b - a2 * cc;
              if (disc < 0) continue;
              const sq = Math.sqrt(disc);
              lo = Math.max(0, (-b - sq) / a2);
              hi = Math.min(1, (-b + sq) / a2);
              if (lo > hi) continue;
              tm = Math.min(1, Math.max(0, -b / a2));
            }
            const dx = fx + ex * tm, dy = fy + ey * tm, d = Math.sqrt(dx * dx + dy * dy);
            const zMin = Math.min(az + (bz - az) * lo, az + (bz - az) * hi);
            const musc = v - inaltimeSilueta(T, d <= R ? d : R) - zMin;
            if (musc > best) best = musc;
          }
        }
      }
    }
    return best;
  };

  // 3. Programul, mutare cu mutare. (x, y, z): poziția programului de azi; cz: Z-ul scris de programul ocolit (XY e același).
  const out: Miscare[] = [];
  const locuri = new Map<string, { numar: number; operatie?: string; element?: string; parti: Set<ParteAnsamblu>; ridicare: number; x: number; y: number; lungime: number }>();
  let schimbat = false;
  u = unealta(p.scula);
  let operatie: string | undefined, element: string | undefined;
  let x: number | undefined, y: number | undefined, z: number | undefined, cz: number | undefined;
  let jos: { dx: number; dy: number; dz: number; T: Silueta }[] = [];
  /** Avansul de plonjare al ultimei operații ocolite (coborârea înapoi pe traseul de azi, după ea). */
  let plonjare = 0;
  const pas = BUCATA_CELULE * F.celula;

  /**
   * Ridicarea unei bucăți (§1, §2.3), rotunjită în sus: lipsa ei pe lemnul de acum și `Lp`, ridicarea pasului (socotită pe lemnul
   * de dinaintea mutării); partea care atingea cel mai mult, dacă atingea.
   */
  const ridicareBucata = (Lp: number, ax: number, ay: number, az: number, bx: number, by: number, bz: number): { L: number; parte: ParteAnsamblu | null } => {
    const atins = { L: 0, parte: null as ParteAnsamblu | null };
    if (u.parti && jos.length === 0 && Math.min(az, bz) < u.prag) {
      lipsaPeBucata(C, u.parti, m, ax, ay, az, bx, by, bz, 0, () => atins.L, (q, loc) => {
        if (loc.lipsa > atins.L) { atins.L = loc.lipsa; atins.parte = q.parte; }
      });
    }
    const L = Math.max(atins.L, Lp, 0);
    return { L: L > 1e-9 ? Math.ceil(L * ZECIMALE - 1e-9) / ZECIMALE : 0, parte: atins.L > 0 ? atins.parte : null };
  };

  const noteaza = (L: number, parte: ParteAnsamblu | null, mx: number, my: number, lungime: number): void => {
    const cheie = `${u.numar}|${operatie ?? ''}|${element ?? ''}`;
    let l = locuri.get(cheie);
    if (!l) {
      l = { numar: u.numar, ...(operatie !== undefined ? { operatie } : {}), ...(element !== undefined ? { element } : {}), parti: new Set(), ridicare: 0, x: mx, y: my, lungime: 0 };
      locuri.set(cheie, l);
    }
    if (parte) l.parti.add(parte);
    if (L > l.ridicare) { l.ridicare = L; l.x = mx; l.y = my; }
    l.lungime += lungime;
  };

  /** Legătura scrisă pe Z, din cz la zt: urcarea cu `avans`, coborârea cu `plonjareaEi`; tăiată pe F. */
  const leagaZ = (zt: number, avans: number, plonjareaEi: number): void => {
    if (Math.abs(cz! - zt) <= 1e-12) return;
    out.push({ tip: 'taiere', la: { Z: zt }, avans: zt > cz! ? avans : plonjareaEi });
    taieDoarF(u.T, x!, y!, cz!, x!, y!, zt);
    schimbat = true;
    cz = zt;
  };

  /**
   * O tăiere dreaptă a unei operații ocolite, din (x, y) la (nx, ny), cu Z-ul de azi de la z0 la nz: bucățile, evaluate și tăiate
   * în ordinea programului scris (legătura pe Z, apoi bucata), apoi scrise: neîmpărțită (`orig`, când e dată) dacă nimic nu urcă,
   * altfel bucată cu bucată. `taieF0`: F0 se taie cu bucățile de azi (nu și la coborârea unei rapide rescrise, care azi nu există).
   */
  const taiereOcolita = (op: OperatieOcolita, orig: Miscare | null, nx: number, ny: number, z0: number, nz: number, avans: number, taieF0: boolean): void => {
    const x0 = x!, y0 = y!;
    const n = Math.max(1, Math.ceil(Math.max(Math.sqrt((nx - x0) * (nx - x0) + (ny - y0) * (ny - y0)), Math.abs(nz - z0)) / pas));
    const bucati: { az: number; bx: number; by: number; bz: number; L: number }[] = [];
    const zScris0 = cz!;
    const capat = (k: number): readonly [number, number, number] =>
      k === n ? [nx, ny, nz] : [x0 + ((nx - x0) * k) / n, y0 + ((ny - y0) * k) / n, z0 + ((nz - z0) * k) / n];
    // Ridicarea pasului, pe lemnul de dinaintea mutării (niciuna din bucățile ei nu e încă tăiată); pe verticală, pe lemnul de
    // dinaintea primei mutări doar pe Z din locul ăsta.
    const verticala = nx === x0 && ny === y0;
    if (verticala && (varfAcum === null || varfAcum.x !== x0 || varfAcum.y !== y0)) varfAcum = instantaneu(x0, y0, u.T.R);
    const Lp: number[] = [];
    for (let k = 1; k <= n; k++) {
      const [ax, ay, az] = k === 1 ? [x0, y0, z0] : capat(k - 1), [bx, by, bz] = capat(k);
      Lp.push(muscaturaLasat(u.T, ax, ay, az, bx, by, bz, verticala ? varfAcum : null) - op.pas);
    }
    let zF = cz!, px = x0, py = y0, pz = z0;
    for (let k = 1; k <= n; k++) {
      const [ux, uy, uz] = capat(k);
      const { L, parte } = ridicareBucata(Lp[k - 1]!, px, py, pz, ux, uy, uz);
      if (Math.abs(zF - (pz + L)) > 1e-12) taieDoarF(u.T, px, py, zF, px, py, pz + L);
      if (L > 0) {
        taieDoarF(u.T, px, py, pz + L, ux, uy, uz + L);
        noteaza(L, parte, (px + ux) / 2, (py + uy) / 2, Math.sqrt((ux - px) * (ux - px) + (uy - py) * (uy - py)));
      } else {
        taie(C, u.T, px, py, pz, ux, uy, uz);
      }
      if (taieF0) taie(C0, u.T, px, py, pz, ux, uy, uz);
      zF = uz + L;
      bucati.push({ az: pz, bx: ux, by: uy, bz: uz, L });
      px = ux; py = uy; pz = uz;
    }
    let zScris = zScris0;
    const lega = (zt: number): void => {
      if (Math.abs(zScris - zt) <= 1e-12) return;
      out.push({ tip: 'taiere', la: { Z: zt }, avans: zt > zScris ? avans : op.avansPlonjare });
      schimbat = true;
      zScris = zt;
    };
    if (!bucati.some((b) => b.L > 0)) {
      lega(z0);
      if (orig !== null) out.push(orig);
      // Coborârea unei rapide rescrise (pe verticală): doar Z, ca atunci când e ridicată.
      else out.push({ tip: 'taiere', la: nx === x0 && ny === y0 ? { Z: nz } : { X: nx, Y: ny, Z: nz }, avans });
    } else if (nx === x0 && ny === y0) {
      // Pe verticală, bucățile ridicate fac un fierăstrău (jos, sus cu 1 mm, iar jos): scris drept, până la cel mai jos punct atins,
      // apoi la capăt. Acoperă exact ce a tăiat fierăstrăul pe F (același XY), deci câmpul rămâne al programului scris.
      schimbat = true;
      let zJos = Infinity;
      for (const b of bucati) zJos = Math.min(zJos, b.az + b.L, b.bz + b.L);
      lega(zJos);
      lega(zF);
    } else {
      schimbat = true;
      for (const b of bucati) {
        lega(b.az + b.L);
        out.push({ tip: 'taiere', la: { X: b.bx, Y: b.by, Z: b.bz + b.L }, avans });
        zScris = b.bz + b.L;
      }
    }
    cz = zF;
    plonjare = op.avansPlonjare;
  };

  for (const mi of p.miscari) {
    if (mi.tip === 'eticheta') {
      if (mi.element !== undefined) element = mi.element;
      if (mi.operatie !== undefined) operatie = mi.operatie;
      out.push(mi);
      continue;
    }
    if (mi.tip === 'schimba-scula') { u = unealta(mi.scula); varfAcum = null; out.push(mi); continue; }
    if (mi.tip === 'burghie') {
      jos = [];
      for (const n of mi.jos) {
        const b = p.banca?.burghie.find((w2) => w2.numar === n);
        if (b) jos.push({ dx: b.dx, dy: b.dy, dz: b.dz, T: silueta({ forma: { tip: 'v', unghi: b.unghi }, diametru: b.diametru }) });
      }
      out.push(mi);
      continue;
    }
    if (mi.tip !== 'rapida' && mi.tip !== 'taiere' && mi.tip !== 'arc') { out.push(mi); continue; }
    const nx = mi.la.X ?? x, ny = mi.la.Y ?? y, nz = mi.la.Z ?? z;
    if (x === undefined || y === undefined || z === undefined || cz === undefined || nx === undefined || ny === undefined || nz === undefined) {
      out.push(mi);
      x = nx; y = ny; z = nz; cz = mi.la.Z ?? cz;
      continue;
    }
    const op = ocolita(operatie);
    if (nx !== x || ny !== y) varfAcum = null;
    if (mi.tip === 'arc' && op && Math.min(z, nz) < 0) return { ok: false, motiv: `ocolirea primește doar linii, iar operația ${operatie} are un arc sub fața plăcii` };

    // 3a. O tăiere de sub față a unei operații ocolite.
    if (mi.tip === 'taiere' && op && Math.min(z, nz) < 0) {
      taiereOcolita(op, mi, nx, ny, z, nz, mi.avans, true);
      x = nx; y = ny; z = nz;
      continue;
    }

    // 3b. O rapidă a unei operații ocolite care trece sub față (din Z-ul scris): dacă ar atinge sau ar mușca din lemnul lăsat, se
    // rescrie (§2.4).
    const ez = mi.la.Z ?? cz;
    if (mi.tip === 'rapida' && op && Math.min(cz, ez) < 0) {
      const n = Math.max(1, Math.ceil(Math.max(Math.sqrt((nx - x) * (nx - x) + (ny - y) * (ny - y)), Math.abs(ez - cz)) / pas));
      const rau = { da: false };
      for (let k = 1; k <= n && !rau.da; k++) {
        const ax = x + ((nx - x) * (k - 1)) / n, ay = y + ((ny - y) * (k - 1)) / n, az = cz + ((ez - cz) * (k - 1)) / n;
        const bx = k === n ? nx : x + ((nx - x) * k) / n, by = k === n ? ny : y + ((ny - y) * k) / n, bz = k === n ? ez : cz + ((ez - cz) * k) / n;
        if (muscaturaLasat(u.T, ax, ay, az, bx, by, bz) > EPS_LEMN) rau.da = true;
        if (!rau.da && u.parti && jos.length === 0 && Math.min(az, bz) < u.prag) {
          lipsaPeBucata(C, u.parti, m, ax, ay, az, bx, by, bz, 0, () => 0, () => { rau.da = true; });
        }
      }
      taie(C0, u.T, x, y, z, nx, ny, nz);
      const R = u.T.R + F.celula;
      if (rau.da) {
        schimbat = true;
        out.push({ tip: 'rapida', la: { Z: p.zSigur } }, { tip: 'rapida', la: { X: nx, Y: ny } });
        taieDoarF(u.T, x, y, cz, x, y, p.zSigur);
        marcheaza(Math.min(x, nx) - R, Math.min(y, ny) - R, Math.max(x, nx) + R, Math.max(y, ny) + R);
        x = nx; y = ny; cz = p.zSigur;
        taiereOcolita(op, null, nx, ny, p.zSigur, nz, op.avansPlonjare, false);
        z = nz;
        continue;
      }
      out.push(mi);
      taie(C, u.T, x, y, cz, nx, ny, ez);
      if (cz !== z || ez !== nz) marcheaza(Math.min(x, nx) - R, Math.min(y, ny) - R, Math.max(x, nx) + R, Math.max(y, ny) + R);
      x = nx; y = ny; z = nz; cz = ez;
      continue;
    }

    // 3c. O mutare neocolită: din poziția de azi (o legătură, dacă ocolirea a lăsat Z-ul scris mai sus), tăiată pe amândouă
    // câmpurile ca la judecată. O rapidă doar în sus pleacă de unde e.
    const doarSus = mi.tip === 'rapida' && nx === x && ny === y && nz >= cz;
    // Garda (recenzia lotului): după un capăt ridicat, o mutare neocolită de sub față ar coborî la Z-ul de azi fără judecata
    // coliziunii și a pasului, iar o atingere ar ieși pe eticheta operației următoare (poate una 2D, care se confirmă). Azi nu se
    // întâmplă: orice operație de relief se încheie ridicând freza (`sus()`); un program care n-o face se refuză. Cu z ≥ 0 nu e
    // lemn sub freză: ultima bucată a unei urcări din lemn până la față se ridică întreagă (ridicarea se socotește pe capătul ei
    // de jos), deci cz > z ≥ 0 se poate, iar legătura de mai jos coboară freza prin aer până la față (recenzia lotului, 15.12).
    if (!doarSus && cz - z > 1e-12 && z < 0) {
      return { ok: false, motiv: `ocolirea a lăsat freza mai sus la capătul unei operații ocolite, iar mutarea următoare (${operatie ?? 'fără operație'}) ar coborî din ea în lemn, nejudecată; operația ocolită trebuie să se încheie ridicând freza` };
    }
    if (!doarSus && Math.abs(cz - z) > 1e-12) leagaZ(z, mi.tip === 'rapida' ? plonjare : mi.avans, plonjare > 0 ? plonjare : (mi.tip === 'rapida' ? 0 : mi.avans));
    out.push(mi);
    const z1 = doarSus ? cz : z;
    for (const b of jos) {
      taie(C, b.T, x + b.dx, y + b.dy, z1 + b.dz, nx + b.dx, ny + b.dy, nz + b.dz);
      taie(C0, b.T, x + b.dx, y + b.dy, z + b.dz, nx + b.dx, ny + b.dy, nz + b.dz);
    }
    const judecat = u.parti !== null && jos.length === 0 && Math.min(z, nz) < u.prag;
    if (mi.tip === 'arc') {
      const S = baleiajSimulat(mi, x, y, nx, ny);
      if (typeof S === 'string') return { ok: false, motiv: S };
      const ccx = mi.centru.x, ccy = mi.centru.y, trig = mi.sens === 'trigonometric';
      const r = Math.sqrt((x - ccx) * (x - ccx) + (y - ccy) * (y - ccy));
      const n = judecat ? Math.max(1, Math.ceil(Math.max(r * S, Math.abs(nz - z)) / pas)) : 1;
      const th0 = atan2D(y - ccy, x - ccx), dth = (trig ? S : -S) / n;
      let px = x, py = y, pz = z;
      for (let k = 1; k <= n; k++) {
        const ux = k === n ? nx : ccx + r * cosD(th0 + dth * k), uy = k === n ? ny : ccy + r * sinD(th0 + dth * k);
        const uz = z + ((nz - z) * k) / n;
        if (pz < 0 || uz < 0) {
          for (const K of [C, C0]) {
            taieArc(K.F, u.T, px, py, pz, ux, uy, uz, ccx, ccy, trig, S / n);
            const R = r + u.T.R + K.F.celula;
            K.murdar(ccx - R, ccy - R, ccx + R, ccy + R);
          }
        }
        px = ux; py = uy; pz = uz;
      }
    } else {
      const n = judecat ? Math.max(1, Math.ceil(Math.max(Math.sqrt((nx - x) * (nx - x) + (ny - y) * (ny - y)), Math.abs(nz - z)) / pas)) : 1;
      let px = x, py = y, pz = z1, qz = z;
      for (let k = 1; k <= n; k++) {
        const ux = k === n ? nx : x + ((nx - x) * k) / n, uy = k === n ? ny : y + ((ny - y) * k) / n;
        const uz = k === n ? nz : z1 + ((nz - z1) * k) / n, vz = k === n ? nz : z + ((nz - z) * k) / n;
        taie(C, u.T, px, py, pz, ux, uy, uz);
        taie(C0, u.T, px, py, qz, ux, uy, vz);
        px = ux; py = uy; pz = uz; qz = vz;
      }
    }
    x = nx; y = ny; z = nz; cz = nz;
  }

  if (!schimbat) return { ok: true, program: c.program, locuri: [], fereastra: w };
  const lista = [...locuri.values()].map((l) => ({
    numar: l.numar, ...(l.operatie !== undefined ? { operatie: l.operatie } : {}), ...(l.element !== undefined ? { element: l.element } : {}),
    parti: [...l.parti].sort((a, b) => ORDINE_PARTI[a] - ORDINE_PARTI[b]), ridicare: l.ridicare, x: l.x, y: l.y, lungime: l.lungime,
  }));
  return { ok: true, program: { ...p, miscari: out }, locuri: lista, fereastra: w };
}

