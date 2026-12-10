/**
 * Cotele de poziție (ordinate) și „Cotează găurile” (ADR 0331 §4), partea pură: valoarea, desenul și cotele noi pentru
 * cercurile alese. O cotă de poziție are un singur punct, legat, și axa ei (X sau Y); valoarea e coordonata punctului față de
 * zero, care e originea foii (răspunsul 4a) sau un punct ales. Se desenează ca o linie de extensie, cu cifra la capăt, fără
 * linie de cotă; când cifrele vecine s-ar atinge, linia face un cot (`u`, mm pe axă) până la locul cifrei.
 *
 * Felul `pozitie` intră în schemă abia cu v44 (felia ei de schemă): până atunci, modulul nu e folosit de document.
 */
import { cerculArcului, numarSegmente, segment, type Punct } from '../geom/conturBaza.ts';
import { acelasiCapat } from './coteSelectie.ts';
import { latimeText, type Bucata, type DesenCota, type StilCota } from './desenCota.ts';
import type { AncoraCota, Cota, Document } from './document.ts';
import { chenarElement } from './forme.ts';
import { elementeFoaie, type ElementLume } from './lume.ts';
import { idCotaNou } from './serieCote.ts';

export type AxaPozitie = 'x' | 'y';

/**
 * O cotă de poziție, cum va sta în document (v44): punctul și, la cerere, zero-ul, ca al doilea punct (legat sau liber, ca
 * orice ancoră); axa; linia (`d` lungimea, `u` cotul). Fără al doilea punct, zero e originea foii.
 */
export type CotaPozitie = Cota & {
  readonly fel: 'pozitie';
  readonly axa: AxaPozitie;
  readonly puncte: [AncoraCota] | [AncoraCota, AncoraCota];
  readonly linie: { d: number; u?: number };
};

/** Axa unei cote de poziție, sau null pentru o cotă care nu e de poziție ori are o axă necunoscută. */
export function axaPozitie(c: Cota): AxaPozitie | null {
  return c.fel === 'pozitie' && (c['axa'] === 'x' || c['axa'] === 'y') ? c['axa'] : null;
}

const ORIGINE: Punct = { x: 0, y: 0 };

/** Coordonata punctului `p` pe axă, față de zero (implicit originea foii). */
export function valoarePozitie(axa: AxaPozitie, p: Punct, zero: Punct = ORIGINE): number {
  return axa === 'x' ? p.x - zero.x : p.y - zero.y;
}

/**
 * Desenul cotei de poziție a punctului `p`: linia pleacă la `gol` de punct, perpendicular pe axă (în sus pentru X, la dreapta
 * pentru Y, cu `d` negativ în partea cealaltă), și se termină la |d|; cu `u` ≠ 0, face un cot pe axă înaintea capătului. Cifra
 * stă după capăt, citită de-a lungul liniei la X (90°) și orizontal la Y, centrată pe linie. Null pentru o linie mai scurtă
 * decât golul.
 */
export function desenPozitie(axa: AxaPozitie, p: Punct, d: number, u: number, s: StilCota, text: string): DesenCota | null {
  const semn = d < 0 ? -1 : 1, l = Math.abs(d);
  if (!(l > s.gol)) return null;
  const n: Punct = axa === 'x' ? { x: 0, y: semn } : { x: semn, y: 0 };
  const a: Punct = axa === 'x' ? { x: 1, y: 0 } : { x: 0, y: 1 };
  const la = (t: number, v = 0): Punct => ({ x: p.x + n.x * t + a.x * v, y: p.y + n.y * t + a.y * v });
  const capat = la(l, u);
  let bucati: Bucata[];
  if (Math.abs(u) < 1e-9) bucati = [[la(s.gol), capat]];
  else {
    // Cotul: drept până la (l − 2j), oblic pe j, drept ultimul j; j cel mult o treime din linia de după gol.
    const j = Math.min(s.capat, (l - s.gol) / 3);
    bucati = [[la(s.gol), la(l - 2 * j)], [la(l - 2 * j), la(l - j, u)], [la(l - j, u), capat]];
  }
  const h = s.inaltime, w = latimeText(text, h);
  const unghi = axa === 'x' ? 90 : 0;
  // Mijlocul cifrei, după capăt; baza ei, cu h/2 în jos față de sensul „sus” al textului (−sin θ, cos θ).
  const centru = { x: capat.x + n.x * (s.gol + w / 2), y: capat.y + n.y * (s.gol + w / 2) };
  const sus = axa === 'x' ? { x: -1, y: 0 } : { x: 0, y: 1 };
  const baza = { x: centru.x - (sus.x * h) / 2, y: centru.y - (sus.y * h) / 2 };
  const ultima = bucati[bucati.length - 1]!;
  return { picioare: bucati[0]!, linie: ultima, bucati: [], arc: null, arce: [], extensii: bucati, capete: [], text: { p: baza, unghi, inaltime: h } };
}

/** Centrul elementului, dacă e un cerc: contur închis, numai arce, toate cu același centru (la 1e-6 mm). */
export function centruCerc(e: ElementLume): Punct | null {
  const c = chenarElement(e);
  const m = numarSegmente(c);
  if (!c.inchis || m === 0) return null;
  let centru: Punct | null = null;
  for (let k = 0; k < m; k++) {
    const { a, b, s } = segment(c, k);
    if (s.tip !== 'A') return null;
    const o = cerculArcului(a, b, s.bulge).centru;
    if (centru && Math.hypot(o.x - centru.x, o.y - centru.y) > 1e-6) return null;
    centru ??= o;
  }
  return centru;
}

/**
 * Locurile cifrelor pe o linie: fiecare cât mai aproape de punctul ei, la cel puțin `pas` una de alta, în ordinea punctelor.
 * Întâi la dreapta (fiecare după cea dinainte), apoi tot șirul tras înapoi spre punctele lui, cât nu se ating (media
 * depășirilor, ca grupul să stea centrat pe găurile lui). Întoarce locurile, în ordinea intrării.
 */
export function locuriCifre(puncte: readonly number[], pas: number): number[] {
  const ordine = puncte.map((v, i) => ({ v, i })).sort((x, y) => x.v - y.v || x.i - y.i);
  const loc: number[] = [];
  for (const [k, { v }] of ordine.entries()) loc.push(k === 0 ? v : Math.max(v, loc[k - 1]! + pas));
  // Grupuri: cifre lipite (la exact `pas`); fiecare grup se mută cu media depășirilor lui, fără să treacă de vecinul din stânga.
  const grupuri: Array<{ s: number; e: number }> = [];
  for (let k = 0; k < loc.length; k++) {
    if (k > 0 && loc[k]! - loc[k - 1]! <= pas + 1e-9) grupuri[grupuri.length - 1]!.e = k;
    else grupuri.push({ s: k, e: k });
  }
  for (let g = 0; g < grupuri.length; g++) {
    const { s, e } = grupuri[g]!;
    let dep = 0;
    for (let k = s; k <= e; k++) dep += loc[k]! - ordine[k]!.v;
    let mut = -dep / (e - s + 1);
    if (g > 0) mut = Math.max(mut, loc[grupuri[g - 1]!.e]! + pas - loc[s]!);
    if (mut < 0) for (let k = s; k <= e; k++) loc[k]! += mut;
  }
  const rez = new Array<number>(puncte.length);
  ordine.forEach(({ i }, k) => { rez[i] = loc[k]!; });
  return rez;
}

/**
 * „Cotează găurile”: pentru cercurile alese de pe foaie (instanțele `alese`), X și Y ale fiecărui centru, ca cote de poziție
 * noi. Cotele X au liniile în sus, până la `distanta` deasupra celui mai de sus cerc; cotele Y, la stânga, până la `distanta`
 * de cel mai din stânga. Cifrele stau la cel puțin 1,4 înălțimi una de alta (cot pe axă când nu încap drept). Două cercuri cu
 * același centru dau o singură pereche; o cotă care există deja (aceeași axă, același punct, același zero) nu se mai pune.
 */
export function coteGauri(
  doc: Document, indexFoaie: number, alese: readonly string[], distanta: number, s: StilCota, cote: readonly Cota[], legate: boolean,
): CotaPozitie[] {
  const set = new Set(alese);
  const gauri: Array<{ p: Punct; a: AncoraCota; r: number }> = [];
  for (const e of elementeFoaie(doc, indexFoaie)) {
    if (!set.has(e.instanta)) continue;
    const p = centruCerc(e);
    if (!p || gauri.some((g) => Math.hypot(g.p.x - p.x, g.p.y - p.y) <= 1e-6)) continue;
    const c = chenarElement(e);
    const s0 = segment(c, 0);
    const r = cerculArcului(s0.a, s0.b, s0.s.tip === 'A' ? s0.s.bulge : 0).raza;
    const a: AncoraCota = legate
      ? { x: p.x, y: p.y, legatura: { instanta: e.instanta, nod: e.nod, loc: { fel: 'centru', k: 0 }, n: numarSegmente(c) } }
      : { x: p.x, y: p.y };
    gauri.push({ p, a, r });
  }
  if (gauri.length === 0) return [];
  const pas = 1.4 * s.inaltime;
  const sus = Math.max(...gauri.map((g) => g.p.y + g.r)) + distanta;
  const stanga = Math.min(...gauri.map((g) => g.p.x - g.r)) - distanta;
  const lx = locuriCifre(gauri.map((g) => g.p.x), pas);
  const ly = locuriCifre(gauri.map((g) => g.p.y), pas);
  const noi: CotaPozitie[] = [];
  const exista = (axa: AxaPozitie, a: AncoraCota): boolean =>
    [...cote, ...noi].some((c) => axaPozitie(c) === axa && c.puncte?.length === 1 && acelasiCapat(c.puncte[0]!, a));
  const u = (v: number): number | undefined => (Math.abs(v) < 1e-9 ? undefined : v);
  gauri.forEach((g, i) => {
    if (!exista('x', g.a)) {
      const ux = u(lx[i]! - g.p.x);
      noi.push({ id: idCotaNou([...cote, ...noi]), fel: 'pozitie', axa: 'x', puncte: [g.a], linie: ux === undefined ? { d: sus - g.p.y } : { d: sus - g.p.y, u: ux } });
    }
  });
  gauri.forEach((g, i) => {
    if (!exista('y', g.a)) {
      const uy = u(ly[i]! - g.p.y);
      noi.push({ id: idCotaNou([...cote, ...noi]), fel: 'pozitie', axa: 'y', puncte: [g.a], linie: uy === undefined ? { d: stanga - g.p.x } : { d: stanga - g.p.x, u: uy } });
    }
  });
  return noi;
}
