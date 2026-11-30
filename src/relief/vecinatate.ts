/**
 * Netezirea și offsetul pe un strat al reliefului (ADR 0325 §4, felia 19.1↑g), pure, pe vecinătatea fiecărei celule.
 *
 * **Netezirea** e gaussiană, cu raza r în mm: σ = r / 3, nucleul tăiat la R = ⌊r / c⌋ celule și împărțit la sumă, pe i apoi pe j,
 * de N ori. La marginea grilei, linia se oglindește (jumătate de celulă dincolo de margine); operatorul fiecărei treceri e
 * simetric și are suma 1 pe fiecare rând, deci păstrează și volumul (Σ z), și o valoare constantă. Golul:
 * - „se umple”: golul e 0 și primește din vecini; o celulă goală devine plină dacă are o celulă plină la cel mult R celule pe
 *   linia trecerii (deci, după N treceri, la cel mult N · R pe rând și pe coloană);
 * - „rămâne gol”: pe fiecare linie, fiecare șir de celule pline e netezit singur, cu oglinda la capetele lui.
 *
 * **Offsetul** e relieful îngroșat (r > 0) sau subțiat (r < 0) cu sfera de rază |r|: pe discul celulelor q la cel mult |r| de p
 * (între centre), z′(p) = max (z(q) + √(r² − d²)) la îngroșare și min (z(q) − √(r² − d²)) la subțiere. Îngroșarea umple o celulă
 * goală care are o celulă plină pe disc (conturul crește cu r), subțierea golește una care are o celulă goală pe disc (conturul
 * scade cu r); dincolo de marginea grilei nu se uită (relieful continuă acolo). Cele două sunt duale: subțierea lui f e minus
 * îngroșarea lui −f.
 *
 * **Pantele pereților** (felia 19.1↑h-1): vezi `pantaStrat`.
 *
 * Doar + − × ÷ și √ (exp din seria lui `expNeg`, tan din a lui `forme.ts`), deci aceeași hartă în browser și în Node. Calculul e plafonat (`LUCRU_MAXIM`),
 * cu raza cea mai mare care încape spusă în motiv.
 */
import { tanGrade } from './forme.ts';

type Grila = { readonly nx: number; readonly ny: number; readonly celula: number };

/** De câte ori se poate netezi, cel mult. */
export const ORI_MAXIM = 20;
/** Vecinii vizitați pe un strat, cel mult: ~3 ns pe vecin, deci câteva secunde în workerul reliefului (măsurat pe 1000²). */
export const LUCRU_MAXIM = 1.5e9;

/** e^(−x), pentru x ≥ 0, doar + − × ÷: seria lui e^(−x / 16), ridicată apoi la pătrat de patru ori. */
export function expNeg(x: number): number {
  const y = x / 16;
  let t = 1;
  for (let n = 18; n >= 1; n--) t = 1 - (y / n) * t;
  for (let k = 0; k < 4; k++) t *= t;
  return t;
}

/** Celulele razei r (în mm) pe grila cu celula c: ⌊r / c⌋, cu o toleranță de rotunjire. */
export function celuleRaza(raza: number, celula: number): number {
  return Math.floor(raza / celula + 1e-9);
}

/** Ponderile nucleului gaussian (σ = r / 3, tăiat la R = ⌊r / c⌋ celule), de la −R la R, cu suma 1. */
export function ponderiGauss(raza: number, celula: number): Float64Array {
  const R = celuleRaza(raza, celula), s = raza / 3, w = new Float64Array(2 * R + 1);
  let t = 0;
  for (let k = -R; k <= R; k++) { const x = k * celula, v = expNeg((x * x) / (2 * s * s)); w[k + R] = v; t += v; }
  for (let k = 0; k < w.length; k++) w[k] = w[k]! / t;
  return w;
}

/** Indicele oglindit al lui m pe o linie de lungime L (oglinda la jumătatea celulei de dincolo de capăt, cu perioada 2L). */
function oglinda(m: number, L: number): number {
  if (m >= 0 && m < L) return m;
  const p = 2 * L;
  let t = m % p;
  if (t < 0) t += p;
  return t < L ? t : p - 1 - t;
}

/** Convoluția oglindită a lui `seg[0 … L)` cu ponderile `w` (raza R), scrisă în `dst` la `baza + d · pas`. */
function convolutie(seg: Float64Array, L: number, w: Float64Array, R: number, dst: Float64Array, baza: number, pas: number): void {
  for (let d = 0; d < L; d++) {
    let s = 0;
    if (d - R >= 0 && d + R < L) for (let k = -R; k <= R; k++) s += w[k + R]! * seg[d + k]!;
    else for (let k = -R; k <= R; k++) s += w[k + R]! * seg[oglinda(d + k, L)]!;
    dst[baza + d * pas] = s;
  }
}

/** Stratul netezit (vezi capul fișierului); valorile, judecate întâi (`motivVecinatate`). */
export function netezeste(valori: ArrayLike<number>, g: Grila, raza: number, ori: number, umple: boolean): Float32Array {
  const { nx, ny } = g, n = nx * ny;
  let z = new Float64Array(n), p = new Uint8Array(n), z2 = new Float64Array(n), p2 = new Uint8Array(n);
  let vreuna = false;
  for (let k = 0; k < n; k++) { const v = valori[k] ?? NaN; if (v === v) { z[k] = v; p[k] = 1; vreuna = true; } }
  const out = new Float32Array(n);
  if (!vreuna) return out.fill(NaN);
  const w = ponderiGauss(raza, g.celula), R = (w.length - 1) / 2, seg = new Float64Array(Math.max(nx, ny));
  for (let t = 0; t < ori; t++) {
    for (const peI of [true, false]) {
      const L = peI ? nx : ny, linii = peI ? ny : nx, pas = peI ? 1 : nx;
      for (let l = 0; l < linii; l++) {
        const baza = peI ? l * nx : l;
        if (umple) {
          let pline = 0;
          for (let d = 0; d < L; d++) { const k = baza + d * pas; seg[d] = z[k]!; pline += p[k]!; }
          if (pline === 0) { for (let d = 0; d < L; d++) { const k = baza + d * pas; z2[k] = 0; p2[k] = 0; } continue; }
          convolutie(seg, L, w, R, z2, baza, pas);
          // Fereastra [d − R, d + R]: câte celule pline are.
          let f = 0;
          for (let d = 0; d <= R && d < L; d++) f += p[baza + d * pas]!;
          for (let d = 0; d < L; d++) {
            p2[baza + d * pas] = f > 0 ? 1 : 0;
            if (d + R + 1 < L) f += p[baza + (d + R + 1) * pas]!;
            if (d - R >= 0) f -= p[baza + (d - R) * pas]!;
          }
        } else {
          let d = 0;
          while (d < L) {
            if (!p[baza + d * pas]) { z2[baza + d * pas] = 0; p2[baza + d * pas] = 0; d++; continue; }
            let e = d;
            while (e < L && p[baza + e * pas]) { seg[e - d] = z[baza + e * pas]!; e++; }
            convolutie(seg, e - d, w, R, z2, baza + d * pas, pas);
            for (let x = d; x < e; x++) p2[baza + x * pas] = 1;
            d = e;
          }
        }
      }
      [z, z2] = [z2, z];
      [p, p2] = [p2, p];
    }
  }
  for (let k = 0; k < n; k++) out[k] = p[k] ? z[k]! : NaN;
  return out;
}

/**
 * Discul offsetului, pe rânduri: pentru fiecare dy din [−B, B], jumătatea w a rândului (celulele dx din [−w, w] au
 * (dx² + dy²) · c² ≤ r², între centre; −1 dacă rândul n-are niciuna) și √(r² − d²) pe fiecare dx.
 */
function disc(r: number, celula: number): { readonly B: number; readonly w: Int32Array; readonly h: readonly Float64Array[]; readonly celule: number } {
  const a = Math.abs(r), r2 = a * a, B = Math.ceil(a / celula) + 1, w = new Int32Array(2 * B + 1).fill(-1), h: Float64Array[] = [];
  let celule = 0;
  for (let y = -B; y <= B; y++) {
    let m = -1;
    for (let x = 0; x <= B; x++) if ((x * x + y * y) * celula * celula <= r2) m = x;
    w[y + B] = m;
    const rand = new Float64Array(Math.max(0, 2 * m + 1));
    for (let x = -m; x <= m; x++) rand[x + m] = Math.sqrt(r2 - (x * x + y * y) * celula * celula);
    h.push(rand);
    celule += rand.length;
  }
  return { B, w, h, celule };
}

/** Câte celule are discul offsetului de rază |r|. */
export function celuleDisc(r: number, celula: number): number {
  return disc(r, celula).celule;
}

/** Stratul îngroșat (r > 0) sau subțiat (r < 0) cu sfera de rază |r| (vezi capul fișierului). */
export function offsetStrat(valori: ArrayLike<number>, g: Grila, r: number): Float32Array {
  const { nx, ny } = g, n = nx * ny, { B, w, h } = disc(r, g.celula), gros = r > 0;
  const z = new Float64Array(n), best = new Float64Array(n).fill(gros ? -Infinity : Infinity), gol = new Uint8Array(n);
  for (let k = 0; k < n; k++) z[k] = valori[k] ?? NaN;
  for (let t = 0; t <= 2 * B; t++) {
    const dy = t - B, m = w[t]!, hh = h[t]!;
    if (m < 0) continue;
    for (let j = 0; j < ny; j++) {
      const qj = j + dy;
      if (qj < 0 || qj >= ny) continue;
      const rq = qj * nx, rp = j * nx;
      for (let i = 0; i < nx; i++) {
        const p = rp + i, lo = i - m < 0 ? -i : -m, hi = i + m >= nx ? nx - 1 - i : m, q0 = rq + i;
        let b = best[p]!;
        if (gros) {
          for (let dx = lo; dx <= hi; dx++) { const v = z[q0 + dx]! + hh[dx + m]!; if (v > b) b = v; }
          best[p] = b;
        } else {
          if (gol[p]) continue;
          for (let dx = lo; dx <= hi; dx++) {
            const zq = z[q0 + dx]!;
            if (zq !== zq) { gol[p] = 1; break; }
            const v = zq - hh[dx + m]!;
            if (v < b) b = v;
          }
          best[p] = b;
        }
      }
    }
  }
  const out = new Float32Array(n);
  for (let k = 0; k < n; k++) out[k] = gros ? (best[k]! > -Infinity ? best[k]! : NaN) : gol[k] ? NaN : best[k]!;
  return out;
}

/**
 * Discul pantelor, pe rânduri: pentru fiecare dy din [−B, B], jumătatea w a rândului (celulele cu (dx² + dy²) · c² ≤ ρ², între
 * centre; −1 dacă n-are niciuna) și coborârea L · d pe fiecare dx.
 */
function discPanta(rho: number, celula: number, L: number): { readonly B: number; readonly w: Int32Array; readonly cad: readonly Float64Array[]; readonly celule: number } {
  const r2 = rho * rho, B = Math.ceil(rho / celula) + 1, w = new Int32Array(2 * B + 1).fill(-1), cad: Float64Array[] = [];
  let celule = 0;
  for (let y = -B; y <= B; y++) {
    let m = -1;
    for (let x = 0; x <= B; x++) if ((x * x + y * y) * celula * celula <= r2) m = x;
    w[y + B] = m;
    const rand = new Float64Array(Math.max(0, 2 * m + 1));
    for (let x = -m; x <= m; x++) rand[x + m] = L * Math.sqrt((x * x + y * y) * celula * celula);
    cad.push(rand);
    celule += rand.length;
  }
  return { B, w, cad, celule };
}

/** cot α (α în grade, în (0°, 90°)), doar cu + − × ÷. */
const cotGrade = (unghi: number): number => 1 / tanGrade(unghi);

/**
 * Sursele pantelor și cât urcă ele: valorile (golul, 0 cu `umple`, altfel NaN) și ρ = (z_max − z_min) · tan α, raza dincolo de
 * care un con nu mai poate câștiga (q la mai mult de ρ dă cel mult z_min, iar p însuși dă cel puțin atât). Null: nicio sursă.
 */
function surse(valori: ArrayLike<number>, n: number, unghi: number, umple: boolean): { readonly z: Float64Array; readonly rho: number } | null {
  const z = new Float64Array(n);
  let jos = Infinity, sus = -Infinity;
  for (let k = 0; k < n; k++) {
    const v = valori[k] ?? NaN, x = v === v ? v : umple ? 0 : NaN;
    z[k] = x;
    if (x === x) { if (x < jos) jos = x; if (x > sus) sus = x; }
  }
  if (!(sus >= jos)) return null;
  return { z, rho: (sus - jos) * tanGrade(unghi) };
}

/**
 * Pantele pereților (ADR 0325 §5, felia 19.1↑h-1): z′(p) = max_q (z(q) − |p − q| · cot α), cea mai joasă suprafață cu panta cel
 * mult cot α (pereții la cel puțin α față de verticală) aflată deasupra stratului; vârfurile rămân, pereții se întind în afară.
 * Golul: cu `umple`, golul e 0 (și sursă), iar o celulă goală devine plină doar unde un con trece de 0; altfel rămâne gol, iar
 * conurile pleacă doar din celulele pline.
 */
export function pantaStrat(valori: ArrayLike<number>, g: Grila, unghi: number, umple: boolean): Float32Array {
  const { nx, ny } = g, n = nx * ny, out = new Float32Array(n), sr = surse(valori, n, unghi, umple);
  if (!sr) return out.fill(NaN);
  const { z } = sr, { B, w, cad } = discPanta(sr.rho, g.celula, cotGrade(unghi)), best = new Float64Array(n).fill(-Infinity);
  for (let t = 0; t <= 2 * B; t++) {
    const dy = t - B, m = w[t]!, cc = cad[t]!;
    if (m < 0) continue;
    for (let j = 0; j < ny; j++) {
      const qj = j + dy;
      if (qj < 0 || qj >= ny) continue;
      const rq = qj * nx, rp = j * nx;
      for (let i = 0; i < nx; i++) {
        const p = rp + i, lo = i - m < 0 ? -i : -m, hi = i + m >= nx ? nx - 1 - i : m, q0 = rq + i;
        let b = best[p]!;
        for (let dx = lo; dx <= hi; dx++) { const v = z[q0 + dx]! - cc[dx + m]!; if (v > b) b = v; }
        best[p] = b;
      }
    }
  }
  for (let k = 0; k < n; k++) {
    const v = valori[k] ?? NaN;
    out[k] = v === v ? best[k]! : umple && best[k]! > 0 ? best[k]! : NaN;
  }
  return out;
}

/** De ce nu se pot face pantele cu unghiul α (fără valori: doar unghiul), sau null. */
export function motivPanta(unghi: number): string | null {
  return Number.isFinite(unghi) && unghi > 0 && unghi < 90 ? null : 'unghiul pereților trebuie să fie între 0° și 90° față de verticală, fără capete';
}

/** Pe valorile stratului: de ce nu se pot face pantele (prea mult calcul, cu unghiul cel mai mare care încape), sau null. */
export function motivPantaPeValori(valori: ArrayLike<number>, g: Grila, unghi: number, umple: boolean): string | null {
  const m = motivPanta(unghi);
  if (m) return m;
  const n = g.nx * g.ny, sr = surse(valori, n, unghi, umple);
  if (!sr || n * discPanta(sr.rho, g.celula, 1).celule <= LUCRU_MAXIM) return null;
  // Unghiul cel mai mare care încape, în zecimi de grad, prin înjumătățire (discul crește cu unghiul); fără atan.
  const urca = sr.rho / tanGrade(unghi), incape = (z: number): boolean => n * discPanta(urca * tanGrade(z / 10), g.celula, 1).celule <= LUCRU_MAXIM;
  const cap = `pantele pereților cer prea mult calcul pe un relief de ${g.nx} × ${g.ny} celule, cu stratul care urcă ${mm(urca)} mm`;
  if (!incape(1)) return `${cap}, chiar la 0,1° față de verticală`;
  let lo = 1, hi = Math.ceil(unghi * 10);
  while (hi - lo > 1) { const mij = (lo + hi) >> 1; if (incape(mij)) lo = mij; else hi = mij; }
  return `${cap}: un unghi de cel mult ${String(lo / 10).replace('.', ',')}° față de verticală`;
}

/** Un număr de mm în motiv, cu virgula, rotunjit în jos la 0,001. */
function mm(x: number): string {
  return String(Math.floor(x * 1000 + 1e-7) / 1000).replace('.', ',');
}

/** De ce nu se poate netezi (fără grilă: doar valorile; cu grila: și raza față de celulă și calculul), sau null. */
export function motivNetezire(raza: number, ori: number, g?: Grila): string | null {
  if (!(Number.isFinite(raza) && raza > 0)) return 'raza netezirii trebuie să fie un număr pozitiv';
  if (!(Number.isInteger(ori) && ori >= 1 && ori <= ORI_MAXIM)) return `netezirea se face de 1 până la ${ORI_MAXIM} de ori`;
  if (!g) return null;
  const R = celuleRaza(raza, g.celula), n = g.nx * g.ny;
  if (R < 1) return `raza netezirii e mai mică decât o celulă a reliefului (${mm(g.celula)} mm)`;
  if (ori * 2 * n * (2 * R + 1) <= LUCRU_MAXIM) return null;
  const Rmax = Math.floor((LUCRU_MAXIM / (ori * 2 * n) - 1) / 2), cap = `netezirea cere prea mult calcul pe un relief de ${g.nx} × ${g.ny} celule`;
  return Rmax >= 1 ? `${cap}: raza de cel mult ${mm(Rmax * g.celula)} mm, sau mai puține treceri` : `${cap}, chiar cu raza de o celulă: mai puține treceri`;
}

/** De ce nu se poate face offsetul (fără grilă: doar distanța; cu grila: și calculul), sau null. */
export function motivOffset(r: number, g?: Grila): string | null {
  if (!(Number.isFinite(r) && r !== 0)) return 'distanța offsetului trebuie să fie un număr diferit de 0';
  if (!g) return null;
  const n = g.nx * g.ny;
  if (n * celuleDisc(r, g.celula) <= LUCRU_MAXIM) return null;
  let R = 0;
  while (n * celuleDisc((R + 1) * g.celula, g.celula) <= LUCRU_MAXIM) R++;
  const cap = `offsetul cere prea mult calcul pe un relief de ${g.nx} × ${g.ny} celule`;
  return R >= 1 ? `${cap}: distanța de cel mult ${mm(R * g.celula)} mm` : `${cap}: distanța sub o celulă (${mm(g.celula)} mm)`;
}
