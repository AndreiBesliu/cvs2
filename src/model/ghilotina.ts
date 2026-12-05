import { idNou } from './copii.ts';
import type { Document, Instanta, Nod, Operatie, Piesa } from './document.ts';
import { conturElement, esteContur } from './forme.ts';
import type { Comanda } from './jurnal.ts';
import { elementeInstanta, matriceInstanta } from './lume.ts';
import { cutieInstanta } from './pieseLegate.ts';

/**
 * „Taie cu ghilotina” (ADR 0308 §2, felia 17.B↑b): pe o foaie, dreptunghiurile alese (conturul exterior un dreptunghi paralel cu
 * axele foii, tăiat pe dinafară prin toată foaia) se despart cu tăieturi drepte: liniile drumului frezei, la jumătate de freză de
 * marginile lor, fiecare de la o linie la alta a bucății pe care o desparte. Două margini la distanța cât freza au o singură linie,
 * pe mijlocul golului (tăietura comună). Liniile intră pe foaie ca o piesă nouă, cu un profil pe linie, prin toată foaia, marcat
 * despărțire (ADR 0037 §8), iar dreptunghiurile își pierd profilul exterior (operațiile dinăuntru rămân). Întâi liniile cele mai
 * adânci în despărțire (cele scurte), la urmă conturul din afară. Funcții pure; comenzile au inversa exactă.
 */

export type CutieGh = { readonly x0: number; readonly y0: number; readonly x1: number; readonly y1: number };
/** O linie a drumului frezei, de la (x0, y0) la (x1, y1); `treapta`: 0 conturul din afară, apoi cât de adânc în despărțire. */
export type LinieGhilotina = { readonly x0: number; readonly y0: number; readonly x1: number; readonly y1: number; readonly treapta: number };
export type MotivLinii = 'ghilotina' | 'distanta';

/** Toleranța (mm): două linii mai apropiate de atât sunt una; o margine mai aproape de atât de o linie e tăiată de ea. */
export const TOL_GHILOTINA = 0.01;

type Axa = 'x' | 'y';
const alta = (a: Axa): Axa => (a === 'x' ? 'y' : 'x');
const lo = (c: CutieGh, a: Axa): number => (a === 'x' ? c.x0 : c.y0);
const hi = (c: CutieGh, a: Axa): number => (a === 'x' ? c.x1 : c.y1);

/** Grupurile despărțite pe axa `a` de goluri (în ordine), sau unul singur. */
function grupe(cutii: readonly CutieGh[], a: Axa): CutieGh[][] {
  const s = [...cutii].sort((p, q) => lo(p, a) - lo(q, a));
  const out: CutieGh[][] = [];
  let g: CutieGh[] = [], capat = -Infinity;
  for (const c of s) {
    if (g.length > 0 && lo(c, a) >= capat - 1e-9) {
      out.push(g);
      g = [];
    }
    g.push(c);
    capat = g.length === 1 ? hi(c, a) : Math.max(capat, hi(c, a));
  }
  if (g.length > 0) out.push(g);
  return out;
}

/**
 * Liniile ghilotinei pentru cutiile `cutii` (mm, pe foaie) și freza de diametru `D`, în ordinea tăierii, sau refuzul: `ghilotina`
 * (o bucată nu se mai poate despărți cu o linie dreaptă), `distanta` (un gol mai mic decât freza). Prima despărțire e cu liniile
 * paralele cu latura lungă a zonei; treptele alternează.
 */
export function liniiGhilotina(cutii: readonly CutieGh[], D: number): { readonly ok: true; readonly linii: LinieGhilotina[] } | { readonly ok: false; readonly motiv: MotivLinii } {
  const R = D / 2;
  const bloc = cutii.reduce((b, c) => ({ x0: Math.min(b.x0, c.x0), y0: Math.min(b.y0, c.y0), x1: Math.max(b.x1, c.x1), y1: Math.max(b.y1, c.y1) }),
    { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity });
  const zona: CutieGh = { x0: bloc.x0 - R, y0: bloc.y0 - R, x1: bloc.x1 + R, y1: bloc.y1 + R };
  const linii: LinieGhilotina[] = [];
  /** O linie la `v` pe axa `a` (perpendiculară pe ea), pe toată bucata `reg`. */
  const linie = (a: Axa, v: number, reg: CutieGh, treapta: number): void => {
    linii.push(a === 'x' ? { x0: v, y0: reg.y0, x1: v, y1: reg.y1, treapta } : { x0: reg.x0, y0: v, x1: reg.x1, y1: v, treapta });
  };

  const taie = (reg: CutieGh, bucati: readonly CutieGh[], a0: Axa, treapta: number): MotivLinii | null => {
    if (bucati.length === 1) {
      // Singură în bucată: marginile ei care nu stau pe o linie a bucății se taie acum.
      const b = bucati[0]!;
      for (const a of ['x', 'y'] as const) {
        if (lo(b, a) - R > lo(reg, a) + TOL_GHILOTINA) linie(a, lo(b, a) - R, reg, treapta);
        if (hi(b, a) + R < hi(reg, a) - TOL_GHILOTINA) linie(a, hi(b, a) + R, reg, treapta);
      }
      return null;
    }
    let a = a0;
    let g = grupe(bucati, a);
    if (g.length < 2) {
      a = alta(a);
      g = grupe(bucati, a);
      if (g.length < 2) return 'ghilotina';
    }
    // Pozițiile liniilor dintre grupuri: la jumătate de freză de fiecare margine, una singură când golul e cât freza.
    const taieturi: { readonly dupa: number; readonly inainte: number }[] = [];
    for (let k = 0; k + 1 < g.length; k++) {
      const h = Math.max(...g[k]!.map((c) => hi(c, a))), l = Math.min(...g[k + 1]!.map((c) => lo(c, a)));
      if (l - h < D - TOL_GHILOTINA) return 'distanta';
      const p = h + R, q = l - R;
      if (q - p <= TOL_GHILOTINA) {
        const m = (p + q) / 2;
        linie(a, m, reg, treapta);
        taieturi.push({ dupa: m, inainte: m });
      } else {
        linie(a, p, reg, treapta);
        linie(a, q, reg, treapta);
        taieturi.push({ dupa: p, inainte: q });
      }
    }
    for (let k = 0; k < g.length; k++) {
      const v0 = k === 0 ? lo(reg, a) : taieturi[k - 1]!.inainte;
      const v1 = k === g.length - 1 ? hi(reg, a) : taieturi[k]!.dupa;
      const sub: CutieGh = a === 'x' ? { x0: v0, y0: reg.y0, x1: v1, y1: reg.y1 } : { x0: reg.x0, y0: v0, x1: reg.x1, y1: v1 };
      const m = taie(sub, g[k]!, alta(a), treapta + 1);
      if (m) return m;
    }
    return null;
  };

  if (cutii.length === 0) return { ok: false, motiv: 'ghilotina' };
  const m = taie(zona, cutii, zona.x1 - zona.x0 >= zona.y1 - zona.y0 ? 'y' : 'x', 1);
  if (m) return { ok: false, motiv: m };
  // Conturul din afară, la urmă: jos, dreapta, sus, stânga.
  linii.push({ x0: zona.x0, y0: zona.y0, x1: zona.x1, y1: zona.y0, treapta: 0 }, { x0: zona.x1, y0: zona.y0, x1: zona.x1, y1: zona.y1, treapta: 0 },
    { x0: zona.x1, y0: zona.y1, x1: zona.x0, y1: zona.y1, treapta: 0 }, { x0: zona.x0, y0: zona.y1, x1: zona.x0, y1: zona.y0, treapta: 0 });
  // Cele mai adânci întâi (sortarea e stabilă: în fiecare treaptă, ordinea în care au ieșit).
  return { ok: true, linii: linii.map((l, i) => ({ l, i })).sort((p, q) => q.l.treapta - p.l.treapta || p.i - q.i).map((x) => x.l) };
}

export type MotivGhilotina = MotivLinii | 'nimic' | 'forma' | 'freze' | 'adancime' | 'urechi' | 'legata';

/** Un dreptunghi ales: instanța, piesa, cutia lui pe foaie și profilul lui exterior. */
type Dreptunghi = { readonly instanta: Instanta; readonly piesa: Piesa; readonly cutie: CutieGh; readonly profil: Operatie };

/**
 * Dreptunghiul instanței: un singur profil exterior, pe un singur nod, al cărui contur e un dreptunghi paralel cu axele foii, cu
 * colțurile chiar în colțurile cutiei instanței (ce mai e în piesă stă înăuntru); altfel null.
 */
function dreptunghi(p: Piesa, i: Instanta): Dreptunghi | null {
  const ext = p.operatii.filter((o) => o.tip === 'profil' && o.latura === 'exterior');
  const profil = ext[0];
  if (ext.length !== 1 || !profil || profil.noduri.length !== 1) return null;
  const cutie = cutieInstanta(p, i);
  const el = elementeInstanta(p.radacina, i, matriceInstanta(i)).find((e) => e.nod === profil.noduri[0]);
  if (!cutie || !el || !esteContur(el)) return null;
  const c = conturElement(el);
  const v = c.varfuri.map((x) => x.p).filter((q, k, t) => k === 0 || Math.hypot(q.x - t[k - 1]!.x, q.y - t[k - 1]!.y) > 1e-9);
  if (v.length > 1 && Math.hypot(v[0]!.x - v[v.length - 1]!.x, v[0]!.y - v[v.length - 1]!.y) <= 1e-9) v.pop();
  const eps = 1e-6;
  const colt = (q: { x: number; y: number }): boolean => (Math.abs(q.x - cutie.minX) < eps || Math.abs(q.x - cutie.maxX) < eps)
    && (Math.abs(q.y - cutie.minY) < eps || Math.abs(q.y - cutie.maxY) < eps);
  if (!c.inchis || v.length !== 4 || c.varfuri.some((x) => x.s.tip !== 'L') || !v.every(colt)) return null;
  if (new Set(v.map((q) => `${Math.round(q.x * 1e5)} ${Math.round(q.y * 1e5)}`)).size !== 4) return null;
  return { instanta: i, piesa: p, cutie: { x0: cutie.minX, y0: cutie.minY, x1: cutie.maxX, y1: cutie.maxY }, profil };
}

export type PlanGhilotina =
  | { readonly ok: true; readonly linii: readonly LinieGhilotina[]; readonly dreptunghiuri: readonly string[]; readonly profil: Operatie }
  | { readonly ok: false; readonly motiv: MotivGhilotina };

/**
 * Planul pe foaia `idFoaie`, pentru instanțele `ids` (sau toate de pe foaie, fără `ids`): toate dreptunghiuri cu profilul exterior
 * prin toată foaia, fără urechi, cu aceeași freză și același pas; o piesă pusă și în afara lor se refuză (pierderea profilului ar
 * atinge și copiile ei).
 */
export function planGhilotina(doc: Document, ids: readonly string[], idFoaie: string): PlanGhilotina {
  const foaie = doc.foi.find((f) => f.id === idFoaie);
  if (!foaie) return { ok: false, motiv: 'nimic' };
  const alese = new Set(ids);
  const instante = foaie.instante.filter((i) => alese.has(i.id));
  if (instante.length === 0) return { ok: false, motiv: 'nimic' };
  const piese = new Map(doc.piese.map((p) => [p.id, p]));
  const d: Dreptunghi[] = [];
  for (const i of instante) {
    const p = piese.get(i.piesa);
    const x = p ? dreptunghi(p, i) : null;
    if (!x) return { ok: false, motiv: 'forma' };
    d.push(x);
  }
  for (const f of doc.foi) for (const i of f.instante) if (!alese.has(i.id) && d.some((x) => x.piesa.id === i.piesa)) return { ok: false, motiv: 'legata' };
  const p0 = d[0]!.profil;
  const aceeasi = (o: Operatie): boolean => o.scula.numar === p0.scula.numar && o.scula.diametru === p0.scula.diametru
    && JSON.stringify(o.scula.forma ?? null) === JSON.stringify(p0.scula.forma ?? null) && o.pas === p0.pas;
  // Freza plată (fără formă): o linie a ei taie marginea dreaptă, prin toată foaia.
  if (!d.every((x) => aceeasi(x.profil)) || p0.scula.forma !== undefined) return { ok: false, motiv: 'freze' };
  if (d.some((x) => x.profil.adancime < foaie.stoc.grosime - 1e-9)) return { ok: false, motiv: 'adancime' };
  if (d.some((x) => x.profil.urechi !== null)) return { ok: false, motiv: 'urechi' };
  const l = liniiGhilotina(d.map((x) => x.cutie), p0.scula.diametru);
  if (!l.ok) return l;
  return { ok: true, linii: l.linii, dreptunghiuri: d.map((x) => x.instanta.id), profil: p0 };
}

/**
 * Comenzile planului, într-un pas: profilul exterior scos din fiecare piesă (o dată pe piesă), apoi piesa nouă a liniilor, cu
 * instanța ei în originea foii și operația ei: profil pe linie, prin toată foaia (adâncimea cea mai mare a profilelor scoase),
 * marcat despărțire, cu freza, pasul și sensul lor. Întoarce și id-ul piesei noi.
 */
export function comenziGhilotina(doc: Document, idFoaie: string, plan: Extract<PlanGhilotina, { ok: true }>): { readonly comenzi: Comanda[]; readonly id: string } {
  const foaie = doc.foi.find((f) => f.id === idFoaie)!;
  const instante = new Map(foaie.instante.map((i) => [i.id, i]));
  const vazute = new Set<string>();
  const comenzi: Comanda[] = [];
  let adancime = 0;
  for (const idI of plan.dreptunghiuri) {
    const p = doc.piese.find((x) => x.id === instante.get(idI)?.piesa);
    if (!p || vazute.has(p.id)) continue;
    vazute.add(p.id);
    const ext = p.operatii.find((o) => o.tip === 'profil' && o.latura === 'exterior');
    if (ext) adancime = Math.max(adancime, ext.adancime);
    comenzi.push({ tip: 'inlocuieste-piesa', vechi: p, nou: { ...p, operatii: p.operatii.filter((o) => o !== ext) } });
  }
  const id = idNou(doc);
  const copii: Nod[] = plan.linii.map((l, k) => ({
    tip: 'element', id: `l${k + 1}`, matrice: { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 },
    forma: { tip: 'cale', inchis: false, varfuri: [{ p: { x: l.x0, y: l.y0 }, s: { tip: 'L' } }, { p: { x: l.x1, y: l.y1 }, s: { tip: 'L' } }] },
  }));
  const o = plan.profil;
  const operatie: Operatie = {
    id: 'ghilotina', tip: 'profil', noduri: copii.map((c) => c.id), scula: structuredClone(o.scula), latura: 'pe-linie', sens: o.sens,
    adancime, pas: o.pas, urechi: null, rampa: null, intrari: null, colturi: null, despartire: true,
  };
  const radacina: Nod = { tip: 'grup', id: 'g', matrice: { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }, copii };
  comenzi.push({
    tip: 'adauga', foaie: idFoaie, instanta: { id, piesa: id, x: 0, y: 0, rotire: 0 }, pozitie: foaie.instante.length,
    piesa: { piesa: { id, radacina, operatii: [operatie] }, pozitie: doc.piese.length },
  });
  return { comenzi, id };
}
