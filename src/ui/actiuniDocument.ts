import type { CheieSimpla } from '../i18n/t.ts';
import {
  instantaPreaDeparte, noduriPiesa, numara, operatieImplicita, plafonDepasit, type Cota, type Document, type FormaDoc,
  type Ghidaj, type ImagineFoaie, type Instanta, type Nod, type Numaratoare, type Operatie, type Piesa, type TextePlacuta,
} from '../model/document.ts';
// Doar tipul: piesa importului o face modulul previzualizării, adus la cerere (`ImportPregatit.piesa`, felia 2.3c-3).
import type { ImportPregatit } from '../io/piesa.ts';
import type { PanouDeGrupat } from '../model/grupuriPanouri.ts';
import type { SuroriConversie, SuroriTaiere } from '../model/surori.ts';
import type { Retea } from '../model/retea.ts';
// Doar tipul: așezarea pe foi vine cu calculul și cu dialogul ei, la cerere (ADR 0210 §3).
import type { OptiuniAsezare } from '../model/asezare.ts';
import type { Rol } from '../model/rol.ts';
import type { RolPersonal } from '../model/rolPersonal.ts';
import type { Transformare } from '../model/transformare.ts';
// Doar tipul: piesa textului o face modulul textului, adus la cerere de panoul lui (ADR 0105 §5).
import type { RezultatPiesaText } from '../text/piesaText.ts';
import type { RezultatPlacuta } from '../text/placute.ts';
import { anuleaza, executa, reface, type CampEticheta, type Comanda, type Degrupata, type Istoric } from '../model/jurnal.ts';
import { indexFoaieActiva } from '../model/foi.ts';
import { copieArbore, idNou } from '../model/copii.ts';
import type { Actiune } from './actiuni.ts';

/**
 * Acțiunile documentului, pe documentul v3 (ADR 0024, ADR 0025). Ce stă pe foaie sunt instanțe; cât timp nivelul doi e
 * ascuns, fiecare are piesa ei, iar selecția ține id-uri de instanțe. O formă nouă vine cu operația ei implicită.
 * Contextul e starea curentă și felul în care se scrie înapoi; acțiunile sunt pure față de restul interfeței.
 */
/**
 * O formă nouă (ADR 0051): forma exactă și locul instanței ei, în mm ai foii; cu `gauri` (booleanul, ADR 0067), o piesă cu
 * conturul și găurile lui (un grup, ca la import), în aceleași coordonate.
 */
export type FormaNoua = { readonly forma: FormaDoc; readonly x: number; readonly y: number; readonly gauri?: readonly FormaDoc[] };

/**
 * Textul (ADR 0105 §5), din panoul uneltei Text: unul nou (constructorul piesei, cu id-ul ei și freza foii, și ancora, în mm
 * ai foii) sau unul editat (instanța aleasă și constructorul piesei noi din cea veche, al cărei id rămâne).
 */
export type CerereText =
  | {
    readonly fel: 'nou'; readonly loc: { readonly x: number; readonly y: number };
    /** `grosime`: a foii curente, pentru adâncimea gravurii unui text cu o singură linie (ADR 0140). */
    readonly piesa: (id: string, scula?: Operatie['scula'], grosime?: number) => RezultatPiesaText;
  }
  | {
    readonly fel: 'editat'; readonly instanta: string; readonly piesa: (vechi: Piesa, grosime?: number) => RezultatPiesaText;
    /** Grupul textului editat, într-un șablon cu ramă (ADR 0210 §4, felia 11.4↑c); lipsă: textul e chiar piesa (rădăcina). */
    readonly grup?: string;
    /**
     * Literele unei plăcuțe a piesei noi cu valorile ei (ADR 0210 §4): editarea unui șablon le reface pe toate în același
     * pas. Fără ea, un șablon cu plăcuțe nu se editează.
     */
    readonly texte?: (nou: Piesa, valori: Readonly<Record<string, string>>) => RezultatPlacuta;
  }
  /**
   * Valorile unei plăcuțe (ADR 0210 §4): instanța, piesa pe care s-au făcut literele (dacă s-a schimbat între timp, cererea
   * e refuzată), valorile și literele fiecărui text cu câmpuri (lipsă: piesa nu mai e un șablon).
   */
  | {
    readonly fel: 'placuta'; readonly instanta: string; readonly piesa: Piesa;
    readonly campuri: Readonly<Record<string, string>>; readonly texte: Readonly<Record<string, TextePlacuta>> | undefined;
  }
  /**
   * Textul unui șablon schimbat din fereastra CSV (ADR 0210 §4, „Fă din textul ales câmpul”): piesa nouă, făcută pe piesa de
   * acum (alta între timp: refuz), și literele plăcuțelor ei, refăcute în același pas.
   */
  | {
    readonly fel: 'sablon'; readonly instanta: string; readonly piesa: Piesa; readonly nou: Piesa;
    readonly texte: (nou: Piesa, valori: Readonly<Record<string, string>>) => RezultatPlacuta;
  }
  /**
   * Plăcuțele din CSV (ADR 0210 §4): un rând pe plăcuță, cu valorile și literele lui; primul ia instanța aleasă, restul sunt
   * instanțe noi ale piesei, iar toate se așază pe foi (ADR 0210 §3), cu alegerile date.
   */
  | {
    readonly fel: 'placute'; readonly instanta: string; readonly piesa: Piesa; readonly asezare: OptiuniAsezare;
    readonly randuri: ReadonlyArray<{ readonly campuri: Readonly<Record<string, string>>; readonly texte: Readonly<Record<string, TextePlacuta>> | undefined }>;
  };

/**
 * Reparația verificării vectorilor (ADR 0124 §10), calculată de workerul CAM pe documentul `doc`: piesele schimbate (cu
 * aceleași id-uri) și instanțele de șters. Se aplică într-un singur pas doar dacă documentul e încă `doc`.
 */
export type ReparatieCalculata = { readonly doc: Document; readonly piese: readonly Piesa[]; readonly sterse: readonly string[] };

/**
 * „Taie în felii…” (ADR 0394 §3, felia 21.C↑c-2): comanda feliilor (un lot), calculată de fereastra ei pe documentul `doc`, cu
 * foaia și instanța primei felii, făcută activă și aleasă după aplicare. Se aplică într-un pas doar dacă documentul e încă `doc`.
 */
export type FeliereCalculata = { readonly doc: Document; readonly comanda: Comanda; readonly foaie: string; readonly instanta: string };

/**
 * Tăierea cu o linie dreaptă (ADR 0180, felia 10.3↑), calculată de workerul CAM pe documentul `doc`: instanțele tăiate, fiecare cu
 * părțile care îi iau locul (comanda `degrupeaza`), și instanțele noi, de ales după tăiere. Se aplică într-un pas doar dacă
 * documentul e încă `doc`.
 */
/** O tăiere calculată de worker: instanțele înlocuite de părțile lor, cele noi (de ales după) și cele de șters (decuparea). */
export type TaiereCalculata = {
  readonly doc: Document; readonly degrupate: readonly Degrupata[]; readonly ids: readonly string[]; readonly sterse?: readonly string[];
  /** Tăierea în panouri (ADR 0181 §7): panourile de grupat după degrupare, în același pas (`grupuriPanouri.ts`). */
  readonly grupuri?: readonly PanouDeGrupat[];
  /** O piesă pusă de mai multe ori (felia 10.3↑m): «Desprinde și taie» sau «Taie piesa» (`taiereSurori.ts`). */
  readonly surori?: SuroriTaiere;
  /**
   * Numerele panourilor (felia 10.3↑n): piesa cifrelor fiecărui panou (un text cu un font cu o singură linie, cu id-ul de lucru)
   * și locul ei pe foaie, cu numele panoului și bucățile lui (după tăiere); acțiunea le dă id-uri noi și le pune în grupuri.
   */
  readonly numere?: readonly NumarPanouCalculat[];
};

/** Numărul gravat al unui panou, calculat de blocul panourilor (felia 10.3↑n). */
export type NumarPanouCalculat = { readonly nume: string; readonly ids: readonly string[]; readonly piesa: Piesa; readonly x: number; readonly y: number };
/** O conversie calculată de worker (ADR 0180, felia 10.3↑d): piesele schimbate, cu aceleași id-uri, pe documentul `doc`. */
export type ConversieCalculata = {
  readonly doc: Document; readonly piese: readonly Piesa[]; readonly surori?: SuroriConversie;
  /**
   * Anvelopa (ADR 0184, felia 10.6↑b): cererea și foaia lucrului, ca un text ales singur să rămână text (blocul lui primește
   * anvelopa pe firul principal, `model/anvelopaText.ts`).
   */
  readonly anvelopa?: { readonly alese: readonly string[]; readonly ghidare: 'lungime' | 'x' | 'normala'; readonly toleranta: number; readonly foaie: string };
};

export type ContextDocument = {
  readonly istoric: () => Istoric;
  readonly scrie: (h: Istoric) => void;
  readonly selectie: () => readonly string[];
  readonly selecteaza: (ids: readonly string[]) => void;
  /**
   * Foaia activă a ferestrei (ADR 0210 §1): id-ul ei. Pe ea lucrează acțiunile, iar selecția e mereu a ei. Fără el, sau fără
   * o foaie cu id-ul lui (ștearsă, anulată), prima foaie.
   */
  readonly foaie?: () => string;
  /** Foaia unei acțiuni din meniul ei din listă (ștergerea, duplicarea, mutarea); fără ea, foaia activă. */
  readonly foaieAleasa?: () => string;
  /** Mutarea selecției pe altă foaie (ADR 0210 §1): id-ul foii țintă, sau null pentru o foaie nouă. */
  readonly foaieTinta?: () => string | null;
  /** Numele sau materialul foii, scris în panou (ADR 0210 §1). */
  readonly etichetaNoua?: () => { readonly camp: CampEticheta; readonly valoare: string };
  /** «Încă…» (ADR 0210 §2): câte instanțe ale piesei alese să fie în total, în proiect. */
  readonly cateInTotal?: () => number;
  /** Gruparea cu o piesă pusă de mai multe ori (ADR 0210 §2): doar aceasta (desprinsă întâi) sau în toată piesa. */
  readonly grupareSurori?: () => 'doar' | 'toate';
  /**
   * „Așază pe foi” (ADR 0210 §3): instanțele foii de lucru de așezat și alegerile dialogului. La „Mută și așază la capăt”
   * contează doar alegerile; fără ele, cele ținute în browser.
   */
  readonly asezare?: () => { readonly ids: readonly string[]; readonly optiuni: OptiuniAsezare };
  /** Foaia de făcut activă după acțiune: foaia nouă, copia, vecina celei șterse. */
  readonly activeazaFoaie?: (id: string) => void;
  /** Fila asta doar citește (alta scrie proiectul): nicio acțiune nu schimbă documentul. */
  readonly doarCitire?: () => boolean;
  /** Deplasarea cerută pentru „mută”, în mm (gestul o pune aici înainte de rulare). */
  readonly deplasare?: () => { readonly dx: number; readonly dy: number };
  /** Punctul clicului, în mm, cu toleranța lui (câțiva pixeli, în mm la zoomul curent). */
  readonly punct?: () => { readonly x: number; readonly y: number; readonly toleranta: number };
  /**
   * Aceeași acțiune, rulată din nou prin ușa aplicației (garda „dialog deschis”): clicul dat înaintea modulului alegerii
   * se aplică pe aici la sosirea lui (`alegereLaCerere`). Fără ea, se aplică direct.
   */
  readonly dinNou?: () => void;
  /**
   * Clicul pe traseu (ADR 0183 §1, felia 10.5↑b): cu „Arată traseul” pornit, instanța foii active căreia îi aparține mișcarea
   * de tăiere de lângă punct, sau null. Un contur de lângă clic câștigă; traseul vine înaintea interiorului unei forme.
   */
  readonly traseuLa?: (x: number, y: number, toleranta: number) => string | null;
  /** Jurnalul de erori al aplicației: modulul alegerii care nu vine. */
  readonly jurnal?: (e: unknown) => void;
  /** Instanțele alese din lista de vectori. */
  readonly alese?: () => readonly string[];
  /** Operațiile noi ale pieselor, după id-ul piesei, din dialogul de export (se scriu toate într-un singur pas). */
  readonly operatiiNoi?: () => ReadonlyMap<string, readonly Operatie[]>;
  /** Panoul (ADR 0112): rolul de tăiere ales pentru piesele instanțelor alese, de bază sau personalizat (ADR 0114). */
  readonly rolNou?: () => Rol | RolPersonal;
  /** Importul pregătit de previzualizare (ADR 0035), de adăugat ca o piesă nouă. */
  readonly importNou?: () => ImportPregatit;
  /** Punctul în care s-a lăsat fișierul pe planșă (mm ai foii), sau null: centrul desenului cade acolo (felia 2.8b). */
  readonly locImport?: () => { readonly x: number; readonly y: number } | null;
  /**
   * Imaginea pusă pe foaie odată cu importul (ADR 0272, „Păstrează imaginea pe foaie”): locul ei în pagina importului; se mută
   * cu desenul, în același pas de anulare. Id-ul i-l dă comanda.
   */
  readonly imagineImport?: () => ImagineFoaie;
  /** Panoul (ADR 0038 §4): colțul stânga-jos nou al cutiei selecției, în mm ai foii; doar axele scrise. */
  readonly pozitieNoua?: () => { readonly x?: number; readonly y?: number };
  /** Panoul: rotirea nouă a singurei instanțe selectate, în grade (se normalizează în [0, 360)). */
  readonly rotireNoua?: () => number;
  /** Rotirea sau scalarea selecției, din mânerele ei (ADR 0052). */
  readonly transformare?: () => Transformare;
  /** Panoul (ADR 0053): forma nouă a singurei instanțe alese, editată după plasare (laturile, raza, razele, laturile poligonului). */
  readonly formaEditata?: () => FormaDoc;
  /** Unealta Noduri (ADR 0068): elementul piesei (id-ul nodului) căruia i se înlocuiește forma; lipsă = rădăcina-element. */
  readonly nodEditat?: () => string;
  /**
   * Stratul din formă (ADR 0325, felia 19.1↑b): instanța a cărei formă se editează, aleasă printre mai multe (relieful, lângă
   * vectorii care îi dau regiunea); trebuie să fie printre cele alese. Lipsă: singura instanță aleasă.
   */
  readonly instantaEditata?: () => string;
  /**
   * Forma desenată cu o unealtă (ADR 0051): forma exactă și locul instanței ei, în mm ai foii; sau mai multe deodată (offsetul,
   * ADR 0064), adăugate într-un singur pas de anulare.
   */
  readonly formaNoua?: () => FormaNoua | readonly FormaNoua[];
  /** Ghidajele noi ale foii (ADR 0050): lista întreagă, după un ghidaj adăugat, mutat sau șters. */
  readonly ghidajeNoi?: () => readonly Ghidaj[];
  /** Imaginile noi ale foii (ADR 0272): lista întreagă, după o imagine pusă, mutată, ascunsă, fixată sau scoasă. */
  readonly imaginiNoi?: () => readonly ImagineFoaie[];
  /** Cotele noi ale foii (ADR 0330): lista întreagă, după o cotă pusă, mutată, legată din nou sau ștearsă. */
  readonly coteNoi?: () => readonly Cota[];
  /** „Fă desen din cotă” (felia 10.4↑d-2): formele desenului cotei și, cu „Șterge cota”, lista cotelor fără ea. */
  readonly desenCota?: () => { readonly forme: readonly FormaDoc[]; readonly cote: readonly Cota[] | null };
  /** Deplasările instanțelor, fiecare cu a ei, în mm (alinierea, distribuirea, săgețile; ADR 0050). */
  readonly deplasari?: () => readonly { readonly id: string; readonly dx: number; readonly dy: number }[];
  /** Panoul, fără selecție: materialul nou al foii, în mm; doar mărimile scrise. */
  readonly stocNou?: () => { readonly latime?: number; readonly inaltime?: number; readonly grosime?: number };
  /** Copierea în rețea a selecției (ADR 0061): rânduri × coloane sau pe cerc, din extensia barei. */
  readonly retea?: () => Retea;
  /** Instanțele șterse în același pas cu formele noi din `formaNoua` (booleanul le înlocuiește, ADR 0067). */
  readonly sterge?: () => readonly string[];
  /** Textul nou sau editat, din panoul uneltei Text (ADR 0105 §5). */
  readonly textNou?: () => CerereText;
  /** Reparația din panoul verificării vectorilor (ADR 0124 §10), calculată de worker. */
  readonly reparatie?: () => ReparatieCalculata;
  /** Tăierea din panoul Taie (ADR 0180), calculată de worker. */
  readonly taiere?: () => TaiereCalculata;
  /** Feliile din fereastra „Taie în felii…” (ADR 0394 §3), calculate pe documentul de atunci. */
  readonly feliere?: () => FeliereCalculata;
  /** Conversia din panoul Convertește (ADR 0180, felia 10.3↑d), calculată de worker. */
  readonly conversie?: () => ConversieCalculata;
  /**
   * Legarea căilor alese (ADR 0182, felia 10.3↑o), pornită de modulul editării: calculul e al workerului, iar rezultatul se
   * aplică prin `document.repara`. Lipsește cât modulul editării nu e montat.
   */
  readonly legaCaile?: () => void;
};

/**
 * Comenzile care șterg instanțele `ids` ale foii curente, fiecare calculată pe documentul de după cele dinainte (pozițiile și
 * „ultima instanță” a piesei sunt cele reale; o piesă folosită și de alte instanțe rămâne); anularea lotului le pune la loc
 * în ordine inversă.
 */
export function comenziStergere(start: Document, ids: ReadonlySet<string>, idFoaie: string | undefined): { readonly comenzi: Comanda[]; readonly doc: Document } {
  const comenzi: Comanda[] = [];
  let doc = start;
  for (const instanta of foaieCurenta(start, idFoaie).instante.filter((i) => ids.has(i.id))) {
    const foaie = foaieCurenta(doc, idFoaie);
    const pozitie = foaie.instante.findIndex((i) => i.id === instanta.id);
    const altele = doc.foi.some((f) => f.instante.some((i) => i.piesa === instanta.piesa && i.id !== instanta.id));
    const pozPiesa = doc.piese.findIndex((p) => p.id === instanta.piesa);
    const piesa = doc.piese[pozPiesa];
    const c: Comanda = { tip: 'sterge', foaie: foaie.id, instanta, pozitie, ...(altele || !piesa ? {} : { piesa: { piesa, pozitie: pozPiesa } }) };
    doc = executa(istoricDin(doc), c).doc;
    comenzi.push(c);
  }
  return { comenzi, doc };
}

/**
 * Cotele pleacă odată cu vectorul lor (ADR 0330, cererea owner-ului din 30.11.2026): comanda care scoate din foaia curentă
 * cotele cu vreun capăt pus pe o instanță din `ids` (și pe cele dezlegate între timp de ea: legătura lor o numește încă), sau
 * nimic. Doar pentru „Șterge”: o formă înlocuită (boolean, tăiere, reparație) își lasă cotele dezlegate, ca până acum.
 */
export function comandaCoteSterse(doc: Document, ids: ReadonlySet<string>, idFoaie: string | undefined): Comanda | null {
  const foaie = foaieCurenta(doc, idFoaie);
  const cote = foaie.cote;
  if (!cote || cote.length === 0) return null;
  const nou = cote.filter((c) => !c.puncte?.some((p) => p.legatura && ids.has(p.legatura.instanta)));
  return nou.length < cote.length ? { tip: 'inlocuieste-cote', foaie: foaie.id, vechi: cote, nou } : null;
}

/** Copia făcută cu Ctrl+D stă la 20 mm la dreapta și 20 mm mai jos (ADR 0024, ca în prototip). */
export const DECALAJ_COPIE = { dx: 20, dy: -20 } as const;

/** Modulul alegerii cu clicul (`actiuniAlegere.ts`): distanța la contur și regula de umplere, aduse la cerere. */
export type Alegere = typeof import('./actiuniAlegere.ts');

/**
 * Clicul pe pânză, cu modulul alegerii adus la cerere (`aduce`). Cu modulul sosit, alege pe loc. Înainte de el, golește
 * selecția pe loc și se aplică la sosire, doar dacă între timp n-a venit alt clic (se aplică doar ultimul), documentul și
 * selecția sunt aceleași, iar ușa aplicației lasă (`dinNou`: garda „dialog deschis”). O tragere începută între timp mută
 * forma din clipa în care apare selecția, cu deplasarea măsurată de la apăsare (pânza reverifică selecția la fiecare
 * mișcare). Un modul care nu vine: clicul nu alege, intrarea în jurnal, iar clicul următor îl cere din nou (Edge ține
 * eșecul unui `import()` până la reîncărcare, deci acolo clicul spune din nou că n-a putut; e2e `la-cerere.spec.ts`).
 */
export function alegereLaCerere(aduce: () => Promise<Alegere>): { readonly incarca: () => Promise<Alegere>; readonly ruleaza: (ctx: ContextDocument) => void } {
  let modul: Alegere | null = null;
  let cerere: Promise<Alegere> | null = null;
  let clicuri = 0;
  const incarca = (): Promise<Alegere> => {
    cerere ??= aduce().then((m) => {
      modul = m;
      return m;
    }, (e: unknown) => {
      cerere = null;
      throw e;
    });
    return cerere;
  };
  const ruleaza = (ctx: ContextDocument): void => {
    const p = ctx.punct?.();
    if (!p) return;
    const nr = ++clicuri;
    const doc = ctx.istoric().doc;
    // Un clic pe o formă dintr-o selecție multiplă (ADR 0059) o păstrează: tragerea care urmează le mută pe toate.
    const alege = (id: string | null): void => {
      const s = ctx.selectie();
      ctx.selecteaza(id ? (s.length > 1 && s.includes(id) ? s : [id]) : []);
    };
    const k = indexFoaieActiva(doc, ctx.foaie?.());
    // Conturul de lângă clic, apoi traseul (ADR 0183 §1), apoi forma în care cade clicul.
    const laPunct = (m: Alegere): string | null => {
      if (!ctx.traseuLa) return m.instantaLa(doc, p.x, p.y, p.toleranta, k);
      return m.instantaLa(doc, p.x, p.y, p.toleranta, k, true) ?? ctx.traseuLa(p.x, p.y, p.toleranta) ?? m.instantaLa(doc, p.x, p.y, p.toleranta, k);
    };
    if (modul) {
      alege(laPunct(modul));
      return;
    }
    ctx.selecteaza([]);
    const goala = ctx.selectie();
    incarca().then((m) => {
      if (nr !== clicuri || ctx.istoric().doc !== doc || ctx.selectie() !== goala) return;
      if (ctx.dinNou) {
        ctx.dinNou();
        return;
      }
      alege(laPunct(m));
    }, (e: unknown) => { ctx.jurnal?.(e); });
  };
  return { incarca, ruleaza };
}

// Id-urile noi și copia arborelui stau în model (`copii.ts`); registrul le dă mai departe, ca până acum.
export { copieArbore, idNou };

const ALEGERE = alegereLaCerere(() => import('./actiuniAlegere.ts'));

/** Modulul alegerii, cerut de aplicație la montare: primul clic nu așteaptă rețeaua (doar unul dat în primele clipe). */
export const incarcaAlegerea = ALEGERE.incarca;

/** Foaia cu id-ul dat (foaia activă a ferestrei, ADR 0210 §1); fără id, sau fără o foaie cu el, prima. */
export function foaieCurenta(doc: Document, id: string | null | undefined) {
  const f = doc.foi[indexFoaieActiva(doc, id)];
  if (!f) throw new Error('documentul n-are foaie');
  return f;
}

/** Foaia activă a contextului, în documentul dat (implicit, cel de acum). */
export const foaieCtx = (ctx: ContextDocument, doc: Document = ctx.istoric().doc) => foaieCurenta(doc, ctx.foaie?.());

/** Id-ul unei imagini noi a foii (ADR 0272): `im1`, `im2` …, primul liber. */
export function idImagineNoua(imagini: readonly ImagineFoaie[]): string {
  const ocupate = new Set(imagini.map((i) => i.id));
  let k = 1;
  while (ocupate.has(`im${k}`)) k++;
  return `im${k}`;
}

/** Imaginile foii active cu una nouă la capăt, cu primul id liber („Doar imaginea”, ADR 0272). */
export function cuImagineaNoua(ctx: ContextDocument, imagine: ImagineFoaie): ImagineFoaie[] {
  const vechi = foaieCtx(ctx).imagini ?? [];
  return [...vechi, { ...imagine, id: idImagineNoua(vechi) }];
}

/** Un singur pas de anulare, oricâte lucruri atinge acțiunea. */
export function pas(comenzi: readonly Comanda[]): Comanda | null {
  if (comenzi.length === 0) return null;
  return comenzi.length === 1 && comenzi[0] ? comenzi[0] : { tip: 'lot', comenzi };
}

/**
 * Freza operațiilor de pe foaie, dacă e una singură, altfel nimic. „Aceeași” înseamnă ce compară și exportul: numărul și
 * diametrul (numele nu schimbă ce face mașina). O formă nouă o primește: un program are o singură sculă, iar o formă
 * adăugată după ce omul a ales Ø3,175 n-are de ce să vină cu Ø6.
 */
export function sculaFoii(doc: Document, idFoaie: string | undefined): Operatie['scula'] | undefined {
  const piese = new Map(doc.piese.map((p) => [p.id, p]));
  let scula: Operatie['scula'] | undefined;
  for (const i of foaieCurenta(doc, idFoaie).instante) {
    for (const o of piese.get(i.piesa)?.operatii ?? []) {
      if (!scula) scula = o.scula;
      else if (o.scula.numar !== scula.numar || o.scula.diametru !== scula.diametru) return undefined;
    }
  }
  return scula ? { numar: scula.numar, nume: scula.nume, diametru: scula.diametru } : undefined;
}

function adauga(ctx: ContextDocument, forma: FormaDoc, x: number, y: number): void {
  const h = ctx.istoric();
  const id = idNou(h.doc);
  const scula = sculaFoii(h.doc, ctx.foaie?.());
  const piesa: Piesa = {
    id, radacina: { tip: 'element', id, forma, matrice: { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 } },
    operatii: [scula ? operatieImplicita(id, forma, scula) : operatieImplicita(id, forma)],
  };
  const instanta: Instanta = { id, piesa: id, x, y, rotire: 0 };
  const foaie = foaieCtx(ctx, h.doc);
  ctx.scrie(executa(h, {
    tip: 'adauga', foaie: foaie.id, instanta, pozitie: foaie.instante.length, piesa: { piesa, pozitie: h.doc.piese.length },
  }));
  ctx.selecteaza([id]);
}

/** Acțiunile care schimbă documentul sunt oprite într-o filă care doar citește. */
export const scrie = (ctx: ContextDocument): true | 'motiv.doar-citire' => (ctx.doarCitire?.() ? 'motiv.doar-citire' : true);

/**
 * Un document nou trebuie să treacă și el de ușă (ADR 0024, precizarea 5): o acțiune care ar trece de plafoane e inactivă,
 * altfel aplicația ar salva un proiect pe care, la redeschidere, nu l-ar mai putea încărca.
 */
export function incape(doc: Document, plus: Numaratoare): boolean {
  const n = numara(doc);
  return plafonDepasit({
    noduri: n.noduri + plus.noduri, instante: n.instante + plus.instante, elementeLume: n.elementeLume + plus.elementeLume,
    operatii: n.operatii + plus.operatii, taieturi: n.taieturi + plus.taieturi,
    varfuri: n.varfuri + plus.varfuri, varfuriLume: n.varfuriLume + plus.varfuriLume,
  }) === null;
}

/** Cât adaugă o copie separată a fiecărei instanțe alese: piesa ei întreagă, cu operațiile ei, și o instanță. */
export function cresteCopia(doc: Document, selectie: readonly string[], idFoaie: string | undefined): Numaratoare {
  const alese = new Set(selectie);
  const piese = new Map(doc.piese.map((p) => [p.id, p]));
  const plus = { noduri: 0, instante: 0, elementeLume: 0, operatii: 0, taieturi: 0, varfuri: 0, varfuriLume: 0 };
  for (const i of foaieCurenta(doc, idFoaie).instante) {
    const p = alese.has(i.id) ? piese.get(i.piesa) : undefined;
    if (!p) continue;
    const noduri = noduriPiesa(p.radacina);
    plus.noduri += noduri.length;
    plus.instante += 1;
    plus.elementeLume += noduri.filter((x) => x.nod.tip === 'element').length;
    plus.operatii += p.operatii.length;
    plus.taieturi += p.operatii.reduce((s, o) => s + o.noduri.length, 0);
    // Vârfurile căilor (ADR 0034): copia are piesa ei, deci le adaugă și în piese, și în lume.
    const varfuri = noduri.reduce((s, x) => s + (x.nod.tip === 'element' && x.nod.forma.tip === 'cale' ? x.nod.forma.varfuri.length : 0), 0);
    plus.varfuri += varfuri;
    plus.varfuriLume += varfuri;
  }
  return plus;
}

const poateAdauga = (ctx: ContextDocument): true | 'motiv.doar-citire' | 'motiv.plafon' => {
  const s = scrie(ctx);
  if (s !== true) return s;
  return incape(ctx.istoric().doc, { noduri: 1, instante: 1, elementeLume: 1, operatii: 1, taieturi: 1, varfuri: 0, varfuriLume: 0 }) ? true : 'motiv.plafon';
};

/** O instanță aleasă, decalată cu (dx, dy), ar sta prea departe de origine: ușa n-ar mai redeschide proiectul. */
export function alesePreaDeparte(ctx: ContextDocument, dx: number, dy: number): boolean {
  const alese = new Set(ctx.selectie());
  return foaieCtx(ctx).instante.some((i) => alese.has(i.id) && instantaPreaDeparte(i.x + dx, i.y + dy));
}

/** Selecția păstrează doar instanțele care există încă (după o anulare, o refacere sau o ștergere). */
function curataSelectia(ctx: ContextDocument): void {
  const existente = new Set(foaieCtx(ctx).instante.map((i) => i.id));
  const sel = ctx.selectie();
  if (sel.some((id) => !existente.has(id))) ctx.selecteaza(sel.filter((id) => existente.has(id)));
}

/**
 * Calculul acțiunilor pornite doar de ferestre și de panou (importul, operațiile din dialogul de export, poziția, rotirea,
 * foaia): vine la cerere, cu modulul `actiuniDocumentCalcul.ts`, pe care îl importă ferestrele care dau aceste acțiuni
 * (`ExportConectat`, `ImportConectat`, `PanouProprietati`) și care se înregistrează aici la evaluare, ca mesajele unui
 * modul la cerere (`adaugaMesaje`). Registrul păstrează id-ul, eticheta și gărzile ieftine, deci bara, paleta și
 * scurtăturile văd aceleași motive fără calcul: fără datele ferestrei (`importNou`, `operatiiNoi`, `pozitieNoua`,
 * `rotireNoua`, `stocNou`), garda refuză înaintea calculului, exact cu motivul de până acum.
 */
export type CalculDocument = Readonly<Record<string, Pick<Actiune<ContextDocument>, 'activa' | 'ruleaza'>>>;
let calcul: CalculDocument | null = null;

/** Garda unei acțiuni fără date de cerut (foile, ADR 0210 §1): până vine calculul, spune că editarea se încarcă. */
const dupaCalcul = (): true | 'motiv.editare-se-incarca' => (calcul === null ? 'motiv.editare-se-incarca' : true);
/** Garda unei acțiuni pe o singură piesă aleasă (ADR 0210 §2): motivul, sau garda calculului. */
const oSinguraAleasa = (ctx: ContextDocument): true | CheieSimpla => (ctx.selectie().length === 0 ? 'motiv.nicio-selectie'
  : ctx.selectie().length > 1 ? 'motiv.o-singura-piesa' : dupaCalcul());

/** Înregistrarea calculului (o dată, la evaluarea modulului lui). */
export function inregistreazaCalcul(c: CalculDocument): void {
  calcul = c;
}

/**
 * O acțiune cu calculul la cerere. Cu garda trecută, calculul TREBUIE să fie înregistrat: o fereastră care dă datele
 * acțiunii fără să-i importe calculul e o greșeală de cod, deci aruncă (un refuz tăcut ar fi trecut drept „nimic ales”).
 */
function laCerere(id: string, eticheta: CheieSimpla, garda: (ctx: ContextDocument) => true | CheieSimpla): Actiune<ContextDocument> {
  const calculul = (): Pick<Actiune<ContextDocument>, 'activa' | 'ruleaza'> => {
    const c = calcul?.[id];
    if (!c) throw new Error(`acțiunea ${id}: calculul ei nu e încărcat (vine cu fereastra care o folosește, actiuniDocumentCalcul.ts)`);
    return c;
  };
  return {
    id, eticheta, capabilitate: 'desen',
    activa: (ctx) => {
      const g = garda(ctx);
      return g === true ? calculul().activa(ctx) : g;
    },
    ruleaza: (ctx) => {
      if (garda(ctx) === true) calculul().ruleaza(ctx);
    },
  };
}

export const ACTIUNI_DOCUMENT: readonly Actiune<ContextDocument>[] = [
  {
    id: 'selectie.la-punct',
    eticheta: 'actiune.selecteaza',
    capabilitate: 'desen',
    activa: (ctx) => (ctx.punct ? true : 'motiv.niciun-punct'),
    ruleaza: ALEGERE.ruleaza,
  },
  {
    id: 'selectie.din-lista',
    eticheta: 'actiune.selecteaza',
    capabilitate: 'desen',
    activa: (ctx) => (ctx.alese ? true : 'motiv.nimic-ales'),
    ruleaza: (ctx) => {
      const existente = new Set(foaieCtx(ctx).instante.map((i) => i.id));
      ctx.selecteaza((ctx.alese?.() ?? []).filter((id) => existente.has(id)));
    },
  },
  {
    id: 'document.adauga-dreptunghi',
    eticheta: 'actiune.adauga-dreptunghi',
    capabilitate: 'desen',
    activa: poateAdauga,
    ruleaza: (ctx) => {
      adauga(ctx, { tip: 'dreptunghi', latime: 100, inaltime: 60, razaColt: 0 }, 20, 20);
    },
  },
  {
    id: 'document.adauga-cerc',
    eticheta: 'actiune.adauga-cerc',
    capabilitate: 'desen',
    activa: poateAdauga,
    ruleaza: (ctx) => {
      adauga(ctx, { tip: 'cerc', raza: 15 }, 70, 50);
    },
  },
  laCerere('document.importa', 'actiune.importa', (ctx) => (ctx.importNou ? true : 'motiv.nimic-ales')),
  {
    id: 'document.muta-selectia',
    eticheta: 'actiune.muta-selectia',
    capabilitate: 'desen',
    activa: (ctx) => {
      if (ctx.selectie().length === 0) return 'motiv.nicio-selectie';
      if (!ctx.deplasare) return 'motiv.nicio-deplasare';
      const s = scrie(ctx);
      if (s !== true) return s;
      const d = ctx.deplasare();
      return alesePreaDeparte(ctx, d.dx, d.dy) ? 'motiv.prea-departe' : true;
    },
    ruleaza: (ctx) => {
      const d = ctx.deplasare?.() ?? { dx: 0, dy: 0 };
      if (!Number.isFinite(d.dx) || !Number.isFinite(d.dy) || (d.dx === 0 && d.dy === 0)) return;
      const h = ctx.istoric();
      const foaie = foaieCtx(ctx, h.doc);
      const alese = new Set(ctx.selectie());
      const comenzi: Comanda[] = foaie.instante
        .filter((i) => alese.has(i.id))
        .map((vechi) => ({ tip: 'inlocuieste-instanta', foaie: foaie.id, vechi, nou: { ...vechi, x: vechi.x + d.dx, y: vechi.y + d.dy } }));
      const c = pas(comenzi);
      if (c) ctx.scrie(executa(h, c));
    },
  },
  {
    // Ctrl+D (ADR 0024, alegerea 2): o copie SEPARATĂ, adică o piesă nouă cu același arbore, plus instanța ei, imediat
    // după original și decalată. Copiile legate le face doar «Încă…» (etapa 11).
    id: 'document.duplica-selectia',
    eticheta: 'actiune.duplica-selectia',
    capabilitate: 'desen',
    activa: (ctx) => {
      if (ctx.selectie().length === 0) return 'motiv.nicio-selectie';
      const s = scrie(ctx);
      if (s !== true) return s;
      if (!incape(ctx.istoric().doc, cresteCopia(ctx.istoric().doc, ctx.selectie(), ctx.foaie?.()))) return 'motiv.plafon';
      return alesePreaDeparte(ctx, DECALAJ_COPIE.dx, DECALAJ_COPIE.dy) ? 'motiv.prea-departe' : true;
    },
    ruleaza: (ctx) => {
      let h = ctx.istoric();
      const alese = new Set(ctx.selectie());
      const noi: string[] = [];
      const comenzi: Comanda[] = [];
      // Fiecare copie se aplică pe loc (într-un singur lot): pozițiile următoarelor țin cont de ea.
      let doc = h.doc;
      for (const original of foaieCtx(ctx, h.doc).instante.filter((i) => alese.has(i.id))) {
        const piesaVeche = doc.piese.find((p) => p.id === original.piesa);
        if (!piesaVeche) continue;
        const id = idNou(doc);
        const { radacina, ...restPiesa } = piesaVeche;
        const piesa: Piesa = { ...structuredClone(restPiesa), radacina: copieArbore(radacina), id };
        const foaie = foaieCtx(ctx, doc);
        const c: Comanda = {
          tip: 'adauga',
          foaie: foaie.id,
          instanta: { ...structuredClone(original), id, piesa: id, x: original.x + DECALAJ_COPIE.dx, y: original.y + DECALAJ_COPIE.dy },
          pozitie: foaie.instante.findIndex((i) => i.id === original.id) + 1,
          piesa: { piesa, pozitie: doc.piese.findIndex((p) => p.id === piesaVeche.id) + 1 },
        };
        doc = executa(istoricDin(doc), c).doc;
        comenzi.push(c);
        noi.push(id);
      }
      const c = pas(comenzi);
      if (!c) return;
      h = executa(h, c);
      ctx.scrie(h);
      ctx.selecteaza(noi);
    },
  },
  {
    id: 'document.sterge-selectia',
    eticheta: 'actiune.sterge-selectia',
    capabilitate: 'desen',
    activa: (ctx) => (ctx.selectie().length === 0 ? 'motiv.nicio-selectie' : scrie(ctx)),
    ruleaza: (ctx) => {
      const h = ctx.istoric();
      const ids = new Set(ctx.selectie());
      const comenzi = comenziStergere(h.doc, ids, ctx.foaie?.()).comenzi;
      // Cotele formelor șterse pleacă în același pas (felia 10.4↑m): anularea le întoarce odată cu formele.
      const cote = comenzi.length > 0 ? comandaCoteSterse(h.doc, ids, ctx.foaie?.()) : null;
      const c = pas(cote ? [...comenzi, cote] : comenzi);
      if (c) ctx.scrie(executa(h, c));
      ctx.selecteaza([]);
    },
  },
  // Dialogul de export scrie operațiile pieselor (ADR 0025) la Exportă: o singură comandă, deci un singur Ctrl+Z.
  // Doar piesele ale căror operații s-au schimbat; numărul operațiilor nu se schimbă, deci plafoanele rămân.
  laCerere('document.aplica-operatii', 'actiune.aplica-operatii', (ctx) => (ctx.operatiiNoi ? true : 'motiv.nimic-ales')),
  // Panoul (ADR 0112): rolul de tăiere al pieselor alese înlocuiește operațiile lor cu ale rolului, într-un pas.
  laCerere('document.rol', 'actiune.rol', (ctx) => (ctx.selectie().length === 0 ? 'motiv.nicio-selectie' : ctx.rolNou ? true : 'motiv.nimic-ales')),
  // Panoul de proprietăți (ADR 0038 §4): colțul stânga-jos al cutiei selecției, la una sau la mai multe instanțe.
  laCerere('document.pozitioneaza', 'actiune.pozitioneaza', (ctx) => (ctx.selectie().length === 0 ? 'motiv.nicio-selectie'
    : ctx.pozitieNoua ? true : 'motiv.nicio-deplasare')),
  // Rotirea unei singure instanțe, în jurul centrului piesei ei (ADR 0038 §4).
  laCerere('document.roteste', 'actiune.roteste', (ctx) => (ctx.selectie().length === 0 ? 'motiv.nicio-selectie'
    : ctx.selectie().length > 1 ? 'motiv.o-singura-selectie' : ctx.rotireNoua ? true : 'motiv.nicio-deplasare')),
  // Materialul foii, din panou, fără selecție (ADR 0038 §4). Operațiile nu se ating: exportul le judecă din nou.
  laCerere('foaie.stoc', 'actiune.foaie-stoc', (ctx) => (ctx.stocNou ? true : 'motiv.nimic-ales')),
  // Riglele și lipirea (ADR 0050), din modulul editării, la cerere: ghidajele foii și mutarea instanțelor cu deplasări proprii.
  laCerere('foaie.ghidaje', 'actiune.ghidaje', (ctx) => (ctx.ghidajeNoi ? true : 'motiv.nimic-ales')),
  // Imaginile foii (ADR 0272): din panoul foii, din mânerele unei imagini desfăcute și din import.
  laCerere('foaie.imagini', 'actiune.imagini', (ctx) => (ctx.imaginiNoi ? true : 'motiv.nimic-ales')),
  // Cotele foii (ADR 0330): din unealta Cote, la cerere (ca ghidajele).
  laCerere('foaie.cote', 'actiune.cote', (ctx) => (ctx.coteNoi ? true : 'motiv.nimic-ales')),
  // „Fă desen din cotă” (ADR 0330 §8): din panoul cotei alese.
  laCerere('foaie.desen-din-cota', 'actiune.desen-din-cota', (ctx) => (ctx.desenCota ? true : 'motiv.nimic-ales')),
  // Foile proiectului (ADR 0210 §1, felia 11.1↑): din lista cu foile, din panou și din meniul de clic dreapta. Calculul vine
  // cu modulul editării (ca la degrupare): până atunci, acțiunile spun că se încarcă, nu aruncă.
  laCerere('foaie.adauga', 'actiune.foaie-adauga', dupaCalcul),
  laCerere('foaie.duplica', 'actiune.foaie-duplica', dupaCalcul),
  laCerere('foaie.sterge', 'actiune.foaie-sterge', dupaCalcul),
  laCerere('foaie.muta-sus', 'actiune.foaie-muta-sus', dupaCalcul),
  laCerere('foaie.muta-jos', 'actiune.foaie-muta-jos', dupaCalcul),
  laCerere('foaie.eticheta', 'actiune.foaie-eticheta', (ctx) => (ctx.etichetaNoua ? dupaCalcul() : 'motiv.nimic-ales')),
  laCerere('selectie.muta-pe-foaie', 'actiune.muta-pe-foaie', (ctx) => (ctx.selectie().length === 0 ? 'motiv.nicio-selectie'
    : ctx.foaieTinta ? dupaCalcul() : 'motiv.nimic-ales')),
  // Piesele puse de mai multe ori (ADR 0210 §2, felia 11.2↑): din panou, din banda violet și din meniul foii (paleta, ca
  // pentru foi, nu le grupează).
  laCerere('piesa.inca', 'actiune.inca', (ctx) => (oSinguraAleasa(ctx) !== true ? oSinguraAleasa(ctx) : ctx.cateInTotal ? true : 'motiv.nimic-ales')),
  laCerere('piesa.plus-unu', 'actiune.plus-unu', oSinguraAleasa),
  laCerere('piesa.desprinde', 'actiune.desprinde', (ctx) => (ctx.selectie().length === 0 ? 'motiv.nicio-selectie' : dupaCalcul())),
  laCerere('foaie.duplica-legat', 'actiune.foaie-duplica-legat', dupaCalcul),
  // Așezarea pe foi (ADR 0210 §3, felia 11.3↑): din dialogul ei; mutarea cu așezare, din meniul de clic dreapta.
  laCerere('foaie.aseaza', 'actiune.foaie-aseaza', (ctx) => (ctx.asezare ? dupaCalcul() : 'motiv.nimic-ales')),
  laCerere('selectie.muta-si-aseaza', 'actiune.muta-si-aseaza', (ctx) => (ctx.selectie().length === 0 ? 'motiv.nicio-selectie'
    : ctx.foaieTinta ? dupaCalcul() : 'motiv.nimic-ales')),
  laCerere('document.muta-instantele', 'actiune.muta-instantele', (ctx) => (ctx.deplasari ? true : 'motiv.nimic-ales')),
  // Uneltele de desen (ADR 0051): forma trasă pe pânză, ca o piesă nouă cu instanța ei.
  laCerere('document.deseneaza', 'actiune.deseneaza', (ctx) => (ctx.formaNoua ? true : 'motiv.nimic-ales')),
  // Mânerele selecției (ADR 0052): rotirea și scalarea exactă a geometriei.
  laCerere('document.transforma', 'actiune.transforma', (ctx) => (ctx.transformare ? true : 'motiv.nimic-ales')),
  laCerere('document.copiaza-in-retea', 'actiune.copiaza-in-retea', (ctx) => (ctx.retea ? true : 'motiv.nimic-ales')),
  // Panoul (ADR 0053): forma singurei instanțe alese, editată după plasare.
  laCerere('document.forma', 'actiune.forma', (ctx) => (ctx.formaEditata ? true : 'motiv.nimic-ales')),
  // Degruparea (ADR 0103): din bara editării, din meniul de clic dreapta, din paletă și cu Ctrl+Shift+G. N-are date de
  // fereastră: calculul vine cu modulul editării, iar până atunci acțiunea spune că se încarcă (nu aruncă).
  laCerere('document.degrupeaza', 'actiune.degrupeaza', (ctx) => (ctx.selectie().length === 0 ? 'motiv.nicio-selectie'
    : calcul === null ? 'motiv.editare-se-incarca' : true)),
  // Gruparea (ADR 0130), la fel, cu Ctrl+G: cere cel puțin două forme alese.
  laCerere('document.grupeaza', 'actiune.grupeaza', (ctx) => (ctx.selectie().length === 0 ? 'motiv.nicio-selectie'
    : ctx.selectie().length < 2 ? 'motiv.grupare-doua' : calcul === null ? 'motiv.editare-se-incarca' : true)),
  // Textul (ADR 0105): din panoul uneltei Text, un text nou sau unul editat, ca o piesă.
  laCerere('document.text', 'actiune.text', (ctx) => (ctx.textNou ? true : 'motiv.nimic-ales')),
  // Verificarea vectorilor (ADR 0124 §10): o reparație din panoul ei, calculată de worker, într-un pas.
  laCerere('document.repara', 'actiune.repara', (ctx) => (ctx.reparatie ? true : 'motiv.nimic-ales')),
  // Legarea căilor (ADR 0182, felia 10.3↑o): din bara editării, din meniul de clic dreapta, din paletă și cu Ctrl+J. Calculul
  // e al workerului, pornit de modulul editării (`legaCaile`); rezultatul se aplică prin `document.repara`, într-un pas.
  {
    id: 'document.leaga-caile',
    eticheta: 'actiune.leaga-caile',
    capabilitate: 'desen',
    activa: (ctx) => (ctx.selectie().length === 0 ? 'motiv.nicio-selectie' : !ctx.legaCaile ? 'motiv.editare-se-incarca' : scrie(ctx)),
    ruleaza: (ctx) => { ctx.legaCaile?.(); },
  },
  // Tăierea și conversia vectorilor (ADR 0180): o tăiere din panoul Taie, calculată de worker, într-un pas.
  laCerere('document.taie', 'actiune.taie', (ctx) => (ctx.taiere ? true : 'motiv.nimic-ales')),
  // „Taie în felii…” (ADR 0394 §3, felia 21.C↑c-2): foile și piesele feliilor, din fereastra ei, într-un pas.
  laCerere('document.taie-felii', 'actiune.taie-felii', (ctx) => (ctx.feliere ? true : 'motiv.nimic-ales')),
  // … și o conversie din panoul Convertește (arce, cercuri, dreptunghiuri), tot calculată de worker, într-un pas.
  laCerere('document.converteste', 'actiune.converteste', (ctx) => (ctx.conversie ? true : 'motiv.nimic-ales')),
  // Ghilotina (ADR 0308 §2): dreptunghiurile alese, despărțite cu tăieturi drepte comune, din meniul de clic dreapta și din paletă.
  laCerere('document.ghilotina', 'actiune.ghilotina', (ctx) => (ctx.selectie().length === 0 ? 'motiv.nicio-selectie'
    : calcul === null ? 'motiv.editare-se-incarca' : true)),
  {
    id: 'istoric.anuleaza',
    eticheta: 'actiune.anuleaza',
    capabilitate: 'desen',
    activa: (ctx) => (ctx.istoric().trecut.length === 0 ? 'motiv.nimic-de-anulat' : scrie(ctx)),
    ruleaza: (ctx) => { ctx.scrie(anuleaza(ctx.istoric())); curataSelectia(ctx); },
  },
  {
    id: 'istoric.reface',
    eticheta: 'actiune.reface',
    capabilitate: 'desen',
    activa: (ctx) => (ctx.istoric().viitor.length === 0 ? 'motiv.nimic-de-refacut' : scrie(ctx)),
    ruleaza: (ctx) => { ctx.scrie(reface(ctx.istoric())); curataSelectia(ctx); },
  },
];

export function istoricDin(doc: Document): Istoric {
  return { doc, trecut: [], viitor: [] };
}
