import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type KeyboardEvent as TastaReact, type ReactElement, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { CampNumeric } from '../ui/CampNumeric.tsx';
import { useLocClasic } from './locClasic.ts';
import { Rigle, GROSIME_RIGLA, type Zona } from '../canvas/Rigle.tsx';
import type { GestDesen, LinieGhid, Lipeste, Vedere } from '../canvas/protocol.ts';
import type { Cutie } from '../geom/cutie.ts';
import { aliniaza, FELURI_ALINIERE, minimAliniere, type FelAliniere } from '../geom/aliniere.ts';
import { lipeste } from '../geom/lipire.ts';
import '../i18n/editare.ts';
import { mesajeGata } from '../i18n/laCerere.ts';
import { cuMesaje, limba, t, type CheieSimpla } from '../i18n/t.ts';
import type { OptiuniChenar } from '../model/chenar.ts';
import type { RezultatChenarSelectie } from '../model/chenarSelectie.ts';
import type { OptiuniGuilloche, RezultatGuillocheSelectie } from '../model/guillocheSelectie.ts';
import type { Document, FormaDoc, Ghidaj, Nod } from '../model/document.ts';
import { unesteCuFreza } from '../model/unireFreza.ts';
import { areArce, documentTransformat, formeScalate, matriceInclinare, transforma, UNGHI_MAXIM_INCLINARE, type Transformare } from '../model/transformare.ts';
import type { ContextDocument } from '../ui/actiuniDocument.ts';
import type { ProgramOcolit, RezumatJob } from '../ui/actiuniExportTipuri.ts';
import type { StareTraseu } from '../ui/actiuniExportCalcul.ts';
import type { ActiuniFoi, FoaieLista } from '../ui/ListaVectori.tsx';
import type { Program } from '../ir/ir.ts';
import {
  adaugaLaSelectie, aleseInCadru, ancoraLipita, ancoraLovita, citesteRetea, comutaInSelectie, cutieFormelor, cutiiAlese, FARA_TASTE, felCadru, fixulLuiAlt,
  citesteChenar, citesteGuilloche, FORMULAR_RETEA, type FormularRetea, type MotivFormularChenar, type MotivFormularGuilloche, fractiiDinPunct, fractiiPunct, idGhidaj, manerLovit, manereVazute, modManer, numeScurt, punctDinFractii, punctManer,
  PUNCTE_CUTIE, ROTIRE_PX, susEticheta, tasteDin, tinteFoaie, transformareManer, transformareManerLipita, type AltFix, type Fractii, type LipirePunct, type Maner,
  type PunctCutie, type Taste, type TransformareManer,
} from './editareCalcul.ts';
import { instantaLa as alegereLa } from '../model/alegere.ts';
import { straturiEcran } from '../ui/straturiEcran.ts';
import { straturiFoii, type IdStrat } from './straturiRol.ts';
import { stareFilaTrasee } from './traseeFila.ts';
import { doarFoaia, numeFoaie } from '../model/foi.ts';
import { blocText } from '../model/blocText.ts';
import { reliefPentruText } from '../model/stratForma.ts';
import { blocuriPiesei } from '../model/placute.ts';
import { ghidajeAscunse, tineGhidajeAscunse } from './ghidajeVazute.ts';
import { useInFereastra } from './inFereastra.ts';
import { PanouText } from './PanouText.tsx';
import { ManereImagine } from './ManereImagine.tsx';
import { manerImagineLovit } from './manereImagine.ts';
import { textLovit, texteGrupate } from './texteGrupate.ts';
import {
  capatConstrans, cerculElipsa, deseneaza, formaDesenata, LATURI_MAX, LATURI_MIN, TASTA_UNELTEI, TASTE_UNELTE, tasteUneltei, UNELTE_BARA, type FormaDesenata, type ModCerc,
  type Unealta, type UnealtaDesen,
} from './desenCalcul.ts';
import type { CerereCote } from './Cote.tsx';
import { ancoraPanou } from './ancoraPanou.ts';
import { instaleazaFocusInapoi } from '../ui/focusInapoi.ts';
import { urmaresteDensitatea } from '../ui/densitate.ts';
// Calculul acțiunilor `foaie.ghidaje` și `document.muta-instantele` se înregistrează odată cu modulul ăsta.
import { comandaDesenCota, motivCopiereRetea, motivDesen } from '../ui/actiuniDocumentCalcul.ts';
import type { FormaNoua } from '../ui/actiuniDocument.ts';
import { laCerereaListei } from '../ui/coteVedere.ts';
import type { Actiune, Registru, RezultatActiune } from '../ui/actiuni.ts';
import type { CerereExtensiiPaleta } from '../ui/Paleta.tsx';
import type { ElementPaleta } from '../ui/Paleta.tsx';
import type { Semnal } from '../ui/CipuriVedere.tsx';
import { ACTIUNI_EDITARE, ACTIUNI_FISIERE, idAliniere, idUnealta } from './actiuniEditare.ts';
import { registruModulelor } from './actiuniModule.ts';
import { copiiRetea, punctulCopiei, type Retea } from '../model/retea.ts';
import { copiiPeCurba, parcurgere, pozitiePeCurba } from '../model/curba.ts';
import { distantaLaContur } from '../geom/distanta.ts';
import type { Contur } from '../geom/conturBaza.ts';
import { chenarElement, conturElement, esteContur } from '../model/forme.ts';
import { conturZonePeFoaie } from '../model/zonaPanou.ts';
import { cutieVie } from './distanteViiCalcul.ts';
import { descriere } from './descriereElement.ts';
import { elementeFoaie, elementeInstanta, idLume, matriceInstanta, taieturiFoaie } from '../model/lume.ts';
import type { CerereBagheta } from './ModBagheta.tsx';
import type { CerereSculptura, ReliefSculptat } from './ModSculptura.tsx';
import type { PlecareSculptura } from './sculpturaIesiri.ts';
import { culoareCategorie, useSetariBara, type CategorieBara } from './setariBara.ts';
import { useSetariPanza } from './setariPanza.ts';
import { useSetariCote } from './setariCote.ts';
import {
  adaugaNod, arceInCubice, caleDinForma, caleDinNoduri, manereAfisate, manereNod, mutaManer, mutaNod, schimbaTipNod, stergeNod, tipNod, type FormaCale, type NodCuManere, type ParteNod,
  type TipCerut,
} from '../model/noduri.ts';
import { formaPen, nodPus, sePoateInchide } from './penCalcul.ts';
import { FELURI_ARC, type FelArc } from './arcCalcul.ts';
import { Arc } from './UnealtaArc.tsx';
import { conturNoduri, drumSvg, formaNoduri, inversa, laturaLovita, nodLovit, noduriPeEcran } from './noduriCalcul.ts';
import { aplica, IDENTITATE } from '../geom/matrice.ts';
import { citesteNumar, textNumar, valoareDerivata } from '../ui/numar.ts';
import { tastaActiunii } from '../ui/scurtaturi.ts';
import { tineAlegerea, type AlegereGrupare } from '../ui/grupareSurori.ts';
import { ascultaSurori, intrebareaSurori, raspundeSurori } from '../ui/intrebareSurori.ts';
import { folosiri } from '../model/pieseLegate.ts';
import { useLimba } from '../ui/useLimba.ts';
import type { Config } from './config.ts';
import { contTinut, puneCont, useContTinut, type ContTinut } from './dreptCont.ts';
import { seteazaTrimiterea, utilizarea } from './utilizare.ts';
import type { Jurnal } from './jurnalErori.ts';
import { capMeniuCont, initiale, numeButon, randuriMeniuCont, type IdMeniuCont } from './meniuCont.ts';
import { alegereaDeAcum } from '../ui/alegereAranjament.ts';
import { useRaportariNecitite } from './raportariNecitite.ts';
import type { StareVerificare } from './PanouVerificare.tsx';
import type { LinieTaiere } from './PanouTaiere.tsx';
import { optiuniLegare, useOptiuniLegare } from './optiuniLegare.ts';
import { capatDeLegat, type CapatCale } from '../model/legareCapat.ts';
import { PanouLegare } from './PanouLegare.tsx';
import { motivLegare, textLegare } from './textLegare.ts';

// Focusul înapoi pe ce a deschis o fereastră, ascultat înaintea uneltelor desenului (felia 28.1↑v-12; fără `document`, nimic).
instaleazaFocusInapoi();

/** Mesajele modulului, ca date (ADR 0086): cine îl încarcă le așteaptă (`cuMesaje`); un refuz îl vede tot el. */
export const mesaje = mesajeGata();
mesaje.catch(() => undefined);

/**
 * Editarea pe pânză (ADR 0050–0053), la cerere după prima randare: riglele și ghidajele foii, grila, lipirea mutării
 * (dată pânzei), uneltele de desen (gestul dat pânzei, cu previzualizarea), bara uneltelor, a lipirii și a alinierii,
 * săgețile și tastele uneltelor. Documentul se schimbă doar prin acțiuni (`foaie.ghidaje`, `document.muta-instantele`,
 * `document.muta-selectia`, `document.deseneaza`); preferințele (lipirea, grila, laturile poligonului) stau în browser.
 */

/** Pixelii de pe ecran la care o țintă trage. */
export const TOLERANTA_LIPIRE_PX = 6;

const CHEIE_LIPIRE = 'cncvs2.lipire';
const FARA_GHIDAJE: readonly Ghidaj[] = [];
/** Punctul din care pornește ancora transformării (ADR 0240 §A.2), unul din cele 9 ale cutiei; implicit centrul. */
const CHEIE_ANCORA = 'cncvs2.ancora';
/** Colțurile rotunjite la scalarea din mânere (ADR 0240 §F.28): '' = raza rămâne la întindere (implicit). */
const CHEIE_COLTURI = 'cncvs2.colturi';
const FELURI_COLTURI = ['', 'pastreaza', 'scaleaza'] as const;
type FelColturi = (typeof FELURI_COLTURI)[number];
/** Ce ține fix Alt la mânere (ADR 0240 §B.17): ancora (implicit) sau centrul cutiei. */
const CHEIE_ALT_FIX = 'cncvs2.alt-fix';
/** De unde pornește cercul (ADR 0240 §C.19): din centru (implicit) sau din colț. */
const CHEIE_CERC = 'cncvs2.cerc-mod';
/** Felul uneltei Arc (felia 6.X↑): prin trei puncte (implicit) sau din centru; ținut în browser. */
const CHEIE_ARC = 'cncvs2.arc-fel';
/** Numele tastelor din rândul tastelor (ADR 0240 §E.25). */
const NUME_TASTA = { shift: 'Shift', ctrl: 'Ctrl', alt: 'Alt' } as const;
const CHEIE_GRILA = 'cncvs2.grila';
const PAS_GRILA_IMPLICIT = 10;
const CHEIE_LATURI = 'cncvs2.laturi';
const CHEIE_RAZA = 'cncvs2.raza';
const CHEIE_ALINIERE = 'cncvs2.aliniere-stransa';
const CHEIE_ALINIERE_BLOC = 'cncvs2.aliniere-bloc';
const CHEIE_RETEA = 'cncvs2.retea';
const CHEIE_OFFSET = 'cncvs2.offset';
const CHEIE_INCLINARE = 'cncvs2.inclinare';
type FormularInclinare = { readonly x: string; readonly y: string };

/** Formularul înclinării ținut în browser; unul stricat lasă implicitele (15° pe orizontală). */
function inclinareSalvata(): FormularInclinare {
  try {
    const o: unknown = JSON.parse(citeste(CHEIE_INCLINARE) ?? 'null');
    if (typeof o !== 'object' || o === null) return { x: '15', y: '0' };
    const r = o as Record<string, unknown>;
    return { x: typeof r.x === 'string' ? r.x : '15', y: typeof r.y === 'string' ? r.y : '0' };
  } catch {
    return { x: '15', y: '0' };
  }
}

/** Calculul offsetului (ADR 0064): o bucată la cerere, adusă la prima deschidere a panoului (cu motorul CAM). */
type ModulOffset = typeof import('./offsetCalcul.ts');
type FormularOffset = {
  readonly distanta: string; readonly sens: 'exterior' | 'interior'; readonly colturi: 'ca-originalul' | 'rotunjite' | 'ascutite';
  // Căile deschise (ADR 0186, felia 10.7↑b) și limita colțurilor ascuțite, în distanțe.
  readonly deschise: 'stanga' | 'dreapta' | 'banda'; readonly limita: string;
};

/**
 * Formularul offsetului ținut în browser; unul stricat lasă implicitele (5 mm spre exterior, colțurile ca originalul, banda pe
 * căile deschise, limita 4).
 */
function offsetSalvat(): FormularOffset {
  const implicit: FormularOffset = { distanta: '5', sens: 'exterior', colturi: 'ca-originalul', deschise: 'banda', limita: '4' };
  try {
    const x: unknown = JSON.parse(citeste(CHEIE_OFFSET) ?? 'null');
    if (typeof x !== 'object' || x === null) return implicit;
    const o = x as Record<string, unknown>;
    return {
      distanta: typeof o.distanta === 'string' ? o.distanta : '5', sens: o.sens === 'interior' ? 'interior' : 'exterior',
      colturi: o.colturi === 'rotunjite' || o.colturi === 'ascutite' ? o.colturi : 'ca-originalul',
      deschise: o.deschise === 'stanga' || o.deschise === 'dreapta' ? o.deschise : 'banda',
      limita: typeof o.limita === 'string' ? o.limita : '4',
    };
  } catch {
    return implicit;
  }
}

/** Formularul rețelei ținut în browser (ADR 0061); unul stricat sau al altei versiuni lasă implicitele. */
function formularSalvat(): FormularRetea {
  try {
    const x: unknown = JSON.parse(citeste(CHEIE_RETEA) ?? 'null');
    if (typeof x !== 'object' || x === null) return FORMULAR_RETEA;
    const o = x as Record<string, unknown>;
    const text = (k: keyof FormularRetea): string => (typeof o[k] === 'string' ? (o[k] as string) : (FORMULAR_RETEA[k] as string));
    return {
      fel: o.fel === 'cerc' || o.fel === 'curba' || o.fel === 'chenar' || o.fel === 'guilloche' ? o.fel : 'grila', coloane: text('coloane'), randuri: text('randuri'), spatiuX: text('spatiuX'), spatiuY: text('spatiuY'),
      numar: text('numar'), centruX: text('centruX'), centruY: text('centruY'), unghi: text('unghi'), roteste: o.roteste !== false, copiiCurba: text('copiiCurba'),
      pozitieCurba: o.pozitieCurba === 'stanga' || o.pozitieCurba === 'dreapta' ? o.pozitieCurba : 'centru', distantaCurba: text('distantaCurba'),
      formaChenar: o.formaChenar === 'rigid' ? 'rigid' : 'indoit', numarChenar: o.numarChenar === 'latime' || o.numarChenar === 'ales' ? o.numarChenar : 'intins',
      nChenar: text('nChenar'), parteChenar: o.parteChenar === 'inauntru' || o.parteChenar === 'centru' ? o.parteChenar : 'afara',
      decalajChenar: text('decalajChenar'), unghiChenar: text('unghiChenar'), tolerantaChenar: text('tolerantaChenar'),
      felGuilloche: o.felGuilloche === 'epi' || o.felGuilloche === 'rozeta' ? o.felGuilloche : 'hipo',
      razaMareGuilloche: typeof o.razaMareGuilloche !== 'string' && typeof o.RGuilloche === 'string' ? o.RGuilloche : text('razaMareGuilloche'), rGuilloche: text('rGuilloche'), dGuilloche: text('dGuilloche'), straturiGuilloche: text('straturiGuilloche'),
      pasDGuilloche: text('pasDGuilloche'), rotireGuilloche: text('rotireGuilloche'), nGuilloche: text('nGuilloche'), unghiGuilloche: text('unghiGuilloche'),
      scalaGuilloche: text('scalaGuilloche'), rasucireGuilloche: text('rasucireGuilloche'), tolerantaGuilloche: text('tolerantaGuilloche'),
    };
  } catch {
    return FORMULAR_RETEA;
  }
}

/** Forma de sub un punct, fără straturile ascunse sau blocate doar pe ecran (fila Vectori a Clasicului, felia 28.2↑-14). */
function instantaLa(doc: Document, x: number, y: number, toleranta: number, indexFoaie = 0, doarContur = false): string | null {
  return alegereLa(doc, x, y, toleranta, indexFoaie, doarContur, straturiEcran.citeste()?.nealegibile);
}
/** Bara de meniuri a Clasicului (felia 28.2↑-3): adusă doar când aranjamentul are locul ei. */
const BaraMeniuri = lazy(() => import('./BaraMeniuri.tsx').then(cuMesaje).then((m) => ({ default: m.BaraMeniuri }), () => ({ default: () => null })));
const FileStanga = lazy(() => import('./BaraMeniuri.tsx').then(cuMesaje).then((m) => ({ default: m.FileStanga }), () => ({ default: () => null })));
const FileDreapta = lazy(() => import('./BaraMeniuri.tsx').then(cuMesaje).then((m) => ({ default: m.FileDreapta }), () => ({ default: () => null })));
const FileFoi = lazy(() => import('./BaraMeniuri.tsx').then(cuMesaje).then((m) => ({ default: m.FileFoi }), () => ({ default: () => null })));
const ZoomLista = lazy(() => import('./BaraMeniuri.tsx').then(cuMesaje).then((m) => ({ default: m.ZoomLista }), () => ({ default: () => null })));
const BaraContext = lazy(() => import('./BaraMeniuri.tsx').then(cuMesaje).then((m) => ({ default: m.BaraContext }), () => ({ default: () => null })));
/**
 * Vederea 3D (ADR 0057): o bucată la cerere a modulului ăstuia, cu WebGL-ul și calculul ei; adusă abia la primul clic pe
 * „3D”. Dacă nu vine (rețea, o versiune nouă publicată între timp), se spune, în locul plăcii.
 */
const Vedere3D = lazy(() => import('./Vedere3D.tsx').then(cuMesaje).then((m) => ({ default: m.Vedere3D }), () => ({
  default: ({ zona }: { readonly zona: Zona }) => (
    <span className="cip cip-rosu" role="status" data-testid="vedere-3d-neincarcata" style={{ position: 'absolute', left: zona.x + 8, top: zona.y + 8, pointerEvents: 'auto' }}>
      {t('editare.3d.neincarcata')}
    </span>
  ),
})));

/** Fila Sugestii din `/admin` (ADR 0111), unde ajunge poza planșei lăsată de butonul Sugestie. */
const ADRESA_SUGESTII = '/admin#sugestii';

/**
 * Testul pas cu pas al owner-ului (ADR 0072): o bucată doar online, adusă la primul clic pe Test (butonul există doar pe
 * instanța de test). Dacă nu vine, se spune, ca la manual.
 */
const TestPasCuPas = lazy(() => import('./TestPasCuPas.tsx').then((m) => ({ default: m.TestPasCuPas }), () => ({
  default: ({ onInchide }: { readonly onInchide: () => void }) => (
    <button type="button" className="cip cip-rosu" role="status" data-testid="test-neincarcat" onClick={onInchide}
      style={{ position: 'fixed', left: '50%', top: 96, translate: '-50% 0', zIndex: 30, pointerEvents: 'auto' }}>
      {t('editare.manual.neincarcat')}
    </button>
  ),
})));

/**
 * Manualul (documentația live, ADR 0058): fereastra lui, adusă la primul „?” sau F1. Dacă nu vine, se spune, sus pe
 * ecran, până la clic.
 */
const Manual = lazy(() => import('./Manual.tsx').then(cuMesaje).then((m) => ({ default: m.Manual }), () => ({
  default: ({ onInchide }: { readonly onInchide: () => void }) => (
    <button type="button" className="cip cip-rosu" role="status" data-testid="manual-neincarcat" onClick={onInchide}
      style={{ position: 'fixed', left: '50%', top: 96, translate: '-50% 0', zIndex: 20, pointerEvents: 'auto' }}>
      {t('editare.manual.neincarcat')}
    </button>
  ),
})));

/** În locul unei ferestre a contului care nu vine (fără rețea): se spune, sus pe ecran, până la clic. */
function ContNeincarcat({ onInchide }: { readonly onInchide: () => void }): ReactElement {
  return (
    <button type="button" className="cip cip-rosu" role="status" data-testid="cont-neincarcat" onClick={onInchide}
      style={{ position: 'fixed', left: '50%', top: 96, translate: '-50% 0', zIndex: 30, pointerEvents: 'auto' }}>
      {t('editare.cont.neincarcat')}
    </button>
  );
}

/**
 * Panoul contului (ADR 0116 §A3) și raportările (§C): o bucată doar online, cu contul Firebase, adusă din meniul contului
 * (ADR 0120). Fără rețea nu vine: atunci se spune, ca la manual.
 */
const PanouCont = lazy(() => import('./PanouCont.tsx').then(cuMesaje).then((m) => ({ default: m.PanouCont }), () => ({ default: ContNeincarcat })));
const RaportareNoua = lazy(() => import('./PanouCont.tsx').then(cuMesaje).then((m) => ({ default: m.RaportareNoua }), () => ({ default: ContNeincarcat })));
// Bagheta pe relief (ADR 0328, felia 19.1↑m-3): modul pânzei, adus la prima folosire, pornit din panou (evenimentul
// `cncvs2-bagheta`).
/** Numele evenimentului: același în `ConturReliefPanou.tsx` (proba `conturRelief.piesa.test.ts` le compară). */
const EVENIMENT_BAGHETA = 'cncvs2-bagheta';
const ModBagheta = lazy(() => import('./ModBagheta.tsx').then(cuMesaje).then((m) => ({ default: m.ModBagheta }), () => ({ default: () => null })));
// Sculptura pe relief (ADR 0381, felia 22.A↑c): modul pânzei, adus la prima folosire, pornit din panou (evenimentul
// `cncvs2-sculptura`, același în `PanouProprietati.tsx`; proba `relief.sculptura.mod.test.ts` le compară).
const EVENIMENT_SCULPTURA = 'cncvs2-sculptura';
const ModSculptura = lazy(() => import('./ModSculptura.tsx').then(cuMesaje).then((m) => ({ default: m.ModSculptura }), () => ({ default: () => null })));
/**
 * Un mod Sculptează montat: cel deschis (`pleaca` null, cel mult unul) sau unul care își pune tușele de la rând, ascuns; `pleaca`
 * spune ieșirea (din lista ieșirilor, `sculpturaIesiri.ts`; felia 22.A↑-5).
 */
type ModDeschis = { readonly id: number; readonly cerere: CerereSculptura; readonly pleaca: PlecareSculptura | null };
const aceeasiSculptura = (a: CerereSculptura, b: CerereSculptura): boolean => a.instanta === b.instanta && a.nod === b.nod;
/**
 * Cererea „Sculptează…” (felia 22.A↑-3): pe relieful deschis, nimic; pe unul care pleacă, îl redeschide (cu coada lui); altfel
 * un mod nou, iar cel deschis pleacă (își pune tușele de la rând, ascuns, apoi se scoate).
 */
/**
 * Modul deschis pleacă pe ieșirea `cum` (vederea 3D, altă foaie, bagheta; felia 22.A↑-4): își pune tușele de la rând, ascuns, apoi se
 * scoate; pe altă foaie, le spune (relieful nu mai e pe foaia activă).
 */
const plecaToate = (cum: PlecareSculptura) => (s: readonly ModDeschis[]): readonly ModDeschis[] => (s.some((x) => x.pleaca === null) ? s.map((x) => (x.pleaca !== null ? x : { ...x, pleaca: cum })) : s);
/**
 * Stratul de pe ecran (Clasicul, 28.2↑-14) care oprește sculptura reliefului: motivul, dacă instanța e pe un strat ascuns sau
 * blocat; altfel null (felia 22.A↑-4: modul nu ocolește lacătul).
 */
function blocareSculptura(s: { readonly ascunse: ReadonlySet<string>; readonly nealegibile: ReadonlySet<string> } | null, instanta: string): 'motiv.strat-ascuns-sculptura' | 'motiv.strat-blocat-sculptura' | null {
  if (!s?.nealegibile.has(instanta)) return null;
  return s.ascunse.has(instanta) ? 'motiv.strat-ascuns-sculptura' : 'motiv.strat-blocat-sculptura';
}
function cuSculptura(s: readonly ModDeschis[], c: CerereSculptura, id: () => number): readonly ModDeschis[] {
  const deschis = s.find((x) => x.pleaca === null);
  if (deschis && aceeasiSculptura(deschis.cerere, c)) return s;
  const revine = s.find((x) => x.pleaca !== null && aceeasiSculptura(x.cerere, c));
  const t = s.map((x) => (x === deschis ? { ...x, pleaca: 'alt-relief' as const } : x === revine ? { ...x, pleaca: null } : x));
  return revine ? t : [...t, { id: id(), cerere: c, pleaca: null }];
}
const RaportarileMele = lazy(() => import('./PanouCont.tsx').then(cuMesaje).then((m) => ({ default: m.RaportarileMele }), () => ({ default: ContNeincarcat })));

/**
 * Verificarea vectorilor (ADR 0124 §7): lista din panou și locurile de pe pânză, o bucată adusă la primul clic pe butonul
 * ei. Dacă nu vine, panoul o spune, în locul listei.
 */
const PanouVerificare = lazy(() => import('./PanouVerificare.tsx').then(cuMesaje).then((m) => ({ default: m.PanouVerificare }), () => ({
  default: () => <p className="motiv-retea" role="status" data-testid="verificare-neincarcata">{t('editare.verificare.neincarcata')}</p>,
})));
const MarcajeVerificare = lazy(() => import('./PanouVerificare.tsx').then(cuMesaje).then((m) => ({ default: m.MarcajeVerificare }), () => ({ default: () => null })));

/**
 * Tăierea vectorilor (ADR 0180 §3, felia 10.3↑): panoul Taie și linia de pe pânză, o bucată adusă la primul clic pe butonul ei.
 * Dacă nu vine, panoul o spune.
 */
// Banda întrebării pentru o piesă pusă de mai multe ori (felia 10.3↑m): la cerere, când calculul unei tăieri o pune.
// Distanțele vii (ADR 0331 §2): o bucată mică, adusă cât e ceva ales (înainte de prima mutare).
const DistanteVii = lazy(() => import('./DistanteVii.tsx').then((m) => ({ default: m.DistanteVii }), () => ({ default: () => null })));
const IntrebareSurori = lazy(() => import('./IntrebareSurori.tsx').then(cuMesaje).then((m) => ({ default: m.IntrebareSurori }), () => ({ default: () => null })));
const PanouTaiere = lazy(() => import('./PanouTaiere.tsx').then(cuMesaje).then((m) => ({ default: m.PanouTaiere }), () => ({
  default: () => <p className="motiv-retea" role="status" data-testid="taiere-neincarcata">{t('editare.taiere.neincarcata')}</p>,
})));
const LiniaTaierii = lazy(() => import('./PanouTaiere.tsx').then(cuMesaje).then((m) => ({ default: m.LiniaTaierii }), () => ({ default: () => null })));
/**
 * Conversia vectorilor (ADR 0180 §8, §10; felia 10.3↑d): panoul Convertește, adus la primul clic pe butonul lui, în aceeași
 * bucată cu panoul Taie (o singură foaie de stil, `taiere.css`). Dacă nu vine, panoul o spune.
 */
const PanouConversie = lazy(() => import('./PanouTaiere.tsx').then(cuMesaje).then((m) => ({ default: m.PanouConversie }), () => ({
  default: () => <p className="motiv-retea" role="status" data-testid="conversie-neincarcata">{t('editare.conversie.neincarcata')}</p>,
})));
/**
 * Unealta Cuțit (ADR 0181, felia 10.3↑f): bara, urma și tăierea ei vin în bucata tăierii, la prima alegere a uneltei. Dacă nu
 * vine, un cip o spune; editarea merge mai departe.
 */
const UnealtaCutit = lazy(() => import('./PanouTaiere.tsx').then(cuMesaje).then((m) => ({ default: m.UnealtaCutit }), () => ({
  default: () => <span className="cip cip-rosu noduri-sfat" role="status" data-testid="cutit-neincarcat">{t('editare.cutit.neincarcat')}</span>,
})));
/**
 * Cotele (ADR 0330 §5, felia 10.4↑a-2): desenul lor pe pânză și unealta Cote vin într-o bucată a lor, la prima apăsare pe D
 * sau M, sau cu prima foaie care are cote. Dacă nu vine, un cip o spune (doar cu unealta aleasă); editarea merge mai departe.
 */
const StratCote = lazy(() => import('./Cote.tsx').then((m) => ({ default: m.StratCote }), () => ({
  default: (q: { readonly unealta: boolean }) => (q.unealta
    ? <span className="cip cip-rosu noduri-sfat" role="status" data-testid="cote-neincarcate">{t('editare.cote.neincarcate')}</span> : null),
})));

/**
 * Ușa interfeței de acum, pentru ajutorul după context (F1): o fereastră a aplicației deschisă (exportul, importul,
 * paleta, Aspectul, Frezele mele, Setări), apoi fereastra care acoperă Proiectarea (Mașina, ADR 0132 §8, sau a unei extensii, ADR 0160 §A), apoi vederea 3D,
 * altfel unealta aleasă. Id-urile sunt cele din `%% acopera:` ale manualului.
 */
function usaDeAcum(unealta: Unealta, vedere3d: boolean, activ: boolean, acoperita: string): string {
  if (document.querySelector('[aria-labelledby="export-titlu"]')) return 'export.gcode';
  if (document.querySelector('[aria-labelledby="import-titlu"]')) return 'import.svg';
  if (document.querySelector('.paleta[role="dialog"]')) return 'vedere.paleta';
  if (document.querySelector('[aria-labelledby="aspect-titlu"]')) return 'vedere.aspect';
  if (document.querySelector('[aria-labelledby="freze-titlu"]')) return 'vedere.freze';
  if (document.querySelector('[aria-labelledby="setari-titlu"]')) return 'vedere.setari';
  if (document.querySelector('[aria-labelledby="proiecte-titlu"]')) return 'vedere.proiecte';
  if (!activ) return acoperita;
  if (vedere3d) return 'trasee.vedere-3d';
  return `unealta.${unealta}`;
}
/** Raza cercului pus cu un clic, fără tragere (ADR 0052), până o schimbă omul. */
const RAZA_IMPLICITA = 15;
/** O tragere mai scurtă de atât (pe ecran) nu desenează nimic. */
const MINIM_DESEN_PX = 3;

/** Cât stă la vedere mesajul unei acțiuni în zona „mesaj” (felia 28.1↑h). */
const MESAJ_MS = 6_000;

function citeste(cheie: string): string | null {
  try {
    return localStorage.getItem(cheie);
  } catch {
    return null;
  }
}
function scrieLocal(cheie: string, valoare: string): void {
  try {
    localStorage.setItem(cheie, valoare);
  } catch {
    // Fără stocare (fereastră privată, date blocate): preferința ține doar cât pagina.
  }
}

/** Starea „în calcul” a chenarului, un singur obiect: setată din nou, nu mai redesenează editarea (recenzia lui 10.8↑b). */
const inCalcul: StareChenar = { fel: 'calcul' };
/** Calculul chenarului (ADR 0187, felia 10.8↑b): în curs, gata (pe documentul de atunci), sau căzut. */
type StareChenar = { readonly fel: 'calcul' } | { readonly fel: 'gata'; readonly doc: Document; readonly rez: RezultatChenarSelectie | RezultatGuillocheSelectie } | { readonly fel: 'eroare' };
type Extra = Partial<Pick<ContextDocument, 'selectie' | 'ghidajeNoi' | 'imaginiNoi' | 'coteNoi' | 'desenCota' | 'formeNoi' | 'deplasari' | 'deplasare' | 'formaNoua' | 'transformare' | 'alese' | 'retea' | 'formaEditata' | 'sterge' | 'nodEditat' | 'instantaEditata' | 'textNou' | 'reparatie' | 'taiere' | 'conversie' | 'foaieTinta' | 'grupareSurori' | 'operatiiNoi'>>;

/** Ca la pânză: cât de departe de contur prinde un clic (px) și de la cât începe o tragere (px). */
const TOLERANTA_CLIC_PX = 4;
const PRAG_CADRU_PX = 3;
type Punct = { readonly x: number; readonly y: number };

export type ProprietatiEditare = {
  readonly doc: Document;
  /** Foaia activă a ferestrei (ADR 0210 §1): locul ei în lista foilor și id-ul ei. Pe ea se desenează, se alege și se taie. */
  readonly indexFoaie: number;
  readonly idFoaie: string;
  readonly selectie: readonly string[];
  readonly cutie: Cutie | null;
  readonly vedere: Vedere;
  readonly marime: { readonly latime: number; readonly inaltime: number };
  readonly linii: readonly LinieGhid[];
  /** Mutarea de acum a selecției, în mm (zero fără mutare): distanțele vii (ADR 0331 §2). */
  readonly deplasare?: { readonly dx: number; readonly dy: number };
  readonly zona: RefObject<HTMLElement | null>;
  readonly doarCitire: boolean;
  /** Rulează o acțiune a documentului prin ușa aplicației (garda dialogului deschis), cu rezultatul ei (motivul unui refuz). */
  readonly ruleaza: (id: string, extra: Extra) => RezultatActiune;
  /**
   * Clicul pe traseu (ADR 0183 §1, felia 10.5↑b): cu „Arată traseul”, instanța mișcării de tăiere de lângă punct (mm), sau
   * null. Un clic pe traseu nu pornește cadrul selecției: trece la pânză, care alege piesa.
   */
  readonly traseuLa?: (x: number, y: number, toleranta: number) => string | null;
  /** Deschide dialogul „Așază pe foi” (ADR 0210 §3), pe foaia activă. */
  readonly onAseaza?: () => void;
  /** Fereastra Aspectul (ADR 0250 §3), din rândul ei din meniul contului. */
  readonly onAspect?: () => void;
  /** Fereastra „Frezele mele” (ADR 0300 §3), din rândul ei din meniul contului. */
  readonly onFreze?: () => void;
  /** „Abonamentul…” din meniul contului (ADR 0400 §D, felia 29.A↑e). */
  readonly onAbonament?: () => void;
  /** Fereastra Setări (ADR 0330 §6): din meniul contului și din ⚙ al uneltei Cote. */
  readonly onSetari?: () => void;
  /** Fereastra „Proiectele” (ADR 0370 §6), din rândul ei din meniul contului. */
  readonly onProiecte?: () => void;
  /** „Toate foile pe pânză” (ADR 0210 §1): cotele foilor vecine se văd și ele, după setare (ADR 0330, felia a-4). */
  readonly toateFoile?: boolean;
  /** Uneltele carcasei din extensia barei (felia 28.2↑-39; la Insule, „Arată traseul”), puse în grupul vederii, înaintea lui 3D. */
  readonly extensieCarcasa?: ReactNode;
  /** Mânerul de rotire al Transformării e pe pânză (bara selecției îi lasă loc; felia 28.2↑-41). */
  readonly onRotire?: (pePanza: boolean) => void;
  /**
   * Programul ultimului export ocolit (ADR 0395 §5), doar cât documentul și foaia activă sunt cele ale exportului: „Tăiat” din
   * vederea 3D îl simulează pe el.
   */
  readonly programOcolit?: ProgramOcolit;
  /** Lipirea mutării, dată pânzei (null: lipirea oprită sau modulul plecat). */
  readonly onLipeste: (f: Lipeste | null) => void;
  /** Gestul uneltei de desen, dat pânzei (null: selecția, sau modulul plecat). */
  readonly onDesen: (f: GestDesen | null) => void;
  /**
   * Ascultătorul refuzurilor venite de la tastatură sau din paletă, dat aplicației (null: modulul plecat): Ctrl+G și
   * Ctrl+Shift+G trec prin ușa ei, iar motivul se spune lângă butoane, ca la clic.
   */
  readonly onRefuz: (f: ((id: string, motiv: CheieSimpla) => boolean) | null) => void;
  /**
   * Registrul documentului (ADR 0254 §2, felia 28.2↑-2): la montare, modulul își pune în el acțiunile (uneltele, alinierea,
   * oglindirea, înclinarea, offsetul, booleanul, verificarea, Lipire, Grilă, vederea 3D), ca paleta, meniurile și carcasa
   * să le ruleze prin aceeași ușă, fără ramuri noi în pornire; la demontare le scoate.
   */
  readonly registru?: Registru<ContextDocument>;
  /**
   * Zona „mesaj” (felia 28.1↑h, ADR 0250): acțiunea care a scris documentul de acum (cea ținută minte de aplicație pentru lista
   * versiunilor, ADR 0370 §5) și numele unei acțiuni, în limba de acum.
   */
  readonly actiuneScrisa?: { readonly current: string | null };
  readonly numeActiune?: (id: string) => string | null;
  /** Pornirea legării căilor (ADR 0182), dată aplicației pentru Ctrl+J și paletă (null: modulul plecat). */
  readonly onLegare: (f: (() => void) | null) => void;
  /**
   * Testul pas cu pas (ADR 0072), deschis la pornire: doar pe instanța de test (și local), la adresa cu `?test` (din 31.10,
   * fără buton în bară, la cererea owner-ului; codul rămâne, pentru tutorialul de mai târziu), cu versiunea și instanța
   * pentru raport.
   */
  readonly test?: { readonly versiune: string; readonly instanta: string };
  /** Butonul Sugestie (ADR 0111), în extensia barei, lângă „?”: doar în afara instanței live (și local), fără `?test`. */
  readonly sugestie?: boolean;
  /** Configurația instanței, pentru panoul contului (ADR 0116 §A3); null: config.json n-a venit. */
  readonly config?: Config | null;
  /** Jurnalul local de erori: o raportare duce amprentele erorilor din sesiune (ADR 0116 §11). */
  readonly jurnal?: Pick<Jurnal, 'citeste'>;
  /** Se poate reface un pas al proiectului (Ctrl+Shift+Z redeschide un desen Pen doar dacă nu, ADR 0074 §4). */
  readonly reface?: boolean;
  /**
   * Fereastra Proiectare e cea de acum (ADR 0132 §3; implicit, da). Acoperită de Mașina, tastele desenului (uneltele, săgețile,
   * Escape, oglindirea, nodurile) nu ating desenul pe care omul nu-l vede; F1 deschide capitolul mașinii, iar meniul contului
   * merge ca oriunde. Tot oprit stă editorul cât ține un mod al pânzei (urechile alese, „Calibrează” și „Trasează…” din
   * imaginea foii, felia 25.8↑b): cadrul selecției, textul, Pen-ul și mânerele (ale formelor și ale imaginilor) nu iau clicurile
   * modului.
   */
  readonly activ?: boolean;
  /** Cât ține un mod al pânzei pornit din afara editorului (locurile urechilor, încrucișările, imaginea de pe foaie). */
  readonly inMod?: boolean;
  /** Ușa ferestrei care acoperă Proiectarea, pentru F1 (implicit, Mașina; fereastra unei extensii, ADR 0160 §A). */
  readonly usaAcoperita?: string;
  /**
   * Bara de meniuri a Clasicului (ADR 0254 §2, felia 28.2↑-3), dacă aranjamentul are locul `meniuri`: acțiunile registrelor
   * (aceeași listă ca a paletei) și ușa carcasei care le rulează.
   */
  readonly meniuri?: {
    readonly elemente: () => readonly ElementPaleta[]; readonly executa: (id: string) => unknown;
    /** Zoomul ca listă din bara de stare (felia 28.2↑-4): scara de acum și cererea unui zoom relativ, în jurul mijlocului. */
    readonly scara: Semnal<number | null>; readonly zoomLa: (factor: number) => void;
    /** Traseul și timpul lui, pentru fila Trasee a Clasicului (felia 28.2↑-29), ca în cipul din bara de jos. */
    readonly traseu?: StareTraseu | null; readonly timp?: { readonly program: Program; readonly r: RezumatJob } | null;
    /** Foile proiectului, pentru filele de sub pânză ale Clasicului (felia 28.2↑-15): ca în listă, cu meniul foii; null: doar citit. */
    readonly foi?: readonly FoaieLista[]; readonly activeazaFoaia?: (id: string) => void; readonly actiuniFoi?: ActiuniFoi | null;
  };
};

// Evenimentul paletei, același din `src/ui/Paleta.tsx` și `src/extensii/descoperire.ts` (o probă îi ține egali): gazda
// extensiilor (adusă la cerere) cere fișierul sau deschide extensia (felia 28.2↑-7).
const EVENIMENT_EXTENSII = 'cncvs2-extensii';
/** Acțiunile clipboardului, al căror refuz venit din tastatură se spune în zona „mesaj” (felia 28.2↑-8). */
const CLIPBOARD: ReadonlySet<string> = new Set(['document.copiaza', 'document.decupeaza', 'document.lipeste', 'document.lipeste-pe-loc']);
function cereGazdeiExtensiilor(d: CerereExtensiiPaleta): void {
  window.dispatchEvent(new CustomEvent(EVENIMENT_EXTENSII, { detail: d }));
}

/** Tasta unei acțiuni a editării, din aceleași hărți ca butoanele; null pentru una fără tastă. */
function tastaEditare(id: string): string | null {
  if (id.startsWith('unealta.')) return TASTA_UNELTEI[id.slice('unealta.'.length) as Unealta] ?? null;
  return id === 'vectori.oglindeste-orizontal' ? 'Shift+H' : id === 'vectori.oglindeste-vertical' ? 'Shift+V' : id === 'vedere.lipire' ? 'Shift+L' : null;
}

export function Editare(p: ProprietatiEditare): ReactElement | null {
  const virgula = useLimba() === 'ro';
  const { doc, selectie, cutie, vedere, marime, ruleaza, onLipeste, onDesen, onRefuz, indexFoaie, idFoaie } = p;
  // Ultimul desen al Pen-ului (ADR 0074 §4): pașii lui și proiectul de dinainte / de după, ca Ctrl+Shift+Z să-l redeschidă.
  const ultimulPen = useRef<{ readonly desen: DesenPen; readonly inainte: Document; dupa: Document | null } | null>(null);
  useEffect(() => {
    const u = ultimulPen.current;
    if (u && u.dupa === null && doc !== u.inainte) u.dupa = doc;
  }, [doc]);
  // Desenul redeschis intră o singură dată în Pen (la schimbarea cheii); după, Pen-ul pornește gol.
  const [penRedeschis, setPenRedeschis] = useState<{ readonly cheie: number; readonly desen: DesenPen | null }>({ cheie: 0, desen: null });
  const foaie = doc.foi[indexFoaie];
  // Documentul văzut din foaia activă (ADR 0210 §5), pentru vederea 3D: ținut, ca simularea să nu se refacă la fiecare randare.
  const docFoaie = useMemo(() => doarFoaia(doc, idFoaie), [doc, idFoaie]);
  const ghidaje = useMemo(() => foaie?.ghidaje ?? [], [foaie]);
  // Comutatorul Ghidaje (felia 28.1↑t): ascunse doar pe ecran, fără lipire de ele; documentul le păstrează.
  const [ghidajeAscunsePe, setGhidajeAscunse] = useState(ghidajeAscunse);
  const ghidajeVazute = ghidajeAscunsePe ? FARA_GHIDAJE : ghidaje;
  const arataGhidajele = (da: boolean): void => { setGhidajeAscunse(!da); tineGhidajeAscunse(!da); };
  // Ancora transformării (ADR 0240 §A): pornește din punctul ales în selector (ținut în browser), se trage cu mâna (fracțiile ei
  // pe cutia selecției), iar o selecție nouă o întoarce în punctul ales; nu se ține în proiect (răspunsul 1a).
  const [startAncora, setStartAncora] = useState<PunctCutie>(() => {
    const v = citeste(CHEIE_ANCORA);
    return PUNCTE_CUTIE.find((k) => k === v) ?? 'c';
  });
  const [ancoraLibera, setAncoraLibera] = useState<Fractii | null>(null);
  const cheieSelectie = selectie.join(' ');
  useEffect(() => { setAncoraLibera(null); }, [cheieSelectie]);
  const ancora = cutie ? punctDinFractii(cutie, ancoraLibera ?? fractiiPunct(startAncora)) : null;
  // După o transformare în jurul ei (rotirea, Alt, oglindirea, înclinarea), ancora rămâne pe loc: fracțiile ei pe cutia nouă.
  const ancoraDeTinut = useRef<Punct | null>(null);
  useEffect(() => {
    const a = ancoraDeTinut.current;
    if (!a || !cutie) return;
    ancoraDeTinut.current = null;
    setAncoraLibera(fractiiDinPunct(cutie, a));
  }, [cutie]);
  const alegeStartAncora = (k: PunctCutie): void => {
    setStartAncora(k);
    setAncoraLibera(null);
    scrieLocal(CHEIE_ANCORA, k);
  };
  const [colturi, setColturi] = useState<FelColturi>(() => {
    const v = citeste(CHEIE_COLTURI);
    return FELURI_COLTURI.find((k) => k === v) ?? '';
  });
  const [altFix, setAltFix] = useState<AltFix>(() => (citeste(CHEIE_ALT_FIX) === 'centru' ? 'centru' : 'ancora'));
  const [modCerc, setModCerc] = useState<ModCerc>(() => (citeste(CHEIE_CERC) === 'colt' ? 'colt' : 'centru'));
  const [felArc, setFelArc] = useState<FelArc>(() => (citeste(CHEIE_ARC) === 'centru' ? 'centru' : 'trei'));
  const [lipire, setLipire] = useState(() => citeste(CHEIE_LIPIRE) !== '0');
  const [grila, setGrila] = useState<{ readonly pornita: boolean; readonly pas: number }>(() => {
    const s = citeste(CHEIE_GRILA);
    const n = s === null ? null : citesteNumar(s.replace(/^-/, ''));
    return { pornita: s !== null && !s.startsWith('-') && n !== null && n > 0, pas: n !== null && n > 0 ? n : PAS_GRILA_IMPLICIT };
  });
  const [textPas, setTextPas] = useState(() => textNumar(grila.pas));

  const alese = useMemo(() => new Set(selectie), [selectie]);
  // Straturile ascunse sau blocate doar pe ecran (fila Vectori a Clasicului, felia 28.2↑-14), cum le publică editarea.
  const ecranStraturi = useSyncExternalStore(straturiEcran.asculta, straturiEcran.citeste);
  // Lipirea (28.2↑-30): un strat ascuns nu dă ținte (nu-l vezi); unul blocat da (se vede, doar nu se alege).
  const faraLipire = useMemo(() => {
    const a = ecranStraturi?.ascunse;
    return a && a.size > 0 ? new Set([...alese, ...a]) : alese;
  }, [alese, ecranStraturi]);
  const ascunsePeEcran = useMemo(() => ecranStraturi?.ascunse ?? new Set<string>(), [ecranStraturi]);
  // Zonele operațiilor reliefului ale pieselor alese (ADR 0350, felia 20.1↑f-5), desenate pe planșă.
  const zonePlansa = useMemo(() => conturZonePeFoaie(doc, indexFoaie, alese), [doc, indexFoaie, alese]);
  const tinte = useMemo(() => tinteFoaie(doc, faraLipire, !ghidajeAscunsePe, indexFoaie), [doc, faraLipire, indexFoaie, ghidajeAscunsePe]);
  // Un ghidaj tras se lipește de foaie, de forme și de grilă (nu de celelalte ghidaje: ar trage spre el însuși).
  const tinteFaraGhidaje = useMemo(() => tinteFoaie(doc, ascunsePeEcran, false, indexFoaie), [doc, indexFoaie, ascunsePeEcran]);
  const pasGrila = grila.pornita ? grila.pas : null;

  // Uneltele de desen (ADR 0051): unealta aleasă rămâne după o formă; capetele gestului se lipesc ca puncte.
  const [unealta, setUnealta] = useState<Unealta>('selectie');
  // Altă unealtă: un desen redeschis și lăsat nu mai vine înapoi la întoarcerea în Pen.
  useEffect(() => {
    if (unealta !== 'pen') setPenRedeschis((x) => (x.desen ? { cheie: x.cheie, desen: null } : x));
  }, [unealta]);
  // Unealta aleasă, în utilizarea aplicației (ADR 0262): doar o schimbare, nu Selecția de la deschidere.
  const primaUnealta = useRef(true);
  useEffect(() => {
    if (primaUnealta.current) primaUnealta.current = false;
    else utilizarea.unealta(unealta);
  }, [unealta]);
  const [laturi, setLaturi] = useState(() => {
    const n = Number(citeste(CHEIE_LATURI));
    return Number.isInteger(n) && n >= LATURI_MIN && n <= LATURI_MAX ? n : 6;
  });
  const [traseu, setTraseu] = useState<{ readonly a: Punct; readonly b: Punct; readonly taste: Taste } | null>(null);
  const [raza, setRaza] = useState(() => {
    const n = citesteNumar(citeste(CHEIE_RAZA) ?? '');
    return n !== null && n > 0 ? n : RAZA_IMPLICITA;
  });
  const [textRaza, setTextRaza] = useState(() => textNumar(raza));
  // Secțiunea Aliniere a extensiei barei (ADR 0053): mereu acolo, strânsă spre stânga la cerere; starea, în browser.
  const [stransa, setStransa] = useState(() => citeste(CHEIE_ALINIERE) === '1');
  // Alinierea ca bloc (ADR 0150): cutia comună a formelor alese, față de foaie; ținută în browser, ca Lipirea.
  const [bloc, setBloc] = useState(() => citeste(CHEIE_ALINIERE_BLOC) === '1');
  // Vederea 3D (ADR 0057): în locul pânzei 2D, cât e pornită; nu se ține minte (ar porni o simulare la fiecare pornire).
  const [vedere3d, setVedere3d] = useState(false);
  const vedere3dRef = useRef(vedere3d);
  vedere3dRef.current = vedere3d;
  // Fereastra Proiectare e cea de acum (ADR 0132): ascultătorii tastaturii o citesc de aici, fără să se reînregistreze.
  // Bagheta pe relief (felia 19.1↑m-3): cerută de panou printr-un eveniment al ferestrei (panoul și editarea nu se importă);
  // cât ține, editorul e oprit, ca la celelalte moduri ale pânzei.
  const [bagheta, setBagheta] = useState<CerereBagheta | null>(null);
  useEffect(() => {
    const porneste = (e: Event): void => {
      const d = (e as CustomEvent<unknown>).detail;
      if (typeof d !== 'object' || d === null) return;
      const { instanta, nod, toleranta } = d as Record<string, unknown>;
      if (typeof instanta === 'string' && typeof nod === 'string' && typeof toleranta === 'number' && Number.isFinite(toleranta) && toleranta >= 0) {
        // Alt mod al pânzei oprește Sculptează (felia 22.A↑-4): el pleacă, cu tușele lui de la rând.
        setSculpturi(plecaToate('bagheta'));
        setBagheta({ instanta, nod, toleranta });
      }
    };
    window.addEventListener(EVENIMENT_BAGHETA, porneste);
    return () => { window.removeEventListener(EVENIMENT_BAGHETA, porneste); };
  }, []);
  useEffect(() => { setBagheta(null); }, [idFoaie]);
  // Sculptura pe relief (felia 22.A↑c): la fel, din panou, printr-un eveniment al ferestrei; cât ține, editorul e oprit.
  // Un mod care iese cu tușe la rând (vederea 3D, altă foaie, „Sculptează…” pe alt relief; felia 22.A↑-3) rămâne montat, ascuns
  // („pleacă”), cât își pune tușele, apoi se scoate singur; cheia lui nu se schimbă, deci nici coada. Fereastra Mașina sau un alt
  // mod al pânzei (`p.activ`) doar îl oprește: tușele trimise se pun la întoarcere.
  const [sculpturi, setSculpturi] = useState<readonly ModDeschis[]>([]);
  const nrSculptura = useRef(0);
  useEffect(() => {
    const porneste = (e: Event): void => {
      const d = (e as CustomEvent<unknown>).detail;
      if (typeof d !== 'object' || d === null) return;
      const { instanta, nod } = d as Record<string, unknown>;
      if (typeof instanta !== 'string' || typeof nod !== 'string') return;
      setBagheta(null);
      // Un mod pornit din panou cu vederea 3D deschisă o închide (ADR 0350, 20.1↑l-2), ca la celelalte moduri ale pânzei.
      setVedere3d(false);
      setSculpturi((s) => cuSculptura(s, { instanta, nod }, () => ++nrSculptura.current));
    };
    window.addEventListener(EVENIMENT_SCULPTURA, porneste);
    return () => { window.removeEventListener(EVENIMENT_SCULPTURA, porneste); };
  }, []);
  // Vederea 3D deschisă și altă foaie fac modul să plece; închiderea vederii 3D nu (un mod pornit din panou o închide singur).
  useEffect(() => { if (vedere3d) setSculpturi(plecaToate('vedere3d')); }, [vedere3d]);
  useEffect(() => { setSculpturi(plecaToate('foaie')); }, [idFoaie]);
  const sculptura = sculpturi.find((x) => x.pleaca === null)?.cerere ?? null;
  const reliefuriSculptate = useMemo((): ReadonlyMap<number, ReliefSculptat | null> => {
    const el = sculpturi.length > 0 ? elementeFoaie(docFoaie, 0) : [];
    return new Map(sculpturi.map((x) => {
      const e = el.find((y) => y.instanta === x.cerere.instanta && y.nod === x.cerere.nod);
      return [x.id, e && e.forma.tip === 'relief' ? { forma: e.forma, matrice: e.matrice } : null];
    }));
  }, [sculpturi, docFoaie]);
  const activ = p.activ !== false && bagheta === null && sculptura === null;
  // Vederea 3D acoperă pânza, deci nu stă cu un mod al ei: nu se deschide cât ține unul, iar unul pornit din panou o închide.
  const inModPanza = p.inMod === true || bagheta !== null;
  const activRef = useRef(activ);
  activRef.current = activ;
  const acoperitaRef = useRef(p.usaAcoperita ?? 'vedere.masina');
  acoperitaRef.current = p.usaAcoperita ?? 'vedere.masina';
  // Zona „mesaj” (felia 28.1↑h, ADR 0250): după o acțiune care a schimbat documentul, numele ei (textul din lista versiunilor
  // proiectului), cu „Anulează” lângă el, jos în mijlocul zonei libere, cât timp `MESAJ_MS`. Anularea și refacerea
  // (`istoric.*`) nu scriu nimic, nici fila care doar citește (documentul îi vine de la scriitor, fără acțiune); un mesaj
  // nou îl înlocuiește pe cel vechi și își pornește din nou ceasul (`n`).
  const [mesaj, setMesaj] = useState<{ readonly text: string; readonly n: number; readonly fel: 'actiune' | 'refuz'; readonly pastrat?: true } | null>(null);
  // Refuzul unei unelte (felia 28.1↑i: oglindirea, booleanul, gruparea, degruparea) stă tot în zonă, fără „Anulează” și fără
  // ceas: până la altă selecție, la o apăsare în afara mesajului sau la un mesaj nou. `null` scoate doar un refuz.
  const spuneRefuz = useCallback((text: string | null): void => {
    setMesaj((m) => (text === null ? (m?.fel === 'refuz' && !m.pastrat ? null : m) : { text, n: (m?.n ?? 0) + 1, fel: 'refuz' }));
  }, []);
  // Mesajul sculpturii (felia 22.A↑-3: tușe nepuse, oprirea unui șir după Gata): un refuz care rămâne și peste o altă selecție
  // (doar o apăsare sau un mesaj nou îl strâng). Vine prin ref, pus după mesajul acțiunii (efectul de mai jos rulează după el),
  // ca o foaie nouă sau tușa de dinaintea ieșirii să nu-l acopere.
  const mesajSculptura = useRef<string | null>(null);
  const [, setMesajNou] = useState(0);
  const spuneSculptura = useCallback((text: string): void => { mesajSculptura.current = text; setMesajNou((n) => n + 1); }, []);
  useEffect(() => {
    if (inModPanza) setVedere3d(false);
    // Refuzul vederii 3D, dat cât ținea modul, nu rămâne după el.
    else setMesaj((m) => (m?.fel === 'refuz' && m.text === t('motiv.vedere-3d-mod') ? null : m));
  }, [inModPanza]);
  const pastreazaRefuzul = useRef(false);
  useEffect(() => {
    if (pastreazaRefuzul.current) { pastreazaRefuzul.current = false; return; }
    spuneRefuz(null);
  }, [selectie]);
  // O formă aleasă care ajunge, oricum ar fi (ochiul, lacătul, alt rol din panou, o anulare), într-un strat ascuns sau
  // blocat iese din selecție: n-o mai vezi sau n-o mai poți apuca, deci nici cutia, nici Delete nu lucrează pe ea (28.2↑-30).
  // Când straturile n-au schimbat nimic, golirea vine dintr-o alegere (arborele, „Alege” din verificare): zona „mesaj”
  // spune de ce, iar refuzul rămâne peste selecția golită (recenzia lui -30, ADR 0254).
  const straturiVazute = useRef(ecranStraturi);
  useEffect(() => {
    const noi = straturiVazute.current !== ecranStraturi;
    straturiVazute.current = ecranStraturi;
    const nealegibile = ecranStraturi?.nealegibile;
    if (!nealegibile || !selectie.some((i) => nealegibile.has(i))) return;
    if (!noi) {
      const ascuns = selectie.some((i) => ecranStraturi.ascunse.has(i));
      spuneRefuz(t(ascuns ? 'motiv.strat-ascuns-alegere' : 'motiv.strat-blocat-alegere'));
      pastreazaRefuzul.current = true;
    }
    ruleaza('selectie.din-lista', { alese: () => selectie.filter((i) => !nealegibile.has(i)) });
  }, [ecranStraturi, selectie, ruleaza, spuneRefuz]);
  // O unealtă care știe să spună mai mult decât numele acțiunii (legarea: câte căi, câte închise) pune textul aici, chiar
  // înaintea acțiunii; mesajul acțiunii îl ia în locul numelui, cu „Anulează” și ceasul lui (felia 28.1↑j).
  const textActiune = useRef<string | null>(null);
  const docMesaj = useRef(doc);
  useEffect(() => {
    if (docMesaj.current === doc) return;
    docMesaj.current = doc;
    const id = p.actiuneScrisa?.current ?? null;
    const propriu = textActiune.current;
    textActiune.current = null;
    const nume = id === null || id.startsWith('istoric.') ? null : (propriu ?? p.numeActiune?.(id) ?? null);
    setMesaj((m) => (nume === null ? null : { text: nume, n: (m?.n ?? 0) + 1, fel: 'actiune' }));
  }, [doc]);
  // Mesajul sculpturii așteaptă până se vede bara de jos (felia 22.A↑-4): venit în vederea 3D, cu alt mod Sculptează deschis sau
  // sub fereastra Mașina, se arată la întoarcere, nu se pierde la clicul care te întoarce.
  const seVedeMesajul = activ && !vedere3d;
  useEffect(() => {
    const text = mesajSculptura.current;
    if (text === null || !seVedeMesajul) return;
    mesajSculptura.current = null;
    setMesaj((m) => ({ text, n: (m?.n ?? 0) + 1, fel: 'refuz', pastrat: true }));
  });
  // Mesajul nu stă în calea unui gest nou: doar butonul lui primește mausul (CSS), iar o apăsare oriunde în afara
  // butonului îl strânge, înaintea gestului (la captură), deci pânza de dedesubt primește apăsarea întreagă.
  useEffect(() => {
    if (mesaj === null) return undefined;
    const ceas = mesaj.fel === 'actiune' ? setTimeout(() => { setMesaj(null); }, MESAJ_MS) : undefined;
    const apasare = (e: PointerEvent): void => {
      if (e.target instanceof Element && e.target.closest('[data-testid="mesaj-anuleaza"]') !== null) return;
      setMesaj(null);
    };
    window.addEventListener('pointerdown', apasare, true);
    return () => { clearTimeout(ceas); window.removeEventListener('pointerdown', apasare, true); };
  }, [mesaj]);
  // Copierea în rețea (ADR 0061): panoul din extensia barei, formularul lui (ținut în browser) și rețeaua citită din el.
  // Panoul deschis din extensia barei, unul singur: rețeaua (ADR 0061), offsetul (ADR 0064), înclinarea (ADR 0065), exportul
  // vectorilor (ADR 0088).
  const [panou, setPanou] = useState<'retea' | 'offset' | 'inclinare' | 'verificare' | 'taiere' | 'conversie' | 'legare' | null>(null);
  const panouRef = useRef(panou);
  panouRef.current = panou;
  const panouLegare = panou === 'legare';
  const panouRetea = panou === 'retea', panouOffset = panou === 'offset', panouInclinare = panou === 'inclinare';
  // Verificarea vectorilor (ADR 0124): rezultatul ține cât panoul e deschis; locurile de pe pânză pleacă odată cu el.
  const panouVerificare = panou === 'verificare';
  const [verificare, setVerificare] = useState<StareVerificare | null>(null);
  useEffect(() => { if (!panouVerificare) setVerificare(null); }, [panouVerificare]);
  // Tăierea (ADR 0180): linia de pe pânză ține cât panoul e deschis.
  const panouTaiere = panou === 'taiere';
  const panouConversie = panou === 'conversie';
  const [linieTaiere, setLinieTaiere] = useState<LinieTaiere>(null);
  useEffect(() => { if (!panouTaiere) setLinieTaiere(null); }, [panouTaiere]);
  const [formRetea, setFormRetea] = useState<FormularRetea>(formularSalvat);
  // Pe curbă (ADR 0066): curba e ultima formă aleasă (Shift + clic după formele de copiat).
  const curbaAleasa = selectie.length > 0 ? selectie[selectie.length - 1]! : null;
  const scrieFormular = (f: FormularRetea): void => { setFormRetea(f); scrieLocal(CHEIE_RETEA, JSON.stringify(f)); };
  // Chenarul (ADR 0187, felia 10.8↑b): calculul e al workerului CAM, pe documentul și alegerea de acum, la 200 ms după ultima
  // schimbare; panoul arată motivul sau câte motive ies, iar pânza formele lor, punctate. „Fă chenarul” pune formele într-o
  // piesă nouă (`foaie.chenar`) doar dacă documentul e încă cel calculat.
  // Guilloche-ul (ADR 0188, felia 10.9↑c) merge pe același drum: calculul în workerul CAM, previzualizarea, piesa nouă.
  const eGuilloche = formRetea.fel === 'guilloche';
  const panouChenar = panouRetea && (formRetea.fel === 'chenar' || eGuilloche);
  const optiuniChenar = useMemo(() => citesteChenar(formRetea), [formRetea]);
  const optiuniGuilloche = useMemo(() => citesteGuilloche(formRetea), [formRetea]);
  const [stareChenar, setStareChenar] = useState<StareChenar>(inCalcul);
  useEffect(() => {
    const opt = eGuilloche ? optiuniGuilloche : optiuniChenar;
    if (!panouChenar || typeof opt === 'string' || (!eGuilloche && (selectie.length < 2 || selectie.length > 3))) { setStareChenar(inCalcul); return undefined; }
    const s = new AbortController();
    const laCerere = doc, alese = [...selectie];
    setStareChenar(inCalcul);
    const ceas = setTimeout(() => {
      import('../ui/actiuniExportCalcul.ts').then((calc) => (typeof optiuniGuilloche !== 'string' && eGuilloche
        ? calc.guillocheVectori(laCerere, alese, optiuniGuilloche, s.signal, indexFoaie)
        : calc.chenarVectori(laCerere, alese, optiuniChenar as OptiuniChenar, s.signal, indexFoaie)).then((rez) => {
        if (!s.signal.aborted) setStareChenar({ fel: 'gata', doc: laCerere, rez });
      }, (e: unknown) => {
        if (s.signal.aborted || e instanceof calc.CalculAnulat) return;
        reportError(new Error(`${eGuilloche ? 'guilloche-ul' : 'chenarul'}: ${e instanceof Error ? e.message : String(e)}`));
        setStareChenar({ fel: 'eroare' });
      }), () => { if (!s.signal.aborted) setStareChenar({ fel: 'eroare' }); });
    }, 200);
    return () => { clearTimeout(ceas); s.abort(); };
  }, [panouChenar, eGuilloche, optiuniChenar, optiuniGuilloche, doc, selectie, indexFoaie]);
  // Verdictul piesei noi (recenzia lui 10.8↑b): `comandaDesenCota` execută comanda și judecă documentul întreg, deci se ține
  // minte pe rezultat și document, nu se reface la fiecare randare.
  const verdictChenar = useMemo((): CheieSimpla | null => {
    if (stareChenar.fel !== 'gata' || !stareChenar.rez.ok || stareChenar.doc !== doc) return null;
    if (p.doarCitire) return 'motiv.doar-citire';
    const v = comandaDesenCota(doc, stareChenar.rez.forme, null, idFoaie);
    return v.ok ? null : v.motiv;
  }, [stareChenar, doc, p.doarCitire, idFoaie]);
  // Panoul numește formele alese (ADR 0187 §1): motivul, motivul de colț (dacă sunt trei), conturul (ultima aleasă).
  const numeChenar = useMemo((): readonly string[] => {
    if (!panouChenar) return [];
    const ale = elementeFoaie(doc, indexFoaie);
    return selectie.map((id) => {
      const e = ale.filter((x) => x.instanta === id);
      return e[0] ? (e.length === 1 ? descriere(e[0]) : `${descriere(e[0])} (+${e.length - 1})`) : '—';
    });
  }, [panouChenar, doc, indexFoaie, selectie]);
  // Offsetul (ADR 0064): panoul din extensia barei, formularul lui (în browser) și calculul, adus la prima deschidere.
  const [formOffset, setFormOffset] = useState<FormularOffset>(offsetSalvat);
  const scrieOffset = (f: FormularOffset): void => { setFormOffset(f); scrieLocal(CHEIE_OFFSET, JSON.stringify(f)); };
  const [formInclinare, setFormInclinare] = useState<FormularInclinare>(inclinareSalvata);
  const scrieInclinare = (f: FormularInclinare): void => { setFormInclinare(f); scrieLocal(CHEIE_INCLINARE, JSON.stringify(f)); };
  // Arcele făcute curbe înaintea înclinării (ADR 0078): o alegere a omului, nebifată la fiecare deschidere a panoului (cercul
  // rămâne cerc dacă nu cere altfel); bifa apare doar când selecția are arce.
  const [arceInCurbe, setArceInCurbe] = useState(false);
  const cuArce = useMemo(() => panouInclinare && areArce(doc, indexFoaie, selectie), [panouInclinare, doc, indexFoaie, selectie]);
  // Înclinarea din panou: unghiurile citite (null: un câmp greșit) și transformarea, față de centrul cutiei selecției.
  const inclinare = useMemo((): Transformare | 'unghi' | 'zero' | null => {
    if (!panouInclinare || !cutie) return null;
    const ux = citesteNumar(formInclinare.x.replace(/^\s*$/, '0'), true), uy = citesteNumar(formInclinare.y.replace(/^\s*$/, '0'), true);
    if (ux === null || uy === null || Math.abs(ux) > UNGHI_MAXIM_INCLINARE || Math.abs(uy) > UNGHI_MAXIM_INCLINARE) return 'unghi';
    if (ux === 0 && uy === 0) return 'zero';
    // Față de ancoră (ADR 0240 §A.5; implicit centrul cutiei, ca înainte).
    return {
      fel: 'inclinare', unghiX: ux, unghiY: uy, centru: ancora ?? { x: (cutie.minX + cutie.maxX) / 2, y: (cutie.minY + cutie.maxY) / 2 },
      ...(arceInCurbe ? { arceInCurbe: true } : {}),
    };
  }, [panouInclinare, cutie, formInclinare, arceInCurbe, ancora?.x, ancora?.y]);
  const [modOffset, setModOffset] = useState<ModulOffset | 'eroare' | null>(null);
  useEffect(() => {
    if (!panouOffset || (modOffset !== null && modOffset !== 'eroare')) return;
    let viu = true;
    import('./offsetCalcul.ts').then((m) => { if (viu) setModOffset(m); }, () => { if (viu) setModOffset('eroare'); });
    return () => { viu = false; };
  }, [panouOffset, modOffset]);
  const rezOffset = useMemo(() => {
    if (!panouOffset || modOffset === null || modOffset === 'eroare') return null;
    const d = citesteNumar(formOffset.distanta);
    if (d === null) return 'distanta' as const;
    // Limita colțurilor ascuțite (ADR 0186): un număr între 1 și 100 de distanțe; cu celelalte colțuri nu se citește.
    const limita = formOffset.colturi === 'ascutite' ? citesteNumar(formOffset.limita) : 4;
    if (limita === null || limita < 1 || limita > 100) return 'limita' as const;
    return modOffset.offsetSelectie(doc, selectie, formOffset.sens === 'exterior' ? d : -d, formOffset.colturi, indexFoaie, { deschise: formOffset.deschise, limita });
  }, [panouOffset, modOffset, formOffset, doc, selectie]);
  // Manualul deschis, cu ușa de la deschidere (capitolul ei); `null`: închis.
  const [manual, setManual] = useState<{ readonly usa: string | null } | null>(null);
  const [testDeschis, setTestDeschis] = useState(p.test !== undefined);
  // Sugestia din editor (ADR 0111): fila Sugestii din /admin se deschide chiar în clic (browserul o lasă deschisă), apoi
  // poza planșei ajunge la ea prin browser; `blocata`: browserul n-a deschis fila (poza o așteaptă oricum acolo).
  const [sugestie, setSugestie] = useState<null | 'lucreaza' | 'blocata' | { readonly motiv: string }>(null);
  const [contDeschis, setContDeschis] = useState(false);
  // Raportările (ADR 0116 §C): fereastra unei raportări noi și „Raportările mele”, din meniul contului. Proiectul atașat (§12)
  // e documentul de la bifare și de la trimitere, nu cel de la deschiderea ferestrei.
  const [raportare, setRaportare] = useState(false);
  const [raportari, setRaportari] = useState(false);
  const docRaportare = useRef(p.doc);
  docRaportare.current = p.doc;
  // Meniul contului (ADR 0120), sub butonul Cont: deschis cu focusul pe primul rând sau, cu săgeata în sus, pe ultimul.
  const [meniuCont, setMeniuCont] = useState<'primul' | 'ultimul' | null>(null);
  const meniuContDeschis = meniuCont !== null;
  const refButonCont = useRef<HTMLButtonElement | null>(null);
  const refMeniuCont = useRef<HTMLDivElement | null>(null);
  const contul = useContTinut();
  // Câte raportări au un răspuns necitit: semnul de pe butonul Cont și de pe rândul „Raportările mele”, doar cu contul deschis.
  const necitite = useRaportariNecitite();
  const semn = contul?.drept ? necitite : 0;
  // Reconfirmarea contului ținut (ADR 0116 §8), odată cu editorul, prin modulul panoului contului (adus doar cu import()):
  // contul Firebase vine la cerere, doar dacă aplicația ține un cont; fără rețea, dreptul ținut rămâne (cât îl lasă zilele
  // offline). Nu `import()` direct pe `contEditor.ts`: o bucată adusă și dinamic, și static (de panou și de `/admin`) scotea
  // runtime-ul bundlerului din pornire, într-un al doilea script.
  useEffect(() => {
    const c = p.config;
    if (!c?.firebase || !contTinut()) return;
    const id = setTimeout(() => {
      import('./PanouCont.tsx').then((m) => m.reconfirmaContul(c)).catch(() => undefined);
    }, 1500);
    return () => { clearTimeout(id); };
  }, [p.config]);
  // „Mașina mea” în cont (ADR 0295, alegerea 3b, felia 28.9↑e): cu contul deschis (adresa confirmată), o trecere în fundal,
  // după reconfirmare, prin modulul sincronizării (adus doar cu import()), ca fereastra exportului de pe alt calculator să
  // pornească deja cu mașina din cont; legătura rămâne cât pagina (o schimbare pleacă la 2 s). La ieșirea din cont, dezlegată.
  const uidMasina = contul?.drept ? contul.uid : null;
  const masinaLegata = useRef(false);
  useEffect(() => {
    const c = p.config;
    if (!c?.firebase || uidMasina === null) {
      if (masinaLegata.current) {
        masinaLegata.current = false;
        import('./preferinteSincronizare.ts').then((m) => { m.legaMasinaMea(null, null); }, () => undefined);
      }
      return undefined;
    }
    const id = setTimeout(() => {
      masinaLegata.current = true;
      import('./preferinteSincronizare.ts').then((m) => { m.legaMasinaMea(uidMasina, c); }, () => undefined);
    }, 2500);
    return () => { clearTimeout(id); };
  }, [p.config, uidMasina]);
  // Trimiterea utilizării aplicației (ADR 0262, felia A.8b) trece pe același drum, prin modulul panoului contului: așa,
  // bucata lui rămâne adusă doar de aici, fără o bucată nouă comună cu pornirea.
  useEffect(() => {
    seteazaTrimiterea((c, ins) => import('./PanouCont.tsx').then((m) => m.trimiteUtilizarea(c, ins)));
  }, []);
  const trimiteSugestia = (): void => {
    const fila = window.open(ADRESA_SUGESTII, '_blank');
    if (fila) fila.opener = null;
    setSugestie('lucreaza');
    import('./SugestieDinEditor.ts').then((m) => m.lasaPozaPlansei()).then(
      () => { setSugestie(fila ? null : 'blocata'); },
      (e: unknown) => { setSugestie({ motiv: e instanceof Error ? e.message : String(e) }); },
    );
  };
  // Ieșirea din cont (ADR 0120), prin modulul panoului, ca reconfirmarea: contul Firebase vine la cerere. Fără Firebase
  // (instanța locală) pleacă doar contul ținut. Dacă modulul nu vine, se deschide panoul, care spune de ce.
  const iesiDinCont = (): void => {
    const c = p.config;
    if (!c?.firebase) {
      puneCont(null);
      return;
    }
    import('./PanouCont.tsx').then((m) => m.iesiDinCont(c)).catch(() => { setContDeschis(true); });
  };
  // Un rând al meniului contului: meniul se închide întâi. Sugestia își deschide fila chiar în clic (altfel browserul o
  // blochează); după rândurile care nu deschid o fereastră, focusul se întoarce la butonul Cont. O fereastră își ia focusul,
  // iar la închidere `focusInapoi` îl dă înapoi butonului Cont doar dacă meniul a fost deschis din tastatură (felia 28.1↑v-5).
  const alegeDinMeniuCont = (id: IdMeniuCont): void => {
    setMeniuCont(null);
    if (id === 'cont' || id === 'intra') {
      setContDeschis(true);
    } else if (id === 'manual') {
      setManual({ usa: null });
    } else if (id === 'aspect') {
      p.onAspect?.();
    } else if (id === 'freze') {
      p.onFreze?.();
    } else if (id === 'abonament') {
      p.onAbonament?.();
    } else if (id === 'setari') {
      p.onSetari?.();
    } else if (id === 'proiecte') {
      p.onProiecte?.();
    } else if (id === 'raporteaza') {
      setRaportare(true);
    } else if (id === 'raportari') {
      setRaportari(true);
    } else {
      refButonCont.current?.focus();
      if (id === 'sugestie') trimiteSugestia();
      else iesiDinCont();
    }
  };
  // Meniul contului se închide cu Escape (focusul înapoi pe buton), cu un clic în afara lui și a butonului (clicul pe buton
  // îl închide chiar butonul), cu Tab (după ce focusul își face drumul), când fereastra își schimbă mărimea sau pierde focul.
  useEffect(() => {
    if (!meniuContDeschis) return undefined;
    const inchide = (): void => { setMeniuCont(null); };
    const apasa = (e: PointerEvent): void => {
      const tinta = e.target instanceof Node ? e.target : null;
      if (tinta && (refMeniuCont.current?.contains(tinta) || refButonCont.current?.contains(tinta))) return;
      inchide();
    };
    const tasta = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        inchide();
        refButonCont.current?.focus();
      } else if (e.key === 'Tab') {
        setTimeout(inchide, 0);
      }
    };
    window.addEventListener('pointerdown', apasa, true);
    window.addEventListener('keydown', tasta, true);
    window.addEventListener('resize', inchide);
    window.addEventListener('blur', inchide);
    return () => {
      window.removeEventListener('pointerdown', apasa, true);
      window.removeEventListener('keydown', tasta, true);
      window.removeEventListener('resize', inchide);
      window.removeEventListener('blur', inchide);
    };
  }, [meniuContDeschis]);
  const unealtaRef = useRef<Unealta>('selectie');
  // Locul uneltelor din bara de sus (ADR 0052): îl desenează aplicația, iar modulul ăsta îl umple, printr-un portal.
  const [loc, setLoc] = useState<HTMLElement | null>(null);
  const [locExtensie, setLocExtensie] = useState<HTMLElement | null>(null);
  // Locul tipurilor nodului ales (ADR 0063), în bara de sus, cât unealta Noduri e aleasă.
  const [locNoduri, setLocNoduri] = useState<HTMLElement | null>(null);
  // Locul butonului Cont (ADR 0116), lângă temă; fără el, în extensie, lângă „?”.
  const [locCont, setLocCont] = useState<HTMLElement | null>(null);
  // Locul butonului Admin, în meniul global: doar un cont al personalului îl umple.
  const [locAdmin, setLocAdmin] = useState<HTMLElement | null>(null);
  // Locul rândului tastelor (ADR 0240 §E.25), în bara de jos.
  const [locTaste, setLocTaste] = useState<HTMLElement | null>(null);
  // Locul lui Lipire și Grilă pe planșă (felia 28.1↑e), dacă aranjamentul îl are.
  const [locAjutoare, setLocAjutoare] = useState<HTMLElement | null>(null);
  // Locul barei traseului (ADR 0183 §1, felia 10.5↑b), sub bara selecției, cât traseul e arătat.
  const [locBaraTraseu, setLocBaraTraseu] = useState<HTMLElement | null>(null);
  // Locul barei de meniuri a Clasicului (felia 28.2↑-3), dacă aranjamentul îl are.
  const [locMeniuri, setLocMeniuri] = useState<HTMLElement | null>(null);
  // Locul barei de stare a Clasicului (felia 28.2↑-4): zoomul ca listă, la capătul ei.
  const [locStare, setLocStare] = useState<HTMLElement | null>(null);
  // Locul filelor foilor, sub pânză (felia 28.2↑-15), dacă aranjamentul îl are.
  const [locFoi, setLocFoi] = useState<HTMLElement | null>(null);
  // Locul barei de context a Clasicului (felia 28.2↑-5): câmpurile Transformării.
  const [locContext, setLocContext] = useState<HTMLElement | null>(null);
  // Panoul listei, unde pune Clasicul filele docului din stânga (felia 28.2↑-14); doar cât aranjamentul are bara de meniuri.
  const [locFile, setLocFile] = useState<HTMLElement | null>(null);
  // Panoul proprietăților, unde pune Clasicul filele docului din dreapta (felia 28.2↑-38): Proprietăți și Unealta, cu
  // opțiunile Transformării (ancora, colțurile, „Ce ține fix Alt”, înclinarea), scoase atunci din bara de sus.
  const [locFileDreapta, setLocFileDreapta] = useState<HTMLElement | null>(null);
  const [filaDreapta, setFilaDreapta] = useState<'proprietati' | 'unealta'>('proprietati');
  const filaDreaptaRef = useRef(filaDreapta);
  filaDreaptaRef.current = filaDreapta;
  // Docul din dreapta strâns (felia 28.2↑-49): fila Unealta nu se vede, deci opțiunile Transformării și înclinarea stau ca în
  // Insule (bara de sus și extensia). Panoul docului e al carcasei: îi citim `data-deschis`.
  const [dreaptaDeschis, setDreaptaDeschis] = useState(true);
  useEffect(() => {
    if (!locFileDreapta) return undefined;
    const citeste = (): void => { setDreaptaDeschis(locFileDreapta.dataset['deschis'] !== 'false'); };
    citeste();
    const mo = new MutationObserver(citeste);
    mo.observe(locFileDreapta, { attributes: true, attributeFilter: ['data-deschis'] });
    return () => { mo.disconnect(); };
  }, [locFileDreapta]);
  const clasicDreapta = locFileDreapta !== null && dreaptaDeschis;
  const clasicDreaptaRef = useRef(clasicDreapta);
  clasicDreaptaRef.current = clasicDreapta;
  // Straturile ascunse sau blocate doar pe ecran (fila Vectori a Clasicului, felia 28.2↑-14): felurile alese de om; pânza și
  // alegerea le citesc ca instanțe ale foii active (`straturiEcran`), doar cât filele se văd.
  const [straturiAscunse, setStraturiAscunse] = useState<ReadonlySet<IdStrat>>(() => new Set());
  const [straturiBlocate, setStraturiBlocate] = useState<ReadonlySet<IdStrat>>(() => new Set());
  const straturiFoaie = useMemo(() => (locFile ? straturiFoii(doc, indexFoaie) : []), [locFile, doc, indexFoaie]);
  useEffect(() => {
    const ascunse = new Set<string>(), nealegibile = new Set<string>();
    for (const s of straturiFoaie) {
      const a = straturiAscunse.has(s.id), b = straturiBlocate.has(s.id);
      for (const i of s.instante) {
        if (a) ascunse.add(i);
        if (a || b) nealegibile.add(i);
      }
    }
    straturiEcran.scrie(nealegibile.size > 0 ? { ascunse, nealegibile } : null);
  }, [straturiFoaie, straturiAscunse, straturiBlocate]);
  useEffect(() => () => { straturiEcran.scrie(null); }, []);
  // Deselectarea formelor care devin nealegibile o face efectul de lângă `alese` (28.2↑-30), oricum s-ar ajunge acolo.
  const comutaStrat = (id: IdStrat, care: 'ascunse' | 'blocate'): void => {
    const set = care === 'ascunse' ? setStraturiAscunse : setStraturiBlocate;
    const acum = care === 'ascunse' ? straturiAscunse : straturiBlocate;
    const nou = new Set(acum);
    if (nou.has(id)) nou.delete(id);
    else nou.add(id);
    set(nou);
  };
  useLayoutEffect(() => {
    setLocFile(document.getElementById('loc-meniuri') ? document.querySelector<HTMLElement>('.doc-stanga [data-panou="lista"]') : null);
    setLocFileDreapta(document.getElementById('loc-meniuri') ? document.querySelector<HTMLElement>('.doc-dreapta [data-panou="proprietati"]') : null);
    setLoc(document.getElementById('loc-unelte'));
    setLocExtensie(document.getElementById('loc-extensie'));
    setLocCont(document.getElementById('loc-cont'));
    setLocAdmin(document.getElementById('loc-admin'));
    setLocTaste(document.getElementById('loc-taste'));
    setLocAjutoare(document.getElementById('loc-ajutoare'));
    setLocBaraTraseu(document.getElementById('loc-bara-traseu'));
    setLocMeniuri(document.getElementById('loc-meniuri'));
    setLocStare(document.getElementById('loc-stare'));
    setLocFoi(document.getElementById('loc-foi'));
    setLocContext(document.getElementById('loc-context'));
  });
  // Tastele ținute acum, pentru rândul tastelor (ADR 0240 §E.25): evidențiate cât se țin.
  const [tinute, setTinute] = useState<Taste>(FARA_TASTE);
  useEffect(() => {
    const tasta = (e: KeyboardEvent): void => {
      if (!['Shift', 'Control', 'Meta', 'Alt'].includes(e.key)) return;
      const n = tasteDin(e);
      setTinute((v) => (v.shift === n.shift && v.ctrl === n.ctrl && v.alt === n.alt ? v : n));
    };
    const uita = (): void => { setTinute(FARA_TASTE); };
    window.addEventListener('keydown', tasta, true);
    window.addEventListener('keyup', tasta, true);
    window.addEventListener('blur', uita);
    return () => {
      window.removeEventListener('keydown', tasta, true);
      window.removeEventListener('keyup', tasta, true);
      window.removeEventListener('blur', uita);
    };
  }, []);
  // Ancora, spusă panoului de proprietăți (ADR 0240 §A.7) cât unealta Transformare are o selecție: X / Y scrise acolo o mută
  // (fracțiile ei pe cutia de acum), nu formele.
  const mutaAncora = useRef<(q: Punct) => void>(() => undefined);
  mutaAncora.current = (q) => { if (cutie) setAncoraLibera(fractiiDinPunct(cutie, q)); };
  const [mutaAncoraStabil] = useState(() => (q: Punct) => { mutaAncora.current(q); });
  // Mânerele Transformării pe pânză (cu cel de rotire, deasupra cutiei); aplicația o află, ca bara selecției să-i lase loc.
  const cuManere = unealta === 'transformare' && cutie !== null && !p.doarCitire && selectie.length > 0 && !vedere3d && activ;
  const onRotire = p.onRotire;
  useEffect(() => { onRotire?.(cuManere); }, [cuManere, onRotire]);
  useEffect(() => () => { onRotire?.(false); }, [onRotire]);
  const ancoraInPanou = unealta === 'transformare' && activ && !vedere3d && selectie.length > 0 && ancora !== null ? ancora : null;
  useEffect(() => {
    ancoraPanou.pune(ancoraInPanou ? { x: ancoraInPanou.x, y: ancoraInPanou.y, muta: mutaAncoraStabil } : null);
  }, [ancoraInPanou?.x, ancoraInPanou?.y, mutaAncoraStabil]);
  useEffect(() => () => { ancoraPanou.pune(null); }, []);
  // Focusul înapoi pe ce a deschis o fereastră (felia 28.1↑v): o dată pe pagină.
  useEffect(() => { urmaresteDensitatea(); }, []);
  const [liniiDesen, setLiniiDesen] = useState<readonly LinieGhid[]>([]);
  // Liniile de aliniere ale mânerului lipit (ADR 0055), cât se trage.
  const [liniiManere, setLiniiManere] = useState<readonly LinieGhid[]>([]);
  // Previzualizarea vie a transformării (felia 10.4↑j; Setări › Pânza, pornită implicit): documentul cum ar arăta cu gestul
  // de acum. Din el se desenează formele alese (conturul lor, peste pânză) și cotele foii; în document intră la eliberare.
  const previzualizareVie = useSetariPanza().previzualizare;
  // Notele operațiilor și găurile numărate (ADR 0332 §1, §2): pornite, stratul cotelor se pune și pe o foaie fără cote.
  const setariCoteEd = useSetariCote();
  const noteOperatii = setariCoteEd.comportament.note || setariCoteEd.comportament.gauri;
  // Culorile categoriilor din extensia barei (felia 3.Be): alese de om în Setări › Bara.
  const setariBarei = useSetariBara();
  const [docPreviz, setDocPreviz] = useState<Document | null>(null);
  const formePreviz = useMemo(() => {
    const f = docPreviz?.foi[indexFoaie];
    if (!docPreviz || !f) return [];
    const piese = new Map(docPreviz.piese.map((x) => [x.id, x]));
    const alese = new Set(selectie);
    return f.instante.filter((i) => alese.has(i.id)).flatMap((i) => {
      const piesa = piese.get(i.piesa);
      return piesa ? elementeInstanta(piesa.radacina, i, matriceInstanta(i)).map((e) => chenarElement(e)) : [];
    });
  }, [docPreviz, indexFoaie, selectie]);
  const tinteToate = useMemo(() => tinteFoaie(doc, ascunsePeEcran, !ghidajeAscunsePe, indexFoaie), [doc, indexFoaie, ghidajeAscunsePe, ascunsePeEcran]);
  // Gestul îl dă pânza printr-o funcție stabilă; starea de acum o citește de aici (fără închideri vechi).
  const scrieRaza = (r: number): void => { setRaza(r); setTextRaza(textNumar(r)); scrieLocal(CHEIE_RAZA, String(r)); };
  unealtaRef.current = unealta;
  const acum = useRef({ unealta, laturi, raza, scrieRaza, lipire, pasGrila, tinteToate, ruleaza, modCerc, a: null as Punct | null, ultim: null as { x: number; y: number; scara: number } | null });
  acum.current = { ...acum.current, unealta, laturi, raza, scrieRaza, lipire, pasGrila, tinteToate, ruleaza, modCerc };
  // Butonul Lipire și Shift+L (ADR 0240, răspunsul 2a: la mânere și la desen, Alt înseamnă acum centrul, nu lipirea).
  const comutaLipire = (): void => {
    const nou = !acum.current.lipire;
    setLipire(nou);
    scrieLocal(CHEIE_LIPIRE, nou ? '1' : '0');
  };
  const [gestDesen] = useState(() => {
    const g: GestDesen = (faza, x, y, scara, mod) => {
      const s = acum.current;
      if (faza === 'anulat' || !deseneaza(s.unealta)) {
        s.a = null;
        s.ultim = null;
        setTraseu(null);
        setLiniiDesen([]);
        return;
      }
      const u: UnealtaDesen = s.unealta;
      s.ultim = { x, y, scara };
      // Un punct nelipit vine din pixelii mausului (60,000002661): se rotunjește la 0,001 mm; unul lipit stă exact pe țintă.
      const rot = (v: number): number => Math.round(v * 1000) / 1000;
      let linii: readonly LinieGhid[] = [];
      let q: Punct = { x: rot(x), y: rot(y) };
      // La desen, Alt înseamnă „din centru”: lipirea urmează doar butonul Lipire (ADR 0240, răspunsul 2a).
      if (s.lipire) {
        const r = lipeste(s.tinteToate, { minX: x, minY: y, maxX: x, maxY: y }, 0, 0, { toleranta: TOLERANTA_LIPIRE_PX / scara, grila: s.pasGrila });
        linii = r.linii;
        q = { x: linii.some((l) => l.axa === 'x') ? x + r.dx : rot(x), y: linii.some((l) => l.axa === 'y') ? y + r.dy : rot(y) };
      }
      if (faza === 'start') {
        s.a = q;
        setTraseu({ a: q, b: q, taste: mod });
        setLiniiDesen(linii);
        return;
      }
      const a = s.a;
      if (!a) return;
      const b = capatConstrans(u, a, q, mod);
      if (faza === 'misca') {
        setTraseu({ a, b, taste: mod });
        setLiniiDesen(linii);
        return;
      }
      s.a = null;
      s.ultim = null;
      setTraseu(null);
      setLiniiDesen([]);
      const tras = formaDesenata(u, a, b, s.laturi, MINIM_DESEN_PX / scara, mod, s.modCerc);
      // Cercul: un clic fără tragere îl pune cu raza din câmp; o tragere scrie raza ei în câmp (ADR 0052).
      const f = tras ?? (u === 'cerc' ? { forma: { tip: 'cerc' as const, raza: s.raza }, x: a.x, y: a.y } : null);
      if (u === 'cerc' && tras?.forma.tip === 'cerc') s.scrieRaza(Math.round(tras.forma.raza * 1000) / 1000);
      if (f) s.ruleaza('document.deseneaza', { formaNoua: () => f });
    };
    return g;
  });
  // Cuțitul (ADR 0181): pânza îi dă gestul printr-un intermediar stabil; gestul lui îl pune unealta, adusă la cerere (null la Pen).
  const gestCutit = useRef<GestDesen | null>(null);
  const [intermediarCutit] = useState(() => {
    const g: GestDesen = (faza, x, y, scara, mod) => { gestCutit.current?.(faza, x, y, scara, mod); };
    return g;
  });
  const [puneGestCutit] = useState(() => (g: GestDesen | null) => { gestCutit.current = g; });
  const [locCutit, setLocCutit] = useState<HTMLElement | null>(null);
  // Cotele (ADR 0330 §5): locul felurilor în bara de sus și cererea de pornire (D: felul din setări, M: Măsoară), numărată ca
  // o apăsare nouă să schimbe felul și cu unealta deja aleasă.
  const [locCote, setLocCote] = useState<HTMLElement | null>(null);
  const [cerereCote, setCerereCote] = useState<CerereCote>({ mod: 'd', n: 0 });
  const pornesteCote = (mod: CerereCote['mod'], la?: { readonly p: Punct; readonly tol: number }): void => {
    setUnealta('cote');
    setCerereCote((c) => ({ mod, n: c.n + 1, ...la }));
  };
  const pornesteCoteRef = useRef(pornesteCote);
  pornesteCoteRef.current = pornesteCote;
  // Un rând de cotă din listă (felia 10.4↑a-4): unealta Cote, cu cota aleasă (depozitul o ține).
  useEffect(() => laCerereaListei(() => { if (!p.doarCitire) pornesteCoteRef.current('d'); }), [p.doarCitire]);
  useEffect(() => {
    onDesen(p.doarCitire ? null : deseneaza(unealta) ? gestDesen : unealta === 'cutit' ? intermediarCutit : null);
  }, [unealta, p.doarCitire, onDesen, gestDesen, intermediarCutit]);
  // Shift, Ctrl (⌘) și Alt schimbă și desenul început cu mausul pe loc (ADR 0240): ultimul punct, cu tastele de acum.
  useEffect(() => {
    const tasta = (e: KeyboardEvent): void => {
      const s = acum.current;
      if (!s.a || !s.ultim || !['Shift', 'Control', 'Meta', 'Alt'].includes(e.key)) return;
      if (e.key === 'Alt') e.preventDefault();
      gestDesen('misca', s.ultim.x, s.ultim.y, s.ultim.scara, tasteDin(e));
    };
    window.addEventListener('keydown', tasta, true);
    window.addEventListener('keyup', tasta, true);
    return () => {
      window.removeEventListener('keydown', tasta, true);
      window.removeEventListener('keyup', tasta, true);
    };
  }, [gestDesen]);
  useEffect(() => () => { onDesen(null); }, [onDesen]);

  useEffect(() => {
    onLipeste(cutie
      ? (dx, dy, scara, alt) => (lipire !== alt
        ? lipeste(tinte, cutie, dx, dy, { toleranta: TOLERANTA_LIPIRE_PX / scara, grila: pasGrila })
        : { dx, dy, linii: [] })
      : null);
  }, [lipire, cutie, tinte, pasGrila, onLipeste]);
  useEffect(() => () => { onLipeste(null); }, [onLipeste]);

  // Săgețile mută selecția: 1 mm, Shift 10 mm, Alt 0,1 mm, cu focusul pe pagină sau pe pânză (și pe butoanele de deasupra
  // ei: după un clic pe „Aliniază”, săgețile continuă); într-un control din afara pânzei (arborele proiectului, bara de
  // sus) sau într-un câmp, săgețile sunt ale lui. Un dialog deschis îl oprește garda ușii.
  const selectieRef = useRef(selectie);
  selectieRef.current = selectie;
  // Oglindirea selecției (ADR 0054), față de centrul cutiei ei: exactă, prin `document.transforma`; refuzul (o piesă folosită
  // și de alte instanțe) se spune în secțiunea ei din extensie, până la altă selecție.
  // Booleanul (ADR 0067; pe oricâte forme, ADR 0186): pe cel puțin două forme alese; rezultatul le înlocuiește pe cele care au
  // contat, într-un pas (`document.deseneaza` cu `sterge`). Calculul e al workerului CAM, pe documentul de la clic; se aplică
  // doar dacă desenul nu s-a schimbat între timp. Refuzul se spune în zona „mesaj”, până la altă selecție.
  const docBoolean = useRef(doc);
  docBoolean.current = doc;
  /** Rulează booleanul; promisiunea dă motivul unui refuz (spus și în zona lui), sau null când s-a făcut. */
  const booleanul = (op: 'reuniune' | 'diferenta' | 'intersectie'): Promise<string | null> => {
    if (selectie.length < 2 || p.doarCitire) return Promise.resolve(null);
    const laCerere = doc, alese = [...selectie];
    const spune = (motiv: string | null): string | null => { spuneRefuz(motiv); return motiv; };
    return import('../ui/actiuniExportCalcul.ts').then((calc) => calc.booleanVectori(laCerere, alese, op, undefined, indexFoaie).then((r) => {
      if (typeof r === 'string') return spune(t(`editare.boolean.motiv.${r}`));
      if (docBoolean.current !== laCerere) return spune(t('editare.boolean.schimbat'));
      const v = motivDesen(laCerere, r.forme, p.doarCitire, r.sterse, idFoaie);
      if (!v) ruleaza('document.deseneaza', { formaNoua: () => r.forme, sterge: () => r.sterse });
      return spune(v ? t(v) : null);
    }, (e: unknown) => {
      if (e instanceof calc.CalculAnulat) return null;
      // Calculul a pornit, dar s-a oprit cu o eroare sau după termen (recenzia 10.7↑a): alt text decât modulul neadus.
      reportError(new Error(`booleanul: ${e instanceof Error ? e.message : String(e)}`));
      // Workerul care n-a putut fi adus (rețeaua, o versiune nouă) e ca modulul neadus: „cu mai puține forme” n-ar ajuta.
      if (e instanceof calc.LucratorCazut && e.fel === 'cazut') return spune(t('editare.boolean.neincarcat'));
      return spune(t('editare.boolean.eroare'));
    }), () => spune(t('editare.boolean.neincarcat')));
  };
  // Taie la intersecții (ADR 0180 §5), din meniul de clic dreapta (și din panoul Taie): calculul e al workerului CAM, pe
  // documentul de la clic; tăierea se aplică prin `document.taie`, doar dacă desenul nu s-a schimbat între timp.
  // Rândul din meniu e activ doar cu cel puțin două contururi printre formele alese (două forme, sau o piesă cu mai multe).
  const douaContururi = useMemo(() => {
    const piese = new Map(doc.piese.map((x) => [x.id, x]));
    const instante = new Map((foaie?.instante ?? []).map((i) => [i.id, i]));
    const numara = (n: Nod, k: number): number => (k >= 2 ? k : n.tip === 'element' ? k + 1 : n.copii.reduce((s, c) => numara(c, s), k));
    let k = 0;
    for (const id of selectie) {
      const r = piese.get(instante.get(id)?.piesa ?? '')?.radacina;
      if (r) k = numara(r, k);
      if (k >= 2) return true;
    }
    return false;
  }, [doc.piese, foaie, selectie]);
  // Leagă căile (ADR 0182), în bară, în panoul opțiunilor și în meniu: activă doar cu o cale deschisă printre formele alese
  // (Ctrl+J și paleta trec prin ușa aplicației, care spune motivul: „Nicio cale deschisă…”).
  const caleDeschisa = useMemo(() => {
    const piese = new Map(doc.piese.map((x) => [x.id, x]));
    const instante = new Map((foaie?.instante ?? []).map((i) => [i.id, i]));
    const are = (n: Nod): boolean => (n.tip === 'element' ? n.forma.tip === 'cale' && !n.forma.inchis : n.copii.some(are));
    return selectie.some((id) => {
      const r = piese.get(instante.get(id)?.piesa ?? '')?.radacina;
      return r ? are(r) : false;
    });
  }, [doc.piese, foaie, selectie]);
  const taieLaIntersectii = (): Promise<string | null> => {
    if (selectie.length === 0 || p.doarCitire) return Promise.resolve(null);
    const laCerere = doc, alese = [...selectie];
    const eroare = (e: unknown): string => {
      reportError(new Error(`tăierea la intersecții: ${e instanceof Error ? e.message : String(e)}`));
      return t('editare.taiere.eroare');
    };
    return import('../ui/actiuniExportCalcul.ts').then((calc) => calc.taieVectorii(laCerere, { cutit: { fel: 'intersectii' }, alese, inchide: false }, undefined, indexFoaie).then((r) => {
      if (!r.ok) return t(r.motiv === 'nimic-taiat' ? 'editare.taiere.motiv.nimic-intersectii' : `editare.taiere.motiv.${r.motiv}`);
      const v = ruleaza('document.taie', { taiere: () => ({ doc: laCerere, degrupate: r.degrupate, ids: r.ids, ...(r.surori ? { surori: r.surori } : {}) }) });
      return v.ok ? null : t(v.motiv);
    }, (e: unknown) => (e instanceof calc.CalculAnulat ? null : eroare(e))), eroare);
  };
  // Legarea căilor (ADR 0182, felia 10.3↑o): din bară, din meniul de clic dreapta, din paletă și cu Ctrl+J. Calculul e al
  // workerului CAM, pe documentul de la clic, cu opțiunile ținute în browser; se aplică prin `document.repara`, doar dacă
  // desenul nu s-a schimbat între timp. Din felia 28.1↑j, rezultatul stă în zona „mesaj”: reușita ca mesajul acțiunii, cu
  // textul legării în locul numelui, refuzul ca refuz (până la altă selecție).
  const leagaCaile = (): Promise<string | null> => {
    if (selectie.length === 0 || p.doarCitire) return Promise.resolve(null);
    const laCerere = doc, alese = [...selectie];
    const refuz = (text: string): string => { spuneRefuz(text); return text; };
    const eroare = (e: unknown): string | null => {
      reportError(new Error(`legarea căilor: ${e instanceof Error ? e.message : String(e)}`));
      return refuz(t('editare.legare.eroare'));
    };
    return import('../ui/actiuniExportCalcul.ts').then((calc) => calc.leagaVectorii(laCerere, { fel: 'alese', alese }, optiuniLegare(), undefined, indexFoaie).then((r) => {
      if (!r.ok) return refuz(motivLegare(r, virgula));
      textActiune.current = textLegare(r);
      const v = ruleaza('document.repara', { reparatie: () => ({ doc: laCerere, piese: r.piese, sterse: r.sterse }) });
      if (!v.ok) { textActiune.current = null; return refuz(t(v.motiv)); }
      return null;
    }, (e: unknown) => (e instanceof calc.CalculAnulat ? null : eroare(e))), eroare);
  };
  // Ctrl+J și paleta trec prin ușa aplicației (`document.leaga-caile`), care pornește legarea de aici.
  const legareRef = useRef(leagaCaile);
  legareRef.current = leagaCaile;
  const { onLegare } = p;
  useEffect(() => {
    onLegare(() => { void legareRef.current(); });
    return () => { onLegare(null); };
  }, [onLegare]);
  // Desparte, din unealta Noduri (ADR 0181 §4): forma tăiată în nodul ales, ca de foarfeca cuțitului (calculul e al
  // workerului); după, e aleasă prima bucată, ca unealta să rămână pe ea.
  const desparteLaNod = (instanta: string, punct: { readonly x: number; readonly y: number }): Promise<string | null> => {
    if (p.doarCitire) return Promise.resolve(null);
    const laCerere = doc;
    const eroare = (e: unknown): string => {
      reportError(new Error(`despărțirea la nod: ${e instanceof Error ? e.message : String(e)}`));
      return t('editare.taiere.eroare');
    };
    const cutit = { fel: 'foarfeca' as const, id: instanta, punct, toleranta: 1e-6 };
    return import('../ui/actiuniExportCalcul.ts').then((calc) => calc.taieVectorii(laCerere, { cutit, alese: [instanta], inchide: false }, undefined, indexFoaie).then((r) => {
      if (!r.ok) return t(`editare.taiere.motiv.${r.motiv}`);
      const v = ruleaza('document.taie', { taiere: () => ({ doc: laCerere, degrupate: r.degrupate, ids: r.ids.slice(0, 1), ...(r.surori ? { surori: r.surori } : {}) }) });
      return v.ok ? null : t(v.motiv);
    }, (e: unknown) => (e instanceof calc.CalculAnulat ? null : eroare(e))), eroare);
  };
  // Leagă, din unealta Noduri (ADR 0182 §5, felia 10.3↑p): capătul căii editate, tras peste capătul altei căi deschise, se
  // leagă de acela (calculul e al workerului, cu opțiunile legării; doar prin lipire); se aplică prin `document.repara`, iar
  // după rămâne aleasă instanța căii legate, ca unealta să rămână pe ea.
  const leagaLaNod = (capat: CapatCale, alt: CapatCale): Promise<string | null> => {
    if (p.doarCitire) return Promise.resolve(null);
    const laCerere = doc;
    const eroare = (e: unknown): string => {
      reportError(new Error(`legarea la nod: ${e instanceof Error ? e.message : String(e)}`));
      return t('editare.legare.eroare');
    };
    return import('../ui/actiuniExportCalcul.ts').then((calc) => calc.leagaVectorii(laCerere, { fel: 'noduri', capat, alt }, optiuniLegare(), undefined, indexFoaie).then((r) => {
      if (!r.ok) return motivLegare(r, virgula);
      const v = ruleaza('document.repara', { reparatie: () => ({ doc: laCerere, piese: r.piese, sterse: r.sterse }) });
      if (!v.ok) return t(v.motiv);
      const ramasa = [capat, alt].map((x) => x.element.split('/')[0] as string).find((id) => !r.sterse.includes(id));
      if (ramasa) ruleaza('selectie.din-lista', { alese: () => [ramasa] });
      return null;
    }, (e: unknown) => (e instanceof calc.CalculAnulat ? null : eroare(e))), eroare);
  };
  // Degruparea (ADR 0103): piesele-grup alese se desfac în părțile lor, prin acțiunea registrului (și din meniul de clic
  // dreapta, din paletă, cu Ctrl+Shift+G). Refuzul se spune lângă butoane, până la altă selecție.
  const grupAles = useMemo(() => {
    const piese = new Map(doc.piese.map((x) => [x.id, x]));
    const instante = new Map((foaie?.instante ?? []).map((i) => [i.id, i]));
    return selectie.some((id) => {
      const r = piese.get(instante.get(id)?.piesa ?? '')?.radacina;
      return r?.tip === 'grup' && r.copii.length >= 2;
    });
  }, [doc.piese, foaie, selectie]);
  /** Rulează degruparea; dă motivul unui refuz (spus și lângă butoane), sau null când s-a făcut. */
  const degrupeaza = (): string | null => {
    if (!grupAles || p.doarCitire) return null;
    const r = ruleaza('document.degrupeaza', {});
    const motiv = r.ok ? null : t(r.motiv);
    spuneRefuz(motiv);
    return motiv;
  };
  // Gruparea (ADR 0130): cel puțin două forme alese devin o piesă, tot prin registru (și din meniul de clic dreapta, din
  // paletă, cu Ctrl+G). Refuzul se spune lângă butoane, până la altă selecție.
  // Întrebarea grupării cu o piesă pusă de mai multe ori (ADR 0210 §2) și bifa „Ține minte alegerea”.
  const [intrebareGrupare, setIntrebareGrupare] = useState(false);
  // Întrebarea tăierii sau a conversiei unei piese puse de mai multe ori (felia 10.3↑m); o altă alegere a formelor renunță.
  const intrebareSurori = useSyncExternalStore(ascultaSurori, intrebareaSurori, intrebareaSurori);
  useEffect(() => { raspundeSurori(null); }, [selectie]);
  const [tineGrupare, setTineGrupare] = useState(false);
  // Prima instanță aleasă a unei piese puse de mai multe ori (ADR 0210 §2): de câte ori e pusă și câte stau pe foaia activă.
  const surori = useMemo(() => {
    const n = folosiri(doc);
    const foaie = doc.foi[indexFoaie];
    const i = foaie?.instante.find((x) => selectie.includes(x.id) && (n.get(x.piesa) ?? 0) > 1);
    return i && foaie ? { n: n.get(i.piesa) ?? 0, aici: foaie.instante.filter((x) => x.piesa === i.piesa).length } : null;
  }, [doc, indexFoaie, selectie]);
  // O altă selecție închide întrebarea grupării.
  useEffect(() => { setIntrebareGrupare(false); }, [selectie]);
  const grupeaza = (alegere?: AlegereGrupare): string | null => {
    if (selectie.length < 2 || p.doarCitire) return null;
    const r = ruleaza('document.grupeaza', alegere ? { grupareSurori: () => alegere } : {});
    // O piesă aleasă e pusă de mai multe ori, fără alegere ținută: întrebarea, nu motivul.
    if (!r.ok && r.motiv === 'motiv.grupare-intrebare') {
      spuneRefuz(null);
      setIntrebareGrupare(true);
      return null;
    }
    setIntrebareGrupare(false);
    const motiv = r.ok ? null : t(r.motiv);
    spuneRefuz(motiv);
    return motiv;
  };
  const alegeGruparea = (alegere: AlegereGrupare): void => {
    if (tineGrupare) tineAlegerea(alegere);
    setIntrebareGrupare(false);
    grupeaza(alegere);
  };
  // Și acțiunile clipboardului (Ctrl+C / X / V, felia 28.2↑-8): un refuz (doar citire, stocarea plină, clipboardul gol) se
  // spune în zona „mesaj”, nu se pierde.
  // Aceleași două acțiuni pornite de la tastatură (Ctrl+G, Ctrl+Shift+G) sau din paletă rulează prin ușa aplicației, care
  // îi dă aici motivul unui refuz: se spune tot lângă butoane, până la altă selecție.
  useEffect(() => {
    onRefuz((id, motiv) => {
      if (id === 'document.grupeaza' && motiv === 'motiv.grupare-intrebare') setIntrebareGrupare(true);
      else if (id === 'document.grupeaza' || id === 'document.degrupeaza') spuneRefuz(t(motiv));
      else if (ACTIUNI_EDITARE.some((a) => a.id === id) || CLIPBOARD.has(id)) spuneRefuz(t(motiv));
      else return false;
      return true;
    });
    return () => { onRefuz(null); };
  }, [onRefuz]);
  const oglindeste = (directie: 'orizontal' | 'vertical'): void => {
    if (!cutie || !ancora || selectie.length === 0 || p.doarCitire) return;
    // Față de ancoră (ADR 0240 §A.5; implicit centrul cutiei, ca înainte).
    const tr: Transformare = { fel: 'oglindire', directie, centru: ancora };
    const r = transforma(doc, indexFoaie, selectie, tr);
    if (!r.ok) {
      spuneRefuz(t(`editare.transformare.${r.motiv}`));
      return;
    }
    spuneRefuz(null);
    if (ruleaza('document.transforma', { transformare: () => tr }).ok) ancoraDeTinut.current = ancora;
  };
  const oglindesteRef = useRef(oglindeste);
  // Bara de context a Clasicului (felia 28.2↑-5): lățimea, înălțimea și rotirea scrise, față de ancoră, ca mânerele.
  const dinContext = (r: { readonly fel: 'scalare'; readonly sx: number; readonly sy: number } | { readonly fel: 'rotire'; readonly unghi: number }): string | null => {
    if (!cutie || !ancora || selectie.length === 0 || p.doarCitire) return null;
    const tr: Transformare = r.fel === 'rotire'
      ? { fel: 'rotire', unghi: r.unghi, centru: ancora }
      : { fel: 'scalare', sx: r.sx, sy: r.sy, ancora, ...(colturi ? { colturi } : {}) };
    const v = transforma(doc, indexFoaie, selectie, tr);
    if (!v.ok) {
      const motiv = t(`editare.transformare.${v.motiv}`);
      spuneRefuz(motiv);
      return motiv;
    }
    spuneRefuz(null);
    if (ruleaza('document.transforma', { transformare: () => tr }).ok) ancoraDeTinut.current = ancora;
    return null;
  };
  oglindesteRef.current = oglindeste;
  // Bara traseului (ADR 0183 §1, felia 10.5↑b): comenzile de azi, din locul traseului. Din felia 28.1↑k, motivul stă în zona
  // „mesaj” (un refuz), iar „Unit” e mesajul acțiunii, cu „Anulează”.
  const rotesteDinTraseu = (): void => {
    if (!cutie || !ancora || selectie.length === 0 || p.doarCitire) return;
    const tr: Transformare = { fel: 'rotire', unghi: 90, centru: ancora };
    const r = transforma(doc, indexFoaie, selectie, tr);
    if (!r.ok) {
      spuneRefuz(t(`editare.transformare.${r.motiv}`));
      return;
    }
    spuneRefuz(null);
    if (ruleaza('document.transforma', { transformare: () => tr }).ok) ancoraDeTinut.current = ancora;
  };
  const unesteDinTraseu = (): void => {
    if (p.doarCitire) return;
    const ales = selectie[0];
    if (selectie.length !== 1 || ales === undefined) {
      spuneRefuz(t('editare.traseu.motiv.o-piesa'));
      return;
    }
    const r = unesteCuFreza(doc, indexFoaie, ales);
    if (!r.ok) {
      spuneRefuz(t(`editare.traseu.motiv.${r.motiv}`));
      return;
    }
    textActiune.current = t('editare.traseu.unit');
    if (!ruleaza('document.aplica-operatii', { operatiiNoi: () => r.operatii }).ok) textActiune.current = null;
  };
  useEffect(() => {
    const apasa = (e: KeyboardEvent): void => {
      if (e.ctrlKey || e.metaKey || e.defaultPrevented) return;
      // F1 (ADR 0058): manualul, la capitolul de acum, de oriunde (și peste o fereastră a aplicației); altfel Edge și-ar
      // deschide propriul ajutor.
      if (e.key === 'F1') {
        e.preventDefault();
        setMeniuCont(null);
        setManual({ usa: usaDeAcum(unealtaRef.current, vedere3dRef.current, activRef.current, acoperitaRef.current) });
        return;
      }
      // Acoperit de fereastra Mașina (ADR 0132 §3), desenul nu primește nicio tastă: nu se vede ce ar face.
      if (!activRef.current) return;
      const tinta = e.target;
      const peCorp = tinta === document.body || tinta === document.documentElement;
      // Pe pânză, în bara uneltelor (după un clic pe „Aliniază”, săgețile continuă) sau în meniul de clic dreapta (al pânzei, pe
      // `body` din felia 28.1↑f: altă tastă îl închide și își face treaba), dar nu într-un câmp.
      const pePanza = tinta instanceof Element && tinta.closest('.panza-cutie, .bara-editare, .extensie, .meniu-context') !== null
        && tinta.closest('input, textarea, select, [contenteditable="true"]') === null;
      if (!peCorp && !pePanza) return;
      // În vederea 3D, tastele uneltelor și săgețile nu ating documentul (nu s-ar vedea); Escape întoarce la 2D.
      if (vedere3dRef.current) {
        if (e.key === 'Escape') setVedere3d(false);
        return;
      }
      // Shift+L comută lipirea, și cât se trage (ADR 0240, răspunsul 2a).
      if (e.shiftKey && !e.altKey && e.key.toLowerCase() === 'l') {
        e.preventDefault();
        comutaLipire();
        return;
      }
      // Tastele uneltelor (V, R, O, E, L, P); Escape anulează forma începută, apoi întoarce la selecție.
      const u = e.altKey || e.shiftKey ? undefined : TASTE_UNELTE[e.key.toLowerCase()];
      if (u) {
        e.preventDefault();
        if (u === 'cote') pornesteCoteRef.current('d');
        else setUnealta(u);
        return;
      }
      // M: unealta Cote, pe Măsoară (ADR 0330 §5).
      if (!e.altKey && !e.shiftKey && e.key.toLowerCase() === 'm') {
        e.preventDefault();
        pornesteCoteRef.current('m');
        return;
      }
      // Oglindirea (ADR 0054): Shift+H orizontal, Shift+V vertical.
      const o = e.shiftKey && !e.altKey ? ({ h: 'orizontal', v: 'vertical' } as const)[e.key.toLowerCase() as 'h' | 'v'] : undefined;
      if (o) {
        e.preventDefault();
        oglindesteRef.current(o);
        return;
      }
      if (e.key === 'Escape') {
        // Întâi panoul deschis (rețeaua, ADR 0061; offsetul, ADR 0064), apoi forma începută, apoi unealta.
        if (panouRef.current) setPanou(null);
        else if (acum.current.a) gestDesen('anulat', 0, 0, 1, { alt: false, shift: false, ctrl: false });
        else setUnealta('selectie');
        return;
      }
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
      if (!d || selectieRef.current.length === 0) return;
      e.preventDefault();
      const k = e.shiftKey ? 10 : e.altKey ? 0.1 : 1;
      const [dx = 0, dy = 0] = d;
      ruleaza('document.muta-selectia', { deplasare: () => ({ dx: dx * k, dy: dy * k }) });
    };
    window.addEventListener('keydown', apasa);
    return () => { window.removeEventListener('keydown', apasa); };
  }, [ruleaza, gestDesen]);

  // Zona liberă a pânzei, în pixeli din colțul ei (riglele stau pe marginile ei).
  const radacina = useRef<HTMLDivElement | null>(null);
  const [zona, setZona] = useState<Zona>({ x: 0, y: 0, w: marime.latime, h: marime.inaltime });
  useLayoutEffect(() => {
    const masoara = (): void => {
      const z = p.zona.current?.getBoundingClientRect();
      const c = radacina.current?.parentElement?.getBoundingClientRect();
      const n = z && c && z.width > 100 && z.height > 100
        ? { x: Math.round(z.left - c.left), y: Math.round(z.top - c.top), w: Math.round(z.width), h: Math.round(z.height) }
        : { x: 0, y: 0, w: marime.latime, h: marime.inaltime };
      setZona((v) => (v.x === n.x && v.y === n.y && v.w === n.w && v.h === n.h ? v : n));
    };
    masoara();
    const ro = new ResizeObserver(masoara);
    if (p.zona.current) ro.observe(p.zona.current);
    return () => { ro.disconnect(); };
  }, [marime.latime, marime.inaltime, p.zona]);

  // Cadrul de selecție (ADR 0059), cu uneltele Selecție și Transformare: o apăsare pe gol (sau cu Shift oriunde) e a lui;
  // pânza nu o mai primește. Trasă spre dreapta, fereastra; spre stânga, intersecția. Un clic pe gol golește selecția, iar
  // Shift + clic pe o formă o adaugă sau o scoate. Apăsarea pe o formă, fără Shift, rămâne a pânzei (alegerea și mutarea);
  // cea pe un mâner, a mânerelor.
  const [cadru, setCadru] = useState<{ readonly a: Punct; readonly b: Punct } | null>(null);
  // Meniul de clic dreapta (ADR 0103), în pixeli din colțul editării, cu motivul ultimului refuz din el.
  /** Meniul de clic dreapta: locul clicului, în pixelii pânzei (`x`, `y`) și ai ferestrei (`ex`, `ey`, felia 28.1↑f). */
  const [meniu, setMeniu] = useState<(Punct & { readonly ex: number; readonly ey: number }) | null>(null);
  // Ținta ancorei se arată (și se apucă) doar cât se arată și mânerele: pe o formă prea mică pe ecran, nu.
  const ancoraArata = ancora && cutie && manereVazute((cutie.maxX - cutie.minX) * vedere.scara, (cutie.maxY - cutie.minY) * vedere.scara).length > 0 ? ancora : null;
  // Imaginile desfăcute ale foii (ADR 0272 §4): mânerele lor (`ManereImagine`); fixate, clicurile ajung la desen.
  const imaginiDesfacute = useMemo(() => (doc.foi[indexFoaie]?.imagini ?? []).filter((i) => i.vizibila && !i.fixata), [doc, indexFoaie]);
  const pentruCadru = useRef({ unealta, vedere3d, selectie, doc, vedere, cutie, ruleaza, ancoraArata, indexFoaie, imaginiDesfacute, doarCitire: p.doarCitire, activ, traseuLa: p.traseuLa });
  pentruCadru.current = { unealta, vedere3d, selectie, doc, vedere, cutie, ruleaza, ancoraArata, indexFoaie, imaginiDesfacute, doarCitire: p.doarCitire, activ, traseuLa: p.traseuLa };
  useEffect(() => {
    const el = radacina.current;
    const panza = el?.closest('.panza-cutie')?.querySelector<HTMLCanvasElement>('canvas.panza');
    if (!el || !panza) return undefined;
    let spatiu = false;
    let g: { readonly id: number; readonly a: Punct; readonly ecran: Punct; readonly lovita: string | null; readonly shift: boolean; tras: boolean } | null = null;
    const local = (e: { clientX: number; clientY: number }): Punct => {
      const r = el.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const apasa = (e: PointerEvent): void => {
      const s = pentruCadru.current;
      if (e.target !== panza || e.button !== 0 || spatiu || e.defaultPrevented || s.vedere3d || !s.activ || (s.unealta !== 'selectie' && s.unealta !== 'transformare')) return;
      const p = local(e), v = s.vedere;
      if (s.unealta === 'transformare' && s.cutie && s.selectie.length > 0 && (manerLovit(s.cutie, v, p.x, p.y) || ancoraLovita(s.ancoraArata, v, p.x, p.y))) return;
      const mx = (p.x - v.tx) / v.scara, my = (v.ty - p.y) / v.scara;
      // Pe traseu (ADR 0183 §1), clicul alege piesa lui, ca pe o formă: nu pornește cadrul.
      // Ordinea alegerii (ADR 0183 §1): conturul de lângă clic, traseul, apoi forma în care cade (și pentru Shift + clic).
      const tol = TOLERANTA_CLIC_PX / v.scara;
      const lovita = s.traseuLa
        ? instantaLa(s.doc, mx, my, tol, s.indexFoaie, true) ?? s.traseuLa(mx, my, tol) ?? instantaLa(s.doc, mx, my, tol, s.indexFoaie)
        : instantaLa(s.doc, mx, my, tol, s.indexFoaie);
      // O imagine desfăcută (ADR 0272) ia apăsarea pe mânerele ei și pe interior, în afara liniilor desenului
      // (`ManereImagine`), oricare ascultător ar veni întâi.
      if (!s.doarCitire && s.imaginiDesfacute.some((im) => {
        const m = manerImagineLovit(im, v, p.x, p.y);
        return m !== null && (m !== 'mutare'
          || instantaLa(s.doc, (p.x - v.tx) / v.scara, (v.ty - p.y) / v.scara, TOLERANTA_CLIC_PX / v.scara, s.indexFoaie, true) === null);
      })) return;
      if (lovita && !e.shiftKey) return;
      e.preventDefault();
      e.stopPropagation();
      panza.setPointerCapture(e.pointerId);
      g = { id: e.pointerId, a: p, ecran: { x: e.clientX, y: e.clientY }, lovita, shift: e.shiftKey, tras: false };
    };
    const misca = (e: PointerEvent): void => {
      if (!g || e.pointerId !== g.id) return;
      if (!g.tras && Math.hypot(e.clientX - g.ecran.x, e.clientY - g.ecran.y) < PRAG_CADRU_PX) return;
      g.tras = true;
      setCadru({ a: g.a, b: local(e) });
    };
    const elibereaza = (e: PointerEvent): void => {
      if (!g || e.pointerId !== g.id) return;
      const x = g;
      g = null;
      setCadru(null);
      const s = pentruCadru.current;
      let noi: string[];
      if (!x.tras) {
        if (x.shift && !x.lovita) return;
        noi = x.shift && x.lovita ? comutaInSelectie(s.selectie, x.lovita) : [];
      } else {
        const b = local(e), v = s.vedere;
        const r = {
          minX: (Math.min(x.a.x, b.x) - v.tx) / v.scara, maxX: (Math.max(x.a.x, b.x) - v.tx) / v.scara,
          minY: (v.ty - Math.max(x.a.y, b.y)) / v.scara, maxY: (v.ty - Math.min(x.a.y, b.y)) / v.scara,
        };
        const nealegibile = straturiEcran.citeste()?.nealegibile;
        const prinse = aleseInCadru(s.doc, r, felCadru(x.a.x, b.x), s.indexFoaie).filter((id) => !nealegibile?.has(id));
        noi = x.shift ? adaugaLaSelectie(s.selectie, prinse) : prinse;
      }
      s.ruleaza('selectie.din-lista', { alese: () => noi });
    };
    const anuleaza = (): void => {
      g = null;
      setCadru(null);
    };
    const tasta = (e: KeyboardEvent): void => {
      if (e.code === 'Space') spatiu = e.type === 'keydown';
      if (e.type === 'keydown' && e.key === 'Escape' && g) {
        e.preventDefault();
        e.stopImmediatePropagation();
        anuleaza();
      }
    };
    const uita = (): void => { spatiu = false; };
    // Clicul dreapta pe pânză deschide meniul (ADR 0103): pe o formă neselectată, întâi o alege, ca un clic; pe gol, lasă
    // selecția. În vederea 3D, nu (acolo tragerea rotește placa).
    // Shift + F10 și tasta Meniu (felia 28.1↑g, ADR 0250): același meniu, pe selecție (în mijlocul cutiei ei, ținut în zona
    // liberă) sau, fără selecție, în mijlocul zonei libere; focusul pe primul rând. Dintr-un câmp, dintr-un dialog sau
    // dintr-un meniu, tasta rămâne a lor. Meniul nativ pe care browserul îl cere după tastă (`contextmenu`) se oprește.
    // Fără tastă apăsată, nimic de oprit: `performance.now()` începe de la 0 la încărcarea paginii, deci un 0 aici ar înghiți
    // orice clic dreapta din prima secundă (completul 49047095462: clicul de după `page.reload()`).
    let dinTasta = Number.NEGATIVE_INFINITY;
    const tastaMeniu = (e: KeyboardEvent): void => {
      if (!((e.key === 'F10' && e.shiftKey && !e.ctrlKey && !e.altKey && !e.metaKey) || e.key === 'ContextMenu')) return;
      const s = pentruCadru.current;
      const a = document.activeElement;
      if (!s.activ || s.vedere3d || e.defaultPrevented) return;
      if (a instanceof HTMLElement && (a.isContentEditable || a.matches('input, textarea, select') || a.closest('dialog, [role="dialog"], [role="menu"]'))) return;
      e.preventDefault();
      dinTasta = performance.now();
      const r = el.getBoundingClientRect(), z = p.zona.current?.getBoundingClientRect(), v = s.vedere;
      const zx0 = z ? z.left - r.left : 0, zy0 = z ? z.top - r.top : 0;
      const zx1 = z ? z.right - r.left : r.width, zy1 = z ? z.bottom - r.top : r.height;
      const c = s.selectie.length > 0 ? s.cutie : null;
      const x = c ? Math.min(zx1, Math.max(zx0, v.tx + ((c.minX + c.maxX) / 2) * v.scara)) : (zx0 + zx1) / 2;
      const y = c ? Math.min(zy1, Math.max(zy0, v.ty - ((c.minY + c.maxY) / 2) * v.scara)) : (zy0 + zy1) / 2;
      setMeniu({ x, y, ex: r.left + x, ey: r.top + y });
    };
    const meniuContext = (e: MouseEvent): void => {
      const s = pentruCadru.current;
      if (performance.now() - dinTasta < 1000) {
        e.preventDefault();
        dinTasta = Number.NEGATIVE_INFINITY;
        return;
      }
      if (e.target !== panza || s.vedere3d) return;
      e.preventDefault();
      const p = local(e), v = s.vedere;
      const lovita = instantaLa(s.doc, (p.x - v.tx) / v.scara, (v.ty - p.y) / v.scara, TOLERANTA_CLIC_PX / v.scara, s.indexFoaie);
      if (lovita && !s.selectie.includes(lovita)) s.ruleaza('selectie.din-lista', { alese: () => [lovita] });
      setMeniu({ ...p, ex: e.clientX, ey: e.clientY });
    };
    window.addEventListener('pointerdown', apasa, true);
    window.addEventListener('pointermove', misca, true);
    window.addEventListener('pointerup', elibereaza, true);
    window.addEventListener('pointercancel', anuleaza, true);
    window.addEventListener('keydown', tasta, true);
    window.addEventListener('keyup', tasta, true);
    window.addEventListener('blur', uita);
    window.addEventListener('contextmenu', meniuContext, true);
    window.addEventListener('keydown', tastaMeniu);
    return () => {
      window.removeEventListener('keydown', tastaMeniu);
      window.removeEventListener('pointerdown', apasa, true);
      window.removeEventListener('pointermove', misca, true);
      window.removeEventListener('pointerup', elibereaza, true);
      window.removeEventListener('pointercancel', anuleaza, true);
      window.removeEventListener('keydown', tasta, true);
      window.removeEventListener('keyup', tasta, true);
      window.removeEventListener('blur', uita);
      window.removeEventListener('contextmenu', meniuContext, true);
    };
  }, []);

  // Meniul se închide cu Escape, cu un clic în afara lui, cu rotița, când fereastra își schimbă mărimea sau pierde focul,
  // la orice altă tastă (care își face apoi treaba ei) și după o comandă făcută.
  const refMeniu = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!meniu) return undefined;
    const inchide = (): void => { setMeniu(null); };
    const apasa = (e: PointerEvent): void => {
      if (!(e.target instanceof Node && refMeniu.current?.contains(e.target))) inchide();
    };
    const tasta = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        inchide();
      } else if (!TASTE_MENIU.has(e.key)) {
        // După ce tasta își face drumul: închis pe loc, meniul ar ieși din pagină între ascultători (React golește coada după
        // fiecare), iar tastele editării n-ar mai vedea că focusul era pe pânză.
        setTimeout(inchide, 0);
      }
    };
    window.addEventListener('pointerdown', apasa, true);
    window.addEventListener('keydown', tasta, true);
    window.addEventListener('wheel', inchide, true);
    window.addEventListener('resize', inchide);
    window.addEventListener('blur', inchide);
    return () => {
      window.removeEventListener('pointerdown', apasa, true);
      window.removeEventListener('keydown', tasta, true);
      window.removeEventListener('wheel', inchide, true);
      window.removeEventListener('resize', inchide);
      window.removeEventListener('blur', inchide);
    };
  }, [meniu]);

  // Unealta Text (ADR 0105 §5): un clic pe foaie pune ancora unui text nou; unul pe un text (cu blocul valid) îl alege, ca
  // să se editeze în panou; unul lângă conturul unei forme (ADR 0108 §3) pune ancora pe el, în punctul cel mai apropiat, iar
  // textul urmează curba. Pânza nu primește clicul (nici alegerea, nici mutarea). Textul ales intră în panou.
  const [ancoraText, setAncoraText] = useState<Punct | null>(null);
  const [curbaText, setCurbaText] = useState<{ readonly contur: Contur; readonly s: number } | null>(null);
  useEffect(() => { if (unealta !== 'text') { setAncoraText(null); setCurbaText(null); } }, [unealta]);
  // Textul grupat ales la clic într-un șablon cu ramă (ADR 0210 §4, felia 11.4↑c), pe instanța lui.
  const [grupText, setGrupText] = useState<{ readonly instanta: string; readonly grup: string } | null>(null);
  const textAles = useMemo(() => {
    if (selectie.length !== 1) return null;
    const inst = doc.foi[indexFoaie]?.instante.find((i) => i.id === selectie[0]);
    const piesa = inst ? doc.piese.find((x) => x.id === inst.piesa) : undefined;
    if (!inst || !piesa) return null;
    // Textul: chiar piesa (blocul pe rădăcină), sau, într-un șablon cu ramă, textul ales la clic (altfel primul din arbore).
    const radacina = blocText(piesa.radacina);
    const blocuri = radacina ? [] : blocuriPiesei(piesa);
    const b = blocuri.find((x) => grupText?.instanta === inst.id && x.grup.id === grupText.grup) ?? blocuri[0];
    const bloc = radacina ?? b?.bloc;
    // De câte ori e pusă piesa și câte plăcuțe are (ADR 0210 §2, §4), pe toate foile: «Aplică» le schimbă pe toate.
    const ale = doc.foi.flatMap((f) => f.instante.filter((i) => i.piesa === piesa.id));
    return bloc ? { instanta: inst.id, bloc, ...(b ? { grup: b.grup.id } : {}), piesa, pusa: ale.length, placute: ale.filter((i) => i.texte).length } : null;
  }, [doc, indexFoaie, selectie, grupText]);
  useEffect(() => {
    if (unealta !== 'text') return undefined;
    const el = radacina.current;
    const panza = el?.closest('.panza-cutie')?.querySelector<HTMLCanvasElement>('canvas.panza');
    if (!el || !panza) return undefined;
    const apasa = (e: PointerEvent): void => {
      const s = pentruCadru.current;
      if (e.target !== panza || e.button !== 0 || e.defaultPrevented || s.vedere3d || !s.activ) return;
      e.preventDefault();
      e.stopPropagation();
      const r = el.getBoundingClientRect(), v = s.vedere;
      const x = (e.clientX - r.left - v.tx) / v.scara, y = (v.ty - (e.clientY - r.top)) / v.scara;
      const lovita = instantaLa(s.doc, x, y, TOLERANTA_CLIC_PX / v.scara, s.indexFoaie);
      const inst = lovita ? s.doc.foi[s.indexFoaie]?.instante.find((i) => i.id === lovita) : undefined;
      const piesa = inst ? s.doc.piese.find((q) => q.id === inst.piesa) : undefined;
      if (lovita && piesa && blocText(piesa.radacina)) {
        s.ruleaza('selectie.din-lista', { alese: () => [lovita] });
        return;
      }
      const tol = TOLERANTA_CLIC_PX / v.scara;
      // Un text grupat (un șablon cu ramă, ADR 0210 §4): clicul pe literele lui îl alege, cu grupul lui.
      const lovit = lovita && inst && piesa ? textLovit(texteGrupate(piesa, inst), x, y, tol) : null;
      if (lovita && lovit) {
        setGrupText({ instanta: lovita, grup: lovit.grup });
        s.ruleaza('selectie.din-lista', { alese: () => [lovita] });
        return;
      }
      // Conturul cel mai apropiat (al unei forme care nu e text), la cel mult toleranța clicului de linia lui, nu din interior.
      // Literele unui text grupat nu ajung aici: un clic lângă ele cade în cutia lor, deci le alege (mai sus).
      const piese = new Map(s.doc.piese.map((q) => [q.id, q]));
      let curba: { contur: Contur; d: number } | null = null;
      for (const e of elementeFoaie(s.doc, s.indexFoaie)) {
        const pe = piese.get(e.piesa);
        if (!pe || blocText(pe.radacina) || !esteContur(e)) continue;
        const c = conturElement(e);
        const d = distantaLaContur({ x, y }, c);
        if (d <= tol && (!curba || d < curba.d)) curba = { contur: c, d };
      }
      const sc = curba ? pozitiePeCurba(curba.contur, { x, y }) : null;
      const par = curba && sc !== null ? parcurgere(curba.contur) : null;
      if (curba && sc !== null && par) {
        setAncoraText(par.la(sc).p);
        setCurbaText({ contur: curba.contur, s: sc });
      } else {
        setAncoraText({ x, y });
        setCurbaText(null);
      }
      if (s.selectie.length > 0) s.ruleaza('selectie.din-lista', { alese: () => [] });
    };
    window.addEventListener('pointerdown', apasa, true);
    return () => { window.removeEventListener('pointerdown', apasa, true); };
  }, [unealta]);
  const articoleMeniu = (): readonly ArticolMeniu[] => {
    // Din felia 28.1↑l, meniul se închide și când rândul e refuzat: motivul stă în zona „mesaj”, o singură dată (gruparea,
    // degruparea, booleanul și legarea și-l spun singure acolo).
    const facut = (motiv: string | null): void => {
      if (motiv !== null) spuneRefuz(motiv);
      setMeniu(null);
    };
    const din = (id: string): void => {
      const r = ruleaza(id, {});
      facut(r.ok ? null : t(r.motiv));
    };
    const mutaPe = (foaie: string | null): void => {
      const r = ruleaza('selectie.muta-pe-foaie', { foaieTinta: () => foaie });
      facut(r.ok ? null : t(r.motiv));
    };
    // „Mută și așază la capăt” (ADR 0210 §3): pe foaia țintă, după piesele ei, cu alegerile ultimei așezări.
    const mutaSiAseaza = (foaie: string | null): void => {
      const r = ruleaza('selectie.muta-si-aseaza', { foaieTinta: () => foaie });
      facut(r.ok ? null : t(r.motiv));
    };
    const poate = !p.doarCitire;
    const laMeniu = meniu ? { p: { x: (meniu.x - vedere.tx) / vedere.scara, y: (vedere.ty - meniu.y) / vedere.scara }, tol: (2 * TOLERANTA_CLIC_PX) / vedere.scara } : null;
    const doua = selectie.length >= 2 && poate;
    const selectiePeFoaie = foaie !== undefined && selectie.some((id) => foaie.instante.some((i) => i.id === id));
    // Cu o piesă pusă de mai multe ori printre cele alese (ADR 0210 §2), două rânduri, fără întrebare.
    const grupare: ArticolMeniu[] = surori === null
      ? [{ id: 'grupeaza', eticheta: t('actiune.grupeaza'), tasta: tastaActiunii('document.grupeaza'), activ: selectie.length >= 2 && poate, ruleaza: () => { facut(grupeaza()); } }]
      : [
        { id: 'grupeaza-doar', eticheta: t('editare.grupare.meniu-doar'), activ: selectie.length >= 2 && poate, ruleaza: () => { facut(grupeaza('doar')); } },
        { id: 'grupeaza-piesa', eticheta: t('editare.grupare.meniu-piesa'), activ: selectie.length >= 2 && poate, ruleaza: () => { facut(grupeaza('toate')); } },
      ];
    return [
      ...grupare,
      { id: 'degrupeaza', eticheta: t('actiune.degrupeaza'), tasta: tastaActiunii('document.degrupeaza'), activ: grupAles && poate, ruleaza: () => { facut(degrupeaza()); } },
      'separator',
      { id: 'uneste', eticheta: numeScurt(t('editare.boolean.uneste')), activ: doua, ruleaza: () => { void booleanul('reuniune').then(facut); } },
      { id: 'scade', eticheta: numeScurt(t('editare.boolean.scade')), activ: doua, ruleaza: () => { void booleanul('diferenta').then(facut); } },
      { id: 'intersecteaza', eticheta: numeScurt(t('editare.boolean.intersecteaza')), activ: doua, ruleaza: () => { void booleanul('intersectie').then(facut); } },
      { id: 'taie-intersectii', eticheta: numeScurt(t('editare.taiere.intersectii.taie')), activ: douaContururi && poate, ruleaza: () => { void taieLaIntersectii().then(facut); } },
      { id: 'leaga-caile', eticheta: t('actiune.leaga-caile'), tasta: tastaActiunii('document.leaga-caile'), activ: caleDeschisa && poate, ruleaza: () => { void leagaCaile().then(facut); } },
      'separator',
      // Clipboardul (ADR 0254 §3): Lipește arată doar dacă poate scrie; un clipboard gol spune motivul în zona „mesaj”.
      { id: 'decupeaza', eticheta: t('actiune.decupeaza'), tasta: tastaActiunii('document.decupeaza'), activ: selectie.length > 0 && poate, ruleaza: () => { din('document.decupeaza'); } },
      { id: 'copiaza', eticheta: t('actiune.copiaza'), tasta: tastaActiunii('document.copiaza'), activ: selectie.length > 0, ruleaza: () => { din('document.copiaza'); } },
      { id: 'lipeste', eticheta: t('actiune.lipeste'), tasta: tastaActiunii('document.lipeste'), activ: poate, ruleaza: () => { din('document.lipeste'); } },
      { id: 'duplica', eticheta: t('actiune.duplica-selectia'), tasta: tastaActiunii('document.duplica-selectia'), activ: selectie.length > 0 && poate, ruleaza: () => { din('document.duplica-selectia'); } },
      { id: 'sterge', eticheta: t('actiune.sterge-selectia'), tasta: tastaActiunii('document.sterge-selectia'), activ: selectie.length > 0 && poate, ruleaza: () => { din('document.sterge-selectia'); } },
      // „Cotează selecția” (ADR 0330 §4, felia 10.4↑d-1): unealta Cote pornește și pune lățimea și înălțimea pieselor alese.
      { id: 'coteaza-selectia', eticheta: numeScurt(t('editare.cote.coteaza-selectia')), activ: selectiePeFoaie && poate, ruleaza: () => { facut(null); pornesteCote('s'); } },
      // „Cotează găurile” (ADR 0331 §4): X și Y ale centrului fiecărui cerc ales, față de originea foii.
      { id: 'coteaza-gauri', eticheta: numeScurt(t('editare.cote.coteaza-gauri')), activ: selectiePeFoaie && poate, ruleaza: () => { facut(null); pornesteCote('g'); } },
      // Lungimea laturii sau a conturului de sub clicul dreapta (felia 10.4↑e-2): punctul meniului, în mm ai foii.
      { id: 'coteaza-latura', eticheta: t('editare.cote.coteaza-latura'), activ: laMeniu !== null && poate, ruleaza: () => { facut(null); if (laMeniu) pornesteCote('l', laMeniu); } },
      { id: 'coteaza-conturul', eticheta: t('editare.cote.coteaza-conturul'), activ: laMeniu !== null && poate, ruleaza: () => { facut(null); if (laMeniu) pornesteCote('c', laMeniu); } },
      // Mutarea pe altă foaie (ADR 0210 §1): fiecare piesă își păstrează locul; foaia activă rămâne.
      'separator',
      ...doc.foi.flatMap((f, k) => (f.id === idFoaie ? [] : [{
        id: `muta-pe-${f.id}`, eticheta: t('editare.meniu.muta-pe', { nume: numeFoaie(f, k, (n) => t('foaia.n', { n: String(n) })) }),
        activ: selectie.length > 0 && poate, ruleaza: () => { mutaPe(f.id); },
      }])),
      { id: 'muta-pe-noua', eticheta: t('editare.meniu.muta-pe-noua'), activ: selectie.length > 0 && poate, ruleaza: () => { mutaPe(null); } },
      ...doc.foi.flatMap((f, k) => (f.id === idFoaie ? [] : [{
        id: `muta-si-aseaza-${f.id}`, eticheta: t('editare.meniu.muta-si-aseaza', { nume: numeFoaie(f, k, (n) => t('foaia.n', { n: String(n) })) }),
        activ: selectie.length > 0 && poate, ruleaza: () => { mutaSiAseaza(f.id); },
      }])),
      { id: 'muta-si-aseaza-noua', eticheta: t('editare.meniu.muta-si-aseaza-noua'), activ: selectie.length > 0 && poate, ruleaza: () => { mutaSiAseaza(null); } },
      ...(p.onAseaza ? [{ id: 'aseaza', eticheta: t('editare.meniu.aseaza'), activ: (foaie?.instante.length ?? 0) > 0 && poate,
        ruleaza: () => { setMeniu(null); p.onAseaza?.(); } }] : []),
      // Ghilotina (ADR 0308 §2): dreptunghiurile alese, cu tăieturi drepte comune; refuzul își spune motivul în bara de jos.
      { id: 'ghilotina', eticheta: t('actiune.ghilotina'), activ: selectie.length > 0 && poate, ruleaza: () => { din('document.ghilotina'); } },
    ];
  };

  const scrieGhidaje = (nou: readonly Ghidaj[]): void => { ruleaza('foaie.ghidaje', { ghidajeNoi: () => nou }); };
  const lipestePoz = (axa: 'x' | 'y', poz: number, scara: number, alt: boolean): number => {
    if (lipire === alt) return poz;
    const r = lipeste(tinteFaraGhidaje, { minX: poz, minY: poz, maxX: poz, maxY: poz }, 0, 0, { toleranta: TOLERANTA_LIPIRE_PX / scara, grila: pasGrila });
    // Lipirea unui punct pe ambele axe: din ea contează doar axa ghidajului.
    const lipita = axa === 'x' ? poz + r.dx : poz + r.dy;
    const peAxa = r.linii.some((l) => l.axa === axa);
    return peAxa ? lipita : poz;
  };

  const cutiiInstante = useMemo(() => cutiiAlese(doc, alese, indexFoaie), [doc, alese, indexFoaie]);
  // Distanțele vii (ADR 0331 §2, feliile 10.4↑s și s-2): cât se desenează, cât se trage de un mâner sau cât se mută selecția.
  const vie = useMemo(() => cutieVie({
    desen: traseu && deseneaza(unealta) ? formaDesenata(unealta, traseu.a, traseu.b, laturi, MINIM_DESEN_PX / vedere.scara, traseu.taste, modCerc) : undefined,
    previz: docPreviz, selectie: p.selectie, indexFoaie, cutie: p.cutie, deplasare: p.deplasare,
  }), [traseu, unealta, laturi, modCerc, vedere.scara, docPreviz, p.selectie, indexFoaie, p.cutie, p.deplasare]);
  // Cutia tuturor formelor foii, pentru liniile de cotă ale riglelor (ADR 0060).
  const cutieForme = useMemo(() => cutieFormelor(doc, indexFoaie), [doc, indexFoaie]);
  const aliniere = (fel: FelAliniere): void => {
    if (!foaie) return;
    const d = aliniaza(cutiiInstante, fel, { minX: 0, minY: 0, maxX: foaie.stoc.latime, maxY: foaie.stoc.inaltime }, bloc);
    if (d.length > 0) ruleaza('document.muta-instantele', { deplasari: () => d });
  };

  const schimbaGrila = (g: { readonly pornita: boolean; readonly pas: number }): void => {
    setGrila(g);
    scrieLocal(CHEIE_GRILA, `${g.pornita ? '' : '-'}${g.pas}`);
  };

  // Acțiunile editării (ADR 0254 §2, felia 28.2↑-2): purtarea fiecăreia, după id, din starea de acum a modulului. Registrul
  // se face o dată și citește mereu purtarea ultimei randări; butoanele, paleta, tastatura și meniurile trec prin el.
  /** Ce cere fereastra exportului (ca registrul carcasei): forme pe foaie; pe G-code, și o operație (o tăietură sau o finisare). */
  const deExportat = (program: boolean): CheieSimpla | null => {
    const foaia = docFoaie;
    if (elementeFoaie(foaia, 0).length === 0) return 'motiv.nimic-de-exportat';
    if (!program || taieturiFoaie(foaia, 0).length > 0) return null;
    const piese = new Map(foaia.piese.map((x) => [x.id, x]));
    const finisare = (foaia.foi[0]?.instante ?? []).some((i) => piese.get(i.piesa)?.operatii.some((o) => o.tip === 'finisare' || o.tip === 'degrosare') === true);
    return finisare ? null : 'motiv.nicio-operatie';
  };
  const purtare = (id: string): { readonly activa: () => true | CheieSimpla; readonly ruleaza: () => void } | null => {
    if (id.startsWith('unealta.')) {
      const u = id.slice('unealta.'.length) as Unealta;
      return {
        activa: () => (p.doarCitire && u !== 'selectie' ? 'motiv.doar-citire' : true),
        ruleaza: () => { if (u === 'cote') pornesteCote('d'); else setUnealta(u); setVedere3d(false); },
      };
    }
    if (id.startsWith('vectori.aliniaza-')) {
      const fel = id.slice('vectori.aliniaza-'.length) as FelAliniere;
      return {
        activa: () => (p.doarCitire ? 'motiv.doar-citire' : selectie.length === 0 ? 'motiv.nicio-selectie'
          : selectie.length < minimAliniere(fel) ? 'motiv.aliniere-trei' : true),
        ruleaza: () => { aliniere(fel); },
      };
    }
    const oglinda = (d: 'orizontal' | 'vertical') => ({
      activa: (): true | CheieSimpla => (p.doarCitire ? 'motiv.doar-citire' : selectie.length === 0 || !cutie ? 'motiv.nicio-selectie' : true),
      ruleaza: () => { oglindeste(d); },
    });
    const boolean = (op: 'reuniune' | 'diferenta' | 'intersectie') => ({
      activa: (): true | CheieSimpla => (p.doarCitire ? 'motiv.doar-citire' : selectie.length < 2 ? 'motiv.boolean-doua' : true),
      ruleaza: () => { void booleanul(op); },
    });
    const mereu = (f: () => void) => ({ activa: (): true => true, ruleaza: f });
    switch (id) {
      case 'vectori.oglindeste-orizontal': return oglinda('orizontal');
      case 'vectori.oglindeste-vertical': return oglinda('vertical');
      case 'vectori.inclinare': return mereu(() => {
        // În Clasic, înclinarea stă în fila Unealta a docului din dreapta (felia 28.2↑-38). Deschisă într-o filă ascunsă, „Înclină”
        // o arată, nu o închide (felia 28.2↑-49).
        const ascuns = clasicDreaptaRef.current && filaDreaptaRef.current !== 'unealta';
        const deschide = panou !== 'inclinare' || ascuns;
        setPanou(deschide ? 'inclinare' : null);
        if (panou !== 'inclinare') setArceInCurbe(false);
        if (deschide && clasicDreaptaRef.current) setFilaDreapta('unealta');
      });
      case 'vectori.offset': return mereu(() => { setPanou(panou === 'offset' ? null : 'offset'); });
      case 'vectori.boolean-uneste': return boolean('reuniune');
      case 'vectori.boolean-scade': return boolean('diferenta');
      case 'vectori.boolean-intersecteaza': return boolean('intersectie');
      case 'vectori.verifica': return mereu(() => { setPanou(panou === 'verificare' ? null : 'verificare'); });
      case 'vedere.lipire': return mereu(comutaLipire);
      case 'vedere.grila': return mereu(() => { schimbaGrila({ ...grila, pornita: !grila.pornita }); });
      case 'trasee.vedere-3d': return {
        activa: () => (!vedere3d && inModPanza ? 'motiv.vedere-3d-mod' : true),
        ruleaza: () => { setVedere3d(!vedere3d); },
      };
      // Rândurile exportului și ale extensiilor (felia 28.2↑-7): aici doar starea; fereastra exportului o deschide carcasa,
      // în `executa`, ca pe butonul „Exportă”.
      case 'export.vectori': return { activa: () => deExportat(false) ?? true, ruleaza: () => undefined };
      case 'export.ordine': return { activa: () => deExportat(true) ?? true, ruleaza: () => undefined };
      case 'extensii.din-fisier': return mereu(() => { cereGazdeiExtensiilor({ fisier: true }); });
      case 'extensii.easy3draw': return mereu(() => { cereGazdeiExtensiilor({ deschide: 'trenulet', pagina: true }); });
      default: return null;
    }
  };
  const purtareRef = useRef(purtare);
  purtareRef.current = purtare;
  /** O acțiune a editării, din butonul ei: prin registru; un refuz se spune lângă butoane, ca de la tastatură. */
  const din = (id: string): void => {
    const r = ruleaza(id, {});
    if (!r.ok) spuneRefuz(t(r.motiv));
  };
  const { registru } = p;
  useEffect(() => {
    if (!registru) return undefined;
    // Acțiunile citesc mereu purtarea ultimei randări (`purtareRef`); registrul e al carcasei, deci un Map al ei.
    const m = registru.actiuni as Map<string, Actiune<ContextDocument>>;
    // Modulele aduse la cerere (Mașina, rolurile, animația) își pun rândurile tot aici (felia 28.2↑-7).
    registruModulelor(registru as unknown as Registru<never>);
    for (const d of [...ACTIUNI_EDITARE, ...ACTIUNI_FISIERE]) {
      const tasta = tastaEditare(d.id);
      m.set(d.id, {
        id: d.id,
        eticheta: d.eticheta,
        capabilitate: d.capabilitate ?? 'desen',
        activa: () => purtareRef.current(d.id)?.activa() ?? 'motiv.actiune-necunoscuta',
        ruleaza: () => { purtareRef.current(d.id)?.ruleaza(); },
        ...(tasta === null ? {} : { tasta }),
      });
    }
    return () => { for (const d of [...ACTIUNI_EDITARE, ...ACTIUNI_FISIERE]) m.delete(d.id); };
  }, [registru]);

  // Opțiunile Transformării (ADR 0240): în bara de sus, sau în fila Unealta a docului din dreapta al Clasicului (felia
  // 28.2↑-38), aceleași elemente, deci aceleași reguli și aceleași chei ținute în browser.
  const optiuniTransformare = (
    <>
      {/* Selectorul ancorei (ADR 0240 §A.2): unul din cele 9 puncte ale cutiei, de unde pornește ancora. */}
      <span className="selector-ancora" role="group" aria-label={t('editare.ancora')} title={t('editare.ancora')} data-editare="ancora">
        {PUNCTE_CUTIE.map((k) => (
          <button key={k} type="button" aria-pressed={startAncora === k} aria-label={t(`editare.ancora.${k}`)} title={t(`editare.ancora.${k}`)}
            data-ancora={k} onClick={() => { alegeStartAncora(k); }} />
        ))}
      </span>
      {/* Colțurile rotunjite la scalare (ADR 0240 §F.28): trei feluri, ținute în browser. */}
      <select className="laturi felul-colturi" value={colturi} aria-label={t('editare.colturi')} title={t('editare.colturi.titlu')} data-editare="colturi"
        onChange={(e) => {
          const k = FELURI_COLTURI.find((x) => x === e.target.value) ?? '';
          setColturi(k);
          scrieLocal(CHEIE_COLTURI, k);
        }}>
        {FELURI_COLTURI.map((k) => <option key={k} value={k}>{t(`editare.colturi.${k || 'intindere'}`)}</option>)}
      </select>
      {/* Ce ține fix Alt (ADR 0240 §B.17): ancora sau centrul cutiei (și la rotire), ținut în browser. */}
      <select className="laturi felul-colturi" value={altFix} aria-label={t('editare.alt-fix')} title={t('editare.alt-fix.titlu')} data-editare="alt-fix"
        onChange={(e) => {
          const k: AltFix = e.target.value === 'centru' ? 'centru' : 'ancora';
          setAltFix(k);
          scrieLocal(CHEIE_ALT_FIX, k);
        }}>
        <option value="ancora">{t('editare.alt-fix.ancora')}</option>
        <option value="centru">{t('editare.alt-fix.centru')}</option>
      </select>
    </>
  );
  // Panoul înclinării (ADR 0065): în extensia barei, sau în fila Unealta a Clasicului.
  const panouInclinareEl = panouInclinare ? (
    <PanouInclinare form={formInclinare} onForm={scrieInclinare} arce={cuArce ? arceInCurbe : null} onArce={setArceInCurbe}
      motiv={selectie.length === 0 || !cutie ? t('editare.inclinare.nicio-selectie') : p.doarCitire ? t('motiv.doar-citire')
        : inclinare === 'unghi' ? t('editare.inclinare.motiv.unghi') : inclinare === 'zero' ? t('editare.inclinare.motiv.zero')
          : inclinare === null ? null : (() => { const r = transforma(doc, indexFoaie, selectie, inclinare); return r.ok ? null : t(`editare.transformare.${r.motiv}`); })()}
      onAplica={() => {
        if (inclinare !== null && typeof inclinare !== 'string' && ruleaza('document.transforma', { transformare: () => inclinare }).ok && inclinare.fel === 'inclinare') {
          ancoraDeTinut.current = inclinare.centru;
        }
        setPanou(null);
      }}
      onInchide={() => { setPanou(null); }} />
  ) : null;
  // În Clasic, fila din dreapta urmează unealta, fără o stare „deschis, dar ascuns” (felia 28.2↑-50): Transformarea aduce fila
  // Unealta; o unealtă fără opțiuni o duce pe Proprietăți (altfel panourile lor, textul, nodul ales, cota, s-ar pune în grila
  // ascunsă), iar înclinarea deschisă se închide, ca la Escape (nimic nu s-a aplicat), și cu docul strâns. Panoul înclinării
  // deschis cât docul era strâns, sau venit din Insule, aduce fila Unealta.
  const areOptiuniUnealta = unealta === 'transformare' || panouInclinare;
  const clasicRef = useRef(false);
  clasicRef.current = locFileDreapta !== null;
  useEffect(() => {
    if (!clasicRef.current) return;
    if (unealta === 'transformare') { setFilaDreapta('unealta'); return; }
    if (panouRef.current === 'inclinare') setPanou(null);
    setFilaDreapta('proprietati');
  }, [unealta]);
  useEffect(() => { if (!areOptiuniUnealta) setFilaDreapta('proprietati'); }, [areOptiuniUnealta]);
  useEffect(() => { if (clasicDreapta && panouInclinare) setFilaDreapta('unealta'); }, [clasicDreapta]);
  // La intrarea în Clasic (din alt aranjament), fila urmează unealta de acum: cu Transformarea, Unealta, cu ancora la vedere
  // (felia 28.1↑v-6). Înclinarea deschisă rămâne cum e (o duce pe Unealta rândul de deasupra).
  const eClasic = locFileDreapta !== null;
  useEffect(() => { if (eClasic && unealta === 'transformare') setFilaDreapta('unealta'); }, [eClasic]);
  // Conținutul filei Unealta (felia 28.2↑-38): cu Transformarea, opțiunile ei pe rânduri și înclinarea; altfel, nota.
  const filaUnealta = (
    <>
      {unealta === 'transformare' ? (
        <>
          <h2>{t('editare.fila-unealta.transformare')}</h2>
          <div className="optiune-unealta"><span>{t('editare.fila-unealta.ancora')}</span>{optiuniTransformare}</div>
          <div className="optiune-unealta"><span>{t('editare.fila-unealta.inclinare')}</span>
            <button type="button" className="buton-unealta" aria-expanded={panouInclinare} aria-controls="panou-inclinare" title={t('editare.inclinare')}
              data-editare="inclinare" onClick={() => { ruleaza('vectori.inclinare', {}); }}>{t('editare.fila-unealta.inclina')}</button>
          </div>
        </>
      ) : <p className="straturi-gol">{t('editare.fila-unealta.fara')}</p>}
      {panouInclinareEl}
    </>
  );

  return (
    <div className="editare" ref={radacina}>
      {bagheta && p.activ !== false && (
        <Suspense fallback={null}>
          <ModBagheta cerere={bagheta} doc={doc} idFoaie={idFoaie} vedere={vedere} zona={p.zona} marime={marime}
            pePlansa={elementeFoaie(doarFoaia(doc, idFoaie), 0).some((e) => e.instanta === bagheta.instanta && e.nod === bagheta.nod && e.forma.tip === 'relief')}
            onPune={(forme) => ruleaza('foaie.contur-relief', { formeNoi: () => forme })} onIesi={() => { setBagheta(null); }} />
        </Suspense>
      )}
      {sculpturi.length > 0 && (
        <Suspense fallback={null}>
          {/* Cheia e a modului deschis, nu a reliefului: alt relief cerut cu modul deschis pornește un mod nou, iar cel vechi pleacă
              cu coada lui (felia 22.A↑-3). */}
          {sculpturi.map((x) => (
            <ModSculptura key={x.id} cerere={x.cerere} relief={reliefuriSculptate.get(x.id) ?? null} vedere={vedere} zona={p.zona} marime={marime}
              pleaca={x.pleaca} inert={p.activ === false}
              // Ținta tușei e relieful modului, oricare ar fi selecția de acum (un mod care pleacă, după „Sculptează…” pe alt relief,
              // își pune tușele pe relieful lui, nu pe cel ales; felia 22.A↑-3).
              // Lacătul stratului de pe ecran (Clasicul) rămâne: o tușă pe un relief blocat sau ascuns între timp se refuză (felia 22.A↑-4).
              onAplica={(f) => {
                const b = blocareSculptura(straturiEcran.citeste(), x.cerere.instanta);
                return b ? { ok: false, motiv: b } : ruleaza('document.forma', { formaEditata: () => f, nodEditat: () => x.cerere.nod, instantaEditata: () => x.cerere.instanta, selectie: () => [x.cerere.instanta] });
              }}
              blocat={blocareSculptura(ecranStraturi, x.cerere.instanta)}
              onIesi={() => { setSculpturi((s) => s.filter((y) => y.id !== x.id)); }} onMesaj={spuneSculptura} />
          ))}
        </Suspense>
      )}
      {/* Piesele puse de mai multe ori (ADR 0210 §2), la mijlocul zonei libere a pânzei: banda violet (o schimbare a piesei
          alese se vede la toate) jos, unde nu stă nicio riglă (riglele urmează foaia); întrebarea grupării sus, sub bare, lângă
          butonul din care vine (deasupra benzii ar acoperi bara selecției). */}
      {/* Cu panoul textului deschis (înalt, jos), banda i-ar acoperi butoanele: atunci o spune panoul (ADR 0210 §4). */}
      {surori && unealta !== 'text' && !vedere3d ? (
        <div className="legate-jos" style={{ left: zona.x + zona.w / 2, top: zona.y + zona.h - 8 }}>
          <div className="banda-legata" role="status" data-testid="banda-legata">
            <span>{t('editare.legata', { n: surori.n, aici: String(surori.aici) })}</span>
            {selectie.length === 1 && !p.doarCitire ? (
              <button type="button" data-editare="desprinde" onClick={() => { const r = ruleaza('piesa.desprinde', {}); if (!r.ok) spuneRefuz(t(r.motiv)); }}>
                {t('editare.legata.desprinde')}
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
      {intrebareSurori ? (
        <div className="legate-sus" style={{ left: zona.x + zona.w / 2, top: zona.y + 8 }}>
          <Suspense fallback={null}><IntrebareSurori intrebare={intrebareSurori} /></Suspense>
        </div>
      ) : null}
      {surori && intrebareGrupare && selectie.length >= 2 ? (
        <div className="legate-sus" style={{ left: zona.x + zona.w / 2, top: zona.y + 8 }}>
          <div className="intrebare-grupare" role="group" aria-label={t('editare.grupare.intrebare', { n: surori.n })} data-testid="intrebare-grupare">
            <span>{t('editare.grupare.intrebare', { n: surori.n })}</span>
            <button type="button" data-grupare="doar" onClick={() => { alegeGruparea('doar'); }}>{t('editare.grupare.doar')}</button>
            <button type="button" data-grupare="toate" onClick={() => { alegeGruparea('toate'); }}>{t('editare.grupare.toate', { n: surori.n })}</button>
            <label>
              <input type="checkbox" data-grupare="tine" checked={tineGrupare} onChange={(e) => { setTineGrupare(e.target.checked); }} />
              {t('editare.grupare.tine')}
            </label>
            <button type="button" data-grupare="renunta" onClick={() => { setIntrebareGrupare(false); }}>{t('editare.grupare.renunta')}</button>
          </div>
        </div>
      ) : null}
      {manual ? (
        <Suspense fallback={null}>
          <Manual usa={manual.usa} onInchide={() => { setManual(null); }} />
        </Suspense>
      ) : null}
      {locMeniuri && p.meniuri ? (
        <Suspense fallback={null}>
          <BaraMeniuri tinta={locMeniuri} elemente={p.meniuri.elemente} executa={p.meniuri.executa}
            manual={() => { setMeniuCont(null); setManual({ usa: usaDeAcum(unealtaRef.current, vedere3dRef.current, activRef.current, acoperitaRef.current) }); }} />
        </Suspense>
      ) : null}
      {locFoi && p.meniuri?.foi && p.meniuri.activeazaFoaia ? (
        <Suspense fallback={null}>
          <FileFoi tinta={locFoi} foi={p.meniuri.foi} onActiveaza={p.meniuri.activeazaFoaia} actiuni={p.meniuri.actiuniFoi ?? null} />
        </Suspense>
      ) : null}
      {locFile ? (
        <Suspense fallback={null}>
          <FileStanga tinta={locFile} straturi={straturiFoaie.map((s) => ({ id: s.id, n: s.instante.length }))}
            ascunse={straturiAscunse} blocate={straturiBlocate}
            onAscunde={(id) => { comutaStrat(id, 'ascunse'); }} onBlocheaza={(id) => { comutaStrat(id, 'blocate'); }}
            doc={doc} indexFoaie={indexFoaie} traseu={stareFilaTrasee(p.meniuri?.traseu, p.meniuri?.timp, doc.rev)} onActiune={(id) => { p.meniuri?.executa(id); }}
            onAlege={(i) => { ruleaza('selectie.din-lista', { alese: () => [i] }); }} />
        </Suspense>
      ) : null}
      {clasicDreapta && locFileDreapta ? (
        <Suspense fallback={null}>
          <FileDreapta tinta={locFileDreapta} fila={filaDreapta} onFila={setFilaDreapta} unealta={filaUnealta}
            onEscape={panouInclinare ? () => { setPanou(null); } : undefined} />
        </Suspense>
      ) : null}
      {locStare && p.meniuri ? (
        <Suspense fallback={null}>
          <ZoomLista tinta={locStare} scara={p.meniuri.scara} zoomLa={p.meniuri.zoomLa} executa={p.meniuri.executa} />
        </Suspense>
      ) : null}
      {locContext && unealta === 'transformare' && cutie && selectie.length > 0 && activ && !vedere3d && !p.doarCitire ? (
        <Suspense fallback={null}>
          <BaraContext tinta={locContext} latime={valoareDerivata(cutie.maxX - cutie.minX)} inaltime={valoareDerivata(cutie.maxY - cutie.minY)}
            aplica={dinContext} refuza={spuneRefuz} />
        </Suspense>
      ) : null}
      {/* Bara traseului (ADR 0183 §1, felia 10.5↑b): sub bara selecției, cât traseul e arătat; comenzile de azi pe piesa aleasă. */}
      {locBaraTraseu && selectie.length > 0 && activ && !vedere3d ? createPortal(
        <div className="insula bara-traseu" role="toolbar" aria-label={t('editare.traseu.bara')} data-testid="bara-traseu">
          <span className="bara-traseu-titlu">{t('editare.traseu.titlu')}</span>
          <button type="button" data-traseu="muta" aria-pressed={unealta === 'transformare'} title={t('editare.traseu.muta.titlu')} disabled={p.doarCitire}
            onClick={() => { setUnealta('transformare'); }}>{t('editare.traseu.muta')}</button>
          <button type="button" data-traseu="roteste" title={t('editare.traseu.roteste.titlu')} disabled={p.doarCitire || !cutie}
            onClick={rotesteDinTraseu}>{t('editare.traseu.roteste')}</button>
          {(['orizontal', 'vertical'] as const).map((d) => (
            <button key={d} type="button" data-traseu={`oglindeste-${d}`} title={`${t(`editare.oglindeste.${d}`)}. ${t('editare.traseu.sens')}`}
              aria-label={t(`editare.oglindeste.${d}`)} disabled={p.doarCitire || !cutie} onClick={() => { din(`vectori.oglindeste-${d}`); }}>
              <IconaOglinda directie={d} />
            </button>
          ))}
          <button type="button" data-traseu="copiaza" aria-expanded={panou === 'retea'} title={t('editare.traseu.copiaza.titlu')} disabled={p.doarCitire}
            onClick={() => { setPanou('retea'); }}>{t('editare.traseu.copiaza')}</button>
          <button type="button" data-traseu="uneste" title={t('editare.traseu.uneste.titlu')} disabled={p.doarCitire}
            onClick={unesteDinTraseu}>{t('editare.traseu.uneste')}</button>
          <span className="bara-traseu-nota" data-testid="bara-traseu-sens">{t('editare.traseu.sens')}</span>
        </div>,
        locBaraTraseu,
      ) : null}
      {/* Fereastra contului stă pe `body`, peste panouri și peste bare, ca fereastra fonturilor; la fel meniul contului. */}
      {contDeschis ? createPortal(
        <Suspense fallback={null}>
          <PanouCont config={p.config ?? null} onInchide={() => { setContDeschis(false); }} />
        </Suspense>,
        document.body,
      ) : null}
      {raportare ? createPortal(
        <Suspense fallback={null}>
          <RaportareNoua config={p.config ?? null} intrari={() => p.jurnal?.citeste() ?? []} proiect={() => docRaportare.current}
            onInchide={() => { setRaportare(false); }} />
        </Suspense>,
        document.body,
      ) : null}
      {raportari ? createPortal(
        <Suspense fallback={null}>
          <RaportarileMele config={p.config ?? null} onInchide={() => { setRaportari(false); }} />
        </Suspense>,
        document.body,
      ) : null}
      {meniuCont !== null ? createPortal(
        <MeniuCont refMeniu={refMeniuCont} buton={refButonCont} focus={meniuCont} cont={contul} sugestie={p.sugestie === true}
          sugestieLucreaza={sugestie === 'lucreaza'} necitite={semn} onAlege={alegeDinMeniuCont} />,
        document.body,
      ) : null}
      {testDeschis && p.test ? (
        <Suspense fallback={null}>
          <TestPasCuPas versiune={p.test.versiune} instanta={p.test.instanta} onInchide={() => { setTestDeschis(false); }} />
        </Suspense>
      ) : null}
      {mesaj !== null && activ && !vedere3d ? (
        <div className="mesaj-unealta" role="status" data-testid="mesaj-unealta" data-fel={mesaj.fel} style={{ left: zona.x + zona.w / 2, top: zona.y + zona.h - 8 }}>
          <span data-testid="mesaj-text">{mesaj.text}</span>
          {mesaj.fel === 'refuz' ? null : <button type="button" data-testid="mesaj-anuleaza" aria-keyshortcuts="Control+Z" title={`${t('actiune.anuleaza')} (Ctrl+Z)`}
            onClick={() => { ruleaza('istoric.anuleaza', {}); }}>{t('actiune.anuleaza')}</button>}
        </div>
      ) : null}
      {sugestie !== null && sugestie !== 'lucreaza' ? (
        // Ca la test și la manual: un cip deasupra planșei, care se închide la clic; fila blocată are și legătura ei.
        <div className="cip cip-rosu" role="status" data-testid="sugestie-stare"
          style={{ position: 'fixed', left: '50%', top: 96, translate: '-50% 0', zIndex: 30, pointerEvents: 'auto' }}>
          {sugestie === 'blocata' ? (
            <>
              {t('editare.sugestie.blocata')}{' '}
              <a href={ADRESA_SUGESTII} target="_blank" rel="noopener" onClick={() => { setSugestie(null); }}>{t('editare.sugestie.deschide')}</a>
            </>
          ) : t('editare.sugestie.esec', { motiv: sugestie.motiv })}
          {' '}
          <button type="button" aria-label={t('editare.sugestie.inchide')} onClick={() => { setSugestie(null); }}>×</button>
        </div>
      ) : null}
      {vedere3d ? (
        <Suspense fallback={null}>
          <Vedere3D doc={docFoaie} marime={marime} zona={zona} {...(p.programOcolit ? { programOcolit: p.programOcolit } : {})}
            onInchide={() => { setVedere3d(false); }} />
        </Suspense>
      ) : null}
      {foaie && !vedere3d && vie ? (
        <Suspense fallback={null}>
          <DistanteVii doc={doc} indexFoaie={indexFoaie} selectie={vie.selectie} cutie={vie.cutie} vedere={vedere} marime={marime} virgula={virgula} />
        </Suspense>
      ) : null}
      {foaie && !vedere3d ? (
        <Rigle
          vedere={vedere} latime={marime.latime} inaltime={marime.inaltime} zona={zona} foaie={foaie.stoc} forme={cutieForme}
          ghidaje={ghidajeVazute} linii={liniiDesen.length > 0 || liniiManere.length > 0 ? [...p.linii, ...liniiDesen, ...liniiManere] : p.linii} grila={pasGrila} lipestePoz={lipestePoz} doarCitire={p.doarCitire}
          onNou={(axa, poz) => { arataGhidajele(true); scrieGhidaje([...ghidaje, { id: idGhidaj(ghidaje), axa, poz }]); }}
          onMuta={(id, poz) => { scrieGhidaje(ghidaje.map((g) => (g.id === id ? { ...g, poz } : g))); }}
          onSterge={(id) => { scrieGhidaje(ghidaje.filter((g) => g.id !== id)); }}
          eticheta={(cheie, poz) => (cheie === 'sus' ? t('editare.rigla-sus') : cheie === 'stanga' ? t('editare.rigla-stanga')
            : cheie === 'poz' ? t('editare.ghidaj', { poz: poz ?? '' }) : t(`editare.${cheie}`, { mm: poz ?? '' }))}
          textPoz={(poz) => textNumar(Math.round(poz * 1000) / 1000, true)}
          citestePoz={(s) => citesteNumar(s, true)}
        />
      ) : null}
      {(unealta === 'selectie' || unealta === 'transformare') && imaginiDesfacute.length > 0 && foaie && !p.doarCitire && !vedere3d && activ ? (
        <ManereImagine imagini={imaginiDesfacute} vedere={vedere}
          manerForma={(x, y) => unealta === 'transformare' && cutie !== null && selectie.length > 0
            && (manerLovit(cutie, vedere, x, y) !== null || ancoraLovita(ancoraArata, vedere, x, y))}
          formaLa={(x, y) => instantaLa(doc, (x - vedere.tx) / vedere.scara, (vedere.ty - y) / vedere.scara, TOLERANTA_CLIC_PX / vedere.scara, indexFoaie, true) !== null}
          onAplica={(id, a) => ruleaza('foaie.imagini', { imaginiNoi: () => (foaie.imagini ?? []).map((i) => (i.id === id ? { ...i, ...a } : i)) })} />
      ) : null}
      {cuManere ? (
        <Manere cutie={cutie} vedere={vedere} doc={doc} indexFoaie={indexFoaie} selectie={selectie}
          aplica={(tr) => ruleaza('document.transforma', { transformare: () => tr })}
          lipire={(alt) => (lipire !== alt
            ? (q) => lipeste(tinte, { minX: q.x, minY: q.y, maxX: q.x, maxY: q.y }, 0, 0, { toleranta: TOLERANTA_LIPIRE_PX / vedere.scara, grila: pasGrila })
            : null)}
          onLinii={setLiniiManere}
          ancora={ancora}
          onAncora={(q) => { setAncoraLibera(q ? fractiiDinPunct(cutie, q) : null); }}
          onTine={(q) => { ancoraDeTinut.current = q; }}
          colturi={colturi || undefined}
          altFix={altFix}
          onPrevizualizare={previzualizareVie ? setDocPreviz : null} spuneRefuz={spuneRefuz} />
      ) : null}
      {formePreviz.length > 0 ? (
        <svg className="rigle-desen" width={marime.latime} height={marime.inaltime} aria-hidden="true" data-testid="transformare-previzualizare">
          {formePreviz.map((k, i) => <path key={i} className="desen-previzualizare" d={drumSvg(k, vedere)} />)}
        </svg>
      ) : null}
      {panouChenar && stareChenar.fel === 'gata' && stareChenar.rez.ok && stareChenar.doc === doc && !vedere3d ? (
        // Previzualizarea chenarului (ADR 0187 §7): formele motivelor, punctate, cât panoul e deschis.
        <svg className="rigle-desen" width={marime.latime} height={marime.inaltime} aria-hidden="true" data-testid={eGuilloche ? 'guilloche-previzualizare' : 'chenar-previzualizare'}
          data-forme={stareChenar.rez.forme.length}>
          {stareChenar.rez.forme.map((f, i) => (f.tip === 'cale' ? <path key={i} className="offset-previzualizare" d={drumSvg(f, vedere)} /> : null))}
        </svg>
      ) : null}
      {panouRetea && !panouChenar && cutie && selectie.length > 0 && !vedere3d ? (() => {
        // Previzualizarea copiilor: cutia selecției mutată de fiecare copie, punctată (pe curbă: cutia formelor, fără curbă).
        const r = citesteRetea(formRetea, foaie?.stoc ?? { latime: 0, inaltime: 0 }, curbaAleasa);
        if (typeof r === 'string') return null;
        const pc = r.fel === 'curba' ? copiiPeCurba(doc, indexFoaie, selectie, r) : null;
        if (typeof pc === 'string') return null;
        const c = pc ? pc.cutie : cutie;
        const copii = pc ? pc.copii : copiiRetea(cutie, r);
        const colturi = [{ x: c.minX, y: c.minY }, { x: c.maxX, y: c.minY }, { x: c.maxX, y: c.maxY }, { x: c.minX, y: c.maxY }];
        const ecran = (q: { x: number; y: number }): string => `${vedere.tx + q.x * vedere.scara},${vedere.ty - q.y * vedere.scara}`;
        return (
          <svg className="rigle-desen" width={marime.latime} height={marime.inaltime} aria-hidden="true" data-testid="retea-previzualizare">
            {copii.map((k, i) => <polygon key={i} className="retea-copie" points={colturi.map((q) => ecran(punctulCopiei(q, k))).join(' ')} />)}
          </svg>
        );
      })() : null}
      {inclinare !== null && typeof inclinare !== 'string' && inclinare.fel === 'inclinare' && cutie && !vedere3d ? (() => {
        // Previzualizarea înclinării: cutia selecției, înclinată, punctată.
        const H = matriceInclinare(inclinare.unghiX, inclinare.unghiY, inclinare.centru);
        const colturi = [{ x: cutie.minX, y: cutie.minY }, { x: cutie.maxX, y: cutie.minY }, { x: cutie.maxX, y: cutie.maxY }, { x: cutie.minX, y: cutie.maxY }];
        const pe = (q: Punct): string => { const w = aplica(H, q); return `${vedere.tx + w.x * vedere.scara},${vedere.ty - w.y * vedere.scara}`; };
        return (
          <svg className="rigle-desen" width={marime.latime} height={marime.inaltime} aria-hidden="true" data-testid="inclinare-previzualizare">
            <polygon className="retea-copie" points={colturi.map(pe).join(' ')} />
          </svg>
        );
      })() : null}
      {rezOffset !== null && typeof rezOffset !== 'string' && !vedere3d ? (
        // Previzualizarea offsetului: contururile noi, punctate, cât panoul e deschis.
        <svg className="rigle-desen" width={marime.latime} height={marime.inaltime} aria-hidden="true" data-testid="offset-previzualizare"
          data-contururi={rezOffset.contururi.length}>
          {rezOffset.contururi.map((k, i) => <path key={i} className="offset-previzualizare" d={drumSvg(k, vedere)} />)}
        </svg>
      ) : null}
      {zonePlansa.length > 0 && !vedere3d ? (
        // Zonele finisării și degroșării pieselor alese (ADR 0350, felia 20.1↑f-5), punctate.
        <svg className="rigle-desen" width={marime.latime} height={marime.inaltime} aria-hidden="true" data-testid="zona-plansa" data-zone={zonePlansa.length}>
          {zonePlansa.map((k, i) => <path key={i} className="zona-plansa" d={drumSvg(k, vedere)} />)}
        </svg>
      ) : null}
      {panouVerificare && verificare && !vedere3d ? (
        <Suspense fallback={null}>
          <MarcajeVerificare stare={verificare} vedere={vedere} marime={marime} />
        </Suspense>
      ) : null}
      {panouTaiere && linieTaiere && !vedere3d ? (
        <Suspense fallback={null}>
          <LiniaTaierii linie={linieTaiere} vedere={vedere} marime={marime} />
        </Suspense>
      ) : null}
      {cadru ? (
        <svg className="rigle-desen" width={marime.latime} height={marime.inaltime} aria-hidden="true" data-testid="cadru-selectie" data-fel={felCadru(cadru.a.x, cadru.b.x)}>
          <rect className={`cadru-${felCadru(cadru.a.x, cadru.b.x)}`} x={Math.min(cadru.a.x, cadru.b.x) + 0.5} y={Math.min(cadru.a.y, cadru.b.y) + 0.5}
            width={Math.abs(cadru.b.x - cadru.a.x)} height={Math.abs(cadru.b.y - cadru.a.y)} />
        </svg>
      ) : null}
      {/* Nodurile își ascultă singure tastele (Delete, săgețile): sub fereastra Mașina nu stau montate (ADR 0132 §3). */}
      {unealta === 'noduri' && !vedere3d && activ ? (
        <Noduri doc={doc} indexFoaie={indexFoaie} selectie={selectie} vedere={vedere} marime={marime} zona={zona} doarCitire={p.doarCitire}
          lipire={(alt) => (lipire !== alt
            ? (q) => lipeste(tinte, { minX: q.x, minY: q.y, maxX: q.x, maxY: q.y }, 0, 0, { toleranta: TOLERANTA_LIPIRE_PX / vedere.scara, grila: pasGrila })
            : null)}
          onLinii={setLiniiManere} locBara={locNoduri}
          aplica={(f, nod) => ruleaza('document.forma', { formaEditata: () => f, nodEditat: () => nod })}
          desparte={desparteLaNod} leaga={leagaLaNod} spuneRefuz={spuneRefuz} />
      ) : null}
      {unealta === 'pen' && !vedere3d && !p.doarCitire ? (
        <Pen vedere={vedere} marime={marime} zona={zona} oprit={!activ}
          lipire={(alt) => (lipire !== alt
            ? (q) => lipeste(tinteToate, { minX: q.x, minY: q.y, maxX: q.x, maxY: q.y }, 0, 0, { toleranta: TOLERANTA_LIPIRE_PX / vedere.scara, grila: pasGrila })
            : null)}
          onLinii={setLiniiManere} key={penRedeschis.cheie} initial={penRedeschis.desen}
          termina={(f, desen) => {
            ultimulPen.current = { desen, inainte: doc, dupa: null };
            setPenRedeschis((x) => (x.desen ? { cheie: x.cheie, desen: null } : x));
            ruleaza('document.deseneaza', { formaNoua: () => f });
          }}
          redeschide={() => {
            // Doar imediat după desen: proiectul e cel lăsat de el și nu e nimic de refăcut (altfel Ctrl+Shift+Z reface).
            const u = ultimulPen.current;
            if (!u || u.dupa !== doc || p.reface === true) return false;
            ultimulPen.current = null;
            ruleaza('istoric.anuleaza', {});
            setPenRedeschis((x) => ({ cheie: x.cheie + 1, desen: u.desen }));
            return true;
          }} />
      ) : null}
      {unealta === 'arc' && !vedere3d && !p.doarCitire ? (
        <Arc vedere={vedere} marime={marime} zona={zona} oprit={!activ} fel={felArc}
          lipire={(alt) => (lipire !== alt
            ? (q) => lipeste(tinteToate, { minX: q.x, minY: q.y, maxX: q.x, maxY: q.y }, 0, 0, { toleranta: TOLERANTA_LIPIRE_PX / vedere.scara, grila: pasGrila })
            : null)}
          onLinii={setLiniiManere} termina={(f) => { ruleaza('document.deseneaza', { formaNoua: () => f }); }} />
      ) : null}
      {unealta === 'cutit' && !vedere3d && !p.doarCitire ? (
        <Suspense fallback={null}>
          <UnealtaCutit doc={doc} indexFoaie={indexFoaie} selectie={selectie} vedere={vedere} marime={marime} zona={zona} loc={locCutit} onGest={puneGestCutit}
            onTaie={(r) => ruleaza('document.taie', { taiere: () => r })} onLinii={setLiniiManere}
            lipire={(alt) => (lipire !== alt
              ? (q) => lipeste(tinteToate, { minX: q.x, minY: q.y, maxX: q.x, maxY: q.y }, 0, 0, { toleranta: TOLERANTA_LIPIRE_PX / vedere.scara, grila: pasGrila })
              : null)}
            pen={(o) => (
              <Pen vedere={vedere} marime={marime} zona={zona} cutit sfat={o.sfat} initial={null} redeschide={() => false} oprit={!activ}
                lipire={(alt) => (lipire !== alt
                  ? (q) => lipeste(tinteToate, { minX: q.x, minY: q.y, maxX: q.x, maxY: q.y }, 0, 0, { toleranta: TOLERANTA_LIPIRE_PX / vedere.scara, grila: pasGrila })
                  : null)}
                onLinii={setLiniiManere} termina={(f) => { o.termina(f); }} />
            )} />
        </Suspense>
      ) : null}
      {foaie && !vedere3d && (unealta === 'cote' || (foaie.cote?.length ?? 0) > 0 || (noteOperatii && foaie.instante.length > 0) || (p.toateFoile === true && doc.foi.some((f) => (f.cote?.length ?? 0) > 0))) ? (
        <Suspense fallback={null}>
          <StratCote doc={docPreviz ?? doc} indexFoaie={indexFoaie} selectie={selectie} vedere={vedere} marime={marime} zona={zona}
            unealta={unealta === 'cote' && activ && !p.doarCitire} activ={activ && !p.doarCitire} loc={locCote} locJos={locTaste} cerere={cerereCote}
            lipire={lipire} grila={pasGrila} virgula={virgula} toateFoile={p.toateFoile === true} config={p.config ?? null} spuneRefuz={spuneRefuz}
            onScrie={(c) => ruleaza('foaie.cote', { coteNoi: () => c })}
            onDesen={(forme, cote) => ruleaza('foaie.desen-din-cota', { desenCota: () => ({ forme, cote }) })}
            onConduce={(r) => (r.fel === 'muta'
              ? ruleaza('document.muta-instantele', { deplasari: () => [{ id: r.id, dx: r.dx, dy: r.dy }] })
              : ruleaza('document.transforma', { transformare: () => r.t, selectie: () => [r.id] }))}
            onUnealta={(u) => { if (u === 'cote') pornesteCote('d'); else setUnealta('selectie'); }}
            {...(p.onSetari ? { onSetari: p.onSetari } : {})}
            poateDublu={() => unealtaRef.current !== 'pen' && unealtaRef.current !== 'cutit'} />
        </Suspense>
      ) : null}
      {traseu && deseneaza(unealta) && !vedere3d ? (
        <>
          <svg className="rigle-desen" width={marime.latime} height={marime.inaltime} aria-hidden="true" data-testid="desen-previzualizare">
            <Previzualizare unealta={unealta} a={traseu.a} b={traseu.b} laturi={laturi} taste={traseu.taste} cerc={modCerc} vedere={vedere} />
          </svg>
          {traseu.a.x !== traseu.b.x || traseu.a.y !== traseu.b.y ? (
            <div className="manere">
              <EtichetaDesen unealta={unealta} a={traseu.a} b={traseu.b} laturi={laturi} taste={traseu.taste} cerc={modCerc} vedere={vedere} />
            </div>
          ) : null}
        </>
      ) : null}
      {unealta === 'text' && !vedere3d ? (
        <>
          {ancoraText ? (
            <svg className="rigle-desen" width={marime.latime} height={marime.inaltime} aria-hidden="true" data-testid="ancora-text">
              <path className="ancora-text" d={`M${vedere.tx + ancoraText.x * vedere.scara - 8} ${vedere.ty - ancoraText.y * vedere.scara} h16 `
                + `M${vedere.tx + ancoraText.x * vedere.scara} ${vedere.ty - ancoraText.y * vedere.scara - 8} v16`} />
            </svg>
          ) : null}
          <PanouText ancora={ancoraText} curba={curbaText} editat={textAles} doarCitire={p.doarCitire} ruleaza={(c) => ruleaza('document.text', { textNou: () => c })}
            onInchide={() => { setUnealta('selectie'); }} stil={{ left: zona.x + GROSIME_RIGLA + 12, top: zona.y + GROSIME_RIGLA + 12, maxHeight: Math.max(160, zona.h - GROSIME_RIGLA - 24) }}
            relief={textAles ? reliefPentruText(doc, doc.foi[indexFoaie], textAles.instanta) : null}
            onRelief={(rel) => {
              // Relieful din text (ADR 0325 §3): textul și relieful aleși, apoi selecția, cu „Relief din text” în Proprietăți.
              if (!textAles) return;
              const r = ruleaza('selectie.din-lista', { alese: () => [textAles.instanta, rel] });
              if (r.ok) setUnealta('selectie');
            }} />
        </>
      ) : null}
      {(() => {
        const aliniereSectiune = (
          <span className="sectiune-extensie" role="toolbar" aria-label={t('editare.aliniere')} data-testid="extensie-aliniere" data-stransa={stransa}>
            <button type="button" className="aliniaza strange" aria-expanded={!stransa}
              title={stransa ? t('editare.aliniere.arata') : t('editare.aliniere.strange')}
              aria-label={stransa ? t('editare.aliniere.arata') : t('editare.aliniere.strange')} data-editare="aliniere"
              onClick={() => { setStransa(!stransa); scrieLocal(CHEIE_ALINIERE, stransa ? '0' : '1'); }}>
              <Icona fel="stanga" /><span aria-hidden="true">{stransa ? '▸' : '◂'}</span>
            </button>
            {stransa ? null : (
              <button type="button" className="aliniaza" aria-pressed={bloc} title={t('editare.aliniere-bloc')} aria-label={t('editare.aliniere-bloc')}
                data-editare="aliniere-bloc" onClick={() => { setBloc(!bloc); scrieLocal(CHEIE_ALINIERE_BLOC, bloc ? '0' : '1'); }}>
                <IconaBloc />
              </button>
            )}
            {stransa ? null : FELURI_ALINIERE.map((fel) => {
              const destule = selectie.length >= minimAliniere(fel) && !p.doarCitire;
              const fataDeFoaie = !fel.startsWith('distribuie') && fel !== 'centru-foaie';
              const sufix = !fataDeFoaie ? '' : bloc && selectie.length > 1 ? ` ${t('editare.aliniaza.ca-bloc')}` : selectie.length === 1 ? ` ${t('editare.aliniaza.fata-de-foaie')}` : '';
              const titlu = `${t(`editare.aliniaza.${fel}`)}${sufix}`;
              return (
                <button key={fel} type="button" className="aliniaza" disabled={!destule} title={titlu} aria-label={titlu} data-aliniaza={fel}
                  onClick={() => { din(idAliniere(fel)); }}>
                  <Icona fel={fel} />
                </button>
              );
            })}
          </span>
        );
        const poateOglindi = selectie.length > 0 && cutie !== null && !p.doarCitire;
        const oglindireSectiune = (
          <span className="sectiune-extensie sectiune-retea" role="toolbar" aria-label={t('editare.oglindire')} data-testid="extensie-oglindire">
            {(['orizontal', 'vertical'] as const).map((d) => (
              <button key={d} type="button" className="aliniaza" disabled={!poateOglindi} title={t(`editare.oglindeste.${d}`)}
                aria-label={t(`editare.oglindeste.${d}`)} data-oglindeste={d} onClick={() => { din(`vectori.oglindeste-${d}`); }}>
                <IconaOglinda directie={d} />
              </button>
            ))}
            {clasicDreapta ? null : (
              <button type="button" className="aliniaza" aria-expanded={panouInclinare} aria-controls="panou-inclinare" title={t('editare.inclinare')}
                aria-label={t('editare.inclinare')} data-editare="inclinare" onClick={() => { din('vectori.inclinare'); }}>
                <IconaInclinare />
              </button>
            )}
            {clasicDreapta ? null : panouInclinareEl}
          </span>
        );
        const copiereSectiune = (
          <span className="sectiune-extensie sectiune-retea" role="toolbar" aria-label={t('editare.copiere')} data-testid="extensie-copiere">
            <button type="button" className="aliniaza" aria-expanded={panouRetea} aria-controls="panou-retea" title={t('editare.retea')} aria-label={t('editare.retea')}
              data-editare="retea" onClick={() => { setPanou(panouRetea ? null : 'retea'); }}>
              <IconaRetea />
            </button>
            {panouRetea ? (
              <PanouRetea form={formRetea} onForm={scrieFormular} foaie={foaie?.stoc ?? { latime: 0, inaltime: 0 }} curba={curbaAleasa}
                chenar={{
                  optiuni: optiuniChenar, alese: numeChenar, stare: stareChenar.fel === 'gata' && stareChenar.doc !== doc ? inCalcul : stareChenar,
                  verdict: verdictChenar, optiuniGuilloche,
                  onFa: (forme) => { ruleaza(eGuilloche ? 'foaie.guilloche' : 'foaie.chenar', { formeNoi: () => forme }); setPanou(null); },
                }}
                motivActiune={(r) => {
                  // Pe curbă, întâi motivul curbei (lipsă, compusă, fără lungime, nimic de copiat), apoi verdictul acțiunii.
                  const c = r.fel === 'curba' && selectie.length > 0 ? copiiPeCurba(doc, indexFoaie, selectie, r) : null;
                  return typeof c === 'string' ? (`editare.retea.motiv.${c}` as const) : motivCopiereRetea(doc, selectie, r, p.doarCitire, idFoaie);
                }}
                onCopiaza={(r) => { ruleaza('document.copiaza-in-retea', { retea: () => r }); setPanou(null); }}
                onInchide={() => { setPanou(null); }} />
            ) : null}
          </span>
        );
        const offsetSectiune = (
          <span className="sectiune-extensie sectiune-retea" role="toolbar" aria-label={t('editare.offset.sectiune')} data-testid="extensie-offset">
            <button type="button" className="aliniaza" aria-expanded={panouOffset} aria-controls="panou-offset" title={t('editare.offset')} aria-label={t('editare.offset')}
              data-editare="offset" onClick={() => { din('vectori.offset'); }}>
              <IconaOffset />
            </button>
            {panouOffset ? (
              <PanouOffset form={formOffset} onForm={scrieOffset} rez={modOffset === 'eroare' ? 'eroare' : rezOffset}
                motivActiune={(f) => motivDesen(doc, f, p.doarCitire, undefined, idFoaie)}
                onAplica={(f) => { ruleaza('document.deseneaza', { formaNoua: () => f }); setPanou(null); }}
                onInchide={() => { setPanou(null); }} />
            ) : null}
          </span>
        );
        const douaAlese = selectie.length >= 2 && !p.doarCitire;
        const booleanSectiune = (
          <span className="sectiune-extensie sectiune-retea" role="toolbar" aria-label={t('editare.boolean')} data-testid="extensie-boolean">
            <button type="button" className="aliniaza" disabled={!douaAlese} title={t('editare.boolean.uneste')} aria-label={t('editare.boolean.uneste')}
              data-editare="boolean-uneste" onClick={() => { din('vectori.boolean-uneste'); }}>
              <IconaBoolean fel="uneste" />
            </button>
            <button type="button" className="aliniaza" disabled={!douaAlese} title={t('editare.boolean.scade')} aria-label={t('editare.boolean.scade')}
              data-editare="boolean-scade" onClick={() => { din('vectori.boolean-scade'); }}>
              <IconaBoolean fel="scade" />
            </button>
            <button type="button" className="aliniaza" disabled={!douaAlese} title={t('editare.boolean.intersecteaza')} aria-label={t('editare.boolean.intersecteaza')}
              data-editare="boolean-intersecteaza" onClick={() => { din('vectori.boolean-intersecteaza'); }}>
              <IconaBoolean fel="intersecteaza" />
            </button>
            <button type="button" className="aliniaza" disabled={!caleDeschisa || p.doarCitire} title={t('editare.legare')} aria-label={t('actiune.leaga-caile')}
              data-editare="leaga-caile" onClick={() => { void leagaCaile(); }}>
              <IconaLegare />
            </button>
            <button type="button" className="aliniaza sageata-optiuni" aria-expanded={panouLegare} aria-controls="panou-legare" title={t('editare.legare.optiuni')}
              aria-label={t('editare.legare.optiuni')} data-editare="optiuni-legare" onClick={() => { setPanou(panouLegare ? null : 'legare'); }}>
              <IconaSageata />
            </button>
            {panouLegare ? (
              <PanouLegare poate={caleDeschisa && !p.doarCitire} onLeaga={() => { void leagaCaile(); }} onInchide={() => { setPanou(null); }} />
            ) : null}
            <button type="button" className="aliniaza" disabled={selectie.length < 2 || p.doarCitire} title={t('editare.grupeaza')} aria-label={t('editare.grupeaza')}
              data-editare="grupeaza" onClick={() => { grupeaza(); }}>
              <IconaGrupare />
            </button>
            <button type="button" className="aliniaza" disabled={!grupAles || p.doarCitire} title={t('editare.degrupeaza')} aria-label={t('editare.degrupeaza')}
              data-editare="degrupeaza" onClick={() => { degrupeaza(); }}>
              <IconaDegrupare />
            </button>
          </span>
        );
        // Tăierea vectorilor (ADR 0180): formele alese, cu o linie dreaptă; panoul și calculul vin la cerere.
        const taiereSectiune = (
          <span className="sectiune-extensie sectiune-retea" role="toolbar" aria-label={t('editare.taiere.sectiune')} data-testid="extensie-taiere">
            <button type="button" className="aliniaza" aria-expanded={panouTaiere} aria-controls="panou-taiere" title={t('editare.taiere')}
              aria-label={t('editare.taiere')} data-editare="taiere" disabled={p.doarCitire} onClick={() => { setPanou(panouTaiere ? null : 'taiere'); }}>
              <IconaTaiere />
            </button>
            {panouTaiere ? (
              <CadruTaiere onInchide={() => { setPanou(null); }}>
                <Suspense fallback={<p className="motiv-retea" role="status">{t('editare.taiere.incarca')}</p>}>
                  <PanouTaiere doc={doc} indexFoaie={indexFoaie} selectie={selectie} ghidaje={ghidaje}
                    centru={p.cutie ? { x: (p.cutie.minX + p.cutie.maxX) / 2, y: (p.cutie.minY + p.cutie.maxY) / 2 } : null}
                    onLinie={setLinieTaiere} onTaie={(r, text) => {
                      textActiune.current = text;
                      const v = ruleaza('document.taie', { taiere: () => r });
                      if (!v.ok) textActiune.current = null;
                      return v;
                    }} spuneRefuz={spuneRefuz}
                    {...(p.onAseaza ? { onAseaza: p.onAseaza } : {})} onInchide={() => { setPanou(null); }} />
                </Suspense>
              </CadruTaiere>
            ) : null}
          </span>
        );
        // Unealta Cote (ADR 0330 §5): în extensie, după Taie și Convertește (bara de sus n-avea loc), cu tasta ei în colț.
        const titluCote = t('editare.unealta.cote');
        const coteSectiune = (
          <span className="sectiune-extensie sectiune-retea" role="toolbar" aria-label={numeScurt(titluCote)} data-testid="extensie-cote">
            <button type="button" className="aliniaza unealta" aria-pressed={unealta === 'cote'} title={titluCote} aria-label={titluCote} data-unealta="cote"
              disabled={p.doarCitire} onClick={() => { din('unealta.cote'); }}>
              <IconaUnealta u="cote" />
              <span className="tasta-unealta" aria-hidden="true">{TASTA_UNELTEI.cote}</span>
            </button>
            {/* Felurile cotelor stau chiar lângă buton, în aceeași secțiune (cererea owner-ului din 09.12.2026, felia 10.4↑q):
                pe rândul de sus, după uneltele de desen, erau departe de el. */}
            {unealta === 'cote' ? <span className="loc-cote" ref={setLocCote} /> : null}
          </span>
        );
        // Conversia vectorilor (ADR 0180 §8, §10): arce în locul curbelor, în cerc, în dreptunghi; panoul și calculul vin la cerere.
        const conversieSectiune = (
          <span className="sectiune-extensie sectiune-retea" role="toolbar" aria-label={t('editare.conversie.sectiune')} data-testid="extensie-conversie">
            <button type="button" className="aliniaza" aria-expanded={panouConversie} aria-controls="panou-conversie" title={t('editare.conversie')}
              aria-label={t('editare.conversie')} data-editare="conversie" disabled={p.doarCitire} onClick={() => { setPanou(panouConversie ? null : 'conversie'); }}>
              <IconaConversie />
            </button>
            {panouConversie ? (
              <CadruConversie onInchide={() => { setPanou(null); }}>
                <Suspense fallback={<p className="motiv-retea" role="status">{t('editare.conversie.incarca')}</p>}>
                  <PanouConversie doc={doc} indexFoaie={indexFoaie} selectie={selectie}
                    onConverteste={(r, text) => {
              textActiune.current = text;
              const v = ruleaza('document.converteste', { conversie: () => r });
              if (!v.ok) textActiune.current = null;
              return v;
            }} spuneRefuz={spuneRefuz} onInchide={() => { setPanou(null); }} />
                </Suspense>
              </CadruConversie>
            ) : null}
          </span>
        );
        // Verificarea vectorilor (ADR 0124): pe formele alese (la bifă) sau pe toată foaia; panoul și calculul vin la cerere.
        const verificareSectiune = (
          <span className="sectiune-extensie sectiune-retea" role="toolbar" aria-label={t('editare.verificare.sectiune')} data-testid="extensie-verificare">
            <button type="button" className="aliniaza" aria-expanded={panouVerificare} aria-controls="panou-verificare" title={t('editare.verificare')}
              aria-label={t('editare.verificare')} data-editare="verificare" onClick={() => { din('vectori.verifica'); }}>
              <IconaVerificare />
            </button>
            {panouVerificare ? (
              <CadruVerificare onInchide={() => { setPanou(null); }}>
                <Suspense fallback={<p className="motiv-retea" role="status">{t('editare.verificare.incarca')}</p>}>
                  <PanouVerificare doc={doc} indexFoaie={indexFoaie} selectie={selectie} stare={verificare} onStare={setVerificare}
                    onAlege={(alese) => { ruleaza('selectie.din-lista', { alese: () => alese }); }}
                    onRepara={(r, text) => {
                      textActiune.current = text;
                      const v = ruleaza('document.repara', { reparatie: () => r });
                      if (!v.ok) textActiune.current = null;
                      return v;
                    }} spuneRefuz={spuneRefuz} onInchide={() => { setPanou(null); }} />
                </Suspense>
              </CadruVerificare>
            ) : null}
          </span>
        );
        const vedereSectiune = (
          <span className="sectiune-extensie" role="toolbar" aria-label={t('editare.3d')} data-testid="extensie-vedere">
            {p.extensieCarcasa}
            <button type="button" className="aliniaza vedere-3d-buton" aria-pressed={vedere3d} aria-disabled={!vedere3d && inModPanza}
              title={vedere3d ? t('editare.3d.ascunde') : inModPanza ? t('motiv.vedere-3d-mod') : t('editare.3d.arata')}
              aria-label={vedere3d ? t('editare.3d.ascunde') : inModPanza ? t('motiv.vedere-3d-mod') : t('editare.3d.arata')} data-editare="vedere-3d" onClick={() => { din('trasee.vedere-3d'); }}>
              3D
            </button>
          </span>
        );
        // Butonul Cont (ADR 0120) deschide meniul contului: logat, cu inițialele și numele; altfel „Cont”. Săgețile îl
        // deschid cu focusul pe primul rând (jos) sau pe ultimul (sus), ca la un meniu obișnuit. Un răspuns nou la o
        // raportare (ADR 0116 §14) pune un semn pe cercul inițialelor și îl spune în titlu.
        const titluCont = semn > 0 ? `${t('editare.cont')}. ${t('editare.cont.raspunsuri-noi', { n: semn })}` : t('editare.cont');
        const butonCont = (
          <button type="button" ref={refButonCont} className={locCont ? 'cont-buton' : 'aliniaza cont-buton'} title={titluCont}
            aria-label={titluCont} data-editare="cont" aria-haspopup="menu" aria-expanded={meniuContDeschis}
            aria-controls={meniuContDeschis ? 'meniu-cont' : undefined}
            onClick={() => { setMeniuCont(meniuContDeschis ? null : 'primul'); }}
            onKeyDown={(e) => {
              if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
              e.preventDefault();
              setMeniuCont(e.key === 'ArrowDown' ? 'primul' : 'ultimul');
            }}>
            {contul ? <span className="cont-initiale" aria-hidden="true">{initiale(contul.nume)}</span> : null}
            {semn > 0 ? <span className="cont-semn" data-testid="cont-semn" aria-hidden="true" /> : null}
            <span className="cont-nume">{contul ? numeButon(contul.nume) : t('editare.cont.buton')}</span>
            <svg className="cont-sageata" width="10" height="10" viewBox="0 0 10 10" aria-hidden="true"><path d="M2 3.5 L5 6.5 L8 3.5" /></svg>
          </button>
        );
        // Butonul Admin (cererea owner-ului din 24.11): doar cu un cont al personalului, cum îl spune serverul în dreptul
        // ținut (planul `personal`); deschide pagina de administrare în altă filă, ca proiectul să rămână deschis aici.
        const butonAdmin = contul?.drept?.plan === 'personal' ? (
          <a className="buton cu-eticheta admin-buton" href="/admin" target="_blank" rel="noopener" data-editare="admin" data-icona="vedere.admin"
            title={t('editare.admin.titlu')}>
            <span className="eticheta">{t('editare.admin')}</span>
          </a>
        ) : null;
        // Fără locul lui lângă temă (un aranjament fără controlul `cont`), butonul stă la capătul extensiei barei. Manualul și
        // sugestia stau în meniul lui (ADR 0120), nu în bară; F1 deschide manualul de oriunde.
        const contSectiune = locCont ? null : (
          <span className="sectiune-extensie" role="toolbar" aria-label={t('editare.cont.buton')} data-testid="extensie-cont">
            {butonCont}
          </span>
        );
        // Un grup al extensiei (felia 3.Be): secțiunile dintre două linii despărțitoare, cu fundalul categoriei lor.
        const grup = (c: CategorieBara, copii: ReactNode): ReactNode => (
          <span className="grup-extensie" data-categorie={c} data-culoare={culoareCategorie(setariBarei, c) ?? undefined} data-tarie={setariBarei.tarie}>{copii}</span>
        );
        const sectiuni = (
          <>
            {grup('aliniere', aliniereSectiune)}
            <span className="separator" aria-hidden="true" />
            {grup('oglindire', oglindireSectiune)}
            <span className="separator" aria-hidden="true" />
            {grup('copiere', <>{copiereSectiune}{offsetSectiune}</>)}
            <span className="separator" aria-hidden="true" />
            {grup('forme', booleanSectiune)}
            <span className="separator" aria-hidden="true" />
            {grup('taiere', <>{taiereSectiune}{conversieSectiune}{coteSectiune}</>)}
            <span className="separator" aria-hidden="true" />
            {/* Verifică, Arată traseul și 3D stau împreună (cererea owner-ului din 22.12): grupurile lor, lipite, fără separator. */}
            <span className="grupuri-lipite">
              {grup('verificare', verificareSectiune)}
              {grup('vedere', vedereSectiune)}
            </span>
            {contSectiune ? (
              <>
                <span className="separator" aria-hidden="true" />
                {contSectiune}
              </>
            ) : null}
          </>
        );
        // Lipire și Grilă (ADR 0050, 0052), cu pasul grilei: lângă uneltele de desen, doar iconițele; cu locul lor pe planșă
        // (controlul `ajutoare`, felia 28.1↑e), acolo, cu numele la vedere.
        const ajutoare = (
          <>
            <button type="button" className="aliniaza" aria-pressed={lipire} title={t('editare.lipire-sfat')} aria-label={t('editare.lipire')} data-editare="lipire"
              onClick={() => { din('vedere.lipire'); }}>
              <IconaUnealta u="lipire" />
              {locAjutoare ? <span className="nume-ajutor" aria-hidden="true">{t('editare.lipire')}</span> : null}
            </button>
            <button type="button" className="aliniaza" aria-pressed={grila.pornita} title={t('editare.grila')} aria-label={t('editare.grila')} data-editare="grila"
              onClick={() => { din('vedere.grila'); }}>
              <IconaUnealta u="grila" />
              {locAjutoare ? <span className="nume-ajutor" aria-hidden="true">{t('editare.grila')}</span> : null}
            </button>
            {/* Ghidaje (felia 28.1↑t): doar cât foaia are ghidaje (altfel n-ar avea ce ascunde); cu grila și Transformarea,
                bara n-ar mai încăpea pe un rând la 1280 px cu fontul lat. */}
            {ghidaje.length > 0 ? (
              <button type="button" className="aliniaza" aria-pressed={!ghidajeAscunsePe} title={t('editare.ghidaje-sfat')} aria-label={t('editare.ghidaje')} data-editare="ghidaje"
                onClick={() => { arataGhidajele(ghidajeAscunsePe); }}>
                <IconaUnealta u="ghidaje" />
                {locAjutoare ? <span className="nume-ajutor" aria-hidden="true">{t('editare.ghidaje')}</span> : null}
              </button>
            ) : null}
            {grila.pornita ? (
              <input className="pas-grila" value={textPas} inputMode="decimal" aria-label={t('editare.grila-pas')} data-editare="pas-grila"
                onChange={(e) => {
                  setTextPas(e.target.value);
                  const n = citesteNumar(e.target.value);
                  if (n !== null && n >= 0.1 && n <= 1000) schimbaGrila({ pornita: true, pas: n });
                }} />
            ) : null}
          </>
        );
        const bara = (
          <div className={loc ? 'bara-editare bara-sus' : 'bara-editare'} role="toolbar" aria-label={t('editare.bara')} data-testid="bara-editare"
            style={loc ? undefined : { left: zona.x + GROSIME_RIGLA + 8, top: zona.y + zona.h - 52 }}>
            {UNELTE_BARA.map((u) => {
              const titlu = t(`editare.unealta.${u}`);
              return (
                <button key={u} type="button" className="unealta aliniaza" aria-pressed={unealta === u} title={titlu} aria-label={titlu} data-unealta={u}
                  disabled={p.doarCitire && u !== 'selectie'} onClick={() => { din(idUnealta(u)); }}>
                  <IconaUnealta u={u} />
                  <span className="nume-unealta" aria-hidden="true">{numeScurt(titlu)}</span>
                  <span className="tasta-unealta" aria-hidden="true">{TASTA_UNELTEI[u]}</span>
                </button>
              );
            })}
            {unealta === 'noduri' ? <span className="loc-noduri" ref={setLocNoduri} /> : null}
            {unealta === 'cutit' ? <span className="loc-noduri" ref={setLocCutit} /> : null}
            {unealta === 'poligon' ? (
              <input className="laturi" value={laturi} inputMode="numeric" aria-label={t('editare.laturi')} title={t('editare.laturi')} data-editare="laturi"
                onChange={(e) => {
                  const n = Number(e.target.value);
                  if (Number.isInteger(n) && n >= LATURI_MIN && n <= LATURI_MAX) {
                    setLaturi(n);
                    scrieLocal(CHEIE_LATURI, String(n));
                  }
                }} />
            ) : null}
            {unealta === 'cerc' ? (
              <>
                <input className="laturi raza" value={textRaza} inputMode="decimal" aria-label={t('editare.raza')} title={t('editare.raza')} data-editare="raza"
                  onChange={(e) => {
                    setTextRaza(e.target.value);
                    const n = citesteNumar(e.target.value);
                    if (n !== null && n > 0 && n <= 5000) {
                      setRaza(n);
                      scrieLocal(CHEIE_RAZA, String(n));
                    }
                  }} />
                {/* De unde pornește cercul (ADR 0240 §C.19): din centru sau din colț, ținut în browser. */}
                <select className="laturi felul-colturi" value={modCerc} aria-label={t('editare.cerc-mod')} title={t('editare.cerc-mod.titlu')} data-editare="cerc-mod"
                  onChange={(e) => {
                    const k: ModCerc = e.target.value === 'colt' ? 'colt' : 'centru';
                    setModCerc(k);
                    scrieLocal(CHEIE_CERC, k);
                  }}>
                  <option value="centru">{t('editare.cerc-mod.centru')}</option>
                  <option value="colt">{t('editare.cerc-mod.colt')}</option>
                </select>
              </>
            ) : null}
            {unealta === 'arc' ? (
              // Felul arcului (felia 6.X↑): prin trei puncte sau din centru, ținut în browser.
              <select className="laturi felul-colturi" value={felArc} aria-label={t('editare.arc-fel')} title={t('editare.arc-fel.titlu')} data-editare="arc-fel"
                onChange={(e) => {
                  const k: FelArc = e.target.value === 'centru' ? 'centru' : 'trei';
                  setFelArc(k);
                  scrieLocal(CHEIE_ARC, k);
                }}>
                {FELURI_ARC.map((k) => <option key={k} value={k}>{t(k === 'trei' ? 'editare.arc-fel.trei' : 'editare.arc-fel.centru')}</option>)}
              </select>
            ) : null}
            {unealta === 'transformare' && !clasicDreapta ? optiuniTransformare : null}
            {locAjutoare ? null : <span className="separator" aria-hidden="true" />}
            {locAjutoare ? null : ajutoare}
            {locExtensie ? null : sectiuni}
          </div>
        );
        // În bara de sus (locul `unelte` al aranjamentului, ADR 0052); fără el, plutitoare în colțul zonei libere. Alinierea,
        // în extensia barei (ADR 0053), dacă aranjamentul o are; altfel, în bara uneltelor.
        return (
          <>
            {loc ? createPortal(bara, loc) : bara}
            {locAjutoare ? createPortal(<div className="ajutoare-panza">{ajutoare}</div>, locAjutoare) : null}
            {locExtensie ? createPortal(sectiuni, locExtensie) : null}
            {locCont ? createPortal(butonCont, locCont) : null}
            {locAdmin && butonAdmin ? createPortal(butonAdmin, locAdmin) : null}
          </>
        );
      })()}
      {/* Rândul tastelor, în bara de jos (ADR 0240 §E.25): ce fac Shift, Ctrl și Alt cu unealta aleasă; cele ținute, pline. */}
      {(() => {
        const randul = tasteUneltei(unealta, { altFix, cerc: modCerc, arc: felArc });
        return locTaste && activ && !vedere3d && randul.length > 0 ? createPortal(
          <span className="cip taste-unealta" role="note" aria-label={t('editare.taste')} data-testid="taste-unealta">
            {randul.map((k) => (
              <span key={k.tasta} className={tinute[k.tasta] ? 'tinuta' : undefined} data-tasta={k.tasta}>
                <kbd>{NUME_TASTA[k.tasta]}</kbd> {t(k.cheie)}
              </span>
            ))}
          </span>,
          locTaste,
        ) : null;
      })()}
      {meniu ? createPortal(<MeniuContext refMeniu={refMeniu} la={{ x: meniu.ex, y: meniu.ey }} articole={articoleMeniu()} />, document.body) : null}
    </div>
  );
}

/** Un rând al meniului de clic dreapta (ADR 0103), sau o linie între grupuri. */
type ArticolMeniu = {
  readonly id: string; readonly eticheta: string; readonly tasta?: string | undefined; readonly activ: boolean; readonly ruleaza: () => void;
} | 'separator';

/** Tastele cu care se lucrează în meniu; orice altă tastă îl închide și își face treaba ei. */
const TASTE_MENIU: ReadonlySet<string> = new Set(['ArrowUp', 'ArrowDown', 'Home', 'End', 'Enter', ' ', 'Tab', 'Shift', 'Control', 'Alt', 'Meta']);

/**
 * Tastele dintr-un meniu (clic dreapta, ADR 0103; contul, ADR 0120): săgețile, Home și End trec în cerc între rândurile
 * active, iar Enter și spațiul rămân ale rândului (nu ajung la tastele editării).
 */
function tastaInMeniu(e: TastaReact<HTMLElement>): void {
  if (e.key === 'Enter' || e.key === ' ') {
    e.stopPropagation();
    return;
  }
  if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp' && e.key !== 'Home' && e.key !== 'End') return;
  e.preventDefault();
  e.stopPropagation();
  const randuri = [...e.currentTarget.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')];
  const k = randuri.findIndex((b) => b === document.activeElement);
  const n = randuri.length;
  const urm = e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : e.key === 'ArrowDown' ? (k + 1) % n : (k - 1 + n) % n;
  randuri[urm]?.focus();
}

/**
 * Meniul de clic dreapta (ADR 0103), la punctul clicului, mutat cât să încapă în zona liberă a pânzei (pânza trece și pe sub
 * panouri, la verificarea pe instanța de test meniul intra sub panoul din dreapta). Nu e mai înalt decât zona: cu mai multe
 * rânduri decât încap (o fereastră scundă, multe foi), derulează în el (la 1280 × 720, cu „Taie cu ghilotina”, ieșea sub
 * marginea zonei, felia 17.B↑b-2; `max-height` e al conținutului, deci fără padding și margine). Primul rând activ primește
 * focusul; săgețile, Home și End trec între rânduri, Enter rulează; un rând refuzat închide meniul, iar motivul stă în zona „mesaj” (felia 28.1↑l).
 */
/**
 * Meniul de clic dreapta (ADR 0103). Din felia 28.1↑f stă pe `body`, ca meniul contului, și plutește peste bare și panouri:
 * închis în zona liberă (stratul pânzei e sub panouri), la 1280 × 720 în Atelier avea 345 px pentru 515 px de rânduri și
 * cerea derulare. `la` e clicul, în pixelii ferestrei; meniul se deschide acolo și se mută cât să încapă în fereastră, iar
 * peste înălțimea ei derulează.
 */
function MeniuContext({ refMeniu, la, articole }: {
  readonly refMeniu: RefObject<HTMLDivElement | null>; readonly la: Punct; readonly articole: readonly ArticolMeniu[];
}): ReactElement {
  const [loc, setLoc] = useState(la);
  useLayoutEffect(() => {
    const el = refMeniu.current;
    if (!el) return;
    setLoc({
      x: Math.max(4, Math.min(la.x, window.innerWidth - el.offsetWidth - 4)),
      y: Math.max(4, Math.min(la.y, window.innerHeight - el.offsetHeight - 4)),
    });
    el.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus();
  }, [la, refMeniu]);
  return (
    <div ref={refMeniu} className="meniu-context" role="menu" aria-label={t('editare.meniu')} data-testid="meniu-context"
      style={{ left: loc.x, top: loc.y }}
      onKeyDown={tastaInMeniu} onContextMenu={(e) => { e.preventDefault(); }}>
      {articole.map((a, k) => (a === 'separator' ? <div key={`s${k}`} className="meniu-separator" role="separator" /> : (
        <button key={a.id} type="button" role="menuitem" disabled={!a.activ} data-meniu={a.id} onClick={a.ruleaza}>
          <span>{a.eticheta}</span>
          {a.tasta ? <kbd>{a.tasta}</kbd> : null}
        </button>
      )))}
    </div>
  );
}

/**
 * Meniul contului (ADR 0120), sub butonul Cont, aliniat la dreapta lui: capul (cine e logat și planul de azi, din contul
 * ținut, fără server; sau nimeni), apoi panoul contului ori logarea, manualul, sugestia și ieșirea. Se poartă ca meniul de
 * clic dreapta (`tastaInMeniu`); la deschidere, focusul stă pe primul rând sau, cu săgeata în sus pe buton, pe ultimul.
 */
function MeniuCont({ refMeniu, buton, focus, cont, sugestie, sugestieLucreaza, necitite, onAlege }: {
  readonly refMeniu: RefObject<HTMLDivElement | null>; readonly buton: RefObject<HTMLButtonElement | null>; readonly focus: 'primul' | 'ultimul';
  readonly cont: ContTinut | null; readonly sugestie: boolean; readonly sugestieLucreaza: boolean; readonly necitite: number;
  readonly onAlege: (id: IdMeniuCont) => void;
}): ReactElement {
  const [loc, setLoc] = useState<{ readonly top: number; readonly right: number } | null>(null);
  useLayoutEffect(() => {
    const r = buton.current?.getBoundingClientRect();
    setLoc(r ? { top: Math.round(r.bottom + 4), right: Math.max(4, Math.round(window.innerWidth - r.right)) } : { top: 48, right: 8 });
  }, [buton]);
  useLayoutEffect(() => {
    if (!loc) return;
    const randuri = refMeniu.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]:not(:disabled)');
    if (randuri && randuri.length > 0) randuri[focus === 'ultimul' ? randuri.length - 1 : 0]?.focus();
  }, [loc, focus, refMeniu]);
  const cap = capMeniuCont(cont, Date.now());
  const eticheta = (id: IdMeniuCont): string => {
    switch (id) {
      case 'cont':
        return t('editare.cont.al-meu');
      case 'intra':
        return t('editare.cont.intra');
      case 'raportari':
        return t('editare.cont.raportari');
      case 'manual':
        return numeScurt(t('editare.manual'));
      case 'aspect':
        return t('editare.cont.aspect');
      case 'freze':
        return t('editare.cont.freze');
      case 'abonament':
        return t('editare.cont.abonament');
      case 'setari':
        return t('editare.cont.setari');
      case 'proiecte':
        return t('editare.cont.proiecte');
      case 'raporteaza':
        return t('editare.cont.raporteaza');
      case 'sugestie':
        return `${numeScurt(t('editare.sugestie'))}…`;
      case 'iesi':
        return t('editare.cont.iesi');
    }
  };
  return (
    <div ref={refMeniu} className="meniu-cont" data-testid="meniu-cont" style={loc ? { top: loc.top, right: loc.right } : { visibility: 'hidden' }}>
      <div className="meniu-cont-cap" data-testid="meniu-cont-cap">
        <strong>{cap.titlu}</strong>
        <span>{cap.rand}</span>
      </div>
      <div role="menu" id="meniu-cont" aria-label={t('editare.cont.meniu')} onKeyDown={tastaInMeniu}>
        {randuriMeniuCont(cont, sugestie).map((id, k) => (id === null ? <div key={`s${k}`} className="meniu-separator" role="separator" /> : (
          <button key={id} type="button" role="menuitem" data-meniu-cont={id} data-editare={id === 'manual' || id === 'sugestie' ? id : undefined}
            title={id === 'sugestie' ? t('editare.sugestie') : undefined} disabled={id === 'sugestie' && sugestieLucreaza}
            onClick={() => { onAlege(id); }}>
            <span>{eticheta(id)}</span>
            {id === 'manual' ? <kbd>F1</kbd> : null}
            {id === 'setari' ? <kbd>Ctrl+,</kbd> : null}
            {id === 'proiecte' ? <kbd>Ctrl+O</kbd> : null}
            {id === 'aspect' ? <small className="meniu-indiciu">{t(`aranjament.${alegereaDeAcum(document.documentElement.dataset).aranjament}`)}</small> : null}
            {id === 'raportari' && necitite > 0 ? (
              <span className="meniu-numar" data-testid="meniu-cont-necitite" title={t('editare.cont.raspunsuri-noi', { n: necitite })}>{necitite}</span>
            ) : null}
          </button>
        )))}
      </div>
    </div>
  );
}

/** Pictogramele alinierii: linia de referință și două bare, în culoarea textului. */
function Icona({ fel }: { readonly fel: FelAliniere }): ReactElement {
  const bare: Record<FelAliniere, ReactElement> = {
    stanga: <><line x1="2" y1="1" x2="2" y2="15" /><rect x="3" y="3" width="10" height="3" /><rect x="3" y="10" width="6" height="3" /></>,
    'centru-x': <><line x1="8" y1="1" x2="8" y2="15" /><rect x="2" y="3" width="12" height="3" /><rect x="5" y="10" width="6" height="3" /></>,
    dreapta: <><line x1="14" y1="1" x2="14" y2="15" /><rect x="3" y="3" width="10" height="3" /><rect x="7" y="10" width="6" height="3" /></>,
    sus: <><line x1="1" y1="2" x2="15" y2="2" /><rect x="3" y="3" width="3" height="10" /><rect x="10" y="3" width="3" height="6" /></>,
    'centru-y': <><line x1="1" y1="8" x2="15" y2="8" /><rect x="3" y="2" width="3" height="12" /><rect x="10" y="5" width="3" height="6" /></>,
    jos: <><line x1="1" y1="14" x2="15" y2="14" /><rect x="3" y="3" width="3" height="10" /><rect x="10" y="7" width="3" height="6" /></>,
    // Foaia (conturul) cu blocul în mijlocul ei.
    'centru-foaie': <><rect className="contur" x="1.5" y="2.5" width="13" height="11" /><rect x="5" y="6" width="6" height="4" /></>,
    'distribuie-x': <><rect x="1" y="4" width="3" height="8" /><rect x="6.5" y="4" width="3" height="8" /><rect x="12" y="4" width="3" height="8" /></>,
    'distribuie-y': <><rect x="4" y="1" width="8" height="3" /><rect x="4" y="6.5" width="8" height="3" /><rect x="4" y="12" width="8" height="3" /></>,
  };
  return <svg className="icona-aliniere" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">{bare[fel]}</svg>;
}

/** Conturul formei trase, pe ecran, cât se trage (ADR 0051). */
/**
 * Previzualizarea formei care se desenează: exact forma pe care o va pune eliberarea (`formaDesenata`, cu tastele de acum,
 * ADR 0240), cu eticheta de lângă cursor: mărimea și ce fac tastele (din centru, pătrat, pași de 15°).
 */
function Previzualizare({ unealta, a, b, laturi, taste, cerc, vedere: v }: {
  readonly unealta: UnealtaDesen; readonly a: Punct; readonly b: Punct; readonly laturi: number; readonly taste: Taste; readonly cerc: ModCerc; readonly vedere: Vedere;
}): ReactElement | null {
  const sx = (x: number): number => v.tx + x * v.scara;
  const sy = (y: number): number => v.ty - y * v.scara;
  const f = formaDesenata(unealta, a, b, laturi, 0, taste, cerc);
  if (!f) return null;
  const fo = f.forma;
  if (fo.tip === 'dreptunghi') return <rect className="desen-previzualizare" x={sx(f.x)} y={sy(f.y + fo.inaltime)} width={fo.latime * v.scara} height={fo.inaltime * v.scara} />;
  if (fo.tip === 'cerc') return <circle className="desen-previzualizare" cx={sx(f.x)} cy={sy(f.y)} r={fo.raza * v.scara} />;
  const p = (q: Punct): string => `${sx(f.x + q.x)} ${sy(f.y + q.y)}`;
  const n = fo.varfuri.length;
  const d = fo.varfuri.map((q, k) => {
    const urm = fo.varfuri[(k + 1) % n];
    const cap = k === 0 ? `M${p(q.p)}` : '';
    if (!urm || (!fo.inchis && k === n - 1)) return cap;
    return `${cap}${q.s.tip === 'C' ? `C${p(q.s.c1)} ${p(q.s.c2)} ${p(urm.p)}` : `L${p(urm.p)}`}`;
  }).join('');
  return <path className="desen-previzualizare" d={fo.inchis ? `${d}Z` : d} />;
}

/** Eticheta desenului, lângă cursor (ADR 0240 §E): mărimea formei și ce fac tastele ținute. */
function EtichetaDesen({ unealta, a, b, laturi, taste, cerc, vedere: v }: {
  readonly unealta: UnealtaDesen; readonly a: Punct; readonly b: Punct; readonly laturi: number; readonly taste: Taste; readonly cerc: ModCerc; readonly vedere: Vedere;
}): ReactElement | null {
  const f = formaDesenata(unealta, a, b, laturi, 0, taste, cerc);
  if (!f) return null;
  const mm = (x: number): string => textNumar(Math.round(x * 100) / 100, true);
  const fo = f.forma;
  const parti: string[] = [];
  if (fo.tip === 'dreptunghi') parti.push(`${mm(fo.latime)} × ${mm(fo.inaltime)} mm`);
  else if (fo.tip === 'cerc') parti.push(`R ${mm(fo.raza)} mm`);
  else {
    const xs = fo.varfuri.map((q) => q.p.x), ys = fo.varfuri.map((q) => q.p.y);
    if (unealta === 'linie') {
      const [p0, p1] = fo.varfuri;
      parti.push(`${mm(Math.hypot((p1?.p.x ?? 0) - (p0?.p.x ?? 0), (p1?.p.y ?? 0) - (p0?.p.y ?? 0)))} mm`);
    } else if (unealta === 'poligon' && !cerculElipsa(taste)) parti.push(`R ${mm(Math.hypot(b.x - a.x, b.y - a.y))} mm`);
    else parti.push(`${mm(Math.max(...xs) - Math.min(...xs))} × ${mm(Math.max(...ys) - Math.min(...ys))} mm`);
  }
  // Ce fac tastele ținute (ADR 0240 §E.24); cercul din colț (6.V↑d) pornește din centru cu Alt, ca dreptunghiul și elipsa.
  if (taste.alt && (unealta === 'dreptunghi' || unealta === 'elipsa' || (unealta === 'cerc' && cerc === 'colt'))) parti.push(t('editare.desen.din-centru'));
  if (taste.alt && unealta === 'linie') parti.push(t('editare.desen.din-mijloc'));
  if (taste.shift && unealta === 'dreptunghi') parti.push(t('editare.desen.patrat'));
  if (taste.shift && (unealta === 'linie' || unealta === 'poligon')) parti.push(t('editare.desen.pas15'));
  if (unealta === 'poligon' && cerculElipsa(taste)) parti.push(t('editare.desen.intins'));
  if (unealta === 'cerc' && fo.tip !== 'cerc') parti.push(t('editare.desen.elipsa'));
  return (
    <span className="manere-eticheta desen-eticheta" style={{ left: v.tx + b.x * v.scara + 14, top: v.ty - b.y * v.scara + 14 }} data-testid="desen-eticheta">
      {parti.join(' · ')}
    </span>
  );
}

/** Pictogramele uneltelor: săgeata selecției și conturul fiecărei forme; magnetul lipirii și grila. */
function IconaUnealta({ u }: { readonly u: Unealta | 'lipire' | 'grila' | 'ghidaje' }): ReactElement {
  const desen: Record<Unealta | 'lipire' | 'grila' | 'ghidaje', ReactElement> = {
    lipire: <path className="contur" d="M4 2.5 V8.5 A4 4 0 0 0 12 8.5 V2.5 M4 5 H6.5 M9.5 5 H12 M6.5 2.5 V8.5 A1.5 1.5 0 0 0 9.5 8.5 V2.5" />,
    grila: <path className="contur" d="M2 5.5 H14 M2 10.5 H14 M5.5 2 V14 M10.5 2 V14" />,
    ghidaje: <path className="contur" d="M1.5 6 H14.5 M10 1.5 V14.5" strokeDasharray="2 1.5" />,
    selectie: <path d="M3 2 L3 13 L6 10 L8.5 14.5 L10.5 13.5 L8 9 L12.5 9 Z" />,
    dreptunghi: <rect x="2.5" y="4" width="11" height="8" className="contur" />,
    cerc: <circle cx="8" cy="8" r="5.5" className="contur" />,
    elipsa: <ellipse cx="8" cy="8" rx="6" ry="3.8" className="contur" />,
    linie: <line x1="2.5" y1="13.5" x2="13.5" y2="2.5" className="contur" />,
    arc: (
      <>
        <path className="contur" d="M3 13 A10 10 0 0 1 13 3" />
        <rect x="1.5" y="11.5" width="3" height="3" /><rect x="11.5" y="1.5" width="3" height="3" />
      </>
    ),
    poligon: <polygon points="8,2 13.2,5 13.2,11 8,14 2.8,11 2.8,5" className="contur" />,
    text: <path className="contur" d="M3 4.5 V3 H13 V4.5 M8 3 V13.5 M5.5 13.5 H10.5" />,
    cutit: <path className="contur" d="M2 14 L6.2 9.8 M6.2 9.8 L13 3 C14.4 4.4 14.2 6.8 12 9 L8.6 12.2 Z" />,
    cote: <path className="contur" d="M2 4 V12 M14 4 V12 M2 8 H14 M2 8 L4.5 6.5 M2 8 L4.5 9.5 M14 8 L11.5 6.5 M14 8 L11.5 9.5" />,
    pen: (
      <>
        <path className="contur" d="M8 1.5 L12.5 8.5 L8 14.5 L3.5 8.5 Z M8 1.5 V7.2" />
        <circle cx="8" cy="8.6" r="1.3" />
      </>
    ),
    noduri: (
      <>
        <path className="contur" d="M3 12 L6 4 L13 6" />
        <rect x="1.5" y="10.5" width="3" height="3" /><rect x="4.5" y="2.5" width="3" height="3" /><rect x="11.5" y="4.5" width="3" height="3" />
      </>
    ),
    transformare: (
      <>
        <rect x="3.5" y="3.5" width="9" height="9" className="contur" strokeDasharray="2 1.6" />
        <rect x="1.5" y="1.5" width="4" height="4" /><rect x="10.5" y="1.5" width="4" height="4" />
        <rect x="1.5" y="10.5" width="4" height="4" /><rect x="10.5" y="10.5" width="4" height="4" />
      </>
    ),
  };
  return <svg className="icona-aliniere" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">{desen[u]}</svg>;
}

/**
 * Unealta Noduri (ADR 0062, ADR 0068): pe forma aleasă singură (piesa doar a ei), nodurile fiecărui contur al ei, de apucat (o
 * piesă importată sau un boolean cu găuri are mai multe contururi; fiecare se editează separat). Tragerea mută nodul (cu
 * lipirea, liniile de aliniere), dublu clic pe o latură adaugă un nod, Delete (sau Backspace) scoate nodul ales, Esc îl lasă.
 * Nodul ales își arată mânerele; pe o parte cu arc, mânerul e tangenta arcului, iar tras, arcul devine întâi curbe. Forma nouă
 * a conturului pleacă prin `document.forma`, cu elementul ei; dreptunghiul și cercul devin căi la prima schimbare. Apăsările pe
 * noduri și pe mânere nu mai ajung la pânză (nici alegerea, nici mutarea); restul, da.
 */
function Noduri({ doc, indexFoaie, selectie, vedere, marime, zona, doarCitire, lipire, onLinii, locBara, aplica: aplicaForma, desparte, leaga, spuneRefuz: setMotiv }: {
  /**
   * Refuzul unei cereri pe nod (scoaterea, tipul, Desparte, Leagă): din felia 28.1↑m stă în zona „mesaj” a editării, nu în
   * sfat; `null` scoate doar un refuz.
   */
  readonly spuneRefuz: (text: string | null) => void;
  /**
   * Leagă (ADR 0182 §5, felia 10.3↑p): capătul ales al căii editate cu capătul altei căi deschise care îl atinge; promisiunea
   * dă motivul unui refuz, sau null.
   */
  readonly leaga: (capat: CapatCale, alt: CapatCale) => Promise<string | null>;
  /**
   * Desparte (ADR 0181 §4): forma tăiată chiar în nodul ales, ca de foarfeca cuțitului; promisiunea dă motivul unui refuz,
   * sau null.
   */
  readonly desparte: (instanta: string, punct: Punct) => Promise<string | null>;
  readonly doc: Document;
  readonly indexFoaie: number;
  readonly selectie: readonly string[];
  readonly vedere: Vedere;
  readonly marime: { readonly latime: number; readonly inaltime: number };
  readonly zona: Zona;
  readonly doarCitire: boolean;
  readonly lipire: (alt: boolean) => ((p: Punct) => ReturnType<typeof lipeste>) | null;
  readonly onLinii: (l: readonly LinieGhid[]) => void;
  /** Locul din bara de sus în care stau tipurile nodului ales (ADR 0063). */
  readonly locBara: HTMLElement | null;
  /** Forma nouă a conturului `nod` (id-ul elementului în piesă). */
  readonly aplica: (f: FormaCale, nod: string) => RezultatActiune;
}): ReactElement {
  const f = formaNoduri(doc, selectie, indexFoaie);
  const elemente = typeof f === 'string' ? [] : f.elemente;
  const cai = elemente.map((e) => caleDinForma(e.forma));
  // Nodul ales: conturul (`e`) și nodul din el (`i`); conturul tras, cât se trage.
  const [ales, setAles] = useState<{ readonly e: number; readonly i: number } | null>(null);
  // `nod`: indicele nodului ales pe calea trasă (la un mâner de pe arc, calea convertită îl are altul decât documentul).
  const [tras, setTras] = useState<{ readonly e: number; readonly cale: FormaCale; readonly nod: number } | null>(null);
  // Altă formă aleasă: nodul ales și refuzul se lasă (o schimbare a formei de acum le păstrează).
  useEffect(() => { setAles(null); setMotiv(null); }, [selectie.join(' '), typeof f === 'string' ? f : f.instanta]);
  const radacina = useRef<HTMLDivElement | null>(null);
  const acum = useRef({ elemente, cai, vedere, ales, doarCitire, lipire, onLinii, aplicaForma });
  acum.current = { elemente, cai, vedere, ales, doarCitire, lipire, onLinii, aplicaForma };
  useEffect(() => {
    const el = radacina.current;
    const panza = el?.closest('.panza-cutie')?.querySelector<HTMLCanvasElement>('canvas.panza');
    if (!el || !panza) return undefined;
    // Gestul: conturul și nodul apucat, sau mânerul lui (`parte`), pe calea de pornire (`baza`: cu arcele convertite, la un
    // mâner de pe arc); `inainte`: nodul ales de dinainte, pus la loc dacă apăsarea nu ajunge tragere.
    let g: {
      readonly e: number; i: number; readonly id: number; readonly ecran: Punct; readonly parte: ParteNod | null;
      baza: FormaCale; orig: FormaCale; readonly inainte: { readonly e: number; readonly i: number };
    } | null = null;
    // Calea de sub tragere, luată din documentul de acum: o valoare din grilă, confirmată la apăsare (mai jos), schimbă calea
    // după ce tragerea și-a ținut baza; fără asta, eliberarea scria peste valoare (recenzia lui 28.2↑-34, 51028113664).
    const rebazeaza = (x: NonNullable<typeof g>): void => {
      const cur = acum.current.cai[x.e];
      if (!cur || cur === x.orig) return;
      x.orig = cur;
      if (!x.parte) {
        x.baza = cur;
        return;
      }
      const conv = manereNod(cur, x.inainte.i)[x.parte] ? { cale: cur, nod: x.inainte.i } : arceInCubice(cur, x.inainte.i, ['inapoi', 'inainte']);
      x.baza = conv.cale;
      x.i = conv.nod;
    };
    const local = (e: { clientX: number; clientY: number }): Punct => {
      const r = el.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const inLume = (q: Punct): Punct => ({ x: (q.x - acum.current.vedere.tx) / acum.current.vedere.scara, y: (acum.current.vedere.ty - q.y) / acum.current.vedere.scara });
    /** Locul nou al nodului, în coordonatele conturului `e`: punctul lumii lipit (sau rotunjit la 0,001 mm), prin inversa matricei. */
    const tinta = (k: number, e: PointerEvent): { readonly la: Punct; readonly linii: readonly LinieGhid[] } | null => {
      const s = acum.current;
      const m = s.elemente[k]?.matrice;
      const inv = m ? inversa(m) : null;
      if (!inv) return null;
      const w = inLume(local(e));
      const l = s.lipire(e.altKey);
      const r = l ? l(w) : null;
      const rot = (v: number): number => Math.round(v * 1000) / 1000;
      const q = r && r.linii.length > 0
        ? { x: r.linii.some((x) => x.axa === 'x') ? w.x + r.dx : rot(w.x), y: r.linii.some((x) => x.axa === 'y') ? w.y + r.dy : rot(w.y) }
        : { x: rot(w.x), y: rot(w.y) };
      return { la: aplica(inv, q), linii: r?.linii ?? [] };
    };
    /** Locul nou al unui mâner, în coordonatele conturului `e`: punctul lumii rotunjit la 0,001 mm (mânerele nu se lipesc). */
    const locManer = (k: number, e: PointerEvent): Punct | null => {
      const m = acum.current.elemente[k]?.matrice;
      const inv = m ? inversa(m) : null;
      if (!inv) return null;
      const w = inLume(local(e));
      return aplica(inv, { x: Math.round(w.x * 1000) / 1000, y: Math.round(w.y * 1000) / 1000 });
    };
    /** Nodul cel mai apropiat de (px, py), pe toate contururile, la cel mult 6 px. */
    const nodSub = (p: Punct): { readonly e: number; readonly i: number } | null => {
      const s = acum.current;
      let cel: { e: number; i: number; d: number } | null = null;
      s.cai.forEach((c, k) => {
        noduriPeEcran(c.varfuri, s.elemente[k]!.matrice, s.vedere).forEach((q, i) => {
          const d = Math.hypot(q.x - p.x, q.y - p.y);
          if (d <= 6 && (!cel || d < cel.d)) cel = { e: k, i, d };
        });
      });
      const gasit = cel as { e: number; i: number; d: number } | null;
      return gasit ? { e: gasit.e, i: gasit.i } : null;
    };
    const apasa = (e: PointerEvent): void => {
      const s = acum.current;
      if (e.target !== panza || e.button !== 0 || s.cai.length === 0) return;
      // Un câmp al nodului ales din grilă, cu o valoare scrisă și neconfirmată, se confirmă întâi (ieșirea din câmp o aplică):
      // alegerea altui nod l-ar demonta înainte să-și asculte el apăsarea. Calea nouă o ia tragerea la prima mișcare.
      const activ = document.activeElement;
      if (activ instanceof HTMLElement && activ.closest('[data-testid="prop-nod"]')) activ.blur();
      const p = local(e);
      // Întâi mânerele nodului ales (stau peste vecini), apoi nodurile.
      const a = s.ales;
      if (a && !s.doarCitire && s.cai[a.e]) {
        const c = s.cai[a.e]!, matrice = s.elemente[a.e]!.matrice;
        const m = manereAfisate(c, a.i);
        const parte = (['inainte', 'inapoi'] as const).find((k) => {
          const q = m[k];
          return q !== null && nodLovit(noduriPeEcran([{ p: q }], matrice, s.vedere), p.x, p.y, 6) === 0;
        });
        if (parte) {
          e.preventDefault();
          e.stopPropagation();
          panza.setPointerCapture(e.pointerId);
          setMotiv(null);
          // Un mâner de pe arc: arcele vecine devin întâi curbe (pe tangente, fără să schimbe forma).
          const conv = manereNod(c, a.i)[parte] ? { cale: c, nod: a.i } : arceInCubice(c, a.i, ['inapoi', 'inainte']);
          // Nodul ales rămâne cel din documentul de acum până la eliberare: indicele căii convertite îl primește abia când
          // documentul o ține (altfel grila ar arăta, cât tragi, alt nod al căii neconvertite).
          g = { e: a.e, i: conv.nod, id: e.pointerId, ecran: { x: e.clientX, y: e.clientY }, parte, baza: conv.cale, orig: c, inainte: a };
          return;
        }
      }
      const h = nodSub(p);
      if (!h) return;
      e.preventDefault();
      e.stopPropagation();
      panza.setPointerCapture(e.pointerId);
      setAles(h);
      setMotiv(null);
      g = { e: h.e, i: h.i, id: e.pointerId, ecran: { x: e.clientX, y: e.clientY }, parte: null, baza: s.cai[h.e]!, orig: s.cai[h.e]!, inainte: h };
    };
    const misca = (e: PointerEvent): void => {
      const s = acum.current;
      if (!g || e.pointerId !== g.id || s.doarCitire) return;
      if (Math.hypot(e.clientX - g.ecran.x, e.clientY - g.ecran.y) < 3) return;
      rebazeaza(g);
      if (g.parte) {
        const la = locManer(g.e, e);
        if (la) setTras({ e: g.e, cale: mutaManer(g.baza, g.i, g.parte, la, e.altKey), nod: g.i });
        return;
      }
      const r = tinta(g.e, e);
      if (!r) return;
      setTras({ e: g.e, cale: mutaNod(g.baza, g.i, r.la), nod: g.i });
      s.onLinii(r.linii);
    };
    const elibereaza = (e: PointerEvent): void => {
      const s = acum.current;
      if (!g || e.pointerId !== g.id) return;
      const x = g;
      g = null;
      setTras(null);
      s.onLinii([]);
      const nod = s.elemente[x.e]?.nod;
      if (nod === undefined || s.doarCitire || Math.hypot(e.clientX - x.ecran.x, e.clientY - x.ecran.y) < 3) {
        if (x.parte) setAles(x.inainte);
        return;
      }
      rebazeaza(x);
      // Un refuz al documentului se spune, ca la Delete, dublul clic și tip (felia 28.2↑-45).
      if (x.parte) {
        const la = locManer(x.e, e);
        if (!la) return;
        // Pe calea convertită (un mâner de pe arc), nodul ales primește indicele ei doar dacă documentul a ținut-o.
        const rez = s.aplicaForma(mutaManer(x.baza, x.i, x.parte, la, e.altKey), nod);
        if (rez.ok) setAles({ e: x.e, i: x.i });
        else setMotiv(t(rez.motiv));
        return;
      }
      const r = tinta(x.e, e);
      if (!r) return;
      const rez = s.aplicaForma(mutaNod(x.baza, x.i, r.la), nod);
      if (!rez.ok) setMotiv(t(rez.motiv));
    };
    const dublu = (e: MouseEvent): void => {
      const s = acum.current;
      if (e.target !== panza || s.cai.length === 0 || s.doarCitire) return;
      const p = local(e);
      if (nodSub(p) !== null) return;
      for (const [k, c] of s.cai.entries()) {
        const lat = laturaLovita(conturNoduri(c, s.elemente[k]!.matrice), inLume(p), 6 / s.vedere.scara);
        if (!lat || lat.t <= 1e-6 || lat.t >= 1 - 1e-6) continue;
        e.preventDefault();
        e.stopPropagation();
        // Ca Delete (felia 28.2↑-43): un refuz al documentului se spune, iar nodul ales rămâne cel de dinainte.
        const rez = s.aplicaForma(adaugaNod(c, lat.i, lat.t), s.elemente[k]!.nod);
        if (!rez.ok) {
          setMotiv(t(rez.motiv));
          return;
        }
        setAles({ e: k, i: lat.i + 1 });
        setMotiv(null);
        return;
      }
    };
    const tasta = (e: KeyboardEvent): void => {
      const s = acum.current;
      const a = s.ales;
      if (!a || !s.cai[a.e] || e.ctrlKey || e.metaKey) return;
      const tintaTastei = e.target;
      if (tintaTastei instanceof Element && tintaTastei.closest('input, textarea, select, [contenteditable="true"], [role="dialog"], dialog') !== null) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        setAles(null);
        return;
      }
      if ((e.key !== 'Delete' && e.key !== 'Backspace') || s.doarCitire) return;
      // Delete e și scurtătura aplicației (Șterge selecția): cu un nod ales, e a nodului.
      e.preventDefault();
      e.stopImmediatePropagation();
      const r = stergeNod(s.cai[a.e]!, a.i);
      if (typeof r === 'string') {
        setMotiv(t(`editare.noduri.${r}`));
        return;
      }
      // Ca „Scoate nodul” (felia 28.2↑-40): un refuz al documentului (de pildă literele șablonului unor plăcuțe) se spune, iar
      // nodul rămâne ales; așa, al doilea Delete e tot al nodului, nu ajunge la ștergerea selecției.
      const rez = s.aplicaForma(r, s.elemente[a.e]!.nod);
      if (!rez.ok) {
        setMotiv(t(rez.motiv));
        return;
      }
      setAles(null);
      setMotiv(null);
    };
    const anuleaza = (): void => { g = null; setTras(null); acum.current.onLinii([]); };
    window.addEventListener('pointerdown', apasa, true);
    window.addEventListener('pointermove', misca, true);
    window.addEventListener('pointerup', elibereaza, true);
    window.addEventListener('pointercancel', anuleaza, true);
    window.addEventListener('dblclick', dublu, true);
    window.addEventListener('keydown', tasta, true);
    return () => {
      window.removeEventListener('pointerdown', apasa, true);
      window.removeEventListener('pointermove', misca, true);
      window.removeEventListener('pointerup', elibereaza, true);
      window.removeEventListener('pointercancel', anuleaza, true);
      window.removeEventListener('dblclick', dublu, true);
      window.removeEventListener('keydown', tasta, true);
      acum.current.onLinii([]);
    };
  }, []);

  const sfat = typeof f === 'string' ? t(`editare.noduri.${f}`) : t('editare.noduri.sfat');
  const vizibile = cai.map((c, k) => (tras && tras.e === k ? tras.cale : c));
  const caleAleasa = ales ? vizibile[ales.e] : undefined;
  // Pe pânză, nodul ales se citește pe calea afișată: cât tragi un mâner de pe arc, ea e calea convertită, cu indicele ei
  // (felia 28.2↑-40); grila rămâne pe documentul de acum, cu `ales.i`.
  const iAfisat = ales ? (tras && tras.e === ales.e ? tras.nod : ales.i) : -1;
  const tipAles = caleAleasa && ales && iAfisat < caleAleasa.varfuri.length ? tipNod(caleAleasa, iAfisat) : null;
  // Tipul nodului ales (ADR 0063): colț, curbă pe ambele părți, curbă pe o parte; arcele vecine devin întâi curbe (ADR 0068);
  // refuzul (capătul unei căi deschise) se spune în zona „mesaj”. O cerere care nu schimbă nimic nu face un pas de anulare.
  const schimba = (tip: TipCerut): void => {
    const c = ales ? cai[ales.e] : undefined;
    if (!ales || !c || doarCitire) return;
    const r = schimbaTipNod(c, ales.i, tip);
    if (typeof r === 'string') {
      setMotiv(t(`editare.noduri.${r}`));
      return;
    }
    if (JSON.stringify(r.cale.varfuri) !== JSON.stringify(c.varfuri)) {
      // Un refuz al documentului (felia 28.2↑-43) se spune, iar nodul ales rămâne același.
      const rez = aplicaForma(r.cale, elemente[ales.e]!.nod);
      if (!rez.ok) {
        setMotiv(t(rez.motiv));
        return;
      }
    }
    setMotiv(null);
    setAles({ e: ales.e, i: r.nod });
  };
  const fara = tipAles === null || doarCitire;
  // Desparte: forma, tăiată în nodul ales (în lume), prin workerul tăierii; refuzul (capătul unei căi deschise) se spune în zona „mesaj”.
  const desparteLaNod = (): void => {
    const c = ales ? cai[ales.e] : undefined;
    const nod = ales && c ? c.varfuri[ales.i] : undefined;
    if (!ales || !nod || typeof f === 'string' || doarCitire) return;
    void desparte(f.instanta, aplica(elemente[ales.e]!.matrice, nod.p)).then((m) => {
      setMotiv(m);
      if (!m) setAles(null);
    });
  };
  // Leagă: nodul ales e capătul unei căi deschise (forma din document, nu cea convertită pentru editare), iar un singur capăt al
  // altei căi deschise (sau începutul ei) îl atinge, sub lipirea legării. Cu mai multe (un T), butonul rămâne oprit, cu motivul.
  const capatAles = useMemo((): CapatCale | null => {
    const fo = ales && typeof f !== 'string' ? f.elemente[ales.e]?.forma : undefined;
    if (!ales || typeof f === 'string' || !fo || fo.tip !== 'cale' || fo.inchis || fo.varfuri.length < 2) return null;
    const k = ales.i === 0 ? 0 : ales.i === fo.varfuri.length - 1 ? 1 : null;
    return k === null ? null : { element: idLume(f.instanta, f.elemente[ales.e]!.nod), capat: k };
  }, [ales, f]);
  const cheieCapat = capatAles ? `${capatAles.element}#${capatAles.capat}` : '';
  // Lipirea vine din depozitul opțiunilor (ascultat): schimbată din panoul legării, partenerul se caută din nou pe loc.
  const lipireLegare = useOptiuniLegare().toleranta;
  const partener = useMemo(() => (capatAles ? capatDeLegat(doc, indexFoaie, capatAles, lipireLegare) : null), [cheieCapat, doc, indexFoaie, lipireLegare]);
  const leagaLaNod = (): void => {
    if (!capatAles || !partener || partener === 't' || doarCitire) return;
    void leaga(capatAles, partener).then((m) => {
      setMotiv(m);
      if (!m) setAles(null);
    });
  };
  const manere = caleAleasa && ales && tipAles !== null ? manereAfisate(caleAleasa, iAfisat) : null;
  const total = vizibile.reduce((n, c) => n + c.varfuri.length, 0);
  // Nodul ales în grila proprietăților (felia 28.2↑-34): doar în Clasic (are locul barei de context; pe telefon, Clasicul e
  // Insulele), în locul pus de panou. Panoul vine la cerere și se reface, deci locul se caută cât unealta e deschisă.
  const locProp = useLocClasic('loc-prop-nod');
  // Scoate nodul ales (butonul din grilă), ca Delete: refuzul în zona „mesaj”.
  const scoateAles = (): void => {
    const c = ales ? cai[ales.e] : undefined;
    if (!ales || !c || doarCitire) return;
    const r = stergeNod(c, ales.i);
    if (typeof r === 'string') {
      setMotiv(t(`editare.noduri.${r}`));
      return;
    }
    // Un refuz al documentului (de pildă șablonul unor plăcuțe) se spune, iar nodul rămâne ales.
    const rez = aplicaForma(r, elemente[ales.e]!.nod);
    if (!rez.ok) {
      setMotiv(t(rez.motiv));
      return;
    }
    setAles(null);
    setMotiv(null);
  };
  // Un punct al nodului ales (nodul sau un mâner real) dus la valoarea scrisă, pe o axă, în coordonatele foii.
  const cuValoare = (parte: 'nod' | ParteNod, axa: 'x' | 'y', v: number): RezultatActiune => {
    const c = ales ? cai[ales.e] : undefined;
    const m = ales ? elemente[ales.e]?.matrice : undefined;
    const inv = m ? inversa(m) : null;
    const local = c && ales ? (parte === 'nod' ? c.varfuri[ales.i]?.p : manereNod(c, ales.i)[parte]) : null;
    if (!ales || !c || !m || !inv || !local || doarCitire) return { ok: true };
    const w = aplica(m, local);
    const la = aplica(inv, axa === 'x' ? { x: v, y: w.y } : { x: w.x, y: v });
    // Refuzul documentului ajunge la câmp, care ține valoarea scrisă și arată motivul (contractul lui CampNumeric).
    return aplicaForma(parte === 'nod' ? mutaNod(c, ales.i, la) : mutaManer(c, ales.i, parte, la, false), elemente[ales.e]!.nod);
  };
  const nodProp = ((): ReactNode => {
    const c = ales ? cai[ales.e] : undefined;
    const m = ales ? elemente[ales.e]?.matrice : undefined;
    const v = c && ales ? c.varfuri[ales.i] : undefined;
    if (!locProp || !ales || !c || !m || !v) return null;
    const reale = manereNod(c, ales.i);
    const p = aplica(m, v.p);
    const rand = (eticheta: string, numeCamp: string, valoare: number, parte: 'nod' | ParteNod, axa: 'x' | 'y'): ReactNode => (
      <div className="prop-rand" key={numeCamp}><dt>{eticheta}</dt><dd>
        <CampNumeric key={`${ales.e}/${ales.i}/${numeCamp}`} eticheta={eticheta} camp={numeCamp} valoare={valoareDerivata(valoare)} unitate="mm" semn
          dezactivat={doarCitire} onAplica={(x) => cuValoare(parte, axa, x)} />
      </dd></div>
    );
    const manerRanduri = (['inapoi', 'inainte'] as const).map((k) => {
      const q = reale[k];
      if (!q) return null;
      const w = aplica(m, q);
      return [
        rand(t(`editare.noduri.prop.${k}-x`), `maner-${k}-x`, w.x, k, 'x'),
        rand(t(`editare.noduri.prop.${k}-y`), `maner-${k}-y`, w.y, k, 'y'),
      ];
    });
    return createPortal(
      <section data-testid="prop-nod">
        <h3>{t('editare.noduri.prop.titlu')}</h3>
        <dl>
          {rand('X', 'nod-x', p.x, 'nod', 'x')}
          {rand('Y', 'nod-y', p.y, 'nod', 'y')}
          {manerRanduri}
        </dl>
        <div className="prop-butoane">
          <button type="button" data-buton="scoate-nod" disabled={doarCitire} onClick={scoateAles}>{t('editare.noduri.prop.scoate')}</button>
        </div>
      </section>, locProp);
  })();
  return (
    <div className="noduri" ref={radacina} data-testid="noduri" data-noduri={total} data-contururi={vizibile.length} data-ales={ales?.i ?? undefined}
      data-contur={ales?.e ?? undefined} data-tip={tipAles ?? undefined}>
      {vizibile.length > 0 ? (
        <svg className="rigle-desen" width={marime.latime} height={marime.inaltime} aria-hidden="true">
          {vizibile.map((c, k) => <path key={`d${k}`} className="drum-noduri" d={drumSvg(conturNoduri(c, elemente[k]!.matrice), vedere)} />)}
          {manere && ales && caleAleasa ? (['inapoi', 'inainte'] as const).map((k) => {
            const q = manere[k];
            if (!q) return null;
            const [n, m] = noduriPeEcran([caleAleasa.varfuri[iAfisat]!, { p: q }], elemente[ales.e]!.matrice, vedere);
            return (
              <g key={k}>
                <line className="maner-linie" x1={n!.x} y1={n!.y} x2={m!.x} y2={m!.y} />
                <circle className="maner-nod" cx={m!.x} cy={m!.y} r={3.5} data-maner={k} />
              </g>
            );
          }) : null}
          {vizibile.map((c, e) => noduriPeEcran(c.varfuri, elemente[e]!.matrice, vedere).map((q, k) => {
            const cls = ales && ales.e === e && iAfisat === k ? 'nod nod-ales' : 'nod';
            // Colțurile, pătrate; nodurile cu curbă (și cele de pe arce), rotunde.
            return tipNod(c, k) === 'colt'
              ? <rect key={`${e}-${k}`} className={cls} x={q.x - 4} y={q.y - 4} width={8} height={8} data-nod={k} data-contur={e} />
              : <circle key={`${e}-${k}`} className={`${cls} nod-curba`} cx={q.x} cy={q.y} r={4.5} data-nod={k} data-contur={e} />;
          }))}
        </svg>
      ) : null}
      <span className="cip noduri-sfat" role="status" data-testid="noduri-sfat" style={{ left: zona.x + 8, top: zona.y + zona.h - 44 }}>{sfat}</span>
      {locBara ? createPortal(
        <span className="noduri-tipuri" role="group" aria-label={t('editare.noduri.tipuri')}>
          <button type="button" className="aliniaza" aria-pressed={tipAles === 'colt'} disabled={fara} title={t('editare.noduri.colt')}
            aria-label={t('editare.noduri.colt')} data-editare="nod-colt" onClick={() => { schimba('colt'); }}>
            <IconaTipNod tip="colt" />
          </button>
          <button type="button" className="aliniaza" aria-pressed={tipAles === 'ambele'} disabled={fara} title={t('editare.noduri.ambele')}
            aria-label={t('editare.noduri.ambele')} data-editare="nod-ambele" onClick={() => { schimba('ambele'); }}>
            <IconaTipNod tip="ambele" />
          </button>
          <button type="button" className="aliniaza" aria-pressed={tipAles === 'inainte' || tipAles === 'inapoi'} disabled={fara} title={t('editare.noduri.o-parte')}
            aria-label={t('editare.noduri.o-parte')} data-editare="nod-o-parte" onClick={() => { schimba('o-parte'); }}>
            <IconaTipNod tip="o-parte" />
          </button>
          <button type="button" className="aliniaza" disabled={doarCitire || !partener || partener === 't'}
            title={partener === 't' ? t('editare.legare.motiv.t') : t('editare.noduri.leaga')}
            aria-label={t('editare.noduri.leaga')} data-editare="nod-leaga" data-partener={partener === 't' ? 't' : partener ? 'da' : 'nu'} onClick={leagaLaNod}>
            <IconaLegare />
          </button>
          <button type="button" className="aliniaza" disabled={fara} title={t('editare.noduri.desparte')}
            aria-label={t('editare.noduri.desparte')} data-editare="nod-desparte" onClick={desparteLaNod}>
            <svg className="icona-aliniere" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
              <path className="contur" d="M1.5 9 L6.5 9 M9.5 9 L14.5 9 M6.5 4 L9.5 14" />
              <rect x="6.2" y="7.2" width="3.6" height="3.6" />
            </svg>
          </button>
        </span>, locBara) : null}
      {nodProp}
    </div>
  );
}

/** Pictogramele tipurilor de nod: vârful colțului, curba netedă cu mânerele ei, linia care intră lin în curbă. */
function IconaTipNod({ tip }: { readonly tip: TipCerut }): ReactElement {
  const desen: Record<TipCerut, ReactElement> = {
    colt: <><path className="contur" d="M2.5 13 L8 4 L13.5 13" /><rect x="6.2" y="2.2" width="3.6" height="3.6" /></>,
    ambele: <><path className="contur" d="M2 13 C3.5 5.5 12.5 5.5 14 13 M3 7.2 H13" /><circle cx="8" cy="7.2" r="1.8" /></>,
    'o-parte': <><path className="contur" d="M2 13 L8 7.2 C11 4.2 13.5 8 14 13 M8 7.2 L11 4.2" /><circle cx="8" cy="7.2" r="1.8" /></>,
  };
  return <svg className="icona-aliniere" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">{desen[tip]}</svg>;
}

/** Un desen al Pen-ului (ADR 0074 §4): nodurile și pașii lui (nodurile dinaintea fiecărui pas), ca să poată fi redeschis. */
type DesenPen = { readonly noduri: readonly NodCuManere[]; readonly trecut: ReadonlyArray<readonly NodCuManere[]> };

/** Cât de aproape (px pe ecran) de un nod prinde un clic al uneltei Pen. */
const RAZA_NOD_PX = 6;

/**
 * Unealta Pen (ADR 0063): calea pusă nod cu nod, cu tipurile comune uneltei Noduri. Clic = colț; tragere = curbă pe ambele
 * părți (mânerele în oglindă); Shift + tragere = curbă doar înainte (segmentul care vine intră drept). Clic pe ultimul nod îi
 * scoate mânerul de înainte (curba rămâne doar înapoi), tragerea din el îi pune unul nou; clic pe primul nod închide calea
 * (tragerea de acolo îi pune mânerele, cu calea închisă arătată cât tragi; Shift schimbă doar curba de închidere); dublu
 * clic o închide (ADR 0074 §4), Enter o termină deschisă; Backspace scoate ultimul nod; Esc renunță. Ctrl+Z anulează ultimul
 * pas al desenului, Ctrl+Y / Ctrl+Shift+Z îl reface; imediat după un desen terminat, fără nimic de refăcut în proiect,
 * Ctrl+Shift+Z îl redeschide (`redeschide`), cu pașii lui. Nodurile se lipesc (Alt inversează), mânerele nu. Forma pleacă prin
 * `document.deseneaza`; apăsările pe pânză sunt ale Pen-ului (nu aleg și nu mută), afară de deplasarea cu Space.
 */
function Pen({ vedere, marime, zona, lipire, onLinii, termina, initial, redeschide, cutit = false, sfat, oprit = false }: {
  /** Felul Pen al cuțitului (ADR 0181): calea pusă e cuțitul (culoarea lui), iar sfatul e al lui. */
  readonly cutit?: boolean;
  /**
   * Editorul nu e activ (un mod al pânzei, ca „Calibrează” din imaginea foii, ori o fereastră peste el): desenul în lucru
   * rămâne, dar clicurile și tastele nu-l ating.
   */
  readonly oprit?: boolean;
  readonly sfat?: string;
  readonly vedere: Vedere;
  readonly marime: { readonly latime: number; readonly inaltime: number };
  readonly zona: Zona;
  readonly lipire: (alt: boolean) => ((p: Punct) => ReturnType<typeof lipeste>) | null;
  readonly onLinii: (l: readonly LinieGhid[]) => void;
  /** Desenul terminat, cu nodurile și pașii lui (pentru redeschidere). */
  readonly termina: (f: FormaDesenata, desen: DesenPen) => void;
  /** Un desen redeschis: nodurile și pașii lui; altfel null. */
  readonly initial: DesenPen | null;
  /** Ctrl+Shift+Z fără nimic desenat: redeschide ultimul desen, dacă se poate (true: s-a redeschis). */
  readonly redeschide: () => boolean;
}): ReactElement {
  const [noduri, setNoduri] = useState<readonly NodCuManere[]>(() => initial?.noduri ?? []);
  // Cât tragi din primul nod: calea se arată închisă.
  const [inchidere, setInchidere] = useState(false);
  // Punctul de sub maus (în lume, lipit), pentru segmentul următor; `null` cât se trage sau în afara pânzei.
  const [cursor, setCursor] = useState<Punct | null>(null);
  const radacina = useRef<HTMLDivElement | null>(null);
  const acum = useRef({ noduri, vedere, lipire, onLinii, termina, redeschide, oprit });
  acum.current = { ...acum.current, vedere, lipire, onLinii, termina, redeschide, oprit };
  // Pașii desenului (ADR 0074 §4): nodurile dinaintea fiecărui pas (un clic sau o tragere, Backspace) și cei anulați.
  const pasi = useRef<{ trecut: Array<readonly NodCuManere[]>; viitor: Array<readonly NodCuManere[]> }>({ trecut: [...(initial?.trecut ?? [])], viitor: [] });
  useEffect(() => {
    const el = radacina.current;
    const panza = el?.closest('.panza-cutie')?.querySelector<HTMLCanvasElement>('canvas.panza');
    if (!el || !panza) return undefined;
    let spatiu = false;
    let g: { readonly id: number; readonly a: Punct; readonly ecran: Punct; readonly fel: 'nou' | 'ultimul' | 'primul'; readonly nod: NodCuManere | null; tras: boolean } | null = null;
    const scrie = (n: readonly NodCuManere[]): void => { acum.current.noduri = n; setNoduri(n); };
    const local = (e: { clientX: number; clientY: number }): Punct => {
      const r = el.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const rot = (v: number): number => Math.round(v * 1000) / 1000;
    const inLume = (q: Punct): Punct => ({ x: rot((q.x - acum.current.vedere.tx) / acum.current.vedere.scara), y: rot((acum.current.vedere.ty - q.y) / acum.current.vedere.scara) });
    const peEcran = (q: Punct): Punct => ({ x: acum.current.vedere.tx + q.x * acum.current.vedere.scara, y: acum.current.vedere.ty - q.y * acum.current.vedere.scara });
    const aproape = (q: Punct, p: Punct): boolean => { const e = peEcran(q); return Math.hypot(e.x - p.x, e.y - p.y) <= RAZA_NOD_PX; };
    /** Punctul lumii de sub maus, lipit (sau rotunjit la 0,001 mm), cu liniile de aliniere. */
    const lipit = (e: PointerEvent): { readonly q: Punct; readonly linii: readonly LinieGhid[] } => {
      const r0 = el.getBoundingClientRect(), v = acum.current.vedere;
      const w = { x: (e.clientX - r0.left - v.tx) / v.scara, y: (v.ty - (e.clientY - r0.top)) / v.scara };
      const l = acum.current.lipire(e.altKey);
      const r = l ? l(w) : null;
      if (!r || r.linii.length === 0) return { q: { x: rot(w.x), y: rot(w.y) }, linii: [] };
      return { q: { x: r.linii.some((x) => x.axa === 'x') ? w.x + r.dx : rot(w.x), y: r.linii.some((x) => x.axa === 'y') ? w.y + r.dy : rot(w.y) }, linii: r.linii };
    };
    /** Un pas nou al desenului: nodurile de dinainte intră în trecut, cei anulați se uită. */
    const pas = (n: readonly NodCuManere[]): void => { pasi.current.trecut.push(n); pasi.current.viitor = []; };
    const gata = (inchis: boolean, n: readonly NodCuManere[]): void => {
      const f = formaPen(n, inchis);
      if (f) acum.current.termina(f, { noduri: n, trecut: [...pasi.current.trecut] });
      pasi.current = { trecut: [], viitor: [] };
      scrie([]);
      setCursor(null);
      setInchidere(false);
      acum.current.onLinii([]);
    };
    const apasa = (e: PointerEvent): void => {
      if (e.target !== panza || e.button !== 0 || spatiu || acum.current.oprit) return;
      e.preventDefault();
      e.stopPropagation();
      panza.setPointerCapture(e.pointerId);
      const n = acum.current.noduri, p = local(e);
      const prim = n[0], ultim = n[n.length - 1];
      const ecranul = { x: e.clientX, y: e.clientY };
      setCursor(null);
      pas(n);
      if (prim && n.length >= 2 && aproape(prim.p, p)) {
        g = { id: e.pointerId, a: prim.p, ecran: ecranul, fel: 'primul', nod: prim, tras: false };
      } else if (ultim && aproape(ultim.p, p)) {
        g = { id: e.pointerId, a: ultim.p, ecran: ecranul, fel: 'ultimul', nod: ultim, tras: false };
      } else {
        const r = lipit(e);
        acum.current.onLinii(r.linii);
        g = { id: e.pointerId, a: r.q, ecran: ecranul, fel: 'nou', nod: null, tras: false };
        scrie([...n, nodPus(r.q, null, false)]);
      }
    };
    const misca = (e: PointerEvent): void => {
      const s = acum.current;
      if (!g || e.pointerId !== g.id) {
        if (g || s.noduri.length === 0 || e.target !== panza) return;
        const r = lipit(e);
        setCursor(r.q);
        s.onLinii(r.linii);
        return;
      }
      if (!g.tras && Math.hypot(e.clientX - g.ecran.x, e.clientY - g.ecran.y) < 3) return;
      g.tras = true;
      s.onLinii([]);
      const b = inLume(local(e));
      const n = s.noduri;
      if (g.fel === 'nou') scrie([...n.slice(0, -1), nodPus(g.a, b, e.shiftKey)]);
      else if (g.fel === 'ultimul' && g.nod) scrie([...n.slice(0, -1), { ...g.nod, inainte: b }]);
      else if (g.fel === 'primul' && g.nod) {
        // Mânerele primului nod, în oglindă; cu Shift doar cel de înapoi, al curbei de închidere (primul segment rămâne).
        const m = nodPus(g.a, b, false);
        setInchidere(true);
        scrie([e.shiftKey ? { ...g.nod, inapoi: m.inapoi } : m, ...n.slice(1)]);
      }
    };
    const elibereaza = (e: PointerEvent): void => {
      if (!g || e.pointerId !== g.id) return;
      const x = g;
      g = null;
      acum.current.onLinii([]);
      const n = acum.current.noduri;
      setInchidere(false);
      if (x.fel === 'ultimul' && !x.tras && x.nod) scrie([...n.slice(0, -1), { ...x.nod, inainte: null }]);
      else if (x.fel === 'primul' && sePoateInchide(n)) gata(true, n);
    };
    // Dublu clic: calea se închide pe primul nod (ADR 0074 §4); cu prea puține noduri ca să se închidă, rămâne deschisă.
    const dublu = (e: MouseEvent): void => {
      const n = acum.current.noduri;
      if (e.target !== panza || n.length === 0 || acum.current.oprit) return;
      e.preventDefault();
      e.stopPropagation();
      gata(sePoateInchide(n), n);
    };
    const tasta = (e: KeyboardEvent): void => {
      if (e.code === 'Space') spatiu = e.type === 'keydown';
      const n = acum.current.noduri;
      if (e.type !== 'keydown' || acum.current.oprit) return;
      const tinta = e.target;
      // Un meniu deschis (bara de meniuri a Clasicului, felia 28.2↑-12) își ține Escape, Enter și săgețile.
      if (tinta instanceof Element && tinta.closest('input, textarea, select, [contenteditable="true"], [role="dialog"], dialog') !== null) return;
      // Focusul în bara de meniuri sau într-un meniu: tastele sunt ale lor. După focus, nu după țintă: o scurtătură cu Ctrl
      // închide meniul și întoarce focusul pe pagină înaintea căii, deci Ctrl+Z anulează nodul (felia 28.2↑-18). Cât un meniu
      // e deschis, celelalte taste nici nu ajung aici (`tasteMeniu.ts`).
      const f = document.activeElement;
      if (f instanceof Element && f.closest('[role="menu"], [role="menubar"]') !== null) return;
      if (e.ctrlKey || e.metaKey) {
        // Anularea și refacerea sunt ale desenului cât are pași; fără nimic desenat, Ctrl+Shift+Z poate redeschide ultimul desen.
        const k = e.key.toLowerCase(), p = pasi.current;
        const anuleaza = k === 'z' && !e.shiftKey, reface = (k === 'z' && e.shiftKey) || (k === 'y' && !e.shiftKey);
        if (!anuleaza && !reface) return;
        let al = false;
        if (anuleaza && n.length > 0) {
          const inainte = p.trecut.pop();
          p.viitor.push(n);
          scrie(inainte ?? []);
          al = true;
        } else if (reface && p.viitor.length > 0) {
          p.trecut.push(n);
          scrie(p.viitor.pop() ?? n);
          al = true;
        } else if (reface && n.length > 0) al = true;
        else if (k === 'z' && e.shiftKey && n.length === 0) al = acum.current.redeschide();
        if (!al) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        g = null;
        setCursor(null);
        return;
      }
      if (n.length === 0 || (e.key !== 'Enter' && e.key !== 'Escape' && e.key !== 'Backspace' && e.key !== 'Delete')) return;
      // Cât e o cale începută, tastele sunt ale ei: Esc nu schimbă unealta, Delete nu șterge selecția.
      e.preventDefault();
      e.stopImmediatePropagation();
      g = null;
      if (e.key === 'Enter') gata(false, n);
      else if (e.key === 'Escape') gata(false, []);
      else {
        pas(n);
        scrie(n.slice(0, -1));
      }
    };
    const anuleaza = (): void => { g = null; acum.current.onLinii([]); };
    const iese = (): void => { if (!g) setCursor(null); };
    const uita = (): void => { spatiu = false; };
    window.addEventListener('pointerdown', apasa, true);
    window.addEventListener('pointermove', misca, true);
    window.addEventListener('pointerup', elibereaza, true);
    window.addEventListener('pointercancel', anuleaza, true);
    window.addEventListener('dblclick', dublu, true);
    window.addEventListener('keydown', tasta, true);
    window.addEventListener('keyup', tasta, true);
    window.addEventListener('blur', uita);
    panza.addEventListener('pointerleave', iese);
    return () => {
      window.removeEventListener('pointerdown', apasa, true);
      window.removeEventListener('pointermove', misca, true);
      window.removeEventListener('pointerup', elibereaza, true);
      window.removeEventListener('pointercancel', anuleaza, true);
      window.removeEventListener('dblclick', dublu, true);
      window.removeEventListener('keydown', tasta, true);
      window.removeEventListener('keyup', tasta, true);
      window.removeEventListener('blur', uita);
      panza.removeEventListener('pointerleave', iese);
      acum.current.onLinii([]);
    };
  }, []);

  const sx = (x: number): number => vedere.tx + x * vedere.scara;
  const sy = (y: number): number => vedere.ty - y * vedere.scara;
  const ultim = noduri[noduri.length - 1];
  const prim = noduri[0];
  const inchide = cursor !== null && prim !== undefined && noduri.length >= 2 && Math.hypot(sx(prim.p.x) - sx(cursor.x), sy(prim.p.y) - sy(cursor.y)) <= RAZA_NOD_PX;
  // Segmentul următor, de la ultimul nod la maus (cu mânerul de înainte al ultimului nod, dacă are).
  const elastic = ultim && cursor
    ? (ultim.inainte
      ? `M ${sx(ultim.p.x)} ${sy(ultim.p.y)} C ${sx(ultim.inainte.x)} ${sy(ultim.inainte.y)} ${sx(cursor.x)} ${sy(cursor.y)} ${sx(cursor.x)} ${sy(cursor.y)}`
      : `M ${sx(ultim.p.x)} ${sy(ultim.p.y)} L ${sx(cursor.x)} ${sy(cursor.y)}`)
    : null;
  return (
    <div className={cutit ? 'pen pen-cutit' : 'pen'} ref={radacina} data-testid="pen" data-noduri={noduri.length}>
      {noduri.length > 0 ? (
        <svg className="rigle-desen" width={marime.latime} height={marime.inaltime} aria-hidden="true">
          <path className="drum-pen" d={drumSvg(conturNoduri(caleDinNoduri(noduri, inchidere && sePoateInchide(noduri)), IDENTITATE), vedere)} />
          {elastic ? <path className="pen-elastic" d={elastic} /> : null}
          {ultim ? (['inapoi', 'inainte'] as const).map((k) => {
            const q = ultim[k];
            return q ? (
              <g key={k}>
                <line className="maner-linie" x1={sx(ultim.p.x)} y1={sy(ultim.p.y)} x2={sx(q.x)} y2={sy(q.y)} />
                <circle className="maner-nod" cx={sx(q.x)} cy={sy(q.y)} r={3.5} />
              </g>
            ) : null;
          }) : null}
          {noduri.map((n, k) => {
            const cls = k === 0 && inchide ? 'nod nod-ales' : 'nod';
            return n.inapoi || n.inainte
              ? <circle key={k} className={`${cls} nod-curba`} cx={sx(n.p.x)} cy={sy(n.p.y)} r={4.5} />
              : <rect key={k} className={cls} x={sx(n.p.x) - 4} y={sy(n.p.y) - 4} width={8} height={8} />;
          })}
        </svg>
      ) : null}
      {/* Pentru cuțit, sfatul lui se rupe pe rânduri, ca în celelalte feluri (`cutit-sfat`, din `taiere.css`). */}
      <span className={cutit ? 'cip noduri-sfat cutit-sfat' : 'cip noduri-sfat'} role="status" data-testid="pen-sfat"
        style={{ left: zona.x + 8, top: zona.y + zona.h - (cutit ? 16 : 44) }}>{sfat ?? t('editare.pen.sfat')}</span>
    </div>
  );
}

/** Copierea în rețea (ADR 0061): patru pătrate, unul plin (originalul) și trei în contur (copiile). */
function IconaRetea(): ReactElement {
  return (
    <svg className="icona-aliniere" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <rect x="1.5" y="9" width="5.5" height="5.5" />
      <rect x="9" y="9" width="5.5" height="5.5" className="contur" />
      <rect x="1.5" y="1.5" width="5.5" height="5.5" className="contur" />
      <rect x="9" y="1.5" width="5.5" height="5.5" className="contur" />
    </svg>
  );
}

/**
 * Panoul copierii în rețea (ADR 0061), sub butonul lui din extensia barei: felul (rânduri și coloane, sau pe cerc), câmpurile,
 * motivul pentru care nu se poate (valorile, sau verdictul acțiunii: nicio selecție, doar citire, plafonul, prea departe) și
 * Copiază. Esc îl închide.
 */
/** Ce îi trebuie panoului pentru chenar (ADR 0187, felia 10.8↑b): opțiunile citite, câte forme sunt alese, calculul, verdictul. */
type PanouChenarProps = {
  readonly optiuni: OptiuniChenar | MotivFormularChenar;
  /** Guilloche-ul (felia 10.9↑c): opțiunile citite, sau câmpul greșit. */
  readonly optiuniGuilloche: OptiuniGuilloche | MotivFormularGuilloche;
  /** Numele formelor alese, în ordinea alegerii. */
  readonly alese: readonly string[];
  readonly stare: StareChenar;
  /** Verdictul piesei noi pe rezultatul de acum (doar citire, plafon), ținut minte de editare. */
  readonly verdict: CheieSimpla | null;
  readonly onFa: (forme: readonly FormaDoc[]) => void;
};

function PanouRetea({ form, onForm, foaie, curba, chenar, motivActiune, onCopiaza, onInchide }: {
  readonly form: FormularRetea;
  readonly chenar: PanouChenarProps;
  readonly onForm: (f: FormularRetea) => void;
  readonly foaie: { readonly latime: number; readonly inaltime: number };
  /** Pe curbă: ultima formă aleasă (ADR 0066). */
  readonly curba: string | null;
  readonly motivActiune: (r: Retea) => CheieSimpla | null;
  readonly onCopiaza: (r: Retea) => void;
  readonly onInchide: () => void;
}): ReactElement {
  const r = citesteRetea(form, foaie, curba);
  const radacina = useRef<HTMLDivElement | null>(null);
  useInFereastra(radacina);
  const eGuilloche = form.fel === 'guilloche';
  const eChenar = form.fel === 'chenar' || eGuilloche;
  // Chenarul și guilloche-ul: întâi câmpul greșit, apoi alegerea, apoi calculul (refuzul lui), apoi verdictul acțiunii.
  const ch = chenar.stare;
  const formeChenar = ch.fel === 'gata' && ch.rez.ok ? ch.rez.forme : null;
  const motivChenar = !eChenar ? null : eGuilloche && typeof chenar.optiuniGuilloche === 'string' ? t(`editare.retea.guilloche.camp.${chenar.optiuniGuilloche}` as CheieSimpla)
    : !eGuilloche && typeof chenar.optiuni === 'string' ? t(`editare.retea.chenar.camp.${chenar.optiuni}`)
    : !eGuilloche && (chenar.alese.length < 2 || chenar.alese.length > 3) ? t('editare.retea.chenar.motiv.alese')
      : ch.fel === 'eroare' ? t(eGuilloche ? 'editare.retea.guilloche.eroare' : 'editare.retea.chenar.eroare')
        : ch.fel === 'calcul' ? t(eGuilloche ? 'editare.retea.guilloche.calcul' : 'editare.retea.chenar.calcul')
          : !ch.rez.ok ? t(`editare.retea.${eGuilloche ? 'guilloche' : 'chenar'}.motiv.${ch.rez.motiv}` as CheieSimpla)
            : chenar.verdict ? t(chenar.verdict) : null;
  const motiv = eChenar ? motivChenar : typeof r === 'string' ? t(`editare.retea.motiv.${r}`) : (() => {
    const m = motivActiune(r);
    return m === 'motiv.nicio-selectie' ? t('editare.retea.nicio-selectie') : m ? t(m) : null;
  })();
  // Un rând de alegeri (butoane radio) al chenarului; cu `titluri`, fiecare buton își spune efectul în sfat.
  const alegere = <K extends 'formaChenar' | 'numarChenar' | 'parteChenar' | 'felGuilloche'>(k: K, eticheta: string, valori: readonly FormularRetea[K][], cheie: (v: FormularRetea[K]) => string, titluri: boolean): ReactElement => (
    <div className="fel-retea" role="radiogroup" aria-label={eticheta} data-retea-alegere={k}>
      {valori.map((v) => (
        <button key={v} type="button" role="radio" aria-checked={form[k] === v} aria-pressed={form[k] === v} data-retea-valoare={v}
          title={titluri ? t(`${cheie(v)}.titlu` as CheieSimpla) : undefined} onClick={() => { onForm({ ...form, [k]: v }); }}>
          {t(cheie(v) as CheieSimpla)}
        </button>
      ))}
    </div>
  );
  const camp = (k: 'coloane' | 'randuri' | 'spatiuX' | 'spatiuY' | 'numar' | 'centruX' | 'centruY' | 'unghi' | 'copiiCurba' | 'distantaCurba' | 'nChenar' | 'decalajChenar' | 'unghiChenar' | 'tolerantaChenar' | 'razaMareGuilloche' | 'rGuilloche' | 'dGuilloche' | 'straturiGuilloche' | 'pasDGuilloche' | 'rotireGuilloche' | 'nGuilloche' | 'unghiGuilloche' | 'scalaGuilloche' | 'rasucireGuilloche' | 'tolerantaGuilloche', eticheta: string, loc?: string): ReactElement => (
    <label className="camp-retea">
      <span>{eticheta}</span>
      <input value={form[k]} inputMode="decimal" placeholder={loc} data-retea={k} onChange={(e) => { onForm({ ...form, [k]: e.target.value }); }} />
    </label>
  );
  return (
    <div className="insula panou-retea" id="panou-retea" ref={radacina} role="group" aria-label={t('editare.retea')} data-testid="panou-retea"
      onKeyDown={(e) => {
        if (e.key !== 'Escape') return;
        e.preventDefault();
        e.stopPropagation();
        onInchide();
      }}>
      <div className="fel-retea" role="radiogroup" aria-label={t('editare.copiere')}>
        {(['grila', 'cerc', 'curba', 'chenar', 'guilloche'] as const).map((f) => (
          <button key={f} type="button" role="radio" aria-checked={form.fel === f} aria-pressed={form.fel === f} data-retea-fel={f}
            onClick={() => { onForm({ ...form, fel: f }); }}>
            {t(`editare.retea.${f}`)}
          </button>
        ))}
      </div>
      {form.fel === 'grila' ? (
        <div className="campuri-retea">
          {camp('coloane', t('editare.retea.coloane'))}
          {camp('randuri', t('editare.retea.randuri'))}
          {camp('spatiuX', t('editare.retea.spatiu-x'))}
          {camp('spatiuY', t('editare.retea.spatiu-y'))}
        </div>
      ) : form.fel === 'chenar' ? (
        <div className="campuri-retea" data-testid="campuri-chenar">
          {alegere('formaChenar', t('editare.retea.chenar.forma'), ['indoit', 'rigid'], (k) => `editare.retea.chenar.forma.${k}`, true)}
          {alegere('numarChenar', t('editare.retea.chenar.numar'), ['intins', 'latime', 'ales'], (k) => `editare.retea.chenar.numar.${k}`, true)}
          {form.numarChenar === 'ales' ? camp('nChenar', t('editare.retea.chenar.n')) : null}
          {alegere('parteChenar', t('editare.retea.chenar.parte'), ['afara', 'inauntru', 'centru'], (k) => `editare.retea.chenar.parte.${k}`, false)}
          {camp('decalajChenar', t('editare.retea.chenar.decalaj'))}
          {camp('unghiChenar', t('editare.retea.chenar.unghi'))}
          {camp('tolerantaChenar', t('editare.retea.chenar.toleranta'))}
          {chenar.alese.length >= 2 && chenar.alese.length <= 3 ? (
            <dl className="nota-retea alese-chenar" data-testid="alese-chenar">
              {chenar.alese.map((n, i) => (
                <div key={i} data-rol={i === chenar.alese.length - 1 ? 'contur' : i === 0 ? 'motiv' : 'colt'}>
                  <dt>{t(i === chenar.alese.length - 1 ? 'editare.retea.chenar.rol.contur' : i === 0 ? 'editare.retea.chenar.rol.motiv' : 'editare.retea.chenar.rol.colt')}</dt>
                  <dd>{n}</dd>
                </div>
              ))}
            </dl>
          ) : <p className="nota-retea">{t('editare.retea.chenar.ales')}</p>}
          {ch.fel === 'gata' && ch.rez.ok && 'motive' in ch.rez ? (
            <p className="nota-retea" data-testid="rezultat-chenar">
              {t('editare.retea.chenar.rezultat', { motive: String(ch.rez.motive), laturi: String(ch.rez.laturi), colturi: String(ch.rez.colturi) })}
            </p>
          ) : null}
        </div>
      ) : form.fel === 'guilloche' ? (
        <div className="campuri-retea" data-testid="campuri-guilloche">
          {alegere('felGuilloche', t('editare.retea.guilloche.fel'), ['hipo', 'epi', 'rozeta'], (k) => `editare.retea.guilloche.fel.${k}`, true)}
          {form.felGuilloche === 'rozeta' ? (<>
            {camp('nGuilloche', t('editare.retea.guilloche.n'))}
            {camp('unghiGuilloche', t('editare.retea.guilloche.unghi'))}
            {camp('scalaGuilloche', t('editare.retea.guilloche.scala'))}
            {camp('rasucireGuilloche', t('editare.retea.guilloche.rasucire'))}
          </>) : (<>
            {camp('razaMareGuilloche', t('editare.retea.guilloche.R'))}
            {camp('rGuilloche', t('editare.retea.guilloche.r'))}
            {camp('dGuilloche', t('editare.retea.guilloche.d'))}
            {camp('straturiGuilloche', t('editare.retea.guilloche.straturi'))}
            {camp('pasDGuilloche', t('editare.retea.guilloche.pas-d'))}
            {camp('rotireGuilloche', t('editare.retea.guilloche.rotire'))}
            {camp('tolerantaGuilloche', t('editare.retea.guilloche.toleranta'))}
          </>)}
          <p className="nota-retea">{t(form.felGuilloche === 'rozeta' ? 'editare.retea.guilloche.ales-rozeta' : 'editare.retea.guilloche.ales')}</p>
          {ch.fel === 'gata' && ch.rez.ok && 'cai' in ch.rez ? (
            <p className="nota-retea" data-testid="rezultat-guilloche">
              {t(ch.rez.decupat ? 'editare.retea.guilloche.rezultat-decupat' : 'editare.retea.guilloche.rezultat', { cai: String(ch.rez.cai) })}
            </p>
          ) : null}
        </div>
      ) : form.fel === 'curba' ? (
        <div className="campuri-retea">
          {camp('copiiCurba', t('editare.retea.copii-curba'))}
          <label className="bifa-retea">
            <input type="checkbox" checked={form.roteste} data-retea="roteste" onChange={(e) => { onForm({ ...form, roteste: e.target.checked }); }} />
            <span>{t('editare.retea.roteste-curba')}</span>
          </label>
          {/* Poziția față de curbă (ADR 0074 §3): pe ea (centrul), la stânga sau la dreapta mersului, și distanța. */}
          <div className="fel-retea" role="radiogroup" aria-label={t('editare.retea.pozitie-curba')}>
            {(['centru', 'stanga', 'dreapta'] as const).map((k) => (
              <button key={k} type="button" role="radio" aria-checked={form.pozitieCurba === k} aria-pressed={form.pozitieCurba === k} data-retea-pozitie={k}
                title={t(`editare.retea.pozitie-curba.${k}.titlu`)} onClick={() => { onForm({ ...form, pozitieCurba: k }); }}>
                {t(`editare.retea.pozitie-curba.${k}`)}
              </button>
            ))}
          </div>
          {camp('distantaCurba', t(form.pozitieCurba === 'centru' ? 'editare.retea.distanta-centru' : 'editare.retea.distanta-curba'))}
          <p className="nota-retea">{t('editare.retea.curba-ales')}</p>
        </div>
      ) : (
        <div className="campuri-retea">
          {camp('numar', t('editare.retea.numar'))}
          {camp('unghi', t('editare.retea.unghi'))}
          {camp('centruX', t('editare.retea.centru-x'), textNumar(foaie.latime / 2, true))}
          {camp('centruY', t('editare.retea.centru-y'), textNumar(foaie.inaltime / 2, true))}
          <label className="bifa-retea">
            <input type="checkbox" checked={form.roteste} data-retea="roteste" onChange={(e) => { onForm({ ...form, roteste: e.target.checked }); }} />
            <span>{t('editare.retea.roteste')}</span>
          </label>
        </div>
      )}
      {motiv ? <p className="motiv-retea" role="status" data-testid="motiv-retea">{motiv}</p> : null}
      <div className="butoane-retea">
        {eChenar ? (
          // Două butoane, fiecare cu numele scris literal: catalogul utilizării (ADR 0262) citește doar atribute literale.
          eGuilloche ? (
            <button type="button" className="principal" data-retea="guilloche" disabled={motiv !== null || formeChenar === null}
              onClick={() => { if (formeChenar) chenar.onFa(formeChenar); }}>
              {t('editare.retea.guilloche.fa')}
            </button>
          ) : (
            <button type="button" className="principal" data-retea="chenar" disabled={motiv !== null || formeChenar === null}
              onClick={() => { if (formeChenar) chenar.onFa(formeChenar); }}>
              {t('editare.retea.chenar.fa')}
            </button>
          )
        ) : (
          <button type="button" className="principal" data-retea="copiaza" disabled={motiv !== null || typeof r === 'string'}
            onClick={() => { if (typeof r !== 'string') onCopiaza(r); }}>
            {t('editare.retea.copiaza')}
          </button>
        )}
        <button type="button" data-retea="inchide" onClick={onInchide}>{t('editare.retea.inchide')}</button>
      </div>
    </div>
  );
}

/**
 * Panoul offsetului (ADR 0064): distanța, sensul (spre exterior / spre interior), motivul pentru care nu se poate (calculul,
 * apoi verdictul acțiunii `document.deseneaza`), câte forme deschise se sar, Aplică și Închide. Cât calculul nu e încă adus,
 * o notă; dacă nu vine, se spune. Esc îl închide.
 */
function PanouOffset({ form, onForm, rez, motivActiune, onAplica, onInchide }: {
  readonly form: FormularOffset;
  readonly onForm: (f: FormularOffset) => void;
  readonly rez: ReturnType<ModulOffset['offsetSelectie']> | 'distanta' | 'limita' | 'eroare' | null;
  readonly motivActiune: (f: readonly FormaNoua[]) => CheieSimpla | null;
  readonly onAplica: (f: readonly FormaNoua[]) => void;
  readonly onInchide: () => void;
}): ReactElement {
  const gata = rez !== null && rez !== 'eroare' && typeof rez !== 'string' ? rez : null;
  const radacina = useRef<HTMLDivElement | null>(null);
  useInFereastra(radacina);
  const motiv = rez === null ? t('editare.offset.incarca') : rez === 'eroare' ? t('editare.offset.neincarcat')
    : typeof rez === 'string' ? t(`editare.offset.motiv.${rez}`) : (() => {
      const m = motivActiune(rez.forme);
      return m === 'motiv.nimic-ales' ? t('editare.offset.motiv.nimic') : m ? t(m) : null;
    })();
  return (
    <div className="insula panou-retea panou-offset" id="panou-offset" ref={radacina} role="group" aria-label={t('editare.offset.sectiune')} data-testid="panou-offset"
      onKeyDown={(e) => {
        if (e.key !== 'Escape') return;
        e.preventDefault();
        e.stopPropagation();
        onInchide();
      }}>
      <div className="fel-retea" role="radiogroup" aria-label={t('editare.offset.sectiune')}>
        {(['exterior', 'interior'] as const).map((k) => (
          <button key={k} type="button" role="radio" aria-checked={form.sens === k} aria-pressed={form.sens === k} data-offset-sens={k}
            onClick={() => { onForm({ ...form, sens: k }); }}>
            {t(`editare.offset.${k}`)}
          </button>
        ))}
      </div>
      <div className="campuri-retea">
        <label className="camp-retea">
          <span>{t('editare.offset.distanta')}</span>
          <input value={form.distanta} inputMode="decimal" data-offset="distanta" onChange={(e) => { onForm({ ...form, distanta: e.target.value }); }} />
        </label>
      </div>
      {/* Căile deschise (ADR 0186): o cale paralelă pe stânga sau pe dreapta mersului, sau banda din jurul ei (implicit). */}
      <div className="fel-retea" role="radiogroup" aria-label={t('editare.offset.deschise')} title={t('editare.offset.deschise.titlu')}>
        {(['stanga', 'dreapta', 'banda'] as const).map((k) => (
          <button key={k} type="button" role="radio" aria-checked={form.deschise === k} aria-pressed={form.deschise === k} data-offset-deschise={k}
            title={t(`editare.offset.deschise.${k}.titlu`)} onClick={() => { onForm({ ...form, deschise: k }); }}>
            {t(`editare.offset.deschise.${k}`)}
          </button>
        ))}
      </div>
      {/* Colțurile (ADR 0074 §2, ADR 0186): implicit ca la original; rotunjite cu raza egală cu distanța; ascuțite, cu limita. */}
      <div className="fel-retea" role="radiogroup" aria-label={t('editare.offset.colturi')}>
        {(['ca-originalul', 'rotunjite', 'ascutite'] as const).map((k) => (
          <button key={k} type="button" role="radio" aria-checked={form.colturi === k} aria-pressed={form.colturi === k} data-offset-colturi={k}
            title={t(`editare.offset.colturi.${k}.titlu`)} onClick={() => { onForm({ ...form, colturi: k }); }}>
            {t(`editare.offset.colturi.${k}`)}
          </button>
        ))}
      </div>
      {form.colturi === 'ascutite' ? (
        <div className="campuri-retea">
          <label className="camp-retea" title={t('editare.offset.limita.titlu')}>
            <span>{t('editare.offset.limita')}</span>
            <input value={form.limita} inputMode="decimal" data-offset="limita" onChange={(e) => { onForm({ ...form, limita: e.target.value }); }} />
          </label>
        </div>
      ) : null}
      {gata && gata.sarite > 0 ? <p className="motiv-retea" data-testid="offset-sarite">{t('editare.offset.sarite', { n: String(gata.sarite) })}</p> : null}
      {motiv ? <p className="motiv-retea" role="status" data-testid="motiv-offset">{motiv}</p> : null}
      <div className="butoane-retea">
        <button type="button" className="principal" data-offset="aplica" disabled={motiv !== null || !gata}
          onClick={() => { if (gata) onAplica(gata.forme); }}>
          {t('editare.offset.aplica')}
        </button>
        <button type="button" data-offset="inchide" onClick={onInchide}>{t('editare.retea.inchide')}</button>
      </div>
    </div>
  );
}

/**
 * Panoul înclinării (ADR 0065): unghiul pe orizontală și pe verticală (grade, cel mult 75°), bifa care face arcele curbe (ADR
 * 0078; doar când selecția are arce: `arce` null altfel), motivul pentru care nu se poate (selecția, unghiurile, verdictul
 * modelului: arcele, piesa împărțită), Înclină și Închide. Esc îl închide.
 */
function PanouInclinare({ form, onForm, arce, onArce, motiv, onAplica, onInchide }: {
  readonly form: FormularInclinare;
  readonly onForm: (f: FormularInclinare) => void;
  readonly arce: boolean | null;
  readonly onArce: (da: boolean) => void;
  readonly motiv: string | null;
  readonly onAplica: () => void;
  readonly onInchide: () => void;
}): ReactElement {
  const radacina = useRef<HTMLDivElement | null>(null);
  useInFereastra(radacina);
  const camp = (k: 'x' | 'y', eticheta: string): ReactElement => (
    <label className="camp-retea">
      <span>{eticheta}</span>
      <input value={form[k]} inputMode="decimal" data-inclinare={k} onChange={(e) => { onForm({ ...form, [k]: e.target.value }); }} />
    </label>
  );
  return (
    <div className="insula panou-retea panou-inclinare" id="panou-inclinare" ref={radacina} role="group" aria-label={t('editare.inclinare')} data-testid="panou-inclinare"
      onKeyDown={(e) => {
        if (e.key !== 'Escape') return;
        e.preventDefault();
        e.stopPropagation();
        // În Clasic, panoul stă în fila Unealta: după Escape, focusul trece pe fila aleasă, nu cade pe pagină (felia 28.1↑v-6).
        const file = radacina.current?.closest<HTMLElement>('[data-fila]') ?? null;
        onInchide();
        if (file) requestAnimationFrame(() => { file.querySelector<HTMLElement>('[data-fila-dreapta][aria-selected="true"]')?.focus(); });
      }}>
      <div className="campuri-retea">
        {camp('x', t('editare.inclinare.x'))}
        {camp('y', t('editare.inclinare.y'))}
      </div>
      {arce !== null ? (
        <label className="bifa-retea" title={t('editare.inclinare.arce.titlu')}>
          <input type="checkbox" checked={arce} data-inclinare="arce" onChange={(e) => { onArce(e.target.checked); }} />
          <span>{t('editare.inclinare.arce')}</span>
        </label>
      ) : null}
      {motiv ? <p className="motiv-retea" role="status" data-testid="motiv-inclinare">{motiv}</p> : null}
      <div className="butoane-retea">
        <button type="button" className="principal" data-inclinare="aplica" disabled={motiv !== null} onClick={onAplica}>{t('editare.inclinare.aplica')}</button>
        <button type="button" data-inclinare="inchide" onClick={onInchide}>{t('editare.retea.inchide')}</button>
      </div>
    </div>
  );
}

/** Booleanul (ADR 0067): două pătrate suprapuse; plină, partea care rămâne (toată, prima fără a doua, cea comună). */
function IconaBoolean({ fel }: { readonly fel: 'uneste' | 'scade' | 'intersecteaza' }): ReactElement {
  const plin: Record<typeof fel, string> = {
    uneste: 'M2 2 H10 V6 H14 V14 H6 V10 H2 Z',
    scade: 'M2 2 H10 V6 H6 V10 H2 Z',
    intersecteaza: 'M6 6 H10 V10 H6 Z',
  };
  return (
    <svg className="icona-aliniere" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <path d={plin[fel]} />
      <rect x="2" y="2" width="8" height="8" className="contur" />
      <rect x="6" y="6" width="8" height="8" className="contur" />
    </svg>
  );
}

/** Legarea căilor (ADR 0182): două căi care se întâlnesc într-un nod plin, cu capetele libere goale. */
function IconaLegare(): ReactElement {
  return (
    <svg className="icona-aliniere" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M2.5 13 L8 8.5 L13.5 3" className="contur" />
      <circle cx="8" cy="8.5" r="2.2" />
      <circle cx="2.5" cy="13" r="1.3" className="contur" />
      <circle cx="13.5" cy="3" r="1.3" className="contur" />
    </svg>
  );
}

/** Săgeata îngustă de lângă un buton: deschide opțiunile lui. */
function IconaSageata(): ReactElement {
  return (
    <svg className="icona-aliniere" width="8" height="16" viewBox="0 0 8 16" aria-hidden="true">
      <path d="M1 6.5 L4 9.5 L7 6.5" className="contur" />
    </svg>
  );
}

/** Alinierea ca bloc (ADR 0150): marginea foii și cadrul punctat al formelor alese, lipit de ea, cu formele înăuntru. */
function IconaBloc(): ReactElement {
  return (
    <svg className="icona-aliniere" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <line x1="1.5" y1="1" x2="1.5" y2="15" className="contur" />
      <rect x="3" y="3" width="11" height="10" className="contur" strokeDasharray="1.6 1.4" />
      <rect x="4.5" y="4.5" width="4" height="4" />
      <rect x="9.5" y="8" width="3" height="3.5" />
    </svg>
  );
}

/** Gruparea (ADR 0130): cadrul plin al grupului, cu cele două forme strânse înăuntru. */
function IconaGrupare(): ReactElement {
  return (
    <svg className="icona-aliniere" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <rect x="1.5" y="1.5" width="13" height="13" className="contur" />
      <rect x="4" y="4" width="5" height="5" />
      <rect x="7.5" y="7.5" width="4.5" height="4.5" />
    </svg>
  );
}

/** Degruparea (ADR 0103): cadrul punctat al grupului și cele două forme din el, despărțite. */
function IconaDegrupare(): ReactElement {
  return (
    <svg className="icona-aliniere" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <rect x="1.5" y="1.5" width="13" height="13" className="contur" strokeDasharray="1.6 1.4" />
      <rect x="3.5" y="3.5" width="5" height="5" />
      <rect x="9.5" y="8.5" width="3.5" height="4.5" />
    </svg>
  );
}

/** Înclinarea (ADR 0065): un pătrat punctat și paralelogramul lui, înclinat. */
function IconaInclinare(): ReactElement {
  return (
    <svg className="icona-aliniere" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <rect x="2" y="4" width="8" height="8" className="contur" strokeDasharray="1.6 1.4" />
      <polygon points="6,4 14,4 10,12 2,12" className="contur" />
    </svg>
  );
}

/** Offsetul (ADR 0064): forma plină și conturul ei paralel, punctat, în jur. */
function IconaOffset(): ReactElement {
  return (
    <svg className="icona-aliniere" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <rect x="5" y="5" width="6" height="6" rx="0.5" />
      <rect x="1.8" y="1.8" width="12.4" height="12.4" rx="3.2" className="contur" strokeDasharray="2 1.5" />
    </svg>
  );
}

/** Tăierea vectorilor (ADR 0180): o foarfecă. */
function IconaTaiere(): ReactElement {
  return (
    <svg className="icona-aliniere" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="4" cy="12" r="2.2" className="contur" />
      <circle cx="12" cy="12" r="2.2" className="contur" />
      <path d="M5.6 10.4 12 1.5M10.4 10.4 4 1.5" className="contur" />
    </svg>
  );
}

/** Cadrul panoului Taie (ADR 0180 §3), ca panourile vecine: sub butonul lui, ținut în fereastră; Esc îl închide. */
function CadruTaiere({ onInchide, children }: { readonly onInchide: () => void; readonly children: ReactNode }): ReactElement {
  const radacina = useRef<HTMLDivElement | null>(null);
  useInFereastra(radacina);
  return (
    <div className="insula panou-retea panou-taiere" id="panou-taiere" ref={radacina} role="group" aria-label={t('editare.taiere.sectiune')}
      data-testid="panou-taiere" onKeyDown={(e) => {
        if (e.key !== 'Escape') return;
        e.preventDefault();
        e.stopPropagation();
        onInchide();
      }}>
      {children}
    </div>
  );
}

/** Conversia vectorilor (ADR 0180 §8, §10): un poligon care devine cerc. */
function IconaConversie(): ReactElement {
  return (
    <svg className="icona-aliniere" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M7 8 5.5 10.6h-3L1 8l1.5-2.6h3z" className="contur" />
      <path d="M8.2 6.6 9.6 8l-1.4 1.4" className="contur" />
      <circle cx="12.4" cy="8" r="2.6" className="contur" />
    </svg>
  );
}

/** Cadrul panoului Convertește (ADR 0180 §8, §10), ca panourile vecine: sub butonul lui, ținut în fereastră; Esc îl închide. */
function CadruConversie({ onInchide, children }: { readonly onInchide: () => void; readonly children: ReactNode }): ReactElement {
  const radacina = useRef<HTMLDivElement | null>(null);
  useInFereastra(radacina);
  return (
    <div className="insula panou-retea panou-taiere" id="panou-conversie" ref={radacina} role="group" aria-label={t('editare.conversie.sectiune')}
      data-testid="panou-conversie" onKeyDown={(e) => {
        if (e.key !== 'Escape') return;
        e.preventDefault();
        e.stopPropagation();
        onInchide();
      }}>
      {children}
    </div>
  );
}

/** Verificarea vectorilor (ADR 0124): o curbă cu un nod încercuit, ca locurile de pe pânză. */
function IconaVerificare(): ReactElement {
  return (
    <svg className="icona-aliniere" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M1.5 12C4 4 8 4 9.5 8S13 12 14.5 5" className="contur" />
      <circle cx="9.5" cy="8" r="3.2" className="contur" />
    </svg>
  );
}

/**
 * Cadrul panoului verificării (ADR 0124 §7), ca panourile vecine: sub butonul lui, ținut în fereastră; conținutul vine la
 * cerere. Esc îl închide.
 */
function CadruVerificare({ onInchide, children }: { readonly onInchide: () => void; readonly children: ReactNode }): ReactElement {
  const radacina = useRef<HTMLDivElement | null>(null);
  useInFereastra(radacina);
  return (
    <div className="insula panou-retea panou-verificare" id="panou-verificare" ref={radacina} role="group" aria-label={t('editare.verificare.sectiune')}
      data-testid="panou-verificare" onKeyDown={(e) => {
        if (e.key !== 'Escape') return;
        e.preventDefault();
        e.stopPropagation();
        onInchide();
      }}>
      {children}
    </div>
  );
}

/** Oglindirea (ADR 0054): două figuri, una plină și una în contur, de o parte și de alta a axei punctate. */
function IconaOglinda({ directie }: { readonly directie: 'orizontal' | 'vertical' }): ReactElement {
  return (
    <svg className="icona-aliniere" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <g transform={directie === 'vertical' ? 'rotate(90 8 8)' : undefined}>
        <polygon points="1.5,13 6.5,3 6.5,13" />
        <polygon points="14.5,13 9.5,3 9.5,13" className="contur" />
        <line x1="8" y1="1" x2="8" y2="15" className="contur" strokeDasharray="1.6 1.4" />
      </g>
    </svg>
  );
}

/** Cursorul deasupra fiecărui mâner (pânza îl primește cât mausul stă pe el). */
const CURSOR_MANER: Record<Maner | 'rotire', string> = {
  nv: 'nwse-resize', se: 'nwse-resize', ne: 'nesw-resize', sv: 'nesw-resize', n: 'ns-resize', s: 'ns-resize', e: 'ew-resize', v: 'ew-resize', rotire: 'grab',
};

/**
 * Mânerele selecției (ADR 0052): 8 de scalare și unul de rotire deasupra cutiei. Sunt doar desen (`pointer-events: none`):
 * lovitura se decide geometric (`manerLovit`), într-un ascultător pus înaintea pânzei, și doar pentru butonul stâng fără
 * Space; rotița, butonul din mijloc și Space ajung la pânză ca înainte, oriunde ar fi mânerele. Cât se trage, conturul
 * cutiei transformate și mărimea (sau unghiul); la eliberare, acțiunea `document.transforma`; Escape renunță. Un refuz
 * (o scalare care n-ar mai fi exactă) se spune deasupra cutiei, cu motivul. Cât e apăsată pânza în altă parte (mutarea,
 * panoramarea), mânerele se ascund: n-ar urma forma.
 */
function Manere({ cutie: c, vedere: v, doc, indexFoaie, selectie, aplica, lipire, onLinii, ancora: ancoraData, onAncora, onTine, colturi: felColturi, altFix, onPrevizualizare, spuneRefuz: setMotiv }: {
  /** Refuzul unui gest (felia 28.1↑n): stă în zona „mesaj” a editării, nu sub cutie; `null` scoate doar un refuz. */
  readonly spuneRefuz: (text: string | null) => void;
  readonly cutie: Cutie; readonly vedere: Vedere; readonly doc: Document; readonly indexFoaie: number; readonly selectie: readonly string[];
  /** Acțiunea `document.transforma`, cu rezultatul ei: un refuz al ușii documentului (schema) se spune ca unul al scalării. */
  readonly aplica: (t: Transformare) => RezultatActiune;
  /** Lipirea mânerului tras (ADR 0055), după Alt ținut (care o inversează): null = mânerul merge liber. */
  readonly lipire: (alt: boolean) => LipirePunct | null;
  readonly onLinii: (l: readonly LinieGhid[]) => void;
  /** Ancora transformării (ADR 0240 §A): rotirea e în jurul ei, Alt scalează față de ea; null = centrul cutiei. */
  readonly ancora: Punct | null;
  /** Ancora trasă de mână (punctul foii), sau `null` (dublu clic pe țintă): înapoi în punctul ales în selector. */
  readonly onAncora: (p: Punct | null) => void;
  /** După o transformare în jurul ei, ancora rămâne pe loc (punctul foii de dinainte). */
  readonly onTine: (p: Punct) => void;
  /** Colțurile rotunjite la scalare (ADR 0240 §F.28); lipsă = raza rămâne la întindere. */
  readonly colturi: 'pastreaza' | 'scaleaza' | undefined;
  /** Ce ține fix Alt, și rotirea (ADR 0240 §B.17): ancora sau centrul cutiei. */
  readonly altFix: AltFix;
  /**
   * Previzualizarea vie (felia 10.4↑j): documentul cum ar arăta cu gestul de acum, sau null (niciun gest, gestul refuzat, ori
   * setarea oprită: atunci nu se cheamă deloc cu un document).
   */
  readonly onPrevizualizare: ((d: Document | null) => void) | null;
}): ReactElement {
  const ex = (x: number): number => v.tx + x * v.scara;
  const ey = (y: number): number => v.ty - y * v.scara;
  const cx = (c.minX + c.maxX) / 2, cy = (c.minY + c.maxY) / 2;
  const ancora = ancoraData ?? { x: cx, y: cy };
  // Punctul fix al lui Alt și al rotirii: ancora, sau centrul cutiei cu opțiunea lui (ADR 0240 §B.17).
  const fixAlt = fixulLuiAlt(c, ancora, altFix);
  const [gest, setGest] = useState<{ readonly m: Maner | 'rotire'; readonly t: TransformareManer; readonly taste: Taste } | null>(null);
  // Ținta ancorei cât e trasă (ADR 0240 §A.3), lipită.
  const [tinta, setTinta] = useState<Punct | null>(null);
  const [ascunse, setAscunse] = useState(false);
  const radacina = useRef<HTMLDivElement | null>(null);
  const vazute = manereVazute((c.maxX - c.minX) * v.scara, (c.maxY - c.minY) * v.scara);
  // Ținta se arată (și se apucă) doar cât se arată și mânerele.
  const arataAncora = vazute.length > 0;
  const acum = useRef({ c, v, doc, indexFoaie, selectie, aplica, lipire, onLinii, ancora, arataAncora, onAncora, onTine, felColturi, fixAlt });
  acum.current = { c, v, doc, indexFoaie, selectie, aplica, lipire, onLinii, ancora, arataAncora, onAncora, onTine, felColturi, fixAlt };
  // Refuzul unui gest rămâne în zona „mesaj” până la următoarea apăsare sau până se schimbă selecția (le face zona).
  // Ce schimbă scalarea formelor alese (ADR 0240 §F): cercul devine elipsă, arcele curbe, colțurile după felul ales, textul
  // vectori; eticheta o spune cât se trage.
  const forme = useMemo(() => formeScalate(doc, indexFoaie, selectie), [doc, indexFoaie, selectie]);
  // Previzualizarea vie (felia 10.4↑j): documentul cum ar arăta cu gestul de acum, cel mult o dată pe cadru. Un gest fără
  // efect sau refuzat nu dă nimic; la capătul gestului (eliberare, Escape) și la plecarea mânerelor, previzualizarea pleacă.
  useEffect(() => {
    if (!onPrevizualizare) return undefined;
    if (!gest) {
      onPrevizualizare(null);
      return undefined;
    }
    const tm = gest.t;
    const cadru = requestAnimationFrame(() => {
      if (tm.fel === 'rotire' ? tm.unghi === 0 : tm.sx === 1 && tm.sy === 1) {
        onPrevizualizare(null);
        return;
      }
      const r = transforma(doc, indexFoaie, selectie, tm.fel === 'scalare' && felColturi ? { ...tm, colturi: felColturi } : tm);
      onPrevizualizare(r.ok ? documentTransformat(doc, indexFoaie, r) : null);
    });
    return () => { cancelAnimationFrame(cadru); };
  }, [gest, doc, indexFoaie, selectie, felColturi, onPrevizualizare]);
  useEffect(() => () => { onPrevizualizare?.(null); }, [onPrevizualizare]);
  useEffect(() => {
    const el = radacina.current;
    const panza = el?.closest('.panza-cutie')?.querySelector<HTMLCanvasElement>('canvas.panza');
    if (!el || !panza) return undefined;
    let spatiu = false;
    // Gestul de acum, cu ultimul punct al cursorului: o tastă apăsată cu mausul pe loc schimbă previzualizarea (ADR 0240).
    let g: { readonly m: Maner | 'rotire'; readonly start: Punct; readonly ecran: Punct; readonly id: number; ultim: Punct } | null = null;
    // Ținta ancorei trasă (ADR 0240 §A.3): apăsarea, locul ancorei la apăsare.
    let ga: { readonly start: Punct; readonly de: Punct; readonly ecran: Punct; readonly id: number } | null = null;
    let apasata: number | null = null;
    // La mânere, Alt înseamnă „față de ancoră”: lipirea urmează doar butonul Lipire (ADR 0240, răspunsul 2a).
    const calcul = (x: { readonly m: Maner | 'rotire'; readonly start: Punct }, q: Punct, taste: Taste) =>
      transformareManerLipita(acum.current.c, x.m, x.start, q, taste, acum.current.lipire(false), acum.current.fixAlt);
    // Ancora trasă urmează deplasarea cursorului față de apăsare; se lipește de cele 9 puncte ale cutiei și de ținte (Alt
    // inversează lipirea: aici n-are alt sens).
    const ancoraTrasa = (x: { readonly start: Punct; readonly de: Punct }, e: { clientX: number; clientY: number; altKey: boolean }) => {
      const { c: k, v: w, lipire: lip } = acum.current, q = laFoaie(e);
      return ancoraLipita(k, { x: x.de.x + q.x - x.start.x, y: x.de.y + q.y - x.start.y }, lip(e.altKey), TOLERANTA_LIPIRE_PX / w.scara);
    };
    const local = (e: { clientX: number; clientY: number }): Punct => {
      const r = el.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const laFoaie = (e: { clientX: number; clientY: number }): Punct => {
      const { v: w } = acum.current;
      const p = local(e);
      return { x: (p.x - w.tx) / w.scara, y: (w.ty - p.y) / w.scara };
    };
    const peAncora = (p: Punct): boolean => acum.current.arataAncora && ancoraLovita(acum.current.ancora, acum.current.v, p.x, p.y);
    const apasa = (e: PointerEvent): void => {
      if (e.target !== panza) return;
      const p = local(e);
      // Mânerele întâi (și când ancora stă pe unul), apoi ținta ancorei.
      const m = e.button === 0 && !spatiu ? manerLovit(acum.current.c, acum.current.v, p.x, p.y) : null;
      const a = !m && e.button === 0 && !spatiu && peAncora(p);
      if (!m && !a) {
        apasata = e.pointerId;
        setAscunse(true);
        return;
      }
      // Apăsarea e a mânerului sau a ancorei: pânza n-o mai primește (nici alegerea, nici mutarea).
      e.preventDefault();
      e.stopPropagation();
      panza.setPointerCapture(e.pointerId);
      const start = laFoaie(e);
      setMotiv(null);
      if (!m) {
        ga = { start, de: acum.current.ancora, ecran: { x: e.clientX, y: e.clientY }, id: e.pointerId };
        return;
      }
      g = { m, start, ecran: { x: e.clientX, y: e.clientY }, id: e.pointerId, ultim: start };
      setGest({ m, t: transformareManer(acum.current.c, m, start, start, tasteDin(e), {}, acum.current.fixAlt), taste: tasteDin(e) });
    };
    const misca = (e: PointerEvent): void => {
      if (ga) {
        if (e.pointerId !== ga.id) return;
        const r = ancoraTrasa(ga, e);
        setTinta(r.punct);
        acum.current.onLinii(r.linii);
        return;
      }
      if (g) {
        if (e.pointerId !== g.id) return;
        g.ultim = laFoaie(e);
        const r = calcul(g, g.ultim, tasteDin(e));
        setGest({ m: g.m, t: r.t, taste: tasteDin(e) });
        acum.current.onLinii(r.linii);
        return;
      }
      if (apasata !== null) return;
      const p = local(e);
      const m = e.target === panza && !spatiu ? manerLovit(acum.current.c, acum.current.v, p.x, p.y) : null;
      panza.style.cursor = m ? CURSOR_MANER[m] : e.target === panza && !spatiu && peAncora(p) ? 'move' : '';
    };
    const elibereaza = (e: PointerEvent): void => {
      if (apasata === e.pointerId) {
        apasata = null;
        setAscunse(false);
      }
      if (ga && e.pointerId === ga.id) {
        const x = ga;
        ga = null;
        setTinta(null);
        acum.current.onLinii([]);
        // Un clic pe țintă (sub 3 px) n-o mută.
        if (Math.hypot(e.clientX - x.ecran.x, e.clientY - x.ecran.y) >= MINIM_DESEN_PX) acum.current.onAncora(ancoraTrasa(x, e).punct);
        return;
      }
      if (!g || e.pointerId !== g.id) return;
      const s = g;
      g = null;
      setGest(null);
      const { doc: d, indexFoaie: k, selectie: alese, aplica: ap, onLinii: linii, ancora: a, onTine, fixAlt: f } = acum.current;
      linii([]);
      // Un clic (sub 3 px de tragere) nu e o transformare.
      if (Math.hypot(e.clientX - s.ecran.x, e.clientY - s.ecran.y) < MINIM_DESEN_PX) return;
      const taste = tasteDin(e);
      const tm = calcul(s, laFoaie(e), taste).t;
      if (tm.fel === 'rotire' ? tm.unghi === 0 : tm.sx === 1 && tm.sy === 1) return;
      const fc = acum.current.felColturi;
      const tr: Transformare = tm.fel === 'scalare' && fc ? { ...tm, colturi: fc } : tm;
      const r = transforma(d, k, alese, tr);
      if (!r.ok) {
        setMotiv(t(`editare.transformare.${r.motiv}`));
        return;
      }
      // Și refuzul ușii documentului (schema: o rază, o latură, un loc peste plafon), nu doar al scalării: altfel cutia
      // revenea fără niciun motiv (DXF-ul owner-ului, 28.10).
      const rez = ap(tr);
      if (!rez.ok) setMotiv(t(rez.motiv));
      // În jurul ancorei (rotirea, Alt), ancora rămâne pe loc (ADR 0240 §A.4); în jurul centrului cutiei (opțiunea lui Alt,
      // §B.17), merge cu selecția.
      else if ((tr.fel === 'rotire' || taste.alt) && f.x === a.x && f.y === a.y) onTine(a);
    };
    const anuleaza = (): void => {
      g = null;
      ga = null;
      apasata = null;
      setGest(null);
      setTinta(null);
      setAscunse(false);
      acum.current.onLinii([]);
    };
    // Dublu clic pe țintă: ancora înapoi în punctul ales în selector (ADR 0240 §A.3).
    const dublu = (e: MouseEvent): void => {
      if (e.target !== panza || !peAncora(local(e))) return;
      e.preventDefault();
      e.stopPropagation();
      acum.current.onAncora(null);
    };
    const tasta = (e: KeyboardEvent): void => {
      if (e.code === 'Space') spatiu = e.type === 'keydown';
      if (e.type === 'keydown' && e.key === 'Escape' && (g || ga)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        anuleaza();
        return;
      }
      // Shift, Ctrl (⌘) și Alt schimbă gestul și cu mausul pe loc (ADR 0240); Alt nu ajunge la meniul browserului.
      if (!g || !['Shift', 'Control', 'Meta', 'Alt'].includes(e.key)) return;
      if (e.key === 'Alt') e.preventDefault();
      const r = calcul(g, g.ultim, tasteDin(e));
      setGest({ m: g.m, t: r.t, taste: tasteDin(e) });
      acum.current.onLinii(r.linii);
    };
    const uita = (): void => { spatiu = false; };
    window.addEventListener('pointerdown', apasa, true);
    window.addEventListener('pointermove', misca, true);
    window.addEventListener('pointerup', elibereaza, true);
    window.addEventListener('pointercancel', anuleaza, true);
    window.addEventListener('keydown', tasta, true);
    window.addEventListener('keyup', tasta, true);
    window.addEventListener('dblclick', dublu, true);
    window.addEventListener('blur', uita);
    return () => {
      window.removeEventListener('pointerdown', apasa, true);
      window.removeEventListener('pointermove', misca, true);
      window.removeEventListener('pointerup', elibereaza, true);
      window.removeEventListener('pointercancel', anuleaza, true);
      window.removeEventListener('keydown', tasta, true);
      window.removeEventListener('keyup', tasta, true);
      window.removeEventListener('dblclick', dublu, true);
      window.removeEventListener('blur', uita);
      panza.style.cursor = '';
    };
  }, []);
  // Conturul cutiei transformate, cât se trage.
  const colturi = (['sv', 'se', 'ne', 'nv'] as const).map((m) => {
    const q = punctManer(c, m);
    const tr = gest?.t;
    if (!tr) return q;
    if (tr.fel === 'rotire') {
      const co = Math.cos((tr.unghi * Math.PI) / 180), si = Math.sin((tr.unghi * Math.PI) / 180), o = tr.centru;
      return { x: o.x + co * (q.x - o.x) - si * (q.y - o.y), y: o.y + si * (q.x - o.x) + co * (q.y - o.y) };
    }
    return { x: tr.ancora.x + (q.x - tr.ancora.x) * tr.sx, y: tr.ancora.y + (q.y - tr.ancora.y) * tr.sy };
  });
  const mm = (x: number): string => textNumar(Math.round(x * 100) / 100, true);
  const inCentru = fixAlt.x === cx && fixAlt.y === cy;
  // Eticheta spune și ce fac tastele (ADR 0240 §E): proporția, punctul fix, cercul care devine elipsă.
  const eticheta = gest
    ? gest.t.fel === 'rotire'
      ? `${textNumar(gest.t.unghi, true)}° · ${t(inCentru ? 'editare.mod.rotire.centru' : 'editare.mod.rotire.ancora')}`
      : (() => {
        const mod = modManer(c, gest.m === 'rotire' ? 'e' : gest.m, gest.taste, fixAlt);
        const neuniform = gest.t.sx !== gest.t.sy;
        // Colțurile: raza rămâne la întindere (implicit) sau mereu; cu „Colțuri: se scalează”, întinse devin curbe.
        const nota = !forme.colturi ? null
          : neuniform ? (felColturi === 'scaleaza' ? 'editare.mod.colturi.curbe' : 'editare.mod.colturi.raza')
            : felColturi === 'pastreaza' ? 'editare.mod.colturi.raza' : null;
        return [
          `${mm((c.maxX - c.minX) * gest.t.sx)} × ${mm((c.maxY - c.minY) * gest.t.sy)} mm`,
          t(`editare.mod.${mod.proportie}`), t(`editare.mod.fix.${mod.fix}`),
          ...(mod.peLinie ? [t('editare.mod.pe-linie')] : []),
          ...(forme.cerc && neuniform ? [t('editare.mod.elipsa')] : []),
          ...(forme.arce && neuniform ? [t('editare.mod.arce')] : []),
          ...(nota ? [t(nota)] : []),
          ...(forme.text && neuniform ? [t('editare.mod.text')] : []),
          ...(forme.rotite && neuniform ? [t('editare.mod.rotite')] : []),
        ].join(' · ');
      })()
    : null;
  const fix = gest ? (gest.t.fel === 'rotire' ? gest.t.centru : gest.t.ancora) : null;
  // Ținta e punctul fix al gestului (rotirea, Alt), dacă ancora e punctul lui fix: se umple.
  const ancoraFixa = gest !== null && (gest.t.fel === 'rotire' || gest.taste.alt) && fixAlt.x === ancora.x && fixAlt.y === ancora.y;
  const a = tinta ?? ancora;
  const sus = ey(c.maxY);
  // Banda în care eticheta se vede: între barele de sus și bara de jos sau insula selecției de deasupra ei (care altfel o
  // acoperea, la verificarea lui 9.3↑b), măsurată când eticheta apare.
  const [vizibil, setVizibil] = useState({ sus: 0, jos: Number.POSITIVE_INFINITY });
  const arataEticheta = eticheta !== null;
  useLayoutEffect(() => {
    if (!arataEticheta) return;
    const r = radacina.current?.getBoundingClientRect();
    if (!r) return;
    // Sub rândul barei de desen (sub meniul global din ADR 0132, deci după clasă, nu după element).
    const sus = document.querySelector('.sus')?.getBoundingClientRect().bottom ?? r.top;
    const jos = Math.min(
      document.querySelector('footer.jos')?.getBoundingClientRect().top ?? r.bottom,
      document.querySelector('.bara-selectie .insula')?.getBoundingClientRect().top ?? Number.POSITIVE_INFINITY,
    );
    setVizibil({ sus: sus - r.top + 8, jos: jos - r.top - 8 });
  }, [arataEticheta]);
  const topEticheta = susEticheta(sus, ey(c.minY), vizibil);
  return (
    <div className="manere" ref={radacina} data-testid="manere" style={ascunse ? { visibility: 'hidden' } : undefined}>
      <svg className="rigle-desen" width="100%" height="100%" aria-hidden="true">
        {gest ? <polygon className="desen-previzualizare" points={colturi.map((q) => `${ex(q.x)},${ey(q.y)}`).join(' ')} data-testid="manere-contur" /> : null}
        <line className="manere-tija" x1={ex(cx)} x2={ex(cx)} y1={sus} y2={sus - ROTIRE_PX} />
      </svg>
      {vazute.map((m) => {
        const q = punctManer(c, m);
        return <div key={m} className={`maner maner-${m}`} style={{ left: ex(q.x) - 5, top: ey(q.y) - 5 }} data-maner={m} />;
      })}
      <div className="maner maner-rotire" style={{ left: ex(cx) - 6, top: sus - ROTIRE_PX - 6 }} data-maner="rotire" />
      {/* Ținta ancorei (ADR 0240 §A): trasă de mână, dublu clic o întoarce; plină cât e punctul fix al gestului. */}
      {arataAncora ? (
        <div className={ancoraFixa ? 'ancora-sel fixa' : 'ancora-sel'} style={{ left: ex(a.x) - 7, top: ey(a.y) - 7 }} data-testid="ancora"
          data-x={Math.round(a.x * 1e6) / 1e6} data-y={Math.round(a.y * 1e6) / 1e6} />
      ) : null}
      {/* Punctul fix al gestului (mânerul opus, centrul, ancora), cât se trage. */}
      {fix ? <div className="manere-fix" style={{ left: ex(fix.x) - 4, top: ey(fix.y) - 4 }} data-testid="manere-fix" data-x={fix.x} data-y={fix.y} /> : null}
      {eticheta ? (
        <span className="manere-eticheta" style={{ left: ex(cx), top: topEticheta }} data-testid="manere-eticheta">{eticheta}</span>
      ) : null}
    </div>
  );
}
