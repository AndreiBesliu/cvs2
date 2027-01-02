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
 *
 * Din felia 20.1↑e-2: comentariile nu sunt etichete; un număr stricat al unui vârf refuză fișierul; o componentă (sau un
 * articol) cu `p:path` (extensia de producție, ca la Bambu Studio și OrcaSlicer) ia obiectul din partea de model arătată, nu
 * din cea principală; numărul instanțelor are un plafon (`INSTANTE_MAXIME`).
 */
import { CUVANT_MAXIM, numarZecimal, OCTETI_MAXIMI, strange, TRIUNGHIURI_MAXIME } from './retea.ts';
import type { ModelCitit, PlafoaneModel } from './stl.ts';

/** Unitățile 3MF, în mm. */
export const UNITATI_3MF: Readonly<Record<string, number>> = { micron: 0.001, millimeter: 1, centimeter: 10, inch: 25.4, foot: 304.8, meter: 1000 };

/** Cât de adânc pot sta componentele una în alta (un ciclu se refuză oricum). */
const ADANCIME_MAXIMA = 32;

/**
 * Câte obiecte se pun în total, cu fiecare instanță a unei componente (felia 20.1↑e-2): 32 de niveluri, câte două
 * componente spre nivelul de dedesubt, ar cere 2³² de vizite chiar cu o plasă goală la capăt. Peste, „prea-mare”.
 */
export const INSTANTE_MAXIME = 1_000_000;

type Trimitere = { readonly cale: string; readonly id: string; readonly m: Float64Array | null };
type Obiect = { readonly tip: string; varfuri: number[]; triunghiuri: number[]; componente: Trimitere[] };
type Parte = { readonly unitate: string; readonly obiecte: Map<string, Obiect>; readonly articole: Trimitere[] };

// Privirea înapoi: numele se încearcă doar de la început (altfel un nume lung fără `=` costă pătratic).
const ATRIBUT = /(?<![\w.:-])([\w.:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;

/**
 * Id-urile obiectelor sunt numere întregi (specificația 3MF), deci scurte; numele atributelor și căile peste `CUVANT_MAXIM` nu
 * ajung în niciun `Map` (ADR 0158: peste 16 383 de caractere, V8 le dă același hash).
 */
const ID_MAXIM = 256;

export function atribute(text: string): Map<string, string> {
  const a = new Map<string, string>();
  ATRIBUT.lastIndex = 0;
  for (let m = ATRIBUT.exec(text); m; m = ATRIBUT.exec(text)) {
    const nume = m[1]!, k = nume.indexOf(':');
    if (nume.length > CUVANT_MAXIM) continue;
    a.set(k >= 0 ? nume.slice(k + 1) : nume, m[2] ?? m[3] ?? '');
  }
  return a;
}

/** O matrice 3MF (12 numere finite), null fără atribut; `undefined`: scrisă greșit. */
function matrice(s: string | undefined): Float64Array | null | undefined {
  if (s === undefined) return null;
  if (s.length > CUVANT_MAXIM) return undefined;
  const v = s.trim().split(/\s+/).map(numarZecimal);
  return v.length === 12 && v.every((x) => Number.isFinite(x)) ? Float64Array.from(v) : undefined;
}

/** Un număr al unui vârf: zecimal, finit; un text gol sau stricat nu e 0. */
function numar(s: string | undefined): number {
  if ((s?.length ?? 0) > CUVANT_MAXIM) return Number.NaN;
  return numarZecimal(s?.trim() ?? '');
}

/** Calea unei părți a arhivei, cum o caută cititorul: fără „/” în față, cu litere mici. */
export function caleParte(cale: string): string {
  return cale.replace(/^\/+/, '').toLowerCase();
}

/** Începutul unei etichete: `<`, eventual `/`, numele. Fără două `\s*` alăturate, care ar costa pătratic pe spații. */
const INCEPUT = /<(?:\s*(\/))?\s*([A-Za-z_][\w.:-]*)/y;

/** Etichetele unui XML, în timp liniar: `<`, numele, apoi tot până la primul `>`. */
export function* etichete(text: string): Generator<{ inchide: boolean; nume: string; atribute: string }> {
  for (let p = text.indexOf('<'); p >= 0;) {
    INCEPUT.lastIndex = p;
    const m = INCEPUT.exec(text);
    if (!m) { p = text.indexOf('<', p + 1); continue; }
    const q = text.indexOf('>', p + m[0].length);
    if (q < 0) return;
    yield { inchide: m[1] === '/', nume: m[2]!, atribute: text.slice(p + m[0].length, q) };
    p = text.indexOf('<', q + 1);
  }
}

/** Obiectele și articolele unei părți de model (textul XML), sau refuzul. `cale`: a părții, pentru trimiterile fără `p:path`. */
function parteModel(octeti: Uint8Array, cale: string): Parte | 'format' {
  // Comentariile nu sunt etichete (și nici un DTD scris în ele).
  const text = new TextDecoder('utf-8').decode(octeti).replace(/<!--[\s\S]*?(?:-->|$)/g, ' ');
  if (text.includes('<!DOCTYPE') || text.includes('<!ENTITY')) return 'format';
  const obiecte = new Map<string, Obiect>(), articole: Trimitere[] = [];
  let unitate: string | null = null, curent: Obiect | null = null, inBuild = false, inVarfuri = false, inTriunghiuri = false;
  const trimitere = (a: Map<string, string>): Trimitere | 'format' => {
    const id = a.get('objectid'), m = matrice(a.get('transform')), p = a.get('path');
    if ((id?.length ?? 0) > ID_MAXIM || (p?.length ?? 0) > CUVANT_MAXIM) return 'format';
    return id === undefined || m === undefined ? 'format' : { cale: p === undefined ? cale : caleParte(p), id, m };
  };
  for (const e of etichete(text)) {
    const inchide = e.inchide, brut = e.nume, k = brut.indexOf(':'), nume = k >= 0 ? brut.slice(k + 1) : brut;
    if (inchide) {
      if (nume === 'object') curent = null;
      else if (nume === 'build') inBuild = false;
      else if (nume === 'vertices') inVarfuri = false;
      else if (nume === 'triangles') inTriunghiuri = false;
      continue;
    }
    const goala = e.atribute.trimEnd().endsWith('/');
    if (nume === 'model' && unitate === null) {
      unitate = atribute(e.atribute).get('unit') ?? 'millimeter';
    } else if (nume === 'object') {
      const a = atribute(e.atribute), id = a.get('id');
      if (id === undefined || id.length > ID_MAXIM || obiecte.has(id)) return 'format';
      curent = { tip: a.get('type') ?? 'model', varfuri: [], triunghiuri: [], componente: [] };
      obiecte.set(id, curent);
      if (goala) curent = null;
    } else if (nume === 'vertices') {
      inVarfuri = !goala;
    } else if (nume === 'triangles') {
      inTriunghiuri = !goala;
    } else if (nume === 'vertex' && curent && inVarfuri) {
      const a = atribute(e.atribute), x = numar(a.get('x')), y = numar(a.get('y')), z = numar(a.get('z'));
      if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) return 'format';
      curent.varfuri.push(x, y, z);
    } else if (nume === 'triangle' && curent && inTriunghiuri) {
      const a = atribute(e.atribute);
      for (const c of ['v1', 'v2', 'v3']) {
        const v = numar(a.get(c));
        if (!Number.isInteger(v) || v < 0) return 'format';
        curent.triunghiuri.push(v);
      }
    } else if (nume === 'component' && curent) {
      const t = trimitere(atribute(e.atribute));
      if (t === 'format') return 'format';
      curent.componente.push(t);
    } else if (nume === 'build') {
      inBuild = !goala;
    } else if (nume === 'item' && inBuild) {
      const t = trimitere(atribute(e.atribute));
      if (t === 'format') return 'format';
      articole.push(t);
    }
  }
  if (unitate === null) return 'format';
  // Indicii fiecărui obiect, în vârfurile lui.
  for (const ob of obiecte.values()) {
    const cate = ob.varfuri.length / 3;
    for (const v of ob.triunghiuri) if (v >= cate) return 'format';
  }
  return { unitate, obiecte, articole };
}

/**
 * Rețeaua canonică a părții de model a unui 3MF (octeții XML), sau motivul refuzului. `parti`: celelalte părți de model ale
 * arhivei, după cale (`caleParte`), pentru componentele cu `p:path` (extensia de producție: Bambu Studio, OrcaSlicer, felia
 * 20.1↑e-2); o parte se citește doar dacă e arătată, iar unitatea ei trebuie să fie a părții principale. `calePrincipala`:
 * calea părții principale în arhivă, ca un `p:path` spre ea s-o găsească (felia 20.1↑e-3).
 */
export function citeste3mf(octeti: Uint8Array, plafoane: PlafoaneModel = {}, parti: Readonly<Record<string, Uint8Array>> = {},
  calePrincipala?: string): ModelCitit {
  const maxim = plafoane.triunghiuriMaxime ?? TRIUNGHIURI_MAXIME;
  if (octeti.length > (plafoane.octetiMaximi ?? OCTETI_MAXIMI)) return { ok: false, motiv: 'prea-mare' };
  const PRINCIPALA = calePrincipala === undefined ? '\u0000' : caleParte(calePrincipala);
  const principala = parteModel(octeti, PRINCIPALA);
  if (principala === 'format' || !Object.hasOwn(UNITATI_3MF, principala.unitate)) return { ok: false, motiv: 'format' };
  const citite = new Map<string, Parte | 'format'>([[PRINCIPALA, principala]]);
  const parteLa = (cale: string): Parte | 'format' => {
    let p = citite.get(cale);
    if (p === undefined) {
      const o = Object.hasOwn(parti, cale) ? parti[cale] : undefined;
      p = o === undefined ? 'format' : parteModel(o, cale);
      if (p !== 'format' && p.unitate !== principala.unitate) p = 'format';
      citite.set(cale, p);
    }
    return p;
  };
  const u = UNITATI_3MF[principala.unitate]!;
  let T = new Float32Array(9 * 1024), n = 0, sarite = 0, instante = 0;
  const lant: Float64Array[] = [], stiva = new Set<string>();
  const pune = (x: number, y: number, z: number, b: number): void => {
    for (let q = lant.length - 1; q >= 0; q--) {
      const a = lant[q]!;
      const nx = x * a[0]! + y * a[3]! + z * a[6]! + a[9]!, ny = x * a[1]! + y * a[4]! + z * a[7]! + a[10]!, nz = x * a[2]! + y * a[5]! + z * a[8]! + a[11]!;
      x = nx; y = ny; z = nz;
    }
    T[b] = x * u; T[b + 1] = y * u; T[b + 2] = z * u;
  };
  /** Triunghiurile obiectului trimis, cu lanțul de transformări de deasupra; motivul: un ciclu, un obiect lipsă, prea multe. */
  const din = (t: Trimitere): MotivPus => {
    if (++instante > INSTANTE_MAXIME) return 'prea-mare';
    const p = parteLa(t.cale), cheie = `${t.cale}\u0000${t.id}`;
    const ob = p === 'format' ? undefined : p.obiecte.get(t.id);
    if (!ob || stiva.has(cheie) || stiva.size >= ADANCIME_MAXIMA) return 'format';
    if (ob.tip === 'support' || ob.tip === 'solidsupport') { sarite++; return null; }
    stiva.add(cheie);
    const V = ob.varfuri, I = ob.triunghiuri;
    for (let k = 0; k < I.length; k += 3) {
      if (n >= maxim) return 'prea-mare';
      if (9 * (n + 1) > T.length) { const mare = new Float32Array(Math.min(2 * T.length, 9 * (maxim + 1))); mare.set(T); T = mare; }
      const b = 9 * n++;
      for (let q = 0; q < 3; q++) { const v = 3 * I[k + q]!; pune(V[v]!, V[v + 1]!, V[v + 2]!, b + 3 * q); }
    }
    for (const c of ob.componente) {
      // Componenta e în interiorul lanțului: transformarea ei se aplică întâi (lanțul se citește de la coadă).
      if (c.m) lant.push(c.m);
      const r = din(c);
      if (c.m) lant.pop();
      if (r !== null) return r;
    }
    stiva.delete(cheie);
    return null;
  };
  for (const a of principala.articole) {
    if (a.m) lant.push(a.m);
    const r = din(a);
    if (a.m) lant.pop();
    if (r !== null) return r === 'prea-mare' ? { ok: false, motiv: 'prea-mare' } : { ok: false, motiv: 'format' };
  }
  const m = strange(T, n);
  if (m === 0) return { ok: false, motiv: 'fara-triunghiuri' };
  return { ok: true, T: T.slice(0, 9 * m), scoase: n - m, fel: '3mf', sarite, unitate: principala.unitate };
}

type MotivPus = 'format' | 'prea-mare' | null;
