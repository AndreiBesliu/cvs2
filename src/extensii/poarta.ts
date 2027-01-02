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
 * o poate scrie și aplicația care a deschis fila: fereastra instalării sau a bibliotecii, la clicul omului. `veste` (felia
 * 3.Bu-16): ce s-a întâmplat cu o cerere, de luat la cunoștință (piesele care nu s-au putut citi, ori n-au mai ajuns fiindcă
 * extensia s-a închis sau a pornit din nou); câte una pe extensie, nu una pe toată banda.
 */
export type FelBanda = 'confirmare' | 'lucrare' | 'inchidere' | 'imprimanta' | 'import' | 'descarcare' | 'link' | 'extensie' | 'veste';
/** Ordinea benzii: întâi ce așteaptă un răspuns de la mașină, apoi restul, iar vestile la urmă. */
export const FELURI_BANDA: readonly FelBanda[] = ['confirmare', 'lucrare', 'inchidere', 'imprimanta', 'import', 'descarcare', 'link', 'extensie', 'veste'];

/**
 * Ce mai spune o cerere în bandă: fișierul propus sau încărcat (la un link, adresa pachetului sau id-ul extensiei), ce cere
 * confirmarea sau linkul, ori ce spune vestea: `stricate` (felia 3.Bu-14), piesele trimise la imprimantă care, citite după ușă,
 * nu se pot citi; `inchisa` (felia 3.Bu-15), piesele unei extensii care s-a închis; `repornita` (felia 3.Bu-16), ale uneia care a
 * pornit din nou (`host.reporneste()`, o versiune nouă peste ea): în amândouă, n-au mai fost trimise.
 */
export type DetaliuBanda = {
  readonly fisier?: string;
  readonly ce?: 'porneste' | 'reia' | 'incarca' | 'instalare' | 'biblioteca' | 'fereastra' | 'stricate' | 'inchisa' | 'repornita';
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
   * Ce face cererea în interfață, chemat de poartă într-un singur pas, sincron: pe loc cât mașina stă, altfel în clicul omului
   * pe bandă (felia 3.Bu-16: niciun permis nu trece peste o așteptare). `false`: nu se poate acum (un dialog deschis), iar
   * cererea rămâne în bandă, gata.
   */
  readonly fa: () => boolean | void;
  /** Cererea nu mai așteaptă (înlocuită, „Renunță”, extensia oprită): cine a cerut primește „renunțat”. */
  readonly renunta: () => void;
  /**
   * Ce are de așteptat înaintea lui `fa` (citirea datelor, verificarea lor; felia 3.Bu-16): pornită pe loc cât mașina stă, ori
   * de clicul omului în bandă, niciodată singură cât mașina se mișcă. `true`: gata de deschis; `false`: cererea nu mai merge
   * (cine a cerut și-a primit răspunsul). Semnalul o oprește: cererea înlocuită, „Renunță”, extensia oprită.
   */
  readonly pregateste?: (semnal: AbortSignal) => Promise<boolean>;
  /** În bandă și cu mașina oprită (un dialog deschis), judecat la cerere și din nou la capătul pregătirii. */
  readonly inBanda?: () => boolean;
};

/**
 * Starea unei cereri din bandă (felia 3.Bu-16): `asteapta` (are de pregătit, iar clicul doar pornește pregătirea), `pregatire`
 * (se citește și se verifică; butonul ei e oprit) sau `gata` (clicul o deschide, în chiar pasul lui).
 */
export type StareBanda = 'asteapta' | 'pregatire' | 'gata';

export type ElementBanda = {
  readonly fel: FelBanda;
  /** Cheia ei în bandă: felul, iar la o veste `veste:<id-ul extensiei>` (câte o veste pe extensie). */
  readonly cheie: string;
  readonly extensie: ExtensieCerere;
  readonly detaliu?: DetaliuBanda;
  /** A înlocuit o cerere de același fel care aștepta: banda spune „din nou”. */
  readonly dinNou: boolean;
  /** Al câtelea element pus în bandă (cheia lui în pagină). */
  readonly nr: number;
  readonly stare: StareBanda;
};

/** De ce se oprește o extensie: `inchisa` (×, `host.inchide()`, alta în locul ei) sau `repornita` (`host.reporneste()`, o versiune nouă). */
export type MotivOprire = 'inchisa' | 'repornita';

export interface Poarta {
  /** Mașina se mișcă acum (citit direct din sesiune; și cât starea ei nu se știe: un raport vechi, fără raport). */
  seMisca(): boolean;
  /**
   * Cererea trece: pe loc, cât mașina stă (cu pregătirea ei, dacă are); altfel în bandă, în locul celei de același fel.
   * `inBanda` (felia 3.Bu-12): în bandă oricum (de pildă piesele cerute de om, sosite cât e deschis un dialog: nu se pierd,
   * așteaptă clicul). O veste stă mereu în bandă.
   */
  treci(c: CerereBanda, inBanda?: boolean): 'acum' | 'banda';
  /**
   * Clicul omului pe butonul cererii din bandă (felia 3.Bu-16): una care are de pregătit își pornește pregătirea și rămâne în
   * bandă până se termină (apoi se deschide singură doar cu mașina oprită); una gata se deschide în chiar pasul clicului, și
   * peste o mașină în mișcare (omul a cerut-o acum, iar fereastra ei are Oprește).
   */
  deschide(cheie: string): void;
  /** „Renunță” din bandă: cererea pleacă (și pregătirea ei se oprește), iar cine a cerut primește „renunțat”. */
  renunta(cheie: string): void;
  /**
   * Extensia s-a oprit: cererile ei care așteaptă un răspuns (confirmarea, lucrarea, întrebarea închiderii, fereastra ei) pleacă,
   * cu „renunțat”, iar pregătirile ei se opresc. Piesele ei trimise la imprimantă pleacă și ele (se citesc abia după ușă, iar o
   * extensie oprită nu mai trimite nimic), iar în locul lor rămâne o veste a ei (felia 3.Bu-15): „s-a închis” ori, la o repornire
   * (felia 3.Bu-16), „a pornit din nou”. Vestea ei de dinainte rămâne, iar la închidere devine „s-a închis”. Desenul trimis
   * rămâne, cu numele ei.
   */
  opresteExtensia(id: string, motiv?: MotivOprire): void;
  elemente(): readonly ElementBanda[];
  asculta(f: () => void): () => void;
}

/** Felurile care pleacă odată cu extensia: răspunsul lor e al ei, iar fără ea nu mai are cui. */
const CU_EXTENSIA: ReadonlySet<FelBanda> = new Set<FelBanda>(['confirmare', 'lucrare', 'inchidere', 'extensie']);

/** Cheia unei cereri în bandă: felul, iar la o veste și extensia (câte o veste pe extensie; felia 3.Bu-16). */
export const cheieBanda = (fel: FelBanda, extensie: ExtensieCerere): string => (fel === 'veste' ? `veste:${extensie.id}` : fel);

type Intrare = CerereBanda & { readonly cheie: string; readonly dinNou: boolean; readonly nr: number; readonly stare: StareBanda; readonly ac?: AbortController };

/** Poarta, cu întrebarea „se mișcă mașina acum?”. */
export function creeazaPoarta(seMisca: () => boolean): Poarta {
  const banda = new Map<string, Intrare>();
  // Pregătirile pornite pe loc (cu mașina oprită), încă nearătate în bandă: una nouă de același fel, ori extensia oprită, le oprește.
  const peLoc = new Map<string, { readonly c: CerereBanda; readonly ac: AbortController }>();
  const ascultatori = new Set<() => void>();
  let nr = 0, lista: readonly ElementBanda[] = [];
  const publica = (): void => {
    lista = FELURI_BANDA.flatMap((f) => [...banda.values()].filter((c) => c.fel === f).map((c) => ({
      fel: c.fel, cheie: c.cheie, extensie: c.extensie, ...(c.detaliu ? { detaliu: c.detaliu } : {}), dinNou: c.dinNou, nr: c.nr, stare: c.stare,
    })));
    for (const f of [...ascultatori]) f();
  };
  const faraCampuri = (c: Intrare): CerereBanda => ({
    fel: c.fel, extensie: c.extensie, ...(c.detaliu ? { detaliu: c.detaliu } : {}), fa: c.fa, renunta: c.renunta,
    ...(c.pregateste ? { pregateste: c.pregateste } : {}), ...(c.inBanda ? { inBanda: c.inBanda } : {}),
  });
  /** Intrarea fără pregătirea ei în curs (gata, ori întoarsă în bandă). */
  const gata = (c: Intrare): Intrare => {
    const { ac: _ac, ...rest } = c;
    return { ...rest, stare: 'gata' };
  };
  /**
   * Cererea veche de aceeași cheie (din bandă sau pregătită pe loc) pleacă; întoarce ce urmează după publicare: pregătirea ei se
   * oprește, iar cine a cerut-o primește „renunțat”.
   */
  const uitaVechea = (cheie: string): { readonly dinBanda: boolean; readonly dupa: () => void } => {
    const vechi = banda.get(cheie);
    const pl = peLoc.get(cheie);
    if (vechi) banda.delete(cheie);
    if (pl) peLoc.delete(cheie);
    return {
      dinBanda: vechi !== undefined,
      dupa: () => {
        if (vechi) { vechi.ac?.abort(); vechi.renunta(); }
        if (pl) { pl.ac.abort(); pl.c.renunta(); }
      },
    };
  };
  /** Pune cererea în bandă, în locul celei de aceeași cheie. */
  const pune = (c: CerereBanda, stare: StareBanda): void => {
    const cheie = cheieBanda(c.fel, c.extensie);
    const v = uitaVechea(cheie);
    banda.set(cheie, { ...c, cheie, dinNou: v.dinBanda, nr: ++nr, stare });
    publica();
    v.dupa();
  };
  /**
   * Deschiderea, sincronă: `fa`; dacă nu poate acum (un dialog deschis), cererea rămâne în bandă, gata (cu locul ei de dinainte,
   * dacă venea din bandă și nu i-a luat nimeni locul între timp).
   */
  const deschideAcum = (c: CerereBanda, dinBanda?: Intrare): void => {
    if (c.fa() !== false) return;
    if (dinBanda && !banda.has(dinBanda.cheie)) {
      banda.set(dinBanda.cheie, gata(dinBanda));
      publica();
    } else pune(c, 'gata');
  };
  /** La capătul unei pregătiri: mașina oprită (după un raport proaspăt) și niciun dialog deschis, `fa`; altfel, gata, în bandă. */
  const dupaPregatire = (c: CerereBanda, dinBanda?: Intrare): void => {
    if (!seMisca() && !(c.inBanda?.() ?? false)) { deschideAcum(c, dinBanda); return; }
    if (dinBanda && !banda.has(dinBanda.cheie)) {
      banda.set(dinBanda.cheie, gata(dinBanda));
      publica();
    } else pune(c, 'gata');
  };
  /** Pregătirea unei cereri din bandă, pornită de clicul omului: rămâne în bandă cât ține, cu butonul oprit. */
  const pregatesteInBanda = (c: Intrare): void => {
    if (!c.pregateste) return;
    const ac = new AbortController();
    const p: Intrare = { ...c, stare: 'pregatire', ac };
    banda.set(c.cheie, p);
    publica();
    const capat = (bun: boolean, cazut: boolean): void => {
      // Înlocuită, „Renunță” ori extensia oprită între timp: și-a primit răspunsul, iar pregătirea ei e oprită.
      if (banda.get(p.cheie) !== p) return;
      banda.delete(p.cheie);
      publica();
      if (!bun) {
        if (cazut) p.renunta();
        return;
      }
      dupaPregatire(faraCampuri(p), p);
    };
    c.pregateste(ac.signal).then((bun) => { capat(bun, false); }, () => { capat(false, true); });
  };
  /** Pregătirea unei cereri trecute pe loc (mașina oprită): nu stă în bandă cât ține. */
  const pregatestePeLoc = (c: CerereBanda, cheie: string): void => {
    if (!c.pregateste) return;
    const ac = new AbortController();
    const rec = { c, ac };
    peLoc.set(cheie, rec);
    const capat = (bun: boolean, cazut: boolean): void => {
      if (peLoc.get(cheie) !== rec) return;
      peLoc.delete(cheie);
      if (cazut) { c.renunta(); return; }
      if (bun) dupaPregatire(c);
    };
    c.pregateste(ac.signal).then((bun) => { capat(bun, false); }, () => { capat(false, true); });
  };
  return {
    seMisca,
    treci: (c, inBanda = false) => {
      const cheie = cheieBanda(c.fel, c.extensie);
      if (!inBanda && c.fel !== 'veste' && !(c.inBanda?.() ?? false) && !seMisca()) {
        // Cererea nouă trece; cea veche de aceeași cheie nu se mai deschide (ar aduce mai târziu un lot vechi peste cel nou).
        const v = uitaVechea(cheie);
        if (v.dinBanda) publica();
        v.dupa();
        if (c.pregateste) { pregatestePeLoc(c, cheie); return 'acum'; }
        if (c.fa() !== false) return 'acum';
        pune(c, 'gata');
        return 'banda';
      }
      pune(c, c.pregateste ? 'asteapta' : 'gata');
      return 'banda';
    },
    deschide: (cheie) => {
      const c = banda.get(cheie);
      if (!c || c.stare === 'pregatire') return;
      if (c.stare === 'asteapta' && c.pregateste) { pregatesteInBanda(c); return; }
      // Gata: se deschide în chiar pasul clicului, fără nicio așteptare între clic și fereastră (felia 3.Bu-16).
      banda.delete(cheie);
      publica();
      deschideAcum(faraCampuri(c), c);
    },
    renunta: (cheie) => {
      const c = banda.get(cheie);
      if (!c) return;
      banda.delete(cheie);
      publica();
      c.ac?.abort();
      c.renunta();
    },
    opresteExtensia: (id, motiv = 'inchisa') => {
      const plecate = [...banda.values()].filter((c) => c.extensie.id === id && (CU_EXTENSIA.has(c.fel) || c.fel === 'imprimanta'));
      const pePlecate = [...peLoc.entries()].filter(([, r]) => r.c.extensie.id === id);
      const cheieVeste = `veste:${id}`;
      const vesteaEi = banda.get(cheieVeste);
      const piese = plecate.find((c) => c.fel === 'imprimanta')?.extensie ?? pePlecate.find(([, r]) => r.c.fel === 'imprimanta')?.[1].c.extensie;
      // Piesele n-au mai fost trimise: o veste a ei le ține locul. La închidere, și vestea ei de dinainte (piese stricate, o
      // repornire) devine „s-a închis”: tot n-au mai ajuns. La o repornire, vestea de dinainte rămâne cum e.
      const ce: DetaliuBanda['ce'] | null = motiv === 'inchisa'
        ? (piese || (vesteaEi && vesteaEi.detaliu?.ce !== 'inchisa') ? 'inchisa' : null)
        : (piese ? 'repornita' : null);
      if (plecate.length === 0 && pePlecate.length === 0 && ce === null) return;
      for (const c of plecate) banda.delete(c.cheie);
      for (const [k] of pePlecate) peLoc.delete(k);
      const deLa = piese ?? vesteaEi?.extensie;
      if (ce !== null && deLa) {
        banda.set(cheieVeste, { fel: 'veste', cheie: cheieVeste, extensie: deLa, detaliu: { ce }, fa: () => {}, renunta: () => {}, dinNou: vesteaEi !== undefined, nr: ++nr, stare: 'gata' });
      }
      publica();
      for (const c of plecate) { c.ac?.abort(); c.renunta(); }
      for (const [, r] of pePlecate) { r.ac.abort(); r.c.renunta(); }
      if (ce !== null) vesteaEi?.renunta();
    },
    elemente: () => lista,
    asculta: (f) => { ascultatori.add(f); return () => { ascultatori.delete(f); }; },
  };
}

/** Poarta-ușă pentru o cerere: ce dă carcasa (`PoartaUi`), legată de felul și extensia ei. */
export function usa(p: Poarta, fel: FelBanda, extensie: ExtensieCerere, detaliu?: DetaliuBanda): PoartaUi {
  return (fa, renunta = () => {}, inBanda = false, pregateste) => {
    const inB = typeof inBanda === 'function' ? inBanda : undefined;
    p.treci({ fel, extensie, ...(detaliu ? { detaliu } : {}), fa, renunta, ...(pregateste ? { pregateste } : {}), ...(inB ? { inBanda: inB } : {}) },
      inBanda === true);
  };
}

/**
 * Toate intrările extensie → interfață: mesajele pe care cadrul le primește de la o extensie (`mesaj:`) și serviciile lui
 * `host.cere` pe care le servește (`serviciu:`), fiecare cu ce poate face în interfață. Un fel al benzii (sau mai multe): trece
 * prin poartă (o `veste` o pune și oprirea extensiei, `opresteExtensia`). `fereastra-ei`: închide fereastra extensiei; cât mașina
 * se mișcă, după ea vine Mașina, nu Proiectarea. `nimic`: nu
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
  'serviciu:imprimanta.trimite': ['imprimanta', 'veste'],
  'mesaj:cerere': 'nimic',
  'mesaj:imprimanta-piese': ['imprimanta', 'veste', 'extensie'],
  'mesaj:inchide': ['fereastra-ei', 'veste'],
  'mesaj:pornit': 'nimic',
  'mesaj:reporneste': ['veste'],
  'mesaj:esuat': 'nimic',
  'mesaj:eroare': 'nimic',
  'mesaj:nesalvat': 'nimic',
  'mesaj:inchidere-gata': ['inchidere'],
} as const satisfies Readonly<Record<string, 'nimic' | readonly (FelBanda | 'fereastra-ei')[]>>;

/**
 * De unde vine oprirea unei extensii, cu vestea pe care o lasă pentru piesele ei din bandă (felia 3.Bu-16): cadrul o oprește
 * când fereastra ei se închide ori pornește din nou, iar motivul îl dă `motivOprire` (a doua pornire a aceleiași extensii e o
 * repornire: `host.reporneste()`, o versiune nouă peste ea). Proba unitară trece prin fiecare rând.
 */
export const OPRIRI_EXTENSIE = {
  'mesaj:inchide': 'inchisa',
  'mesaj:reporneste': 'repornita',
  'om:inchide': 'inchisa',
  'om:alta-extensie': 'inchisa',
  'om:versiune-noua': 'repornita',
} as const satisfies Readonly<Record<string, MotivOprire>>;

/** Motivul opririi extensiei `id`, după cea care se deschide în locul ei: aceeași extensie, o repornire; alta ori niciuna, închisă. */
export const motivOprire = (id: string, urmatoarea: string | null): MotivOprire => (urmatoarea === id ? 'repornita' : 'inchisa');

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
