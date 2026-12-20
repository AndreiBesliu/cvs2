/**
 * Setările cotelor în cont (ADR 0330, întrebarea 14a, felia 10.4↑g) și, din 28.9↑e, „Mașina mea” (ADR 0295, alegerea 3b),
 * câte o legătură pe cheie, pe modelul bibliotecii de freze: setările din browser sunt mereu cele de lucru; o trecere citește ce e în cont și, după îmbinarea câmp cu câmp față de ultima versiune comună
 * (`preferinteSincron.ts`), pune aici ce a venit și trimite ce s-a schimbat aici, cu versiunea văzută. Un câmp schimbat
 * altfel aici și în cont e o ciocnire: rămâne ca aici și nu pleacă nimic până nu alege omul („Păstrează-le pe ale mele” /
 * „Ia-le pe cele din cont”, în Setări › Cotele sau › Mașina mea) sau până nu pune el însuși aceeași valoare ca în cont. Fără
 * capabilitatea `cloud`, fără rețea sau fără cont, setările rămân aici.
 *
 * Bucata aceasta vine la cerere: la deschiderea ferestrei Setări și la alegerea uneltei Cote, cu contul deschis, iar pentru
 * mașină și în fundal, din modulul editării, la câteva secunde după intrarea în cont (ca fereastra exportului de pe alt
 * calculator să pornească deja cu ea). Se trece atunci, după fiecare schimbare (2 s fără alta) cât e adusă, și la revenirea
 * rețelei; niciodată în pachetul de pornire. Cererile pleacă prin bucata contului (`PanouCont.tsx`): modulul ăsta n-are
 * Firebase.
 */
import { useSyncExternalStore } from 'react';
import type { CheiePreferinte, CererePreferinte, RaspunsCitestePreferinte, RaspunsScriePreferinte } from '../../shared/preferinte.ts';
import { setariAplicatieDin, type SetariAplicatie } from '../../shared/setariAplicatie.ts';
import { cuValorileDinCont, imbinaPreferinte, type Cale } from '../model/preferinteSincron.ts';
import type { Config } from './config.ts';
import { ascultaMasinaMea, MASINA_IMPLICITA, masinaDin, masinaMea, schimbaMasinaMea, textMasina } from './masinaMea.ts';
import { tinePragZoomCote } from './pragZoomCote.ts';
import { ascultaSetariCote, citesteSetariCote, schimbaSetariCote, setariCote, SETARI_IMPLICITE, textSetariCote } from './setariCote.ts';

/** O cerere către callable-ul `preferinte`; aruncă erorile clientului Firebase (cu `code`). */
export type ChemarePreferinte = (c: CererePreferinte) => Promise<RaspunsCitestePreferinte | RaspunsScriePreferinte>;

/**
 * Cum s-a încheiat trecerea: la zi; o ciocnire, de ales de om; doar citire (planul fără `cloud`); fără rețea; contul (altul
 * logat, ieșit, neconfirmat); altă eroare.
 */
export type FelSetari = 'la-zi' | 'ciocnire' | 'citire' | 'fara-retea' | 'cont' | 'eroare';

/** Ce ține browserul despre cont: versiunea și textul văzute ultima oară (baza îmbinării) și ciocnirea neîmpăcată. */
export type StarePreferinte = {
  readonly uid: string;
  readonly versiune: number;
  readonly baza: string;
  readonly ciocnire: { readonly versiune: number; readonly json: string; readonly cai: readonly Cale[] } | null;
};

/** Ce îi trebuie unei treceri (în aplicație, setările cotelor sau ale mașinii; în probe, un server și un browser închipuite). */
export type DepPreferinte = {
  readonly uid: string;
  readonly cheie: CheiePreferinte;
  readonly cheama: ChemarePreferinte;
  /** Setările de aici, ca text normalizat. */
  readonly aici: () => string;
  /** Pune aici un text (normalizat). */
  readonly pune: (text: string) => void;
  /** Textul normalizat al unui JSON (null: implicitele). */
  readonly normal: (json: string | null) => string;
  readonly stare: () => StarePreferinte | null;
  readonly tine: (s: StarePreferinte) => void;
  /**
   * Setările aplicației hotărâte de owner, venite cu citirea (felia 10.4↑l: pragul de zoom al cotelor), citite cu
   * îngăduință. Un server mai vechi nu le trimite: atunci nu se cheamă.
   */
  readonly aplicatie?: (s: SetariAplicatie) => void;
};

/** Felul unei erori a cererii (ca la biblioteca de freze). */
export function felEroareSetari(e: unknown): FelSetari {
  const cod = (e as { code?: unknown } | null)?.code;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return 'fara-retea';
  switch (cod) {
    case 'functions/unavailable': case 'functions/deadline-exceeded': case 'functions/cancelled': return 'fara-retea';
    case 'functions/permission-denied': return 'citire';
    case 'functions/unauthenticated': case 'functions/failed-precondition': case 'cont/altul': case 'cont/indisponibil': return 'cont';
    default:
      // Bucata contului n-a venit (fără rețea): importul cade cu o eroare de tip, fără cod.
      return cod === undefined && e instanceof TypeError ? 'fara-retea' : 'eroare';
  }
}

const obiectDin = (text: string): Record<string, unknown> => JSON.parse(text) as Record<string, unknown>;

/** O trecere: citește contul, îmbină, pune aici, scrie (de cel mult trei ori, cât contul se mai schimbă între timp). */
export async function treceSetarile(d: DepPreferinte): Promise<FelSetari> {
  try {
    const tinuta = d.stare();
    const st = tinuta?.uid === d.uid ? tinuta : null;
    let vb = st?.versiune ?? 0, baza = st?.baza ?? d.normal(null);
    let r = await d.cheama({ actiune: 'citeste', cheie: d.cheie }) as RaspunsCitestePreferinte;
    if (r.aplicatie !== undefined) d.aplicatie?.(setariAplicatieDin(r.aplicatie).setari);
    for (let runda = 0; runda < 3; runda++) {
      // O ciocnire ținută se socotește din nou: dacă omul a pus între timp, de mână, valoarea din cont, nu mai e ciocnire.
      const aici = d.aici();
      let deScris: string;
      if (r.versiune === vb) {
        if (aici === baza) return 'la-zi';
        deScris = aici;
      } else {
        const cont = d.normal(r.versiune === 0 ? null : r.json);
        const m = imbinaPreferinte(obiectDin(baza), obiectDin(aici), obiectDin(cont));
        const rez = d.normal(JSON.stringify(m.rezultat));
        if (rez !== aici) d.pune(rez);
        if (m.ciocniri.length > 0) {
          d.tine({ uid: d.uid, versiune: vb, baza, ciocnire: { versiune: r.versiune, json: cont, cai: m.ciocniri } });
          return 'ciocnire';
        }
        d.tine({ uid: d.uid, versiune: r.versiune, baza: cont, ciocnire: null });
        vb = r.versiune;
        baza = cont;
        if (rez === cont) return 'la-zi';
        deScris = rez;
      }
      if (!r.poateScrie) return 'citire';
      const w = await d.cheama({ actiune: 'scrie', cheie: d.cheie, vazuta: r.versiune, json: deScris }) as RaspunsScriePreferinte;
      if (w.stare === 'scrisa') {
        d.tine({ uid: d.uid, versiune: w.versiune, baza: deScris, ciocnire: null });
        return 'la-zi';
      }
      r = { ok: true, versiune: w.versiune, json: w.json, poateScrie: true };
    }
    return 'eroare';
  } catch (e) {
    return felEroareSetari(e);
  }
}

/**
 * Ciocnirea, la alegerea omului: „aici” păstrează setările de acum, „cont” ia valorile din cont pe câmpurile ciocnite. Baza
 * devine textul din cont, deci trecerea următoare trimite ce a rămas diferit.
 */
export function rezolvaCiocnireaSetarilor(d: Pick<DepPreferinte, 'uid' | 'aici' | 'pune' | 'normal' | 'stare' | 'tine'>, alegere: 'aici' | 'cont'): boolean {
  const st = d.stare();
  if (!st || st.uid !== d.uid || !st.ciocnire) return false;
  const aici = d.aici(), c = st.ciocnire;
  const rez = alegere === 'cont' ? d.normal(JSON.stringify(cuValorileDinCont(obiectDin(aici), obiectDin(c.json), c.cai))) : aici;
  if (rez !== aici) d.pune(rez);
  d.tine({ uid: d.uid, versiune: c.versiune, baza: c.json, ciocnire: null });
  return true;
}

/* ── Legăturile, câte una pe cheie ──────────────────────────────────────────────────────────────────────────────── */

/** Ce leagă o cheie de un depozit al browserului: cum îl citește și îl scrie, cum îl normalizează, cum îi ascultă schimbările. */
export type AdaptorPreferinte = {
  readonly cheie: CheiePreferinte;
  /** Unde ține browserul starea legăturii (baza îmbinării și ciocnirea neîmpăcată). */
  readonly cheieStare: string;
  /** Depozitul de aici, ca text normalizat. */
  readonly aici: () => string;
  /** Pune în depozit un text normalizat. */
  readonly pune: (text: string) => void;
  /** Textul normalizat al unui JSON (null: implicitele). */
  readonly normal: (json: string | null) => string;
  /** Ascultă schimbările depozitului (și cele venite din cont, pe care legătura le sare). */
  readonly asculta: (f: () => void) => void;
  readonly aplicatie?: (s: SetariAplicatie) => void;
};

/** Ce ține browserul despre setările cotelor din cont. */
export const CHEIE_STARE_COTE_CONT = 'cncvs2.cote.cont';
/** Ce ține browserul despre „Mașina mea” din cont. */
export const CHEIE_STARE_MASINA_CONT = 'cncvs2.masina.cont';

/** Pragul de zoom al cotelor (felia 10.4↑l) vine cu orice citire din cont. */
const aplicatie = (s: SetariAplicatie): void => { tinePragZoomCote(s.pragZoomCote); };

export const ADAPTOR_COTE: AdaptorPreferinte = {
  cheie: 'cote', cheieStare: CHEIE_STARE_COTE_CONT,
  aici: () => textSetariCote(setariCote()),
  pune: (text) => { schimbaSetariCote(citesteSetariCote(text)); },
  normal: (json) => textSetariCote(json === null ? SETARI_IMPLICITE : citesteSetariCote(json)),
  asculta: ascultaSetariCote,
  aplicatie,
};

/** „Mașina mea” (ADR 0295, felia 28.9↑e): un câmp stricat în cont ia implicita lui, unul necunoscut nu intră (`masinaDin`). */
export const ADAPTOR_MASINA: AdaptorPreferinte = {
  cheie: 'masina', cheieStare: CHEIE_STARE_MASINA_CONT,
  aici: () => textMasina(masinaMea()),
  pune: (text) => { schimbaMasinaMea(masinaDin(text)); },
  normal: (json) => textMasina(json === null ? MASINA_IMPLICITA : masinaDin(json)),
  asculta: (f) => { ascultaMasinaMea(f); },
  aplicatie,
};

function stareTinuta(cheie: string): StarePreferinte | null {
  try {
    const x: unknown = JSON.parse(localStorage.getItem(cheie) ?? 'null');
    if (typeof x !== 'object' || x === null) return null;
    const s = x as Record<string, unknown>;
    const c = s['ciocnire'] as Record<string, unknown> | null | undefined;
    const ciocnire = c && typeof c['versiune'] === 'number' && typeof c['json'] === 'string' && Array.isArray(c['cai'])
      ? { versiune: c['versiune'], json: c['json'], cai: (c['cai'] as unknown[]).filter((k): k is string[] => Array.isArray(k) && k.every((p) => typeof p === 'string')) }
      : null;
    return typeof s['uid'] === 'string' && typeof s['versiune'] === 'number' && typeof s['baza'] === 'string'
      ? { uid: s['uid'], versiune: s['versiune'], baza: s['baza'], ciocnire }
      : null;
  } catch {
    return null;
  }
}

/** Starea legăturii: se trece acum, cum s-a încheiat ultima trecere, câte câmpuri sunt în ciocnire. */
export type StareSetariCont = { readonly ruleaza: boolean; readonly ultima: FelSetari | null; readonly ciocniri: number };

/** O legătură: o leagă de contul deschis, alege la o ciocnire, își spune starea (ca stare React). */
export type LegaturaPreferinte = {
  /**
   * Leagă depozitul de contul deschis (`uid`, cu configurația aplicației) și pornește o trecere; fără cont sau fără
   * configurație, îl dezleagă (rămâne în browser). Aceeași legătură a doua oară pornește doar o trecere (felia 28.9↑e-2: la
   * deschiderea Setărilor, la unealta Cote), după cea care rulează, dacă rulează una.
   */
  readonly lega: (uid: string | null, config: Config | null) => void;
  /** Ciocnirea, la alegerea omului; apoi o trecere (pleacă ce a rămas diferit). */
  readonly alege: (alegere: 'aici' | 'cont') => void;
  readonly useStare: () => StareSetariCont;
};

function legatura(a: AdaptorPreferinte): LegaturaPreferinte {
  let legat: { readonly uid: string; readonly config: Config } | null = null;
  let stare: StareSetariCont = { ruleaza: false, ultima: null, ciocniri: 0 };
  let dinNou = false, aplic = false, ceas: ReturnType<typeof setTimeout> | null = null, ascultat = false;
  const ascultatori = new Set<() => void>();

  const puneStare = (s: StareSetariCont): void => {
    stare = s;
    for (const f of ascultatori) f();
  };
  const ciocniriTinute = (uid: string): number => {
    const s = stareTinuta(a.cheieStare);
    return s?.uid === uid ? s.ciocnire?.cai.length ?? 0 : 0;
  };
  const dep = (uid: string, config: Config): DepPreferinte => ({
    uid,
    cheie: a.cheie,
    cheama: (c) => import('./PanouCont.tsx').then((m) => m.cheamaPreferintele(config, uid, c)),
    aici: a.aici,
    pune: (text) => {
      aplic = true;
      try {
        a.pune(text);
      } finally {
        aplic = false;
      }
    },
    normal: a.normal,
    stare: () => stareTinuta(a.cheieStare),
    tine: (s) => {
      try {
        localStorage.setItem(a.cheieStare, JSON.stringify(s));
      } catch {
        // Fără stocare: baza ține doar cât pagina (trecerea următoare îmbină din nou față de implicite).
      }
    },
    ...(a.aplicatie ? { aplicatie: a.aplicatie } : {}),
  });

  /** Pornește o trecere acum (sau după cea care rulează). */
  function porneste(): void {
    const l = legat;
    if (!l) return;
    if (stare.ruleaza) { dinNou = true; return; }
    puneStare({ ...stare, ruleaza: true });
    void treceSetarile(dep(l.uid, l.config)).then((fel) => {
      if (legat !== l) return;
      puneStare({ ruleaza: false, ultima: fel, ciocniri: ciocniriTinute(l.uid) });
      if (dinNou) { dinNou = false; porneste(); }
    });
  }

  /** După o schimbare a depozitului (nu una venită din cont): o trecere la 2 s fără alta. */
  function programeaza(): void {
    if (aplic || !legat) return;
    if (ceas !== null) clearTimeout(ceas);
    ceas = setTimeout(() => { ceas = null; porneste(); }, 2000);
  }

  return {
    lega(uid, config) {
      if (!ascultat && typeof window !== 'undefined') {
        ascultat = true;
        a.asculta(programeaza);
        window.addEventListener('online', () => { porneste(); });
      }
      if (uid === null || config === null) {
        if (legat !== null) {
          legat = null;
          puneStare({ ruleaza: false, ultima: null, ciocniri: 0 });
        }
        return;
      }
      // Legată deja (de editare, de unealta Cote): o trecere acum, cum cer ADR 0295 (alegerea 2a) și 10.4↑g la deschiderea
      // Setărilor și la unealta Cote (felia 28.9↑e-2); altfel o schimbare venită în cont între timp n-ar ajunge aici.
      if (legat?.uid === uid && legat.config === config) { porneste(); return; }
      legat = { uid, config };
      puneStare({ ruleaza: false, ultima: null, ciocniri: ciocniriTinute(uid) });
      porneste();
    },
    alege(alegere) {
      const l = legat;
      if (!l) return;
      if (rezolvaCiocnireaSetarilor(dep(l.uid, l.config), alegere)) {
        puneStare({ ...stare, ciocniri: 0 });
        porneste();
      }
    },
    useStare() {
      return useSyncExternalStore((f) => { ascultatori.add(f); return () => { ascultatori.delete(f); }; }, () => stare, () => stare);
    },
  };
}

const cote = legatura(ADAPTOR_COTE);
const masina = legatura(ADAPTOR_MASINA);

/** Setările cotelor: leagă-le de contul deschis (chemată de fereastra Setări și de unealta Cote). */
export const legaSetarileCotelor = cote.lega;
/** Ciocnirea setărilor cotelor, la alegerea omului. */
export const alegeLaCiocnire = cote.alege;
/** Starea legăturii cotelor, ca stare React. */
export const useStareSetariCont = cote.useStare;

/** „Mașina mea”: leag-o de contul deschis (chemată de modulul editării, în fundal, și de fereastra Setări). */
export const legaMasinaMea = masina.lega;
/** Ciocnirea „Mașinii mele”, la alegerea omului. */
export const alegeLaCiocnireaMasinii = masina.alege;
/** Starea legăturii „Mașinii mele”, ca stare React. */
export const useStareMasinaCont = masina.useStare;
