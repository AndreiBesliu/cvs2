/**
 * Pachetul unei extensii (ADR 0127 §A): `.zip`-ul citit, manifestul `extensie.json` judecat (forma, versiunea lui `HostApi`,
 * id-ul, căile, intrarea, stilurile, permisiunile din catalog) și fiecare fișier potrivit cu amprenta lui SHA-256, în ambele
 * sensuri (niciun fișier lipsă, niciunul în plus). Pur, în afară de `crypto.subtle`: aceeași judecată în Node și în browser.
 *
 * Semnul extensiei (ADR 0231 §B.2): câmpul opțional `pictograma`, un SVG mic din fișierele pachetului (deci cu amprenta lui
 * verificată). Gazda îl arată doar ca imagine (`<img>`), niciodată pus în pagină ca SVG. O gazdă mai veche sare câmpul.
 */
import { citesteZip, type MotivZip } from './zip.ts';

export const FORMAT = 'cvs2-extensie';
export const API = 1;
export const MANIFEST = 'extensie.json';
export const LIMITE_PACHET = { fisiere: 256, octetiFisier: 8 * 1024 * 1024, octetiTotal: 16 * 1024 * 1024, octetiPictograma: 8 * 1024 } as const;
/**
 * Serviciile pe care o extensie le poate cere (ADR 0127 §E): stocarea (ADR 0128), descărcările (ADR 0129), senderul
 * (`masina`, ADR 0160), contul văzut, doar citit (`cont`, ADR 0164), formele dintre desen și extensie (`forme`, ADR 0166),
 * piesele trimise la imprimantă (`imprimanta`, ADR 0342, felia 3.Cu-2).
 */
export const CATALOG_PERMISIUNI: readonly string[] = ['stocare', 'descarcari', 'masina', 'cont', 'forme', 'imprimanta'];
/**
 * Ordinea din „Ce poate face” (ADR 0232 §B.6): după cât de sensibilă e fiecare, oricum le-ar înșira manifestul. O permisiune
 * nouă în catalog își primește locul aici (proba o cere).
 */
const ORDINE_SENSIBILITATE: readonly string[] = ['masina', 'forme', 'imprimanta', 'cont', 'descarcari', 'stocare'];
/** Cele marcate anume în listă: mișcă o mașină. */
export const PERMISIUNI_SENSIBILE: ReadonlySet<string> = new Set(['masina']);
/** Permisiunile, cele mai sensibile întâi; una pe care ordinea n-o știe rămâne la urmă, în ordinea ei. */
export function dupaSensibilitate(permisiuni: readonly string[]): string[] {
  const loc = (p: string): number => { const i = ORDINE_SENSIBILITATE.indexOf(p); return i < 0 ? ORDINE_SENSIBILITATE.length : i; };
  return permisiuni.map((p, i) => ({ p, i })).sort((a, b) => loc(a.p) - loc(b.p) || a.i - b.i).map((x) => x.p);
}

export type Manifest = {
  readonly format: typeof FORMAT;
  readonly api: typeof API;
  readonly id: string;
  readonly nume: string;
  readonly versiune: string;
  readonly intrare: string;
  readonly stiluri: readonly string[];
  readonly permisiuni: readonly string[];
  readonly fisiere: Readonly<Record<string, string>>;
  /** Semnul extensiei: calea unui `.svg` din `fisiere` (cel mult `LIMITE_PACHET.octetiPictograma`); lipsă = fără semn. */
  readonly pictograma?: string;
};
export type Pachet = { readonly manifest: Manifest; readonly fisiere: ReadonlyMap<string, Uint8Array>; readonly octeti: number };
export type MotivPachet =
  | MotivZip | 'fara-manifest' | 'manifest' | 'api' | 'id' | 'cale' | 'intrare' | 'stil' | 'permisiune' | 'pictograma' | 'lipsa' | 'in-plus' | 'amprenta';
export type RezultatPachet =
  | { readonly ok: true; readonly pachet: Pachet }
  | { readonly ok: false; readonly motiv: MotivPachet; readonly detaliu?: string };

/** O cale din pachet: relativă, ASCII vizibil, fără `\`, fără segmente goale, `.` sau `..`. */
export function caleBuna(c: string): boolean {
  if (c.length === 0 || c.length > 200 || !/^[\x21-\x7e]+$/.test(c) || c.includes('\\') || c.startsWith('/')) return false;
  return c.split('/').every((s) => s !== '' && s !== '.' && s !== '..');
}

const text = (x: unknown, max: number): string | null => (typeof x === 'string' && x.length > 0 && x.length <= max ? x : null);
/**
 * Caracterele pe care numele unei extensii nu le are voie (felia 3.Bu-11): de control, de direcție (care întorc textul de după
 * ele), cele fără lățime și ghilimelele care ar închide citatul în care aplicația pune numele („…”), deci numele n-ar mai putea
 * spune, într-o confirmare, ceva în numele lui cvs2. Apostroful rămâne.
 */
export const NUME_OPRIT = /[\u0000-\u001f\u007f-\u009f\u061c\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff"\u00ab\u00bb\u2039\u203a\u201c-\u201f\u2033\u2036]/;
const hex = (b: ArrayBuffer): string => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');

/** Pură: manifestul, dacă are forma lui (fără a privi fișierele). */
export function citesteManifest(x: unknown): { readonly ok: true; readonly manifest: Manifest } | { readonly ok: false; readonly motiv: MotivPachet; readonly detaliu?: string } {
  if (typeof x !== 'object' || x === null || Array.isArray(x)) return { ok: false, motiv: 'manifest' };
  const m = x as Record<string, unknown>;
  if (m.format !== FORMAT) return { ok: false, motiv: 'manifest', detaliu: 'format' };
  if (m.api !== API) return { ok: false, motiv: 'api', detaliu: String(m.api) };
  const id = typeof m.id === 'string' && /^[a-z0-9-]{1,40}$/.test(m.id) ? m.id : null;
  if (!id) return { ok: false, motiv: 'id' };
  const nume = text(m.nume, 60), versiune = text(m.versiune, 20), intrare = text(m.intrare, 200);
  if (!nume || !versiune || NUME_OPRIT.test(nume) || nume.trim() !== nume) return { ok: false, motiv: 'manifest', detaliu: 'nume' };
  const lista = (y: unknown): string[] | null => (y === undefined ? [] : Array.isArray(y) && y.every((s) => typeof s === 'string') ? y : null);
  const stiluri = lista(m.stiluri), permisiuni = lista(m.permisiuni);
  if (!stiluri || !permisiuni) return { ok: false, motiv: 'manifest', detaliu: 'liste' };
  if (typeof m.fisiere !== 'object' || m.fisiere === null || Array.isArray(m.fisiere)) return { ok: false, motiv: 'manifest', detaliu: 'fisiere' };
  const fisiere = m.fisiere as Record<string, unknown>;
  for (const [c, h] of Object.entries(fisiere)) {
    if (!caleBuna(c) || c === MANIFEST) return { ok: false, motiv: 'cale', detaliu: c };
    if (typeof h !== 'string' || !/^[0-9a-f]{64}$/.test(h)) return { ok: false, motiv: 'manifest', detaliu: c };
  }
  if (!intrare || !intrare.endsWith('.js') || !(intrare in fisiere)) return { ok: false, motiv: 'intrare', detaliu: intrare ?? '' };
  for (const s of stiluri) if (!s.endsWith('.css') || !(s in fisiere)) return { ok: false, motiv: 'stil', detaliu: s };
  for (const p of permisiuni) if (!CATALOG_PERMISIUNI.includes(p)) return { ok: false, motiv: 'permisiune', detaliu: p };
  let pictograma: string | undefined;
  if (m.pictograma !== undefined) {
    const p = text(m.pictograma, 200);
    if (!p || !p.endsWith('.svg') || !Object.hasOwn(fisiere, p)) return { ok: false, motiv: 'pictograma', detaliu: String(m.pictograma).slice(0, 200) };
    pictograma = p;
  }
  return {
    ok: true,
    manifest: { format: FORMAT, api: API, id, nume, versiune, intrare, stiluri, permisiuni, fisiere: fisiere as Record<string, string>, ...(pictograma !== undefined ? { pictograma } : {}) },
  };
}

/** Pură: octeții sunt textul unui SVG (UTF-8, cu `<svg` ca rădăcină, după o declarație XML și comentarii, dacă sunt). */
export function esteSvg(octeti: Uint8Array): boolean {
  let t: string;
  try {
    t = new TextDecoder('utf-8', { fatal: true }).decode(octeti);
  } catch {
    return false;
  }
  return /^\uFEFF?\s*(?:<\?xml[^>]*\?>\s*)?(?:<!--[\s\S]*?-->\s*)*<svg[\s>]/.test(t);
}

/** Pachetul din octeții unui `.zip`: citit, judecat și cu fiecare amprentă verificată; altfel motivul. */
export async function citestePachet(octeti: Uint8Array, limite: typeof LIMITE_PACHET = LIMITE_PACHET): Promise<RezultatPachet> {
  const z = await citesteZip(octeti, limite);
  if (!z.ok) return { ok: false, motiv: z.motiv, ...(z.nume !== undefined ? { detaliu: z.nume } : {}) };
  const intrari = new Map<string, Uint8Array>();
  for (const i of z.intrari) {
    if (intrari.has(i.nume)) return { ok: false, motiv: 'in-plus', detaliu: i.nume };
    intrari.set(i.nume, i.octeti);
  }
  const brut = intrari.get(MANIFEST);
  if (!brut) return { ok: false, motiv: 'fara-manifest' };
  let json: unknown;
  try {
    json = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(brut));
  } catch {
    return { ok: false, motiv: 'manifest', detaliu: 'json' };
  }
  const m = citesteManifest(json);
  if (!m.ok) return m;
  const fisiere = new Map<string, Uint8Array>();
  let total = 0;
  for (const [cale, h] of Object.entries(m.manifest.fisiere)) {
    const b = intrari.get(cale);
    if (!b) return { ok: false, motiv: 'lipsa', detaliu: cale };
    if (hex(await crypto.subtle.digest('SHA-256', new Uint8Array(b))) !== h) return { ok: false, motiv: 'amprenta', detaliu: cale };
    fisiere.set(cale, b);
    total += b.length;
  }
  for (const nume of intrari.keys()) if (nume !== MANIFEST && !fisiere.has(nume)) return { ok: false, motiv: 'in-plus', detaliu: nume };
  const semn = m.manifest.pictograma === undefined ? undefined : fisiere.get(m.manifest.pictograma);
  if (semn) {
    if (semn.length > limite.octetiPictograma) return { ok: false, motiv: 'pictograma', detaliu: 'prea-mare' };
    if (!esteSvg(semn)) return { ok: false, motiv: 'pictograma', detaliu: m.manifest.pictograma ?? '' };
  }
  return { ok: true, pachet: { manifest: m.manifest, fisiere, octeti: total } };
}
