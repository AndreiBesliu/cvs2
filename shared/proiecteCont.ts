import { MARGINI_SETARI, type SetariConturi } from './conturi.ts';

/**
 * Proiectele în cont (ADR 0371, felia 15.C↑e-1): contractul callable-ului `proiecte`, comun editorului și serverului.
 *
 * Un proiect din cont are versiuni (cel mult `VERSIUNI_IN_CONT`, cele mai noi). O versiune e **scheletul** ei (arhiva
 * `.cvs2` fără resurse: manifestul, documentul, miniatura) și **resursele** pe care le numește manifestul (imaginile de pe
 * foi, hărțile și dalele reliefurilor, rețelele modelelor), fiecare sub amprenta ei SHA-256. Scheletul și resursele sunt
 * „fișiere” ale contului: se țin **o singură dată pe cont**, oricâte versiuni și proiecte le numesc, deci o versiune nouă
 * urcă doar fișierele pe care contul nu le are.
 *
 * Drumul (ADR 0371 §3, varianta a): totul prin callable. Un fișier se taie în părți de cel mult `PARTE_OCTETI`; o cerere
 * duce sau aduce cel mult `CERERE_OCTETI` din părțile mai multor fișiere (dalele, mici și multe, merg câte zeci pe cerere).
 * Clientul nu atinge Storage și nu citește Firestore: serverul verifică dreptul, plafoanele și amprenta fiecărui fișier.
 *
 *  1. `incepe`: proiectul (sau unul nou), numele, versiunea văzută, scheletul și resursele versiunii; răspunsul spune ce
 *     fișiere lipsesc din cont, ori că în cont e o versiune mai nouă decât cea văzută (nimic nu se îmbină, ADR 0371 §1);
 *  2. `trimite`: părțile fișierelor care lipsesc, oricâte cereri;
 *  3. `incheie`: serverul verifică amprentele și pune versiunea, sub plafoane, pe versiunea văzută.
 *
 * Coborârea: `lista` (proiectele și versiunile lor), apoi `descarca` (părțile scheletului, apoi ale resurselor din
 * manifestul lui). Spațiul eliberat de versiunile ieșite din cele păstrate se întoarce la curățarea de noapte (ADR 0371
 * §2; felia 15.C↑e-2, cu coșul).
 *
 * Nu importă nimic din `src/` și nu intră în pornire.
 */

/** Proiectele contului: `conturi/{uid}/proiecte/{id}` (închise clientului: nicio regulă nu le deschide). */
export const COLECTIE_PROIECTE_CONT = 'proiecte';
/** Fișierele verificate ale contului, după amprentă: `conturi/{uid}/fisiereProiecte/{sha256}`. */
export const COLECTIE_FISIERE_PROIECTE = 'fisiereProiecte';
/** Urcările începute: `conturi/{uid}/urcariProiecte/{id}`. */
export const COLECTIE_URCARI_PROIECTE = 'urcariProiecte';
/** Spațiul folosit, numărul proiectelor și rata urcărilor: `conturi/{uid}/sincron/proiecte`. */
export const CALE_SINCRON_PROIECTE = { colectie: 'sincron', id: 'proiecte' } as const;
/**
 * Conturile pe care curățarea de noapte (15.C↑e-2) are de lucru, și de când: `curatareProiecte/{uid}`, cu `dupa` (ms). Le
 * scriu începerea (urcarea expiră), încheierea (o versiune ieșită din cele păstrate, un conflict), coșul (30 de zile) și
 * ștergerea de tot.
 */
export const COLECTIE_CURATARE_PROIECTE = 'curatareProiecte';
/** Un proiect șters din cont stă în coș atâtea zile, apoi pleacă singur (ADR 0371 §2, ca în browser). */
export const ZILE_COS_CONT = 30;
/** Prefixul fișierelor din Storage: `proiecte/{uid}/…` (închise clientului, ca tot Storage-ul aplicației). */
export const PREFIX_STORAGE_PROIECTE = 'proiecte';

/** O parte a unui fișier: cel mult 4 MiB (un fișier mai mic e o singură parte). */
export const PARTE_OCTETI = 4 * 1024 * 1024;
/** Octeții părților dintr-o cerere (`trimite`) sau dintr-un răspuns (`descarca`): în base64, ~8 MiB, sub plafonul cererii. */
export const CERERE_OCTETI = 6 * 1024 * 1024;
/** Plafoanele fixe (ADR 0371 §4; cele ale fișierului `.cvs2`). */
export const PROIECTE_IN_CONT = 200;
export const VERSIUNI_IN_CONT = 10;
export const FISIER_MAX_OCTETI = 128 * 1024 * 1024;
export const VERSIUNE_MAX_OCTETI = 1024 * 1024 * 1024;
export const RESURSE_PE_VERSIUNE = 50_000;
export const URCARI_PE_ORA = 60;
/** Urcările deschise deodată pe un cont (începute, neîncheiate și neexpirate); una nouă peste plafon o scoate pe cea mai veche. */
export const URCARI_DESCHISE = 3;
/** O urcare începută și neîncheiată expiră după o zi; fișierele ei rămase pleacă la curățarea de noapte. */
export const URCARE_VALABILA_MS = 24 * 60 * 60 * 1000;
/** Numele proiectului: cel mult atâtea caractere. */
export const NUME_MAX = 120;

/**
 * Spațiul unui cont (ADR 0371 §4, întrebarea 2a): 500 MB, setabil de owner din fila Setări a adminului (în `setari/conturi`,
 * câmpul de mai jos, cu setările conturilor: `SetariConturi`, `MARGINI_SETARI`).
 */
export const SPATIU_IMPLICIT_MB = 500;
export const CAMP_SPATIU = 'spatiuProiecteMb' satisfies keyof SetariConturi;
export const MARGINI_SPATIU_MB = MARGINI_SETARI.spatiuProiecteMb;
export const MB = 1024 * 1024;

/** Spațiul contului, în octeți, din documentul setărilor (lipsă sau în afara marginilor: implicitul). */
export function spatiuDin(setari: unknown): number {
  const v = typeof setari === 'object' && setari !== null ? (setari as Record<string, unknown>)[CAMP_SPATIU] : undefined;
  const mb = typeof v === 'number' && Number.isInteger(v) && v >= MARGINI_SPATIU_MB.min && v <= MARGINI_SPATIU_MB.max ? v : SPATIU_IMPLICIT_MB;
  return mb * MB;
}

/** Un fișier al unei versiuni: amprenta octeților (SHA-256, hex mic) și mărimea lor. */
export type FisierProiect = { readonly sha256: string; readonly marime: number };

/** Câte părți are un fișier de `marime` octeți (un fișier gol nu există: mărimea e cel puțin 1). */
export const partiFisier = (marime: number): number => Math.ceil(marime / PARTE_OCTETI);
/** Octeții părții `n` a unui fișier de `marime` octeți. */
export const marimeParte = (marime: number, n: number): number => Math.min(PARTE_OCTETI, marime - n * PARTE_OCTETI);

/** O versiune, pe scurt (lista): numărul, când a fost pusă, scheletul, câte resurse numește și octeții ei în total. */
export type VersiuneInCont = {
  readonly v: number; readonly la: number; readonly schelet: FisierProiect; readonly resurse: number; readonly marime: number;
};

/**
 * Un proiect din cont: numele, ultima versiune, cele păstrate (cea mai nouă întâi) și, dacă e în coș, când a fost șters
 * (pleacă singur după `ZILE_COS_CONT` zile).
 */
export type ProiectInCont = {
  readonly id: string; readonly nume: string; readonly versiune: number; readonly versiuni: readonly VersiuneInCont[];
  readonly stersLa: number | null;
};

/** Partea `n` a fișierului `sha256`, cu octeții ei în base64 (la `trimite`, ca și în răspunsul lui `descarca`). */
export type ParteTrimisa = { readonly sha256: string; readonly marime: number; readonly n: number; readonly date: string };
export type ParteCeruta = { readonly sha256: string; readonly n: number };

export type CerereProiecte =
  | { readonly actiune: 'lista' }
  | {
    readonly actiune: 'incepe'; readonly proiect: string | null; readonly nume: string; readonly vazuta: number;
    readonly schelet: FisierProiect; readonly resurse: readonly FisierProiect[];
  }
  | { readonly actiune: 'trimite'; readonly urcare: string; readonly parti: readonly ParteTrimisa[] }
  | { readonly actiune: 'incheie'; readonly urcare: string }
  | { readonly actiune: 'descarca'; readonly parti: readonly ParteCeruta[] }
  | { readonly actiune: 'sterge' | 'readu' | 'stergeDeTot'; readonly proiect: string };

/**
 * Lista: proiectele contului, spațiul folosit și cel al contului (octeți), iar `poateScrie` spune dacă planul are
 * capabilitatea `cloud` (fără ea, proiectele se văd și se aduc, dar nu se scriu: ADR 0371 §4).
 */
export type RaspunsListaProiecte = {
  readonly ok: true; readonly proiecte: readonly ProiectInCont[]; readonly folosit: number; readonly spatiu: number;
  readonly poateScrie: boolean;
};

/** În cont e altă versiune decât cea văzută: nimic nu s-a scris (omul alege, în fereastră, ce face). */
export type ConflictProiect = { readonly ok: true; readonly stare: 'conflict'; readonly versiune: number; readonly la: number };

/**
 * Urcarea începută: id-ul ei, proiectul (cel nou primește un id aici) și fișierele care lipsesc din cont (scheletul și
 * resursele, fiecare o dată), de trimis înainte de `incheie`.
 */
export type RaspunsIncepe =
  | { readonly ok: true; readonly stare: 'urca'; readonly urcare: string; readonly proiect: string; readonly lipsa: readonly FisierProiect[] }
  | ConflictProiect;

export type RaspunsTrimite = { readonly ok: true; readonly primite: number };

/** Versiunea pusă: numărul ei și spațiul folosit de acum; sau conflictul, dacă între timp s-a pus alta. */
export type RaspunsIncheie =
  | { readonly ok: true; readonly stare: 'pusa'; readonly proiect: string; readonly versiune: number; readonly folosit: number }
  | ConflictProiect;

/**
 * Părțile aduse, în ordinea cererii, cât încap în `CERERE_OCTETI` (cel puțin una): restul se cer din nou. Un fișier pe care
 * contul nu-l are (sau o parte în afara lui) refuză cererea întreagă.
 */
export type RaspunsDescarca = { readonly ok: true; readonly parti: readonly ParteTrimisa[] };

/**
 * Coșul (15.C↑e-2): `sterge` duce proiectul în coș (`stersLa`), `readu` îl scoate de acolo (sub plafonul proiectelor),
 * `stergeDeTot` îl scoate din cont (doar din coș). Spațiul fișierelor pe care nu le mai numește nimic se întoarce la
 * curățarea de noapte. Ștergerea nu cere capabilitatea `cloud` (omul își poate goli contul oricând); readucerea, da.
 */
export type RaspunsCos = { readonly ok: true; readonly proiect: string; readonly stersLa: number | null; readonly sters: boolean };
/** Câte părți se pot cere deodată la `descarca`. */
export const PARTI_CERUTE = 1000;
/** Cele mai multe părți într-o cerere `trimite`: editorul pune cel mult `PARTI_CERUTE`; marginea de peste e pentru un editor vechi. */
export const PARTI_TRIMISE_MAX = 5000;

const SHA = /^[0-9a-f]{64}$/;
const ID = /^[A-Za-z0-9_-]{1,64}$/;
export const esteSha = (x: unknown): x is string => typeof x === 'string' && SHA.test(x);
export const esteIdProiect = (x: unknown): x is string => typeof x === 'string' && ID.test(x) && !/^__.*__$/.test(x);
const intregPozitiv = (x: unknown): x is number => typeof x === 'number' && Number.isSafeInteger(x) && x > 0;
const versiuneBuna = (x: unknown): x is number => typeof x === 'number' && Number.isSafeInteger(x) && x >= 0;

function fisierDin(x: unknown): FisierProiect | null {
  if (typeof x !== 'object' || x === null) return null;
  const d = x as Record<string, unknown>;
  const sha256 = d['sha256'];
  const marime = d['marime'];
  return esteSha(sha256) && intregPozitiv(marime) && marime <= FISIER_MAX_OCTETI ? { sha256, marime } : null;
}

/** Numele, curățat de margini; gol sau prea lung: null. */
function numeDin(x: unknown): string | null {
  if (typeof x !== 'string') return null;
  const n = x.trim();
  return n.length > 0 && n.length <= NUME_MAX ? n : null;
}

/**
 * Cererea citită: forma, amprentele, mărimile, plafoanele unei versiuni (resursele distincte, nici scheletul printre ele,
 * octeții în total), ai unei cereri `trimite` / `descarca` (fără părți repetate, octeții sub `CERERE_OCTETI`). Octeții
 * părților îi decodează și îi judecă serverul. `null` dacă nu e bună.
 */
export function cerereProiecteDin(x: unknown): CerereProiecte | null {
  if (typeof x !== 'object' || x === null || Array.isArray(x)) return null;
  const d = x as Record<string, unknown>;
  const actiune = d['actiune'];
  if (actiune === 'lista') return { actiune };
  if (actiune === 'incepe') {
    const proiect = d['proiect'] ?? null;
    const nume = numeDin(d['nume']);
    const vazuta = d['vazuta'];
    const schelet = fisierDin(d['schelet']);
    const lista = d['resurse'];
    if ((proiect !== null && !esteIdProiect(proiect)) || nume === null || !versiuneBuna(vazuta) || !schelet) return null;
    if (proiect === null && vazuta !== 0) return null;
    if (!Array.isArray(lista) || lista.length > RESURSE_PE_VERSIUNE) return null;
    const vazute = new Set<string>([schelet.sha256]);
    const resurse: FisierProiect[] = [];
    let total = schelet.marime;
    for (const e of lista) {
      const f = fisierDin(e);
      if (!f || vazute.has(f.sha256)) return null;
      vazute.add(f.sha256);
      total += f.marime;
      resurse.push(f);
    }
    if (total > VERSIUNE_MAX_OCTETI) return null;
    return { actiune, proiect, nume, vazuta, schelet, resurse };
  }
  if (actiune === 'incheie') return esteIdProiect(d['urcare']) ? { actiune, urcare: d['urcare'] } : null;
  if (actiune === 'sterge' || actiune === 'readu' || actiune === 'stergeDeTot') {
    return esteIdProiect(d['proiect']) ? { actiune, proiect: d['proiect'] } : null;
  }
  if (actiune !== 'trimite' && actiune !== 'descarca') return null;
  const lista = d['parti'];
  if (!Array.isArray(lista) || lista.length === 0) return null;
  const vazute = new Set<string>();
  if (actiune === 'descarca') {
    const parti: ParteCeruta[] = [];
    for (const e of lista) {
      if (typeof e !== 'object' || e === null) return null;
      const p = e as Record<string, unknown>;
      const sha256 = p['sha256'];
      const n = p['n'];
      if (!esteSha(sha256) || !versiuneBuna(n) || n >= partiFisier(FISIER_MAX_OCTETI) || vazute.has(`${sha256}/${n}`)) return null;
      vazute.add(`${sha256}/${n}`);
      parti.push({ sha256, n });
    }
    return parti.length <= PARTI_CERUTE ? { actiune, parti } : null;
  }
  const urcare = d['urcare'];
  if (!esteIdProiect(urcare)) return null;
  const parti: ParteTrimisa[] = [];
  let octeti = 0;
  for (const e of lista) {
    if (typeof e !== 'object' || e === null) return null;
    const p = e as Record<string, unknown>;
    const sha256 = p['sha256'];
    const marime = p['marime'];
    const n = p['n'];
    const date = p['date'];
    if (!esteSha(sha256) || !intregPozitiv(marime) || marime > FISIER_MAX_OCTETI || !versiuneBuna(n) || n >= partiFisier(marime)) return null;
    if (typeof date !== 'string' || vazute.has(`${sha256}/${n}`)) return null;
    // Lungimea base64 a părții e cea a mărimii ei: altfel cererea nu e bună (octeții, cu amprenta, îi judecă serverul).
    if (date.length !== 4 * Math.ceil(marimeParte(marime, n) / 3)) return null;
    vazute.add(`${sha256}/${n}`);
    octeti += marimeParte(marime, n);
    parti.push({ sha256, marime, n, date });
  }
  return octeti <= CERERE_OCTETI && parti.length <= PARTI_TRIMISE_MAX ? { actiune, urcare, parti } : null;
}
