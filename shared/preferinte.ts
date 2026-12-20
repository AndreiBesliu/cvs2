/**
 * Setările aplicației în cont (ADR 0330, întrebarea 14a, felia 10.4↑g): contractul callable-ului `preferinte`, comun
 * editorului și serverului. Fiecare grup de setări e un document `conturi/{uid}/preferinte/{cheie}`, cu textul lui JSON
 * (neatins de server: o versiune mai nouă a aplicației poate avea câmpuri pe care serverul nu le știe) și versiunea lui în
 * cont. Editorul nu citește Firestore: le cere și le scrie doar prin callable. Cheile: setările cotelor și, din 28.9↑e (ADR
 * 0295, alegerea 3b), „Mașina mea”, alegerile exportului care sunt ale mașinii.
 *
 * Din 10.4↑l, același callable duce și setările aplicației hotărâte de owner (`shared/setariAplicatie.ts`): citirea le
 * întoarce oricui are contul deschis, iar owner-ul le scrie cu acțiunea `aplicatie`.
 *
 * Nu importă nimic din `src/` și nu intră în pornire: îl aduce doar sincronizarea, la cerere.
 */
import { setariAplicatieCerute, type SetariAplicatie } from './setariAplicatie.ts';

export const COLECTIE_PREFERINTE = 'preferinte';
/** Grupurile de setări ținute în cont (un document fiecare). */
export const CHEI_PREFERINTE = ['cote', 'masina'] as const;
export type CheiePreferinte = (typeof CHEI_PREFERINTE)[number];
/**
 * Plafonul unui document, pe cheie: octeții JSON-ului, UTF-8. Setările cotelor au azi sub 2 kB. „Mașina mea” ține și `$$`-ul
 * lipit, de cel mult 20 000 de caractere (`LUNGIME_SETARI_MASINA`), pe care JSON-ul îl poate scrie cu până la 6 octeți pe
 * caracter (`\u0001`): orice „Mașină mea” bună încape în 128 KiB (proba din `test/unit/masinaMea.test.ts`).
 */
export const OCTETI_PREFERINTE: Readonly<Record<CheiePreferinte, number>> = { cote: 16384, masina: 131072 };

export type CererePreferinte =
  | { readonly actiune: 'citeste'; readonly cheie: CheiePreferinte }
  | { readonly actiune: 'scrie'; readonly cheie: CheiePreferinte; readonly vazuta: number; readonly json: string };
/** Setările aplicației, scrise de owner din `/admin`, pe versiunea văzută (o cerere a adminului, nu a editorului). */
export type CerereSetariAplicatie = { readonly actiune: 'aplicatie'; readonly setari: SetariAplicatie; readonly versiune: number };

/**
 * Ce e în cont: versiunea (0 = n-a fost scris niciodată) și JSON-ul (null la versiunea 0). `poateScrie`: planul are
 * capabilitatea `cloud`.
 */
export type RaspunsCitestePreferinte = {
  readonly ok: true;
  readonly versiune: number;
  readonly json: string | null;
  readonly poateScrie: boolean;
  /** Setările aplicației hotărâte de owner (felia 10.4↑l); un server mai vechi nu le trimite. */
  readonly aplicatie?: SetariAplicatie;
};

/** Scris (cu versiunea nouă) sau ciocnire: contul are altă versiune decât cea văzută, cu ce e acolo. */
export type RaspunsScriePreferinte =
  | { readonly ok: true; readonly stare: 'scrisa'; readonly versiune: number }
  | { readonly ok: true; readonly stare: 'conflict'; readonly versiune: number; readonly json: string | null };

/** Octeții UTF-8 ai unui text (ca în Firestore și în plafon). */
export function octetiPreferinte(s: string): number {
  return new TextEncoder().encode(s).length;
}

const esteCheie = (x: unknown): x is CheiePreferinte => typeof x === 'string' && (CHEI_PREFERINTE as readonly string[]).includes(x);
const versiuneBuna = (x: unknown): x is number => typeof x === 'number' && Number.isSafeInteger(x) && x >= 0;

/** JSON-ul unor setări, judecat pentru cont: un obiect, sub plafonul cheii. Conținutul îl judecă aplicația la citire. */
export function jsonPreferinteBun(json: unknown, cheie: CheiePreferinte): json is string {
  if (typeof json !== 'string' || octetiPreferinte(json) > OCTETI_PREFERINTE[cheie]) return false;
  try {
    const x: unknown = JSON.parse(json);
    return typeof x === 'object' && x !== null && !Array.isArray(x);
  } catch {
    return false;
  }
}

/** Cererea citită (forma, cheia, versiunea, JSON-ul); `null` dacă nu e bună. */
export function cererePreferinteDin(x: unknown): CererePreferinte | null {
  if (typeof x !== 'object' || x === null || Array.isArray(x)) return null;
  const d = x as Record<string, unknown>;
  const cheie = d['cheie'];
  if (!esteCheie(cheie)) return null;
  if (d['actiune'] === 'citeste') return { actiune: 'citeste', cheie };
  if (d['actiune'] !== 'scrie') return null;
  const vazuta = d['vazuta'], json = d['json'];
  return versiuneBuna(vazuta) && jsonPreferinteBun(json, cheie) ? { actiune: 'scrie', cheie, vazuta, json } : null;
}

/** Cererea owner-ului pentru setările aplicației (forma, setările între margini, versiunea văzută); `null` dacă nu e bună. */
export function cerereSetariAplicatieDin(x: unknown): CerereSetariAplicatie | null {
  if (typeof x !== 'object' || x === null || Array.isArray(x)) return null;
  const d = x as Record<string, unknown>;
  if (d['actiune'] !== 'aplicatie') return null;
  const setari = setariAplicatieCerute(d['setari']), versiune = d['versiune'];
  return setari && versiuneBuna(versiune) ? { actiune: 'aplicatie', setari, versiune } : null;
}
