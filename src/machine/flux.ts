/**
 * Fluxul senderului (ADR 0080, T20) ca mașină de stare pură: `pas(stare, eveniment)` întoarce starea nouă și ce e de făcut
 * (octeți de scris, răspunsuri de dat), fără port, fără timp, fără promisiuni. Regulile din `docs/PORTARE.md` §3.4:
 * 1. o linie costă octeții ei + 1; neconfirmați stau cel mult cât bufferul controlerului (128 la GRBL);
 * 2. `ok` și `error:N` se potrivesc în ordine; răspunsul unei comenzi manuale (cu datele dinaintea lui) se leagă de ea;
 * 3. `error:N` pe o linie a programului: hold (`!`) și flux suspendat, nu terminat; reluarea continuă de la prima linie netrimisă;
 * 4. ALARM, Ctrl-X, bannerul de repornire și pierderea portului golesc bufferul (sau îl fac necunoscut): punctul de reluare e
 *    pierdut, reluarea se refuză;
 * 5. lucrarea e terminată doar după ultimul `ok` și un raport Idle venit după el (hold-ul eliberat);
 * 6. `M0`, `M1`, `M6` nu pleacă la controler: fluxul se oprește în fața lor, așteaptă confirmarea a tot ce a plecat și Idle, la
 *    schimbarea sculei trimite `M5`; barierele vecine sunt o singură oprire;
 * 7. citirile `$#`, `$$`, `$G`, `$I`, `$N` pleacă doar când nicio comandă nu mai așteaptă răspuns și ultimul raport, venit după
 *    ultimul răspuns, e Idle;
 * 8. `Hold:0` diferă de `Hold:1` (rapoartele le citesc separat, `raspunsuri.ts`);
 * 9. octeții de timp real (`?`, `!`, `~`, Ctrl-X, 0x85 anularea jog-ului) ocolesc bufferul și nu intră în socoteală;
 * 11. WCS-ul e obligatoriu (îl cere încărcarea, `program.ts`).
 * Gărzile din felia 3.Bn (ADR 0151, auditul din 21.12):
 * 12. pornirea, continuarea și reluarea cer un raport venit după ultimul răspuns, cu mașina oprită (Idle; la reluare și `Hold:0`),
 *     iar pornirea și continuarea, nimic în drum și nimic în coadă: cât ține un jog, GRBL refuză G-code-ul (`error:9`) și s-ar
 *     pierde antetul, WCS-ul și axul;
 * 13. la o oprire `M0` / `M1` cu axul lăsat pornit de program, axul nu e socotit oprit: comenzile omului se refuză, în afara
 *     citirilor;
 * 14. cât lucrarea are punct de reluare, consola (comenzile omului, fără `#`) primește doar citiri și jog-ul la o oprire cu axul
 *     oprit; restul ar muta programul (`G10`, `G92`) sau i-ar schimba modul (`G91`, `G20`);
 * 15. Oprește și o alarmă golesc coada omului; după Oprește nu pleacă nimic până la banner (nici programul, nici coada, pe care
 *     alarma resetului nu o mai golește); un banner neașteptat golește coada;
 * 16. citirile pleacă pe un Idle sau pe un Alarm proaspăt (GRBL le primește în ambele).
 * Faza spune un singur lucru (în ediția întâi, `streaming` avea două înțelesuri, `LECTII.md` §2.2).
 */
import { barieraLinie, costLinie, grupBariere, LUNGIME_MAXIMA_LINIE, linieCurata, textLinie, type ProgramIncarcat } from './program.ts';
import { citesteRaspuns, type Raport } from './raspunsuri.ts';

export type Faza =
  /** Niciun program încărcat. */
  | 'liber'
  /** Program încărcat, netrimis. */
  | 'pregatit'
  /** Fluxul umple bufferul. */
  | 'trimite'
  /** `error:N` pe o linie a programului: hold trimis; așteaptă „reia” (regula 3). */
  | 'suspendat'
  /** În fața unei bariere: așteaptă confirmarea a tot ce a plecat și Idle (regula 6). */
  | 'golire'
  /** Oprit la barieră (axul oprit, la schimbarea sculei): jog, palpare, zero, apoi „continuă”. */
  | 'bariera'
  /** Tot programul a plecat: așteaptă ultimele răspunsuri și Idle (regula 5). */
  | 'terminare'
  | 'terminat'
  /** Bufferul s-a golit (ALARM, Ctrl-X, repornirea): punctul de reluare e pierdut (regula 4). */
  | 'pierdut';

type Sursa = { readonly tip: 'program'; readonly linie: number } | { readonly tip: 'manual'; readonly id: string };
type InZbor = { readonly cost: number; readonly sursa: Sursa; readonly date: readonly string[] };
export type ComandaManuala = { readonly id: string; readonly text: string };
/** `pornit`: o oprire `M0` / `M1` înaintea căreia programul a lăsat axul pornit (regula 13); senderul nu-l oprește. */
export type StareBariera = { readonly linie: number; readonly ultima: number; readonly m6: boolean; readonly ax: 'de-oprit' | 'trimis' | 'oprit' | 'pornit' };

export type StareFlux = {
  /** Octeții bufferului controlerului (din contract; 128 la GRBL 1.1). */
  readonly capacitate: number;
  readonly program: ProgramIncarcat | null;
  readonly faza: Faza;
  /** Prima linie a programului netrimisă. */
  readonly urm: number;
  /** Ce a plecat și n-a primit încă răspuns, în ordine. */
  readonly inZbor: readonly InZbor[];
  readonly suma: number;
  readonly raport: Raport | null;
  /** A venit un raport după ultimul răspuns (`ok` / `error`): un Idle de dinainte nu dovedește nimic. */
  readonly proaspat: boolean;
  /** Ultimul `WCO` primit (GRBL îl trimite din când în când). */
  readonly wco: readonly number[] | null;
  /**
   * Axul pornit, după ultimul raport care l-a spus (`A:S` / `A:C`, sau `Ov:` fără ele; GRBL le trimite o dată la 10–20 de
   * rapoarte și imediat după o schimbare a axului); null: nespus încă (un controler fără câmpul `Ov:`). Bannerul (repornirea) îl
   * oprește (felia 3.Bu-10).
   */
  readonly ax: boolean | null;
  readonly erori: readonly { readonly linie: number; readonly cod: number }[];
  /** Comenzile manuale care încă n-au plecat. */
  readonly coada: readonly ComandaManuala[];
  readonly bariera: StareBariera | null;
  /** De ce s-a pierdut fluxul (`ALARM:N`, `repornire`, `oprit`). */
  readonly motiv: string | null;
  /** Răspunsuri `ok` / `error` venite fără nimic în zbor (după o repornire, de exemplu). */
  readonly necorelate: number;
  /** După Oprește (Ctrl-X), până la banner: nicio comandă nu pleacă (regula 15). */
  readonly asteaptaBanner: boolean;
};

export type Eveniment =
  | { readonly tip: 'incarca'; readonly program: ProgramIncarcat }
  | { readonly tip: 'start' }
  | { readonly tip: 'reia' }
  | { readonly tip: 'continua' }
  | { readonly tip: 'opreste' }
  /** Portul s-a închis (cablul scos, deconectarea): bufferul controlerului nu se mai știe (regula 4). */
  | { readonly tip: 'deconectat' }
  | { readonly tip: 'hold' }
  | { readonly tip: 'eliberare' }
  /** Anularea jog-ului (0x85): mișcările de jog se opresc, ce e din program rămâne (GRBL 1.1). */
  | { readonly tip: 'anuleaza-jog' }
  /** Ceasul sesiunii: cere un raport. */
  | { readonly tip: 'tic' }
  /** O linie de la controler. */
  | { readonly tip: 'primit'; readonly linie: string }
  | { readonly tip: 'manual'; readonly id: string; readonly text: string };

export type CodRefuzFlux = 'fara-program' | 'faza' | 'punct-pierdut' | 'fara-idle' | 'manual-in-flux' | 'manual-invalid' | 'manual-lucrare';
export type Actiune =
  | { readonly tip: 'scrie'; readonly octeti: Uint8Array }
  | { readonly tip: 'raspuns'; readonly id: string; readonly date: readonly string[]; readonly rezultat: 'ok' | 'pierdut' | number }
  | { readonly tip: 'refuz'; readonly eveniment: Eveniment['tip']; readonly cod: CodRefuzFlux }
  | { readonly tip: 'alarma'; readonly cod: number }
  | { readonly tip: 'mesaj'; readonly text: string };

/** Octeții de timp real (regula 9): nu intră în buffer, nu intră în socoteală. */
export const TIMP_REAL = { raport: 0x3f, hold: 0x21, reluare: 0x7e, reset: 0x18, anulareJog: 0x85 } as const;
/** Comanda internă a barierei de sculă (regula 6). */
const ID_M5 = '#M5';
const CITIRE = /^\$(#|G|\$|I|N)$/;
const IN_FLUX: ReadonlySet<Faza> = new Set(['trimite', 'golire', 'terminare']);
const CU_PUNCT: ReadonlySet<Faza> = new Set(['trimite', 'suspendat', 'golire', 'bariera', 'terminare']);

/** Programul pleacă la controler în faza asta (rulează, sau stă în Hold). */
export const inFlux = (f: Faza): boolean => IN_FLUX.has(f);
/**
 * Lucrarea e pornită și neterminată în faza asta: are un punct de reluare, pe care o pierdere a bufferului (alarma, Ctrl-X,
 * portul închis) îl strică (regula 4). Tot de aici știe pagina că o închidere ar opri jobul la mijloc (ADR 0132 §6).
 */
export const cuPunctDeReluare = (f: Faza): boolean => CU_PUNCT.has(f);
/**
 * De ce nu pornește programul acum (null: pornește): judecata evenimentului `start`, citită și de senderul extensiilor
 * înainte să întrebe omul (ADR 0160 §B). `faza` vine doar din fază: lucrarea în curs se termină singură, cea oprită sau
 * suspendată așteaptă omul; o comandă în drum sau în coadă, ca pasul unei proceduri, e o așteptare, ca la `refuzContinua`:
 * `fara-idle` (3.Bo-5).
 */
export function refuzStart(s: StareFlux): 'fara-program' | 'faza' | 'fara-idle' | null {
  if (!s.program) return 'fara-program';
  if (!['pregatit', 'terminat', 'pierdut'].includes(s.faza)) return 'faza';
  // După Oprește, nimic până la banner (regula 15): un raport Idle venit înaintea lui e încă al controlerului de dinainte.
  if (s.inZbor.length > 0 || s.coada.length > 0 || s.asteaptaBanner || !idleProaspat(s)) return 'fara-idle';
  return null;
}

/**
 * De ce nu continuă programul de la o oprire acum (null: continuă); regula 12. Ca la procedurile din ADR 0082 §3: nimic în drum
 * și nimic în coadă (un jog abia trimis nu și-a primit încă răspunsul, iar Idle-ul de dinaintea lui pare proaspăt).
 */
export function refuzContinua(s: StareFlux): 'faza' | 'fara-idle' | null {
  if (s.faza !== 'bariera' || !s.bariera) return 'faza';
  if (s.inZbor.length > 0 || s.coada.length > 0 || !idleProaspat(s)) return 'fara-idle';
  return null;
}

/** De ce nu se reia programul după o eroare acum (null: se reia); regula 12, cu `Hold:0` (hold-ul trimis la eroare). */
export function refuzReia(s: StareFlux): 'punct-pierdut' | 'faza' | 'fara-idle' | null {
  if (s.faza === 'pierdut') return 'punct-pierdut';
  if (s.faza !== 'suspendat') return 'faza';
  const r = s.raport;
  if (!s.proaspat || !r || !(r.stare === 'Idle' || (r.stare === 'Hold' && r.sub === 0))) return 'fara-idle';
  return null;
}

/** Un raport venit după ultimul răspuns, cu mașina în Idle. */
const idleProaspat = (s: StareFlux): boolean => s.proaspat && s.raport?.stare === 'Idle';

/**
 * De ce n-ar primi consola (o comandă a omului, nu a unei proceduri) `text` acum, cât lucrarea are un punct de reluare (regula
 * 14); null: o primește. Citirile trec; jog-ul, doar la o oprire cu axul oprit (ca butonul); restul se refuză.
 */
export function refuzConsola(s: StareFlux, text: string): 'manual-lucrare' | null {
  if (!CU_PUNCT.has(s.faza)) return null;
  const t = linieCurata(text);
  if (CITIRE.test(t)) return null;
  if (t.startsWith('$J=') && s.faza === 'bariera' && s.bariera?.ax === 'oprit') return null;
  return 'manual-lucrare';
}

export function fluxNou(capacitate = 128): StareFlux {
  return {
    capacitate, program: null, faza: 'liber', urm: 0, inZbor: [], suma: 0, raport: null, proaspat: false, wco: null, ax: null, erori: [],
    coada: [], bariera: null, motiv: null, necorelate: 0, asteaptaBanner: false,
  };
}

type Ciorna = { -readonly [K in keyof StareFlux]: StareFlux[K] } & { inZbor: InZbor[]; erori: { linie: number; cod: number }[]; coada: ComandaManuala[] };

const octetiText = (t: string): Uint8Array => Uint8Array.from(t, (c) => c.charCodeAt(0));

export function pas(s0: StareFlux, e: Eveniment): { readonly stare: StareFlux; readonly actiuni: readonly Actiune[] } {
  const s: Ciorna = { ...s0, inZbor: [...s0.inZbor], erori: [...s0.erori], coada: [...s0.coada] };
  const actiuni: Actiune[] = [];
  let bucati = '';
  const goleste = (): void => { if (bucati) { actiuni.push({ tip: 'scrie', octeti: octetiText(bucati) }); bucati = ''; } };
  const realtime = (b: number): void => { goleste(); actiuni.push({ tip: 'scrie', octeti: Uint8Array.of(b) }); };
  const refuza = (cod: CodRefuzFlux): void => { actiuni.push({ tip: 'refuz', eveniment: e.tip, cod }); };
  const trimiteLinie = (text: string, sursa: Sursa): void => {
    const cost = text.length + 1;
    bucati += `${text}\n`;
    s.inZbor.push({ cost, sursa, date: [] });
    s.suma += cost;
  };

  /** Regula 1 (și 6): umple bufferul cu liniile programului cât încap, până la o barieră sau la capăt. */
  const umple = (): void => {
    const p = s.program, n = p?.numar ?? 0;
    while (p && s.faza === 'trimite' && s.urm < n) {
      if (barieraLinie(p, s.urm)) {
        const g = grupBariere(p, s.urm);
        s.bariera = { linie: s.urm, ultima: g.ultima, m6: g.m6, ax: g.m6 ? 'de-oprit' : p.axPornit.has(s.urm) ? 'pornit' : 'oprit' };
        s.faza = 'golire';
        break;
      }
      if (s.suma + costLinie(p, s.urm) > s.capacitate) break;
      trimiteLinie(textLinie(p, s.urm), { tip: 'program', linie: s.urm });
      s.urm++;
    }
    if (s.faza === 'trimite' && s.urm >= n) s.faza = 'terminare';
  };

  /** Regulile 5 și 6: golirea și terminarea înaintează doar pe un Idle venit după ultimul răspuns, cu nimic în zbor. */
  const verifica = (): void => {
    const idle = s.inZbor.length === 0 && s.proaspat && s.raport?.stare === 'Idle';
    if (s.faza === 'golire' && idle && s.bariera) {
      if (s.bariera.ax === 'de-oprit') {
        trimiteLinie('M5', { tip: 'manual', id: ID_M5 });
        s.bariera = { ...s.bariera, ax: 'trimis' };
      } else if (s.bariera.ax === 'oprit' || s.bariera.ax === 'pornit') {
        s.faza = 'bariera';
      }
    }
    if (s.faza === 'terminare' && idle) s.faza = 'terminat';
  };

  /** Regula 7: comenzile manuale, una câte una; citirile doar pe un Idle proaspăt (bannerul așteptat îl judecă `pleacaInCap`). */
  const trimiteManuale = (): void => {
    for (;;) {
      const c = s.coada[0];
      if (!c || !pleacaInCap(s, c.text)) return;
      s.coada.shift();
      trimiteLinie(c.text, { tip: 'manual', id: c.id });
    }
  };

  /** Regula 4: bufferul s-a golit; răspunsurile din zbor nu mai vin. */
  const pierde = (motiv: string): void => {
    for (const x of s.inZbor) if (x.sursa.tip === 'manual' && x.sursa.id !== ID_M5) actiuni.push({ tip: 'raspuns', id: x.sursa.id, date: x.date, rezultat: 'pierdut' });
    s.inZbor = [];
    s.suma = 0;
    s.proaspat = false;
    if (CU_PUNCT.has(s.faza)) { s.faza = 'pierdut'; s.motiv = motiv; s.bariera = null; }
  };
  /** Regula 15: comenzile omului încă neplecate nu mai sunt pentru controlerul de acum. */
  const golesteCoada = (): void => {
    for (const c of s.coada) actiuni.push({ tip: 'raspuns', id: c.id, date: [], rezultat: 'pierdut' });
    s.coada = [];
  };

  switch (e.tip) {
    case 'incarca':
      if (!['liber', 'pregatit', 'terminat', 'pierdut'].includes(s.faza)) { refuza('faza'); break; }
      Object.assign(s, { program: e.program, faza: 'pregatit', urm: 0, erori: [], bariera: null, motiv: null });
      break;
    case 'start': {
      const r = refuzStart(s);
      if (r) { refuza(r); break; }
      Object.assign(s, { faza: 'trimite', urm: 0, erori: [], bariera: null, motiv: null });
      umple();
      break;
    }
    case 'reia': {
      const r = refuzReia(s);
      if (r) { refuza(r); break; }
      realtime(TIMP_REAL.reluare);
      // `umple` regăsește singur bariera (linia ei n-a plecat) și capătul programului.
      s.faza = 'trimite';
      umple();
      verifica();
      break;
    }
    case 'continua': {
      const r = refuzContinua(s);
      if (r || !s.bariera) { refuza(r ?? 'faza'); break; }
      s.urm = s.bariera.ultima + 1;
      s.bariera = null;
      s.faza = 'trimite';
      umple();
      break;
    }
    case 'opreste':
      realtime(TIMP_REAL.reset);
      pierde('oprit');
      golesteCoada();
      s.asteaptaBanner = true;
      break;
    case 'deconectat':
      pierde('deconectat');
      s.asteaptaBanner = false;
      // Comenzile încă neplecate erau pentru controlerul de pe portul închis: nu pleacă pe următorul.
      for (const c of s.coada) actiuni.push({ tip: 'raspuns', id: c.id, date: [], rezultat: 'pierdut' });
      s.coada = [];
      s.raport = null;
      // Axul spus pe legătura închisă nu mai e al mașinii de acum (felia 3.Bu-13): cât e deconectată, ea poate porni axul din
      // buffer. Reconectată, îl spune din nou un raport (`A:`) sau `$G`-ul sesiunii (`M3` / `M4` / `M5`).
      s.ax = null;
      break;
    case 'hold': realtime(TIMP_REAL.hold); break;
    case 'eliberare': realtime(TIMP_REAL.reluare); break;
    case 'anuleaza-jog': realtime(TIMP_REAL.anulareJog); break;
    case 'tic': realtime(TIMP_REAL.raport); break;
    case 'manual': {
      const cod = refuzManual(s, e.text) ?? (e.id.startsWith('#') ? null : refuzConsola(s, e.text));
      if (cod !== null) { refuza(cod); break; }
      s.coada.push({ id: e.id, text: e.text });
      break;
    }
    case 'primit': {
      const r = citesteRaspuns(e.linie);
      if (r.tip === 'ok' || r.tip === 'eroare') {
        const x = s.inZbor.shift();
        if (!x) { s.necorelate++; break; }
        s.suma -= x.cost;
        s.proaspat = false;
        if (x.sursa.tip === 'program') {
          if (r.tip === 'eroare') {
            s.erori.push({ linie: x.sursa.linie, cod: r.cod });
            if (IN_FLUX.has(s.faza)) { s.faza = 'suspendat'; realtime(TIMP_REAL.hold); }
          }
        } else if (x.sursa.id === ID_M5) {
          if (s.bariera && r.tip === 'ok') { s.bariera = { ...s.bariera, ax: 'oprit' }; if (s.faza === 'golire') s.faza = 'bariera'; }
          else if (s.bariera) { s.erori.push({ linie: s.bariera.linie, cod: r.tip === 'eroare' ? r.cod : 0 }); s.faza = 'suspendat'; }
        } else {
          actiuni.push({ tip: 'raspuns', id: x.sursa.id, date: x.date, rezultat: r.tip === 'ok' ? 'ok' : r.cod });
        }
      } else if (r.tip === 'raport') {
        s.raport = r.raport;
        s.proaspat = true;
        if (r.raport.wco) s.wco = r.raport.wco;
        if (r.raport.ax) s.ax = r.raport.ax === 'pornit';
      } else if (r.tip === 'alarma') {
        actiuni.push({ tip: 'alarma', cod: r.cod });
        pierde(`ALARM:${r.cod}`);
        // După Oprește, coada are doar comenzile scrise după el; alarma resetului (ALARM:3) nu le pierde: pleacă după banner.
        if (!s.asteaptaBanner) golesteCoada();
      } else if (r.tip === 'banner') {
        pierde(s.motiv === 'oprit' ? 'oprit' : 'repornire');
        // Controlerul a repornit: axul e oprit (GRBL îl oprește la reset).
        s.ax = false;
        // Bannerul așteptat (după Oprește) eliberează comenzile scrise între timp; unul neașteptat (controlerul a repornit) le pierde.
        if (s.asteaptaBanner) s.asteaptaBanner = false;
        else golesteCoada();
      } else {
        const cap = s.inZbor[0];
        const text = r.tip === 'mesaj' ? `[MSG:${r.text}]` : r.text;
        if (cap && cap.sursa.tip === 'manual' && r.tip !== 'necunoscut') s.inZbor[0] = { ...cap, date: [...cap.date, text] };
        else actiuni.push({ tip: 'mesaj', text });
      }
      break;
    }
  }
  umple();
  verifica();
  trimiteManuale();
  goleste();
  return { stare: s, actiuni };
}

/** Regula 7 pentru comanda din capul cozii: nimic în zbor, faza o permite, iar o citire are un Idle proaspăt. */
function pleacaInCap(s: StareFlux, text: string): boolean {
  if (s.inZbor.length > 0 || s.asteaptaBanner) return false;
  // Citirea, recunoscută ca de consolă (`refuzConsola`): fără spații și comentarii („$ g”, „$G (x)”).
  const citire = CITIRE.test(linieCurata(text));
  // La o oprire cu axul pornit de program (regula 13), doar citirile.
  if (!(manualPermis(s) || (citire && s.faza === 'bariera' && s.bariera?.ax === 'pornit'))) return false;
  return !citire || (s.proaspat && (s.raport?.stare === 'Idle' || s.raport?.stare === 'Alarm'));
}

/** De ce fluxul n-ar primi o comandă a omului (regula 7): linia nu e bună, sau o lucrare e în curs; `null` = o primește, în coadă. */
export function refuzManual(s: StareFlux, text: string): 'manual-invalid' | 'manual-in-flux' | null {
  if (text === '' || text.length > LUNGIME_MAXIMA_LINIE || /[^\x20-\x7e]|[?!~]/.test(text) || linieCurata(text) === '') return 'manual-invalid';
  if (IN_FLUX.has(s.faza) || (s.faza === 'suspendat' && s.inZbor.length > 0)) return 'manual-in-flux';
  return null;
}

/**
 * O comandă manuală adăugată acum ar pleca pe loc (coada goală și regula 7 în regulă)? Sesiunea o cere pentru citirile care nu
 * trebuie să aștepte în coadă (`$$` din Setări: o alarmă venită cât stă acolo ar ține în spatele ei `$X`-ul deblocării).
 */
export function pleacaAcum(s: StareFlux, text: string): boolean {
  return s.coada.length === 0 && pleacaInCap(s, text);
}

/** Faza în care o comandă manuală poate pleca: în afara fluxului, cu nimic din program în zbor. */
function manualPermis(s: StareFlux): boolean {
  if (s.faza === 'bariera' && s.bariera?.ax !== 'oprit') return false;
  return ['liber', 'pregatit', 'bariera', 'terminat', 'pierdut', 'suspendat'].includes(s.faza) && !s.inZbor.some((x) => x.sursa.tip === 'program');
}
