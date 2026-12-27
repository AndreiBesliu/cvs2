/**
 * Proiectele în cont, partea pură a ferestrei „Proiectele” (ADR 0371 §1–§3, felia 15.C↑e-3): base64-ul părților, loturile
 * urcării (cel mult `CERERE_OCTETI` octeți pe cerere, cel puțin o parte) și ale coborârii (cel mult `PARTI_CERUTE`),
 * asamblarea fișierelor din părțile aduse și starea proiectului de aici față de cel din cont. Bazele din browser și
 * cererile sunt ale apelantului (`proiectCont.ts`).
 */
import {
  CERERE_OCTETI, marimeParte, PARTE_OCTETI, PARTI_CERUTE, partiFisier, ZILE_COS_CONT, type FisierProiect, type ParteCeruta,
  type ParteTrimisa, type ProiectInCont,
} from '../../shared/proiecteCont.ts';
import type { ResursaCvs2, ResursaManifest } from './fisierCvs2.ts';
import type { LegaturaCont } from './proiecteLista.ts';

export type { LegaturaCont } from './proiecteLista.ts';

/** Octeții în base64 (aceleași caractere ca `btoa`), pe bucăți, ca un fișier de câțiva MB să nu umple stiva. */
export function base64(o: Uint8Array): string {
  let s = '';
  for (let i = 0; i < o.length; i += 0x8000) s += String.fromCharCode(...o.subarray(i, i + 0x8000));
  return btoa(s);
}

/** Octeții unui text base64. */
export function dinBase64(s: string): Uint8Array<ArrayBuffer> {
  const b = atob(s);
  const o = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i += 1) o[i] = b.charCodeAt(i);
  return o;
}

/** O parte de trimis, fără octeți: fișierul, mărimea lui și numărul părții. */
export type ParteDeTrimis = { readonly sha256: string; readonly marime: number; readonly n: number };

/**
 * Loturile cererilor `trimite`: fiecare parte a fișierelor care lipsesc din cont, o dată, în ordinea lor; un lot adună părți
 * cât încap în `buget` octeți (ai părților, înaintea base64-ului) și are cel puțin una.
 */
export function planTrimite(lipsa: readonly FisierProiect[], buget: number = CERERE_OCTETI): ParteDeTrimis[][] {
  const loturi: ParteDeTrimis[][] = [];
  let lot: ParteDeTrimis[] = [], octeti = 0;
  for (const f of lipsa) {
    for (let n = 0; n < partiFisier(f.marime); n += 1) {
      const m = marimeParte(f.marime, n);
      if (lot.length > 0 && (octeti + m > buget || lot.length >= PARTI_CERUTE)) {
        loturi.push(lot);
        lot = [];
        octeti = 0;
      }
      lot.push({ sha256: f.sha256, marime: f.marime, n });
      octeti += m;
    }
  }
  if (lot.length > 0) loturi.push(lot);
  return loturi;
}

/** Partea `n` a unor octeți (fără copie). */
export const parteDin = (o: Uint8Array, n: number): Uint8Array => o.subarray(n * PARTE_OCTETI, n * PARTE_OCTETI + marimeParte(o.length, n));

/** Părțile fișierelor de adus, în ordine, în loturi de cel mult `max` (cât se poate cere deodată). */
export function planDescarca(fisiere: readonly FisierProiect[], max: number = PARTI_CERUTE): ParteCeruta[][] {
  const toate = fisiere.flatMap((f) => Array.from({ length: partiFisier(f.marime) }, (_, n) => ({ sha256: f.sha256, n })));
  const loturi: ParteCeruta[][] = [];
  for (let i = 0; i < toate.length; i += max) loturi.push(toate.slice(i, i + max));
  return loturi;
}

/**
 * Fișierele aduse din cont, refăcute din părți venite în orice ordine. O parte a unui fișier necerut, în afara lui, cu altă
 * mărime a fișierului sau cu octeți de altă lungime se refuză (amprenta fișierului întreg o judecă apelantul).
 */
export class Asamblare {
  readonly #fisiere = new Map<string, { readonly marime: number; readonly octeti: Uint8Array<ArrayBuffer>; readonly primite: Set<number> }>();
  readonly #ordine: readonly FisierProiect[];

  constructor(fisiere: readonly FisierProiect[]) {
    this.#ordine = fisiere;
    for (const f of fisiere) this.#fisiere.set(f.sha256, { marime: f.marime, octeti: new Uint8Array(f.marime), primite: new Set() });
  }

  primeste(p: ParteTrimisa): boolean {
    const f = this.#fisiere.get(p.sha256);
    if (!f || p.marime !== f.marime || !Number.isInteger(p.n) || p.n < 0 || p.n >= partiFisier(f.marime)) return false;
    let o: Uint8Array;
    try {
      o = dinBase64(p.date);
    } catch {
      return false;
    }
    if (o.length !== marimeParte(f.marime, p.n)) return false;
    f.octeti.set(o, p.n * PARTE_OCTETI);
    f.primite.add(p.n);
    return true;
  }

  /** Părțile încă neprimite, în ordinea fișierelor și a părților. */
  ramase(): ParteCeruta[] {
    const r: ParteCeruta[] = [];
    for (const x of this.#ordine) {
      const f = this.#fisiere.get(x.sha256);
      if (!f) continue;
      for (let n = 0; n < partiFisier(f.marime); n += 1) if (!f.primite.has(n)) r.push({ sha256: x.sha256, n });
    }
    return r;
  }

  /** Octeții fișierului, dacă toate părțile lui au venit. */
  fisier(sha256: string): Uint8Array<ArrayBuffer> | null {
    const f = this.#fisiere.get(sha256);
    return f && f.primite.size === partiFisier(f.marime) ? f.octeti : null;
  }
}

/** Rândurile din manifest ale resurselor `lipsesc` (amprentele, despărțite prin virgulă), doar ele. */
export function randuriDeAdus(randuri: readonly ResursaManifest[], lipsesc: string): ResursaManifest[] {
  const cerute = new Set(lipsesc.split(','));
  return randuri.filter((r) => cerute.has(r.amprenta));
}

/**
 * Aduce din manifest resursele lipsă. Dalele unei hărți lipsă se află abia din textul ei, deci vin într-a doua trecere,
 * doar ale ei (felia 3.Bv-4).
 */
export async function aduLipsurile(
  randuri: readonly ResursaManifest[], lipsesc: string,
  adu: (r: ResursaManifest[]) => Promise<ResursaCvs2[]>, dale: (text: string) => readonly string[],
): Promise<ResursaCvs2[]> {
  const prime = await adu(randuriDeAdus(randuri, lipsesc));
  // A doua trecere cere toate dalele hărților aduse, și pe cele comune pe care browserul le are: costă doar octeți, iar
  // fereastra nu știe aici care sunt. De nu „optimizat” fără lista lor: o hartă adusă fără dale ar fi goală.
  const ale = prime.flatMap((r) => (r.fel === 'harta' ? dale(new TextDecoder().decode(r.octeti)) : []));
  return ale.length === 0 ? prime : [...prime, ...await adu(randuriDeAdus(randuri, ale.join()))];
}

/**
 * Starea proiectului de aici față de cel din cont (cartonașul din fereastră): fără legătură; legat de alt cont decât cel
 * deschis; scos din cont (nu mai e în listă); în coșul contului; la zi; aici e o versiune nesalvată în cont; în cont e una
 * mai nouă decât cea adusă; amândouă (s-a lucrat și aici, și pe alt calculator). `ultimaRev`: ultima revizie a proiectului
 * în browser (null: niciuna).
 */
export type StareInCont = 'nelegat' | 'alt-cont' | 'lipsa' | 'in-cos' | 'la-zi' | 'aici-mai-nou' | 'cont-mai-nou' | 'ambele';

export function stareInCont(leg: LegaturaCont | undefined, uid: string | null, ultimaRev: number | null, inCont: ProiectInCont | undefined): StareInCont {
  if (!leg) return 'nelegat';
  if (leg.uid !== uid) return 'alt-cont';
  if (!inCont) return 'lipsa';
  if (inCont.stersLa !== null) return 'in-cos';
  const contNou = inCont.versiune > leg.versiune, aiciNou = ultimaRev !== null && ultimaRev > leg.rev;
  return contNou && aiciNou ? 'ambele' : contNou ? 'cont-mai-nou' : aiciNou ? 'aici-mai-nou' : 'la-zi';
}

const ZI_MS = 24 * 60 * 60 * 1000;

/**
 * Câte zile întregi se mai poate readuce un proiect din coșul contului (felia 15.C↑e-4): `ZILE_COS_CONT` de la ștergere,
 * rotunjite în sus, cel puțin 0 (atunci pleacă la curățarea de noapte).
 */
export const zileRamaseCont = (stersLa: number, acum: number): number => Math.max(0, Math.ceil((stersLa + ZILE_COS_CONT * ZI_MS - acum) / ZI_MS));
