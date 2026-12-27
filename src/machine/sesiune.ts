/**
 * Sesiunea mașinii (ADR 0081): un transport (portul Web Serial, WebSocket-ul din rețeaua locală, ADR 0119, sau mașina simulată),
 * fluxul senderului (ADR 0080) și ceasul de rapoarte. Octeții primiți se taie în linii (`\n`, cu `\r`-ul scos) și intră în flux ca evenimente `primit`; acțiunile `scrie`
 * pleacă la transport în ordine, printr-o coadă de promisiuni; ce vede omul (conexiunea, faza, raportul, jurnalul) se publică
 * abonaților, cel mult o dată la `PERIOADA_PUBLICARE_MS` (un program de 100 000 de linii nu redesenează panoul la fiecare `ok`).
 * Timpul vine din afară (`Ceas`), ca sesiunea să se probeze în Node, cu un ceas fals.
 *
 * Procedurile (ADR 0082): jog-ul, zero-ul, WCS-ul și palparea Z pleacă tot ca comenzi manuale ale fluxului, cu id-uri care încep
 * cu `#`; sesiunea le înaintează pe răspunsuri (`proceduri.ts`). Una singură odată; cât ține, alta (și pornirea programului) se
 * refuză. Comenzile G-code ale procedurii pleacă doar pe un Idle proaspăt: `ok`-ul unui jog vine la planificare, iar GRBL 1.1
 * refuză G-code-ul cât ține jog-ul (`error:9`). Sesiunea își citește singură WCS-ul activ (`$G`, fără să-l scrie în jurnal) la conectare, după o repornire a
 * controlerului, după un program și după o comandă G-code a omului, pe un Idle proaspăt; după palpare pune la loc starea modală
 * (`G91 G21 G38.2` → ce era), tot pe un Idle (după o alarmă, abia după `$X`).
 */
import { cuPunctDeReluare, fluxNou, inFlux, pas, pleacaAcum, refuzManual, type Actiune, type CodRefuzFlux, type Eveniment, type Faza, type StareFlux } from './flux.ts';
import { linieCurata } from './program.ts';
import {
  axDinGc, comandaJog, comandaZero, modalDinGc, motivMiscare, pasPalpare, pornestePalpare, restaurarePalpare,
  type AxaJog, type FelMiscare, type MotivMiscare, type ParametriPalpare, type RaspunsProcedura, type StarePalpare, type Wcs,
} from './proceduri.ts';
import { citesteRaspuns, familieDinLinie, unitatiDinSetari, type FamilieControler, type Raspuns, type UnitatiRaport } from './raspunsuri.ts';

export interface Transport {
  readonly fel: 'serial' | 'retea' | 'simulat';
  scrie(octeti: Uint8Array): Promise<void>;
  /**
   * Pornește citirea: `primit` la fiecare bucată de octeți, `inchis` o singură dată (null: închis de noi), `pierdut` când s-au
   * pierdut octeți pe linie (o eroare trecătoare a portului serial; o legătură TCP nu pierde octeți).
   */
  porneste(primit: (octeti: Uint8Array) => void, inchis: (motiv: string | null) => void, pierdut?: () => void): void;
  inchide(): Promise<void>;
}

export type Ceas = {
  readonly setInterval: (f: () => void, ms: number) => unknown;
  readonly clearInterval: (id: unknown) => void;
  readonly setTimeout: (f: () => void, ms: number) => unknown;
};

export type FelJurnal = 'trimis' | 'primit' | 'raspuns' | 'alarma' | 'refuz' | 'mesaj' | 'sesiune';
/** Ce spune sesiunea însăși (nu controlerul), ca un cod: textul îl dă panoul, în limba omului. */
export type CodJurnal =
  'conectat-serial' | 'conectat-retea' | 'conectat-simulat' | 'deconectat' | 'port-inchis' | 'neconectat' | 'miscare' | 'date-pierdute' | CodRefuzFlux;
/**
 * O linie a jurnalului: textul controlerului (sau comanda trimisă), ori codul sesiunii (cu evenimentul refuzat în `text`); la
 * `port-inchis`, `motiv` e motivul portului, la `miscare`, codul `MotivMiscare`.
 */
export type LinieJurnal = { readonly fel: FelJurnal; readonly text: string; readonly cod?: CodJurnal; readonly motiv?: string };

/** Rezultatul unei comenzi a procedurii: încă fără răspuns, `ok`, pierdut (alarmă, repornire, port) sau `error:N`. */
export type RezultatComanda = 'in-curs' | 'ok' | 'pierdut' | number;
/** Răspunsul unei citiri cerute de aplicație: liniile de date venite înaintea lui și rezultatul (`ok`, `error:N`, `pierdut`). */
export type RaspunsCitire = { readonly rezultat: RezultatComanda; readonly date: readonly string[] };
export type Procedura =
  | { readonly fel: 'zero'; readonly axe: readonly AxaJog[]; readonly wcs: Wcs; readonly rezultat: RezultatComanda }
  | { readonly fel: 'wcs'; readonly wcs: Wcs; readonly rezultat: RezultatComanda }
  | { readonly fel: 'palpare'; readonly stare: StarePalpare };
/** Unde a venit un cod: linia programului, comanda omului, jog-ul, o procedură, ori controlerul singur (alarmele, citirile). */
export type LocCod =
  | { readonly tip: 'program'; readonly linie: number }
  | { readonly tip: 'comanda'; readonly text: string }
  | { readonly tip: 'jog' }
  | { readonly tip: 'procedura' }
  | { readonly tip: 'controler' };
/**
 * Ultimul cod al controlerului, explicat de panou din dicționar (ADR 0085): `error:N`, `ALARM:N`, sau `blocare` (starea Alarm
 * fără cod, `'$H'|'$X' to unlock`, cod 0). `nr` crește la fiecare: panoul știe că a venit unul nou.
 */
export type CodControler = { readonly nr: number; readonly fel: 'eroare' | 'alarma' | 'blocare'; readonly cod: number; readonly la: LocCod };
/** O procedură (zero, WCS, palpare) încă în drum: ține mașina (și citirea setărilor, ADR 0295 §6, așteaptă). */
export const inCurs = (p: Procedura | null): boolean =>
  p !== null && (p.fel === 'palpare' ? p.stare.pas !== 'gata' && p.stare.pas !== 'esuat' : p.rezultat === 'in-curs');

export type StareSesiune = {
  readonly conexiune: 'deconectat' | 'conectat';
  readonly transport: Transport['fel'] | null;
  readonly flux: StareFlux;
  readonly jurnal: readonly LinieJurnal[];
  /** Ultima problemă a portului (scrierea sau citirea căzută), arătată omului. */
  readonly eroare: string | null;
  /** WCS-ul activ al controlerului, citit (`$G`); null: necitit încă sau poate schimbat. */
  readonly wcsActiv: Wcs | null;
  /** Procedura de acum sau ultima (cu rezultatul ei). */
  readonly procedura: Procedura | null;
  /** Familia controlerului, după cum s-a prezentat; null: nu s-a prezentat încă (panoul presupune GRBL 1.1). */
  readonly familie: FamilieControler | null;
  readonly cod: CodControler | null;
  /** Alarma care ține mașina acum (sau blocarea fără cod): până la un raport în afara stării Alarm; deblocarea o citește. */
  readonly alarma: CodControler | null;
  /** Controlerul a spus „Reset to continue” (o oprire critică): până la repornire nu face nimic altceva. */
  readonly repornire: boolean;
  /**
   * Unitatea în care controlerul raportează pozițiile (`$13`, `$Report/Inches` la FluidNC; felia 3.Bo, ADR 0152), aflată fără nicio
   * comandă în plus: dintr-un `$$` citit de om (sau din Setări), dintr-un `$13=…` al omului confirmat cu ok și din palpare (care
   * își citește singură `$$`). null: încă neștiută (panoul arată atunci poziția cum vine); se uită la deconectare și la repornire.
   */
  readonly unitatiRaport: UnitatiRaport | null;
  /**
   * Legătura s-a pierdut fără o oprire confirmată (felia 3.Bu-12, ADR 0154): o lucrare pornită, o procedură, o comandă în drum,
   * un raport de mișcare sau vechi, ori axul pornit sau nespus. Mașina poate merge mai departe din bufferul ei (sau freza se
   * învârte), deci poarta extensiilor o socotește în mișcare până la o reconectare cu un raport `Idle` proaspăt și axul oprit, ori
   * până la confirmarea omului (`confirmaOprirea`). Lipsă sau false: oprirea e confirmată.
   */
  readonly oprireNeconfirmata?: boolean;
};

/**
 * Mașina e oprită de sigur, cât se poate ști din ce a spus controlerul: legată, fără lucrare pornită sau în drum, fără procedură,
 * fără comenzi în drum sau în coadă, cu ultimul raport `Idle` (sau `Alarm`: GRBL a oprit tot) proaspăt și axul oprit (felia 3.Bu-12).
 * Axul oprit e spus de un raport (`A:`) sau de `$G` (`M5`; felia 3.Bu-13). Cu `omul` (un Deconectează cerut de om), un ax nespus
 * se ia oprit, ca pentru poarta mașinii legate (`masinaSeMisca` îl socotește oprit cât nimic nu spune că merge): un controler
 * fără `A:` / `Ov:` nu rămâne cu poarta închisă după ce omul l-a deconectat oprit.
 */
export function oprireConfirmata(st: StareSesiune, omul = false): boolean {
  const f = st.flux;
  return st.conexiune === 'conectat' && !cuPunctDeReluare(f.faza) && !inFlux(f.faza) && !inCurs(st.procedura)
    && f.inZbor.length === 0 && f.coada.length === 0 && (f.raport?.stare === 'Idle' || f.raport?.stare === 'Alarm') && f.proaspat
    && (f.ax === false || (omul && f.ax === null));
}

export const PERIOADA_RAPORT_MS = 200;
export const PERIOADA_PUBLICARE_MS = 100;
const JURNAL_MAXIM = 300;
/** Evenimentele care scriu la controler: fără port, se refuză. */
const CER_PORT: ReadonlySet<Eveniment['tip']> = new Set(['start', 'reia', 'continua', 'opreste', 'hold', 'eliberare', 'manual', 'anuleaza-jog']);
/** Fazele unei lucrări care rulează: sesiunea nu-și trimite citirile și restaurările. */
const IN_LUCRARE: ReadonlySet<Faza> = new Set(['trimite', 'golire', 'terminare', 'suspendat']);

export class SesiuneMasina {
  private readonly ceas: Ceas;
  private transport: Transport | null = null;
  private ticker: unknown = null;
  private rest = '';
  private scrieri: Promise<void> = Promise.resolve();
  private abonati = new Set<() => void>();
  private publicarePlanificata = false;
  private s: StareSesiune = {
    conexiune: 'deconectat', transport: null, flux: fluxNou(), jurnal: [], eroare: null, wcsActiv: null, procedura: null, familie: null,
    cod: null, alarma: null, repornire: false, unitatiRaport: null,
  };
  private ids = 0;
  /** Id-ul comenzii procedurii care așteaptă răspuns. */
  private idProcedura: string | null = null;
  /** Comenzile G-code ale omului încă fără răspuns: după `ok`, WCS-ul se citește din nou. */
  private manualeGcode = new Set<string>();
  private citesteWcs = false;
  /** Comenzile omului care schimbă unitatea raportării (`$13=…`, `$Report/Inches=…`), încă fără răspuns, cu valoarea scrisă. */
  private manualeUnitati = new Map<string, UnitatiRaport | null>();
  private restaurare: string | null = null;
  /** Comanda G-code a procedurii care așteaptă un Idle proaspăt. */
  private amanata: string | null = null;
  /** Textele comenzilor omului încă fără răspuns: locul unui `error:N`. */
  private texteManuale = new Map<string, string>();
  /** Citirile cerute de aplicație (`$$`, ADR 0295 §6), după id: cine așteaptă răspunsul. */
  private citiri = new Map<string, (r: RaspunsCitire) => void>();
  private nrCod = 0;

  constructor(ceas: Ceas, capacitate = 128) {
    this.ceas = ceas;
    this.s = { ...this.s, flux: fluxNou(capacitate) };
  }

  stare(): StareSesiune { return this.s; }

  /** Abonarea panoului; întoarce dezabonarea. */
  aboneaza(f: () => void): () => void {
    this.abonati.add(f);
    return () => { this.abonati.delete(f); };
  }

  /** Un transport nou (cel vechi se închide întâi); bannerul controlerului vine pe el. */
  async conecteaza(t: Transport): Promise<void> {
    if (this.transport) await this.deconecteaza();
    this.transport = t;
    this.rest = '';
    // Familia, alarma și repornirea le-a șters închiderea portului de dinainte (`inchis`); codul rămâne până aici, cu explicația lui.
    this.s = { ...this.s, conexiune: 'conectat', transport: t.fel, eroare: null, wcsActiv: null, cod: null, unitatiRaport: null };
    this.citesteWcs = true;
    this.jurnalizeaza('sesiune', '', { cod: `conectat-${t.fel}` });
    t.porneste(
      (o) => { if (this.transport === t) this.primit(o); },
      (motiv) => { if (this.transport === t) this.inchis(motiv); },
      () => { if (this.transport === t) this.datePierdute(t); },
    );
    this.ticker = this.ceas.setInterval(() => { this.eveniment({ tip: 'tic' }); }, PERIOADA_RAPORT_MS);
    this.publica(true);
  }

  /** Omul confirmă că mașina s-a oprit, după o legătură pierdută fără o oprire confirmată (felia 3.Bu-12). */
  confirmaOprirea(): void {
    if (this.s.oprireNeconfirmata !== true || this.s.conexiune === 'conectat') return;
    this.s = { ...this.s, oprireNeconfirmata: false };
    this.publica(true);
  }

  async deconecteaza(): Promise<void> {
    const t = this.transport;
    if (!t) return;
    this.inchis(null, true);
    await t.inchide().catch(() => undefined);
  }

  /**
   * Citirea setărilor controlerului (`$$`, ADR 0295 §6), pe canalul manual, ca o comandă a omului (trimisă și răspunsă în jurnal),
   * cu răspunsul întors: liniile de date și rezultatul. Doar citire: nu pleacă nimic altceva. Fără port, răspunsul e `pierdut`, pe
   * loc (refuzul obișnuit, în jurnal); portul închis înaintea răspunsului o încheie la fel.
   *
   * Pleacă pe loc sau deloc (28.9↑d-2): în coadă ar aștepta un Idle proaspăt, iar o alarmă venită între timp (GRBL cu homing
   * pornește în Alarm; pe USB, deschiderea portului îl repornește) ar ține în spatele ei `$X`-ul deblocării. Fără raport încă, pe
   * un Idle de dinaintea ultimului răspuns ori cu altceva în drum (`pleacaAcum`), citirea e refuzată (`faza`, în jurnal) și se
   * încheie pe loc cu `pierdut`, fără să intre în coadă. Într-o lucrare o refuză fluxul însuși, cu motivul lui, ca pe orice
   * comandă a omului (28.9↑d-3: „> $$”, apoi `manual-in-flux`).
   */
  citesteSetari(): Promise<RaspunsCitire> {
    const id = this.idNou('S');
    const f0 = this.s.flux;
    if (this.transport && refuzManual(f0, '$$') === null && !pleacaAcum(f0, '$$')) {
      this.jurnalizeaza('refuz', '$$', { cod: 'faza' });
      this.publica();
      return Promise.resolve({ rezultat: 'pierdut', date: [] });
    }
    return new Promise((rezolva) => {
      this.citiri.set(id, rezolva);
      this.eveniment({ tip: 'manual', id, text: '$$' });
      const f = this.s.flux;
      const asteapta = f.coada.some((c) => c.id === id) || f.inZbor.some((x) => x.sursa.tip === 'manual' && x.sursa.id === id);
      if (!asteapta && this.citiri.delete(id)) rezolva({ rezultat: 'pierdut', date: [] });
    });
  }

  /** Un eveniment al omului (sau al ceasului): trece prin flux; cele care scriu cer portul. */
  eveniment(e: Eveniment): void {
    if (CER_PORT.has(e.tip) && !this.transport) {
      this.jurnalizeaza('refuz', e.tip, { cod: 'neconectat' });
      this.publica();
      return;
    }
    // Cât ține o procedură (între pașii ei, Idle-ul pare proaspăt și nimic nu e în drum), programul nu pornește și nu continuă.
    if ((e.tip === 'start' || e.tip === 'continua') && inCurs(this.s.procedura)) {
      this.jurnalizeaza('refuz', e.tip, { cod: 'miscare', motiv: 'procedura' });
      this.publica();
      return;
    }
    // Oprește încheie procedura pe loc, cu tot ce aștepta un Idle proaspăt (căutarea palpării, un `G10` amânat): nimic de
    // dinainte nu mai pleacă, nici dacă un raport Idle aflat deja pe drum vine înaintea bannerului (ADR 0151 §4).
    if (e.tip === 'opreste' && inCurs(this.s.procedura)) this.inainteaza({ tip: 'raspuns', date: [], rezultat: 'pierdut' });
    if (e.tip === 'manual') {
      this.jurnalizeaza('trimis', e.text);
      if (!e.id.startsWith('#')) this.texteManuale.set(e.id, e.text);
      if (!e.id.startsWith('#') && !linieCurata(e.text).startsWith('$')) this.manualeGcode.add(e.id);
      if (!e.id.startsWith('#') && /^\$(13|REPORT\/INCHES)=/.test(linieCurata(e.text))) {
        this.manualeUnitati.set(e.id, unitatiDinSetari([linieCurata(e.text)]));
      }
    }
    this.aplica(pas(this.s.flux, e));
  }

  /** De ce nu se poate face acum `fel` (null: se poate); panoul dezactivează butonul și arată motivul. */
  motiv(fel: FelMiscare): MotivMiscare | null {
    const f = this.s.flux;
    // Între Oprește și banner controlerul repornește: un raport venit înainte nu mai spune nimic, iar o comandă pusă acum în
    // coadă ar pleca singură după banner (un G10 al unui zero arătat „pierdut” ar scrie totuși Z0).
    const stare = f.asteaptaBanner ? null : f.raport?.stare ?? null;
    return motivMiscare({ conectat: this.transport !== null, procedura: inCurs(this.s.procedura), faza: f.faza, stare, ax: f.bariera?.ax ?? null }, fel);
  }

  /** Un pas de jog (`$J=`), pe una sau mai multe axe deodată. Refuzat (în jurnal, cu motivul): false. */
  jog(deplasare: Partial<Record<AxaJog, number>>, avans: number): boolean {
    if (this.refuza('jog')) return false;
    const c = comandaJog(deplasare, avans);
    if (c === null) { this.jurnalizeaza('refuz', 'jog', { cod: 'manual-invalid' }); this.publica(); return false; }
    this.eveniment({ tip: 'manual', id: this.idNou('J'), text: c });
    return true;
  }

  /** Oprește jog-ul (0x85): pentru mișcările lungi, un pas de 100 mm pornit greșit. */
  anuleazaJog(): void { this.eveniment({ tip: 'anuleaza-jog' }); }

  /** Zero-ul pe axele date, scris în WCS-ul dat (`G10 L20`). */
  zero(axe: readonly AxaJog[], wcs: Wcs): boolean {
    if (this.refuza(axe.includes('X') || axe.includes('Y') ? 'zero-xy' : 'zero-z')) return false;
    this.s = { ...this.s, procedura: { fel: 'zero', axe, wcs, rezultat: 'in-curs' } };
    this.trimiteProcedurii(comandaZero(wcs, axe));
    return true;
  }

  /** WCS-ul activ al controlerului (`G54`…`G59`): poziția de lucru se arată în el. */
  alegeWcs(wcs: Wcs): boolean {
    if (this.refuza('wcs')) return false;
    this.s = { ...this.s, procedura: { fel: 'wcs', wcs, rezultat: 'in-curs' } };
    this.trimiteProcedurii(wcs);
    return true;
  }

  /** Palparea Z cu placa de contact; Z0 se scrie în WCS-ul din parametri. */
  palpeaza(p: ParametriPalpare): boolean {
    if (this.refuza('palpare')) return false;
    const { stare, comanda } = pornestePalpare(p);
    this.s = { ...this.s, procedura: { fel: 'palpare', stare } };
    if (comanda !== null) this.trimiteProcedurii(comanda);
    else this.publica();
    return true;
  }

  // ——— interne ———

  private primit(o: Uint8Array): void {
    let text = this.rest;
    for (const b of o) text += String.fromCharCode(b);
    const linii = text.split('\n');
    this.rest = linii.pop() ?? '';
    for (const brut of linii) {
      const linie = brut.endsWith('\r') ? brut.slice(0, -1) : brut;
      const r = citesteRaspuns(linie);
      // În jurnal: bannerul, mesajele libere, erorile programului, ce nu se înțelege; nu `ok`-urile și rapoartele (ar fi mii),
      // nici alarma (vine ca acțiune), nici ce ține de o comandă manuală (vine cu răspunsul ei, legat de ea).
      const cap = this.s.flux.inZbor[0];
      const alManualei = cap?.sursa.tip === 'manual' && (r.tip === 'ok' || r.tip === 'eroare' || r.tip === 'date' || r.tip === 'mesaj');
      if (!alManualei && r.tip !== 'ok' && r.tip !== 'raport' && r.tip !== 'alarma' && linie.trim() !== '') this.jurnalizeaza('primit', linie);
      this.codDin(r, linie, cap);
      // Repornit, controlerul e iar în G54 (starea modală din fabrică); se citește, nu se presupune.
      if (r.tip === 'banner') {
        this.s = { ...this.s, wcsActiv: null, repornire: false, unitatiRaport: null };
        this.citesteWcs = true;
        if (inCurs(this.s.procedura)) this.inainteaza({ tip: 'raspuns', date: [], rezultat: 'pierdut' });
      }
      this.aplica(pas(this.s.flux, { tip: 'primit', linie }));
    }
  }

  /**
   * Octeți pierduți pe linie (o eroare trecătoare a portului, ADR 0152; recenzia 51038651965): bucata de linie începută se aruncă
   * (lipită de cea de după, ar face o linie falsă, de pildă un `PRB` cu altă cotă). Coada liniei rupte, singură, nu se citește ca
   * o linie: fiecare linie a controlerului începe cu semnul ei (`<`, `[`, `$`, `ok`, `error:`, `ALARM:`, `Grbl`). Cu ceva care
   * așteaptă răspuns (o comandă în drum, o lucrare pornită, și la o oprire M0 / M6, o procedură, bannerul de după Oprește), s-ar fi
   * putut pierde un `ok`, o eroare, atingerea sau un banner: legătura se închide, ca o legătură pierdută, iar portul se închide.
   * Altfel s-a pierdut un raport (sau bannerul unei reporniri fără lucrare, fără urmări asupra ei), iar citirea merge mai departe.
   */
  private datePierdute(t: Transport): void {
    this.rest = '';
    const f = this.s.flux;
    // Se închide cât ceva aștepta un răspuns sau o lucrare are un punct de reluare (și la o oprire M0 / M6: bannerul unei
    // reporniri pierdute lăsa Continuă să trimită restul programului după o placă care și-a pierdut poziția), cât ține o
    // procedură și cât se așteaptă bannerul de după Oprește (pierdut chiar el, sesiunea ar aștepta la nesfârșit).
    if (f.inZbor.length > 0 || cuPunctDeReluare(f.faza) || f.asteaptaBanner || inCurs(this.s.procedura)) {
      this.inchis('date-pierdute');
      void t.inchide().catch(() => undefined);
      return;
    }
    this.jurnalizeaza('sesiune', '', { cod: 'date-pierdute' });
    this.publica();
  }

  /**
   * Ce spune o linie despre controler și codurile lui: familia (bannerul, `$I`), ultimul cod cu locul lui, oprirea critică
   * („Reset to continue”, cu sau fără prefixul FluidNC `INFO:` / `ERR:`) și blocarea fără cod de după o pornire.
   */
  private codDin(r: Raspuns, linie: string, cap: StareFlux['inZbor'][number] | undefined): void {
    const familie = familieDinLinie(linie);
    if (familie !== null) this.s = { ...this.s, familie };
    if (r.tip === 'eroare') this.noteazaCod('eroare', r.cod, this.locul(cap));
    else if (r.tip === 'alarma') this.noteazaCod('alarma', r.cod, { tip: 'controler' });
    else if (r.tip === 'raport') { if (r.raport.stare !== 'Alarm' && this.s.alarma !== null) this.s = { ...this.s, alarma: null }; }
    else if (r.tip === 'mesaj') {
      if (/reset to continue/i.test(r.text)) this.s = { ...this.s, repornire: true };
      // După o alarmă, repornirea aduce aceeași blocare: explicația rămâne a alarmei.
      if (/'\$H'\|'\$X' to unlock/.test(r.text) && this.s.alarma === null) this.noteazaCod('blocare', 0, { tip: 'controler' });
    }
  }

  private noteazaCod(fel: CodControler['fel'], cod: number, la: LocCod): void {
    const c: CodControler = { nr: ++this.nrCod, fel, cod, la };
    this.s = { ...this.s, cod: c, ...(fel === 'eroare' ? {} : { alarma: c }) };
  }

  /** Locul unui `error:N`: comanda din capul celor în zbor (răspunsurile vin în ordine). */
  private locul(cap: StareFlux['inZbor'][number] | undefined): LocCod {
    if (!cap) return { tip: 'controler' };
    if (cap.sursa.tip === 'program') return { tip: 'program', linie: cap.sursa.linie };
    const id = cap.sursa.id;
    if (id.startsWith('#J')) return { tip: 'jog' };
    if (id.startsWith('#P') || id.startsWith('#R')) return { tip: 'procedura' };
    // Citirea setărilor din Setări (`citesteSetari`): un `error:N` e al comenzii `$$`, nu al controlerului.
    if (id.startsWith('#S')) return { tip: 'comanda', text: '$$' };
    const text = this.texteManuale.get(id);
    return text === undefined ? { tip: 'controler' } : { tip: 'comanda', text };
  }

  /** Legătura s-a închis; `omul`: la Deconectează (sau la o legătură nouă cerută de om), nu căzută. */
  private inchis(motiv: string | null, omul = false): void {
    // Fără o oprire confirmată, poarta extensiilor rămâne închisă și după închidere (felia 3.Bu-12): mașina poate merge mai departe.
    const neconfirmata = this.s.oprireNeconfirmata === true || (this.s.conexiune === 'conectat' && !oprireConfirmata(this.s, omul));
    if (this.ticker !== null) { this.ceas.clearInterval(this.ticker); this.ticker = null; }
    this.transport = null;
    this.aplica(pas(this.s.flux, { tip: 'deconectat' }));
    if (inCurs(this.s.procedura)) this.inainteaza({ tip: 'raspuns', date: [], rezultat: 'pierdut' });
    // Altă conexiune e alt controler (la deschiderea portului, GRBL repornește): nimic de citit sau de pus la loc pe el.
    this.citesteWcs = false;
    this.manualeUnitati.clear();
    this.restaurare = null;
    this.manualeGcode.clear();
    this.texteManuale.clear();
    this.s = {
      ...this.s, conexiune: 'deconectat', transport: null, eroare: motiv, wcsActiv: null, familie: null, alarma: null, repornire: false,
      unitatiRaport: null, ...(neconfirmata ? { oprireNeconfirmata: true } : {}),
    };
    this.jurnalizeaza('sesiune', '', motiv === null ? { cod: 'deconectat' } : { cod: 'port-inchis', motiv });
    this.publica(true);
  }

  private aplica(r: { readonly stare: StareFlux; readonly actiuni: readonly Actiune[] }): void {
    const inainte = this.s.flux.faza;
    this.s = { ...this.s, flux: r.stare };
    // După un program (terminat sau întrerupt), WCS-ul poate fi altul (`M2` / `M30` îl readuc la G54).
    if ((IN_LUCRARE.has(inainte) || inainte === 'bariera') && (r.stare.faza === 'terminat' || r.stare.faza === 'pierdut')) this.citesteWcs = true;
    for (const a of r.actiuni) {
      switch (a.tip) {
        case 'scrie': this.scrie(a.octeti); break;
        case 'raspuns': this.raspuns(a); break;
        case 'refuz': this.jurnalizeaza('refuz', a.eveniment, { cod: a.cod }); break;
        case 'alarma':
          this.jurnalizeaza('alarma', `ALARM:${a.cod}`);
          if (inCurs(this.s.procedura)) this.inainteaza({ tip: 'alarma', cod: a.cod });
          break;
        case 'mesaj': break;
      }
    }
    // Reconectată, mașina spune singură că s-a oprit: poarta extensiilor se deschide din nou (felia 3.Bu-12). Judecat după
    // răspunsuri, ca axul spus de `$G` să conteze (felia 3.Bu-13).
    if (this.s.oprireNeconfirmata === true && oprireConfirmata(this.s)) this.s = { ...this.s, oprireNeconfirmata: false };
    this.trimiteInterne();
    this.publica();
  }

  private raspuns(a: Extract<Actiune, { tip: 'raspuns' }>): void {
    if (a.id.startsWith('#G')) {
      const m = a.rezultat === 'ok' ? modalDinGc(a.date) : null;
      if (m) this.s = { ...this.s, wcsActiv: m.wcs };
      // Axul din `$G`-ul sesiunii (trimis doar în afara unei lucrări, deci cu parserul la zi): un controler fără `A:` / `Ov:` în
      // rapoarte își spune axul măcar la legare și după fiecare lucrare (felia 3.Bu-13).
      const ax = a.rezultat === 'ok' ? axDinGc(a.date) : null;
      if (ax !== null) this.s = { ...this.s, flux: { ...this.s.flux, ax } };
      return;
    }
    this.texteManuale.delete(a.id);
    for (const d of a.date) this.jurnalizeaza('raspuns', d);
    this.jurnalizeaza('raspuns', a.rezultat === 'ok' ? 'ok' : a.rezultat === 'pierdut' ? 'pierdut' : `error:${a.rezultat}`);
    // Un `$G` cerut de om spune și el WCS-ul; o comandă G-code a omului îl poate schimba.
    const m = a.rezultat === 'ok' ? modalDinGc(a.date) : null;
    if (m) this.s = { ...this.s, wcsActiv: m.wcs };
    if (this.manualeGcode.delete(a.id) && a.rezultat === 'ok') { this.s = { ...this.s, wcsActiv: null }; this.citesteWcs = true; }
    // Omul a schimbat unitatea raportării: cu ok, e cea scrisă (una necitibilă o face neștiută). Un `$$` o spune direct.
    if (this.manualeUnitati.has(a.id)) {
      const scrisa = this.manualeUnitati.get(a.id) ?? null;
      this.manualeUnitati.delete(a.id);
      if (a.rezultat === 'ok') this.puneUnitati(scrisa, true);
    }
    const u = a.rezultat === 'ok' ? unitatiDinSetari(a.date) : null;
    if (u !== null) this.puneUnitati(u);
    if (a.id === this.idProcedura) this.inainteaza({ tip: 'raspuns', date: a.date, rezultat: a.rezultat });
    const cititor = this.citiri.get(a.id);
    if (cititor) { this.citiri.delete(a.id); cititor({ rezultat: a.rezultat, date: a.date }); }
  }

  /**
   * Unitatea raportării, aflată sau schimbată. Schimbată (scrisă de om, sau alta decât cea știută), uită ultimul WCO: în cealaltă
   * unitate, scăzut dintr-o poziție în unitatea nouă, ar da o poziție greșită. GRBL trimite unul nou în raportul de după `$13`
   * (recenzia 51038638745). Aflată prima dată (dintr-un `$$`), nu schimbă nimic: WCO-ul era deja în unitatea ei.
   */
  private puneUnitati(u: UnitatiRaport | null, scrisa = false): void {
    const veche = this.s.unitatiRaport;
    if (u === veche) return;
    const uita = scrisa || veche !== null;
    this.s = { ...this.s, unitatiRaport: u, ...(uita ? { flux: { ...this.s.flux, wco: null } } : {}) };
  }

  /** Procedura înaintează pe răspunsul (sau alarma) comenzii ei. */
  private inainteaza(e: RaspunsProcedura): void {
    const p = this.s.procedura;
    this.idProcedura = null;
    this.amanata = null;
    if (!p) return;
    if (p.fel !== 'palpare') {
      const rezultat: RezultatComanda = e.tip === 'alarma' ? 'pierdut' : e.rezultat;
      this.s = { ...this.s, procedura: { ...p, rezultat }, ...(p.fel === 'wcs' && rezultat === 'ok' ? { wcsActiv: p.wcs } : {}) };
      return;
    }
    const { stare, comanda } = pasPalpare(p.stare, e);
    // Unitatea citită de palpare ajunge în `unitatiRaport` pe drumul oricărui răspuns (`raspuns`), ca un `$$` al omului.
    this.s = { ...this.s, procedura: { fel: 'palpare', stare } };
    if (comanda !== null) { this.trimiteProcedurii(comanda); return; }
    this.restaurare = restaurarePalpare(stare);
  }

  /**
   * O comandă a procedurii, pe canalul manual (G-code-ul doar pe un Idle proaspăt). Fluxul n-o refuză: procedurile pornesc doar
   * în afara unei lucrări (`motivMiscare`), iar pornirea lucrării se refuză cât ține o procedură.
   */
  private trimiteProcedurii(text: string): void {
    if (!text.startsWith('$') && !this.idleProaspat()) { this.amanata = text; this.publica(); return; }
    this.idProcedura = this.idNou('P');
    this.eveniment({ tip: 'manual', id: this.idProcedura, text });
  }

  /** Un raport Idle venit după ultimul răspuns, cu nimic în zbor. */
  private idleProaspat(): boolean {
    const f = this.s.flux;
    return f.proaspat && f.raport?.stare === 'Idle' && f.inZbor.length === 0;
  }

  /** Comanda amânată a procedurii, citirea WCS-ului, restaurarea de după palpare: doar pe un Idle proaspăt, cu nimic în drum. */
  private trimiteInterne(): void {
    const f = this.s.flux;
    // Până la bannerul de după Oprește nu pleacă nimic intern: ce s-ar pune acum în coadă ar pleca singur după el.
    if (!this.transport || f.asteaptaBanner || f.coada.length > 0 || !this.idleProaspat()) return;
    if (this.amanata !== null) {
      const text = this.amanata;
      this.amanata = null;
      this.trimiteProcedurii(text);
      return;
    }
    if (IN_LUCRARE.has(f.faza)) return;
    if (this.restaurare !== null) {
      const text = this.restaurare;
      this.restaurare = null;
      this.eveniment({ tip: 'manual', id: this.idNou('R'), text });
      return;
    }
    if (this.citesteWcs) {
      this.citesteWcs = false;
      this.aplica(pas(f, { tip: 'manual', id: this.idNou('G'), text: '$G' }));
    }
  }

  private refuza(fel: FelMiscare): boolean {
    const motiv = this.motiv(fel);
    if (motiv === null) return false;
    this.jurnalizeaza('refuz', fel, { cod: 'miscare', motiv });
    this.publica();
    return true;
  }

  private idNou(fel: 'J' | 'P' | 'R' | 'G' | 'S'): string { return `#${fel}${++this.ids}`; }

  private scrie(o: Uint8Array): void {
    const t = this.transport;
    if (!t) return;
    this.scrieri = this.scrieri.then(() => t.scrie(o)).catch((e: unknown) => {
      if (this.transport === t) { this.inchis(e instanceof Error ? e.message : String(e)); void t.inchide().catch(() => undefined); }
    });
  }

  private jurnalizeaza(fel: FelJurnal, text: string, extra: { readonly cod?: CodJurnal; readonly motiv?: string } = {}): void {
    const j = this.s.jurnal.length >= JURNAL_MAXIM ? this.s.jurnal.slice(-(JURNAL_MAXIM - 1)) : this.s.jurnal;
    this.s = { ...this.s, jurnal: [...j, { fel, text, ...extra }] };
  }

  private publica(acum = false): void {
    const anunta = (): void => { for (const f of this.abonati) f(); };
    if (acum) { anunta(); return; }
    if (this.publicarePlanificata) return;
    this.publicarePlanificata = true;
    this.ceas.setTimeout(() => { this.publicarePlanificata = false; anunta(); }, PERIOADA_PUBLICARE_MS);
  }
}
