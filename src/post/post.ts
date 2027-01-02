import { baleiajArc, PLAFON_LINII, type Miscare, type Pozitie, type Program, type Scula } from '../ir/ir.ts';
import { aplicaMontaj, oglindeste, transformareMontaj, type Montaj } from '../ir/montaj.ts';
import { codBancaPost } from './banca.ts';
import type { Contract, StrategieScula, Unitati } from './contract.ts';
import { numar, rotunjit, textAscii } from './numere.ts';
import { ScriitorProgram } from './octeti.ts';

/**
 * Postul unic (T9, ADR 0009): IR-ul în coordonatele documentului + montajul + contractul → octeții programului.
 * Singurul loc din aplicație care scrie G-code. Nu știe de document și nu face geometrie (`PLAN.md` §3.3).
 * Din felia 18.1↑h-14 (ADR 0324), octeții se scriu direct (`ScriitorProgram`), fără tablou de linii și fără text; blocurile de
 * tăieri se citesc pe loc. Textul îl face, la cerere, `textProgram` (`./octeti.ts`).
 */
/**
 * O secțiune a programului (ADR 0046): de la linia `linie` (numărată de la 0) începe lucrarea unei etichete din IR cu
 * element sau operație, până la secțiunea următoare. Ultima, fără element, e finalul (retragerea, M5). Postul doar trece
 * mai departe ce scrie în etichetă; rezumatul jobului le citește.
 */
export type Sectiune = {
  readonly linie: number; readonly element?: string; readonly operatie?: string;
  /** De aici e montată scula asta (ADR 0084): secțiunea de după o schimbare (blocul de după, fără operație). */
  readonly scula?: number;
};

export type RezultatPost =
  /** `aproximari`: câte arce au ieșit segmente G1 (raza peste gardă, elicea nedeclarată), cu abaterea ≤ TOLERANTA_APROXIMARE. */
  | {
    /**
     * `octeti`: programul scris, fiecare linie urmată de `\n`, în UTF-8; `ascii`: nicio linie n-are un caracter peste 0x7F
     * (exportul refuză altfel).
     */
    readonly ok: true; readonly octeti: Uint8Array<ArrayBuffer>; readonly ascii: boolean; readonly linii: number; readonly aproximari: number;
    readonly sectiuni: readonly Sectiune[];
    /**
     * Linia (de la 0) la care începe fiecare mișcare a programului, în ordinea lor, plus una la sfârșit: unde începe
     * finalul. O mișcare care nu scrie nimic are linia următoarei. Animația traseului (ADR 0099) le dă estimării ca limite.
     */
    readonly liniiMiscari: readonly number[];
  }
  | { readonly ok: false; readonly motiv: string };

export type OptiuniPost = {
  /** Cât așteaptă axul după pornire până la turație, în secunde: un parametru al mașinii (s8 §5.5). */
  readonly asteptareAx: number;
  /**
   * Ieșirea din foaie, confirmată de om (decizia owner-ului din 07.10.2026). Se scrie în antet, ca s-o vadă și cel de la
   * mașină. Contractul cu oracolul (`test/oracles/poarta.ts`, invarianta 5) e exact:
   * - `(CONFIRMAT: freza iese din foaie)`;
   * - `(iesire mm: st 5.000 dr 0.000 jos 0.000 sus 0.000)`: cât trece discul frezei de fiecare latură a foii, cât taie, în
   *   coordonatele documentului, cu 3 zecimale.
   * Postul doar scrie: măsurătoarea și confirmarea sunt ale exportului.
   */
  readonly iesireConfirmata?: { readonly stanga: number; readonly dreapta: number; readonly jos: number; readonly sus: number };
  /**
   * Ocolirea mandrinei (ADR 0395 §4, felia 21.D↑c): programul a fost ridicat în `locuri` locuri, cu cel mult `maxim` mm. Se scrie
   * în antet, după ieșirea confirmată, ca să știe și cel de la mașină că rămâne lemn: `(ocolire: 3 locuri, cel mult 6.000 mm)`.
   * Fără ea, antetul de dinainte, octet cu octet.
   */
  readonly ocolire?: { readonly locuri: number; readonly maxim: number };
  /**
   * Drumul cel mai scurt (ADR 0297, S1; felia 28.9↑s-6): piesele fiecărei operații au fost reordonate. Se scrie în antet,
   * `(drum scurt: piesele fiecarei operatii)`, după ocolire: programul își spune singur cum a fost scris, iar poarta citește de
   * aici ordinea pe care o judecă (`test/oracles/poarta.ts`), și pe un fișier adus din afară. Fără ea, antetul de dinainte,
   * octet cu octet.
   */
  readonly drumScurt?: true;
  /**
   * Proba în aer (ADR 0297, S3; felia 28.9↑s-3): fiecare cotă Z a programului urcă cu atâția mm, ca o translație pe Z aplicată
   * după montaj (rapidele, tăierile, arcele, elicele, banca). X, Y, avansurile, turațiile și comentariile rămân. Antetul o spune,
   * după titlu: `(PROBA IN AER +20 mm: NU TAIE)`, ca s-o vadă cel de la mașină și senderul. Fără ea, programul de dinainte, octet
   * cu octet. Marginile (5–200 mm) le judecă exportul (`src/cam/regimExport.ts`); aici, doar o valoare finită, pozitivă.
   */
  readonly probaAer?: number;
  /** Unitățile programului (ADR 0083): mm (implicit, 3 zecimale) sau inch (G20, 5 zecimale; avansul în inch/min). */
  readonly unitati?: Unitati;
  /** Cum se schimbă scula; implicit, cea a contractului. `fisiere-separate` se scrie cu `posteazaPeScule`. */
  readonly strategieScula?: StrategieScula;
  /**
   * Parcarea de la final (ADR 0291 §3, felia 28.8↑p): un punct în coordonatele PROGRAMULUI (față de XY0, după montaj), mm.
   * Se scrie ca `G0 X Y` după `M5` (freza e sus, la Z-ul sigur, cu axul oprit), înaintea liniilor de final ale contractului;
   * fără ea, finalul de dinainte, octet cu octet. Marginile le judecă exportul (`src/cam/regimExport.ts`).
   */
  readonly parcare?: { readonly x: number; readonly y: number };
};

/**
 * Declarația probei în aer din antet (ADR 0297, S3), fără semnele comentariului: ASCII, scurtă, cu N în mm (și într-un program
 * în inch), fără zerourile de la capăt: `PROBA IN AER +20 mm: NU TAIE`, `PROBA IN AER +12.5 mm: NU TAIE`.
 */
export function declaratieProbaAer(n: number): string {
  return `PROBA IN AER +${numar(n, 3).replace(/\.?0+$/, '')} mm: NU TAIE`;
}

/** Declarația drumului cel mai scurt din antet (ADR 0297, S1; felia 28.9↑s-6), fără semnele comentariului: ASCII, scurtă. */
export const DECLARATIE_DRUM_SCURT = 'drum scurt: piesele fiecarei operatii';

/** Plafonul programului pe artefact (T23): al IR-ului (`src/ir/ir.ts`), reexportat pentru cine îl citea de aici. */
export { PLAFON_LINII };

/** Abaterea maximă a segmentelor care înlocuiesc un arc (raza peste gardă, elicea nedeclarată): toleranța proiectului (T2). */
export const TOLERANTA_APROXIMARE = 0.001;

/** Numărul sculei, cum îl acceptă familia GRBL (s8 A.1: T până la 255, peste dă error:38). */
export const SCULA_MAXIMA = 255;

const MM_PE_INCH = 25.4;

class EroarePost extends Error {}

type Pos = { x: number | undefined; y: number | undefined; z: number | undefined };

export function posteaza(program: Program, montaj: Montaj, contract: Contract, optiuni: OptiuniPost): RezultatPost {
  try {
    // Blocurile de tăieri (ADR 0324) se scriu pe loc (felia 18.1↑h-14): aceleași linii ca programul desfăcut.
    return { ok: true, ...scrie(program, montaj, contract, optiuni) };
  } catch (e) {
    // Datele care nu se pot scrie (un număr nefinit, o cotă absurdă) devin motiv, nu excepție.
    if (e instanceof EroarePost || e instanceof RangeError) return { ok: false, motiv: e.message };
    throw e;
  }
}

/**
 * Un fișier al strategiei „fișiere separate”: scula lui și programul ei. `banca`: fișierul băncii de burghie (ADR 0309 §5),
 * primul, cu scula din ax deasupra feței (zero-ul Z e al ei).
 */
export type FisierScula = {
  readonly scula: Scula; readonly octeti: Uint8Array<ArrayBuffer>; readonly ascii: boolean; readonly linii: number; readonly aproximari: number; readonly sectiuni: readonly Sectiune[];
  readonly banca?: true;
};

/**
 * Strategia `fisiere-separate` (s8 §5.4): câte un program întreg pe sculă (antet, WCS, axul cu turația ei, final), în
 * ordinea programului. O parte fără tăieri (de exemplu, o schimbare chiar la început) nu devine fișier.
 */
export function posteazaPeScule(
  program: Program, montaj: Montaj, contract: Contract, optiuni: OptiuniPost,
): { readonly ok: true; readonly fisiere: readonly FisierScula[] } | { readonly ok: false; readonly motiv: string } {
  if (!contract.scula.acceptate.includes('fisiere-separate')) return { ok: false, motiv: `${contract.nume} nu acceptă fișiere separate pe sculă` };
  const fisiere: FisierScula[] = [];
  // Banca întâi (ADR 0309 §5): de la pornirea ei la oprire, fișierul ei; restul, fără bancă, pe scule, ca până acum.
  let miscari = program.miscari;
  const { banca: _banca, ...faraBanca } = program;
  const m0 = miscari[0];
  if (m0?.tip === 'banca' && m0.pornita) {
    const capat = miscari.findIndex((m) => m.tip === 'banca' && !m.pornita);
    const r = posteaza({ ...program, miscari: capat < 0 ? miscari : miscari.slice(0, capat + 1) }, montaj, contract, { ...optiuni, strategieScula: 'fisiere-separate' });
    if (!r.ok) return { ok: false, motiv: `banca: ${r.motiv}` };
    fisiere.push({ scula: program.scula, octeti: r.octeti, ascii: r.ascii, linii: r.linii, aproximari: r.aproximari, sectiuni: r.sectiuni, banca: true });
    miscari = miscari.slice(capat + 1);
  }
  const parti: { scula: Scula; turatie: number; miscari: Miscare[] }[] = [{ scula: program.scula, turatie: program.turatie, miscari: [] }];
  for (const m of miscari) {
    if (m.tip === 'schimba-scula') parti.push({ scula: m.scula, turatie: m.turatie, miscari: [] });
    else parti.at(-1)?.miscari.push(m);
  }
  for (const p of parti) {
    if (!p.miscari.some(taie)) continue;
    const r = posteaza({ ...faraBanca, scula: p.scula, turatie: p.turatie, miscari: p.miscari }, montaj, contract, { ...optiuni, strategieScula: 'fisiere-separate' });
    if (!r.ok) return { ok: false, motiv: `T${p.scula.numar}: ${r.motiv}` };
    fisiere.push({ scula: p.scula, octeti: r.octeti, ascii: r.ascii, linii: r.linii, aproximari: r.aproximari, sectiuni: r.sectiuni });
  }
  if (fisiere.length === 0) return { ok: false, motiv: 'programul n-are nicio tăiere' };
  return { ok: true, fisiere };
}

/** O mișcare care taie: o tăiere, un arc sau un bloc cu cel puțin o tăiere (ADR 0324). */
const taie = (m: Miscare): boolean => m.tip === 'taiere' || m.tip === 'arc' || (m.tip === 'taieri' && m.avansuri.length > 0);

/**
 * Comentariul din antet care spune cum se schimbă scula, când programul o schimbă (s8 §5.10: fișa de lucru). Fără paranteze
 * (ar închide comentariul) și sub plafonul liniei (`comentariu` taie).
 */
const DESCRIERE_STRATEGIE: Readonly<Record<Exclude<StrategieScula, 'fisiere-separate'>, string>> = {
  'bariera-sender': 'scula: oprire in senderul CNC Vector Studio, M6 nu pleaca',
  'm6-controler': 'scula: M6 la controler',
  'm0-comentariu': 'scula: M0, cu scula in comentariu',
};

/**
 * Banca de burghie a programului (ADR 0309 §5), judecată înainte să se scrie ceva: contractul cu ieșiri și cu pauză (ea
 * golește planificatorul înaintea fiecărei schimbări a burghielor), numerele unice și codurile bune (`codBancaPost`).
 */
function judecaBanca(banca: NonNullable<Program['banca']>, k: Contract): void {
  if (!k.banca) throw new EroarePost(`${k.nume} n-are ieșiri pentru banca de burghie (ADR 0309): exportă pe grblHAL sau FluidNC, ori oprește banca`);
  if (k.pauza === null) throw new EroarePost(`${k.nume} n-are o pauză documentată (G4): banca nu poate aștepta pistoanele`);
  const numere = new Set<number>();
  for (const b of banca.burghie) {
    if (!Number.isInteger(b.numar) || numere.has(b.numar)) throw new EroarePost(`banca are numărul B${b.numar} greșit sau de două ori`);
    numere.add(b.numar);
    for (const c of [b.coboara, b.ridica]) {
      if (!codBancaPost(c)) throw new EroarePost(`codul „${c}” al burghiului B${b.numar} nu se poate scrie`);
    }
  }
  for (const c of [banca.pornire, banca.oprire]) {
    if (c !== '' && !codBancaPost(c)) throw new EroarePost(`codul „${c}” al motorului băncii nu se poate scrie`);
  }
}

function scrie(
  program: Program, montaj: Montaj, k: Contract, optiuni: OptiuniPost,
): { octeti: Uint8Array<ArrayBuffer>; ascii: boolean; linii: number; aproximari: number; sectiuni: Sectiune[]; liniiMiscari: number[] } {
  for (const axa of program.axe) {
    if (!k.axe.includes(axa)) throw new EroarePost(`axa ${axa} nu e în contractul ${k.nume}`);
  }
  const strategie = optiuni.strategieScula ?? k.scula.implicita;
  if (!k.scula.acceptate.includes(strategie)) throw new EroarePost(`${k.nume} nu acceptă schimbarea sculei „${strategie}”`);
  const schimbari = program.miscari.some((m) => m.tip === 'schimba-scula');
  if (schimbari && strategie === 'fisiere-separate') throw new EroarePost('cu fișiere separate pe sculă, programul se scrie cu posteazaPeScule');
  const inch = optiuni.unitati === 'inch';
  if (inch && k.unitati.inch === null) throw new EroarePost(`${k.nume} citește programe doar în mm`);
  const banca = program.banca;
  if (banca) judecaBanca(banca, k);
  /** Din mm în unitatea programului. */
  const u = (mm: number): number => (inch ? mm / MM_PE_INCH : mm);
  const zec = inch ? k.zecimaleInch : k.zecimaleMm;
  const rezolutie = 10 ** -zec;
  const aer = optiuni.probaAer;
  if (aer !== undefined && !(Number.isFinite(aer) && aer > 0)) throw new EroarePost(`proba în aer nu poate ridica programul cu ${aer} mm`);
  // Proba în aer (ADR 0297, S3): o translație pe Z după montaj, ca Z0 jos; toate cotele Z trec prin `t.dz`.
  const montat = transformareMontaj(montaj);
  const t = aer === undefined ? montat : { ...montat, dz: montat.dz + aer };
  const oglindit = oglindeste(t);
  const n = (v: number): string => numar(v, zec);
  const antet = k.antet.map((l) => l.replace('{unitati}', (inch ? k.unitati.inch : k.unitati.mm) ?? ''));
  /** Liniile sculei din contract (`{n}` = numărul ei): schimbarea, pornirea, compensarea lungimii. */
  const cuScula = (sabloane: readonly string[], n: number): string[] => sabloane.map((l) => l.replaceAll('{n}', String(n)));
  const scriitor = new ScriitorProgram();

  const adauga = (linie: string): void => {
    if (ScriitorProgram.octetiLinie(linie) > k.liniaMaxima) {
      throw new EroarePost(`linia ${scriitor.linii + 1} are peste ${k.liniaMaxima} de octeți: ${linie.slice(0, 40)}…`);
    }
    if (scriitor.linii >= PLAFON_LINII) throw new EroarePost(`programul trece de ${PLAFON_LINII} de linii`);
    scriitor.scrie(linie);
  };
  const comentariu = (text: string): void => {
    // Un controler fără comentarii documentate (RichAuto) nu primește niciunul: ar putea opri citirea (s8 A.5).
    if (k.comentariu === null) return;
    const { deschidere, inchidere } = k.comentariu;
    const loc = k.liniaMaxima - deschidere.length - inchidere.length;
    adauga(`${deschidere}${textAscii(text, deschidere + inchidere).slice(0, loc)}${inchidere}`);
  };

  // Poziția în coordonatele DOCUMENTULUI (exactă) și cea scrisă la mașină (rotunjită, în unitatea programului), axă cu axă.
  const doc: Pos = { x: undefined, y: undefined, z: undefined };
  const scris: Pos = { x: undefined, y: undefined, z: undefined };
  let avansCurent: number | undefined;
  let aproximari = 0;
  const sectiuni: Sectiune[] = [];

  const masina = (x: number, y: number): { x: number; y: number } => aplicaMontaj(t, x, y);
  const avans = (f: number): string => {
    if (!(f > 0) || !Number.isFinite(f)) throw new EroarePost(`avans nevalid: ${f}`);
    if (avansCurent === f) return '';
    avansCurent = f;
    // În inch/min, cu 3 zecimale: o zecimală ar rotunji 1000 mm/min la 39,4 in/min (0,07 %).
    return ` F${numar(u(f), inch ? 3 : 1)}`;
  };

  /** Cuvintele de axă ale unei ținte, transformate de montaj, și noua poziție. */
  const cuvinte = (la: Pozitie): string => {
    if (la.A !== undefined) throw new EroarePost('axa A nu se taie în v1');
    const x = la.X ?? doc.x;
    const y = la.Y ?? doc.y;
    let text = '';
    if (la.X !== undefined || la.Y !== undefined) {
      if (x === undefined || y === undefined) {
        // Montajele din v1 sunt translații: o axă fără cealaltă e bine definită.
        if (t.b !== 0 || t.c !== 0) throw new EroarePost('o mișcare pe o singură axă XY cere poziția celeilalte');
      }
      const m = masina(x ?? 0, y ?? 0);
      if (la.X !== undefined) { text += ` X${n(u(m.x))}`; scris.x = rotunjit(u(m.x), zec); }
      if (la.Y !== undefined) { text += ` Y${n(u(m.y))}`; scris.y = rotunjit(u(m.y), zec); }
      doc.x = x;
      doc.y = y;
    }
    if (la.Z !== undefined) {
      const z = u(la.Z + t.dz);
      text += ` Z${n(z)}`;
      scris.z = rotunjit(z, zec);
      doc.z = la.Z;
    }
    return text;
  };

  /** Ținta e chiar poziția scrisă deja, pe toate axele ei: o deplasare rapidă acolo nu face nimic. */
  const pePozitie = (la: Pozitie): boolean => {
    if (la.Z !== undefined && (scris.z === undefined || rotunjit(u(la.Z + t.dz), zec) !== scris.z)) return false;
    if (la.X !== undefined || la.Y !== undefined) {
      const x = la.X ?? doc.x;
      const y = la.Y ?? doc.y;
      if (x === undefined || y === undefined) return false;
      const m = masina(x, y);
      if (la.X !== undefined && (scris.x === undefined || rotunjit(u(m.x), zec) !== scris.x)) return false;
      if (la.Y !== undefined && (scris.y === undefined || rotunjit(u(m.y), zec) !== scris.y)) return false;
    }
    return true;
  };

  const arc = (mv: Extract<Miscare, { tip: 'arc' }>): void => {
    if (doc.x === undefined || doc.y === undefined || scris.x === undefined || scris.y === undefined) {
      throw new EroarePost('un arc cere poziția XY de start');
    }
    const startDoc = { x: doc.x, y: doc.y };
    const capatDoc = { x: mv.la.X ?? doc.x, y: mv.la.Y ?? doc.y };
    // Centrul, startul și capătul în coordonatele mașinii, în mm; în unitatea programului abia la scriere.
    const c = masina(mv.centru.x, mv.centru.y);
    const s = masina(startDoc.x, startDoc.y);
    const e = masina(capatDoc.x, capatDoc.y);
    const trig = (mv.sens === 'trigonometric') !== oglindit;
    const raza = Math.hypot(s.x - c.x, s.y - c.y);
    const u0 = Math.atan2(s.y - c.y, s.x - c.x);
    // Baleiajul se calculează o dată, pe coordonatele DOCUMENTULUI, ca la CAM (`src/cam/iesire.ts`): pe coordonatele
    // mașinii, alte numere ar putea trece pragul cercului întreg altfel. Oglindirea îi schimbă doar semnul.
    const baleiajDoc = baleiajArc(startDoc, capatDoc, mv.centru, mv.sens === 'trigonometric');
    const baleiaj = oglindit ? -baleiajDoc : baleiajDoc;
    const bucati = Math.max(1, Math.ceil(Math.abs(baleiaj) / k.arc.baleiajMaxim - 1e-9));
    const zStart = doc.z;
    // Elicea pe un controler care n-o declară (s8 §5.3): segmente G1, ca raza peste gardă.
    const segmentat = raza > k.arc.razaMaxima || (!k.elice && mv.la.Z !== undefined && zStart !== undefined && mv.la.Z !== zStart);
    for (let i = 1; i <= bucati; i++) {
      const ultima = i === bucati;
      const ui = u0 + (baleiaj * i) / bucati;
      // Capătul fiecărei bucăți, în coordonatele mașinii: exact pe cerc, ultimul exact capătul cerut.
      const capatMasina = ultima ? e : { x: c.x + raza * Math.cos(ui), y: c.y + raza * Math.sin(ui) };
      const zBucata = mv.la.Z === undefined || zStart === undefined ? undefined : zStart + ((mv.la.Z - zStart) * i) / bucati;
      const sx = scris.x ?? 0;
      const sy = scris.y ?? 0;
      const ex = rotunjit(u(capatMasina.x), zec);
      const ey = rotunjit(u(capatMasina.y), zec);
      const coarda = Math.hypot(ex - sx, ey - sy);
      const dreapta = coarda < k.arc.coardaMinimaRezolutii * rezolutie || Math.abs(baleiaj / bucati) < k.arc.unghiMinim;
      const z = zBucata === undefined ? '' : ` Z${n(u(zBucata + t.dz))}`;
      if (segmentat) {
        // Segmente G1 pe cercul exact, cu săgeata ≤ toleranța. O singură coardă ar abate cu milimetri: 8 mm pe un arc de
        // 1 m cu raza de 15 m.
        const pasMaxim = 2 * Math.acos(1 - TOLERANTA_APROXIMARE / raza);
        const segmente = Math.max(1, Math.ceil(Math.abs(baleiaj / bucati) / pasMaxim));
        const uStart = u0 + (baleiaj * (i - 1)) / bucati;
        for (let q = 1; q <= segmente; q++) {
          const uq = uStart + (baleiaj / bucati) * (q / segmente);
          const pq = q === segmente ? capatMasina : { x: c.x + raza * Math.cos(uq), y: c.y + raza * Math.sin(uq) };
          const zq = zStart === undefined || mv.la.Z === undefined
            ? '' : ` Z${n(u(zStart + (mv.la.Z - zStart) * ((i - 1 + q / segmente) / bucati) + t.dz))}`;
          adauga(`G1 X${n(u(pq.x))} Y${n(u(pq.y))}${zq}${avans(mv.avans)}`);
        }
        aproximari++;
      } else if (dreapta) {
        adauga(`G1 X${n(u(capatMasina.x))} Y${n(u(capatMasina.y))}${z}${avans(mv.avans)}`);
      } else {
        // I / J din startul deja rotunjit (strategia B din s8 §4.2): controlerul vede exact centrul ăsta.
        const i0 = u(c.x) - sx;
        const j0 = u(c.y) - sy;
        adauga(`${trig ? 'G3' : 'G2'} X${n(u(capatMasina.x))} Y${n(u(capatMasina.y))}${z} I${n(i0)} J${n(j0)}${avans(mv.avans)}`);
      }
      scris.x = ex;
      scris.y = ey;
      if (zBucata !== undefined) { scris.z = rotunjit(u(zBucata + t.dz), zec); doc.z = zBucata; }
    }
    doc.x = capatDoc.x;
    doc.y = capatDoc.y;
  };

  const zSigur = program.zSigur;
  /** Pauza în unitatea controlerului; null pe un controler care așteaptă axul singur, după setarea lui. */
  const pauza = (secunde: number): string | null => (k.pauza === null ? null
    : `${k.pauza.cuvant}${k.pauza.unitate === 's' ? numar(secunde, 3) : String(Math.round(secunde * 1000))}`);
  const pornesteAx = (turatie: number): void => {
    if (!(turatie > 0) || !Number.isInteger(turatie)) throw new EroarePost(`turație nevalidă: ${turatie}`);
    adauga(`M3 S${turatie}`);
    const p = pauza(optiuni.asteptareAx);
    if (p !== null) adauga(p);
  };
  const descrieScula = (s: Scula): string => `scula T${s.numar} ${s.nume} D${numar(s.diametru, 3)}`;

  // ── Antetul: cine a scris programul, pentru ce montaj și cu ce sculă; apoi tot ce e modal, explicit. ──
  const { foaie } = montaj;
  for (const l of k.inceput) adauga(l);
  comentariu('CNC Vector Studio');
  if (aer !== undefined) {
    // Prin `adauga`, ca declarațiile ieșirii și ale drumului scurt: senderul o citește întreagă, deci nu se taie; fără comentarii,
    // proba nu se poate spune în program (exportul o refuză pe un asemenea controler, `calculCam.ts`).
    if (k.comentariu === null) throw new EroarePost(`${k.nume} n-are comentarii: proba în aer nu se poate scrie în program`);
    adauga(`${k.comentariu.deschidere}${declaratieProbaAer(aer)}${k.comentariu.inchidere}`);
  }
  comentariu(`post ${k.nume}`);
  for (const s of k.setari) comentariu(`controler: ${s}`);
  comentariu(`origine ${montaj.origine}, Z0 ${montaj.z0}, foaia ${numar(foaie.latime, 3)} x ${numar(foaie.inaltime, 3)} x ${numar(foaie.grosime, 3)} mm`);
  comentariu(descrieScula(program.scula));
  // Burghiele băncii (ADR 0309 §5): ce trebuie să fie montat, cu decalajele din setări, pentru cel de la mașină.
  for (const b of banca?.burghie ?? []) {
    comentariu(`banca B${b.numar} D${numar(b.diametru, 3)} unghi ${String(b.unghi)} dx ${numar(b.dx, 3)} dy ${numar(b.dy, 3)} dz ${numar(b.dz, 3)}`);
  }
  if (schimbari && strategie !== 'fisiere-separate') comentariu(DESCRIERE_STRATEGIE[strategie]);
  if (optiuni.iesireConfirmata) {
    const { stanga, dreapta, jos, sus } = optiuni.iesireConfirmata;
    for (const v of [stanga, dreapta, jos, sus]) {
      if (!(v >= 0)) throw new EroarePost(`ieșirea din foaie nu poate fi ${v} mm`);
    }
    // Confirmarea stă în program, ca s-o vadă și cel de la mașină (decizia din 07.10): fără comentarii, nu se poate scrie.
    if (k.comentariu === null) throw new EroarePost(`${k.nume} n-are comentarii: ieșirea din foaie confirmată nu se poate scrie în program`);
    const { deschidere, inchidere } = k.comentariu;
    // Prin `adauga`, nu prin `comentariu`: linia contractului nu se taie niciodată în tăcere; prea lungă, exportul cade.
    adauga(`${deschidere}CONFIRMAT: freza iese din foaie${inchidere}`);
    adauga(`${deschidere}iesire mm: st ${numar(stanga, 3)} dr ${numar(dreapta, 3)} jos ${numar(jos, 3)} sus ${numar(sus, 3)}${inchidere}`);
  }
  if (optiuni.ocolire) {
    const { locuri, maxim } = optiuni.ocolire;
    if (!(Number.isInteger(locuri) && locuri >= 1)) throw new EroarePost(`ocolirea nu poate avea ${locuri} locuri`);
    if (!(maxim > 0 && Number.isFinite(maxim))) throw new EroarePost(`ridicarea ocolirii nu poate fi ${maxim} mm`);
    if (k.comentariu === null) throw new EroarePost(`${k.nume} n-are comentarii: ocolirea nu se poate scrie în program`);
    const { deschidere, inchidere } = k.comentariu;
    // Pluralul limbii, ca în fereastră: 1 loc, 2–19 locuri, 20 de locuri (și 101 locuri, 120 de locuri).
    const r100 = locuri % 100;
    const cate = locuri === 1 ? '1 loc' : r100 >= 1 && r100 <= 19 ? `${locuri} locuri` : `${locuri} de locuri`;
    adauga(`${deschidere}ocolire: ${cate}, cel mult ${numar(maxim, 3)} mm${inchidere}`);
  }
  if (optiuni.drumScurt) {
    // Prin `adauga`, ca declarația ieșirii: poarta o citește întreagă, deci nu se taie; fără comentarii, nu se poate scrie (exportul
    // nu aplică drumul scurt pe un asemenea controler, `calculCam.ts`).
    if (k.comentariu === null) throw new EroarePost(`${k.nume} n-are comentarii: drumul cel mai scurt nu se poate scrie în program`);
    adauga(`${k.comentariu.deschidere}${DECLARATIE_DRUM_SCURT}${k.comentariu.inchidere}`);
  }
  for (const l of antet) adauga(l);
  for (const l of cuScula(k.scula.pornire, program.scula.numar)) adauga(l);
  if (k.wcs !== null) adauga(k.wcs);
  for (const l of cuScula(k.scula.compensare, program.scula.numar)) adauga(l);

  adauga(`G0${cuvinte({ Z: zSigur })}`);
  // Cu banca întâi (ADR 0309 §5), axul principal pornește abia la oprirea ei, dacă mai e ceva de tăiat.
  const prima = program.miscari[0];
  let axAmanat = prima?.tip === 'banca' && prima.pornita;
  if (!axAmanat) pornesteAx(program.turatie);
  let bancaPornita = false;
  let jos: number[] = [];
  const nume = (ns: readonly number[]): string => ns.map((n) => `B${n}`).join(' ');

  const liniiMiscari: number[] = [];
  // Tăierile unui bloc (ADR 0324), citite pe loc: aceleași cuvinte ca tăierile desfăcute, din aceeași țintă refolosită.
  const laBloc = { X: 0, Y: 0, Z: 0 };
  const miscari = program.miscari;
  for (let i = 0; i < miscari.length; i++) {
    const mv = miscari[i]!;
    if (mv.tip === 'taieri') {
      const { puncte, avansuri } = mv;
      if (puncte.length !== 3 * avansuri.length) throw new EroarePost(`bloc de tăieri stricat: ${puncte.length} numere pentru ${avansuri.length} tăieri`);
      for (let q = 0; q < avansuri.length; q++) {
        liniiMiscari.push(scriitor.linii);
        laBloc.X = puncte[3 * q]!; laBloc.Y = puncte[3 * q + 1]!; laBloc.Z = puncte[3 * q + 2]!;
        const c = cuvinte(laBloc);
        if (c) adauga(`G1${c}${avans(avansuri[q]!)}`);
      }
      continue;
    }
    liniiMiscari.push(scriitor.linii);
    switch (mv.tip) {
      case 'rapida': {
        if (pePozitie(mv.la)) break;
        const { X, Y, Z } = mv.la;
        if (k.rapidaSeparata && Z !== undefined && (X !== undefined || Y !== undefined)) {
          // Pe un G0 care poate merge în „L”: la urcare întâi Z, la coborâre întâi XY, ca freza să nu treacă prin piesă.
          const z: Pozitie = { Z };
          const xy: Pozitie = { ...(X !== undefined ? { X } : {}), ...(Y !== undefined ? { Y } : {}) };
          for (const parte of doc.z === undefined || Z >= doc.z ? [z, xy] : [xy, z]) {
            if (pePozitie(parte)) continue;
            const w = cuvinte(parte);
            if (w) adauga(`G0${w}`);
          }
          break;
        }
        const w = cuvinte(mv.la);
        if (w) adauga(`G0${w}`);
        break;
      }
      case 'taiere': {
        const w = cuvinte(mv.la);
        if (w) adauga(`G1${w}${avans(mv.avans)}`);
        break;
      }
      case 'arc':
        arc(mv);
        break;
      case 'ax-pornit':
        adauga(`M3 S${Math.round(mv.turatie)}`);
        break;
      case 'ax-oprit':
        adauga('M5');
        break;
      case 'pauza': {
        const p = pauza(mv.secunde);
        if (p === null) throw new EroarePost(`${k.nume} n-are o pauză documentată (G4): programul nu poate aștepta ${mv.secunde} s`);
        adauga(p);
        break;
      }
      case 'eticheta':
        if (mv.element !== undefined || mv.operatie !== undefined) {
          sectiuni.push({
            linie: scriitor.linii, ...(mv.element !== undefined ? { element: mv.element } : {}),
            ...(mv.operatie !== undefined ? { operatie: mv.operatie } : {}),
          });
        }
        comentariu(mv.text);
        break;
      case 'schimba-scula': {
        if (bancaPornita) throw new EroarePost('scula nu se schimbă cu banca pornită');
        const s = mv.scula;
        if (!Number.isInteger(s.numar) || s.numar < 0 || s.numar > SCULA_MAXIMA) throw new EroarePost(`numărul sculei T${s.numar} nu e între 0 și ${SCULA_MAXIMA}`);
        // Înainte: sus, axul oprit; apoi oprirea, cu scula numită.
        if (!pePozitie({ Z: zSigur })) adauga(`G0${cuvinte({ Z: zSigur })}`);
        adauga('M5');
        if (strategie === 'm0-comentariu') {
          comentariu(`SCHIMBA SCULA: T${s.numar} ${s.nume} D${numar(s.diametru, 3)}, apoi zero Z`);
          adauga('M0');
        } else {
          comentariu(descrieScula(s));
          for (const l of cuScula(k.scula.schimbare, s.numar)) adauga(l);
        }
        // Ce urmează e al noii scule (rezumatul pe scule): blocul de după, apoi operațiile ei.
        sectiuni.push({ linie: scriitor.linii, scula: s.numar });
        // Blocul de după (PORTARE §3.4): starea modală întâi (palparea sau o comandă a omului pot lăsa G91 / G20), WCS-ul,
        // compensarea lungimii noii scule (după G49 din antet), Z sigur, axul cu turația ei și pauza; F se scrie din nou la
        // prima tăiere. XY nu se mai știe: următoarea deplasare se scrie întreagă.
        for (const l of antet) adauga(l);
        if (k.wcs !== null) adauga(k.wcs);
        for (const l of cuScula(k.scula.compensare, s.numar)) adauga(l);
        scris.x = undefined; scris.y = undefined; scris.z = undefined;
        doc.x = undefined; doc.y = undefined;
        avansCurent = undefined;
        adauga(`G0${cuvinte({ Z: zSigur })}`);
        pornesteAx(mv.turatie);
        break;
      }
      case 'banca': {
        if (!banca) throw new EroarePost('o mișcare a băncii într-un program fără bancă');
        if (mv.pornita) {
          if (bancaPornita) throw new EroarePost('banca e deja pornită');
          bancaPornita = true;
          if (banca.pornire !== '') {
            adauga(banca.pornire);
            const p = pauza(optiuni.asteptareAx);
            if (p !== null) adauga(p);
          }
        } else {
          if (!bancaPornita) throw new EroarePost('banca se oprește fără să fi fost pornită');
          if (jos.length > 0) throw new EroarePost(`burghiele ${nume(jos)} sunt încă jos la oprirea băncii`);
          bancaPornita = false;
          if (banca.oprire !== '') adauga(banca.oprire);
          // Axul principal, doar dacă urmează tăieri ale lui (până la o schimbare a sculei, care îl pornește oricum).
          if (axAmanat) {
            axAmanat = false;
            const urmeaza = miscari.slice(i + 1);
            const capat = urmeaza.findIndex((m) => m.tip === 'schimba-scula');
            if ((capat < 0 ? urmeaza : urmeaza.slice(0, capat)).some(taie)) pornesteAx(program.turatie);
          }
        }
        break;
      }
      case 'burghie': {
        if (!banca) throw new EroarePost('o coborâre a burghielor într-un program fără bancă');
        if (!bancaPornita) throw new EroarePost('o coborâre a burghielor cu banca oprită');
        for (const n of mv.jos) {
          if (!banca.burghie.some((b) => b.numar === n)) throw new EroarePost(`burghiul B${n} nu e în bancă`);
        }
        const nou = [...new Set(mv.jos)].sort((a, b) => a - b);
        const urca = jos.filter((n) => !nou.includes(n));
        const coboara = nou.filter((n) => !jos.includes(n));
        if (urca.length === 0 && coboara.length === 0) break;
        // `G4 P0` golește planificatorul (`mc_dwell`): ieșirile se schimbă doar cu mașina oprită, oricum le-ar scrie
        // controlerul (imediat sau la mișcarea următoare).
        const p = pauza(0);
        if (p !== null) adauga(p);
        for (const n of urca) adauga(banca.burghie.find((b) => b.numar === n)?.ridica ?? '');
        for (const n of coboara) adauga(banca.burghie.find((b) => b.numar === n)?.coboara ?? '');
        jos = nou;
        break;
      }
      default: {
        const _exhaustiv: never = mv;
        throw new EroarePost(`mișcare necunoscută: ${JSON.stringify(_exhaustiv)}`);
      }
    }
  }
  if (bancaPornita) throw new EroarePost(`banca rămâne pornită la sfârșitul programului${jos.length > 0 ? `, cu burghiele ${nume(jos)} jos` : ''}`);

  sectiuni.push({ linie: scriitor.linii });
  liniiMiscari.push(scriitor.linii);
  if (!pePozitie({ Z: zSigur })) adauga(`G0${cuvinte({ Z: zSigur })}`);
  adauga('M5');
  // Parcarea: deja în coordonatele programului, deci fără montaj, doar unitatea și zecimalele lui.
  if (optiuni.parcare) adauga(`G0 X${n(u(optiuni.parcare.x))} Y${n(u(optiuni.parcare.y))}`);
  for (const l of k.final) adauga(l);
  const linii = scriitor.linii, ascii = scriitor.ascii;
  return { octeti: scriitor.final(), ascii, linii, aproximari, sectiuni, liniiMiscari };
}
