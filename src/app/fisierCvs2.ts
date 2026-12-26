/**
 * Fișierul `.cvs2` (ADR 0370 §3, felia 15.C↑b-1), partea pură: o arhivă ZIP cu
 *
 * - `cvs2.json`, manifestul: formatul, versiunea lui, versiunea aplicației, schema documentului, numele proiectului, data,
 *   dacă a fost salvat fără resurse și lista resurselor din arhivă (calea, felul, amprenta, mărimea);
 * - `document.json`: JSON-ul canonic al documentului, aceiași octeți pe care îi ține browserul;
 * - `miniatura.svg`, dacă proiectul are una;
 * - `resurse/…`: octeții pe care documentul îi ține doar ca amprentă (imaginile de pe foaie, hărțile și dalele reliefului,
 *   rețelele modelelor 3D: octeții canonici „CVM1”, ADR 0351 §1),
 *   fiecare sub amprenta lui SHA-256.
 *
 * Aceleași intrări dau aceiași octeți (arhiva e stocată, cu data fixă: `src/io/scrieZip.ts`). Cititorul verifică forma
 * manifestului, calea fiecărei resurse (cea a felului și a amprentei ei, nimic în afara dosarului) și amprenta octeților.
 * O resursă care lipsește din arhivă nu oprește deschiderea: e numită în `lipsa`. Ușa documentului și bazele din browser
 * sunt ale apelantului: aici documentul e un text.
 */
import { citesteZip, type LimiteZip } from '../extensii/zip.ts';
import { scrieZip, type IntrareArhiva } from '../io/scrieZip.ts';
import { jsonCanonic } from '../model/jsonCanonic.ts';
import { TRIUNGHIURI_MAXIME } from '../model3d/retea.ts';

export const FORMAT_CVS2 = 'cncvs2-proiect';
export const VERSIUNE_CVS2 = 1;
/**
 * Cât de mare poate fi un fișier: numărul intrărilor, o intrare și toate la un loc (dezarhivate). Aceleași pentru scriitor și
 * pentru cititor (felia 3.Bv): ce se scrie se și deschide. O intrare încape cât rețeaua celui mai mare model 3D importat.
 */
export const LIMITE_CVS2: LimiteZip = {
  fisiere: 50_000, octetiFisier: Math.max(128 * 1024 * 1024, 8 + 36 * TRIUNGHIURI_MAXIME), octetiTotal: 1024 * 1024 * 1024,
};

const MANIFEST = 'cvs2.json', DOCUMENT = 'document.json', MINIATURA = 'miniatura.svg';
const AMPRENTA = /^[0-9a-f]{64}$/;

export type FelResursa = 'imagine' | 'harta' | 'dala' | 'model';
type Octeti = { readonly amprenta: string; readonly octeti: Uint8Array };
/** O resursă a proiectului: imaginea are și tipul fișierului și mărimea în pixeli (cum o ține baza imaginilor). */
export type ResursaCvs2 =
  | (Octeti & { readonly fel: 'imagine'; readonly tip: string; readonly latimePx: number; readonly inaltimePx: number })
  | (Octeti & { readonly fel: 'harta' })
  | (Octeti & { readonly fel: 'dala' })
  | (Octeti & { readonly fel: 'model' });

/** Rândul unei resurse în manifest. */
export type ResursaManifest = {
  readonly cale: string; readonly fel: FelResursa; readonly amprenta: string; readonly marime: number;
  readonly tip?: string; readonly latimePx?: number; readonly inaltimePx?: number;
};
export interface ManifestCvs2 {
  readonly format: typeof FORMAT_CVS2;
  readonly versiune: number;
  readonly aplicatie: string;
  readonly schema: number;
  readonly nume: string;
  readonly data: string;
  readonly faraResurse: boolean;
  readonly resurse: readonly ResursaManifest[];
}

/**
 * Numele fișierului unui proiect: numele lui (cu diacritice), fără semnele pe care un sistem de fișiere nu le primește și
 * fără punctele și spațiile de la capăt; un nume rămas gol dă `proiect.cvs2`.
 */
export function numeFisier(nume: string): string {
  const curat = [...nume].map((c) => (/[<>:"/\\|?*]/.test(c) || c.charCodeAt(0) < 32 ? '-' : c)).join('').trim().replace(/[. ]+$/, '');
  return `${curat === '' ? 'proiect' : curat}.cvs2`;
}

/**
 * Felul unui fișier deschis, după primii lui octeți: arhiva proiectului (ZIP), documentul comprimat cu gzip (cum îl atașează
 * o raportare) sau un text (documentul simplu, JSON). Judecata conținutului e a cititorului fiecăruia.
 */
export function felFisier(octeti: Uint8Array): 'cvs2' | 'gzip' | 'text' {
  if (octeti.length >= 4 && octeti[0] === 0x50 && octeti[1] === 0x4b && octeti[2] === 0x03 && octeti[3] === 0x04) return 'cvs2';
  if (octeti.length >= 2 && octeti[0] === 0x1f && octeti[1] === 0x8b) return 'gzip';
  return 'text';
}

/** Numele proiectului adus dintr-un document simplu: numele fișierului, fără `.json`, `.gz` sau `.json.gz` (oricum scrise). */
export function numeDinFisier(fisier: string): string {
  return fisier.replace(/\.gz$/i, '').replace(/\.json$/i, '');
}

/** Calea unei resurse în arhivă: dosarul felului ei, sub amprentă. */
export function caleResursa(fel: FelResursa, amprenta: string): string {
  return fel === 'imagine' ? `resurse/imagini/${amprenta}` : fel === 'harta' ? `resurse/relief/harti/${amprenta}.json`
    : fel === 'dala' ? `resurse/relief/dale/${amprenta}` : `resurse/modele/${amprenta}.cvm`;
}

const intregPozitiv = (x: unknown): x is number => typeof x === 'number' && Number.isSafeInteger(x) && x > 0;

/** Rândul din manifest al unei resurse, sau null dacă resursa nu e bună (amprenta, datele imaginii). */
function rand(r: ResursaCvs2): ResursaManifest | null {
  if (!AMPRENTA.test(r.amprenta)) return null;
  const baza = { cale: caleResursa(r.fel, r.amprenta), fel: r.fel, amprenta: r.amprenta, marime: r.octeti.length };
  if (r.fel !== 'imagine') return baza;
  if (r.tip === '' || !intregPozitiv(r.latimePx) || !intregPozitiv(r.inaltimePx)) return null;
  return { ...baza, tip: r.tip, latimePx: r.latimePx, inaltimePx: r.inaltimePx };
}

export interface CerereCvs2 {
  readonly nume: string;
  /** Data salvării, ISO. */
  readonly data: string;
  /** Versiunea aplicației care scrie fișierul. */
  readonly aplicatie: string;
  readonly schema: number;
  /** JSON-ul canonic al documentului. */
  readonly document: string;
  readonly resurse: readonly ResursaCvs2[];
  readonly miniatura: string | null;
  /** „Fără imagini, reliefuri și modele 3D”: resursele rămân afară. */
  readonly faraResurse: boolean;
  /**
   * Scheletul unei versiuni din cont (ADR 0371 §2, felia 15.C↑e-3): manifestul numește resursele, dar octeții lor nu intră
   * în arhivă (stau în cont, câte o dată, sub amprenta lor). Cititorul le dă ca lipsă.
   */
  readonly resurseAfara?: boolean;
}

export type ScrisCvs2 = { readonly ok: true; readonly octeti: Uint8Array<ArrayBuffer> } | { readonly ok: false; readonly motiv: 'resursa' | 'arhiva' | 'prea-mare' };

/**
 * Arhiva proiectului. Resursele intră o dată fiecare, în ordinea căilor; cu `faraResurse`, deloc; cu `resurseAfara`, doar
 * rândurile lor din manifest.
 */
export function scrieCvs2(c: CerereCvs2, limite: LimiteZip = LIMITE_CVS2): ScrisCvs2 {
  const enc = new TextEncoder();
  const dupaCale = new Map<string, { readonly rand: ResursaManifest; readonly octeti: Uint8Array }>();
  for (const r of c.faraResurse ? [] : c.resurse) {
    const x = rand(r);
    if (!x) return { ok: false, motiv: 'resursa' };
    dupaCale.set(x.cale, { rand: x, octeti: r.octeti });
  }
  const resurse = [...dupaCale.values()].sort((a, b) => (a.rand.cale < b.rand.cale ? -1 : 1));
  const manifest: ManifestCvs2 = {
    format: FORMAT_CVS2, versiune: VERSIUNE_CVS2, aplicatie: c.aplicatie, schema: c.schema, nume: c.nume, data: c.data,
    faraResurse: c.faraResurse, resurse: resurse.map((x) => x.rand),
  };
  const intrari: IntrareArhiva[] = [
    { nume: MANIFEST, octeti: enc.encode(jsonCanonic(manifest)) },
    { nume: DOCUMENT, octeti: enc.encode(c.document) },
    ...(c.miniatura === null ? [] : [{ nume: MINIATURA, octeti: enc.encode(c.miniatura) }]),
    ...(c.resurseAfara === true ? [] : resurse.map((x) => ({ nume: x.rand.cale, octeti: x.octeti }))),
  ];
  // Ce cititorul n-ar primi se refuză acum, nu la deschidere.
  if (intrari.length > limite.fisiere || intrari.some((x) => x.octeti.length > limite.octetiFisier)
    || intrari.reduce((s, x) => s + x.octeti.length, 0) > limite.octetiTotal) return { ok: false, motiv: 'prea-mare' };
  const r = scrieZip(intrari);
  return r.ok ? r : { ok: false, motiv: 'arhiva' };
}

export type MotivCvs2 = 'nu-e-arhiva' | 'prea-mare' | 'fara-manifest' | 'manifest' | 'mai-nou' | 'fara-document' | 'amprenta';
export type CititCvs2 =
  | {
    readonly ok: true; readonly manifest: ManifestCvs2; readonly document: string; readonly miniatura: string | null;
    readonly resurse: readonly ResursaCvs2[];
    /** Căile resurselor din manifest care nu sunt în arhivă. */
    readonly lipsa: readonly string[];
  }
  | { readonly ok: false; readonly motiv: MotivCvs2; readonly detaliu?: string };

const obiect = (x: unknown): Record<string, unknown> | null => (typeof x === 'object' && x !== null && !Array.isArray(x) ? (x as Record<string, unknown>) : null);

/** Rândul unei resurse, citit din manifest: felul știut, amprenta bună, calea chiar cea a felului și a amprentei. */
function randDin(x: unknown): ResursaManifest | null {
  const d = obiect(x);
  if (!d) return null;
  const fel = d['fel'], amprenta = d['amprenta'], marime = d['marime'];
  if (fel !== 'imagine' && fel !== 'harta' && fel !== 'dala' && fel !== 'model') return null;
  if (typeof amprenta !== 'string' || !AMPRENTA.test(amprenta) || d['cale'] !== caleResursa(fel, amprenta)) return null;
  if (typeof marime !== 'number' || !Number.isSafeInteger(marime) || marime < 0) return null;
  const cale = caleResursa(fel, amprenta);
  if (fel !== 'imagine') return { cale, fel, amprenta, marime };
  const tip = d['tip'], latimePx = d['latimePx'], inaltimePx = d['inaltimePx'];
  if (typeof tip !== 'string' || tip === '' || !intregPozitiv(latimePx) || !intregPozitiv(inaltimePx)) return null;
  return { cale, fel, amprenta, marime, tip, latimePx, inaltimePx };
}

/** Manifestul citit; „manifest”: forma e stricată; „mai-nou”: scris de o aplicație mai nouă (cu versiunea lui). */
function manifestDin(text: string): ManifestCvs2 | { readonly motiv: 'manifest' } | { readonly motiv: 'mai-nou'; readonly detaliu: string } {
  let brut: unknown;
  try { brut = JSON.parse(text); } catch { return { motiv: 'manifest' }; }
  const d = obiect(brut);
  if (!d || d['format'] !== FORMAT_CVS2) return { motiv: 'manifest' };
  const versiune = d['versiune'];
  if (!intregPozitiv(versiune)) return { motiv: 'manifest' };
  if (versiune > VERSIUNE_CVS2) return { motiv: 'mai-nou', detaliu: String(versiune) };
  const { aplicatie, schema, nume, data, faraResurse } = d;
  if (typeof aplicatie !== 'string' || !intregPozitiv(schema) || typeof nume !== 'string' || typeof data !== 'string' || typeof faraResurse !== 'boolean') return { motiv: 'manifest' };
  if (!Array.isArray(d['resurse'])) return { motiv: 'manifest' };
  const resurse: ResursaManifest[] = [];
  for (const x of d['resurse'] as unknown[]) {
    const r = randDin(x);
    if (!r) return { motiv: 'manifest' };
    resurse.push(r);
  }
  return { format: FORMAT_CVS2, versiune, aplicatie, schema, nume, data, faraResurse, resurse };
}

/**
 * Citește un fișier `.cvs2`. `sha256` dă amprenta hexazecimală a unor octeți (a apelantului: `crypto.subtle` în browser).
 * Refuzurile: nu e o arhivă citibilă, e prea mare, lipsește manifestul, manifestul e stricat ori mai nou, lipsește
 * documentul, o resursă are alți octeți decât amprenta ei (cu calea în `detaliu`).
 */
export async function citesteCvs2(octeti: Uint8Array, sha256: (o: Uint8Array) => Promise<string>, limite: LimiteZip = LIMITE_CVS2): Promise<CititCvs2> {
  const zip = await citesteZip(octeti, limite);
  if (!zip.ok) return { ok: false, motiv: zip.motiv === 'prea-mare' || zip.motiv === 'prea-multe' ? 'prea-mare' : 'nu-e-arhiva' };
  const dupaNume = new Map(zip.intrari.map((x) => [x.nume, x.octeti]));
  const dec = new TextDecoder();
  const m = dupaNume.get(MANIFEST);
  if (!m) return { ok: false, motiv: 'fara-manifest' };
  const manifest = manifestDin(dec.decode(m));
  if ('motiv' in manifest) return { ok: false, ...manifest };
  const doc = dupaNume.get(DOCUMENT);
  if (!doc) return { ok: false, motiv: 'fara-document' };
  const resurse: ResursaCvs2[] = [], lipsa: string[] = [];
  for (const r of manifest.resurse) {
    const o = dupaNume.get(r.cale);
    if (!o) {
      lipsa.push(r.cale);
      continue;
    }
    if (o.length !== r.marime || (await sha256(o)) !== r.amprenta) return { ok: false, motiv: 'amprenta', detaliu: r.cale };
    resurse.push(r.fel === 'imagine'
      ? { fel: 'imagine', amprenta: r.amprenta, octeti: o, tip: r.tip ?? '', latimePx: r.latimePx ?? 0, inaltimePx: r.inaltimePx ?? 0 }
      : { fel: r.fel, amprenta: r.amprenta, octeti: o });
  }
  const mini = dupaNume.get(MINIATURA);
  return { ok: true, manifest, document: dec.decode(doc), miniatura: mini ? dec.decode(mini) : null, resurse, lipsa };
}
