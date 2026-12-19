/**
 * Offsetul formelor în desen (ADR 0064), partea pură: contururile paralele cu formele alese, spre exterior sau spre interior,
 * din același motor ca CAM-ul (`offsetInchis`: linii și arce exacte, colțurile exterioare rotunjite, ieșirea verificată).
 * Fiecare contur închis al selecției (în lume, cu matricea lui) se decalează separat, după interiorul lui; fiecare contur care
 * iese devine o formă nouă (o cale). Căile deschise (ADR 0186, felia 10.7↑b): o cale paralelă pe stânga sau pe dreapta
 * mersului (`offsetDeschis`), sau banda din jurul ei (conturul închis, cu capetele rotunde). Cubicele intră ca biarce, ca în
 * CAM. Modulul se încarcă abia la deschiderea panoului: motorul nu intră în pornire.
 */
import { conturFaraCubice } from '../geom/biarce.ts';
import { aplicaColturi, LIMITA_ASCUTITE, type Colturi } from '../geom/colturi.ts';
import { arc, inSensTrigonometric, inverseaza, type Contur, type Punct } from '../geom/contur.ts';
import { curataIntrare, curataIntrareDeschisa, offsetDeschis, offsetInchis, PAS_REINCERCARE, REZOLUTIE, seAutointersecteaza } from '../geom/offset.ts';
import { TOLERANTA_PROIECT } from '../geom/toleranta.ts';
import type { Document, VarfDoc } from '../model/document.ts';
import { conturElement, esteContur } from '../model/forme.ts';
import { elementeFoaie } from '../model/lume.ts';
import type { FormaNoua } from '../ui/actiuniDocument.ts';

/** Distanța cea mai mică (rezoluția modelului) și cea mai mare a offsetului din desen, în mm. */
export const DISTANTA_MINIMA_OFFSET = REZOLUTIE;
export const DISTANTA_MAXIMA_OFFSET = 1000;

/**
 * De ce offsetul nu se poate face: nimic ales, distanța, nicio formă cu contur (doar reliefuri sau modele), interiorul prea
 * mic, o cale deschisă nepotrivită (se atinge singură, are capetele în același punct, e sub rezoluție: recenzia lui 10.7↑b),
 * partea aleasă a unei căi deschise fără loc pentru distanță, banda unei căi deschise (calea se apropie de ea însăși sub
 * dublul distanței), motorul.
 */
export type MotivOffset = 'nimic' | 'distanta' | 'fara-contur' | 'nu-incape' | 'cale' | 'nu-incape-deschisa' | 'banda' | 'esuat';

/** Ce iese dintr-o cale deschisă (ADR 0186): o cale paralelă pe stânga sau pe dreapta mersului, sau banda din jurul ei. */
export type OffsetDeschise = 'stanga' | 'dreapta' | 'banda';

/** Opțiunile offsetului: căile deschise și limita colțurilor ascuțite (în distanțe; doar la Ascuțite). */
export type OptiuniOffset = { readonly deschise?: OffsetDeschise; readonly limita?: number };

/** Offsetul selecției: formele noi, contururile lor în lume (previzualizarea) și câte forme fără contur s-au sărit. */
export type Offset = { readonly forme: readonly FormaNoua[]; readonly contururi: readonly Contur[]; readonly sarite: number };

/** Pură: forma nouă a unui contur în lume: o cale cu originea piesei în primul vârf (linii, arce și cubice, la fel). */
export function formaDinContur(k: Contur): FormaNoua {
  const o = k.varfuri[0]?.p ?? { x: 0, y: 0 };
  const rel = (q: { readonly x: number; readonly y: number }) => ({ x: q.x - o.x, y: q.y - o.y });
  const varfuri = k.varfuri.map((v): VarfDoc => ({
    p: rel(v.p),
    s: v.s.tip === 'A' ? { tip: 'A', bulge: v.s.bulge } : v.s.tip === 'C' ? { tip: 'C', c1: rel(v.s.c1), c2: rel(v.s.c2) } : { tip: 'L' },
  }));
  return { forma: { tip: 'cale', inchis: k.inchis, varfuri }, x: o.x, y: o.y };
}

const dist = (a: Punct, b: Punct): number => Math.hypot(a.x - b.x, a.y - b.y);
/**
 * Toleranța cu care capetele celor două părți trebuie să stea pe normala capătului căii (mm): cât poate muta a doua încercare
 * a motorului (|d| + `PAS_REINCERCARE`), plus rotunjirea.
 */
const TOL_CAPAT = PAS_REINCERCARE + 1e-6;

/**
 * Pură: banda din jurul unei căi deschise curățate: partea din stânga (`st`) și cea din dreapta (`dr`), fiecare dintr-o
 * singură bucată, cu capetele pe normalele capetelor căii (la |d| de capăt, la 2|d| una de alta), unite prin câte un
 * semicerc de rază |d| în jurul capetelor (orar: din stânga în dreapta pe la capătul de sfârșit, înapoi pe la cel de
 * început). Null dacă părțile sunt tăiate (calea se apropie de ea însăși sub 2|d|) sau dacă banda s-ar atinge singură.
 */
export function bandaDin(cale: Contur, st: readonly Contur[], dr: readonly Contur[], d: number): Contur | null {
  const S = cale.varfuri[0]?.p, E = cale.varfuri[cale.varfuri.length - 1]?.p;
  const [L] = st, [R] = dr;
  if (!S || !E || st.length !== 1 || dr.length !== 1 || !L || !R) return null;
  const l0 = L.varfuri[0]?.p, l1 = L.varfuri[L.varfuri.length - 1]?.p, r0 = R.varfuri[0]?.p, r1 = R.varfuri[R.varfuri.length - 1]?.p;
  if (!l0 || !l1 || !r0 || !r1) return null;
  const tol = TOL_CAPAT + 1e-9 * d;
  const peNormala = (a: Punct, b: Punct, q: Punct): boolean => Math.abs(dist(a, q) - d) <= tol && Math.abs(dist(b, q) - d) <= tol && Math.abs(dist(a, b) - 2 * d) <= 2 * tol;
  if (!peNormala(l0, r0, S) || !peNormala(l1, r1, E)) return null;
  const inv = inverseaza(R);
  const stanga = L.varfuri.map((v, i) => (i === L.varfuri.length - 1 ? { p: v.p, s: arc(-1) } : v));
  const dreapta = inv.varfuri.map((v, i) => (i === inv.varfuri.length - 1 ? { p: v.p, s: arc(-1) } : v));
  const banda: Contur = { inchis: true, varfuri: [...stanga, ...dreapta] };
  return seAutointersecteaza(banda) ? null : inSensTrigonometric(banda);
}

/** Conturul formei, cu cubicele ca biarce (ca în CAM, ADR 0033 §7); null dacă nu se pot aproxima. */
function faraCubice(c: Contur): Contur | null {
  if (!c.varfuri.some((v) => v.s.tip === 'C')) return c;
  const r = conturFaraCubice(c, TOLERANTA_PROIECT);
  return r.ok ? r.contur : null;
}

/**
 * Pură: offsetul formelor alese cu `distanta` mm (pozitivă spre exterior, negativă spre interior; pe căile deschise contează
 * doar mărimea, partea o dă `opt.deschise`, implicit banda). Reliefurile și modelele se sar (numărate); dacă nu rămâne nicio
 * formă cu contur, motivul. Un contur pe care motorul îl refuză oprește tot (nimic pe jumătate): interiorul care dispare e
 * „nu încape”, banda care nu se poate face „bandă”, restul „a eșuat”. Colțurile (ADR 0074 §2, ADR 0186): implicit ca la
 * original, rotunjite cu raza egală cu distanța, sau ascuțite, cu limita aleasă (peste ea, tăiate drept).
 */
export function offsetSelectie(doc: Document, selectie: readonly string[], distanta: number, colturi: Colturi = 'ca-originalul', indexFoaie = 0, opt: OptiuniOffset = {}): Offset | MotivOffset {
  if (selectie.length === 0) return 'nimic';
  const d = Math.abs(distanta);
  if (!Number.isFinite(distanta) || d < DISTANTA_MINIMA_OFFSET || d > DISTANTA_MAXIMA_OFFSET) return 'distanta';
  const deschise = opt.deschise ?? 'banda';
  const limita = opt.limita ?? LIMITA_ASCUTITE;
  const alese = new Set(selectie);
  const forme: FormaNoua[] = [];
  const contururi: Contur[] = [];
  let sarite = 0;
  const adauga = (ks: readonly Contur[]): void => {
    for (const k of ks) {
      forme.push(formaDinContur(k));
      contururi.push(k);
    }
  };
  for (const e of elementeFoaie(doc, indexFoaie)) {
    if (!alese.has(e.instanta)) continue;
    // Relieful (ADR 0310) și modelul 3D nu sunt contururi: offsetul le sare, numărate.
    if (!esteContur(e)) { sarite++; continue; }
    const c = faraCubice(conturElement(e));
    if (!c) return 'esuat';
    if (!c.inchis) {
      const curat = curataIntrareDeschisa(c);
      // O cale pe care motorul n-o primește oprește tot, ca orice contur refuzat (nimic pe jumătate, ADR 0186 §6).
      if (!curat.ok) return 'cale';
      if (deschise === 'banda') {
        const st = offsetDeschis(c, d), dr = offsetDeschis(c, -d);
        // O parte fără loc: calea se întoarce lângă ea însăși, deci nu are bandă; alt refuz al motorului e un eșec.
        for (const x of [st, dr]) if (!x.ok) return x.motiv.startsWith('scula nu încape') ? 'banda' : 'esuat';
        if (!st.ok || !dr.ok) return 'esuat';
        const banda = bandaDin(curat.contur, st.bucati, dr.bucati, d);
        if (!banda) return 'banda';
        adauga(aplicaColturi(curat.contur, d, [banda], colturi, limita));
      } else {
        const r = offsetDeschis(c, deschise === 'stanga' ? d : -d);
        if (!r.ok) return r.motiv.startsWith('scula nu încape') ? 'nu-incape-deschisa' : 'esuat';
        adauga(aplicaColturi(curat.contur, d, r.bucati, colturi, limita));
      }
      continue;
    }
    const r = offsetInchis(c, distanta);
    if (!r.ok) return r.motiv.startsWith('scula nu încape') ? 'nu-incape' : 'esuat';
    // Același original ca în motor (curățat, trigonometric): arcele de colț ale ieșirii stau în vârfurile lui.
    const curat = curataIntrare(c);
    adauga(curat.ok ? aplicaColturi(inSensTrigonometric(curat.contur), distanta, r.contururi, colturi, limita) : r.contururi);
  }
  if (forme.length === 0) return sarite > 0 ? 'fara-contur' : distanta < 0 ? 'nu-incape' : 'esuat';
  return { forme, contururi, sarite };
}
