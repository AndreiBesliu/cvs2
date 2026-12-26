/**
 * Proiectul legat de un fișier, în browser (ADR 0370 §4, felia 15.C↑d): ferestrele de fișiere ale browserului (File System
 * Access, doar în Chrome și Edge), scrierea arhivei în fișierul ales și Ctrl+S, care o scrie din nou acolo. Proiectul rămâne
 * în browser: fișierul e copia lui la zi. Regulile pure sunt în `legaturaFisier.ts`, baza legăturilor în `legaturiBaza.ts`.
 * Vine la cerere (cu fereastra „Proiectele” sau la primul Ctrl+S).
 */
import '../i18n/proiecte.ts';
import { mesajeGata } from '../i18n/laCerere.ts';
import { t } from '../i18n/t.ts';
import { citesteCvs2 } from './fisierCvs2.ts';
import { legaturaNoua, schimbatPeDisc } from './legaturaFisier.ts';
import { legatura, tineLegatura, type Legatura } from './legaturiBaza.ts';
import { pregatesteFisier, sha256, type FisierPregatit } from './proiectFisier.ts';

/** Mesajele ferestrei „Proiectele” (ADR 0086): ce spune bara de jos după Ctrl+S vine din ele. */
export const mesaje = mesajeGata();
mesaje.catch(() => undefined);

/** Ce are un mâner de fișier în Chrome și Edge peste tipurile standard: voia de scriere. */
interface CuVoie {
  queryPermission?: (o: { mode: 'readwrite' }) => Promise<PermissionState>;
  requestPermission?: (o: { mode: 'readwrite' }) => Promise<PermissionState>;
}
interface TipFisier { readonly description: string; readonly accept: Record<string, readonly string[]> }
interface CuFerestre {
  showSaveFilePicker?: (o: { suggestedName: string; types: readonly TipFisier[] }) => Promise<FileSystemFileHandle>;
  showOpenFilePicker?: (o: { multiple: false; types: readonly TipFisier[] }) => Promise<FileSystemFileHandle[]>;
}
const fereastra = (): CuFerestre => window as unknown as CuFerestre;

/** Browserul are ferestrele de fișiere (Chrome, Edge): altfel salvarea descarcă, iar deschiderea ia fișierul din pagină. */
export const areFerestre = (): boolean => typeof fereastra().showSaveFilePicker === 'function' && typeof fereastra().showOpenFilePicker === 'function';

/** Omul a închis fereastra de fișiere fără să aleagă: nu e o eroare. */
const renuntat = (e: unknown): boolean => e instanceof DOMException && e.name === 'AbortError';

/** Fișierul în care se salvează, ales de om; null dacă a renunțat. `descriere` e numele felului de fișier, în limba de acum. */
export async function alegeDeSalvat(numePropus: string, descriere: string): Promise<FileSystemFileHandle | null> {
  try {
    return await fereastra().showSaveFilePicker?.({ suggestedName: numePropus, types: [{ description: descriere, accept: { 'application/zip': ['.cvs2'] } }] }) ?? null;
  } catch (e) {
    if (renuntat(e)) return null;
    throw e;
  }
}

/** Fișierul de deschis, ales de om; null dacă a renunțat. */
export async function alegeDeDeschis(descriere: string): Promise<FileSystemFileHandle | null> {
  try {
    const alese = await fereastra().showOpenFilePicker?.({ multiple: false, types: [{ description: descriere, accept: { 'application/zip': ['.cvs2'], 'application/json': ['.json'], 'application/gzip': ['.gz'] } }] });
    return alese?.[0] ?? null;
  } catch (e) {
    if (renuntat(e)) return null;
    throw e;
  }
}

/**
 * Voia de a scrie în fișier. Browserul o ține pe sesiune: după o reîncărcare o cere din nou, iar cererea are nevoie de
 * gestul omului (tasta sau clicul de acum), deci se face înaintea oricărei alte așteptări lungi.
 */
async function areVoie(maner: FileSystemFileHandle): Promise<boolean> {
  const m = maner as FileSystemFileHandle & CuVoie;
  if (typeof m.queryPermission !== 'function') return true;
  if ((await m.queryPermission({ mode: 'readwrite' })) === 'granted') return true;
  return typeof m.requestPermission === 'function' && (await m.requestPermission({ mode: 'readwrite' })) === 'granted';
}

export type RezultatScriere =
  | { readonly ok: true; readonly fisier: string }
  | {
    /**
     * `nelegat`: proiectul n-are fișier; `gol`: n-are ce salva; `schimbat`: fișierul nu mai e cel lăsat de noi; `voie`: browserul
     * n-a dat voia; `lipsa`: din browser și din fișier lipsesc resurse (`lipsa` le numără), se întreabă; `prea-mare`: nu s-ar mai
     * deschide.
     */
    readonly ok: false; readonly motiv: 'nelegat' | 'gol' | 'schimbat' | 'voie' | 'scriere' | 'lipsa' | 'prea-mare'; readonly fisier: string;
    readonly detaliu?: string; readonly lipsa?: number;
  };

const motiv = (e: unknown): string => (e instanceof Error ? e.message : String(e));

/** Scrie octeții în fișier și ține legătura, cu ce a lăsat scrierea pe disc (clipa modificării, mărimea). */
async function scrie(id: string, maner: FileSystemFileHandle, octeti: Uint8Array<ArrayBuffer>, rev: number, faraResurse: boolean, lipsaStiuta = ''): Promise<RezultatScriere> {
  try {
    const w = await maner.createWritable();
    await w.write(octeti);
    await w.close();
    const dupa = await maner.getFile();
    await tineLegatura(legaturaNoua(id, maner, maner.name, faraResurse, { rev, la: Date.now(), modificat: dupa.lastModified, marime: dupa.size }, lipsaStiuta));
    return { ok: true, fisier: maner.name };
  } catch (e) {
    return { ok: false, motiv: 'scriere', fisier: maner.name, detaliu: motiv(e) };
  }
}

/** „Salvează ca fișier…”, cu fișierul ales de om: îl scrie și leagă proiectul de el (o legătură veche e înlocuită). */
export function scrieSiLeaga(id: string, maner: FileSystemFileHandle, f: FisierPregatit, faraResurse: boolean): Promise<RezultatScriere> {
  const octeti = faraResurse ? f.fara : f.cu;
  return octeti ? scrie(id, maner, octeti, f.rev, faraResurse, faraResurse ? '' : f.lipsesc) : Promise.resolve({ ok: false, motiv: 'prea-mare', fisier: maner.name });
}

/** Proiectul adus dintr-un fișier rămâne legat de el: în fișier e versiunea `rev`, cum a fost citită. */
export async function leagaDeschis(id: string, maner: FileSystemFileHandle, citit: File, rev: number, faraResurse: boolean): Promise<void> {
  await tineLegatura(legaturaNoua(id, maner, maner.name, faraResurse, { rev, la: Date.now(), modificat: citit.lastModified, marime: citit.size }));
}

export interface CumSeScrie {
  /** Scrie și peste un fișier schimbat pe disc (omul a ales „Scrie peste”). */
  readonly peste?: boolean;
  /** Scrie și fără resursele care nu se găsesc (omul a ales „Salvează fără ele”). */
  readonly faraCeLipseste?: boolean;
  /** Cu sau fără resurse (imagini, reliefuri, modele 3D); lipsă: ca ultima oară. */
  readonly faraResurse?: boolean;
}

/**
 * Ctrl+S: scrie proiectul în fișierul de care e legat. Întâi voia browserului (cât gestul omului e proaspăt), apoi salvarea
 * proiectului filei (`asteapta`), apoi arhiva din ultima versiune. Un fișier care nu mai e cel lăsat de ultima noastră scriere
 * nu se acoperă fără `peste`; unul care lipsește de pe disc se scrie din nou.
 */
export async function salveazaLegat(id: string, prefix: string, asteapta: () => Promise<unknown>, cum: CumSeScrie = {}): Promise<RezultatScriere> {
  const l: Legatura | null = await legatura(id);
  if (!l) return { ok: false, motiv: 'nelegat', fisier: '' };
  let voie = false;
  try {
    voie = await areVoie(l.maner);
  } catch (e) {
    return { ok: false, motiv: 'voie', fisier: l.fisier, detaliu: motiv(e) };
  }
  if (!voie) return { ok: false, motiv: 'voie', fisier: l.fisier };
  await asteapta().catch(() => undefined);
  let f = await pregatesteFisier(id, prefix);
  if (!f) return { ok: false, motiv: 'gol', fisier: l.fisier };
  let peDisc: File | null = null;
  try {
    peDisc = await l.maner.getFile();
  } catch {
    // Fișierul nu mai e acolo (șters, mutat): n-are ce acoperi, deci se scrie din nou.
  }
  if (cum.peste !== true && peDisc && schimbatPeDisc(l, peDisc)) return { ok: false, motiv: 'schimbat', fisier: l.fisier };
  const fara = cum.faraResurse ?? l.faraResurse;
  // Ce lipsește din browser se ia din fișierul legat (felia 3.Bv); ce nu e nici acolo se întreabă, nu se scrie pe tăcute.
  if (!fara && f.lipsa > 0 && peDisc) {
    const vechi = await citesteCvs2(new Uint8Array(await peDisc.arrayBuffer()), sha256);
    if (vechi.ok) f = (await pregatesteFisier(id, prefix, new Map(vechi.resurse.map((r) => [r.amprenta, r])))) ?? f;
  }
  const stiuta = fara ? '' : f.lipsesc;
  if (stiuta !== '' && cum.faraCeLipseste !== true && stiuta !== l.lipsaStiuta) return { ok: false, motiv: 'lipsa', fisier: l.fisier, lipsa: f.lipsa };
  const octeti = fara ? f.fara : f.cu;
  return octeti ? scrie(id, l.maner, octeti, f.rev, fara, stiuta) : { ok: false, motiv: 'prea-mare', fisier: l.fisier };
}

/** Ce face aplicația după Ctrl+S: ce spune bara de jos, ori ce i se cere ferestrei „Proiectele”. */
export interface DupaCtrlS {
  readonly cip: { readonly fel: 'ok' | 'refuz'; readonly text: string } | null;
  /**
   * `salveaza`: proiectul n-are fișier (sau n-are ce salva), deci panoul „Salvează ca fișier…”; `schimbat`: întrebarea fișierului
   * schimbat pe disc; `lipsa`: întrebarea resurselor care lipsesc.
   */
  readonly cerere: 'salveaza' | 'schimbat' | 'lipsa' | null;
}

/**
 * Ctrl+S, cap-coadă: scrierea în fișierul legat și ce urmează din ea. Scrierea pornește imediat (voia browserului are nevoie
 * de gestul proaspăt); textele barei de jos vin din mesajele ferestrei, așteptate abia la urmă.
 */
export async function laCtrlS(id: string, prefix: string, asteapta: () => Promise<unknown>): Promise<DupaCtrlS> {
  const r: RezultatScriere = await salveazaLegat(id, prefix, asteapta).catch((e: unknown) => ({ ok: false, motiv: 'scriere', fisier: '', detaliu: motiv(e) }) as const);
  if (!r.ok && r.motiv !== 'voie' && r.motiv !== 'scriere' && r.motiv !== 'prea-mare') return { cip: null, cerere: r.motiv === 'schimbat' || r.motiv === 'lipsa' ? r.motiv : 'salveaza' };
  await mesaje.catch(() => undefined);
  if (r.ok) return { cip: { fel: 'ok', text: t('proiecte.cip.salvat', { fisier: r.fisier }) }, cerere: null };
  return { cip: { fel: 'refuz', text: t(`proiecte.cip.${r.motiv === 'voie' || r.motiv === 'prea-mare' ? r.motiv : 'scriere'}`, { fisier: r.fisier, detaliu: r.detaliu ?? '' }) }, cerere: null };
}

