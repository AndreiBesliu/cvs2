/**
 * Fișierul `.cvs2` al unui proiect, în browser (ADR 0370 §3, §4, felia 15.C↑b-2): strânge ce ține browserul despre proiect
 * (ultima versiune a documentului, imaginile de pe foi, straturile reliefurilor și rețelele modelelor 3D, miniatura) și scrie arhiva; la
 * deschidere, trece documentul prin ușa proiectului salvat, pune resursele în bazele lor și adaugă proiectul în listă, fără
 * să acopere nimic. Formatul e în `fisierCvs2.ts` (pur). Vine la cerere, cu fereastra „Proiectele”.
 */
import { versiuneDin } from '../../shared/versiune.ts';
import { citesteCvs2, felFisier, LIMITE_CVS2, numeDinFisier, numeFisier, scrieCvs2, type MotivCvs2, type ResursaCvs2 } from './fisierCvs2.ts';
import { citeste as citesteImaginea, pastreaza as pastreazaImaginea, surseDinTexte } from './imaginiFoaie.ts';
import { documentDinText } from './proiectVersiuni.ts';
import { citesteLista, proiectDinDocument, textVersiune, ultimaVersiune } from './proiecteBaza.ts';
import type { ProiectListat } from './proiecteLista.ts';
import { citesteRetea, modeleDinTexte, pastreazaRetea } from './modelStocare.ts';
import { citesteStrat, daleDinText, hartiDinTexte, pastreazaStrat } from './reliefStocare.ts';

export interface FisierPregatit {
  /** Numele fișierului, cu extensia. */
  readonly nume: string;
  /** Arhiva cu resurse (null: ar fi prea mare ca să se mai deschidă) și cea fără. */
  readonly cu: Uint8Array<ArrayBuffer> | null;
  readonly fara: Uint8Array<ArrayBuffer>;
  /** Câte resurse are proiectul în browser și câte numește documentul, dar lipsesc de aici. */
  readonly resurse: number;
  readonly lipsa: number;
  /** Amprentele lor, sortate: aceeași lipsă, aleasă deja, nu se mai întreabă (felia 3.Bv-2). */
  readonly lipsesc: string;
  /** Versiunea proiectului din care e făcut fișierul. */
  readonly rev: number;
}

/** Amprenta SHA-256 a unor octeți, hexazecimal (`crypto.subtle`). */
export async function sha256(o: Uint8Array): Promise<string> {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new Uint8Array(o)));
  let s = '';
  for (const b of h) s += b.toString(16).padStart(2, '0');
  return s;
}

/**
 * Resursele pe care le numește documentul, cele din browser; cele care lipsesc din browser se iau din `din` (fișierul legat,
 * citit, felia 3.Bv), iar `lipsa` numără cele de negăsit nicăieri.
 */
export async function resurseleProiectului(text: string, din: ReadonlyMap<string, ResursaCvs2> = new Map()): Promise<{ readonly resurse: ResursaCvs2[]; readonly lipsa: number; readonly lipsesc: string }> {
  const resurse: ResursaCvs2[] = [];
  const negasite: string[] = [];
  const altundeva = (amprenta: string): void => {
    const r = din.get(amprenta);
    if (r) resurse.push(r);
    else negasite.push(amprenta);
  };
  for (const sursa of surseDinTexte([text])) {
    const i = await citesteImaginea(sursa).catch(() => null);
    if (i) resurse.push({ fel: 'imagine', amprenta: sursa, octeti: new Uint8Array(await i.octeti.arrayBuffer()), tip: i.tip, latimePx: i.latimePx, inaltimePx: i.inaltimePx });
    else altundeva(sursa);
  }
  const enc = new TextEncoder(), dec = new TextDecoder();
  for (const harta of hartiDinTexte([text])) {
    const s = await citesteStrat(harta).catch(() => null);
    const inFisier = din.get(harta);
    const textHarta = s?.text ?? (inFisier ? dec.decode(inFisier.octeti) : null);
    if (textHarta === null) {
      negasite.push(harta);
      continue;
    }
    resurse.push({ fel: 'harta', amprenta: harta, octeti: enc.encode(textHarta) });
    for (const dala of new Set(daleDinText(textHarta))) {
      const o = s?.octeti[dala];
      if (o) resurse.push({ fel: 'dala', amprenta: dala, octeti: o });
      else altundeva(dala);
    }
  }
  // Rețelele modelelor 3D (ADR 0350 §2): octeții canonici, sub amprenta lor.
  for (const retea of modeleDinTexte([text])) {
    const o = await citesteRetea(retea).catch(() => null);
    if (o) resurse.push({ fel: 'model', amprenta: retea, octeti: o });
    else altundeva(retea);
  }
  return { resurse, lipsa: negasite.length, lipsesc: negasite.sort().join() };
}

/**
 * Fișierul proiectului, în ambele feluri (cu și fără resurse), din ultima lui versiune păstrată. Null: în proiect încă nu
 * s-a desenat nimic (n-are ce salva). Pentru proiectul filei, apelantul așteaptă întâi salvarea.
 */
export async function pregatesteFisier(id: string, prefix: string, din?: ReadonlyMap<string, ResursaCvs2>): Promise<FisierPregatit | null> {
  const v = await ultimaVersiune(id);
  if (!v) return null;
  const p = (await citesteLista(prefix, null)).find((x) => x.id === id);
  const { resurse, lipsa, lipsesc } = await resurseleProiectului(v.text, din);
  const schema = (JSON.parse(v.text) as { schema?: unknown }).schema;
  const baza = {
    nume: p?.nume ?? prefix, data: new Date().toISOString(), aplicatie: versiuneDin(document), schema: typeof schema === 'number' ? schema : 0,
    document: v.text, resurse, miniatura: p?.miniatura ?? null,
  };
  const cu = scrieCvs2({ ...baza, faraResurse: false }), fara = scrieCvs2({ ...baza, faraResurse: true });
  if (!fara.ok || (!cu.ok && cu.motiv !== 'prea-mare')) throw new Error('arhiva proiectului nu s-a putut scrie');
  return { nume: numeFisier(baza.nume), cu: cu.ok ? cu.octeti : null, fara: fara.octeti, resurse: resurse.length, lipsa, lipsesc, rev: v.rev };
}

/**
 * Pune resursele unui proiect adus (dintr-un fișier sau din cont) în bazele lor: imaginile, straturile reliefurilor cu
 * dalele lor (cele din aceeași listă) și rețelele modelelor 3D. Cele deja păstrate rămân.
 */
export async function punResursele(resurse: readonly ResursaCvs2[]): Promise<void> {
  const dale = new Map(resurse.filter((r) => r.fel === 'dala').map((r) => [r.amprenta, r.octeti]));
  const dec = new TextDecoder();
  for (const r of resurse) {
    if (r.fel === 'imagine') await pastreazaImaginea(new Uint8Array(r.octeti), r.tip, r.latimePx, r.inaltimePx);
    else if (r.fel === 'harta') {
      const text = dec.decode(r.octeti);
      const ale: Record<string, Uint8Array<ArrayBuffer>> = {};
      for (const a of new Set(daleDinText(text))) {
        const o = dale.get(a);
        if (o) ale[a] = new Uint8Array(o);
      }
      await pastreazaStrat({ text, amprenta: r.amprenta }, ale);
    } else if (r.fel === 'model') await pastreazaRetea(r.amprenta, new Uint8Array(r.octeti));
  }
}

/** Descarcă octeții ca fișier, cu numele dat. */
export function descarca(nume: string, octeti: Uint8Array<ArrayBuffer>): void {
  const adresa = URL.createObjectURL(new Blob([octeti], { type: 'application/zip' }));
  const a = document.createElement('a');
  a.href = adresa;
  a.download = nume;
  a.click();
  setTimeout(() => { URL.revokeObjectURL(adresa); }, 10_000);
}

/** Textul dezarhivat al unui gzip, oprit la `maxim` octeți; null dacă fluxul e stricat ori trece de limită. */
async function dinGzip(octeti: Uint8Array, maxim: number): Promise<Uint8Array | null> {
  const cititor = new Blob([new Uint8Array(octeti)]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
  const parti: Uint8Array[] = [];
  let n = 0;
  try {
    for (;;) {
      const { done, value } = await cititor.read();
      if (done) break;
      n += value.length;
      if (n > maxim) {
        await cititor.cancel();
        return null;
      }
      parti.push(value);
    }
  } catch {
    return null;
  }
  const out = new Uint8Array(n);
  let o = 0;
  for (const p of parti) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}

/**
 * Documentul simplu (JSON-ul canonic) sau comprimat cu gzip, cum îl atașează o raportare (ADR 0370 §3): intră în listă ca
 * proiect nou, cu numele fișierului, fără resurse. Ce nu e un obiect JSON nu e un fișier de proiect.
 */
async function deschideDocumentul(octeti: Uint8Array, gzip: boolean, fisier: string, prefix: string, acum: number): Promise<FisierDeschis> {
  const brut = gzip ? await dinGzip(octeti, LIMITE_CVS2.octetiFisier) : octeti;
  let text: string | null = null;
  try {
    text = brut ? new TextDecoder('utf-8', { fatal: true }).decode(brut) : null;
  } catch {
    // Octeți care nu sunt text: nu e un document.
  }
  if (text === null || !text.trimStart().startsWith('{')) return { ok: false, motiv: 'nu-e-arhiva' };
  const d = await documentDinText(text);
  if (!d.ok) return { ok: false, motiv: 'document', detaliu: d.motiv };
  const proiect = await proiectDinDocument(text, d.doc, numeDinFisier(fisier), prefix, acum);
  return { ok: true, proiect, faraResurse: false, lipsa: 0, fel: gzip ? 'gzip' : 'text', rev: d.doc.rev };
}

export type FisierDeschis =
  | {
    readonly ok: true; readonly proiect: ProiectListat; readonly faraResurse: boolean; readonly lipsa: number;
    /** Felul fișierului (doar arhiva se leagă de proiect, felia 15.C↑d) și versiunea documentului din el. */
    readonly fel: 'cvs2' | 'gzip' | 'text'; readonly rev: number;
  }
  | { readonly ok: false; readonly motiv: MotivCvs2 | 'document'; readonly detaliu?: string };

/**
 * Aduce un fișier `.cvs2` ca proiect nou. Întâi arhiva și ușa documentului (un refuz nu scrie nimic), apoi resursele în
 * bazele lor (cele deja păstrate rămân), apoi proiectul în listă, cu documentul din fișier ca primă versiune.
 */
export async function deschideFisier(octeti: Uint8Array, fisier: string, prefix: string, acum: number = Date.now()): Promise<FisierDeschis> {
  const fel = felFisier(octeti);
  if (fel !== 'cvs2') return deschideDocumentul(octeti, fel === 'gzip', fisier, prefix, acum);
  const f = await citesteCvs2(octeti, sha256);
  if (!f.ok) return f;
  const d = await documentDinText(f.document);
  if (!d.ok) return { ok: false, motiv: 'document', detaliu: d.motiv };
  await punResursele(f.resurse);
  const proiect = await proiectDinDocument(f.document, d.doc, f.manifest.nume, prefix, acum);
  return { ok: true, proiect, faraResurse: f.manifest.faraResurse, lipsa: f.lipsa.length, fel: 'cvs2', rev: d.doc.rev };
}

export type VersiuneDeschisa =
  | { readonly ok: true; readonly proiect: ProiectListat }
  | { readonly ok: false; readonly motiv: 'lipsa' | 'document'; readonly detaliu?: string };

/**
 * O versiune păstrată, adusă alături ca proiect nou (ADR 0370 §5): textul ei trece prin ușa proiectului salvat și intră în
 * listă cu numele dat, ca primă versiune a proiectului nou. Proiectul din care vine nu se atinge; resursele (imaginile,
 * reliefurile) stau în browser după amprentă, deci proiectul nou le folosește pe aceleași.
 */
export async function deschideVersiunea(id: string, rev: number, nume: string, prefix: string, acum: number = Date.now()): Promise<VersiuneDeschisa> {
  const text = await textVersiune(id, rev);
  if (text === null) return { ok: false, motiv: 'lipsa' };
  const d = await documentDinText(text);
  if (!d.ok) return { ok: false, motiv: 'document', detaliu: d.motiv };
  return { ok: true, proiect: await proiectDinDocument(text, d.doc, nume, prefix, acum) };
}
