/**
 * Secțiunile orizontale ale unei plase de triunghiuri și treptele ei (ADR 0342, felia 3.Cs): același calcul pentru piesele
 * Easy 3Draw puse în foaie ca vectori (un contur pe fiecare treaptă) și pentru „Din Easy 3Draw” la imprimantă (treptele date
 * feliatorului de azi, ADR 0191). Pur: primește rețeaua canonică (`retea.ts`, 9 numere Float32 pe triunghi).
 *
 * - **Secțiunea la z** e regiunea plasei de chiar sub planul z: un vârf cu z_v ≥ z se socotește deasupra (o perturbare
 *   simbolică), deci niciun triunghi nu e „pe plan”, iar fiecare triunghi tăiat dă exact un segment, cu capetele pe două
 *   muchii. Segmentele se leagă după muchie (perechea de vârfuri sudate), fără toleranță pe puncte: fiecare punct al buclei
 *   îl dă un singur triunghi, cel pe care muchia coboară sub plan. Un triunghi strâns de sudură (două vârfuri unul) dă un
 *   segment de lungime zero, scos la curățare.
 * - **Sensul** vine din ordinea vârfurilor (normala în afară): segmentul pleacă de pe muchia care coboară sub plan și ajunge
 *   pe cea care urcă deasupra, parcursă în ordinea triunghiului. Așa, exteriorul iese trigonometric și golurile orare.
 * - **Corpurile care se suprapun** (motorul lui Easy 3Draw face o piesă din corpuri închise care se suprapun puțin) se unesc
 *   cu regula nonzero (`normalizeaza`), apoi contururile se orientează după adâncime (par: trigonometric, impar: orar).
 * - **O plasă deschisă** la z (un lanț care nu se închide) se refuză: `deschisa`, nu un contur ghicit.
 * - **Treptele:** straturile de grosimea `strat`, fiecare tăiat pe mijlocul lui; straturile la rând egale (aceeași regiune,
 *   la `EPS_ARIE`) fac o treaptă. Consola (un strat care iese din cel de dedesubt lărgit cu `toleranta`) o socotește doar
 *   imprimanta (`treptePrint`, în `consola.ts`, felia 3.Ct): lărgirea e offsetul lui Cavalier, iar modulul de aici nu-l
 *   aduce, ca workerul care face vectorii piesei în foaie să rămână mic.
 * - **Umbra** (conturul văzut de sus, felia 3.Ct): reuniunea secțiunilor de pe fiecare strat și de lângă fața de jos și
 *   cea de sus.
 */
import { arieCuSemn, inverseaza, inSensTrigonometric, LINIE, type Contur, type Punct, type Varf } from '../geom/contur.ts';
import { inRegiune } from '../geom/distanta.ts';
import { normalizeaza } from '../geom/nonzero.ts';

/** Sub atâta arie (mm²), două regiuni sunt aceeași regiune, iar o ieșire peste stratul de dedesubt nu contează. */
export const EPS_ARIE = 1e-4;

/** Un vârf mai aproape de dreapta vecinilor lui decât atât (mm) e pe ea: se scoate (pereții prismelor au diagonale). */
const EPS_COLINIAR = 1e-7;

export type Sectiune =
  | { readonly ok: true; readonly contururi: readonly Contur[]; readonly arie: number }
  | { readonly ok: false; readonly motiv: 'deschisa' | 'normalizare'; readonly detaliu?: string };

/** Vârfurile mai apropiate decât atât (din diagonala cutiei plasei) sunt același vârf: o cusătură a unui STL scris pe felii
 * (cos 2π față de cos 0), două exportoare care rotunjesc altfel. */
const SUDURA_RELATIVA = 1e-7;

/**
 * Plasa pregătită o dată pentru toate secțiunile: vârfurile sudate (fiecare vârf al unui triunghi primește numărul celui mai
 * vechi vârf aflat la mai puțin de sudură de el, iar coordonatele lui), și z-urile fiecărui triunghi.
 */
type Pregatita = { readonly v: Float64Array; readonly t: Int32Array; readonly n: number };

function pregateste(T: Float32Array | Float64Array): Pregatita {
  const n = Math.floor(T.length / 9);
  let xm = Infinity, ym = Infinity, zm = Infinity, xM = -Infinity, yM = -Infinity, zM = -Infinity;
  for (let k = 0; k < 9 * n; k += 3) {
    xm = Math.min(xm, T[k]!); xM = Math.max(xM, T[k]!);
    ym = Math.min(ym, T[k + 1]!); yM = Math.max(yM, T[k + 1]!);
    zm = Math.min(zm, T[k + 2]!); zM = Math.max(zM, T[k + 2]!);
  }
  const eps = SUDURA_RELATIVA * Math.max(Math.hypot(xM - xm, yM - ym, zM - zm), 1e-9);
  const grila = new Map<string, number[]>(), exact = new Map<string, number>();
  const v: number[] = [], t = new Int32Array(3 * n);
  for (let k = 0; k < 3 * n; k++) {
    const x = T[3 * k]!, y = T[3 * k + 1]!, z = T[3 * k + 2]!, cheie = `${x},${y},${z}`;
    let id = exact.get(cheie);
    if (id === undefined) {
      const ix = Math.floor(x / eps), iy = Math.floor(y / eps), iz = Math.floor(z / eps);
      for (let a = -1; a <= 1 && id === undefined; a++) {
        for (let b = -1; b <= 1 && id === undefined; b++) {
          for (let c = -1; c <= 1 && id === undefined; c++) {
            for (const q of grila.get(`${ix + a},${iy + b},${iz + c}`) ?? []) {
              if (Math.abs(v[3 * q]! - x) <= eps && Math.abs(v[3 * q + 1]! - y) <= eps && Math.abs(v[3 * q + 2]! - z) <= eps) { id = q; break; }
            }
          }
        }
      }
      if (id === undefined) {
        id = v.length / 3;
        v.push(x, y, z);
        const g = `${ix},${iy},${iz}`, l = grila.get(g);
        if (l) l.push(id);
        else grila.set(g, [id]);
      }
      exact.set(cheie, id);
    }
    t[k] = id;
  }
  return { v: Float64Array.from(v), t, n };
}

/** Buclele brute ale secțiunii (fiecare în sensul ei), ori null dacă un lanț nu se închide. */
function bucle(P: Pregatita, z: number): Punct[][] | null {
  const { v, t } = P;
  const a: Punct[] = [], sfarsit: number[] = [];
  const dupaInceput = new Map<number, number[]>();
  /** Punctul în care muchia p–q taie planul z (îl socotește doar triunghiul pe care muchia coboară sub plan: unul singur). */
  const peMuchie = (p: number, q: number): Punct => {
    const u = (z - v[3 * p + 2]!) / (v[3 * q + 2]! - v[3 * p + 2]!);
    return { x: v[3 * p]! + u * (v[3 * q]! - v[3 * p]!), y: v[3 * p + 1]! + u * (v[3 * q + 1]! - v[3 * p + 1]!) };
  };
  /** Cheia muchiei (i, j): aceeași pe ambele triunghiuri (numărul vârfurilor sudate e sub 2^26). */
  const cheie = (i: number, j: number): number => (i < j ? i * 67108864 + j : j * 67108864 + i);
  for (let k = 0; k < P.n; k++) {
    const id = [t[3 * k]!, t[3 * k + 1]!, t[3 * k + 2]!];
    const sus = id.map((q) => v[3 * q + 2]! >= z);
    if (sus[0] === sus[1] && sus[1] === sus[2]) continue;
    let inceput = -1, capat = -1, pi: Punct | null = null;
    for (let i = 0; i < 3; i++) {
      const j = (i + 1) % 3;
      if (sus[i] === sus[j]) continue;
      if (sus[i]) { inceput = cheie(id[i]!, id[j]!); pi = peMuchie(id[i]!, id[j]!); } else capat = cheie(id[i]!, id[j]!);
    }
    const s = a.length;
    a.push(pi!);
    sfarsit.push(capat);
    const l = dupaInceput.get(inceput);
    if (l) l.push(s);
    else dupaInceput.set(inceput, [s]);
  }
  const folosit = new Uint8Array(a.length), iesire: Punct[][] = [];
  for (let i = 0; i < a.length; i++) {
    if (folosit[i]) continue;
    const bucla: Punct[] = [];
    let k = i;
    for (;;) {
      folosit[k] = 1;
      bucla.push(a[k]!);
      const urm = dupaInceput.get(sfarsit[k]!);
      const liber = urm?.find((j) => !folosit[j]);
      if (liber !== undefined) { k = liber; continue; }
      if (urm?.includes(i)) break;
      return null;
    }
    iesire.push(bucla);
  }
  return iesire;
}

/** Bucla fără punctele dublate și fără vârfurile de pe dreapta vecinilor (repetat, până nu mai scoate nimic). */
function curata(p: readonly Punct[]): Punct[] {
  let q = [...p];
  for (let schimbat = true; schimbat && q.length >= 3;) {
    schimbat = false;
    const r: Punct[] = [];
    for (let i = 0; i < q.length; i++) {
      const u = r.length > 0 ? r[r.length - 1]! : q[q.length - 1]!, v = q[i]!, w = q[(i + 1) % q.length]!;
      const dx = w.x - u.x, dy = w.y - u.y, l = Math.hypot(dx, dy);
      const d = l > 0 ? Math.abs((v.x - u.x) * dy - (v.y - u.y) * dx) / l : Math.hypot(v.x - u.x, v.y - u.y);
      if (d <= EPS_COLINIAR) { schimbat = true; continue; }
      r.push(v);
    }
    q = r;
  }
  return q;
}

/** Adâncimea fiecărui contur (în câte altele stă) și figura orientată după ea: par trigonometric, impar orar. */
function dupaAdancime(c: readonly Contur[]): Contur[] {
  return c.map((x, i) => {
    const p = x.varfuri[0]!.p;
    let n = 0;
    for (let j = 0; j < c.length; j++) if (j !== i && inRegiune(p, [c[j]!])) n++;
    const t = inSensTrigonometric(x);
    return n % 2 === 0 ? t : inverseaza(t);
  });
}

/** Ordinea canonică: fiecare contur pornit din vârful lui cel mai mic (x, apoi y), contururile sortate după el. */
function canonic(c: readonly Contur[]): Contur[] {
  const mic = (p: Punct, q: Punct): boolean => p.x < q.x || (p.x === q.x && p.y < q.y);
  const rotite = c.map((x) => {
    let m = 0;
    x.varfuri.forEach((v, i) => { if (mic(v.p, x.varfuri[m]!.p)) m = i; });
    return { inchis: true, varfuri: [...x.varfuri.slice(m), ...x.varfuri.slice(0, m)] };
  });
  return rotite.sort((x, y) => (mic(x.varfuri[0]!.p, y.varfuri[0]!.p) ? -1 : mic(y.varfuri[0]!.p, x.varfuri[0]!.p) ? 1 : 0));
}

/** Figura par-impar a contururilor date cu regula nonzero (fiecare cu înfășurarea lui), ori motivul refuzului. */
function figura(cai: readonly (readonly Varf[])[]): { readonly ok: true; readonly contururi: Contur[]; readonly arie: number } | { readonly ok: false; readonly detaliu: string } {
  if (cai.length === 0) return { ok: true, contururi: [], arie: 0 };
  const r = normalizeaza(cai, { regula: 'nonzero' });
  if (!r.ok) return { ok: false, detaliu: r.motiv };
  const contururi = canonic(dupaAdancime(r.cai.filter((v) => v.length >= 3).map((varfuri) => ({ inchis: true, varfuri }))));
  return { ok: true, contururi, arie: contururi.reduce((s, x) => s + arieCuSemn(x), 0) };
}

/** Secțiunea plasei la z: contururile par-impar (exteriorul trigonometric, golurile orare) și aria regiunii (mm²). */
export function sectiune(T: Float32Array | Float64Array, z: number): Sectiune {
  return sectiunePregatita(pregateste(T), z);
}

function sectiunePregatita(P: Pregatita, z: number): Sectiune {
  const b = bucle(P, z);
  if (b === null) return { ok: false, motiv: 'deschisa' };
  const curate = b.map(curata).filter((p) => p.length >= 3).map((p) => p.map((q): Varf => ({ p: q, s: LINIE })));
  const f = figura(curate);
  return f.ok ? { ok: true, contururi: f.contururi, arie: f.arie } : { ok: false, motiv: 'normalizare', detaliu: f.detaliu };
}

export type Treapta3D = { readonly z0: number; readonly z1: number; readonly contururi: readonly Contur[]; readonly arie: number };
export type Consola = { readonly z: number; readonly arie: number };
export type Trepte =
  | { readonly ok: true; readonly trepte: readonly Treapta3D[]; readonly consola: Consola | null; readonly straturi: number }
  | { readonly ok: false; readonly motiv: 'deschisa' | 'normalizare' | 'offset'; readonly z: number; readonly detaliu?: string };

/**
 * Lărgirea unei regiuni cu `d` (mm), pentru consolă: contururile ei lărgite (exteriorul trigonometric, golurile orare), ori
 * motivul refuzului. O dă `consola.ts` (offsetul lui Cavalier); modulul de aici n-o aduce.
 */
export type Largire = (contururi: readonly Contur[], d: number) =>
  { readonly ok: true; readonly contururi: readonly Contur[] } | { readonly ok: false; readonly detaliu: string };

/** Consola de căutat: toleranța (mm) și lărgirea. Lipsă: treptele, fără consolă (`consola: null`). */
export type CautaConsola = { readonly toleranta: number; readonly largeste: Largire };

/** Vârfurile contururilor (cu arcele lor), pentru o reuniune nonzero. */
const varfuri = (c: readonly Contur[]): (readonly Varf[])[] => c.map((x) => x.varfuri);

/**
 * Umbra plasei văzută de sus (felia 3.Ct): reuniunea (nonzero) secțiunilor de pe mijlocul fiecărui strat de grosimea `strat`
 * și de lângă fața de jos și cea de sus (la o milionime din înălțime de ele), ca o piesă care se lărgește în sus să-și dea
 * toată fața de sus. Un perete care iese și intră între două mijloace de strat (o burtă) se vede cât îl prinde stratul.
 */
export function umbra(T: Float32Array | Float64Array, o: { readonly strat: number }): Sectiune {
  let zmin = Infinity, zmax = -Infinity;
  for (let k = 2; k < T.length; k += 3) { const z = T[k]!; if (z < zmin) zmin = z; if (z > zmax) zmax = z; }
  if (!(zmax > zmin)) return { ok: true, contururi: [], arie: 0 };
  const P = pregateste(T), n = Math.max(1, Math.ceil((zmax - zmin) / o.strat - 1e-9)), eps = (zmax - zmin) * 1e-6;
  const zuri = [zmin + eps];
  for (let k = 0; k < n; k++) zuri.push((zmin + k * o.strat + Math.min(zmin + (k + 1) * o.strat, zmax)) / 2);
  zuri.push(zmax - eps);
  // Pe rând, de jos în sus: o secțiune egală cu cea de dedesubt se sare, celelalte se unesc cu ce s-a strâns (toate deodată,
  // sutele de straturi ale unei piese înalte trec de plafonul unirii).
  let strans: Sectiune & { ok: true } = { ok: true, contururi: [], arie: 0 };
  let jos: readonly Contur[] | null = null;
  for (const z of zuri) {
    const s = sectiunePregatita(P, z);
    if (!s.ok) return s;
    if (s.contururi.length === 0 || (jos !== null && identice(jos, s.contururi))) { jos = s.contururi; continue; }
    jos = s.contururi;
    const f = figura([...varfuri(strans.contururi), ...varfuri(s.contururi)]);
    if (!f.ok) return { ok: false, motiv: 'normalizare', detaliu: f.detaliu };
    strans = { ok: true, contururi: f.contururi, arie: f.arie };
  }
  return strans;
}

/** Aceleași contururi, la bit (ordinea e canonică): calea rapidă a două straturi ale aceleiași prisme. */
function identice(a: readonly Contur[], b: readonly Contur[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    const u = a[i]!.varfuri, w = b[i]!.varfuri;
    if (u.length !== w.length) return false;
    for (let j = 0; j < u.length; j++) if (u[j]!.p.x !== w[j]!.p.x || u[j]!.p.y !== w[j]!.p.y) return false;
  }
  return true;
}

/**
 * Treptele plasei: straturile de grosimea `strat` (de la cel mai de jos punct; ultimul, cât a rămas), tăiate pe mijlocul lor,
 * cele egale la rând unite într-o treaptă; straturile goale (un gol între corpuri) nu fac treaptă. Cu `consola`, prima
 * consolă: primul strat care iese din cel de dedesubt lărgit cu `toleranta` (mm) cu mai mult de `EPS_ARIE`, ori care stă
 * peste un strat gol.
 */
export function trepte(T: Float32Array | Float64Array, o: { readonly strat: number; readonly consola?: CautaConsola }): Trepte {
  let zmin = Infinity, zmax = -Infinity;
  for (let k = 2; k < T.length; k += 3) { const z = T[k]!; if (z < zmin) zmin = z; if (z > zmax) zmax = z; }
  if (!(zmax > zmin)) return { ok: true, trepte: [], consola: null, straturi: 0 };
  const P = pregateste(T);
  const n = Math.max(1, Math.ceil((zmax - zmin) / o.strat - 1e-9));
  const lista: { z0: number; z1: number; contururi: readonly Contur[]; arie: number }[] = [];
  let consola: Consola | null = null;
  let jos: { contururi: readonly Contur[]; arie: number } | null = null;
  for (let k = 0; k < n; k++) {
    const z0 = zmin + k * o.strat, z1 = Math.min(zmin + (k + 1) * o.strat, zmax), z = (z0 + z1) / 2;
    const s = sectiunePregatita(P, z);
    if (!s.ok) return { ok: false, motiv: s.motiv, z, ...(s.detaliu === undefined ? {} : { detaliu: s.detaliu }) };
    if (s.contururi.length === 0) { jos = { contururi: [], arie: 0 }; continue; }
    let aceeasi = false;
    if (jos !== null && jos.contururi.length === 0) { if (o.consola) consola ??= { z, arie: s.arie }; }
    else if (jos !== null) {
      if (identice(jos.contururi, s.contururi)) aceeasi = true;
      else {
        const u = figura([...varfuri(jos.contururi), ...varfuri(s.contururi)]);
        if (!u.ok) return { ok: false, motiv: 'normalizare', z, detaliu: u.detaliu };
        aceeasi = u.arie - jos.arie <= EPS_ARIE && u.arie - s.arie <= EPS_ARIE;
        if (!aceeasi && u.arie - jos.arie > EPS_ARIE && consola === null && o.consola) {
          const larg = o.consola.largeste(jos.contururi, o.consola.toleranta);
          if (!larg.ok) return { ok: false, motiv: 'offset', z, detaliu: larg.detaliu };
          const conturLarg = larg.contururi;
          const arieLarga = conturLarg.reduce((a, c) => a + arieCuSemn(c), 0);
          const ul = figura([...varfuri(conturLarg), ...varfuri(s.contururi)]);
          if (!ul.ok) return { ok: false, motiv: 'normalizare', z, detaliu: ul.detaliu };
          if (ul.arie - arieLarga > EPS_ARIE) consola = { z, arie: ul.arie - arieLarga };
        }
      }
    }
    const ultima = lista[lista.length - 1];
    if (aceeasi && ultima) ultima.z1 = z1;
    else lista.push({ z0, z1, contururi: s.contururi, arie: s.arie });
    jos = s;
  }
  return { ok: true, trepte: lista, consola, straturi: n };
}
