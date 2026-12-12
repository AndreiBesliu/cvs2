/**
 * Programul IR (ADR 0008) trecut în mutările nucleului (ADR 0047 §3), în coordonatele documentului:
 * - poziția se urmărește de la o pornire necunoscută; cât timp o axă e necunoscută, mutările nu se simulează (sunt prin
 *   aer), dar una care coboară sub fața plăcii, sau un arc, dintr-o poziție necunoscută e refuzată;
 * - rapidele se simulează ca tăieri: o rapidă prin material se vede pe simulare (poarta invariantelor o refuză oricum);
 * - eticheta, axul și pauza nu mișcă nimic; mutările întregi deasupra feței nu se trimit nucleului;
 * - arcele rămân arce (centrul, sensul și baleiajul, cu regula IR-ului: start = capăt înseamnă cercul întreg), nu se sparg
 *   în segmente; elicea (Z diferit la capete) cu freza plată, cu bila și cu toroidala (nu și cu V-ul);
 * - axa A e refuzată explicit (T22, ADR 0022: simularea e pe XYZ în v1);
 * - o schimbare a sculei (ADR 0084) începe un grup nou, cu scula ei: primul grup e `scula` + `mutari`, celelalte, în ordine,
 *   `apoi`; nucleul le taie pe același câmp, unul după altul;
 * - banca de burghie (ADR 0309 §5): cât burghiele sunt jos, fiecare mutare a capului e tăiată și de fiecare burghiu coborât,
 *   mutată cu (dx, dy, dz), cu vârful lui în V; fiecare burghiu are grupul lui (câmpul ține tăietura cea mai adâncă, deci
 *   ordinea grupurilor nu schimbă nimic). Un arc cu burghiele jos se refuză (CAM-ul nu-l face).
 */
import { miscariPeRand } from '../ir/blocuri.ts';
import type { Miscare, Program } from '../ir/ir.ts';
import { ARC_ORAR, ARC_TRIG, LINIE, STRIDE, type DateScula, type GrupSimulare } from './nucleu.ts';
import { atan2D } from './unghi.ts';

export { STRIDE, type DateScula, type GrupSimulare } from './nucleu.ts';

/** Diametrul cel mai mare pe care îl primește nucleul (un plafon de bun-simț; documentul are plafonul lui). */
export const DIAMETRU_MAXIM = 1000;

const DOI_PI = 6.283185307179586;

export type ProgramSimulat =
  /** `apoi`: grupurile de după fiecare schimbare a sculei, în ordine; lipsă cu o singură sculă. */
  | { readonly ok: true; readonly mutari: Float64Array; readonly scula: DateScula; readonly apoi?: readonly GrupSimulare[] }
  /** `miscare`: indexul mișcării refuzate în program (−1: programul întreg, de exemplu scula). */
  | { readonly ok: false; readonly motiv: string; readonly miscare: number };

type Refuz = Extract<ProgramSimulat, { ok: false }>;

function refuz(motiv: string, miscare: number): Refuz {
  return { ok: false, motiv, miscare };
}

/**
 * Mutările unui grup (felia 18.1↑h-13a): la prima trecere doar numărate, la a doua scrise direct în tabloul lor, alocat o singură
 * dată, cât trebuie (fără un tablou de numere crescut pe parcurs și copiat la capăt).
 */
class Mutari {
  n = 0;
  date: Float64Array | null = null;
  pune(a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number): void {
    const v = this.date, o = this.n;
    if (v) { v[o] = a; v[o + 1] = b; v[o + 2] = c; v[o + 3] = d; v[o + 4] = e; v[o + 5] = f; v[o + 6] = g; v[o + 7] = h; v[o + 8] = i; v[o + 9] = j; }
    this.n = o + STRIDE;
  }
}

type Trecere = { readonly ok: true; readonly grupuri: readonly { readonly scula: DateScula; readonly out: Mutari }[]; readonly forma: DateScula['forma'] };

function sculaRefuzata(s: Program['scula']): string | null {
  const { diametru, forma } = s;
  if (!(Number.isFinite(diametru) && diametru > 0 && diametru <= DIAMETRU_MAXIM)) {
    return `scula are diametrul ${diametru}, în afara (0, ${DIAMETRU_MAXIM}] mm`;
  }
  if (forma?.tip === 'v' && !(Number.isFinite(forma.unghi) && forma.unghi > 0 && forma.unghi < 180)) {
    return `scula V are unghiul ${forma.unghi}°, în afara (0°, 180°)`;
  }
  // ADR 0092: vârful plat al V-ului, sub diametru (un vârf cât diametrul ar fi o freză plată).
  if (forma?.tip === 'v' && forma.varf !== undefined && !(Number.isFinite(forma.varf) && forma.varf >= 0 && forma.varf < diametru)) {
    return `scula V are vârful de ${forma.varf} mm, în afara [0, ${diametru}) mm`;
  }
  // ADR 0303 §1: raza colțului toroidalei, sub jumătatea diametrului (cât jumătatea ar fi o bilă).
  if (forma?.tip === 'toroidala' && !(Number.isFinite(forma.raza) && forma.raza > 0 && forma.raza < diametru / 2)) {
    return `scula toroidală are raza colțului ${forma.raza} mm, în afara (0, ${diametru / 2}) mm`;
  }
  if (forma?.tip === 'profil') return profilRefuzat(forma.puncte, diametru);
  return null;
}

/** Cel mult atâtea puncte într-un profil desenat (ADR 0304 §1, ca la ușă). */
export const PUNCTE_PROFIL_MAXIM = 200;

/**
 * Profilul desenat (ADR 0304 §1): 2–200 de puncte, primul (0, 0), r strict crescător, h nedescrescător, toate finite,
 * ultimul r cât raza (la 1e-9). Motivul, sau null.
 */
export function profilRefuzat(puncte: readonly (readonly [number, number])[], diametru: number): string | null {
  const n = puncte.length;
  if (n < 2 || n > PUNCTE_PROFIL_MAXIM) return `scula profil are ${n} puncte, în afara [2, ${PUNCTE_PROFIL_MAXIM}]`;
  if (puncte[0]![0] !== 0 || puncte[0]![1] !== 0) return 'scula profil începe în alt punct decât (0, 0)';
  for (let i = 1; i < n; i++) {
    const [r0, h0] = puncte[i - 1]!, [r1, h1] = puncte[i]!;
    if (!(Number.isFinite(r1) && Number.isFinite(h1))) return `scula profil are punctul ${i} nefinit`;
    if (!(r1 > r0)) return `scula profil: r nu crește strict la punctul ${i}`;
    if (!(h1 >= h0)) return `scula profil: h scade la punctul ${i}`;
  }
  if (Math.abs(puncte[n - 1]![0] - diametru / 2) > 1e-9) return `scula profil se termină la r = ${puncte[n - 1]![0]}, nu la raza ${diametru / 2}`;
  return null;
}

const finit = (v: number | undefined): boolean => v === undefined || Number.isFinite(v);

export function pregatesteProgram(p: Program, sus: number): ProgramSimulat {
  // Două treceri (felia 18.1↑h-13a): prima numără mutările fiecărui grup (și refuză ce nu se simulează), a doua le scrie în
  // tablourile alocate o dată. Grupurile se fac în aceeași ordine la amândouă, deci a doua le ia pe cele ale primei.
  const numarate = treci(p, sus, null);
  if (!numarate.ok) return numarate;
  for (const g of numarate.grupuri) { g.out.date = new Float64Array(g.out.n); g.out.n = 0; }
  const scrise = treci(p, sus, numarate.grupuri.map((g) => g.out));
  if (!scrise.ok) return scrise;
  const [prim, ...rest] = scrise.grupuri;
  const tablou = (o: Mutari): Float64Array => o.date ?? new Float64Array(0);
  const apoi = rest.map((g) => ({ scula: g.scula, mutari: tablou(g.out) }));
  return { ok: true, mutari: prim ? tablou(prim.out) : new Float64Array(0), scula: prim?.scula ?? { forma: scrise.forma, diametru: p.scula.diametru }, ...(apoi.length > 0 ? { apoi } : {}) };
}

/** O trecere prin program; cu `reluate`, grupurile primei treceri, în ordinea în care s-au făcut (deci scrie în ele). */
function treci(p: Program, sus: number, reluate: readonly Mutari[] | null): Trecere | Refuz {
  let k = 0;
  const noua = (): Mutari => {
    const o = reluate ? reluate[k] : new Mutari();
    if (!o) throw new Error('simularea: a doua trecere face alte grupuri decât prima');
    k++;
    return o;
  };
  // Blocurile de tăieri (ADR 0324), citite pe rând, fără să desfacă programul (felia 18.1↑h-13a): `q` e indicele din programul
  // desfăcut.
  if (p.axe.some((a) => a !== 'X' && a !== 'Y' && a !== 'Z')) return refuz('axa A nu se simulează în v1 (doar X, Y, Z)', -1);
  const s = sculaRefuzata(p.scula);
  if (s) return refuz(s, -1);
  let forma = p.scula.forma ?? { tip: 'plata' as const };
  let out = noua();
  const grupuri: { scula: DateScula; out: Mutari }[] = [{ scula: { forma, diametru: p.scula.diametru }, out }];
  let x: number | undefined, y: number | undefined, z: number | undefined;
  // Banca: burghiele coborâte de acum și grupul fiecăruia (făcut la prima coborâre).
  let jos: { dx: number; dy: number; dz: number; out: Mutari }[] = [];
  const grupBurghiu = new Map<number, Mutari>();
  let q = -1;
  for (const m of miscariPeRand(p.miscari)) {
    q++;
    if (m.tip === 'banca') {
      if (!p.banca) return refuz('o mișcare a băncii într-un program fără bancă', q);
      continue;
    }
    if (m.tip === 'burghie') {
      if (!p.banca) return refuz('o coborâre a burghielor într-un program fără bancă', q);
      const banca = p.banca;
      jos = [];
      for (const n of m.jos) {
        const b = banca.burghie.find((u) => u.numar === n);
        if (!b) return refuz(`burghiul B${n} nu e în bancă`, q);
        const forma = { tip: 'v' as const, unghi: b.unghi };
        const r = sculaRefuzata({ numar: n, nume: `B${n}`, diametru: b.diametru, forma });
        if (r) return refuz(`burghiul B${n}: ${r}`, q);
        if (![b.dx, b.dy, b.dz].every(Number.isFinite)) return refuz(`burghiul B${n} are un decalaj care nu e un număr finit`, q);
        let g = grupBurghiu.get(n);
        if (!g) {
          g = noua();
          grupBurghiu.set(n, g);
          grupuri.push({ scula: { forma, diametru: b.diametru }, out: g });
        }
        jos.push({ dx: b.dx, dy: b.dy, dz: b.dz, out: g });
      }
      continue;
    }
    if (m.tip === 'schimba-scula') {
      const r = sculaRefuzata(m.scula);
      if (r) return refuz(r, q);
      forma = m.scula.forma ?? { tip: 'plata' as const };
      out = noua();
      grupuri.push({ scula: { forma, diametru: m.scula.diametru }, out });
      continue;
    }
    if (m.tip !== 'rapida' && m.tip !== 'taiere' && m.tip !== 'arc') continue;
    const la = m.la;
    if (la.A !== undefined) return refuz('axa A nu se simulează în v1 (doar X, Y, Z)', q);
    if (!finit(la.X) || !finit(la.Y) || !finit(la.Z)) return refuz('mișcarea are o coordonată care nu e un număr finit', q);
    const nx = la.X ?? x, ny = la.Y ?? y, nz = la.Z ?? z;
    if (x === undefined || y === undefined || z === undefined || nx === undefined || ny === undefined || nz === undefined) {
      if (m.tip === 'arc') return refuz('un arc dintr-o poziție necunoscută (programul nu spune de unde pornește)', q);
      if (nz !== undefined && nz < sus) return refuz('mișcarea coboară în material dintr-o poziție necunoscută', q);
      x = nx; y = ny; z = nz;
      continue;
    }
    const inAer = z >= sus && nz >= sus;
    if (jos.length > 0) {
      if (m.tip === 'arc') return refuz('un arc cu burghiele jos nu se simulează (banca doar coboară pe Z)', q);
      for (const b of jos) {
        if (z + b.dz >= sus && nz + b.dz >= sus) continue;
        b.out.pune(LINIE, x + b.dx, y + b.dy, z + b.dz, nx + b.dx, ny + b.dy, nz + b.dz, 0, 0, 0);
      }
    }
    if (m.tip === 'arc') {
      const r = baleiajSimulat(m, x, y, nx, ny);
      if (typeof r === 'string') return refuz(r, q);
      if (z !== nz && (forma.tip === 'v' || forma.tip === 'profil') && !inAer) {
        return refuz(`elicea cu ${forma.tip === 'v' ? 'V-ul' : 'profilul'} nu se simulează încă (doar cu freza plată, cu bila și cu toroidala)`, q);
      }
      if (!inAer) out.pune(m.sens === 'trigonometric' ? ARC_TRIG : ARC_ORAR, x, y, z, nx, ny, nz, m.centru.x, m.centru.y, r);
    } else if (!inAer) {
      out.pune(LINIE, x, y, z, nx, ny, nz, 0, 0, 0);
    }
    x = nx; y = ny; z = nz;
  }
  return { ok: true, grupuri, forma };
}

/**
 * Cât pot diferi razele capetelor unui arc: nucleul desenează un singur cerc (raza startului; la G2, a capătului, după
 * schimbarea capetelor), deci o diferență Δr mută peretele cu Δr, adică suprafața cu panta · Δr. La 1 nm, sub 10 nm până
 * la panta 10 (V-ul de peste 11°). CAM-ul dă arce cu |Δr| ≤ 10⁻¹² mm (măsurat pe ~45 000 de arce, recenzia 19.10).
 */
const TOLERANTA_RAZA = 1e-9;
/** Sub atât (rad) între capete, fără ca ele să fie același punct, un arc e ambiguu: punct sau cerc întreg. */
const BALEIAJ_AMBIGUU = 1e-9;

/**
 * Baleiajul arcului (pozitiv, în radiani), cu regula IR-ului (`baleiajArc` din `ir.ts`): start = capăt, exact, e cercul
 * întreg. Regula IR-ului trage linia la 10⁻¹² rad cu `Math.atan2`; aici unghiurile sunt cele deterministe, care pot diferi
 * de `Math` cu câteva ulp-uri, deci lângă prag cele două reguli ar putea alege diferit (un punct aici, un cerc întreg pe
 * mașină). Un arc cu capetele diferite la sub 10⁻⁹ rad e de aceea refuzat: departe de prag, regulile coincid. CAM-ul nu dă
 * astfel de arce (sub 10⁻⁶ mm, arcul devine linie). Refuzat și: centrul în start, capetele pe raze diferite.
 */
export function baleiajSimulat(m: Extract<Miscare, { tip: 'arc' }>, x: number, y: number, nx: number, ny: number): number | string {
  const { x: cx, y: cy } = m.centru;
  if (!Number.isFinite(cx) || !Number.isFinite(cy)) return 'arcul are centrul nefinit';
  const r0 = Math.sqrt((x - cx) * (x - cx) + (y - cy) * (y - cy)), r1 = Math.sqrt((nx - cx) * (nx - cx) + (ny - cy) * (ny - cy));
  if (r0 < 1e-9) return 'arcul are raza zero (centrul e în start)';
  if (Math.abs(r0 - r1) > TOLERANTA_RAZA) return `arcul are capetele pe raze diferite (${r0} și ${r1} mm)`;
  if (x === nx && y === ny) return DOI_PI;
  let b = atan2D(ny - cy, nx - cx) - atan2D(y - cy, x - cx);
  let d = b < 0 ? -b : b;
  if (d > Math.PI) d = DOI_PI - d;
  if (d < BALEIAJ_AMBIGUU) return 'arcul are capetele aproape în același punct, dar nu în el: nu se știe dacă e un cerc întreg';
  if (m.sens === 'trigonometric') { if (b < 0) b += DOI_PI; } else if (b > 0) b -= DOI_PI;
  return b < 0 ? -b : b;
}
