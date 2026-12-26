/**
 * „Mașina mea” (ADR 0295, felia 28.9↑a): alegerile ferestrei exportului care sunt ale mașinii și ale omului de la ea, nu ale
 * proiectului: postul, unitățile, schimbarea sculei, originea XY0, Z0, Z-ul sigur și parcarea, supracursa cu bifa ei și
 * `$$`-ul lipit. Ținute în browser (`cncvs2.masina`, `v: 1`), pentru toate proiectele, ca mandrina și banca de burghie; nu
 * intră în document. Cu contul deschis, se țin și în cont (felia 28.9↑e, `preferinteSincronizare.ts`, cheia `masina`); browserul
 * rămâne locul de lucru. Fără stocare, cât ține pagina.
 *
 * Îl citesc doar bucățile aduse la cerere (fereastra exportului, timpul de lângă traseu): pornirea nu-l aduce. Postul se
 * judecă aici doar ca formă; dacă mai e unul al aplicației și ce unități și ce strategie primește, judecă fereastra, la
 * folosire (o listă a posturilor ar aduce aici toate contractele).
 */
import { useSyncExternalStore } from 'react';
import { ORIGINI, type OrigineXY } from '../ir/montaj.ts';
import { SUPRACURSA_MAXIMA } from '../cam/supracursaMaxima.ts';
import { parcareBuna, zSigurBun } from '../cam/regimExport.ts';
import type { StrategieScula, Unitati } from '../post/contract.ts';
import { CONTRACTE, ID_CONTRACTE } from '../post/contracte/index.ts';
import { citesteNumar } from '../ui/numar.ts';

export const CHEIE_MASINA = 'cncvs2.masina';
/** Cât de lung poate fi `$$`-ul ținut (un răspuns GRBL are ~1 kB; peste, nu e un `$$`). */
export const LUNGIME_SETARI_MASINA = 20_000;

/** Z-ul sigur și parcarea, ca text, cum le scrie omul (forma `SetariAer` a ferestrei). */
export type AerMasina = { readonly zSigur: string; readonly parcare: 'nu' | 'origine' | 'punct'; readonly x: string; readonly y: string };

export type MasinaMea = {
  /** Id-ul postului (judecat de fereastră față de posturile aplicației). */
  readonly post: string;
  readonly unitati: Unitati;
  /** Schimbarea sculei aleasă de om; null: cea implicită a postului. */
  readonly strategie: StrategieScula | null;
  readonly origine: OrigineXY;
  readonly z0: 'sus' | 'jos';
  readonly aer: AerMasina;
  /** Supracursa, ca text (0 … `SUPRACURSA_MAXIMA` mm). */
  readonly supracursa: string;
  /** Bifa de lângă ea (ADR 0177): și tăieturile cât foaia trec cu supracursa. */
  readonly prinFoaie: boolean;
  /** Răspunsul la `$$` lipit (ADR 0046 §8), cum a fost lipit. */
  readonly setari: string;
  /**
   * Piesele fiecărei operații, pe drumul cel mai scurt (ADR 0297, S1; felia 28.9↑s-1): pornit implicit; oprit, ordinea
   * desenului. Un depozit de dinainte, fără el, îl primește pornit.
   */
  readonly drumScurt: boolean;
};

export const MASINA_IMPLICITA: MasinaMea = {
  post: 'grbl-11', unitati: 'mm', strategie: null, origine: 'stanga-jos', z0: 'sus',
  aer: { zSigur: '5', parcare: 'nu', x: '0', y: '0' }, supracursa: '0', prinFoaie: true, setari: '', drumScurt: true,
};

/**
 * Posturile, cu numele lor, pentru Setări › Mașina mea (felia 28.9↑b), din contracte, ca `POSTURI_EXPORT` (o probă le ține
 * egale). Contractele stau oricum în aceeași bucată cu depozitul (le aduc aceleași ferestre); o listă copiată le-ar despărți
 * în două bucăți noi, cu numele lor în pornire.
 */
export const POSTURI_MASINA: readonly (readonly [string, string])[] = ID_CONTRACTE.map((id) => [id, CONTRACTE[id].nume] as const);

const STRATEGII: readonly StrategieScula[] = ['bariera-sender', 'fisiere-separate', 'm6-controler', 'm0-comentariu'];
const PARCARI: readonly AerMasina['parcare'][] = ['nu', 'origine', 'punct'];

const text = (x: unknown, max: number): x is string => typeof x === 'string' && x.length <= max;

function aerBun(x: unknown): x is AerMasina {
  if (typeof x !== 'object' || x === null) return false;
  const a = x as Record<string, unknown>;
  if (!text(a.zSigur, 30) || !text(a.x, 30) || !text(a.y, 30) || !PARCARI.includes(a.parcare as AerMasina['parcare'])) return false;
  const z = citesteNumar(a.zSigur);
  if (z === null || !zSigurBun(z)) return false;
  if (a.parcare !== 'punct') return true;
  const px = citesteNumar(a.x, true), py = citesteNumar(a.y, true);
  return px !== null && py !== null && parcareBuna({ x: px, y: py });
}

/** Judecata fiecărui câmp: aceeași la citirea din browser și la o schimbare din fereastră. */
const BUN: { readonly [K in keyof MasinaMea]: (x: unknown) => boolean } = {
  post: (x) => typeof x === 'string' && /^[a-z0-9][a-z0-9-]{0,39}$/.test(x),
  unitati: (x) => x === 'mm' || x === 'inch',
  strategie: (x) => x === null || STRATEGII.includes(x as StrategieScula),
  origine: (x) => ORIGINI.includes(x as OrigineXY),
  z0: (x) => x === 'sus' || x === 'jos',
  aer: aerBun,
  supracursa: (x) => {
    if (!text(x, 30)) return false;
    const v = citesteNumar(x);
    return v !== null && v >= 0 && v <= SUPRACURSA_MAXIMA;
  },
  prinFoaie: (x) => typeof x === 'boolean',
  setari: (x) => text(x, LUNGIME_SETARI_MASINA),
  drumScurt: (x) => typeof x === 'boolean',
};

const CAMPURI = Object.keys(MASINA_IMPLICITA) as (keyof MasinaMea)[];

/** Pură: valorile din textul ținut (sau null), câmp cu câmp; un text stricat sau altă versiune dau implicitele. */
export function masinaDin(t: string | null): MasinaMea {
  let brut: unknown = null;
  try {
    brut = t === null ? null : JSON.parse(t);
  } catch {
    // Un text stricat: implicitele.
  }
  if (typeof brut !== 'object' || brut === null || Array.isArray(brut) || (brut as { v?: unknown }).v !== 1) return MASINA_IMPLICITA;
  const b = brut as Record<string, unknown>;
  return cuSchimbare(MASINA_IMPLICITA, Object.fromEntries(CAMPURI.filter((k) => k in b).map((k) => [k, b[k]])) as Partial<MasinaMea>);
}

/** Pură: toate câmpurile sunt cele implicite („Înapoi la implicite” e oprit). */
export const eMasinaImplicita = (m: MasinaMea): boolean => textMasina(m) === textMasina(MASINA_IMPLICITA);

/** Pură: textul de ținut, cu versiunea. */
export const textMasina = (m: MasinaMea): string => JSON.stringify({ v: 1, ...m });

/** Pură: valorile bune din schimbare peste cele de acum; fără nicio valoare bună nouă, același obiect. */
export function cuSchimbare(m: MasinaMea, s: Partial<MasinaMea>): MasinaMea {
  const noi: Partial<Record<keyof MasinaMea, unknown>> = {};
  for (const k of CAMPURI) {
    if (!(k in s)) continue;
    const v: unknown = s[k];
    if (!BUN[k](v)) continue;
    const vechi: unknown = m[k];
    if (JSON.stringify(v) === JSON.stringify(vechi)) continue;
    noi[k] = k === 'aer' ? { ...(v as AerMasina) } : v;
  }
  return Object.keys(noi).length === 0 ? m : { ...m, ...noi } as MasinaMea;
}

/**
 * Pură (felia 28.9↑e-2): `baza`, cu câmpurile pe care trecerea `de` → `la` le-a schimbat, luate din `la`; fără niciunul care să
 * schimbe `baza`, chiar `baza`. O fereastră deschisă (exportul) scrie așa o schimbare a ei (`de` → `la`) peste valorile de acum
 * ale depozitului, deci un câmp schimbat între timp în altă filă sau venit din cont rămâne; la fel urmează ea depozitul (`baza` e
 * ce arată, `de` → `la`, depozitul înainte și după), fără să piardă un text încă greșit al ei în alt câmp.
 */
export function cuCampurileSchimbate<T extends object>(baza: T, de: T, la: T): T {
  const noi: Partial<T> = {};
  let schimbat = false;
  for (const k of Object.keys(la) as (keyof T)[]) {
    if (JSON.stringify(de[k]) === JSON.stringify(la[k]) || JSON.stringify(baza[k]) === JSON.stringify(la[k])) continue;
    noi[k] = la[k];
    schimbat = true;
  }
  return schimbat ? { ...baza, ...noi } : baza;
}

let acum: MasinaMea | null = null;
const ascultatori = new Set<() => void>();

/**
 * O schimbare din altă filă a aceluiași browser (felia 28.9↑e): valorile ei, pe loc, și aici. Altfel fila de aici ar ține în
 * memorie valorile vechi și, la schimbarea ei următoare, le-ar scrie peste cele noi (în browser și, cu contul legat, în cont).
 */
function dinAltaFila(e: StorageEvent): void {
  if (e.key !== CHEIE_MASINA && e.key !== null) return;
  const nou = masinaDin(e.key === null ? null : e.newValue);
  if (acum !== null && textMasina(nou) === textMasina(acum)) return;
  acum = nou;
  for (const f of ascultatori) f();
}

/** Valorile de acum (citite din browser la prima cerere; fără stocare, implicitele). */
export function masinaMea(): MasinaMea {
  if (acum) return acum;
  if (typeof window !== 'undefined') window.addEventListener('storage', dinAltaFila);
  let t: string | null = null;
  try {
    t = localStorage.getItem(CHEIE_MASINA);
  } catch {
    // Fără stocare: implicitele.
  }
  acum = masinaDin(t);
  return acum;
}

/** Ține valorile bune ale schimbării: pe loc pentru toți cei care le citesc, apoi în browser (fără stocare: cât pagina). */
export function schimbaMasinaMea(s: Partial<MasinaMea>): void {
  const vechi = masinaMea();
  const nou = cuSchimbare(vechi, s);
  if (nou === vechi) return;
  acum = nou;
  try {
    localStorage.setItem(CHEIE_MASINA, textMasina(nou));
  } catch {
    // Fără stocare: țin doar cât pagina.
  }
  for (const f of ascultatori) f();
}

export function ascultaMasinaMea(f: () => void): () => void {
  ascultatori.add(f);
  return () => { ascultatori.delete(f); };
}

/** Valorile, ca stare React: o schimbare de oriunde (fereastra, Setări) se vede pe loc. */
export function useMasinaMea(): MasinaMea {
  return useSyncExternalStore(ascultaMasinaMea, masinaMea, masinaMea);
}
