/**
 * Aranjamentul carcasei (felia 2.8a): ce stă în fiecare zonă a ecranului, scris ca DATE, nu ca JSX. Carcasa (`App.tsx`)
 * randează după el bara de sus, uneltele, panourile din stânga și din dreapta, cipurile de stare și bara selecției.
 *
 * De ce date: owner-ul a cerut pe 13.10, pentru mai târziu, un al doilea șablon (clasic: organizat ca ArtCAM sau ca
 * ediția întâi, fără nimic copiat) și interfața personalizabilă (omul își așază uneltele și salvează aranjamentul).
 * Amândouă devin atunci un alt obiect `Aranjament`, nu altă carcasă:
 * - un șablon nou e încă o constantă ca `ARANJAMENT_MODERN`, dată aplicației (`App`, proprietatea `aranjament`); o zonă
 *   pe care modernul n-o are (de exemplu o bară verticală de desen) se adaugă în `ZONE` și în randarea carcasei;
 * - un aranjament salvat de om e JSON-ul aceluiași tip: la citire trece întâi printr-o schemă (forma, ca la document),
 *   apoi prin `verificaAranjament` (id-urile, dublurile); cu orice problemă, aplicația pornește cu cel implicit.
 *
 * O unealtă e doar id-ul unei acțiuni din registru (`actiuni.ts`): eticheta, starea, motivul și scurtătura vin tot de
 * acolo, deci niciun aranjament nu ocolește ușa unică a acțiunilor. Panourile, cipurile și controalele se numesc după
 * id-ul lor, din listele de mai jos (singurele pe care carcasa știe să le randeze).
 */

import type { CheieSimpla } from '../i18n/t.ts';

/** Panourile carcasei. Mașina nu mai e unul (ADR 0132): e o fereastră. */
export const PANOURI = ['lista', 'proprietati'] as const;
export type IdPanou = (typeof PANOURI)[number];

/** Cipurile de stare: ce știe carcasa să arate ca stare (de obicei jos). */
export const CIPURI = ['selectie', 'avertisment', 'proiect', 'config', 'actualizare', 'cursor', 'zoom', 'jurnal', 'traseu', 'foaia'] as const;
export type IdCip = (typeof CIPURI)[number];

/**
 * Cipurile aplicației întregi, nu ale desenului (ADR 0132 §3): ele rămân în bara de jos și în fereastra Mașina. Selecția,
 * ieșirea din foaie, traseul, cursorul și zoomul vorbesc despre pânză, deci se văd doar în Proiectare.
 */
export const CIPURI_GLOBALE: ReadonlySet<IdCip> = new Set<IdCip>(['proiect', 'config', 'actualizare', 'jurnal']);

/**
 * Ferestrele aplicației (ADR 0132): filele meniului global, sub care stă câte o fereastră pe tot ecranul. Proiectarea ține
 * desenul (bara de desen, pânza, docurile); Mașina ține senderul; Imprimanta, imprimanta 3D din rețea (ADR 0190). O extensie
 * (gazda din Trenuleț) se adaugă aici.
 */
export const FERESTRE = ['proiectare', 'masina', 'imprimanta'] as const;
export type IdFereastra = (typeof FERESTRE)[number];

/** Acțiunea vederii care deschide fiecare fereastră (fila ei din meniu, paleta). Mașina păstrează id-ul panoului de dinainte. */
export const DESCHIDE_FEREASTRA: { readonly [F in IdFereastra]: string } = {
  proiectare: 'vedere.proiectare',
  masina: 'vedere.masina',
  imprimanta: 'vedere.imprimanta',
};

/** Controalele care nu sunt acțiuni ale registrului: limba (butoanele RO / EN, apăsat = limba de acum). */
/** `unelte`: locul uneltelor de desen, al lipirii și al alinierii (ADR 0052), umplut de modulul editării, la cerere. */
/** `cont`: locul butonului Cont (ADR 0116), lângă temă (cererea owner-ului din 01.11), umplut tot de modulul editării. */
/** `ferestre`: filele ferestrelor aranjamentului (ADR 0132), în ordinea lor; fila ferestrei de acum e apăsată. */
/** `lucrare`: locul indicatorului lucrării (ADR 0132 §5), umplut de fereastra Mașina, după prima ei deschidere. */
/**
 * `ajutoare`: locul comutatoarelor Lipire și Grilă cu numele la vedere (ADR 0250, felia 28.1↑e), umplut de modulul editării;
 * cât un aranjament îl are, ele stau acolo, nu lângă uneltele de desen.
 */
export const CONTROALE = ['limba', 'unelte', 'cont', 'ferestre', 'lucrare', 'admin', 'ajutoare'] as const;
export type IdControl = (typeof CONTROALE)[number];

/**
 * Cum arată o unealtă: doar iconița (numele în sfat, implicit), iconița cu numele la vedere, butonul principal (plin,
 * cu numele) sau câmpul de căutare (numele la vedere și scurtătura).
 */
export const ASPECTE = ['iconita', 'eticheta', 'principal', 'cauta'] as const;
export type Aspect = (typeof ASPECTE)[number];

export type Unealta = { readonly actiune: string; readonly aspect?: Aspect };
export type Intrare = Unealta | { readonly control: IdControl } | { readonly cip: IdCip };
/**
 * Un grup de intrări. În bara de sus, grupurile sunt despărțite de o linie subțire. `ocolit` (doar pe planșă, felia 28.1↑f):
 * potrivirea foii („Arată toată foaia”, prima vedere) o așază, cu riglele ei, pe lângă grup, nu sub el.
 */
export type Grup = { readonly id: string; readonly intrari: readonly Intrare[]; readonly ocolit?: true };

/**
 * Zonele cu bare: meniul global (sus de tot, în toate ferestrele, ADR 0132), sus (bara de acțiuni a Proiectării), unelte (sus
 * în dreapta), selecția (lângă selecție, pe pânză), jos (starea), panza (pe planșă, în zona liberă, ADR 0250, felia 28.1↑e:
 * grupul `ajutoare` în colțul de sus, din stânga, grupul `zoom` în colțul de jos, din dreapta). Bara selecției își poartă
 * uneltele cu `data-context`, celelalte cu `data-actiune`.
 */
export const ZONE = ['meniu', 'sus', 'unelte', 'selectie', 'jos', 'panza'] as const;
export type IdZona = (typeof ZONE)[number];

/**
 * Locurile Clasicului (ADR 0254 §1, felia 28.2↑-0): rânduri ale grilei pe care Insulele nu le au. `meniuri` e bara de meniuri
 * (sub meniul global), `context` bara de context (sub bara de sus), `foi` filele foilor (sub pânză, între docuri; felia
 * 28.2↑-15), `stare` bara de stare (deasupra rândului de jos),
 * `comanda` linia de comandă (jos de tot, ADR 0251). Carcasa randează doar locul, gol (cu titlurile lui, dacă are); mărimea
 * lui vine din CSS-ul aranjamentului, adus înaintea primei randări, iar conținutul îl pune bucata de după randare, fără ca
 * locul să-și schimbe mărimea.
 */
export const LOCURI = ['meniuri', 'context', 'foi', 'stare', 'comanda'] as const;
export type IdLoc = (typeof LOCURI)[number];

/** Docurile panourilor: stânga și dreapta pânzei, de sus în jos. */
export const DOCURI = ['stanga', 'dreapta'] as const;
export type IdDoc = (typeof DOCURI)[number];

/**
 * Cum arată tăierea în panoul de proprietăți (ADR 0250, felia 28.1↑d): `lista` (rolul dintr-o listă, adâncimea și pasul
 * scrise) sau `butoane` (rolul din butoane mari, − / + la adâncime și pas, cartela frezei, „Trimite la mașină”).
 */
export const TAIERI = ['lista', 'butoane'] as const;
export type Taierea = (typeof TAIERI)[number];

/**
 * Regiunile prin care trece F6 (Shift + F6 înapoi; ADR 0250, ideile turei a noua, felia 28.1↑g): fiecare e un element cu
 * `data-f6` în carcasă, iar `desen` e focusul pe pagină (unde ascultă tastele editării). `fereastra` e fereastra deschisă
 * peste Proiectare (Mașina, Imprimanta, o extensie). O regiune care nu se vede, e inertă sau n-are nimic de apăsat se sare.
 */
export const REGIUNI = ['meniu', 'fereastra', 'sus', 'extensie', 'unelte', 'desen', 'panza', 'selectie', 'stanga', 'dreapta', 'jos'] as const;
export type IdRegiune = (typeof REGIUNI)[number];

export type Aranjament = {
  readonly id: string;
  readonly zone: { readonly [Z in IdZona]: readonly Grup[] };
  readonly docuri: { readonly [D in IdDoc]: readonly IdPanou[] };
  /** Ferestrele, în ordinea filelor lor; prima se deschide când browserul nu ține alta (ADR 0132 §2). */
  readonly ferestre: readonly IdFereastra[];
  readonly taierea: Taierea;
  /** Drumul lui F6 prin regiuni (felia 28.1↑g): fiecare zonă cu ceva în ea, o singură dată. */
  readonly regiuni: readonly IdRegiune[];
  /**
   * Locurile Clasicului (ADR 0254 §1), în ordinea lor; fiecare cu titlurile arătate înainte de sosirea conținutului (chei
   * ale dicționarului de bază; la `meniuri`, numele meniurilor). Lipsă la Insule și la Atelier.
   */
  readonly locuri?: { readonly [L in IdLoc]?: readonly CheieSimpla[] };
  /**
   * Bara de stare a Clasicului (ADR 0254 §2, felia 28.2↑-4): grupurile randate de carcasă în locul `stare`, ca o zonă cu
   * `data-actiune` (o acțiune pusă aici nu mai stă și în `jos`). Lipsă la Insule și la Atelier.
   */
  readonly stare?: readonly Grup[];
  /**
   * Aranjamentul de pe telefon (sub 40 rem; ADR 0250 §7, felia 28.2↑-21), când nu e chiar acesta: la Clasic, Insulele (cu
   * id-ul Clasicului), fără locuri ascunse în care s-ar pierde Lipire, Grilă și vederea. Lipsă la Insule și la Atelier.
   */
  readonly telefon?: Aranjament;
  /**
   * Uneltele puse de carcasă în extensia barei de sus, în grupul vederii (felia 28.2↑-39), scoase din bara de jos peste
   * telefon (pe telefon rămân jos). Lipsă la Clasic și la Atelier.
   */
  readonly extensie?: readonly Unealta[];
};

/** Acțiunea vederii care strânge și deschide fiecare panou (butonul din colțul lui). */
export const COMUTA_PANOU: { readonly [P in IdPanou]: string } = {
  lista: 'vedere.lista',
  proprietati: 'vedere.proprietati',
};

/** Zonele care își poartă uneltele cu `data-actiune` (localizatorii e2e le cer unice pe pagină). */
export const ZONE_CU_DATA_ACTIUNE: readonly IdZona[] = ['meniu', 'sus', 'unelte', 'jos', 'panza'];

/**
 * Șablonul modern (prototipul B, „pânza întâi”, ales de owner pe 13.10): pânza ține tot ecranul, iar zonele plutesc
 * deasupra ei. Deasupra tuturor, meniul global (ADR 0132): filele ferestrelor, indicatorul lucrării, căutarea comenzilor,
 * limba, tema și contul. Sus: formele, selecția, istoricul, fișierele. Stânga: arborele proiectului; dreapta: proprietățile.
 * Jos: starea, cursorul, zoomul, jurnalul și „arată toată foaia”.
 */
export const ARANJAMENT_MODERN: Aranjament = {
  id: 'modern',
  zone: {
    meniu: [
      { id: 'ferestre', intrari: [{ control: 'ferestre' }] },
      // Butonul Admin, la mijlocul meniului, doar cu un cont al personalului (cererea owner-ului din 24.11).
      { id: 'personal', intrari: [{ control: 'admin' }] },
      { id: 'lucrare', intrari: [{ control: 'lucrare' }] },
      // Căutarea, limba, tema și contul sunt ale aplicației întregi, deci în meniu, nu în colțul barei de desen (ADR 0132).
      // Contul stă lângă temă (cererea owner-ului din 01.11: „account ar trebui sa sta in alta parte, langa theme button”).
      { id: 'vedere', intrari: [{ actiune: 'vedere.paleta', aspect: 'cauta' }, { control: 'limba' }, { actiune: 'vedere.tema' }, { control: 'cont' }] },
    ],
    sus: [
      // Uneltele de desen, Lipire, Grilă și Aliniere (ADR 0052); „Adaugă dreptunghi / cerc” rămân în paleta de comenzi.
      { id: 'forme', intrari: [{ control: 'unelte' }] },
      // Duplică și Șterge stau în bara selecției, lângă ea (și Ctrl+D, Delete, paleta): în bara de sus erau a doua oară.
      { id: 'istoric', intrari: [{ actiune: 'istoric.anuleaza' }, { actiune: 'istoric.reface' }] },
      // Fișierele, împreună și departe de uneltele de desen (cererea owner-ului din 28.10, ADR 0104 §8): doar „Importă” și
      // „Exportă”, cu cuvintele (ADR 0294, cererea din 29.11: „vreau defpat 2 butoate Import/Export. atat!”); vectorii
      // (DXF, SVG, PDF, EPS) se aleg în fereastra exportului, lângă G-code.
      { id: 'fisier', intrari: [{ actiune: 'import.svg', aspect: 'eticheta' }, { actiune: 'export.gcode', aspect: 'principal' }] },
    ],
    unelte: [],
    selectie: [
      {
        id: 'selectie',
        // „Trimite la <extensie>” (ADR 0166 §B) se arată doar cât e deschisă o extensie care primește forme.
        intrari: [
          { actiune: 'document.duplica-selectia' }, { actiune: 'document.sterge-selectia' }, { actiune: 'vedere.proprietati' },
          { actiune: 'extensii.trimite-selectia', aspect: 'eticheta' },
        ],
      },
    ],
    jos: [
      // „Versiune nouă gata” + „Reîncarcă” (ADR 0045 §5): doar cât un worker nou așteaptă clicul.
      // Foaia activă (ADR 0210 §1), doar când proiectul are mai multe foi.
      { id: 'stare', intrari: [{ cip: 'foaia' }, { cip: 'selectie' }, { cip: 'avertisment' }, { cip: 'proiect' }, { cip: 'config' }, { cip: 'actualizare' }] },
      // „Arată traseul” (ADR 0038 §2) stă cu vederea, lângă „Arată toată foaia”: în bara de sus ar lăți insula uneltelor
      // peste bara principală pe ecranele de laptop. „Toate foile pe pânză” (ADR 0210 §1), lângă ele, doar cu mai multe foi.
      { id: 'vedere', intrari: [{ cip: 'traseu' }, { cip: 'cursor' }, { cip: 'zoom' }, { cip: 'jurnal' }, { actiune: 'vedere.toate-foile' }, { actiune: 'vedere.traseu' }] },
    ],
    // Insula zoomului (ADR 0250, felia 28.5↑; răspunsul owner-ului din 14.12): aceleași trei butoane ca în Atelier, mai mici
    // (un rând, doar iconițe), în colțul din dreapta-jos al planșei. „Arată toată foaia” a trecut aici din bara de jos. Ca în
    // Atelier, foaia potrivită nu-l ocolește (alegerea owner-ului din 12.12 pentru zoomul Atelierului): ocolit, foaia ar ieși
    // cu ~15 % mai mică în prima vedere, ca să nu acopere ~2 % din colțul ei.
    panza: [{ id: 'zoom', intrari: [{ actiune: 'vedere.mareste' }, { actiune: 'vedere.micsoreaza' }, { actiune: 'vedere.potriveste', aspect: 'principal' }] }],
  },
  docuri: { stanga: ['lista'], dreapta: ['proprietati'] },
  ferestre: ['proiectare', 'masina', 'imprimanta'],
  taierea: 'lista',
  // „Arată traseul” lângă „Verifică vectorii” și „3D” (cererea owner-ului din 22.12: „astea 3 ar trebui sa stea impreuna”):
  // în extensia barei de sus, care azi se rupe pe rânduri (felia 3.Az), deci nu mai lățește bara (ADR 0038 §2). Pe telefon
  // rămâne jos.
  extensie: [{ actiune: 'vedere.traseu' }],
  regiuni: ['meniu', 'fereastra', 'sus', 'extensie', 'desen', 'panza', 'selectie', 'stanga', 'dreapta', 'jos'],
};

/** Cheia unei intrări într-o zonă: o acțiune, un control sau un cip apar cel mult o dată pe zonă (și ca cheie React). */
export function cheieIntrare(x: Intrare): string {
  return 'actiune' in x ? `actiune:${x.actiune}` : 'control' in x ? `control:${x.control}` : `cip:${x.cip}`;
}

/**
 * Problemele unui aranjament, în cuvinte (lista goală = bun): o acțiune care nu e în registru, un control, un cip, un
 * aspect sau un panou necunoscut, o intrare de două ori în aceeași zonă, un grup cu id dublat, un panou pus de două ori;
 * la ferestre (ADR 0132): una necunoscută sau pusă de două ori, lipsa Proiectării (acolo e desenul), mai multe ferestre fără
 * filele lor în vreo zonă, o filă fără acțiunea ei în registru. Aceeași acțiune poate sta în zone diferite (un om poate vrea
 * Anulează și sus, și jos).
 */
export function verificaAranjament(a: Aranjament, actiuni: ReadonlySet<string>): readonly string[] {
  const probleme: string[] = [];
  const cunoscut = (lista: readonly string[], x: string): boolean => lista.includes(x);
  // Bara de stare a Clasicului (felia 28.2↑-4) se judecă la fel ca o zonă; cu `jos` împarte `data-actiune`, deci și dublurile.
  const deJudecat: readonly (readonly [string, readonly Grup[]])[] = [...ZONE.map((z) => [z, a.zone[z]] as const), ['stare', a.stare ?? []]];
  for (const [z, gs] of deJudecat) {
    const vazute = new Set<string>();
    const grupuri = new Set<string>();
    for (const g of gs) {
      if (grupuri.has(g.id)) probleme.push(`zona ${z}: grupul „${g.id}” apare de două ori`);
      grupuri.add(g.id);
      for (const x of g.intrari) {
        const k = cheieIntrare(x);
        if (vazute.has(k)) probleme.push(`zona ${z}: ${k} apare de două ori`);
        vazute.add(k);
        if ('actiune' in x) {
          if (!actiuni.has(x.actiune)) probleme.push(`zona ${z}: acțiunea „${x.actiune}” nu e în registru`);
          if (x.aspect !== undefined && !cunoscut(ASPECTE, x.aspect)) probleme.push(`zona ${z}: aspectul „${x.aspect}” nu există`);
        } else if ('control' in x) {
          if (!cunoscut(CONTROALE, x.control)) probleme.push(`zona ${z}: controlul „${x.control}” nu există`);
        } else if (!cunoscut(CIPURI, x.cip)) {
          probleme.push(`zona ${z}: cipul „${x.cip}” nu există`);
        }
      }
    }
  }
  // Uneltele puse de carcasă în extensia barei (felia 28.2↑-39): acțiuni din registru, fiecare o dată.
  const inExtensie = new Set<string>();
  for (const u of a.extensie ?? []) {
    if (inExtensie.has(u.actiune)) probleme.push(`extensia: acțiunea „${u.actiune}” apare de două ori`);
    inExtensie.add(u.actiune);
    if (!actiuni.has(u.actiune)) probleme.push(`extensia: acțiunea „${u.actiune}” nu e în registru`);
    if (u.aspect !== undefined && !cunoscut(ASPECTE, u.aspect)) probleme.push(`extensia: aspectul „${u.aspect}” nu există`);
  }
  const puse = new Set<string>();
  for (const d of DOCURI) {
    for (const p of a.docuri[d]) {
      if (!cunoscut(PANOURI, p)) {
        probleme.push(`docul ${d}: panoul „${p}” nu există`);
        continue;
      }
      if (puse.has(p)) probleme.push(`panoul „${p}” e pus de două ori`);
      puse.add(p);
      if (!actiuni.has(COMUTA_PANOU[p])) probleme.push(`panoul „${p}”: acțiunea „${COMUTA_PANOU[p]}” nu e în registru`);
    }
  }
  const ferestre = new Set<string>();
  for (const f of a.ferestre) {
    if (!cunoscut(FERESTRE, f)) {
      probleme.push(`fereastra „${f}” nu există`);
      continue;
    }
    if (ferestre.has(f)) probleme.push(`fereastra „${f}” e pusă de două ori`);
    ferestre.add(f);
    if (!actiuni.has(DESCHIDE_FEREASTRA[f])) probleme.push(`fereastra „${f}”: acțiunea „${DESCHIDE_FEREASTRA[f]}” nu e în registru`);
  }
  if (!ferestre.has('proiectare')) probleme.push('fără fereastra „proiectare”: desenul n-ar avea unde sta');
  const cuFile = ZONE.some((z) => a.zone[z].some((g) => g.intrari.some((x) => 'control' in x && x.control === 'ferestre')));
  if (ferestre.size > 1 && !cuFile) probleme.push('ferestrele n-au file: controlul „ferestre” nu e în nicio zonă');
  if (!cunoscut(TAIERI, a.taierea)) probleme.push(`tăierea „${String(a.taierea)}” nu există`);
  // Drumul lui F6 (felia 28.1↑g): regiuni cunoscute, fiecare o dată; meniul și desenul mereu; orice zonă cu grupuri, orice
  // doc cu panouri, fereastra (cu mai multe ferestre) și extensia barei (o umple modulul editării).
  const pe = new Set<string>();
  for (const r of a.regiuni) {
    if (!cunoscut(REGIUNI, r)) probleme.push(`drumul lui F6: regiunea „${r}” nu există`);
    else if (pe.has(r)) probleme.push(`drumul lui F6: regiunea „${r}” apare de două ori`);
    pe.add(r);
  }
  const cerute: string[] = ['meniu', 'desen', 'extensie'];
  for (const z of ['sus', 'unelte', 'panza', 'selectie', 'jos'] as const) if (a.zone[z].length > 0) cerute.push(z);
  for (const d of DOCURI) if (a.docuri[d].length > 0) cerute.push(d);
  if (a.ferestre.length > 1) cerute.push('fereastra');
  for (const r of cerute) if (!pe.has(r)) probleme.push(`drumul lui F6: lipsește regiunea „${r}”`);
  // O acțiune a barei de stare nu stă și în bara de jos: amândouă își poartă uneltele cu `data-actiune` (felia 28.2↑-4).
  const josActiuni = new Set(a.zone.jos.flatMap((g) => g.intrari.flatMap((x) => ('actiune' in x ? [x.actiune] : []))));
  for (const g of a.stare ?? []) for (const x of g.intrari) {
    if ('actiune' in x && josActiuni.has(x.actiune)) probleme.push(`bara de stare: acțiunea „${x.actiune}” e și în zona jos`);
  }
  // Locurile Clasicului (felia 28.2↑-0): doar cele pe care carcasa le știe, fiecare titlu o dată pe loc.
  for (const [l, titluri] of Object.entries(a.locuri ?? {})) {
    if (!cunoscut(LOCURI, l)) probleme.push(`locul „${l}” nu există`);
    if (new Set(titluri).size !== (titluri ?? []).length) probleme.push(`locul „${l}”: un titlu apare de două ori`);
  }
  return probleme;
}

