/**
 * Senderul pentru extensii (ADR 0160 §B, §E), partea ferestrei Mașina, fără React: starea pe care o vede o extensie și ce se
 * poate face acum, din aceeași stare a sesiunii ca indicatorul lucrării (ADR 0132 §5), apoi învelișul pe care fereastra
 * (`PanouMasina.tsx`) îl dă gazdei extensiilor: verificările lui „Fișier…”, confirmarea omului la pornire și la reluare,
 * legată de programul și de starea arătate, pauza și oprirea.
 */
import { inFlux, refuzReia, refuzStart } from '../machine/flux.ts';
import { indicatorLucrare, lucrareInceputa } from '../machine/indicator.ts';
import type { ProgramIncarcat, RezultatIncarcare } from '../machine/program.ts';
import { inCurs, type SesiuneMasina, type StareSesiune } from '../machine/sesiune.ts';
import { verificaProgram } from '../machine/verificareProgram.ts';
import type { CerereConfirmare } from './ConfirmareMasina.tsx';
import type { MasinaPentruExtensii, PoartaUi, RezultatMasina, StareMasinaExtensie } from './lucrare.ts';

/** Starea pentru extensie: legătura, faza, indicatorul fără culoare și buton, programul cu numele dat de cine l-a încărcat. */
export function stareMasina(st: StareSesiune, nume: string | null): StareMasinaExtensie {
  const i = indicatorLucrare(st);
  const p = st.flux.program;
  return {
    conectata: st.conexiune === 'conectat',
    faza: st.flux.faza,
    indicator: i ? { fel: i.fel, procent: i.procent, linie: i.linie, cod: i.cod } : null,
    program: p ? { nume, sha256: p.sha256, linii: p.numar } : null,
  };
}

/**
 * Fluxul a primit pornirea abia trimisă: lucrarea e pornită și neterminată după ea (`lucrareInceputa`). Și un program care începe
 * cu o pauză (M0, M1) e pornit, deși trece direct în barieră, în pasul pornirii (un M6 pe prima linie trece întâi prin golire;
 * unul adus de o extensie e refuzat la încărcare, `m6-strain`; felia 3.Bu-8). O singură regulă, pentru pornirea cerută de
 * extensie, pentru „Da” la verificare și pentru butonul ferestrei: abia după ea se socotește văzut avertismentul WiFi și
 * confirmat programul (a șasea recenzie a lui 3.Bu, felia 3.Bu-7).
 */
export function pornireaPrimita(st: StareSesiune): boolean {
  return lucrareInceputa(st.flux.faza);
}

/**
 * De ce nu poate porni programul acum (null: se poate întreba omul): contul (ADR 0116 §9), legătura, o procedură a omului în
 * curs (sesiunea refuză atunci pornirea; până la felia 3.Bu-9, confirmarea se deschidea totuși, peste palpare), apoi fluxul.
 */
export function refuzPornire(st: StareSesiune, permis: boolean): string | null {
  if (!permis) return 'fara-capabilitate';
  if (st.conexiune !== 'conectat') return 'neconectat';
  if (inCurs(st.procedura)) return 'procedura';
  return refuzStart(st.flux);
}

/**
 * Mașina se mișcă (ADR 0154, poarta extensiilor, felia 3.Bu-9): o lucrare pornită și neterminată (și în pauză, la o oprire M0 /
 * M1, la golire, la M6), o procedură a omului (palparea, zero-ul, WCS-ul), o comandă încă în drum sau în coada omului, ori un
 * raport de mișcare sau de oprire în mers (`Run`, `Jog`, `Home`, `Hold`, `Door`: jog-ul și homing-ul omului). Cât e așa, nicio
 * extensie nu schimbă fereastra și nu deschide un dialog: Oprește rămâne sub mâna omului.
 *
 * Și un `Idle` care nu mai e proaspăt (felia 3.Bu-10): GRBL răspunde `ok` la un `$J=` sau la un `G0` din consolă cum pune
 * comanda în plan, deci până la raportul următor (200 ms; prin WiFi, mai mult) ultimul raport spune `Idle` despre o mașină care
 * pleacă; ca la Pornește (`refuzStart`), un `Idle` vechi nu dovedește nimic. La fel, fără niciun raport încă. Și axul pornit
 * (`A:S` / `A:C` în raport), și după capătul unui program care nu-l oprește: freza se învârte, iar Oprește e singurul buton care o
 * oprește.
 */
export function masinaSeMisca(st: StareSesiune): boolean {
  // Legătura pierdută fără o oprire confirmată (felia 3.Bu-12): mașina poate merge mai departe din bufferul ei.
  if (st.oprireNeconfirmata === true) return true;
  if (st.conexiune !== 'conectat') return false;
  const f = st.flux;
  if (lucrareInceputa(f.faza) || inFlux(f.faza) || inCurs(st.procedura) || f.inZbor.length > 0 || f.coada.length > 0) return true;
  if (f.raport === null || !f.proaspat || f.ax === true) return true;
  const r = f.raport.stare;
  return r === 'Run' || r === 'Jog' || r === 'Home' || r === 'Hold' || r === 'Door';
}

/** Comanda internă a sesiunii (`$G`, citirea WCS-ului și a axului; id-ul `#G…`), nu a omului. */
const esteG = (id: string): boolean => id.startsWith('#G');

/**
 * Singura piedică a porții e un raport vechi (felia 3.Bu-13): după orice `ok` (și după `$G`-ul sesiunii de după banner),
 * raportul de dinainte nu mai e proaspăt până la următorul, deci ~200–400 ms. Proaspăt, același raport n-ar mai ține poarta
 * închisă: mașina stă. La fel `$G`-ul sesiunii încă în drum (felia 3.Bu-14): îl trimite singură, la primul `Idle` după banner,
 * după o lucrare sau după o comandă a omului, iar pe serial sau WiFi răspunsul vine după un drum dus-întors.
 */
export function doarRaportVechi(st: StareSesiune): boolean {
  const f = st.flux;
  const g = f.inZbor.some((x) => x.sursa.tip === 'manual' && esteG(x.sursa.id)) || f.coada.some((c) => esteG(c.id));
  if (!masinaSeMisca(st) || (f.proaspat && !g)) return false;
  const faraEle = {
    ...f, proaspat: true,
    inZbor: f.inZbor.filter((x) => !(x.sursa.tip === 'manual' && esteG(x.sursa.id))), coada: f.coada.filter((c) => !esteG(c.id)),
  };
  return !masinaSeMisca({ ...st, flux: faraEle });
}

/** Cât așteaptă `incarca` raportul următor, când singura piedică e unul vechi: rapoartele vin la 200 ms. */
export const ASTEAPTA_RAPORT_MS = 1000;

/** Confirmarea arătată pe loc, după pregătirea ei: fără poartă (probele, fereastra Mașina). */
const ACUM: PoartaUi = (fa, _renunta, _inBanda, pregateste) => {
  if (!pregateste) { fa(); return; }
  void pregateste(new AbortController().signal).then((bun) => { if (bun) fa(); }, () => {});
};

/**
 * Ce face „reia” acum: din Hold, eliberarea (ca Reia din indicator); după o eroare, reluarea de la prima linie netrimisă,
 * doar cu mașina oprită (un Idle sau Hold:0 venit după ultimul răspuns, regula 12 a fluxului: altfel „fara-idle”).
 * O barieră (M0, M1, M6) se continuă din fereastra Mașina, după pasul făcut la mașină; alarma cere deblocarea, tot acolo.
 */
export function reluarea(st: StareSesiune):
  | { readonly ok: true; readonly eveniment: 'eliberare' | 'reia' }
  | { readonly ok: false; readonly cod: 'neconectat' | 'alarma' | 'bariera' | 'nimic' | 'fara-idle' } {
  if (st.conexiune !== 'conectat') return { ok: false, cod: 'neconectat' };
  const i = indicatorLucrare(st);
  if (i?.fel === 'alarma') return { ok: false, cod: 'alarma' };
  if (i?.buton === 'reia') return { ok: true, eveniment: 'eliberare' };
  if (i?.fel === 'suspendata') return refuzReia(st.flux) === 'fara-idle' ? { ok: false, cod: 'fara-idle' } : { ok: true, eveniment: 'reia' };
  if (st.flux.faza === 'bariera') return { ok: false, cod: 'bariera' };
  return { ok: false, cod: 'nimic' };
}

/** De ce nu se poate pune pauză acum (null: se poate): doar cât rulează, ca Pauza din indicator. */
export function pauzaPosibila(st: StareSesiune): 'neconectat' | 'nimic' | null {
  if (st.conexiune !== 'conectat') return 'neconectat';
  return indicatorLucrare(st)?.buton === 'pauza' ? null : 'nimic';
}

/** Ce îi trebuie învelișului din sesiune. */
/** De ce nu se pot citi acum setările controlerului (ADR 0295 §6); null: se pot. */
export type MotivCitire = 'neconectat' | 'in-lucru' | 'alarma' | 'ocupat';

/**
 * De ce nu se citesc acum setările controlerului (`$$`, ADR 0295 §6), ca la regula 7 a fluxului: fără legătură, cât o lucrare e
 * pornită și neterminată, în alarmă, cât nu știm că mașina stă (fără raport încă, alt raport decât Idle, ori un Idle de dinaintea
 * ultimului răspuns), cât o procedură sau o comandă a omului e încă în drum. Așa, citirea pleacă pe loc: nu așteaptă în coadă,
 * unde o alarmă ar ține în spatele ei `$X`-ul deblocării (28.9↑d-2; sesiunea o refuză și ea, `pleacaAcum`).
 */
export function refuzCitire(st: StareSesiune): MotivCitire | null {
  const f = st.flux;
  if (st.conexiune !== 'conectat') return 'neconectat';
  if (lucrareInceputa(f.faza) || inFlux(f.faza)) return 'in-lucru';
  if (st.alarma !== null || f.raport?.stare === 'Alarm') return 'alarma';
  if (inCurs(st.procedura) || f.coada.length > 0 || f.inZbor.length > 0) return 'ocupat';
  if (f.raport === null || f.raport.stare !== 'Idle' || !f.proaspat) return 'ocupat';
  return null;
}

export type SesiuneInvelis = Pick<SesiuneMasina, 'stare' | 'aboneaza' | 'eveniment' | 'citesteSetari'>;
/** Ce îi trebuie din fereastra Mașina, citit la fiecare cerere, nu la montare. */
export type FereastraInvelis = {
  /** Numele programului de acum, cum îl arată fereastra. */
  readonly nume: () => string | null;
  /** Contul permite pornirea programului (ADR 0116 §9). */
  readonly permis: () => boolean;
  /** Arată confirmarea care așteaptă omul, sau o închide (null). */
  readonly confirmare: (c: CerereConfirmare | null) => void;
  /** Un program încărcat de o extensie: fereastra îl arată cu numele lui, „de la” ea. */
  readonly incarcat: (nume: string, extensie: string) => void;
  /**
   * O pornire cerută de o extensie, confirmată de om, a plecat: fluxul a primit-o. Fereastra ia de pe ecran motivul rămas de
   * dinainte, închide avertismentul WiFi și, cu `avertizat` (fereastra confirmării l-a arătat, prin WiFi), îl socotește văzut.
   * Nu vine pentru o pornire refuzată (mașina în Hold, la ușă, o procedură în curs): atunci nimic nu se socotește văzut (a cincea
   * recenzie a lui 3.Bu, felia 3.Bu-6).
   */
  readonly pornita: (avertizat: boolean) => void;
  /**
   * Contul nu mai permite pornirea pe care omul a cerut-o (Pornește, „Pornește oricum”, „Da” la o confirmare): fereastra spune
   * de ce (felia 3.Bu-4).
   */
  readonly faraPlan: () => void;
  /**
   * Fereastra încarcă acum un program al omului („Ultimul export”, „Fișier…”, „Lucrarea primită”, „Deschide în Mașina”): o
   * pornire sau o reluare cerută de o extensie se refuză (`se-incarca`), ca Pornește din fereastră (felia 3.Bu-9).
   */
  readonly seIncarca?: () => boolean;
};

/** Numărul ultimei confirmări: fiecare își are fereastra ei (și întârzierea butonului). */
let nrConfirmare = 0;

/** Învelișul, cu ce îi trebuie ferestrei Mașina în plus față de gazda extensiilor. */
export type InvelisMasina = MasinaPentruExtensii & {
  /**
   * Pornește cerut de om din fereastră (butonul, paleta, „Pornește oricum”; felia 3.Bu): pe un program venit de la o extensie,
   * până la o pornire primită de flux după un „Da”, întâi confirmarea, cu numele extensiei și amprenta; apoi `apoi`. Pe programul
   * omului, sau pe unul confirmat așa, `apoi` pe loc. Contul (ADR 0116 §9) se judecă întâi, pe orice drum (felia 3.Bu-4), și din
   * nou la „Da” (felia 3.Bu-3): dacă nu permite pornirea, fereastra spune de ce (`faraPlan`), iar `apoi` nu vine.
   *
   * `apoi(avertizat)`: true după „Da” într-o confirmare care a arătat avertismentul WiFi (ține loc de cel al ferestrei Mașina);
   * fereastra îl socotește văzut abia când fluxul primește pornirea. Tot atunci, și doar atunci, programul e confirmat (a cincea
   * recenzie a lui 3.Bu, felia 3.Bu-6).
   */
  verificaPornire(apoi: (avertizat: boolean) => void): void;
};

/** Învelișul senderului pentru extensii: o singură confirmare așteaptă odată. */
export function invelisMasina(s: SesiuneInvelis, f: FereastraInvelis): InvelisMasina {
  let cerere: CerereConfirmare | null = null;
  // Ultimul program încărcat de o extensie (auditul din 21.12, constatarea 10; felia 3.Bu). Cât e și cel de acum, programul e
  // „de la” ea; un program încărcat de om din fereastră e alt obiect, deci al omului.
  // `id` e identitatea extensiei (din manifest, unică la instalare); `extensie`, numele ei, doar de arătat (recenzia lui 3.Bu:
  // două extensii pot avea același nume).
  let incarcatDe: { readonly program: ProgramIncarcat; readonly extensie: string; readonly id: string } | null = null;
  /** Extensiile care își citesc acum programul (`incarca`): câte o citire pe extensie (felia 3.Bu-12). */
  const citesc = new Set<string>();
  // Programul de la o extensie pe care omul l-a confirmat: „Da” într-o confirmare de pornire (a extensiei sau a ferestrei), urmat
  // de o pornire primită de flux (`pornireaPrimita`; felia 3.Bu-6). O pornire refuzată îl lasă de verificat la Pornește-ul următor.
  let confirmat: ProgramIncarcat | null = null;
  // Anulările fiecărei extensii, după id: o încărcare începută înaintea anulării și încă în drum (citirea programului, SHA-256)
  // se termină refuzată, fără fereastră și fără program pus (a treia recenzie a lui 3.Bu, felia 3.Bu-4).
  const anulari = new Map<string, number>();
  // Pregătirile în curs ale fiecărei extensii (citirea și verificarea programului): oprirea ei le oprește din mijloc (felia 3.Bu-16).
  const vii = new Map<string, Set<AbortController>>();
  const deLaAcum = (): { readonly extensie: string; readonly id: string } | null => {
    const p = s.stare().flux.program;
    return p !== null && incarcatDe?.program === p ? incarcatDe : null;
  };
  /**
   * Pornirea sau reluarea cerută de o extensie: refuzurile se judecă acum și din nou când confirmarea se arată; confirmarea ajunge
   * la om prin `poarta` (cât mașina se mișcă, așteaptă în banda extensiilor; felia 3.Bu-9), cu programul și starea de atunci.
   */
  const intreaba = (fel: 'porneste' | 'reia', extensie: string, id: string, poarta: PoartaUi): Promise<RezultatMasina> => new Promise((rezolva) => {
    const judeca = (): { readonly cod: string } | { readonly program: ProgramIncarcat; readonly eveniment: CerereConfirmare['eveniment'] } => {
      if (f.seIncarca?.()) return { cod: 'se-incarca' };
      const st = s.stare();
      let eveniment: CerereConfirmare['eveniment'] = 'start';
      if (fel === 'porneste') {
        const cod = refuzPornire(st, f.permis());
        if (cod) return { cod };
      } else {
        const r = reluarea(st);
        if (!r.ok) return { cod: r.cod };
        eveniment = r.eveniment;
      }
      const program = st.flux.program;
      return program ? { program, eveniment } : { cod: 'fara-program' };
    };
    if (cerere) { rezolva({ ok: false, cod: 'ocupat' }); return; }
    const j0 = judeca();
    if ('cod' in j0) { rezolva({ ok: false, cod: j0.cod }); return; }
    const anulare = anulari.get(id) ?? 0;
    poarta(() => {
      // Arătată abia acum (după bandă): extensia oprită, altă confirmare deschisă, alt program sau altă stare între timp.
      if ((anulari.get(id) ?? 0) !== anulare) { rezolva({ ok: false, cod: 'renuntat' }); return; }
      if (cerere) { rezolva({ ok: false, cod: 'ocupat' }); return; }
      const j = judeca();
      if ('cod' in j) { rezolva({ ok: false, cod: j.cod }); return; }
      if (j.program !== j0.program || j.eveniment !== j0.eveniment) { rezolva({ ok: false, cod: 'schimbat' }); return; }
      const { program, eveniment } = j;
      const st0 = s.stare();
      const c: CerereConfirmare = {
        nr: ++nrConfirmare, fel, extensie, id, program, nume: f.nume(), eveniment, linie: st0.flux.urm + 1, wifi: st0.transport === 'retea',
        raspunde: (da) => {
          if (cerere !== c) return;
          cerere = null;
          f.confirmare(null);
          if (!da) { rezolva({ ok: false, cod: 'renuntat' }); return; }
          // Confirmarea e a programului și a stării arătate: un alt program sau altă reluare între timp n-o folosesc.
          const acum = s.stare();
          if (acum.flux.program !== program) { rezolva({ ok: false, cod: 'schimbat' }); return; }
          if (fel === 'porneste') {
            const cod = f.seIncarca?.() ? 'se-incarca' : refuzPornire(acum, f.permis());
            // Omul a apăsat „Da” și nu pornește nimic: un plan expirat între timp se spune și în fereastră, nu doar extensiei.
            if (cod === 'fara-capabilitate') f.faraPlan();
            if (cod) { rezolva({ ok: false, cod }); return; }
            s.eveniment({ tip: 'start' });
            // Sesiunea o poate refuza și ea (cât ține o procedură): fără o pornire primită de flux, nimic nu se socotește văzut,
            // nici programul, nici avertismentul WiFi arătat în fereastra confirmării (a cincea recenzie a lui 3.Bu, felia 3.Bu-6).
            // Primită e și cea a unui program care începe cu M0 sau M1, oprit pe loc în barieră (felia 3.Bu-7).
            if (!pornireaPrimita(s.stare())) { rezolva({ ok: false, cod: 'faza' }); return; }
            confirmat = program;
            f.pornita(c.wifi && acum.transport === 'retea');
            rezolva({ ok: true, rezultat: null });
            return;
          }
          const r = reluarea(acum);
          if (!r.ok) { rezolva({ ok: false, cod: r.cod }); return; }
          if (r.eveniment !== eveniment) { rezolva({ ok: false, cod: 'schimbat' }); return; }
          s.eveniment({ tip: r.eveniment });
          rezolva({ ok: true, rezultat: null });
        },
      };
      cerere = c;
      f.confirmare(c);
    }, () => { rezolva({ ok: false, cod: 'renuntat' }); });
  });
  // Cât așteaptă o confirmare, programul arătat omului rămâne cel încărcat; cât e pornită o lucrare, la fel.
  const ocupat = (): RezultatMasina | null => (cerere
    ? { ok: false, cod: 'ocupat' }
    : lucrareInceputa(s.stare().flux.faza) ? { ok: false, cod: 'in-lucru' } : null);
  /** Până la un raport proaspăt, cel mult `ms`, cât singura piedică a porții e un raport vechi (felia 3.Bu-13). */
  const asteaptaRaport = (ms: number): Promise<void> => new Promise((gata) => {
    if (!doarRaportVechi(s.stare())) { gata(); return; }
    let gataDeja = false;
    const termina = (): void => {
      if (gataDeja) return;
      gataDeja = true;
      clearTimeout(t);
      opreste();
      gata();
    };
    const t = setTimeout(termina, ms);
    const opreste = s.aboneaza(() => { if (!doarRaportVechi(s.stare())) termina(); });
  });
  return {
    stare: () => stareMasina(s.stare(), f.nume()),
    aboneaza: (g) => s.aboneaza(g),
    seMisca: () => masinaSeMisca(s.stare()),
    incarca: async (nume, date, extensie, id = extensie, poarta = ACUM) => {
      const inainte = ocupat();
      if (inainte) return inainte;
      // O singură citire în curs pe extensie (felia 3.Bu-12): un program mare (32 MB) nu se citește de mai multe ori deodată.
      if (citesc.has(id)) return { ok: false, cod: 'ocupat' };
      const anulare = anulari.get(id) ?? 0;
      const anulata = (): boolean => (anulari.get(id) ?? 0) !== anulare;
      // Un raport vechi (după un `ok`) nu e o mașină în mișcare: cererea așteaptă raportul următor, cel mult o secundă, apoi
      // judecă (felia 3.Bu-13). Locul extensiei e ținut cât așteaptă, ca a doua cerere să primească „ocupat”.
      if (doarRaportVechi(s.stare())) {
        citesc.add(id);
        try { await asteaptaRaport(ASTEAPTA_RAPORT_MS); } finally { citesc.delete(id); }
        if (anulata()) return { ok: false, cod: 'renuntat' };
        const dupa = ocupat();
        if (dupa) return dupa;
      }
      const curent = s.stare().flux.program;
      const al = deLaAcum();
      const renuntat: RezultatMasina = { ok: false, cod: 'renuntat' };
      const refuzProgram = (rez: Extract<RezultatIncarcare, { readonly ok: false }>): RezultatMasina =>
        ({ ok: false, cod: `program:${rez.cod}${rez.linie === null ? '' : `:${rez.linie + 1}`}` });
      /**
       * Pregătirea programului (felia 3.Bu-16): citirea octeților, apoi verificarea lor, într-un worker (`verificaProgram`), cu
       * locul extensiei ținut pe toată durata (o a doua cerere a ei primește „ocupat”). `judeca` se întreabă după citire, înaintea
       * verificării, și după ea: un răspuns oprește cererea cu el. Verificarea se oprește din mijloc (workerul se închide) când
       * programul de acum se schimbă, o lucrare pornește, extensia se oprește sau cererea pleacă din bandă (`semnal`).
       */
      type Pregatit = { readonly ok: true; readonly program: ProgramIncarcat } | { readonly ok: false; readonly raspuns: RezultatMasina };
      const pregatesteProgram = async (semnal: AbortSignal | null, judeca: () => RezultatMasina | null): Promise<Pregatit> => {
        if (citesc.has(id)) return { ok: false, raspuns: { ok: false, cod: 'ocupat' } };
        citesc.add(id);
        const ac = new AbortController();
        let motiv: RezultatMasina | null = null;
        const opreste = (m: RezultatMasina): void => { if (motiv === null) motiv = m; ac.abort(); };
        const laSemnal = (): void => { opreste(renuntat); };
        semnal?.addEventListener('abort', laSemnal);
        // Programul schimbat sau o lucrare pornită cât se verifică: workerul se oprește, iar cererea primește motivul.
        const laSesiune = (): void => {
          const st = s.stare();
          if (st.flux.program !== curent) opreste({ ok: false, cod: 'schimbat' });
          else if (lucrareInceputa(st.flux.faza)) opreste({ ok: false, cod: 'in-lucru' });
        };
        const dezabonare = s.aboneaza(laSesiune);
        const vie = vii.get(id) ?? new Set<AbortController>();
        vii.set(id, vie);
        vie.add(ac);
        try {
          const brut = typeof date === 'function' ? await date().catch(() => null) : date;
          if (brut === null || anulata() || ac.signal.aborted || semnal?.aborted === true) return { ok: false, raspuns: motiv ?? renuntat };
          const j = judeca();
          if (j) return { ok: false, raspuns: j };
          const rez = await verificaProgram(brut, ac.signal).then((x) => x, () => null);
          if (anulata() || ac.signal.aborted) return { ok: false, raspuns: motiv ?? renuntat };
          // Workerul căzut sau tăcut peste termen: cererea se oprește cu motivul ei, fără program.
          if (rez === null) return { ok: false, raspuns: { ok: false, cod: 'verificare' } };
          const j2 = judeca();
          if (j2) return { ok: false, raspuns: j2 };
          return rez.ok ? { ok: true, program: rez.program } : { ok: false, raspuns: refuzProgram(rez) };
        } finally {
          citesc.delete(id);
          semnal?.removeEventListener('abort', laSemnal);
          dezabonare();
          vie.delete(ac);
        }
      };
      const pune = (program: ProgramIncarcat): RezultatMasina => {
        s.eveniment({ tip: 'incarca', program });
        if (s.stare().flux.program !== program) return { ok: false, cod: 'faza' };
        incarcatDe = { program, extensie, id };
        f.incarcat(nume, extensie);
        return { ok: true, rezultat: { nume, sha256: program.sha256, linii: program.numar } };
      };
      // Peste un program al omului sau al altei extensii, omul confirmă înlocuirea (auditul din 21.12, constatarea 10): altfel
      // o extensie putea schimba, sub același nume, programul pe care omul tocmai l-a verificat, iar Pornește îl rula.
      if (curent === null || al?.id === id) {
        // Judecata porții înaintea citirii (felia 3.Bu-12): cât mașina se mișcă, programul nu se citește, nu se verifică și nu se
        // pune. Și din nou după citire și după verificare (felia 3.Bu-14): omul poate porni un jog cât se citesc datele.
        if (masinaSeMisca(s.stare())) return { ok: false, cod: 'in-miscare' };
        // Hotărârea „sender gol / programul e al ei” s-a luat înaintea citirii (felia 3.Bu-13): omul (cu „Fișier…”) sau altă
        // extensie putea încărca între timp; programul altcuiva nu se înlocuiește fără confirmare („schimbat”).
        const judeca = (): RezultatMasina | null => {
          if (anulata()) return renuntat;
          if (s.stare().flux.program !== curent || deLaAcum()?.id !== al?.id) return { ok: false, cod: 'schimbat' };
          if (masinaSeMisca(s.stare())) return { ok: false, cod: 'in-miscare' };
          return ocupat();
        };
        const r = await pregatesteProgram(null, judeca);
        if (!r.ok) return r.raspuns;
        return judeca() ?? pune(r.program);
      }
      // Confirmarea ajunge la om prin `poarta` (felia 3.Bu-9), fără niciun permis purtat peste o așteptare (felia 3.Bu-16):
      // pregătirea (citirea și verificarea, în worker) pornește pe loc cu mașina oprită, ori la clicul omului în bandă; la capătul
      // ei, poarta judecă sincron: mașina oprită (după un raport proaspăt), confirmarea se deschide; altfel cererea rămâne în
      // bandă, gata, iar confirmarea (modală, cu Oprește în ea) vine abia la un clic, în chiar pasul lui.
      return new Promise((rezolva) => {
        const renunta = (): void => { rezolva(renuntat); };
        const judeca = (): RezultatMasina | null => {
          if (anulata()) return renuntat;
          if (s.stare().flux.program !== curent) return { ok: false, cod: 'schimbat' };
          return ocupat();
        };
        let pregatit: ProgramIncarcat | null = null;
        const pregateste = async (semnal: AbortSignal): Promise<boolean> => {
          // Înaintea citirii: o confirmare deschisă ori o lucrare pornită ar da oricum „ocupat” / „in-lucru” după ea (felia 3.Bu-15).
          const j = judeca();
          if (j) { rezolva(j); return false; }
          const r = await pregatesteProgram(semnal, judeca);
          if (!r.ok) { rezolva(r.raspuns); return false; }
          pregatit = r.program;
          return true;
        };
        const confirma = (): void => {
          const program = pregatit;
          if (program === null) { renunta(); return; }
          const j = judeca();
          if (j) { rezolva(j); return; }
          const c: CerereConfirmare = {
            nr: ++nrConfirmare, fel: 'incarca', extensie, id, program, nume, eveniment: 'start', linie: 1,
            wifi: s.stare().transport === 'retea', inlocuit: { program: curent, nume: f.nume(), deLa: al?.extensie ?? null },
            raspunde: (da) => {
              if (cerere !== c) return;
              cerere = null;
              f.confirmare(null);
              if (!da) { renunta(); return; }
              // Confirmarea e a programului înlocuit arătat: altul încărcat între timp nu se mai înlocuiește.
              if (s.stare().flux.program !== curent) { rezolva({ ok: false, cod: 'schimbat' }); return; }
              if (lucrareInceputa(s.stare().flux.faza)) { rezolva({ ok: false, cod: 'in-lucru' }); return; }
              rezolva(pune(program));
            },
          };
          cerere = c;
          f.confirmare(c);
        };
        poarta(confirma, renunta, false, pregateste);
      });
    },
    porneste: (extensie, id = extensie, poarta = ACUM) => intreaba('porneste', extensie, id, poarta),
    reia: (extensie, id = extensie, poarta = ACUM) => intreaba('reia', extensie, id, poarta),
    pauza: () => {
      const cod = pauzaPosibila(s.stare());
      if (cod) return { ok: false, cod };
      s.eveniment({ tip: 'hold' });
      return { ok: true, rezultat: null };
    },
    opreste: () => {
      if (s.stare().conexiune !== 'conectat') return { ok: false, cod: 'neconectat' };
      s.eveniment({ tip: 'opreste' });
      return { ok: true, rezultat: null };
    },
    anuleaza: (id) => {
      if (id !== undefined) anulari.set(id, (anulari.get(id) ?? 0) + 1);
      for (const [k, v] of vii) if (id === undefined || k === id) for (const ac of v) ac.abort();
      // O verificare a pornirii e a omului, nu a extensiei: o extensie oprită n-o închide; demontarea ferestrei, da. Extensia se
      // judecă după id, ca la `incarca`: alta cu același nume, oprită, nu închide cererea celei care a cerut (felia 3.Bu-3).
      if (cerere && (id === undefined || (cerere.fel !== 'verifica' && cerere.id === id))) cerere.raspunde(false);
    },
    verificaPornire: (apoi) => {
      // Contul, pe orice drum spre pornire din fereastră: și pe programul omului, și pe unul confirmat, și la „Pornește oricum”
      // din avertismentul WiFi, care se vede și după ce planul a expirat (a treia recenzie a lui 3.Bu, felia 3.Bu-4).
      if (!f.permis()) { f.faraPlan(); return; }
      const p = s.stare().flux.program;
      const al = deLaAcum();
      if (p === null || al === null || confirmat === p) { apoi(false); return; }
      if (cerere) return;
      const st = s.stare();
      const c: CerereConfirmare = {
        nr: ++nrConfirmare, fel: 'verifica', extensie: al.extensie, id: al.id, program: p, nume: f.nume(), eveniment: 'start', linie: st.flux.urm + 1,
        wifi: st.transport === 'retea',
        raspunde: (da) => {
          if (cerere !== c) return;
          cerere = null;
          f.confirmare(null);
          if (!da || s.stare().flux.program !== p) return;
          // Contul, judecat din nou, ca la pornirea cerută de extensie (`intreaba`): un plan expirat cât era deschisă fereastra nu
          // pornește, iar nimic nu se socotește văzut (a doua recenzie a lui 3.Bu, felia 3.Bu-3).
          if (!f.permis()) { f.faraPlan(); return; }
          // Prin WiFi, fereastra confirmării a arătat avertismentul căderii legăturii: ține loc de cel al ferestrei Mașina, ca
          // între „Da” și pornire să nu rămână o fereastră deschisă în care extensia să schimbe programul (recenzia lui 3.Bu).
          // Fereastra îl socotește văzut abia dacă fluxul primește pornirea (a cincea recenzie a lui 3.Bu, felia 3.Bu-6).
          apoi(c.wifi && s.stare().transport === 'retea');
          // Programul e confirmat tot doar de o pornire primită de flux: una refuzată (mașina în Hold, la ușă, după Oprește până
          // la banner) îl lasă de verificat la Pornește-ul următor, ca avertismentul (felia 3.Bu-6).
          if (pornireaPrimita(s.stare())) confirmat = p;
        },
      };
      cerere = c;
      f.confirmare(c);
    },
    motivCitire: () => (cerere ? 'ocupat' : refuzCitire(s.stare())),
    citesteSetari: async () => {
      const motiv = cerere ? 'ocupat' : refuzCitire(s.stare());
      if (motiv) return { ok: false, cod: motiv };
      const r = await s.citesteSetari();
      if (r.rezultat === 'ok') {
        // Doar liniile setărilor (`$N=…`): un mesaj sau altă linie a controlerului nu intră în Mașina mea.
        const linii = r.date.filter((d) => /^\$\d+=/.test(d));
        return linii.length > 0 ? { ok: true, rezultat: linii.join('\n') } : { ok: false, cod: 'gol' };
      }
      return { ok: false, cod: typeof r.rezultat === 'number' ? `eroare:${r.rezultat}` : 'pierdut' };
    },
  };
}
