/**
 * Poarta extensiilor (ADR 0154, „Poarta”, felia 3.Bu-9): singurul loc prin care trece tot ce face o extensie în interfața lui
 * cvs2. Cât mașina se mișcă (o lucrare pornită și neterminată, cu pauza, bariera M0 / M1, golirea și M6; o procedură pornită de
 * om: palparea, zero-ul, alegerea WCS-ului; o mișcare a omului, jog-ul sau homing-ul, văzută în raportul mașinii), nicio cerere a
 * unei extensii nu schimbă fereastra și nu deschide un dialog sau o fereastră modală: așteaptă în banda extensiilor, cu numele
 * extensiei și butonul acțiunii, până la clicul omului. Ultima cerere de fiecare fel o înlocuiește pe cea veche (care primește
 * „renunțat”) și spune asta. Cât mașina stă, cererea trece pe loc, iar una mai veche de același fel, rămasă în bandă, se uită.
 *
 * Starea mașinii se citește direct din sesiune, în clipa cererii (`MasinaPentruExtensii.seMisca`), nu dintr-o stare scrisă de un
 * efect al ferestrei Mașina. Modulul e pur (fără React, fără pagină) și stă în bucata extensiilor: nimic din el în pornire.
 */
import type { PoartaUi } from '../app/lucrare.ts';

/**
 * Felurile cererilor care ar schimba fereastra sau ar deschide un dialog, câte una de fiecare în bandă. `inchidere` (felia
 * 3.Bu-10): întrebarea de la închiderea unei extensii cu lucru nesalvat, venită după salvările ei (până la 5 s după ×).
 * `descarcare` (felia 3.Bu-11): un fișier salvat de extensie, a cărui descărcare poate deschide fereastra „Salvează ca” a
 * browserului, peste pagină. `link` (felia 3.Bu-12): o ancoră a adresei (`#instaleaza=`, `#biblioteca=`, `#biblioteca`), pe care
 * o poate scrie și aplicația care a deschis fila: fereastra instalării sau a bibliotecii, la clicul omului.
 */
export type FelBanda = 'confirmare' | 'lucrare' | 'inchidere' | 'imprimanta' | 'import' | 'descarcare' | 'link' | 'extensie';
/** Ordinea benzii: întâi ce așteaptă un răspuns de la mașină, apoi restul. */
export const FELURI_BANDA: readonly FelBanda[] = ['confirmare', 'lucrare', 'inchidere', 'imprimanta', 'import', 'descarcare', 'link', 'extensie'];

/**
 * Ce mai spune o cerere în bandă: fișierul propus sau încărcat (la un link, adresa pachetului sau id-ul extensiei), ce cere
 * confirmarea sau linkul. `stricate` (felia 3.Bu-14): vestea pieselor trimise la imprimantă care, citite după ușă, nu se pot
 * citi (o plasă cu un număr nefinit, ori care nu se mai poate citi). `inchisa` (felia 3.Bu-15): vestea pieselor din bandă ale
 * unei extensii care s-a închis: nu se mai citesc (o extensie oprită nu mai trimite nimic), deci n-au mai fost trimise.
 */
export type DetaliuBanda = {
  readonly fisier?: string;
  readonly ce?: 'porneste' | 'reia' | 'incarca' | 'instalare' | 'biblioteca' | 'fereastra' | 'stricate' | 'inchisa';
};

/**
 * Extensia care cere: id-ul instalat (după el se caută numele și semnul arătate omului) și numele din manifest, de rezervă.
 * `aplicatie` (felia 3.Bu-11): nu o extensie, ci aplicația care a deschis fila (protocolul „cvs2-lucrare”), cu numele ei. `link`
 * (felia 3.Bu-12): o ancoră a adresei, fără nume.
 */
export type ExtensieCerere = { readonly id: string; readonly nume: string; readonly aplicatie?: true; readonly link?: true };

export type CerereBanda = {
  readonly fel: FelBanda;
  readonly extensie: ExtensieCerere;
  readonly detaliu?: DetaliuBanda;
  /**
   * Ce face cererea în interfață: pe loc cât mașina stă (`deOm` false), altfel la clicul omului pe bandă. `deOm` e adevărat
   * doar dacă mașina se mișca în clipa clicului (felia 3.Bu-15): atunci omul a cerut-o peste mișcare; un clic dat cu mașina
   * oprită e ca o ușă deschisă pe loc, iar pasul de după o așteptare se judecă din nou.
   */
  readonly fa: (deOm: boolean) => void;
  /** Cererea nu mai așteaptă (înlocuită, „Renunță”, extensia oprită): cine a cerut primește „renunțat”. */
  readonly renunta: () => void;
};

export type ElementBanda = {
  readonly fel: FelBanda;
  readonly extensie: ExtensieCerere;
  readonly detaliu?: DetaliuBanda;
  /** A înlocuit o cerere de același fel care aștepta: banda spune „din nou”. */
  readonly dinNou: boolean;
  /** Al câtelea element pus în bandă (cheia lui în pagină). */
  readonly nr: number;
};

export interface Poarta {
  /** Mașina se mișcă acum (citit direct din sesiune). */
  seMisca(): boolean;
  /**
   * Cererea trece: pe loc, cât mașina stă; altfel în bandă, în locul celei de același fel. `inBanda` (felia 3.Bu-12): în bandă
   * oricum (de pildă piesele cerute de om, sosite cât e deschis un dialog: nu se pierd, așteaptă clicul).
   */
  treci(c: CerereBanda, inBanda?: boolean): 'acum' | 'banda';
  /**
   * Clicul omului pe butonul cererii din bandă: cererea pleacă din bandă și se face, cu `deOm` = mașina se mișcă acum (felia
   * 3.Bu-15).
   */
  deschide(fel: FelBanda): void;
  /** „Renunță” din bandă: cererea pleacă, iar cine a cerut primește „renunțat”. */
  renunta(fel: FelBanda): void;
  /**
   * Extensia s-a oprit: cererile ei care așteaptă un răspuns (confirmarea, lucrarea, întrebarea închiderii, fereastra ei) pleacă,
   * cu „renunțat”. Piesele ei trimise la imprimantă pleacă și ele (se citesc abia după ușă, iar o extensie oprită nu mai trimite
   * nimic), iar în locul lor rămâne o veste: „… s-a închis; piesele n-au mai fost trimise” (felia 3.Bu-15). Desenul trimis
   * rămâne, cu numele ei (a ajuns la aplicație, ca înainte de poartă).
   */
  opresteExtensia(id: string): void;
  elemente(): readonly ElementBanda[];
  asculta(f: () => void): () => void;
}

/** Felurile care pleacă odată cu extensia: răspunsul lor e al ei, iar fără ea nu mai are cui. */
const CU_EXTENSIA: ReadonlySet<FelBanda> = new Set<FelBanda>(['confirmare', 'lucrare', 'inchidere', 'extensie']);

/** Poarta, cu întrebarea „se mișcă mașina acum?”. */
export function creeazaPoarta(seMisca: () => boolean): Poarta {
  const banda = new Map<FelBanda, CerereBanda & { readonly dinNou: boolean; readonly nr: number }>();
  const ascultatori = new Set<() => void>();
  let nr = 0, lista: readonly ElementBanda[] = [];
  const publica = (): void => {
    lista = FELURI_BANDA.flatMap((f) => {
      const c = banda.get(f);
      return c ? [{ fel: c.fel, extensie: c.extensie, ...(c.detaliu ? { detaliu: c.detaliu } : {}), dinNou: c.dinNou, nr: c.nr }] : [];
    });
    for (const f of [...ascultatori]) f();
  };
  const scoate = (fel: FelBanda): CerereBanda | undefined => {
    const c = banda.get(fel);
    if (c) { banda.delete(fel); publica(); }
    return c;
  };
  return {
    seMisca,
    treci: (c, inBanda = false) => {
      const vechi = banda.get(c.fel);
      if (!inBanda && !seMisca()) {
        // Cererea nouă trece; cea veche de același fel nu se mai deschide (ar aduce mai târziu un lot vechi peste cel nou).
        if (vechi) { scoate(c.fel); vechi.renunta(); }
        c.fa(false);
        return 'acum';
      }
      banda.set(c.fel, { ...c, dinNou: vechi !== undefined, nr: ++nr });
      publica();
      vechi?.renunta();
      return 'banda';
    },
    deschide: (fel) => {
      // `deOm` doar dacă mașina se mișcă acum: altfel pasul de după o așteptare se judecă din nou (felia 3.Bu-15).
      const misca = seMisca();
      scoate(fel)?.fa(misca);
    },
    renunta: (fel) => { scoate(fel)?.renunta(); },
    opresteExtensia: (id) => {
      const plecate = [...banda.values()].filter((c) => c.extensie.id === id && (CU_EXTENSIA.has(c.fel) || c.fel === 'imprimanta'));
      if (plecate.length === 0) return;
      for (const c of plecate) banda.delete(c.fel);
      // Piesele n-au mai fost trimise: vestea ține locul lor (în locul vestei altei extensii, ca orice cerere de același fel).
      const piese = plecate.find((c) => c.fel === 'imprimanta');
      const inlocuita = piese ? banda.get('extensie') : undefined;
      if (piese) {
        banda.set('extensie', { fel: 'extensie', extensie: piese.extensie, detaliu: { ce: 'inchisa' }, fa: () => {}, renunta: () => {}, dinNou: false, nr: ++nr });
      }
      publica();
      for (const c of plecate) c.renunta();
      inlocuita?.renunta();
    },
    elemente: () => lista,
    asculta: (f) => { ascultatori.add(f); return () => { ascultatori.delete(f); }; },
  };
}

/** Poarta-ușă pentru o cerere: ce dă carcasa (`PoartaUi`), legată de felul și extensia ei. */
export function usa(p: Poarta, fel: FelBanda, extensie: ExtensieCerere, detaliu?: DetaliuBanda): PoartaUi {
  return (fa, renunta = () => {}, inBanda = false, deOm = false) => {
    // Pasul de după o așteptare, pe o ușă deschisă de om (felia 3.Bu-14, `PoartaUi`): merge pe loc, fără altă întrebare.
    if (deOm && !inBanda) { fa(true); return; }
    p.treci({ fel, extensie, ...(detaliu ? { detaliu } : {}), fa, renunta }, inBanda);
  };
}

/**
 * Toate intrările extensie → interfață: mesajele pe care cadrul le primește de la o extensie (`mesaj:`) și serviciile lui
 * `host.cere` pe care le servește (`serviciu:`), fiecare cu ce poate face în interfață. Un fel al benzii (sau mai multe): trece
 * prin poartă. `fereastra-ei`: închide fereastra extensiei; cât mașina se mișcă, după ea vine Mașina, nu Proiectarea. `nimic`: nu
 * atinge fereastra și nu deschide niciun dialog. Cadrul își alege mesajele din această listă (`TipMesajCadru`, cu verificarea
 * compilatorului că le tratează pe toate și doar pe ele), iar proba unitară (`test/unit/extensii.poarta.test.ts`) cere fiecărei
 * intrări cu poartă o probă: o intrare nouă fără clasificare, ori cu poartă și fără probă, nu trece.
 */
export const INTRARI_EXTENSIE = {
  'serviciu:stocare': 'nimic',
  'serviciu:descarcari.salveaza': ['descarcare'],
  'serviciu:masina.stare': 'nimic',
  'serviciu:masina.pauza': 'nimic',
  'serviciu:masina.opreste': 'nimic',
  'serviciu:masina.incarca': ['confirmare'],
  'serviciu:masina.porneste': ['confirmare'],
  'serviciu:masina.reia': ['confirmare'],
  'serviciu:masina.trimite': ['lucrare'],
  'serviciu:forme.propune': ['import'],
  'serviciu:imprimanta.trimite': ['imprimanta', 'extensie'],
  'mesaj:cerere': 'nimic',
  'mesaj:imprimanta-piese': ['imprimanta', 'extensie'],
  'mesaj:inchide': 'fereastra-ei',
  'mesaj:pornit': 'nimic',
  'mesaj:reporneste': 'nimic',
  'mesaj:esuat': 'nimic',
  'mesaj:eroare': 'nimic',
  'mesaj:nesalvat': 'nimic',
  'mesaj:inchidere-gata': ['inchidere'],
} as const satisfies Readonly<Record<string, 'nimic' | 'fereastra-ei' | readonly FelBanda[]>>;

/**
 * Intrările paginii care nu vin de la omul din fața ei (felia 3.Bu-12): ancorele adresei, pe care le poate schimba și aplicația
 * care a deschis fila (`window.opener` poate naviga fila), și lucrările trimise de acea aplicație (ADR 0126). Fiecare trece prin
 * poartă, cu felul ei. Proba generală (`test/e2e/extensii.invariante.spec.ts`) provoacă fiecare intrare de aici și din
 * `INTRARI_EXTENSIE`, cât mașina se mișcă; una nouă, fără locul ei în probă, o face să cadă.
 */
export const INTRARI_PAGINA = {
  'ancora:instaleaza': ['link'],
  'ancora:biblioteca': ['link'],
  'ancora:biblioteca-fereastra': ['link'],
  'opener:lucrare': ['lucrare'],
  // Știută, neacoperită (felia 3.Bu-13; ADR 0154, „Limitele”): aplicația care a deschis fila o poate naviga la altă adresă
  // (fără COOP, `window.opener` rămâne). Cu o lucrare pornită, plecarea cere `beforeunload`, iar browserul arată dialogul lui,
  // modal, peste Oprește; aplicația îl poate cere iar. Poarta nu are ce opri: navigarea nu trece prin cod de-al nostru.
  'opener:navigare': [],
  // La fel (felia 3.Bu-14, măsurat în Edge): `opener.close()` cerut de fila care a deschis aplicația închide fila noastră, iar
  // cu o lucrare pornită aduce același dialog `beforeunload`, peste Oprește.
  'opener:inchidere': [],
} as const satisfies Readonly<Record<string, readonly FelBanda[]>>;

/** Intrările paginii pe care poarta nu le poate acoperi, știute: proba generală le numește, fără să le provoace. */
export const INTRARI_NEACOPERITE: readonly (keyof typeof INTRARI_PAGINA)[] = ['opener:navigare', 'opener:inchidere'];

export type IntrareExtensie = keyof typeof INTRARI_EXTENSIE;
/** Mesajele pe care cadrul le primește de la extensie: doar acestea, toate tratate (`cadru.ts`). */
export type TipMesajCadru = IntrareExtensie extends infer K ? K extends `mesaj:${infer T}` ? T : never : never;
const MESAJE = new Set<string>(Object.keys(INTRARI_EXTENSIE).flatMap((k) => (k.startsWith('mesaj:') ? [k.slice(6)] : [])));
export const esteMesajCadru = (x: unknown): x is TipMesajCadru => typeof x === 'string' && MESAJE.has(x);

/**
 * Răspunsurile „imprimanta-piese” cerute (ADR 0342, „Din Easy 3Draw…”): cadrul primește unul doar cât așteaptă o cerere a
 * aplicației (`cere` la fiecare `cereImprimanta`), câte unul pe cerere; un răspuns necerut se aruncă (o extensie își poate prinde
 * portul și trimite un „imprimanta-piese” când vrea, și fără permisiunea `imprimanta`; recenzia lui 3.Bu-8).
 */
export function cereriImprimanta(): { readonly cere: () => void; readonly primeste: () => boolean } {
  let asteptate = 0;
  return {
    cere: () => { asteptate++; },
    primeste: () => {
      if (asteptate === 0) return false;
      asteptate--;
      return true;
    },
  };
}
