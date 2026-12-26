import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
// Calculul acțiunilor pe care le dă fereastra asta (`actiuniDocument.ts`, `laCerere`) vine cu ea, nu în pachetul de pornire.
import '../ui/actiuniDocumentCalcul.ts';
import type { OrigineXY } from '../ir/montaj.ts';
import { esteCaleDeschisa, type Document, type Operatie } from '../model/document.ts';
import type { ElementLume } from '../model/lume.ts';
import { chenarElement, conturElement, esteContur } from '../model/forme.ts';
import { lungimeCurba } from '../model/curba.ts';
import { cheiePas, creastaPePlan, ordinePasi } from '../model/finisare.ts';
import { samantaDin } from '../model/texturaDoc.ts';
import { straturiAscunse } from '../model/straturiRelief.ts';
import { cutieContur } from '../geom/cutie.ts';
import type { FinisareExport } from '../ui/FisaFinisare.tsx';
import { DialogExport, type ToateFoileExport } from '../ui/DialogExport.tsx';
import type { FoaieTipar } from '../ui/FisaLucruTipar.tsx';
import type { FormatExport } from '../ui/formatExport.ts';
import { FisaLaser } from './FisaLaser.tsx';
import { FisaVectori } from './FisaVectori.tsx';
import { cheieComuna, ordineAutomata } from '../ui/ordineExport.ts';
import { elementeFoaie } from '../model/lume.ts';
import { areFoaia } from '../ui/actiuniExport.ts';
import { doarFoaia, numeFoaie as numeFoii } from '../model/foi.ts';
import { t } from '../i18n/t.ts';
import type {
  BibliotecaPeFoaie, CerereExport, CopieRand, FormaRand, ParametriIncrucisariRand, FrezaOferita, FrezaRestOperatie, OperatieExport, OrigineFreza, PlanBancaRand, Rand, RandBanca, RezultatInapoi, SculaOperatie, SetariAer, StareExport,
} from '../ui/exportRand.ts';
import { frezeleOperatiei, operatieCuRand, operatieCuRandRelief } from '../model/formaFrezei.ts';
import { frezePeRanduri, frezePotrivite, pasLateralDin, sculaDinBiblioteca } from '../model/alegereFreza.ts';
import { bibliotecaPeMaterial, frezaDinCopie, type FrezaSalvata } from '../model/freza.ts';
import { materialFoaie } from '../model/foi.ts';
import type { FrezaRest, Scula } from '../model/document.ts';
import { useBibliotecaProiectCuCheie } from './bibliotecaProiect.ts';
import type { Config } from './config.ts';
import { permite } from '../../shared/conturi.ts';
import { useContTinut } from './dreptCont.ts';
import { CHEIE_LOCALA, frezeMele } from './frezeMele.ts';
import { trimiteSchimbarea } from './frezeSincronizare.ts';
import { cuprinse } from '../model/ordine.ts';
import { grupeFoi } from '../model/foiExport.ts';
import { numePlacutei, placuteCuTextIesit } from '../model/placuteIesire.ts';
import { iesireTextTinuta } from './iesireTextTinuta.ts';
import { operatieDinDialog, operatieReliefDinDialog } from './valoriOperatii.ts';
import { numarUrechiAlese } from '../model/urechiLocuri.ts';
import { mesajeGata } from '../i18n/laCerere.ts';
import { cuCampurileSchimbate, masinaMea, schimbaMasinaMea, useMasinaMea } from './masinaMea.ts';
import { diametruCerc } from '../cam/gaurireFel.ts';
import { hartieRand } from './hartieExport.ts';
import { useBanca } from './setariBanca.ts';
import { setariMandrina } from './setariMandrina.ts';
import { masinaColiziune } from '../model/mandrina.ts';
import { foaieBanca, planFereastra, type FoaieBanca } from './bancaFereastra.ts';
import { randLista } from './randListaExport.ts';

/**
 * Originea frezei din „Frezele mele” a unei scule din document (ADR 0300 §5): numele, id-ul, valorile de lucru, tăișul,
 * lungimea liberă și coada (ADR 0392 §1).
 */
function origineDin(s: Scula): OrigineFreza | null {
  if (!s.biblioteca) return null;
  return {
    nume: s.nume, biblioteca: { id: s.biblioteca.id, rev: s.biblioteca.rev },
    ...(s.regim ? { regim: { turatie: s.regim.turatie, avans: s.regim.avans, plonjare: s.regim.plonjare } } : {}),
    ...(s.tais !== undefined ? { tais: s.tais } : {}),
    ...(s.lungimeLibera !== undefined ? { lungimeLibera: s.lungimeLibera } : {}),
    ...(s.coada !== undefined ? { coada: s.coada } : {}),
  };
}

/** O freză de rest din document pentru fereastră (ADR 0093), cu originea ei din „Frezele mele” (felia 16.A↑b-5). */
const restDin = (r: FrezaRest): FrezaRestOperatie => ({ numar: r.scula.numar, diametru: r.scula.diametru, pasLateral: r.pasLateral, origine: origineDin(r.scula) });

/** Mesajele modulului, ca date (ADR 0086): cine îl încarcă le așteaptă (`cuMesaje`); un refuz îl vede tot el. */
export const mesaje = mesajeGata();
mesaje.catch(() => undefined);

/**
 * Dialogul de export legat de document: rândurile operațiilor și harta operațiilor noi de la Exportă. Vine la cerere, cu
 * dialogul (`App.tsx`), ca valorile operațiilor să nu stea în pachetul de pornire; aplicația păstrează doar scrierea în
 * document și exportul.
 */
type Props = {
  readonly doc: Document;
  /** Elementele în lume după `idLume` și lista lor, deja calculate de aplicație pentru pânză și listă. */
  readonly dupaIdLume: ReadonlyMap<string, ElementLume>;
  readonly lume: readonly ElementLume[];
  /** Un element în lume, în cuvinte (ca în listă). */
  readonly descriere: (e: Pick<ElementLume, 'forma' | 'matrice'>) => string;
  /** Limba activă: descrierile se refac la schimbarea ei. */
  readonly limba: string;
  readonly baza: number;
  readonly doarCitire: boolean;
  readonly stare: StareExport | null;
  /** Exportă: operațiile noi ale pieselor (după id-ul piesei), cu cererea dialogului. */
  readonly onExporta: (noi: ReadonlyMap<string, Operatie[]>, c: CerereExport) => void;
  readonly onInchide: () => void;
  readonly onReseteaza: () => void;
  /** „Deschide în Mașina” (ADR 0132 §7), dat de aplicație doar după un export pe care senderul îl vorbește. */
  readonly onDeschideInMasina?: () => void;
  /** Deschis din „Trimite la mașină” (ADR 0250, felia 28.1↑d): butonul principal o spune, iar aplicația duce programul în Mașina. */
  readonly trimite?: boolean;
  /** Numele foii exportate, pentru titlu (ADR 0210 §5), când proiectul are mai multe. */
  readonly foaie?: string;
  /** Numele scris al foii active (ADR 0291 §5), pentru propunerea numelui fișierului. */
  readonly numeFoaie?: string;
  /** Documentul cu toate foile (ADR 0210 §5): „Toate foile” și plăcuțele tuturor. */
  readonly toate: Document;
  /** „Raportul foilor…” (ADR 0210 §6): aplicația închide exportul și deschide raportul. */
  readonly onRaport?: (p: { readonly origine: OrigineXY; readonly z0: 'sus' | 'jos' }) => void;
  /**
   * „Alege pe desen…” (ADR 0211, 3a): operația `operatie` a piesei `piesa`, cu urechile rândului; aplicația ascunde fereastra și
   * pune pânza în modul urechilor.
   */
  readonly onAlegeUrechi?: (a: { readonly piesa: string; readonly operatie: string; readonly numar: number; readonly latime: number; readonly grosime: number }) => void;
  /** „Inversează pe desen…” (felia 16.B↑c-2): operația `operatie` a piesei `piesa`, cu valorile încrucișărilor din rând. */
  readonly onAlegeIncrucisari?: (a: { readonly piesa: string; readonly operatie: string } & ParametriIncrucisariRand) => void;
  /** Configurația aplicației: „Pune-o înapoi în bibliotecă” trimite freza în cont (ADR 0300 §5, felia 16.A↑b-6); null = doar aici. */
  readonly config?: Config | null;
  /** Formatul ales (ADR 0294): G-code sau vectorii foii active; schimbarea lui o ține aplicația. */
  readonly format?: FormatExport;
  readonly onFormat?: (f: FormatExport) => void;
  /** Foaia activă în documentul întreg (`toate`): vectorii ei, cu numărul ei în numele fișierului. */
  readonly indexFoaie?: number;
  /** „Setările cotelor”, din vectori. */
  readonly onSetari?: () => void;
  /** De ce nu se poate scrie un program (nicio operație, planul fără G-code); lipsă = se poate. */
  readonly gcodeOprit?: string;
  /** Cu G-code-ul oprit de planul contului: panoul „Abonamentul…” (felia 29.A↑e-2). */
  readonly onAbonament?: () => void;
};

/** Plăcuțele foii `k` (toate foile, fără el) cu textul ieșit, cu numele lor și confirmarea aleasă în fereastra CSV; altfel nimic. */
function placuteIesite(d: Document, k?: number): { readonly nume: readonly string[]; readonly confirmare: boolean } | undefined {
  const piese = new Map(d.piese.map((p) => [p.id, p]));
  const nume = placuteCuTextIesit(d, k).map((i) => numePlacutei(i, piese.get(i.piesa)));
  return nume.length > 0 ? { nume, confirmare: iesireTextTinuta() === 'confirmare' } : undefined;
}

/**
 * Operațiile cu un rând editabil în fereastră: cele pe contur, cu frezele plate și în V. Finisarea reliefului (ADR 0312 §7) are
 * un rând doar de citit (`finisari`), iar Exportă îi scrie doar rangul. O freză bilă sau toroidală pe altă operație n-are rând
 * (`operatieCuRand`): Exportă o lasă neschimbată, iar lucrarea o refuză, cu motivul, deci nimic nu se taie pe tăcute altfel.
 */
const peRand: (o: Operatie) => boolean = operatieCuRand;

/**
 * Operațiile reliefului (finisarea, ADR 0312; degroșarea, ADR 0313), cu rândul lor, editabil din felia 18.1↑d-4: doar cu
 * freza purtată de rând (`operatieCuRandRelief`). Un profil desenat (v32) n-are rând: Exportă îl lasă neatins, iar lucrarea
 * îl refuză, cu motivul.
 */
const peRelief: (o: Operatie) => boolean = operatieCuRandRelief;

/** Documentul fără rangurile operațiilor: ordinea automată a lucrării (ADR 0133 §3). */
function faraRanguri(doc: Document): Document {
  if (!doc.piese.some((p) => p.operatii.some((o) => o.rang !== undefined))) return doc;
  return { ...doc, piese: doc.piese.map((p) => ({ ...p, operatii: p.operatii.map((o) => { const { rang: _r, ...fara } = o; void _r; return fara; }) })) };
}

/**
 * Forma frezei din document, cum o poartă rândul ferestrei (`FormaRand`): în V (unghiul, vârful), bila sau toroidala (raza
 * colțului, ADR 0303, felia 16.A↑e-4), profilul desenat (punctele, ADR 0304); câmpurile necunoscute ale formei rămân în document
 * (Exportă le îmbină). Lipsă = plată.
 */
function formaRand(f: Operatie['scula']['forma']): { readonly forma?: FormaRand } {
  if (f?.tip === 'v') return { forma: { tip: 'v', unghi: f.unghi, ...(f.varf !== undefined ? { varf: f.varf } : {}) } };
  if (f?.tip === 'bila') return { forma: { tip: 'bila' } };
  if (f?.tip === 'toroidala') return { forma: { tip: 'toroidala', raza: f.raza } };
  // Profilul desenat (ADR 0304, felia 16.A↑f-3): punctele, doar de citit pe rând.
  if (f?.tip === 'profil') return { forma: { tip: 'profil', puncte: f.puncte } };
  return {};
}

/** Scula unui rând (`peRand`), cum o citește fereastra: numărul, diametrul și forma. */
function sculaRand(s: Operatie['scula']): SculaOperatie {
  return { numar: s.numar, diametru: s.diametru, ...formaRand(s.forma) };
}

/** O piesă a listei ferestrei, cu instanța ei pe foaia rândurilor (prima de acolo). */
type PiesaLista = { readonly piesa: Document['piese'][number]; readonly instanta: string };

/**
 * Rândurile ferestrei pentru piesele `lista` ale foii `doc` (un document doar cu ea, `doarFoaia`): câte un rând pe operație, cu
 * descrierea primului ei element în instanța din listă; finisările reliefului; ordinea automată a foii; elementele foii cu
 * operația care le taie. `grosime`: a foii, pe fiecare rând (cu „Toate foile”, foile pot avea grosimi diferite, ADR 0291, 7a).
 */
function randuriFoii(
  doc: Document, lista: readonly PiesaLista[], dupaIdLume: ReadonlyMap<string, ElementLume>, descriere: (e: Pick<ElementLume, 'forma' | 'matrice'>) => string,
): { readonly randuri: OperatieExport[]; readonly finisari: FinisareExport[]; readonly automata: string[]; readonly operatiiLume: Map<string, string> } {
  const piese = new Map(doc.piese.map((p) => [p.id, p]));
  const grosime = doc.foi[0]?.stoc.grosime;
  // Eticheta de material a foii (ADR 0305 §3, felia 16.A↑g-4): frezele din bibliotecă se oferă fiecărui rând cu setul ei.
  const material = doc.foi[0] ? materialFoaie(doc.foi[0]) : null;
  const cuMaterial = material !== null ? { material } : {};
  // Ce stă în interiorul fiecărui rând (ADR 0133 §3), în prima instanță a piesei, ca rândurile: riscul îl judecă dialogul,
  // după latura aleasă acolo.
  // Finisarea reliefului (ADR 0312 §7) n-are contururi de cuprins, dar stă în interiorul plăcii decupate: punctul ei e
  // centrul primului relief.
  const centruRelief = (inst: string, o: Operatie): { readonly x: number; readonly y: number } | null => {
    const e = dupaIdLume.get(`${inst}/${o.noduri[0] ?? ''}`);
    // Un model 3D (ADR 0350 §4) stă ca un relief: centrul chenarului lui.
    if (!e || (e.forma.tip !== 'relief' && e.forma.tip !== 'model')) return null;
    const k = cutieContur(chenarElement(e));
    return { x: (k.minX + k.maxX) / 2, y: (k.minY + k.maxY) / 2 };
  };
  const inauntru = cuprinse(lista.flatMap(({ piesa, instanta: inst }) => piesa.operatii.filter((o) => peRand(o) || peRelief(o)).map((o) => {
    if (peRelief(o)) return { cheie: `${piesa.id}/${o.id}`, piesa: piesa.id, contururi: [], punct: centruRelief(inst, o) };
    const contururi = o.noduri.flatMap((n) => {
      const e = dupaIdLume.get(`${inst}/${n}`);
      return e && esteContur(e) ? [conturElement(e)] : [];
    });
    return { cheie: `${piesa.id}/${o.id}`, piesa: piesa.id, contururi, punct: contururi[0]?.varfuri[0]?.p ?? null };
  })));
  const randuriOp: OperatieExport[] = lista.flatMap(({ piesa, instanta: inst }) => piesa.operatii.filter(peRand).map((o) => {
    const e = dupaIdLume.get(`${inst}/${o.noduri[0] ?? ''}`);
    const cuprinseOp = inauntru.get(`${piesa.id}/${o.id}`);
    const baza = e ? descriere(e) : (piesa.nume ?? piesa.id);
    return {
      cheie: `${piesa.id}/${o.id}`,
      descriere: o.noduri.length > 1 ? `${baza} (+${o.noduri.length - 1})` : baza,
      // Sămânța unei texturi noi pe rând (ADR 0307, felia 17.A↑d): din id-ul piesei, ca rolul din Tăierea.
      samanta: samantaDin(piesa.id),
      // Rândul din listă (felia 28.8↑s): numele piesei dat de om sau forma, apoi locul, pe rândul de dedesubt.
      lista: randLista(e, piesa, o.noduri.length),
      grosime,
      ...cuMaterial,
      // Câte căi deschise taie operația (ADR 0037 §12): dialogul nu oferă ce refuză exportul pe ele.
      deschise: o.noduri.filter((n) => {
        const e = dupaIdLume.get(`${inst}/${n}`);
        return e !== undefined && esteCaleDeschisa(e.forma);
      }).length,
      noduri: o.noduri.length,
      // Cea mai scurtă cale deschisă (ADR 0306 §1, felia 16.B↑b): pe ea se judecă rampele canelurii înainte de Exportă.
      ...((l) => (l !== undefined ? { lungimeCale: l } : {}))(lungimeCaiDeschise(o.noduri.map((n) => dupaIdLume.get(`${inst}/${n}`)))),
      // Inversările încrucișărilor din document (felia 16.B↑c-2): fișa le numără lângă „Inversează pe desen…”.
      ...(o.tip === 'profil' && (o.incrucisari?.inversate?.length ?? 0) > 0 ? { inversari: o.incrucisari?.inversate?.length ?? 0 } : {}),
      // Găurirea (ADR 0087): doar pe un rând numai cu cercuri.
      cercuri: o.noduri.length > 0 && o.noduri.every((n) => dupaIdLume.get(`${inst}/${n}`)?.forma.tip === 'cerc'),
      // Diametrele cercurilor, ca le citește găurirea (ADR 0291, felia 28.8↑h): fișa spune felul și cercul care nu se găurește.
      ...((d) => (d.length > 0 ? { diametre: d } : {}))([...new Set(o.noduri.flatMap((n) => {
        const e = dupaIdLume.get(`${inst}/${n}`);
        return e && e.forma.tip === 'cerc' ? [diametruCerc(e.forma.raza, e.matrice)] : [];
      }))].sort((a, b) => a - b)),
      // Locul în ordinea de mână (ADR 0133), dacă documentul îl are, și rândurile din interiorul formelor ei.
      ...(o.rang !== undefined ? { rang: o.rang } : {}),
      ...(cuprinseOp ? { inauntru: cuprinseOp } : {}),
      valori: {
        scula: {
          numar: o.scula.numar, diametru: o.scula.diametru, ...formaRand(o.scula.forma),
          // Freza din „Frezele mele” (ADR 0300 §4, felia 16.A↑b-3): originea ei, dacă documentul o are; altfel scrisă de mână.
          origine: origineDin(o.scula),
          // Scrisă de mână, cu valorile ei de lucru (felia 28.8↑p): fereastra le arată în câmpurile ei.
          ...(!o.scula.biblioteca && o.scula.regim
            ? { regim: { turatie: o.scula.regim.turatie, avans: o.scula.regim.avans, plonjare: o.scula.regim.plonjare } } : {}),
        },
        latura: o.latura, sens: o.sens, adancime: o.adancime, pas: o.pas,
        urechi: o.urechi ? {
          numar: o.urechi.numar, latime: o.urechi.latime, grosime: o.urechi.grosime,
          ...(o.urechi.mod === 'alese' ? { mod: 'alese' as const, alese: numarUrechiAlese(o) } : o.urechi.mod !== undefined && o.urechi.mod !== 'egale' ? { mod: o.urechi.mod } : {}),
        } : null,
        rampa: o.rampa ? { lungime: o.rampa.lungime } : null,
        intrari: o.intrari ? { raza: o.intrari.raza } : null,
        colturi: o.colturi ? { tip: o.colturi.tip } : null,
        ...(o.despartire ? { despartire: true } : {}),
        ...(o.tip === 'profil' && o.latura === 'pe-linie' && o.directie ? { directie: o.directie } : {}),
        // Decalarea marginii profilate (ADR 0306 §5, felia 16.B↑a): rândul o arată și o scrie înapoi.
        ...(o.tip === 'profil' && o.decalare !== undefined ? { decalare: o.decalare } : {}),
        // Capetele canelurii (ADR 0306 §1, felia 16.B↑b): rândul le arată și le scrie înapoi.
        ...(o.tip === 'profil' && o.canelura !== undefined ? {
          canelura: {
            capete: o.canelura.capete, ...(o.canelura.lungimeRampa !== undefined ? { lungimeRampa: o.canelura.lungimeRampa } : {}),
            ...(o.canelura.forma !== undefined ? { forma: o.canelura.forma } : {}),
          },
        } : {}),
        // Încrucișările împletite (ADR 0306 §2, felia 16.B↑c): rândul le arată și le scrie înapoi (inversările rămân în document).
        ...(o.tip === 'profil' && o.incrucisari !== undefined ? {
          incrucisari: { joc: o.incrucisari.joc, lungimeRampa: o.incrucisari.lungimeRampa, ...(o.incrucisari.forma !== undefined ? { forma: o.incrucisari.forma } : {}) },
        } : {}),
        ...(o.tip === 'buzunar' && o.pasLateral !== undefined ? { tip: 'buzunar' as const, pasLateral: o.pasLateral } : {}),
        ...(o.tip === 'buzunar' && o.coborare ? { coborare: o.coborare } : {}),
        ...(o.tip === 'buzunar' && o.strategie ? { strategie: { fel: 'paralel' as const, unghi: o.strategie.unghi } } : {}),
        ...(o.tip === 'buzunar' && o.rest ? { rest: o.rest.map(restDin) } : {}),
        // Incrustația cu pereți drepți (ADR 0171): rândul o arată ca rol, cu valorile ei și frezele dopului (lipsă = ale locașului);
        // punțile dopului decupat (ADR 0174), dacă le are.
        ...(o.tip === 'buzunar' ? {
          incrustatieDreapta: o.incrustatie?.fel === 'drept' ? {
            jocLateral: o.incrustatie.jocLateral, dop: o.incrustatie.dop, sprijin: o.incrustatie.sprijin, joc: o.incrustatie.joc,
            fierastrau: o.incrustatie.fierastrau, margine: o.incrustatie.margine,
            ...(o.incrustatie.frezeDop ? { frezeDop: o.incrustatie.frezeDop.map(restDin) } : {}),
            ...(o.incrustatie.punti ? { punti: { numar: o.incrustatie.punti.numar, latime: o.incrustatie.punti.latime, grosime: o.incrustatie.punti.grosime } } : {}),
            ...(o.incrustatie.locas === 'gaura' ? { locas: 'gaura' as const } : {}),
            // Treapta (ADR 0175 §5): umărul, cu încotro (lipsă = spre interior).
            ...(o.incrustatie.treapta ? {
              treapta: {
                adancime: o.incrustatie.treapta.adancime, latime: o.incrustatie.treapta.latime,
                ...(o.incrustatie.treapta.spre === 'exterior' ? { spre: 'exterior' as const } : {}),
              },
            } : {}),
          } : null,
        } : {}),
        ...(o.tip === 'vcarve' ? {
          tip: 'vcarve' as const,
          fundPlat: o.fundPlat ? {
            numar: o.fundPlat.scula.numar, diametru: o.fundPlat.scula.diametru, pasLateral: o.fundPlat.pasLateral, origine: origineDin(o.fundPlat.scula),
            ...(o.fundPlat.rest ? { rest: o.fundPlat.rest.map(restDin) } : {}),
          } : null,
          // Incrustația (ADR 0170): rândul o arată ca rol, cu jocurile și marginea ei; banda (ADR 0172), cu valorile ei.
          incrustatie: o.incrustatie?.fel === 'v' ? {
            joc: o.incrustatie.joc, fierastrau: o.incrustatie.fierastrau, margine: o.incrustatie.margine, jurDop: o.incrustatie.jurDop,
            ...(o.incrustatie.banda ? { banda: {
              ...(o.incrustatie.banda.latime !== undefined ? { latime: o.incrustatie.banda.latime } : {}), decupare: o.incrustatie.banda.decupare,
              grosimePlaca: o.incrustatie.banda.grosimePlaca,
              ...(o.incrustatie.banda.freza ? {
                freza: { numar: o.incrustatie.banda.freza.numar, diametru: o.incrustatie.banda.freza.diametru, origine: origineDin(o.incrustatie.banda.freza) },
              } : {}),
              punti: { numar: o.incrustatie.banda.punti.numar, latime: o.incrustatie.banda.punti.latime, grosime: o.incrustatie.banda.punti.grosime },
            } } : {}),
          } : null,
        } : {}),
        ...(o.tip === 'gaurire' ? { tip: 'gaurire' as const, ...(o.retragereCompleta !== undefined ? { retragereCompleta: o.retragereCompleta } : {}) } : {}),
        // Teșirea (ADR 0306 §3, felia 16.B↑d-4): peretele, pasul lateral și fundul plat (o freză dreaptă, fără rest: rândul există
        // doar așa, `operatieCuRand`).
        ...(o.tip === 'tesire' && o.tesire ? {
          tip: 'tesire' as const, tesire: { sectiune: o.tesire.sectiune },
          // Perna (ADR 0306 §4, felia 16.B↑e-6): sensul, înălțimea și marginea, fără cheile necunoscute (le păstrează scrierea).
          perna: o.perna ? { sens: o.perna.sens, inaltime: o.perna.inaltime, ...(o.perna.margine !== undefined ? { margine: o.perna.margine } : {}) } : null,
          ...(o.pasLateral !== undefined ? { pasLateral: o.pasLateral } : {}),
          fundPlat: o.fundPlat ? {
            numar: o.fundPlat.scula.numar, diametru: o.fundPlat.scula.diametru, pasLateral: o.fundPlat.pasLateral, origine: origineDin(o.fundPlat.scula),
          } : null,
        } : {}),
        // Textura (ADR 0307, felia 17.A↑d): valorile ei, fără cheile necunoscute (le păstrează scrierea), și distanța dintre rânduri.
        ...(o.tip === 'textura' && o.textura ? {
          tip: 'textura' as const,
          textura: {
            unghi: o.textura.unghi, lungimeMin: o.textura.lungimeMin, lungimeMax: o.textura.lungimeMax, suprapunere: o.textura.suprapunere,
            adancimeMin: o.textura.adancimeMin, samanta: o.textura.samanta, forma: o.textura.forma, margine: o.textura.margine,
          },
          ...(o.pasLateral !== undefined ? { pasLateral: o.pasLateral } : {}),
        } : {}),
      },
    };
  }));
  // Operațiile reliefului (finisarea, ADR 0312 §7; degroșarea, ADR 0313 §7): rândurile lor, cu valorile documentului; editabile
  // din felia 18.1↑d-4 (ADR 0315), cu perechile (operațiile reliefului aceleiași piese, pe un relief comun: marginea și planul
  // zero se scriu pe toate) și celula primului relief, în mm de lume.
  const finisari: FinisareExport[] = lista.flatMap(({ piesa, instanta: inst }) => piesa.operatii.filter(peRelief).map((o): FinisareExport => {
    const e = dupaIdLume.get(`${inst}/${o.noduri[0] ?? ''}`);
    const baza = e ? descriere(e) : (piesa.nume ?? piesa.id);
    const s = o.scula, deg = o.tip === 'degrosare';
    const fin: { readonly unghi?: number; readonly nealiniat?: true; readonly margine?: 'trece'; readonly planZero?: number; readonly podea?: unknown } | undefined = deg ? o.degrosare : o.finisare;
    const perechi = piesa.operatii.filter((x) => peRelief(x) && x !== o && x.noduri.some((n) => o.noduri.includes(n))).map((x) => `${piesa.id}/${x.id}`);
    const celula = e && (e.forma.tip === 'relief' || e.forma.tip === 'model') ? e.forma.celula * Math.sqrt(Math.abs(e.matrice.a * e.matrice.d - e.matrice.b * e.matrice.c)) : undefined;
    // Straturile ascunse ale reliefurilor operației (ADR 0320): nu se taie, iar fișa o spune.
    const ascunse = o.noduri.reduce((n, nod) => ((x) => n + (x && x.forma.tip === 'relief' ? straturiAscunse(x.forma) : 0))(dupaIdLume.get(`${inst}/${nod}`)), 0);
    return {
      ...(ascunse > 0 ? { ascunse } : {}),
      ...(o.zona ? { zona: o.zona.fel } : {}),
      ...cuMaterial,
      cheie: `${piesa.id}/${o.id}`,
      fel: deg ? 'degrosare' : 'finisare', perechi, ...(celula !== undefined ? { celula } : {}),
      ...(deg ? { adaos: o.degrosare?.adaos ?? 0 } : {}),
      descriere: o.noduri.length > 1 ? `${baza} (+${o.noduri.length - 1})` : baza,
      ...(o.rang !== undefined ? { rang: o.rang } : {}),
      scula: {
        numar: s.numar, diametru: s.diametru,
        forma: s.forma?.tip === 'bila' ? 'bila' : s.forma?.tip === 'v' ? 'v' : s.forma?.tip === 'toroidala' ? 'toroidala' : 'plata',
        ...(s.forma?.tip === 'v' ? { unghi: s.forma.unghi, ...(s.forma.varf !== undefined ? { varf: s.forma.varf } : {}) } : {}),
        // Toroidala (felia 18.1↑e, ADR 0319): raza colțului.
        ...(s.forma?.tip === 'toroidala' ? { razaColt: s.forma.raza } : {}),
        // Originea din „Frezele mele” (felia 18.1↑d-5, ADR 0316): nota bibliotecii și Exportă o citesc, ca la celelalte rânduri.
        ...((x) => (x ? { origine: x } : {}))(origineDin(s)),
      },
      pasLateral: o.pasLateral ?? 0, unghi: fin?.unghi ?? 0, aliniat: fin?.nealiniat !== true,
      margine: fin?.margine === 'trece' ? 'trece' : 'perete', ...(fin?.planZero !== undefined ? { planZero: fin.planZero } : {}),
      ...(fin?.podea === 'plan-zero' ? { podeaPlanZero: true as const } : {}),
      adancime: o.adancime, pas: o.pas,
    };
  }));
  return {
    randuri: randuriOp,
    finisari,
    // Ordinea automată a rândurilor (ADR 0133 §3, ADR 0312 §7): primul pas al fiecărei operații în ordinea lucrării fără ranguri
    // (finisările întâi).
    automata: [...new Set(ordinePasi(faraRanguri(doc), 0).map(cheiePas))],
    // Fiecare element al foii, cu prima operație de pe rând care îl taie (ADR 0291, felia 28.8↑j): „Du-mă la …” lângă un refuz al
    // calculului, care vorbește cu id-urile din lume, în orice instanță a piesei.
    operatiiLume: new Map((doc.foi[0]?.instante ?? []).flatMap((i) => (piese.get(i.piesa)?.operatii.filter(peRand) ?? [])
      .flatMap((o) => o.noduri.map((n) => [`${i.id}/${n}`, `${i.piesa}/${o.id}`] as const))).reverse()),
  };
}

export function ExportConectat({
  doc, dupaIdLume, lume, descriere, limba, baza, doarCitire, stare, onExporta, onInchide, onReseteaza: reseteazaAplicatia, onDeschideInMasina, trimite, foaie, numeFoaie, toate, onRaport, onAlegeUrechi, onAlegeIncrucisari,
  config = null, format = 'gcode', onFormat, indexFoaie = 0, onSetari, gcodeOprit, onAbonament,
}: Props) {
  // Banca de burghie a mașinii (ADR 0309 §2), din Setări: o schimbare acolo se vede pe loc în fereastră.
  const banca = useBanca();
  /**
   * Calculul exportului (felia 28.9↑g-2, R3), ținut de fereastră, nu de aplicație (nimic în pornire): `calcul` de la Exportă până
   * vine rezultatul sau refuzul (o stare nouă), cu rezultatul de dinainte ascuns (un fișier vechi nu se ia drept nou); `oprit`
   * după o schimbare care l-a oprit, până la Exportă-ul următor.
   */
  const [calcul, setCalcul] = useState<'calcul' | 'oprit' | null>(null);
  useEffect(() => { if (stare) setCalcul(null); }, [stare]);
  /** Orice schimbare face vechi rezultatul (aplicația îl scoate și oprește calculul); un calcul care rula se spune oprit. */
  const onReseteaza = (): void => {
    setCalcul((c) => (c === 'calcul' ? 'oprit' : c));
    reseteazaAplicatia();
  };
  /**
   * „Mașina mea” (ADR 0295, felia 28.9↑a): postul, unitățile, originea, Z0, Z-ul sigur și parcarea, supracursa cu bifa ei și
   * `$$`-ul, ținute în browser pentru toate proiectele. Textele se țin în fereastră cum le scrie omul; în „Mașina mea” ajung doar
   * cele bune (un Z sigur încă gol nu șterge valoarea ținută).
   */
  const masina = useMasinaMea();
  // Alegerile, cum sunt acum în „Mașina mea”: fereastra le ține pe ale ei și le urmează pe acestea (felia 28.9↑e-2).
  const alegeri = useMemo(() => ({ post: masina.post, unitati: masina.unitati, strategie: masina.strategie, origine: masina.origine, z0: masina.z0 }),
    [masina.post, masina.unitati, masina.strategie, masina.origine, masina.z0]);
  const [supracursa, setSupracursa] = useState(masina.supracursa);
  const [aer, setAer] = useState<SetariAer>(masina.aer);
  const [setariMasina, setSetariMasina] = useState(masina.setari);
  /**
   * Fereastra deschisă urmează depozitul (felia 28.9↑e-2): un câmp schimbat acolo (în altă filă, în Setări, venit din cont) se
   * vede și aici, peste ce arată fereastra, iar rezultatul de până acum devine vechi; un text încă greșit al ei, în alt câmp,
   * rămâne. Propria scriere a ferestrei nu schimbă nimic (fereastra arată deja valoarea). Scrierile ei pleacă doar cu câmpul
   * schimbat, peste valorile de acum (`onAer`), ca un câmp venit între timp să nu fie întors în depozit și, de acolo, în cont.
   */
  const masinaVazuta = useRef(masina);
  useEffect(() => {
    const v = masinaVazuta.current;
    masinaVazuta.current = masina;
    if (v === masina) return;
    let alta = false;
    if (masina.supracursa !== v.supracursa && masina.supracursa !== supracursa) { setSupracursa(masina.supracursa); alta = true; }
    if (masina.setari !== v.setari && masina.setari !== setariMasina) { setSetariMasina(masina.setari); alta = true; }
    const a = cuCampurileSchimbate(aer, v.aer, masina.aer);
    if (a !== aer) { setAer(a); alta = true; }
    // Bifa „și tăieturile cât foaia” vine direct din depozit (fereastra n-o ține), deci se vede singură; rezultatul devine
    // vechi și de la ea (felia 28.9↑e-3). Propria bifare a ferestrei l-a făcut deja vechi: încă o dată nu schimbă nimic.
    if (masina.prinFoaie !== v.prinFoaie) alta = true;
    // La fel drumul cel mai scurt (ADR 0297, S1): vine direct din depozit.
    if (masina.drumScurt !== v.drumScurt) alta = true;
    if (alta) onReseteaza();
  }, [masina]);
  /**
   * Cercurile găuririlor pe foi (ADR 0309 §3, felia 17.C↑e-2), doar cu banca pornită: ale foii active, iar ale tuturor foilor
   * abia când fereastra le cere („Toate foile”), o singură dată pe document.
   */
  const foiBanca = useMemo(() => {
    if (!banca.pornita) return null;
    let toateFoi: FoaieBanca[] | null = null;
    return { activa: foaieBanca(doc, 0), toate: (): FoaieBanca[] => (toateFoi ??= toate.foi.map((_, k) => foaieBanca(toate, k))) };
  }, [doc, toate, banca.pornita]);
  /** Câte găuri merg la bancă și în câte coborâri, cu valorile rândurilor din fereastră (`planFereastra`). */
  const planBanca = useCallback((c: { readonly randuri: readonly RandBanca[]; readonly toateFoile: boolean; readonly supracursa: number; readonly prinFoaie: boolean }): PlanBancaRand => {
    if (!foiBanca) return { gauri: 0, coborari: 0 };
    return planFereastra(c.toateFoile ? foiBanca.toate() : [foiBanca.activa], c.randuri, banca, c.supracursa, c.prinFoaie);
  }, [foiBanca, banca]);
  /**
   * Dialogul de export arată operațiile pieselor de pe foaie (ADR 0025): câte un rând pe operație, cu descrierea primului
   * ei element în prima instanță a piesei. Freza e comună tuturor, până la schimbarea sculei. Se calculează doar cu
   * dialogul deschis, liniar (o hartă a pieselor, o mulțime a celor văzute), o dată pe document și pe limbă.
   */
  const exportFoaie = useMemo(() => {
    const piese = new Map(doc.piese.map((p) => [p.id, p]));
    const lista: PiesaLista[] = [];
    for (const g of grupeFoi(doc)[0]?.piese ?? []) {
      const p = piese.get(g.piesa);
      if (p) lista.push({ piesa: p, instanta: g.instanta });
    }
    return { piese: lista, ...randuriFoii(doc, lista, dupaIdLume, descriere), descrieri: new Map(lume.map((e) => [e.idLume, descriere(e)])) };
    // `limba`: descrierile sunt texte traduse.
  }, [doc, dupaIdLume, lume, descriere, limba]);

  /**
   * Plăcuțele foii cu textul ieșit din ele (ADR 0210 §4, răspunsul 5): o notă, sau confirmarea, dacă omul a ales-o în fereastra
   * CSV. Un obiect nou la fiecare document: o bifă pusă pe plăcuțele de dinainte nu trece pe altele.
   */
  const placute = useMemo(() => placuteIesite(doc, 0), [doc]);
  // Cu „Toate foile” (ADR 0210 §5), plăcuțele tuturor foilor.
  const placuteToate = useMemo(() => placuteIesite(toate), [toate]);

  /**
   * „Toate foile” (ADR 0291, 7a, felia 28.8↑q): rândurile tuturor foilor, grupate pe foi (`grupeFoi`: o piesă la prima foaie pe
   * care e pusă), socotite abia când fereastra le cere (omul alege „Toate foile”) și o singură dată pe document și pe limbă.
   * Fiecare foaie, cu elementele ei în lume, descrierile, ordinea ei automată și grosimea ei.
   */
  const toateFoile = useMemo(() => {
    if (toate.foi.length < 2) return undefined;
    let gata: ToateFoileExport | null = null;
    const socoteste = (): ToateFoileExport => {
      const piese = new Map(toate.piese.map((p) => [p.id, p]));
      const nume = toate.foi.map((f, k) => numeFoii(f, k, (n) => t('foaia.n', { n: String(n) })));
      const operatii: OperatieExport[] = [], finisari: FinisareExport[] = [];
      const descrieri = new Map<string, string>(), operatiiLume = new Map<string, string>();
      const cuRand = (id: string): number => piese.get(id)?.operatii.filter((o) => peRand(o) || peRelief(o)).length ?? 0;
      const alPiesei = (cheie: string): string => cheie.slice(0, cheie.indexOf('/'));
      // Foile de după cea de început ale fiecărei piese comune, cu grosimea lor (felia 28.9↑g-5): urechile ei se judecă și acolo.
      const alteFoi = new Map<string, Array<{ readonly foaie: string; readonly grosime: number | undefined }>>();
      const foi = grupeFoi(toate).map((g) => {
        const f = toate.foi[g.k];
        if (!f) return { id: '', nume: '', chei: [], randuri: [], inauntru: new Map<string, readonly string[]>(), comune: [], goala: true };
        const lumeFoii = elementeFoaie(toate, g.k);
        for (const e of lumeFoii) descrieri.set(e.idLume, descriere(e));
        // Piesele comune, cu prima lor instanță de pe foaia asta: se taie și aici, deci rândurile lor stau și în lista ei, la locul
        // lor, iar riscul ei le vede cu geometria ei (felia 28.9↑g-5). Fișele (valorile) rămân ale foii de început.
        const comune = new Set(g.comune.flatMap((c) => c.piese)), proprii = new Set(g.piese.map((x) => x.piesa));
        const instante = new Map<string, string>();
        for (const i of f.instante) if (comune.has(i.piesa) && !instante.has(i.piesa)) instante.set(i.piesa, i.id);
        const lista = [...g.piese, ...[...instante].map(([piesa, instanta]) => ({ piesa, instanta }))]
          .flatMap((x) => ((p) => (p ? [{ piesa: p, instanta: x.instanta }] : []))(piese.get(x.piesa)));
        const r = randuriFoii(doarFoaia(toate, f.id), lista, new Map(lumeFoii.map((e) => [e.idLume, e])), descriere);
        operatii.push(...r.randuri.filter((o) => proprii.has(alPiesei(o.cheie))));
        finisari.push(...r.finisari.filter((x) => proprii.has(alPiesei(x.cheie))));
        for (const [el, op] of r.operatiiLume) operatiiLume.set(el, op);
        for (const p of comune) alteFoi.set(p, [...(alteFoi.get(p) ?? []), { foaie: nume[g.k] ?? f.id, grosime: f.stoc.grosime }]);
        const toateCheile = ordineAutomata(r.automata, [...r.randuri.map((o) => o.cheie), ...r.finisari.map((x) => x.cheie)]);
        return {
          id: f.id, nume: nume[g.k] ?? f.id,
          chei: toateCheile.filter((c) => proprii.has(alPiesei(c))),
          randuri: toateCheile.map((c) => (proprii.has(alPiesei(c)) ? c : cheieComuna(c, g.k))),
          inauntru: new Map(r.randuri.map((o) => [o.cheie, o.inauntru ?? []] as const)),
          comune: g.comune.map((c) => ({ foaie: nume[c.k] ?? '', operatii: c.piese.reduce((n, id) => n + cuRand(id), 0) })).filter((c) => c.operatii > 0),
          goala: g.goala,
        };
      });
      return {
        foi, operatii: operatii.map((o) => ((a) => (a ? { ...o, alteFoi: a } : o))(alteFoi.get(alPiesei(o.cheie)))), finisari, descrieri, operatiiLume,
        activa: indexFoaie,
      };
    };
    return (): ToateFoileExport => (gata ??= socoteste());
    // `limba`: descrierile și numele foilor sunt texte traduse.
  }, [toate, descriere, limba, indexFoaie]);

  /**
   * Exportă: valorile din dialog, ca operațiile noi ale fiecărei piese de pe foaie (aplicația le scrie într-un singur pas), cu
   * rangul fiecăreia în ordinea omului, 0 … n − 1, sau fără rang în ordinea automată (ADR 0133 §3).
   */
  /**
   * Frezele din „Frezele mele” care merg pe tăietura unui rând (ADR 0300 §4, felia 16.A↑b-3): copia fiecăreia cu T-ul ei
   * preferat (fereastra îl schimbă după celelalte freze), originea, pasul și pasul lateral.
   */
  const { stare: biblioteca, cheie: cheieBiblioteca } = useBibliotecaProiectCuCheie();
  const cont = useContTinut();
  const uid = cont?.uid ?? null;
  /**
   * Frezele bibliotecii cu valorile setului potrivit materialului foii (ADR 0305 §3), și numele seturilor folosite: listele,
   * nota bibliotecii și „Ia valorile noi” le văd așa. Pe materialul foii fiecărui rând (felia 16.A↑g-4): cu „Toate foile”, un
   * rând de pe fag nu primește valorile foii active, de MDF.
   */
  const peMaterial = useMemo(() => bibliotecaPeMaterial(biblioteca.freze), [biblioteca.freze]);
  /** O freză din bibliotecă, cum o primește fereastra (ADR 0300 §4): copia ei, cu originea, pasul, pasul lateral și setul folosit. */
  const oferita = (f: FrezaSalvata, set?: string): FrezaOferita => {
    const s = sculaDinBiblioteca(f, f.numar);
    return {
      id: f.id, nume: f.nume, pas: f.pas, pasLateral: pasLateralDin(f), ...(set !== undefined ? { set } : {}),
      scula: {
        // Forma întreagă (în V, bila, toroidala): rândul le poartă pe toate (felia 16.A↑e-4).
        numar: s.numar, diametru: s.diametru, ...formaRand(s.forma),
        origine: origineDin(s)!,
      },
    };
  };
  /** Frezele `freze` ale bibliotecii pe materialul `material`, cum le primește fereastra, cu setul fiecăreia. */
  const oferitePe = (material: string | null, alege: (freze: readonly FrezaSalvata[]) => readonly FrezaSalvata[]): readonly FrezaOferita[] => {
    const b = peMaterial(material);
    return alege(b.freze).map((f) => oferita(f, b.seturi.get(f.id)));
  };
  const frezeOferite = useMemo(() => {
    const dupaFel = new Map<string, readonly FrezaOferita[]>();
    return (r: Pick<Rand, 'tip' | 'latura'>, material: string | null): readonly FrezaOferita[] => {
      // O etichetă nu e niciodată goală (`materialFoaie`), deci „” e foaia fără etichetă.
      const k = `${material ?? ''}\u0000${r.tip}/${r.latura}`;
      const gata = dupaFel.get(k);
      if (gata) return gata;
      // Adâncimea rândului nu se cere aici: pe o parte, o freză rotundă sub raza colțului își are greșeala pe rând (16.A↑e-6),
      // ca frezele de rest ale buzunarului (16.A↑e-5); lista nu se schimbă la fiecare tastă a adâncimii.
      const lista = oferitePe(material, (f) => frezePotrivite(f, [{ tip: r.tip, latura: r.latura, adancime: Number.POSITIVE_INFINITY }]));
      dupaFel.set(k, lista);
      return lista;
    };
  }, [peMaterial]);
  // Frezele oferite rândurilor reliefului (felia 18.1↑d-5, ADR 0316): cele pe care lucrarea le primește pe finisare (plata, V-ul,
  // bila și, din felia 18.1↑e, toroidala) și pe degroșare (doar plata).
  const frezeRelief = useMemo(() => {
    const dupaFel = new Map<string, readonly FrezaOferita[]>();
    return (fel: 'finisare' | 'degrosare', material: string | null): readonly FrezaOferita[] => {
      const k = `${material ?? ''}\u0000${fel}`;
      const gata = dupaFel.get(k);
      if (gata) return gata;
      const lista = oferitePe(material, (f) => frezePotrivite(f, [{ tip: fel, latura: 'pe-linie' }]));
      dupaFel.set(k, lista);
      return lista;
    };
  }, [peMaterial]);
  // Toată biblioteca cu CAM (ADR 0300 §5, felia 16.A↑b-4), pentru nota „s-a schimbat în bibliotecă” și recunoașterea, pe
  // materialul foii rândului (felia 16.A↑g-4); null cât nu e citită (fereastra nu spune „nu mai e în bibliotecă” înainte să știe).
  const bibliotecaToata = useMemo((): BibliotecaPeFoaie | null => {
    if (!biblioteca.incarcata) return null;
    const peFoaie = new Map<string | null, readonly FrezaOferita[]>();
    return (material) => {
      const gata = peFoaie.get(material);
      if (gata) return gata;
      const lista = oferitePe(material, frezePeRanduri);
      peFoaie.set(material, lista);
      return lista;
    };
  }, [biblioteca.incarcata, peMaterial]);
  /**
   * „Pune-o înapoi în bibliotecă” (ADR 0300 §5, felia 16.A↑b-6): freza din copia de pe rând, în biblioteca proiectului, cu
   * id-ul ei de dinainte și o versiune nouă; în biblioteca unui cont pleacă și în cont (fără dreptul de scriere, rămâne aici,
   * ca orice schimbare). Cu id-ul încă acolo (pusă la loc în altă filă), biblioteca se citește din nou și nota se reface.
   */
  const puneInapoi = async (c: CopieRand): Promise<RezultatInapoi> => {
    const b = frezeMele(cheieBiblioteca);
    const r = await b.puneInapoi(c.id, c.rev + 1, frezaDinCopie(c));
    if (r.ok) {
      if (cheieBiblioteca !== CHEIE_LOCALA && uid !== null && config !== null) trimiteSchimbarea(cheieBiblioteca, uid, config);
      return { ok: true, freza: oferita(r.freza) };
    }
    const p = r.probleme;
    if ('id' in p && p.id === 'exista') { void b.reincarca(); return { ok: false, motiv: 'exista' }; }
    if ('lista' in p && (p.lista === 'plina' || p.lista === 'versiune')) return { ok: false, motiv: p.lista };
    return { ok: false, motiv: 'valori' };
  };

  const exporta = (c: CerereExport): void => {
    const loc = c.ordine ? new Map(c.ordine.map((k, i) => [k, i])) : null;
    const noi = new Map<string, Operatie[]>();
    // Cu „Toate foile” (ADR 0291, 7a), operațiile tuturor pieselor puse pe foi; altfel, ale pieselor foii active.
    const pieseToate = new Map(toate.piese.map((p) => [p.id, p]));
    const deScris = c.toateFoile
      ? grupeFoi(toate).flatMap((g) => g.piese.flatMap((x) => ((p) => (p ? [{ piesa: p }] : []))(pieseToate.get(x.piesa))))
      : exportFoaie.piese;
    for (const { piesa } of deScris) {
      noi.set(piesa.id, piesa.operatii.map((o) => {
        const cheie = `${piesa.id}/${o.id}`;
        // Finisarea (ADR 0312 §7) și degroșarea (ADR 0313 §7): valorile rândului lor (felia 18.1↑d-4; fără schimbare, aceeași
        // operație, la octet), apoi rangul (sau fără el, în ordinea automată).
        if (peRelief(o)) {
          const vr = c.valoriRelief?.get(cheie);
          const { rang: _r, ...fara } = vr ? operatieReliefDinDialog(o, vr) : o;
          void _r;
          const r = loc?.get(cheie);
          return r !== undefined ? { ...fara, rang: r } : fara;
        }
        // Fără rând în fereastră (o freză bilă pe alt fel): rămâne cum e, iar lucrarea o refuză.
        if (!peRand(o)) return o;
        const v = c.valori.get(cheie);
        const { rang: _rang, ...faraRang } = operatieDinDialog(o, v, v?.scula ?? sculaRand(o.scula));
        void _rang;
        const r = loc?.get(cheie);
        return r !== undefined ? { ...faraRang, rang: r } : faraRang;
      }));
    }
    // Banca de burghie (ADR 0309 §5): din Setări, doar pornită; exportul o folosește pe programul foii. Mandrina și motorul
    // (ADR 0392 §1): din Setări, mereu; workerul judecă doar frezele cu lungimea liberă.
    const masinaJudecata = masinaColiziune(setariMandrina());
    // `$$`-ul lipit (ADR 0046 §8): estimarea timpului îl citește, doar dacă e ceva lipit.
    const cuSetari = setariMasina.trim() !== '' ? { ...c, setariMasina } : c;
    setCalcul('calcul');
    onExporta(noi, banca.pornita ? { ...cuSetari, banca, masina: masinaJudecata } : { ...cuSetari, masina: masinaJudecata });
  };

  return (
    <DialogExport
      baza={baza}
      format={format}
      {...(onFormat ? { onFormat } : {})}
      {...(gcodeOprit === undefined ? {} : { gcodeOprit })}
      activaGoala={!areFoaia(doc, 0, true)}
      {...(onAbonament ? { onAbonament } : {})}
      vectori={(f) => f === 'laser'
        ? <FisaLaser doc={toate} indexFoaie={indexFoaie} onInchide={onInchide} />
        : <FisaVectori doc={toate} indexFoaie={indexFoaie} format={f} onInchide={onInchide} {...(onSetari ? { onSetari } : {})} />}
      {...(foaie === undefined ? {} : { foaie })}
      {...(numeFoaie === undefined ? {} : { numeFoaie })}
      {...(doc.foi[0] ? { foaieTipar: (id?: string) => foaieTipar(id === undefined ? doc : doarFoaia(toate, id)) } : {})}
      hartie={hartieRand}
      operatii={exportFoaie.randuri}
      finisari={exportFoaie.finisari}
      creasta={(sc, pas) => creastaPePlan({
        numar: sc.numar, nume: '', diametru: sc.diametru,
        ...(sc.forma === 'bila' ? { forma: { tip: 'bila' as const } } : sc.forma === 'v' ? { forma: { tip: 'v' as const, unghi: sc.unghi ?? 0, ...(sc.varf !== undefined ? { varf: sc.varf } : {}) } }
          : sc.forma === 'toroidala' ? { forma: { tip: 'toroidala' as const, raza: sc.razaColt ?? 0 } } : {}),
      }, pas)}
      ordineAutomata={exportFoaie.automata}
      descrieri={exportFoaie.descrieri}
      operatiiLume={exportFoaie.operatiiLume}
      doarCitire={doarCitire}
      stare={calcul === 'calcul' ? null : stare}
      {...(calcul !== null ? { calcul } : {})}
      onExporta={exporta}
      onInchide={onInchide}
      onReseteaza={onReseteaza}
      setariMasina={setariMasina}
      onSetariMasina={(text: string) => { setSetariMasina(text); schimbaMasinaMea({ setari: text }); }}
      supracursa={supracursa}
      onSupracursa={(text: string) => { setSupracursa(text); schimbaMasinaMea({ supracursa: text }); }}
      aer={aer}
      onAer={(a: SetariAer) => { setAer(a); schimbaMasinaMea({ aer: cuCampurileSchimbate(masinaMea().aer, aer, a) }); }}
      prinFoaie={masina.prinFoaie}
      onPrinFoaie={(bifata: boolean) => { schimbaMasinaMea({ prinFoaie: bifata }); }}
      drumScurt={masina.drumScurt}
      onDrumScurt={(bifata: boolean) => { schimbaMasinaMea({ drumScurt: bifata }); }}
      alegeri={alegeri}
      onAlegeri={schimbaMasinaMea}
      masinaInCont={cont?.drept ? permite(cont.drept, 'cloud', Date.now()) : false}
      {...(onDeschideInMasina ? { onDeschideInMasina } : {})}
      {...(trimite ? { trimite } : {})}
      {...(banca.pornita ? { banca: banca.burghie.length, planBanca } : {})}
      {...(placute ? { placute } : {})}
      {...(placuteToate ? { placuteToate } : {})}
      foi={toate.foi.length}
      {...(toateFoile ? { toateFoile } : {})}
      {...(biblioteca.freze.length > 0 ? { frezeOferite, frezeRelief } : {})}
      bibliotecaToata={bibliotecaToata}
      onPuneInapoi={puneInapoi}
      {...(onRaport ? { onRaport } : {})}
      {...(onAlegeUrechi ? {
        onAlegeUrechi: (cheie: string, u: { readonly numar: number; readonly latime: number; readonly grosime: number }) => {
          // Cheia rândului e `<piesă>/<operație>`; id-urile n-au „/” (`schemaDocument.ts`). Aplicația scoate rezultatul: un calcul
          // care rula se spune oprit.
          setCalcul((c) => (c === 'calcul' ? 'oprit' : c));
          const k = cheie.indexOf('/');
          if (k > 0) onAlegeUrechi({ piesa: cheie.slice(0, k), operatie: cheie.slice(k + 1), ...u });
        },
      } : {})}
      {...(onAlegeIncrucisari ? {
        onAlegeIncrucisari: (cheie: string, p: ParametriIncrucisariRand) => {
          setCalcul((c) => (c === 'calcul' ? 'oprit' : c));
          const k = cheie.indexOf('/');
          if (k > 0) onAlegeIncrucisari({ piesa: cheie.slice(0, k), operatie: cheie.slice(k + 1), ...p });
        },
      } : {})}
    />
  );
}

/**
 * Foaia fișei de lucru (ADR 0293, feliile 28.8↑u și 28.8↑y): mărimea și materialul foii (`doc` e documentul doar cu ea: a celei
 * exportate, sau, cu „Toate foile”, a paginii) și desenul ei, SVG-ul exportului de vectori (ca în raportul foilor), cu liniile
 * cât a 150-a parte din latura mare. Scriitorii vin la cerere, la clic: bucata ferestrei nu-i poartă.
 */
async function foaieTipar(doc: Document): Promise<FoaieTipar> {
  const f = doc.foi[0];
  if (!f) throw new Error('fără foaie');
  const { latime, inaltime, grosime } = f.stoc;
  const [{ scrieSvg }, { vectoriFoaie }] = await Promise.all([import('../io/svgExport.ts'), import('../io/vectori.ts')]);
  const svg = scrieSvg(vectoriFoaie(doc, 0, true), Math.max(latime, inaltime) / 150);
  return { latime, inaltime, grosime, material: materialFoaie(f), desen: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}` };
}

/**
 * Lungimea celei mai scurte căi a unui rând (mm, în lume), cât toate nodurile lui sunt căi deschise (ADR 0306 §1, felia 16.B↑b):
 * rampele canelurii trebuie să încapă pe fiecare. Altfel nimic.
 */
function lungimeCaiDeschise(el: readonly (ElementLume | undefined)[]): number | undefined {
  if (el.length === 0) return undefined;
  let min = Infinity;
  for (const e of el) {
    if (e === undefined || !esteContur(e) || !esteCaleDeschisa(e.forma)) return undefined;
    min = Math.min(min, lungimeCurba(conturElement(e)));
  }
  return min;
}
