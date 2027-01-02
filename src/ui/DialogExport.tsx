import { Fragment, memo, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import '../i18n/export.ts';
// Durata în cuvinte (`durata.*`) stă în dicționarul traseului, comun cu cipul timpului de lângă traseu (ADR 0046 §8).
import '../i18n/traseu.ts';
import { t, type CheieSimpla } from '../i18n/t.ts';
import type { Limba } from '../i18n/tipuri.ts';
import {
  bazaFisier, INCRUSTATIE_DREAPTA_IMPLICITA, INCRUSTATIE_IMPLICITA, LATIME_UMAR_IMPLICITA, LUNGIME_NUME, MARGINI_OPERATIE, motivNume,
  PARCARE_MAXIMA, pasLateralImplicit, POSTURI_EXPORT, pragTuratieMica, adancimePrinFoaie, propunereNume, turatieMaximaDin, Z_SIGUR_MAXIM, Z_SIGUR_MINIM,
  cursaDin, PROBA_AER_IMPLICITA, PROBA_AER_MAXIMA, PROBA_AER_MINIMA,
  PUNTI_DOP_DREPT, SUPRACURSA_MAXIMA, TURATIE_IMPLICITA, UNGHI_V_IMPLICIT, type Coborare, type IdContract, type IesireFoaie, type InceputFisier, type ParametriExport,
  type Coliziune, type Cutie, type RezumatFoi, type RezumatJob, type StrategieScula, type TimpPortiune, type Unitati, unesteCutii,
} from './actiuniExportTipuri.ts';
import { durata } from './durata.ts';
import { motivPeInteles, avertismentPeInteles } from './motivCalcul.ts';
import { numeFrezaAfisat } from './numeFreza.ts';
import { propuneriLungime } from './propuneriColiziune.ts';
import { citesteNumar, citiriMii, textNumar, textViteza } from './numar.ts';
import { aliniatePeGlobal, ceDifera, cheieComuna, cheieDeBaza, iesireToate, intrareToate, legaturi, legaturiPeOrdine, muta, ordineAutomata, ordineDinRanguri, ordineDinRanguriPeFoi, peFoi, riscuri, riscuriToate, type RandOrdine, type RiscOrdine } from './ordineExport.ts';
import { PrevizualizareSimulare } from './PrevizualizareSimulare.tsx';
import { CutieProgram, type IntrareCutie } from './CutieProgram.tsx';
import { useLimba } from './useLimba.ts';
import { verdicteGresite, type GrupExport, type VerdictRand } from './exportGrupuri.ts';
import { DesenColt, DesenZ0, type DesenComun } from './exportDesene.tsx';
import { ButonMaiMult, TextScurt } from './TextScurt.tsx';
import { fisaLucru, paginiDopuri, paginiFisa, type DateOperatieFisa, type DopPentruFisa, type PaginaFisa } from './fisaLucru.ts';
import { FisaLucruTipar, type FoaieTipar, type PaginaTipar } from './FisaLucruTipar.tsx';
import { Cartonase, Poza } from './exportPoze.tsx';
import { FORMATE_EXPORT, type FormatExport, type FormatVectori } from './formatExport.ts';
import {
  FisaOperatie, ListaBiblioteca, NotaBiblioteca, RAND_DREPT, type ContextFisa, type Greseala, type InapoiNota, type ReparatieT,
} from './FisaOperatie.tsx';
import { FisaFinisare, RandListaFinisare, type ContextFisaRelief, type FinisareExport } from './FisaFinisare.tsx';
import {
  campuriReliefGresite, copieRelief, cuFrezaAleasaRelief, cuFrezaPusaInapoiRelief, cuPerechile, cuValorileNoiPeToateRelief, cuValorileNoiRelief, frezeRanduriRelief,
  randRelief, reliefCuAceeasiFreza, valoriRelief, type CampRelief, type RandRelief, type ValoriRelief,
} from './exportRelief.ts';
import {
  bandaBuna, CHEI_COLT, CHEI_LATURA, citesteRest, ORIGINI, DIAMETRU_FUND_IMPLICIT, faraNumar, incrustatieVRand, inMargini,
  INTRARI_IMPLICITE, intregInMargini, jocFolosit, laturi, LUNGIME_ZIGZAG_IMPLICITA, margineBuna, margineDopMica, MAXIM_REST, PLACUTE_NUMITE, puntiBune,
  RAMPA_IMPLICITA, razaEliceImplicita, restBun, rezervaExplicatii, legaDescrierile, idDescriere, spatiuFolosit, textStrans, UNGHI_COBORARE_IMPLICIT, URECHI_IMPLICITE, type BunRand,
  type CerereExport, type FrezaRestOperatie, type IncrustatieDreaptaOperatie, type Latura, type OperatieExport, type Rand, type RandRest,
  copieDeReadus, cuAceeasiFreza, cuFrezaAleasa, cuFrezaPusaInapoi, cuValorileNoi, cuValorileNoiPeToate, frezeRanduri, numarPentruRand, oferitePentruRest, stareOrigine, urechiGresitePeFoi, type BibliotecaPeFoaie, type BibliotecaRand, type FrezaOferita, type OrigineFreza, type SculaOperatie, type StareExport,
  AER_IMPLICIT, campuriAerGresite, campuriProbaGresite, parametriAer, type SetariAer,
  type CopieRand, type ParametriIncrucisariRand, type RezultatInapoi, type UndeFreza, campuriRegimGresite, campuriSculaGresite, cheieFreza, cheieFrezaT, regimDinRand, REGIM_GOL, cuNumarT, numarDupaConflict, type FrezaT, type LocFreza,
  campuriPerete, campuriPereteGresite, campuriPerna, campuriPernaGresite, pernaDinRand, sectiuneDinRand, UNGHI_PERETE_IMPLICIT,
  campuriTextura, campuriTexturaGresite, pasLateralTexturaBun, texturaDinRand, turatiiSubPrag,
  type ValoriOperatie, type HartieRand, type IntrareHartie, type RandBanca, type PlanBancaRand, formaDinRand, UNGHI_BURGHIU_RAND, inaltimeProfilRand, motivProfilRand, profilPermis, RAZA_COLT_IMPLICITA, razaColtRand, rotundaPermisa, decalareDinRand, motivDecalareRand, caneluraDinRand, motivCaneluraRand, LUNGIME_CANELURA_IMPLICITA, incrucisariDinRand, motivIncrucisariRand, JOC_INCRUCISARI_IMPLICIT, LUNGIME_INCRUCISARI_IMPLICITA, fundProfilRand, limitaDeseuRand, siluetaTinuta,
} from './exportRand.ts';

/** Alegerile mașinii pe care le ține „Mașina mea” (ADR 0295): postul (un id, judecat de fereastră), unitățile, strategia, XY0, Z0. */
export type AlegeriMasina = {
  readonly post: string; readonly unitati: Unitati; readonly strategie: StrategieScula | null;
  readonly origine: (typeof ORIGINI)[number]; readonly z0: 'sus' | 'jos';
};

type Props = {
  readonly operatii: readonly OperatieExport[];
  /** Cheile rândurilor în ordinea automată a lucrării (ADR 0133 §3: ordinea de la deschidere), ca prima lor tăietură. */
  readonly ordineAutomata: readonly string[];
  /**
   * Ce stă în interiorul rândurilor foii active n-a fost căutat peste tot (felia 28.9↑g-7: bugetul cuprinderilor, pe foi cu foarte
   * multe forme): riscurile ordinii omului pot lipsi, iar fereastra o spune lângă ordine.
   */
  readonly cuprindereIncompleta?: boolean;
  /**
   * Crește cu fiecare document venit din bază (o versiune a altei file, preluarea scrierii). Valorile operațiilor îl
   * urmează; montajul ales (colțul, Z0) rămâne.
   */
  readonly baza: number;
  /** Descrierea fiecărui element în lume (`<instanță>/<element>`), pentru locul unde freza iese din foaie. */
  readonly descrieri: ReadonlyMap<string, string>;
  /**
   * Elementul din lume, cu prima operație de pe rând care îl taie (ADR 0291, felia 28.8↑j): „Du-mă la …” lângă un refuz al
   * calculului. Lipsă: refuzul fără buton.
   */
  readonly operatiiLume?: ReadonlyMap<string, string>;
  /** Fila doar citește: operațiile nu se pot schimba, exportul merge pe cele din document. */
  readonly doarCitire: boolean;
  readonly onExporta: (p: CerereExport) => void;
  readonly onInchide: () => void;
  /** Un parametru s-a schimbat: rezultatul vechi (și ieșirea confirmată odată cu el) nu mai e al lor. */
  readonly onReseteaza: () => void;
  readonly stare: StareExport | null;
  /**
   * Calculul exportului (felia 28.9↑g-2, R3): `calcul` cât rulează (fereastra o spune, Exportă e oprit), `oprit` după o editare
   * care l-a oprit (până la Exportă-ul următor); lipsă = nimic de spus.
   */
  readonly calcul?: 'calcul' | 'oprit';
  /**
   * Răspunsul la `$$` lipit de om (ADR 0046 §5, §8): îl ține „Mașina mea” (ADR 0295), ca traseul și exportul să estimeze pe
   * același profil; nu intră în document.
   */
  readonly setariMasina: string;
  readonly onSetariMasina: (text: string) => void;
  /**
   * Supracursa (ADR 0176), ca text, cum o scrie omul: cât trec tăieturile prin placă sub fața ei de jos, 0 … `SUPRACURSA_MAXIMA`
   * mm. O ține „Mașina mea” (ADR 0295), ca setările mașinii; nu intră în document.
   */
  readonly supracursa: string;
  readonly onSupracursa: (text: string) => void;
  /**
   * Z-ul sigur și parcarea de la final (ADR 0291 §3, felia 28.8↑p): setările aplicației, ca supracursa. Fără ele, cele implicite
   * (Z sigur 5 mm, freza rămâne sus), fără să poată fi schimbate.
   */
  readonly aer?: SetariAer;
  readonly onAer?: (a: SetariAer) => void;
  /**
   * Bifa de lângă supracursă (ADR 0177): și tăieturile scrise cât grosimea foii trec cu ea. O ține aplicația, ca supracursa;
   * fără supracursă, e oprită.
   */
  readonly prinFoaie: boolean;
  readonly onPrinFoaie: (bifata: boolean) => void;
  /**
   * Drumul cel mai scurt prin piesele fiecărei operații (ADR 0297, S1; felia 28.9↑s-1), din „Mașina mea”. Fără el, oprit:
   * ordinea desenului, cererea de dinainte.
   */
  readonly drumScurt?: boolean;
  readonly onDrumScurt?: (bifata: boolean) => void;
  /**
   * Alegerile mașinii ținute în „Mașina mea” (ADR 0295, felia 28.9↑a): fereastra pornește cu ele, iar fiecare schimbare o spune
   * prin `onAlegeri`. Un post pe care aplicația nu-l mai are dă GRBL 1.1; unitățile și strategia se judecă față de post, ca azi.
   * Fără ele, fereastra de dinainte (stânga-jos, sus, GRBL 1.1, mm).
   */
  readonly alegeri?: AlegeriMasina;
  readonly onAlegeri?: (a: Partial<AlegeriMasina>) => void;
  /** „Mașina mea” se ține și în cont (contul deschis, felia 28.9↑e): nota din „Mașina și fișierul” o spune. */
  readonly masinaInCont?: boolean;
  /**
   * „Deschide în Mașina” (ADR 0132 §7), după un export reușit pe care senderul îl vorbește (familia GRBL): închide dialogul și
   * încarcă programul în fereastra Mașina, fără să-l pornească. Fără ea (alt controler, niciun export), butonul nu apare.
   */
  readonly onDeschideInMasina?: () => void;
  /**
   * Deschis din „Trimite la mașină” (ADR 0250, felia 28.1↑d): butonul principal se cheamă așa, iar după export aplicația
   * duce programul în Mașina (închide dialogul). Cu un controler pe care senderul nu-l vorbește, butonul e „Exportă”.
   */
  readonly trimite?: boolean;
  /** Banca de burghie (ADR 0309 §5), din Setări, doar când e pornită: câte burghie are. */
  readonly banca?: number;
  /**
   * Planul băncii (ADR 0309 §3, felia 17.C↑e-2), dat doar cu banca pornită: câte găuri merg la ea și în câte coborâri, pe
   * rândurile de găurire citite, ca programul de la Exportă (foaia activă sau, cu „Toate foile”, toate).
   */
  readonly planBanca?: (c: { readonly randuri: readonly RandBanca[]; readonly toateFoile: boolean; readonly supracursa: number; readonly prinFoaie: boolean }) => PlanBancaRand;
  /** Foaia exportată (ADR 0210 §5), în titlu, când proiectul are mai multe. */
  readonly foaie?: string;
  /** Numele scris de om al foii active (fără „Foaia N”): propunerea numelui fișierului pornește din el (ADR 0291 §5). */
  readonly numeFoaie?: string;
  /**
   * Rândul „pe hârtie” (ADR 0291, felia 28.8↑h): adâncimea tăiată, trecerile, felul găuririi, socotite de aplicație cu funcțiile
   * lucrării (`src/app/hartieExport.ts`); desenele, notele și greșelile găuririi le citesc de aici.
   */
  readonly hartie: (i: IntrareHartie) => HartieRand;
  /**
   * Plăcuțele foii din care iese textul (ADR 0210 §4, răspunsul 5; felia 11.4↑c), cu numele lor: o notă, sau, cu `confirmare`
   * (aleasă în fereastra CSV), o bifă fără de care Exportă rămâne oprit. Bifa ține chiar obiectul văzut: altul vine nebifat.
   */
  readonly placute?: { readonly nume: readonly string[]; readonly confirmare: boolean };
  /** Câte foi are proiectul (ADR 0210 §5): de la două, fereastra oferă „Toate foile”, cu plăcuțele tuturor (`placuteToate`). */
  readonly foi?: number;
  readonly placuteToate?: { readonly nume: readonly string[]; readonly confirmare: boolean };
  /** „Raportul foilor…” (ADR 0210 §6, felia 11.6↑): deschide raportul, cu colțul și Z0 alese aici. */
  readonly onRaport?: (p: Pick<ParametriExport, 'origine' | 'z0'>) => void;
  /**
   * „Alege pe desen…” (ADR 0211, 3a): aplicația ascunde fereastra și pune pânza în modul urechilor operației `cheie`, cu urechile
   * rândului; „Gata” sau „Renunță” o aduc înapoi, cum era.
   */
  readonly onAlegeUrechi?: (cheie: string, urechi: { readonly numar: number; readonly latime: number; readonly grosime: number }) => void;
  /**
   * „Inversează pe desen…” (ADR 0306 §2, felia 16.B↑c-2): aplicația ascunde fereastra și pune pânza în modul încrucișărilor
   * operației `cheie`, cu valorile rândului; „Gata” sau „Renunță” o aduc înapoi, cum era.
   */
  readonly onAlegeIncrucisari?: (cheie: string, p: ParametriIncrucisariRand) => void;
  /**
   * Frezele din „Frezele mele” care merg pe tăietura unui rând (ADR 0300 §4, felia 16.A↑b-3), în ordinea bibliotecii, cu setul
   * materialului foii rândului (`material`, felia 16.A↑g-4); lipsă = fără listă (de exemplu, o bibliotecă goală).
   */
  readonly frezeOferite?: (r: Pick<Rand, 'tip' | 'latura'>, material: string | null) => readonly FrezaOferita[];
  /**
   * Frezele din „Frezele mele” care merg pe o operație a reliefului (felia 18.1↑d-5, ADR 0316): pe finisare plata, V-ul și bila,
   * pe degroșare doar plata; lipsă = fără listă.
   */
  readonly frezeRelief?: (fel: 'finisare' | 'degrosare', material: string | null) => readonly FrezaOferita[];
  /**
   * Toate frezele din „Frezele mele” care pot sta pe un rând (ADR 0300 §5, felia 16.A↑b-4; fără bile, ADR 0312 §7), pentru nota
   * „s-a schimbat în bibliotecă” și recunoaștere, pe materialul foii rândului (felia 16.A↑g-4); null (sau lipsă) cât biblioteca
   * nu e citită.
   */
  readonly bibliotecaToata?: BibliotecaPeFoaie | null;
  /**
   * Finisările reliefului de pe foaie (ADR 0312 §7): rânduri doar de citit, la locul lor în ordinea tăierii (se mută în „A mea”,
   * iar Exportă le scrie rangul ca celorlalte); valorile lor se schimbă din secțiunea Tăierea a panoului.
   */
  readonly finisari?: readonly FinisareExport[];
  /**
   * Creasta lăsată pe un plan de o freză a reliefului, la pasul dat (regula aplicației, `creastaPePlan`), pentru nota din fișa
   * finisării (felia 18.1↑d-4); lipsă = fără notă.
   */
  readonly creasta?: (s: FinisareExport['scula'], pasLateral: number) => number | null;
  /**
   * „Pune-o înapoi în bibliotecă” (ADR 0300 §5, felia 16.A↑b-6): aplicația pune în biblioteca proiectului freza din copia de pe
   * rând și o trimite în cont; lipsă = fără buton.
   */
  readonly onPuneInapoi?: (c: CopieRand) => Promise<RezultatInapoi>;
  /**
   * „Toate foile” (ADR 0291, 7a, felia 28.8↑q): rândurile tuturor foilor, grupate pe foi, cerute abia când omul alege „Toate
   * foile” (cu multe foi, socotirea lor ține). Lipsă: o singură foaie.
   */
  readonly toateFoile?: () => ToateFoileExport;
  /**
   * „Tipărește fișa de lucru” (ADR 0293, felia 28.8↑u): foaia exportată, din document (mărimea, materialul, desenul), cerută
   * abia la clic; lipsă (sau căzută) = fișa fără foaie și fără desen.
   */
  readonly foaieTipar?: (idFoaie?: string) => Promise<FoaieTipar>;
  /**
   * Formatul (ADR 0294, felia 28.8↑v): cartonașele lui stau sub titlu, doar cu `vectori` dat. Cu G-code, fereastra de până
   * acum; cu un format de vectori, ce dă `vectori` (opțiunile și Exportă-ul lor). Lipsă: G-code.
   */
  readonly format?: FormatExport;
  readonly onFormat?: (f: FormatExport) => void;
  readonly vectori?: (f: FormatVectori) => ReactNode;
  /** De ce nu se poate scrie un program (nicio operație, planul fără G-code): cu G-code ales, fereastra îl spune în locul listei. */
  readonly gcodeOprit?: string;
  /**
   * Foaia activă n-are nimic de tăiat (felia 28.9↑g-2, M2), cu regula verdictului lui „Exportă” (`areFoaia`, felia 28.9↑g-5): una
   * singură, nu rândurile ferestrei.
   */
  readonly activaGoala: boolean;
  /** Cu G-code-ul oprit de planul contului: deschide panoul „Abonamentul…” (felia 29.A↑e-2). */
  readonly onAbonament?: () => void;
};

/**
 * O foaie a ferestrei cu „Toate foile” (ADR 0291, 7a): numele, rândurile ei (ale pieselor puse întâi pe ea, cu finisările), în
 * ordinea ei automată, câte operații ale pieselor puse întâi pe foi de dinainte taie și ea (după numele acelei foi; fișele
 * lor stau acolo) și dacă n-are nicio piesă.
 */
export type FoaieFereastra = {
  readonly id: string;
  readonly nume: string;
  readonly chei: readonly string[];
  /**
   * Toate rândurile foii, în ordinea ei automată (felia 28.9↑g-5): ale ei și, cu cheia `cheieComuna`, ale pieselor puse întâi pe
   * o foaie de dinainte: se taie și aici, deci stau în lista foii, la locul lor, iar riscul și ordinea foii le cuprind.
   */
  readonly randuri: readonly string[];
  /** Ce stă în interiorul fiecărui rând al foii, pe geometria ei, cu piesele comune (cheile operațiilor; `cuprinse`). */
  readonly inauntru: ReadonlyMap<string, readonly string[]>;
  /** Insulele fiecărui rând al foii (felia 28.9↑g-8, `cuprinse`): rândurile aceleiași instanțe stând tot într-un contur al lui. */
  readonly insule?: ReadonlyMap<string, readonly string[]>;
  readonly comune: readonly { readonly foaie: string; readonly operatii: number }[];
  readonly goala: boolean;
  /** Bugetul cuprinderilor s-a terminat pe foaie (felia 28.9↑g-7): riscurile ordinii ei pot lipsi. */
  readonly cuprindereIncompleta?: boolean;
};
/** Rândurile tuturor foilor (ADR 0291, 7a): ale fiecărei foi, cu descrierile și elementele tuturor (refuzurile, ieșirea). */
export type ToateFoileExport = {
  readonly foi: readonly FoaieFereastra[];
  readonly operatii: readonly OperatieExport[];
  readonly finisari: readonly FinisareExport[];
  readonly descrieri: ReadonlyMap<string, string>;
  readonly operatiiLume: ReadonlyMap<string, string>;
  /** Indicele foii active în `foi` (felia 28.9↑g-5): ordinea ei trece din „Foaia activă” în „Toate foile” și înapoi. */
  readonly activa: number;
};

/** Un risc al ordinii, cum îl arată fereastra: cu „Toate foile”, cu foaia lui (numele și indicele). */
type RiscArata = RiscOrdine & { readonly foaie?: string; readonly k?: number };

/** Fără finisări (aceeași listă la fiecare randare). */
const NICIO_FINISARE: readonly FinisareExport[] = [];

/** Rezumatul jobului (ADR 0046): timpul, apoi tabelul pe operații și cel pe scule, cu distanțele de tăiere și de rapide. */
/**
 * Peste atâtea fișe de operații, doar cele din jurul panoului și vecinele celei curente se randează; restul își țin locul, cu
 * înălțimea măsurată (28.8↑i, constatarea 4 a auditului: 150 de fișe randate cereau ~9 s la deschidere și ~100 ms la o tastă).
 * Sub prag, toate rămân randate, ca înainte.
 */
const PRAG_FISE = 12;
/** O valoare a rândului din listă, sau „—” când nu e un număr (constatarea 15: azi, „· mm” fără număr). */
const sau = (x: string): string => (citesteNumar(x) === null ? '—' : x);
/** Înălțimea locului unei fișe încă nemăsurate: cât ține de obicei o fișă de profil, la 1280 px. */
const INALTIME_FISA = 2000;

/** Ce poate face un rând al listei (28.8↑i): un obiect stabil, deci rândurile neschimbate nu se mai randează la fiecare tastă. */
interface ActiuniLista {
  readonly du: (cheie: string) => void;
  readonly muta: (de: number, la: number) => void;
  readonly trage: (cheie: string | null) => void;
  readonly lasa: (loc: number) => void;
}

/**
 * Rândul unei operații în listă (28.8↑i): primește doar ce arată (datele rândului, locul, starea tragerii), iar acțiunile printr-un
 * obiect stabil. Pe 150 de operații, lista întreagă randată la fiecare tastă ținea cam jumătate din timpul ei. `limba` îl
 * randează din nou când se schimbă limba (textele vin din `t`).
 */
const RandListaOp = memo(function RandListaOp({ o, p, loc, nr, sus, jos, mana, trasAici, trasActiv, legat, gresit, curent, nume, latura, a, afisata = o.cheie, comuna }: {
  /**
   * `loc`: locul în ordinea întreagă (mutările); `nr`: numărul arătat, iar `sus` / `jos`: dacă rândul se poate muta (cu „Toate
   * foile”, numărul e cel din foaia lui și rândul se mută doar în ea; 28.8↑q).
   */
  readonly o: OperatieExport; readonly p: Rand; readonly loc: number; readonly nr: number; readonly sus: boolean; readonly jos: boolean; readonly mana: boolean;
  readonly trasAici: boolean; readonly trasActiv: boolean; readonly legat: number | undefined; readonly gresit: boolean;
  readonly curent: boolean; readonly nume: string; readonly latura: string; readonly a: ActiuniLista; readonly limba: Limba;
  /**
   * Cheia rândului în listă (felia 28.9↑g-5): a unei piese comune pe o foaie de după cea de început e `cheieComuna`, iar `comuna`
   * e numele foii ei de început, unde stă fișa; alegerea rândului duce acolo. Lipsă: rândul operației, cu fișa lui.
   */
  readonly afisata?: string; readonly comuna?: string;
}): ReactNode {
  const c = afisata;
  return (
    <div className={trasAici ? 'dx-nav-op tras' : 'dx-nav-op'} data-nav-op={c} {...(comuna !== undefined ? { 'data-comuna': comuna } : {})}
      onDragOver={mana && trasActiv ? (ev) => { ev.preventDefault(); ev.dataTransfer.dropEffect = 'move'; } : undefined}
      onDrop={mana && trasActiv ? (ev) => { ev.preventDefault(); a.lasa(loc); } : undefined}>
      <span className="ordine">
        {mana && (
          <button type="button" className="trage" draggable data-trage={c} aria-label={t('export.ordine.trage', { n: nr })}
            title={t('export.ordine.trage', { n: nr })}
            onDragStart={(ev) => { ev.dataTransfer.setData('text/plain', c); ev.dataTransfer.effectAllowed = 'move'; a.trage(c); }}
            onDragEnd={() => { a.trage(null); }}>
            <svg viewBox="0 0 10 16" width="10" height="16" aria-hidden="true">
              <circle cx="3" cy="3" r="1.4" /><circle cx="7" cy="3" r="1.4" /><circle cx="3" cy="8" r="1.4" />
              <circle cx="7" cy="8" r="1.4" /><circle cx="3" cy="13" r="1.4" /><circle cx="7" cy="13" r="1.4" />
            </svg>
          </button>
        )}
        <span className="loc" data-loc={nr}>{nr}</span>
        {legat !== undefined && (
          <span className="legat" data-legat={legat} title={t('export.ordine.legat.titlu', { n: legat })}>{t('export.ordine.legat', { n: legat })}</span>
        )}
        {/* Săgețile, una peste alta (coloana rămâne îngustă), desenate: glifele ↑ ↓ ar veni din alt font, colorate. */}
        {mana && (
          <span className="sageti">
            <button type="button" data-sus={c} disabled={!sus} aria-label={t('export.ordine.sus', { n: nr })}
              title={t('export.ordine.sus', { n: nr })} onClick={() => { a.muta(loc, loc - 1); }}>
              <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M6 2.5 10.5 8.5H1.5Z" /></svg>
            </button>
            <button type="button" data-jos={c} disabled={!jos} aria-label={t('export.ordine.jos', { n: nr })}
              title={t('export.ordine.jos', { n: nr })} onClick={() => { a.muta(loc, loc + 1); }}>
              <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M6 9.5 1.5 3.5H10.5Z" /></svg>
            </button>
          </span>
        )}
      </span>
      <button type="button" className="dx-nav" data-nav={c} aria-current={curent} data-gresit={gresit ? '' : undefined}
        onClick={() => { a.du(o.cheie); }}>
        {/* Numele, apoi locul (felia 28.8↑s); fără rândul listei, numele întreg. */}
        <span className="dx-nume" data-parte="nume">{o.lista?.nume ?? o.descriere}</span>
        {o.lista && o.lista.unde !== '' && <span className="dx-unde" data-parte="unde">{o.lista.unde}</span>}
        {comuna !== undefined && <span className="dx-unde" data-parte="comuna">{t('export.foi.comuna.rand', { foaie: comuna })}</span>}
        <span className="dx-meta" data-parte="meta"><Poza k={`latura.${latura}`} />{nume} · T{sau(p.numarScula)} Ø{sau(p.diametruScula)} · {citesteNumar(p.adancime) === null ? '—' : `${p.adancime} mm`}</span>
      </button>
    </div>
);
});

function Rezumat({ r, operatii, limba, alte, foaie }: {
  readonly r: RezumatJob; readonly operatii: readonly OperatieExport[]; readonly limba: Limba;
  /** Numele altor rânduri (finisările reliefului, ADR 0312 §7), după cheie. */
  readonly alte?: ReadonlyMap<string, string>;
  /**
   * Cu „Toate foile” (ADR 0291, 7a), rezumatul unei foi, după locul ei în rezultat: titlul își ia id-ul după el, iar rezumatul
   * poartă `data-foaie` în locul lui `data-testid` (sunt mai multe).
   */
  readonly foaie?: number;
}) {
  const marca = foaie === undefined ? { 'data-testid': 'export-rezumat' } : { 'data-foaie': foaie };
  const idTitlu = foaie === undefined ? 'rezumat-titlu' : `rezumat-titlu-${foaie}`;
  if (!r.ok) {
    const cheie: CheieSimpla = r.sursa === 'setari'
      ? (r.linie > 0 ? 'export.rezumat.eroare.setari' : 'export.rezumat.eroare.setari-tot')
      : (r.linie > 0 ? 'export.rezumat.eroare.program' : 'export.rezumat.eroare');
    return <p role="status" className="avertisment" {...marca}>{t(cheie, { linie: r.linie, motiv: r.motiv })}</p>;
  }
  const nr = new Intl.NumberFormat(limba === 'ro' ? 'ro-RO' : 'en-GB', { maximumFractionDigits: 0, useGrouping: false });
  const zec = new Intl.NumberFormat(limba === 'ro' ? 'ro-RO' : 'en-GB', { maximumFractionDigits: 3, useGrouping: false });
  const descriere = new Map(operatii.map((o) => [o.cheie, o.descriere]));
  const celule = (p: TimpPortiune) => (
    <>
      <td data-col="timp">{durata(p.secunde, limba)}</td>
      <td data-col="taiere">{nr.format(p.taiere)}</td>
      <td data-col="rapide">{nr.format(p.rapide)}</td>
    </>
  );
  const { masina: m } = r;
  const masina = {
    nume: m.nume, vx: nr.format(m.vitezaMaxima[0]), vy: nr.format(m.vitezaMaxima[1]), vz: nr.format(m.vitezaMaxima[2]),
    ax: zec.format(m.acceleratie[0]), ay: zec.format(m.acceleratie[1]), az: zec.format(m.acceleratie[2]),
  };
  const antet = (prima: CheieSimpla) => (
    <thead><tr>
      <th>{t(prima)}</th><th>{t('export.rezumat.durata')}</th><th>{t('export.rezumat.taiere')}</th><th>{t('export.rezumat.rapide')}</th>
    </tr></thead>
  );
  return (
    <section className="rezumat" {...marca} aria-labelledby={idTitlu}>
      <h4 id={idTitlu}>{t('export.rezumat.titlu')}</h4>
      <p data-rezumat="timp" role="status"><strong>{t('export.rezumat.timp', { timp: durata(r.total.secunde, limba) })}</strong></p>
      {r.opriri > 0 && <p className="nota" data-rezumat="opriri">{t('export.rezumat.opriri', { n: r.opriri })}</p>}
      <p className="nota" data-rezumat="masina" data-sursa={m.sursa}>
        {t(m.sursa === 'setari' ? 'export.rezumat.masina.setari' : 'export.rezumat.masina.implicit', masina)}
      </p>
      {/* Avansul peste viteza maximă (ADR 0291 §4a, felia 28.8↑j): avertisment doar față de `$$`-ul lipit; cu setările din fabrică,
          o notă, fiindcă ar apărea la orice program și omul nu-l poate rezolva din fereastră. */}
      {r.liniiLimitate > 0 && (m.sursa === 'setari'
        ? <p className="avertisment" data-rezumat="limitat" data-sursa="setari">{t('export.rezumat.limitat', { n: r.liniiLimitate })}</p>
        : <p className="nota" data-rezumat="limitat" data-sursa="implicit">{t('export.rezumat.limitat.implicit', { n: r.liniiLimitate })}</p>)}
      <table data-rezumat="operatii" aria-label={t('export.rezumat.pe-operatie')}>
        {antet('export.rezumat.operatia')}
        <tbody>
          {r.peOperatie.map((o) => (
            <tr key={o.operatie} data-operatie={o.operatie}><th scope="row">{descriere.get(o.operatie) ?? alte?.get(o.operatie) ?? o.operatie}</th>{celule(o)}</tr>
          ))}
          <tr data-rand="restul"><th scope="row">{t('export.rezumat.restul')}</th>{celule(r.restul)}</tr>
        </tbody>
        <tfoot><tr data-rand="total"><th scope="row"><strong>{t('export.rezumat.total')}</strong></th>{celule(r.total)}</tr></tfoot>
      </table>
      <table data-rezumat="scule" aria-label={t('export.rezumat.pe-scula')}>
        {antet('export.rezumat.scula')}
        <tbody>
          {r.peScula.map((s) => (
            <tr key={s.numar} data-scula={s.numar}>
              <th scope="row">{t('export.rezumat.scula.rand', { numar: s.numar, nume: numeFrezaAfisat(s.nume), diametru: zec.format(s.diametru) })}</th>{celule(s)}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}


/**
 * Cutiile de arătat în „Unde ajunge freza” (ADR 0297, S2): a foii exportate (judecată față de cursă), a fiecărui fișier când sunt
 * mai multe (doar de văzut: le cuprinde a foii) și a fiecărui dop (alt semifabricat, judecat); cu „Toate foile”, a fiecărei foi.
 */
function intrariCutie(s: Extract<StareExport, { readonly ok: true }>, foaie: string | undefined): IntrareCutie[] {
  const rez: IntrareCutie[] = [];
  if (s.foi) {
    for (const [k, f] of s.foi.foi.entries()) {
      if (f.cutie) rez.push({ cheie: `foaie-${k}`, eticheta: f.nume, cutie: f.cutie, judecata: true });
      for (const [j, d] of f.dopuri.entries()) if (d.cutie) rez.push({ cheie: `foaie-${k}-dop-${j}`, eticheta: d.fisiere.join(', '), cutie: d.cutie, judecata: true });
    }
    return rez;
  }
  if (s.cutie) rez.push({ cheie: 'foaia', eticheta: foaie ?? t('export.cutie.foaia'), cutie: s.cutie, judecata: true });
  if (s.fisiere && s.fisiere.length > 1) for (const f of s.fisiere) if (f.cutie) rez.push({ cheie: `fisier-${f.nume}`, eticheta: f.nume, cutie: f.cutie, judecata: false });
  for (const d of s.dopuri ?? []) if (d.cutie) rez.push({ cheie: `dop-${d.nume}`, eticheta: d.nume, cutie: d.cutie, judecata: true });
  return rez;
}

/**
 * Începutul fiecărui fișier scris (ADR 0292): câte un rând strâns pe fișier, cu numele și câte linii arată, primul desfăcut;
 * liniile, în locul lor, cu derularea lor (focusabile, cu nume). Fără tăiere în primele linii, restul fișierului e numărat.
 */
function InceputFisiere({ inceput }: { readonly inceput: readonly InceputFisier[] }): ReactNode {
  return (
    <div className="dx-inceput" data-inceput="">
      <p className="nota">{t('export.rezultat.inceput')}</p>
      {inceput.map((f, k) => (
        <details key={f.nume} data-inceput-fisier={f.nume} open={k === 0}>
          <summary>{t(f.taiere ? 'export.rezultat.inceput.fisier' : 'export.rezultat.inceput.fara', { nume: f.nume, n: f.linii.length })}</summary>
          <pre tabIndex={0} aria-label={t('export.rezultat.inceput.eticheta', { nume: f.nume })}>{f.linii.join('\n')}</pre>
          {!f.taiere && f.restul > 0 && <p className="nota">{t('export.rezultat.inceput.restul', { n: f.restul })}</p>}
        </details>
      ))}
    </div>
  );
}

/**
 * „Toate foile” exportate (ADR 0210 §5): arhiva și amprenta ei; pe fiecare foaie (cu cele identice, ×N), fișierele ei din arhivă
 * și timpul estimat; la capăt, timpul tuturor (fiecare foaie de câte ori se taie) și foile fără nimic de tăiat.
 */
function ListaFoi({ foi: r, sha256, limba }: { readonly foi: RezumatFoi; readonly sha256: string; readonly limba: Limba }): ReactNode {
  const n = r.foi.reduce((s, f) => s + 1 + f.identice.length, 0);
  return (
    <div role="status" className="export-foi" data-testid="export-foi">
      <p>{t('export.foi.gata', { arhiva: r.arhiva, n, sha: sha256 })}</p>
      <table data-rezumat="foi" aria-label={t('export.foi')}>
        <thead><tr><th>{t('export.foi.foaia')}</th><th>{t('export.foi.fisiere')}</th><th>{t('export.rezumat.durata')}</th></tr></thead>
        <tbody>
          {r.foi.map((f) => (
            <tr key={f.nume} data-foaie={f.nume}>
              <th scope="row">{f.identice.length > 0 ? t('export.foi.identice', { foaie: f.nume, n: f.identice.length + 1, alte: f.identice.join(', ') }) : f.nume}</th>
              <td>{f.fisiere.join(', ')}</td>
              <td>{f.secunde === null ? '—' : durata(f.secunde, limba)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {r.secunde !== null && <p data-foi="timp"><strong>{t('export.foi.timp', { timp: durata(r.secunde, limba) })}</strong></p>}
      {r.goale.length > 0 && <p className="nota" data-foi="goale">{t('export.foi.goale', { foi: r.goale.join(', ') })}</p>}
    </div>
  );
}

/**
 * Nota planului băncii (ADR 0309 §3, felia 17.C↑e-2): câte găuri merg la bancă și în câte coborâri; fără coborâri (`null`),
 * două găuri stau una peste alta cu alte valori, iar numărul lor îl știe abia programul.
 */
function textPlanBanca(p: { readonly gauri: number; readonly coborari: number | null }): string {
  if (p.gauri === 0) return t('export.banca.niciuna');
  const gauri = t('export.banca.gauri', { n: p.gauri });
  return p.coborari === null ? t('export.banca.faraCoborari', { gauri }) : t('export.banca.plan', { gauri, coborari: t('export.banca.coborari', { n: p.coborari }) });
}

/**
 * Exportul G-code: colțul de origine, Z0, freza și profilul fiecărei operații. Operațiile vin din document și se scriu
 * înapoi în el la Exportă, ca o singură comandă (ADR 0025): se salvează și se anulează cu Ctrl+Z.
 */
export function DialogExport(
  {
    operatii: operatiiFoaie, ordineAutomata: automataFoaie, baza, descrieri: descrieriFoaie, operatiiLume: operatiiLumeFoaie, doarCitire, onExporta,
    onInchide, onReseteaza, stare, calcul, setariMasina, onSetariMasina, supracursa, onSupracursa, aer = AER_IMPLICIT, onAer, prinFoaie, onPrinFoaie, drumScurt = false, onDrumScurt, alegeri, onAlegeri, masinaInCont = false,
    onDeschideInMasina, trimite = false,
    foaie, numeFoaie, placute, foi, placuteToate, onRaport, onAlegeUrechi, onAlegeIncrucisari, frezeOferite, frezeRelief,
    bibliotecaToata = null, finisari: finisariFoaie = NICIO_FINISARE, onPuneInapoi, hartie, toateFoile, creasta, foaieTipar,
    format = 'gcode', onFormat, vectori, gcodeOprit, onAbonament, banca, planBanca, activaGoala, cuprindereIncompleta = false,
  }: Props,
) {
  const limba = useLimba();
  // Un format de vectori ales (ADR 0294): fereastra arată doar vectorii; altfel (G-code), fereastra de până acum.
  const formatVectori: FormatVectori | null = format === 'gcode' ? null : format;
  // „Toate foile” (ADR 0210 §5): un program pe foaie, într-o arhivă; plăcuțele de judecat sunt atunci ale tuturor foilor. Cu ea,
  // rândurile sunt ale tuturor foilor, grupate pe foi (ADR 0291, 7a, felia 28.8↑q); altfel, ale foii active, ca înainte.
  // Foaia activă fără nimic de tăiat (felia 28.9↑g-2, M2): cu alte foi, fereastra pornește pe „Toate foile”; pe „Foaia activă”,
  // Exportă e oprit, cu motivul, iar Mașina nu primește programul altei foi.
  const [toate, setToate] = useState(() => activaGoala && toateFoile !== undefined);
  const dateToate = toate && toateFoile ? toateFoile() : null;
  const operatii = dateToate?.operatii ?? operatiiFoaie;
  const finisari = dateToate?.finisari ?? finisariFoaie;
  const descrieri = dateToate?.descrieri ?? descrieriFoaie;
  const operatiiLume = dateToate?.operatiiLume ?? operatiiLumeFoaie;
  // Cheile rândurilor văzute: „Pe toate (N)” și golul incrustației din desenul Z0 nu numără rândurile ascunse ale altor foi.
  const cheiVazute = new Set(operatii.map((o) => o.cheie));
  // În română, numerele se arată cu virgulă; se citesc cu oricare separator.
  const text = (x: number): string => textNumar(x, limba === 'ro');
  // O viteză ca text: fără forma care arată a mii („98,425” se arată „98,4250”), ca s-o primească înapoi `citesteViteza` (28.9↑f-2).
  const viteza = (x: number): string => textViteza(x, limba === 'ro');
  // Alegerile mașinii (ADR 0295): pornesc din „Mașina mea”; fiecare schimbare ajunge și acolo.
  const [origine, setOrigineAici] = useState<(typeof ORIGINI)[number]>(alegeri?.origine ?? 'stanga-jos');
  const [z0, setZ0Aici] = useState<'sus' | 'jos'>(alegeri?.z0 ?? 'sus');
  const [post, setPostAici] = useState<IdContract>(() => POSTURI_EXPORT.find((x) => x.id === alegeri?.post)?.id ?? 'grbl-11');
  const [unitatiCerute, setUnitatiAici] = useState<Unitati>(alegeri?.unitati ?? 'mm');
  const setOrigine = (x: (typeof ORIGINI)[number]): void => { setOrigineAici(x); onAlegeri?.({ origine: x }); };
  const setZ0 = (x: 'sus' | 'jos'): void => { setZ0Aici(x); onAlegeri?.({ z0: x }); };
  const setPost = (x: IdContract): void => { setPostAici(x); onAlegeri?.({ post: x }); };
  const setUnitati = (x: Unitati): void => { setUnitatiAici(x); onAlegeri?.({ unitati: x }); };
  /** Numele fișierului scris de om (ADR 0291 §5); `null`: propunerea din numele foii, care urmează colțul ales. */
  const [numeAles, setNumeAles] = useState<string | null>(null);
  const postAles = POSTURI_EXPORT.find((x) => x.id === post);
  /**
   * Proba în aer (ADR 0297, S3; felia 28.9↑s-3): bifa și cu cât, doar în fereastra deschisă (alegerea 3a: fiecare deschidere
   * pornește fără probă, ca un export adevărat să nu iasă din greșeală în aer și o probă să nu iasă din greșeală în lemn).
   */
  const [probaPornita, setProbaPornita] = useState(false);
  const [probaMm, setProbaMm] = useState(String(PROBA_AER_IMPLICITA));
  const [probaExportata, setProbaExportata] = useState<number | null>(null);
  // „Trimite la mașină” (felia 28.1↑d) trimite doar ce vorbește senderul (familia GRBL); cu alt controler, butonul e iar
  // „Exportă”, iar nota postului spune de ce programul doar se descarcă.
  const trimiteAcum = trimite && postAles?.sender !== false && !activaGoala;
  // Un controler care citește doar mm (RichAuto) nu primește inch; alegerea omului rămâne pentru celelalte posturi.
  const unitati: Unitati = postAles?.inch === false ? 'mm' : unitatiCerute;
  // Strategia schimbării sculei (ADR 0084): aleasă de om, dacă postul ales o acceptă; altfel, implicita postului.
  const [strategieCeruta, setStrategieAici] = useState<StrategieScula | null>(alegeri?.strategie ?? null);
  const setStrategie = (x: StrategieScula): void => { setStrategieAici(x); onAlegeri?.({ strategie: x }); };
  const strategie: StrategieScula | undefined = strategieCeruta !== null && postAles?.strategii.includes(strategieCeruta) ? strategieCeruta : postAles?.strategii[0];
  /**
   * Alegerile urmează „Mașina mea” cât fereastra e deschisă (felia 28.9↑e-2): una schimbată în altă filă, în Setări sau venită
   * din cont se vede aici, iar rezultatul de până acum devine vechi; propria alegere a ferestrei (deja arătată) nu schimbă nimic.
   */
  const alegeriVazute = useRef(alegeri);
  useEffect(() => {
    const v = alegeriVazute.current;
    alegeriVazute.current = alegeri;
    if (!alegeri || !v || v === alegeri) return;
    let alta = false;
    if (alegeri.origine !== v.origine && alegeri.origine !== origine) { setOrigineAici(alegeri.origine); alta = true; }
    if (alegeri.z0 !== v.z0 && alegeri.z0 !== z0) { setZ0Aici(alegeri.z0); alta = true; }
    const p = POSTURI_EXPORT.find((x) => x.id === alegeri.post)?.id ?? 'grbl-11';
    if (alegeri.post !== v.post && p !== post) { setPostAici(p); alta = true; }
    if (alegeri.unitati !== v.unitati && alegeri.unitati !== unitatiCerute) { setUnitatiAici(alegeri.unitati); alta = true; }
    if (alegeri.strategie !== v.strategie && alegeri.strategie !== strategieCeruta) { setStrategieAici(alegeri.strategie); alta = true; }
    if (alta) onReseteaza();
  }, [alegeri]);
  // Valorile se țin ca text, cum le scrie omul; se citesc abia la verificare și la Exportă.
  // Pe un rând cu căi deschise, urechile, rampa, intrările și degajările vin mai târziu (ADR 0037 §9, §12): bifele pornesc
  // scoase și rămân oprite, iar Exportă le scrie scoase (ce refuză exportul nu se oferă).
  // Cel mai mare T al operațiilor (frezele lor, ale fundului plat, de rest, ale dopurilor): o freză nouă, cu bifa ei, pornește
  // de la următorul, ca să nu ia numărul altei freze.
  const tMaximIn = (randuri: readonly OperatieExport[]): number => Math.max(0, ...randuri.flatMap((o) => {
    const v = o.valori, fp = v.fundPlat;
    return [
      v.scula?.numar ?? 0, fp?.numar ?? 0, ...(fp?.rest ?? []).map((r) => r.numar), ...(v.rest ?? []).map((r) => r.numar),
      ...(v.incrustatieDreapta?.frezeDop ?? []).map((r) => r.numar), v.incrustatie?.banda?.freza?.numar ?? 0,
    ];
  }));
  /** O freză de rest din document pe rând (ADR 0093), ca text, cu originea ei din „Frezele mele” (felia 16.A↑b-5). */
  const randRest = (r: FrezaRestOperatie): RandRest => ({ numar: text(r.numar), diametru: text(r.diametru), pas: text(r.pasLateral), origine: r.origine ?? null });
  /**
   * Rândurile ca text, din valorile documentului. T-ul de pornire al unei freze noi vine după toate frezele foii active și ale
   * rândurilor date (cu „Toate foile”, și ale celorlalte foi).
   */
  const dinDocument = (randuri: readonly OperatieExport[]): Record<string, Rand> => {
  const tMaxim = Math.max(tMaximIn(operatiiFoaie), tMaximIn(randuri));
  return Object.fromEntries(randuri.map((o) => {
    const u = o.valori.urechi ?? URECHI_IMPLICITE;
    const inchise = o.deschise === 0;
    const fund = o.valori.fundPlat ?? null;
    const diametruFund = fund?.diametru ?? DIAMETRU_FUND_IMPLICIT;
    const dr = o.valori.incrustatieDreapta, inc = o.valori.incrustatie ?? dr, dop0 = dr?.frezeDop?.[0], banda = o.valori.incrustatie?.banda;
    // Punțile rândului: ale benzii ori ale dopului drept; altfel cele implicite (ale benzii sunt aceleași, ADR 0172 răspunsul 5).
    const puntiRand = banda?.punti ?? dr?.punti ?? PUNTI_DOP_DREPT;
    const diametruDop = dop0?.diametru ?? Math.round((o.valori.scula?.diametru ?? 6) * 500) / 1000;
    return [o.cheie, {
      numarScula: text(o.valori.scula?.numar ?? 1), diametruScula: text(o.valori.scula?.diametru ?? 6), origineScula: o.valori.scula?.origine ?? null,
      // Valorile scrise de mână (felia 28.8↑p): doar pe o freză fără origine; pe una din bibliotecă, câmpurile pornesc goale.
      regimMana: ((r) => (r && !o.valori.scula?.origine ? { turatie: viteza(r.turatie), avans: viteza(r.avans), plonjare: viteza(r.plonjare) } : REGIM_GOL))(o.valori.scula?.regim),
      // Forma frezei (ADR 0303, felia 16.A↑e-4): și bila și toroidala; câmpurile celorlalte forme pornesc cu implicitele lor.
      ...((f) => ({
        formaScula: f?.tip ?? 'plata', unghiV: text(f?.tip === 'v' ? f.unghi : UNGHI_V_IMPLICIT), varfV: text(f?.tip === 'v' ? f.varf ?? 0 : 0),
        razaColt: text(f?.tip === 'toroidala' ? f.raza : RAZA_COLT_IMPLICITA),
        // Profilul desenat (ADR 0304, felia 16.A↑f-3): punctele, doar de citit.
        ...(f?.tip === 'profil' ? { profil: f.puncte } : {}),
      }))(o.valori.scula?.forma),
      // Decalarea marginii profilate (ADR 0306 §5, felia 16.B↑a): a operației, altfel 0.
      decalare: text(o.valori.decalare ?? 0),
      // Capetele canelurii (ADR 0306 §1, felia 16.B↑b): ale operației, altfel drepte; lungimea rampei pornește de la 10 mm.
      capete: o.valori.canelura?.capete ?? 'drept', lungimeCanelura: text(o.valori.canelura?.lungimeRampa ?? LUNGIME_CANELURA_IMPLICITA),
      formaCanelura: o.valori.canelura?.forma ?? 'liniar', caiDeschise: o.deschise > 0 && o.deschise === o.noduri,
      // Încrucișările împletite (ADR 0306 §2, felia 16.B↑c): ale operației, altfel nebifate; jocul 0,5, rampa 10.
      incrucisari: o.valori.incrucisari !== undefined, jocIncrucisari: text(o.valori.incrucisari?.joc ?? JOC_INCRUCISARI_IMPLICIT),
      lungimeIncrucisari: text(o.valori.incrucisari?.lungimeRampa ?? LUNGIME_INCRUCISARI_IMPLICITA), formaIncrucisari: o.valori.incrucisari?.forma ?? 'liniar',
      ...(o.lungimeCale !== undefined ? { lungimeCale: o.lungimeCale } : {}),
      directie: o.valori.directie ?? '',
      latura: o.valori.latura, sens: o.valori.sens, adancime: text(o.valori.adancime), pas: text(o.valori.pas),
      urechi: inchise && o.valori.urechi !== null, numarUrechi: text(u.numar), latimeUreche: text(u.latime), grosimeUreche: text(u.grosime),
      modUrechi: o.valori.urechi?.mod ?? 'egale',
      rampa: inchise && o.valori.rampa !== null, lungimeRampa: text((o.valori.rampa ?? RAMPA_IMPLICITA).lungime),
      intrari: inchise && o.valori.intrari !== null, razaIntrare: text((o.valori.intrari ?? INTRARI_IMPLICITE).raza),
      colturi: inchise ? o.valori.colturi?.tip ?? '' : '',
      despartire: !inchise && o.valori.despartire === true,
      tip: inchise && o.valori.tip === 'buzunar' ? 'buzunar' : inchise && o.valori.tip === 'vcarve' ? 'vcarve'
        : inchise && o.valori.tip === 'tesire' ? 'tesire' : inchise && o.valori.tip === 'textura' ? 'textura'
          : o.cercuri === true && o.valori.tip === 'gaurire' ? 'gaurire' : 'profil',
      // Textura (ADR 0307, felia 17.A↑d): a operației; un rând trecut pe textură primește valorile implicite ale rolului, la alegere.
      ...(o.valori.textura ? campuriTextura(o.valori.textura, text) : {}),
      // Peretele teșirii (ADR 0306 §3, felia 16.B↑d-4): al operației, altfel V-ul de 90° (raza pornește de la adâncime).
      perete: 'v', unghiPerete: text(UNGHI_PERETE_IMPLICIT), razaPerete: text(o.valori.adancime),
      ...(o.valori.tesire ? campuriPerete(o.valori.tesire.sectiune, text) : {}),
      // Perna (ADR 0306 §4, felia 16.B↑e-6): a operației, altfel fără, cu marginea implicită a rolului (2·D în sus la mm).
      ...campuriPerna(o.valori.perna ?? undefined, o.valori.scula?.diametru ?? 6, text),
      retragereCompleta: text(o.valori.retragereCompleta ?? 1),
      // Pasul lateral: al operației; altfel 40 % din freză (buzunarul), iar la teșire 10 % (ca rolul din Tăierea).
      pasLateral: text(o.valori.pasLateral ?? (o.valori.tip === 'tesire' ? Math.round(o.valori.scula?.diametru ?? 6) / 10 : pasLateralImplicit(o.valori.scula?.diametru ?? 6))),
      coborare: o.valori.coborare?.fel ?? 'plonjare',
      unghiCoborare: text(o.valori.coborare && o.valori.coborare.fel !== 'plonjare' ? o.valori.coborare.unghi : UNGHI_COBORARE_IMPLICIT),
      lungimeZigzag: text(o.valori.coborare?.fel === 'zigzag' ? o.valori.coborare.lungime : LUNGIME_ZIGZAG_IMPLICITA),
      razaElice: text(o.valori.coborare?.fel === 'elice' ? o.valori.coborare.raza : razaEliceImplicita(o.valori.scula?.diametru ?? 6)),
      // Fundul plat (ADR 0091 §4): T-ul V-ului + 1, Ø3,175, pasul 40 % din diametru.
      fundPlat: inchise && (o.valori.tip === 'vcarve' || o.valori.tip === 'tesire') && fund !== null,
      numarSculaFund: text(fund?.numar ?? (o.valori.scula?.numar ?? 1) + 1), diametruSculaFund: text(diametruFund),
      pasLateralFund: text(fund?.pasLateral ?? pasLateralImplicit(diametruFund)), origineFund: fund?.origine ?? null,
      // Frezele de rest (ADR 0093), ale buzunarului și ale fundului plat.
      rest: (o.valori.rest ?? []).map(randRest),
      restFund: (fund?.rest ?? []).map(randRest),
      strategie: o.valori.strategie ? 'paralel' : 'inele', unghiParalel: text(o.valori.strategie?.unghi ?? 0),
      incrustatie: inchise && o.valori.tip === 'vcarve' && o.valori.incrustatie != null,
      // Jocul de sub dop, spațiul de deasupra și marginea: ale incrustației rândului, în V sau cu pereți drepți (aceleași înțelesuri).
      jocInc: text(inc?.joc ?? INCRUSTATIE_IMPLICITA.joc), fierastrauInc: text(inc?.fierastrau ?? INCRUSTATIE_IMPLICITA.fierastrau),
      margineInc: text(inc?.margine ?? INCRUSTATIE_IMPLICITA.margine),
      acelasiSpatiu: o.valori.incrustatie != null && o.valori.incrustatie.joc === o.valori.incrustatie.fierastrau,
      jurDop: o.valori.incrustatie?.jurDop ?? 'fata',
      // Banda (ADR 0172): valorile din document, altfel cele implicite: lățimea și placa goale (cea mai mică, S + H + 1),
      // decuparea pusă, freza ei a fundului plat (bifa scoasă; cu bifa, primul T de după toate frezele operațiilor), punțile
      // 4 × 4 × 1 mm.
      latimeBanda: banda?.latime !== undefined ? text(banda.latime) : '', decupareBanda: banda?.decupare ?? true,
      placaBanda: banda ? text(banda.grosimePlaca) : '', frezaBanda: banda?.freza !== undefined,
      numarSculaBanda: text(banda?.freza?.numar ?? Math.min(MARGINI_OPERATIE.numarScula, tMaxim + 1)),
      diametruSculaBanda: text(banda?.freza?.diametru ?? diametruFund), origineBanda: banda?.freza?.origine ?? null,
      // Punțile dopului drept decupat (ADR 0174), în aceleași câmpuri: ale incrustației, altfel 4 × 4 × 1 mm.
      numarPunti: text(puntiRand.numar), latimePunti: text(puntiRand.latime), grosimePunti: text(puntiRand.grosime),
      // Pereții drepți (ADR 0171): implicit jocul lateral 0,1, dopul ridicat, pe fund; frezele dopului, ale locașului (bifa
      // scoasă), iar cu bifa pornesc de la primul T de după toate frezele operațiilor (ca freza decupării benzii; T-ul locașului
      // + 1 putea fi al altei freze) și de la jumătate din diametrul locașului.
      incrustatieDreapta: inchise && o.valori.tip === 'buzunar' && dr != null,
      lateralInc: text(dr?.jocLateral ?? INCRUSTATIE_DREAPTA_IMPLICITA.jocLateral),
      // Gaura (ADR 0175): n-are fund, deci dopul ridicat de pe ea stă pe față (în trepte, pe umăr).
      dopInc: dr?.dop ?? INCRUSTATIE_DREAPTA_IMPLICITA.dop, locasInc: dr?.locas === 'gaura' ? 'gaura' : 'buzunar',
      sprijinInc: dr?.locas === 'gaura' && dr.sprijin === 'fund' ? (dr.treapta ? 'umar' : 'fata') : dr?.sprijin ?? INCRUSTATIE_DREAPTA_IMPLICITA.sprijin,
      // Treapta (ADR 0175 §5): a proiectului; fără ea, umărul pornește de la jumătatea locașului (la gaură, a foii), lat de 3 mm.
      treaptaInc: dr?.treapta ? (dr.treapta.spre === 'exterior' ? 'exterior' : 'interior') : 'fara',
      adancimeTreapta: text(dr?.treapta?.adancime ?? ((g) => Math.round((dr?.locas === 'gaura' && g !== undefined ? g : o.valori.adancime) * 5) / 10)(o.grosime)),
      latimeTreapta: text(dr?.treapta?.latime ?? LATIME_UMAR_IMPLICITA),
      frezaDop: dop0 !== undefined, numarSculaDop: text(dop0?.numar ?? Math.min(MARGINI_OPERATIE.numarScula, tMaxim + 1)), diametruSculaDop: text(diametruDop),
      pasLateralDop: text(dop0?.pasLateral ?? pasLateralImplicit(diametruDop)), origineDop: dop0?.origine ?? null,
      restDop: (dr?.frezeDop ?? []).slice(1).map(randRest),
    }];
  }));
  };
  /** Rândurile foii active, apoi ale celorlalte foi care nu sunt deja între ele (o cheie e a unei operații, oricare ar fi foaia). */
  const cuCelelalte = (alte: readonly OperatieExport[]): readonly OperatieExport[] => [
    ...operatiiFoaie, ...alte.filter(((are) => (o: OperatieExport) => !are.has(o.cheie))(new Set(operatiiFoaie.map((o) => o.cheie)))),
  ];
  const [param, setParam] = useState<Record<string, Rand>>(() => dinDocument(toate && toateFoile ? cuCelelalte(toateFoile().operatii) : operatiiFoaie));
  /**
   * Rândurile operațiilor reliefului (felia 18.1↑d-4, ADR 0315), ca text, din valorile documentului; cu „Toate foile”, și ale
   * celorlalte foi (aduse la alegere, ca rândurile celorlalte operații).
   */
  const dinFinisari = (lista: readonly FinisareExport[]): Record<string, RandRelief> => Object.fromEntries(lista.map((f) => [f.cheie, randRelief(f, text)]));
  /** Finisările reliefului foii active, apoi ale celorlalte foi care nu sunt deja între ele. */
  const cuCeleRelief = (alte: readonly FinisareExport[]): readonly FinisareExport[] => [
    ...finisariFoaie, ...alte.filter(((are) => (f: FinisareExport) => !are.has(f.cheie))(new Set(finisariFoaie.map((f) => f.cheie)))),
  ];
  const [paramRelief, setParamRelief] = useState<Readonly<Record<string, RandRelief>>>(() => dinFinisari(toate && toateFoile ? cuCeleRelief(toateFoile().finisari) : finisariFoaie));
  // Ordinea tăierii (ADR 0133 §3): null = automată; altfel cheile rândurilor, în ordinea omului, pornită din rangurile
  // documentului. Ordinea automată arătată e cea de la deschidere (o latură sau o freză schimbată o reface la export).
  // Finisările reliefului (ADR 0312 §7) au și ele rândul lor în ordine: fără rang, în față, ca în lucrare.
  // Cu „Toate foile” (28.8↑q), ordinea e foaie după foaie, fiecare în ordinea ei; „A mea” mută rândurile doar în foaia lor.
  const automataFoii = ordineAutomata(automataFoaie, [...operatiiFoaie.map((o) => o.cheie), ...finisariFoaie.map((f) => f.cheie)]);
  // Cu „Toate foile” (felia 28.9↑g-5), rândurile fiecărei foi, cu ale pieselor comune la locul lor (cheile lor afișate).
  const automata = dateToate ? dateToate.foi.flatMap((f) => f.randuri) : automataFoii;
  /**
   * De unde pornește „A mea” (felia 28.9↑g-6): cu „Toate foile”, listele automate puse în ordinea globală (rangul e al piesei, unul pe
   * toate foile), deci fiecare foaie arată exact ce se taie, fără conflict; cu foaia activă, ordinea ei automată.
   */
  const pornireToate = (d: ToateFoileExport): string[] => aliniatePeGlobal(d.foi.map((f) => f.randuri)).flat();
  const ranguriIn = (randuri: readonly { readonly cheie: string; readonly rang?: number }[]): Map<string, number> =>
    new Map(randuri.flatMap((o) => (o.rang !== undefined ? [[o.cheie, o.rang] as const] : [])));
  const dinRanguri = (): string[] | null => ordineDinRanguri(automataFoii, ranguriIn([...operatiiFoaie, ...finisariFoaie]), new Set(finisariFoaie.map((f) => f.cheie)));
  /** Ordinea din ranguri cu „Toate foile”: rangul unui rând comun e al operației lui (al piesei), deci același pe fiecare foaie. */
  const dinRanguriToate = (d: ToateFoileExport): string[] | null => {
    const r = ranguriIn([...d.operatii, ...d.finisari]), fin = new Set(d.finisari.map((f) => f.cheie));
    const afisate = d.foi.flatMap((f) => f.randuri);
    // Rangurile egale (și rândurile fără rang) se iau în ordinea globală (felia 28.9↑g-6): ordinea automată a fiecărei foi le-ar putea
    // pune altfel pe două foi, iar rangul e al piesei.
    return ordineDinRanguriPeFoi(aliniatePeGlobal(d.foi.map((f) => f.randuri)), new Map(afisate.flatMap((c) => ((x) => (x === undefined ? [] : [[c, x] as const]))(r.get(cheieDeBaza(c))))),
      new Set(afisate.filter((c) => fin.has(cheieDeBaza(c)))));
  };
  const [ordineFoaie, setOrdineFoaie] = useState<string[] | null>(dinRanguri);
  // Cu „Toate foile”: `undefined` cât fereastra n-a intrat acolo (se ia din ranguri, ca la deschidere). La intrare, pornește din
  // ordinea foii active (felia 28.9↑g, R1): ce a mutat omul pe ea trece și în arhivă, nu se pierde fără niciun cuvânt.
  const [ordineToate, setOrdineToate] = useState<string[] | null | undefined>(undefined);
  /** Ordinea „Toate foile” de la ultima intrare: neschimbată la ieșire, ordinea foii active rămâne a ei (dus-întors, aceeași). */
  const intrareInToate = useRef<string[] | null | undefined>(undefined);
  const ordineMea = dateToate ? (ordineToate === undefined ? dinRanguriToate(dateToate) : ordineToate) : ordineFoaie;
  const setOrdineMea = (o: string[] | null): void => { if (dateToate) setOrdineToate(o); else setOrdineFoaie(o); };
  // Foaia fiecărui rând (indicele ei în „Toate foile”); goală cu foaia activă.
  const foaieDeIn = (d: ToateFoileExport | null): Map<string, number> => new Map((d?.foi ?? []).flatMap((f, k) => f.randuri.map((c) => [c, k] as const)));
  /** Cheile foii active (ale ei și ale pieselor ei comune) ca rândurile ei din „Toate foile” (felia 28.9↑g-5). */
  const laAfisate = (lista: readonly string[], d: ToateFoileExport): string[] => {
    const proprii = new Set(d.foi[d.activa]?.chei ?? []);
    return lista.map((c) => (proprii.has(c) ? c : cheieComuna(c, d.activa)));
  };
  /** Rândurile foii active, cum stau într-o ordine a „Toate foile”, cu cheile operațiilor (felia 28.9↑g-5). */
  const activaDin = (o: readonly string[], d: ToateFoileExport): string[] => (peFoi(o, d.foi.length, foaieDeIn(d))[d.activa] ?? []).map(cheieDeBaza);
  const foaieDe = foaieDeIn(dateToate);
  /**
   * Bifa ordinii riscante (felia 28.9↑g, R2): ține lista riscurilor văzute, cu ordinea lor (cheia lor), ca bifele turației,
   * plăcuțelor și ieșirii: un risc apărut după ea (o latură schimbată) cere iar omul. Se șterge și la orice mutare (ADR 0133).
   */
  const [riscuriVazute, setRiscuriVazute] = useState<string | null>(null);
  // Lista turațiilor mici bifată (felia 28.9↑f): o turație nouă sau alt prag cere o bifă nouă.
  const [turatiiVazute, setTuratiiVazute] = useState<string | null>(null);
  // Rândul tras cu mânerul, cât ține tragerea.
  const [tras, setTras] = useState<string | null>(null);
  const cere = stare && !stare.ok ? stare.cereConfirmare : undefined;
  /**
   * Ieșirea bifată: chiar obiectul primit de la export, nu un „da” general. Orice cerere nouă (alt traseu, alți parametri,
   * sau doar un export repetat) e alt obiect, deci vine nebifată: fiecare program care taie în afara foii are bifa lui.
   */
  const [confirmata, setConfirmata] = useState<IesireFoaie | null>(null);
  /**
   * Atingerile cozii, mandrinei sau motorului (ADR 0392 §3): „Exportă oricum” ține chiar lista primită, doar pe 2D (`confirmabil`);
   * un export nou aduce altă listă, deci nebifată.
   */
  const coliziuni = stare && !stare.ok ? stare.coliziuni : undefined;
  const confirmabile = coliziuni !== undefined && stare !== null && !stare.ok && stare.confirmabil === true;
  const [coliziuniVazute, setColiziuniVazute] = useState<readonly Coliziune[] | null>(null);
  const coliziuniBifate = confirmabile && coliziuniVazute === coliziuni;
  /**
   * „Ocolește (lasă lemn)” (ADR 0395 §4, felia 21.D↑c): lista văzută când omul a cerut ocolirea. Pleacă la workerul CAM cu cererea
   * aceea și, cât fereastra arată atingerile 2D rămase după ea (`ocolita`), și cu „Exportă oricum”: altfel workerul ar judeca
   * programul neocolit, cu altă listă.
   */
  const [ocolireCeruta, setOcolireCeruta] = useState<readonly Coliziune[] | null>(null);
  const ocolita = stare !== null && !stare.ok && stare.ocolita === true;
  const ocolibile = coliziuni !== undefined && !ocolita && coliziuni.some((c) => c.treiD);
  /**
   * În fila care scrie, documentul nu se schimbă sub dialog (aplicația e inertă, scrierile oprite). În cea care citește,
   * o versiune nouă venită de la scriitor (sau preluarea scrierii) aduce `baza` nouă: valorile operațiilor se iau din nou
   * din document, ca dialogul să nu arate una și să exporte alta, iar după preluare să nu scrie înapoi valori vechi peste
   * munca altei file. Câmpurile operațiilor erau oprite (fila citea), deci nu se pierde nimic scris.
   */
  const [bazaVazuta, setBazaVazuta] = useState(baza);
  if (bazaVazuta !== baza) {
    setBazaVazuta(baza);
    setParam(dinDocument(toate && toateFoile ? cuCelelalte(toateFoile().operatii) : operatiiFoaie));
    setParamRelief(dinFinisari(toate && toateFoile ? cuCeleRelief(toateFoile().finisari) : finisariFoaie));
    setConfirmata(null);
    setColiziuniVazute(null);
    setOcolireCeruta(null);
    setOrdineFoaie(dinRanguri());
    setOrdineToate(undefined);
    intrareInToate.current = undefined;
    setRiscuriVazute(null);
  }
  const bifat = cere !== undefined && confirmata === cere;
  /**
   * Ieșirea trimisă la Exportă: cea bifată acum, sau, cât fereastra arată atingerile mandrinei (ADR 0392 §3), cea bifată la
   * exportul dinainte: workerul judecă întâi ieșirea, apoi atingerile, deci după refuzul lor ieșirea confirmată pleacă din nou
   * (altfel cele două refuzuri s-ar alterna). După un export reușit, ieșirea cere iar bifa.
   */
  const iesireTrimisa = bifat ? cere : coliziuni !== undefined ? confirmata : null;
  /** Cererea exportului din ce arată fereastra, plus confirmările date (atingerile, ocolirea). Chemată doar la clic. */
  const cerereFereastra = (extra: Pick<CerereExport, 'confirmareColiziuni' | 'ocolire'>): CerereExport => ({
    origine, z0, post, unitati, valori: valori(), valoriRelief: valoriReliefToate(), ...(scule.size > 1 && strategie ? { strategieScula: strategie } : {}),
    ...(iesireTrimisa ? { confirmareIesire: iesireTrimisa } : {}), ...extra,
    // Cu „Toate foile” și „A mea”, ordinea globală (felia 28.9↑g-5): fiecare foaie se taie în ordinea arătată pe ea, cu piesele comune.
    ordine: toateOrdine ? toateOrdine.ordine : ordineMea, ...(toate ? { toateFoile: true } : {}),
    // Fără supracursă (0), cererea e cea de dinainte (ADR 0176); cu ea, și bifa tăieturilor cât foaia (ADR 0177).
    ...(cuSupracursa && supracursaCitita !== null ? { supracursa: supracursaCitita, ...(prinFoaie ? { prinFoaie: true } : {}) } : {}),
    // Numele ales (ADR 0291 §5) pleacă doar când nu e chiar baza de azi: altfel, cererea de dinainte.
    ...(!numeScurt && numeFisier !== bazaFisier(origine) ? { numeFisier } : {}),
    // Z-ul sigur și parcarea (felia 28.8↑p): doar cele schimbate; cele implicite, cererea de dinainte.
    ...(parametriAer(aer) ?? {}),
    // Drumul cel mai scurt (ADR 0297, S1): doar pornit; oprit, cererea de dinainte.
    ...(drumScurt && postAles?.comentarii !== false ? { drumScurt: true } : {}),
    // Proba în aer (ADR 0297, S3): doar bifată, pe un controler cu comentarii, cu câmpul bun (altfel Exportă e oprit).
    ...(probaCeruta && probaBuna ? { probaAer: citesteNumar(probaMm) ?? PROBA_AER_IMPLICITA } : {}),
  });
  /**
   * Exportă cererea ferestrei și ține minte proba în aer trimisă (ADR 0297, S3): Rezultatul și fișa de lucru o spun. Orice câmp
   * schimbat după clic face vechi rezultatul (`schimbat`), deci rezultatul arătat e mereu al ultimei cereri.
   */
  const exporta = (extra: Pick<CerereExport, 'confirmareColiziuni' | 'ocolire'>): void => {
    const c = cerereFereastra(extra);
    setProbaExportata(c.probaAer ?? null);
    onExporta(c);
  };
  // Plăcuțele cu textul ieșit (răspunsul 5): bifa ține lista văzută; cu confirmarea aleasă, fără ea nu se exportă.
  const pl = toate ? placuteToate : placute;
  /**
   * Alegerea foilor (ADR 0210 §5). Cu „Toate foile” (28.8↑q), rândurile celorlalte foi intră în fereastră, cu valorile din
   * document; cele ale foii active își păstrează ce a scris omul (sunt aceleași operații).
   */
  const alegeToate = (da: boolean): void => {
    if (da === toate) return;
    // Rezultatul de până acum e al celeilalte alegeri.
    schimbat();
    setToate(da);
    if (!da) {
      // Înapoi pe foaia activă (R1): ce s-a schimbat în „Toate foile” pe foaia activă se vede și aici; o mutare pe altă foaie n-o
      // atinge (felia 28.9↑g-5, cu piesele ei comune la locul lor din foaia ei, nu din foaia lor de început).
      const d = toateFoile?.();
      if (d && ordineToate !== undefined) {
        const iesire = (o: readonly string[] | null | undefined): string[] | null => iesireToate(o == null ? null : activaDin(o, d), automataFoii);
        const acum = iesire(ordineToate), intrare = iesire(intrareInToate.current);
        if (acum === null ? intrare !== null : acum.join('\n') !== (intrare ?? automataFoii).join('\n')) setOrdineFoaie(acum);
      }
      return;
    }
    if (!toateFoile) return;
    const date = toateFoile(), alte = date.operatii;
    setParam((v) => ({ ...dinDocument(alte.filter((o) => !(o.cheie in v))), ...v }));
    setParamRelief((v) => ({ ...dinFinisari(date.finisari.filter((f) => !(f.cheie in v))), ...v }));
    // Ordinea „Toate foile” (R1): cea arătată ultima oară acolo (altfel din ranguri), cu foaia activă în ordinea ei de acum. O ordine
    // a foii active pe care omul n-a schimbat-o de la deschidere (cea automată sau cea din ranguri) nu e a lui (felia 28.9↑g-6): ordinea
    // „Toate foile” rămâne cum e (fără nicio pornire, cea globală, `pornireToate`), deci fără conflict adus de ea.
    const baza = ordineToate !== undefined ? ordineToate : dinRanguriToate(date);
    const proprie = ordineFoaie !== null && ordineFoaie.join('\n') !== (dinRanguri() ?? automataFoii).join('\n');
    // Foaia activă pe „Automată” (felia 28.9↑g-7): în „Toate foile”, ordinea ei automată e cea aliniată pe ordinea globală, ca la
    // „A mea” nemutată, nu cea a foii singure: altfel piesele ei comune ar intra cu un conflict pe care omul nu l-a făcut.
    const pornire = pornireToate(date);
    const intrare = ordineFoaie !== null && !proprie ? baza ?? pornire
      : intrareToate(baza, pornire, ordineFoaie === null ? null : laAfisate(ordineFoaie, date), laAfisate(activaDin(pornire, date), date), foaieDeIn(date));
    intrareInToate.current = intrare;
    setOrdineToate(intrare);
  };
  const [placuteVazute, setPlacuteVazute] = useState<object | null>(null);
  const placuteOprite = pl?.confirmare === true && placuteVazute !== pl;
  const textPlacute = pl ? t('export.placute.iese', {
    n: pl.nume.length, nume: [...pl.nume.slice(0, PLACUTE_NUMITE), ...(pl.nume.length > PLACUTE_NUMITE ? ['…'] : [])].join('; '),
  }) : null;
  const cutie = useRef<HTMLDivElement>(null);
  // Fereastra pe listă și fișă (ADR 0290): panoul fișelor, fișa marcată în listă și explicația câmpului activ.
  const panou = useRef<HTMLDivElement>(null);
  const [curent, setCurent] = useState('foaia');
  const [activ, setActiv] = useState<{ readonly loc: string; readonly text: string; readonly camp: string } | null>(null);
  // Grupurile cu explicațiile desfăcute („Mai mult”, 28.8↑k): ale grupului, nu ale unui text, deci rămân întregi și după ce mausul
  // trece pe alt câmp (drumul spre buton trece de obicei peste alte câmpuri ale grupului).
  const [deschise, setDeschise] = useState<ReadonlySet<string>>(() => new Set());
  const comutaExplicatia = (loc: string): void => {
    setDeschise((d) => { const n = new Set(d); if (!n.delete(loc)) n.add(loc); return n; });
  };
  // Acțiunile rândurilor listei, printr-un obiect stabil (28.8↑i): funcțiile de acum stau în `actiuniAcum`, puse după fiecare randare.
  const actiuniAcum = useRef<ActiuniLista | null>(null);
  const [actiuniLista] = useState<ActiuniLista>(() => ({
    du: (c) => { actiuniAcum.current?.du(c); },
    muta: (de, la) => { actiuniAcum.current?.muta(de, la); },
    trage: (c) => { actiuniAcum.current?.trage(c); },
    lasa: (loc) => { actiuniAcum.current?.lasa(loc); },
  }));
  // Pe un proiect mare (28.8↑i): fișele din jurul panoului, cea cu focusul și înălțimea fiecărei fișe randate o dată.
  const [vazute, setVazute] = useState<ReadonlySet<string>>(() => new Set());
  const [cuFocus, setCuFocus] = useState<string | null>(null);
  const inaltimi = useRef(new Map<string, number>());
  const cerereVizibila = useRef<HTMLDivElement>(null);
  // La deschidere, focusul intră în dialog (butonul care l-a deschis rămâne sub el, inert).
  useEffect(() => { cutie.current?.focus(); }, []);
  // Esc închide fereastra (ADR 0290, felia 28.8↑g), ca Închide, oriunde ar fi focusul (și când a căzut pe pagină). Nu și cât
  // stă ascunsă (urechile alese pe desen: Esc e al modului, care îl oprește) sau când Esc și l-a luat altcineva
  // (`defaultPrevented`), nici în mijlocul unei compuneri (IME). Raportul foilor nu stă peste ea: o înlocuiește.
  const radacina = useRef<HTMLDivElement>(null);
  /** Fișa de lucru de tipărit (ADR 0293), cu foaia ei (sau fără), cât ține tipărirea; null altfel. */
  const [tipar, setTipar] = useState<readonly PaginaTipar[] | null>(null);
  const inchide = useRef(onInchide);
  inchide.current = onInchide;
  useEffect(() => {
    const tasta = (e: KeyboardEvent): void => {
      if (e.key !== 'Escape' || e.defaultPrevented || e.isComposing) return;
      const r = radacina.current;
      if (!r || !r.checkVisibility()) return;
      e.preventDefault();
      inchide.current();
    };
    document.addEventListener('keydown', tasta);
    return () => { document.removeEventListener('keydown', tasta); };
  }, []);
  // Un clic în afara ferestrei o închide, doar dacă și apăsarea, și ridicarea au fost afară: o tragere începută în ea (o
  // selecție de text dusă prea departe) și lăsată afară nu o închide, nici una începută afară și lăsată în ea (clicul cade
  // atunci pe fundal, strămoșul lor comun).
  const apasatAfara = useRef(false);
  const ridicatAfara = useRef(false);
  // Când apare cererea, focusul trece pe textul ei, nu pe bifă: butonul Exportă devine inactiv și focusul ar cădea pe
  // pagină, iar pe bifă un al doilea Space ar bifa-o fără ca omul s-o fi citit. Bifa e la un Tab distanță.
  useEffect(() => { if (cere) cerereVizibila.current?.focus(); }, [cere]);
  // Câmpurile urechilor se judecă doar cu bifa pusă: oprite, nu intră în document.
  // Pasul lateral al unui buzunar: cel mult raza frezei rândului (ADR 0069 §3); fără o freză bună, nu se judecă.
  const randBun = (p: Rand | undefined): BunRand => ({
    // Incrustația (ADR 0170 §1): jocul și fierăstrăul în (0, 1 000], marginea în [0, 10 000]; restul (jocul față de adâncime,
    // conul) îl judecă lucrarea, cu motiv.
    incrustatie: p !== undefined && (p.tip !== 'vcarve' || !p.incrustatie || (inMargini(p.jocInc, MARGINI_OPERATIE.adancime)
      && (p.acelasiSpatiu || inMargini(p.fierastrauInc, MARGINI_OPERATIE.adancime))
      && margineBuna(p.margineInc))),
    // Pereții drepți (ADR 0171): jocul lateral în (0, 1 000], spațiul folosit (g pe față, H pe fund și la decupat) la fel,
    // marginea în [0, 10 000]; jocul față de adâncime și de freză îl judecă lucrarea, cu motiv.
    // Treapta (ADR 0175): adâncimea umărului în (0, 1 000], lățimea în (0, 10 000]; față de adâncime și de joc, lucrarea.
    dreapta: p !== undefined && (p.tip !== 'buzunar' || !p.incrustatieDreapta || (inMargini(p.lateralInc, MARGINI_OPERATIE.adancime)
      && (!jocFolosit(p) || inMargini(p.jocInc, MARGINI_OPERATIE.adancime)) && (!spatiuFolosit(p) || inMargini(p.fierastrauInc, MARGINI_OPERATIE.adancime))
      && (p.treaptaInc === 'fara' || (inMargini(p.adancimeTreapta, MARGINI_OPERATIE.adancime) && inMargini(p.latimeTreapta, MARGINI_OPERATIE.latimeUmar)))
      && margineBuna(p.margineInc))),
    // Frezele dopului (răspunsul 4): doar cu bifa; prima ca freza fundului plat, cele de rest tot mai mici.
    frezaDop: p !== undefined && (p.tip !== 'buzunar' || !p.incrustatieDreapta || !p.frezaDop || (intregInMargini(p.numarSculaDop, MARGINI_OPERATIE.numarScula)
      && inMargini(p.diametruSculaDop, MARGINI_OPERATIE.diametru) && ((d) => d !== null && inMargini(p.pasLateralDop, d / 2))(citesteNumar(p.diametruSculaDop))
      && restBun(p.restDop, p.diametruSculaDop).every(Boolean))),
    // Punțile dopului drept (ADR 0174): doar pe dopul decupat, ca urechile.
    puntiDop: p !== undefined && (p.tip !== 'buzunar' || !p.incrustatieDreapta || p.dopInc !== 'decupat' || puntiBune(p)),
    // Banda dopului în V (ADR 0172): doar pe o incrustație în V cu banda (`bandaBuna`).
    banda: p !== undefined && (p.tip !== 'vcarve' || !p.incrustatie || p.jurDop !== 'banda' || Object.values(bandaBuna(p)).every(Boolean)),
    // Strategia paralelă (ADR 0094): unghiul liniilor în [0, 180).
    strategie: p !== undefined && (p.tip !== 'buzunar' || p.strategie === 'inele' || ((u) => u !== null && u >= 0 && u < 180)(citesteNumar(p.unghiParalel))),
    // Frezele de rest (ADR 0093): ale buzunarului; ale fundului plat, doar cu bifa pusă.
    rest: p !== undefined && (p.tip !== 'buzunar' || restBun(p.rest, p.diametruScula).every(Boolean))
      && (p.tip !== 'vcarve' || !p.fundPlat || restBun(p.restFund, p.diametruSculaFund).every(Boolean)),
    scula: p !== undefined && intregInMargini(p.numarScula, MARGINI_OPERATIE.numarScula) && inMargini(p.diametruScula, MARGINI_OPERATIE.diametru)
      && (p.formaScula !== 'v' || inMargini(p.unghiV, MARGINI_OPERATIE.unghiV, MARGINI_OPERATIE.unghiVMinim))
      // Raza colțului toroidalei (ADR 0303 §1, felia 16.A↑e-4): în (0, Ø / 2).
      && !campuriSculaGresite(p).includes('raza')
      // Turația, avansul și plonjarea scrise de mână (felia 28.8↑p): doar fără origine din bibliotecă.
      && (p.origineScula !== null || campuriRegimGresite(p.regimMana).length === 0),
    // V-carve-ul (ADR 0090) cere freza în V.
    vcarve: p !== undefined && (p.tip !== 'vcarve' || p.formaScula === 'v'),
    // Vârful plat (ADR 0092): de la 0 (ascuțit) până sub diametru.
    varf: p !== undefined && (p.formaScula !== 'v' || ((v, d) => v !== null && d !== null && v >= 0 && v < d)(citesteNumar(p.varfV), citesteNumar(p.diametruScula))),
    // Freza în V (ADR 0092 §3) taie pe linie, într-un V-carve sau la teșire; pe o parte sau într-un buzunar, nu. La găurire, doar
    // ca burghiu, cu vârful de cel puțin `UNGHI_BURGHIU_RAND` (ADR 0309 §1).
    vPeLinie: p !== undefined && (p.formaScula !== 'v' || p.tip === 'vcarve' || p.tip === 'tesire' || p.tip === 'textura'
      || (p.tip === 'profil' && p.latura === 'pe-linie')
      || (p.tip === 'gaurire' && (citesteNumar(p.unghiV) ?? 0) >= UNGHI_BURGHIU_RAND)),
    // Bila și toroidala (ADR 0303): pe linie (canelura, 16.A↑e-4), în buzunar, fără freze de rest și fără incrustație cu
    // pereți drepți (16.A↑e-5), și pe o parte, cu adâncimea cel puțin raza colțului (16.A↑e-6).
    // Profilul desenat (ADR 0304, felia 16.A↑f-3): deocamdată doar pe linie; aceeași verificare a formei, cu motivul lui.
    rotunda: p !== undefined && rotundaPermisa(p) && profilPermis(p),
    // Decalarea marginii profilate (ADR 0306 §5, felia 16.B↑a): în marginile siluetei, ca lucrarea.
    decalare: p !== undefined && motivDecalareRand(p) === null,
    // Capetele canelurii (ADR 0306 §1, felia 16.B↑b): ca lucrarea, pe cea mai scurtă cale a rândului.
    canelura: p !== undefined && motivCaneluraRand(p) === null,
    // Încrucișările împletite (ADR 0306 §2, felia 16.B↑c): jocul și rampa în margini, fără rampa intrării și fără despărțire.
    incrucisari: p !== undefined && motivIncrucisariRand(p) === null,
    // Peretele teșirii (felia 16.B↑d-4): câmpurile felului ales, citite; pasul lateral în (0, R] al frezei teșirii.
    perete: p !== undefined && (p.tip !== 'tesire' || (campuriPereteGresite(p).length === 0
      && ((d) => d !== null && inMargini(p.pasLateral, d / 2))(citesteNumar(p.diametruScula)))),
    // Perna (felia 16.B↑e-6): marginea pernei ridicate, citită și cel puțin diametrul frezei (lucrarea, la fel).
    perna: p !== undefined && (p.tip !== 'tesire' || campuriPernaGresite(p).length === 0),
    // Textura (felia 17.A↑d): câmpurile ei citite, în marginile ușii, și distanța dintre rânduri peste 0 (cât de dese, a lucrării).
    textura: p !== undefined && (p.tip !== 'textura' || (campuriTexturaGresite(p).length === 0
      && pasLateralTexturaBun(p.pasLateral))),
    // Fundul plat (ADR 0091; la teșire, felia 16.B↑d-4): doar cu bifa pusă; pasul lateral cel mult raza frezei drepte.
    fund: p !== undefined && ((p.tip !== 'vcarve' && p.tip !== 'tesire') || !p.fundPlat || (intregInMargini(p.numarSculaFund, MARGINI_OPERATIE.numarScula)
      && inMargini(p.diametruSculaFund, MARGINI_OPERATIE.diametru) && ((d) => d !== null && inMargini(p.pasLateralFund, d / 2))(citesteNumar(p.diametruSculaFund)))),
    adancime: p !== undefined && inMargini(p.adancime, MARGINI_OPERATIE.adancime),
    pas: p !== undefined && inMargini(p.pas, MARGINI_OPERATIE.adancime),
    // Pe un buzunar și pe o găurire, urechile și rampa nu se aplică (ADR 0069 §1, ADR 0087 §1): bifele sunt oprite, deci nu
    // se judecă.
    // La locuri alese (ADR 0211), numărul e câte ai pus: câmpul e oprit și nu se judecă.
    numar: p !== undefined && (p.tip !== 'profil' || !p.urechi || faraNumar(p.modUrechi) || intregInMargini(p.numarUrechi, MARGINI_OPERATIE.urechi)),
    latime: p !== undefined && (p.tip !== 'profil' || !p.urechi || inMargini(p.latimeUreche, MARGINI_OPERATIE.latimeUreche)),
    grosime: p !== undefined && (p.tip !== 'profil' || !p.urechi || inMargini(p.grosimeUreche, MARGINI_OPERATIE.grosimeUreche)),
    rampa: p !== undefined && (p.tip !== 'profil' || !p.rampa || inMargini(p.lungimeRampa, MARGINI_OPERATIE.lungimeRampa, MARGINI_OPERATIE.lungimeRampaMinima)),
    // Pe linie, intrările nu se cer (bifa e oprită), deci nici nu se judecă. Cu rampă, raza are pragul ei (ADR 0031 §2).
    intrari: p !== undefined && (p.tip !== 'profil' || !p.intrari || p.latura === 'pe-linie' || inMargini(p.razaIntrare, MARGINI_OPERATIE.razaIntrare,
      p.rampa ? MARGINI_OPERATIE.razaIntrareMinimaRampa : MARGINI_OPERATIE.razaIntrareMinima)),
    pasLateral: p !== undefined && (p.tip !== 'buzunar' || ((d) => d !== null && inMargini(p.pasLateral, d / 2))(citesteNumar(p.diametruScula))),
    // Coborârea (ADR 0076): doar pe un buzunar și doar câmpurile felului ales.
    coborare: p !== undefined && (p.tip !== 'buzunar' || p.strategie === 'paralel' || p.coborare === 'plonjare' || (
      inMargini(p.unghiCoborare, MARGINI_OPERATIE.unghiCoborare, MARGINI_OPERATIE.unghiCoborareMinim)
      && (p.coborare !== 'zigzag' || inMargini(p.lungimeZigzag, MARGINI_OPERATIE.lungimeZigzag, MARGINI_OPERATIE.lungimeZigzagMinima))
      && (p.coborare !== 'elice' || inMargini(p.razaElice, MARGINI_OPERATIE.razaElice, MARGINI_OPERATIE.razaEliceMinima)))),
    // Găurirea (ADR 0087): ieșirea la un număr întreg de pași, 1–100.
    retragere: p !== undefined && (p.tip !== 'gaurire' || intregInMargini(p.retragereCompleta, MARGINI_OPERATIE.retragereCompleta)),
  });
  const randuri = operatii.map((o) => randBun(param[o.cheie]));
  const sculeBune = randuri.every((b) => b.scula);
  const fmtFreza = new Intl.NumberFormat(limba === 'ro' ? 'ro-RO' : 'en-GB', { maximumFractionDigits: 3, useGrouping: false });
  /** Motivul decalării pe un rând (ADR 0306 §5, felia 16.B↑a): cu marginile ei, din silueta frezei. */
  const mesajDecalare = (p: Rand): string => {
    const m = motivDecalareRand(p);
    if (m === 'piesa') return t('motiv.decalare-piesa', { r0: fmtFreza.format(fundProfilRand(p.profil ?? [])) });
    if (m === 'deseu') return t('motiv.decalare-deseu', { max: fmtFreza.format(limitaDeseuRand(p)) });
    return t('motiv.decalare-numar');
  };
  /** Motivele peretelui teșirii pe un rând (felia 16.B↑d-4): unghiul sau raza, cu marginile lor, și pasul lateral. */
  const mesajePerete = (p: Rand): string[] => [
    ...campuriPereteGresite(p).map((c) => (c === 'unghi-perete' ? t('motiv.camp.unghi-perete')
      : t('motiv.camp.raza-perete', { max: fmtFreza.format(MARGINI_OPERATIE.adancime) }))),
    ...(((d) => d !== null && inMargini(p.pasLateral, d / 2))(citesteNumar(p.diametruScula)) ? []
      : [t('motiv.pas-lateral-invalid', { max: ((d) => (d !== null ? fmtFreza.format(d / 2) : '–'))(citesteNumar(p.diametruScula)) })]),
  ];
  /** Motivele texturii pe un rând (felia 17.A↑d): fiecare câmp greșit, cu marginile lui, și distanța dintre rânduri. */
  const mesajeTextura = (p: Rand): string[] => [
    ...campuriTexturaGresite(p).map((c) => t(`motiv.camp.${c}`, {
      max: fmtMargine.format(c === 'unghi-textura' ? MARGINI_OPERATIE.unghiTextura : c === 'adancime-min-textura' ? MARGINI_OPERATIE.adancimeMinTextura
        : MARGINI_OPERATIE.lungimeTextura),
    })),
    ...(pasLateralTexturaBun(p.pasLateral) ? [] : [t('motiv.camp.pas-lateral-textura', { max: fmtMargine.format(MARGINI_OPERATIE.pasLateral) })]),
  ];
  /** Motivul capetelor canelurii pe un rând (felia 16.B↑b): lungimea rampei, despărțirea foii, rampele față de cale. */
  const mesajCanelura = (p: Rand): string => {
    const m = motivCaneluraRand(p);
    if (m === 'despartire') return t('motiv.canelura-despartire');
    if (m === 'cale') {
      return t(p.capete === 'amandoua' ? 'motiv.canelura-cale-doua' : 'motiv.canelura-cale', {
        lungime: fmtFreza.format(citesteNumar(p.lungimeCanelura ?? '') ?? 0), cale: fmtFreza.format(p.lungimeCale ?? 0),
      });
    }
    return t('motiv.canelura-lungime', { max: fmtMargine.format(MARGINI_OPERATIE.lungimeRampa) });
  };
  /** Motivul încrucișărilor împletite pe un rând (felia 16.B↑c): jocul, lungimea rampei, rampa intrării, despărțirea foii, urechile. */
  const mesajIncrucisari = (p: Rand): string => {
    const m = motivIncrucisariRand(p);
    if (m === 'joc') return t('motiv.incrucisari-joc', { max: fmtMargine.format(MARGINI_OPERATIE.jocIncrucisari) });
    if (m === 'rampa') return t('motiv.incrucisari-rampa');
    if (m === 'despartire') return t('motiv.incrucisari-despartire');
    if (m === 'urechi') return t('motiv.incrucisari-urechi');
    return t('motiv.incrucisari-lungime', { max: fmtMargine.format(MARGINI_OPERATIE.lungimeRampa) });
  };
  /** Motivul profilului desenat pe un rând (ADR 0304, feliile 16.A↑f-2…f-4): unde merge, fundul plat, adâncimea, opțiunile. */
  const mesajProfil = (p: Rand): string => {
    const m = motivProfilRand(p);
    if (m === 'fund') return t('motiv.profil-fund');
    if (m === 'adancime') return t('motiv.profil-adancime', { inaltime: fmtFreza.format(inaltimeProfilRand(p.profil ?? [])) });
    if (m === 'optiuni') return t('motiv.profil-optiuni');
    return t('motiv.profil');
  };
  // Marginile din greșelile pe câmp (felia 28.8↑j), fără gruparea miilor: „1.000 mm” s-ar citi un milimetru.
  const fmtMargine = new Intl.NumberFormat(limba === 'ro' ? 'ro-RO' : 'en-GB', { maximumFractionDigits: 3, useGrouping: false });
  // Cât scoate o trecere, rotunjit la sutime (ca într-o fișă de atelier); lucrarea folosește valoarea exactă.
  const fmtTrecere = new Intl.NumberFormat(limba === 'ro' ? 'ro-RO' : 'en-GB', { maximumFractionDigits: 2, useGrouping: false });
  // Frezele rândurilor (ADR 0084): același număr cu două diametre (sau două forme, ADR 0090) ar fi două freze sub același T.
  // Freza se compară după valorile exacte; în motiv apare scrisă după limbă.
  // Și turația (recenzia lui 16.A↑g-4): același T cu două turații e refuzat de lucrare, deci tot două freze (`cheieFrezaT`).
  const sculeBrut = new Map<number, Map<string, { readonly eticheta: string; readonly turatie: number | undefined }>>();
  // Fiecare freză, cu locul ei pe rând (fără loc, a unei finisări): „Dă-i T{n}” caută numărul nou printre ele (28.8↑j).
  const frezeT: FrezaT[] = [];
  const adaugaFreza = (
    n: number, d: number, u: number | null, v: number | null = null, bila = false, loc?: LocFreza, razaColt: number | null = null,
    profil: readonly (readonly [number, number])[] | null = null, turatie?: number,
  ): void => {
    const m = sculeBrut.get(n) ?? new Map<string, { readonly eticheta: string; readonly turatie: number | undefined }>();
    // Bila (ADR 0312) și toroidala (ADR 0303, cu raza colțului): același diametru cu altă formă e altă freză. ADR 0092: același
    // unghi cu alt vârf e altă freză. Profilul desenat (ADR 0304): altă siluetă e altă freză; aceeași siluetă e cea ținută la
    // 0,0001 mm (`siluetaTinuta`, felia 16.A↑f-6), ca în lucrare.
    const rotunda = bila || razaColt !== null || profil !== null;
    const cheie = cheieFrezaT(profil !== null ? `${cheieFreza(d, null, null)} profil ${(siluetaTinuta(profil) ?? profil).map(([x, y]) => `${x} ${y}`).join(';')}`
      : cheieFreza(d, rotunda ? null : u, rotunda ? null : v, bila, bila ? null : razaColt), turatie);
    const varf = u !== null && v !== null && v > 0 ? v : null;
    m.set(cheie, { turatie, eticheta: profil !== null ? `Ø${fmtFreza.format(d)} mm ${t('export.raport.profilata')}` : bila ? `Ø${fmtFreza.format(d)} mm ${t('export.finisare.forma.bila')}`
      : razaColt !== null ? `Ø${fmtFreza.format(d)} mm ${t('export.raport.toroidala', { raza: fmtFreza.format(razaColt) })}` : u !== null
      ? `Ø${fmtFreza.format(d)} mm V${fmtFreza.format(u)}°${varf !== null ? ` ${t('export.freza.varf-scurt', { mm: fmtFreza.format(varf) })}` : ''}`
      : `Ø${fmtFreza.format(d)} mm` });
    sculeBrut.set(n, m);
    frezeT.push({ numar: n, cheie, ...(loc ? { loc } : {}) });
  };
  for (const o of operatii) {
    const p = param[o.cheie];
    const n = p ? citesteNumar(p.numarScula) : null, d = p ? citesteNumar(p.diametruScula) : null;
    const u = p && p.formaScula === 'v' ? citesteNumar(p.unghiV) : null;
    const loc = (unde: UndeFreza): LocFreza => ({ cheie: o.cheie, unde });
    // Bila și toroidala (felia 16.A↑e-4): forma face parte din freză, ca la V.
    const fr = p ? formaDinRand(p) : null;
    if (n !== null && d !== null) {
      // Turația: a originii din bibliotecă, altfel cea scrisă de mână (ca `frezeRanduri`, felia 28.8↑p).
      const turatie = p?.origineScula ? p.origineScula.regim?.turatie : (p ? regimDinRand(p.regimMana)?.turatie : undefined);
      adaugaFreza(n, d, u, p ? citesteNumar(p.varfV) : null, fr?.tip === 'bila', loc('scula'), fr?.tip === 'toroidala' ? fr.raza : null,
        fr?.tip === 'profil' ? fr.puncte : null, turatie);
    }
    // Și freza dreaptă a fundului plat (ADR 0091), cu bifa pusă.
    const nf = (p?.tip === 'vcarve' || p?.tip === 'tesire') && p.fundPlat ? citesteNumar(p.numarSculaFund) : null, df = p ? citesteNumar(p.diametruSculaFund) : null;
    if (nf !== null && df !== null) adaugaFreza(nf, df, null, null, false, loc('fund'), null, null, p?.origineFund?.regim?.turatie);
    // Și freza dopului cu pereți drepți (ADR 0171, răspunsul 4), cu bifa pusă: același T e aceeași freză și în fișierul dopului.
    const dopPropriu = p?.tip === 'buzunar' && p.incrustatieDreapta && p.frezaDop;
    const nd = dopPropriu ? citesteNumar(p.numarSculaDop) : null, dd = p ? citesteNumar(p.diametruSculaDop) : null;
    if (nd !== null && dd !== null) adaugaFreza(nd, dd, null, null, false, loc('dop'), null, null, p?.origineDop?.regim?.turatie);
    // Și freza decupării dopului cu bandă (ADR 0172), cu bifa ei și cu decuparea: același T e aceeași freză și în fișierul dopului.
    const bandaProprie = p?.tip === 'vcarve' && p.incrustatie && p.jurDop === 'banda' && p.decupareBanda && p.frezaBanda;
    const nb = bandaProprie ? citesteNumar(p.numarSculaBanda) : null, db = p ? citesteNumar(p.diametruSculaBanda) : null;
    if (nb !== null && db !== null) adaugaFreza(nb, db, null, null, false, loc('banda'), null, null, p?.origineBanda?.regim?.turatie);
    // Și frezele de rest (ADR 0093): ale buzunarului și, cu bifa pusă, ale fundului plat și ale dopului.
    const resturi: ReadonlyArray<readonly ['buzunar' | 'fund' | 'dop', readonly RandRest[]]> = [
      ['buzunar', p?.tip === 'buzunar' ? p.rest : []], ['fund', p?.tip === 'vcarve' && p.fundPlat ? p.restFund : []], ['dop', dopPropriu ? p.restDop : []],
    ];
    for (const [rest, lista] of resturi) {
      lista.forEach((r, k) => {
        const nr = citesteNumar(r.numar), dr = citesteNumar(r.diametru);
        if (nr !== null && dr !== null) adaugaFreza(nr, dr, null, null, false, loc({ rest, k }), null, null, r.origine?.regim?.turatie);
      });
    }
  }
  // Și freza fiecărei operații a reliefului (ADR 0312 §7), cum e scrisă pe rândul ei (felia 18.1↑d-4): același T e aceeași
  // freză în tot programul.
  for (const f of finisari) {
    const r = paramRelief[f.cheie];
    const n = r ? citesteNumar(r.numarScula) : null, d = r ? citesteNumar(r.diametruScula) : null;
    if (!r || n === null || d === null) continue;
    const v = r.fel === 'finisare' && r.formaScula === 'v';
    // Cu locul ei (felia 18.1↑d-7): „Dă-i T{n}” îi caută numărul nou ca la celelalte freze.
    // Toroidala (felia 18.1↑e): raza colțului face parte din freză, ca la celelalte rânduri.
    const tor = r.fel === 'finisare' && r.formaScula === 'toroidala' ? citesteNumar(r.razaColt) : null;
    adaugaFreza(n, d, v ? citesteNumar(r.unghiV) : null, v ? citesteNumar(r.varfV) : null, r.fel === 'finisare' && r.formaScula === 'bila',
      { cheie: f.cheie, unde: 'scula' }, tor, null, r.origineScula?.regim?.turatie);
  }
  // Eticheta din motiv: cu turația doar unde două freze ale aceluiași T se scriu la fel (aceeași freză, alte turații).
  const scule = new Map<number, Map<string, string>>([...sculeBrut].map(([n, m]) => {
    const etichete = [...m.values()].map((x) => x.eticheta);
    return [n, new Map([...m].map(([k, x]) => [k, etichete.filter((e) => e === x.eticheta).length > 1
      ? `${x.eticheta} ${t('export.freza.turatie-scurt', { n: fmtMargine.format(x.turatie ?? TURATIE_IMPLICITA) })}` : x.eticheta]))] as const;
  }));
  const conflict = [...scule].find(([, ds]) => ds.size > 1);
  /**
   * Turația mică (felia 28.9↑f): frezele cu turația știută sub o zecime din `$30` (din `$$`-ul lipit), altfel sub 1000 rot/min.
   * Nu e un refuz (pe `$30=1000`, S e o scară, iar S500 e bun), ci o bifă înainte de Exportă, ținută pe lista văzută.
   */
  const turatieMaxima = turatieMaximaDin(setariMasina);
  const pragTuratie = pragTuratieMica(turatieMaxima);
  const turatiiMici = turatiiSubPrag(sculeBrut, pragTuratie);
  const cheieTuratii = turatiiMici.length > 0 ? JSON.stringify([pragTuratie, turatiiMici]) : null;
  const turatieOprita = cheieTuratii !== null && turatiiVazute !== cheieTuratii;
  /** O freză pe numărul ciocnit (felia 28.8↑j): doar câmpurile ei se înroșesc. */
  const ciocnitT = (x: string): boolean => conflict !== undefined && citesteNumar(x) === conflict[0];
  /** Grupul fișei în care stă freza unui loc (cel în care se spune conflictul ei). */
  const grupLoc = (u: UndeFreza): GrupExport => (u === 'scula' ? 'freza' : typeof u === 'string' ? u : u.rest === 'buzunar' ? 'rest' : u.rest);
  /**
   * „Dă-i T{n}” (ADR 0291 §2a, felia 28.8↑j): pe fiecare grup al rândului cu o freză pe numărul ciocnit, prima ei și numărul ei
   * nou, după regula rolurilor (`numarDupaConflict`). După un clic, conflictul se socotește din nou.
   */
  const reparatiiT = (cheie: string): ReadonlyMap<GrupExport, { readonly unde: UndeFreza; readonly numar: number }> => {
    const m = new Map<GrupExport, { readonly unde: UndeFreza; readonly numar: number }>();
    if (!conflict) return m;
    for (const f of frezeT) {
      if (f.loc?.cheie !== cheie || f.numar !== conflict[0] || m.has(grupLoc(f.loc.unde))) continue;
      const n = numarDupaConflict(frezeT.filter((x) => x !== f), f);
      if (n !== null) m.set(grupLoc(f.loc.unde), { unde: f.loc.unde, numar: n });
    }
    return m;
  };
  const operatiiBune = sculeBune && !conflict && randuri.every((b) => b.adancime && b.pas);
  const urechiBune = randuri.every((b) => b.numar && b.latime && b.grosime);
  const rampeBune = randuri.every((b) => b.rampa);
  const intrariBune = randuri.every((b) => b.intrari);
  const pasiBuni = randuri.every((b) => b.pasLateral);
  const coborariBune = randuri.every((b) => b.coborare);
  const retrageriBune = randuri.every((b) => b.retragere);
  const vcarveBune = randuri.every((b) => b.vcarve);
  const funduriBune = randuri.every((b) => b.fund);
  const varfuriBune = randuri.every((b) => b.varf);
  const vPeLinie = randuri.every((b) => b.vPeLinie);
  const rotundeBune = randuri.every((b) => b.rotunda);
  const resturiBune = randuri.every((b) => b.rest);
  const strategiiBune = randuri.every((b) => b.strategie);
  const incrustatiiBune = randuri.every((b) => b.incrustatie);
  const drepteBune = randuri.every((b) => b.dreapta);
  const frezeDopBune = randuri.every((b) => b.frezaDop);
  const benziBune = randuri.every((b) => b.banda);
  const puntiDopBune = randuri.every((b) => b.puntiDop);
  const decalariBune = randuri.every((b) => b.decalare);
  const canelurileBune = randuri.every((b) => b.canelura);
  const incrucisarileBune = randuri.every((b) => b.incrucisari);
  // Peretele teșirii (felia 16.B↑d-4): câmpurile felului ales și pasul lateral.
  const peretiiBuni = randuri.every((b) => b.perete);
  // Perna teșirii (felia 16.B↑e-6): marginea pernei ridicate.
  const perneleBune = randuri.every((b) => b.perna);
  const texturileBune = randuri.every((b) => b.textura);
  // Supracursa (ADR 0176): un număr între 0 și maxima lucrării; 0 e voie (fără supracursă).
  const supracursaCitita = citesteNumar(supracursa);
  const supracursaBuna = supracursaCitita !== null && Number.isFinite(supracursaCitita) && supracursaCitita >= 0 && supracursaCitita <= SUPRACURSA_MAXIMA;
  // Bifa tăieturilor cât foaia (ADR 0177) are ce schimba doar cu o supracursă bună, peste 0.
  const cuSupracursa = supracursaBuna && supracursaCitita !== null && supracursaCitita > 0;
  /**
   * Câte găuri merg la bancă și în câte coborâri (ADR 0309 §3, felia 17.C↑e-2): rândurile de găurire citite (unul cu o valoare
   * de necitit oprește oricum Exportă), cu supracursa și bifa ca la Exportă; refăcut doar când ele se schimbă.
   */
  const randuriBanca: RandBanca[] = planBanca ? operatii.flatMap((o) => {
    const p = param[o.cheie];
    if (!p || p.tip !== 'gaurire') return [];
    const d = citesteNumar(p.diametruScula), a = citesteNumar(p.adancime), pas = citesteNumar(p.pas), r = citesteNumar(p.retragereCompleta);
    if (d === null || !(d > 0) || a === null || !(a > 0) || pas === null || !(pas > 0) || r === null || !Number.isInteger(r) || r < 1) return [];
    return [{ cheie: o.cheie, diametruScula: d, burghiu: formaDinRand(p)?.tip === 'v', adancime: a, pas, retragere: r }];
  }) : [];
  const supracursaBanca = cuSupracursa && supracursaCitita !== null ? supracursaCitita : 0, prinFoaieBanca = cuSupracursa && prinFoaie;
  const cheieBanca = JSON.stringify([randuriBanca, toate, supracursaBanca, prinFoaieBanca]);
  // Dependențele: funcția și `cheieBanca`, care le cuprinde pe toate celelalte.
  const planB = useMemo(() => planBanca?.({ randuri: randuriBanca, toateFoile: toate, supracursa: supracursaBanca, prinFoaie: prinFoaieBanca }), [planBanca, cheieBanca]);
  // O incrustație cu pereți drepți și gaură prin foaie (ADR 0175): singura care trece mereu prin foaie, deci are golul ei în desenul Z0.
  // Rândurile văzute (cu foaia activă, fără cele ale altor foi aduse de „Toate foile”): „Pe toate (N)” le numără doar pe ele.
  const paramVazut: Readonly<Record<string, Rand>> = Object.keys(param).length === operatii.length ? param
    : Object.fromEntries(operatii.flatMap((o) => ((p) => (p ? [[o.cheie, p] as const] : []))(param[o.cheie])));
  // Și rândurile reliefului văzute (felia 18.1↑d-5): ale foii, sau ale tuturor foilor cu „Toate foile”.
  const cheiReliefVazute = new Set(finisari.map((f) => f.cheie));
  const reliefVazut: Readonly<Record<string, RandRelief>> = Object.fromEntries(finisari.flatMap((f) => ((r) => (r ? [[f.cheie, r] as const] : []))(paramRelief[f.cheie])));
  // Materialul foii fiecărui rând văzut (felia 16.A↑g-4): biblioteca fiecărui rând e cea pe materialul foii lui.
  const materialRand = new Map<string, string | null>([...operatii.map((o) => [o.cheie, o.material ?? null] as const), ...finisari.map((f) => [f.cheie, f.material ?? null] as const)]);
  const bibliotecaRand: BibliotecaRand = (k) => (bibliotecaToata ? bibliotecaToata(materialRand.get(k) ?? null) : null);
  /** „Pe toate (N)” (felia 16.A↑b-4): frezele ferestrei din freza `id` a bibliotecii, diferite de ea, cu cele ale reliefului. */
  const peToateLa = (id: string): number => cuAceeasiFreza(paramVazut, bibliotecaRand, id) + reliefCuAceeasiFreza(reliefVazut, bibliotecaRand, id);
  const gauraIncrustatie = operatii.some((o) => ((p) => p?.tip === 'buzunar' && p.incrustatieDreapta && p.locasInc === 'gaura')(param[o.cheie]));
  /**
   * Rândul „pe hârtie” (ADR 0291, felia 28.8↑h), cu valorile pe care le primește lucrarea la Exportă: supracursa doar cât e
   * pozitivă și bună, bifa doar cu ea (ca cererea de la Exportă), diametrele cercurilor rândului.
   */
  const diametreRand = new Map(operatii.map((o) => [o.cheie, o.diametre ?? []]));
  // Grosimea foii fiecărui rând (felia 28.9↑f-10): doar a rândului, fără rezerva foii active.
  const grosimeRand = new Map(operatii.map((o) => [o.cheie, o.grosime] as const));
  const hartieRandului = (cheie: string, p: Rand): HartieRand => hartie({
    tip: p.tip, adancime: citesteNumar(p.adancime), pas: citesteNumar(p.pas),
    incrustatie: p.tip === 'buzunar' && p.incrustatieDreapta ? (p.locasInc === 'gaura' ? 'gaura' : 'alta') : p.tip === 'vcarve' && p.incrustatie ? 'alta' : 'fara',
    grosime: grosimeRand.get(cheie), supracursa: cuSupracursa && supracursaCitita !== null ? supracursaCitita : 0, prinFoaie: cuSupracursa && prinFoaie,
    diametruScula: citesteNumar(p.diametruScula), retragere: citesteNumar(p.retragereCompleta), diametre: diametreRand.get(cheie) ?? [],
    ...(p.tip === 'buzunar' ? { forma: formaDinRand(p), pasLateral: citesteNumar(p.pasLateral) } : {}),
    // Găurirea cu burghiul (ADR 0309 §1): forma spune dacă cercurile mai mari decât freza merg în elice sau se refuză.
    ...(p.tip === 'gaurire' ? { forma: formaDinRand(p) } : {}),
    ...(p.tip === 'profil' ? { forma: formaDinRand(p), peOParte: p.latura !== 'pe-linie' } : {}),
    ...(decalareDinRand(p) !== undefined && motivDecalareRand(p) === null ? { decalare: decalareDinRand(p) } : {}),
    // Capetele canelurii (felia 16.B↑b): trecerile lor, pe cea mai scurtă cale a rândului.
    ...((c) => (c !== undefined ? { canelura: c, lungimeCale: p.lungimeCale } : {}))(caneluraDinRand(p)),
  });
  /**
   * Cercurile unei găuriri pe care freza scrisă nu le poate găuri (ADR 0087): cel mai mare peste două diametre, cel mai mic sub
   * freză. Le spune fișa, lângă freză, și opresc Exportă înainte de clic (ADR 0291, felia 28.8↑h).
   */
  const cercuriRele = (cheie: string, p: Rand | undefined): { readonly mare: number | null; readonly mic: number | null; readonly burghiu: number | null } => {
    if (!p || p.tip !== 'gaurire' || citesteNumar(p.diametruScula) === null) return { mare: null, mic: null, burghiu: null };
    const c = hartieRandului(cheie, p).gaurire?.cercuri ?? [];
    return {
      mare: c.filter((x) => x.fel === 'mare').at(-1)?.diametru ?? null, mic: c.find((x) => x.fel === 'mic')?.diametru ?? null,
      burghiu: c.filter((x) => x.fel === 'burghiu').at(-1)?.diametru ?? null,
    };
  };
  const motiveGaura = (cheie: string, p: Rand | undefined): string[] => {
    const { mare, mic, burghiu } = cercuriRele(cheie, p), D = p ? citesteNumar(p.diametruScula) : null;
    if (D === null) return [];
    return [
      ...(mare !== null ? [t('motiv.gaurire.mare', { cerc: fmtFreza.format(mare), freza: fmtFreza.format(D), minim: fmtFreza.format(mare / 2) })] : []),
      ...(mic !== null ? [t('motiv.gaurire.mic', { cerc: fmtFreza.format(mic), freza: fmtFreza.format(D) })] : []),
      ...(burghiu !== null ? [t('motiv.gaurire.burghiu', { cerc: fmtFreza.format(burghiu), freza: fmtFreza.format(D) })] : []),
    ];
  };
  const gauriBune = operatii.every((o) => motiveGaura(o.cheie, param[o.cheie]).length === 0);
  // Marginea dopului decupat și urechile (felia 28.9↑g-3, constatarea R5 a celui de-al doilea audit): judecate înainte de clic,
  // cu regula lucrării, în grupul lor (Dopul, Urechile), cu „Du-mă la …”; până acum, exportul le refuza abia după clic.
  const motiveDop = (p: Rand | undefined): string[] => {
    const m = p ? margineDopMica(p) : null;
    if (!m) return [];
    return [m.inTrepte
      ? t('motiv.dop-margine-trepte', { margine: fmtFreza.format(m.margine), minim: fmtFreza.format(m.minim), freza: fmtFreza.format(m.freza) })
      : t('motiv.dop-margine', { margine: fmtFreza.format(m.margine), freza: fmtFreza.format(m.freza) })];
  };
  // Cu „Toate foile”, urechile unei piese comune se judecă pe fiecare foaie a ei (felia 28.9↑g-5), cu numele foii la cele de acolo.
  const motiveUrechi = (o: OperatieExport | undefined, p: Rand | undefined): string[] => (o && p ? urechiGresitePeFoi(p, o) : [])
    .map(({ foaie: alta, g }) => ((text) => (alta === undefined ? text : t('export.urechi.pe-foaie', { foaie: alta, text })))(
      g.fel === 'incap' ? t('motiv.urechi-incap', { grosime: fmtFreza.format(g.grosime), foaie: fmtFreza.format(g.foaie) })
        : g.fel === 'varf' ? t('motiv.urechi-varf', { adancime: fmtFreza.format(g.adancime), varf: fmtFreza.format(g.varf), grosime: fmtFreza.format(g.grosime) })
          : t('motiv.urechi-scurte', { latime: fmtFreza.format(g.latime), freza: fmtFreza.format(g.freza), grosime: fmtFreza.format(g.grosime) })));
  const dopuriBune = operatii.every((o) => motiveDop(param[o.cheie]).length === 0);
  const urechiLaLoc = operatii.every((o) => motiveUrechi(o, param[o.cheie]).length === 0);
  // Numele fișierului (ADR 0291 §5): propunerea din numele foii (altfel baza de azi), până când omul scrie altul. Pe un
  // controler cu nume scurte (stick FAT), numele e al lui (`CNCVS2.NC`): câmpul nu se aplică.
  const numeScurt = postAles?.numeScurt === true;
  const numeFisier = numeAles ?? propunereNume(numeFoaie, origine);
  const motivNumeFisier = numeScurt ? null : motivNume(numeFisier);
  const numeBun = motivNumeFisier === null;
  // Z-ul sigur și parcarea (felia 28.8↑p): fiecare câmp greșit oprește Exportă, cu motivul în grupul lor.
  const aerRau = campuriAerGresite(aer), aerBun = aerRau.length === 0;
  // Proba în aer (ADR 0297, S3): câmpul în margini și, cu cursa Z știută ($132), Z-ul cel mai mare al probei sub ea; înainte de
  // clic, în grupul ei. Grosimea foii (pentru Z0 pe fața de jos) e cea mai mare a rândurilor: cu „Toate foile”, a foii cea mai groasă.
  const probaPosibila = postAles?.comentarii !== false;
  const probaCeruta = probaPornita && probaPosibila;
  const grosimeProba = Math.max(0, ...operatii.map((o) => o.grosime ?? 0));
  const cursaZ = cursaDin(setariMasina).Z;
  const zSigurCitit = aerRau.includes('z-sigur') ? null : citesteNumar(aer.zSigur);
  const probaRea = probaCeruta ? campuriProbaGresite({ text: probaMm, z0, grosime: grosimeProba, zSigur: zSigurCitit, cursaZ }) : [];
  const probaBuna = probaRea.length === 0;
  const motiveProba = [
    ...(probaRea.includes('mm') ? [t('motiv.proba-aer-invalida', { min: fmtMargine.format(PROBA_AER_MINIMA), max: fmtMargine.format(PROBA_AER_MAXIMA) })] : []),
    ...(probaRea.includes('cursa') ? [t('motiv.proba-aer-cursa', {
      z: fmtMargine.format(Math.round(((z0 === 'jos' ? grosimeProba : 0) + (zSigurCitit ?? 0) + (citesteNumar(probaMm) ?? 0)) * 1000) / 1000),
      cursa: fmtMargine.format(cursaZ ?? 0),
    })] : []),
  ];
  const motiveAer = [
    ...(aerRau.includes('z-sigur') ? [t('motiv.z-sigur-invalid', { min: fmtMargine.format(Z_SIGUR_MINIM), max: fmtMargine.format(Z_SIGUR_MAXIM) })] : []),
    ...(aerRau.some((c) => c !== 'z-sigur') ? [t('motiv.parcare-invalida', { max: fmtMargine.format(PARCARE_MAXIMA) })] : []),
  ];
  // Operațiile reliefului (felia 18.1↑d-4): fiecare câmp în marginile lui, fiecare valoare citită.
  const gresiteRelief = (cheie: string): readonly CampRelief[] => ((r) => (r ? campuriReliefGresite(r) : []))(paramRelief[cheie]);
  const reliefBun = finisari.every((f) => ((r) => r !== undefined && campuriReliefGresite(r).length === 0 && valoriRelief(r) !== null)(paramRelief[f.cheie]));
  /** Greșelile rândului unei operații a reliefului, fiecare cu grupul în care se spune (cel al câmpului de schimbat). */
  const motiveRelief = (cheie: string): Array<readonly [string, GrupExport, ReparatieT?]> => {
    const r = paramRelief[cheie];
    if (!r) return [];
    const d = citesteNumar(r.diametruScula);
    const out = gresiteRelief(cheie).map((c): readonly [string, GrupExport, ReparatieT?] => {
      switch (c) {
        case 'scula': return [t('motiv.camp.scula-numar', { n: fmtMargine.format(MARGINI_OPERATIE.numarScula) }), 'freza-relief'];
        case 'diametru': return [t('motiv.camp.scula-diametru', { max: fmtMargine.format(MARGINI_OPERATIE.diametru) }), 'freza-relief'];
        case 'unghi-v': return [t('motiv.camp.unghi-v', { min: fmtMargine.format(MARGINI_OPERATIE.unghiVMinim), max: fmtMargine.format(MARGINI_OPERATIE.unghiV) }), 'freza-relief'];
        case 'varf-v': return [t('motiv.varf-invalid'), 'freza-relief'];
        case 'raza-colt': return [t('motiv.camp.raza-colt', { max: d !== null ? fmtMargine.format(d / 2) : '–' }), 'freza-relief'];
        case 'pas-lateral': return [t('motiv.relief.pas-lateral', {
          max: fmtMargine.format(d !== null && d > 0 ? Math.min(d, MARGINI_OPERATIE.pasLateral) : MARGINI_OPERATIE.pasLateral),
        }), 'linii'];
        case 'adaos': return [t('motiv.relief.adaos', { max: fmtMargine.format(MARGINI_OPERATIE.adaos) }), 'adaos'];
        case 'unghi': return [t('motiv.relief.unghi'), 'linii'];
        case 'plan-zero': return [t('motiv.relief.plan-zero', { max: fmtMargine.format(MARGINI_OPERATIE.planZero) }), 'margine'];
        case 'adancime': return [t('motiv.camp.adancime', { max: fmtMargine.format(MARGINI_OPERATIE.adancime) }), 'podea'];
        case 'pas': return [t('motiv.camp.pas', { max: fmtMargine.format(MARGINI_OPERATIE.adancime) }), 'podea'];
      }
    });
    // Un T folosit cu două freze se spune și aici, lângă freza reliefului, cu „Dă-i T{n}” (felia 18.1↑d-7): numărul nou, după
    // regula rolurilor, printre toate frezele ferestrei (`numarDupaConflict`), scris pe rând.
    if (conflict && citesteNumar(r.numarScula) === conflict[0]) {
      const x = reparatiiT(cheie).get('freza');
      const m = t('motiv.scula-conflict', { numar: conflict[0], diametre: [...conflict[1].values()].join(', ') });
      out.push(x ? [m, 'freza-relief', { numar: x.numar, fa: () => { schimbaRelief(cheie, { numarScula: text(x.numar) }); } }] : [m, 'freza-relief']);
    }
    return out;
  };
  const valid = operatiiBune && urechiBune && urechiLaLoc && dopuriBune && rampeBune && intrariBune && pasiBuni && coborariBune && retrageriBune && vcarveBune && funduriBune
    && varfuriBune && vPeLinie && rotundeBune && resturiBune && strategiiBune && incrustatiiBune && drepteBune && frezeDopBune && benziBune && puntiDopBune
    && decalariBune && canelurileBune && incrucisarileBune && peretiiBuni && perneleBune && texturileBune && supracursaBuna && numeBun && aerBun && probaBuna && gauriBune && reliefBun;
  /**
   * Orice parametru schimbat face vechi rezultatul. Bifa nu mai trebuie ștearsă aici: cererea următoare e alt obiect, deci
   * vine oricum nebifată.
   */
  const schimbat = (): void => {
    onReseteaza();
  };
  const schimba = (id: string, p: Partial<Rand>): void => {
    schimbat();
    setParam((v) => {
      const vechi = v[id];
      return vechi ? { ...v, [id]: { ...vechi, ...p } } : v;
    });
  };
  /** O valoare a unui rând al reliefului (felia 18.1↑d-4); marginea și planul zero ajung și pe perechile lui. */
  const perechiRelief = new Map(finisari.map((f) => [f.cheie, f.perechi] as const));
  const schimbaRelief = (cheie: string, p: Partial<RandRelief>): void => {
    schimbat();
    setParamRelief((v) => cuPerechile(v, perechiRelief, cheie, p));
  };
  /**
   * Freza aleasă din „Frezele mele” pe locul `unde` al rândului `cheie` (ADR 0300 §4; freza operației din 16.A↑b-3, cele în plus
   * din 16.A↑b-5): T-ul (regula rolurilor, printre frezele ferestrei fără cea înlocuită), Ø-ul, pasul lateral și originea, iar la
   * freza operației și forma și pasul pe trecere (`cuFrezaAleasa`).
   */
  const alegeFreza = (cheie: string, f: FrezaOferita, unde: UndeFreza = 'scula'): void => {
    const p = param[cheie];
    if (!p) return;
    const s = f.scula;
    // Și frezele rândurilor reliefului (felia 18.1↑d-5): același T e aceeași freză în tot programul.
    const alte = [
      ...frezeRanduri(operatii.flatMap((o) => (param[o.cheie] ? [[o.cheie, param[o.cheie]!] as const] : [])), { cheie, unde }),
      ...frezeRanduriRelief(reliefVazut),
    ];
    const numar = numarPentruRand(alte, {
      numar: s.numar, diametru: s.diametru, ...(s.forma ? { forma: s.forma } : {}),
      ...(s.origine.regim ? { turatie: s.origine.regim.turatie } : {}),
    });
    schimba(cheie, cuFrezaAleasa(p, unde, f, numar, text));
  };
  /**
   * „Ia valorile noi” (ADR 0300 §5, felia 16.A↑b-4): pe un loc al unui rând, sau pe toate locurile ferestrei cu aceeași freză
   * din bibliotecă (într-o singură schimbare); T-ul și pașii rămân.
   */
  const iaValorileNoi = (cheie: string, unde: UndeFreza, f: FrezaOferita): void => {
    const p = param[cheie];
    if (p) schimba(cheie, cuValorileNoi(p, unde, f, text));
  };
  /**
   * Freza aleasă din „Frezele mele” pe rândul reliefului `cheie` (felia 18.1↑d-5, ADR 0316): T-ul după regula rolurilor, printre
   * toate frezele ferestrei (fără cea înlocuită), apoi Ø-ul, forma, pașii și originea (`cuFrezaAleasaRelief`).
   */
  const alegeFrezaRelief = (cheie: string, f: FrezaOferita): void => {
    const r = paramRelief[cheie];
    if (!r) return;
    const s = f.scula;
    const alte = [
      ...frezeRanduri(operatii.flatMap((o) => (param[o.cheie] ? [[o.cheie, param[o.cheie]!] as const] : []))),
      ...frezeRanduriRelief(reliefVazut, cheie),
    ];
    const numar = numarPentruRand(alte, {
      numar: s.numar, diametru: s.diametru, ...(s.forma ? { forma: s.forma } : {}),
      ...(s.origine.regim ? { turatie: s.origine.regim.turatie } : {}),
    });
    schimbaRelief(cheie, cuFrezaAleasaRelief(r, f, numar, text));
  };
  const iaValorileNoiPeToate = (f: FrezaOferita): void => {
    schimbat();
    // Fiecare rând cu freza din biblioteca lui, pe materialul foii lui (felia 16.A↑g-4), nu cu `f`, arătată pe rândul apăsat.
    // Și rândurile reliefului cu aceeași freză din bibliotecă (felia 18.1↑d-5).
    setParamRelief((v) => cuValorileNoiPeToateRelief(v, cheiReliefVazute, f, bibliotecaRand, text));
    setParam((v) => cuValorileNoiPeToate(v, cheiVazute, f, bibliotecaRand, text));
  };
  /**
   * „Pune-o înapoi în bibliotecă” (ADR 0300 §5, felia 16.A↑b-6), pe o freză ștearsă: aplicația o pune la loc din copia de pe
   * rând; apoi locul ei (și cele cu aceeași copie) o iau, cu numele ei liber. Starea fiecărui loc: cât scrie, motivul unui refuz.
   */
  const [inapoiLoc, setInapoiLoc] = useState<ReadonlyMap<string, { readonly lucru: boolean; readonly motiv: string | null }>>(() => new Map());
  const puneInapoiLoc = (k: string, v: { readonly lucru: boolean; readonly motiv: string | null } | null): void => {
    setInapoiLoc((m) => {
      const n = new Map(m);
      if (v) n.set(k, v); else n.delete(k);
      return n;
    });
  };
  const MOTIV_INAPOI: Readonly<Record<Exclude<Extract<RezultatInapoi, { ok: false }>['motiv'], 'exista'>, CheieSimpla>> = {
    plina: 'export.biblioteca.inapoi.plina', versiune: 'export.biblioteca.inapoi.versiune', valori: 'export.biblioteca.inapoi.valori',
    eroare: 'export.biblioteca.inapoi.eroare',
  };
  const inapoiLa = (cheie: string, unde: UndeFreza): InapoiNota | undefined => {
    const p = param[cheie];
    const copie = onPuneInapoi && p ? copieDeReadus(p, unde) : null;
    if (!onPuneInapoi || !copie) return undefined;
    const k = `${cheie}|${typeof unde === 'string' ? unde : `${unde.rest}:${unde.k}`}`, st = inapoiLoc.get(k);
    return {
      lucru: st?.lucru ?? false, motiv: st?.motiv ?? null,
      onPune: () => {
        puneInapoiLoc(k, { lucru: true, motiv: null });
        void onPuneInapoi(copie).then((r) => {
          if (r.ok) {
            schimbat();
            setParam((v) => cuFrezaPusaInapoi(v, cheie, unde, r.freza, text));
            puneInapoiLoc(k, null);
          } else {
            // Id-ul încă în bibliotecă (pusă la loc în altă filă): nota se reface singură, cu diferențele, dacă sunt.
            puneInapoiLoc(k, r.motiv === 'exista' ? null : { lucru: false, motiv: t(MOTIV_INAPOI[r.motiv]) });
          }
        }, () => { puneInapoiLoc(k, { lucru: false, motiv: t(MOTIV_INAPOI.eroare) }); });
      },
    };
  };
  /** „Pune-o înapoi în bibliotecă” pe rândul reliefului `cheie` (felia 18.1↑d-5), din copia lui; apoi rândurile cu aceeași copie. */
  const inapoiRelief = (cheie: string): InapoiNota | undefined => {
    const r = paramRelief[cheie];
    const copie = onPuneInapoi && r ? copieRelief(r) : null;
    if (!onPuneInapoi || !copie) return undefined;
    const k = `${cheie}|relief`, st = inapoiLoc.get(k);
    return {
      lucru: st?.lucru ?? false, motiv: st?.motiv ?? null,
      onPune: () => {
        puneInapoiLoc(k, { lucru: true, motiv: null });
        void onPuneInapoi(copie).then((rez) => {
          if (rez.ok) {
            schimbat();
            setParamRelief((v) => cuFrezaPusaInapoiRelief(v, cheie, rez.freza, text));
            // Celelalte rânduri ale ferestrei cu aceeași copie o iau și ele (niciun loc al lor nu e cel apăsat).
            setParam((v) => cuFrezaPusaInapoi(v, '', 'scula', rez.freza, text));
            puneInapoiLoc(k, null);
          } else {
            puneInapoiLoc(k, rez.motiv === 'exista' ? null : { lucru: false, motiv: t(MOTIV_INAPOI[rez.motiv]) });
          }
        }, () => { puneInapoiLoc(k, { lucru: false, motiv: t(MOTIV_INAPOI.eroare) }); });
      },
    };
  };
  // „Pune urechile unde țin” (ADR 0211, b): rândurile pieselor desprinse, cu urechi, care sunt în fereastră, trec pe „unde
  // ține”, într-o singură schimbare; nota spune câte, până la exportul următor.
  const [undeTinePuse, setUndeTinePuse] = useState<number | null>(null);
  useEffect(() => { if (stare) setUndeTinePuse(null); }, [stare]);
  const undeTine = stare?.ok ? (stare.undeTine ?? []).filter((k) => param[k]?.urechi === true && param[k]?.modUrechi !== 'lemn') : [];
  const puneUndeTine = (): void => {
    const chei = undeTine;
    if (chei.length === 0) return;
    schimbat();
    setParam((v) => {
      const nou = { ...v };
      for (const k of chei) {
        const r = nou[k];
        if (r) nou[k] = { ...r, modUrechi: 'lemn' };
      }
      return nou;
    });
    setUndeTinePuse(chei.length);
  };
  // Lista afișată: ordinea omului sau cea automată. Pentru rândurile legate și pentru risc, ce știe fiecare rând acum: piesa,
  // latura, despărțirea și valorile care unesc un V-carve (freza, adâncimea, pasul, sensul, fundul plat, incrustația în V;
  // ADR 0133 §2, ADR 0170) sau o incrustație cu pereți drepți (ADR 0171).
  const ordine = ordineMea ?? automata;
  const toateFisele = ordine.length <= PRAG_FISE;
  const locCurent = ordine.indexOf(curent);
  /** Fișa se randează întreagă: sub prag toate; peste, cele din jurul panoului, cea curentă cu vecinele ei și cea cu focusul. */
  const randata = (cheie: string, loc: number): boolean => toateFisele || vazute.has(cheie) || cheie === cuFocus
    || (locCurent >= 0 ? Math.abs(loc - locCurent) <= 1 : vazute.size === 0 && loc < 3);
  const dupaCheie = new Map(operatii.map((o) => [o.cheie, o]));
  const finisareDupaCheie = new Map(finisari.map((f) => [f.cheie, f]));
  /** Numele unei operații din fereastră, 2D sau relief (finisarea, degroșarea), pentru „Du-mă la …”; `undefined` dacă nu e aici. */
  const numeOperatie = (k: string): string | undefined => dupaCheie.get(k)?.descriere ?? finisareDupaCheie.get(k)?.descriere;
  const numar = (s: string): string => String(citesteNumar(s));
  /**
   * Numele scurte care ies (28.9↑h-3, M3; `numeFisier`, `src/post/export.ts`): arhiva foilor, câte un fișier pe freză (în
   * ordinea tăierii, necunoscută aici, deci cu puncte în loc de numărul T), sau unul singur.
   */
  const notaNumeScurt = (postNume: string, ext: string): string => {
    if (toate) return t('export.nume-fisier.scurt.foi', { post: postNume, nume: 'CNCVS2.ZIP' });
    if (scule.size > 1 && strategie === 'fisiere-separate') {
      const nume = Array.from({ length: scule.size }, (_, k) => `CV${k + 1}T….${ext}`).join(', ');
      return t('export.nume-fisier.scurt.freze', { post: postNume, nume });
    }
    return t('export.nume-fisier.scurt', { post: postNume, nume: `CNCVS2.${ext}` });
  };
  /**
   * Avertismentele pe înțeles (28.9↑h-2, R6), ca refuzurile: id-urile din lume și, la ce vorbește pe operație (piesă/operație),
   * cheile rândurilor, cu numele lor. `cheie`: operația de care ține primul lucru numit, pentru „Du-mă la …”.
   */
  const avertismentePeInteles = (lista: readonly string[], traduse: readonly string[], foiNume: readonly string[]): ReadonlyArray<{ readonly text: string; readonly cheie: string | null }> => {
    const chei = [...dupaCheie.keys(), ...finisareDupaCheie.keys()];
    const nume = new Map([...chei.map((k) => [k, numeOperatie(k) ?? k] as const), ...descrieri]);
    const la = new Map([...chei.map((k) => [k, k] as const), ...(operatiiLume ?? [])]);
    return lista.map((a) => {
      const r = avertismentPeInteles(a, traduse, limba === 'ro', nume, la, foiNume);
      return { text: r.text, cheie: r.cheie !== null && (dupaCheie.has(r.cheie) || finisareDupaCheie.has(r.cheie)) ? r.cheie : null };
    });
  };
  // Originea unei freze în plus (ADR 0300 §4, felia 16.A↑b-5): lucrarea unește regiunile doar cu aceleași freze, cu tot cu ea.
  const org = (x: OrigineFreza | null | undefined): string => (x ? JSON.stringify(x) : '');
  const randuriOrdine = new Map<string, RandOrdine>(operatii.flatMap((o): Array<readonly [string, RandOrdine]> => {
    const p = param[o.cheie];
    if (!p) return [];
    const vcarve = p.tip !== 'vcarve' ? null : [
      numar(p.numarScula), numar(p.diametruScula), p.formaScula, numar(p.unghiV), numar(p.varfV), numar(p.razaColt), numar(p.adancime), numar(p.pas), p.sens,
      p.fundPlat ? [numar(p.numarSculaFund), numar(p.diametruSculaFund), numar(p.pasLateralFund), org(p.origineFund),
        ...p.restFund.map((r) => `${numar(r.numar)} ${numar(r.diametru)} ${numar(r.pas)} ${org(r.origine)}`)].join(' ') : '',
      // Incrustația în V (ADR 0170, ADR 0172): lucrarea unește doar locașele cu aceeași incrustație, deci și rândurile se leagă
      // doar cu ea: cea scrisă de Exportă, cu banda ei, sau „de necitit” cât un câmp e greșit.
      p.incrustatie ? JSON.stringify(incrustatieVRand(p) ?? 'de necitit') : '',
    ].join('|');
    // Incrustația cu pereți drepți (ADR 0171) se taie tot ca o singură regiune, din operațiile cu aceleași valori: freza, adâncimea,
    // pasul, sensul, pasul lateral, frezele de rest, strategia, coborârea și incrustația (`valoriBuzunarDrept`, în lucrare).
    const lista = (l: readonly RandRest[]): string => l.map((r) => `${numar(r.numar)} ${numar(r.diametru)} ${numar(r.pas)} ${org(r.origine)}`).join(' ');
    const dreapta = p.tip !== 'buzunar' || !p.incrustatieDreapta ? null : [
      'drept', numar(p.numarScula), numar(p.diametruScula), numar(p.adancime), numar(p.pas), p.sens, numar(p.pasLateral), lista(p.rest),
      p.strategie === 'paralel' ? `paralel ${numar(p.unghiParalel)}` : p.coborare === 'plonjare' ? ''
        : [p.coborare, numar(p.unghiCoborare), p.coborare === 'zigzag' ? numar(p.lungimeZigzag) : p.coborare === 'elice' ? numar(p.razaElice) : ''].join(' '),
      numar(p.lateralInc), p.dopInc, p.sprijinInc, numar(p.jocInc), numar(p.fierastrauInc), numar(p.margineInc),
      p.frezaDop ? `${numar(p.numarSculaDop)} ${numar(p.diametruSculaDop)} ${numar(p.pasLateralDop)} ${org(p.origineDop)} ${lista(p.restDop)}` : '',
      // Locașul, treapta (ADR 0175) și punțile dopului decupat (ADR 0174): și ele despart regiunile lucrării.
      p.locasInc, p.treaptaInc === 'fara' ? '' : `${p.treaptaInc} ${numar(p.adancimeTreapta)} ${numar(p.latimeTreapta)}`,
      p.dopInc === 'decupat' ? `${numar(p.numarPunti)} ${numar(p.latimePunti)} ${numar(p.grosimePunti)}` : '',
    ].join('|');
    // Buzunarul, găurirea și V-carve-ul se scriu pe interior (`operatieDinDialog`), oricare ar fi latura rămasă în rând.
    const profil = p.tip === 'profil';
    // O gaură prin foaie (felia 28.9↑g-7): profilul pe interior, cel puțin cât foaia rândului la rotunjirea postului (felia
    // 28.9↑g-8, `adancimePrinFoaie`); ce stă în ea se taie înaintea ei.
    const g = o.grosime, adancime = citesteNumar(p.adancime);
    const prin = profil && p.latura === 'interior' && g !== undefined && adancime !== null && adancimePrinFoaie(adancime, g);
    return [[o.cheie, {
      piesa: o.cheie.slice(0, o.cheie.indexOf('/')), latura: profil ? p.latura : 'interior', despartire: profil && p.despartire, vcarve: vcarve ?? dreapta,
      ...(o.inauntru ? { inauntru: o.inauntru } : {}), ...(o.insule ? { insule: o.insule } : {}), ...(prin ? { prin: true } : {}),
    }]];
  }));
  // Finisarea reliefului (ADR 0312 §7): un rând pe linie al piesei ei, deci exteriorul piesei (sau al plăcii care o cuprinde, prin
  // `inauntru`) tăiat înaintea ei cere bifa riscului.
  for (const f of finisari) randuriOrdine.set(f.cheie, { piesa: f.cheie.slice(0, f.cheie.indexOf('/')), latura: 'pe-linie', despartire: false, vcarve: null });
  // Cu „Toate foile” (28.8↑q), fiecare foaie e un program al ei: rândurile legate, riscurile și numerele se socotesc pe foaie.
  const grupe = dateToate ? peFoi(ordine, dateToate.foi.length, foaieDe) : [ordine];
  const inGrupa = new Map(grupe.flatMap((g) => g.map((c, i) => [c, { i, n: g.length }] as const)));
  /** Rândurile unei liste afișate, după cheie: un rând comun (felia 28.9↑g-5) e al operației lui. */
  const randAfisat = (g: readonly string[]): Map<string, RandOrdine> => new Map(g.flatMap((c) => ((r) => (r ? [[c, r] as const] : []))(randuriOrdine.get(cheieDeBaza(c)))));
  /**
   * Cu „Toate foile” și „A mea” (felia 28.9↑g-5): riscul fiecărei foi pe ordinea ei reală de tăiere, cu piesele comune la locul lor
   * și cu ce stă în interior pe geometria ei; o foaie care nu-și poate urma lista spune conflictul; ordinea scrisă e cea globală.
   */
  const bazeFoi = dateToate ? grupe.map((g) => g.map(cheieDeBaza)) : null;
  const toateOrdine = dateToate && bazeFoi && ordineMea !== null
    ? riscuriToate(bazeFoi, (k) => new Map((bazeFoi[k] ?? []).flatMap((c) => ((r) => (r ? [[c, { ...r, inauntru: dateToate.foi[k]?.inauntru.get(c) ?? [], insule: dateToate.foi[k]?.insule?.get(c) ?? [] }] as const] : []))(randuriOrdine.get(c)))))
    : null;
  const riscuriOrdine: readonly RiscArata[] = ordineMea === null ? [] : toateOrdine && dateToate
    ? toateOrdine.riscuri.map(({ foaie: k, ...r }) => ({ ...r, k, foaie: dateToate.foi[k]?.nume ?? '' }))
    : riscuri(ordine, randuriOrdine);
  const conflicte = new Set(riscuriOrdine.flatMap((r) => (r.fel === 'conflict' && r.k !== undefined ? [r.k] : [])));
  /**
   * Rândurile legate (ADR 0133 §2), pe ordinea în care se taie fiecare foaie: pe o foaie cu conflict (felia 28.9↑g-6), pe ordinea ei
   * reală, cu locul primului rând spus în listă; altfel, pe listă.
   */
  const legate = new Map(grupe.flatMap((g, k) => {
    const reala = toateOrdine && conflicte.has(k) ? toateOrdine.reale[k] : undefined;
    if (!reala) return [...legaturi(g, randAfisat(g))];
    const afisata = new Map(g.map((c) => [cheieDeBaza(c), c] as const));
    return [...legaturiPeOrdine(g, reala.flatMap((c) => ((x) => (x === undefined ? [] : [x]))(afisata.get(c))), randAfisat(g))];
  }));
  /** Locurile rândurilor puse în pericol, ca listă în limba de acum („2, 3 și 5”). */
  const locuri = (l: readonly number[]): string => new Intl.ListFormat(limba === 'ro' ? 'ro' : 'en', { type: 'conjunction' }).format(l.map(String));
  const textRisc = (r: RiscArata): string => (r.fel === 'conflict'
    ? ((x) => t('export.ordine.risc.conflict', { de: x.de, pana: x.pana, reala: x.ordine.join(', ') }))(ceDifera(r.reala ?? []))
    : t(r.fel === 'exterior' ? (r.alte ? 'export.ordine.risc.exterior.multe' : 'export.ordine.risc.exterior')
      : r.fel === 'gaura' ? (r.alte ? 'export.ordine.risc.gaura.multe' : 'export.ordine.risc.gaura')
        : r.alte ? 'export.ordine.risc.despartire.multe' : 'export.ordine.risc.despartire',
      { a: r.a, b: locuri([r.b, ...(r.alte ?? [])].sort((x, y) => x - y)) }));
  // Riscurile văzute, cu ordinea în care stau (R2): bifa e a lor; alte riscuri (sau altă ordine) o cer din nou.
  const cheieRiscuri = riscuriOrdine.length > 0 ? JSON.stringify([ordine, riscuriOrdine]) : null;
  const riscOprit = cheieRiscuri !== null && riscuriVazute !== cheieRiscuri;
  // Cât se calculează programul (R3), Exportă și „Ocolește” sunt oprite: un al doilea clic nu mai pornește alt calcul.
  const seCalculeaza = calcul === 'calcul';
  // „Foaia activă” fără nimic de tăiat (M2): Exportă e oprit, cu motivul (alege „Toate foile”).
  const foaieGoala = activaGoala && !dateToate;
  /**
   * Ordinea omului cu rândul de pe locul `de` mutat pe `la`; rezultatul vechi și bifa riscului nu mai sunt ale ei. Cu „Toate
   * foile”, doar în foaia rândului: un program nu-și taie rândurile altei foi.
   */
  const mutaRand = (de: number, la: number): void => {
    if (ordineMea === null) return;
    const a = ordineMea[de], b = ordineMea[la];
    if (dateToate && (a === undefined || b === undefined || foaieDe.get(a) !== foaieDe.get(b))) return;
    schimbat();
    setRiscuriVazute(null);
    setOrdineMea(muta(ordineMea, de, la));
  };
  /**
   * Comută ordinea: cea automată (null) sau a omului, pornită din cea automată; cu „Toate foile”, din cea globală (felia 28.9↑g-6),
   * ca lista să arate chiar ce se taie, fără conflict.
   */
  const alegeOrdine = (aMea: boolean): void => {
    if (aMea === (ordineMea !== null)) return;
    schimbat();
    setRiscuriVazute(null);
    setOrdineMea(aMea ? (dateToate ? pornireToate(dateToate) : [...automata]) : null);
  };
  /**
   * Frezele de rest ale unui rând (ADR 0093): câte un rând cu T, Ø și pasul, scos cu ×; „Adaugă” pune una cu T-ul următor
   * liber, jumătate din diametrul celei dinainte și pasul de 40 %. `fel`: lista buzunarului, a fundului plat sau a dopului cu
   * pereți drepți (ADR 0171; ultimele două, oprite fără bifă).
   */
  const frezeRest = (cheie: string, p: Rand, fel: 'buzunar' | 'fund' | 'dop', oprit: boolean): ReactNode => {
    const lista = fel === 'fund' ? p.restFund : fel === 'dop' ? p.restDop : p.rest;
    const prima = fel === 'fund' ? p.diametruSculaFund : fel === 'dop' ? p.diametruSculaDop : p.diametruScula;
    const pre = fel === 'buzunar' ? '' : `${fel}-`;
    const pune = (nou: readonly RandRest[]): void => { schimba(cheie, fel === 'fund' ? { restFund: nou } : fel === 'dop' ? { restDop: nou } : { rest: nou }); };
    const bune = restBun(lista, prima);
    const drepte = frezeOferite ? frezeOferite(RAND_DREPT, materialRand.get(cheie) ?? null) : [];
    const adauga = (): void => {
      // Numerele folosite: freza fiecărui rând, frezele de rest ale buzunarelor și, cu bifa pusă, freza fundului, a dopului și
      // ale lor.
      const toate = Object.values(param).flatMap((r) => [
        r.numarScula, ...(r.tip === 'buzunar' ? r.rest.map((x) => x.numar) : []),
        ...(r.tip === 'vcarve' && r.fundPlat ? [r.numarSculaFund, ...r.restFund.map((x) => x.numar)] : []),
        ...(r.tip === 'tesire' && r.fundPlat ? [r.numarSculaFund] : []),
        ...(r.tip === 'buzunar' && r.incrustatieDreapta && r.frezaDop ? [r.numarSculaDop, ...r.restDop.map((x) => x.numar)] : []),
        ...(r.tip === 'vcarve' && r.incrustatie && r.jurDop === 'banda' && r.decupareBanda && r.frezaBanda ? [r.numarSculaBanda] : []),
      ]);
      const t0 = Math.max(0, ...toate.map((x) => citesteNumar(x) ?? 0));
      const d0 = citesteNumar(lista.at(-1)?.diametru ?? prima) ?? 6, d = Math.round((d0 / 2) * 1000) / 1000;
      pune([...lista, { numar: text(Math.min(MARGINI_OPERATIE.numarScula, t0 + 1)), diametru: text(d), pas: text(pasLateralImplicit(d)), origine: null }]);
    };
    // Frezele oferite fiecărui rând (ADR 0300 §4, felia 16.A↑b-5): plate, mai mici decât freza dinainte. Coloana listei apare
    // doar dacă vreun rând are ce alege (sau o freză din bibliotecă).
    const oferiteRand = lista.map((_, k) => oferitePentruRest(drepte, k === 0 ? prima : lista[k - 1]?.diametru ?? ''));
    const cuBiblioteca = lista.some((r, k) => (oferiteRand[k]?.length ?? 0) > 0 || r.origine);
    const stari = lista.map((r) => stareOrigine({ unde: 'scula', origine: r.origine ?? null, diametru: r.diametru }, bibliotecaRand(cheie)));
    return (
      <div className="campuri-rest" data-rest={fel === 'buzunar' ? cheie : `${fel}:${cheie}`}>
        {/* La buzunar, „Frezele de rest” e titlul grupului; la fundul plat și la dop, lista își spune numele (auditul exportului, 9). */}
        {fel !== 'buzunar' && <span className="titlu-rest" title={t('export.rest.titlu')}>{t('export.rest')}</span>}
        {lista.length > 0 && (
        <div className={cuBiblioteca ? 'tabel-rest cu-biblioteca' : 'tabel-rest'} role="table" aria-label={t('export.rest')}>
          <div className="rand-rest" role="row">
            {cuBiblioteca && <span role="columnheader" className="cap-biblioteca">{t('export.freza.biblioteca')}</span>}
            <span role="columnheader">{t('export.rest.cap.t')}</span>
            <span role="columnheader">{t('export.rest.cap.diametru')}</span>
            <span role="columnheader" title={t('export.pas-lateral.titlu')}>{t('export.pas-lateral')}</span>
            <span aria-hidden="true" />
          </div>
          {lista.map((r, k) => (
          <div className="rand-rest freza-rest" role="row" data-rest-rand={k} key={k}>
            {cuBiblioteca && ((oferiteRand[k]?.length ?? 0) > 0 || r.origine ? (
              <ListaBiblioteca data-camp={`${pre}rest-biblioteca`} oferite={oferiteRand[k] ?? []} origine={r.origine} oprit={oprit} eticheta={false}
                recunoscuta={stari[k]?.fel === 'recunoscuta' ? stari[k].freza.nume : undefined}
                onAlege={(f) => { alegeFreza(cheie, f, { rest: fel, k }); }}
                onMana={() => { pune(lista.map((x, i) => (i === k ? { ...x, origine: null } : x))); }} />
            ) : <span className="gol-biblioteca" />)}
            <input type="text" inputMode="numeric" value={r.numar} data-camp={`${pre}rest-scula`} disabled={oprit} aria-label={t('export.freza.numar')}
              className="numar-scula" aria-invalid={!bune[k] || ciocnitT(r.numar)} onChange={(ev) => { pune(lista.map((x, i) => (i === k ? { ...x, numar: ev.target.value } : x))); }} />
            <input type="text" inputMode="decimal" value={r.diametru} data-camp={`${pre}rest-diametru`} disabled={oprit} aria-label={t('export.freza.diametru')}
              aria-invalid={!bune[k] || ciocnitT(r.numar)} onChange={(ev) => { pune(lista.map((x, i) => (i === k ? { ...x, diametru: ev.target.value, origine: null } : x))); }} />
            <input type="text" inputMode="decimal" value={r.pas} data-camp={`${pre}rest-pas`} disabled={oprit} aria-label={t('export.pas-lateral')}
              title={t('export.pas-lateral.titlu')} aria-invalid={!bune[k]} onChange={(ev) => { pune(lista.map((x, i) => (i === k ? { ...x, pas: ev.target.value } : x))); }} />
            <button type="button" data-camp={`${pre}rest-scoate`} disabled={oprit} aria-label={t('export.rest.scoate')} title={t('export.rest.scoate')}
              onClick={() => { pune(lista.filter((_, i) => i !== k)); }}>×</button>
            {/* Nota frezei față de bibliotecă (ADR 0300 §5, felia 16.A↑b-4), pe tot rândul tabelului. */}
            {(stari[k]?.fel === 'schimbata' || stari[k]?.fel === 'stearsa') && (
              <div className="nota-rest">
                <NotaBiblioteca stare={stari[k] ?? null} origine={r.origine ?? null} oprit={oprit} fmt={fmtFreza}
                  peToate={stari[k]?.fel === 'schimbata' ? peToateLa(stari[k].freza.id) : 0}
                  onIa={(f) => { iaValorileNoi(cheie, { rest: fel, k }, f); }} onIaToate={iaValorileNoiPeToate}
                  inapoi={stari[k]?.fel === 'stearsa' ? inapoiLa(cheie, { rest: fel, k }) : undefined} />
              </div>
            )}
          </div>
          ))}
        </div>
        )}
        <button type="button" className="adauga-rest" data-camp={`${pre}rest-adauga`} disabled={oprit || lista.length >= MAXIM_REST} title={t('export.rest.titlu')}
          onClick={adauga}>
          {t('export.rest.adauga')}
        </button>
      </div>
    );
  };
  /** Valorile rândurilor operațiilor reliefului (felia 18.1↑d-4), citite; un rând care nu se citește lasă operația cum e. */
  const valoriReliefToate = (): Map<string, ValoriRelief> => new Map(finisari.flatMap((f): Array<readonly [string, ValoriRelief]> => {
    const r = paramRelief[f.cheie], v = r ? valoriRelief(r) : null;
    return v ? [[f.cheie, v]] : [];
  }));
  const valori = (): Map<string, ValoriOperatie> => new Map(operatii.flatMap((o): Array<readonly [string, ValoriOperatie]> => {
    const p = param[o.cheie];
    const adancime = p ? citesteNumar(p.adancime) : null;
    const pas = p ? citesteNumar(p.pas) : null;
    const numarScula = p ? citesteNumar(p.numarScula) : null, diametruScula = p ? citesteNumar(p.diametruScula) : null;
    if (!p || adancime === null || pas === null || numarScula === null || diametruScula === null) return [];
    // Forma (ADR 0090, 0303): în V, bila sau toroidala; una de necitit (un unghi, un vârf sau o rază care nu e un număr)
    // nu scrie nimic. Vârful 0 = ascuțit: nu se scrie (ADR 0092).
    const forma = formaDinRand(p);
    if (forma === undefined || (p.formaScula === 'v' && citesteNumar(p.varfV) === null)) return [];
    const scula: SculaOperatie = {
      numar: numarScula, diametru: diametruScula, ...(forma ? { forma } : {}),
      // Freza din „Frezele mele” (ADR 0300 §4): originea ei, sau `null` (scrisă de mână: originea pleacă din document).
      origine: p.origineScula,
      // Scrisă de mână, cu valorile ei de lucru (felia 28.8↑p): în `scula.regim`, sau `null` fără ele.
      ...(p.origineScula === null ? { regim: regimDinRand(p.regimMana) ?? null } : {}),
    };
    // V-carve-ul (ADR 0090): latura interior, nimic din profil; adâncimea e cea maximă. Fundul plat (ADR 0091): cu bifa pusă.
    if (p.tip === 'vcarve') {
      const numar = citesteNumar(p.numarSculaFund), diametru = citesteNumar(p.diametruSculaFund), pasLateral = citesteNumar(p.pasLateralFund);
      if (p.fundPlat && (numar === null || diametru === null || pasLateral === null)) return [];
      const restFund = citesteRest(p.restFund);
      if (p.fundPlat && restFund === null) return [];
      const fundPlat = p.fundPlat && numar !== null && diametru !== null && pasLateral !== null
        ? { numar, diametru, pasLateral, ...(restFund && restFund.length > 0 ? { rest: restFund } : {}), origine: p.origineFund } : null;
      // Incrustația (ADR 0170, ADR 0172): a rândului, cu banda lui (`incrustatieVRand`); `null` pe un V-carve obișnuit.
      const incrustatie = incrustatieVRand(p);
      if (incrustatie === undefined) return [];
      return [[o.cheie, { scula, latura: 'interior', sens: p.sens, adancime, pas, urechi: null, rampa: null, intrari: null, colturi: null, tip: 'vcarve', fundPlat, incrustatie }] as const];
    }
    // Teșirea (ADR 0306 §3, felia 16.B↑d-4): latura interior, nimic din profil, cu peretele, pasul lateral și fundul plat (o
    // freză dreaptă, fără frezele ei de rest: lucrarea le refuză la teșire).
    if (p.tip === 'tesire') {
      const sectiune = sectiuneDinRand(p), pasLateral = citesteNumar(p.pasLateral), perna = pernaDinRand(p);
      const numar = citesteNumar(p.numarSculaFund), diametru = citesteNumar(p.diametruSculaFund), pasFund = citesteNumar(p.pasLateralFund);
      if (sectiune === null || pasLateral === null || perna === undefined || (p.fundPlat && (numar === null || diametru === null || pasFund === null))) return [];
      const fundPlat = p.fundPlat && numar !== null && diametru !== null && pasFund !== null ? { numar, diametru, pasLateral: pasFund, origine: p.origineFund } : null;
      return [[o.cheie, {
        scula, latura: 'interior', sens: p.sens, adancime, pas, urechi: null, rampa: null, intrari: null, colturi: null, tip: 'tesire', pasLateral,
        tesire: { sectiune }, perna, fundPlat,
      }] as const];
    }
    // Textura (ADR 0307, felia 17.A↑d): latura interior, nimic din profil, cu textura și distanța dintre rânduri ale rândului.
    if (p.tip === 'textura') {
      const textura = texturaDinRand(p), pasLateral = citesteNumar(p.pasLateral);
      if (textura === null || pasLateral === null) return [];
      return [[o.cheie, {
        scula, latura: 'interior', sens: p.sens, adancime, pas, urechi: null, rampa: null, intrari: null, colturi: null, tip: 'textura', pasLateral, textura,
      }] as const];
    }
    // Găurirea (ADR 0087 §1): latura interior, nimic din profil, cu ieșirea la al câtelea pas.
    if (p.tip === 'gaurire') {
      const retragereCompleta = citesteNumar(p.retragereCompleta);
      if (retragereCompleta === null) return [];
      return [[o.cheie, {
        scula, latura: 'interior', sens: p.sens, adancime, pas, urechi: null, rampa: null, intrari: null, colturi: null, tip: 'gaurire', retragereCompleta,
      }] as const];
    }
    // Buzunarul (ADR 0069 §1): latura interior, nimic din profil, cu pasul lateral.
    if (p.tip === 'buzunar') {
      const pasLateral = citesteNumar(p.pasLateral);
      // Frezele de rest (ADR 0093): lista rândului, goală = niciuna.
      const rest = citesteRest(p.rest);
      if (pasLateral === null || rest === null) return [];
      // Coborârea (ADR 0076): plonjarea nu se scrie (documentul rămâne cel de dinainte, cu același program).
      const unghi = citesteNumar(p.unghiCoborare), lungime = citesteNumar(p.lungimeZigzag), raza = citesteNumar(p.razaElice);
      // Strategia paralelă (ADR 0094): unghiul liniilor; coborârea, doar prin plonjare (nu se scrie).
      const unghiParalel = p.strategie === 'paralel' ? citesteNumar(p.unghiParalel) : null;
      if (p.strategie === 'paralel' && unghiParalel === null) return [];
      const strategie = unghiParalel !== null ? { strategie: { fel: 'paralel' as const, unghi: unghiParalel } } : {};
      let coborare: Coborare | undefined;
      if (p.coborare !== 'plonjare' && p.strategie !== 'paralel') {
        if (unghi === null) return [];
        if (p.coborare === 'rampa') coborare = { fel: 'rampa', unghi };
        else if (p.coborare === 'zigzag') { if (lungime === null) return []; coborare = { fel: 'zigzag', unghi, lungime }; }
        else { if (raza === null) return []; coborare = { fel: 'elice', unghi, raza }; }
      }
      // Incrustația cu pereți drepți (ADR 0171): cu rolul ei, valorile rândului; fără el, `null` (un buzunar obișnuit). Documentul
      // cere și spațiul nefolosit (H pe față, g pe fund și la decupat): rămâne cel scris dacă e bun, altfel cel implicit.
      let incrustatieDreapta: IncrustatieDreaptaOperatie | null = null;
      if (p.incrustatieDreapta) {
        const jocLateral = citesteNumar(p.lateralInc), margine = citesteNumar(p.margineInc);
        const pastrat = (s: string, implicit: number): number => (inMargini(s, MARGINI_OPERATIE.adancime) ? citesteNumar(s) ?? implicit : implicit);
        const prinFoaie = p.locasInc === 'gaura';
        const joc = jocFolosit(p) ? citesteNumar(p.jocInc) : pastrat(p.jocInc, INCRUSTATIE_DREAPTA_IMPLICITA.joc);
        const fierastrau = spatiuFolosit(p) ? citesteNumar(p.fierastrauInc) : pastrat(p.fierastrauInc, INCRUSTATIE_DREAPTA_IMPLICITA.fierastrau);
        if (jocLateral === null || margine === null || joc === null || fierastrau === null) return [];
        // Treapta (ADR 0175): a rândului; fără ea, câmpul pleacă.
        let treapta: IncrustatieDreaptaOperatie['treapta'];
        if (p.treaptaInc !== 'fara') {
          const adancimeUmar = citesteNumar(p.adancimeTreapta), latimeUmar = citesteNumar(p.latimeTreapta);
          if (adancimeUmar === null || latimeUmar === null) return [];
          treapta = { adancime: adancimeUmar, latime: latimeUmar, ...(p.treaptaInc === 'exterior' ? { spre: 'exterior' as const } : {}) };
        }
        // Frezele dopului (răspunsul 4): cu bifa, prima și cele de rest; fără ea, ale locașului (câmpul pleacă).
        let frezeDop: FrezaRestOperatie[] | null = null;
        if (p.frezaDop) {
          const numar = citesteNumar(p.numarSculaDop), diametru = citesteNumar(p.diametruSculaDop), pasLateralDop = citesteNumar(p.pasLateralDop);
          const restDop = citesteRest(p.restDop);
          if (numar === null || diametru === null || pasLateralDop === null || restDop === null) return [];
          frezeDop = [{ numar, diametru, pasLateral: pasLateralDop, origine: p.origineDop }, ...restDop];
        }
        // Punțile dopului decupat (ADR 0174): ale rândului; pe dopul ridicat nu se scriu (câmpul pleacă).
        let punti: IncrustatieDreaptaOperatie['punti'];
        if (p.dopInc === 'decupat') {
          const numar = citesteNumar(p.numarPunti), latime = citesteNumar(p.latimePunti), grosime = citesteNumar(p.grosimePunti);
          if (numar === null || latime === null || grosime === null) return [];
          punti = { numar, latime, grosime };
        }
        incrustatieDreapta = {
          jocLateral, dop: p.dopInc, sprijin: p.sprijinInc, joc, fierastrau, margine, ...(frezeDop ? { frezeDop } : {}), ...(punti ? { punti } : {}),
          ...(prinFoaie ? { locas: 'gaura' as const } : {}), ...(treapta ? { treapta } : {}),
        };
      }
      return [[o.cheie, {
        scula, latura: 'interior', sens: p.sens, adancime, pas, urechi: null, rampa: null, intrari: null, colturi: null, tip: 'buzunar', pasLateral,
        ...(coborare ? { coborare } : {}), rest, ...strategie, incrustatieDreapta,
      }] as const];
    }
    // La locuri alese și la mijlocul laturilor (ADR 0211), numărul (oprit) rămâne al documentului, ori cel implicit, dacă textul
    // lui nu se citește.
    const numarScris = citesteNumar(p.numarUrechi);
    const numar = faraNumar(p.modUrechi) && (numarScris === null || !intregInMargini(p.numarUrechi, MARGINI_OPERATIE.urechi))
      ? o.valori.urechi?.numar ?? URECHI_IMPLICITE.numar : numarScris;
    const latime = citesteNumar(p.latimeUreche), grosime = citesteNumar(p.grosimeUreche);
    if (p.urechi && (numar === null || latime === null || grosime === null)) return [];
    const urechi = p.urechi && numar !== null && latime !== null && grosime !== null
      ? { numar, latime, grosime, ...(p.modUrechi !== 'egale' ? { mod: p.modUrechi } : {}) } : null;
    const lungime = citesteNumar(p.lungimeRampa);
    if (p.rampa && lungime === null) return [];
    const rampa = p.rampa && lungime !== null ? { lungime } : null;
    // Pe linie, intrările nu se cer: bifa e oprită, iar documentul nu le primește.
    const cuIntrari = p.intrari && p.latura !== 'pe-linie';
    const raza = citesteNumar(p.razaIntrare);
    if (cuIntrari && raza === null) return [];
    const intrari = cuIntrari && raza !== null ? { raza } : null;
    // Pe linie, nici degajările (ADR 0032 §6): alegerea e oprită, iar documentul nu le primește.
    const colturi = p.colturi !== '' && p.latura !== 'pe-linie' ? { tip: p.colturi } : null;
    // Despărțirea se scrie doar pe un rând cu căi deschise (pe celelalte, bifa e oprită).
    const despartire = o.deschise > 0 ? { despartire: p.despartire } : {};
    // Direcția (ADR 0092 §4): doar pe linie; ca desenul nu se scrie.
    const directie = p.latura === 'pe-linie' && p.directie !== '' ? { directie: p.directie } : {};
    // Decalarea (ADR 0306 §5, felia 16.B↑a): doar pe o margine profilată; 0 nu se scrie.
    const dec = decalareDinRand(p);
    const decalare = dec !== undefined ? { decalare: dec } : {};
    // Capetele canelurii (ADR 0306 §1, felia 16.B↑b): doar pe un profil pe linie cu căi deschise; drepte nu se scriu.
    const can = caneluraDinRand(p);
    const canelura = can !== undefined ? { canelura: can } : {};
    // Încrucișările împletite (ADR 0306 §2, felia 16.B↑c): doar pe un profil pe linie, cu bifa; inversările le păstrează scrierea.
    const inc = incrucisariDinRand(p);
    const incrucisari = inc !== undefined ? { incrucisari: inc } : {};
    return [[o.cheie, { scula, latura: p.latura, sens: p.sens, adancime, pas, urechi, rampa, intrari, colturi, ...despartire, ...directie, ...decalare, ...canelura, ...incrucisari }] as const];
  }));
  // Motivul spune ce câmp e greșit: valorile operației, urechile, sau amândouă (recenzia feliei 2.4).
  const motivInvalid = [
    ...(sculeBune ? [] : [t('motiv.scula-invalida', { n: MARGINI_OPERATIE.numarScula, diametru: fmtFreza.format(MARGINI_OPERATIE.diametru) })]),
    ...(conflict ? [t('motiv.scula-conflict', { numar: conflict[0], diametre: [...conflict[1].values()].join(', ') })] : []),
    ...(operatiiBune || !sculeBune || conflict ? [] : [t('motiv.operatie-invalida')]),
    ...(urechiBune ? [] : [t('motiv.urechi-invalide', {
      n: MARGINI_OPERATIE.urechi, latime: fmtFreza.format(MARGINI_OPERATIE.latimeUreche), grosime: fmtFreza.format(MARGINI_OPERATIE.grosimeUreche),
    })]),
    ...(rampeBune ? [] : [t('motiv.rampa-invalida', {
      minim: fmtFreza.format(MARGINI_OPERATIE.lungimeRampaMinima), lungime: fmtFreza.format(MARGINI_OPERATIE.lungimeRampa),
    })]),
    ...(pasiBuni ? [] : [t('motiv.pas-lateral-invalid', {
      max: ((d) => (d !== null ? fmtFreza.format(d / 2) : '–'))(citesteNumar(param[operatii.find((o, i) => !randuri[i]?.pasLateral)?.cheie ?? '']?.diametruScula ?? '')),
    })]),
    ...(coborariBune ? [] : [t('motiv.coborare-invalida', {
      unghiMinim: fmtFreza.format(MARGINI_OPERATIE.unghiCoborareMinim), unghi: fmtFreza.format(MARGINI_OPERATIE.unghiCoborare),
      lungime: fmtFreza.format(MARGINI_OPERATIE.lungimeZigzagMinima), raza: fmtFreza.format(MARGINI_OPERATIE.razaEliceMinima),
    })]),
    ...(retrageriBune ? [] : [t('motiv.retragere-invalida', { max: MARGINI_OPERATIE.retragereCompleta })]),
    ...(gauriBune ? [] : operatii.flatMap((o) => motiveGaura(o.cheie, param[o.cheie])).slice(0, 1)),
    ...(urechiLaLoc ? [] : operatii.flatMap((o) => motiveUrechi(o, param[o.cheie])).slice(0, 1)),
    ...(dopuriBune ? [] : operatii.flatMap((o) => motiveDop(param[o.cheie])).slice(0, 1)),
    ...(vcarveBune ? [] : [t('motiv.vcarve-freza')]),
    ...(varfuriBune ? [] : [t('motiv.varf-invalid')]),
    ...(vPeLinie ? [] : [t('motiv.v-pe-linie')]),
    // Profilul desenat are motivul lui (ADR 0304): primul rând greșit spune care.
    ...(rotundeBune ? [] : [((p) => (p?.formaScula === 'profil' ? mesajProfil(p) : t('motiv.rotunda')))(param[operatii.find((o, i) => !randuri[i]?.rotunda)?.cheie ?? ''])]),
    ...(decalariBune ? [] : ((p) => (p ? [mesajDecalare(p)] : []))(param[operatii.find((o, i) => !randuri[i]?.decalare)?.cheie ?? ''])),
    ...(canelurileBune ? [] : ((p) => (p ? [mesajCanelura(p)] : []))(param[operatii.find((o, i) => !randuri[i]?.canelura)?.cheie ?? ''])),
    ...(incrucisarileBune ? [] : ((p) => (p ? [mesajIncrucisari(p)] : []))(param[operatii.find((o, i) => !randuri[i]?.incrucisari)?.cheie ?? ''])),
    ...(peretiiBuni ? [] : ((p) => (p ? mesajePerete(p) : []))(param[operatii.find((o, i) => !randuri[i]?.perete)?.cheie ?? ''])),
    ...(perneleBune ? [] : ((p) => (p ? [t('motiv.perna-margine', { d: fmtFreza.format(citesteNumar(p.diametruScula) ?? 0) })] : []))(
      param[operatii.find((o, i) => !randuri[i]?.perna)?.cheie ?? ''])),
    ...(texturileBune ? [] : ((p) => (p ? mesajeTextura(p) : []))(param[operatii.find((o, i) => !randuri[i]?.textura)?.cheie ?? ''])),
    ...(funduriBune ? [] : [t('motiv.fund-plat-invalid', { n: MARGINI_OPERATIE.numarScula, diametru: fmtFreza.format(MARGINI_OPERATIE.diametru) })]),
    ...(resturiBune ? [] : [t('motiv.rest-invalid', { n: MARGINI_OPERATIE.numarScula })]),
    ...(strategiiBune ? [] : [t('motiv.strategie-invalida')]),
    ...(incrustatiiBune ? [] : [t('motiv.incrustatie-invalida', { max: fmtFreza.format(MARGINI_OPERATIE.margineDop) })]),
    ...(drepteBune ? [] : [t('motiv.incrustatie-dreapta-invalida', { max: fmtFreza.format(MARGINI_OPERATIE.margineDop) })]),
    ...(frezeDopBune ? [] : [t('motiv.freza-dop-invalida', { n: MARGINI_OPERATIE.numarScula, diametru: fmtFreza.format(MARGINI_OPERATIE.diametru) })]),
    ...(benziBune ? [] : [t('motiv.banda-invalida', { n: MARGINI_OPERATIE.numarScula })]),
    // Operațiile reliefului (felia 18.1↑d-4): prima greșeală, cu numele rândului.
    ...(reliefBun ? [] : ((f) => (f ? [`${f.descriere}: ${motiveRelief(f.cheie)[0]?.[0] ?? t('motiv.operatie-invalida')}`] : []))(
      finisari.find((x) => ((r) => !r || campuriReliefGresite(r).length > 0 || valoriRelief(r) === null)(paramRelief[x.cheie])))),
    ...(puntiDopBune ? [] : [t('motiv.punti-dop-invalide', { n: MARGINI_OPERATIE.urechi })]),
    ...(supracursaBuna ? [] : [t('motiv.supracursa-invalida', { max: fmtFreza.format(SUPRACURSA_MAXIMA) })]),
    ...(motivNumeFisier === null ? [] : [t(`export.nume-fisier.${motivNumeFisier}`, { max: LUNGIME_NUME })]),
    ...motiveAer,
    ...motiveProba,
    ...(intrariBune ? [] : [operatii.some((o, i) => !randuri[i]?.intrari && param[o.cheie]?.rampa)
      ? t('motiv.intrari-invalide-rampa', {
        minim: fmtFreza.format(MARGINI_OPERATIE.razaIntrareMinimaRampa), raza: fmtFreza.format(MARGINI_OPERATIE.razaIntrare),
      })
      : t('motiv.intrari-invalide', {
        minim: fmtFreza.format(MARGINI_OPERATIE.razaIntrareMinima), raza: fmtFreza.format(MARGINI_OPERATIE.razaIntrare),
      })]),
  ].join(' ');

  /**
   * Motivul fiecărei verificări greșite a unui rând, spus în grupul câmpului de reparat (ADR 0290): aceleași texte ca sub
   * butoane, fără celelalte rânduri.
   */
  const motivVerdict = (k: keyof VerdictRand, p: Rand): string | readonly string[] => {
    switch (k) {
      // Pe câmp (constatarea 15 a auditului, felia 28.8↑j): fiecare câmp greșit își spune marginile lui.
      case 'scula': return [
        ...campuriSculaGresite(p).map((c) => (c === 'numar' ? t('motiv.camp.scula-numar', { n: fmtMargine.format(MARGINI_OPERATIE.numarScula) })
          : c === 'diametru' ? t('motiv.camp.scula-diametru', { max: fmtMargine.format(MARGINI_OPERATIE.diametru) })
            : c === 'raza' ? t('motiv.camp.raza-colt', { max: ((d) => (d !== null ? fmtMargine.format(d / 2) : '–'))(citesteNumar(p.diametruScula)) })
              : t('motiv.camp.unghi-v', { min: fmtMargine.format(MARGINI_OPERATIE.unghiVMinim), max: fmtMargine.format(MARGINI_OPERATIE.unghiV) }))),
        // Turația, avansul și plonjarea scrise de mână (felia 28.8↑p): fiecare câmp greșit, cu marginile lui.
        // Una scrisă cu punct sau cu virgulă între mii (felia 28.9↑f) își spune forma bună, doar cifrele.
        // O viteză care arată a mii își spune ambele citiri, când amândouă sunt bune (felia 28.9↑f-2): „98,425” poate fi avansul dorit.
        // Doar citirile bune ale câmpului (28.9↑f-3): o citire cu mii peste plafon nu se propune.
        ...(p.origineScula === null ? campuriRegimGresite(p.regimMana) : []).map((c) => ((m) => (m === null
          ? t(`motiv.camp.${c}`, { max: fmtMargine.format(MARGINI_OPERATIE.regimFreza) })
          : m.zecimale === null ? t(`motiv.camp.${c}-mii`, { mii: m.mii ?? '' })
            : m.mii === null ? t(`motiv.camp.${c}-zecimale`, { scris: p.regimMana[c].trim(), zecimale: m.zecimale })
              : t(`motiv.camp.${c}-mii-sau`, { scris: p.regimMana[c].trim(), mii: m.mii, zecimale: m.zecimale })))(
          citiriMii(p.regimMana[c], limba === 'ro', c === 'turatie', MARGINI_OPERATIE.regimFreza))),
      ];
      case 'adancime': return t('motiv.camp.adancime', { max: fmtMargine.format(MARGINI_OPERATIE.adancime) });
      case 'pas': return t('motiv.camp.pas', { max: fmtMargine.format(MARGINI_OPERATIE.adancime) });
      case 'numar': case 'latime': case 'grosime': return t('motiv.urechi-invalide', {
        n: MARGINI_OPERATIE.urechi, latime: fmtFreza.format(MARGINI_OPERATIE.latimeUreche), grosime: fmtFreza.format(MARGINI_OPERATIE.grosimeUreche),
      });
      case 'rampa': return t('motiv.rampa-invalida', {
        minim: fmtFreza.format(MARGINI_OPERATIE.lungimeRampaMinima), lungime: fmtFreza.format(MARGINI_OPERATIE.lungimeRampa),
      });
      case 'intrari': return p.rampa
        ? t('motiv.intrari-invalide-rampa', { minim: fmtFreza.format(MARGINI_OPERATIE.razaIntrareMinimaRampa), raza: fmtFreza.format(MARGINI_OPERATIE.razaIntrare) })
        : t('motiv.intrari-invalide', { minim: fmtFreza.format(MARGINI_OPERATIE.razaIntrareMinima), raza: fmtFreza.format(MARGINI_OPERATIE.razaIntrare) });
      case 'pasLateral': return t('motiv.pas-lateral-invalid', { max: ((d) => (d !== null ? fmtFreza.format(d / 2) : '–'))(citesteNumar(p.diametruScula)) });
      case 'coborare': return t('motiv.coborare-invalida', {
        unghiMinim: fmtFreza.format(MARGINI_OPERATIE.unghiCoborareMinim), unghi: fmtFreza.format(MARGINI_OPERATIE.unghiCoborare),
        lungime: fmtFreza.format(MARGINI_OPERATIE.lungimeZigzagMinima), raza: fmtFreza.format(MARGINI_OPERATIE.razaEliceMinima),
      });
      case 'retragere': return t('motiv.retragere-invalida', { max: MARGINI_OPERATIE.retragereCompleta });
      case 'vcarve': return t('motiv.vcarve-freza');
      case 'varf': return t('motiv.varf-invalid');
      case 'vPeLinie': return t('motiv.v-pe-linie');
      case 'rotunda': {
        if (p.formaScula === 'profil') return mesajProfil(p);
        // Pe o parte, sub raza colțului (16.A↑e-6): motivul spune raza; altfel, unde merg formele rotunde.
        const rho = p.tip === 'profil' && p.latura !== 'pe-linie' ? razaColtRand(p) : null;
        return rho !== null ? t('motiv.rotunda-adancime', { raza: fmtFreza.format(rho) }) : t('motiv.rotunda');
      }
      case 'decalare': return mesajDecalare(p);
      case 'canelura': return mesajCanelura(p);
      case 'incrucisari': return mesajIncrucisari(p);
      // Peretele teșirii (felia 16.B↑d-4): fiecare câmp greșit, cu marginile lui.
      case 'perete': return mesajePerete(p);
      // Perna (felia 16.B↑e-6): marginea benzii, cu diametrul frezei.
      case 'perna': return t('motiv.perna-margine', { d: fmtFreza.format(citesteNumar(p.diametruScula) ?? 0) });
      // Textura (felia 17.A↑d): fiecare câmp greșit, cu marginile lui.
      case 'textura': return mesajeTextura(p);
      case 'fund': return t('motiv.fund-plat-invalid', { n: MARGINI_OPERATIE.numarScula, diametru: fmtFreza.format(MARGINI_OPERATIE.diametru) });
      case 'rest': return t('motiv.rest-invalid', { n: MARGINI_OPERATIE.numarScula });
      case 'strategie': return t('motiv.strategie-invalida');
      case 'incrustatie': return t('motiv.incrustatie-invalida', { max: fmtFreza.format(MARGINI_OPERATIE.margineDop) });
      case 'dreapta': return t('motiv.incrustatie-dreapta-invalida', { max: fmtFreza.format(MARGINI_OPERATIE.margineDop) });
      case 'frezaDop': return t('motiv.freza-dop-invalida', { n: MARGINI_OPERATIE.numarScula, diametru: fmtFreza.format(MARGINI_OPERATIE.diametru) });
      case 'banda': return t('motiv.banda-invalida', { n: MARGINI_OPERATIE.numarScula });
      case 'puntiDop': return t('motiv.punti-dop-invalide', { n: MARGINI_OPERATIE.urechi });
    }
  };
  /**
   * Greșelile unui rând, fiecare cu grupul în care se spune: verificările lui și, la Freza, un T al lui folosit cu altă freză.
   * Frezele de rest ale unui V-carve sunt ale fundului plat, deci se spun acolo.
   */
  const greseliRand = (cheie: string): Array<readonly [string, GrupExport, ReparatieT?]> => {
    if (paramRelief[cheie]) return motiveRelief(cheie);
    const p = param[cheie];
    if (!p) return [];
    const out: Array<readonly [string, GrupExport, ReparatieT?]> = [];
    const pune = (m: string, g: GrupExport, rep?: ReparatieT): void => {
      if (!out.some(([x, h]) => x === m && h === g)) out.push(rep ? [m, g, rep] : [m, g]);
    };
    for (const [k, g] of verdicteGresite(randBun(p))) {
      const m = motivVerdict(k, p);
      for (const x of typeof m === 'string' ? [m] : m) pune(x, k === 'rest' && p.tip === 'vcarve' ? 'fund' : g);
    }
    // Un T folosit cu două freze se spune la fiecare loc al rândului unde e scris: freza, fundul plat, dopul, banda, frezele de rest.
    if (conflict) {
      const m = t('motiv.scula-conflict', { numar: conflict[0], diametre: [...conflict[1].values()].join(', ') });
      const e = (x: string): boolean => citesteNumar(x) === conflict[0];
      const vc = p.tip === 'vcarve', dop = p.tip === 'buzunar' && p.incrustatieDreapta && p.frezaDop;
      // „Dă-i T{n}” (ADR 0291 §2a, felia 28.8↑j) pe prima freză a grupului cu numărul ciocnit.
      const rep = reparatiiT(cheie);
      const da = (g: GrupExport): ReparatieT | undefined => {
        const x = rep.get(g);
        return x ? { numar: x.numar, fa: () => { const q = param[cheie]; if (q) schimba(cheie, cuNumarT(q, x.unde, x.numar, text)); } } : undefined;
      };
      if (e(p.numarScula)) pune(m, 'freza', da('freza'));
      if (vc && p.fundPlat && (e(p.numarSculaFund) || p.restFund.some((r) => e(r.numar)))) pune(m, 'fund', da('fund'));
      if (p.tip === 'buzunar' && p.rest.some((r) => e(r.numar))) pune(m, 'rest', da('rest'));
      if (dop && (e(p.numarSculaDop) || p.restDop.some((r) => e(r.numar)))) pune(m, 'dop', da('dop'));
      if (vc && p.incrustatie && p.jurDop === 'banda' && p.decupareBanda && p.frezaBanda && e(p.numarSculaBanda)) pune(m, 'banda', da('banda'));
    }
    // Găurirea (ADR 0087): un cerc pe care freza scrisă nu-l poate găuri se spune lângă freză, înainte de clic (ADR 0291, felia
    // 28.8↑h; până acum, exportul îl refuza abia după clic, cu id-ul intern).
    for (const m of motiveGaura(cheie, p)) pune(m, 'freza');
    // Urechile față de foaie, adâncime și freză, și marginea dopului decupat (felia 28.9↑g-3), înainte de clic, în grupul lor.
    for (const m of motiveUrechi(dupaCheie.get(cheie), p)) pune(m, 'urechi');
    for (const m of motiveDop(p)) pune(m, 'dop');
    return out;
  };
  // Prima fișă cu o greșeală, în ordinea listei: „du-mă acolo” de lângă Exportă.
  const primaGresita: string | null = !supracursaBuna ? 'foaia' : !numeBun || !aerBun || !probaBuna ? 'masina' : ordine.find((k) => greseliRand(k).length > 0) ?? null;
  /** Tăietura unui rând, ca valoare a cartonașului ei (și poza ei, în listă). */
  const taieturaRand = (p: Rand): Latura | 'buzunar' | 'gaurire' | 'vcarve' | 'tesire' | 'textura' | 'incrustatie' | 'incrustatie-drept' =>
    p.tip === 'vcarve' ? (p.incrustatie ? 'incrustatie' : 'vcarve') : p.tip === 'buzunar' ? (p.incrustatieDreapta ? 'incrustatie-drept' : 'buzunar')
      : p.tip === 'gaurire' ? 'gaurire' : p.tip === 'tesire' ? 'tesire' : p.tip === 'textura' ? 'textura' : p.latura;
  /** Numele tăieturii unui rând, scurt, pentru listă (aceleași cuvinte ca în lista „Tăietura”). */
  const numeTaietura = (p: Rand): string => p.tip === 'buzunar' ? t(p.incrustatieDreapta ? 'export.latura.incrustatie-drept' : CHEI_LATURA.buzunar)
    : p.tip === 'gaurire' ? t('export.latura.gaurire') : p.tip === 'vcarve' ? t(p.incrustatie ? 'export.latura.incrustatie' : 'export.latura.vcarve')
      : p.tip === 'tesire' ? t('export.latura.tesire') : p.tip === 'textura' ? t('export.latura.textura') : t(CHEI_LATURA[p.latura]);
  const cuRezultat = stare?.ok === true;
  /**
   * Aduce fișa aleasă sus în panou. Cu `cum = 'titlu'` (un rând al listei, „Du-mă la …” al unui refuz), focusul trece pe titlul
   * fișei (28.8↑l, constatarea 13 a auditului), deci Tab merge apoi în fișa ei. Cu `cum = 'repara'` („Du-mă la …” al greșelilor),
   * aduce apoi în vedere prima greșeală a fișei (28.8↑h-2): grupul ei, de la titlu până la textul greșelii, dacă încape; altfel
   * câmpul greșit și textul; altfel textul, întreg. Focusul trece pe câmpul greșit, fără altă derulare. Capul fișei poate ieși
   * sus: greșeala de sub prima înălțime a panoului nu mai rămâne ascunsă. Fără `cum` (Rezultatul adus după export), focusul rămâne.
   */
  const du = (cheie: string, cum: 'titlu' | 'repara' | null = null): void => {
    const p = panou.current;
    const sel = cheie === 'foaia' || cheie === 'masina' || cheie === 'rezultatul' ? `[data-fisa="${cheie}"]` : `[data-fisa="op"][data-operatie="${CSS.escape(cheie)}"]`;
    // O fișă care își ține doar locul (28.8↑i) se randează întâi, ca derularea și greșeala să vadă fișa adevărată.
    if (p?.querySelector(`${sel}[data-gol]`)) flushSync(() => { setCurent(cheie); });
    const f = p?.querySelector<HTMLElement>(sel);
    if (!p || !f) return;
    p.scrollTop += f.getBoundingClientRect().top - p.getBoundingClientRect().top;
    setCurent(cheie);
    if (cum === 'titlu') f.querySelector<HTMLElement>(':scope > h3')?.focus({ preventScroll: true });
    if (cum !== 'repara') return;
    const RAU = '[aria-invalid="true"]:not(:disabled)';
    const g = [...f.querySelectorAll<HTMLElement>('[data-grup]')].find((x) => x.querySelector(`[data-greseala], ${RAU}`) !== null);
    const camp = (g ?? f).querySelector<HTMLElement>(RAU), text = (g ?? f).querySelector<HTMLElement>('[data-greseala]');
    // Un câmp greșit într-un rând strâns (valorile frezei scrise de mână, 28.8↑p): rândul se desface întâi, ca să se poată măsura.
    const strans = camp?.closest('details');
    if (strans && !strans.open) strans.open = true;
    const v = p.getBoundingClientRect(), m = 8, loc = v.height - 2 * m;
    const sus = (e: Element | null | undefined): number => e ? e.getBoundingClientRect().top : Infinity;
    const jos = (e: Element | null | undefined): number => e ? e.getBoundingClientRect().bottom : -Infinity;
    // Întinderile, de la cea mai largă: grupul (titlul, câmpul, textul), câmpul și textul, doar textul (sau doar câmpul).
    const titlu = g?.querySelector('h4');
    const intinderi: (readonly [number, number])[] = [
      [Math.min(sus(titlu), sus(camp), sus(text)), Math.max(jos(camp), jos(text))],
      [Math.min(sus(camp), sus(text)), Math.max(jos(camp), jos(text))],
      text ? [sus(text), jos(text)] : [sus(camp), jos(camp)],
    ];
    const [a, b] = intinderi.find(([x, y]) => Number.isFinite(x) && Number.isFinite(y) && y - x <= loc) ?? intinderi[2] ?? [NaN, NaN];
    if (Number.isFinite(a) && Number.isFinite(b)) {
      // Cât mai puțin: doar dacă întinderea iese jos (sau sus), iar sus are întâietate când nu încape.
      let d = b > v.bottom - m ? b - (v.bottom - m) : 0;
      if (a - d < v.top + m) d = a - (v.top + m);
      p.scrollTop += d;
    }
    camp?.focus({ preventScroll: true });
  };
  /**
   * Pe un proiect mare (28.8↑i), fișele de operații care ating panoul sau stau la cel mult o înălțime de panou de el se
   * randează; restul își țin locul. Înălțimea fiecărei fișe randate se ține minte, pentru locul ei.
   */
  const fereastra = (): void => {
    const p = panou.current;
    if (!p || toateFisele) return;
    const r = p.getBoundingClientRect();
    const aproape = new Set<string>();
    for (const f of p.querySelectorAll<HTMLElement>('[data-fisa="op"]')) {
      const cheie = f.dataset['operatie'] ?? '', b = f.getBoundingClientRect();
      if (f.dataset['gol'] === undefined) inaltimi.current.set(cheie, b.height);
      if (b.bottom >= r.top - r.height && b.top <= r.bottom + r.height) aproape.add(cheie);
    }
    if (aproape.size !== vazute.size || [...aproape].some((c) => !vazute.has(c))) setVazute(aproape);
  };
  /** Înălțimea locului unei fișe nerandate: cea măsurată, altfel media celor măsurate, altfel una obișnuită. */
  const inaltimeLoc = (cheie: string): number => {
    const h = inaltimi.current.get(cheie);
    if (h !== undefined) return h;
    const toate = [...inaltimi.current.values()];
    return toate.length > 0 ? toate.reduce((a, b) => a + b, 0) / toate.length : INALTIME_FISA;
  };
  useLayoutEffect(fereastra);
  useLayoutEffect(() => {
    actiuniAcum.current = {
      du: (c) => { du(c, 'titlu'); },
      muta: mutaRand,
      trage: setTras,
      lasa: (loc) => { if (tras !== null) mutaRand(ordine.indexOf(tras), loc); setTras(null); },
    };
  });
  /** Fișa de sus a panoului, cât derulează omul: e cea marcată în listă. */
  const urmareste = (): void => {
    const p = panou.current;
    if (!p) return;
    const sus = p.getBoundingClientRect().top + 40;
    let gasit: string | null = null;
    for (const f of p.querySelectorAll<HTMLElement>('[data-fisa]')) {
      if (f.getBoundingClientRect().top > sus) break;
      gasit = f.dataset['fisa'] === 'op' ? f.dataset['operatie'] ?? null : f.dataset['fisa'] ?? null;
    }
    if (gasit !== null && gasit !== curent) setCurent(gasit);
    fereastra();
  };
  /** Fișa cu focusul rămâne randată cât omul derulează departe de ea (28.8↑i). */
  const urmaresteFocusul = (ev: { readonly target: EventTarget }): void => {
    const f = ev.target instanceof Element ? ev.target.closest<HTMLElement>('[data-fisa="op"]') : null;
    const cheie = f?.dataset['operatie'] ?? null;
    if (!toateFisele && cheie !== cuFocus) setCuFocus(cheie);
  };
  /**
   * Câmpul sub maus sau cu focusul: explicația lui (titlul) ia locul celei a grupului, iar cota lui se aprinde în desen (28.8↑b);
   * un câmp fără titlu aprinde doar cota. Caseta explicației își ține înălțimea (`rezervaExplicatii`), deci fișa nu se mută.
   */
  const arata = (ev: { readonly target: EventTarget }): void => {
    const el = ev.target instanceof Element ? ev.target : null;
    const g = el?.closest<HTMLElement>('[data-grup]');
    const f = g?.closest<HTMLElement>('[data-fisa]');
    if (!el || !g || !f || el.closest('[data-desen]')) return;
    const cu = el.closest<HTMLElement>('[title]');
    const camp = el.closest<HTMLElement>('[data-camp]') ?? el.closest('label')?.querySelector<HTMLElement>('[data-camp]') ?? null;
    const loc = `${f.dataset['fisa'] === 'op' ? f.dataset['operatie'] ?? '' : f.dataset['fisa'] ?? ''}|${g.dataset['grup'] ?? ''}`;
    const text = cu && g.contains(cu) ? cu.getAttribute('title') ?? '' : '';
    const numeCamp = camp && g.contains(camp) ? camp.dataset['camp'] ?? '' : '';
    if (text === '' && numeCamp === '') return;
    if (activ?.loc !== loc || activ.text !== text || activ.camp !== numeCamp) setActiv({ loc, text, camp: numeCamp });
  };
  // După un export bun, Rezultatul vine sus (fișierul, avertismentele, rezumatul), o singură dată: simularea sosește mai târziu
  // și schimbă starea din nou, iar panoul nu sare iar sub mausul omului. Cu o confirmare cerută, omul rămâne jos.
  const cuRezultatInainte = useRef(false);
  useEffect(() => {
    if (cuRezultat && !cuRezultatInainte.current) du('rezultatul');
    cuRezultatInainte.current = cuRezultat;
  }, [cuRezultat]);
  // Caseta explicației fiecărui grup își ține înălțimea celui mai lung text al lui (al grupului sau al unui câmp): altfel, la
  // clic, focusul schimbă textul la apăsare, grupul își schimbă înălțimea, iar ce e dedesubt fuge de sub cursor înainte de ridicare.
  useLayoutEffect(() => { rezervaExplicatii(panou.current); legaDescrierile(panou.current); });
  // Grupul fișei unei operații (ADR 0290): explicația câmpului activ (sau a grupului) în stânga, unde vin desenele din 28.8↑b,
  // câmpurile și greșelile lui în dreapta.
  const grup = (id: GrupExport, fisa: string, corp: ReactNode, greseli: ReadonlyArray<string | Greseala> = [], desen?: (c: DesenComun) => ReactNode,
    text: CheieSimpla = `export.grup.${id}.text` as CheieSimpla): ReactNode => {
    const loc = `${fisa}|${id}`, aici = activ?.loc === loc ? activ : null, deschisa = deschise.has(loc);
    const explicatie = aici && aici.text !== '' ? aici.text : t(text);
    const idGrup = idDescriere(loc);
    // Titlul întâi, apoi explicația, apoi câmpurile (28.8↑l, constatarea 13): cititorul de ecran spune titlul înaintea explicației;
    // așezarea (explicația în stânga, titlul și câmpurile în dreapta) o face grila. Câmpurile sunt descrise de explicația întreagă
    // (copia ascunsă, și când pe ecran e prescurtată) și de greșelile grupului (`legaDescrierile`); se anunță singure doar greșelile.
    return (
      <div className="dx-grup" data-grup={id} key={id}>
        <h4>{t(`export.grup.${id}` as CheieSimpla)}</h4>
        <div className="dx-stanga">
          {desen && <figure className="dx-desen" data-desen>{desen({ f: (x) => fmtTrecere.format(x), fz: (x) => fmtFreza.format(x), aprins: aici && aici.camp !== '' ? [aici.camp] : [] })}</figure>}
          {/* Lungă, explicația se arată prescurtată, cu „Mai mult” sub ea (28.8↑k); butonul se vede doar într-un grup cu un text lung. */}
          <p className="dx-explicatie" data-explicatie data-implicit={t(text)}
            data-deschisa={deschisa ? '' : undefined}>
            {deschisa ? explicatie : textStrans(explicatie)}
          </p>
          <span id={`${idGrup}-e`} data-descriere hidden>{explicatie}</span>
          <ButonMaiMult deschis={deschisa} onComuta={() => { comutaExplicatia(loc); }} />
        </div>
        <div className="dx-campuri" data-campuri="">
          {corp}
          <div className="dx-greseli" data-greseli aria-live="polite">
            {greseli.map((g, i) => (typeof g === 'string' ? <p className="dx-greseala" data-greseala id={`${idGrup}-g${String(i)}`} key={g}>{g}</p>
              : <p className="dx-greseala" data-greseala id={`${idGrup}-g${String(i)}`} key={g.text}>{g.text}{g.buton && <> {g.buton}</>}</p>))}
          </div>
        </div>
      </div>
    );
  };
  // Ce îi trebuie fișei unei operații (ADR 0290, felia 28.8↑f-3): aceeași componentă o pot pune Clasicul și Pas cu pas.
  /** Rândul unei finisări în listă (ADR 0312 §7): ca celelalte, mutat cu mânerul sau cu săgețile; tragerea lasă rândul tras aici. */
  const randFinisare = (fin: FinisareExport, loc: number, poz: { readonly nr: number; readonly sus: boolean; readonly jos: boolean }, comuna?: { readonly afisata: string; readonly foaie: string }): ReactNode => (
    <RandListaFinisare key={comuna?.afisata ?? fin.cheie} fin={fin} {...((r) => (r ? { r } : {}))(paramRelief[fin.cheie])} gresit={motiveRelief(fin.cheie).length > 0}
      loc={loc} total={ordine.length} nr={poz.nr} sus={poz.sus} jos={poz.jos}
      mana={ordineMea !== null && !doarCitire} tras={tras} {...(comuna ? { afisata: comuna.afisata, comuna: comuna.foaie } : {})}
      curent={!comuna && curent === fin.cheie} f={(x) => fmtFreza.format(x)}
      onMuta={(de, la) => { mutaRand(de < 0 ? ordine.indexOf(tras ?? '') : de, la); }} onTrage={setTras} onDu={() => { du(fin.cheie, 'titlu'); }} />
  );
  /** Locul fiecărui rând în ordinea întreagă; numărul arătat și marginile mutării (cu „Toate foile”, în foaia lui). */
  const locDe = new Map(ordine.map((c, i) => [c, i] as const));
  const pozitie = (cheie: string, loc: number): { readonly nr: number; readonly n: number; readonly sus: boolean; readonly jos: boolean } => {
    const g = inGrupa.get(cheie) ?? { i: loc, n: ordine.length };
    return { nr: g.i + 1, n: g.n, sus: g.i > 0, jos: g.i < g.n - 1 };
  };
  const randLista = (cheie: string, loc: number): ReactNode => {
    const poz = pozitie(cheie, loc);
    // Rândul unei piese comune (felia 28.9↑g-5): al operației ei, cu foaia de început, unde stă fișa.
    const baza = cheieDeBaza(cheie);
    const comuna = baza === cheie ? undefined : dateToate?.foi[foaieDe.get(baza) ?? -1]?.nume ?? '';
    const fin = finisareDupaCheie.get(baza);
    if (fin) return randFinisare(fin, loc, poz, comuna === undefined ? undefined : { afisata: cheie, foaie: comuna });
    const o = dupaCheie.get(baza);
    const p = o ? param[o.cheie] : undefined;
    if (!o || !p) return null;
    return (
      <RandListaOp key={cheie} o={o} p={p} loc={loc} nr={poz.nr} sus={poz.sus} jos={poz.jos} mana={ordineMea !== null && !doarCitire}
        trasAici={tras === cheie} trasActiv={tras !== null} legat={legate.get(cheie)} gresit={greseliRand(o.cheie).length > 0}
        curent={comuna === undefined && curent === o.cheie} nume={numeTaietura(p)} latura={taieturaRand(p)} a={actiuniLista} limba={limba}
        {...(comuna !== undefined ? { afisata: cheie, comuna } : {})} />
    );
  };
  const fisa = (cheie: string, loc: number): ReactNode => {
    // Fișa unui rând comun (felia 28.9↑g-5) e una, pe foaia de început.
    if (cheieDeBaza(cheie) !== cheie) return null;
    const poz = pozitie(cheie, loc);
    const fin = finisareDupaCheie.get(cheie);
    if (fin) {
      const r = paramRelief[cheie];
      return r ? <FisaFinisare key={cheie} fin={fin} r={r} loc={poz.nr - 1} total={poz.n} c={contextRelief} greseli={motiveRelief(cheie)}
        gresite={gresiteRelief(cheie)} ciocnit={conflict !== undefined && citesteNumar(r.numarScula) === conflict[0]}
        onSchimba={(p) => { schimbaRelief(cheie, p); }} /> : null;
    }
    if (randata(cheie, loc)) return <FisaOperatie key={cheie} cheie={cheie} loc={poz.nr - 1} total={poz.n} c={contextFisa} />;
    // Locul unei fișe nerandate (28.8↑i): titlul și înălțimea ei, ca derularea și lista s-o găsească.
    return (
      <section className="dx-fisa" data-fisa="op" data-operatie={cheie} data-gol="" key={cheie} style={{ height: inaltimeLoc(cheie) }}>
        <h3 tabIndex={-1}>{dupaCheie.get(cheie)?.descriere}</h3>
      </section>
    );
  };
  /**
   * Ce spune capul unei foi, sub nume (28.8↑q): operațiile pieselor puse întâi pe foi de dinainte (rândurile lor stau acolo,
   * iar în „A mea” se taie înaintea celor de aici) și foaia fără piese.
   */
  const notaFoii = (f: FoaieFereastra, unde: 'lista' | 'fise', conflict = false): ReactNode => {
    const texte = [
      ...f.comune.map((c) => t(ordineMea !== null ? 'export.foi.comune.a-mea' : 'export.foi.comune', { n: c.operatii, foaie: c.foaie })),
      ...(f.goala ? [t('export.foi.goala')] : []),
      // Foaia nu se poate tăia în ordinea arătată (felia 28.9↑g-5): spus pe capul ei, iar riscul cere bifa.
      ...(conflict ? [t('export.foi.conflict')] : []),
    ];
    return texte.length === 0 ? null : <span className="nota" data-nota-foaie={unde}>{texte.join(' ')}</span>;
  };
  // Ce îi trebuie fișei unei operații a reliefului (felia 18.1↑d-4): grupul comun, formatul, creasta; din 18.1↑d-5, freza din
  // „Frezele mele” (lista, nota, „Ia valorile noi”, „Pune-o înapoi”), ca la celelalte rânduri.
  const contextRelief: ContextFisaRelief = {
    doarCitire, grup, f: (x) => fmtFreza.format(x), creasta, fmtFreza, frezeRelief, bibliotecaToata, alege: alegeFrezaRelief,
    ia: (cheie, f) => { const r = paramRelief[cheie]; if (r) schimbaRelief(cheie, cuValorileNoiRelief(r, f, text)); },
    iaToate: iaValorileNoiPeToate, peToate: peToateLa, inapoi: inapoiRelief,
  };
  const contextFisa: ContextFisa = {
    dupaCheie, param: paramVazut, doarCitire, schimba, randBun, greseliRand, conflict, hartie: hartieRandului, taieturaRand,
    text, fmtFreza, fmtTrecere, supracursaCitita, cuSupracursa, onAlegeUrechi, onAlegeIncrucisari, frezeRest, grup, frezeOferite, alegeFreza,
    bibliotecaToata, iaValorileNoi, iaValorileNoiPeToate, inapoi: inapoiLa, peToate: peToateLa,
  };
  // Fișa de lucru (ADR 0293, felia 28.8↑u): ce spune fereastra despre fiecare rând (numele, freza, adâncimea pe care o taie
  // lucrarea), unite cu rezumatul jobului după cheie; foaia (mărimea, desenul) o cere aplicația abia la clic.
  const dateFisa = (): ReadonlyMap<string, DateOperatieFisa> => {
    // Diametrul scris ca în tabelul frezelor (M8), nu cum l-a tastat omul.
    const diametru = (x: string): string => { const v = citesteNumar(x); return v === null ? '—' : fmtFreza.format(v); };
    const m = new Map<string, DateOperatieFisa>();
    for (const o of operatii) {
      const p = param[o.cheie];
      if (p) m.set(o.cheie, { nume: o.descriere, freza: `T${sau(p.numarScula)} Ø${diametru(p.diametruScula)}`, adancime: hartieRandului(o.cheie, p).adancime });
    }
    for (const f of finisari) {
      const r = paramRelief[f.cheie];
      if (r) m.set(f.cheie, { nume: f.descriere, freza: `T${sau(r.numarScula)} Ø${diametru(r.diametruScula)}`, adancime: citesteNumar(r.adancime) });
    }
    return m;
  };
  /** Dopurile din starea exportului (câte un rând pe fișier), strânse pe dop, în ordinea lor (fișa de lucru, felia 28.8↑z). */
  const dopuriFisa = (fisiere: NonNullable<Extract<StareExport, { ok: true }>['dopuri']>): DopPentruFisa[] => {
    const pe = new Map<number, { semifabricat: DopPentruFisa['semifabricat']; rezumat: RezumatJob; fisiere: { nume: string; sha256: string }[]; cutii: (Cutie | undefined)[] }>();
    for (const f of fisiere) {
      const d = pe.get(f.dop) ?? { semifabricat: { latime: f.latime, inaltime: f.inaltime, grosimeMinima: f.grosimeMinima, ...(f.exacta ? { exacta: true as const } : {}) }, rezumat: f.rezumat, fisiere: [], cutii: [] };
      d.fisiere.push({ nume: f.nume, sha256: f.sha256 });
      d.cutii.push(f.cutie ?? undefined);
      pe.set(f.dop, d);
    }
    return [...pe.entries()].sort(([a], [b]) => a - b).map(([, { cutii, ...d }]) => {
      const cutie = unesteCutii(cutii);
      return { ...d, ...(cutie ? { cutie } : {}) };
    });
  };
  /** Foaia unei pagini (mărimea, desenul): fără ea (desenul n-a ieșit), pagina rămâne, fără mărime și fără desen. */
  const foaiePagina = async (id?: string): Promise<FoaieTipar | null> => {
    try {
      return foaieTipar ? await foaieTipar(id) : null;
    } catch {
      return null;
    }
  };
  const tipareste = async (): Promise<void> => {
    if (!stare?.ok || !stare.rezumat.ok) return;
    // Cu „Toate foile” (ADR 0293 2b, felia 28.8↑y), o pagină pe foaia din arhivă, fiecare cu rezumatul și desenul ei; altfel una,
    // a foii exportate, cu fișierele descărcate, fiecare cu amprenta lui. După foaie, paginile dopurilor ei (felia 28.8↑z).
    const operatiiFisa = dateFisa();
    const pagini: readonly PaginaFisa[] = stare.foi ? paginiFisa({ operatii: operatiiFisa, foi: stare.foi }) : [(() => {
      const fisa = fisaLucru({
        rezumat: stare.rezumat, operatii: operatiiFisa,
        fisiere: stare.fisiere && stare.fisiere.length > 0 ? stare.fisiere : [{ nume: stare.nume ?? '', sha256: stare.sha256 }],
      });
      return { ...(foaie === undefined ? {} : { numeFoaie: foaie }), identice: [], fisiere: fisa.fisiere, fisa, ...(stare.cutie ? { cutie: stare.cutie } : {}) };
    })(), ...paginiDopuri({ operatii: operatiiFisa, dopuri: dopuriFisa(stare.dopuri ?? []), ...(foaie === undefined ? {} : { numeFoaie: foaie }) })];
    // Paginile dopurilor n-au foaie (semifabricatul lor stă în pagină), deci nici desen.
    setTipar(await Promise.all(pagini.map(async (p) => ({ ...p, foaie: p.dop ? null : await foaiePagina(p.idFoaie) }))));
  };
  const fisaDeTiparit = tipar && stare?.ok ? (
    <FisaLucruTipar
      pagini={tipar}
      origine={t('export.fisa-lucru.origine', { colt: t(CHEI_COLT[origine]) })}
      z0={t(z0 === 'sus' ? 'export.lista.z0.sus' : 'export.lista.z0.jos')}
      masina={t('export.fisa-lucru.masina', { post: postAles?.nume ?? post, unitati: unitati === 'inch' ? 'inch' : 'mm' })}
      zSigur={citesteNumar(aer.zSigur)} probaAer={stare?.ok ? probaExportata : null} limba={limba} onGata={() => { setTipar(null); }} />
  ) : null;
  return (
    <div className="dialog" role="dialog" aria-modal="true" aria-labelledby="export-titlu" ref={radacina}
      onPointerDown={(e) => { apasatAfara.current = e.target === e.currentTarget; }}
      onPointerUp={(e) => { ridicatAfara.current = e.target === e.currentTarget; }}
      onClick={(e) => {
        const afara = apasatAfara.current && ridicatAfara.current && e.target === e.currentTarget;
        apasatAfara.current = false;
        ridicatAfara.current = false;
        if (afara) onInchide();
      }}>
      <div className="dialog-cutie dialog-export" ref={cutie} tabIndex={-1}>
        <div className="dx-cap">
        <h2 id="export-titlu">{formatVectori !== null
          ? (foaie === undefined ? t('export.titlu.vectori', { format: t(`export.format.${formatVectori}`) })
            : t('export.titlu.vectori.foaie', { format: t(`export.format.${formatVectori}`), foaie }))
          : foaie === undefined ? t('export.titlu', { post: postAles?.nume ?? '' })
            : t('export.titlu.foaie', { post: postAles?.nume ?? '', foaie: toate ? t('export.foi.toate', { n: foi ?? 0 }) : foaie })}</h2>
        {/* Formatul (ADR 0294): G-code sau vectorii foii active, aleși aici, nu din alt buton al barei. */}
        {vectori && (
          <div className="dx-carduri dx-formate" data-carduri="" data-formate="" role="group" aria-label={t('export.format')}>
            {FORMATE_EXPORT.map((f) => (
              <button key={f} type="button" className="dx-card" data-card={f} data-format={f} aria-pressed={format === f}
                onClick={() => { onFormat?.(f); }}>
                <span>{t(`export.format.${f}`)}</span>
              </button>
            ))}
          </div>
        )}
        </div>
        {formatVectori !== null && vectori ? vectori(formatVectori) : gcodeOprit !== undefined ? (
          <>
            <div className="dx-oprit" data-testid="export-gcode-oprit">
              <p role="status" className="avertisment">{t('export.gcode.oprit', { motiv: gcodeOprit })}</p>
              {onAbonament ? <button type="button" data-testid="export-abonament" onClick={onAbonament}>{t('export.gcode.abonament')}</button> : null}
            </div>
            <div className="dx-jos">
              <div className="butoane"><button type="button" onClick={onInchide}>{t('export.inchide')}</button></div>
            </div>
          </>
        ) : (<>
        <div className="dx-corp">
          <nav className="dx-lista" data-lista aria-label={t('export.lista')}>
            <span className="dx-sectiune">{t('export.lista.inainte')}</span>
            <button type="button" className="dx-nav" data-nav="foaia" aria-current={curent === 'foaia'} data-gresit={supracursaBuna ? undefined : ''}
              onClick={() => { du('foaia', 'titlu'); }}>
              <span className="dx-nume" data-parte="nume">{t('export.fisa.foaia')}</span>
              <span className="dx-meta" data-parte="meta">{t(CHEI_COLT[origine])} · {t(z0 === 'sus' ? 'export.lista.z0.sus' : 'export.lista.z0.jos')}</span>
            </button>
            <button type="button" className="dx-nav" data-nav="masina" aria-current={curent === 'masina'} data-gresit={numeBun && aerBun && probaBuna ? undefined : ''} onClick={() => { du('masina', 'titlu'); }}>
              <span className="dx-nume" data-parte="nume">{t('export.fisa.masina')}</span>
              <span className="dx-meta" data-parte="meta">{postAles?.nume ?? ''} · {unitati === 'inch' ? 'inch' : 'mm'}</span>
            </button>
            <span className="dx-sectiune">{t('export.lista.operatii')}</span>
        <div className="ordine-taierii" data-testid="ordine-taierii">
          <span className="eticheta">{t('export.ordine')}</span>
          <div role="group" aria-label={t('export.ordine')}>
            <button type="button" aria-pressed={ordineMea === null} data-ordine="automata" disabled={doarCitire} onClick={() => { alegeOrdine(false); }}>
              {t('export.ordine.automata')}
            </button>
            <button type="button" aria-pressed={ordineMea !== null} data-ordine="a-mea" disabled={doarCitire} onClick={() => { alegeOrdine(true); }}>
              {t('export.ordine.a-mea')}
            </button>
          </div>
          <span className="nota"><TextScurt text={t(ordineMea === null ? 'export.ordine.nota.automata' : dateToate ? 'export.ordine.nota.a-mea.toate' : 'export.ordine.nota.a-mea')} /></span>
          {/* Bugetul cuprinderilor (felia 28.9↑g-7): pe o foaie cu foarte multe forme, riscurile ordinii omului pot lipsi. */}
          {ordineMea !== null && (dateToate ? dateToate.foi.some((f) => f.cuprindereIncompleta === true) : cuprindereIncompleta) && (
            <span className="nota" data-nota="cuprindere-incompleta">{t('export.ordine.cuprindere')}</span>
          )}
          {ordineMea !== null && (
            <button type="button" data-ordine="inapoi" disabled={doarCitire} onClick={() => { alegeOrdine(false); }}>{t('export.ordine.inapoi')}</button>
          )}
        </div>
            {dateToate
              ? dateToate.foi.map((f, k) => (
                <Fragment key={f.id}>
                  <div className="dx-foaie-lista" data-foaie-lista={f.id} {...(conflicte.has(k) ? { 'data-conflict': '' } : {})}>
                    <span className="dx-foaie-nume">{f.nume}</span>
                    {notaFoii(f, 'lista', conflicte.has(k))}
                  </div>
                  {(grupe[k] ?? []).map((cheie) => randLista(cheie, locDe.get(cheie) ?? 0))}
                </Fragment>
              ))
              : ordine.map((cheie, loc) => randLista(cheie, loc))}
            {cuRezultat && (
              <button type="button" className="dx-nav" data-nav="rezultatul" aria-current={curent === 'rezultatul'}
                data-avertisment={stare?.ok && stare.avertismente.length > 0 ? '' : undefined} onClick={() => { du('rezultatul', 'titlu'); }}>
                <span className="dx-nume" data-parte="nume">{t('export.fisa.rezultatul')}</span>
                {stare?.ok && (
                  <span className="dx-meta" data-parte="meta">{[
                    ...(stare.rezumat.ok ? [durata(stare.rezumat.total.secunde, limba)] : []),
                    ...(stare.avertismente.length > 0 ? [t('export.rezultat.meta.avertismente', { n: stare.avertismente.length })] : []),
                  ].join(' · ')}</span>
                )}
              </button>
            )}
          </nav>
          <div className="dx-fise" data-fise ref={panou} onScroll={urmareste} onFocus={(e) => { arata(e); urmaresteFocusul(e); }}
            onBlur={(e) => { if (cuFocus !== null && !(e.relatedTarget instanceof Node && e.currentTarget.contains(e.relatedTarget))) setCuFocus(null); }}
            onPointerOver={arata}>
            <section className="dx-fisa" data-fisa="foaia">
              <h3 tabIndex={-1}>{t('export.fisa.foaia')}</h3>
              {(foi ?? 0) > 1 && grup('foi', 'foaia', <div className="dx-rand">
        {(foi ?? 0) > 1 && (
          <div className="ordine-taierii" data-testid="export-foi-alegere">
            <span className="eticheta">{t('export.foi')}</span>
            <div className="dx-carduri mari" data-carduri="" role="group" aria-label={t('export.foi')}>
              <button type="button" className="dx-card" data-card="activa" aria-pressed={!toate} data-foi="activa" onClick={() => { alegeToate(false); }}>
                <Poza k="foi.activa" /><span>{t('export.foi.activa')}</span>
              </button>
              <button type="button" className="dx-card" data-card="toate" aria-pressed={toate} data-foi="toate" onClick={() => { alegeToate(true); }}>
                <Poza k="foi.toate" /><span>{t('export.foi.toate', { n: foi ?? 0 })}</span>
              </button>
            </div>
            {toate && <span className="nota" data-testid="export-foi-nota">{t('export.foi.nota')}</span>}
          </div>
        )}
              </div>)}
              {grup('origine', 'foaia', <div className="dx-rand">
          <label>
            {t('export.origine')}
            <select value={origine} data-camp="origine" onChange={(e) => { schimbat(); setOrigine(e.target.value as (typeof ORIGINI)[number]); }}>
              {ORIGINI.map((c) => <option key={c} value={c}>{t(CHEI_COLT[c])}</option>)}
            </select>
          </label>
              </div>, [], () => <DesenColt colt={origine} nume={t(CHEI_COLT[origine])} onColt={(c) => { schimbat(); setOrigine(c); }} />)}
              {grup('z0', 'foaia', <div className="dx-rand">
          <label>
            {t('export.z0')}
            <select value={z0} data-camp="z0" onChange={(e) => { schimbat(); setZ0(e.target.value === 'jos' ? 'jos' : 'sus'); }}>
              <option value="sus">{t('export.z0.sus')}</option>
              <option value="jos">{t('export.z0.jos')}</option>
            </select>
          </label>
          {/* Supracursa (ADR 0176): nu scrie în document, deci rămâne deschisă și când fila doar citește. */}
          <label title={t('export.supracursa.titlu', { max: fmtFreza.format(SUPRACURSA_MAXIMA) })}>
            {t('export.supracursa')}
            <input type="text" inputMode="decimal" value={supracursa} data-camp="supracursa" aria-invalid={!supracursaBuna}
              onChange={(e) => { schimbat(); onSupracursa(e.target.value); }} />
          </label>
          {/*
            Bifa tăieturilor cât foaia (ADR 0177), implicit pusă; doar cu o supracursă peste 0 (28.8↑k, constatarea 11 a auditului:
            fără ea nu schimbă nimic, iar „bifată și oprită” nu spunea dacă e pornită). Alegerea omului rămâne ținută.
          */}
          {cuSupracursa && (
          <label className="alegere bifa-supracursa" title={t('export.supracursa.prin-foaie.titlu')}>
            <input type="checkbox" checked={prinFoaie} data-camp="supracursa-prin-foaie"
              onChange={(e) => { schimbat(); onPrinFoaie(e.target.checked); }} />
            {t('export.supracursa.prin-foaie')}
          </label>
          )}
              </div>, supracursaBuna ? [] : [t('motiv.supracursa-invalida', { max: fmtFreza.format(SUPRACURSA_MAXIMA) })],
              (c) => <DesenZ0 c={c} z0={z0} supracursa={supracursaBuna ? supracursaCitita : null} prinFoaie={cuSupracursa && prinFoaie}
                gaura={gauraIncrustatie} />)}
            </section>
            <section className="dx-fisa" data-fisa="masina">
              <h3 tabIndex={-1}>{t('export.fisa.masina')}</h3>
              {/* „Mașina mea” (ADR 0295): valorile fișei, ținute pentru toate proiectele, în browser (și în Setări › Mașina mea); cu
                  contul deschis, și în cont (felia 28.9↑e). */}
              <p className="nota" data-nota="masina-mea">{t(masinaInCont ? 'export.masina-mea.nota-cont' : 'export.masina-mea.nota')}</p>
              {grup('post', 'masina', <div className="dx-rand">
          <label title={t('export.post.titlu')}>
            {t('export.post')}
            <select value={post} data-camp="post" onChange={(e) => {
              const id = POSTURI_EXPORT.find((x) => x.id === e.target.value)?.id;
              if (id) { schimbat(); setPost(id); }
            }}>
              {POSTURI_EXPORT.map((x) => <option key={x.id} value={x.id}>{x.nume}</option>)}
            </select>
          </label>
        {postAles && !postAles.probat && (
          <p className="nota" data-testid="post-documentat">{t('export.post.documentat', { nume: postAles.nume })}</p>
        )}
        {postAles && !postAles.sender && (
          <p className="nota" data-testid="post-descarcat">{t('export.post.descarcat', { nume: postAles.nume })}</p>
        )}
        {postAles && postAles.setari.length > 0 && (
          <p className="nota" data-testid="post-setari">{t('export.post.setari', { setari: postAles.setari.join('; ') })}</p>
        )}
        {banca !== undefined && postAles && (postAles.banca
          ? <p className="nota" data-nota="banca">{t('export.banca.nota', { n: banca })}</p>
          : <p className="avertisment" data-nota="banca-post">{t('export.banca.post', { nume: postAles.nume })}</p>)}
        {planB !== undefined && (planB === 'gresita'
          ? <p className="avertisment" data-nota="banca-gresita">{t('export.banca.gresita')}</p>
          : <p className="nota" data-nota="banca-plan">{textPlanBanca(planB)}</p>)}
              </div>)}
              {grup('unitati', 'masina', <div className="dx-rand">
          <Cartonase data-camp="unitati" poze="unitati" eticheta={t('export.unitati')} nume="unitati" valoare={unitati}
            variante={[{ v: 'mm', text: t('export.unitati.mm') }, ...(postAles?.inch !== false ? [{ v: 'inch' as const, text: t('export.unitati.inch') }] : [])]}
            onAlege={(v) => { schimbat(); setUnitati(v); }} />
              </div>)}
              {grup('fisier', 'masina', <div className="dx-rand">
          <label title={t('export.nume-fisier.titlu')}>
            {t('export.nume-fisier')}
            <input type="text" value={numeScurt ? '' : numeFisier} data-camp="nume-fisier" aria-invalid={!numeBun} disabled={numeScurt}
              spellCheck={false} autoComplete="off" onChange={(e) => { schimbat(); setNumeAles(e.target.value); }} />
          </label>
          <span className="nota-camp" data-nume-rezultat>{numeScurt
            ? notaNumeScurt(postAles?.nume ?? '', (postAles?.extensie ?? 'nc').toUpperCase())
            : t('export.nume-fisier.rezultat', { nume: toate ? `${numeFisier}-foile.zip` : scule.size > 1 && strategie === 'fisiere-separate'
              ? `${numeFisier}-1-T….${postAles?.extensie ?? 'nc'}` : `${numeFisier}.${postAles?.extensie ?? 'nc'}` })}</span>
              </div>, motivNumeFisier === null ? [] : [t(`export.nume-fisier.${motivNumeFisier}`, { max: LUNGIME_NUME })])}
              {scule.size > 1 && grup('schimbare', 'masina', <div className="dx-rand">
          {scule.size > 1 && (
            <Cartonase<StrategieScula> data-camp="strategie" poze="strategie" eticheta={t('export.strategie')} nume="strategie-masina" valoare={strategie} mari
              titlu={t('export.strategie.titlu')} variante={(postAles?.strategii ?? []).map((x) => ({ v: x, text: t(`export.strategie.${x}` as CheieSimpla) }))}
              onAlege={(v) => { schimbat(); setStrategie(v); }} />
          )}
              </div>)}
              {/*
                Z-ul sigur și parcarea (ADR 0291 §3, felia 28.8↑p): setări ale aplicației, ca supracursa; nu scriu în document, deci rămân
                deschise și când fila doar citește.
              */}
              {grup('aer', 'masina', <div className="dx-coloana">
          <div className="dx-rand">
          <label title={t('export.z-sigur.titlu', { min: fmtMargine.format(Z_SIGUR_MINIM), max: fmtMargine.format(Z_SIGUR_MAXIM) })}>
            {t('export.z-sigur')}
            <input type="text" inputMode="decimal" value={aer.zSigur} data-camp="z-sigur" aria-invalid={aerRau.includes('z-sigur')} disabled={!onAer}
              onChange={(e) => { schimbat(); onAer?.({ ...aer, zSigur: e.target.value }); }} />
          </label>
          </div>
          <Cartonase<SetariAer['parcare']> data-camp="parcare" poze="parcare" eticheta={t('export.parcare')} nume="parcare" valoare={aer.parcare}
            oprit={!onAer} titlu={t('export.parcare.titlu')} onAlege={(v) => { schimbat(); onAer?.({ ...aer, parcare: v }); }}
            variante={[
              { v: 'nu', text: t('export.parcare.nu'), nota: t('export.parcare.nu.nota') },
              { v: 'origine', text: t('export.parcare.origine'), nota: t('export.parcare.origine.nota') },
              { v: 'punct', text: t('export.parcare.punct'), nota: t('export.parcare.punct.nota') },
            ]} />
          {aer.parcare === 'punct' && (
          <div className="dx-rand">
            <label title={t('export.parcare.punct.titlu', { max: fmtMargine.format(PARCARE_MAXIMA) })}>
              {t('export.parcare.x')}
              <input type="text" inputMode="decimal" value={aer.x} data-camp="parcare-x" aria-invalid={aerRau.includes('parcare-x')} disabled={!onAer}
                onChange={(e) => { schimbat(); onAer?.({ ...aer, x: e.target.value }); }} />
            </label>
            <label title={t('export.parcare.punct.titlu', { max: fmtMargine.format(PARCARE_MAXIMA) })}>
              {t('export.parcare.y')}
              <input type="text" inputMode="decimal" value={aer.y} data-camp="parcare-y" aria-invalid={aerRau.includes('parcare-y')} disabled={!onAer}
                onChange={(e) => { schimbat(); onAer?.({ ...aer, y: e.target.value }); }} />
            </label>
          </div>
          )}
              </div>, motiveAer)}
              {/*
                Proba în aer (ADR 0297, S3; felia 28.9↑s-3): a ferestrei deschise, nu a documentului, deci deschisă și când fila doar
                citește. Pe un controler fără comentarii, oprită: antetul n-ar putea spune că programul nu taie.
              */}
              {grup('proba', 'masina', <div className="dx-coloana">
          <label title={t('export.proba-aer.titlu')}>
            <input type="checkbox" checked={probaCeruta} data-camp="proba-aer" disabled={!probaPosibila}
              onChange={(e) => { schimbat(); setProbaPornita(e.target.checked); }} />
            {t('export.proba-aer')}
          </label>
          {probaCeruta && (
          <div className="dx-rand">
            <label title={t('export.proba-aer.mm.titlu', { min: fmtMargine.format(PROBA_AER_MINIMA), max: fmtMargine.format(PROBA_AER_MAXIMA) })}>
              {t('export.proba-aer.mm')}
              <input type="text" inputMode="decimal" value={probaMm} data-camp="proba-aer-mm" aria-invalid={!probaBuna}
                onChange={(e) => { schimbat(); setProbaMm(e.target.value); }} />
            </label>
          </div>
          )}
          {probaCeruta && probaBuna && (
            <p className="nota" data-nota="proba-aer">{t('export.proba-aer.nota', { mm: textNumar(citesteNumar(probaMm) ?? PROBA_AER_IMPLICITA, limba === 'ro') })}</p>
          )}
          {!probaPosibila && postAles && (
            <p className="nota" data-nota="proba-fara-comentarii">{t('export.proba-aer.fara-comentarii', { post: postAles.nume })}</p>
          )}
              </div>, motiveProba)}
              {/* Ordinea pieselor (ADR 0297, S1; felia 28.9↑s-1): o setare a mașinii, ca Z-ul sigur; deschisă și când fila doar citește. */}
              {grup('drum', 'masina', <div className="dx-coloana">
          <label title={t('export.drum-scurt.titlu')}>
            <input type="checkbox" checked={drumScurt && postAles?.comentarii !== false} data-camp="drum-scurt"
              disabled={!onDrumScurt || postAles?.comentarii === false}
              onChange={(e) => { schimbat(); onDrumScurt?.(e.target.checked); }} />
            {t('export.drum-scurt')}
          </label>
          {/* Felia 28.9↑s-6: programul își spune drumul scurt în antet; pe un controler fără comentarii nu se aplică, iar alegerea
              ținută rămâne pentru celelalte posturi. */}
          {postAles?.comentarii === false && (
            <p className="nota" data-nota="drum-fara-comentarii">{t('export.drum-scurt.fara-comentarii', { post: postAles.nume })}</p>
          )}
              </div>)}
              {grup('setari', 'masina', <div className="dx-coloana">
        <p className="nota">{t('export.regim')}</p>
        <details className="setari-masina">
          <summary>{t('export.setari.titlu')}</summary>
          <p className="nota">{t('export.setari.nota')}</p>
          <textarea value={setariMasina} data-camp="setari-masina" aria-label={t('export.setari.camp')} rows={4} spellCheck={false}
            onChange={(e) => {
              onSetariMasina(e.target.value);
              schimbat();
            }} />
        </details>
              </div>)}
            </section>
            {dateToate
              ? dateToate.foi.map((f, k) => (
                <Fragment key={f.id}>
                  <div className="dx-foaie-fise" data-foaie-fise={f.id}>
                    <h3>{f.nume}</h3>
                    {notaFoii(f, 'fise')}
                  </div>
                  {(grupe[k] ?? []).map((cheie) => fisa(cheie, locDe.get(cheie) ?? 0))}
                </Fragment>
              ))
              : ordine.map((cheie, loc) => fisa(cheie, loc))}
            {cuRezultat && (
              <section className="dx-fisa" data-fisa="rezultatul">
                <h3 tabIndex={-1}>{t('export.fisa.rezultatul')}</h3>
                {/* Proba în aer (ADR 0297, S3): întâi de toate, ca fișierul probei să nu fie luat drept cel de tăiat. */}
                {stare?.ok && probaExportata !== null && (
                  <p className="avertisment" data-rezultat="proba-aer">{t('export.rezultat.proba-aer', { mm: textNumar(probaExportata, limba === 'ro') })}</p>
                )}
                {/* Întâi ce e de văzut înaintea tăierii, apoi fișierele, timpul și simularea (ADR 0290, felia 28.8↑f-2). */}
                {stare?.ok && (stare.avertismente.length > 0 || (undeTine.length > 0 && !doarCitire)) && (
                  <div className="dx-rez" data-rezultat="avertismente">
                    <h4>{t('export.rezultat.avertismente')}</h4>
                    {stare.avertismente.length > 0 && (
                      <ul className="avertisment" data-testid="export-avertismente">
                        {/* Ca refuzurile (28.9↑h-2, R6): numele elementelor în locul id-urilor, cu „Du-mă la …” la operația primului. */}
                        {avertismentePeInteles(stare.avertismente, stare.traduse ?? [], stare.foi?.foi.flatMap((f) => [f.nume, ...f.identice]) ?? []).map((a, k) => (
                          <li key={stare.avertismente[k]}>
                            {t('export.avertisment', { text: a.text })}
                            {a.cheie !== null && (
                              <button type="button" className="dx-du" data-du-avertisment={a.cheie} onClick={() => { du(a.cheie!, 'titlu'); }}>
                                {t('export.du', { nume: numeOperatie(a.cheie) ?? a.cheie })}
                              </button>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                    {undeTine.length > 0 && !doarCitire && (
                      <div className="butoane">
                        <button type="button" data-buton="unde-tine" title={t('export.urechi.undeTine.titlu')} onClick={puneUndeTine}>{t('export.urechi.undeTine')}</button>
                      </div>
                    )}
                  </div>
                )}
                {stare?.ok && stare.ocolite && stare.ocolite.length > 0 && (
                  <div className="dx-rez" data-rezultat="ocolite">
                    <h4>{t('export.rezultat.ocolite')}</h4>
                    <p>{t('export.ocolit.ce')}</p>
                    <ul>
                      {stare.ocolite.map((l) => (
                        <li key={`${l.numar}|${l.operatie ?? ''}|${l.element ?? ''}`} data-ocolit={l.operatie ?? ''} data-ridicare={l.ridicare}>
                          {t(l.lungime > 0 ? 'export.ocolit.rand' : 'export.ocolit.loc', {
                            unde: (l.operatie !== undefined ? numeOperatie(l.operatie) : undefined) ?? (l.element !== undefined ? descrieri.get(l.element) : undefined) ?? l.operatie ?? '',
                            n: String(l.numar),
                            cauza: l.parti.length > 0 ? l.parti.map((x) => t(`export.coliziune.parte.${x}`)).join(', ') : t('export.ocolit.pas'),
                            ridicare: text(l.ridicare), x: text(Math.round(l.x * 10) / 10), y: text(Math.round(l.y * 10) / 10), lungime: text(Math.round(l.lungime * 10) / 10),
                          })}
                          {l.operatie !== undefined && numeOperatie(l.operatie) !== undefined && (
                            <button type="button" className="dx-du" data-du-ocolit={l.operatie} onClick={() => { du(l.operatie!, 'titlu'); }}>
                              {t('export.du', { nume: numeOperatie(l.operatie) ?? l.operatie })}
                            </button>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                <div className="dx-rez" data-rezultat="fisiere">
                  <h4>{t('export.rezultat.fisiere')}</h4>
                  {stare?.ok && stare.foi && <ListaFoi foi={stare.foi} sha256={stare.sha256} limba={limba} />}
                  {stare?.ok && !stare.foi && (stare.fisiere && stare.fisiere.length > 1
                    ? (
                      <ul role="status" data-testid="export-stare">
                        {stare.fisiere.map((f) => <li key={f.nume} data-fisier={f.nume}>{t('export.gata.fisier', { nume: f.nume, n: f.linii, sha: f.sha256 })}</li>)}
                      </ul>
                    )
                    : <p role="status" data-testid="export-stare" {...(stare.nume ? { 'data-fisier': stare.nume } : {})}>
                      {stare.nume ? t('export.gata.fisier', { nume: stare.nume, n: stare.linii, sha: stare.sha256 }) : t('export.gata', { n: stare.linii, sha: stare.sha256 })}
                    </p>)}
                  {stare?.ok && stare.dopuri && stare.dopuri.length > 0 && (
                    <ul className="dopuri" data-testid="export-dopuri" aria-live="polite">
                      {stare.dopuri.map((d) => (
                        <li key={d.nume} data-fisier={d.nume}>
                          {t(d.exacta ? 'export.gata.dop-decupat' : 'export.gata.dop', {
                            nume: d.nume, latime: fmtFreza.format(d.latime), inaltime: fmtFreza.format(d.inaltime), grosime: fmtFreza.format(d.grosimeMinima),
                            n: d.linii, sha: d.sha256,
                          })}
                        </li>
                      ))}
                    </ul>
                  )}
                  {stare?.ok && (onDeschideInMasina || stare.rezumat.ok) && (
                    <div className="butoane">
                      {onDeschideInMasina && (
                        <button type="button" data-buton="in-masina" title={t('export.in-masina.titlu')} onClick={onDeschideInMasina}>
                          {/* Cu mai multe foi (felia 28.9↑g, M1), și cu „Toate foile”, Mașina primește programul foii active: butonul o spune. */}
                          {foaie === undefined ? t('export.in-masina') : t('export.in-masina.foaie', { foaie })}
                        </button>
                      )}
                      {/* Fișa de lucru (ADR 0293): din rezumatul jobului, deci doar cu timpul socotit. */}
                      {stare.rezumat.ok && (
                        <button type="button" data-buton="tipareste-fisa" title={t('export.fisa-lucru.titlu')} onClick={() => { void tipareste(); }}>
                          {t('export.fisa-lucru')}
                        </button>
                      )}
                    </div>
                  )}
                  {/* Începutul fiecărui fișier scris (ADR 0292): în afara regiunii anunțate, ca să nu fie citit la fiecare export. */}
                  {stare?.ok && stare.inceput && stare.inceput.length > 0 && <InceputFisiere inceput={stare.inceput} />}
                </div>
                {/* Unde ajunge freza (ADR 0297, S2, felia 28.9↑s-2): cutia programului, cu cursa din `$$` (un avertisment, nu un refuz). */}
                {stare?.ok && <CutieProgram intrari={intrariCutie(stare, foaie)} setari={setariMasina} limba={limba} />}
                {stare?.ok && !stare.foi && <div className="dx-rez" data-rezultat="timp"><Rezumat r={stare.rezumat} operatii={operatii} limba={limba}
                  alte={new Map(finisari.map((f) => [f.cheie, f.descriere]))} /></div>}
                {/* Rezultatul pe foi (ADR 0291, 7a, felia 28.8↑q): timpul pe operații al fiecărei foi; a foii active, deschis. */}
                {stare?.ok && stare.foi && (
                  <div className="dx-rez" data-rezultat="timp">
                    {stare.foi.foi.map((f, k) => f.rezumat && (
                      <details key={f.nume} className="dx-rezumat-foaie" data-rezumat-foaie={k} open={f.activa === true}>
                        <summary>{f.identice.length > 0 ? t('export.foi.identice', { foaie: f.nume, n: f.identice.length + 1, alte: f.identice.join(', ') }) : f.nume}
                          {f.secunde !== null ? ` · ${durata(f.secunde, limba)}` : ''}</summary>
                        <Rezumat r={f.rezumat} operatii={operatii} limba={limba} alte={new Map(finisari.map((x) => [x.cheie, x.descriere]))} foaie={k} />
                      </details>
                    ))}
                  </div>
                )}
                {stare?.ok && (
                  <div className="dx-rez" data-rezultat="simulare">
                    {stare.foi && foaie !== undefined && (
                      <p className="nota" data-nota="simulare-foaie">
                        {/* Foaia activă goală (M2): simularea e a primei foi cu ceva de tăiat, prima din rezultatul pe foi. */}
                        {activaGoala ? t('export.foi.simulare.prima', { foaie: stare.foi.foi[0]?.nume ?? '' }) : t('export.foi.simulare', { foaie })}
                      </p>
                    )}
                    <PrevizualizareSimulare s={stare.simulare} limba={limba} />
                  </div>
                )}
              </section>
            )}
            {/* Loc sub ultima fișă, ca un clic în listă s-o aducă și pe ea sus. */}
            <div className="dx-capat" aria-hidden="true" />
            {fisaDeTiparit}
          </div>
        </div>
        <div className="dx-jos">
          {!valid && (
            <div className="dx-invalid">
              <p role="status" className="avertisment" data-testid="export-invalid">{motivInvalid}</p>
              {primaGresita !== null && (
                <button type="button" className="dx-du" data-du={primaGresita} onClick={() => { du(primaGresita, 'repara'); }}>
                  {t('export.du', { nume: primaGresita === 'foaia' ? t('export.fisa.foaia') : primaGresita === 'masina' ? t('export.fisa.masina')
                    : dupaCheie.get(primaGresita)?.descriere ?? finisareDupaCheie.get(primaGresita)?.descriere ?? primaGresita })}
                </button>
              )}
            </div>
          )}
        {cere && (
          <div className="confirmare-iesire" data-testid="iesire-foaie" ref={cerereVizibila} tabIndex={-1}>
            <div role="alert">
              <p><strong>{t('export.iesire.titlu')}</strong> {laturi(cere.depasire, limba)}.</p>
              <p>{t('export.iesire.unde', { etichete: cere.elemente.map((id) => descrieri.get(id) ?? id).join('; ') })}</p>
            </div>
            <label>
              <input type="checkbox" checked={bifat} data-camp="confirma-iesire"
                onChange={(e) => { setConfirmata(e.target.checked ? cere : null); }} />
              {t('export.iesire.confirma')}
            </label>
          </div>
        )}
        {coliziuni && coliziuni.length > 0 && (
          <div className="confirmare-iesire" data-testid="coliziune">
            <div role="alert">
              <p><strong>{t('export.coliziune.titlu')}</strong></p>
              <ul>
                {coliziuni.map((c) => (
                  <li key={`${c.operatie ?? ''}|${c.element ?? ''}|${c.numar}|${c.parte}`} data-coliziune={c.parte} data-trei-d={c.treiD || undefined}>
                    {t('export.coliziune.rand', {
                      unde: (c.operatie !== undefined ? numeOperatie(c.operatie) : undefined) ?? (c.element !== undefined ? descrieri.get(c.element) : undefined) ?? c.operatie ?? '',
                      n: String(c.numar), parte: t(`export.coliziune.parte.${c.parte}`), lipsa: text(Math.round(c.maxima.lipsa * 10) / 10),
                      x: text(Math.round(c.prima.x * 10) / 10), y: text(Math.round(c.prima.y * 10) / 10), z: text(Math.round(c.prima.z * 10) / 10),
                    })}
                  </li>
                ))}
              </ul>
              {ocolita && <p data-nota="ocolita">{t('export.coliziune.ocolita')}</p>}
              <p>{t(confirmabile ? 'export.coliziune.ce' : 'export.coliziune.treiD')}</p>
              <div data-propuneri>
                <p>{t('export.coliziune.propuneri')}</p>
                <ul>
                  {propuneriLungime(coliziuni).map((pr) => (
                    <li key={pr.numar} data-propunere={pr.numar}>
                      {t(pr.scoate !== undefined && pr.tais !== undefined ? 'export.coliziune.amandoua' : pr.scoate !== undefined ? 'export.coliziune.scoate' : 'export.coliziune.tais', {
                        n: String(pr.numar), x: text(pr.scoate ?? 0), y: text(pr.tais ?? 0),
                      })}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            {((cheie) => (cheie !== undefined && numeOperatie(cheie) !== undefined ? (
              <button type="button" className="dx-du" data-du-coliziune={cheie} onClick={() => { du(cheie, 'titlu'); }}>
                {t('export.du', { nume: numeOperatie(cheie) ?? cheie })}
              </button>
            ) : null))(coliziuni[0]?.operatie)}
            {confirmabile && (
              <label>
                <input type="checkbox" checked={coliziuniBifate} data-camp="confirma-coliziune"
                  onChange={(e) => { setColiziuniVazute(e.target.checked ? coliziuni : null); }} />
                {t('export.coliziune.confirma')}
              </label>
            )}
            {ocolibile && (
              <div className="butoane">
                <button type="button" data-buton="ocoleste" title={t('export.coliziune.ocoleste.titlu')}
                  disabled={!valid || (cere !== undefined && !bifat) || riscOprit || placuteOprite || turatieOprita || seCalculeaza}
                  onClick={() => {
                    if (!valid || riscOprit || placuteOprite || turatieOprita || seCalculeaza) return;
                    setOcolireCeruta(coliziuni);
                    exporta({ ocolire: coliziuni });
                  }}>
                  {t('export.coliziune.ocoleste')}
                </button>
              </div>
            )}
          </div>
        )}
        {pl && textPlacute && (pl.confirmare ? (
          <div className="confirmare-iesire" data-testid="placute-iesire">
            <div role="alert"><p>{textPlacute}</p></div>
            <label>
              <input type="checkbox" checked={!placuteOprite} data-camp="confirma-placute"
                onChange={(e) => { setPlacuteVazute(e.target.checked ? pl : null); }} />
              {t('export.placute.confirma')}
            </label>
          </div>
        ) : <p role="status" className="avertisment" data-testid="placute-iesire">{textPlacute}</p>)}
        {cheieTuratii !== null && (
          <div className="confirmare-iesire" data-testid="turatie-mica">
            <div role="alert">
              {turatiiMici.map((x) => (
                <p key={`${x.numar}-${x.turatie}`}>{t('export.turatie.mica', { n: x.numar, turatie: fmtMargine.format(x.turatie), prag: fmtMargine.format(pragTuratie) })}</p>
              ))}
              <p>{turatieMaxima !== null ? t('export.turatie.mica.setari', { max: fmtMargine.format(turatieMaxima) }) : t('export.turatie.mica.implicit')}</p>
            </div>
            <label>
              <input type="checkbox" checked={!turatieOprita} data-camp="confirma-turatie"
                onChange={(e) => { setTuratiiVazute(e.target.checked ? cheieTuratii : null); }} />
              {t('export.turatie.confirma')}
            </label>
          </div>
        )}
        {riscuriOrdine.length > 0 && (
          <div className="confirmare-iesire" data-testid="risc-ordine">
            <div role="alert">
              {riscuriOrdine.map((r) => ((text) => (
                <p key={`${r.foaie ?? ''}-${r.fel}-${r.a}-${r.b}`}>{r.foaie === undefined ? text : t('export.ordine.risc.foaie', { foaie: r.foaie, text })}</p>
              ))(textRisc(r)))}
            </div>
            <label>
              <input type="checkbox" checked={!riscOprit} data-camp="confirma-ordine" onChange={(e) => { setRiscuriVazute(e.target.checked ? cheieRiscuri : null); }} />
              {t('export.ordine.confirma')}
            </label>
          </div>
        )}
          {undeTinePuse !== null && !stare && (
            <p role="status" className="nota" data-nota="unde-tine-puse">{t('export.urechi.undeTine.puse', { n: undeTinePuse })}</p>
          )}
        <div className="butoane">
          <button type="button" disabled={!valid || (cere !== undefined && !bifat) || (coliziuni !== undefined && !coliziuniBifate) || riscOprit || placuteOprite || turatieOprita || seCalculeaza || foaieGoala}
            data-buton="exporta" data-trimite={trimiteAcum || undefined} title={valid ? undefined : motivInvalid}
            onClick={() => {
              if (!valid || riscOprit || placuteOprite || turatieOprita || seCalculeaza || foaieGoala) return;
              exporta({
                ...(coliziuni && coliziuniBifate ? { confirmareColiziuni: coliziuni } : {}),
                // După ocolire (ADR 0395), atingerile 2D rămase se confirmă cu ocolirea tot cerută, pe aceeași listă.
                ...(ocolita && ocolireCeruta ? { ocolire: ocolireCeruta } : {}),
              });
            }}>
            {trimiteAcum ? (foaie === undefined ? t('export.trimite') : t('export.trimite.foaie', { foaie })) : t('export.exporta')}
          </button>
          <button type="button" onClick={onInchide}>{t('export.inchide')}</button>
          {onRaport && <button type="button" data-buton="raport" onClick={() => { onRaport({ origine, z0 }); }}>{t('export.raport.deschide')}</button>}
        </div>
          {/* Calculul (R3): cât rulează, și după o editare care l-a oprit, ca omul să nu ia fișierul de dinainte drept cel nou. */}
          {seCalculeaza && <p role="status" className="nota" data-testid="export-calcul">{t('export.calcul')}</p>}
          {activaGoala && (foi ?? 0) > 1 && (
            <p role="status" className={foaieGoala ? 'avertisment' : 'nota'} data-testid="export-foaia-goala">
              {t(foaieGoala ? 'export.foaia-goala.activa' : 'export.foaia-goala.toate', { foaie: foaie ?? t('export.foi.activa') })}
            </p>
          )}
          {calcul === 'oprit' && <p role="status" className="avertisment" data-testid="export-calcul-oprit">{t('export.calcul.oprit')}</p>}
          {stare && !stare.ok && !cere && !coliziuni && ((m) => (
            <div className="dx-invalid">
              <p role="status" className="avertisment" data-testid="export-stare">{t('export.eroare', { motiv: m.text })}</p>
              {m.cheie !== null && dupaCheie.has(m.cheie) && (
                <button type="button" className="dx-du" data-du-calcul={m.cheie} onClick={() => { if (m.cheie !== null) du(m.cheie, 'titlu'); }}>
                  {t('export.du', { nume: dupaCheie.get(m.cheie)?.descriere ?? m.cheie })}
                </button>
              )}
            </div>
          ))(motivPeInteles(stare.motiv, descrieri, operatiiLume ?? new Map<string, string>(), limba === 'ro'))}
        </div>
        </>)}
      </div>
    </div>
  );
}
