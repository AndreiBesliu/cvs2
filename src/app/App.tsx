import { Fragment, lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ButtonHTMLAttributes, type ComponentProps, type ReactNode } from 'react';
import { Panza } from '../canvas/Panza.tsx';
import { PAS_ZOOM } from '../canvas/gesturi.ts';
import { treaptaZoom, type Bucata, type FoaieVecina, type GestDesen, type ImaginePeFoaie, type Lipeste, type Vedere } from '../canvas/protocol.ts';
import { imaginiPentruPanza, useOctetiImagini } from './octetiImagini.ts';
import type { StareStrat } from '../canvas/StratTraseu.tsx';
import type { Miscare, Program } from '../ir/ir.ts';
import { CUTIE_GOALA, uneste } from '../geom/cutie.ts';
import { cuMesaje, incarcaLimba, t, type CheieSimpla } from '../i18n/t.ts';
import { LIMBI, type Limba } from '../i18n/tipuri.ts';
import { avertismente, type Avertisment } from '../model/avertismente.ts';
import { documentNou, type Document, type ImagineFoaie, type LocUreche, type Operatie } from '../model/document.ts';
import { areReliefSauModel, cutieElement } from '../model/forme.ts';
import { executa as executaComanda, istoricNou, type Comanda, type Istoric } from '../model/jurnal.ts';
import { elementeFoaie, type ElementLume } from '../model/lume.ts';
import { doarFoaia, indexFoaieActiva, locuriFoi, materialFoaie, numeFoaie } from '../model/foi.ts';
import { actiuneInCurs, creeazaRegistru, ruleaza, stare, toate, type RezultatActiune } from '../ui/actiuni.ts';
import { ACTIUNI_DOCUMENT, cuImagineaNoua, incarcaAlegerea, sculaFoii, type ContextDocument } from '../ui/actiuniDocument.ts';
import {
  ARANJAMENT_MODERN, cheieIntrare, CIPURI_GLOBALE, COMUTA_PANOU, DESCHIDE_FEREASTRA, PANOURI,
  type Aranjament, type Grup, type IdCip, type IdControl, type IdFereastra, type IdLoc, type IdPanou, type IdZona, type Intrare, type Unealta,
} from '../ui/aranjament.ts';
import { TEME, type IdAranjament, type Tema } from '../ui/alegereAranjament.ts';
import { gest } from '../ui/gestActiune.ts';
import { incarcaAranjament } from '../ui/incarcaAranjament.ts';
import { CipCursor, CipZoom, semnal, type PunctFoaie, type Semnal } from '../ui/CipuriVedere.tsx';
import { straturiEcran } from '../ui/straturiEcran.ts';
import { ACTIUNI_VEDERE, type ContextVedere } from '../ui/actiuniVedere.ts';
import { ACTIUNI_EXTENSII, type ContextExtensii } from '../ui/actiuniExtensii.ts';
import type { FormeCvs2 } from '../../extensii/api.ts';
import type { PropuneFormeCarcasa } from '../extensii/forme.ts';
import type { TrimiteImprimantaCarcasa } from '../extensii/imprimanta.ts';
import type { DinEasy3Draw } from './PieseEasy3Draw.tsx';
import { actiuneaTastei, tastaActiunii, tastaApasata, TASTE_CLIPBOARD } from '../ui/scurtaturi.ts';
import { ACTIUNI_EXPORT, type ContextExport, type ParametriExport, type RezultatExport } from '../ui/actiuniExport.ts';
import {
  ACTIUNI_IMPORT, preincarcaImport, type ContextImport, type FisierImport, type ImportPregatit, type PrevizualizareImport, type AlegeriImport,
} from '../ui/actiuniImport.ts';
import type { CerereExport, ParametriIncrucisariRand, StareExport } from '../ui/exportRand.ts';
import type { ProgramOcolit, RezumatJob } from '../ui/actiuniExportTipuri.ts';
import type { StareTraseu } from '../ui/actiuniExportCalcul.ts';
import type { FormatExport } from '../ui/formatExport.ts';
import { incarcaMeniuFoaie, incarcaNivelPiesa, ListaVectori, type ActiuniFoi, type FoaieLista, type RandLista } from '../ui/ListaVectori.tsx';
import { useLimba } from '../ui/useLimba.ts';
import type { RezultatConfig } from './config.ts';
import type { ProgresActualizare } from '../pwa/inregistrare.ts';
import { versiuneDin } from '../../shared/versiune.ts';
import { listaDesen } from './desen.ts';
import { descriere } from './descriereElement.ts';
import { contTinut, contulPermite, useContTinut } from './dreptCont.ts';
import { ascultaTelefon, peTelefon, planseGoale, proiecteleLaPornire } from './pornireTelefon.ts';
import { adresaFaraIntoarcere, intoarcereDinAdresa, type Intoarcere } from './intoarcereAbonament.ts';
import { EVENIMENT_ABONAMENT } from '../ui/cereAbonament.ts';
import { utilizarea } from './utilizare.ts';
import { fereastraTinuta, tineFereastra } from './fereastra.ts';
import { legareLaPornire } from './imprimantaLaPornire.ts';
import { foaiaTinuta, tineFoaia, tineToateFoile, toateFoileTinute } from './foaiaActiva.ts';
import type { Jurnal } from './jurnalErori.ts';
import type { CerereLucrare } from './DialogLucrare.tsx';
import type { ZonaRelativa } from './modImagineCalcul.ts';
import type { LucrarePrimita } from './primireLucrare.ts';
import { lucrarePornita, usaPrimirii, type PoartaUi } from './lucrare.ts';
// Doar tipul ferestrei Mașina: bucata ei rămâne la cerere (un import de valoare ar trage-o în pornire).
import type { PanouMasina as TipPanouMasina } from './PanouMasina.tsx';
import { ConflictDeScriere, type DepozitProiect, type ProiectDeschis } from './proiectLocal.ts';
import { PROIECT_IMPLICIT } from './proiectFila.ts';

type Props = {
  readonly config: RezultatConfig;
  readonly jurnal: Jurnal;
  readonly diagnostic: string | null;
  readonly alegeLimba: (l: Limba) => void;
  /** Tema aleasă (`TEME`): o pune pe pagină și o ține minte în browser. */
  readonly alegeTema: (tema: string) => void;
  /** Proiectul din browser, deschis înainte de prima randare (`proiectLocal.ts`). */
  readonly proiect: ProiectDeschis;
  /** Id-ul proiectului filei (`proiectFila.ts`, ADR 0370 §2); fără el, proiectul de dinaintea listei. */
  readonly idProiect?: string;
  /**
   * Ce stă în fiecare zonă a ecranului (`aranjament.ts`). Implicit, șablonul modern; un șablon clasic sau un aranjament
   * salvat de om intră pe aici, fără altă carcasă.
   */
  readonly aranjament?: Aranjament;
  /** Oferta actualizării PWA (ADR 0045 §5): funcția clicului „Reîncarcă”, cât un worker nou așteaptă. */
  readonly actualizare: Semnal<(() => void) | null>;
  /** Progresul instalării workerului (ADR 0097): o versiune nouă, sau lucrul offline la prima vizită. */
  readonly progresActualizare: Semnal<ProgresActualizare | null>;
};

/** Diagnosticul `?diagnostic=eroare-de-randare` aruncă la randare, ca ErrorBoundary-ul să se poată proba pe build. */
function EroareProvocata(): never {
  throw new Error('Eroare de randare provocată (diagnostic)');
}

/** Descarcă octeții exacți ai programului: același fișier, același hash. */
function descarca(octeti: Uint8Array<ArrayBuffer>, nume: string): void {
  const url = URL.createObjectURL(new Blob([octeti], { type: 'text/plain' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = nume;
  a.click();
  setTimeout(() => { URL.revokeObjectURL(url); }, 10_000);
}

/**
 * Un dialog care nu s-a putut încărca: după o publicare nouă, fișierele vechi nu mai există pe server (alt nume), iar o
 * filă deschisă de dinainte le cere degeaba. Proiectul e salvat; pagina reîncărcată ia versiunea nouă.
 */
function DialogNeincarcat({ onInchide }: { readonly onInchide: () => void }) {
  // Escape o închide, oriunde ar fi focusul, ca fereastra care n-a venit (3.Ay). Ascultătorul e al ei, nu `useEscapeFereastra`:
  // stiva ferestrelor stă la cerere, cu ferestrele (felia 28.1↑h a scos-o din pornire); dialogul de rezervă e singur pe ecran.
  useEffect(() => {
    const asculta = (e: KeyboardEvent): void => {
      if (e.key !== 'Escape' || e.defaultPrevented || e.isComposing) return;
      e.preventDefault();
      e.stopPropagation();
      onInchide();
    };
    document.addEventListener('keydown', asculta);
    return () => { document.removeEventListener('keydown', asculta); };
  }, [onInchide]);
  return (
    <div className="dialog" role="dialog" aria-modal="true">
      <div className="dialog-cutie">
        <p role="alert" className="avertisment">{t('dialog.neincarcat')}</p>
        <div className="butoane">
          <button type="button" onClick={() => { window.location.reload(); }}>{t('eroare.reincarca')}</button>
          <button type="button" onClick={onInchide}>{t('export.inchide')}</button>
        </div>
      </div>
    </div>
  );
}

/**
 * Dialogurile se încarcă la cerere: nu intră în pachetul de pornire (plafonul pornirii, ADR 0100), pe care îl
 * plătește fiecare deschidere a aplicației. Se aduc în fundal după pornire (`useEffect` de mai jos), ca prima deschidere
 * să nu aștepte rețeaua; un eșec al încărcării arată `DialogNeincarcat`, nu ecranul de eroare. Fiecare modul vine abia după
 * mesajele lui (`cuMesaje`, ADR 0086: textele modulelor sunt date, cerute când modulul se evaluează).
 */
const incarcaDialogExport = () => import('./ExportConectat.tsx').then(cuMesaje);
const incarcaDialogImport = () => import('./ImportConectat.tsx').then(cuMesaje);
// Dialogurile vin legate de document (`ExportConectat`, `ImportConectat`): valorile operațiilor, citirea fișierelor și coada
// importului pleacă din pachetul de pornire odată cu ferestrele lor.
const DialogExport = lazy(() => incarcaDialogExport().then((m) => ({ default: m.ExportConectat }), () => ({ default: DialogNeincarcat })));
// Modul urechilor alese (ADR 0211, 3a) și semnele lor cu „Arată traseul” (4a): la cerere, din rândul exportului.
const incarcaUrechile = () => import('./ModUrechi.tsx').then(cuMesaje);
const ModUrechi = lazy(() => incarcaUrechile().then((m) => ({ default: m.ModUrechi })));
const SemneUrechiFoaie = lazy(() => incarcaUrechile().then((m) => ({ default: m.SemneUrechiFoaie })));
// Modul încrucișărilor (ADR 0306 §2, felia 16.B↑c-2): la cerere, din „Inversează pe desen…” al rândului exportului.
const ModIncrucisari = lazy(() => import('./ModIncrucisari.tsx').then(cuMesaje).then((m) => ({ default: m.ModIncrucisari })));
// „Calibrează” și „Trasează…” din imaginea de pe foaie (ADR 0272 §6, §7): modul pânzei, la cerere, din rândul imaginii.
const ModImagine = lazy(() => import('./ModImagine.tsx').then(cuMesaje).then((m) => ({ default: m.ModImagine })));
// Reliefurile foii (ADR 0310 §7): desenul lor, la cerere, doar cu un relief pe foaia activă.
const ReliefuriFoii = lazy(() => import('./ReliefuriFoii.tsx'));
// Cipul timpului de lângă traseu (ADR 0046 §8): la cerere, ca durata și textele lui să nu stea în pornire (ADR 0042).
const CipTimpTraseu = lazy(() => import('../ui/CipTimpTraseu.tsx').then(cuMesaje).then((m) => ({ default: m.CipTimpTraseu })));
const DialogImport = lazy(() => incarcaDialogImport().then((m) => ({ default: m.ImportConectat }), () => ({ default: DialogNeincarcat })));
// Primirea unei lucrări (ADR 0126): ascultarea și dialogul vin doar când fila a fost deschisă de aplicația care trimite.
const incarcaPrimirea = () => import('./DialogLucrare.tsx').then(cuMesaje);
const DialogLucrare = lazy(() => incarcaPrimirea().then((m) => ({ default: m.DialogLucrare }), () => ({ default: DialogNeincarcat })));
// „Așază pe foi” (ADR 0210 §3): dialogul și calculul lui vin la primul gest.
const incarcaAsezarea = () => import('./DialogAsezare.tsx').then(cuMesaje);
// Comenzile foii pe pânză (ADR 0210 §1, felia 11.1↑c): din bucata meniului foii, preîncărcată după pornire.
const ControaleFoi = lazy(() => incarcaMeniuFoaie().then((m) => ({ default: m.ControaleFoi }), () => ({ default: () => null })));
const DialogAsezare = lazy(() => incarcaAsezarea().then((m) => ({ default: m.DialogAsezare }), () => ({ default: DialogNeincarcat })));
// Raportul foilor și lista de tăiere (ADR 0210 §6, felia 11.6↑): din fereastra exportului și din paletă.
const incarcaRaport = () => import('./DialogRaportFoi.tsx').then(cuMesaje);
const DialogRaportFoi = lazy(() => incarcaRaport().then((m) => ({ default: m.DialogRaportFoi }), () => ({ default: DialogNeincarcat })));
/** Paleta de comenzi și panoul de proprietăți vin tot la cerere (prototipul B): nu intră în pachetul de pornire. */
const incarcaPaleta = () => import('../ui/Paleta.tsx').then(cuMesaje);
/** Fereastra Aspectul (ADR 0250 §3, felia 28.1↑b): aranjamentul, tema și butoanele mari, din paletă și din meniul contului. */
const Aspectul = lazy(() => import('./Aspectul.tsx').then(cuMesaje).then((m) => ({ default: m.Aspectul }), () => ({ default: DialogNeincarcat })));
/** Fereastra „Frezele mele” (ADR 0300 §3, felia 16.A↑a): biblioteca de freze din browser, din paletă și din meniul contului. */
const FrezeleMele = lazy(() => import('./FrezeleMele.tsx').then(cuMesaje).then((m) => ({ default: m.FrezeleMele }), () => ({ default: DialogNeincarcat })));
/** Panoul „Abonamentul” (ADR 0400 §D, felia 29.A↑e): din meniul contului, doar online (bucata lui, în afara precache-ului). */
const PanouAbonament = lazy(() => import('./PanouAbonament.tsx').then(cuMesaje).then((m) => ({ default: m.PanouAbonament }), () => ({ default: DialogNeincarcat })));
/** Fereastra Setări (ADR 0330 §6, felia 10.4↑a-3): setările cotelor, din meniul contului, din paletă, cu Ctrl+, și din ⚙ al uneltei Cote. */
const Setari = lazy(() => import('./Setari.tsx').then(cuMesaje).then((m) => ({ default: m.Setari }), () => ({ default: DialogNeincarcat })));
/** Fereastra „Proiectele” (ADR 0370 §6, felia 15.C↑a-2): proiectele din browser, din meniul contului, din paletă și cu Ctrl+O. */
const Proiectele = lazy(() => import('./Proiectele.tsx').then(cuMesaje).then((m) => ({ default: m.Proiectele }), () => ({ default: DialogNeincarcat })));
const incarcaProprietati = () => import('./PanouProprietati.tsx').then(cuMesaje);
const Paleta = lazy(() => incarcaPaleta().then((m) => ({ default: m.Paleta }), () => ({ default: DialogNeincarcat })));
// Panoul care nu se poate aduce rămâne gol: e doar de citit, iar selecția se vede și în listă și în bara de jos.
const PanouProprietati = lazy(() => incarcaProprietati().then((m) => ({ default: m.PanouProprietati }), () => ({ default: () => null })));
/**
 * Fereastra Mașina care nu s-a putut încărca (ca dialogurile: o publicare nouă, rețeaua căzută): motivul și Reîncarcă, nu o
 * fereastră goală. Lucrare n-are cum să existe: sesiunea stă în bucata care n-a venit.
 */
function MasinaNeincarcata() {
  return (
    <div className="fereastra-mesaj" role="alert" data-testid="masina-neincarcata">
      <p className="avertisment">{t('dialog.neincarcat')}</p>
      <button type="button" onClick={() => { window.location.reload(); }}>{t('eroare.reincarca')}</button>
    </div>
  );
}
/**
 * Fereastra Mașina (ADR 0081, 0132): senderul și conexiunea nu intră în pornire, dar se aduc în fundal după ea, ca dialogurile
 * (13.A↑b): primul clic pe Mașina o găsește gata, nu goală cât vine bucata. Componenta venită se ține aici (`masinaGata`).
 */
let masinaGata: typeof TipPanouMasina | null = null;
const incarcaMasina = () => import('./PanouMasina.tsx').then(cuMesaje).then((m) => { masinaGata = m.PanouMasina; return m; });
const PanouMasina = lazy(() => incarcaMasina().then((m) => ({ default: m.PanouMasina }), () => ({ default: MasinaNeincarcata })));
/** Fereastra Imprimanta (ADR 0190): panoul și protocolul imprimantei vin la prima deschidere, nu în pornire. */
const PanouImprimanta = lazy(() => import('./PanouImprimanta.tsx').then(cuMesaje).then((m) => ({ default: m.PanouImprimanta }), () => ({ default: MasinaNeincarcata })));

/**
 * Fereastra Mașina, aleasă o dată, la montare: cu bucata deja venită (preîncărcarea de după pornire), componenta ei direct,
 * fără Suspense; altfel, cea la cerere, cu mesajul de încărcare. Prin Suspense, React ține mesajul pe ecran ~300 ms chiar când
 * bucata e gata, ca să nu clipească. Alegerea nu se schimbă după montare: ar remonta fereastra și i-ar pierde starea.
 */
function FereastraMasina(p: ComponentProps<typeof TipPanouMasina>) {
  const [Gata] = useState(() => masinaGata);
  if (Gata) return <Gata {...p} />;
  return (
    <Suspense fallback={<p className="fereastra-mesaj" role="status" data-testid="masina-incarca">{t('fereastra.masina.incarca')}</p>}>
      <PanouMasina {...p} />
    </Suspense>
  );
}
// Extensiile (ADR 0127): butonul de lângă marcă, meniul și spațiul vin după prima randare, nu în pachetul de pornire.
const Extensii = lazy(() => import('../extensii/Extensii.tsx').then(cuMesaje).then((m) => ({ default: m.Extensii }), () => ({ default: () => null })));
/** Stratul traseului (ADR 0038 §3) vine la primul „Arată traseul”: WebGL2 nu intră în pachetul de pornire. */
const StratTraseu = lazy(() => import('../canvas/StratTraseu.tsx').then((m) => ({ default: m.StratTraseu }), () => ({ default: () => null })));
/**
 * Riglele, ghidajele, lipirea și alinierea (ADR 0050): la cerere, după prima randare a pânzei. Mesajele editării pornesc odată
 * cu bucata, nu după ea (ADR 0086): până se montează editarea, gesturile ei (Shift + clic) nu există.
 */
const Editare = lazy(() => Promise.all([import('./Editare.tsx'), import('../i18n/editare.ts')]).then(([m]) => cuMesaje(m))
  .then((m) => ({ default: m.Editare }), () => ({ default: () => null })));

/** Bugetul de vârfuri al stratului la pornire (5 M de segmente țin 60 Hz pe iGPU, s6-V); se înjumătățește la un cadru lent. */
const BUGET_TRASEU = 2_000_000;
const BUGET_TRASEU_MINIM = 50_000;
/** Traseul la zi (ADR 0112 §8): cât așteaptă după ultima schimbare a documentului înainte să se calculeze din nou, în ms. */
const INTARZIERE_TRASEU_MS = 300;

/** Foaia documentului nou: bucata minimă a plăcii 1. */
const FOAIA_IMPLICITA = { latime: 300, inaltime: 200, grosime: 18 };
/** Acțiunile pe document permise cât ține un mod deschis din export: cele care nu scriu desenul (felia 28.2↑-10). */
const permisaInMod = (id: string): boolean => id === 'vedere.lipire' || id === 'vedere.grila' || id.startsWith('unealta.');
/** Fără foi vecine pe pânză (ADR 0210 §1): aceeași listă, ca pânza să nu i-o trimită workerului din nou la fiecare editare. */
const NICIO_VECINA: readonly FoaieVecina[] = [];

/**
 * Acțiunile care rulează din orice fereastră (ADR 0132 §3): paleta, tema, fereastra Aspectul (ADR 0250 §3), fereastra
 * „Frezele mele” (ADR 0300 §3) și filele
 * ferestrelor. Celelalte sunt ale desenului: din Mașina, tastele lor nu fac nimic, iar alese din paletă întorc întâi la
 * Proiectare.
 */
const ORIUNDE: ReadonlySet<string> = new Set(['vedere.paleta', 'vedere.tema', 'vedere.aspect', 'vedere.freze', 'vedere.setari', 'vedere.proiecte', 'vedere.salveaza-fisier', 'extensii.biblioteca', ...Object.values(DESCHIDE_FEREASTRA)]);
/**
 * Fereastra extensiei deschise (ADR 0160 §A). Nu e în `aranjament.ferestre` (lista ferestrelor aplicației, verificată la
 * încărcare): există doar cât e deschisă o extensie, iar fila ei o pune gazda extensiilor, după ale aranjamentului.
 */
const FEREASTRA_EXTENSIE = 'extensie';
/** Extensia deschisă: id-ul, numele și, cu permisiunea `forme` (ADR 0166), unde pleacă formele trimise din desen. */
type ExtensieDeschisa = { readonly id: string; readonly nume: string; readonly forme: ((f: FormeCvs2) => void) | null; readonly reluata?: boolean };
type Fereastra = IdFereastra | typeof FEREASTRA_EXTENSIE;

/** O instanță, în cuvinte: numele piesei, sau primul ei element (și câte mai are). */
function descriereInstanta(elemente: readonly ElementLume[], nume: string | undefined): string {
  const [primul] = elemente;
  if (nume) return nume;
  if (!primul) return '—';
  return elemente.length === 1 ? descriere(primul) : `${descriere(primul)} (+${elemente.length - 1})`;
}

/**
 * Cum lucrează fila cu proiectul salvat. Se poate schimba: o filă care citea devine scriitor când cealaltă se închide, iar
 * una care scria trece în `conflict` dacă altă filă a salvat între timp.
 */
type ModFila = ProiectDeschis['mod'] | 'conflict' | 'necitita' | 'telefon-cont';

/**
 * Modurile în care fila nu scrie documentul: altă filă scrie, a scris între timp, a scris ce fila asta nu citește, sau un
 * proiect din cont deschis pe telefon (ADR 0371 §5: acolo doar de citit, deci nu poate ajunge mai nou decât cel din cont).
 */
const doarCiteste = (mod: ModFila): boolean => mod === 'doar-citire' || mod === 'conflict' || mod === 'necitita' || mod === 'telefon-cont';

/** Ce spune bara de jos despre salvare. */
function mesajProiect(mod: ModFila, p: ProiectDeschis, motivNecitit: string): string | null {
  if (mod === 'necitita') return t('depozit.necitita', { motiv: motivNecitit });
  if (mod === 'doar-citire') return t('depozit.doar-citire');
  if (mod === 'telefon-cont') return t('depozit.telefon-cont');
  if (mod === 'conflict') return t('depozit.conflict');
  if (mod === 'fara-memorie') return t('depozit.fara-memorie');
  if (mod === 'necitit-acum') return t('depozit.necitit-acum');
  if (mod === 'nu-se-deschide' && p.mod === 'nu-se-deschide') return t('depozit.nu-se-deschide', { motiv: p.motiv });
  return null;
}

/**
 * Ce stă pe planșă (zona `panza` a aranjamentului, felia 28.1↑e): o cutie cât zona liberă, în stratul pânzei (`.lucru`),
 * înaintea ei, ca tot ce se deschide peste pânză (meniul de clic dreapta, bara selecției, cipurile, întrebările) să stea
 * deasupra butoanelor ei (recenzia 47515899312). Locul îl ia din `.zona-libera`, măsurată la fiecare randare și la orice
 * schimbare de mărime.
 */
function PePanza({ zona, eticheta, children }: { readonly zona: { readonly current: HTMLDivElement | null }; readonly eticheta: string; readonly children: ReactNode }) {
  const el = useRef<HTMLDivElement>(null);
  const [loc, setLoc] = useState<{ left: number; top: number; width: number; height: number } | null>(null);
  const masoara = (): void => {
    const z = zona.current?.getBoundingClientRect(), p = el.current?.parentElement?.getBoundingClientRect();
    if (!z || !p) return;
    const nou = { left: z.left - p.left, top: z.top - p.top, width: z.width, height: z.height };
    setLoc((v) => (v && v.left === nou.left && v.top === nou.top && v.width === nou.width && v.height === nou.height ? v : nou));
  };
  useLayoutEffect(masoara);
  useEffect(() => {
    const o = new ResizeObserver(masoara);
    if (zona.current) o.observe(zona.current);
    window.addEventListener('resize', masoara);
    return () => { o.disconnect(); window.removeEventListener('resize', masoara); };
  }, []);
  return <div ref={el} className="pe-panza" role="toolbar" aria-label={eticheta} data-f6="panza" style={loc ?? { visibility: 'hidden' }}>{children}</div>;
}

export function App({ config, jurnal, diagnostic, alegeLimba, alegeTema, proiect, idProiect = PROIECT_IMPLICIT, aranjament: aranjamentPornire = ARANJAMENT_MODERN, actualizare, progresActualizare }: Props) {
  /** Aranjamentul de acum (ADR 0250): cel de la pornire, apoi cel ales în fereastra Aspectul, adus pe loc. */
  const [aranjamentAles, setAranjament] = useState(aranjamentPornire);
  // Pe telefon, Clasicul e Insulele (ADR 0250 §7, felia 28.2↑-21): carcasa randează aranjamentul de pe ecran.
  const telefon = useSyncExternalStore(ascultaTelefon, peTelefon);
  const aranjament = (telefon ? aranjamentAles.telefon : undefined) ?? aranjamentAles;
  const alegeAranjament = (id: IdAranjament): Promise<boolean> => incarcaAranjament(id).then((a) => {
    setAranjament(a);
    document.documentElement.dataset['aranjament'] = a.id;
    // Zona liberă s-a mutat (alte bare, alte panouri): foaia se potrivește din nou în ea, ca la „Arată toată foaia”.
    setCadruPotrivire(null);
    setPotrivire((n) => n + 1);
    return true;
  }, (e: unknown) => {
    jurnal.adaugaLocala('promisiune', e);
    return false;
  });
  const limbaActiva = useLimba();
  const aplicaActualizare = useSyncExternalStore(actualizare.asculta, actualizare.citeste);
  const progres = useSyncExternalStore(progresActualizare.asculta, progresActualizare.citeste);
  const intrari = useSyncExternalStore(jurnal.asculta, () => jurnal.citeste().length);
  const docPornire = useMemo(
    () => ((proiect.mod === 'scriitor' || proiect.mod === 'doar-citire') && proiect.doc ? proiect.doc : documentNou(FOAIA_IMPLICITA)),
    [proiect],
  );
  const [istoric, setIstoric] = useState<Istoric>(() => istoricNou(docPornire));
  const [selectie, setSelectie] = useState<readonly string[]>([]);
  // Foaia activă a ferestrei (ADR 0210 §1): o vedere, ținută în browser; fără ea, sau ștearsă, prima foaie.
  const [foaieAleasa, setFoaieAleasa] = useState<string | null>(() => foaiaTinuta(undefined, idProiect));
  // Toate foile pe pânză (ADR 0210 §1, felia 11.1↑b), estompate în jurul celei active; ținut în browser, implicit da.
  const [toateFoile, setToateFoile] = useState(toateFoileTinute);
  // Ce încadrează potrivirea următoare (toate foile); null: foaia activă, ca Home.
  const [cadruPotrivire, setCadruPotrivire] = useState<{ x: number; y: number; latime: number; inaltime: number } | null>(null);
  const [eroareSalvare, setEroareSalvare] = useState<string | null>(null);
  const [mod, setMod] = useState<ModFila>(proiect.mod);
  /** Proiectul filei e legat de cont și fila e pe telefon (ADR 0371 §5): fila nu scrie, nici când devine scriitor. */
  const telefonCont = useRef(false);
  const [motivNecitit, setMotivNecitit] = useState('');
  const depozit = useRef<DepozitProiect | null>(proiect.mod === 'scriitor' ? proiect.depozit : null);
  /** Ultimul document venit din bază (la deschidere sau de la fila care scrie): nu se salvează înapoi. */
  const dinBaza = useRef<Document>(docPornire);
  /** Ce e sigur în browser (scris de fila asta sau venit din bază): alt document pe planșă e muncă nesalvată (felia 3.Bv). */
  const salvat = useRef<Document>(docPornire);
  /** Omul a spus că pleacă oricum, cu ce e nesalvat: browserul nu mai întreabă a doua oară. Cine pune acordul îl și ia înapoi, dacă pagina n-a plecat (felia 3.Bv-2). */
  const plecare = useRef(false);
  // Acțiunile citesc și scriu starea sincron: referința ține mereu ultima valoare, starea React redesenează.
  const indexActiva = indexFoaieActiva(istoric.doc, foaieAleasa);
  const idActiva = istoric.doc.foi[indexActiva]?.id ?? '';
  const curenta = useRef({ istoric, selectie, foaie: idActiva });
  curenta.current = { istoric, selectie, foaie: idActiva };
  // Desenul pentru „Din desen…” al ferestrei Imprimanta (ADR 0191): citit la clic, din referință (o funcție stabilă); al foii
  // active (ADR 0210 §1), ca exportul.
  const [desenImprimanta] = useState(() => () => ({ doc: doarFoaia(curenta.current.istoric.doc, curenta.current.foaie), selectie: curenta.current.selectie }));
  // Înălțimea de imprimare a pieselor (ADR 0191, 3.6l), scrisă din același dialog: o comandă obișnuită (cu anularea), pe
  // documentul de acum; în doar-citire, niciuna. Comanda o face fereastra Imprimanta, adusă la cerere (felia 28.2↑-12).
  const scrieInaltimiImprimanta = doarCiteste(mod) ? null : (fa: (d: Document) => Comanda | null): void => {
    const h = curenta.current.istoric;
    const c = fa(h.doc);
    if (!c) return;
    const nou = executaComanda(h, c);
    curenta.current = { ...curenta.current, istoric: nou };
    actiuneScrisa.current = actiuneInCurs();
    setIstoric(nou);
  };

  const [paleta, setPaleta] = useState(false);
  /**
   * Panourile deschise. Pe ecran îngust, proprietățile (doar de citit până la 2.8) pornesc închise: pânza are întâi
   * nevoie de loc. Nu se țin minte după reîncărcare (aranjamentul salvat vine mai târziu, `aranjament.ts`).
   */
  const [panouri, setPanouri] = useState<Readonly<Record<IdPanou, boolean>>>(() => ({
    lista: true, proprietati: matchMedia('(min-width: 64rem)').matches,
  }));
  /** Programul ultimului export (octeții exacți, amprenta), pentru fereastra Mașina (ADR 0081): doar cât e deschisă pagina. */
  // Fișierele ultimului export (unul, sau câte unul pe freză, ADR 0084), pentru fereastra Mașina.
  const [ultimulExport, setUltimulExport] = useState<readonly { readonly octeti: Uint8Array; readonly sha256: string; readonly nume: string }[] | null>(null);
  /**
   * Ultimul export ocolit (ADR 0395 §5, felia 21.D↑c-2): programul scris, cu documentul și foaia lui. Vederea 3D și raportul
   * foilor îl primesc doar cât documentul și foaia activă sunt aceleași; altfel, programul lor e al documentului de acum.
   */
  const [exportOcolit, setExportOcolit] = useState<{ readonly doc: Document; readonly foaie: string; readonly program: ProgramOcolit } | null>(null);
  const comutaPanou = (p: IdPanou): void => { setPanouri((s) => ({ ...s, [p]: !s[p] })); };
  // Lucrarea primită de la altă aplicație și cererea care așteaptă omul (ADR 0126): doar în memorie, separate de ultimul export.
  const [lucrarePrimita, setLucrarePrimita] = useState<LucrarePrimita | null>(null);
  const [cerereLucrare, setCerereLucrare] = useState<CerereLucrare | null>(null);
  /** Dialogul „Așază pe foi” (ADR 0210 §3), pe foaia activă. */
  const [dialogAsezare, setDialogAsezare] = useState(false);
  /** Fereastra Aspectul. Focusul îl întoarce `focusInapoi`, doar unei ferestre deschise din tastatură (felia 28.1↑v-5). */
  const [aspect, setAspect] = useState(false);
  /** Fereastra „Frezele mele” (ADR 0300 §3). */
  const [freze, setFreze] = useState(false);
  const [abonament, setAbonament] = useState(false);
  /** Întoarcerea din Checkout (`?abonament=platit` / `renuntat`), arătată în panou (felia 29.A↑e-2); o singură dată. */
  const [intoarcereAbonament, setIntoarcereAbonament] = useState<Intoarcere | null>(null);
  const deschideAbonamentul = useCallback((): void => { setAbonament(true); }, []);
  /** Fereastra Setări (ADR 0330 §6). */
  const [setari, setSetari] = useState(false);
  /** Fereastra „Proiectele” (ADR 0370 §6). */
  const [proiecte, setProiecte] = useState(false);
  /** Un `.cvs2` lăsat pe planșă (ADR 0370 §4): fereastra „Proiectele” întreabă dacă îl aduce în listă. */
  const [fisierProiect, setFisierProiect] = useState<File | null>(null);
  /** Ce i se cere ferestrei la deschidere (ADR 0370 §4, felia 15.C↑d): panoul „Salvează ca fișier…” ori întrebarea fișierului schimbat pe disc. */
  const [cerereProiecte, setCerereProiecte] = useState<'salveaza' | 'schimbat' | 'lipsa' | 'cont' | null>(null);
  /** Ce a făcut ultimul Ctrl+S cu fișierul legat al proiectului, spus în bara de jos până la schimbarea următoare a documentului. */
  const [fisierSalvat, setFisierSalvat] = useState<{ readonly fel: 'ok' | 'refuz'; readonly text: string } | null>(null);
  /** Ultima salvare pornită: fila nu pleacă pe alt proiect înaintea ei. */
  const salvare = useRef<Promise<unknown>>(Promise.resolve());
  /** Acțiunea în timpul căreia s-a scris documentul de acum (ADR 0370 §5): nota versiunii salvate o ține. */
  const actiuneScrisa = useRef<string | null>(null);
  /** Raportul foilor (ADR 0210 §6): colțul și Z0 ale exportului, de la fereastra lui; din paletă, cele implicite. */
  const [raport, setRaport] = useState<Pick<ParametriExport, 'origine' | 'z0'> | null>(null);
  /**
   * Modul urechilor alese (ADR 0211, 3a): operația ale cărei urechi se pun pe pânză, cu urechile rândului ferestrei. Cât ține,
   * fereastra exportului stă ascunsă (nu închisă, cu tot ce ai scris în ea), iar acțiunile documentului rămân oprite.
   */
  const [urechiAlese, setUrechiAlese] = useState<{
    readonly piesa: string; readonly operatie: string; readonly numar: number; readonly latime: number; readonly grosime: number;
  } | null>(null);
  /**
   * Modul încrucișărilor (ADR 0306 §2, felia 16.B↑c-2): operația ale cărei încrucișări se întorc pe pânză, cu valorile rândului.
   * Cât ține, ca la urechi: fereastra exportului stă ascunsă, iar acțiunile documentului rămân oprite.
   */
  const [incrucisariAlese, setIncrucisariAlese] = useState<({ readonly piesa: string; readonly operatie: string } & ParametriIncrucisariRand) | null>(null);
  /** Un mod al pânzei pornit din fereastra exportului (urechile alese, încrucișările): fereastra stă ascunsă cât ține. */
  const modDinExport = urechiAlese !== null || incrucisariAlese !== null;
  /** Modul pânzei pe o imagine a foii (ADR 0272 §6, §7): calibrarea ori zona de trasat; editorul stă oprit cât ține. */
  const [modImagine, setModImagine] = useState<{ readonly fel: 'calibrare' | 'zona'; readonly id: string; readonly foaie: string } | null>(null);
  // Extensia deschisă, cu fereastra ei (ADR 0160 §A), și o fereastră a extensiilor deschisă (instalarea, gestionarea, ADR 0127
  // §C), care face aplicația inertă, ca dialogurile ei; tot așa confirmarea cerută de o extensie (ADR 0160 §B).
  // Cu permisiunea `forme` (ADR 0166), extensia deschisă primește formele trimise din bara selecției (`forme`).
  const [extensie, setExtensie] = useState<ExtensieDeschisa | null>(null);
  const [modalExtensii, setModalExtensii] = useState(false);
  const [modalMasina, setModalMasina] = useState(false);
  // În pornire stă doar verificarea ancorei și a ferestrei care a deschis fila; pe live, primirea e oprită (ADR 0126 §D).
  const primireActiva = config.ok && config.config.instanta !== 'live';
  useEffect(() => {
    if (!primireActiva) return;
    let oprire: (() => void) | null = null, terminat = false;
    const asculta = (): void => {
      if (oprire || location.hash !== '#primeste-lucrare' || !window.opener) return;
      oprire = () => {};
      // Prin poarta extensiilor (felia 3.Bu-11): cât mașina se mișcă, lucrarea așteaptă în bandă, cu numele aplicației.
      const usa = (c: CerereLucrare): PoartaUi | null => usaPrimirii.citeste()?.({ id: `primire:${c.origine}`, nume: c.lucrare.de_la.aplicatie }) ?? null;
      void incarcaPrimirea().then((m) => { if (!terminat) oprire = m.ascultaPrimirea(window, setCerereLucrare, usa); }, () => { oprire = null; });
    };
    asculta();
    addEventListener('hashchange', asculta);
    return () => { terminat = true; removeEventListener('hashchange', asculta); oprire?.(); };
  }, [primireActiva]);
  /**
   * Lucrarea trimisă de o extensie (`masina.trimite`, ADR 0160 §B): același dialog și aceeași listă ca prin protocol. O extensie
   * închisă cât se aducea bucata dialogului nu mai deschide dialogul (`oprita`, a patra recenzie a lui 3.Bu, felia 3.Bu-5). Dialogul
   * se deschide prin ușa porții extensiilor (`usa`: cât mașina se mișcă, lucrarea așteaptă în bandă; ADR 0154, felia 3.Bu-9).
   */
  const [trimiteLucrare] = useState(() => (x: unknown, ext: { readonly nume: string }, oprita: () => boolean, usa: PoartaUi): Promise<unknown> =>
    incarcaPrimirea().then((m) => (oprita() ? null : m.cereDeLaExtensie(x, ext.nume, setCerereLucrare, usa))));
  /**
   * Fereastra de acum (ADR 0132): Proiectarea (desenul) sau Mașina, ținută în browser și redeschisă la pornire, ori a extensiei
   * deschise (ADR 0160 §A), care nu se ține. Mașina se montează la prima deschidere și rămâne montată (sesiunea, numele
   * programului, formularele); Proiectarea nu se demontează niciodată (pânza, editarea, butonul Cont), doar se acoperă.
   */
  const [fereastra, setFereastra] = useState<Fereastra>(() => fereastraTinuta(aranjament.ferestre));
  const [masinaMontata, setMasinaMontata] = useState(fereastra === 'masina');
  /** Imprimanta (ADR 0190), ca Mașina: montată la prima deschidere, apoi ținută (legătura și ce vede omul rămân). */
  const [imprimantaMontata, setImprimantaMontata] = useState(fereastra === 'imprimanta');
  // Cu bifa „Leagă imprimanta ținută la deschiderea cvs2” (ADR 0194 §A.5): fereastra se montează, ascunsă, după pornire.
  useEffect(() => {
    if (!legareLaPornire()) return;
    const c = setTimeout(() => { setImprimantaMontata(true); }, 2000);
    return () => { clearTimeout(c); };
  }, []);
  const fereastraRef = useRef(fereastra);
  fereastraRef.current = fereastra;
  const deschideFereastra = (f: Fereastra): void => {
    if (f !== fereastraRef.current) utilizarea.fereastra(f);
    fereastraRef.current = f;
    setFereastra(f);
    if (f === 'masina') setMasinaMontata(true);
    if (f === 'imprimanta') setImprimantaMontata(true);
    // La pornire, nicio extensie nu e deschisă: fereastra ei nu se ține.
    if (f !== FEREASTRA_EXTENSIE) tineFereastra(f);
  };
  /**
   * O extensie deschisă din meniul ei vine în fereastra ei; închisă (×, `host.inchide()`), fereastra pleacă la Proiectare, ori la
   * `spre` (Mașina, după `host.inchide()` cât mașina se mișcă; felia 3.Bu-9). Redeschisă la o versiune nouă (`reluata`),
   * fereastra rămâne cea de acum: omul care a instalat-o din Mașina rămâne în Mașina, lângă Oprește (felia 3.Bu-11).
   */
  const [laExtensie] = useState(() => (x: ExtensieDeschisa | null, spre?: Fereastra): void => {
    setExtensie(x);
    if (x === null) { if (fereastraRef.current === FEREASTRA_EXTENSIE) deschideFereastra(spre ?? 'proiectare'); }
    else if (x.reluata !== true) deschideFereastra(FEREASTRA_EXTENSIE);
  });
  /** „Deschide în Mașina” din fereastra exportului (ADR 0132 §7): fiecare cerere are numărul ei, iar Mașina încarcă exportul. */
  const [cerereMasina, setCerereMasina] = useState(0);
  /** O lucrare pornită pe mașină (ADR 0132 §6): „Reîncarcă” așteaptă sfârșitul ei. */
  const lucrare = useSyncExternalStore(lucrarePornita.asculta, lucrarePornita.citeste);
  /** Cursorul pe foaie și scara vederii, pentru cipurile de jos: se schimbă des, deci doar cipul lor se redesenează. */
  const [cursor] = useState(() => semnal<PunctFoaie | null>(null));
  const [scara] = useState(() => semnal<number | null>(null));
  const [traseu, setTraseu] = useState<StareTraseu | null>(null);
  // `$$`-ul lipit, supracursa cu bifa ei, Z-ul sigur și parcarea sunt ale mașinii (ADR 0295): le ține „Mașina mea”
  // (`src/app/masinaMea.ts`, adus la cerere), nu starea aplicației.
  const [timpTraseu, setTimpTraseu] = useState<{ readonly program: Program; readonly r: RezumatJob } | null>(null);
  const [bugetTraseu, setBugetTraseu] = useState(BUGET_TRASEU);
  // Mânerul de rotire al Transformării, pe pânză (spus de editare): bara selecției îi lasă loc (felia 28.2↑-41).
  const [cuRotire, setCuRotire] = useState(false);
  const [stareStrat, setStareStrat] = useState<StareStrat>('ok');
  const [lipeste, setLipeste] = useState<Lipeste | null>(null);
  // Funcția de lipire se pune cu forma de actualizare a stării (o funcție dată direct ar fi luată drept actualizare).
  const [setLipesteStabil] = useState(() => (f: Lipeste | null) => { setLipeste(() => f); });
  const [desen, setDesen] = useState<GestDesen | null>(null);
  const [setDesenStabil] = useState(() => (f: GestDesen | null) => { setDesen(() => f); });
  // Refuzul unei acțiuni pornite de la tastatură sau din paletă, dat modulului editării: el îl spune lângă butoanele
  // acțiunii, ca la clic (Ctrl+G, Ctrl+Shift+G), și întoarce dacă l-a spus (un refuz al unei acțiuni pe care n-o arată, nu).
  const refuzEditare = useRef<((id: string, motiv: CheieSimpla) => boolean) | null>(null);
  // Refuzurile cerute înaintea modulului editării (lista e a carcasei, deci un rând ales și Ctrl+X pot veni înaintea lui) se
  // țin aici și se spun la montare, nu se pierd (felia 28.2↑-20): de la cel mai nou, primul pe care modulul îl arată, deci
  // un refuz nearătat nu-l acoperă pe unul care s-ar vedea. Se golesc la altă selecție și la o acțiune reușită (28.2↑-23):
  // un refuz vechi nu mai apare la montare.
  const refuzuriAsteptate = useRef<{ readonly id: string; readonly motiv: CheieSimpla }[]>([]);
  const [setRefuzEditare] = useState(() => (f: ((id: string, motiv: CheieSimpla) => boolean) | null) => {
    refuzEditare.current = f;
    if (!f) return;
    const r = refuzuriAsteptate.current;
    refuzuriAsteptate.current = [];
    for (let i = r.length - 1; i >= 0; i--) if (f(r[i]!.id, r[i]!.motiv)) break;
  });
  const spuneRefuzul = (id: string, motiv: CheieSimpla): void => {
    if (refuzEditare.current) refuzEditare.current(id, motiv);
    else refuzuriAsteptate.current = [...refuzuriAsteptate.current.slice(-15), { id, motiv }];
  };
  useEffect(() => { refuzuriAsteptate.current = []; }, [selectie]);
  // Legarea căilor (ADR 0182): pornită de modulul editării (calculul e al workerului); tasta și paleta o cer prin context.
  const legareEditare = useRef<(() => void) | null>(null);
  const [setLegareEditare] = useState(() => (f: (() => void) | null) => { legareEditare.current = f; });
  const [cheieStrat, setCheieStrat] = useState(0);
  const [traseuPregatit, setTraseuPregatit] = useState<{ readonly bucati: readonly Bucata[]; readonly rarit: boolean } | null>(null);
  const cerereTraseu = useRef(0);
  /** Calculul traseului în curs, în workerul CAM (ADR 0109), cu revizia documentului lui: altă revizie îl anulează. */
  const traseuInCurs = useRef<{ readonly ac: AbortController; readonly rev: number } | null>(null);
  // Pentru rezultatul exportului, care vine mai târziu, dintr-un context făcut la apăsarea butonului.
  const traseuArat = useRef(false);
  traseuArat.current = traseu?.arata === true;
  // Doar treapta de zoom re-randează carcasa (×2), nu fiecare pas al rotiței.
  const treapta = useSyncExternalStore(scara.asculta, () => {
    const s = scara.citeste();
    return s === null ? null : treaptaZoom(s, window.devicePixelRatio || 1);
  });
  const [tema, setTema] = useState<Tema>(() => TEME.find((x) => x === document.documentElement.dataset['tema']) ?? 'auto');
  /** Tema aleasă (din bară sau din fereastra Aspectul): pe pagină, ținută, și pe butonul din bară. */
  const schimbaTema = (noua: Tema): void => {
    setTema(noua);
    alegeTema(noua);
  };
  const [potrivire, setPotrivire] = useState(0);
  // Zoomul cerut din butoanele − / + (felia 28.1↑e): pânza îl aplică la fiecare `n` nou.
  const [zoomCerut, setZoomCerut] = useState({ n: 0, factor: 1 });
  /** Zona pânzei pe care n-o acoperă barele și panourile: foaia se potrivește în ea. */
  const zona = useRef<HTMLDivElement>(null);
  /**
   * Un aranjament cu extensia barei într-o coloană mai îngustă decât fereastra (Atelierul, felia 28.1↑c): când o umple
   * modulul editării, după prima potrivire, extensia se rupe pe mai multe rânduri și zona liberă coboară. O singură dată, la
   * sosirea modulului, foaia se potrivește din nou în zona de acum. În Insule, locul extensiei e rezervat pe un rând, deci
   * foaia se potrivește din nou doar dacă extensia a ieșit mai înaltă decât locul ei: într-o fereastră în care nu încape pe
   * un rând (felia 3.Az: la 1280 px are două), altfel al doilea rând ar acoperi rigla și marginea de sus a foii.
   */
  useEffect(() => {
    const ext = document.getElementById('loc-extensie');
    if (!ext || ext.childElementCount > 0) return;
    const rezervat = ext.offsetHeight;
    const insule = aranjament.id === ARANJAMENT_MODERN.id;
    let cadru = 0;
    const mo = new MutationObserver(() => {
      if (ext.childElementCount === 0) return;
      mo.disconnect();
      cadru = requestAnimationFrame(() => {
        if (insule && ext.offsetHeight <= rezervat) return;
        setCadruPotrivire(null);
        setPotrivire((n) => n + 1);
      });
    });
    mo.observe(ext, { childList: true });
    return () => { mo.disconnect(); cancelAnimationFrame(cadru); };
  }, [aranjament.id]);
  const [dialogExport, setDialogExport] = useState(false);
  const [stareExport, setStareExport] = useState<StareExport | null>(null);
  /**
   * Dialogul exportului deschis din „Trimite la mașină” (ADR 0250, felia 28.1↑d): după un export pe care senderul îl vorbește,
   * programul intră în Mașina fără clicul „Deschide în Mașina”. Ref, pentru rezultatul care vine după randare.
   */
  const [trimiteExport, setTrimiteExport] = useState(false);
  const trimiteLaMasina = useRef(false);
  // Formatul ferestrei exportului (ADR 0294): G-code sau un format de vectori; se deschide pe cel ales ultima oară în fila asta.
  const [formatExport, setFormatExport] = useState<FormatExport>('gcode');
  const formatTinut = useRef<FormatExport>('gcode');
  const fisierImport = useRef<HTMLInputElement>(null);
  /**
   * Importul SVG (ADR 0035 §9): coada fișierelor alese sau lăsate pe planșă (felia 2.8b), pe care dialogul le trece pe
   * rând (`ImportConectat`: citirea, px-ul, previzualizarea); `punct` e locul lăsării (mm ai foii), sau null (butonul, ori
   * lăsate în afara pânzei). Cât e deschis (coada nu e null), documentul nu se schimbă pe altă cale: „Importă” adaugă exact
   * ce arată dialogul.
   */
  const [coadaImport, setCoadaImport] = useState<{
    readonly fisiere: readonly File[]; readonly punct: { readonly x: number; readonly y: number } | null;
    /** Extensia care a propus fișierul (ADR 0166 §C), spusă în fereastră. */
    readonly de?: string;
    /** Trasarea din imaginea de pe foaie (ADR 0272 §7): imaginea și zona trasă pe ea (null: toată); fără fișiere. */
    readonly dinFoaie?: { readonly imagine: ImagineFoaie; readonly zona: ZonaRelativa | null };
  } | null>(null);
  /**
   * Numărul ultimei cereri de export. Un rezultat întârziat (calculul se încarcă la cerere) e al altor parametri dacă între
   * timp s-a pornit alt export, s-a schimbat un parametru sau s-a închis dialogul: nu se afișează și nu se descarcă.
   */
  const cerereExport = useRef(0);
  /** Un export pornit, al cărui rezultat n-a venit încă (calculul se încarcă la cerere). */
  const exportInCurs = useRef(false);
  /**
   * Simularea ultimului export (ADR 0047 §5), pornită după descărcare: un export nou, un parametru schimbat, un document
   * venit din bază sau dialogul închis o anulează (workerele ei se opresc), ca să nu stea la coadă înaintea celei noi.
   */
  const simulareInCurs = useRef<AbortController | null>(null);
  const opresteSimularea = (): void => {
    simulareInCurs.current?.abort();
    simulareInCurs.current = null;
  };
  /**
   * Calculul exportului în curs, în workerul CAM (ADR 0109): un export nou, un parametru schimbat, un document venit din
   * bază sau dialogul închis îl anulează, iar workerul lui se oprește din mijlocul calculului.
   */
  const exportCalcul = useRef<AbortController | null>(null);
  const opresteExportul = (): void => {
    exportCalcul.current?.abort();
    exportCalcul.current = null;
  };
  /**
   * „Deschide în Mașina” (ADR 0132 §7) și capătul lui „Trimite la mașină” (felia 28.1↑d): închide exportul, deschide Mașina
   * și îi cere să încarce ultimul export, fără să-l pornească.
   */
  const duInMasina = (): void => {
    cerereExport.current++; exportInCurs.current = false; opresteSimularea(); opresteExportul(); setDialogExport(false);
    setCerereMasina((n) => n + 1);
    deschideFereastra('masina');
  };
  /**
   * Câte documente au venit din bază de la pornire. Dialogul de export ia de aici valorile operațiilor din nou: o versiune
   * nouă (de la fila care scrie, sau la preluarea scrierii) le înlocuiește pe cele vechi. Propria scriere a dialogului nu
   * trece pe aici.
   */
  const [bazaNoua, setBazaNoua] = useState(0);

  /**
   * Un document venit din bază înlocuiește istoricul; selecția păstrează doar instanțele care există în el. Un export în
   * curs era al documentului vechi: se aruncă, și se spune, ca omul să nu aștepte un fișier care nu mai vine.
   */
  const dinBazaNou = (d: Document): void => {
    dinBaza.current = d;
    salvat.current = d;
    cerereExport.current++;
    opresteSimularea();
    opresteExportul();
    setStareExport(exportInCurs.current ? { ok: false, motiv: t('export.proiect-schimbat') } : null);
    exportInCurs.current = false;
    setBazaNoua((n) => n + 1);
    const h = istoricNou(d);
    const existente = new Set(d.foi[indexFoaieActiva(d, curenta.current.foaie)]?.instante.map((i) => i.id) ?? []);
    const sel = curenta.current.selectie.filter((id) => existente.has(id));
    curenta.current = { ...curenta.current, istoric: h, selectie: sel };
    setIstoric(h);
    setSelectie(sel);
  };

  /**
   * Foaia activă (ADR 0210 §1): o vedere a ferestrei, ținută în browser, nu o comandă a documentului. Selecția e a ei, deci se
   * golește; traseul arătat se calculează din nou pentru ea (efectul de lângă traseu).
   */
  const activeazaFoaie = (id: string): void => {
    if (curenta.current.foaie === id) return;
    curenta.current = { ...curenta.current, foaie: id, selectie: [] };
    setFoaieAleasa(id);
    setSelectie([]);
    tineFoaia(id, undefined, idProiect);
  };
  /** Foaia de dinainte sau următoarea din listă (PgUp / PgDn); la capăt, nimic. */
  const foaiaVecina = (pas: -1 | 1): void => {
    const d = curenta.current.istoric.doc;
    const f = d.foi[indexFoaieActiva(d, curenta.current.foaie) + pas];
    if (f) activeazaFoaie(f.id);
  };

  // Fila care citește: primește fiecare versiune salvată de scriitor și devine ea scriitorul când acela se închide.
  useEffect(() => {
    if (proiect.mod !== 'doar-citire') return undefined;
    return proiect.urmareste({
      laVersiune: (d) => { dinBazaNou(d); },
      laScriitor: (dep, d) => {
        depozit.current = dep;
        if (d) dinBazaNou(d);
        else dinBaza.current = curenta.current.istoric.doc;
        setMod(telefonCont.current ? 'telefon-cont' : 'scriitor');
      },
      laNecitita: (motiv) => {
        setMotivNecitit(motiv);
        setMod('necitita');
      },
    });
    // `dinBazaNou` lucrează doar cu referințe și setteri, deci prima lui versiune e și ultima.
  }, [proiect]);
  // Capabilitățile vin din contul ținut (ADR 0116 §9): fără cont, toate; un cont fără drept oprește exportul G-code. Aplicația
  // se desenează din nou la fiecare schimbare a contului, deci starea acțiunilor urmează dreptul.
  const contDeschis = useContTinut();
  // Panoul „Abonamentul…” cerut de un buton oprit de plan (exportul, senderul; `cereAbonamentul`) și deschis la întoarcerea din
  // Checkout, cu adresa curățată (o reîncărcare nu-l mai deschide). Fără cont deschis, n-are ce arăta (felia 29.A↑e-2).
  useEffect(() => {
    const intoarcere = intoarcereDinAdresa(location.search);
    if (intoarcere !== null) {
      history.replaceState(history.state, '', adresaFaraIntoarcere(location.pathname, location.search, location.hash));
      if (contTinut() !== null) { setIntoarcereAbonament(intoarcere); deschideAbonamentul(); }
    }
    const cere = (): void => { if (contTinut() !== null) deschideAbonamentul(); };
    window.addEventListener(EVENIMENT_ABONAMENT, cere);
    return () => { window.removeEventListener(EVENIMENT_ABONAMENT, cere); };
  }, [deschideAbonamentul]);
  const registru = useMemo(() => creeazaRegistru(ACTIUNI_DOCUMENT, contulPermite), []);
  const registruExport = useMemo(() => creeazaRegistru(ACTIUNI_EXPORT, contulPermite), []);
  const registruImport = useMemo(() => creeazaRegistru(ACTIUNI_IMPORT, contulPermite), []);
  const registruVedere = useMemo(() => creeazaRegistru(ACTIUNI_VEDERE, contulPermite), []);
  const registruExtensii = useMemo(() => creeazaRegistru(ACTIUNI_EXTENSII, contulPermite), []);
  const contextVedere: ContextVedere = {
    paleta: () => { setPaleta(true); },
    lista: () => { comutaPanou('lista'); },
    proprietati: () => { comutaPanou('proprietati'); },
    proiectare: () => { deschideFereastra('proiectare'); },
    masina: () => { deschideFereastra('masina'); },
    imprimanta: () => { deschideFereastra('imprimanta'); },
    potriveste: () => { setCadruPotrivire(null); setPotrivire((n) => n + 1); },
    mareste: () => { setZoomCerut((z) => ({ n: z.n + 1, factor: PAS_ZOOM })); },
    micsoreaza: () => { setZoomCerut((z) => ({ n: z.n + 1, factor: 1 / PAS_ZOOM })); },
    traseu: () => { comutaTraseu(); },
    'foaia-anterioara': () => { foaiaVecina(-1); },
    'foaia-urmatoare': () => { foaiaVecina(1); },
    // Pornit, le încadrează pe toate; oprit, încadrează foaia activă (ca Home).
    'toate-foile': () => {
      const da = !toateFoile;
      setToateFoile(da);
      tineToateFoile(da);
      const d = curenta.current.istoric.doc;
      const k = indexFoaieActiva(d, curenta.current.foaie);
      const locuri = locuriFoi(d);
      const ultima = d.foi.length - 1;
      const x0 = locuri[k] ?? 0;
      setCadruPotrivire(da ? {
        x: -x0, y: 0, latime: (locuri[ultima] ?? 0) + (d.foi[ultima]?.stoc.latime ?? 0),
        inaltime: Math.max(...d.foi.map((f) => f.stoc.inaltime)),
      } : null);
      setPotrivire((n) => n + 1);
    },
    tema: () => { schimbaTema(TEME[(TEME.indexOf(tema) + 1) % TEME.length] ?? 'auto'); },
    aspect: () => { gest.ceruta(); setAspect(true); },
    freze: () => { gest.ceruta(); setFreze(true); },
    setari: () => { gest.ceruta(); setSetari(true); },
    proiecte: () => { gest.ceruta(); setProiecte(true); },
    // Ctrl+S (ADR 0370 §4): proiectul filei, scris în fișierul lui legat; nelegat sau cu fișierul schimbat pe disc, fereastra
    // „Proiectele” întreabă. Scrierea vine la cerere, cu bucata fișierului de proiect.
    'salveaza-fisier': () => {
      // Fereastra vine după o promisiune: gestul acțiunii se ia acum (felia 28.1↑v-11).
      const gestCerut = gest.acum;
      void import('./proiectLegat.ts').then((m) => m.laCtrlS(idProiect, t('proiecte.prefix'), () => salvare.current)).then((r) => {
        setFisierSalvat(r.cip);
        if (r.cerere === null) return;
        setCerereProiecte(r.cerere);
        gest.ceruta(gestCerut);
        setProiecte(true);
      }, () => undefined);
    },
    // „Arată cotele” (ADR 0330 §5): setarea „Cotele pe pânză”, adusă cu bucata setărilor cotelor (nu stă în pornire).
    cote: () => { void import('./setariCote.ts').then((m) => { m.comutaPePanza(); }, () => undefined); },
  };
  /**
   * „Trimite la <extensie>” (ADR 0166 §B): formele instanțelor alese, calculate la cerere, spre extensia deschisă care le
   * primește; apoi fereastra ei, ca omul să vadă ce a făcut extensia cu ele (sau refuzul, spus de ea).
   */
  const contextExtensii: ContextExtensii = {
    extensieForme: () => (extensie?.forme ? { nume: extensie.nume } : null),
    selectie: () => curenta.current.selectie,
    // Modulul extensiilor (adus după prima randare) ascultă ancora: fereastra bibliotecii se deschide și ancora se șterge.
    deschideBiblioteca: () => { gest.ceruta(); location.hash = 'biblioteca'; },
    trimiteSelectia: () => {
      const trimite = extensie?.forme;
      if (!trimite) return;
      const { istoric: h, selectie: ales } = curenta.current;
      void import('../extensii/formeSelectie.ts').then((m) => {
        trimite(m.formeSelectie(h.doc, ales, indexFoaieActiva(h.doc, curenta.current.foaie)));
        deschideFereastra(FEREASTRA_EXTENSIE);
      }, (e: unknown) => { jurnal.adauga('fereastra', e); });
    },
  };
  // `docCerere`, `foaieCerere`: documentul și foaia din clipa cererii, ale programului scris (un export ocolit se ține cu ele).
  const contextExport = (
    p?: ParametriExport, cerere = cerereExport.current, semnal?: AbortSignal, docCerere = curenta.current.istoric.doc, foaieCerere = curenta.current.foaie,
  ): ContextExport => ({
    // Exportul e al foii active (ADR 0210 §5): documentul văzut din ea, deci programul ei e cel al unui document doar cu ea.
    document: () => doarFoaia(curenta.current.istoric.doc, curenta.current.foaie),
    toate: () => curenta.current.istoric.doc,
    parametri: () => p ?? { origine: 'stanga-jos', z0: 'sus' },
    ...(semnal ? { semnal: () => semnal } : {}),
    rezultat: (r: RezultatExport) => {
      if (cerere !== cerereExport.current) return;
      exportInCurs.current = false;
      exportCalcul.current = null;
      if (r.ok) {
        // Un fișier, sau câte unul pe freză (ADR 0084), cu numele dat de export (`numeFisier`, cu baza aleasă în fereastră).
        const fisiere = r.fisiere.map((f) => ({ octeti: f.octeti, sha256: f.sha256, linii: f.linii, nume: f.nume }));
        for (const f of fisiere) descarca(f.octeti, f.nume);
        // Dopurile incrustațiilor (ADR 0170 §3): fișierele lor, descărcate după ale foii; nu intră în panoul mașinii (alt
        // semifabricat). Fiecare rând ține numărul dopului și rezumatul lui, pentru fișa de lucru (felia 28.8↑z).
        const dopuri = r.dopuri.flatMap((d, dop) => d.fisiere.map((f) => {
          descarca(f.octeti, f.nume);
          return { ...d.semifabricat, nume: f.nume, linii: f.linii, sha256: f.sha256, dop, rezumat: d.rezumat };
        }));
        // În panoul mașinii ajunge doar un program pe care senderul îl vorbește (familia GRBL); restul se rulează de pe
        // controlerul lui (ADR 0125): un G4 P în ms ar deveni acolo o pauză de ore.
        setUltimulExport(r.sender ? (r.masina ?? fisiere).map(({ octeti, sha256, nume }) => ({ octeti, sha256, nume })) : null);
        setExportOcolit(r.ocolit ? { doc: docCerere, foaie: foaieCerere, program: r.ocolit } : null);
        // Exportul tocmai a scris operațiile: traseul arătat se reface pe documentul exportat.
        if (traseuArat.current) calculeazaTraseu();
        setStareExport({
          ok: true, linii: r.program.linii, sha256: r.program.sha256, avertismente: r.avertismente, rezumat: r.rezumat, simulare: 'calcul',
          ...(r.undeTine ? { undeTine: r.undeTine } : {}), ...(r.inceput.length > 0 ? { inceput: r.inceput } : {}),
          ...(r.ocolite ? { ocolite: r.ocolite } : {}),
          ...(fisiere.length > 1 ? { fisiere: fisiere.map(({ nume, linii, sha256 }) => ({ nume, linii, sha256 })) } : fisiere[0] ? { nume: fisiere[0].nume } : {}),
          ...(dopuri.length > 0 ? { dopuri } : {}), ...(r.foi ? { foi: r.foi } : {}),
        });
        // „Trimite la mașină” (felia 28.1↑d): un program pe care senderul îl vorbește intră în Mașina, fără să pornească, și
        // dialogul se închide (fără simulare); altfel dialogul rămâne, cu motivul lângă rezultat.
        if (trimiteLaMasina.current && r.sender) {
          duInMasina();
          return;
        }
        // Simularea vine după fișier: descărcarea nu o așteaptă. Un eșec al ei (nu un refuz) intră în jurnal.
        opresteSimularea();
        const ac = new AbortController();
        simulareInCurs.current = ac;
        void r.simulare(ac.signal).then((s) => {
          if (ac.signal.aborted || cerere !== cerereExport.current) return;
          simulareInCurs.current = null;
          if (!s.ok && s.eroare) jurnal.adauga('promisiune', new Error(`simularea: ${s.motiv}`));
          setStareExport((v) => (v?.ok && v.simulare === 'calcul' ? { ...v, simulare: s } : v));
        }, (e: unknown) => { jurnal.adauga('promisiune', e); });
      } else {
        // Refuzul, cu ce poartă (confirmarea ieșirii, atingerile mandrinei): aceeași formă în starea ferestrei.
        setStareExport(r);
      }
    },
  });
  const doc = istoric.doc;
  // Foaia activă (ADR 0210 §1): pânza, lista, panoul, traseul și exportul sunt ale ei.
  const foaie = doc.foi[indexActiva] ?? documentNou(FOAIA_IMPLICITA).foi[0];
  // Freza foii active, cât e deschis importul: liniile mediane ale unei imagini o compară cu grosimea trăsăturilor (ADR 0222 §5).
  const frezaImport = coadaImport ? sculaFoii(doc, foaie?.id)?.diametru : undefined;
  const foaieStoc = foaie?.stoc;
  /** „Foaia N”, numele arătat al unei foi fără nume (ADR 0210 §1). */
  const sablonFoaie = (n: number): string => t('foaia.n', { n: String(n) });
  // Documentul văzut din foaia activă (ADR 0210 §5), pentru panou și pentru fereastra exportului: ținut, ca să nu se refacă la
  // fiecare randare.
  const docActiv = useMemo(() => doarFoaia(doc, idActiva), [doc, idActiva]);
  // Foile de lângă cea activă, pe rândul pânzei (ADR 0210 §1, felia 11.1↑b): locul, numele și desenul fiecăreia. Desenul unei
  // foi se ține cât rămân aceeași foaie și aceleași piese: o editare pe foaia activă nu le reface pe celelalte.
  const desenFoi = useRef(new WeakMap<Document['foi'][number], { readonly piese: Document['piese']; readonly forme: ReturnType<typeof listaDesen> }>());
  const vecine = useMemo(() => {
    if (!toateFoile || doc.foi.length < 2) return NICIO_VECINA;
    const locuri = locuriFoi(doc);
    const x0 = locuri[indexActiva] ?? 0;
    return doc.foi.flatMap((f, k) => {
      if (k === indexActiva) return [];
      let d = desenFoi.current.get(f);
      if (d?.piese !== doc.piese) {
        d = { piese: doc.piese, forme: listaDesen(doc, k) };
        desenFoi.current.set(f, d);
      }
      return [{ id: f.id, x: (locuri[k] ?? 0) - x0, y: 0, latime: f.stoc.latime, inaltime: f.stoc.inaltime, nume: numeFoaie(f, k, sablonFoaie), forme: d.forme }];
    });
  }, [doc, indexActiva, toateFoile, limbaActiva]);
  // Foile de pe pânză, cu cea activă (ADR 0210 §1, felia 11.1↑c): sub fiecare, rândul comenzilor din meniul ei.
  const foiPePanza = useMemo(() => {
    const una = (f: Document['foi'][number], k: number, x: number) => ({
      id: f.id, nume: numeFoaie(f, k, sablonFoaie), x, latime: f.stoc.latime, inaltime: f.stoc.inaltime, piese: f.instante.length, activa: k === indexActiva,
    });
    const activa = doc.foi[indexActiva];
    if (!activa) return [];
    if (!toateFoile || doc.foi.length < 2) return [una(activa, indexActiva, 0)];
    const locuri = locuriFoi(doc);
    const x0 = locuri[indexActiva] ?? 0;
    return doc.foi.map((f, k) => una(f, k, (locuri[k] ?? 0) - x0));
  }, [doc, indexActiva, toateFoile, limbaActiva]);
  // Imaginile foii active (ADR 0272): octeții citiți din baza lor la cerere; cele vizibile, pe pânză, sub vectori.
  const octetiImagini = useOctetiImagini(foaie?.imagini);
  const imaginiFoii = useMemo(() => imaginiPentruPanza(foaie?.imagini, octetiImagini), [foaie?.imagini, octetiImagini]);
  // Reliefurile foii active (ADR 0310 §7): umbrite, peste imagini, sub vectori. În pornire stă doar verificarea; desenul
  // (`ReliefuriFoii`, cu baza și workerul) vine la cerere, doar cu un relief sau un model 3D pe foaie (ADR 0350 §8).
  const areReliefuri = useMemo(() => {
    const puse = new Set((foaie?.instante ?? []).map((i) => i.piesa));
    return doc.piese.some((p) => puse.has(p.id) && areReliefSauModel(p.radacina));
  }, [doc.piese, foaie?.instante]);
  const [imaginiRelief, setImaginiRelief] = useState<readonly ImaginePeFoaie[]>([]);
  const [deseneRelief, setDeseneRelief] = useState<ReadonlyMap<string, { readonly z: { readonly min: number; readonly max: number } | null } | null>>(new Map());
  const imaginiPanza = useMemo(
    () => (areReliefuri && imaginiRelief.length > 0 ? [...imaginiFoii, ...imaginiRelief] : imaginiFoii), [imaginiFoii, imaginiRelief, areReliefuri]);
  // Piesele puse de mai multe ori (ADR 0210 §2): câte instanțe are fiecare piesă și a câta e fiecare instanță, în ordinea
  // proiectului (foile, apoi instanțele lor), pentru „(4 din 12)” din listă.
  const surori = useMemo(() => {
    const n = new Map<string, number>();
    const k = new Map<string, number>();
    for (const f of doc.foi) for (const i of f.instante) {
      const c = (n.get(i.piesa) ?? 0) + 1;
      n.set(i.piesa, c);
      k.set(i.id, c);
    }
    return { n, k };
  }, [doc]);
  // Lista de desen și elementele în lume se refac doar când se schimbă documentul sau foaia activă.
  const lume = useMemo(() => elementeFoaie(doc, indexActiva), [doc, indexActiva]);
  // Fără straturile ascunse doar pe ecran (fila Vectori a Clasicului, felia 28.2↑-14): pânza nu le desenează.
  const straturi = useSyncExternalStore(straturiEcran.asculta, straturiEcran.citeste);
  const forme = useMemo(() => listaDesen(doc, indexActiva, straturi?.ascunse), [doc, indexActiva, straturi]);
  // Avertismentele: tot după fiecare schimbare a documentului; în bara de jos și în listă, niciodată pe pânză. Ale plăcuțelor
  // (textul ieșit din plăcuță, ADR 0210 §4) vin cu judecata lor, adusă la cerere când documentul are plăcuțe.
  const [placuteGata, setPlacuteGata] = useState(false);
  const arePlacute = doc.foi.some((f) => f.instante.some((i) => i.texte));
  useEffect(() => {
    if (arePlacute && !placuteGata) import('../model/placuteIesire.ts').then(() => { setPlacuteGata(true); }, () => undefined);
  }, [arePlacute, placuteGata]);
  const avert = useMemo(() => avertismente(doc, indexActiva), [doc, indexActiva, placuteGata]);
  // Hărțile listei, o dată pe document: un rând costă cât elementele lui, nu cât toată foaia.
  const harti = useMemo(() => {
    const peInstanta = new Map<string, ElementLume[]>();
    for (const e of lume) {
      const l = peInstanta.get(e.instanta);
      if (l) l.push(e);
      else peInstanta.set(e.instanta, [e]);
    }
    const piese = new Map(doc.piese.map((p) => [p.id, p]));
    const piesaInstantei = new Map((foaie?.instante ?? []).map((i) => [i.id, piese.get(i.piesa)]));
    // O plăcuță (ADR 0210 §4) se numește după textul ei (primul rând), nu după șablon.
    const nume = new Map((foaie?.instante ?? []).map((i) => [i.id, (i.texte && Object.values(i.texte)[0]?.continut.split('\n')[0]?.trim()) || piese.get(i.piesa)?.nume]));
    return { peInstanta, nume, piesaInstantei, dupaIdLume: new Map(lume.map((e) => [e.idLume, e])) };
  }, [lume, doc, foaie]);
  // Selecția ține instanțe; doar cele care există încă se arată (o anulare le poate scoate de pe foaie).
  const selectieValida = useMemo(() => selectie.filter((id) => harti.nume.has(id)), [selectie, harti]);
  // Pânza primește elementele în lume ale instanțelor alese, și cutia lor (bara selecției stă lângă ea).
  const [selectieDesen, cutieSelectie] = useMemo(() => {
    const elemente = selectieValida.flatMap((id) => harti.peInstanta.get(id) ?? []);
    const cutie = elemente.reduce((c, e) => uneste(c, cutieElement(e)), CUTIE_GOALA);
    return [elemente.map((e) => e.idLume), elemente.length > 0 ? cutie : null] as const;
  }, [selectieValida, harti]);

  const nesalvat = (): boolean => curenta.current.istoric.doc !== salvat.current;
  // Închiderea sau reîncărcarea filei, cu muncă nesalvată: browserul întreabă (felia 3.Bv), și când fila nu scrie deloc
  // (proiectul nu se deschide, fără memorie, conflict) sau salvarea a căzut.
  useEffect(() => {
    const laPlecare = (e: BeforeUnloadEvent): void => {
      if (plecare.current || !nesalvat()) return;
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', laPlecare);
    return () => { window.removeEventListener('beforeunload', laPlecare); };
  }, []);

  // Salvarea: fiecare document nou (după o comandă, o anulare sau o refacere) pleacă în IndexedDB, doar din fila care scrie.
  useEffect(() => {
    const dep = depozit.current;
    if (mod !== 'scriitor' || !dep || doc === dinBaza.current) return;
    // Documentul s-a schimbat: „Salvat în fișier” nu mai e adevărat.
    setFisierSalvat(null);
    const scrisa = dep.scrie(doc);
    const actiune = actiuneScrisa.current;
    // Lista proiectelor ține minte când a fost salvat fiecare, ce acțiune a scris versiunea (ADR 0370 §5) și, puțin după,
    // desenul foii lui active (§1): la cerere, în afara pornirii. Cine așteaptă salvarea așteaptă și nota ei.
    // Un document întrecut de altul mai nou n-are versiunea lui: nota o scrie cel care l-a întrecut.
    const cuNota = scrisa.then((scris) => (scris === doc ? import('./proiecteBaza.ts').then((m) => m.dupaSalvare(idProiect, Date.now(), t('proiecte.prefix'), doc, indexActiva, actiune)).catch(() => undefined) : undefined));
    // Cine așteaptă salvarea nu primește căderea ei: aceasta se spune mai jos.
    salvare.current = cuNota.catch(() => undefined);
    scrisa.then(
      (scris) => { salvat.current = scris; setEroareSalvare(null); },
      (e: unknown) => {
        jurnal.adauga('salvare', e);
        // Altă filă a salvat între timp: fila asta nu mai scrie, ca să nu acopere versiunea aceea.
        if (e instanceof ConflictDeScriere) setMod('conflict');
        else setEroareSalvare(e instanceof Error ? e.message : String(e));
      },
    );
  }, [doc, mod, jurnal]);

  // Numele proiectului în titlul filei (ADR 0370 §6): din lista proiectelor, adusă la cerere, după prima randare. Pe telefon,
  // un proiect legat de cont e doar de citit (ADR 0371 §5, felia 15.C↑e-5).
  useEffect(() => {
    // Ambele citiri rămân legate de `catch`: fără IndexedDB cad, iar căderea e o condiție de operare, nu o eroare de raportat.
    void import('./proiecteBaza.ts').then((m) => Promise.all([
      m.puneTitlulProiectului(idProiect, t('proiecte.prefix')),
      peTelefon() ? m.legaturaContului(idProiect).then((leg) => {
        if (leg === null) return;
        telefonCont.current = true;
        setMod((x) => (x === 'scriitor' ? 'telefon-cont' : x));
      }) : undefined,
    ])).catch(() => undefined);
  }, [idProiect]);

  // Pe telefon, cu contul deschis, pornirea pe o planșă goală arată întâi proiectele din cont (ADR 0371 §5), o singură dată.
  useEffect(() => {
    const c = contTinut();
    if (config.ok && proiecteleLaPornire({ telefon: peTelefon(), cont: c !== null && c.drept !== null, gol: planseGoale(curenta.current.istoric.doc) })) {
      setCerereProiecte('cont');
      setProiecte(true);
    }
    // Doar la pornire: contul deschis mai târziu nu schimbă ce s-a arătat.
  }, []);

  // Imaginile foilor nefolosite (ADR 0272 §2): curățate o dată, în fila care scrie, după ce s-a liniștit pornirea.
  useEffect(() => {
    const ceas = mod !== 'scriitor' ? undefined : setTimeout(() => {
      // Coșul proiectelor, apoi resursele nefolosite (`curatareResurse.ts`), la cerere.
      // O bucată care nu vine ajunge la jurnal prin ascultătorul promisiunilor.
      void import('./curatareResurse.ts').then((m) => m.curata(() => curenta.current.istoric.doc, idProiect, jurnal));
    }, 10_000);
    return () => { clearTimeout(ceas); };
  }, [mod, jurnal]);

  const context = (extra: Partial<Pick<ContextDocument, 'selectie' | 'deplasare' | 'punct' | 'dinNou' | 'jurnal' | 'alese' | 'operatiiNoi' | 'rolNou' | 'importNou' | 'locImport' | 'imagineImport' | 'pozitieNoua' | 'rotireNoua' | 'stocNou' | 'ghidajeNoi' | 'imaginiNoi' | 'deplasari' | 'formaNoua' | 'transformare' | 'formaEditata' | 'nodEditat' | 'instantaEditata' | 'foaieAleasa' | 'foaieTinta' | 'etichetaNoua' | 'cateInTotal' | 'grupareSurori' | 'asezare' | 'textNou' | 'feliere' | 'formeNoi'>> = {}): ContextDocument => ({
    istoric: () => curenta.current.istoric,
    scrie: (h) => { curenta.current = { ...curenta.current, istoric: h }; actiuneScrisa.current = actiuneInCurs(); setIstoric(h); },
    selectie: () => curenta.current.selectie,
    selecteaza: (ids) => { curenta.current = { ...curenta.current, selectie: ids }; setSelectie(ids); },
    doarCitire: () => doarCiteste(mod),
    foaie: () => curenta.current.foaie,
    activeazaFoaie,
    ...(legareEditare.current ? { legaCaile: legareEditare.current } : {}),
    ...extra,
  });

  useEffect(() => {
    document.documentElement.lang = limbaActiva;
  }, [limbaActiva]);

  // Alegerea cu clicul (distanța la contur, `actiuniAlegere.ts`) vine la cerere, imediat după montare: doar un clic dat în
  // primele clipe o așteaptă (și se aplică la sosirea ei).
  useEffect(() => { incarcaAlegerea().catch(() => undefined); }, []);
  // Dialogurile și fereastra Mașina, aduse în fundal după pornire (vezi `DialogNeincarcat`); și dicționarele ambelor limbi
  // (pornirea a adus doar limba activă): schimbarea limbii nu mai așteaptă rețeaua.
  useEffect(() => {
    const id = setTimeout(() => {
      for (const l of LIMBI) void incarcaLimba(l).catch(() => undefined);
      void incarcaDialogExport().catch(() => undefined);
      void incarcaDialogImport().catch(() => undefined);
      void incarcaPaleta().catch(() => undefined);
      void incarcaProprietati().catch(() => undefined);
      void incarcaNivelPiesa().catch(() => undefined);
      void incarcaMeniuFoaie().catch(() => undefined);
      void incarcaRaport().catch(() => undefined);
      void incarcaMasina().catch(() => undefined);
      preincarcaImport();
    }, 1_000);
    return () => { clearTimeout(id); };
  }, []);

  /**
   * Ușa unică a acțiunilor de document. Cât e deschis dialogul de export, nicio acțiune nu rulează, oricare ar fi calea:
   * o scurtătură, un buton atins cu Tab sau o tragere pornită înainte de dialog. Confirmarea unei ieșiri din foaie rămâne
   * a desenului pe care omul îl vede.
   */
  const dialogDeschis = useRef(false);
  const altDialog = coadaImport !== null || cerereLucrare !== null || modalExtensii || modalMasina || dialogAsezare || aspect || freze || abonament || setari || proiecte || raport !== null;
  dialogDeschis.current = dialogExport || altDialog;
  /** Doar fereastra exportului, ascunsă cât ține modul urechilor sau al încrucișărilor (nu și Setări, Proiecte… deschise peste el). */
  const doarExportInMod = useRef(false);
  doarExportInMod.current = modDinExport && !altDialog;
  /** Un dialog sau paleta: aplicația de sub ele e inertă. Cât pui urechile pe desen (ADR 0211), pânza lucrează; o altă fereastră deschisă peste mod o face din nou inertă (28.2↑-10). */
  const modal = (dialogDeschis.current && !doarExportInMod.current) || paleta;
  const modalRef = useRef(modal);
  modalRef.current = modal;
  useEffect(() => {
    const cuFisiere = (e: DragEvent): boolean => [...(e.dataTransfer?.types ?? [])].includes('Files');
    const peste = (e: DragEvent): void => { if (cuFisiere(e)) e.preventDefault(); };
    const lasa = (e: DragEvent): void => {
      // Pânza le-a primit deja (cu locul lor): aici doar cele lăsate în afara ei.
      if (!cuFisiere(e) || e.defaultPrevented) return;
      e.preventDefault();
      // Lăsate peste Mașina, nu pornesc un import în desenul acoperit (ADR 0132 §3); browserul nici nu le deschide.
      if (!modalRef.current && fereastraRef.current === 'proiectare') pornesteImportRef.current([...(e.dataTransfer?.files ?? [])], null);
    };
    window.addEventListener('dragover', peste);
    window.addEventListener('drop', lasa);
    return () => {
      window.removeEventListener('dragover', peste);
      window.removeEventListener('drop', lasa);
    };
  }, []);
  const ruleazaDocument = (id: string, ctx: ContextDocument): RezultatActiune => {
    // Cât ține modul urechilor sau al încrucișărilor, deschis din fereastra exportului, trec doar acțiunile care nu scriu
    // documentul: Lipire, Grilă, uneltele (felia 28.2↑-10). Orice schimbare a desenului ar schimba nodurile de sub mod, iar
    // locurile urechilor, scrise la „Gata”, ar rămâne pe noduri care nu mai sunt.
    if (dialogDeschis.current && !(doarExportInMod.current && permisaInMod(id))) return { ok: false, motiv: 'motiv.nimic-ales' };
    return ruleaza(registru, id, ctx);
  };
  /**
   * „Arată traseul” (ADR 0038 §2): cu traseul arătat și la zi, îl ascunde; altfel calculează programul documentului de
   * acum, în workerul CAM (ADR 0109), cu cipul „se calculează” cât durează. Un calcul pornit după el îl anulează pe cel vechi.
   */
  const comutaTraseu = (): void => {
    const d = curenta.current.istoric.doc;
    // Și un refuz pentru documentul de acum se ascunde: altfel butonul nu se mai putea dezapăsa (recenzia 2.8e, F3).
    if (traseu?.arata && (traseu.stare === 'gata' || traseu.stare === 'refuz') && traseu.rev === d.rev) {
      setTraseu({ ...traseu, arata: false });
      return;
    }
    calculeazaTraseu();
  };
  /** Programul documentului de acum, pentru traseu; și după un export reușit, dacă traseul e arătat (ADR 0038 §2). */
  const calculeazaTraseu = (): void => {
    const d = curenta.current.istoric.doc;
    const cerere = ++cerereTraseu.current;
    traseuInCurs.current?.ac.abort();
    const ac = new AbortController();
    traseuInCurs.current = { ac, rev: d.rev };
    // Un strat care nu e „ok” (context pierdut, WebGL indisponibil) se montează din nou, cu un canvas și un context noi;
    // un „ok” pus peste canvasul vechi, cu contextul tot pierdut, lăsa traseul nedesenat și fără cip (recenzia 2.8e, F4).
    if (stareStrat !== 'ok') {
      setCheieStrat((k) => k + 1);
      setStareStrat('ok');
    }
    const refuz = (motiv: string): void => {
      if (cerere === cerereTraseu.current) setTraseu({ arata: true, stare: 'refuz', rev: d.rev, miscari: null, motiv });
    };
    // Mesajele cipului vin înaintea lui (ale traseului, ca date, ADR 0086), apoi CAM-ul, în worker.
    Promise.all([import('../ui/actiuniExportCalcul.ts'), import('../i18n/traseu.ts').then((m) => m.gata)]).then(([calc]) => {
      if (cerere !== cerereTraseu.current) return;
      calc.traseuPanza(doarFoaia(d, curenta.current.foaie), ac.signal, d.rev, {
        viu: () => cerere === cerereTraseu.current, pune: setTraseu, terminat: () => { traseuInCurs.current = null; }, refuz,
        cazut: (e) => { jurnal.adauga('promisiune', e); },
      });
    }, (e: unknown) => { refuz(e instanceof Error ? e.message : String(e)); });
  };
  const calculeazaTraseuRef = useRef(calculeazaTraseu);
  calculeazaTraseuRef.current = calculeazaTraseu;
  // Un document schimbat anulează calculul traseului pornit pe altă revizie (ADR 0109): workerul lui se oprește. Cât traseul
  // e arătat, se calculează din nou după `INTARZIERE_TRASEU_MS` fără altă schimbare (ADR 0112 §8): până atunci, traseul de
  // dinainte rămâne, stins, sub „se calculează” (și un refuz). Ascuns, nu se calculează nimic.
  const traseuArata = traseu?.arata === true;
  const traseuRev = traseu?.rev;
  useEffect(() => {
    const c = traseuInCurs.current;
    if (c && c.rev !== doc.rev) {
      c.ac.abort();
      traseuInCurs.current = null;
      cerereTraseu.current++;
    }
    if (!traseuArata) {
      setTraseu((v) => (v?.stare !== 'calcul' ? v : v.miscari ? { ...v, stare: 'gata' } : null));
      return undefined;
    }
    if (traseuRev === doc.rev) return undefined;
    setTraseu((v) => (v && v.stare !== 'calcul' ? { ...v, stare: 'calcul', motiv: null } : v));
    const ceas = setTimeout(() => {
      // Un calcul pornit între timp pe documentul de acum (T) rămâne.
      if (traseuInCurs.current?.rev !== curenta.current.istoric.doc.rev) calculeazaTraseuRef.current();
    }, INTARZIERE_TRASEU_MS);
    return () => { clearTimeout(ceas); };
  }, [doc.rev, traseuArata, traseuRev]);
  // O altă foaie activă (ADR 0210 §1): traseul arătat era al celei de dinainte; se calculează din nou, pentru cea nouă.
  const foaieTraseu = useRef(idActiva);
  useEffect(() => {
    if (foaieTraseu.current === idActiva) return;
    foaieTraseu.current = idActiva;
    if (!traseuArata) return;
    setTraseu((v) => (v ? { ...v, stare: 'calcul', miscari: null, motiv: null } : v));
    calculeazaTraseuRef.current();
  }, [idActiva, traseuArata]);
  // Bucățile stratului: din program, la treapta de zoom și sub buget (modulul vine la cerere, cu stratul).
  const miscariTraseu = traseu?.arata ? traseu.miscari : null;
  useEffect(() => {
    if (!miscariTraseu || treapta === null) {
      setTraseuPregatit(null);
      return;
    }
    let viu = true;
    import('./traseuDesen.ts').then(({ siruriInBuget, bucatiDinSiruri, tolerantaDinTreapta }) => {
      if (!viu) return;
      const r = siruriInBuget(miscariTraseu, tolerantaDinTreapta(treapta), bugetTraseu);
      setTraseuPregatit({ bucati: bucatiDinSiruri(r.siruri), rarit: r.rarit || r.pesteBuget });
    }, () => { if (viu) setTraseuPregatit(null); });
    return () => { viu = false; };
  }, [miscariTraseu, treapta, bugetTraseu]);
  // Clicul pe traseu (ADR 0183 §1, felia 10.5↑b): calculul lui vine la cerere, cu primul traseu arătat.
  const [alegereTraseu, setAlegereTraseu] = useState<typeof import('./traseuAlegere.ts') | null>(null);
  useEffect(() => {
    if (!miscariTraseu || alegereTraseu) return;
    import('./traseuAlegere.ts').then((m) => { setAlegereTraseu(m); }, (e: unknown) => { jurnal.adauga('promisiune', e); });
  }, [miscariTraseu, alegereTraseu, jurnal]);
  /** Instanța foii active a mișcării de tăiere de lângă un punct (mm), cât traseul e arătat; altfel lipsă. */
  const instanteFoii = foaie?.instante;
  const traseuLa = useMemo(() => {
    if (!alegereTraseu || !miscariTraseu) return undefined;
    const ids = instanteFoii?.map((i) => i.id) ?? [];
    return (x: number, y: number, toleranta: number): string | null => {
      const el = alegereTraseu.elementPeTraseu(miscariTraseu, x, y, toleranta);
      return el === null ? null : alegereTraseu.instantaElementului(el, ids);
    };
  }, [alegereTraseu, miscariTraseu, instanteFoii]);
  // Timpul jobului de lângă traseu (ADR 0046 §8): același calcul ca rezumatul exportului (postul pe montajul stânga-jos, Z0
  // sus, apoi estimarea), în workerul CAM (ADR 0109), după ce traseul s-a desenat; se reface și când se schimbă `$$`-ul din
  // „Mașina mea” (ADR 0295), fără CAM. O schimbare îl anulează pe cel vechi.
  const programTraseu = traseu?.arata && traseu.stare === 'gata' ? traseu.program : undefined;
  useEffect(() => {
    if (!programTraseu || !foaieStoc) return;
    const ac = new AbortController();
    let calcul: AbortController | null = null;
    import('../ui/actiuniExportCalcul.ts').then((calc) => {
      if (ac.signal.aborted) return;
      // Cu alt `$$`, timpul vechi nu mai e al lui: pleacă până vine cel nou.
      const stop = calc.cuSetariMasina((setari, prima) => {
        calcul?.abort();
        const c = new AbortController();
        calcul = c;
        if (!prima) setTimpTraseu(null);
        calc.timpTraseu(programTraseu, foaieStoc, setari, c.signal).then((r) => {
          if (!c.signal.aborted) setTimpTraseu({ program: programTraseu, r });
        }, (e: unknown) => {
          if (c.signal.aborted || e instanceof calc.CalculAnulat) return;
          jurnal.adauga('promisiune', e);
          // Ca un refuz al estimării: cipul și fila Trasee spun că timpul lipsește, nu „se calculează” la nesfârșit.
          void calc.timpRespins().then((r) => { if (!c.signal.aborted) setTimpTraseu({ program: programTraseu, r }); });
        });
      });
      ac.signal.addEventListener('abort', () => { stop(); calcul?.abort(); });
    }, () => { if (!ac.signal.aborted) setTimpTraseu(null); });
    return () => { ac.abort(); };
  }, [programTraseu, foaieStoc]);
  // Stins: programul unui document de dinainte (și un refuz pentru el nu mai e motivul de acum, recenzia 2.8e, F3), sau
  // programul vechi ținut sub cipul „se calculează” (F5).
  const traseuVechi = traseu !== null && traseu !== undefined
    && ((traseu.stare !== 'calcul' && traseu.rev !== doc.rev) || traseu.stare === 'calcul');

  /** Un câmp al panoului de proprietăți (ADR 0038 §4): acțiunea lui, cu rezultatul (motivul unui refuz rămâne în câmp). */
  const aplicaDinPanou = (id: string, extra: Parameters<typeof context>[0]): RezultatActiune => {
    if (dialogDeschis.current) return { ok: false, motiv: 'motiv.nimic-ales' };
    return ruleaza(registru, id, context(extra));
  };

  /** Contextul importului înainte de alegerea fișierului: doar starea butonului (fila care doar citește îl oprește). */
  const importFaraFisier = (): ContextImport => contextImport(null, { pxPeTol: 96, unitate: 'mm', unitateWmf: 'px', pagina: 1 }, () => undefined);
  /** Starea oricărei acțiuni din bare și din paletă, citită din registrul ei. */
  const stareActiune = (id: string): RezultatActiune => (
    id === 'import.svg' ? stare(registruImport, id, importFaraFisier())
      : registruExport.actiuni.has(id) ? stare(registruExport, id, contextExport())
        : registruVedere.actiuni.has(id) ? stare(registruVedere, id, contextVedere)
          : registruExtensii.actiuni.has(id) ? stare(registruExtensii, id, contextExtensii) : stare(registru, id, context()));
  const etichetaStiuta = (id: string): CheieSimpla | undefined => (registru.actiuni.get(id) ?? registruImport.actiuni.get(id)
    ?? registruExport.actiuni.get(id) ?? registruVedere.actiuni.get(id) ?? registruExtensii.actiuni.get(id))?.eticheta;
  const eticheta = (id: string): CheieSimpla => etichetaStiuta(id) ?? 'motiv.actiune-necunoscuta';
  /** Numele unei acțiuni, în limba de acum; null pentru una pe care niciun registru n-o are. */
  const numeActiune = (id: string): string | null => {
    const e = etichetaStiuta(id);
    return e === undefined ? null : t(e);
  };
  /**
   * O acțiune aleasă din bară, din bara selecției, din paletă sau de la tastatură. Importul cere întâi fișierul, iar
   * exportul își deschide dialogul (ca butoanele de până acum); restul rulează prin registrul lor. Cât e deschis un
   * dialog, nimic nu rulează. O comandă a desenului aleasă din Mașina (din paletă) întoarce întâi la Proiectare (ADR 0132 §3):
   * omul vede ce face; motivul unui refuz merge la modulul editării (`refuzEditare`), care îl spune lângă butoane.
   */
  /** Fereastra exportului: „Exportă”, programul sau „Trimite la mașină” (cu butonul ei, ADR 0250 §6). */
  const deschideExportul = (id: 'export.gcode' | 'export.program' | 'export.trimite' | 'export.vectori' | 'export.ordine'): void => {
    gest.ceruta();
    trimiteLaMasina.current = id === 'export.trimite';
    setTrimiteExport(trimiteLaMasina.current);
    setStareExport(null);
    // „Exportă” se deschide pe formatul ales ultima oară; programul și „Trimite la mașină”, pe G-code (ADR 0294).
    // „Exportă vectori” (felia 28.2↑-7), pe DXF.
    setFormatExport(id === 'export.gcode' ? formatTinut.current : id === 'export.vectori' ? 'dxf' : 'gcode');
    setDialogExport(true);
  };
  /** Acțiunile tuturor registrelor, cu starea de acum: paleta și bara de meniuri a Clasicului (felia 28.2↑-3). */
  const elementeRegistre = () => [
    ...toate(registruImport, importFaraFisier()), ...toate(registruExport, contextExport()),
    ...toate(registru, context()), ...toate(registruVedere, contextVedere), ...toate(registruExtensii, contextExtensii),
  ];
  /**
   * Rulează acțiunea prin ușa ei; întoarce dacă a mers (clipboardul pune marcajul doar atunci, felia 28.2↑-8). Gestul care a
   * ales-o în paletă (Enter sau clic) stă în `gest.acum` cât rulează, iar o fereastră cerută de ea îl ia de acolo
   * (`gestActiune.ts`, felia 28.1↑v-11).
   */
  const executa = (id: string): boolean => {
    if (dialogDeschis.current) return false;
    // Rândurile Mașinii își arată singure fereastra (`arata`, în panoul ei), deci nu trec întâi prin Proiectare (felia 28.2↑-9).
    if (fereastraRef.current !== 'proiectare' && !ORIUNDE.has(id) && !id.startsWith('masina.')) deschideFereastra('proiectare');
    const s = stareActiune(id);
    if (!s.ok) {
      // Registrul spune singur rulările (ADR 0262); refuzul de aici și alegerea fișierului nu trec prin el.
      utilizarea.actiune(id, s.motiv);
      spuneRefuzul(id, s.motiv);
      return false;
    }
    if (id === 'import.svg') {
      utilizarea.actiune(id, 'ok');
      gest.ceruta();
      fisierImport.current?.click();
    }
    // Rândurile exportului din modulul editării (felia 28.2↑-7) au starea acolo; fereastra o deschide tot carcasa.
    else if (id === 'export.raport') {
      gest.ceruta();
      setRaport({ origine: 'stanga-jos', z0: 'sus' });
    }
    else if (id.startsWith('export.')) deschideExportul(id as Parameters<typeof deschideExportul>[0]);
    else if (registruVedere.actiuni.has(id)) ruleaza(registruVedere, id, contextVedere);
    else if (registruExtensii.actiuni.has(id)) ruleaza(registruExtensii, id, contextExtensii);
    else {
      const r = ruleazaDocument(id, context());
      if (!r.ok) spuneRefuzul(id, r.motiv);
      else refuzuriAsteptate.current = [];
      return r.ok;
    }
    refuzuriAsteptate.current = [];
    return true;
  };

  useEffect(() => {
    const tasta = (e: KeyboardEvent): void => {
      // F6 și Shift + F6 (felia 28.1↑g): prin zonele aranjamentului, și dintr-un câmp; sub un dialog sau paletă, nu.
      if (e.key === 'F6' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        if (modal || document.activeElement?.closest('dialog, [role="dialog"], [role="menu"]')) return;
        e.preventDefault();
        const ordine = aranjament.regiuni, inapoi = e.shiftKey;
        void import('./regiuniF6.ts').then((m) => { m.mutaRegiunea(ordine, inapoi); }, (er: unknown) => { jurnal.adaugaLocala('promisiune', er); });
        return;
      }
      const id = actiuneaTastei(tastaApasata(e));
      if (!id || TASTE_CLIPBOARD.has(id)) return;
      // Într-un câmp, tastele sunt ale câmpului; doar Ctrl+S salvează și de acolo (altfel browserul ar salva pagina).
      if (id !== 'vedere.salveaza-fisier' && (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement)) return;
      // În Mașina, tastele desenului (Delete, Ctrl+Z, săgețile modulului editării) nu ating desenul acoperit (ADR 0132 §3):
      // merge doar paleta; restul tastelor rămân ale browserului.
      if (fereastraRef.current !== 'proiectare' && !ORIUNDE.has(id)) return;
      // Ctrl+D ar pune altfel pagina la favorite, iar Ctrl+K ar căuta în bara browserului.
      e.preventDefault();
      if (!paleta) executa(id);
    };
    window.addEventListener('keydown', tasta);
    return () => { window.removeEventListener('keydown', tasta); };
  });

  // Pe live, diagnosticul nu există.
  if (diagnostic === 'eroare-de-randare' && config.ok && config.config.instanta !== 'live') return <EroareProvocata />;

  const instanta = config.ok ? config.config.instanta : t('app.instanta.necunoscuta');
  const elementeInstanta = (id: string): readonly ElementLume[] => harti.peInstanta.get(id) ?? [];
  const numePiesa = (id: string): string | undefined => harti.nume.get(id);
  const selectata = selectieValida.length === 1 && selectieValida[0] !== undefined ? selectieValida[0] : null;
  const descriereLume = (idLume: string): string => {
    const e = harti.dupaIdLume.get(idLume);
    return e ? descriere(e) : idLume;
  };
  /** Un avertisment, în cuvinte: forma care iese din foaie, sau plăcuța din care iese textul, cu numele ei din listă. */
  const textAvertisment = (a: Avertisment): string => (a.tip === 'iese-din-foaie'
    ? t('avertisment.iese-din-foaie', { descriere: descriereLume(a.id) }) : t('avertisment.text-iese-din-placuta', { nume: numePiesa(a.id) ?? a.id }));
  const avertInstanta = new Map<string, string[]>();
  for (const a of avert) {
    const text = textAvertisment(a);
    const l = avertInstanta.get(a.instanta);
    if (l) l.push(text);
    else avertInstanta.set(a.instanta, [text]);
  }
  const alese = new Set(selectieValida);
  // Arborele proiectului (ADR 0024): sub fiecare instanță, piesa ei (câte forme) și operațiile ei, direct din document.
  const randuri: RandLista[] = (foaie?.instante ?? []).map((i) => ({
    id: i.id,
    descriere: descriereInstanta(elementeInstanta(i.id), numePiesa(i.id)),
    legata: (surori.n.get(i.piesa) ?? 0) > 1 ? t('lista.din', { k: String(surori.k.get(i.id) ?? 0), n: String(surori.n.get(i.piesa) ?? 0) }) : null,
    avertisment: avertInstanta.get(i.id)?.join('\n') ?? null,
    selectat: alese.has(i.id),
    elemente: elementeInstanta(i.id).length,
    operatii: harti.piesaInstantei.get(i.id)?.operatii ?? [],
  }));
  const stoc = foaie?.stoc ?? FOAIA_IMPLICITA;
  // Foile proiectului, în listă (ADR 0210 §1): numele; dedesubt, mărimile exacte din document (cu punct, ca descrierile
  // formelor), materialul și câte piese are fiecare.
  const foiLista: FoaieLista[] = doc.foi.map((f, k) => {
    const material = materialFoaie(f);
    const detalii = [t('arbore.foaia', { latime: f.stoc.latime, inaltime: f.stoc.inaltime, grosime: f.stoc.grosime }),
      ...(material === null ? [] : [material]), t('lista.foaie-piese', { n: f.instante.length })];
    return { id: f.id, eticheta: numeFoaie(f, k, sablonFoaie), detalii, piese: f.instante.length, cote: f.cote?.length ?? 0, activa: k === indexActiva };
  });
  /** Ce face lista cu foile (ADR 0210 §1): totul prin registru, ca bara și paleta; meniul foii (la cerere) le cere pe foaia lui. */
  const actiuniFoi: ActiuniFoi = {
    adauga: () => { ruleazaDocument('foaie.adauga', context()); },
    stare: (actiune, id) => stare(registru, actiune, context({ foaieAleasa: () => id })),
    ruleaza: (actiune, id) => { ruleazaDocument(actiune, context({ foaieAleasa: () => id })); },
    // Numele, mărimea și materialul foii stau în panoul de proprietăți, fără selecție: foaia devine activă și panoul se deschide.
    // Cu un dialog deschis (și cât ține modul urechilor, deschis din export), meniul foii nu schimbă foaia activă (28.2↑-11).
    proprietati: (id) => {
      if (dialogDeschis.current) return;
      activeazaFoaie(id);
      curenta.current = { ...curenta.current, selectie: [] };
      setSelectie([]);
      setPanouri((p) => ({ ...p, proprietati: true }));
    },
    // „Așază pe foi…” din meniul foii: foaia devine activă (o alta golește selecția), iar dialogul se deschide pe ea.
    aseaza: (id) => {
      if (dialogDeschis.current) return;
      if (id !== idActiva) {
        activeazaFoaie(id);
        curenta.current = { ...curenta.current, selectie: [] };
        setSelectie([]);
      }
      setDialogAsezare(true);
    },
    // Un rând tras pe altă foaie: îl ia cu selecția lui, dacă e în ea; altfel doar pe el.
    muta: (instanta, spre) => {
      if (dialogDeschis.current) return;
      const sel = curenta.current.selectie.includes(instanta) ? curenta.current.selectie : [instanta];
      curenta.current = { ...curenta.current, selectie: sel };
      setSelectie(sel);
      ruleazaDocument('selectie.muta-pe-foaie', context({ foaieTinta: () => spre }));
    },
  };
  const mesaj = mesajProiect(mod, proiect, motivNecitit);

  /**
   * „Gata” în modul urechilor (ADR 0211, 3a): locurile alese intră în operație, cu modul „alese”, ca o singură comandă (aceeași
   * ușă ca Exportă: `document.aplica-operatii`, gestul ferestrei); fără nicio ureche, operația rămâne „alese”, fără locuri.
   * Urechile operației, dacă documentul nu le are încă, sunt cele ale rândului ferestrei.
   */
  const gataUrechi = (locuri: Readonly<Record<string, readonly LocUreche[]>>): void => {
    const a = urechiAlese;
    setUrechiAlese(null);
    const p = a ? doc.piese.find((x) => x.id === a.piesa) : undefined;
    if (!a || !p) return;
    const cuLocuri = Object.keys(locuri).length > 0;
    const operatii = p.operatii.map((o): Operatie => {
      if (o.id !== a.operatie) return o;
      const { locuri: _vechi, ...baza } = o.urechi ?? { numar: a.numar, latime: a.latime, grosime: a.grosime };
      void _vechi;
      // Copia pune cheile (un id poate fi „__proto__”): răspândirea le creează ca date.
      return { ...o, urechi: { ...baza, mod: 'alese', ...(cuLocuri ? { locuri: { ...locuri } as Record<string, LocUreche[]> } : {}) } };
    });
    ruleaza(registru, 'document.aplica-operatii', context({ operatiiNoi: () => new Map([[p.id, operatii]]) }));
  };
  /** „Gata” în modul încrucișărilor (felia 16.B↑c-2): operațiile piesei, cu punctele întoarse, ca o singură comandă. */
  const gataIncrucisari = (operatii: readonly Operatie[]): void => {
    const a = incrucisariAlese;
    setIncrucisariAlese(null);
    if (a) ruleaza(registru, 'document.aplica-operatii', context({ operatiiNoi: () => new Map([[a.piesa, operatii]]) }));
  };
  /** Foaia are urechi alese (ADR 0211, 4a): semnele lor apar cu „Arată traseul”. */
  const cuUrechiAlese = doc.piese.some((x) => x.operatii.some((o) => o.urechi?.mod === 'alese'));

  /**
   * Exportă: întâi valorile din dialog intră în document, ca o singură comandă (se salvează, Ctrl+Z le scoate), apoi
   * exportul citește documentul. Scrierea trece pe lângă ușa oprită sub dialog: e chiar gestul dialogului. Într-o filă
   * care doar citește, acțiunea e inactivă, iar dialogul n-a lăsat nimic de schimbat. Operațiile noi le face dialogul
   * (`ExportConectat`), din valorile lui.
   */
  const exporta = (noi: ReadonlyMap<string, Operatie[]>, c: CerereExport): void => {
    // Fila care n-a putut citi ultima versiune ar exporta una veche: refuză, cu motivul din bara de jos, în dialog.
    if (mod === 'necitita') {
      setStareExport({ ok: false, motiv: t('depozit.necitita', { motiv: motivNecitit }) });
      return;
    }
    const scris = ruleaza(registru, 'document.aplica-operatii', context({ operatiiNoi: () => noi }));
    // Doar citirea nu oprește exportul (operațiile din document rămân cele de exportat); orice alt refuz, da.
    if (!scris.ok && scris.motiv !== 'motiv.doar-citire') {
      setStareExport({ ok: false, motiv: t(scris.motiv) });
      return;
    }
    // Parametrii, cum i-a dat fereastra (și „Toate foile”, ADR 0210 §5); valorile și ordinea operațiilor sunt scrise mai sus.
    const { valori: _valori, ordine: _ordine, valoriRelief: _relief, ...parametri } = c;
    exportInCurs.current = true;
    opresteSimularea();
    opresteExportul();
    const ac = new AbortController();
    exportCalcul.current = ac;
    const r = ruleaza(registruExport, 'export.program', contextExport(parametri, ++cerereExport.current, ac.signal));
    // Un export refuzat înainte de calcul (nimic de exportat, nicio operație) spune de ce, nu lasă rezultatul vechi.
    if (!r.ok) {
      exportInCurs.current = false;
      exportCalcul.current = null;
      setStareExport({ ok: false, motiv: t(r.motiv) });
    }
  };

  /**
   * Contextul ușilor pentru un fișier și alegerile lui (px-ul unui SVG, unitatea unui DXF sau a unui WMF fără antet, pagina
   * unui PDF); citirea lui o face dialogul (`ImportConectat`).
   */
  const contextImport = (f: FisierImport | null, a: AlegeriImport, rezultat: (r: PrevizualizareImport) => void, semnal?: AbortSignal): ContextImport => ({
    ...(semnal ? { semnal } : {}),
    fisier: () => f,
    pxPeTol: () => a.pxPeTol,
    unitate: () => a.unitate,
    unitateWmf: () => a.unitateWmf,
    pagina: () => a.pagina,
    trasare: () => a.trasare,
    imaginePdf: () => a.imaginePdf === true,
    leaga: () => a.leaga === true,
    limba: () => limbaActiva,
    doarCitire: () => doarCiteste(mod),
    rezultat,
    jurnal: (e) => { jurnal.adauga('import', e); },
  });
  const pornesteImport = (fisiere: readonly File[], punct: { readonly x: number; readonly y: number } | null, de?: string): void => {
    // Fila care doar citește nu importă (ca butonul, oprit): o lăsare pe planșă nu mai deschide un dialog care rămâne
    // pentru totdeauna la „Se citește fișierul…” (recenzia A).
    if (!fisiere[0]) return;
    // Un fișier de proiect nu e un import în desen: îl ia fereastra „Proiectele”, după o întrebare.
    if (/\.cvs2$/i.test(fisiere[0].name)) {
      setFisierProiect(fisiere[0]);
      setProiecte(true);
      return;
    }
    if (doarCiteste(mod)) return;
    setCoadaImport({ fisiere, punct, ...(de === undefined ? {} : { de }) });
  };
  /**
   * Un fișier propus de o extensie (ADR 0166 §C): fereastra Importă, pe Proiectare, ca pentru unul ales de om, cu numele
   * extensiei, prin ușa porții (felia 3.Bu-9). Cât e deschis alt dialog, sau fila doar citește, refuzul ajunge la extensie.
   */
  const propuneForme = useRef<PropuneFormeCarcasa>(() => 'indisponibila');
  // Starea de acum, citită și când ușa se deschide mai târziu, din bandă (felia 3.Bu-11): între timp se poate fi deschis un
  // dialog sau fereastra Importă, iar fila poate fi trecut doar pe citire (o închidere a ușii prinde starea din clipa cererii).
  const ocupataPentruExtensii = useRef<() => boolean>(() => false);
  ocupataPentruExtensii.current = () => coadaImport !== null || dialogDeschis.current;
  const doarCitesteAcum = useRef<() => boolean>(() => false);
  doarCitesteAcum.current = () => doarCiteste(mod);
  propuneForme.current = (f, de, usa) => {
    if (ocupataPentruExtensii.current()) return 'ocupat';
    if (doarCitesteAcum.current()) return 'doar-citire';
    usa(() => {
      if (ocupataPentruExtensii.current() || doarCitesteAcum.current()) return;
      deschideFereastra('proiectare');
      pornesteImportRef.current([f], null, de);
    });
    return null;
  };
  const [gazdaForme] = useState(() => ({ propune: ((f, de, u) => propuneForme.current(f, de, u)) as PropuneFormeCarcasa }));
  /**
   * Piesele trimise de o extensie la imprimantă (ADR 0342, felia 3.Cu-2): fereastra Imprimanta, cu „Din Easy 3Draw” deschis
   * pe ele; o trimitere nouă îl redeschide pe ea. Nimic nu pleacă la imprimantă fără om. Fereastra se schimbă prin ușa porții:
   * cât mașina se mișcă, piesele așteaptă în banda extensiilor, până la clicul omului (ADR 0154, felia 3.Bu-9).
   */
  const [deImprimat, setDeImprimat] = useState<(DinEasy3Draw & { readonly k: number }) | null>(null);
  const [gazdaImprimanta] = useState(() => ({
    trimite: ((piese, de, usa) => {
      // Ca la desenul propus (felia 3.Bu-11): nu peste un dialog deschis, nici când ușa se deschide mai târziu, din bandă. Cu un
      // dialog deschis, piesele așteaptă în bandă (felia 3.Bu-12), ca să nu se piardă: „Din Easy 3Draw…” nu mai cere a doua oară.
      // Plasele se citesc abia după ușă (felia 3.Bu-13): cât mașina se mișcă, nimic nu se citește până la clicul omului din bandă.
      usa(() => {
        if (ocupataPentruExtensii.current()) return;
        void piese().then((citite) => {
          if (citite === null || ocupataPentruExtensii.current()) return;
          deschideFereastra('imprimanta');
          setDeImprimat((x) => ({ piese: citite, de, k: (x?.k ?? 0) + 1 }));
        });
      }, undefined, ocupataPentruExtensii.current());
      return null;
    }) as TrimiteImprimantaCarcasa,
  }));
  const alesFisier = (lista: FileList | null): void => { pornesteImport(lista ? [...lista] : [], null); };
  const pornesteImportRef = useRef(pornesteImport);
  pornesteImportRef.current = pornesteImport;
  /** Clipboardul (ADR 0254 §3): tastele lui le ascultă `clipboardTaste.ts`, adus după prima randare, prin ușa acțiunilor. */
  const executaRef = useRef(executa);
  executaRef.current = executa;
  useEffect(() => {
    let opreste: (() => void) | null = null;
    let viu = true;
    void import('./clipboardTaste.ts').then((m) => {
      if (viu) {
        opreste = m.asculta({
          ruleaza: (id) => executaRef.current(id),
          importa: (f) => { pornesteImportRef.current(f, null); },
          peDesen: () => !modalRef.current && fereastraRef.current === 'proiectare',
          alese: () => curenta.current.selectie.length,
          piese: (n) => t('clipboard.piese', { n }),
        });
      }
    }, (e: unknown) => { jurnal.adaugaLocala('promisiune', e); });
    return () => { viu = false; opreste?.(); };
  }, []);
  /**
   * `document.importa` cu importul pregătit de dialog, în locul lui (și imaginea păstrată pe foaie, ADR 0272): aceeași ușă a
   * documentului ca restul acțiunilor.
   */
  const contextImportNou = (p: ImportPregatit, loc: { readonly x: number; readonly y: number } | null, imagine?: ImagineFoaie): ContextDocument => (
    context({ importNou: () => p, locImport: () => loc, ...(imagine ? { imagineImport: () => imagine } : {}) }));

  /**
   * Un buton al unei acțiuni, cu iconița ei (din CSS, după `data-icona`), numele (ascuns vizual unde iconița ajunge) și un
   * sfat la trecerea cu mausul: numele și scurtătura, sau motivul pentru care acțiunea e inactivă. Sfatul e `aria-hidden`
   * (numele accesibil rămâne eticheta), iar motivul rămâne și în `title`, ca până acum.
   */
  const buton = (
    id: string, atribut: 'data-actiune' | 'data-context',
    extra?: ButtonHTMLAttributes<HTMLButtonElement> & { readonly 'data-icona'?: string }, text = t(eticheta(id)), copil?: ReactNode,
    sfat = text,
  ) => {
    const s = stareActiune(id);
    const k = tastaActiunii(id);
    return (
      <button key={id} type="button" disabled={!s.ok} title={s.ok ? undefined : t(s.motiv)} {...{ [atribut]: id }} data-icona={id}
        onClick={() => { executa(id); }} {...extra}>
        <span className="eticheta">{text}</span>
        <span className="sfat" aria-hidden="true">{sfat}{s.ok ? k && <kbd>{k}</kbd> : `: ${t(s.motiv)}`}</span>
        {copil}
      </button>
    );
  };

  /*
   * Randarea după aranjament (`aranjament.ts`): barele, panourile, cipurile și bara selecției vin din date. Aici stă doar
   * cum arată fiecare fel de intrare; ce stă unde, decide aranjamentul.
   */

  /** Panoul pe care îl strânge și îl deschide o acțiune a vederii, dacă e una dintre ele. */
  const panouAl = (id: string): IdPanou | undefined => PANOURI.find((p) => COMUTA_PANOU[p] === id);

  /**
   * O unealtă: butonul acțiunii ei, cu aspectul cerut. Bara selecției își poartă uneltele cu `data-context`, ca
   * localizatorii `data-actiune` să rămână unici pe pagină. Un comutator de panou arată, apăsat, că panoul e deschis.
   */
  const unealta = (u: Unealta, zona: IdZona): ReactNode => {
    const id = u.actiune;
    const atribut = zona === 'selectie' ? 'data-context' : 'data-actiune';
    if (u.aspect === 'cauta') {
      const s = stareActiune(id);
      const k = tastaActiunii(id);
      return (
        <button type="button" className="cauta" disabled={!s.ok} title={s.ok ? undefined : t(s.motiv)} {...{ [atribut]: id }}
          data-icona={id} onClick={() => { executa(id); }}>
          <span className="eticheta">{t(eticheta(id))}</span>
          {k && <kbd aria-hidden="true">{k.replace(/\+/g, ' ')}</kbd>}
        </button>
      );
    }
    const clase = [
      u.aspect === 'eticheta' || u.aspect === 'principal' ? 'cu-eticheta' : '',
      u.aspect === 'principal' ? 'principal' : '',
      zona === 'jos' ? 'cip-buton' : '',
    ].filter((c) => c !== '').join(' ');
    const extra = clase === '' ? {} : { className: clase };
    if (id === 'vedere.tema') return buton(id, atribut, { ...extra, 'data-icona': `tema.${tema}` }, `${t('vedere.tema')}: ${t(`tema.${tema}`)}`);
    // „Trimite la <extensie>” (ADR 0166 §B): doar cât e deschisă o extensie care primește forme, cu numele ei.
    if (id === 'extensii.trimite-selectia') return extensie?.forme ? buton(id, atribut, extra, t('actiune.trimite-la', { nume: extensie.nume })) : null;
    // „Importă” și „Exportă” (ADR 0294): pe buton, cuvântul; în sfat și în paletă, numele întreg (formatele).
    if (id === 'import.svg' || id === 'export.gcode') {
      return buton(id, atribut, extra, t(id === 'import.svg' ? 'actiune.importa.scurt' : 'actiune.exporta.scurt'), undefined, t(eticheta(id)));
    }
    const p = panouAl(id);
    if (id === 'vedere.traseu') return buton(id, atribut, { ...extra, 'aria-pressed': traseu?.arata === true });
    // Comutatorul foilor de pe pânză (ADR 0210 §1), doar cu mai multe foi.
    if (id === 'vedere.toate-foile') return doc.foi.length < 2 ? null : buton(id, atribut, { ...extra, 'aria-pressed': toateFoile });
    return buton(id, atribut, p ? { ...extra, 'aria-pressed': panouri[p] } : extra);
  };

  /**
   * Un control care nu e acțiune: limba, ca butoane apăsate / neapăsate; locul uneltelor (ADR 0052) și al butonului Cont
   * (ADR 0116, lângă temă), umplute de `Editare`; filele ferestrelor și locul
   * indicatorului lucrării, umplut de fereastra Mașina (ADR 0132).
   */
  const control = (c: IdControl): ReactNode => {
    switch (c) {
      case 'unelte':
        return <div className="loc-unelte" id="loc-unelte" />;
      case 'cont':
        return <div className="loc-cont" id="loc-cont" />;
      case 'admin':
        // Butonul Admin, doar pentru personal: îl pune modulul editării, care știe contul ținut.
        return <div className="loc-admin" id="loc-admin" />;
      case 'lucrare':
        return <div className="loc-lucrare" id="loc-lucrare" />;
      case 'ajutoare':
        // Lipire și Grilă cu numele, pe planșă (felia 28.1↑e): le pune modulul editării, care le ține starea.
        return <div className="loc-ajutoare" id="loc-ajutoare" />;
      case 'ferestre':
        // Fila ferestrei de acum poartă `aria-current`; fiecare filă e acțiunea ei, deci și în paletă și în manual.
        return (
          <nav className="ferestre" aria-label={t('meniu.ferestre')}>
            {/* Semnul imprimantei (ADR 0194 §A.4) stă pe fila ei, pus de fereastra Imprimanta printr-un portal. */}
            {aranjament.ferestre.map((f) => buton(DESCHIDE_FEREASTRA[f], 'data-actiune', {
              className: 'cu-eticheta fila', ...(f === fereastra ? { 'aria-current': 'page' } : {}),
            }, undefined, f === 'imprimanta' ? <span id="loc-semn-imprimanta" className="loc-semn-imprimanta" /> : null))}
            {/* Fila extensiei deschise (ADR 0160 §A), pusă de modulul extensiilor: nu e o fereastră a aranjamentului. */}
            <span id="loc-fila-extensie" className="loc-fila-extensie" />
          </nav>
        );
      case 'limba':
        return (
          <nav aria-label={t('app.limba')}>
            {LIMBI.map((l) => (
              <button key={l} type="button" aria-pressed={l === limbaActiva} onClick={() => { alegeLimba(l); }}>
                {l.toUpperCase()}
              </button>
            ))}
          </nav>
        );
    }
  };

  /** Un cip de stare; unul fără nimic de spus (niciun avertisment, configurația citită) nu se arată. */
  const cip = (c: IdCip): ReactNode => {
    switch (c) {
      case 'selectie': {
        const text = selectata ? t('stare.selectie', { descriere: descriereInstanta(elementeInstanta(selectata), numePiesa(selectata)) }) : t('stare.nimic-selectat');
        return <span data-testid="selectie" className="cip cip-selectie" title={text}>{text}</span>;
      }
      case 'avertisment': {
        if (avert.length === 0) return null;
        // Un singur rând, oricâte avertismente: bara nu crește peste pânză. Lista întreagă stă în titlu și, cu roșu, în
        // lista de vectori.
        const texte = avert.map(textAvertisment);
        // Mai multe: câte, după felul lor (formele ieșite din foaie, plăcuțele cu textul ieșit), sau doar câte, amestecate.
        const n = texte.length, fel = avert.every((a) => a.tip === avert[0]?.tip) ? avert[0]?.tip : null;
        return (
          <span className="cip cip-rosu avertisment-bara" data-testid="avertisment" title={texte.join('\n')}>
            {n === 1 ? texte[0] : t(fel === 'iese-din-foaie' ? 'avertisment.forme-ies-din-foaie' : fel ? 'avertisment.placute-text-iesit' : 'avertisment.n', { n })}
          </span>
        );
      }
      case 'proiect':
        return (mesaj ?? eroareSalvare) === null && fisierSalvat === null ? null : (
          <>
            {(mesaj ?? eroareSalvare) === null ? null : (
              <span className="cip cip-atentie" data-testid="proiect" role="status">
                {mesaj ?? t('depozit.eroare', { motiv: eroareSalvare ?? '' })}
              </span>
            )}
            {fisierSalvat === null ? null : (
              <span className={fisierSalvat.fel === 'ok' ? 'cip' : 'cip cip-atentie'} data-testid="proiect-fisier" data-fel={fisierSalvat.fel} role="status">{fisierSalvat.text}</span>
            )}
          </>
        );
      case 'config':
        return config.ok ? null : <p role="status" className="cip cip-atentie avertisment">{t('eroare.config', { motiv: config.motiv })}</p>;
      case 'actualizare':
        // Doar oferită: abia clicul aplică versiunea nouă (o reîncărcare singură ar pierde munca nesalvată). Până atunci,
        // progresul descărcării (ADR 0097), fără `role="status"`: un cititor de ecran n-ar citi fiecare procent.
        if (!aplicaActualizare) {
          return progres && (
            <span className="cip cip-actualizare" data-testid="actualizare-progres">
              {t(progres.prima ? 'actualizare.offline' : 'actualizare.descarca', { procent: progres.procent })}
              <progress max={100} value={progres.procent} aria-hidden="true" />
            </span>
          );
        }
        // Cu o lucrare pornită pe mașină, reîncărcarea ar tăia legătura la mijlocul ei (ADR 0132 §6): așteaptă sfârșitul.
        return (
          <span className="cip cip-atentie cip-actualizare" data-testid="actualizare" role="status">
            {t('actualizare.gata')}
            {lucrare
              ? <button type="button" disabled title={t('actualizare.dupa-lucrare.titlu')}>{t('actualizare.dupa-lucrare')}</button>
              : <button type="button" onClick={() => {
                void import('./reincarca.ts').then((m) => { m.reincarca(salvare.current, nesalvat, plecare, aplicaActualizare); });
              }}>{t('eroare.reincarca')}</button>}
          </span>
        );
      case 'foaia': {
        // Foaia activă (ADR 0210 §1), doar cu mai multe foi: numele și locul ei în listă.
        const f = doc.foi[indexActiva];
        if (doc.foi.length < 2 || !f) return null;
        const text = t('stare.foaia', { nume: numeFoaie(f, indexActiva, sablonFoaie), k: String(indexActiva + 1), n: String(doc.foi.length) });
        return <span data-testid="foaia-activa" className="cip" title={t('stare.foaia.titlu')}>{text}</span>;
      }
      case 'cursor':
        return <CipCursor cursor={cursor} />;
      case 'zoom':
        return <CipZoom scara={scara} />;
      case 'jurnal':
        return <span data-testid="jurnal" className={intrari > 0 ? 'cip cip-rosu' : 'cip'}>{t('jurnal.intrari', { n: intrari })}</span>;
      case 'traseu': {
        // Starea traseului (ADR 0038 §2, §3): doar când e ceva de spus; traseul la zi și desenat n-are cip.
        if (!traseu?.arata) return null;
        const [cheie, clasa, motiv] = traseu.stare === 'calcul' ? ['traseu.calcul', 'cip', ''] as const
          : traseu.stare === 'refuz' && traseu.rev === doc.rev ? ['traseu.refuz', 'cip cip-rosu', traseu.motiv ?? ''] as const
            : stareStrat === 'fara-webgl' ? ['traseu.fara-webgl', 'cip cip-atentie', ''] as const
              : stareStrat === 'context-pierdut' ? ['traseu.context', 'cip cip-atentie', ''] as const
                : traseuVechi ? ['traseu.vechi', 'cip cip-atentie', ''] as const
                  : traseuPregatit?.rarit ? ['traseu.rarit', 'cip', ''] as const : [null, '', ''] as const;
        const text = cheie === null ? '' : t(cheie, { motiv });
        const stareCip = cheie === null ? null
          : <span data-testid="traseu-stare" data-stare={cheie} className={clasa} role="status" title={text}>{text}</span>;
        // Timpul jobului, doar pentru traseul la zi (ADR 0046 §8); cu alt `$$`, efectul îl scoate până vine cel nou.
        const tt = timpTraseu;
        const timp = traseu.stare !== 'gata' || traseuVechi || !tt || tt.program !== traseu.program ? null
          : <Suspense fallback={null}><CipTimpTraseu r={tt.r} /></Suspense>;
        return stareCip === null && timp === null ? null : <>{stareCip}{timp}</>;
      }
    }
  };

  const intrare = (x: Intrare, zona: IdZona): ReactNode => ('actiune' in x ? unealta(x, zona) : 'control' in x ? control(x.control) : cip(x.cip));

  /**
   * Grupurile unei zone, în ordinea aranjamentului. În Mașina, bara de jos păstrează doar cipurile aplicației (ADR 0132 §3):
   * cursorul, zoomul, selecția și butoanele vederii sunt ale pânzei acoperite.
   */
  // Uneltele puse în extensia barei de sus (felia 28.2↑-39): peste telefon, acolo și nu jos.
  const inExtensie = telefon ? [] : aranjament.extensie ?? [];
  const grupuri = (zona: IdZona, gs: readonly Grup[] = aranjament.zone[zona]): ReactNode => gs.map((g) => {
    const intrari = zona === 'jos' && fereastra !== 'proiectare' ? g.intrari.filter((x) => 'cip' in x && CIPURI_GLOBALE.has(x.cip))
      : zona === 'jos' ? g.intrari.filter((x) => !('actiune' in x && inExtensie.some((u) => u.actiune === x.actiune))) : g.intrari;
    return intrari.length === 0 ? null : (
      <div key={g.id} className="grup" data-grup={g.id} data-ocolit-potrivirea={g.ocolit ? '' : undefined}>
        {intrari.map((x) => <Fragment key={cheieIntrare(x)}>{intrare(x, zona)}</Fragment>)}
      </div>
    );
  });

  /** Ce arată un panou deschis. */
  const continutPanou = (p: IdPanou): ReactNode => {
    switch (p) {
      case 'lista':
        return (
          <ListaVectori
            foi={foiLista}
            randuri={randuri}
            onAlege={(id) => { ruleazaDocument('selectie.din-lista', context({ alese: () => [id] })); }}
            onActiveaza={(id) => { if (!dialogDeschis.current) activeazaFoaie(id); }}
            actiuni={doarCiteste(mod) ? null : actiuniFoi}
          />
        );
      case 'proprietati':
        return (
          <Suspense fallback={null}>
            <PanouProprietati
              doc={doc} indexFoaie={indexActiva} alese={selectieValida} elemente={selectieDesen.length} cutie={cutieSelectie}
              doarCitire={doarCiteste(mod)}
              onEticheta={(camp, valoare) => aplicaDinPanou('foaie.eticheta', { etichetaNoua: () => ({ camp, valoare }) })}
              onImagini={(lista) => aplicaDinPanou('foaie.imagini', { imaginiNoi: () => lista })}
              octetiImagini={octetiImagini}
              desenRelief={(k) => deseneRelief.get(k)}
              onModImagine={(fel, id) => { if (idActiva) setModImagine({ fel, id, foaie: idActiva }); }}
              onPlusUnu={() => aplicaDinPanou('piesa.plus-unu', {})}
              onInca={(total) => aplicaDinPanou('piesa.inca', { cateInTotal: () => total })}
              onDesprinde={() => aplicaDinPanou('piesa.desprinde', {})}
              onPlacuta={(c) => aplicaDinPanou('document.text', { textNou: () => c })}
              onPozitie={(p) => aplicaDinPanou('document.pozitioneaza', { pozitieNoua: () => p })}
              onRotire={(r) => aplicaDinPanou('document.roteste', { rotireNoua: () => r })}
              onForma={(f) => aplicaDinPanou('document.forma', { formaEditata: () => f })}
              onStraturi={(f, nod) => aplicaDinPanou('document.forma', { formaEditata: () => f, nodEditat: () => nod })}
              onStratForma={(f, instanta, nod) => aplicaDinPanou('document.forma', { formaEditata: () => f, nodEditat: () => nod, instantaEditata: () => instanta })}
              onFelii={(f) => aplicaDinPanou('document.taie-felii', { feliere: () => f })}
              onContur={(forme) => aplicaDinPanou('foaie.contur-relief', { formeNoi: () => forme })}
              onStoc={(s) => aplicaDinPanou('foaie.stoc', { stocNou: () => s })}
              onRol={(r) => aplicaDinPanou('document.rol', { rolNou: () => r })}
              onOperatii={(noi) => aplicaDinPanou('document.aplica-operatii', { operatiiNoi: () => noi })}
              onEditeazaOperatii={() => { executa('export.program'); }}
              // Tăierea după aranjament (felia 28.1↑d): în Atelier, butoanele mari și „Trimite la mașină”, cu starea acțiunii.
              taierea={aranjament.taierea}
              trimite={stareActiune('export.trimite')}
              onTrimite={() => { executa('export.trimite'); }}
            />
          </Suspense>
        );
    }
  };

  /** Un panou: insula lui, cu butonul care îl strânge în colț. Strâns, rămâne doar butonul. */
  const panou = (p: IdPanou): ReactNode => (
    <section key={p} className="insula panou" data-panou={p} data-deschis={panouri[p]}>
      {buton(COMUTA_PANOU[p], 'data-actiune', { 'aria-expanded': panouri[p] })}
      {panouri[p] && continutPanou(p)}
    </section>
  );
  const deschise = (d: 'stanga' | 'dreapta'): boolean => aranjament.docuri[d].some((p) => panouri[p]);
  /** Proiectarea e acoperită de altă fereastră: rămâne montată, dar inertă (nici Tab, nici clicul nu ajung la ea). */
  const acoperita = fereastra !== 'proiectare';
  /**
   * Locul `l` al Clasicului (ADR 0254 §1), doar dacă aranjamentul îl are: gol, cu titlurile lui; mărimea vine din CSS-ul
   * aranjamentului, conținutul din bucata de după randare. Cu Proiectarea acoperită, ce ține de desen rămâne inert.
   */
  const loc = (l: IdLoc): ReactNode => {
    const titluri = aranjament.locuri?.[l];
    return titluri && (
      <div className="loc-clasic" id={`loc-${l}`} data-loc={l} inert={l !== 'meniuri' && acoperita}>
        {titluri.map((k) => <span key={k} className="titlu-loc">{t(k)}</span>)}
        {l === 'stare' && aranjament.stare ? grupuri('jos', aranjament.stare) : null}
      </div>
    );
  };

  return (
    <>
      {/*
        Sub dialog (și sub paletă), aplicația e inertă: nici Tab, nici clicul nu mai ajung la bare sau la pânză. Pânza ține
        tot ecranul; barele, panourile și cipurile plutesc deasupra ei, într-o grilă care lasă clicul să treacă prin golurile
        ei (`pointer-events`). Zona liberă din mijloc e locul în care se potrivește foaia. Deasupra tuturor, meniul global
        (ADR 0132), cu filele ferestrelor; fereastra Mașina acoperă Proiectarea, sub meniu.
      */}
      <div className="aplicatie" inert={modal} data-aranjament={aranjament.id} data-fereastra={fereastra} data-stanga={deschise('stanga')} data-dreapta={deschise('dreapta')}>
        <header className="meniu-global" aria-label={t('meniu.global')} data-f6="meniu">
          <div className="marca">
            <h1>{t('app.titlu')}</h1>
            <span data-testid="instanta" className="instanta">{t('app.instanta', { nume: instanta })}</span>
            <span id="loc-extensii" className="loc-extensii" />
          </div>
          {grupuri('meniu')}
          {/* Rândul benzii vestirilor imprimantei (3.6s, ADR 0194 §A), umplut de fereastra ei: gol, nu ocupă nimic. */}
          <div id="loc-anunt-imprimanta" className="loc-anunt-imprimanta" />
        </header>
        {loc('meniuri')}
        <div className="sus" inert={acoperita}>
          <div className="insula bara" role="toolbar" aria-label={t('bara.actiuni')} data-f6="sus">
            {grupuri('sus')}
          </div>
          {/* Extensia barei (ADR 0053): un rând lipit dedesubt, cu secțiunile modulului editării (alinierea întâi). */}
          <div className="insula extensie" id="loc-extensie" data-f6="extensie" />
          {aranjament.zone.unelte.length > 0 && <div className="insula unelte" data-f6="unelte">{grupuri('unelte')}</div>}
        </div>
        {loc('context')}
        {/* Fereastra de fișiere a importului: în afara barelor, ca importul să meargă din orice aranjament (și din paletă). */}
        <input ref={fisierImport} type="file" accept=".svg,image/svg+xml,.dxf,image/vnd.dxf,application/dxf,.pdf,application/pdf,.ai,.eps,application/postscript,.wmf,.png,.jpg,.jpeg,.jfif,.webp,.gif,.bmp,.tif,.tiff,.stl,model/stl,.obj,model/obj,.3mf,model/3mf,.3ds,image/x-3ds,.wrl,.wrz,model/vrml" multiple hidden data-camp="fisier-svg"
          onChange={(e) => { alesFisier(e.target.files); e.target.value = ''; }} />
        <div className="lucru" inert={acoperita}>
          {/*
            Ce stă pe planșă (felia 28.1↑e): o cutie cât zona liberă, care lasă clicul să treacă spre pânză; grupurile ei
            (Lipire și Grilă, zoomul) stau în colțurile ei. Doar în Proiectare și doar dacă aranjamentul are ceva acolo.
          */}
          {aranjament.zone.panza.length > 0 && !acoperita && <PePanza zona={zona} eticheta={t('bara.panza')}>{grupuri('panza')}</PePanza>}
          <Panza
            forme={forme}
            foaie={stoc}
            vecine={vecine}
            imagini={imaginiPanza}
            onActiveaza={(id) => { if (!dialogDeschis.current) activeazaFoaie(id); }}
            cadru={cadruPotrivire}
            selectie={selectieDesen}
            onClic={(x, y, toleranta) => {
              const punct = () => ({ x, y, toleranta });
              // Cu „Arată traseul”, un clic pe traseu alege instanța lui (ADR 0183 §1); un contur de lângă clic câștigă.
              const peTraseu = traseuLa ? { traseuLa } : {};
              // Un clic dat înaintea modulului alegerii se aplică la sosirea lui tot prin ușă (garda dialogului).
              ruleazaDocument('selectie.la-punct', context({
                punct, ...peTraseu,
                dinNou: () => { ruleazaDocument('selectie.la-punct', context({ punct, ...peTraseu })); },
                jurnal: (e) => { jurnal.adauga('promisiune', e); },
              }));
            }}
            onMutare={(dx, dy) => { ruleazaDocument('document.muta-selectia', context({ deplasare: () => ({ dx, dy }) })); }}
            zona={zona}
            potrivire={potrivire}
            zoomCerut={zoomCerut}
            cutie={cutieSelectie}
            onCursor={cursor.scrie}
            onScara={scara.scrie}
            cuRotire={cuRotire}
            {...(traseu?.arata && traseuPregatit && stareStrat !== 'fara-webgl' ? {
              strat: (v: Vedere, m: { readonly latime: number; readonly inaltime: number; readonly dpr: number }) => (
                <Suspense fallback={null}>
                  <StratTraseu key={cheieStrat} bucati={traseuPregatit.bucati} vedere={v} marime={m} stins={traseuVechi} onStare={setStareStrat}
                    onLent={() => { setBugetTraseu((b) => Math.max(BUGET_TRASEU_MINIM, Math.floor(b / 2))); }} />
                </Suspense>
              ),
            } : {})}
            {...(modal ? {} : { onFisiere: (fisiere: readonly File[], punct: { readonly x: number; readonly y: number } | null) => { pornesteImport(fisiere, punct); } })}
            {...(lipeste ? { lipeste } : {})}
            {...(desen ? { desen } : {})}
            suprapunere={(v, m, l, dep) => (
              <Suspense fallback={null}>
                <Editare doc={doc} indexFoaie={indexActiva} idFoaie={idActiva} selectie={selectieValida} cutie={cutieSelectie} vedere={v} marime={m} linii={l} deplasare={dep} zona={zona} doarCitire={doarCiteste(mod)} activ={!acoperita && !modDinExport && modImagine === null}
                  usaAcoperita={fereastra === FEREASTRA_EXTENSIE ? 'extensii.buton' : fereastra === 'imprimanta' ? 'vedere.imprimanta' : 'vedere.masina'}
                  ruleaza={(id, extra) => ruleazaDocument(id, context(extra))} {...(traseuLa ? { traseuLa } : {})} onLipeste={setLipesteStabil} onDesen={setDesenStabil}
                  onRefuz={setRefuzEditare} registru={registru} onLegare={setLegareEditare} actiuneScrisa={actiuneScrisa} numeActiune={numeActiune} reface={stareActiune('istoric.reface').ok} onAseaza={() => { if (!dialogDeschis.current) setDialogAsezare(true); }} onAspect={contextVedere.aspect} onFreze={contextVedere.freze} onAbonament={deschideAbonamentul} onSetari={contextVedere.setari} onProiecte={contextVedere.proiecte} toateFoile={toateFoile}
                  extensieCarcasa={inExtensie.map((u) => <Fragment key={u.actiune}>{unealta(u, 'sus')}</Fragment>)}
                  onRotire={setCuRotire}
                  {...(exportOcolit && exportOcolit.doc === doc && exportOcolit.foaie === idActiva ? { programOcolit: exportOcolit.program } : {})}
                  sugestie={config.ok && config.config.instanta !== 'live'} config={config.ok ? config.config : null} jurnal={jurnal} meniuri={{ elemente: elementeRegistre, executa, scara, traseu, timp: timpTraseu, foi: foiLista, activeazaFoaia: (id) => { if (!dialogDeschis.current) activeazaFoaie(id); }, actiuniFoi: doarCiteste(mod) ? null : actiuniFoi, zoomLa: (factor) => { setZoomCerut((z) => ({ n: z.n + 1, factor })); } }}
                  {...(config.ok && config.config.instanta !== 'live' && new URLSearchParams(location.search).has('test')
                    ? { test: { versiune: versiuneDin(document), instanta: config.config.instanta } } : {})} />
                {/* Urechile alese (ADR 0211): modul lor, peste editor; altfel, semnele lor cu „Arată traseul” (4a). */}
                {urechiAlese ? (
                  <Suspense fallback={null}>
                    <ModUrechi doc={doc} indexFoaie={indexActiva} piesa={urechiAlese.piesa} operatie={urechiAlese.operatie} latime={urechiAlese.latime}
                      nume={doc.piese.find((x) => x.id === urechiAlese.piesa)?.nume ?? urechiAlese.piesa} vedere={v} marime={m} zona={zona}
                      onGata={gataUrechi} onRenunta={() => { setUrechiAlese(null); }} />
                  </Suspense>
                ) : incrucisariAlese ? (
                  <Suspense fallback={null}>
                    <ModIncrucisari doc={doc} indexFoaie={indexActiva} piesa={incrucisariAlese.piesa} operatie={incrucisariAlese.operatie}
                      parametri={{ joc: incrucisariAlese.joc, lungimeRampa: incrucisariAlese.lungimeRampa, ...(incrucisariAlese.forma !== undefined ? { forma: incrucisariAlese.forma } : {}) }}
                      nume={doc.piese.find((x) => x.id === incrucisariAlese.piesa)?.nume ?? incrucisariAlese.piesa} vedere={v} marime={m} zona={zona}
                      onGata={gataIncrucisari} onRenunta={() => { setIncrucisariAlese(null); }} />
                  </Suspense>
                ) : traseu?.arata && (cuUrechiAlese || (traseu.urechiLemn?.length ?? 0) > 0) ? (
                  <Suspense fallback={null}><SemneUrechiFoaie doc={doc} indexFoaie={indexActiva} vedere={v} marime={m} lemn={traseu.urechiLemn} /></Suspense>
                ) : null}
                {areReliefuri && (
                  <Suspense fallback={null}>
                    <ReliefuriFoii doc={doc} indexFoaie={indexActiva} onImagini={setImaginiRelief} onDesene={setDeseneRelief}
                      jurnal={(e) => { jurnal.adauga('promisiune', e); }} />
                  </Suspense>
                )}
                {/* Comenzile fiecărei foi, sub ea (felia 11.1↑c): doar unde se poate scrie și cât nu ține un mod al pânzei. */}
                {!doarCiteste(mod) && !acoperita && !modDinExport && !modImagine ? (
                  <Suspense fallback={null}><ControaleFoi foi={foiPePanza} vedere={v} cursor={cursor} actiuni={actiuniFoi} /></Suspense>
                ) : null}
                {modImagine && (
                  <Suspense fallback={null}>
                    <ModImagine fel={modImagine.fel} imagine={modImagine.foaie === idActiva ? foaie?.imagini?.find((i) => i.id === modImagine.id) : undefined}
                      vedere={v} marime={m} zona={zona} onIesi={() => { setModImagine(null); }}
                      onCalibreaza={(a) => aplicaDinPanou('foaie.imagini', { imaginiNoi: () => (foaie?.imagini ?? []).map((i) => (i.id === modImagine.id ? { ...i, ...a } : i)) })}
                      onTraseaza={(z) => {
                        const im = foaie?.imagini?.find((i) => i.id === modImagine.id);
                        setModImagine(null);
                        if (im && !doarCiteste(mod)) setCoadaImport({ fisiere: [], punct: null, dinFoaie: { imagine: im, zona: z } });
                      }} />
                  </Suspense>
                )}
              </Suspense>
            )}
            textLasare={t('import.lasa-aici')}
          >
            {/*
              Bara se montează din nou când apare o selecție și când se închide un dialog sau paleta (cheia): de fiecare
              dată reia garda de 0,3 s din CSS (`apare`), în care clicul trece prin ea. Între timp își păstrează focusul
              (Duplică apăsat de la tastatură nu-l pierde).
            */}
            {selectieValida.length > 0 && aranjament.zone.selectie.length > 0 && !modDinExport && modImagine === null && (
              <div key={String(modal)} className="insula" role="toolbar" aria-label={t('bara.selectie')} data-f6="selectie">
                {grupuri('selectie')}
              </div>
            )}
            {/* Bara traseului (ADR 0183 §1, felia 10.5↑b): o pune modulul editării, sub bara selecției, cât traseul e arătat. */}
            {selectieValida.length > 0 && traseu?.arata && !modDinExport && modImagine === null && <div id="loc-bara-traseu" />}
          </Panza>
        </div>
        <div className="doc doc-stanga" inert={acoperita} data-f6="stanga">{aranjament.docuri.stanga.map(panou)}</div>
        <div className="zona-libera" ref={zona} aria-hidden="true" />
        <div className="doc doc-dreapta" inert={acoperita} data-f6="dreapta">{aranjament.docuri.dreapta.map(panou)}</div>
        {/*
          Fereastra Mașina (ADR 0132 §4), sub meniu, peste Proiectare: montată la prima deschidere și ținută montată după
          aceea (ascunsă cât lucrezi în Proiectare), ca sesiunea, numele programului și formularele să rămână.
        */}
        {masinaMontata && (
          <section className="fereastra-masina" aria-label={t('vedere.masina')} hidden={fereastra !== 'masina'} data-f6="fereastra">
            {/* Cât bucata încă vine (un clic dat înaintea preîncărcării, o rețea lentă), fereastra spune asta, nu stă goală. */}
            <FereastraMasina ultimulExport={ultimulExport} lucrarePrimita={lucrarePrimita} simulare={config.ok && config.config.instanta !== 'live'}
              cerere={cerereMasina} onDeschide={() => { deschideFereastra('masina'); }} onModal={setModalMasina} />
          </section>
        )}
        {/* Fereastra Imprimanta (ADR 0190), ca Mașina: sub meniu, peste Proiectare, montată la prima deschidere. */}
        {imprimantaMontata && (
          <section className="fereastra-imprimanta" aria-label={t('vedere.imprimanta')} hidden={fereastra !== 'imprimanta'} data-f6="fereastra">
            <Suspense fallback={<p className="fereastra-mesaj" role="status" data-testid="imprimanta-incarca">{t('fereastra.imprimanta.incarca')}</p>}>
              <PanouImprimanta desen={desenImprimanta} versiuneDesen={`${doc.rev}|${selectieValida.join(',')}`} scrieInaltimi={scrieInaltimiImprimanta}
                vizibila={fereastra === 'imprimanta'} onDeschide={() => { deschideFereastra('imprimanta'); }} easy3draw={deImprimat} />
            </Suspense>
          </section>
        )}
        {/* Fereastra extensiei deschise (ADR 0160 §A), ca Mașina: sub meniu, peste Proiectare; cadrul îl pune modulul extensiilor. */}
        <section className="fereastra-extensie" id="loc-spatiu-extensie" aria-label={extensie?.nume} data-f6="fereastra"
          hidden={fereastra !== FEREASTRA_EXTENSIE || extensie === null} />
        {loc('foi')}
        {/* Locul rândului tastelor (ADR 0240 §E.25), umplut de `Editare` cât unealta aleasă are taste. */}
        {loc('stare')}
        {/* Banda extensiilor (felia 3.Bu-9): cererile venite cât mașina se mișca, puse de modulul extensiilor; nu mută ferestrele. */}
        <footer className="jos" data-f6="jos">{grupuri('jos')}<div className="loc-taste" id="loc-taste" /><div id="loc-banda-extensii" /></footer>
      </div>
      {paleta && (
        <Suspense fallback={null}>
          <Paleta
            tasta={tastaActiunii}
            elemente={elementeRegistre()}
            onAlege={executa}
            onInchide={() => { setPaleta(false); }}
          />
        </Suspense>
      )}
      <Suspense fallback={null}>
      {dialogExport && (
        // Cât pui urechile pe desen (ADR 0211, 3a), fereastra stă ascunsă, cu tot ce ai scris în ea; „Gata” o aduce înapoi.
        <div className="export-cu-urechi" hidden={modDinExport}>
        <DialogExport
          baza={bazaNoua}
          doc={docActiv}
          toate={doc}
          // Titlul spune foaia (ADR 0210 §5), cu mai multe foi.
          {...(doc.foi.length > 1 && foaie ? { foaie: numeFoaie(foaie, indexActiva, sablonFoaie) } : {})}
          // Numele scris al foii active: propunerea numelui fișierului pornește din el (ADR 0291 §5).
          {...(typeof foaie?.nume === 'string' ? { numeFoaie: foaie.nume } : {})}
          dupaIdLume={harti.dupaIdLume}
          lume={lume}
          descriere={descriere}
          limba={limbaActiva}
          doarCitire={doarCiteste(mod)}
          stare={stareExport}
          onExporta={(noi, c) => { exporta(noi, c); }}
          onInchide={() => { cerereExport.current++; exportInCurs.current = false; opresteSimularea(); opresteExportul(); setDialogExport(false); }}
          onReseteaza={() => { cerereExport.current++; exportInCurs.current = false; opresteSimularea(); opresteExportul(); setStareExport(null); }}
          onRaport={(p) => { cerereExport.current++; exportInCurs.current = false; opresteSimularea(); opresteExportul(); setDialogExport(false); setRaport(p); }}
          // „Deschide în Mașina” (ADR 0132 §7): doar după un export pe care senderul îl vorbește; închide dialogul, deschide
          // Mașina și îi cere să încarce exportul, fără să-l pornească.
          {...(stareExport?.ok && ultimulExport ? { onDeschideInMasina: duInMasina } : {})}
          {...(trimiteExport ? { trimite: true } : {})}
          {...(doarCiteste(mod) ? {} : {
            onAlegeUrechi: (a: NonNullable<typeof urechiAlese>) => {
              // Rezultatul ultimului export era al documentului de acum: îl scoate, ca fereastra să nu-l arate după urechile noi.
              cerereExport.current++; exportInCurs.current = false; opresteSimularea(); opresteExportul(); setStareExport(null);
              setUrechiAlese(a);
            },
            // „Inversează pe desen…” (felia 16.B↑c-2): ca la urechi, rezultatul ultimului export pleacă.
            onAlegeIncrucisari: (a: NonNullable<typeof incrucisariAlese>) => {
              cerereExport.current++; exportInCurs.current = false; opresteSimularea(); opresteExportul(); setStareExport(null);
              setIncrucisariAlese(a);
            },
          })}
          // „Pune-o înapoi în bibliotecă” trimite freza și în cont (ADR 0300 §5, felia 16.A↑b-6).
          config={config.ok ? config.config : null}
          // Formatul (ADR 0294): G-code sau vectorii foii active; ales, rămâne pentru deschiderea următoare.
          format={formatExport}
          onFormat={(f: FormatExport) => { formatTinut.current = f; setFormatExport(f); }}
          indexFoaie={indexActiva}
          // „Setările cotelor” (din vectori): fereastra exportului se închide, apoi se deschid Setările, ca din panoul de până acum.
          onSetari={() => { cerereExport.current++; exportInCurs.current = false; opresteSimularea(); opresteExportul(); setDialogExport(false); contextVedere.setari(); }}
          // De ce nu se poate scrie un program (nicio operație, planul fără G-code): fereastra îl spune cu G-code ales.
          {...((s) => (s.ok ? {} : { gcodeOprit: t(s.motiv) }))(stareActiune('export.program'))}
          // Oprit de planul contului: „Abonamentul…” închide fereastra și deschide panoul (felia 29.A↑e-2).
          {...((s) => (!s.ok && s.motiv === 'motiv.fara-capabilitate' && contDeschis !== null
            ? { onAbonament: () => { cerereExport.current++; exportInCurs.current = false; opresteSimularea(); opresteExportul(); setDialogExport(false); deschideAbonamentul(); } }
            : {}))(stareActiune('export.program'))}
        />
        </div>
      )}
      {coadaImport && (
        <DialogImport
          fisiere={coadaImport.fisiere}
          punct={coadaImport.punct}
          {...(coadaImport.de === undefined ? {} : { de: coadaImport.de })}
          {...(coadaImport.dinFoaie ? { dinFoaie: coadaImport.dinFoaie } : {})}
          {...(frezaImport === undefined ? {} : { freza: frezaImport })}
          registruImport={registruImport}
          contextImport={contextImport}
          stareImporta={(p, loc) => stare(registru, 'document.importa', contextImportNou(p, loc))}
          importa={(p, loc, imagine) => ruleaza(registru, 'document.importa', contextImportNou(p, loc, imagine))}
          puneImaginea={(imagine) => {
            const c = context();
            return ruleaza(registru, 'foaie.imagini', { ...c, imaginiNoi: () => cuImagineaNoua(c, imagine) });
          }}
          // Un strat nou pe relieful ales (ADR 0320, felia 18.1↑j), prin `document.forma`, ca straturile din panou; relieful ales
          // îl află dialogul (adus la cerere), din document și selecție.
          straturi={{
            doc, alese: selectieValida, indexFoaie: indexActiva,
            stare: (f, nod) => stare(registru, 'document.forma', context({ formaEditata: () => f, nodEditat: () => nod })),
            ruleaza: (f, nod) => ruleaza(registru, 'document.forma', context({ formaEditata: () => f, nodEditat: () => nod })),
          }}
          onInchide={() => { setCoadaImport(null); }}
        />
      )}
      {raport && (
        <DialogRaportFoi doc={doc} origine={raport.origine} z0={raport.z0} onInchide={() => { setRaport(null); }}
          {...(exportOcolit && exportOcolit.doc === doc ? { ocolit: { foaie: exportOcolit.foaie, locuri: exportOcolit.program.locuri, maxim: exportOcolit.program.maxim } } : {})} />
      )}
      {/* Scrierea dialogului trece pe lângă ușa oprită sub el (ca exportul și importul): e chiar gestul lui. */}
      {dialogAsezare && (
        <DialogAsezare doc={doc} idFoaie={idActiva} selectie={selectieValida}
          stare={(c) => stare(registru, 'foaie.aseaza', context({ asezare: () => c }))}
          // Deschis peste modul urechilor (nu se poate azi, dar orice drum nou), nu mută instanțele de sub mod (28.2↑-11).
          aseaza={(c) => (modDinExport ? { ok: false, motiv: 'motiv.urechi-foi' } : ruleaza(registru, 'foaie.aseaza', context({ asezare: () => c })))}
          onInchide={() => { setDialogAsezare(false); }} />
      )}
      {aspect && (
        <Aspectul tema={tema} onTema={schimbaTema} onAranjament={alegeAranjament} onInchide={() => { setAspect(false); }} />
      )}
      {freze && <FrezeleMele onInchide={() => { setFreze(false); }} config={config.ok ? config.config : null} />}
      {abonament && <PanouAbonament onInchide={() => { setAbonament(false); setIntoarcereAbonament(null); }} {...(intoarcereAbonament === null ? {} : { intoarcere: intoarcereAbonament })} config={config.ok ? config.config : null} />}
      {setari && <Setari onInchide={() => { setSetari(false); }} config={config.ok ? config.config : null} />}
      {proiecte && (
        <Proiectele idProiect={idProiect} lucrare={lucrare} asteaptaSalvarea={() => salvare.current} nesalvat={nesalvat} plecare={plecare} numeActiune={numeActiune} fisierLasat={fisierProiect} cerere={cerereProiecte}
          config={config.ok ? config.config : null}
          onInchide={() => { setProiecte(false); setFisierProiect(null); setCerereProiecte(null); }} desen={mod === 'scriitor' ? { doc, indexFoaie: indexActiva } : null}
          trimite={stareActiune('export.trimite').ok ? () => { deschideExportul('export.trimite'); } : null} />
      )}
      {cerereLucrare && (
        <DialogLucrare
          key={cerereLucrare.nr}
          cerere={cerereLucrare}
          onPrimita={(l) => { setCerereLucrare(null); setLucrarePrimita(l); deschideFereastra('masina'); }}
          onInchide={(c) => { setCerereLucrare((x) => (c === undefined || x === c ? null : x)); }}
        />
      )}
      </Suspense>
      <Suspense fallback={null}>
        <Extensii jurnal={jurnal} fereastra={fereastra === FEREASTRA_EXTENSIE} onFereastra={() => { deschideFereastra(FEREASTRA_EXTENSIE); }}
          onDeschisa={laExtensie} onModal={setModalExtensii} forme={gazdaForme} imprimanta={gazdaImprimanta}
          masina={{ activ: primireActiva, monteaza: () => { setMasinaMontata(true); }, trimite: trimiteLucrare }} />
      </Suspense>
    </>
  );
}
