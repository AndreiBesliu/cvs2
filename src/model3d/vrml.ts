/**
 * Cititorul VRML 2.0 (VRML97; ADR 0350 §5, felia 20.1↑i-2): fișierul e un arbore de noduri, citit pe octeți. Se citesc doar
 * drumurile spre fețe: `Transform` (translația, rotirea, scara cu orientarea ei, centrul), grupurile (`Group`, `Anchor`,
 * `Billboard`, `Collision`; `LOD`, primul nivel; `Switch`, alegerea lui), `Shape` cu `IndexedFaceSet` (`coord` cu `point`,
 * `coordIndex`, poligoanele despărțite de −1, împărțite în evantai), `DEF` / `USE`. Celelalte geometrii (cutii, sfere,
 * linii, puncte, `ElevationGrid`, `Extrusion`) și `Inline` se sar, numărate; restul (materialele, luminile, vederile, `ROUTE`)
 * se ignoră. Un VRML 1.0 și un fișier cu `PROTO` se refuză. Un text neînchis ajunge la capătul fișierului, deci nodul lui
 * rămâne neînchis: refuzat. Unitatea se alege în fereastră: VRML spune metri, dar programele de CAD scriu des
 * milimetri.
 *
 * Plafoanele (ADR 0158, felia 3.By și recenziile ei). Un nod refolosit cu `USE` se plimbă de fiecare dată, deci câteva mii de
 * octeți pot cere miliarde de vizite fără nicio față, pe care plafonul triunghiurilor nu le vede. Se numără fiecare nod
 * vizitat, fiecare intrare din `coordIndex` citită și fiecare nod dintr-o listă (sau de sub un câmp) parcurs; un `Transform`
 * vizitat din nou, care își reface matricele, cântărește cât 64 de noduri, din care fiecare triunghi cu arie dat scade 32
 * (lucrul adevărat al unei piese refolosite se vede în triunghiuri; feliile 3.By-4 și 3.By-5: unul degenerat, pe care
 * `strange` îl scoate, nu scade nimic). Factorii matricei unui `Transform` refolosit se țin pe nod. Peste 8 × triunghiurile
 * maxime, `prea-repetat`.
 * La parsare, fiecare nod, câmp și element de listă țin memorie, deci au plafonul lor (`prea-mare`) și un buget comun, cu
 * numele din `DEF` în el (`prea-complex`). Intrările matricelor sub
 * 1e-300 sunt 0 (denormalele costă de zeci de ori mai mult). Punctele se transformă abia când
 * ajung într-un triunghi, deci o listă mare de puncte refolosită nu costă.
 */
import { CUVANT_MAXIM, numarZecimal, OCTETI_MAXIMI, strange, TRIUNGHIURI_MAXIME } from './retea.ts';
import type { ModelCitit, PlafoaneModel } from './stl.ts';

type Valoare = number[] | Nod | Nod[];
type Nod = { readonly t: string; f: Map<string, Valoare> };
type M = number[];

const ADANCIME = 200;
/**
 * Lucrul plafonat (ADR 0158): pe triunghi, un fișier cinstit cere intrările lui din `coordIndex` (~4) și, pentru piesele mici,
 * nodurile piesei lor; cel mai scump măsurat (560 000 de dale de 2 triunghiuri, ~7 pași pe triunghi) intră în 8.
 */
const LUCRU_PE_TRIUNGHI = 8;
/** Cât cântărește un `Transform` vizitat din nou (6 produse de matrice, 3 rotiri): prima vizită e plătită de parsare. */
const LUCRU_TRANSFORM = 64;
/** Cât scade fiecare triunghi cu arie din suprataxa vizitelor repetate: 2 triunghiuri pe `Transform` o anulează. */
const CREDIT_TRIUNGHI = 32;
/**
 * Bugetul memoriei parsării, comun (felia 3.By-7): un nod cântărește 4, un câmp ținut 4, un element de listă (număr, nod,
 * referință `USE`) sau un număr al unui câmp ținut 1. Plafoanele separate se adunau (4,9 GB). 560 000 de dale cinstite cer ~34
 * de milioane, o rețea de 5 milioane de triunghiuri ~28.
 */
export const BUGET_MAXIM = 300_000_000;
/** Unitatea e de ~8 octeți: ce ține arborele, măsurat (ADR 0158 §6). */
const UNITATE_NOD = 16, UNITATE_CAMP = 32, UNITATE_ELEMENT = 3, UNITATE_NUME = 8, LITERE_PE_UNITATE = 4;
/** Nodurile parsate (~260 de octeți fiecare); 560 000 de piese mici au ~2 milioane. */
const NODURI_MAXIME = 4_000_000;
/** Câte noduri `Transform` refolosite își țin factorii matricei (~0,6 kB fiecare, deci cel mult ~2,5 MB). */
const FACTORI_MAXIMI = 4096;
/** Câmpurile ținute, distincte pe nod. */
const CAMPURI_MAXIME = 12_000_000;
const GRUPURI = new Set(['Group', 'Anchor', 'Billboard', 'Collision', 'Transform']);
const SARITE = new Set(['Box', 'Sphere', 'Cylinder', 'Cone', 'ElevationGrid', 'Extrusion', 'IndexedLineSet', 'PointSet', 'Text', 'Inline']);

/** Câmpurile pe care plimbarea le citește; restul se parsează (pentru `DEF`), dar nu se țin. */
const CITITE = new Set(['translation', 'center', 'scale', 'scaleOrientation', 'rotation', 'children', 'level', 'choice', 'whichChoice', 'geometry', 'coord', 'coordIndex', 'point']);
/** Felurile de noduri folosite: un singur șir pentru fiecare; celelalte sunt ''. */
const TIPURI = new Map([...GRUPURI, ...SARITE, 'LOD', 'Switch', 'Shape', 'IndexedFaceSet', 'Coordinate'].map((t) => [t, t]));
const FARA_CAMPURI: Map<string, Valoare> = new Map();

class Stricat extends Error {}

/** Sub 1e-300, o intrare de matrice e 0: un produs de denormale costă de zeci de ori mai mult, iar ieșirea e Float32. */
const curat = (v: number): number => (v !== 0 && Math.abs(v) < 1e-300 ? 0 : v);

/** Matricea `a·b`, ambele afine (3 × 4, pe rânduri). */
function ori(a: M, b: M): M {
  const r: M = [];
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 4; j++) r.push(curat(a[4 * i]! * b[j]! + a[4 * i + 1]! * b[4 + j]! + a[4 * i + 2]! * b[8 + j]! + (j === 3 ? a[4 * i + 3]! : 0)));
  }
  return r;
}

const mutare = (x: number, y: number, z: number): M => [1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z];

/** Rotirea cu unghiul `u` în jurul axei (x, y, z), normalizată; o axă nulă nu rotește. */
function rotire(v: number[] | undefined): M {
  const [x = 0, y = 0, z = 1, u = 0] = v ?? [];
  const l = Math.hypot(x, y, z);
  if (l === 0 || u === 0) return mutare(0, 0, 0);
  const a = x / l, b = y / l, c = z / l, s = Math.sin(u), co = Math.cos(u), t = 1 - co;
  return [t * a * a + co, t * a * b - s * c, t * a * c + s * b, 0, t * a * b + s * c, t * b * b + co, t * b * c - s * a, 0,
    t * a * c - s * b, t * b * c + s * a, t * c * c + co, 0];
}

/** Triunghiul de la `o` rămâne după `strange` (numere finite, arie nenulă). */
function areArie(T: Float32Array, o: number): boolean {
  for (let q = 0; q < 9; q++) if (!Number.isFinite(T[o + q]!)) return false;
  const ux = T[o + 3]! - T[o]!, uy = T[o + 4]! - T[o + 1]!, uz = T[o + 5]! - T[o + 2]!;
  const wx = T[o + 6]! - T[o]!, wy = T[o + 7]! - T[o + 1]!, wz = T[o + 8]! - T[o + 2]!;
  return !(uy * wz - uz * wy === 0 && uz * wx - ux * wz === 0 && ux * wy - uy * wx === 0);
}

/** Rețeaua canonică a unui fișier VRML 2.0, sau motivul refuzului. */
export function citesteVrml(octeti: Uint8Array, plafoane: PlafoaneModel = {}): ModelCitit {
  const maxim = plafoane.triunghiuriMaxime ?? TRIUNGHIURI_MAXIME;
  const lucruMaxim = plafoane.lucruMaxim ?? LUCRU_PE_TRIUNGHI * maxim;
  const noduriMaxime = plafoane.noduriMaxime ?? NODURI_MAXIME, campuriMaxime = plafoane.campuriMaxime ?? CAMPURI_MAXIME;
  const bugetMaxim = plafoane.bugetMaxim ?? BUGET_MAXIM;
  let noduri = 0, campuri = 0, buget = 0, preaMare = false, preaComplex = false;
  if (octeti.length > (plafoane.octetiMaximi ?? OCTETI_MAXIMI)) return { ok: false, motiv: 'prea-mare' };
  const o = octeti;
  let i = o[0] === 0xef && o[1] === 0xbb && o[2] === 0xbf ? 3 : 0;
  if (!/^#VRML V2\.0[ \t]/.test(new TextDecoder().decode(o.subarray(i, i + 12)))) return { ok: false, motiv: 'format' };

  // Cuvintele: `{ } [ ]`, un text între ghilimele (doar sărit), un cuvânt; virgula e spațiu, `#` începe un comentariu.
  let de = 0, la = 0;
  const urmator = (): number => {
    for (;;) {
      while (i < o.length && (o[i]! <= 0x20 || o[i] === 0x2c)) i++;
      if (o[i] !== 0x23) break;
      while (i < o.length && o[i] !== 0x0a && o[i] !== 0x0d) i++;
    }
    de = i;
    if (i >= o.length) return (la = i, 0);
    const b = o[i]!;
    if (b === 0x7b || b === 0x7d || b === 0x5b || b === 0x5d) return (la = ++i, b);
    if (b === 0x22) {
      for (i++; i < o.length && o[i] !== 0x22; i++) if (o[i] === 0x5c) i++;
      return (la = ++i, 0x22);
    }
    while (i < o.length && o[i]! > 0x20 && o[i] !== 0x2c && o[i] !== 0x23 && o[i] !== 0x7b && o[i] !== 0x7d && o[i] !== 0x5b && o[i] !== 0x5d && o[i] !== 0x22) i++;
    return (la = i, 1);
  };
  // Cuvântul dintr-o bucată, cu plafonul lui: făcut caracter cu caracter, un cuvânt de sute de MB cerea zeci de GB.
  const cuvant = (): string => {
    if (la - de > CUVANT_MAXIM) throw new Stricat();
    // Caracter cu caracter: `apply` pune argumentele pe stivă, iar a unui worker din browser are ~500 kB.
    let r = '';
    for (let k = de; k < la; k++) r += String.fromCharCode(o[k]!);
    return r;
  };
  const cheltuie = (k: number): void => { if ((buget += k) > bugetMaxim) { preaComplex = true; throw new Stricat(); } };
  const priveste = (): number => { const p = i, r = urmator(); i = p; return r; };
  const numit = new Map<string, Nod>();

  /** Un nod, după cuvântul lui (deja citit); `null` pentru `NULL`. */
  const nod = (adanc: number): Nod | null => {
    if (adanc > ADANCIME) throw new Stricat();
    let t = cuvant();
    if (t === 'NULL') return null;
    if (t === 'USE') {
      if (urmator() !== 1) throw new Stricat();
      const n = numit.get(cuvant());
      if (!n) throw new Stricat();
      return n;
    }
    let nume: string | null = null;
    if (t === 'DEF') {
      if (urmator() !== 1) throw new Stricat();
      nume = cuvant();
      cheltuie(UNITATE_NUME + Math.ceil(nume.length / LITERE_PE_UNITATE));
      if (urmator() !== 1) throw new Stricat();
      t = cuvant();
    }
    if (urmator() !== 0x7b) throw new Stricat();
    if (++noduri > noduriMaxime) { preaMare = true; throw new Stricat(); }
    cheltuie(UNITATE_NOD);
    const n: Nod = { t: TIPURI.get(t) ?? '', f: FARA_CAMPURI };
    for (;;) {
      const k = urmator();
      if (k === 0x7d) break;
      if (k !== 1) throw new Stricat();
      const camp = cuvant();
      if (camp === 'ROUTE') { for (let q = 0; q < 3; q++) urmator(); continue; }
      // Interfața unui `Script`: felul și numele, apoi valoarea doar la `field` / `exposedField`.
      if (camp === 'eventIn' || camp === 'eventOut') { urmator(); urmator(); continue; }
      if (camp === 'field' || camp === 'exposedField') { urmator(); urmator(); valoare(adanc, false); continue; }
      const tine = CITITE.has(camp), v = valoare(adanc, tine);
      if (!tine) continue;
      if (!n.f.has(camp)) {
        if (++campuri > campuriMaxime) { preaMare = true; throw new Stricat(); }
        cheltuie(UNITATE_CAMP);
      }
      if (n.f === FARA_CAMPURI) n.f = new Map();
      n.f.set(camp, v);
    }
    if (nume !== null) numit.set(nume, n);
    return n;
  };

  /** Valoarea unui câmp: o listă (de noduri sau de numere), un nod, sau numerele de după el. Fără `tine`, doar parsată. */
  const valoare = (adanc: number, tine: boolean): Valoare => {
    const k = urmator();
    if (k === 0x5b) {
      const nr: number[] = [], noduri: Nod[] = [];
      for (;;) {
        const q = urmator();
        if (q === 0x5d) break;
        if (q === 0x22) continue;
        if (q !== 1) throw new Stricat();
        const x = numarZecimal(cuvant());
        if (!Number.isNaN(x)) { if (tine) { cheltuie(UNITATE_ELEMENT); nr.push(x); } }
        else { const n = nod(adanc + 1); if (n && tine) { cheltuie(UNITATE_ELEMENT); noduri.push(n); } }
      }
      return noduri.length > 0 ? noduri : nr;
    }
    if (k === 0x22) return [];
    if (k !== 1) throw new Stricat();
    const w = cuvant();
    if (w === 'TRUE' || w === 'FALSE') return [w === 'TRUE' ? 1 : 0];
    const x = numarZecimal(w);
    if (Number.isNaN(x)) return nod(adanc + 1) ?? [];
    if (tine) cheltuie(UNITATE_ELEMENT);
    const nr = [x];
    while (priveste() === 1) {
      const p = i; urmator();
      const y = numarZecimal(cuvant());
      if (Number.isNaN(y)) { i = p; break; }
      if (tine) { cheltuie(UNITATE_ELEMENT); nr.push(y); }
    }
    return nr;
  };

  let T = new Float32Array(9 * 1024), n = 0, cuArie = 0, sarite = 0, lucru = 0, suprataxa = 0, preaRepetat = false;
  const muncit = (k: number, peste = 0): void => {
    lucru += k; suprataxa += peste;
    if (lucru + Math.max(0, suprataxa - CREDIT_TRIUNGHI * cuArie) > lucruMaxim) { preaRepetat = true; throw new Stricat(); }
  };
  const numere = (n: Nod, c: string): number[] | undefined => { const v = n.f.get(c); return Array.isArray(v) && (v.length === 0 || typeof v[0] === 'number') ? v as number[] : undefined; };
  const copii = (n: Nod, c: string): Nod[] => { const v = n.f.get(c); if (v !== undefined) muncit(Array.isArray(v) ? v.length : 1); return v === undefined ? [] : Array.isArray(v) ? v.filter((x): x is Nod => typeof x !== 'number') : [v]; };

  const fete = (g: Nod, m: M): void => {
    const coord = copii(g, 'coord')[0];
    const p = coord ? numere(coord, 'point') ?? [] : [];
    const ix = numere(g, 'coordIndex') ?? [];
    if (p.length % 3 !== 0) throw new Stricat();
    const nv = p.length / 3;
    muncit(ix.length);
    let a = 0;
    for (let k = 0; k <= ix.length; k++) {
      if (k < ix.length && ix[k] !== -1) {
        const v = ix[k]!;
        if (!Number.isInteger(v) || v < 0 || v >= nv) throw new Stricat();
        continue;
      }
      for (let q = a + 1; q + 1 < k; q++) {
        if (n >= maxim) { preaMare = true; throw new Stricat(); }
        if (9 * (n + 1) > T.length) { const mare = new Float32Array(Math.min(2 * T.length, 9 * (maxim + 1))); mare.set(T); T = mare; }
        const b = 9 * n++;
        for (const [s, v] of [[0, ix[a]!], [3, ix[q]!], [6, ix[q + 1]!]] as const) {
          const x = p[3 * v]!, y = p[3 * v + 1]!, z = p[3 * v + 2]!;
          for (let r = 0; r < 3; r++) T[b + s + r] = m[4 * r]! * x + m[4 * r + 1]! * y + m[4 * r + 2]! * z + m[4 * r + 3]!;
        }
        if (areArie(T, b)) cuArie++;
      }
      a = k + 1;
    }
  };

  const vizitate = new Set<Nod>(), tinute = new Map<Nod, readonly M[]>();
  /** Factorii matricei unui `Transform`, în ordinea în care se înmulțesc (vezi `umbla`). */
  const factori = (x: Nod): readonly M[] => {
    const t = numere(x, 'translation') ?? [0, 0, 0], c = numere(x, 'center') ?? [0, 0, 0], s = numere(x, 'scale') ?? [1, 1, 1];
    const so = numere(x, 'scaleOrientation');
    return [mutare(t[0]! + c[0]!, t[1]! + c[1]!, t[2]! + c[2]!), rotire(numere(x, 'rotation')), rotire(so),
      [s[0]!, 0, 0, 0, 0, s[1]!, 0, 0, 0, 0, s[2]!, 0], rotire([...(so ?? [0, 0, 1, 0]).slice(0, 3), -(so?.[3] ?? 0)]),
      mutare(-c[0]!, -c[1]!, -c[2]!)].map((a) => a.map(curat));
  };
  const umbla = (lista: Nod[], m: M, adanc: number): void => {
    if (adanc > ADANCIME) throw new Stricat();
    for (const x of lista) {
      muncit(1);
      if (x.t === 'Transform') {
        let f = tinute.get(x);
        if (vizitate.has(x)) {
          muncit(0, LUCRU_TRANSFORM - 1);
          if (!f) { f = factori(x); if (tinute.size < FACTORI_MAXIMI) tinute.set(x, f); }
        } else { vizitate.add(x); f = factori(x); }
        let r = m;
        for (let k = 0; k < 5; k++) r = ori(r, f[k]!);
        umbla(copii(x, 'children'), ori(r, f[5]!), adanc + 1);
      } else if (GRUPURI.has(x.t)) umbla(copii(x, 'children'), m, adanc + 1);
      else if (x.t === 'LOD') umbla(copii(x, 'level').slice(0, 1), m, adanc + 1);
      else if (x.t === 'Switch') { const w = numere(x, 'whichChoice')?.[0] ?? -1; umbla(w >= 0 ? copii(x, 'choice').slice(w, w + 1) : [], m, adanc + 1); }
      else if (x.t === 'Shape') {
        const g = copii(x, 'geometry')[0];
        if (g?.t === 'IndexedFaceSet') fete(g, m);
        else if (g && SARITE.has(g.t)) sarite++;
      } else if (x.t === 'Inline') sarite++;
    }
  };

  try {
    urmator(); // antetul e un comentariu: primul cuvânt vine după el
    i = de;
    const radacini: Nod[] = [];
    for (;;) {
      const k = urmator();
      if (k === 0) break;
      if (k !== 1) throw new Stricat();
      const w = cuvant();
      if (w === 'ROUTE') { for (let q = 0; q < 3; q++) urmator(); continue; }
      if (w === 'PROTO' || w === 'EXTERNPROTO') throw new Stricat();
      const r = nod(0);
      if (r) radacini.push(r);
    }
    umbla(radacini, mutare(0, 0, 0), 0);
  } catch (e) {
    if (!(e instanceof Stricat)) throw e;
    return { ok: false, motiv: preaComplex ? 'prea-complex' : preaMare ? 'prea-mare' : preaRepetat ? 'prea-repetat' : 'format' };
  }
  const m = strange(T, n);
  if (m === 0) return { ok: false, motiv: 'fara-triunghiuri' };
  return { ok: true, T: T.slice(0, 9 * m), scoase: n - m, fel: 'vrml', ...(sarite > 0 ? { sarite } : {}) };
}
