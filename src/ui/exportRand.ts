import '../i18n/export.ts';
import '../i18n/traseu.ts';
import { t, type CheieSimpla } from '../i18n/t.ts';
import {
  AVANS_IMPLICIT, latimeMinimaBanda, MARGINI_OPERATIE, motivCanelura, parcareBuna, PLONJARE_IMPLICITA, PUNTI_BANDA, SUB_FATA_DOPULUI, TURATIE_IMPLICITA,
  Z_SIGUR_IMPLICIT, zSigurBun, type Coborare, type Depasire, type IesireFoaie, type InceputFisier, type LaturaExport,
  type ParametriExport, type RezumatFoi, type RezumatJob, type SimulareExport, type CapeteCanelura, type FormaRampa, type NodCanelura,
  type ParametriCanelura, type Coliziune, type DecupareFaraUrechi, type LocOcolit, margineDopPreaMica, margineMinimaDopDecupat,
} from './actiuniExportTipuri.ts';
import { citesteNumar, citesteViteza } from './numar.ts';

/*
 * Rândul unei operații în fereastra exportului și ajutoarele lui pure (ADR 0290, felia 28.8↑f-3): tipurile, implicitele,
 * verificările câmpurilor. Stau aici, nu în `DialogExport.tsx`, ca fișa operației (`FisaOperatie.tsx`) să le ia fără ciclu.
 */

export type Latura = LaturaExport;
/** Sensul de tăiere (ADR 0027): urcare = materialul păstrat în dreapta sensului de mers, cu axul M3. */
export type Sens = 'urcare' | 'opozitie';
/** Direcția tăieturii pe linie (ADR 0092 §4): invers, sau cel mai scurt drum; lipsă = ca desenul. */
export type DirectieOperatie = 'invers' | 'scurt';
/**
 * Urechile (ADR 0028): câte pe buclă, lungimea palierului pe traseul frezei, grosimea punții de la fața de jos (mm). Cu
 * `mod: 'alese'` (ADR 0211), stau la locurile alese pe desen; `alese` e câte sunt alese în document (doar arătat, nu se scrie).
 * Cu `mod: 'lemn'` (ADR 0211, b), lucrarea le pune la export unde țin de lemnul foii; cu o regulă (c: `lungi`, `scurte`,
 * `mijloc`), pe laturile drepte ale drumului frezei.
 */
export type UrechiOperatie = {
  readonly numar: number; readonly latime: number; readonly grosime: number; readonly mod?: ModLocuriUrechi; readonly alese?: number;
};
/** Locurile urechilor care se scriu în document (ADR 0211); „la distanțe egale” e lipsa modului. */
export type ModLocuriUrechi = 'alese' | 'lemn' | 'lungi' | 'scurte' | 'mijloc';
/** Modurile la care „Câte, pe buclă” nu se scrie: la locuri alese e câte ai pus, la mijlocul laturilor, câte laturi sunt. */
export const faraNumar = (mod: ModLocuriUrechi | 'egale'): boolean => mod === 'alese' || mod === 'mijloc';
/** Rampa (ADR 0029): lungimea în plan pe care coboară o trecere (mm). */
export type RampaOperatie = { readonly lungime: number };
/** Intrările și ieșirile (ADR 0030): raza sfertului de cerc (mm). */
export type IntrariOperatie = { readonly raza: number };
/** Degajările colțurilor (ADR 0032): dog-bone sau T-bone. */
export type ColturiOperatie = { readonly tip: 'dog-bone' | 't-bone' };
/** Freza unei operații (ADR 0084): numărul (T) și diametrul; aceeași sculă = același număr și același diametru. */
/**
 * Freza unui rând (ADR 0084), cu forma ei (`FormaRand`): lipsă = plată; în V (ADR 0090, 0092), bila sau toroidala (ADR 0303).
 */
export type SculaOperatie = {
  readonly numar: number; readonly diametru: number; readonly forma?: FormaRand;
  /**
   * Freza din „Frezele mele” a rândului (ADR 0300 §4, felia 16.A↑b-3): numele, originea, valorile de lucru și tăișul ei, scrise
   * de Exportă lângă T, Ø și formă; `null` = scrisă de mână (originea pleacă din document); lipsă = rămâne cea din document.
   */
  readonly origine?: OrigineFreza | null;
  /**
   * Valorile de lucru scrise de mână (ADR 0291 §3, felia 28.8↑p), doar pe o freză fără origine din bibliotecă: scrise în
   * `scula.regim`; `null` = fără ele (câmpul pleacă); lipsă = rămân cele din document. Cu o origine, câștigă ale ei.
   */
  readonly regim?: ValoriLucru | null;
};
/** Turația (rot/min), avansul și plonjarea (mm/min) unei freze, ca în document (v27). */
export type ValoriLucru = { readonly turatie: number; readonly avans: number; readonly plonjare: number };
/**
 * Originea unei freze din „Frezele mele” (ADR 0300 §5): numele, id-ul și versiunea, valorile de lucru, tăișul și (ADR 0392 §1)
 * lungimea liberă și coada, dacă le are.
 */
export type OrigineFreza = {
  readonly nume: string; readonly biblioteca: { readonly id: string; readonly rev: number };
  readonly regim?: { readonly turatie: number; readonly avans: number; readonly plonjare: number };
  readonly tais?: number;
  readonly lungimeLibera?: number;
  readonly coada?: number;
};
/**
 * O freză din bibliotecă oferită unui rând (ADR 0300 §4): copia ei (T-ul preferat, Ø, forma, originea), pasul pe trecere și pasul
 * lateral al buzunarului (mm, din procentul frezei). Le dă aplicația, după felul și latura rândului (`frezePotrivite`).
 */
export type FrezaOferita = {
  readonly id: string; readonly nume: string; readonly scula: SculaOperatie & { readonly origine: OrigineFreza };
  readonly pas: number; readonly pasLateral: number;
  /** Setul pe material ale cărui valori le are (ADR 0305 §3), potrivit materialului foii; lipsă: valorile de lucru ale frezei. */
  readonly set?: string;
};
/** O freză a ferestrei, pentru numărul T (ADR 0114 §5): numărul, diametrul, forma și turația, dacă e știută. */
export type FrezaRand = { readonly numar: number; readonly diametru: number; readonly forma?: SculaOperatie['forma']; readonly turatie?: number };

/** Aceeași freză montată: aceeași formă (felul, unghiul, vârful, raza), același diametru și, unde amândouă o știu, aceeași turație. */
function aceeasiFrezaRand(a: FrezaRand, b: FrezaRand): boolean {
  return formeEgale(a.forma, b.forma) && Math.abs(a.diametru - b.diametru) < 1e-9
    && (a.turatie === undefined || b.turatie === undefined || a.turatie === b.turatie);
}

/**
 * Numărul T al frezei `f` pe un rând (regula rolurilor, ADR 0114 §5), printre celelalte freze ale ferestrei (`alte`): al ei, cât
 * nicio altă freză nu-l are (sau doar freze identice); altfel al unei freze identice; altfel cel mai mic liber.
 */
export function numarPentruRand(alte: readonly FrezaRand[], f: FrezaRand): number {
  const peNumar = alte.filter((a) => a.numar === f.numar);
  if (peNumar.every((a) => aceeasiFrezaRand(a, f))) return f.numar;
  const identica = alte.find((a) => aceeasiFrezaRand(a, f));
  if (identica) return identica.numar;
  const luate = new Set(alte.map((a) => a.numar));
  let k = 1;
  while (luate.has(k) && k < MARGINI_OPERATIE.numarScula) k++;
  return k;
}

/**
 * Locul unei freze pe rând (ADR 0300 §4, felia 16.A↑b-5): freza operației, a fundului plat, prima a dopului drept, a decupării
 * benzii, ori a `k`-a freză de rest a buzunarului, a fundului plat sau a dopului.
 */
export type UndeFreza = 'scula' | 'fund' | 'dop' | 'banda' | { readonly rest: 'buzunar' | 'fund' | 'dop'; readonly k: number };
/** O freză a unui rând al ferestrei: cheia rândului și locul ei. */
export type LocFreza = { readonly cheie: string; readonly unde: UndeFreza };

/**
 * Identitatea unei freze montate, pentru conflictele de T (ADR 0084): diametrul, apoi unghiul V cu vârful plat (ADR 0090, 0092;
 * vârful 0 e cel ascuțit), apoi bila (ADR 0312) sau toroidala cu raza colțului (ADR 0303). Valorile exacte: în motiv, freza apare
 * scrisă după limbă.
 */
export function cheieFreza(d: number, u: number | null, varf: number | null, bila = false, razaColt: number | null = null): string {
  if (bila) return `${String(d)} bila`;
  if (razaColt !== null) return `${String(d)} r${String(razaColt)}`;
  const v = u !== null && varf !== null && varf > 0 ? varf : null;
  return u !== null ? `${String(d)} V${String(u)}${v !== null ? ` t${String(v)}` : ''}` : String(d);
}

/**
 * Identitatea frezei pe T, cu turația (recenzia lui 16.A↑g-4): lucrarea refuză un T cu două turații (ADR 0300 §5), deci aceeași
 * freză (`cheie`, din `cheieFreza`) cu altă turație e altă freză pe același număr, iar „Dă-i T{n}” apare înainte de Exportă. Fără
 * turație, freza ia turația lucrării, cum o pune programul.
 */
export const cheieFrezaT = (cheie: string, turatie: number | undefined): string => `${cheie} n${String(turatie ?? TURATIE_IMPLICITA)}`;

/**
 * O freză a ferestrei, pentru conflictele de T: numărul, identitatea (`cheieFreza`) și locul ei pe un rând (din felia 18.1↑d-7, și
 * freza unei operații a reliefului, pe locul `scula` al rândului ei); fără loc, o freză pe care „Dă-i T{n}” n-o schimbă.
 */
export type FrezaT = { readonly numar: number; readonly cheie: string; readonly loc?: LocFreza };

/**
 * „Dă-i T{n}” (ADR 0291 §2a, felia 28.8↑j): numărul pe care îl ia freza `f`, ciocnită pe numărul ei, printre celelalte freze ale
 * ferestrei (`alte`). Regula rolurilor (`numarPentruRand`, ADR 0114 §5), fără numărul ciocnit: al unei freze identice, cât pe
 * numărul ei stau doar freze identice (deci mutarea nu face alt conflict); altfel cel mai mic liber. `null`: niciun număr liber.
 */
export function numarDupaConflict(alte: readonly FrezaT[], f: FrezaT): number | null {
  const curat = (n: number): boolean => alte.every((a) => a.numar !== n || a.cheie === f.cheie);
  const identica = alte.find((a) => a.cheie === f.cheie && a.numar !== f.numar && curat(a.numar));
  if (identica) return identica.numar;
  const luate = new Set(alte.map((a) => a.numar));
  for (let k = 1; k <= MARGINI_OPERATIE.numarScula; k++) if (k !== f.numar && !luate.has(k)) return k;
  return null;
}

/** Numărul T al locului `unde` al rândului, scris `n` (felia 28.8↑j); freza, originea și pașii rămân. */
export function cuNumarT(p: Rand, unde: UndeFreza, n: number, text: (x: number) => string = String): Partial<Rand> {
  const s = text(n);
  if (unde === 'scula') return { numarScula: s };
  if (unde === 'fund') return { numarSculaFund: s };
  if (unde === 'dop') return { numarSculaDop: s };
  if (unde === 'banda') return { numarSculaBanda: s };
  const camp = unde.rest === 'fund' ? 'restFund' : unde.rest === 'dop' ? 'restDop' : 'rest';
  const lista = p[camp];
  if (unde.k < 0 || unde.k >= lista.length) return {};
  return { [camp]: lista.map((r, i) => (i === unde.k ? { ...r, numar: s } : r)) };
}

const acelasiLoc = (a: UndeFreza, b: UndeFreza): boolean =>
  typeof a === 'string' || typeof b === 'string' ? a === b : a.rest === b.rest && a.k === b.k;

/**
 * Frezele ferestrei (ADR 0114 §5, pentru T-ul unei freze alese din bibliotecă), în ordinea rândurilor: pe fiecare, freza
 * operației, apoi, cu bifele lor, a fundului plat, a dopului, a decupării benzii și frezele de rest; fiecare cu turația
 * originii ei, dacă o are. Fără `fara` (freza pe care o înlocuim) și fără cele de necitit.
 */
export function frezeRanduri(randuri: Iterable<readonly [string, Rand]>, fara?: LocFreza): FrezaRand[] {
  const rez: FrezaRand[] = [];
  for (const [cheie, p] of randuri) {
    const pune = (unde: UndeFreza, n: string, d: string, origine: OrigineFreza | null | undefined, forma?: FrezaRand['forma'], mana?: number): void => {
      if (fara && fara.cheie === cheie && acelasiLoc(fara.unde, unde)) return;
      const numar = citesteNumar(n), diametru = citesteNumar(d), turatie = origine?.regim?.turatie ?? (origine ? undefined : mana);
      if (numar !== null && diametru !== null) rez.push({ numar, diametru, ...(forma ? { forma } : {}), ...(turatie !== undefined ? { turatie } : {}) });
    };
    // Turația scrisă de mână (felia 28.8↑p) e știută, ca a unei freze din bibliotecă.
    pune('scula', p.numarScula, p.diametruScula, p.origineScula, formaDinRand(p) ?? undefined, regimDinRand(p.regimMana)?.turatie);
    const fund = p.tip === 'vcarve' && p.fundPlat, dop = p.tip === 'buzunar' && p.incrustatieDreapta && p.frezaDop;
    if (fund) pune('fund', p.numarSculaFund, p.diametruSculaFund, p.origineFund);
    if (dop) pune('dop', p.numarSculaDop, p.diametruSculaDop, p.origineDop);
    if (p.tip === 'vcarve' && p.incrustatie && p.jurDop === 'banda' && p.decupareBanda && p.frezaBanda) {
      pune('banda', p.numarSculaBanda, p.diametruSculaBanda, p.origineBanda);
    }
    const liste: ReadonlyArray<readonly ['buzunar' | 'fund' | 'dop', readonly RandRest[]]> = [
      ['buzunar', p.tip === 'buzunar' ? p.rest : []], ['fund', fund ? p.restFund : []], ['dop', dop ? p.restDop : []],
    ];
    for (const [rest, lista] of liste) lista.forEach((r, k) => { pune({ rest, k }, r.numar, r.diametru, r.origine); });
  }
  return rez;
}

/**
 * Ce se schimbă pe rândul `p` când freza `f` din bibliotecă e aleasă pe locul `unde`, cu numărul T dat (regula rolurilor,
 * `numarPentruRand`): T-ul, Ø-ul și originea; la freza operației și forma și pasul pe trecere, iar la buzunar pasul lateral;
 * la fundul plat, la dop și la frezele de rest, pasul lateral (procentul frezei). Un loc care nu e pe rând nu schimbă nimic.
 */
export function cuFrezaAleasa(p: Rand, unde: UndeFreza, f: FrezaOferita, numar: number, text: (x: number) => string = String): Partial<Rand> {
  const s = f.scula, n = text(numar), d = text(s.diametru), pl = text(f.pasLateral), origine = s.origine;
  if (unde === 'scula') {
    return {
      numarScula: n, diametruScula: d, ...campuriForma(s.forma, text),
      pas: text(f.pas), ...(p.tip === 'buzunar' ? { pasLateral: pl } : {}), origineScula: origine,
    };
  }
  if (unde === 'fund') return { numarSculaFund: n, diametruSculaFund: d, pasLateralFund: pl, origineFund: origine };
  if (unde === 'dop') return { numarSculaDop: n, diametruSculaDop: d, pasLateralDop: pl, origineDop: origine };
  if (unde === 'banda') return { numarSculaBanda: n, diametruSculaBanda: d, origineBanda: origine };
  const camp = unde.rest === 'fund' ? 'restFund' : unde.rest === 'dop' ? 'restDop' : 'rest';
  const lista = p[camp];
  if (unde.k < 0 || unde.k >= lista.length) return {};
  return { [camp]: lista.map((r, i) => (i === unde.k ? { numar: n, diametru: d, pas: pl, origine } : r)) };
}

/**
 * Forma unei freze pe rând: în V, cu unghiul și vârful (ADR 0090, 0092; lipsă = ascuțit), bila (ADR 0312), toroidala, cu raza
 * colțului (ADR 0303), sau profilul desenat, cu punctele lui (ADR 0304); lipsă = plată.
 */
export type FormaRand =
  | { readonly tip: 'v'; readonly unghi: number; readonly varf?: number }
  | { readonly tip: 'bila' }
  | { readonly tip: 'toroidala'; readonly raza: number }
  // Profilul desenat (ADR 0304, felia 16.A↑f-3): silueta ca puncte (r, h); pe rând doar de citit, vine din bibliotecă.
  | { readonly tip: 'profil'; readonly puncte: readonly (readonly [number, number])[] };

/** Raza colțului cu care pornește o toroidală aleasă pe rând (ADR 0303, felia 16.A↑e-4), în mm. */
export const RAZA_COLT_IMPLICITA = 1;

/** Pasul la care „Frezele mele” țin punctele unei siluete desenate: `PAS_PUNCT` din model (0,0001 mm), scris aici fiindcă interfața nu-l importă. */
const PAS_SILUETA = 1e-4;
/** Cel mult atâtea puncte are o siluetă (`PUNCTE_MAXIM` din model). */
const PUNCTE_SILUETA = 200;
// Împărțit la 10 000, ca `rotunjit` din model: împărțirea dă exact numărul zecimal scris.
const rotunjitSilueta = (x: number): number => Math.round(x / PAS_SILUETA) / 1e4;

/**
 * Silueta ținută a unui profil (ADR 0304 §5, felia 16.A↑f-6): punctele cum le-ar ține „Frezele mele” într-o freză „Desenată”,
 * ca `puncteDesenate` din model (paza: `export.profilInapoi.test.ts`): rotunjite la 0,0001 mm, afară de raza capătului; un punct
 * al cărui r nu mai crește strict după rotunjire pleacă (afară de capăt), iar h nu scade. Null pentru o siluetă care nu se poate
 * ține așa (sub 2 sau peste 200 de puncte, valori care nu sunt numere, capătul la r ≤ 0).
 */
export function siluetaTinuta(puncte: readonly (readonly [number, number])[]): Array<[number, number]> | null {
  if (puncte.length < 2) return null;
  const R = puncte[puncte.length - 1]![0];
  if (!Number.isFinite(R) || !(R > 0)) return null;
  const rez: Array<[number, number]> = [[0, 0]];
  for (let i = 1; i < puncte.length; i++) {
    const ultim = i === puncte.length - 1;
    const r = ultim ? puncte[i]![0] : rotunjitSilueta(puncte[i]![0]), h = rotunjitSilueta(puncte[i]![1]);
    if (!Number.isFinite(r) || !Number.isFinite(h)) return null;
    while (ultim && rez.length > 1 && rez[rez.length - 1]![0] >= R) rez.pop();
    const [rl, hl] = rez[rez.length - 1]!;
    if (!ultim && !(r > rl)) continue;
    rez.push([ultim ? R : r, Math.max(h, hl)]);
  }
  return rez.length >= 2 && rez.length <= PUNCTE_SILUETA ? rez : null;
}

/**
 * Aceeași formă: același fel, cu același unghi și vârf (V), aceeași rază a colțului (toroidala) sau aceeași siluetă ținută
 * (profilul, felia 16.A↑f-6: o copie din proiect și freza „Desenată” pusă înapoi din ea diferă doar prin rotunjirea la 0,0001 mm,
 * deci sunt aceeași freză); lipsă = plată.
 */
export function formeEgale(a: FormaRand | undefined, b: FormaRand | undefined): boolean {
  const egal = (x: number, y: number): boolean => Math.abs(x - y) < 1e-9;
  if (a === undefined || b === undefined) return a === b;
  if (a.tip === 'v') return b.tip === 'v' && egal(a.unghi, b.unghi) && egal(a.varf ?? 0, b.varf ?? 0);
  if (a.tip === 'toroidala') return b.tip === 'toroidala' && egal(a.raza, b.raza);
  if (a.tip === 'profil') {
    if (b.tip !== 'profil') return false;
    const x = siluetaTinuta(a.puncte) ?? a.puncte, y = siluetaTinuta(b.puncte) ?? b.puncte;
    return x.length === y.length && x.every(([r, h], i) => egal(r, y[i]![0]) && egal(h, y[i]![1]));
  }
  return b.tip === 'bila';
}

/** Raza fundului plat al siluetei (cel mai mare r cu h = 0), ca `fundProfil` din model, scrisă aici fiindcă interfața nu-l importă. */
export function fundProfilRand(puncte: readonly (readonly [number, number])[]): number {
  let r0 = 0;
  for (const [r, h] of puncte) {
    if (h > 0) break;
    r0 = r;
  }
  return r0;
}

/** Înălțimea profilului (h la capăt), ca `inaltimeProfil` din model. */
export function inaltimeProfilRand(puncte: readonly (readonly [number, number])[]): number {
  return puncte[puncte.length - 1]?.[1] ?? 0;
}

/**
 * Profilul desenat pe rând (ADR 0304 §3, §4): pe linie (canelura, felia 16.A↑f-2) și pe o parte (marginea profilată, 16.A↑f-4),
 * cu fund plat, cu adâncimea cel mult înălțimea profilului și, deocamdată, fără urechi, degajări, intrări și despărțire. Aceeași
 * regulă ca `motivFormaPeOperatie` din model și ca refuzurile lucrării (o probă le compară); o adâncime de necitit nu se judecă
 * aici (își are greșeala pe câmp).
 */
export function profilPermis(p: Pick<Rand, 'tip' | 'latura' | 'formaScula' | 'profil' | 'adancime' | 'urechi' | 'colturi' | 'intrari' | 'despartire' | 'decupare3d'>): boolean {
  return motivProfilRand(p) === null;
}

/**
 * De ce nu merge profilul pe rând: `profil` (nu e un profil), `fund`, `adancime`, `optiuni` sau `decupare3d` (pe o decupare 3D,
 * ADR 0352: partea de sus a frezei ar intra în piesă); null dacă merge (sau nu e profil).
 */
export function motivProfilRand(
  p: Pick<Rand, 'tip' | 'latura' | 'formaScula' | 'profil' | 'adancime' | 'urechi' | 'colturi' | 'intrari' | 'despartire' | 'decupare3d'>,
): 'profil' | 'fund' | 'adancime' | 'optiuni' | 'decupare3d' | null {
  if (p.formaScula !== 'profil') return null;
  if (p.decupare3d === true) return 'decupare3d';
  // Teșirea (ADR 0306 §3, felia 16.B↑d-4): orice profil, cât adâncimea e cel mult înălțimea lui (lucrarea, la fel).
  if (p.tip === 'tesire') {
    const d = citesteNumar(p.adancime);
    return d !== null && d > inaltimeProfilRand(p.profil ?? []) + 1e-9 ? 'adancime' : null;
  }
  if (p.tip !== 'profil') return 'profil';
  if (p.latura === 'pe-linie') return null;
  const puncte = p.profil ?? [];
  if (!(fundProfilRand(puncte) > 0)) return 'fund';
  const d = citesteNumar(p.adancime);
  if (d !== null && d > inaltimeProfilRand(puncte) + 1e-9) return 'adancime';
  if (p.urechi || p.colturi !== '' || p.intrari || p.despartire) return 'optiuni';
  return null;
}

/**
 * Bila și toroidala pe rând (ADR 0303 §4): pe linie (canelura, felia 16.A↑e-3), în buzunar (16.A↑e-5), fără freze de rest și
 * fără incrustație cu pereți drepți, și pe o parte (16.A↑e-6), cu adâncimea cel puțin raza colțului (`razaColtRand`); plata și
 * V-ul, mereu (V-ul își are regula lui, `vPeLinie`). Aceeași regulă ca `motivFormaPeOperatie` din model (o probă le compară),
 * scrisă aici fiindcă interfața nu importă modelul. Pe o parte, o adâncime, un diametru sau o rază de necitit nu se judecă
 * aici: fiecare își are greșeala pe câmp.
 */
export function rotundaPermisa(p: Pick<Rand, 'tip' | 'latura' | 'formaScula' | 'rest' | 'incrustatieDreapta' | 'adancime' | 'diametruScula' | 'razaColt'>): boolean {
  if (p.formaScula !== 'bila' && p.formaScula !== 'toroidala') return true;
  // Teșirea (felia 16.B↑d-4): orice freză rotundă (silueta intră în cota pe inel); textura (felia 17.A↑d), la fel (raza tăieturii).
  if (p.tip === 'tesire' || p.tip === 'textura') return true;
  if (p.tip === 'profil') {
    if (p.latura === 'pe-linie') return true;
    const d = citesteNumar(p.adancime), rho = razaColtRand(p);
    return d === null || rho === null || d >= rho;
  }
  return p.tip === 'buzunar' && p.rest.length === 0 && !p.incrustatieDreapta;
}

/**
 * Raza colțului frezei rotunde a rândului (ADR 0303 §1): la bilă Ø / 2, la toroidală raza scrisă; null pentru plată și V, sau
 * cu un număr de necitit (ori nepozitiv).
 */
export function razaColtRand(p: Pick<Rand, 'formaScula' | 'diametruScula' | 'razaColt'>): number | null {
  const n = citesteNumar(p.formaScula === 'bila' ? p.diametruScula : p.formaScula === 'toroidala' ? p.razaColt : '');
  if (n === null || !(n > 0)) return null;
  return p.formaScula === 'bila' ? n / 2 : n;
}

/**
 * Forma frezei operației citită din rând (ADR 0303, felia 16.A↑e-4): `null` = plată; o formă; `undefined` = de necitit (un
 * unghi V sau o rază a colțului care nu e un număr, ori o rază ≤ 0). Vârful V de 0 (ascuțit) nu se scrie (ADR 0092).
 */
export function formaDinRand(p: Pick<Rand, 'formaScula' | 'unghiV' | 'varfV' | 'razaColt' | 'profil'>): FormaRand | null | undefined {
  if (p.formaScula === 'plata') return null;
  if (p.formaScula === 'bila') return { tip: 'bila' };
  if (p.formaScula === 'profil') return p.profil !== undefined && p.profil.length >= 2 ? { tip: 'profil', puncte: p.profil } : undefined;
  if (p.formaScula === 'toroidala') {
    const r = citesteNumar(p.razaColt);
    return r !== null && r > 0 ? { tip: 'toroidala', raza: r } : undefined;
  }
  const u = citesteNumar(p.unghiV), vf = citesteNumar(p.varfV);
  return u !== null ? { tip: 'v', unghi: u, ...(vf !== null && vf > 0 ? { varf: vf } : {}) } : undefined;
}

/**
 * Cât se retrage muchia de sus a marginii profilate la adâncimea d (ADR 0304 §4): r(d) − r(0), unde r(d) e prima distanță de axă la
 * care silueta ajunge la d. Copia lui `retragereMuchie` din model (`src/ui` nu-l importă; o probă le compară).
 */
export function retragereProfilRand(puncte: readonly (readonly [number, number])[], d: number): number {
  const r0 = fundProfilRand(puncte);
  for (let k = 0; k + 1 < puncte.length; k++) {
    const [ra, ha] = puncte[k]!, [rb, hb] = puncte[k + 1]!;
    if (hb >= d) return (ha >= d ? ra : ra + ((rb - ra) * (d - ha)) / (hb - ha)) - r0;
  }
  return (puncte[puncte.length - 1]?.[0] ?? 0) - r0;
}

/**
 * Limita decalării spre deșeu pe rând (ADR 0306 §5): retragerea muchiei la adâncimea rândului, r(d) − r(0); peste ea, freza rămâne
 * toată în deșeu. Cu o adâncime de necitit (care își are greșeala pe câmp), a înălțimii pline: R − r(0).
 */
export function limitaDeseuRand(p: Pick<Rand, 'profil' | 'diametruScula' | 'adancime'>): number {
  const puncte = p.profil ?? [], d = citesteNumar(p.adancime), R = citesteNumar(p.diametruScula);
  if (d !== null) return retragereProfilRand(puncte, d);
  return (R ?? 0) / 2 - fundProfilRand(puncte);
}

/** Rândul e o margine profilată (ADR 0304 §4): un profil pe o parte, cu freza profilată; doar aici are sens decalarea (16.B↑a). */
export function decalareAplicabila(p: Pick<Rand, 'tip' | 'latura' | 'formaScula'>): boolean {
  return p.tip === 'profil' && p.latura !== 'pe-linie' && p.formaScula === 'profil';
}

/**
 * De ce nu merge decalarea pe rând (ADR 0306 §5, felia 16.B↑a), ca refuzurile lucrării: `numar` (nu se citește), `piesa`
 * (spre piesă cât fundul plat al siluetei sau mai mult: centrul ar ajunge pe desen), `deseu` (spre deșeu cât retragerea muchiei
 * la adâncimea rândului sau mai mult, `limitaDeseuRand`: freza n-ar mai atinge piesa); null dacă merge sau dacă rândul nu e o
 * margine profilată (atunci nu se scrie).
 */
export function motivDecalareRand(p: Pick<Rand, 'tip' | 'latura' | 'formaScula' | 'profil' | 'diametruScula' | 'adancime' | 'decalare'>): 'numar' | 'piesa' | 'deseu' | null {
  if (!decalareAplicabila(p)) return null;
  const text = (p.decalare ?? '').trim();
  if (text === '') return null;
  const d = citesteNumar(text, true);
  if (d === null) return 'numar';
  if (d <= -fundProfilRand(p.profil ?? [])) return 'piesa';
  if (d >= limitaDeseuRand(p)) return 'deseu';
  return null;
}

/** Decalarea pe care o scrie Exportă (felia 16.B↑a): citită pe o margine profilată, fără 0 (lipsă = 0); altfel nimic. */
export function decalareDinRand(p: Pick<Rand, 'tip' | 'latura' | 'formaScula' | 'decalare'>): number | undefined {
  if (!decalareAplicabila(p)) return undefined;
  const d = citesteNumar((p.decalare ?? '').trim(), true);
  return d !== null && d !== 0 ? d : undefined;
}

/** Lungimea implicită a rampei canelurii (felia 16.B↑b), când omul alege un capăt în rampă: 10 mm. */
export const LUNGIME_CANELURA_IMPLICITA = 10;

/**
 * Rândul are capetele canelurii (ADR 0306 §1, felia 16.B↑b): un profil pe linie cu toate căile deschise (o buclă închisă n-are
 * capete); orice freză. În rest, grupul nu apare și nimic nu se scrie.
 */
export function caneluraAplicabila(p: Pick<Rand, 'tip' | 'latura' | 'caiDeschise'>): boolean {
  return p.tip === 'profil' && p.latura === 'pe-linie' && p.caiDeschise === true;
}

/**
 * De ce nu merg capetele în rampă pe rând (felia 16.B↑b), ca refuzurile lucrării: `lungime` (lungimea rampei nu se citește,
 * nu e pozitivă sau trece de plafonul laturii), `despartire` (cu despărțirea foii), `cale` (rampele trec de lungimea căii
 * rândului, `motivCanelura` din lucrare); null dacă merg, la capete drepte sau dacă rândul nu are capete.
 */
export function motivCaneluraRand(
  p: Pick<Rand, 'tip' | 'latura' | 'caiDeschise' | 'capete' | 'lungimeCanelura' | 'formaCanelura' | 'despartire' | 'lungimeCale'>,
): 'lungime' | 'despartire' | 'cale' | null {
  const capete = p.capete ?? 'drept';
  if (!caneluraAplicabila(p) || capete === 'drept') return null;
  if (capete !== 'fus' && !inMargini(p.lungimeCanelura ?? '', MARGINI_OPERATIE.lungimeRampa)) return 'lungime';
  if (p.despartire) return 'despartire';
  const c = caneluraDinRand(p);
  if (c !== undefined && p.lungimeCale !== undefined && motivCanelura(c, p.lungimeCale, false) !== null) return 'cale';
  return null;
}

/** Capetele pe care le scrie Exportă (felia 16.B↑b): drepte = nimic; la „fus”, fără lungime; forma lină, scrisă (lipsă = liniară). */
export function caneluraDinRand(p: Pick<Rand, 'tip' | 'latura' | 'caiDeschise' | 'capete' | 'lungimeCanelura' | 'formaCanelura'>): ParametriCanelura | undefined {
  const capete = p.capete ?? 'drept';
  if (!caneluraAplicabila(p) || capete === 'drept') return undefined;
  const L = capete === 'fus' ? null : citesteNumar((p.lungimeCanelura ?? '').trim());
  if (capete !== 'fus' && L === null) return undefined;
  return { capete, ...(L !== null ? { lungimeRampa: L } : {}), ...(p.formaCanelura === 'lin' ? { forma: 'lin' as const } : {}) };
}

/** Jocul și lungimea rampei implicite ale încrucișărilor împletite (felia 16.B↑c), când omul le pornește: 0,5 mm și 10 mm. */
export const JOC_INCRUCISARI_IMPLICIT = 0.5;
export const LUNGIME_INCRUCISARI_IMPLICITA = 10;

/**
 * Rândul poate avea încrucișările împletite (ADR 0306 §2, felia 16.B↑c): un profil pe linie, cu căi deschise sau închise (un
 * nod e adesea o singură cale închisă); orice freză. În rest, grupul nu apare și nimic nu se scrie.
 */
export function incrucisariAplicabile(p: Pick<Rand, 'tip' | 'latura'>): boolean {
  return p.tip === 'profil' && p.latura === 'pe-linie';
}

/**
 * De ce nu merg încrucișările pe rând (felia 16.B↑c), ca refuzurile lucrării care se judecă fără desen: `joc` (nu se citește
 * sau iese din [0, 50] mm), `lungime` (rampa nu se citește, nu e pozitivă sau trece de plafonul laturii), `rampa` (cu rampa
 * intrării), `despartire` (cu despărțirea foii), `urechi` (cu urechile bifate: lucrarea le refuză, ADR 0153); null dacă merg, sau
 * dacă rândul nu le are. Încrucișările pe desen (tangenta,
 * unghiul, cele prea apropiate) le judecă lucrarea, la Exportă.
 */
export function motivIncrucisariRand(
  p: Pick<Rand, 'tip' | 'latura' | 'incrucisari' | 'jocIncrucisari' | 'lungimeIncrucisari' | 'rampa' | 'despartire' | 'urechi'>,
): 'joc' | 'lungime' | 'rampa' | 'despartire' | 'urechi' | null {
  if (!incrucisariAplicabile(p) || p.incrucisari !== true) return null;
  const joc = citesteNumar((p.jocIncrucisari ?? '').trim());
  // Fără semn: un joc negativ nu se citește (null), iar unul prea lung pentru un număr finit trece de margine.
  if (joc === null || joc > MARGINI_OPERATIE.jocIncrucisari) return 'joc';
  if (!inMargini(p.lungimeIncrucisari ?? '', MARGINI_OPERATIE.lungimeRampa)) return 'lungime';
  if (p.rampa) return 'rampa';
  if (p.despartire) return 'despartire';
  if (p.urechi) return 'urechi';
  return null;
}

/** Încrucișările pe care le scrie Exportă (felia 16.B↑c): nebifate = nimic; forma lină, scrisă (lipsă = liniară). */
export function incrucisariDinRand(
  p: Pick<Rand, 'tip' | 'latura' | 'incrucisari' | 'jocIncrucisari' | 'lungimeIncrucisari' | 'formaIncrucisari'>,
): ParametriIncrucisariRand | undefined {
  if (!incrucisariAplicabile(p) || p.incrucisari !== true) return undefined;
  const joc = citesteNumar((p.jocIncrucisari ?? '').trim()), L = citesteNumar((p.lungimeIncrucisari ?? '').trim());
  if (joc === null || L === null) return undefined;
  return { joc, lungimeRampa: L, ...(p.formaIncrucisari === 'lin' ? { forma: 'lin' as const } : {}) };
}
/** Încrucișările unui rând, ca în document, fără inversări (acelea rămân ale documentului: le păstrează scrierea). */
export type ParametriIncrucisariRand = { readonly joc: number; readonly lungimeRampa: number; readonly forma?: FormaRampa };

/** Peretele teșirii (ADR 0306 §3), ca în document: V-ul cu unghiul inclus, sfertul de cerc, linia frântă (d, z). */
export type SectiuneTesireRand =
  | { readonly fel: 'v'; readonly unghi: number }
  | { readonly fel: 'rotund'; readonly raza: number; readonly spre: 'convex' | 'concav' }
  | { readonly fel: 'puncte'; readonly puncte: readonly (readonly [number, number])[] };
/** Perna teșirii (ADR 0306 §4), ca în document, fără cheile necunoscute (le păstrează scrierea). */
export type PernaRand = { readonly sens: 'ridicat' | 'adancit'; readonly inaltime: 'latime' | 'distanta'; readonly margine?: number };
/** Felul peretelui pe rând: în V, rotunjit (sfertul de cerc convex), scobit (concav), linia frântă (doar arătată). */
export type FelPereteRand = 'v' | 'convex' | 'concav' | 'puncte';
/** Peretele implicit al unei teșiri noi (ADR 0306 §3, ca rolul din Tăierea): V-ul de 90° inclus. */
export const UNGHI_PERETE_IMPLICIT = 90;

/**
 * Peretele pe care îl scrie Exportă (felia 16.B↑d-4), din câmpurile felului ales: V-ul cu unghiul în (0°, 180°), sfertul de cerc
 * cu raza pozitivă (cel mult cât adâncimea maximă a unei operații), linia frântă din punctele documentului; `null` = de necitit.
 */
export function sectiuneDinRand(p: Pick<Rand, 'perete' | 'unghiPerete' | 'razaPerete' | 'puncteTesire'>): SectiuneTesireRand | null {
  const fel = p.perete ?? 'v';
  if (fel === 'puncte') return p.puncteTesire && p.puncteTesire.length >= 2 ? { fel: 'puncte', puncte: p.puncteTesire } : null;
  if (fel === 'v') {
    const u = citesteNumar((p.unghiPerete ?? String(UNGHI_PERETE_IMPLICIT)).trim());
    return u !== null && u > 0 && u < 180 ? { fel: 'v', unghi: u } : null;
  }
  const r = citesteNumar((p.razaPerete ?? '').trim());
  return r !== null && r > 0 && r <= MARGINI_OPERATIE.adancime ? { fel: 'rotund', raza: r, spre: fel } : null;
}

/**
 * Câmpurile rândului din perna documentului (felia 16.B↑e-6): fără pernă, `fara` cu înălțimea pe lățime; marginea a pernei sau,
 * altfel, cea implicită a rolului din Tăierea (2·D rotunjit în sus la mm), ca o pernă aleasă acum să pornească de la ea.
 */
export function campuriPerna(p: { readonly sens: 'ridicat' | 'adancit'; readonly inaltime: 'latime' | 'distanta'; readonly margine?: number } | undefined,
  diametru: number, text: (x: number) => string = String): Pick<Rand, 'perna' | 'inaltimePerna' | 'marginePerna'> {
  return { perna: p?.sens ?? 'fara', inaltimePerna: p?.inaltime ?? 'latime', marginePerna: text(p?.margine ?? Math.ceil(2 * diametru)) };
}

/**
 * Perna scrisă de Exportă (felia 16.B↑e-6): null fără pernă; la ridicată, cu marginea (cerută, un număr cel puțin diametrul
 * frezei, când acela se citește); la adâncită, fără margine (nu schimbă nimic; scrierea o păstrează pe cea din document);
 * `undefined` când marginea ridicatei e greșită.
 */
export function pernaDinRand(p: Pick<Rand, 'perna' | 'inaltimePerna' | 'marginePerna' | 'diametruScula'>): PernaRand | null | undefined {
  if (!p.perna || p.perna === 'fara') return null;
  const inaltime = p.inaltimePerna ?? 'latime';
  if (p.perna === 'adancit') return { sens: 'adancit', inaltime };
  if (campuriPernaGresite(p).length > 0) return undefined;
  return { sens: 'ridicat', inaltime, margine: citesteNumar((p.marginePerna ?? '').trim())! };
}

/** Marginea pernei ridicate greșită (felia 16.B↑e-6): de necitit, cel mult 0 sau sub diametrul frezei (lucrarea ar refuza-o). */
export function campuriPernaGresite(p: Pick<Rand, 'perna' | 'marginePerna' | 'diametruScula'>): ReadonlyArray<'margine-perna'> {
  if (p.perna !== 'ridicat') return [];
  const m = citesteNumar((p.marginePerna ?? '').trim()), d = citesteNumar(p.diametruScula);
  return m === null || !(m > 0) || (d !== null && d > 0 && m < d) ? ['margine-perna'] : [];
}

/** Câmpurile peretelui greșite (felia 16.B↑d-4), doar ale felului ales: unghiul la V, raza la sfertul de cerc. */
export function campuriPereteGresite(p: Pick<Rand, 'perete' | 'unghiPerete' | 'razaPerete' | 'puncteTesire'>): ReadonlyArray<'unghi-perete' | 'raza-perete'> {
  const fel = p.perete ?? 'v';
  if (fel === 'puncte' || sectiuneDinRand(p) !== null) return [];
  return [fel === 'v' ? 'unghi-perete' : 'raza-perete'];
}

/**
 * Textura din freză pe rând (ADR 0307, felia 17.A↑d), ca în document: unghiul rândurilor, lungimile scobiturilor, suprapunerea,
 * adâncimea cea mai mică, sămânța, forma scobiturii și marginea. Distanța dintre rânduri e pasul lateral al rândului.
 */
export type TexturaRand = {
  readonly unghi: number; readonly lungimeMin: number; readonly lungimeMax: number; readonly suprapunere: number; readonly adancimeMin: number;
  readonly samanta: number; readonly forma: 'arc' | 'v'; readonly margine: 'inauntru' | 'centru';
};
type CampuriTexturaRand = Pick<Rand, 'unghiTextura' | 'lungimeMinTextura' | 'lungimeMaxTextura' | 'suprapunereTextura' | 'adancimeMinTextura'
  | 'formaTextura' | 'margineTextura' | 'samantaTextura'>;
/** Numele câmpurilor texturii (`data-camp`), în ordinea fișei. */
export type CampTextura = 'unghi-textura' | 'lungime-min-textura' | 'lungime-max-textura' | 'suprapunere-textura' | 'adancime-min-textura';

/** Valorile câmpurilor texturii, citite (null = de necitit sau în afara marginilor ușii), cu numele fiecăruia. */
function valoriTextura(p: CampuriTexturaRand): ReadonlyArray<readonly [CampTextura, number | null]> {
  const M = MARGINI_OPERATIE;
  // Unghiul are semn (ca în document și în Tăierea); restul, nu.
  const citit = (s: string | undefined, bun: (x: number) => boolean, semn = false): number | null => {
    const x = citesteNumar((s ?? '').trim(), semn);
    return x !== null && bun(x) ? x : null;
  };
  return [
    ['unghi-textura', citit(p.unghiTextura, (x) => Math.abs(x) <= M.unghiTextura, true)],
    ['lungime-min-textura', citit(p.lungimeMinTextura, (x) => x > 0 && x <= M.lungimeTextura)],
    ['lungime-max-textura', citit(p.lungimeMaxTextura, (x) => x > 0 && x <= M.lungimeTextura)],
    ['suprapunere-textura', citit(p.suprapunereTextura, (x) => x >= 0 && x <= M.lungimeTextura)],
    ['adancime-min-textura', citit(p.adancimeMinTextura, (x) => x > 0 && x <= M.adancimeMinTextura)],
  ];
}

/**
 * Textura pe care o scrie Exportă (felia 17.A↑d), din câmpurile rândului, în marginile ușii (potrivirea lor între ele și cu freza e
 * a lucrării, cu motivul ei); `null` = un câmp de necitit.
 */
export function texturaDinRand(p: CampuriTexturaRand): TexturaRand | null {
  const v = valoriTextura(p).map(([, x]) => x);
  if (v.some((x) => x === null)) return null;
  const [unghi, lungimeMin, lungimeMax, suprapunere, adancimeMin] = v as number[];
  return {
    unghi: unghi!, lungimeMin: lungimeMin!, lungimeMax: lungimeMax!, suprapunere: suprapunere!, adancimeMin: adancimeMin!, samanta: p.samantaTextura ?? 1,
    forma: p.formaTextura ?? 'arc', margine: p.margineTextura ?? 'inauntru',
  };
}

/**
 * Distanța dintre rândurile texturii, ca ușa documentului: peste 0, cel mult `MARGINI_OPERATIE.pasLateral` (raza plafonului de
 * freză, 50). Înainte primea până la 10 000, iar ușa refuza apoi cu motivul generic (recenzia 47550282349).
 */
export const pasLateralTexturaBun = (s: string): boolean => inMargini(s, MARGINI_OPERATIE.pasLateral);

/** Câmpurile texturii greșite (felia 17.A↑d), cu numele lor. */
export function campuriTexturaGresite(p: CampuriTexturaRand): readonly CampTextura[] {
  return valoriTextura(p).filter(([, x]) => x === null).map(([c]) => c);
}

/** Câmpurile rândului care scriu textura `x` (inversa lui `texturaDinRand`). */
export function campuriTextura(x: TexturaRand, text: (n: number) => string = String): CampuriTexturaRand {
  return {
    unghiTextura: text(x.unghi), lungimeMinTextura: text(x.lungimeMin), lungimeMaxTextura: text(x.lungimeMax), suprapunereTextura: text(x.suprapunere),
    adancimeMinTextura: text(x.adancimeMin), formaTextura: x.forma, margineTextura: x.margine, samantaTextura: x.samanta,
  };
}

/** Câmpurile rândului care scriu peretele `s` (inversa lui `sectiuneDinRand`); ale celuilalt fel rămân cum sunt. */
export function campuriPerete(s: SectiuneTesireRand, text: (x: number) => string = String): Partial<Pick<Rand, 'perete' | 'unghiPerete' | 'razaPerete' | 'puncteTesire'>> {
  if (s.fel === 'v') return { perete: 'v', unghiPerete: text(s.unghi) };
  if (s.fel === 'rotund') return { perete: s.spre, razaPerete: text(s.raza) };
  return { perete: 'puncte', puncteTesire: s.puncte };
}

/** Câmpurile rândului care scriu forma `f` (inversa lui `formaDinRand`); celelalte câmpuri ale formei rămân cum sunt. */
export function campuriForma(f: FormaRand | undefined, text: (x: number) => string = String): Partial<Pick<Rand, 'formaScula' | 'unghiV' | 'varfV' | 'razaColt' | 'profil'>> {
  if (f === undefined) return { formaScula: 'plata' };
  if (f.tip === 'bila') return { formaScula: 'bila' };
  if (f.tip === 'profil') return { formaScula: 'profil', profil: f.puncte };
  if (f.tip === 'toroidala') return { formaScula: 'toroidala', razaColt: text(f.raza) };
  return { formaScula: 'v', unghiV: text(f.unghi), varfV: text(f.varf ?? 0) };
}
/** O freză a unui rând, pentru nota bibliotecii (ADR 0300 §5, felia 16.A↑b-4): locul, originea, diametrul (ca text) și forma. */
export type LocFrezaRand = {
  readonly unde: UndeFreza; readonly origine: OrigineFreza | null; readonly diametru: string; readonly forma?: FormaRand;
  /** Valorile de lucru scrise de mână (felia 28.8↑p), doar pe freza operației fără origine: recunoașterea le cere egale. */
  readonly regim?: ValoriLucru;
};

/**
 * Frezele unui rând, cu originea lor (ADR 0300 §5, felia 16.A↑b-4): freza operației și, cu bifele lor, a fundului plat, a
 * dopului, a decupării benzii și frezele de rest, în ordinea frezelor ferestrei (`frezeRanduri`).
 */
export function locuriFreze(p: Rand): LocFrezaRand[] {
  const forma = formaDinRand(p);
  const regim = p.origineScula === null ? regimDinRand(p.regimMana) : null;
  const rez: LocFrezaRand[] = [{
    unde: 'scula', origine: p.origineScula, diametru: p.diametruScula, ...(forma ? { forma } : {}), ...(regim ? { regim } : {}),
  }];
  const fund = p.tip === 'vcarve' && p.fundPlat, dop = p.tip === 'buzunar' && p.incrustatieDreapta && p.frezaDop;
  if (fund) rez.push({ unde: 'fund', origine: p.origineFund, diametru: p.diametruSculaFund });
  if (dop) rez.push({ unde: 'dop', origine: p.origineDop, diametru: p.diametruSculaDop });
  if (p.tip === 'vcarve' && p.incrustatie && p.jurDop === 'banda' && p.decupareBanda && p.frezaBanda) {
    rez.push({ unde: 'banda', origine: p.origineBanda, diametru: p.diametruSculaBanda });
  }
  const liste: ReadonlyArray<readonly ['buzunar' | 'fund' | 'dop', readonly RandRest[]]> = [
    ['buzunar', p.tip === 'buzunar' ? p.rest : []], ['fund', fund ? p.restFund : []], ['dop', dop ? p.restDop : []],
  ];
  for (const [rest, lista] of liste) lista.forEach((r, k) => { rez.push({ unde: { rest, k }, origine: r.origine ?? null, diametru: r.diametru }); });
  return rez;
}

/** O valoare a frezei care diferă între proiect și bibliotecă (ADR 0300 §5): câmpul, valoarea de aici și cea din bibliotecă. */
export type DiferentaFreza = {
  readonly camp: 'nume' | 'diametru' | 'forma' | 'unghi' | 'varf' | 'raza' | 'silueta' | 'turatie' | 'avans' | 'plonjare' | 'tais'
    | 'lungimeLibera' | 'coada';
  readonly aici: number | string | null; readonly acolo: number | string | null;
};

/**
 * Ce diferă între copia frezei de pe rând și freza din bibliotecă (ADR 0300 §5): numele, diametrul, felul formei (plată, în V,
 * bilă, toroidală; ADR 0303), unghiul și vârful V-ului, raza colțului toroidalei, turația, avansul și plonjarea, tăișul. Numărul
 * T și pașii sunt ai rândului, nu ai frezei: nu se compară.
 */
export function diferenteFreza(loc: LocFrezaRand, f: FrezaOferita): DiferentaFreza[] {
  const o = loc.origine, s = f.scula, r = s.origine;
  const egal = (a: number | string | null, b: number | string | null): boolean =>
    typeof a === 'number' && typeof b === 'number' ? Math.abs(a - b) < 1e-9 : a === b;
  const rez: DiferentaFreza[] = [];
  const pune = (camp: DiferentaFreza['camp'], aici: number | string | null, acolo: number | string | null): void => {
    if (!egal(aici, acolo)) rez.push({ camp, aici, acolo });
  };
  pune('nume', o?.nume ?? null, r.nume);
  pune('diametru', citesteNumar(loc.diametru), s.diametru);
  const fel = (f: FormaRand | undefined): string => f?.tip ?? 'plata';
  const inV = (f: FormaRand | undefined) => (f?.tip === 'v' ? f : null);
  const razaColt = (f: FormaRand | undefined): number | null => (f?.tip === 'toroidala' ? f.raza : null);
  pune('forma', fel(loc.forma), fel(s.forma));
  // Unghiul și vârful compară doar două V-uri, raza doar două toroidale (altfel diferența e a felului).
  if (fel(loc.forma) === fel(s.forma)) {
    const a = inV(loc.forma), b = inV(s.forma);
    pune('unghi', a?.unghi ?? null, b?.unghi ?? null);
    pune('varf', a ? a.varf ?? 0 : null, b ? b.varf ?? 0 : null);
    pune('raza', razaColt(loc.forma), razaColt(s.forma));
    // Profilul desenat (ADR 0304): altă siluetă, spusă prin înălțimea ei (chiar egală: punctele diferă).
    const pa = loc.forma, pb = s.forma;
    if (pa?.tip === 'profil' && pb?.tip === 'profil' && !formeEgale(pa, pb)) {
      rez.push({ camp: 'silueta', aici: pa.puncte[pa.puncte.length - 1]![1], acolo: pb.puncte[pb.puncte.length - 1]![1] });
    }
  }
  pune('turatie', o?.regim?.turatie ?? null, r.regim?.turatie ?? null);
  pune('avans', o?.regim?.avans ?? null, r.regim?.avans ?? null);
  pune('plonjare', o?.regim?.plonjare ?? null, r.regim?.plonjare ?? null);
  pune('tais', o?.tais ?? null, r.tais ?? null);
  pune('lungimeLibera', o?.lungimeLibera ?? null, r.lungimeLibera ?? null);
  pune('coada', o?.coada ?? null, r.coada ?? null);
  return rez;
}

/**
 * Ce spune rândul despre freza lui față de bibliotecă (ADR 0300 §5): cu originea, freza ștearsă din bibliotecă, schimbată (cu
 * diferențele) sau la zi; fără origine, freza din bibliotecă cu același diametru și aceeași formă, dacă e (recunoașterea, ADR
 * 0114 §6: doar arătată, nu scrisă). `biblioteca` null = necitită încă: nimic de spus.
 */
export type StareOrigine =
  | { readonly fel: 'stearsa' } | { readonly fel: 'la-zi' }
  | { readonly fel: 'schimbata'; readonly freza: FrezaOferita; readonly diferente: readonly DiferentaFreza[] }
  | { readonly fel: 'recunoscuta'; readonly freza: FrezaOferita };

export function stareOrigine(loc: LocFrezaRand, biblioteca: readonly FrezaOferita[] | null): StareOrigine | null {
  if (biblioteca === null) return null;
  if (loc.origine) {
    const id = loc.origine.biblioteca.id, f = biblioteca.find((x) => x.id === id);
    if (!f) return { fel: 'stearsa' };
    const diferente = diferenteFreza(loc, f);
    return diferente.length === 0 ? { fel: 'la-zi' } : { fel: 'schimbata', freza: f, diferente };
  }
  const d = citesteNumar(loc.diametru);
  if (d === null) return null;
  // Cu valori de lucru scrise de mână (28.8↑p), freza din bibliotecă le cere egale (una fără ele taie cu cele ale lucrării).
  const aceleasiValori = (r: ValoriLucru | undefined): boolean => {
    if (!loc.regim) return true;
    const b = r ?? { turatie: TURATIE_IMPLICITA, avans: AVANS_IMPLICIT, plonjare: PLONJARE_IMPLICITA };
    return Math.abs(loc.regim.turatie - b.turatie) < 1e-9 && Math.abs(loc.regim.avans - b.avans) < 1e-9 && Math.abs(loc.regim.plonjare - b.plonjare) < 1e-9;
  };
  const f = biblioteca.find((x) => Math.abs(x.scula.diametru - d) < 1e-9 && formeEgale(loc.forma, x.scula.forma) && aceleasiValori(x.scula.origine.regim));
  return f ? { fel: 'recunoscuta', freza: f } : null;
}

/**
 * „Ia valorile noi” (ADR 0300 §5): pe locul `unde`, diametrul, forma (la freza operației) și originea frezei `f` din bibliotecă,
 * cu numele, versiunea, valorile de lucru și tăișul ei. Numărul T și pașii sunt ai rândului: rămân. Un loc care nu e pe rând
 * nu schimbă nimic.
 */
export function cuValorileNoi(p: Rand, unde: UndeFreza, f: FrezaOferita, text: (x: number) => string = String): Partial<Rand> {
  const s = f.scula, d = text(s.diametru), origine = s.origine;
  if (unde === 'scula') {
    // Aceeași siluetă ținută (felia 16.A↑f-6): punctele rândului rămân, deci Exportă scrie aceeași siluetă, octet cu octet.
    const acum = formaDinRand(p);
    const aceeasiSilueta = acum?.tip === 'profil' && s.forma?.tip === 'profil' && formeEgale(acum, s.forma);
    return { diametruScula: d, ...(aceeasiSilueta ? {} : campuriForma(s.forma, text)), origineScula: origine };
  }
  if (unde === 'fund') return { diametruSculaFund: d, origineFund: origine };
  if (unde === 'dop') return { diametruSculaDop: d, origineDop: origine };
  if (unde === 'banda') return { diametruSculaBanda: d, origineBanda: origine };
  const camp = unde.rest === 'fund' ? 'restFund' : unde.rest === 'dop' ? 'restDop' : 'rest';
  const lista = p[camp];
  if (unde.k < 0 || unde.k >= lista.length) return {};
  return { [camp]: lista.map((r, i) => (i === unde.k ? { ...r, diametru: d, origine } : r)) };
}

/**
 * Biblioteca văzută de rândul cu cheia dată: pe materialul foii lui (ADR 0305 §3, felia 16.A↑g-4; cu „Toate foile”, foile au
 * materiale diferite); null cât nu e citită.
 */
export type BibliotecaRand = (cheie: string) => readonly FrezaOferita[] | null;

/** Biblioteca văzută pe eticheta de material a unei foi (null: foaia fără etichetă), cum o dă aplicația (felia 16.A↑g-4). */
export type BibliotecaPeFoaie = (material: string | null) => readonly FrezaOferita[];

/**
 * Câte freze ale ferestrei (pe toate rândurile) vin din freza `id` a bibliotecii și diferă de ea, fiecare față de biblioteca
 * rândului ei: „Pe toate (N)” le schimbă deodată.
 */
export function cuAceeasiFreza(param: Readonly<Record<string, Rand>>, biblioteca: BibliotecaRand, id: string): number {
  let n = 0;
  for (const [k, p] of Object.entries(param)) {
    const b = biblioteca(k);
    for (const l of locuriFreze(p)) if (l.origine?.biblioteca.id === id && stareOrigine(l, b)?.fel === 'schimbata') n++;
  }
  return n;
}

/**
 * „Ia valorile noi” pe toate locurile rândurilor `chei` cu freza `f` din bibliotecă (ADR 0300 §5): fiecare rând ia freza din
 * biblioteca lui (pe materialul foii lui, felia 16.A↑g-4), nu copia arătată pe rândul pe care s-a apăsat; fără ea acolo,
 * `f`. T-ul și pașii rămân; celelalte rânduri, neatinse.
 */
export function cuValorileNoiPeToate(
  param: Readonly<Record<string, Rand>>, chei: ReadonlySet<string>, f: FrezaOferita, biblioteca: BibliotecaRand, text: (x: number) => string = String,
): Record<string, Rand> {
  const nou: Record<string, Rand> = { ...param };
  for (const [k, p] of Object.entries(param)) {
    if (!chei.has(k)) continue;
    const fk = biblioteca(k)?.find((x) => x.id === f.id) ?? f;
    let r = p;
    for (const l of locuriFreze(p)) if (l.origine?.biblioteca.id === f.id) r = { ...r, ...cuValorileNoi(r, l.unde, fk, text) };
    nou[k] = r;
  }
  return nou;
}

/**
 * Copia unei freze de pe rând, de pus înapoi în bibliotecă (ADR 0300 §5, felia 16.A↑b-6): id-ul și versiunea originii,
 * numele, T-ul, diametrul, forma, valorile de lucru și tăișul, plus pasul pe trecere al rândului și pasul lateral al locului
 * ei (mm; null: de necitit sau fără pas lateral). Aplicația face din ea freza bibliotecii.
 */
export type CopieRand = {
  readonly id: string; readonly rev: number; readonly nume: string; readonly numar: number; readonly diametru: number;
  /** Forma copiei; un profil (16.A↑f-6) ține punctele siluetei, iar aplicația îl pune înapoi ca freză „Desenată”. */
  readonly forma?: FormaRand;
  readonly regim?: { readonly turatie: number; readonly avans: number; readonly plonjare: number };
  readonly tais?: number;
  readonly lungimeLibera?: number;
  readonly coada?: number;
  readonly pas: number | null; readonly pasLateral: number | null;
};

/**
 * Cum s-a încheiat „Pune-o înapoi în bibliotecă” (felia 16.A↑b-6): freza pusă înapoi, ca o oferă aplicația, sau motivul
 * refuzului (biblioteca plină, a unei versiuni mai noi, valorile în afara marginilor ei, id-ul încă acolo, o scriere căzută).
 */
export type RezultatInapoi =
  | { readonly ok: true; readonly freza: FrezaOferita }
  | { readonly ok: false; readonly motiv: 'plina' | 'versiune' | 'valori' | 'exista' | 'eroare' };

/**
 * Copia frezei de pe locul `unde` al rândului; null fără origine, pe un loc care nu e pe rând sau cu T-ul ori Ø de necitit. Un
 * profil se copiază cu punctele lui (felia 16.A↑f-6).
 */
export function copieDeReadus(p: Rand, unde: UndeFreza): CopieRand | null {
  const loc = locuriFreze(p).find((l) => acelasiLoc(l.unde, unde));
  const o = loc?.origine;
  if (!loc || !o) return null;
  const numarText = unde === 'scula' ? p.numarScula : unde === 'fund' ? p.numarSculaFund : unde === 'dop' ? p.numarSculaDop
    : unde === 'banda' ? p.numarSculaBanda : (unde.rest === 'fund' ? p.restFund : unde.rest === 'dop' ? p.restDop : p.rest)[unde.k]?.numar;
  const pasLateralText = unde === 'scula' ? (p.tip === 'buzunar' ? p.pasLateral : null) : unde === 'fund' ? p.pasLateralFund
    : unde === 'dop' ? p.pasLateralDop : unde === 'banda' ? null
      : (unde.rest === 'fund' ? p.restFund : unde.rest === 'dop' ? p.restDop : p.rest)[unde.k]?.pas ?? null;
  const numar = numarText === undefined ? null : citesteNumar(numarText), diametru = citesteNumar(loc.diametru);
  if (numar === null || diametru === null) return null;
  return {
    id: o.biblioteca.id, rev: o.biblioteca.rev, nume: o.nume, numar, diametru, ...(loc.forma ? { forma: loc.forma } : {}),
    ...(o.regim ? { regim: o.regim } : {}), ...(o.tais !== undefined ? { tais: o.tais } : {}),
    ...(o.lungimeLibera !== undefined ? { lungimeLibera: o.lungimeLibera } : {}), ...(o.coada !== undefined ? { coada: o.coada } : {}),
    pas: citesteNumar(p.pas), pasLateral: pasLateralText === null ? null : citesteNumar(pasLateralText),
  };
}

/**
 * Rândurile după ce freza ștearsă a locului `unde` de pe rândul `cheie` a fost pusă înapoi ca `f` (ADR 0300 §5, felia
 * 16.A↑b-6): locul acela ia freza pusă înapoi (numele, poate liber, și versiunea ei); celelalte locuri ale ferestrei cu aceeași
 * origine o iau doar dacă diferă de ea cel mult prin nume (aceeași copie). Restul își păstrează copia, cu nota lor.
 */
export function cuFrezaPusaInapoi(
  param: Readonly<Record<string, Rand>>, cheie: string, unde: UndeFreza, f: FrezaOferita, text: (x: number) => string = String,
): Record<string, Rand> {
  const nou: Record<string, Rand> = { ...param };
  for (const [k, p] of Object.entries(param)) {
    let r = p;
    for (const l of locuriFreze(p)) {
      if (l.origine?.biblioteca.id !== f.id) continue;
      const aici = k === cheie && acelasiLoc(l.unde, unde);
      if (aici || diferenteFreza(l, f).every((d) => d.camp === 'nume')) r = { ...r, ...cuValorileNoi(r, l.unde, f, text) };
    }
    nou[k] = r;
  }
  return nou;
}

/** Frezele oferite unei freze de rest (ADR 0093): doar cele mai mici decât freza dinainte (`dinainte`, ca text); de necitit, toate. */
export function oferitePentruRest(oferite: readonly FrezaOferita[], dinainte: string): readonly FrezaOferita[] {
  const d0 = citesteNumar(dinainte);
  return d0 === null ? oferite : oferite.filter((f) => f.scula.diametru < d0);
}
/** Ce se schimbă dintr-o operație în dialog, cu freza ei (ADR 0084: fiecare rând are freza lui; lipsă = cea din document). */
export type ValoriOperatie = {
  readonly scula?: SculaOperatie;
  readonly latura: Latura; readonly sens: Sens; readonly adancime: number; readonly pas: number; readonly urechi: UrechiOperatie | null;
  readonly rampa: RampaOperatie | null; readonly intrari: IntrariOperatie | null; readonly colturi: ColturiOperatie | null;
  /**
   * Despărțirea foii (ADR 0037 §8, decizia owner-ului din 13.10: o marchează omul): doar pe un rând cu căi deschise; lipsă =
   * neschimbată. Exportul cere marcajul pe o tăietură deschisă prin foaie care ajunge la marginea foii.
   */
  readonly despartire?: boolean;
  /**
   * Buzunarul (ADR 0069): `tip: 'buzunar'` cu distanța dintre inele (mm); lipsă = profil. Pe un buzunar, latura e
   * `interior`, iar urechile, rampa, intrările și degajările lipsesc.
   */
  readonly tip?: 'profil' | 'buzunar' | 'gaurire' | 'vcarve' | 'tesire' | 'textura';
  readonly pasLateral?: number;
  /** Textura din freză (ADR 0307, felia 17.A↑d), doar pe `tip: 'textura'`; distanța dintre rânduri e `pasLateral`. */
  readonly textura?: TexturaRand;
  /** Peretele teșirii (ADR 0306 §3, felia 16.B↑d-4), ca în document; doar pe `tip: 'tesire'`. */
  readonly tesire?: { readonly sectiune: SectiuneTesireRand };
  /**
   * Perna teșirii (ADR 0306 §4, felia 16.B↑e-6), doar pe `tip: 'tesire'`: sensul, înălțimea și, la perna ridicată, marginea
   * benzii; `null` = fără pernă (scrisă, o scoate); lipsă = neschimbată.
   */
  readonly perna?: PernaRand | null;
  /** Coborârea în buzunar (ADR 0076); lipsă = plonjarea dreaptă. */
  readonly coborare?: Coborare;
  /** Decalarea marginii profilate (ADR 0306 §5, felia 16.B↑a), în mm; lipsă = 0 (câmpul pleacă). */
  readonly decalare?: number;
  /** Capetele canelurii (ADR 0306 §1, felia 16.B↑b), pe un profil pe linie cu căi deschise; lipsă = drepte (câmpul pleacă). */
  readonly canelura?: ParametriCanelura;
  /** Încrucișările împletite (ADR 0306 §2, felia 16.B↑c), pe un profil pe linie; lipsă = fără (câmpul pleacă). */
  readonly incrucisari?: ParametriIncrucisariRand;
  /** Găurirea (ADR 0087): la al câtelea pas iese freza din gaură. */
  readonly retragereCompleta?: number;
  /** Fundul plat al unui V-carve (ADR 0091): freza dreaptă și pasul ei lateral; `null` = fără (bifa scoasă). */
  readonly fundPlat?: FundPlatOperatie | null;
  /** Direcția pe linie (ADR 0092 §4): doar pe un profil pe linie; lipsă = ca desenul. */
  readonly directie?: DirectieOperatie;
  /** Frezele de rest ale unui buzunar (ADR 0093), în ordine; goală = niciuna. */
  readonly rest?: readonly FrezaRestOperatie[];
  /** Strategia unui buzunar (ADR 0094): liniile paralele la unghiul dat; lipsă = inelele. */
  readonly strategie?: { readonly fel: 'paralel'; readonly unghi: number };
  /** Incrustația unui V-carve (ADR 0170): jocurile, marginea dopului și lemnul din jurul lui; `null` = un V-carve obișnuit. */
  readonly incrustatie?: IncrustatieOperatie | null;
  /** Incrustația cu pereți drepți a unui buzunar (ADR 0171); `null` = un buzunar obișnuit. */
  readonly incrustatieDreapta?: IncrustatieDreaptaOperatie | null;
};
/**
 * Incrustația în V (ADR 0170 §1): jocul pentru clei, spațiul pentru fierăstrău, marginea semifabricatului, în mm; lemnul din
 * jurul dopului (ADR 0172): fața coborâtă sau banda, cu valorile ei.
 */
export type IncrustatieOperatie = {
  readonly joc: number; readonly fierastrau: number; readonly margine: number; readonly jurDop: 'fata' | 'banda';
  readonly banda?: BandaOperatie;
};
/**
 * Banda îngustă din jurul dopului în V (ADR 0172, răspunsurile 1–5): lățimea (lipsă = cea mai mică, socotită de lucrare),
 * decuparea prin placă, grosimea plăcii, freza decupării (lipsă = a fundului plat) și punțile, în mm.
 */
export type BandaOperatie = {
  readonly latime?: number; readonly decupare: boolean; readonly grosimePlaca: number;
  /** Freza decupării, cu originea ei din „Frezele mele” (ADR 0300 §4, felia 16.A↑b-5; ca `SculaOperatie.origine`). */
  readonly freza?: { readonly numar: number; readonly diametru: number; readonly origine?: OrigineFreza | null };
  readonly punti: { readonly numar: number; readonly latime: number; readonly grosime: number };
};
/**
 * Incrustația cu pereți drepți (ADR 0171 §1, răspunsurile 1, 2 și 4): jocul lateral, dopul ridicat sau decupat, sprijinul
 * celui ridicat, jocul de sub dop (g) și spațiul de deasupra (H), marginea semifabricatului, în mm; frezele dopului, prima și
 * cele de rest (lipsă = ale locașului); punțile dopului decupat (ADR 0174; lipsă pe dopul ridicat).
 */
export type IncrustatieDreaptaOperatie = {
  readonly jocLateral: number; readonly dop: 'ridicat' | 'decupat'; readonly sprijin: 'fund' | 'fata' | 'umar';
  readonly joc: number; readonly fierastrau: number; readonly margine: number; readonly frezeDop?: readonly FrezaRestOperatie[];
  readonly punti?: { readonly numar: number; readonly latime: number; readonly grosime: number };
  /** Gaura (ADR 0175): locașul prin foaie (lipsă = buzunar). */
  readonly locas?: 'gaura';
  /** Treapta (ADR 0175 §3): umărul la `adancime` de la față, lat de `latime`, spre interior (lipsă) sau spre exterior. */
  readonly treapta?: { readonly adancime: number; readonly latime: number; readonly spre?: 'interior' | 'exterior' };
};
/**
 * O freză de rest (ADR 0093): numărul (T), diametrul și distanța dintre inele (mm); originea ei din „Frezele mele” (ADR 0300
 * §4, felia 16.A↑b-5), ca `SculaOperatie.origine`: `null` = scrisă de mână, lipsă = rămâne cea din document.
 */
export type FrezaRestOperatie = { readonly numar: number; readonly diametru: number; readonly pasLateral: number; readonly origine?: OrigineFreza | null };
/**
 * Freza dreaptă a fundului plat (ADR 0091): numărul (T), diametrul și distanța dintre inele (mm), cu frezele ei de rest și
 * originea ei (ADR 0300 §4, felia 16.A↑b-5; ca `SculaOperatie.origine`).
 */
export type FundPlatOperatie = {
  readonly numar: number; readonly diametru: number; readonly pasLateral: number; readonly rest?: readonly FrezaRestOperatie[];
  readonly origine?: OrigineFreza | null;
};

/**
 * Un rând: o operație a unei piese (ADR 0025), cu cheia `<piesă>/<operație>`. `deschise`: câte din nodurile ei sunt căi
 * deschise (ADR 0037 §12): coloanele oferă doar ce nu refuză exportul.
 */
export type OperatieExport = {
  readonly cheie: string; readonly descriere: string; readonly deschise: number; readonly noduri: number; readonly valori: ValoriOperatie;
  /**
   * Rândul din listă (constatarea 14 a auditului, felia 28.8↑s): `nume`, numele piesei dat de om sau forma fără loc; `unde`,
   * locul pe foaie, pe rândul de dedesubt. Lipsă: lista arată `descriere`, întreg.
   */
  readonly lista?: { readonly nume: string; readonly unde: string };
  /**
   * Sămânța unei texturi noi pe rând (ADR 0307, felia 17.A↑d): din id-ul piesei, ca rolul „textură” din Tăierea; lipsă = 1.
   */
  readonly samanta?: number;
  /** Toate nodurile operației sunt cercuri: rândul oferă și găurirea (ADR 0087). */
  readonly cercuri?: boolean;
  /**
   * Decuparea 3D (ADR 0352, documentul v48): toate nodurile sunt modele sau reliefuri, deci tăietura e doar profilul pe dinafară
   * (conturul e silueta lor, socotită de lucrare), fără degajări.
   */
  readonly decupare3d?: true;
  /**
   * Cea mai scurtă dintre căile deschise ale rândului, în lume (mm), cât toate nodurile lui sunt căi deschise: capetele canelurii
   * (ADR 0306 §1, felia 16.B↑b) se judecă pe ea înainte de Exportă, ca lucrarea pe fiecare cale.
   */
  readonly lungimeCale?: number;
  /**
   * Câte puncte de inversare ale încrucișărilor (ADR 0306 §2, felia 16.B↑c-2) ține operația în document: fișa le spune lângă
   * „Inversează pe desen…”. Doar de citit: punctele le scrie modul pânzei, nu Exportă.
   */
  readonly inversari?: number;
  /**
   * Diametrele cercurilor rândului, în lume (ca le citește găurirea), distincte și crescătoare: fișa spune felul găuririi și
   * cercul care nu se poate găuri cu freza scrisă, înainte de Exportă (ADR 0291, felia 28.8↑h). Doar cu `cercuri`.
   */
  readonly diametre?: readonly number[];
  /** Locul operației în ordinea de mână (ADR 0133), dacă documentul îl are. */
  readonly rang?: number;
  /** Rândurile altor piese din interiorul formelor ei (ADR 0133 §3, `cuprinse`): riscul unui exterior tăiat înaintea lor. */
  readonly inauntru?: readonly string[];
  /**
   * Grosimea foii rândului: cu „Toate foile” (ADR 0291, 7a), rândul unei alte foi se socotește pe hârtie cu grosimea ei. Dată
   * pe fiecare rând (felia 28.9↑f-9), ca un apelant care o uită să cadă la tipuri, nu să deseneze cu grosimea altei foi.
   */
  readonly grosime: number | undefined;
  /**
   * Cu „Toate foile”, celelalte foi pe care e pusă piesa rândului (o piesă comună; felia 28.9↑g-5), cu numele și grosimea lor:
   * operația se taie și acolo, deci urechile ei se judecă și pe grosimea lor.
   */
  readonly alteFoi?: readonly { readonly foaie: string; readonly grosime: number | undefined }[];
  /**
   * Eticheta de material a foii rândului (ADR 0305 §3, felia 16.A↑g-4; lipsă: foaia fără etichetă): frezele din bibliotecă se
   * oferă rândului cu setul ei. Cu „Toate foile”, a foii lui, nu a foii active.
   */
  readonly material?: string;
};

/**
 * Un rând „pe hârtie” (ADR 0291, felia 28.8↑h): ce face lucrarea cu valorile scrise, socotit de fereastra conectată cu funcțiile
 * lucrării (`src/app/hartieExport.ts`), nu din copii în interfață: desenele și notele fișei îl doar arată.
 */
export type IntrareHartie = {
  readonly tip: 'profil' | 'buzunar' | 'gaurire' | 'vcarve' | 'tesire' | 'textura';
  /** Adâncimea scrisă (null: textul nu se citește) și felul incrustației rândului (gaura: locașul prin foaie, ADR 0175). */
  readonly adancime: number | null; readonly incrustatie: 'fara' | 'alta' | 'gaura';
  readonly pas: number | null;
  /** Grosimea foii (lipsă: necunoscută), supracursa citită (0 fără ea) și bifa „și tăieturile cât foaia” (ADR 0177). */
  readonly grosime: number | undefined; readonly supracursa: number; readonly prinFoaie: boolean;
  /** Găurirea: freza scrisă, ieșirea la al câtelea pas și diametrele cercurilor rândului. */
  readonly diametruScula: number | null; readonly retragere: number | null; readonly diametre: readonly number[];
  /**
   * Buzunarul (ADR 0303 §4, felia 16.A↑e-5): forma frezei scrisă (`formaDinRand`: null = plată, lipsă = de necitit) și pasul
   * lateral, pentru creasta de pe fund. Profilul (16.A↑e-6): aceeași formă și dacă taie pe o parte, pentru perete.
   */
  readonly forma?: FormaRand | null | undefined; readonly pasLateral?: number | null; readonly peOParte?: boolean;
  /** Decalarea marginii profilate (ADR 0306 §5, felia 16.B↑a), citită; lipsă = 0. */
  readonly decalare?: number | undefined;
  /** Capetele canelurii în rampă (felia 16.B↑b), cum le scrie Exportă, și lungimea căii rândului (lipsă: o cale de schiță). */
  readonly canelura?: ParametriCanelura | undefined; readonly lungimeCale?: number | undefined;
};
/**
 * Un rând de găurire, cum îl dă fereastra planului băncii de burghie (ADR 0309 §3, felia 17.C↑e-2): cheia, freza (cu burghiul,
 * ADR 0309 §1) și valorile scrise, citite; un rând cu o valoare de necitit nu se dă (Exportă e oprit oricum).
 */
export type RandBanca = {
  readonly cheie: string; readonly diametruScula: number; readonly burghiu: boolean;
  readonly adancime: number; readonly pas: number; readonly retragere: number;
};
/**
 * Ce spune fereastra despre bancă înainte de Exportă: câte găuri coboară burghiele și în câte coborâri, ca programul (`null`
 * la coborâri: două găuri suprapuse, cu alte valori, unde gruparea ține de ordinea tăierii), sau banca cu greșeli (lucrarea o
 * refuză).
 */
export type PlanBancaRand = { readonly gauri: number; readonly coborari: number | null } | 'gresita';
/** Felul găuririi unui cerc (ADR 0087): ca `felGaurire` din lucrare. */
export type FelGaurireRand = 'ciocanire' | 'elice' | 'mic' | 'mare' | 'burghiu' | 'gresit';

/**
 * Cel mai mic unghi al vârfului cu care o freză în V merge la găurire, ca burghiu (ADR 0309 §1): ca `UNGHI_BURGHIU_MINIM` din
 * model (interfața nu importă modelul; o probă le compară).
 */
export const UNGHI_BURGHIU_RAND = 100;
/** O mișcare pe Z a ciocănirii: tăind în jos, rapid, sau sus (la Z-ul sigur). */
export type PasCiocanireRand = { readonly z: number; readonly taie: true } | { readonly z: number | 'sus'; readonly taie: false };
export type HartieRand = {
  /** Adâncimea pe care o taie lucrarea (cu supracursa prin foaie și la gaura incrustației); null fără o adâncime bună. */
  readonly adancime: number | null;
  /** Adâncimile trecerilor (pozitive, ultima = `adancime`), ca `adancimiTreceri`; null fără valori bune. */
  readonly treceri: readonly number[] | null;
  /** Doar pe o găurire: felul pe fiecare diametru de cerc, pașii ciocănirii și ridicarea dintre doi pași (mm). */
  readonly gaurire: {
    readonly cercuri: readonly { readonly diametru: number; readonly fel: FelGaurireRand }[];
    readonly ciocanire: readonly PasCiocanireRand[] | null; readonly ridicare: number;
  } | null;
  /**
   * Doar pe un buzunar cu bila sau cu toroidala (ADR 0303 §4, felia 16.A↑e-5): creasta de pe fund la pasul lateral scris, ca
   * `creastaBuzunar` din lucrare: între două inele și cea mai mare (pe colțurile inelelor și pe mijloc); null altfel.
   */
  readonly creasta?: { readonly intreInele: number; readonly maxima: number } | null;
  /**
   * Doar pe un profil pe o parte cu bila sau cu toroidala (felia 16.A↑e-6): peretele, ca `peretePeOParte` din lucrare (vertical
   * de la față până la `vertical`, racordarea de rază `raza` la fund, `margineJos` rămasă pe muchia de jos a piesei, prin
   * foaie); null altfel.
   */
  readonly perete?: { readonly vertical: number; readonly raza: number; readonly margineJos: number } | null;
  /**
   * Doar pe un profil pe o parte cu o freză profilată (felia 16.A↑f-4): cât se retrage muchia de sus în piesă, ca
   * `retragereMuchie` din lucrare (la fund, peretele cade pe desen); null altfel.
   */
  readonly margine?: { readonly retragere: number; readonly umar: number } | null;
  /**
   * Doar pe o canelură cu capetele în rampă (ADR 0306 §1, felia 16.B↑b): lungimea căii pe care s-a socotit (a rândului, sau una
   * de schiță) și nodurile (s, z) ale fiecărei treceri, ca `noduriTrecere` din lucrare; null altfel.
   */
  readonly canelura?: { readonly lungime: number; readonly treceri: readonly (readonly NodCanelura[])[] } | null;
};

/**
 * Ce trimite dialogul la Exportă: montajul, postul, valorile operațiilor cu frezele lor (se scriu în document), confirmarea și
 * ordinea tăierii (ADR 0133 §3): cheile rândurilor în ordinea omului, sau null pentru ordinea automată.
 */
/**
 * Forma frezei citită: bila, plata (`null`), V-ul, cu unghiul și vârful (vârful 0 nu se scrie, ADR 0092), sau toroidala, cu raza
 * colțului (felia 18.1↑e, ADR 0319).
 */
export type FormaRelief =
  | { readonly tip: 'bila' } | { readonly tip: 'v'; readonly unghi: number; readonly varf?: number } | { readonly tip: 'toroidala'; readonly raza: number } | null;

/** Valorile rândului unei operații a reliefului, citite (felia 18.1↑d-4, `exportRelief.ts`); ce scrie Exportă în operație. */
export type ValoriRelief = {
  readonly fel: 'finisare' | 'degrosare';
  readonly scula: {
    readonly numar: number; readonly diametru: number; readonly forma: FormaRelief;
    /**
     * Freza din „Frezele mele” a rândului (felia 18.1↑d-5, ADR 0316), ca la celelalte rânduri: `null` = scrisă de mână (originea
     * pleacă din document); lipsă = rămâne cea din document.
     */
    readonly origine?: OrigineFreza | null;
  };
  readonly pasLateral: number; readonly adaos: number; readonly unghi: number; readonly aliniat: boolean;
  readonly margine: 'perete' | 'trece';
  /** Planul zero (mm sub fața plăcii), sau `null`: vârful reliefului la fața plăcii. */
  readonly planZero: number | null;
  /** Podeaua la planul zero (felia 19.1↑l), sau `null`: la adâncime. */
  readonly podea: 'plan-zero' | null;
  readonly adancime: number; readonly pas: number;
};

export type CerereExport = ParametriExport & {
  readonly valori: ReadonlyMap<string, ValoriOperatie>; readonly ordine: readonly string[] | null;
  /** Valorile rândurilor operațiilor reliefului (felia 18.1↑d-4); lipsă = cele din document. */
  readonly valoriRelief?: ReadonlyMap<string, ValoriRelief>;
};

/**
 * Ultimul rezultat: liniile și SHA-256 cu rezumatul jobului (ADR 0046), motivul, sau ieșirea din foaie care așteaptă
 * confirmarea omului.
 */
export type StareExport =
  | {
    readonly ok: true; readonly linii: number; readonly sha256: string; readonly avertismente: readonly string[]; readonly traduse?: readonly string[];
    /** Cu fișiere separate pe sculă (ADR 0084): fiecare fișier descărcat, cu liniile și amprenta lui. */
    readonly fisiere?: readonly { readonly nume: string; readonly linii: number; readonly sha256: string }[];
    /** Cu un singur fișier: numele lui, cum s-a descărcat (ADR 0291 §5: baza aleasă de om, sau cea de azi). */
    readonly nume?: string;
    /**
     * Fișierele dopurilor incrustațiilor (ADR 0170 §3), descărcate după ale foii: fiecare cu semifabricatul lui (lățimea, înălțimea
     * și grosimea cea mai mică, mm).
     */
    readonly dopuri?: readonly {
      readonly nume: string; readonly linii: number; readonly sha256: string; readonly latime: number; readonly inaltime: number; readonly grosimeMinima: number;
      /** Dopul decupat (ADR 0171): placa lui are exact grosimea dată. */
      readonly exacta?: boolean;
      /** Al câtelea dop (de la 0) și rezumatul programului lui (fișa de lucru, felia 28.8↑z): fișierele unui dop au același număr. */
      readonly dop: number; readonly rezumat: RezumatJob;
    }[];
    /** `calcul`: simularea rulează (după descărcare); apoi rezultatul ei. */
    readonly rezumat: RezumatJob; readonly simulare: SimulareExport | 'calcul';
    /** „Toate foile” (ADR 0210 §5): arhiva, foile ei (identice ×N), fișierele și timpii. */
    readonly foi?: RezumatFoi;
    /** Rândurile pieselor desprinse care nu sunt încă „unde ține” (ADR 0211, b): butonul „Pune urechile unde țin”. */
    readonly undeTine?: readonly string[];
    /** Începutul fiecărui fișier scris (ADR 0292): primele linii, până la prima mișcare de tăiere. */
    readonly inceput?: readonly InceputFisier[];
    /** Locurile ocolite (ADR 0395 §5): rămâne lemn acolo. */
    readonly ocolite?: readonly LocOcolit[];
  }
  | {
    readonly ok: false; readonly motiv: string; readonly cereConfirmare?: IesireFoaie;
    /** Atingerile cozii, mandrinei sau motorului (ADR 0392 §3), cu „Exportă oricum” doar când `confirmabil`. */
    readonly coliziuni?: readonly Coliziune[]; readonly confirmabil?: boolean;
    /** Lista e a programului ocolit (ADR 0395): au rămas doar atingeri 2D. */
    readonly ocolita?: boolean;
    /** Buclele decupărilor 3D rămase fără nicio ureche (felia 20.2↑a-4), cu „Exportă oricum”. */
    readonly faraUrechi?: readonly DecupareFaraUrechi[];
  };

/** Câte nume de plăcuțe arată nota exportului; restul, „…”. */
export const PLACUTE_NUMITE = 5;

export const LATURI_FOAIE: ReadonlyArray<readonly [keyof Depasire, CheieSimpla]> = [
  ['stanga', 'export.iesire.stanga'], ['dreapta', 'export.iesire.dreapta'], ['jos', 'export.iesire.jos'], ['sus', 'export.iesire.sus'],
];

/** Numerele simulării (celulele, volumul, timpul ei), cu `zecimale` zecimale și fără separator de mii, ca restul ferestrei. */
export function numarSimulare(limba: string, zecimale: number): Intl.NumberFormat {
  return new Intl.NumberFormat(limba === 'ro' ? 'ro-RO' : 'en-GB', { minimumFractionDigits: zecimale, maximumFractionDigits: zecimale, useGrouping: false });
}

/**
 * Laturile pe care freza iese din foaie, cu cât, în cuvinte. Cu 3 zecimale, ca în antet, dar scrise după limbă: în română
 * punctul ar citi „26.000 mm” ca douăzeci și șase de mii.
 */
export function laturi(d: Depasire, limba: string): string {
  const f = new Intl.NumberFormat(limba === 'ro' ? 'ro-RO' : 'en-GB', { minimumFractionDigits: 3, maximumFractionDigits: 3, useGrouping: false });
  return LATURI_FOAIE.filter(([k]) => d[k] > 0).map(([k, cheie]) => t(cheie, { mm: f.format(d[k]) })).join(', ');
}

/** Peste atâtea caractere, un text al ferestrei se arată prescurtat (28.8↑k): prima propoziție, restul sub „Mai mult”. */
export const PRAG_TEXT_LUNG = 160;

/**
 * Prima propoziție a unui text lung și restul (ADR 0291, felia 28.8↑k; constatarea 21 a auditului: explicația treptei avea 11
 * rânduri, nota ordinii automate 6, mereu la vedere). Un text de cel mult `PRAG_TEXT_LUNG` caractere sau dintr-o singură
 * propoziție rămâne întreg (`rest` gol). O propoziție se termină cu un punct urmat de spațiu și de o literă mare, o paranteză sau
 * ghilimele: „3.175” și „…-dop-1.nc” nu taie textul.
 */
export function scurtat(text: string): { readonly prima: string; readonly rest: string } {
  if (text.length <= PRAG_TEXT_LUNG) return { prima: text, rest: '' };
  const m = /^(.+?\.)\s+(?=[\p{Lu}(„"“])/su.exec(text);
  return m?.[1] ? { prima: m[1], rest: text.slice(m[0].length) } : { prima: text, rest: '' };
}

/** Un text cum îl arată fereastra cât e strâns: prima propoziție și „…”, dacă are rest. */
export function textStrans(text: string): string {
  const { prima, rest } = scurtat(text);
  return rest === '' ? text : `${prima} …`;
}

/**
 * Rezervă înălțimea casetei explicației fiecărui grup: cel mai lung dintre textul grupului și titlurile câmpurilor lui, măsurat
 * pe o copie goală a casetei (textul ei rămâne al lui React). Se măsoară din nou doar când se schimbă textele, lățimea sau
 * „Mai mult”. Cât grupul e strâns, textele se măsoară prescurtate (`textStrans`, 28.8↑k); grupul cu vreun text lung primește
 * `data-lung` (atunci se vede „Mai mult”).
 */
export function rezervaExplicatii(panou: HTMLElement | null): void {
  for (const g of panou?.querySelectorAll<HTMLElement>('[data-grup]') ?? []) {
    const e = g.querySelector<HTMLElement>('[data-explicatie]');
    if (!e?.parentElement) continue;
    const texte = [e.dataset['implicit'] ?? '', ...Array.from(g.querySelectorAll('[title]'), (x) => x.getAttribute('title') ?? '')];
    const deschisa = e.dataset['deschisa'] !== undefined;
    g.toggleAttribute('data-lung', texte.some((x) => scurtat(x).rest !== ''));
    const cheie = `${e.clientWidth}|${deschisa ? 'd' : 's'}|${texte.join('\u0001')}`;
    if (e.dataset['masurat'] === cheie) continue;
    const m = e.cloneNode(false) as HTMLElement;
    m.removeAttribute('data-explicatie');
    m.setAttribute('aria-hidden', 'true');
    Object.assign(m.style, { position: 'absolute', visibility: 'hidden', minHeight: '0', width: `${e.getBoundingClientRect().width}px` });
    e.parentElement.append(m);
    let max = 0;
    for (const x of texte) { m.textContent = deschisa ? x : textStrans(x); max = Math.max(max, m.getBoundingClientRect().height); }
    m.remove();
    e.style.minHeight = `${Math.ceil(max)}px`;
    e.dataset['masurat'] = cheie;
  }
}

/** Începutul id-urilor descrierilor unui grup (`fisa|grup`), doar din `[A-Za-z0-9_-]` (28.8↑l). */
export function idDescriere(loc: string): string {
  return `dx-d-${loc.replace(/[^A-Za-z0-9_-]/g, '_')}`;
}

/**
 * Leagă fiecare câmp al unui grup de descrierile lui (ADR 0291, felia 28.8↑l; constatarea 13 a auditului): explicația întreagă
 * (`[data-descriere]`, ascunsă) și greșelile grupului, prin `aria-describedby`. Câmpurile nu și-l pun singure (stau în corpul
 * grupului, scris de fișă), deci îl pune pasul de după randare, ca `rezervaExplicatii`, și doar când se schimbă.
 */
export function legaDescrierile(panou: HTMLElement | null): void {
  for (const g of panou?.querySelectorAll<HTMLElement>('[data-grup]') ?? []) {
    const ids = [...g.querySelectorAll<HTMLElement>('[data-descriere], [data-greseala]')].map((x) => x.id).filter((x) => x !== '').join(' ');
    for (const c of g.querySelectorAll<HTMLElement>('.dx-campuri input, .dx-campuri select, .dx-campuri textarea')) {
      if (ids === '') c.removeAttribute('aria-describedby');
      else if (c.getAttribute('aria-describedby') !== ids) c.setAttribute('aria-describedby', ids);
    }
  }
}

export const COLTURI = ['stanga-jos', 'dreapta-jos', 'dreapta-sus', 'stanga-sus'] as const;
/** Unde poate sta XY0: în colțuri, apoi în centrul foii (ADR 0291 §6). */
export const ORIGINI = [...COLTURI, 'centru'] as const;
export type OrigineExport = (typeof ORIGINI)[number];
export const CHEI_COLT: Readonly<Record<OrigineExport, CheieSimpla>> = {
  'stanga-jos': 'export.colt.stanga-jos', 'dreapta-jos': 'export.colt.dreapta-jos',
  'dreapta-sus': 'export.colt.dreapta-sus', 'stanga-sus': 'export.colt.stanga-sus', centru: 'export.colt.centru',
};
export const CHEI_LATURA: Readonly<Record<Latura | 'buzunar', CheieSimpla>> = {
  exterior: 'export.latura.exterior', interior: 'export.latura.interior', 'pe-linie': 'export.latura.pe-linie',
  stanga: 'export.latura.stanga', dreapta: 'export.latura.dreapta', buzunar: 'export.latura.buzunar',
};

/** În (0, plafon]: marginile schemei v3, ca operațiile scrise în document să treacă de ușă la redeschidere. */
export function inMargini(s: string, plafon: number, minim = 0): boolean {
  const x = citesteNumar(s);
  return x !== null && Number.isFinite(x) && x > 0 && x >= minim && x <= plafon;
}

/** Diametrul implicit al frezei drepte a fundului plat (ADR 0091 §4), în mm (1/8″). */
export const DIAMETRU_FUND_IMPLICIT = 3.175;

/** Marginea dopului unei incrustații: în [0, plafonul ei]. */
export function margineBuna(s: string): boolean {
  const m = citesteNumar(s);
  return m !== null && m >= 0 && m <= MARGINI_OPERATIE.margineDop;
}

/** Dopul cu pereți drepți ridicat și sprijinit pe față (ADR 0171): folosește jocul de sub el (g), nu spațiul de deasupra (H). */
export const sprijinitPeFata = (p: { readonly dopInc: 'ridicat' | 'decupat'; readonly sprijinInc: 'fund' | 'fata' | 'umar' }): boolean =>
  p.dopInc === 'ridicat' && p.sprijinInc === 'fata';

export type RandSprijin = {
  readonly dopInc: 'ridicat' | 'decupat'; readonly sprijinInc: 'fund' | 'fata' | 'umar'; readonly locasInc: 'buzunar' | 'gaura';
  readonly treaptaInc: 'fara' | 'interior' | 'exterior';
};
/**
 * Jocul g e folosit (ADR 0171, ADR 0175): sub dopul ridicat pe față; în trepte, sub tijă (pe umăr) sau deasupra umărului (pe
 * fund). La gaură, niciodată (dopul iese la nivel cu fața de jos sau stă pe față, înalt cât foaia).
 */
export const jocFolosit = (p: RandSprijin): boolean => p.locasInc !== 'gaura' && (p.treaptaInc !== 'fara' || sprijinitPeFata(p));
/** Spațiul H (peste placă) e folosit peste tot, afară de dopul ridicat pe față, fără treaptă. */
export const spatiuFolosit = (p: RandSprijin): boolean => p.treaptaInc !== 'fara' || !sprijinitPeFata(p);

/** Câmpurile rândului din care se judecă marginea dopului decupat (felia 28.9↑g-3). */
export type RandDop = Pick<Rand, 'tip' | 'incrustatieDreapta' | 'dopInc' | 'treaptaInc' | 'margineInc' | 'frezaDop' | 'diametruSculaDop' | 'restDop'
  | 'diametruScula' | 'rest'>;
/** Marginea dopului decupat, față de frezele lui: cea scrisă, cea mai mică (`minim`) și freza după care se socotește. */
export type MargineDop = { readonly margine: number; readonly minim: number; readonly freza: number; readonly inTrepte: boolean };
/**
 * Marginea dopului decupat cu pereți drepți (ADR 0171 §3, ADR 0175 §3; felia 28.9↑g-3, constatarea R5 a celui de-al doilea audit),
 * cu frezele lucrării (`frezeIncrustatieDreapta`): ale dopului, cu bifa „Altă freză pentru dop”, altfel ale locașului, prima
 * întâi. Null: rândul n-are dop decupat, sau un câmp nu se poate citi (îl spune verificarea lui).
 */
/** Diametrele frezelor dopului, ca text, prima întâi: ale dopului, cu bifa; altfel ale locașului. */
const diametreTextDop = (p: RandDop): string[] => (p.frezaDop ? [p.diametruSculaDop, ...p.restDop.map((r) => r.diametru)] : [p.diametruScula, ...p.rest.map((r) => r.diametru)]);
export function margineDop(p: RandDop): MargineDop | null {
  if (p.tip !== 'buzunar' || !p.incrustatieDreapta || p.dopInc !== 'decupat') return null;
  const margine = citesteNumar(p.margineInc);
  const diametre = diametreTextDop(p).map((x) => citesteNumar(x));
  if (margine === null || diametre.length === 0 || diametre.some((d) => d === null || !(d > 0))) return null;
  const d = diametre as number[], inTrepte = p.treaptaInc !== 'fara';
  return { margine, minim: margineMinimaDopDecupat(d, inTrepte), freza: inTrepte ? d[0]! : Math.min(...d), inTrepte };
}
/** Marginea dopului decupat, prea mică pentru frezele lui (lucrarea o refuză), sau null. */
export function margineDopMica(p: RandDop): MargineDop | null {
  const m = margineDop(p);
  if (!m) return null;
  return margineDopPreaMica(m.margine, diametreTextDop(p).map((x) => citesteNumar(x) ?? 0), m.inTrepte) ? m : null;
}
/**
 * La alegerea dopului decupat, marginea propusă (felia 28.9↑g-3): cea mai mică pe care o cer frezele, în sus, la milimetrul întreg,
 * ca valorile ferestrei să se poată exporta; null, dacă marginea scrisă trece. Trece mereu (felia 28.9↑g-5): fără trepte, regula
 * lucrării e strictă (`margineDopPreaMica`), deci un diametru abia peste un milimetru întreg cere milimetrul următor.
 */
export function margineDopPropusa(p: RandDop): string | null {
  const m = margineDopMica(p);
  return m ? String(Math.ceil(m.inTrepte ? m.minim - 1e-9 : m.minim)) : null;
}

/** Câmpurile rândului din care se judecă urechile față de adâncime și de foaie (felia 28.9↑g-3). */
export type RandUrechi = Pick<Rand, 'tip' | 'urechi' | 'modUrechi' | 'adancime' | 'grosimeUreche' | 'latimeUreche' | 'diametruScula'>;
/** O greșeală a urechilor, ca lucrarea: nu încap în foaie, vârful lor e sub tăietură, sau sunt mai scurte decât freza. */
export type GresealaUrechi =
  | { readonly fel: 'incap'; readonly grosime: number; readonly foaie: number }
  | { readonly fel: 'varf'; readonly adancime: number; readonly varf: number; readonly grosime: number }
  | { readonly fel: 'scurte'; readonly latime: number; readonly freza: number; readonly grosime: number; readonly decupare?: true };
/** Îngăduința vârfului urechilor, ca lucrarea (`EPS_VARF`, `src/cam/urechi.ts`). */
const EPS_VARF_RAND = 1e-9;
/**
 * Puntea cea mai subțire a unei urechi a decupării 3D la grosimea plină (mm), ca lucrarea (`PUNTE_MIN_DECUPARE`, `src/cam/job.ts`;
 * o probă le ține egale): pe decupare, urechile cel puțin D + 0,5 (felia 20.2↑a-4).
 */
export const PUNTE_MIN_DECUPARE_RAND = 0.5;
/**
 * Urechile unui profil față de foaie, de adâncime și de freză (ADR 0028 §2; felia 28.9↑g-3, constatarea R5), cu regula lucrării
 * (`job.ts`): grosimea sub foaie; tăietura sub vârful lor (foaia minus grosimea, de la fața de sus), altfel n-ar exista (la
 * `varf`, `grosime` e grosimea de peste care ar ajunge); lungimea cel puțin cât freza. Nimic fără bifă, pe alt fel de rând, la
 * locurile alese fără niciun loc (`alese`), fără grosimea foii sau cu un câmp necitit (îl spune verificarea lui). Cu grosimea
 * cât foaia, doar aceea.
 */
export function urechiGresite(p: RandUrechi, grosimeFoaie: number | undefined, alese: number, decupare = false): readonly GresealaUrechi[] {
  if (p.tip !== 'profil' || !p.urechi || grosimeFoaie === undefined || (p.modUrechi === 'alese' && alese === 0)) return [];
  const g = citesteNumar(p.grosimeUreche), adancime = citesteNumar(p.adancime), latime = citesteNumar(p.latimeUreche), D = citesteNumar(p.diametruScula);
  if (g === null || adancime === null || latime === null || D === null) return [];
  if (g >= grosimeFoaie - EPS_VARF_RAND) return [{ fel: 'incap', grosime: g, foaie: grosimeFoaie }];
  const varf = grosimeFoaie - g;
  const out: GresealaUrechi[] = [];
  if (adancime <= varf + EPS_VARF_RAND) out.push({ fel: 'varf', adancime, varf, grosime: grosimeFoaie - adancime });
  // Pe decuparea 3D, puntea cere cel puțin `PUNTE_MIN_DECUPARE_RAND` peste freză (felia 20.2↑a-4), ca lucrarea.
  if (decupare && latime < D + PUNTE_MIN_DECUPARE_RAND - EPS_VARF_RAND) out.push({ fel: 'scurte', latime, freza: D, grosime: g, decupare: true });
  else if (latime < D - EPS_VARF_RAND) out.push({ fel: 'scurte', latime, freza: D, grosime: g });
  return out;
}

/**
 * Urechile unui rând pe fiecare foaie pe care se taie (felia 28.9↑g-5): pe a lui și, la o piesă comună, pe celelalte (`alteFoi`),
 * cu numele lor; o grosime deja judecată nu se judecă din nou. Lungimea față de freză e aceeași pe orice foaie, deci se spune o
 * singură dată, fără numele vreunei foi (felia 28.9↑g-6), și când pe foaia rândului urechile nu încap (`incap` le oprește pe
 * celelalte acolo).
 */
export function urechiGresitePeFoi(p: RandUrechi, o: Pick<OperatieExport, 'grosime' | 'alteFoi' | 'valori' | 'decupare3d'>): readonly { readonly foaie?: string; readonly g: GresealaUrechi }[] {
  const alese = o.valori.urechi?.alese ?? 0, vazute = new Set([o.grosime]), decupare = o.decupare3d === true;
  const rez: { readonly foaie?: string; readonly g: GresealaUrechi }[] = urechiGresite(p, o.grosime, alese, decupare).map((g) => ({ g }));
  let scurte = rez.find((x) => x.g.fel === 'scurte')?.g;
  for (const f of o.alteFoi ?? []) {
    if (vazute.has(f.grosime)) continue;
    vazute.add(f.grosime);
    for (const g of urechiGresite(p, f.grosime, alese, decupare)) {
      if (g.fel !== 'scurte') rez.push({ foaie: f.foaie, g });
      else scurte ??= g;
    }
  }
  // Prea scurte, judecate pe o foaie unde nu încap (pe foaia rândului): lungimea nu ține de foaie.
  if (!scurte && rez.some((x) => x.g.fel === 'incap')) {
    const g = urechiGresite(p, Number.POSITIVE_INFINITY, alese, decupare).find((x) => x.fel === 'scurte');
    if (g) scurte = g;
  }
  if (scurte && !rez.some((x) => x.g.fel === 'scurte')) rez.push({ g: scurte });
  return rez;
}

/** Urechile pornite sau nu; câmpurile lor rămân scrise și cu bifa scoasă, ca o bifă pusă la loc să nu le piardă. */
export type Rand = {
  /** Freza rândului (ADR 0084), ca text: numărul și diametrul. */
  readonly numarScula: string; readonly diametruScula: string;
  /** Rândul e o decupare 3D (ADR 0352): freza profilată nu merge (lucrarea, la fel). Lipsă = nu e. */
  readonly decupare3d?: boolean;
  /**
   * Freza din „Frezele mele” a rândului (ADR 0300 §4, felia 16.A↑b-3): originea ei (din document sau aleasă în listă); `null` =
   * scrisă de mână. Un diametru sau o formă schimbate de mână o scot.
   */
  readonly origineScula: OrigineFreza | null;
  /** Valorile de lucru scrise de mână pe freza operației (ADR 0291 §3, felia 28.8↑p), ca text; contează doar fără origine. */
  readonly regimMana: RegimRand;
  /**
   * Forma frezei (ADR 0090): plată, în V (unghiul și diametrul vârfului plat, ADR 0092; 0 = ascuțit), bilă sau toroidală (raza
   * colțului, ADR 0303), ca text. Câmpurile celorlalte forme rămân scrise, ca o formă pusă la loc să nu le piardă.
   */
  readonly formaScula: 'plata' | 'v' | 'bila' | 'toroidala' | 'profil'; readonly unghiV: string; readonly varfV: string; readonly razaColt: string;
  /** Punctele profilului desenat (ADR 0304), cât rândul are o freză profilată: vin din document sau din bibliotecă, doar de citit. */
  readonly profil?: readonly (readonly [number, number])[];
  /**
   * Decalarea marginii profilate (ADR 0306 §5, felia 16.B↑a), ca text, în mm: negativă spre piesă (umărul), pozitivă spre deșeu;
   * „” sau lipsă = 0. Se judecă și se scrie doar cât rândul e o margine profilată (`decalareAplicabila`).
   */
  readonly decalare?: string;
  /**
   * Capetele canelurii (ADR 0306 §1, felia 16.B↑b): drepte sau în rampă, cu lungimea rampei (text, mm; nefolosită la „fus”) și
   * forma ei; lipsă = drepte, lungimea goală, forma liniară. Se judecă și se scriu doar cât rândul are capete
   * (`caneluraAplicabila`).
   */
  readonly capete?: CapeteCanelura; readonly lungimeCanelura?: string; readonly formaCanelura?: FormaRampa;
  /** Toate căile rândului sunt deschise (doar de citit, din `OperatieExport`): doar așa are capetele canelurii. */
  readonly caiDeschise?: boolean;
  /** Cea mai scurtă cale deschisă a rândului (doar de citit, `OperatieExport.lungimeCale`); lipsă = necunoscută. */
  readonly lungimeCale?: number;
  /**
   * Încrucișările împletite (ADR 0306 §2, felia 16.B↑c): bifa, jocul (text, mm), lungimea rampei (text, mm) și forma ei; lipsă =
   * nebifată, 0,5, 10, liniară. Se judecă și se scriu doar cât rândul le poate avea (`incrucisariAplicabile`).
   */
  readonly incrucisari?: boolean; readonly jocIncrucisari?: string; readonly lungimeIncrucisari?: string; readonly formaIncrucisari?: FormaRampa;
  /** Direcția pe linie (ADR 0092 §4): „” = ca desenul. */
  readonly directie: '' | DirectieOperatie;
  readonly latura: Latura; readonly sens: Sens; readonly adancime: string; readonly pas: string;
  readonly urechi: boolean; readonly numarUrechi: string; readonly latimeUreche: string; readonly grosimeUreche: string;
  /**
   * Locurile urechilor (ADR 0211): la distanțe egale, alese pe desen (atunci numărul e câte ai pus) sau unde ține lemnul (la
   * export, câte cere numărul).
   */
  readonly modUrechi: ModLocuriUrechi | 'egale';
  readonly rampa: boolean; readonly lungimeRampa: string;
  readonly intrari: boolean; readonly razaIntrare: string;
  /** Degajările: „” = fără. */
  readonly colturi: '' | ColturiOperatie['tip'];
  readonly despartire: boolean;
  /**
   * Buzunarul (ADR 0069), găurirea (ADR 0087), V-carve-ul (ADR 0090) sau teșirea (ADR 0306 §3, felia 16.B↑d-4): felul rândului;
   * pasul lateral, ca text, rămâne scris și pe un profil.
   */
  readonly tip: 'profil' | 'buzunar' | 'gaurire' | 'vcarve' | 'tesire' | 'textura';
  /**
   * Peretele teșirii (ADR 0306 §3, felia 16.B↑d-4): felul (în V, rotunjit, scobit, linia frântă), unghiul inclus al V-ului și
   * raza sfertului de cerc, ca text; câmpurile celuilalt fel rămân scrise. Linia frântă vine doar din document, doar de citit.
   * Lipsă (un rând care n-a fost niciodată teșire): V-ul de 90°, raza goală.
   */
  readonly perete?: FelPereteRand; readonly unghiPerete?: string; readonly razaPerete?: string;
  /**
   * Perna teșirii (ADR 0306 §4, felia 16.B↑e-6): fără pernă (`fara`), ridicată sau adâncită; înălțimea (pe lățime sau din distanță) și
   * marginea benzii, ca text (doar la ridicată se citește).
   */
  readonly perna?: 'fara' | 'ridicat' | 'adancit'; readonly inaltimePerna?: 'latime' | 'distanta'; readonly marginePerna?: string;
  readonly puncteTesire?: readonly (readonly [number, number])[];
  /**
   * Textura din freză (ADR 0307, felia 17.A↑d): unghiul rândurilor, lungimile, suprapunerea și adâncimea cea mai mică, ca text;
   * forma scobiturii, marginea și sămânța („Altă variantă” o schimbă). Distanța dintre rânduri e `pasLateral`. Lipsă (un rând care
   * n-a fost niciodată textură): valorile implicite ale rolului, din freză și adâncime.
   */
  readonly unghiTextura?: string; readonly lungimeMinTextura?: string; readonly lungimeMaxTextura?: string; readonly suprapunereTextura?: string;
  readonly adancimeMinTextura?: string; readonly formaTextura?: 'arc' | 'v'; readonly margineTextura?: 'inauntru' | 'centru';
  readonly samantaTextura?: number;
  /** Găurirea: la al câtelea pas iese freza din gaură, ca text. */
  readonly retragereCompleta: string;
  readonly pasLateral: string;
  /** Coborârea în buzunar (ADR 0076), cu valorile tuturor felurilor scrise, ca o schimbare de fel să nu le piardă. */
  readonly coborare: Coborare['fel'];
  readonly unghiCoborare: string; readonly lungimeZigzag: string; readonly razaElice: string;
  /** Fundul plat al V-carve-ului (ADR 0091): bifa și freza dreaptă, ca text; câmpurile rămân scrise și cu bifa scoasă. */
  readonly fundPlat: boolean; readonly numarSculaFund: string; readonly diametruSculaFund: string; readonly pasLateralFund: string;
  /** Originea frezei fundului plat (ADR 0300 §4, felia 16.A↑b-5), ca `origineScula`: un diametru schimbat de mână o scoate. */
  readonly origineFund: OrigineFreza | null;
  /** Frezele de rest (ADR 0093), ca text: ale buzunarului și ale fundului plat. */
  readonly rest: readonly RandRest[]; readonly restFund: readonly RandRest[];
  /** Strategia buzunarului (ADR 0094) și unghiul liniilor, ca text; unghiul rămâne scris și pe inele. */
  readonly strategie: 'inele' | 'paralel'; readonly unghiParalel: string;
  /**
   * Incrustația în V (ADR 0170): un V-carve care își declară dopul; jocul pentru clei, spațiul pentru fierăstrău și marginea
   * dopului, ca text; `acelasiSpatiu` (răspunsul 3: ambele feluri) ține fierăstrăul egal cu jocul. Valorile rămân scrise și pe un
   * V-carve obișnuit.
   */
  readonly incrustatie: boolean; readonly jocInc: string; readonly fierastrauInc: string; readonly margineInc: string;
  readonly acelasiSpatiu: boolean;
  /**
   * Lemnul din jurul dopului (ADR 0172): fața coborâtă sau banda, cu lățimea (goală = cea mai mică), decuparea, placa (goală =
   * S + H + 1), freza decupării (bifa: alta decât a fundului plat) și punțile, ca text; câmpurile rămân scrise și pe fața
   * coborâtă, iar cele ale decupării și fără ea.
   */
  readonly jurDop: 'fata' | 'banda';
  readonly latimeBanda: string; readonly decupareBanda: boolean; readonly placaBanda: string;
  readonly frezaBanda: boolean; readonly numarSculaBanda: string; readonly diametruSculaBanda: string;
  /** Originea frezei decupării (ADR 0300 §4, felia 16.A↑b-5), ca `origineScula`. */
  readonly origineBanda: OrigineFreza | null;
  /** Punțile, ca text: ale benzii (V) ori, pe pereții drepți, ale dopului decupat (ADR 0174); rămân scrise și pe dopul ridicat. */
  readonly numarPunti: string; readonly latimePunti: string; readonly grosimePunti: string;
  /**
   * Incrustația cu pereți drepți (ADR 0171): un buzunar care își declară dopul, cu jocul lateral, felul dopului și sprijinul
   * lui, ca text; jocul de sub dop, spațiul de deasupra și marginea sunt câmpurile incrustației în V (aceleași înțelesuri).
   * `frezaDop`: dopul are frezele lui (răspunsul 4), prima și cele de rest; câmpurile rămân scrise și cu bifa scoasă.
   */
  readonly incrustatieDreapta: boolean; readonly lateralInc: string; readonly dopInc: 'ridicat' | 'decupat'; readonly sprijinInc: 'fund' | 'fata' | 'umar';
  /** Locașul (ADR 0175): buzunarul sau gaura prin foaie. */
  readonly locasInc: 'buzunar' | 'gaura';
  /** Treapta (ADR 0175 §5): fără, spre interior sau spre exterior; adâncimea și lățimea umărului, ca text (rămân și fără ea). */
  readonly treaptaInc: 'fara' | 'interior' | 'exterior'; readonly adancimeTreapta: string; readonly latimeTreapta: string;
  readonly frezaDop: boolean; readonly numarSculaDop: string; readonly diametruSculaDop: string; readonly pasLateralDop: string;
  /** Originea primei freze a dopului (ADR 0300 §4, felia 16.A↑b-5), ca `origineScula`. */
  readonly origineDop: OrigineFreza | null;
  readonly restDop: readonly RandRest[];
};
/** Verdictul câmpurilor unui rând: fiecare grup de valori, bun sau nu (o valoare greșită oprește exportul și se spune în grupul ei). */
export type BunRand = {
  readonly scula: boolean; readonly adancime: boolean; readonly pas: boolean; readonly numar: boolean; readonly latime: boolean; readonly grosime: boolean;
  readonly rampa: boolean; readonly intrari: boolean; readonly pasLateral: boolean; readonly coborare: boolean; readonly retragere: boolean;
  readonly vcarve: boolean; readonly fund: boolean; readonly varf: boolean; readonly vPeLinie: boolean; readonly rotunda: boolean; readonly rest: boolean; readonly strategie: boolean;
  readonly incrustatie: boolean; readonly dreapta: boolean; readonly frezaDop: boolean; readonly banda: boolean; readonly puntiDop: boolean;
  /** Decalarea marginii profilate (ADR 0306 §5, felia 16.B↑a), în marginile siluetei. */
  readonly decalare: boolean;
  /** Capetele canelurii (ADR 0306 §1, felia 16.B↑b): `motivCaneluraRand` fără motiv. */
  readonly canelura: boolean;
  /** Încrucișările împletite (ADR 0306 §2, felia 16.B↑c): `motivIncrucisariRand` fără motiv. */
  readonly incrucisari: boolean;
  /** Peretele teșirii (ADR 0306 §3, felia 16.B↑d-4): câmpurile felului ales și pasul lateral. */
  readonly perete: boolean;
  /** Perna teșirii (felia 16.B↑e-6): marginea pernei ridicate, citită și cel puțin diametrul frezei. */
  readonly perna: boolean;
  /** Textura (felia 17.A↑d): câmpurile ei citite, în marginile ușii, și distanța dintre rânduri peste 0. */
  readonly textura: boolean;
};

/**
 * O freză de rest pe rândul ei, ca text: numărul, diametrul și pasul lateral; originea ei din „Frezele mele” (ADR 0300 §4,
 * felia 16.A↑b-5): lipsă sau `null` = scrisă de mână (un diametru schimbat de mână o scoate).
 */
export type RandRest = { readonly numar: string; readonly diametru: string; readonly pas: string; readonly origine?: OrigineFreza | null };

/**
 * Banda dopului pe rând (ADR 0172), din câmpurile lui, ca în lucrare (`valoriBanda`): placa implicită S + H + 1 și cea mai mică
 * cu decuparea (S + H + punțile), din adâncime, joc și fierăstrău; lățimea cea mai mică, și din unghiul V-ului, freza fundului
 * plat (0 fără ea: fundul îl fac inelele V, ADR 0173) și, cu decuparea, a ei (null fără ea). Null fără adâncime, joc sau fierăstrău.
 */
export function bandaRand(p: Rand): { readonly placaImplicita: number; readonly placaMinima: number | null; readonly minima: number | null } | null {
  const D = citesteNumar(p.adancime), g = citesteNumar(p.jocInc), H = p.acelasiSpatiu ? g : citesteNumar(p.fierastrauInc);
  if (D === null || g === null || H === null) return null;
  const S = D - g, u = citesteNumar(p.unghiV), gp = citesteNumar(p.grosimePunti);
  const fund = p.fundPlat ? citesteNumar(p.diametruSculaFund) : 0;
  // Fără freză dreaptă, decuparea n-are altă freză decât a ei (ADR 0173).
  const decupare = !p.decupareBanda ? fund : p.frezaBanda ? citesteNumar(p.diametruSculaBanda) : p.fundPlat ? fund : null;
  return {
    placaImplicita: S + H + SUB_FATA_DOPULUI, placaMinima: gp === null ? null : S + H + gp,
    minima: u === null || fund === null || decupare === null ? null : latimeMinimaBanda(H, Math.tan((u * Math.PI) / 360), fund, decupare),
  };
}

/**
 * Câmpurile benzii unui rând sunt bune (ADR 0172): lățimea goală (cea mai mică) sau cel puțin cea mai mică, sub plafon; cu
 * decuparea, placa goală (S + H + 1) sau sub plafon, oricum cel puțin fundul benzii plus punțile, punțile ca urechile și,
 * cu bifa ei, freza decupării ca a fundului plat; fără freză dreaptă (ADR 0173), decuparea cere bifa ei. Ce nu se știe încă
 * (un câmp gol) îl spune lucrarea, cu motiv.
 */
/** Punțile rândului (ale benzii, ADR 0172, ori ale dopului drept decupat, ADR 0174), ca urechile: câte, lățimea, grosimea. */
export const puntiBune = (p: Rand): boolean => intregInMargini(p.numarPunti, MARGINI_OPERATIE.urechi) && inMargini(p.latimePunti, MARGINI_OPERATIE.latimeUreche)
  && inMargini(p.grosimePunti, MARGINI_OPERATIE.grosimeUreche);

export function bandaBuna(p: Rand): { readonly latime: boolean; readonly placa: boolean; readonly punti: boolean; readonly freza: boolean } {
  const v = bandaRand(p);
  const latime = p.latimeBanda.trim() === '' || (inMargini(p.latimeBanda, MARGINI_OPERATIE.latimeBanda)
    && (v?.minima == null || (citesteNumar(p.latimeBanda) ?? 0) >= v.minima - 1e-9));
  const placaScrisa = p.placaBanda.trim() === '' ? v?.placaImplicita ?? null : citesteNumar(p.placaBanda);
  const placa = !p.decupareBanda || ((p.placaBanda.trim() === '' || inMargini(p.placaBanda, MARGINI_OPERATIE.placaBanda))
    && (placaScrisa === null || v?.placaMinima == null || placaScrisa >= v.placaMinima - 1e-9));
  const punti = !p.decupareBanda || puntiBune(p);
  const freza = !p.decupareBanda || (p.frezaBanda ? intregInMargini(p.numarSculaBanda, MARGINI_OPERATIE.numarScula)
    && inMargini(p.diametruSculaBanda, MARGINI_OPERATIE.diametru) : p.fundPlat);
  return { latime, placa, punti, freza };
}

/**
 * Incrustația în V a rândului (ADR 0170, ADR 0172), cum o scrie Exportă: jocurile și marginea (fierăstrăul = jocul cu „același
 * spațiu”) și lemnul din jurul dopului; banda doar cu `jurDop: 'banda'` (pe fața coborâtă, câmpul pleacă), cu lățimea goală
 * nescrisă (cea mai mică, socotită de lucrare) și placa goală S + H + 1. Fără decupare, placa și punțile (cerute de document)
 * rămân cele scrise dacă sunt bune, altfel cele implicite; freza decupării, doar cu bifa ei și bună. Null fără bifă (un V-carve
 * obișnuit), undefined cu un câmp de necitit (rândul nu se scrie). Din ea se leagă și rândurile (lucrarea unește doar locașele
 * cu aceeași incrustație, `valoriVcarve`).
 */
export function incrustatieVRand(p: Rand): IncrustatieOperatie | null | undefined {
  if (!p.incrustatie) return null;
  const joc = citesteNumar(p.jocInc), fierastrau = p.acelasiSpatiu ? joc : citesteNumar(p.fierastrauInc), margine = citesteNumar(p.margineInc);
  if (joc === null || fierastrau === null || margine === null) return undefined;
  let banda: BandaOperatie | undefined;
  if (p.jurDop === 'banda') {
    const v = bandaRand(p), ok = bandaBuna(p);
    const latime = p.latimeBanda.trim() === '' ? undefined : citesteNumar(p.latimeBanda);
    const placa = p.placaBanda.trim() === '' || !ok.placa ? v?.placaImplicita ?? null : citesteNumar(p.placaBanda);
    const pn = ok.punti ? citesteNumar(p.numarPunti) : PUNTI_BANDA.numar, pl = ok.punti ? citesteNumar(p.latimePunti) : PUNTI_BANDA.latime;
    const pg = ok.punti ? citesteNumar(p.grosimePunti) : PUNTI_BANDA.grosime;
    const fn = p.frezaBanda && ok.freza ? citesteNumar(p.numarSculaBanda) : null, fd = p.frezaBanda && ok.freza ? citesteNumar(p.diametruSculaBanda) : null;
    if (latime === null || placa === null || pn === null || pl === null || pg === null) return undefined;
    banda = {
      ...(latime !== undefined ? { latime } : {}), decupare: p.decupareBanda, grosimePlaca: placa,
      ...(fn !== null && fd !== null ? { freza: { numar: fn, diametru: fd, origine: p.origineBanda } } : {}), punti: { numar: pn, latime: pl, grosime: pg },
    };
  }
  return { joc, fierastrau, margine, jurDop: p.jurDop, ...(banda ? { banda } : {}) };
}
/** Câte freze de rest are o listă (ADR 0093, plafonul documentului). */
export const MAXIM_REST = 8;
/**
 * O listă de freze de rest e bună dacă fiecare are numărul în margini, diametrul pozitiv și mai mic decât al celei dinainte
 * (prima: `dinainte`) și pasul lateral cel mult raza ei. Câte una, ca câmpul greșit să se vadă.
 */
export function restBun(lista: readonly RandRest[], dinainte: string): boolean[] {
  let d0 = citesteNumar(dinainte);
  return lista.map((r) => {
    const d = citesteNumar(r.diametru);
    const ok = intregInMargini(r.numar, MARGINI_OPERATIE.numarScula) && d0 !== null && d !== null && d > 0 && d < d0 && inMargini(r.pas, d / 2);
    d0 = d;
    return ok;
  });
}
/** Frezele de rest citite, sau null dacă una nu se poate citi. */
export function citesteRest(lista: readonly RandRest[]): FrezaRestOperatie[] | null {
  const rez: FrezaRestOperatie[] = [];
  for (const r of lista) {
    const numar = citesteNumar(r.numar), diametru = citesteNumar(r.diametru), pasLateral = citesteNumar(r.pas);
    if (numar === null || diametru === null || pasLateral === null) return null;
    rez.push({ numar, diametru, pasLateral, origine: r.origine ?? null });
  }
  return rez;
}

/** Valorile cu care pornește coborârea pe un rând care n-o avea (ADR 0076 §5): 3°, zigzagul de 20 mm, elicea cât raza frezei. */
export const UNGHI_COBORARE_IMPLICIT = 3;
export const LUNGIME_ZIGZAG_IMPLICITA = 20;
export const razaEliceImplicita = (diametru: number): number => Math.round(diametru * 5) / 10;
export const FELURI_COBORARE: ReadonlyArray<Coborare['fel']> = ['plonjare', 'rampa', 'zigzag', 'elice'];

/** Raza cu care pornește bifa intrărilor pe un rând care n-avea (ADR 0030 §1). */
export const INTRARI_IMPLICITE: IntrariOperatie = { raza: 3 };

/** Lungimea cu care pornește bifa rampei pe un rând care n-avea (ADR 0029 §1). */
export const RAMPA_IMPLICITA: RampaOperatie = { lungime: 10 };

/** Urechile cu care pornește bifa pe un rând care n-avea: cele ale plăcii 2 (ADR 0028 §1). */
export const URECHI_IMPLICITE: UrechiOperatie = { numar: 4, latime: 8, grosime: 2 };

/** Un întreg între 1 și plafon (câte urechi pe buclă). */
export function intregInMargini(s: string, plafon: number): boolean {
  const x = citesteNumar(s);
  return x !== null && Number.isInteger(x) && x >= 1 && x <= plafon;
}

/**
 * Numărul urechilor la locurile alese și la mijlocul laturilor (ADR 0211), unde câmpul e oprit: cel scris în rând, cât se
 * citește; altfel al documentului, ori cel implicit. Exportă și „Alege pe desen…” îl citesc de aici (felia 28.9↑h-6).
 */
export function numarUrechiScris(scris: string, alDocumentului: number | undefined): number {
  const x = citesteNumar(scris);
  return x !== null && intregInMargini(scris, MARGINI_OPERATIE.urechi) ? x : alDocumentului ?? URECHI_IMPLICITE.numar;
}

/**
 * Câmpurile frezei unui rând care nu trec (constatarea 15 a auditului, felia 28.8↑j): numărul sculei, diametrul, unghiul V (doar
 * la freza în V). Fiecare își spune greșeala lui, pe câmpul lui; împreună, ele sunt verdictul `scula`.
 */
export function campuriSculaGresite(
  p: Pick<Rand, 'numarScula' | 'diametruScula' | 'formaScula' | 'unghiV'> & Partial<Pick<Rand, 'razaColt'>>,
): ReadonlyArray<'numar' | 'diametru' | 'unghi' | 'raza'> {
  const rez: Array<'numar' | 'diametru' | 'unghi' | 'raza'> = [];
  if (!intregInMargini(p.numarScula, MARGINI_OPERATIE.numarScula)) rez.push('numar');
  if (!inMargini(p.diametruScula, MARGINI_OPERATIE.diametru)) rez.push('diametru');
  if (p.formaScula === 'v' && !inMargini(p.unghiV, MARGINI_OPERATIE.unghiV, MARGINI_OPERATIE.unghiVMinim)) rez.push('unghi');
  // Raza colțului toroidalei (ADR 0303 §1): în (0, Ø / 2), strict, ca la ușă (raza cât jumătatea diametrului e o bilă).
  if (p.formaScula === 'toroidala') {
    const r = citesteNumar(p.razaColt ?? ''), d = citesteNumar(p.diametruScula);
    if (r === null || !(r > 0) || (d !== null && !(r < d / 2))) rez.push('raza');
  }
  return rez;
}

/** Valorile de lucru scrise de mână pe freza unui rând (ADR 0291 §3, felia 28.8↑p), ca text: gol = valoarea implicită. */
export type RegimRand = { readonly turatie: string; readonly avans: string; readonly plonjare: string };
export const REGIM_GOL: RegimRand = { turatie: '', avans: '', plonjare: '' };
const gol = (s: string): boolean => s.trim() === '';

/**
 * Câmpurile greșite ale valorilor de lucru scrise de mână, ca la ușa documentului (v27): turația un întreg între 1 și plafon,
 * avansul și plonjarea peste 0, cel mult plafonul. Un câmp gol nu e greșit: ia valoarea implicită a lucrării. O viteză scrisă
 * cu punct sau cu virgulă între mii („18.000”) e greșită (`citesteViteza`, felia 28.9↑f): altfel ar fi 18 rot/min.
 */
export function campuriRegimGresite(r: RegimRand): ReadonlyArray<'turatie' | 'avans' | 'plonjare'> {
  const max = MARGINI_OPERATIE.regimFreza, rez: Array<'turatie' | 'avans' | 'plonjare'> = [];
  const t = citesteViteza(r.turatie), a = citesteViteza(r.avans), p = citesteViteza(r.plonjare);
  if (!gol(r.turatie) && !(t !== null && Number.isInteger(t) && t >= 1 && t <= max)) rez.push('turatie');
  if (!gol(r.avans) && !(a !== null && a > 0 && a <= max)) rez.push('avans');
  if (!gol(r.plonjare) && !(p !== null && p > 0 && p <= max)) rez.push('plonjare');
  return rez;
}

/**
 * Frezele cu turația știută sub prag (felia 28.9↑f), o dată fiecare, după T, apoi după turație: fereastra le spune și cere o
 * bifă înainte de Exportă. Turația necunoscută e a lucrării (18 000 rot/min), deci nu e sub prag.
 */
export function turatiiSubPrag(
  scule: ReadonlyMap<number, ReadonlyMap<string, { readonly turatie: number | undefined }>>, prag: number,
): ReadonlyArray<{ readonly numar: number; readonly turatie: number }> {
  const rez: Array<{ readonly numar: number; readonly turatie: number }> = [];
  for (const [numar, m] of scule) {
    for (const turatie of new Set([...m.values()].map((x) => x.turatie))) if (turatie !== undefined && turatie < prag) rez.push({ numar, turatie });
  }
  return rez.sort((a, b) => a.numar - b.numar || a.turatie - b.turatie);
}

/**
 * Valorile de lucru de scris pe freză (`scula.regim`): `null` fără niciuna scrisă (programul de azi); altfel toate trei, cele
 * goale cu valorile implicite ale lucrării (18 000 rot/min, 1 000 și 300 mm/min); `undefined` cu un câmp greșit.
 */
export function regimDinRand(r: RegimRand): ValoriLucru | null | undefined {
  if (gol(r.turatie) && gol(r.avans) && gol(r.plonjare)) return null;
  if (campuriRegimGresite(r).length > 0) return undefined;
  const x = (s: string, implicit: number): number => (gol(s) ? implicit : citesteViteza(s) ?? implicit);
  return { turatie: x(r.turatie, TURATIE_IMPLICITA), avans: x(r.avans, AVANS_IMPLICIT), plonjare: x(r.plonjare, PLONJARE_IMPLICITA) };
}

/**
 * Z-ul sigur și parcarea de la final (ADR 0291 §3, felia 28.8↑p), cum le ține aplicația, ca text: setări ale ei, de la o
 * fereastră la alta, ca supracursa. `parcare`: rămâne deasupra ultimei tăieturi, merge la XY0 sau la punctul (x, y), față de
 * XY0, în coordonatele programului.
 */
export type SetariAer = { readonly zSigur: string; readonly parcare: 'nu' | 'origine' | 'punct'; readonly x: string; readonly y: string };
export const AER_IMPLICIT: SetariAer = { zSigur: String(Z_SIGUR_IMPLICIT), parcare: 'nu', x: '0', y: '0' };

/** Câmpurile greșite ale Z-ului sigur și ale parcării (X și Y doar pentru un punct ales). */
export function campuriAerGresite(a: SetariAer): ReadonlyArray<'z-sigur' | 'parcare-x' | 'parcare-y'> {
  const rez: Array<'z-sigur' | 'parcare-x' | 'parcare-y'> = [];
  const z = citesteNumar(a.zSigur);
  if (z === null || !zSigurBun(z)) rez.push('z-sigur');
  if (a.parcare === 'punct') {
    const x = citesteNumar(a.x, true), y = citesteNumar(a.y, true);
    if (x === null || !parcareBuna({ x, y: 0 })) rez.push('parcare-x');
    if (y === null || !parcareBuna({ x: 0, y })) rez.push('parcare-y');
  }
  return rez;
}

/**
 * Ce trimite fereastra exportului (`ParametriExport`) din Z-ul sigur și parcare: Z-ul sigur doar când nu e cel implicit, iar
 * parcarea doar când e aleasă (la XY0, punctul (0, 0)), ca exportul fără ele să rămână cererea de dinainte. Cu un câmp greșit,
 * null (Exportă e oprit).
 */
export function parametriAer(a: SetariAer): Pick<ParametriExport, 'zSigur' | 'parcare'> | null {
  if (campuriAerGresite(a).length > 0) return null;
  const z = citesteNumar(a.zSigur) ?? Z_SIGUR_IMPLICIT;
  const parcare = a.parcare === 'origine' ? { x: 0, y: 0 }
    : a.parcare === 'punct' ? { x: citesteNumar(a.x, true) ?? 0, y: citesteNumar(a.y, true) ?? 0 } : undefined;
  return { ...(z !== Z_SIGUR_IMPLICIT ? { zSigur: z } : {}), ...(parcare ? { parcare } : {}) };
}

export const SENSURI: readonly Sens[] = ['urcare', 'opozitie'];
export const CHEI_SENS: Readonly<Record<Sens, CheieSimpla>> = { urcare: 'export.sens.urcare', opozitie: 'export.sens.opozitie' };
