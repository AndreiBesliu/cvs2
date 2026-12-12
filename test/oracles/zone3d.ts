/**
 * ORACOLUL ZONELOR 3D (ADR 0350 §6; felia 20.1↑f-1). ZERO importuri din `src/`. Scris înaintea CAM-ului zonelor, doar din
 * ADR și de pe hârtie: o zonă spune **unde taie** o finisare sau o degroșare, pe un model 3D sau pe un relief.
 *
 * - **Zona** (`ZonaHartie`), în lume (mm ai foii): `tot` (fără limită), `dreptunghi` (un dreptunghi oarecare, dat prin colțul
 *   lui, laturi și unghi), `vectori` (contururi închise, poligoane, citite par-impar: găurile și insulele sar) și `contur`
 *   (silueta modelului: pătratele celulelor cu rețea, lărgite cu distanța `d`).
 * - **Distanța cu semn** la marginea zonei (`distantaZonaO`): negativă înăuntru, pozitivă afară, calculată direct pe
 *   segmentele marginii (dreptunghiul și poligoanele) și pe pătratele celulelor (conturul), fără cod comun cu aplicația.
 * - **Marginea zonei** (`permisO`): unde are voie centrul frezei de rază R, pentru fiecare regulă: `inauntru` (discul frezei
 *   stă în zonă: distanța ≤ −R), `centru` (centrul în zonă: distanța ≤ 0), `trece` (discul atinge zona: distanța ≤ R). La
 *   `contur`, zona lărgită e mulțimea punctelor la cel mult d de silueta celulelor.
 * - **Judecata unui traseu** (`judecaZona`): fiecare mutare de tăiere (nu G0) al cărei vârf stă sub fața plăcii (z < −ε) are
 *   centrul frezei, eșantionat des pe segment (cel puțin la `pas` mm, cu capetele), în locul permis. O mutare în aer (la
 *   fața plăcii sau deasupra) nu se judecă: acolo freza nu taie. Orice punct al unei tăieri afară e o problemă, cu locul și
 *   cât a ieșit.
 * - **Nivelul din jur** (`judecaNivelul`): în zonă, unde modelul n-are rețea (câmpul gol), vârful nu coboară sub nivelul ales
 *   (fundul plăcii, un nivel scris sau fața plăcii, „nu coborî lângă model”).
 * - **Acoperirea** (`acoperireZona`): lemnul lăsat de traseul cu zonă, comparat cu cel fără zonă, coloană cu coloană, acolo
 *   unde orice centru al frezei care o atinge (cu o toleranță în plus) e permis: cât a rămas în plus, cel mai mult. Înăuntru,
 *   zona nu taie mai puțin.
 */

/** Un punct în lume (mm ai foii). */
export type PunctZ = { readonly x: number; readonly y: number };

/** O zonă, pe hârtie, în lume. */
export type ZonaHartie =
  | { readonly fel: 'tot' }
  /** Colțul (x, y), laturile w (de-a lungul direcției unghiului) și h, unghiul în grade (sens trigonometric). */
  | { readonly fel: 'dreptunghi'; readonly x: number; readonly y: number; readonly w: number; readonly h: number; readonly unghi: number }
  /** Poligoane închise (fiecare, șirul vârfurilor), citite par-impar. */
  | { readonly fel: 'vectori'; readonly poligoane: ReadonlyArray<readonly PunctZ[]> }
  /** Celulele cu rețea: centrele lor în lume, latura c, rotirea grilei (grade) și lărgirea d (mm, ≥ 0). */
  | { readonly fel: 'contur'; readonly celule: readonly PunctZ[]; readonly c: number; readonly unghi: number; readonly d: number };

/** Regula marginii zonei. */
export type MargineZonaO = 'inauntru' | 'centru' | 'trece';

/** Distanța de la p la segmentul ab. */
export function distSegmentO(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
  const t = l2 === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2));
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
}

/** Colțurile dreptunghiului zonei, în ordine. */
export function colturiDreptunghiO(z: Extract<ZonaHartie, { fel: 'dreptunghi' }>): PunctZ[] {
  const t = (z.unghi * Math.PI) / 180, ux = Math.cos(t), uy = Math.sin(t), vx = -uy, vy = ux;
  return [
    { x: z.x, y: z.y },
    { x: z.x + z.w * ux, y: z.y + z.w * uy },
    { x: z.x + z.w * ux + z.h * vx, y: z.y + z.w * uy + z.h * vy },
    { x: z.x + z.h * vx, y: z.y + z.h * vy },
  ];
}

/** Par-impar: p e înăuntrul poligoanelor (raza spre +x, cu regula semi-deschisă). */
function inPoligoane(pol: ReadonlyArray<readonly PunctZ[]>, x: number, y: number): boolean {
  let in_ = false;
  for (const P of pol) {
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
      const a = P[i]!, b = P[j]!;
      if ((a.y > y) !== (b.y > y) && x < a.x + ((y - a.y) / (b.y - a.y)) * (b.x - a.x)) in_ = !in_;
    }
  }
  return in_;
}

function distMargini(pol: ReadonlyArray<readonly PunctZ[]>, x: number, y: number): number {
  let d = Infinity;
  for (const P of pol) for (let i = 0, j = P.length - 1; i < P.length; j = i++) d = Math.min(d, distSegmentO(x, y, P[j]!.x, P[j]!.y, P[i]!.x, P[i]!.y));
  return d;
}

/** Distanța de la p la silueta celulelor (0 înăuntrul unei celule). */
function distCelule(z: Extract<ZonaHartie, { fel: 'contur' }>, x: number, y: number): number {
  const t = (z.unghi * Math.PI) / 180, ux = Math.cos(t), uy = Math.sin(t), h = z.c / 2;
  let d = Infinity;
  for (const q of z.celule) {
    // În axele celulei: distanța la pătratul [−h, h]².
    const rx = x - q.x, ry = y - q.y, a = Math.abs(rx * ux + ry * uy) - h, b = Math.abs(-rx * uy + ry * ux) - h;
    d = Math.min(d, Math.hypot(Math.max(a, 0), Math.max(b, 0)));
    if (d === 0) return 0;
  }
  return d;
}

/**
 * Distanța cu semn de la p la marginea zonei: negativă înăuntru. `tot` e −∞ peste tot. La `contur`, zona e {dist(p, celule) ≤
 * d}: afară, dist − d e exact distanța la zonă; înăuntru, dist − d e doar o margine de sus a pătrunderii (cel mult −d).
 */
export function distantaZonaO(z: ZonaHartie, x: number, y: number): number {
  if (z.fel === 'tot') return -Infinity;
  if (z.fel === 'contur') return distCelule(z, x, y) - z.d;
  const pol = z.fel === 'dreptunghi' ? [colturiDreptunghiO(z)] : z.poligoane;
  const d = distMargini(pol, x, y);
  return inPoligoane(pol, x, y) ? -d : d;
}

/** Eșantioanele unui disc de rază r în jurul lui (x, y): centrul, apoi inele la r·k/6, câte 96 de puncte pe inel. */
function discO(x: number, y: number, r: number): PunctZ[] {
  const out: PunctZ[] = [{ x, y }];
  if (r <= 0) return out;
  for (let k = 1; k <= 6; k++) {
    const q = (r * k) / 6;
    for (let a = 0; a < 96; a++) out.push({ x: x + q * Math.cos((a * Math.PI) / 48), y: y + q * Math.sin((a * Math.PI) / 48) });
  }
  return out;
}

/**
 * Centrul frezei de rază R are voie în (x, y), după regula marginii (toleranța `eps`). `centru` și `trece` sunt exacte prin
 * distanța cu semn (la `contur`, distanța la zona lărgită e dist(p, celule) − d afară, exact). `inauntru` cere tot discul
 * frezei în zonă: la dreptunghi și vectori, exact (distanța cu semn ≤ −R); la `contur`, pe eșantioanele discului (inelele
 * lui), fiecare la cel mult d de celule.
 */
export function permisO(z: ZonaHartie, m: MargineZonaO, R: number, x: number, y: number, eps = 1e-6): boolean {
  if (z.fel === 'tot') return true;
  if (m === 'inauntru' && z.fel === 'contur') return discO(x, y, R).every((q) => distCelule(z, q.x, q.y) <= z.d + eps);
  return distantaZonaO(z, x, y) <= (m === 'inauntru' ? -R : m === 'centru' ? 0 : R) + eps;
}

/** Un pas al traseului: vârful frezei (centrul, cota), cu felul mutării care ajunge în el. */
export type PasZ = { readonly x: number; readonly y: number; readonly z: number; readonly rapida: boolean };

/** O tăiere în afara locului permis. */
export type ProblemaZonaO = { readonly x: number; readonly y: number; readonly z: number; readonly cu: number };

/**
 * Tăierile din afara locului permis: fiecare mutare care nu e rapidă, cu vârful sub fața plăcii (−ε) în vreun eșantion,
 * eșantionată la cel mult `pas` mm. `cu`: cât trece centrul de locul permis (mm, distanța cu semn minus pragul regulii).
 */
export function judecaZona(
  pasi: readonly PasZ[], z: ZonaHartie, m: MargineZonaO, R: number, pas = 0.05, fata = 0, eps = 1e-6,
): ProblemaZonaO[] {
  const out: ProblemaZonaO[] = [];
  if (z.fel === 'tot') return out;
  const prag = m === 'inauntru' ? -R : m === 'centru' ? 0 : R;
  for (let k = 1; k < pasi.length; k++) {
    const a = pasi[k - 1]!, b = pasi[k]!;
    if (b.rapida) continue;
    const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / pas));
    // Capătul de început e capătul mutării dinainte, deja judecat dacă aceea a fost o tăiere.
    for (let i = k > 1 && !a.rapida ? 1 : 0; i <= n; i++) {
      const t = i / n, x = a.x + t * (b.x - a.x), y = a.y + t * (b.y - a.y), zz = a.z + t * (b.z - a.z);
      if (!(zz < fata - eps)) continue;
      if (!permisO(z, m, R, x, y, eps)) out.push({ x, y, z: zz, cu: distantaZonaO(z, x, y) - prag });
    }
  }
  return out;
}

/**
 * Nivelul din jur: în zonă, deasupra punctelor unde `gol(x, y)` (câmpul fără rețea), vârful nu coboară sub `nivel` (mm, cu
 * semn: −grosimea la fundul plăcii, −h la un nivel scris, 0 la fața plăcii). Întoarce cel mai adânc punct sub nivel, sau null.
 */
export function judecaNivelul(
  pasi: readonly PasZ[], gol: (x: number, y: number) => boolean, nivel: number, pas = 0.05, eps = 1e-6,
): ProblemaZonaO | null {
  let rau: ProblemaZonaO | null = null;
  for (let k = 1; k < pasi.length; k++) {
    const a = pasi[k - 1]!, b = pasi[k]!;
    if (b.rapida) continue;
    const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / pas));
    // Capătul de început e capătul mutării dinainte, deja judecat dacă aceea a fost o tăiere.
    for (let i = k > 1 && !a.rapida ? 1 : 0; i <= n; i++) {
      const t = i / n, x = a.x + t * (b.x - a.x), y = a.y + t * (b.y - a.y), zz = a.z + t * (b.z - a.z);
      if (zz < nivel - eps && gol(x, y) && (rau === null || nivel - zz > rau.cu)) rau = { x, y, z: zz, cu: nivel - zz };
    }
  }
  return rau;
}

/** Lemnul, ca grilă de coloane (centrele la x0 + (i + ½)·p), cum îl dă simulatorul de material al oracolului reliefului. */
export type LemnZ = { readonly x0: number; readonly y0: number; readonly p: number; readonly nx: number; readonly ny: number; readonly H: ArrayLike<number> };

/**
 * Acoperirea: o coloană e judecată doar dacă orice centru al frezei la cel mult R + `strans` de ea e permis (discul eșantionat,
 * ca în `permisO`): acolo traseul fără zonă a putut tăia doar din locuri permise, deci cel cu zonă trebuie să lase la fel.
 * Întoarce cel mai mult rămas în plus (lemnul cu zonă minus cel fără), cu locul, și câte coloane s-au judecat (o probă fără
 * coloane nu spune nimic).
 */
export function acoperireZona(
  cuZona: LemnZ, faraZona: LemnZ, z: ZonaHartie, m: MargineZonaO, R: number, strans: number,
): { readonly maxPlus: number; readonly unde: PunctZ | null; readonly coloane: number } {
  let maxPlus = -Infinity, unde: PunctZ | null = null, coloane = 0;
  for (let j = 0; j < cuZona.ny; j++) {
    for (let i = 0; i < cuZona.nx; i++) {
      const x = cuZona.x0 + (i + 0.5) * cuZona.p, y = cuZona.y0 + (j + 0.5) * cuZona.p;
      if (z.fel !== 'tot' && !discO(x, y, R + strans).every((q) => permisO(z, m, R, q.x, q.y))) continue;
      const k = j * cuZona.nx + i, d = cuZona.H[k]! - faraZona.H[k]!;
      coloane++;
      if (d > maxPlus) { maxPlus = d; unde = { x, y }; }
    }
  }
  return { maxPlus, unde, coloane };
}
