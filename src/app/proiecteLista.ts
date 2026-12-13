/**
 * Lista proiectelor din browser (ADR 0370 §1, §6, felia 15.C↑a-2), partea pură: ce e un proiect în listă, numele lui,
 * numele liber, id-ul nou, lista refăcută din cheile versiunilor și ordinea din fereastră. Baza listei (IndexedDB
 * `cncvs2-proiecte-lista`) e în `proiecteBaza.ts`; fereastra, în `Proiectele.tsx`. Nimic de aici nu e în pornire.
 *
 * Lista e doar un catalog: versiunile proiectelor stau în `cncvs2-proiecte` (`proiectLocal.ts`), iar dacă lista lipsește
 * ori e stricată se reface din cheile lor (`refaLista`).
 */
import { esteIdProiect as esteIdCont } from '../../shared/proiecteCont.ts';
import { esteIdProiect } from './proiectFila.ts';

/** Numele unui proiect are cel mult atâtea caractere (numărate ca semne, nu ca unități UTF-16). */
export const NUME_MAXIM = 80;

/** Foaia activă a proiectului, pe scurt (ADR 0370 §1): ce spune cartonașul despre ea. Numele, doar cel scris de om. */
export interface FoaiePeScurt {
  readonly id: string;
  readonly nume?: string;
  /** Locul foii în lista foilor, de la 0. */
  readonly index: number;
  readonly latime: number;
  readonly inaltime: number;
  readonly grosime: number;
  /** Piesele puse pe foaie. */
  readonly piese: number;
  /** Foile proiectului. */
  readonly foi: number;
}

/** Miniatura unui proiect (un SVG, ca text) are cel mult atâtea caractere; un desen mai mare se arată pe cutii (`miniatura.ts`). */
export const MINIATURA_MAXIMA = 100_000;

export interface ProiectListat {
  readonly id: string;
  readonly nume: string;
  /** Când a fost făcut (ms de la epocă); null pentru un proiect de dinaintea listei. */
  readonly creat: number | null;
  /** Când a fost salvat ultima oară, cât se știe; null până la prima salvare văzută de listă. */
  readonly schimbat: number | null;
  /** Când a fost mutat în „Proiecte șterse” (ADR 0370 §8); lipsă: nu e șters. De acolo se poate readuce `ZILE_COS` zile. */
  readonly sters?: number | undefined;
  /** Foaia activă, pe scurt, și desenul ei (ADR 0370 §1), de la ultima salvare văzută; lipsă până atunci. */
  readonly foaie?: FoaiePeScurt | undefined;
  readonly miniatura?: string | undefined;
  /**
   * Legătura cu proiectul din cont (ADR 0371 §1, felia 15.C↑e-3), de la ultima salvare în cont sau aducere de acolo; lipsă:
   * proiectul e doar în browser. O copie (`duplica`) nu o ia.
   */
  readonly cont?: LegaturaCont | undefined;
}

/**
 * Legătura unui proiect din browser cu cel din cont: contul (uid-ul), id-ul proiectului acolo, versiunea din cont văzută la
 * ultima salvare sau aducere și revizia de aici scrisă atunci (cartonașul spune, din ele, cine e mai nou).
 */
export interface LegaturaCont {
  readonly uid: string;
  readonly id: string;
  readonly versiune: number;
  readonly rev: number;
}

/** Un proiect șters se poate readuce atâtea zile; apoi pleacă de tot, cu versiunile lui. */
export const ZILE_COS = 30;
const ZI_MS = 24 * 60 * 60 * 1000;

const CONTROL = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/;
const semne = (s: string): string[] => [...s];

/** Numele curat al unui proiect, sau null dacă textul nu e un nume: gol, prea lung ori cu caractere de control. */
export function numeCurat(text: string): string | null {
  if (CONTROL.test(text)) return null;
  const n = text.replace(/\s+/g, ' ').trim();
  return n === '' || semne(n).length > NUME_MAXIM ? null : n;
}

/** Două nume care diferă doar prin majuscule sau diacritice s-ar confunda în listă: se compară fără ele. */
const cheie = (nume: string): string => nume.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

const SUFIX = / \((\d+)\)$/;

/**
 * Numele dat, dacă nu-l poartă alt proiect; altfel cu „(2)”, „(3)”… la capăt, cel mai mic număr liber. Copia unei copii
 * nu adună paranteze („Raft (2)” dă „Raft (3)”), iar numele rămâne în `NUME_MAXIM`.
 */
export function numeLiber(nume: string, folosite: Iterable<string>): string {
  const ocupate = new Set([...folosite].map(cheie));
  if (!ocupate.has(cheie(nume))) return nume;
  const m = SUFIX.exec(nume);
  const baza = m ? nume.slice(0, m.index) : nume;
  for (let n = 2; ; n++) {
    const sufix = ` (${n})`;
    const candidat = semne(baza).slice(0, NUME_MAXIM - sufix.length).join('').trimEnd() + sufix;
    if (!ocupate.has(cheie(candidat))) return candidat;
  }
}

/** Numele unui proiect nou: `prefix N` (prefixul în limba de acum), cu cel mai mic N liber. */
export function numeNou(folosite: Iterable<string>, prefix: string): string {
  const ocupate = new Set([...folosite].map(cheie));
  for (let n = 1; ; n++) {
    const nume = `${prefix} ${n}`;
    if (!ocupate.has(cheie(nume))) return nume;
  }
}

/** Id-ul unui proiect nou: `p` și 12 cifre hexa din 6 octeți la întâmplare; unul deja folosit se sare. */
export function idProiectNou(existente: Iterable<string>, aleator: () => Uint8Array = () => crypto.getRandomValues(new Uint8Array(6))): string {
  const ocupate = new Set(existente);
  for (;;) {
    let id = 'p';
    for (const b of aleator().subarray(0, 6)) id += b.toString(16).padStart(2, '0');
    if (esteIdProiect(id) && !ocupate.has(id)) return id;
  }
}

const data = (x: unknown): boolean => x === null || (typeof x === 'number' && Number.isFinite(x));
const pozitiv = (x: unknown): boolean => typeof x === 'number' && Number.isFinite(x) && x > 0;
const numar = (x: unknown, minim: number): boolean => typeof x === 'number' && Number.isInteger(x) && x >= minim;

function esteLegaturaCont(x: unknown): x is LegaturaCont {
  if (typeof x !== 'object' || x === null) return false;
  const o = x as Record<string, unknown>;
  return typeof o['uid'] === 'string' && o['uid'] !== '' && o['uid'].length <= 128 && esteIdCont(o['id']) && numar(o['versiune'], 1) && numar(o['rev'], 0);
}

function esteFoaiePeScurt(x: unknown): x is FoaiePeScurt {
  if (typeof x !== 'object' || x === null) return false;
  const o = x as Record<string, unknown>;
  return typeof o['id'] === 'string' && (o['nume'] === undefined || typeof o['nume'] === 'string') && numar(o['index'], 0)
    && pozitiv(o['latime']) && pozitiv(o['inaltime']) && pozitiv(o['grosime']) && numar(o['piese'], 0) && numar(o['foi'], 1);
}

/** O înregistrare citită din baza listei are forma unui proiect: orice altceva se sare (și se reface din chei). */
export function esteProiectListat(x: unknown): x is ProiectListat {
  if (typeof x !== 'object' || x === null) return false;
  const o = x as Record<string, unknown>;
  return esteIdProiect(o['id']) && typeof o['nume'] === 'string' && numeCurat(o['nume']) === o['nume'] && data(o['creat']) && data(o['schimbat'])
    && (o['sters'] === undefined || (typeof o['sters'] === 'number' && Number.isFinite(o['sters'])))
    && (o['foaie'] === undefined || esteFoaiePeScurt(o['foaie']))
    && (o['miniatura'] === undefined || (typeof o['miniatura'] === 'string' && o['miniatura'] !== '' && o['miniatura'].length <= MINIATURA_MAXIMA))
    && (o['cont'] === undefined || esteLegaturaCont(o['cont']));
}

/**
 * Lista, completată din cheile versiunilor: un proiect care are versiuni, dar nu e în listă (browserul de dinaintea
 * listei; o listă pierdută), primește `prefix N`. Înregistrările de acum rămân neatinse, și cele fără nicio versiune (un
 * proiect făcut, în care încă nu s-a desenat). O cheie care nu e un id de proiect se sare.
 */
export function refaLista(lista: readonly ProiectListat[], idDinChei: Iterable<string>, prefix: string): ProiectListat[] {
  const stiute = new Set(lista.map((x) => x.id));
  const rez = [...lista];
  for (const id of [...new Set(idDinChei)].filter((k) => esteIdProiect(k) && !stiute.has(k)).sort()) {
    rez.push({ id, nume: numeNou(rez.map((x) => x.nume), prefix), creat: null, schimbat: null });
  }
  return rez;
}

/** Când a fost atins ultima oară un proiect, cât se știe: salvarea, altfel facerea lui. */
export const atins = (p: ProiectListat): number | null => p.schimbat ?? p.creat;

/** Ordinea din fereastră: întâi proiectul atins cel mai de curând (salvat sau abia făcut); cele fără dată la urmă, după nume. */
export function ordonate(lista: readonly ProiectListat[]): ProiectListat[] {
  return [...lista].sort((a, b) => {
    const ta = atins(a), tb = atins(b);
    if (ta !== tb) return ta === null ? 1 : tb === null ? -1 : tb - ta;
    const ka = cheie(a.nume), kb = cheie(b.nume);
    return ka < kb ? -1 : ka > kb ? 1 : 0;
  });
}

/** Proiectele din listă (neșterse): cele din fereastră, cele între care un nume trebuie să fie singur. */
export const active = (lista: readonly ProiectListat[]): ProiectListat[] => lista.filter((p) => p.sters === undefined);

/** „Proiecte șterse”: ultimul șters, întâi. */
export const sterse = (lista: readonly ProiectListat[]): ProiectListat[] =>
  lista.filter((p) => p.sters !== undefined).sort((a, b) => (b.sters ?? 0) - (a.sters ?? 0));

/** Câte zile mai poate fi readus un proiect șters (o zi începută se numără întreagă; cel mult `ZILE_COS`); null dacă nu e șters. */
export function zileRamase(p: ProiectListat, acum: number): number | null {
  if (p.sters === undefined) return null;
  return Math.min(ZILE_COS, Math.max(0, Math.ceil((p.sters + ZILE_COS * ZI_MS - acum) / ZI_MS)));
}

/** Id-urile proiectelor șterse de cel puțin `ZILE_COS` zile: pleacă de tot la curățarea de la pornire. */
export const deGolit = (lista: readonly ProiectListat[], acum: number): string[] =>
  lista.filter((p) => p.sters !== undefined && p.sters + ZILE_COS * ZI_MS <= acum).map((p) => p.id);


/**
 * Ce ține lista despre o versiune păstrată (ADR 0370 §5): când a fost scrisă și ce acțiune a scris-o (id-ul ei din
 * registru; numele îl dă fereastra, în limba de acum). O versiune scrisă înaintea feliei 15.C↑c n-are notă.
 */
export interface NotaVersiune {
  readonly la: number;
  readonly actiune: string | null;
}

const ID_ACTIUNE = /^[a-z0-9][a-z0-9.-]{0,79}$/;

/** Nota unei salvări. Un id care nu arată a id de acțiune nu se ține: versiunea rămâne doar cu data. */
export const notaVersiune = (la: number, actiune: string | null): NotaVersiune => ({ la, actiune: actiune !== null && ID_ACTIUNE.test(actiune) ? actiune : null });

/** O notă citită din bază are forma ei; orice altceva se sare. */
export function esteNotaVersiune(x: unknown): x is NotaVersiune {
  if (typeof x !== 'object' || x === null) return false;
  const o = x as Record<string, unknown>;
  return typeof o['la'] === 'number' && Number.isFinite(o['la']) && (o['actiune'] === null || (typeof o['actiune'] === 'string' && ID_ACTIUNE.test(o['actiune'])));
}

/** Un rând al versiunilor din fereastră. */
export interface RandVersiune {
  readonly rev: number;
  /** Când a fost scrisă și de ce acțiune, cât știe lista; null pentru o versiune fără notă. */
  readonly la: number | null;
  readonly actiune: string | null;
  /** Cea mai nouă: e ce are proiectul acum. */
  readonly curenta: boolean;
}

/**
 * Rândurile versiunilor păstrate ale unui proiect (reviziile din cheile lor), cea mai nouă întâi, fiecare cu nota ei. O
 * notă fără versiune (rămasă în urmă) nu face rând.
 */
export function randuriVersiuni(revizii: Iterable<number>, note: ReadonlyMap<number, NotaVersiune>): RandVersiune[] {
  const rev = [...new Set(revizii)].filter((r) => Number.isInteger(r) && r >= 0).sort((a, b) => b - a);
  return rev.map((r, i) => ({ rev: r, la: note.get(r)?.la ?? null, actiune: note.get(r)?.actiune ?? null, curenta: i === 0 }));
}

/** Notele care pleacă: cele mai vechi decât ultimele `pastrate` (versiunile lor au plecat și ele). */
export function noteDeSters(reviziiNote: Iterable<number>, pastrate: number): number[] {
  const rev = [...reviziiNote].sort((a, b) => a - b);
  return rev.slice(0, Math.max(0, rev.length - pastrate));
}

/** Numele cu un sufix („Raft (versiunea 12)”), în limita unui nume: numele se scurtează, sufixul rămâne întreg. */
export const numeIncaput = (nume: string, sufix: string): string => semne(nume).slice(0, Math.max(0, NUME_MAXIM - semne(sufix).length)).join('').trimEnd() + sufix;
