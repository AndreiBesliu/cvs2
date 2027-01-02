import type { IesireFoaie } from '../cam/iesire.ts';
import { RAZA_INTRARE_MINIMA, RAZA_INTRARE_MINIMA_RAMPA } from '../cam/intrariMinima.ts';
import { RAMPA_MINIMA } from '../cam/rampaMinima.ts';
import {
  ADAOS_MAXIM, JOC_INCRUCISARI_MAXIM, PLAFON, PLAN_ZERO_MAXIM, type Document, type Latura, COBORARE_MINIME, UNGHI_COBORARE_MAXIM, RETRAGERE_COMPLETA_MAXIMA, UNGHI_TEXTURA_MAXIM, UNGHI_V_MAXIM, UNGHI_V_MINIM,
} from '../model/document.ts';
export type { Coborare } from '../model/document.ts';
// Implicitele frezei în V și ale pasului lateral, comune ferestrei exportului și rolului din panou (ADR 0112).
export { pasLateralImplicit, UNGHI_V_IMPLICIT } from '../model/document.ts';
// Adaosul implicit al degroșării reliefului (ADR 0313), pentru rândul ei din fereastra exportului (felia 18.1↑d-4).
export { ADAOS_IMPLICIT } from '../model/document.ts';
// Valorile implicite ale texturii (ADR 0307, felia 17.A↑d), comune ferestrei exportului și rolului din panou.
export { ADANCIME_TEXTURA, pasLateralTextura, samantaUrmatoare, texturaImplicita } from '../model/texturaDoc.ts';
// Pragul „prin foaie” al găurilor (felia 28.9↑g-8): același în ordinea lucrării și în riscul găurii din fereastră.
export { prinFoaie as adancimePrinFoaie } from '../model/pragPrinFoaie.ts';
// Câte celule are pasul lateral al liniilor aliniate (ADR 0314): aceeași regulă ca lucrarea, pentru nota pasului folosit.
export { celuleAliniate, felPasAliniat } from '../cam/celuleAliniate.ts';
// Implicitele incrustațiilor (ADR 0170 în V, ADR 0171 cu pereți drepți), pentru rândurile lor din fereastra exportului.
export { INCRUSTATIE_DREAPTA_IMPLICITA, INCRUSTATIE_IMPLICITA, LATIME_UMAR_IMPLICITA } from '../model/document.ts';
// Banda dopului în V (ADR 0172): lățimea cea mai mică, rotunjirea ei arătată, punțile implicite și ce rămâne sub fața coborâtă;
// marginea cea mai mică a dopului decupat cu pereți drepți (felia 28.9↑g-3).
export {
  latimeMinimaBanda, margineDopPreaMica, margineMinimaDopDecupat, PUNTI_BANDA, PUNTI_DOP_DREPT, REZERVA_BANDA, SUB_FATA_DOPULUI, susLaMicron,
} from '../model/incrustatie.ts';
// Capetele canelurii (ADR 0306 §1, felia 16.B↑b): adâncimea pe hârtie și refuzurile lucrării, fără parcurgerea căii.
export { motivCanelura, type CapeteCanelura, type FormaRampa, type NodCanelura, type ParametriCanelura } from '../cam/caneluraAdancime.ts';
// Supracursa (ADR 0028 §2, ADR 0176): marginea câmpului din fereastra exportului, aceeași cu a lucrării.
export { SUPRACURSA_MAXIMA } from '../cam/supracursaMaxima.ts';
// Regimul implicit al lucrării, Z-ul sigur și parcarea (ADR 0291 §3, felia 28.8↑p): valori pure, fără CAM-ul în pornire.
export {
  AVANS_IMPLICIT, PARCARE_MAXIMA, parcareBuna, PLONJARE_IMPLICITA, TURATIE_IMPLICITA, Z_SIGUR_IMPLICIT, Z_SIGUR_MAXIM, Z_SIGUR_MINIM, zSigurBun,
  PROBA_AER_IMPLICITA, PROBA_AER_MAXIMA, PROBA_AER_MINIMA, probaAerBuna,
} from '../cam/regimExport.ts';
// Turația mică (felia 28.9↑f): `$30` din `$$`-ul lipit și pragul confirmării, aceeași regulă ca în „Frezele mele”.
export { cursaDin, pragTuratieMica, turatieMaximaDin } from '../ir/masina.ts';
export { cursaDepasita, unesteCutii, type Cutie } from '../post/cutie.ts';
// Numele fișierului ales de om (ADR 0291 §5): aceeași regulă ca a exportului, nu o copie în fereastră.
export { bazaFisier, LUNGIME_NUME, motivNume, propunereNume, type MotivNume } from '../post/numeFisier.ts';
import type { StrategieScula } from '../post/contract.ts';
import { CONTRACTE, ID_CONTRACTE, type IdContract } from '../post/contracte/index.ts';
import type { Cutie } from '../post/cutie.ts';
import type { FisierExportat, ProgramExportat } from '../post/export.ts';
import type { Inceput } from '../post/inceput.ts';
export type { IdContract } from '../post/contracte/index.ts';
export type { StrategieScula, Unitati } from '../post/contract.ts';
export type { FisierExportat } from '../post/export.ts';

export type { Depasire } from '../geom/cutie.ts';
export type { IesireFoaie } from '../cam/iesire.ts';

/**
 * Marginile valorilor unei operații (schema v3, ADR 0025), pentru dialogul de export: ce scrie el în document trebuie să
 * treacă de ușă la redeschidere. Interfața le citește de aici, nu din model (regula `interfata-prin-actiuni`).
 */
export const MARGINI_OPERATIE = {
  diametru: PLAFON.diametruScula, numarScula: PLAFON.numarScula, adancime: PLAFON.adancimeOperatie, urechi: PLAFON.urechi, latimeUreche: PLAFON.latura,
  grosimeUreche: PLAFON.grosime, lungimeRampa: PLAFON.latura, lungimeRampaMinima: RAMPA_MINIMA,
  razaIntrare: PLAFON.latura, razaIntrareMinima: RAZA_INTRARE_MINIMA, razaIntrareMinimaRampa: RAZA_INTRARE_MINIMA_RAMPA,
  // Coborârea în buzunar (ADR 0076): unghiul, zigzagul și raza elicei, cu pragurile lucrării.
  unghiCoborare: UNGHI_COBORARE_MAXIM, unghiCoborareMinim: COBORARE_MINIME.unghi, lungimeZigzag: PLAFON.latura,
  lungimeZigzagMinima: COBORARE_MINIME.lungime, razaElice: PLAFON.diametruScula, razaEliceMinima: COBORARE_MINIME.raza,
  // Găurirea (ADR 0087): la al câtelea pas iese freza din gaură, un întreg 1–100.
  retragereCompleta: RETRAGERE_COMPLETA_MAXIMA,
  // Freza în V (ADR 0090): unghiul inclus, în grade.
  unghiV: UNGHI_V_MAXIM, unghiVMinim: UNGHI_V_MINIM,
  // Incrustația (ADR 0170 §1): marginea semifabricatului dopului, în mm (plafonul laturii).
  margineDop: PLAFON.latura,
  // Banda dopului în V (ADR 0172): lățimea (plafonul laturii) și placa (plafonul adâncimii unei operații), în mm.
  latimeBanda: PLAFON.latura, placaBanda: PLAFON.adancimeOperatie,
  // Treapta incrustației cu pereți drepți (ADR 0175): lățimea umărului, în mm (plafonul laturii; adâncimea lui, al adâncimii).
  latimeUmar: PLAFON.latura,
  // Turația, avansul și plonjarea unei freze scrise de mână (ADR 0291 §3, documentul v27): cel mult cât ușa documentului.
  regimFreza: PLAFON.regimFreza,
  // Operațiile reliefului (ADR 0312 §2, ADR 0313 §2; rândul editabil, felia 18.1↑d-4): pasul lateral, adaosul și planul zero.
  pasLateral: PLAFON.diametruScula / 2, adaos: ADAOS_MAXIM, planZero: PLAN_ZERO_MAXIM,
  // Încrucișările împletite (ADR 0306 §2, felia 16.B↑c): jocul din jurul benzii de deasupra, în mm; rampa, ca a canelurii.
  jocIncrucisari: JOC_INCRUCISARI_MAXIM,
  // Textura din freză (ADR 0307, felia 17.A↑d): unghiul rândurilor, lungimile și suprapunerea (plafonul laturii), adâncimea cea mai
  // mică (plafonul grosimii), ca ușa documentului v41.
  unghiTextura: UNGHI_TEXTURA_MAXIM, lungimeTextura: PLAFON.latura, adancimeMinTextura: PLAFON.grosime,
} as const;

/**
 * Posturile din fereastra exportului (ADR 0083, 0125): id-ul, numele și dacă e probat pe o mașină (toate câmpurile
 * contractului „probate”); unul doar documentat poartă o notă.
 */
export const POSTURI_EXPORT: readonly {
  readonly id: IdContract; readonly nume: string; readonly probat: boolean;
  /** Strategiile schimbării sculei pe care le acceptă controlerul (ADR 0083), cu cea implicită întâi. */
  readonly strategii: readonly StrategieScula[];
  /** Controlerul citește și inch (RichAuto: doar mm). */
  readonly inch: boolean;
  /** Senderul aplicației îi vorbește (familia GRBL); altfel, fișierul doar se descarcă. */
  readonly sender: boolean;
  /** Setările controlerului de verificat înainte de pornire (s8 §5.10), cu numele lor de pe controler. */
  readonly setari: readonly string[];
  /** Extensia fișierelor (`nc`, `tap`…) și, pe un stick FAT, numele scurte (`CNCVS2.NC`): fără bază aleasă (ADR 0291 §5). */
  readonly extensie: string;
  readonly numeScurt: boolean;
  /** Controlerul are ieșiri pentru banca de burghie (ADR 0309 §5: grblHAL, FluidNC). */
  readonly banca: boolean;
  /** Programul poate avea comentarii (RichAuto: nu); fără ele, drumul cel mai scurt nu se aplică (ADR 0297, felia 28.9↑s-6). */
  readonly comentarii: boolean;
}[] = ID_CONTRACTE.map((id) => {
  const k = CONTRACTE[id];
  return {
    id, nume: k.nume, probat: Object.values(k.surse).every((s) => s.stare === 'probat'),
    strategii: [k.scula.implicita, ...k.scula.acceptate.filter((x) => x !== k.scula.implicita)],
    inch: k.unitati.inch !== null, sender: k.senderAplicatie, setari: k.setari, extensie: k.extensie, numeScurt: k.numeScurt === true,
    banca: k.banca, comentarii: k.comentariu !== null,
  };
});

/** Latura unei operații de profil, cum o arată dialogul (ADR 0037 §2). */
export type LaturaExport = Latura;

const LATURI_INCHISE: readonly LaturaExport[] = ['exterior', 'interior', 'pe-linie'];
const LATURI_O_CALE: readonly LaturaExport[] = ['pe-linie', 'stanga', 'dreapta'];
const LATURI_DESCHISE: readonly LaturaExport[] = ['pe-linie'];

/**
 * Laturile pe care dialogul le oferă unui rând (ADR 0037 §12): ce nu refuză exportul. Pe un rând doar cu contururi închise
 * (`deschise` = 0), exterior / interior / pe linie. Pe un rând cu o singură cale, deschisă (`noduri` = `deschise` = 1),
 * pe linie, stânga și dreapta. Pe mai multe căi deschise sau pe un rând amestecat, doar pe linie: fiecare cale și-ar avea
 * partea după sensul ei întâmplător din fișier (latura pe fiecare cale vine cu panoul, 2.8). Latura scrisă deja în
 * document rămâne în listă, ca rândul s-o arate cum e (exportul o refuză cu motiv, iar omul o poate schimba).
 */
export function laturiOferite(deschise: number, noduri: number, curenta: LaturaExport): readonly LaturaExport[] {
  const l = deschise === 0 ? LATURI_INCHISE : deschise === 1 && noduri === 1 ? LATURI_O_CALE : LATURI_DESCHISE;
  return l.includes(curenta) ? l : [...l, curenta];
}

/**
 * Parametrii exportului și rezumatul jobului: definiți lângă calculul lor, în workerul CAM (ADR 0109,
 * `src/jobs/protocolCam.ts`, `src/jobs/rezumat.ts`); interfața le citește de aici, ca tipuri.
 */
import type { Coliziune, DopExportat, DopSimulat, LocOcolit, ParametriExport } from '../jobs/protocolCam.ts';
export type { Coliziune, LocOcolit };
import type { RezumatJob } from '../jobs/rezumat.ts';
export type { DopSimulat, ParametriExport, RaspunsPotrivire } from '../jobs/protocolCam.ts';
import type { PotrivireV } from '../sim/potrivire.ts';
import type { PotrivireDreapta } from '../sim/potrivireDreapta.ts';
import type { PotrivireTrepte } from '../sim/potrivireTrepte.ts';
export type { PotrivireDreapta, PotrivireTrepte, PotrivireV };
/** Potrivirea simulată a unui dop (ADR 0179): în V, cu pereți drepți (felia 12.1↑e-3) sau în trepte (12.1↑e-4). */
export type Potrivire = PotrivireV | PotrivireDreapta | PotrivireTrepte;
export type { RezumatJob, TimpPortiune } from '../jobs/rezumat.ts';

/**
 * Simularea programului exportat (ADR 0047 §5): nucleul pe CPU, în bazinul de workere, pe toată foaia. Interfața primește
 * doar rezumatul: previzualizarea (cel mai jos Z pe bloc de celule, rândul 0 jos), volumul, adâncimea, amprenta. Ca la
 * timp, `ok: false` nu oprește exportul, doar spune de ce lipsește simularea: `eroare` = s-a stricat ceva (un worker
 * căzut, termenul; merge în jurnal), altfel programul nu se poate simula încă (un refuz cu motiv) sau jobul a fost anulat.
 */
export type SimulareExport =
  | {
    readonly ok: true;
    /** Amprenta câmpului (16 cifre hexa): aceeași în Node și în orice browser, pe oricâte fire. */
    readonly amprenta: string;
    /** Volumul scos din foaie, în mm³. */
    readonly volum: number;
    /** Cât a coborât scula sub fața plăcii, în mm (poate trece de grosime: prin foaie). */
    readonly adancimeMax: number;
    readonly prinFoaie: boolean;
    readonly grosime: number;
    readonly celula: number;
    /** Celulele grilei, pe X și pe Y. */
    readonly celule: readonly [number, number];
    readonly fire: number;
    readonly ms: number;
    /** Previzualizarea: `latime` × `inaltime` pixeli, `z` pe pixel (rândul 0 = marginea de jos a foii). */
    readonly previzualizare: { readonly latime: number; readonly inaltime: number; readonly z: Float32Array };
  }
  | { readonly ok: false; readonly motiv: string; readonly eroare: boolean; readonly anulata?: true };

/** Fereastra unui relief, în mm, cu celula ei (ADR 0057 §4): placa întreagă la celula implicită, sau o parte la 0,1 mm. */
export type FereastraRelief = {
  readonly x0: number; readonly y0: number; readonly latime: number; readonly inaltime: number; readonly celula: number;
};

/**
 * Programul unui export ocolit (ADR 0395 §5), cum îl simulează vederea 3D: foaia și mutările lui (opace pentru interfață, ca la
 * `ProgramSimulare`), plus câte locuri s-au ocolit și cât s-a urcat cel mult, pentru ce spune vederea.
 */
export type ProgramOcolit = {
  readonly foaie: { readonly latime: number; readonly inaltime: number; readonly grosime: number }; readonly date: unknown;
  readonly locuri: number; readonly maxim: number;
};

/**
 * Programul documentului, pregătit pentru vederea 3D (ADR 0057 §1): CAM-ul și mutările nucleului, o dată; fiecare relief
 * (placa, apoi ferestrele fine) le refolosește. Mutările sunt opace pentru interfață: le citește doar calculul.
 */
export type ProgramSimulare =
  | {
    readonly ok: true; readonly foaie: { readonly latime: number; readonly inaltime: number; readonly grosime: number }; readonly date: unknown;
    /** Dopurile foii, în ordinea exportului (ADR 0178): „Dopul N” din vederea 3D; gol fără ele, sau cu `motivDopuri`. */
    readonly dopuri: readonly DopSimulat[]; readonly motivDopuri?: string;
  }
  | { readonly ok: false; readonly motiv: string };

/**
 * Un relief simulat (ADR 0057 §2): `z` pe pixel, rândul 0 jos; pixelul (i, j) acoperă celulele [i·bloc, (i+1)·bloc) ×
 * [j·bloc, (j+1)·bloc) ale ferestrei. La `bloc` 1, pixelii sunt celulele nucleului.
 */
export type ReliefSimulat =
  | {
    readonly ok: true; readonly fereastra: FereastraRelief; readonly latime: number; readonly inaltime: number; readonly bloc: number;
    readonly z: Float32Array; readonly sus: number; readonly fund: number; readonly adancimeMax: number; readonly prinFoaie: boolean;
    readonly fire: number; readonly ms: number;
  }
  | { readonly ok: false; readonly motiv: string; readonly eroare: boolean; readonly anulata?: true };

/** Începutul unui fișier scris (ADR 0292): numele lui și primele linii, până la prima mișcare de tăiere. */
export type InceputFisier = Inceput & { readonly nume: string };

export type RezultatExport =
  /** `avertismente`: ce s-a făcut altfel decât s-a cerut, fără să fie o greșeală (intrarea omisă, ADR 0030 §3). */
  | {
    readonly ok: true; readonly program: ProgramExportat; readonly avertismente: readonly string[]; readonly rezumat: RezumatJob;
    /** Care dintre avertismente sunt deja în limba omului (al pieselor desprinse): numerele lor nu se mai schimbă. */
    readonly traduse?: readonly string[];
    /** Fișierele de descărcat: unul, sau câte unul pe sculă (ADR 0084); `program` e primul. */
    readonly fisiere: readonly FisierExportat[];
    /**
     * Începutul fiecărui fișier scris (ADR 0292), în ordinea lor: ale foii (cu „Toate foile”, ale foii active, cu numele din
     * arhivă), apoi ale dopurilor.
     */
    readonly inceput: readonly InceputFisier[];
    /** Dopurile incrustațiilor (ADR 0170 §3): fiecare cu fișierele lui, de descărcat după ale foii. */
    readonly dopuri: readonly DopExportat[];
    /** Postul e al senderului aplicației (familia GRBL): fișierele ajung și în panoul mașinii (ADR 0125). */
    readonly sender: boolean;
    /** „Toate foile” (ADR 0210 §5): fișierele foii active, pentru panoul mașinii (cele de descărcat sunt arhiva). */
    readonly masina?: readonly FisierExportat[];
    /** „Toate foile”: foile din arhivă, cu foile identice, fișierele și timpul fiecăreia. */
    readonly foi?: RezumatFoi;
    /**
     * Operațiile pieselor desprinse care nu sunt încă „unde ține” (ADR 0211, b), ca rânduri ale ferestrei (`piesă/operație`):
     * butonul „Pune urechile unde țin” le trece pe „unde ține”.
     */
    readonly undeTine?: readonly string[];
    /**
     * Simularea, pornită de aplicație DUPĂ descărcare (recenzia 19.10: descărcarea aștepta simularea, până la 10 s pe o
     * foaie mare și un fir); semnalul o anulează (un export nou, un parametru schimbat, dialogul închis).
     */
    readonly simulare: (semnal: AbortSignal) => Promise<SimulareExport>;
    /** Proba în aer (ADR 0297, S3; felia 28.9↑s-3): cu câți mm a fost ridicat programul; lipsă la un program adevărat. */
    readonly probaAer?: number;
    /** Locurile ocolite (ADR 0395 §5), când omul a cerut „Ocolește (lasă lemn)”; lipsă altfel. */
    readonly ocolite?: readonly LocOcolit[];
    /** Cu locuri ocolite, programul scris, pentru „Tăiat” din vederea 3D (ADR 0395 §5, felia 21.D↑c-2); lipsă altfel. */
    readonly ocolit?: ProgramOcolit;
    /** Unde ajunge freza pe foaia exportată singură (ADR 0297, S2): cutia fișierelor ei, unite; cu „Toate foile”, în `foi`. */
    readonly cutie?: Cutie;
  }
  | { readonly ok: false; readonly motiv: string }
  /** Freza iese din foaie și omul n-a confirmat încă exact ieșirea asta: nu se scrie nimic. */
  | { readonly ok: false; readonly motiv: string; readonly cereConfirmare: IesireFoaie }
  /** Coada, mandrina sau motorul ar atinge lemnul (ADR 0392 §3): pe 2D (`confirmabil`), „Exportă oricum” cu aceeași listă. */
  | {
    readonly ok: false; readonly motiv: string; readonly coliziuni: readonly Coliziune[]; readonly confirmabil: boolean;
    /** Atingerile rămase după ocolire (ADR 0395, felia 21.D↑c): doar pe 2D, cu „Exportă oricum”. */
    readonly ocolita?: boolean;
  };

/**
 * O foaie din arhiva „Toate foile” (ADR 0210 §5): numele ei, numele foilor identice cu ea (ies o dată, ×N), fișierele ei din
 * arhivă și timpul estimat al uneia (null: estimarea n-a mers).
 */
export type FoaieExportata = {
  readonly nume: string; readonly identice: readonly string[]; readonly fisiere: readonly string[]; readonly secunde: number | null;
  /** Id-ul foii (a primei din grupul identic): fișa de lucru îi cere desenul (ADR 0293, 2b, felia 28.8↑y). */
  readonly id: string;
  /** Amprenta SHA-256 a fiecărui fișier al ei din arhivă, în ordinea lui `fisiere`: cea pe care o vede mașina (fișa de lucru). */
  readonly amprente: readonly string[];
  /**
   * Dopurile incrustațiilor ei (fișa de lucru, felia 28.8↑z), în ordinea lor: semifabricatul, rezumatul programului, fișierele
   * lor din arhivă (și printre `fisiere`) cu amprentele lor.
   */
  readonly dopuri: readonly DopFoaie[];
  /** Timpul pe operații și pe scule al programului foii (ADR 0291, 7a, felia 28.8↑q: Rezultatul pe foi). */
  readonly rezumat?: RezumatJob;
  /** E foaia activă (sau una identică cu ea): a ei sunt simularea și programul dus în Mașina. */
  readonly activa?: true;
  /** Unde ajunge freza pe foaie (ADR 0297, S2): cutia fișierelor foii, fără ale dopurilor (alt semifabricat). */
  readonly cutie?: Cutie;
};

/** Un dop al unei foi din arhiva „Toate foile” (felia 28.8↑z): ce îi trebuie paginii lui din fișa de lucru. */
export type DopFoaie = {
  readonly semifabricat: DopExportat['semifabricat']; readonly rezumat: RezumatJob;
  readonly fisiere: readonly string[]; readonly amprente: readonly string[];
  /** Unde ajunge freza pe semifabricatul dopului (ADR 0297, S2). */
  readonly cutie?: Cutie;
};

/** Arhiva „Toate foile”: numele ei, foile cu program, foile fără nimic de tăiat și timpul tuturor (fiecare foaie de N ori). */
export type RezumatFoi = {
  readonly arhiva: string; readonly foi: readonly FoaieExportata[]; readonly goale: readonly string[]; readonly secunde: number | null;
};

export type ContextExport = {
  readonly document: () => Document;
  /** Documentul cu toate foile, pentru „Toate foile” (ADR 0210 §5); `document` e cel al foii active. */
  readonly toate?: () => Document;
  readonly parametri: () => ParametriExport;
  /** Anularea calculului (ADR 0109): workerul CAM se oprește din mijlocul lui. */
  readonly semnal?: () => AbortSignal;
  readonly rezultat: (r: RezultatExport) => void;
};
