/**
 * Documentul (T16, ADR 0016), din v10: varianta D a planșelor (ADR 0024, decizia owner-ului din 08.10.2026), adică piese cu
 * arbore propriu, puse ca instanțe pe foi, plus operațiile piesei (ADR 0025): profilul stă în piesă și se taie la fel în
 * fiecare instanță, în sensul de tăiere al operației (ADR 0027, v4), cu urechile (ADR 0028, v5), rampa (ADR 0029, v6) și
 * intrările ei (ADR 0030, v7) și degajările colțurilor (ADR 0032, v8). Forma „cale” (ADR 0034, v9) e un contur din linii,
 * arce și cubice, închis sau, din v10, deschis (ADR 0037 §2); profilul are și laturile `stanga` / `dreapta` și marcajul
 * `despartire`. Contractul întreg e în ADR-uri; oracolul independent (`test/oracles/document.ts`) îl citește de acolo, nu
 * de aici.
 *
 * Schemele (valibot), cu judecata de ansamblu a ușii, stau în `schemaDocument.ts`: aici rămân tipurile, plafoanele și
 * numărătoarea, pe care le folosește și pachetul de pornire.
 *
 * Câmpurile necunoscute se păstrează, ca un document scris de o versiune mai nouă să nu piardă date trecând printr-una
 * mai veche. Un câmp nou CU SENS (fața de jos, montajele, sculele) intră doar cu o schemă nouă și o migrare: o versiune
 * veche n-are voie să taie fără să înțeleagă un câmp.
 */
export const VERSIUNE_SCHEMA = 47;

/** Plafoanele stau pe artefact (T23): un document care le trece e refuzat la ușă, nu tăiat. */
export const PLAFON = {
  latura: 10_000,
  grosime: 1_000,
  noduri: 100_000,
  instante: 100_000,
  foi: 1_000,
  adancime: 32,
  idLungime: 64,
  numeLungime: 200,
  campuri: 200,
  campCheie: 200,
  campLungime: 10_000,
  /** Imbricarea întregului JSON, cu câmpurile necunoscute: JSON-ul canonic și clonarea rămân departe de stivă. */
  imbricareJson: 200,
  /** Cât de departe poate sta ceva de originea foii, în mm (instanța și translația compusă din piesă). */
  translatie: 10_000_000,
  /** Scara compusă a unui nod din piesă, pe fiecare coeficient al matricei. */
  scara: 10_000,
  /**
   * Elementele în lume ale tuturor foilor: instanțele înmulțite cu elementele pieselor lor. Cât plafonul de elemente din
   * v1: pânza, CAM-ul, avertismentele și lista sunt liniare în ele.
   */
  elementeLume: 100_000,
  /** Operațiile tuturor pieselor. */
  operatii: 100_000,
  /** Nodurile pe care le referă o singură operație. */
  noduriOperatie: 10_000,
  /** Tăieturile în lume: peste instanțele tuturor foilor, referințele din operațiile piesei lor (ADR 0025). */
  taieturi: 100_000,
  /** Numărul sculei, cum îl scrie postul (`T<n>`). */
  numarScula: 999,
  /** Diametrul sculei, în mm. */
  diametruScula: 100,
  /** Punctele profilului desenat al unei freze (ADR 0304 §1). */
  puncteProfil: 200,
  /**
   * Valorile de lucru ale unei freze (ADR 0300 §5, documentul v27): turația (rot/min), avansul și plonjarea (mm/min), fiecare
   * cel mult atât.
   */
  regimFreza: 100_000,
  /** Versiunea unei freze din bibliotecă (ADR 0300 §5): un întreg sigur, de la 1. */
  revFreza: Number.MAX_SAFE_INTEGER,
  /** Frezele de rest ale unui buzunar sau ale unui fund plat (ADR 0093). */
  freziRest: 8,
  /** Adâncimea și pasul unei operații, în mm (cât grosimea maximă a unei foi). */
  adancimeOperatie: 1_000,
  /** Urechile pe o buclă a traseului (ADR 0028). */
  urechi: 100,
  /** Vârfurile unei căi (ADR 0034). */
  varfuriCale: 50_000,
  /** Vârfurile tuturor căilor pieselor. */
  varfuri: 200_000,
  /** Vârfurile căilor în lume: instanțele înmulțite cu vârfurile căilor piesei lor. Pânza, CAM-ul și clicul sunt liniare în ele. */
  varfuriLume: 1_000_000,
  /** Ghidajele unei foi (ADR 0050). */
  ghidaje: 1_000,
  /** Imaginile unei foi (ADR 0272): ajutoare de desen, sub desen; octeții lor stau în afara documentului. */
  imagini: 100,
  /** Cotele unei foi (ADR 0330). */
  cote: 2_000,
  /** Contururile rețetei unui strat din formă (ADR 0325 §1, felia 19.1↑c). */
  contururiReteta: 10_000,
  /** Vârfurile tuturor contururilor rețetei unui strat (ca vârfurile unei căi). */
  varfuriReteta: 50_000,
} as const;

export type Matrice = { a: number; b: number; c: number; d: number; e: number; f: number };
export type PunctDoc = { x: number; y: number; [cheie: string]: unknown };
/** Segmentul care pleacă dintr-un vârf al căii (ADR 0001): linie, arc (`bulge` = tan(baleiaj / 4)) sau cubică. */
export type SegmentDoc =
  | { tip: 'L'; [cheie: string]: unknown }
  | { tip: 'A'; bulge: number; [cheie: string]: unknown }
  | { tip: 'C'; c1: PunctDoc; c2: PunctDoc; [cheie: string]: unknown };
export type VarfDoc = { p: PunctDoc; s: SegmentDoc; [cheie: string]: unknown };
export type FormaDoc =
  | { tip: 'dreptunghi'; latime: number; inaltime: number; razaColt: number; [cheie: string]: unknown }
  | { tip: 'cerc'; raza: number; [cheie: string]: unknown }
  /**
   * Calea (ADR 0034, ADR 0037 §2): închisă, cu n segmente, sau deschisă, cu n − 1 (ADR 0001): segmentul ultimului vârf al
   * unei căi deschise e `L` și nu se ia în seamă.
   */
  | { tip: 'cale'; inchis: boolean; varfuri: VarfDoc[]; [cheie: string]: unknown }
  | FormaRelief
  | FormaModel;
/**
 * Modul unui strat de relief (ADR 0310 §1, ADR 0311 §7): cum se pune peste compusul straturilor de sub el, pe celulele lui
 * negoale.
 */
export const MODURI_RELIEF = ['aduna', 'scade', 'inalt', 'jos', 'inlocuieste', 'inmulteste'] as const;
export type ModRelief = (typeof MODURI_RELIEF)[number];
/**
 * Profilul unui strat din formă (ADR 0325 §1): înălțimea după distanța d la contur, în mm pe foaie: plan (H), în unghi
 * (d · tan α, α în grade, în (0, 90)), rotunjit (raza ρ > 0, apoi platou la H) sau cupolă (H · √(1 − (1 − d / D)²)).
 */
export type ProfilStrat =
  | { fel: 'plan'; inaltime: number; [cheie: string]: unknown }
  | { fel: 'unghi'; unghi: number; [cheie: string]: unknown }
  | { fel: 'rotunjit'; raza: number; inaltime: number; [cheie: string]: unknown }
  | { fel: 'cupola'; inaltime: number; [cheie: string]: unknown };
/** Un contur închis al rețetei: vârfurile, ca ale unei căi închise (ADR 0001). */
export type ConturReteta = { varfuri: VarfDoc[]; [cheie: string]: unknown };
/**
 * Rețeta unui strat din formă (ADR 0325 §1, răspunsul 1a, felia 19.1↑c): contururile închise, în sistemul grilei reliefului la
 * celula `celula` (mm pe foaie ai unei celule la facere: distanțele s-au măsurat la ea), profilul, înălțimea de start, scara și
 * limita. Cu ea, stratul se redeschide și, unde dalele lipsesc, se reface cu aceeași hartă.
 */
export type RetetaStrat = {
  tip: 'forma'; celula: number; contururi: ConturReteta[]; profil: ProfilStrat; start: number; scara: number; limita?: number;
  [cheie: string]: unknown;
};
/**
 * Un strat al unui relief (ADR 0310 §1): `dale` e amprenta hărții dalelor lui (ADR 0311 §6), cu octeții în afara documentului;
 * `reteta`, ce l-a făcut (un strat din formă, ADR 0325), dacă se poate reface.
 */
/**
 * Un strat al reliefului. `conservativ` (documentul v47, ADR 0350, felia 20.1↑k): valorile sunt maximul suprafeței pe celulă
 * (stratul făcut dintr-un model 3D), nu eșantioane în centrul celulei; CAM-ul le citește ca pe câmpul modelului.
 */
export type StratRelief = { id: string; nume?: string; mod: ModRelief; vizibil: boolean; dale: string; reteta?: RetetaStrat; conservativ?: true; [cheie: string]: unknown };
/**
 * Relieful (ADR 0310 §1, ADR 0311 §1, documentul v28): o grilă de nx × ny celule pătrate de latura `celula` (mm), cu originea
 * în colțul stânga-jos, și straturile ei, de jos în sus. Matricea compusă a elementului e o similitudine.
 */
export type FormaRelief = {
  tip: 'relief'; nx: number; ny: number; celula: number; straturi: StratRelief[]; felie?: FelieForma; [cheie: string]: unknown;
};
/**
 * Felia unui relief sau a unui model 3D (ADR 0394 §2, documentul v43): fereastra [jos, sus] pe Z a câmpului (mm ai elementului,
 * de la baza lui; la model, înaintea scării elementului), 0 ≤ jos < sus ≤ 10 000. Lucrarea taie z′ = clamp(z, jos, sus) − jos;
 * fără felie, câmpul întreg.
 */
export type FelieForma = { jos: number; sus: number; [cheie: string]: unknown };
/** Unitățile unui model 3D (ADR 0350 §2, ADR 0351 §2.1): mm, inch, cm, m. */
export const UNITATI_MODEL = ['mm', 'inch', 'cm', 'm'] as const;
/** Fața de sus a unui model (ADR 0351 §2.2): direcția modelului care ajunge în +Z. */
export const FETE_MODEL = ['sus', 'jos', 'fata', 'spate', 'stanga', 'dreapta'] as const;
/**
 * Așezarea unui model 3D (ADR 0350 §3, ADR 0351 §2), aplicată rețelei înaintea câmpului: unitatea, fața de sus, sferturile de
 * tură, unghiurile libere (grade, în jurul lui X, Y, Z), oglindirea și scara. Lipsa unui câmp = valoarea neutră.
 */
export type AsezareModel = {
  unitate?: (typeof UNITATI_MODEL)[number]; fata?: (typeof FETE_MODEL)[number]; tura?: 0 | 1 | 2 | 3;
  unghiuri?: [number, number, number]; oglX?: boolean; oglY?: boolean; scara?: [number, number, number];
  [cheie: string]: unknown;
};
/**
 * Modelul 3D (ADR 0350 §1, ADR 0351, documentul v38): rețeaua stă în browser, după amprentă (`retea`, SHA-256 a octeților
 * „CVM1”); documentul ține numele fișierului, triunghiurile, cutia rețelei în unitățile fișierului, așezarea, celula câmpului
 * și mărimea rețelei așezate (mm, cu colțul de jos în originea elementului), ca planșa să arate chenarul și fără octeți.
 * Matricea compusă a elementului e o similitudine, ca la relief.
 */
export type FormaModel = {
  tip: 'model'; retea: string; fisier: string; triunghiuri: number;
  cutie: { min: [number, number, number]; max: [number, number, number]; [cheie: string]: unknown };
  asezare: AsezareModel; celula: number; marime: [number, number, number]; felie?: FelieForma;
  [cheie: string]: unknown;
};
/** O formă fără contur (relieful, modelul 3D): nu se taie ca un contur și nu intră în ușile vectorilor. */
export type FormaFaraContur = FormaRelief | FormaModel;
/** O formă cu contur (toate, în afară de relief și model): ce primesc conturul, clicul pe linie, CAM-ul 2D și ușile de export. */
export type FormaContur = Exclude<FormaDoc, FormaFaraContur>;
/** Forma n-are contur (relief sau model 3D, ADR 0310 §1, ADR 0350 §1). */
export function faraContur(f: FormaDoc): f is FormaFaraContur {
  return f.tip === 'relief' || f.tip === 'model';
}
/** Plafonul triunghiurilor unui model (ADR 0350 §2, întrebarea 3). */
export const TRIUNGHIURI_MODEL_MAXIM = 5_000_000;
/** Cel mai mare unghi liber al așezării, în grade (`src/model3d/asezare.ts`, `UNGHI_MAXIM`). */
export const UNGHI_MODEL_MAXIM = 36_000;
/** Cel mult atâtea straturi într-un relief (ADR 0311 §1). */
export const STRATURI_RELIEF_MAXIM = 32;
/** Celulele pe o latură a unui relief (ADR 0311 §1, răspunsul 4a la ADR 0310) și marginile celulei, în mm. */
export const LATURA_RELIEF_MAXIMA = 8192;
export const CELULA_RELIEF_MINIMA = 0.001;
export const CELULA_RELIEF_MAXIMA = 100;
export type ElementNod = {
  tip: 'element'; id: string; nume?: string; forma: FormaDoc; matrice: Matrice; [cheie: string]: unknown;
};
export type GrupNod = { tip: 'grup'; id: string; nume?: string; matrice: Matrice; copii: Nod[]; [cheie: string]: unknown };
export type Nod = ElementNod | GrupNod;
/**
 * Forma frezei (ADR 0090, documentul v14): lipsă = freza plată (ca până în v13); `v` = freza în V, cu unghiul inclus, în
 * grade, în [`UNGHI_V_MINIM`, `UNGHI_V_MAXIM`]. Diametrul e cel al părții tăietoare (cât lasă V-ul la suprafață, cel mult).
 * `varf` (ADR 0092, documentul v16): diametrul vârfului plat al unei freze de gravare (conul trunchiat), în mm; lipsă = vârful
 * ascuțit. Potrivirea lui cu diametrul o judecă lucrarea.
 */
/** Capetele canelurii (ADR 0306 §1): ce face adâncimea la capetele căii. */
export type CaneluraDoc = {
  capete: 'drept' | 'inceput' | 'sfarsit' | 'amandoua' | 'fus';
  /** Lungimea rampei pe cale (mm); cerută la `inceput`, `sfarsit`, `amandoua`. */
  lungimeRampa?: number;
  /** Lipsă = `liniar`. */
  forma?: 'liniar' | 'lin';
  [cheie: string]: unknown;
};
/** Jocul cel mai mare dintre banda de deasupra și freza de dedesubt (ADR 0306 §2), în mm. */
export const JOC_INCRUCISARI_MAXIM = 50;
/** ADR 0306 §2 (v35): cel mult atâtea puncte de inversare pe o operație. */
export const INVERSARI_MAXIME = 10_000;
/**
 * Încrucișările împletite (ADR 0306 §2): `joc` (mm) între banda de deasupra și freza de dedesubt, `lungimeRampa` (mm) a rampei
 * înapoi la adâncime, `forma` (lipsă = `liniar`) și `inversate`, punctele (în coordonatele piesei) ale încrucișărilor întoarse
 * față de alternarea implicită.
 */
/** ADR 0306 §3 (v36): cel mult atâtea puncte pe secțiunea teșirii. */
export const PUNCTE_SECTIUNE_MAXIME = 200;
/**
 * Secțiunea peretelui teșirii (ADR 0306 §3, precizarea din 29.11): în V (unghiul inclus, în grade), un sfert de cerc (convex,
 * muchia rotunjită, sau concav, scobit) sau o linie frântă de perechi [d, z] (distanța de la contur, adâncimea), de la [0, 0],
 * cu d și z care nu scad. După capătul ei, peretele coboară vertical până la adâncimea operației.
 */
export type SectiuneTesireDoc =
  | { fel: 'v'; unghi: number; [cheie: string]: unknown }
  | { fel: 'rotund'; raza: number; spre: 'convex' | 'concav'; [cheie: string]: unknown }
  | { fel: 'puncte'; puncte: Array<[number, number]>; [cheie: string]: unknown };
/** Teșirea cu profil (ADR 0306 §3, documentul v36): secțiunea peretelui; potrivirea cu desenul o judecă lucrarea. */
export type TesireDoc = { sectiune: SectiuneTesireDoc; [cheie: string]: unknown };
/**
 * Perna (Raised Round, ADR 0306 §4, documentul v39), pe o teșire: `sens` (ridicat: insula rămâne și foaia coboară în jur, pe o
 * bandă de lățimea `margine`; adâncit: regiunea coboară), `inaltime` (`latime`: secțiunea întinsă pe lățimea locală, până la axa
 * medială; `distanta`: din distanța la contur, deci o parte îngustă iese mai joasă). Potrivirea cu operația și marginea față de
 * freză le judecă lucrarea.
 */
export type PernaDoc = { sens: 'ridicat' | 'adancit'; inaltime: 'latime' | 'distanta'; margine?: number; [cheie: string]: unknown };
/** ADR 0307 (v41): cel mai mare unghi al rândurilor texturii, în modul (grade). */
export const UNGHI_TEXTURA_MAXIM = 360;
/**
 * Textura din freză (ADR 0307, documentul v41), pe o operație `textura`: `unghi` (al rândurilor, în grade), lungimea scobiturii
 * (`lungimeMin` … `lungimeMax`, mm), `suprapunere` (cea mai mare, mm), `adancimeMin` (adâncimea cea mai mică; cea mai mare e
 * adâncimea operației), `samanta` (un întreg: aceeași sămânță, același program), `forma` scobiturii (`arc`, parabola, sau `v`)
 * și `margine` (`inauntru`: toată tăietura în desen; `centru`: centrul frezei pe desen). Distanța dintre rânduri e `pasLateral`.
 * Potrivirea valorilor între ele și cu freza o judecă lucrarea.
 */
export type TexturaDoc = {
  unghi: number;
  lungimeMin: number;
  lungimeMax: number;
  suprapunere: number;
  adancimeMin: number;
  samanta: number;
  forma: 'arc' | 'v';
  margine: 'inauntru' | 'centru';
  [cheie: string]: unknown;
};
export type IncrucisariDoc = {
  joc: number;
  lungimeRampa: number;
  forma?: 'liniar' | 'lin';
  inversate?: Array<{ x: number; y: number; [cheie: string]: unknown }>;
  [cheie: string]: unknown;
};
export type FormaSculaDoc = FormaV | FormaBila | FormaToroidala | FormaProfil;
export type FormaV = { tip: 'v'; unghi: number; varf?: number; [cheie: string]: unknown };
/**
 * Freza bilă (ADR 0312 §1, documentul v29): capătul e o semisferă de rază diametru / 2. Ușa o primește pe orice freză; unde
 * se poate folosi o judecă lucrarea (`motivFormaPeOperatie`): azi, pe finisarea reliefului și pe linie (canelura, ADR 0303).
 */
export type FormaBila = { tip: 'bila'; [cheie: string]: unknown };
/**
 * Freza toroidală (ADR 0303 §1, documentul v31): discul plat cu colțul rotunjit de rază `raza` (mm), 0 < raza < diametru / 2,
 * judecată la ușă (o freză cu raza cât jumătatea diametrului e o bilă și se scrie așa). Unde se poate folosi o judecă lucrarea
 * (`motivFormaPeOperatie`): azi, doar pe linie (canelura, 16.A↑e-3).
 */
export type FormaToroidala = { tip: 'toroidala'; raza: number; [cheie: string]: unknown };
/**
 * Profilul desenat (ADR 0304 §1, documentul v32): linii între puncte [r, h] (mm), de la (0, 0) la (diametru / 2, h_max), cu r
 * strict crescător, h nedescrescător, 2 … `PLAFON.puncteProfil` puncte, judecate la ușă. Unde se poate folosi o judecă lucrarea
 * (`motivFormaPeOperatie`): în f-1, nicăieri încă.
 */
export type FormaProfil = { tip: 'profil'; puncte: Array<[number, number]>; [cheie: string]: unknown };
/** De unde vine copia unei freze (ADR 0300 §5, v27): id-ul ei din biblioteca „Frezele mele” și versiunea copiată. */
export type OrigineFreza = { id: string; rev: number; [cheie: string]: unknown };
/**
 * Valorile de lucru ale unei freze (ADR 0300 §5, v27): turația (rot/min, întreagă), avansul și plonjarea (mm/min). Lipsă,
 * lucrarea folosește regimul ei implicit (`REGIM_IMPLICIT`), deci programele de până la v27 rămân octet cu octet.
 */
export type RegimFreza = { turatie: number; avans: number; plonjare: number; [cheie: string]: unknown };
/**
 * Scula unei operații. Din v27 (ADR 0300 §5): `biblioteca` (originea copiei, fără efect asupra tăierii), `regim` (valorile de
 * lucru ale frezei) și `tais` (lungimea tăișului, mm: o adâncime mai mare e refuzată la export). Din v42 (ADR 0392 §1):
 * `lungimeLibera` (cât iese freza din mandrină, de la vârf la fața piuliței, mm) și `coada` (diametrul cozii, mm; lipsă = al
 * frezei), pentru coliziunea cu mandrina și cu motorul; fără `lungimeLibera`, nimic nu se judecă.
 */
export type Scula = {
  numar: number; nume: string; diametru: number; forma?: FormaSculaDoc;
  biblioteca?: OrigineFreza; regim?: RegimFreza; tais?: number; lungimeLibera?: number; coada?: number; [cheie: string]: unknown;
};
export const UNGHI_V_MINIM = 1;
export const UNGHI_V_MAXIM = 179;
/** Unghiul implicit al frezei în V (ADR 0090), în grade: în fereastra exportului și la rolul V-carve din panou (ADR 0112). */
export const UNGHI_V_IMPLICIT = 60;
/**
 * Înălțimea conului unei freze în V (ADR 0090, ADR 0092): cât poate coborî partea ei tăietoare, ((diametrul − vârful) / 2) ·
 * cot(unghi / 2), în mm. Lucrarea V-carve-ului refuză o regiune care cere mai mult; rolul din panou nu cere mai mult (ADR 0112).
 */
export function inaltimeConV(diametru: number, unghi: number, varf = 0): number {
  return ((diametru - varf) / 2) * (1 / Math.tan((unghi * Math.PI) / 360));
}
/** Pasul lateral cu care pornește un buzunar nou: 40 % din diametrul frezei (ADR 0069 §1), la 0,1 mm. */
export const pasLateralImplicit = (diametru: number): number => Math.round(diametru * 4) / 10;
/**
 * Latura profilului: exterior / interior pe contururile închise, pe linie pe oricare, stânga / dreapta (partea FREZEI, în
 * sensul desenului, ADR 0037 §3) pe căile deschise. Potrivirea cu `inchis` o judecă CAM-ul, nu ușa (ADR 0037 §2).
 */
export type Latura = 'exterior' | 'interior' | 'pe-linie' | 'stanga' | 'dreapta';
/** Sensul de tăiere (ADR 0027), cu axul M3: urcare = materialul păstrat în dreapta sensului de mers. */
export type Sens = 'urcare' | 'opozitie';
/**
 * Direcția unei tăieturi pe linie (ADR 0092, documentul v16): `invers` = în sens opus desenului; `scurt` = o cale deschisă
 * pornește din capătul mai apropiat de unde a rămas freza. Lipsă = în sensul desenului (ca până în v15).
 */
export type Directie = 'invers' | 'scurt';
/**
 * Urechile unei operații de profil (ADR 0028): câte pe fiecare buclă, lungimea palierului pe traseul centrului frezei și
 * grosimea punții de la fața de jos a foii, în mm.
 */
export type Urechi = { numar: number; latime: number; grosime: number; [cheie: string]: unknown };
/**
 * Unde stau urechile pe buclă (ADR 0211, documentul v26): la distanțe egale (lipsă = „egale”, ca până în v25), alese de om
 * („alese”, cu punctele lui în `locuri`), unde ține lemnul („lemn”) sau după o regulă (pe laturile lungi, scurte, la mijlocul
 * fiecărei laturi). „lemn” și regulile le aduc feliile 11.3↑e și 11.3↑f: până atunci, exportul le refuză cu motiv.
 */
export type ModUrechi = 'egale' | 'alese' | 'lemn' | 'lungi' | 'scurte' | 'mijloc';
export const MODURI_URECHI: readonly ModUrechi[] = ['egale', 'alese', 'lemn', 'lungi', 'scurte', 'mijloc'];
/** Un loc ales al unei urechi (ADR 0211): un punct în coordonatele elementului (ale formei lui, înaintea matricei lui). */
export type LocUreche = { x: number; y: number; [cheie: string]: unknown };
/**
 * Urechile unei operații (v26): ca `Urechi`, cu modul locurilor și, doar la „alese”, punctele alese pe fiecare element al
 * operației (cel mult `PLAFON.urechi` pe element). Punțile dopului decupat (ADR 0174) rămân `Urechi`, fără locuri.
 */
export type UrechiOperatie = Urechi & { mod?: ModUrechi; locuri?: Record<string, LocUreche[]> };
/** Rampa unei operații de profil (ADR 0029): lungimea în plan, de-a lungul buclei, pe care freza coboară o trecere (mm). */
export type Rampa = { lungime: number; [cheie: string]: unknown };
/** Intrările și ieșirile unei operații de profil (ADR 0030): raza sfertului de cerc, pe traseul centrului frezei (mm). */
export type Intrari = { raza: number; [cheie: string]: unknown };
/** Degajările colțurilor unei operații de profil (ADR 0032): dog-bone pe bisectoare sau T-bone în peretele mai lung. */
export type Colturi = { tip: 'dog-bone' | 't-bone'; [cheie: string]: unknown };
/**
 * `despartire` (ADR 0037 §2, §8, decizia owner-ului din 13.10): tăietura deschisă prin toată foaia care desparte foaia,
 * marcată de om; se taie la urmă. Lipsă = nemarcată: aplicația n-o ghicește.
 */
export type Operatie = {
  id: string; tip: TipOperatie; noduri: string[]; scula: Scula; latura: Latura; sens: Sens; adancime: number; pas: number;
  urechi: UrechiOperatie | null; rampa: Rampa | null; intrari: Intrari | null; colturi: Colturi | null; despartire?: boolean;
  /**
   * Pe un profil pe o parte cu freza profilată (ADR 0306 §5, documentul v33), cât se mută drumul față de cel al marginii
   * profilate, în mm: pozitiv spre deșeu, negativ spre piesă (umărul). Lipsă = 0. Limitele (sub r(0) spre piesă, sub
   * r(d) − r(0) spre deșeu, la adâncimea d) și felul frezei sunt ale lucrării, nu ale ușii.
   */
  decalare?: number;
  /**
   * Canelura cu capetele în rampă (ADR 0306 §1, felia 16.B↑b): pe un profil pe linie, pe o cale deschisă, adâncimea crește de la
   * 0 la `adancime` pe `lungimeRampa` (la „fus”, pe toată lungimea, până la mijloc), liniar sau lin. Lipsă = capete drepte.
   * Potrivirea cu latura, calea și lungimea o judecă lucrarea.
   */
  canelura?: CaneluraDoc;
  /**
   * Încrucișările împletite (ADR 0306 §2, felia 16.B↑c): pe un profil pe linie, căile operației se taie; la fiecare încrucișare,
   * o trecere e deasupra și cealaltă oprită în jurul ei. Lipsă = căile se taie una peste alta, ca până acum. Potrivirea cu
   * operația și refuzurile geometrice le judecă lucrarea.
   */
  incrucisari?: IncrucisariDoc;
  /**
   * Pe o teșire (ADR 0306 §3, documentul v36), secțiunea peretelui; cerută pe o teșire, împreună cu `pasLateral` (distanța dintre
   * inele). Fundul plat cu freza dreaptă e `fundPlat`, ca la V-carve.
   */
  tesire?: TesireDoc;
  /**
   * Pe o teșire (ADR 0306 §4, documentul v39), perna: secțiunea teșirii întinsă pe toată forma, ridicată sau adâncită. Lipsă =
   * teșirea de până acum (§3).
   */
  perna?: PernaDoc;
  /**
   * Pe o textură (ADR 0307, documentul v41), rândurile și scobiturile; cerută pe o textură, împreună cu `pasLateral` (distanța
   * dintre rânduri).
   */
  textura?: TexturaDoc;
  /** Pe un buzunar (ADR 0069), distanța dintre inele, în mm; un profil n-o are (ușa o cere doar pe buzunar). */
  pasLateral?: number;
  /** Pe un buzunar (ADR 0076, documentul v12), cum coboară freza în material; lipsă = plonjarea dreaptă (ca în v11). */
  coborare?: Coborare;
  /**
   * Pe o găurire (ADR 0087, documentul v13), la al câtelea pas freza iese din gaură, la Z-ul de siguranță (între, se retrage
   * `RETRAGERE_PARTIALA` mm, cât să rupă așchia); lipsă = 1, la fiecare pas.
   */
  retragereCompleta?: number;
  /** Pe un V-carve (ADR 0091, documentul v15), freza dreaptă care scoate fundul plat; lipsă = fundul rămâne (ca în v14). */
  fundPlat?: FundPlat;
  /** Pe o tăietură pe linie (ADR 0092, documentul v16), direcția ei; lipsă = în sensul desenului. */
  directie?: Directie;
  /**
   * Pe un buzunar (ADR 0093, documentul v17), frezele de rest, după freza operației: fiecare mai mică decât cea dinainte,
   * doar unde aceea n-a ajuns (colțuri, fâșii înguste). Lipsă = una singură (ca în v16).
   */
  rest?: FrezaRest[];
  /**
   * Pe un buzunar (ADR 0094, documentul v18), strategia: `paralel` = linii paralele la `unghi` grade față de X, în [0, 180), cu
   * trecerea de profil pe margine. Lipsă = inelele paralele cu conturul (ca în v17).
   */
  strategie?: StrategieBuzunar;
  /**
   * Locul operației în ordinea de mână a foii (ADR 0133, documentul v19), un întreg în [0, `PLAFON.operatii`]. Lipsă pe toate
   * operațiile pieselor foii = ordinea automată (ca în v18); o operație fără rang, într-o foaie cu ranguri, vine la capăt.
   */
  rang?: number;
  /**
   * Incrustația: operația e locașul și își declară dopul, calculat din același desen la fiecare export. Pe un V-carve, în V
   * (ADR 0170, documentul v20); pe un buzunar, cu pereți drepți (ADR 0171, documentul v21). Lipsă = o operație obișnuită.
   */
  incrustatie?: Incrustatie;
  /**
   * Pe o finisare a reliefului (ADR 0312 §2, documentul v29, cerut acolo): unghiul liniilor paralele față de axa X a
   * reliefului, în [0, 180); `nealiniat` = liniile nu urmează centrele celulelor; `margine: 'trece'` = freza trece de marginea
   * reliefului; `planZero` = adâncimea planului zero sub fața plăcii, în mm (lipsă = vârful compusului la fața plăcii).
   */
  finisare?: Finisare;
  /**
   * Pe o degroșare a reliefului (ADR 0313 §2, documentul v30, cerut acolo): `adaos` = cât lemn rămâne deasupra modelului, în
   * orice direcție, pentru finisare, în mm; `unghi`, `margine` și `planZero` ca la finisare.
   */
  degrosare?: Degrosare;
  /**
   * Pe o finisare sau o degroșare (ADR 0350 §6, „Forma în document (20.1↑f-3)”): unde taie operația; lipsă = tot (ca înainte).
   * Pe alt fel de operație, lucrarea o refuză.
   */
  zona?: ZonaOperatie;
  [cheie: string]: unknown;
};
/**
 * Din v45 (felia 19.1↑l, ADR 0327): `podea: 'plan-zero'` pune podeaua la planul zero, socotită în lucrare din relief
 * (niciodată mai sus de cel mai jos punct al lui), cu `adancime` ca margine de jos; lipsă = podeaua la `adancime`, ca până acum.
 */
export type Finisare = { unghi: number; nealiniat?: true; margine?: 'trece'; planZero?: number; podea?: 'plan-zero'; [cheie: string]: unknown };
export type Degrosare = { adaos: number; unghi: number; margine?: 'trece'; planZero?: number; podea?: 'plan-zero'; [cheie: string]: unknown };
/**
 * Zona unei finisări sau degroșări (ADR 0350 §6, felia 20.1↑f-3): un dreptunghi în sistemul piesei (după matricea rădăcinii),
 * contururile închise `noduri` ale piesei (par-impar) sau silueta modelului lărgită cu `distanta`; `margine` = regula marginii
 * (lipsă: freza rămâne în zonă); `inJur` = nivelul din jurul modelului, unde câmpul e gol (lipsă: fundul, ca azi), cu `nivel`
 * (mm sub fața plăcii) la `inJur: 'nivel'`.
 */
export type ZonaOperatie = {
  fel: 'dreptunghi' | 'vectori' | 'contur';
  x?: number; y?: number; w?: number; h?: number; unghi?: number;
  noduri?: string[];
  distanta?: number;
  margine?: 'centru' | 'trece';
  inJur?: 'nivel' | 'fata';
  nivel?: number;
  [cheie: string]: unknown;
};
/** ADR 0350, „Forma în document (20.1↑f-3)”: cele mai multe noduri ale unei zone „vectori”. */
export const NODURI_ZONA_MAXIM = 1_000;
/** ADR 0312 §2: marginea lui `finisare.planZero`, în mm (ca adâncimea unei operații). */
export const PLAN_ZERO_MAXIM = 1_000;
/** ADR 0313 §2: cel mai mare adaos al unei degroșări, în mm. */
export const ADAOS_MAXIM = 10;
/** ADR 0313 §6: adaosul cu care pornește o degroșare nouă (rolul „Relief 3D”), în mm. */
export const ADAOS_IMPLICIT = 0.5;
export type StrategieBuzunar = { fel: 'paralel'; unghi: number; [cheie: string]: unknown };
/**
 * Incrustația în V (ADR 0170 §1, documentul v20), pe locaș (un V-carve de adâncime D): `joc` = jocul pentru clei de sub dop,
 * g, deci dopul se sapă de la adâncimea de start S = D − g; `fierastrau` = spațiul dintre plăci după lipire, H (dopul se sapă
 * până la S + H); `margine` = cât lemn rămâne în jurul cutiei desenului pe semifabricatul dopului, în mm; `jurDop` = ce se
 * întâmplă cu lemnul din jurul dopului: `fata`, fața semifabricatului coborâtă toată, sau `banda`, o bandă îngustă săpată cu
 * V-ul, apoi decuparea (ADR 0172, documentul v22: valorile ei în `banda`; lipsă = cele implicite). Potrivirea (freza ascuțită,
 * conul, jocul față de D) e a lucrării.
 */
export type IncrustatieV = {
  fel: 'v'; joc: number; fierastrau: number; margine: number; jurDop: 'fata' | 'banda'; banda?: BandaDop; [cheie: string]: unknown;
};
/**
 * Banda îngustă din jurul dopului în V și decuparea lui (ADR 0172, documentul v22), cu `jurDop: 'banda'`: `latime` = lățimea
 * benzii, mm (lipsă = cea mai mică, socotită de lucrare); `decupare` = dopul decupat prin placă, cu punți (fără ea, doar banda;
 * dopul îl taie omul); `grosimePlaca` = grosimea plăcii dopului, prin care trece decuparea; `freza` = freza decupării, dacă nu e
 * cea a fundului plat; `punti` = câte pe buclă, lățimea lemnului rămas și grosimea lui de la fundul plăcii (ca urechile).
 */
export type BandaDop = {
  latime?: number; decupare: boolean; grosimePlaca: number; freza?: Scula; punti: Urechi; [cheie: string]: unknown;
};
/**
 * Incrustația cu pereți drepți (ADR 0171 §1, documentul v21), pe locaș (un buzunar de adâncime D): `jocLateral` = jocul dintre
 * pereții dopului și ai locașului, c; `dop` = cum se face dopul: `ridicat` pe semifabricatul lui (fața din jur coborâtă,
 * întors și lipit) sau `decupat` prin placa lui, cu punți (pus fără întoarcere); `sprijin` = pe ce stă dopul ridicat: pe
 * `fund` (înalt de D + H; între plăci rămâne H) sau pe `fata` coborâtă (înalt de D − g; sub el rămâne g); `joc` = g;
 * `fierastrau` = H, ce rămâne peste placă (și grosimea dopului decupat e D + H); `margine` ca la V; `frezeDop` = frezele
 * dopului, dacă nu sunt ale locașului (prima, apoi cele de rest). Locașul se închide cu raza celei mai mici freze a dopului
 * minus c, iar dopul e conturul tăiat al locașului micșorat cu c (colțurile potrivite). `punti` (ADR 0174, documentul v24): punțile
 * dopului decupat, ca urechile; fără ele, cele implicite (4 × 4 × 1 mm). Documentul v25 (ADR 0175): `locas` = `gaura` (prin
 * foaie: adâncimea e grosimea foii plus supracursa; lipsă = buzunar), `treapta` = umărul (adâncimea d, lățimea s, spre interior
 * sau spre exterior) și `sprijin` = `umar` (dopul în trepte pe umăr; ADR 0175, felia 12.1↑f-2).
 */
export type IncrustatieDreapta = {
  fel: 'drept'; jocLateral: number; dop: 'ridicat' | 'decupat'; sprijin: 'fund' | 'fata' | 'umar'; joc: number; fierastrau: number;
  margine: number; frezeDop?: FrezaRest[]; punti?: Urechi; locas?: 'buzunar' | 'gaura'; treapta?: TreaptaIncrustatie;
  [cheie: string]: unknown;
};
/** Umărul incrustației în trepte (ADR 0175): adâncimea d de la fața plăcii, lățimea s, încotro (lipsă = spre interior). */
export type TreaptaIncrustatie = { adancime: number; latime: number; spre?: 'interior' | 'exterior'; [cheie: string]: unknown };
export type Incrustatie = IncrustatieV | IncrustatieDreapta;
/** Jocul cel mai mic pentru clei (ADR 0170 §4), în mm: de două ori creasta inelelor V din colțurile fundului plat (0,05). */
export const JOC_INCRUSTATIE_MINIM = 0.1;
/** Valorile cu care pornește o incrustație nouă (ADR 0170, răspunsul 3: două valori, implicit 0,5 și 2 mm; marginea 5 mm). */
export const INCRUSTATIE_IMPLICITA: IncrustatieV = { fel: 'v', joc: 0.5, fierastrau: 2, margine: 5, jurDop: 'fata' };
/**
 * Valorile cu care pornește o incrustație cu pereți drepți (ADR 0171, răspunsurile: jocul lateral 0,1 mm, ca în criteriul din
 * prag; dopul ridicat, pe fund; jocul de sub dop 0,5 și spațiul de deasupra 2 mm, ca la V; marginea 5 mm).
 */
export const INCRUSTATIE_DREAPTA_IMPLICITA: IncrustatieDreapta = {
  fel: 'drept', jocLateral: 0.1, dop: 'ridicat', sprijin: 'fund', joc: 0.5, fierastrau: 2, margine: 5,
};
/**
 * Lățimea umărului cu care pornește o treaptă nouă (ADR 0175 §5), în mm; adâncimea lui pornește de la jumătatea locașului (la
 * gaură, a foii). Alegerea autorului: un umăr de 3 mm încape și la literele mici tăiate cu Ø3.
 */
export const LATIME_UMAR_IMPLICITA = 3;
/**
 * O freză de rest (ADR 0093): plată, cu distanța dintre inelele ei, în mm (cel mult raza ei). Potrivirea (mai mică decât
 * freza dinainte, plată, alt număr) o judecă lucrarea.
 */
export type FrezaRest = { scula: Scula; pasLateral: number; [cheie: string]: unknown };
/**
 * Fundul plat al unui V-carve (ADR 0091): freza dreaptă (plată; numărul ei e al altei freze decât V-ul) și distanța dintre
 * inelele ei, în mm (cel mult raza ei). Potrivirea o judecă lucrarea.
 */
export type FundPlat = { scula: Scula; pasLateral: number; rest?: FrezaRest[]; [cheie: string]: unknown };
/**
 * Coborârea în buzunar (ADR 0076): `plonjare` (dreaptă, ca până în v11), `rampa` (de-a lungul primului inel, cu `unghi`
 * grade față de orizontală), `zigzag` (dus-întors pe primii `lungime` mm ai inelului, cu panta cel mult `unghi`) sau `elice`
 * (pe un cerc de rază `raza` mm, cu `unghi`). Unghiul e în (0, 45]; potrivirea cu buzunarul o judecă lucrarea.
 */
export type Coborare =
  | { fel: 'plonjare'; [cheie: string]: unknown }
  | { fel: 'rampa'; unghi: number; [cheie: string]: unknown }
  | { fel: 'zigzag'; unghi: number; lungime: number; [cheie: string]: unknown }
  | { fel: 'elice'; unghi: number; raza: number; [cheie: string]: unknown };
/** Unghiul cel mai mare al rampei, al zigzagului și al elicei, în grade. */
export const UNGHI_COBORARE_MAXIM = 45;
/**
 * Pragurile de jos ale coborârii (ADR 0076 §1), judecate de lucrare și de dialog: unghiul (grade; sub el, drumul de coborâre
 * ajunge de sute de ori lungimea buclei), zigzagul (mm, ca rampa minimă a profilului, ADR 0029 §2), raza elicei (mm; mai mică,
 * e o plonjare cu alt nume).
 */
export const COBORARE_MINIME = { unghi: 0.5, lungime: 1, raza: 0.5 } as const;
/**
 * Felul operației (ADR 0069, documentul v11): `profil` taie conturul; `buzunar` scoate materialul dinăuntrul unui contur
 * închis, până la adâncime, în inele paralele cu conturul, la `pasLateral` mm unul de altul (cel mult raza frezei). Pe un
 * buzunar, latura e `interior` (freza stă înăuntru), iar urechile, rampa, intrările, degajările și despărțirea nu există.
 * `gaurire` (ADR 0087, documentul v13) găurește un cerc: în pași, în centru, dacă cercul e cât freza; în elice, pe perete,
 * dacă e mai mare (cel mult de două ori freza). Ca pe buzunar, latura e `interior`, iar ce e al profilului nu există.
 * `vcarve` (ADR 0090, documentul v14) sapă regiunea contururilor închise (par-impar) cu freza în V, pe axa ei medială, până
 * la adâncimea operației (cea maximă); latura e `interior`, ce e al profilului nu există, iar freza trebuie să fie în V.
 */
export type TipOperatie = 'profil' | 'buzunar' | 'gaurire' | 'vcarve' | 'finisare' | 'degrosare' | 'tesire' | 'textura';
/** Cel mai mare număr de pași dintre două ieșiri complete ale găuririi (ADR 0087). */
export const RETRAGERE_COMPLETA_MAXIMA = 100;
/**
 * `inaltimeImprimanta` (ADR 0191, felia 3.6l): înălțimea piesei plate pe imprimanta 3D, în mm, ținută în proiect din dialogul
 * „Din desen…”; lipsă = cea aleasă acolo pentru toate. Nu schimbă nimic din ce se taie, deci a intrat fără schemă nouă (ca
 * ghidajele foii, ADR 0050).
 */
export type Piesa = { id: string; nume?: string; radacina: Nod; operatii: Operatie[]; inaltimeImprimanta?: number; [cheie: string]: unknown };
export type Stoc = { latime: number; inaltime: number; grosime: number; [cheie: string]: unknown };
/**
 * Literele unei plăcuțe (ADR 0210 §4, §7; v23): pentru un grup de text cu câmpuri al piesei, textul așezat cu valorile
 * instanței (`continut`), literele lui (`copii`, în locul copiilor grupului) și, pe fiecare operație a piesei, literele pe
 * care le taie (`operatii`). Lumea (`lume.ts`) le pune în locul literelor șablonului: pânza, CAM-ul și verificarea le văd
 * fără să știe de CSV.
 */
export type TextePlacuta = { continut: string; copii: Nod[]; operatii: Record<string, string[]>; [cheie: string]: unknown };
export type Instanta = {
  id: string; piesa: string; x: number; y: number; rotire: number; campuri?: Record<string, string>;
  texte?: Record<string, TextePlacuta>; [cheie: string]: unknown;
};
/**
 * Un ghidaj al foii (ADR 0050): linia verticală `x = poz` (axa `x`) sau orizontală `y = poz` (axa `y`), în mm ai foii. Nu
 * schimbă nimic din ce se taie, deci a intrat fără schemă nouă: o versiune care nu-l știe îl păstrează necunoscut.
 */
export type Ghidaj = { id: string; axa: 'x' | 'y'; poz: number; [cheie: string]: unknown };
/**
 * O imagine a foii (ADR 0272): un ajutor de desen, sub desen, nici tăiat, nici exportat. `sursa` e amprenta SHA-256 a
 * octeților ei (64 de cifre hexazecimale), păstrați în afara documentului (`src/app/imaginiFoaie.ts`). Centrul (`x`, `y`)
 * și mărimea (`latime`, `inaltime`) sunt în mm ai foii (Y în sus), `rotire` în grade, trigonometric, ca la instanțe;
 * `opacitate` în (0, 1]. `fixata`: clicurile trec prin ea, la desen. Nu schimbă ce se taie, deci a intrat fără schemă
 * nouă, ca ghidajele.
 */
export type ImagineFoaie = {
  id: string; sursa: string; nume?: string; x: number; y: number; latime: number; inaltime: number; rotire: number;
  opacitate: number; vizibila: boolean; fixata: boolean; [cheie: string]: unknown;
};
/**
 * Locul unei ancore pe forma ei (ADR 0330 §2), în conturul elementului în lume (`conturElement`): vârful `k`, mijlocul
 * segmentului `k`, centrul arcului `k`, cadranul `q` (0–3, axele elementului) al arcului `k`, sau punctul `i` (0–8, rândurile de
 * jos în sus, coloanele de la stânga la dreapta) al cutiei elementului.
 */
export type LocCota =
  | { fel: 'varf' | 'mijloc' | 'centru'; k: number; [cheie: string]: unknown }
  | { fel: 'cadran'; k: number; q: number; [cheie: string]: unknown }
  | { fel: 'cutie'; i: number; [cheie: string]: unknown };
/** Legătura unei ancore de o formă (ADR 0330 §3): elementul (instanța și nodul), locul și câte segmente avea forma la legare. */
export type LegaturaCota = { instanta: string; nod: string; loc: LocCota; n: number; [cheie: string]: unknown };
/** O ancoră: punctul văzut ultima oară, în mm ai foii, și, la o cotă legată, legătura. */
export type AncoraCota = { x: number; y: number; legatura?: LegaturaCota; [cheie: string]: unknown };
/**
 * Felurile cunoscute ale unei cote (ADR 0330 §4): lanțul și linia de bază sunt cote liniare puse una după alta. Lista lor, ca
 * valoare, stă în `cote.ts` (în afara pachetului de pornire).
 */
export type FelCota = 'orizontala' | 'verticala' | 'aliniata' | 'raza' | 'diametru' | 'unghi' | 'lungime' | 'pozitie';
/**
 * Unde stă linia cotei (ADR 0330 §2): la cotele liniare, `d` e distanța liniei de cotă de primul punct, pe normala din stânga
 * direcției măsurate; la rază și diametru, cât iese linia dincolo de punctul de pe cerc; la unghi, raza arcului, iar `s1` și
 * `s2` (±1) aleg semidreptele (unghiul din cele patru); la lungime (felia 10.4↑e-2), `d` e lungimea liniei etichetei, iar `u`
 * direcția ei, în grade; la poziție (documentul v46, ADR 0331 §4), `d` e lungimea liniei, cu semn (în sus sau la dreapta, ori
 * invers), iar `u` cotul ei pe axă, în mm.
 */
export type LinieCota = { d: number; s1?: number; s2?: number; u?: number; [cheie: string]: unknown };
/**
 * O cotă a foii (ADR 0330): nu se taie, deci a intrat fără schemă nouă, ca ghidajele. `puncte`: 2 la cotele liniare, la rază
 * și la diametru (centrul, apoi punctul de pe cerc), 3 sau 4 la unghi (vârful și câte un punct pe fiecare latură, sau două
 * laturi); 1 sau 2 la poziție (punctul și, la cerere, zero-ul; documentul v46), cu `axa` x sau y. `text`: textul cotei, cu `<>` pentru valoare. Stilul nu e al cotei, ci al setărilor (ADR 0330 §6). O cotă cu un fel
 * necunoscut (a unei versiuni mai noi) se păstrează neatinsă.
 */
export type Cota = { id: string; fel: string; puncte?: AncoraCota[]; linie?: LinieCota; text?: string; [cheie: string]: unknown };
/**
 * Foaia (ADR 0024). `material` (ADR 0210 §1) e o etichetă scrisă de om („MDF alb 18”), pentru lista de tăiere și numele
 * fișierelor: nu schimbă ce se taie, deci a intrat fără schemă nouă. Un document mai vechi îl poate avea ca un câmp
 * necunoscut, cu orice valoare: eticheta e doar textul (`materialFoaie`), restul rămâne neatins.
 */
export type Foaie = {
  id: string; nume?: string; material?: unknown; stoc: Stoc; instante: Instanta[]; ghidaje?: Ghidaj[]; imagini?: ImagineFoaie[];
  /** Cotele foii (ADR 0330), judecate de ușă pe documentul brut (`problemaCote`). */
  cote?: Cota[];
  [cheie: string]: unknown;
};
export type Document = { schema: 47; rev: number; piese: Piesa[]; foi: Foaie[]; [cheie: string]: unknown };

/** Nodurile unei piese, în preordine, cu adâncimea lor (rădăcina are 1). Iterativ: arborele poate fi adânc. */
export function noduriPiesa(radacina: Nod): Array<{ readonly nod: Nod; readonly adancime: number }> {
  const rez: Array<{ nod: Nod; adancime: number }> = [];
  const stiva: Array<{ nod: Nod; adancime: number }> = [{ nod: radacina, adancime: 1 }];
  while (stiva.length > 0) {
    const x = stiva.pop();
    if (!x) break;
    rez.push(x);
    if (x.nod.tip === 'grup') {
      for (let i = x.nod.copii.length - 1; i >= 0; i--) {
        const c = x.nod.copii[i];
        if (c) stiva.push({ nod: c, adancime: x.adancime + 1 });
      }
    }
  }
  return rez;
}

/** Forma e o cale deschisă (ADR 0037): fără coarda de închidere. */
export function esteCaleDeschisa(f: FormaDoc): boolean {
  return f.tip === 'cale' && !f.inchis;
}

export function areArce(f: FormaDoc): boolean {
  if (faraContur(f)) return false;
  if (f.tip === 'cale') return f.varfuri.some((x) => x.s.tip === 'A');
  return f.tip === 'cerc' || f.razaColt > 0;
}

/** Cât ocupă documentul din plafoanele lui: nodurile, instanțele, elementele în lume și vârfurile căilor (ADR 0034). */
export type Numaratoare = {
  readonly noduri: number; readonly instante: number; readonly elementeLume: number; readonly operatii: number; readonly taieturi: number;
  readonly varfuri: number; readonly varfuriLume: number;
};

export function numara(d: Document): Numaratoare {
  const elementePiesa = new Map<string, number>();
  const referintePiesa = new Map<string, number>();
  const varfuriPiesa = new Map<string, number>();
  let noduri = 0;
  let operatii = 0;
  let varfuri = 0;
  for (const p of d.piese) {
    let elemente = 0;
    let varfuriP = 0;
    for (const { nod } of noduriPiesa(p.radacina)) {
      noduri++;
      if (nod.tip === 'element') {
        elemente++;
        if (nod.forma.tip === 'cale') varfuriP += nod.forma.varfuri.length;
      }
    }
    elementePiesa.set(p.id, elemente);
    varfuriPiesa.set(p.id, varfuriP);
    varfuri += varfuriP;
    operatii += p.operatii.length;
    referintePiesa.set(p.id, p.operatii.reduce((s, o) => s + o.noduri.length, 0));
  }
  let instante = 0;
  let elementeLume = 0;
  let taieturi = 0;
  let varfuriLume = 0;
  const piese = new Map(d.piese.map((p) => [p.id, p]));
  const grupuri = new Map<string, MarimeArbore | null>();
  for (const f of d.foi) {
    for (const i of f.instante) {
      instante++;
      elementeLume += elementePiesa.get(i.piesa) ?? 0;
      taieturi += referintePiesa.get(i.piesa) ?? 0;
      varfuriLume += varfuriPiesa.get(i.piesa) ?? 0;
      // Literele unei plăcuțe (v23) stau în locul copiilor grupului lor: se adaugă ale ei și se scad ale șablonului; ale ei
      // sunt și noduri ale documentului.
      for (const [g, t] of Object.entries(i.texte ?? {})) {
        const cheie = `${i.piesa}/${g}`;
        if (!grupuri.has(cheie)) grupuri.set(cheie, marimeGrup(piese.get(i.piesa), g));
        const sub = grupuri.get(cheie), m = marimeArbore(t.copii, null);
        noduri += m.noduri;
        varfuri += m.varfuri;
        elementeLume += m.elemente - (sub?.elemente ?? 0);
        varfuriLume += m.varfuri - (sub?.varfuri ?? 0);
        taieturi += Object.values(t.operatii).reduce((s, l) => s + l.length, 0) - (sub?.referinte ?? 0);
      }
    }
  }
  return { noduri, instante, elementeLume, operatii, taieturi, varfuri, varfuriLume };
}

type MarimeArbore = { noduri: number; elemente: number; varfuri: number; referinte: number };

/** Nodurile, elementele și vârfurile căilor unor arbori; cu o piesă, și câte noduri ale operațiilor ei sunt elemente ale lor. */
function marimeArbore(copii: readonly Nod[], p: Piesa | null): MarimeArbore {
  const m: MarimeArbore = { noduri: 0, elemente: 0, varfuri: 0, referinte: 0 };
  const elemente = new Set<string>();
  for (const c of copii) {
    for (const { nod } of noduriPiesa(c)) {
      m.noduri++;
      if (nod.tip !== 'element') continue;
      m.elemente++;
      elemente.add(nod.id);
      if (nod.forma.tip === 'cale') m.varfuri += nod.forma.varfuri.length;
    }
  }
  for (const o of p?.operatii ?? []) for (const n of o.noduri) if (elemente.has(n)) m.referinte++;
  return m;
}

/** Ce înlocuiesc literele unei plăcuțe: copiii grupului `g` al piesei (null fără piesă sau fără un grup cu id-ul lui). */
function marimeGrup(p: Piesa | undefined, g: string): MarimeArbore | null {
  const x = p ? noduriPiesa(p.radacina).find((y) => y.nod.id === g)?.nod : undefined;
  return p && x?.tip === 'grup' ? marimeArbore(x.copii, p) : null;
}

/**
 * Primul plafon de ansamblu depășit, cu motivul, sau null. Un singur adevăr pentru ușă (documentul încărcat) și pentru
 * acțiuni (documentul care ar rezulta): ce adaugă interfața trebuie să se poată redeschide.
 */
export function plafonDepasit(n: Numaratoare): string | null {
  if (n.noduri > PLAFON.noduri) return `documentul are ${n.noduri} de noduri, peste ${PLAFON.noduri}`;
  if (n.operatii > PLAFON.operatii) return `documentul are ${n.operatii} de operații, peste ${PLAFON.operatii}`;
  if (n.instante > PLAFON.instante) return `documentul are ${n.instante} de instanțe, peste ${PLAFON.instante}`;
  if (n.elementeLume > PLAFON.elementeLume) return `foile au ${n.elementeLume} de elemente în lume, peste ${PLAFON.elementeLume}`;
  if (n.taieturi > PLAFON.taieturi) return `foile au ${n.taieturi} de tăieturi în lume, peste ${PLAFON.taieturi}`;
  if (n.varfuri > PLAFON.varfuri) return `căile pieselor au ${n.varfuri} de vârfuri, peste ${PLAFON.varfuri}`;
  if (n.varfuriLume > PLAFON.varfuriLume) return `foile au ${n.varfuriLume} de vârfuri de căi în lume, peste ${PLAFON.varfuriLume}`;
  return null;
}

/** Instanța ar sta prea departe de originea foii: același prag la ușă și la acțiunile care mută sau copiază. */
export function instantaPreaDeparte(x: number, y: number): boolean {
  return !(Math.max(Math.abs(x), Math.abs(y)) <= PLAFON.translatie);
}

/**
 * Operația implicită a unei forme noi (Adaugă): profilul cu care se taie placa 1 — cercul e o gaură (interior, 8 mm în
 * 2 treceri), dreptunghiul o insulă (exterior, 3 mm), cu freza plată Ø6, în urcare, fără urechi, rampă sau intrări. Calea
 * o primește pe a dreptunghiului (ADR 0034 §7). Migrarea v2 → v3 are propria copie, înghețată.
 */
export function operatieImplicita(nod: string, forma: FormaDoc, scula: Operatie['scula'] = { numar: 1, nume: 'freza plata', diametru: 6 }): Operatie {
  return forma.tip === 'cerc'
    ? { id: nod, tip: 'profil', noduri: [nod], scula, latura: 'interior', sens: 'urcare', adancime: 8, pas: 4, urechi: null, rampa: null, intrari: null, colturi: null }
    : { id: nod, tip: 'profil', noduri: [nod], scula, latura: 'exterior', sens: 'urcare', adancime: 3, pas: 3, urechi: null, rampa: null, intrari: null, colturi: null };
}

/** Un document nou, gol, cu o foaie. */
export function documentNou(stoc: { latime: number; inaltime: number; grosime: number }): Document {
  return { schema: VERSIUNE_SCHEMA, rev: 0, piese: [], foi: [{ id: 'f1', stoc: { ...stoc }, instante: [] }] };
}
