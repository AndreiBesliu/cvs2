/**
 * Setările barei (fereastra Setări › Bara, felia 3.Be): culorile de fundal ale categoriilor din extensia barei de sus
 * (cererea owner-ului din 30.11.2026: „elementele din submeniu sa poata avea culori pe fundal in functie de categorie […]
 * Ca sa fie usor de recunoscut. Asta vreau sa fie configurabil de catre user.”). Se țin în browser (`cncvs2.bara`), cu
 * versiunea lor; fără stocare, cât ține pagina. Sunt ale omului, nu ale proiectului.
 *
 * O categorie e un grup al extensiei, între două linii despărțitoare: alinierea; oglindirea și înclinarea; copierea și
 * offsetul; formele (booleanul, legarea căilor, gruparea); tăierea, conversia și cotele; verificarea; vederea 3D.
 */
import { useSyncExternalStore } from 'react';

/** Categoriile, în ordinea de pe ecran. */
export const CATEGORII_BARA = ['aliniere', 'oglindire', 'copiere', 'forme', 'taiere', 'verificare', 'vedere'] as const;
export type CategorieBara = (typeof CATEGORII_BARA)[number];

/** Paleta: nume, nu valori; nuanța fiecăreia o dă tema (`rigle.css`), deci arată bine și pe întuneric. */
export const CULORI_BARA = ['albastru', 'turcoaz', 'verde', 'galben', 'portocaliu', 'rosu', 'roz', 'violet', 'gri'] as const;
export type CuloareBara = (typeof CULORI_BARA)[number];

/** Cât de tare e fundalul. */
export const TARII_BARA = ['discreta', 'normala', 'puternica'] as const;
export type TarieBara = (typeof TARII_BARA)[number];

export type SetariBara = {
  /** Categoriile extensiei au fundal colorat. */
  readonly culori: boolean;
  readonly tarie: TarieBara;
  /** Culoarea fiecărei categorii; `fara`: categoria rămâne fără fundal. */
  readonly categorii: Readonly<Record<CategorieBara, CuloareBara | 'fara'>>;
};

export const SETARI_BARA_IMPLICITE: SetariBara = {
  culori: true,
  tarie: 'normala',
  categorii: { aliniere: 'albastru', oglindire: 'violet', copiere: 'verde', forme: 'portocaliu', taiere: 'rosu', verificare: 'galben', vedere: 'turcoaz' },
};
export const CHEIE_SETARI_BARA = 'cncvs2.bara';

const obiect = (x: unknown): Record<string, unknown> | null => (typeof x === 'object' && x !== null && !Array.isArray(x) ? (x as Record<string, unknown>) : null);
const din = <T extends string>(lista: readonly T[], x: unknown): x is T => typeof x === 'string' && (lista as readonly string[]).includes(x);

/**
 * Pură: setările din textul ținut în browser (sau null). Un text stricat ori de altă versiune dă implicitele; altfel fiecare
 * câmp se judecă singur (unul greșit își ia implicitul); o valoare se ține doar dacă e din lista ei.
 */
export function citesteSetariBara(text: string | null): SetariBara {
  let brut: unknown = null;
  try {
    brut = text === null ? null : JSON.parse(text);
  } catch {
    // Un text stricat: implicitele.
  }
  const o = obiect(brut);
  if (!o || o['v'] !== 1) return SETARI_BARA_IMPLICITE;
  const culori = o['culori'], tarie = o['tarie'], c = obiect(o['categorii']);
  const categorii = Object.fromEntries(CATEGORII_BARA.map((k) => {
    const x = c?.[k];
    return [k, x === 'fara' || din(CULORI_BARA, x) ? x : SETARI_BARA_IMPLICITE.categorii[k]];
  })) as Record<CategorieBara, CuloareBara | 'fara'>;
  return {
    culori: typeof culori === 'boolean' ? culori : SETARI_BARA_IMPLICITE.culori,
    tarie: din(TARII_BARA, tarie) ? tarie : SETARI_BARA_IMPLICITE.tarie,
    categorii,
  };
}

/** Pură: textul de ținut în browser (cu versiunea). */
export const textSetariBara = (s: SetariBara): string => JSON.stringify({ v: 1, culori: s.culori, tarie: s.tarie, categorii: s.categorii });

/** Pură: culoarea de fundal a unei categorii, sau null (culorile oprite, ori categoria fără culoare). */
export function culoareCategorie(s: SetariBara, c: CategorieBara): CuloareBara | null {
  const x = s.categorii[c];
  return s.culori && x !== 'fara' ? x : null;
}

/** Pură: setările sunt chiar cele implicite („Înapoi la implicit” n-are ce schimba). */
export const eImplicitBara = (s: SetariBara): boolean => textSetariBara(s) === textSetariBara(SETARI_BARA_IMPLICITE);

let acum: SetariBara | null = null;
let ascultFilele = false;
const ascultatori = new Set<() => void>();

/**
 * O schimbare din altă filă a aceluiași browser (felia 3.Bz, ca la cote, 10.4↑g-2): setările ei, pe loc, și aici (în Setări și
 * în bară). Altfel fila de aici ar ține în memorie setările vechi și, la schimbarea ei următoare (de pildă tăria), le-ar scrie
 * întregi peste cele noi (de pildă culoarea unei categorii). Cheia ștearsă sau stocarea golită (`key: null`) dau implicitele;
 * aceeași valoare nu redesenează nimic.
 */
function dinAltaFila(e: StorageEvent): void {
  if (e.key !== CHEIE_SETARI_BARA && e.key !== null) return;
  const nou = citesteSetariBara(e.key === null ? null : e.newValue);
  if (acum !== null && textSetariBara(nou) === textSetariBara(acum)) return;
  acum = nou;
  for (const f of ascultatori) f();
}

/** Ascultă filele celelalte de la prima citire sau scriere (o singură dată). */
function ascultaFilele(): void {
  if (ascultFilele || typeof window === 'undefined') return;
  ascultFilele = true;
  window.addEventListener('storage', dinAltaFila);
}

/** Setările de acum (citite din browser la prima cerere; fără stocare, implicitele). */
export function setariBara(): SetariBara {
  if (acum) return acum;
  ascultaFilele();
  let text: string | null = null;
  try {
    text = localStorage.getItem(CHEIE_SETARI_BARA);
  } catch {
    // Fără stocare: implicitele.
  }
  acum = citesteSetariBara(text);
  return acum;
}

/** Schimbă setările: pe loc pentru toți cei care le citesc, apoi în browser (fără stocare: cât ține pagina). */
export function schimbaSetariBara(s: SetariBara): void {
  ascultaFilele();
  acum = citesteSetariBara(textSetariBara(s));
  try {
    localStorage.setItem(CHEIE_SETARI_BARA, textSetariBara(acum));
  } catch {
    // Fără stocare: setarea ține doar cât pagina.
  }
  for (const f of ascultatori) f();
}

/** Ascultă schimbările setărilor barei; întoarce oprirea. */
export function ascultaSetariBara(f: () => void): () => void {
  ascultatori.add(f);
  return () => { ascultatori.delete(f); };
}

/** Setările, ca stare React: o schimbare din fereastra Setări se vede pe loc în bară. */
export function useSetariBara(): SetariBara {
  return useSyncExternalStore(ascultaSetariBara, setariBara, setariBara);
}
