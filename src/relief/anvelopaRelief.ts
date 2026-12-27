/**
 * Anvelopa pe relief (ADR 0382 §5, felia 22.B↑d) și relieful lipit pe vector (§6, felia 22.B↑e), pure. Totul în sistemul grilei
 * reliefului, la scara foii (contururile duse ca la stratul din formă): celula `g.celula` e cea de pe foaie.
 *
 * - **Cutia** e a celulelor pline ale stratului: [i₀ · c, (i₁ + 1) · c] × [j₀ · c, (j₁ + 1) · c].
 * - **Ghidurile** se aplatizează sub `TOLERANTA_GHID` (liniile rămân; arcele înjumătățite din bulge: mijlocul arcului e mijlocul
 *   corzii plus (β / 2) · (dy, −dx), iar bulge-ul jumătății e β / (1 + √(1 + β²)); cubicele cu de Casteljau, până când punctele de
 *   control stau la cel mult toleranța de coardă) și pornesc din capătul cu x mai mic (la egalitate, cu y mai mic). Jos e ghidul cu
 *   media y mai mică pe lungime.
 * - **Harta** e a ADR 0184: P(u, v) = (1 − v) · J(u) + v · S(u), cu u pe lungimea fiecărui ghid, ori pe X (x = x₀ + u · W; ghidul
 *   doar spre dreapta, peste toată lățimea cutiei). Cu punctele de rupere ale amândurora puse în comun (aceleași u), fâșia e un
 *   șir de patrulatere în care harta e chiar biliniară.
 * - **Inversa, exactă:** pentru fiecare celulă din cutia unui patrulater, (s, v) din ecuația de gradul doi a inversei biliniare
 *   (k₂ v² + k₁ v + k₀ = 0, cu k₂ = g × f, k₁ = e × f + h × g, k₀ = h × e), apoi s din proiecție; prima rădăcină în [0, 1]²
 *   câștigă, iar un patrulater mai devreme ia celula înaintea celor de după (pe muchia comună). Celula ia stratul în
 *   (x₀ + u · W, y₀ + v · H): biliniar între centrele celulelor, cu punctul ținut între centrele celulelor de la marginea cutiei;
 *   o celulă cea mai apropiată goală dă gol, iar golul nu intră în medie. Celulele din afara fâșiei devin goale.
 * - **Pliul se refuză:** un patrulater neconvex (colțurile lui nu se întorc toate la fel) ori întors față de celelalte.
 * - **Suprapunerea se refuză** (felia 22.B↑-2): o celulă luată de două patrulatere care nu sunt vecine în șir, strict înăuntrul
 *   unuia dintre ele (fâșia trece de două ori peste ea, fără niciun patrulater întors: vectorul care se încrucișează, arcele de
 *   peste o tură). Pe muchia comună a două patrulatere nevecine (cusătura unei ture întregi, vârful comun al unui evantai),
 *   nu. **Capetele fâșiei**, pe geometrie (felia 22.B↑-4): primul și ultimul patrulater nu se suprapun cu arie (testul axelor
 *   despărțitoare), afară de o tură întreagă; deci o cale aproape închisă nu iese refuzată ori nu după locul celulelor.
 * - **Tura întreagă** (felia 22.B↑-3, 22.B↑-4): o cale cu capătul la cel mult jumătate de celulă de început (ori toleranța ghidului,
 *   dacă e mai mare) e închisă: vârfurile de lângă început pleacă, capătul e începutul, sensul e cel desenat. Două ghiduri închise
 *   în același sens: jos e cel din dreapta sensului (ca pe vector).
 * - **Pe vector:** ghidurile sunt vectorul mutat cu ∓ h / 2 pe normala lui de la stânga (la vârfuri, pe bisectoare, cu lungimea
 *   1 / cos(θ / 2), deci banda ține lățimea pe fiecare latură), u pe lungimea vectorului; h e înălțimea cutiei (cu proporțiile,
 *   h · L / W). Pe o tură întreagă (capătul în început), și capetele iau bisectoarea dintre ultima și prima latură.
 *
 * Doar + − × ÷ √ și comparații: aceeași hartă în Node și în browser (ADR 0310 §3).
 */
import type { Contur } from '../geom/conturBaza.ts';
import { REZOLUTIE } from '../geom/toleranta.ts';

type Grila = { readonly nx: number; readonly ny: number; readonly celula: number };
type Pt = { readonly x: number; readonly y: number };
export type GhidareRelief = 'lungime' | 'x';
export type CutieStrat = { readonly x0: number; readonly y0: number; readonly x1: number; readonly y1: number };
export type RezultatAnvelopa = { readonly ok: true; readonly valori: Float32Array } | { readonly ok: false; readonly motiv: string };

/** Abaterea cea mai mare a poliliniei unui ghid față de el (mm, T2). */
export const TOLERANTA_GHID = 0.001;
/** Colțul cel mai ascuțit al vectorului pe care se lipește relieful: o întoarcere peste ~143° pliază banda. */
const COLT_MINIM = 0.2;

const MOTIV_PLIU = 'fâșia se pliază: ghidurile se încrucișează, ori curba e mai strânsă decât jumătatea benzii';
const MOTIV_X = 'pe X, fiecare ghid trebuie să meargă doar într-un sens pe X și să acopere toată lățimea cutiei stratului';
const MOTIV_SUPRAPUNERE = 'fâșia trece de două ori peste același loc: ghidurile (sau vectorul) se încrucișează, se înfășoară peste ele ori au capetele prea aproape unul de altul, fără să se închidă';
const MOTIV_CAPETE = 'capetele căii aproape se ating, fără să se închidă, iar capetele benzii se suprapun: închide calea (în Verifică vectorii, „Închide”) ori depărtează-i capetele';
const MOTIV_NEFINIT = 'calea are un punct nefinit (NaN sau infinit)';
const MOTIV_TAIETURI = 'ghidurile închise sunt tăiate în locuri prea depărtate: harta pe lungime leagă tăietură de tăietură, deci fâșia se pliază (taie-le în același loc)';
/** Cât de departe de laturi (în parametrii patrulaterului) e un centru de celulă „strict înăuntru”: mult peste toleranța inversei. */
const MARJA = 1e-6;

/** Cutia celulelor pline (în mm ai grilei), sau null pentru un strat gol. */
export function cutiePlina(v: ArrayLike<number>, g: Grila): CutieStrat | null {
  let i0 = Infinity, i1 = -1, j0 = Infinity, j1 = -1;
  for (let j = 0; j < g.ny; j++) {
    for (let i = 0; i < g.nx; i++) {
      const z = v[j * g.nx + i] ?? NaN;
      if (z !== z) continue;
      if (i < i0) i0 = i;
      if (i > i1) i1 = i;
      if (j < j0) j0 = j;
      if (j > j1) j1 = j;
    }
  }
  return i1 < 0 ? null : { x0: i0 * g.celula, y0: j0 * g.celula, x1: (i1 + 1) * g.celula, y1: (j1 + 1) * g.celula };
}

const lung = (ax: number, ay: number, bx: number, by: number): number => Math.sqrt((bx - ax) * (bx - ax) + (by - ay) * (by - ay));

/** Arcul de la a la b cu bulge-ul β, înjumătățit până când săgeata stă sub `tol`; punctele, fără a. */
function arcPuncte(a: Pt, b: Pt, beta: number, tol: number, out: Pt[], adancime: number): void {
  const dx = b.x - a.x, dy = b.y - a.y, c = Math.sqrt(dx * dx + dy * dy);
  if (adancime >= 30 || !(Math.abs(beta) * c * 0.5 > tol) || !Number.isFinite(beta * beta)) { out.push(b); return; }
  const m = { x: (a.x + b.x) / 2 + (beta / 2) * dy, y: (a.y + b.y) / 2 - (beta / 2) * dx };
  const b2 = beta / (1 + Math.sqrt(1 + beta * beta));
  arcPuncte(a, m, b2, tol, out, adancime + 1);
  arcPuncte(m, b, b2, tol, out, adancime + 1);
}

/** Distanța de la p la dreapta prin a și b (la a, dacă a = b). */
function laDreapta(p: Pt, a: Pt, b: Pt): number {
  const dx = b.x - a.x, dy = b.y - a.y, L = Math.sqrt(dx * dx + dy * dy);
  return L > 0 ? Math.abs((p.x - a.x) * dy - (p.y - a.y) * dx) / L : lung(a.x, a.y, p.x, p.y);
}

/** Cubica (p0, p1, p2, p3), înjumătățită (de Casteljau) până când punctele de control stau la cel mult `tol` de coardă. */
function cubicaPuncte(p0: Pt, p1: Pt, p2: Pt, p3: Pt, tol: number, out: Pt[], adancime: number): void {
  if (adancime >= 24 || (laDreapta(p1, p0, p3) <= tol && laDreapta(p2, p0, p3) <= tol)) { out.push(p3); return; }
  const m = (a: Pt, b: Pt): Pt => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  const a = m(p0, p1), b = m(p1, p2), c = m(p2, p3), d = m(a, b), e = m(b, c), f = m(d, e);
  cubicaPuncte(p0, a, d, f, tol, out, adancime + 1);
  cubicaPuncte(f, e, c, p3, tol, out, adancime + 1);
}

/** Toate punctele căii (vârfurile, bulge-urile, punctele de control) sunt finite. */
function finita(c: Contur): boolean {
  for (const { p, s } of c.varfuri) {
    if (!(Number.isFinite(p.x) && Number.isFinite(p.y))) return false;
    if (s.tip === 'A' && !Number.isFinite(s.bulge)) return false;
    if (s.tip === 'C' && !(Number.isFinite(s.c1.x) && Number.isFinite(s.c1.y) && Number.isFinite(s.c2.x) && Number.isFinite(s.c2.y))) return false;
  }
  return true;
}

/** Pragul turii întregi pe grila `g` (§5): jumătate de celulă, dar nu sub golul pe care îl închide importul (`REZOLUTIE`). */
const pragTura = (g: Grila): number => (g.celula / 2 > REZOLUTIE ? g.celula / 2 : REZOLUTIE);

/**
 * Polilinia unei căi deschise, aplatizată sub `tol`, pornită din capătul cu x mai mic (la egalitate, cu y mai mic), fără puncte
 * repetate; null pentru o cale închisă, fără lungime ori cu un punct nefinit. O cale deschisă care se întoarce în începutul ei
 * (capătul la cel mult `inchidere` de el, implicit `tol`: un cerc deschis cu foarfeca, un inel cu capetele din cos / sin, un
 * desen importat cu golul lăsat deschis), depărtându-se de el mai mult de 2 · `inchidere`, e o tură întreagă: capătul e chiar
 * începutul (vârfurile de la capăt lipite de început, la cel mult `tol`, pleacă; un capăt până la `inchidere` se mută în început),
 * vecinii capătului și ai începutului lipiți de el (la cel mult `tol`) pleacă, iar sensul rămâne cel desenat (felia 22.B↑-3,
 * 22.B↑-5; „capătul cu x mai mic” ar ieși din zgomotul de rotunjire). Doar vârfurile lipite pleacă: unul aflat până la
 * jumătate de celulă de început e geometrie adevărată (o latură a unui cerc aplatizat, de pildă).
 */
export function polilinie(c: Contur, tol: number, inchidere = tol): Pt[] | null {
  if (c.inchis || c.varfuri.length < 2 || !finita(c)) return null;
  const v = c.varfuri, out: Pt[] = [v[0]!.p];
  for (let i = 0; i + 1 < v.length; i++) {
    const a = v[i]!.p, b = v[i + 1]!.p, s = v[i]!.s;
    if (s.tip === 'A') arcPuncte(a, b, s.bulge, tol, out, 0);
    else if (s.tip === 'C') cubicaPuncte(a, s.c1, s.c2, b, tol, out, 0);
    else out.push(b);
  }
  const p: Pt[] = [];
  for (const q of out) { const u = p[p.length - 1]; if (!u || u.x !== q.x || u.y !== q.y) p.push(q); }
  if (p.length < 2) return null;
  const a = p[0]!, z = p[p.length - 1]!, inch = inchidere > tol ? inchidere : tol;
  const lipit = (q: Pt): boolean => lung(a.x, a.y, q.x, q.y) <= tol;
  if (p.length > 2 && lung(a.x, a.y, z.x, z.y) <= inch && p.some((q) => lung(a.x, a.y, q.x, q.y) > 2 * inch)) {
    // Capătul (lipit, ori până la inch) devine începutul; pleacă și vârfurile dinaintea lui, și cele de după început, lipite de
    // el. Un vârf mai departe de 2 · inch (deci nelipit) oprește amândouă căutările înaintea capetelor.
    p.length--;
    while (lipit(p[p.length - 1]!)) p.length--;
    let m = 1;
    while (lipit(p[m]!)) m++;
    if (m > 1) p.splice(1, m - 1);
    p.push({ x: a.x, y: a.y });
    return p;
  }
  return z.x < a.x - 1e-9 || (Math.abs(z.x - a.x) <= 1e-9 && z.y < a.y) ? p.reverse() : p;
}

/** Lungimile parcurse până la fiecare vârf. */
function lungimi(p: readonly Pt[]): number[] {
  const L = [0];
  for (let k = 1; k < p.length; k++) L.push(L[k - 1]! + lung(p[k - 1]!.x, p[k - 1]!.y, p[k]!.x, p[k]!.y));
  return L;
}

/** Media lui y pe lungime (trapezele, exacte pe o polilinie). */
function mediaY(p: readonly Pt[], L: readonly number[]): number {
  let s = 0;
  for (let k = 1; k < p.length; k++) s += ((p[k - 1]!.y + p[k]!.y) / 2) * (L[k]! - L[k - 1]!);
  return s / L[L.length - 1]!;
}

/** Punctul poliliniei la valoarea `t` a cheii crescătoare `cheie` (lungimea sau x-ul vârfurilor), interpolat pe latura lui. */
function laCheie(p: readonly Pt[], cheie: readonly number[], t: number): Pt {
  let lo = 0, hi = cheie.length - 1;
  if (t <= cheie[0]!) return p[0]!;
  if (t >= cheie[hi]!) return p[hi]!;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cheie[m]! <= t) lo = m; else hi = m; }
  const a = cheie[lo]!, b = cheie[hi]!, w = b > a ? (t - a) / (b - a) : 0;
  return { x: p[lo]!.x + w * (p[hi]!.x - p[lo]!.x), y: p[lo]!.y + w * (p[hi]!.y - p[lo]!.y) };
}

/** Fâșia: u-urile comune și ghidurile la ele. */
type Fasie = { readonly u: readonly number[]; readonly J: readonly Pt[]; readonly S: readonly Pt[] };

/** u-urile tuturor, sortate, fără repetiții (cu 0 și 1). */
function uComune(...liste: (readonly number[])[]): number[] {
  const toate = [0, 1, ...liste.flat().filter((u) => u > 0 && u < 1)].sort((a, b) => a - b), out: number[] = [];
  for (const u of toate) if (out.length === 0 || u - out[out.length - 1]! > 1e-12) out.push(u);
  out[out.length - 1] = 1;
  return out;
}

/** Fâșia dintre două polilinii (deja ordonate jos, sus), pe lungime sau pe X (pe cutia `k`); null pe X fără acoperire. */
function fasieDinGhiduri(jos: readonly Pt[], sus: readonly Pt[], ghidare: GhidareRelief, k: CutieStrat): Fasie | null {
  if (ghidare === 'lungime') {
    const Lj = lungimi(jos), Ls = lungimi(sus), lj = Lj[Lj.length - 1]!, ls = Ls[Ls.length - 1]!;
    const u = uComune(Lj.map((x) => x / lj), Ls.map((x) => x / ls));
    return { u, J: u.map((t) => laCheie(jos, Lj, t * lj)), S: u.map((t) => laCheie(sus, Ls, t * ls)) };
  }
  const W = k.x1 - k.x0, eps = 1e-6 * Math.max(1, W);
  const xs = (p: readonly Pt[]): number[] | null => {
    const x = p.map((q) => q.x);
    for (let i = 1; i < x.length; i++) if (!(x[i]! > x[i - 1]!)) return null;
    return x[0]! <= k.x0 + eps && x[x.length - 1]! >= k.x1 - eps ? x : null;
  };
  const xj = xs(jos), xu = xs(sus);
  if (!xj || !xu) return null;
  const u = uComune(xj.map((x) => (x - k.x0) / W), xu.map((x) => (x - k.x0) / W));
  return { u, J: u.map((t) => laCheie(jos, xj, k.x0 + t * W)), S: u.map((t) => laCheie(sus, xu, k.x0 + t * W)) };
}

const cruce = (ax: number, ay: number, bx: number, by: number): number => ax * by - ay * bx;

/** Semnul cotiturilor patrulaterului (J0, J1, S1, S0): +1 sau −1 dacă e convex, 0 dacă e degenerat, NaN dacă e neconvex. */
function semnPatrulater(a: Pt, b: Pt, c: Pt, d: Pt): number {
  const q = [a, b, c, d];
  let semn = 0, arie = 0;
  for (let i = 0; i < 4; i++) {
    const p0 = q[i]!, p1 = q[(i + 1) % 4]!, p2 = q[(i + 2) % 4]!;
    const t = cruce(p1.x - p0.x, p1.y - p0.y, p2.x - p1.x, p2.y - p1.y);
    arie += cruce(p0.x, p0.y, p1.x, p1.y);
    const L = lung(p0.x, p0.y, p1.x, p1.y) * lung(p1.x, p1.y, p2.x, p2.y);
    if (!(Math.abs(t) > 1e-12 * L)) continue;
    const s = t > 0 ? 1 : -1;
    if (semn === 0) semn = s; else if (s !== semn) return NaN;
  }
  return Math.abs(arie) > 1e-18 ? semn : 0;
}

/**
 * Stratul `v` (grila `g`, cutia `k`) întins în fâșia `F`: fiecare celulă din fâșie ia stratul de la (u, v) ei; în rest, gol.
 * Refuzul pliului, dacă un patrulater e neconvex ori întors față de celelalte; al suprapunerii, dacă fâșia trece de două ori peste
 * aceeași celulă.
 */
function intinde(v: ArrayLike<number>, g: Grila, k: CutieStrat, F: Fasie): RezultatAnvelopa {
  const { nx, ny, celula: c } = g, n = F.u.length;
  for (let q = 0; q < n; q++) {
    const a = F.J[q]!, b = F.S[q]!;
    if (!(Number.isFinite(a.x) && Number.isFinite(a.y) && Number.isFinite(b.x) && Number.isFinite(b.y))) return { ok: false, motiv: MOTIV_PLIU };
  }
  let semn = 0;
  for (let q = 0; q + 1 < n; q++) {
    const s = semnPatrulater(F.J[q]!, F.J[q + 1]!, F.S[q + 1]!, F.S[q]!);
    if (s !== s || (s !== 0 && semn !== 0 && s !== semn)) return { ok: false, motiv: MOTIV_PLIU };
    if (s !== 0) semn = s;
  }
  // Capetele fâșiei, pe geometrie (nu pe celule): primul și ultimul patrulater nu se suprapun, afară de o tură întreagă (latura
  // comună, pe care doar se ating). Altfel, o cale aproape închisă ar ieși refuzată ori nu după cum cad centrele celulelor.
  const J0 = F.J[0]!, S0 = F.S[0]!, Jn = F.J[n - 1]!, Sn = F.S[n - 1]!;
  const tura = J0.x === Jn.x && J0.y === Jn.y && S0.x === Sn.x && S0.y === Sn.y;
  if (n >= 4 && !tura && seSuprapun([J0, F.J[1]!, F.S[1]!, S0], [F.J[n - 2]!, Jn, Sn, F.S[n - 2]!])) {
    // Capetele căii aproape se ating (mijloacele laturilor de capăt, la cel mult jumătate din cea mai lungă dintre ele): motivul
    // lor; altfel (o cale care se încrucișează cu ea însăși, cu capătul peste început), al suprapunerii.
    const d = lung((J0.x + S0.x) / 2, (J0.y + S0.y) / 2, (Jn.x + Sn.x) / 2, (Jn.y + Sn.y) / 2);
    const l = Math.max(lung(J0.x, J0.y, S0.x, S0.y), lung(Jn.x, Jn.y, Sn.x, Sn.y));
    return { ok: false, motiv: d <= l / 2 ? MOTIV_CAPETE : MOTIV_SUPRAPUNERE };
  }
  // Celulele cutiei sursei, ca indici: punctul citit se ține între centrele lor de margine.
  const bi0 = Math.round(k.x0 / c), bi1 = Math.round(k.x1 / c) - 1, bj0 = Math.round(k.y0 / c), bj1 = Math.round(k.y1 / c) - 1;
  const W = k.x1 - k.x0, H = k.y1 - k.y0;
  // luat: 0 liberă; ±(q + 1) luată de patrulaterul q, cu plus dacă centrul e strict înăuntrul lui (departe de laturi).
  const out = new Float32Array(nx * ny).fill(NaN), luat = new Int32Array(nx * ny);
  const citeste = (x: number, y: number): number => {
    let fx = x / c - 0.5, fy = y / c - 0.5;
    fx = fx < bi0 ? bi0 : fx > bi1 ? bi1 : fx;
    fy = fy < bj0 ? bj0 : fy > bj1 ? bj1 : fy;
    let i0 = Math.floor(fx), j0 = Math.floor(fy);
    if (i0 > nx - 1) i0 = nx - 1;
    if (j0 > ny - 1) j0 = ny - 1;
    const i1 = i0 + 1 < nx ? i0 + 1 : i0, j1 = j0 + 1 < ny ? j0 + 1 : j0;
    const tx = i1 > i0 ? fx - i0 : 0, ty = j1 > j0 ? fy - j0 : 0;
    const ia = tx < 0.5 ? i0 : i1, ja = ty < 0.5 ? j0 : j1, aproape = v[ja * nx + ia] ?? NaN;
    if (aproape !== aproape) return NaN;
    // Golul nu intră în medie: ponderile celulelor pline, împărțite la suma lor.
    const z00 = v[j0 * nx + i0] ?? NaN, z10 = v[j0 * nx + i1] ?? NaN, z01 = v[j1 * nx + i0] ?? NaN, z11 = v[j1 * nx + i1] ?? NaN;
    const p00 = z00 === z00 ? (1 - tx) * (1 - ty) : 0, p10 = z10 === z10 ? tx * (1 - ty) : 0;
    const p01 = z01 === z01 ? (1 - tx) * ty : 0, p11 = z11 === z11 ? tx * ty : 0, w = p00 + p10 + p01 + p11;
    if (!(w > 0)) return aproape;
    return ((p00 > 0 ? p00 * z00 : 0) + (p10 > 0 ? p10 * z10 : 0) + (p01 > 0 ? p01 * z01 : 0) + (p11 > 0 ? p11 * z11 : 0)) / w;
  };
  for (let q = 0; q + 1 < n; q++) {
    const J0 = F.J[q]!, J1 = F.J[q + 1]!, S1 = F.S[q + 1]!, S0 = F.S[q]!;
    const ex = J1.x - J0.x, ey = J1.y - J0.y, fx = S0.x - J0.x, fy = S0.y - J0.y;
    const gx = J0.x - J1.x + S1.x - S0.x, gy = J0.y - J1.y + S1.y - S0.y;
    const ymin = Math.min(J0.y, J1.y, S0.y, S1.y), ymax = Math.max(J0.y, J1.y, S0.y, S1.y);
    const ja = Math.max(0, Math.ceil(ymin / c - 0.5 - 1e-9)), jb = Math.min(ny - 1, Math.floor(ymax / c - 0.5 + 1e-9));
    const u0 = F.u[q]!, du = F.u[q + 1]! - u0, k2 = cruce(gx, gy, fx, fy), ef = cruce(ex, ey, fx, fy);
    const colturi = [J0, J1, S1, S0];
    for (let j = ja; j <= jb; j++) {
      // Rândul taie patrulaterul convex pe un singur interval: capetele lui, din laturile care trec de y-ul rândului.
      const yc = (j + 0.5) * c;
      let xa = Infinity, xb = -Infinity;
      for (let t = 0; t < 4; t++) {
        const p0 = colturi[t]!, p1 = colturi[(t + 1) % 4]!;
        if ((p0.y - yc) * (p1.y - yc) > 0) continue;
        if (p0.y === p1.y) { xa = Math.min(xa, p0.x, p1.x); xb = Math.max(xb, p0.x, p1.x); continue; }
        const x = p0.x + ((yc - p0.y) * (p1.x - p0.x)) / (p1.y - p0.y);
        if (x < xa) xa = x;
        if (x > xb) xb = x;
      }
      if (!(xb >= xa)) continue;
      const ia = Math.max(0, Math.ceil(xa / c - 0.5 - 1e-9)), ib = Math.min(nx - 1, Math.floor(xb / c - 0.5 + 1e-9));
      for (let i = ia; i <= ib; i++) {
        const idx = j * nx + i, l = luat[idx]!;
        // Pe muchia comună cu patrulaterul de dinainte, celula rămâne a lui.
        if (l !== 0 && q - ((l > 0 ? l : -l) - 1) <= 1) continue;
        const hx = (i + 0.5) * c - J0.x, hy = (j + 0.5) * c - J0.y;
        const k1 = ef + cruce(hx, hy, gx, gy), k0 = cruce(hx, hy, ex, ey);
        if (!inversa(k2, k1, k0, hx, hy, ex, ey, fx, fy, gx, gy)) continue;
        const strict = invS > MARJA && invS < 1 - MARJA && invV > MARJA && invV < 1 - MARJA;
        if (l !== 0) {
          // Luată de un patrulater nevecin: suprapunere, afară de o atingere pe laturile amândurora.
          if (strict || l > 0) return { ok: false, motiv: MOTIV_SUPRAPUNERE };
          continue;
        }
        luat[idx] = strict ? q + 1 : -(q + 1);
        out[idx] = citeste(k.x0 + (u0 + invS * du) * W, k.y0 + invV * H);
      }
    }
  }
  return { ok: true, valori: out };
}

/** Adâncimea (mm) de la care două patrulatere convexe se suprapun, nu doar se ating. */
const ATINGERE = 1e-7;

/** Două poligoane convexe se suprapun cu arie (testul axelor despărțitoare, pe laturile amândurora; o latură fără lungime se sare). */
export function seSuprapun(a: readonly Pt[], b: readonly Pt[]): boolean {
  for (const P of [a, b]) {
    for (let i = 0; i < P.length; i++) {
      const p0 = P[i]!, p1 = P[(i + 1) % P.length]!, nx = p0.y - p1.y, ny = p1.x - p0.x, L = Math.sqrt(nx * nx + ny * ny);
      if (!(L > 0)) continue;
      let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
      for (const q of a) { const t = (q.x * nx + q.y * ny) / L; if (t < a0) a0 = t; if (t > a1) a1 = t; }
      for (const q of b) { const t = (q.x * nx + q.y * ny) / L; if (t < b0) b0 = t; if (t > b1) b1 = t; }
      if ((a1 < b1 ? a1 : b1) - (a0 > b0 ? a0 : b0) <= ATINGERE) return false;
    }
  }
  return true;
}

const EPS = 1e-9;
/** Rezultatul ultimei inverse reușite (fără un obiect pe celulă: bucla trece prin milioane de celule). */
let invS = 0, invV = 0;

/** (s, v) în [0, 1]² cu J0 + s e + v f + s v g = J0 + h (în `invS`, `invV`), sau false. */
function inversa(k2: number, k1: number, k0: number, hx: number, hy: number, ex: number, ey: number, fx: number, fy: number, gx: number, gy: number): boolean {
  if (!(Math.abs(k2) > 1e-12 * Math.abs(k1))) return k1 !== 0 && incearca(-k0 / k1, hx, hy, ex, ey, fx, fy, gx, gy);
  let disc = k1 * k1 - 4 * k0 * k2;
  if (disc < 0) { if (disc < -1e-12 * k1 * k1) return false; disc = 0; }
  const r = Math.sqrt(disc), q = -0.5 * (k1 + (k1 >= 0 ? r : -r));
  const v1 = q / k2, v2 = q !== 0 ? k0 / q : v1;
  return incearca(v1 < v2 ? v1 : v2, hx, hy, ex, ey, fx, fy, gx, gy) || incearca(v1 < v2 ? v2 : v1, hx, hy, ex, ey, fx, fy, gx, gy);
}

/** v e o rădăcină bună: s din proiecție, amândouă în [0, 1], iar punctul chiar cel din patrulater (nu doar pe dreapta lui). */
function incearca(v: number, hx: number, hy: number, ex: number, ey: number, fx: number, fy: number, gx: number, gy: number): boolean {
  if (!(v >= -EPS && v <= 1 + EPS)) return false;
  const dx = ex + v * gx, dy = ey + v * gy, d2 = dx * dx + dy * dy;
  if (!(d2 > 0)) return false;
  const s = ((hx - v * fx) * dx + (hy - v * fy) * dy) / d2;
  if (!(s >= -EPS && s <= 1 + EPS)) return false;
  const rx = s * dx + v * fx - hx, ry = s * dy + v * fy - hy;
  if (rx * rx + ry * ry > 1e-18 * (1 + d2 + fx * fx + fy * fy)) return false;
  invS = s < 0 ? 0 : s > 1 ? 1 : s;
  invV = v < 0 ? 0 : v > 1 ? 1 : v;
  return true;
}

/**
 * Anvelopa (§5): stratul `v` (grila `g`, la scara foii) întins între ghidurile `a` și `b` (căi deschise, în orice ordine; jos e
 * cel cu media y mai mică pe lungime), pe lungime sau pe X.
 */
export function anvelopaPeStrat(v: ArrayLike<number>, g: Grila, a: Contur, b: Contur, ghidare: GhidareRelief): RezultatAnvelopa {
  if (!finita(a) || !finita(b)) return { ok: false, motiv: MOTIV_NEFINIT };
  const inch = pragTura(g), pa = polilinie(a, TOLERANTA_GHID, inch), pb = polilinie(b, TOLERANTA_GHID, inch);
  if (!pa || !pb) return { ok: false, motiv: 'fiecare ghid trebuie să fie o singură cale deschisă, cu lungime' };
  const k = cutiePlina(v, g);
  if (!k) return { ok: false, motiv: 'stratul e gol: n-are ce întinde' };
  // Două ture întregi în același sens: jos e cea din dreapta sensului desenat (ca pe vector): cea cu aria mai mare, la sensul
  // trigonometric, cea cu aria mai mică, la cel orar. Media lui y le-ar lăsa, pe inelele concentrice, la zgomotul de rotunjire.
  const ia = inchisa(pa), ib = inchisa(pb), Aa = ia ? arie(pa) : 0, Ab = ib ? arie(pb) : 0;
  let jos: Pt[], sus: Pt[];
  if (ia && ib && Aa * Ab > 0) [jos, sus] = (Aa > 0) === (Math.abs(Aa) >= Math.abs(Ab)) ? [pa, pb] : [pb, pa];
  else [sus, jos] = mediaY(pa, lungimi(pa)) <= mediaY(pb, lungimi(pb)) ? [pb, pa] : [pa, pb];
  const F = fasieDinGhiduri(jos, sus, ghidare, k);
  if (!F) return { ok: false, motiv: MOTIV_X };
  const r = intinde(v, g, k, F);
  return !r.ok && r.motiv === MOTIV_PLIU && ia && ib && Aa * Ab > 0 ? { ok: false, motiv: MOTIV_TAIETURI } : r;
}

/** Polilinia e o tură întreagă (capătul chiar începutul, din `polilinie`). */
const inchisa = (p: readonly Pt[]): boolean => p.length > 2 && p[0]!.x === p[p.length - 1]!.x && p[0]!.y === p[p.length - 1]!.y;

/** Aria cu semn a unei ture întregi (pozitivă la sensul trigonometric). */
function arie(p: readonly Pt[]): number {
  let s = 0;
  for (let k = 1; k < p.length; k++) s += cruce(p[k - 1]!.x, p[k - 1]!.y, p[k]!.x, p[k]!.y);
  return s / 2;
}

/**
 * Relieful lipit pe vector (§6): stratul `v` întins pe lungimea căii `cale`, cu înălțimea cutiei de-a curmezișul (cu
 * `proportii`, înălțimea · L / W), centrat pe ea; partea de sus a stratului la stânga căii.
 */
export function peVectorStrat(v: ArrayLike<number>, g: Grila, cale: Contur, proportii: boolean): RezultatAnvelopa {
  if (!finita(cale)) return { ok: false, motiv: MOTIV_NEFINIT };
  const p = polilinie(cale, TOLERANTA_GHID, pragTura(g));
  if (!p) return { ok: false, motiv: 'vectorul trebuie să fie o singură cale deschisă, cu lungime' };
  const k = cutiePlina(v, g);
  if (!k) return { ok: false, motiv: 'stratul e gol: n-are ce întinde' };
  const L = lungimi(p), Lt = L[L.length - 1]!, h = (k.y1 - k.y0) * (proportii ? Lt / (k.x1 - k.x0) : 1), n = p.length;
  // Normalele de la stânga ale laturilor.
  const nl: Pt[] = [];
  for (let i = 0; i + 1 < n; i++) {
    const d = lung(p[i]!.x, p[i]!.y, p[i + 1]!.x, p[i + 1]!.y);
    nl.push({ x: -(p[i + 1]!.y - p[i]!.y) / d, y: (p[i + 1]!.x - p[i]!.x) / d });
  }
  // O tură întreagă (capătul lipit de început, din `polilinie`): la ambele capete, bisectoarea dintre ultima și prima latură, deci
  // primul și ultimul patrulater au aceeași latură (cusătura), pe care se ating (felia 22.B↑-3).
  const tura = inchisa(p);
  const J: Pt[] = [], S: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const a = nl[i - 1] ?? (tura ? nl[n - 2]! : nl[i]!), b = nl[i] ?? (tura ? nl[0]! : nl[i - 1]!), numitor = 1 + a.x * b.x + a.y * b.y;
    // Și o normală nefinită (o latură fără lungime) dă refuzul, nu un rezultat.
    if (!(numitor >= COLT_MINIM)) return { ok: false, motiv: MOTIV_PLIU };
    const mx = (a.x + b.x) / numitor, my = (a.y + b.y) / numitor, q = p[i]!;
    J.push({ x: q.x - (h / 2) * mx, y: q.y - (h / 2) * my });
    S.push({ x: q.x + (h / 2) * mx, y: q.y + (h / 2) * my });
  }
  return intinde(v, g, k, { u: L.map((x) => x / Lt), J, S });
}
