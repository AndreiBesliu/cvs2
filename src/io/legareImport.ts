import { arieCuSemn, type Punct, type Segment, type Varf } from '../geom/contur.ts';
import { REZOLUTIE } from '../geom/toleranta.ts';
import type { CaleImport } from './piesa.ts';

/**
 * Legarea capetelor la importul SVG și PDF (ADR 0182 §7, felia 10.3↑r), la cerere (bifa din fereastra importului, oprită
 * implicit: fișierul spune ce e). Regulile legării căilor (ADR 0182 §2), doar prin lipire, ca importul DXF (ADR 0101 §7):
 * - căile deschise ale aceluiași strat (`peStraturi`, la PDF: numele căii e stratul; la SVG numele e `id`-ul fiecărui
 *   element, deci nu desparte nimic: toate împreună) cu capetele la cel mult `tol`
 *   (0,01 mm) devin o cale; doar câte două capete într-un punct (trei sau mai multe, un T, rămân nelegate, numărate);
 * - nodul lipirii e capătul căii mai devreme în fișier; mânerul unei cubice vine cu capătul ei;
 * - calea legată are sensul primei căi din fișier și îi ia locul (și numele); un lanț ale cărui capete se întâlnesc e închis;
 * - golurile mai mari rămân (aici nu se trag linii).
 * Pur, pe firul principal, odată cu previzualizarea; căile închise și cele neatinse rămân aceleași obiecte.
 */

export type LegareImport = {
  readonly cai: readonly CaleImport[];
  /** Câte căi au intrat în căile legate, câte căi legate au ieșit, câte închise, câte puncte cu trei capete sau mai multe. */
  readonly legate: number; readonly rezultate: number; readonly inchise: number; readonly t: number;
};

const dist = (p: Punct, q: Punct): number => Math.hypot(p.x - q.x, p.y - q.y);
const mutat = (p: Punct, d: Punct): Punct => ({ x: p.x + d.x, y: p.y + d.y });

function intors(s: Segment): Segment {
  if (s.tip === 'A') return { tip: 'A', bulge: -s.bulge };
  if (s.tip === 'C') return { tip: 'C', c1: s.c2, c2: s.c1 };
  return s;
}

/** Vârfurile unei căi deschise, parcurse invers (ultimul segment, al capătului, o linie). */
function inversate(v: readonly Varf[]): Varf[] {
  const n = v.length;
  return v.map((_, j) => ({ p: (v[n - 1 - j] as Varf).p, s: j === n - 1 ? { tip: 'L' } : intors((v[n - 2 - j] as Varf).s) }));
}

export function leagaCapeteleImport(cai: readonly CaleImport[], peStraturi = false, tol = REZOLUTIE): LegareImport {
  // Căile deschise, cu ordinea lor în fișier; capătul j: calea j >> 1, începutul (j par) sau sfârșitul (j impar).
  const des = cai.flatMap((c, k) => (c.inchis === false && c.varfuri.length >= 2 ? [k] : []));
  const n = des.length;
  const capat = (j: number): Punct => {
    const v = (cai[des[j >> 1] as number] as CaleImport).varfuri;
    return (j & 1 ? v[v.length - 1] as Varf : v[0] as Varf).p;
  };
  const strat = (j: number): string => (peStraturi ? (cai[des[j >> 1] as number] as CaleImport).nume ?? '' : '');
  const tata = Array.from({ length: 2 * n }, (_, i) => i);
  const radacina = (i: number): number => {
    let r = i;
    while (tata[r] !== r) r = tata[r] as number;
    while (tata[i] !== r) { const u = tata[i] as number; tata[i] = r; i = u; }
    return r;
  };
  const celule = new Map<string, number[]>();
  for (let j = 0; j < 2 * n; j++) {
    const p = capat(j);
    const cx = Math.floor(p.x / tol), cy = Math.floor(p.y / tol);
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        for (const l of celule.get(`${cx + dx},${cy + dy}`) ?? []) if (strat(l) === strat(j) && dist(p, capat(l)) <= tol) tata[radacina(j)] = radacina(l);
      }
    }
    const k = `${cx},${cy}`;
    const aici = celule.get(k);
    if (aici) aici.push(j);
    else celule.set(k, [j]);
  }
  const membri = new Map<number, number[]>();
  for (let j = 0; j < 2 * n; j++) {
    const r = radacina(j);
    const m = membri.get(r);
    if (m) m.push(j);
    else membri.set(r, [j]);
  }
  let t = 0;
  const partener = new Int32Array(2 * n).fill(-1);
  for (const m of membri.values()) {
    if (m.length > 2) { t++; continue; }
    if (m.length !== 2) continue;
    const [a, b] = m as [number, number];
    partener[a] = b;
    partener[b] = a;
  }

  // Lanțurile: fiecare pornește de la cea mai devreme cale nevăzută (deci prima din fișier), înapoi până la un capăt liber,
  // apoi înainte; un lanț închis (găsit la întoarcere) pornește chiar cu ea.
  const vazute = new Uint8Array(n);
  const inLoc = new Map<number, CaleImport>();
  const scoase = new Set<number>();
  let legate = 0, rezultate = 0, inchise = 0;
  for (let i = 0; i < n; i++) {
    if (vazute[i]) continue;
    let j = 2 * i;
    let inchis = false;
    for (let pasi = 0; pasi < n; pasi++) {
      const p = partener[j] as number;
      if (p < 0) break;
      if (p >> 1 === i) { j = 2 * i; inchis = true; break; }
      j = p ^ 1;
    }
    const start = j;
    const lant: Array<{ readonly i: number; readonly inv: boolean }> = [];
    for (;;) {
      const b = j >> 1;
      lant.push({ i: b, inv: (j & 1) === 1 });
      vazute[b] = 1;
      const p = partener[j ^ 1] as number;
      if (p < 0) break;
      if (p === start) break;
      if (vazute[p >> 1]) break;
      j = p;
    }
    if (lant.length < 2 && !inchis) continue;
    // Sensul primei căi din fișier: mersul înainte ajunge în ea prin începutul ei (înapoi s-a plecat din el), deci n-o
    // întoarce; un lanț închis pornește chiar din ea (otrăvurile R06 și R09: întoarcerea și rotirea erau de prisos).
    const L = lant;
    const bucati = L.map(({ i: b, inv }) => {
      const c = cai[des[b] as number] as CaleImport;
      return { v: inv ? inversate(c.varfuri) : [...c.varfuri], k: des[b] as number };
    });
    // Lipirile: nodul e capătul căii mai devreme în fișier; mânerele cubicelor vin cu capetele.
    const r: Varf[] = [...(bucati[0] as { v: Varf[] }).v];
    let kUltim = (bucati[0] as { k: number }).k;
    const lipeste = (st: number, kS: number, dr: Varf[], iDr: number, kD: number): void => {
      const u = r[st] as Varf, q = dr[iDr] as Varf;
      const X = kS < kD ? u.p : q.p;
      const dU = { x: X.x - u.p.x, y: X.y - u.p.y }, dQ = { x: X.x - q.p.x, y: X.y - q.p.y };
      const inainte = r[st - 1] as Varf;
      if (inainte.s.tip === 'C') r[st - 1] = { p: inainte.p, s: { tip: 'C', c1: inainte.s.c1, c2: mutat(inainte.s.c2, dU) } };
      r[st] = { p: X, s: q.s.tip === 'C' ? { tip: 'C', c1: mutat(q.s.c1, dQ), c2: q.s.c2 } : q.s };
    };
    for (let b = 1; b < bucati.length; b++) {
      const q = bucati[b] as { v: Varf[]; k: number };
      lipeste(r.length - 1, kUltim, q.v, 0, q.k);
      r.push(...q.v.slice(1));
      kUltim = q.k;
    }
    let varfuri = r;
    if (inchis) {
      // Ultimul vârf pleacă: segmentul care venea în el vine în primul, cu nodul lipirii.
      const u = r[r.length - 1] as Varf, v0 = r[0] as Varf, k0 = (bucati[0] as { k: number }).k;
      const X = kUltim < k0 ? u.p : v0.p;
      const dU = { x: X.x - u.p.x, y: X.y - u.p.y }, d0 = { x: X.x - v0.p.x, y: X.y - v0.p.y };
      varfuri = r.slice(0, -1);
      const ina = varfuri[varfuri.length - 1] as Varf;
      if (ina.s.tip === 'C') varfuri[varfuri.length - 1] = { p: ina.p, s: { tip: 'C', c1: ina.s.c1, c2: mutat(ina.s.c2, dU) } };
      varfuri[0] = { p: X, s: v0.s.tip === 'C' ? { tip: 'C', c1: mutat(v0.s.c1, d0), c2: v0.s.c2 } : v0.s };
      // Dus-întors (fără arie): căile rămân cum erau. După arie, nu după numărul vârfurilor: două semicercuri fac un cerc
      // (recenzia 10.3↑q–r).
      if (!(Math.abs(arieCuSemn({ inchis: true, varfuri })) > tol * tol)) continue;
    }
    // Numele și restul câmpurilor: ale căii celei mai devreme din fișier (pe locul ei stă calea legată), nu ale primei din lanț.
    const kPrima = Math.min(...bucati.map((x) => x.k));
    inLoc.set(kPrima, { ...(cai[kPrima] as CaleImport), varfuri, inchis });
    for (const x of bucati) scoase.add(x.k);
    legate += bucati.length;
    rezultate++;
    if (inchis) inchise++;
  }
  if (rezultate === 0) return { cai, legate: 0, rezultate: 0, inchise: 0, t };
  const rez = cai.flatMap((c, k) => (inLoc.has(k) ? [inLoc.get(k) as CaleImport] : scoase.has(k) ? [] : [c]));
  return { cai: rez, legate, rezultate, inchise, t };
}
