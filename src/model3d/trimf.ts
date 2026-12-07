/**
 * Cititorul părții de model a unui 3MF (ADR 0350 §5, ADR 0351 §1; felia 20.1↑e): textul XML al lui `3D/3dmodel.model`, deja
 * scos din arhivă de apelant. Fără DTD și fără entități (un 3MF nu le folosește: un `<!DOCTYPE` sau un `<!ENTITY` se
 * refuză, ca garda entităților să nu mai fie nevoie). Elementele se caută cu un parcurgător propriu (workerul n-are
 * `DOMParser`), după numele local (fără prefixul spațiului de nume).
 *
 * Triunghiurile ies în ordinea articolelor din `<build>`; un obiect cu `<components>` își dă componentele în ordine, în
 * adâncime. Transformările (12 numere, vectorul rând: x' = x·m00 + y·m10 + z·m20 + m30) se aplică vârfului pe rând, din
 * interior spre afară (a componentei, apoi a obiectului care o cuprinde, …, apoi a articolului), în dublă precizie, în
 * ordinea scrisă aici; apoi unitatea fișierului (în mm), apoi rotunjirea la Float32 a rețelei canonice. Obiectele de suport
 * (`support`, `solidsupport`) se sar, numărate. Rețeaua iese în mm, cu unitatea fișierului spusă.
 */
import { OCTETI_MAXIMI, strange, TRIUNGHIURI_MAXIME } from './retea.ts';
import type { ModelCitit, PlafoaneModel } from './stl.ts';

/** Unitățile 3MF, în mm. */
export const UNITATI_3MF: Readonly<Record<string, number>> = { micron: 0.001, millimeter: 1, centimeter: 10, inch: 25.4, foot: 304.8, meter: 1000 };

/** Cât de adânc pot sta componentele una în alta (un ciclu se refuză oricum). */
const ADANCIME_MAXIMA = 32;

type Obiect = { readonly tip: string; varfuri: number[]; triunghiuri: number[]; componente: Array<{ readonly id: string; readonly m: Float64Array | null }> };

const ATRIBUT = /([\w.:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;

function atribute(text: string): Map<string, string> {
  const a = new Map<string, string>();
  ATRIBUT.lastIndex = 0;
  for (let m = ATRIBUT.exec(text); m; m = ATRIBUT.exec(text)) {
    const nume = m[1]!, k = nume.indexOf(':');
    a.set(k >= 0 ? nume.slice(k + 1) : nume, m[2] ?? m[3] ?? '');
  }
  return a;
}

/** O matrice 3MF (12 numere finite), null fără atribut; `undefined`: scrisă greșit. */
function matrice(s: string | undefined): Float64Array | null | undefined {
  if (s === undefined) return null;
  const v = s.trim().split(/\s+/).map(Number);
  return v.length === 12 && v.every((x) => Number.isFinite(x)) ? Float64Array.from(v) : undefined;
}

/** Rețeaua canonică a părții de model a unui 3MF (octeții XML), sau motivul refuzului. */
export function citeste3mf(octeti: Uint8Array, plafoane: PlafoaneModel = {}): ModelCitit {
  const maxim = plafoane.triunghiuriMaxime ?? TRIUNGHIURI_MAXIME;
  if (octeti.length > (plafoane.octetiMaximi ?? OCTETI_MAXIMI)) return { ok: false, motiv: 'prea-mare' };
  const text = new TextDecoder('utf-8').decode(octeti);
  if (text.includes('<!DOCTYPE') || text.includes('<!ENTITY')) return { ok: false, motiv: 'format' };
  const obiecte = new Map<string, Obiect>(), articole: Array<{ readonly id: string; readonly m: Float64Array | null }> = [];
  let unitate: string | null = null, curent: Obiect | null = null, inBuild = false, inVarfuri = false, inTriunghiuri = false;
  const TAG = /<\s*(\/?)\s*([A-Za-z_][\w.:-]*)([^>]*)>/g;
  for (let m = TAG.exec(text); m; m = TAG.exec(text)) {
    const inchide = m[1] === '/', brut = m[2]!, k = brut.indexOf(':'), nume = k >= 0 ? brut.slice(k + 1) : brut;
    if (inchide) {
      if (nume === 'object') curent = null;
      else if (nume === 'build') inBuild = false;
      else if (nume === 'vertices') inVarfuri = false;
      else if (nume === 'triangles') inTriunghiuri = false;
      continue;
    }
    const goala = m[3]!.trimEnd().endsWith('/');
    if (nume === 'model' && unitate === null) {
      unitate = atribute(m[3]!).get('unit') ?? 'millimeter';
    } else if (nume === 'object') {
      const a = atribute(m[3]!), id = a.get('id');
      if (id === undefined || obiecte.has(id)) return { ok: false, motiv: 'format' };
      curent = { tip: a.get('type') ?? 'model', varfuri: [], triunghiuri: [], componente: [] };
      obiecte.set(id, curent);
      if (goala) curent = null;
    } else if (nume === 'vertices') {
      inVarfuri = !goala;
    } else if (nume === 'triangles') {
      inTriunghiuri = !goala;
    } else if (nume === 'vertex' && curent && inVarfuri) {
      const a = atribute(m[3]!), x = a.get('x'), y = a.get('y'), z = a.get('z');
      if (x === undefined || y === undefined || z === undefined) return { ok: false, motiv: 'format' };
      curent.varfuri.push(Number(x), Number(y), Number(z));
    } else if (nume === 'triangle' && curent && inTriunghiuri) {
      const a = atribute(m[3]!);
      for (const c of ['v1', 'v2', 'v3']) {
        const v = Number(a.get(c));
        if (!Number.isInteger(v) || v < 0) return { ok: false, motiv: 'format' };
        curent.triunghiuri.push(v);
      }
    } else if (nume === 'component' && curent) {
      const a = atribute(m[3]!), id = a.get('objectid'), mm = matrice(a.get('transform'));
      if (id === undefined || mm === undefined) return { ok: false, motiv: 'format' };
      curent.componente.push({ id, m: mm });
    } else if (nume === 'build') {
      inBuild = !goala;
    } else if (nume === 'item' && inBuild) {
      const a = atribute(m[3]!), id = a.get('objectid'), mm = matrice(a.get('transform'));
      if (id === undefined || mm === undefined) return { ok: false, motiv: 'format' };
      articole.push({ id, m: mm });
    }
  }
  if (unitate === null || !Object.hasOwn(UNITATI_3MF, unitate)) return { ok: false, motiv: 'format' };
  const u = UNITATI_3MF[unitate]!;
  // Indicii fiecărui obiect, în vârfurile lui.
  for (const ob of obiecte.values()) {
    const cate = ob.varfuri.length / 3;
    for (const v of ob.triunghiuri) if (v >= cate) return { ok: false, motiv: 'format' };
  }
  let T = new Float32Array(9 * 1024), n = 0, sarite = 0;
  const lant: Float64Array[] = [], stiva = new Set<string>();
  const pune = (x: number, y: number, z: number, b: number): void => {
    for (let q = lant.length - 1; q >= 0; q--) {
      const a = lant[q]!;
      const nx = x * a[0]! + y * a[3]! + z * a[6]! + a[9]!, ny = x * a[1]! + y * a[4]! + z * a[7]! + a[10]!, nz = x * a[2]! + y * a[5]! + z * a[8]! + a[11]!;
      x = nx; y = ny; z = nz;
    }
    T[b] = x * u; T[b + 1] = y * u; T[b + 2] = z * u;
  };
  /** Triunghiurile obiectului `id`, cu lanțul de transformări de deasupra; false: un ciclu, un obiect lipsă, prea multe. */
  const din = (id: string): MotivPus => {
    const ob = obiecte.get(id);
    if (!ob || stiva.has(id) || stiva.size >= ADANCIME_MAXIMA) return 'format';
    if (ob.tip === 'support' || ob.tip === 'solidsupport') { sarite++; return null; }
    stiva.add(id);
    const V = ob.varfuri, I = ob.triunghiuri;
    for (let t = 0; t < I.length; t += 3) {
      if (n >= maxim) return 'prea-mare';
      if (9 * (n + 1) > T.length) { const mare = new Float32Array(Math.min(2 * T.length, 9 * (maxim + 1))); mare.set(T); T = mare; }
      const b = 9 * n++;
      for (let q = 0; q < 3; q++) { const v = 3 * I[t + q]!; pune(V[v]!, V[v + 1]!, V[v + 2]!, b + 3 * q); }
    }
    for (const c of ob.componente) {
      // Componenta e în interiorul lanțului: transformarea ei se aplică întâi (lanțul se citește de la coadă).
      if (c.m) lant.push(c.m);
      const r = din(c.id);
      if (c.m) lant.pop();
      if (r !== null) return r;
    }
    stiva.delete(id);
    return null;
  };
  for (const a of articole) {
    if (a.m) lant.push(a.m);
    const r = din(a.id);
    if (a.m) lant.pop();
    if (r !== null) return r === 'prea-mare' ? { ok: false, motiv: 'prea-mare' } : { ok: false, motiv: 'format' };
  }
  const m = strange(T, n);
  if (m === 0) return { ok: false, motiv: 'fara-triunghiuri' };
  return { ok: true, T: T.slice(0, 9 * m), scoase: n - m, fel: '3mf', sarite, unitate };
}

type MotivPus = 'format' | 'prea-mare' | null;
