/**
 * POARTA INVARIANTELOR (`PLAN.md` §4.2), cu ZERO importuri din `src/`. Rulează pe textul oricărui program generat de un
 * test. În etapa 1 intră invariantele 1, 3, 5, 6, 7 și 8; a 2-a vine în etapa 2, a 4-a în etapa 18.
 *
 * Materialul e un câmp de înălțimi pe celule (ca oracolul din s4): fiecare mișcare se eșantionează des, iar sub discul
 * sculei se citește cât material scoate (invarianta 1) sau dacă o rapidă îl atinge (invarianta 3).
 *
 * Invarianta 5 are trei părți, iar nicio declarație nu le relaxează pe primele două:
 * - Z: niciun punct sub fața de jos (plus supracursa);
 * - rapidele: niciun G0 sub fața de sus cu discul în afara foii (în afară de ridicarea pe verticală din tăietură);
 * - XY, la tăiere (decizia owner-ului din 07.10.2026): o formă poate ieși din foaie intenționat, iar freza o urmează,
 *   dar numai cu confirmarea scrisă în antet. Oriunde discul sculei (raza R) trece de o margine a foii pe partea de sub
 *   fața de sus a unei mișcări G1/G2/G3, programul trebuie să poarte, înaintea primei tăieri, exact liniile
 *     (CONFIRMAT: freza iese din foaie)
 *     (iesire mm: st 5.000 dr 0.000 jos 0.000 sus 0.000)
 *   cu cât trece discul peste fiecare latură, în document. Partea de sub fața de sus se mărginește exact
 *   (`marginiSubSuprafata`: trecerea prin z = 0 și punctele cardinale ale arcelor), nu din eșantioane.
 *
 * Invarianta 2 (ADR 0026, etapa 2) rulează doar când contextul are `regiune` (`regiuneDinDocument(doc)` din
 * `regiune.ts`): fiecare mișcare G1/G2/G3 cu o parte sub fața de sus (z < 0 în document) aparține etichetei
 * `(<idLume>: <tip>, <latura>, <adâncime> mm)` de dinaintea ei; pe `exterior` / `interior`, partea ei de sub fața de sus
 * (tăiată exact acolo unde z trece prin −1e-6, plonjarea pe verticală = un punct) stă în afara lui K ∪ S(C), la cel puțin
 * max(R − ε − TOL_ROTUNJIRE, 1e-6) (§6 amendat: pe textul G-code se adaugă rotunjirea postului, ca la 1, 3 și 5;
 * eșantionată, cu toleranța declarată în `regiune.ts`). `pe-linie`, G0 și mișcările din aer nu se judecă.
 * ALEGERI: o tăiere înaintea primei etichete, o etichetă stricată sau care nu e singură pe linie, una care nu e a unei
 * tăieturi din document (elementul, tipul, latura, adâncimea) și problemele documentului (inele care se ating, element
 * cu ambele laturi; linia 0) sunt toate încălcări ale invariantei 2.
 *
 * Invarianta 9 (ADR 0027, felia 2.3b) rulează tot doar cu `regiune` (sensul așteptat vine din document, prin
 * `TaieturaDoc.sensuri`): fiecare buclă închisă de mișcări la aceeași adâncime, sub o etichetă `exterior` / `interior`,
 * are aria cu semn (arcele cum le execută GRBL, în coordonatele documentului) cu semnul din tabelul ADR 0027 §1.
 * Definițiile buclei, ale drumului deschis și ale legării etichetei de operație sunt în `sens.ts`. ALEGERE: un M4 (axul
 * invers) e tot o încălcare a invariantei 9, cât timp tabelul e doar pentru M3.
 *
 * Felia 2.4 (ADR 0028): invarianta 9 e AMENDATĂ (§5): drumul nu se mai rupe când Z se schimbă sub fața de sus (palierul
 * și flancurile urechilor, arcul elicoidal); buclele și aria rămân în proiecția XY (`sens.ts`). Invarianta 10 (urechile)
 * rulează tot doar cu `regiune`: pe fiecare buclă a unei tăieturi cu urechi, la fiecare trecere cu d > varf, Z(s)
 * urmează profilul din ADR 0028 §3 cu P măsurat pe bucla din program; fără urechi, sau cu d ≤ varf, Z constant pe
 * buclă. Vârful se socotește din grosimea foii DOCUMENTULUI (`regiune.grosimeFoaie`; lipsă: cea din context).
 * Definițiile și toleranțele sunt în `urechi.ts`. Precizarea din 09.10: și refuzul W < D (cu D = `diametruScula`), iar,
 * când contextul dă `avansPlonjare`, viteza pe verticală a mișcărilor care coboară în material (ALEGERE: tot sub 10).
 * Invarianta 1 măsoară, din 2.4, pe discul de rază R − TOL_DISC (vezi constanta), ca urechile să nu dea falsuri.
 *
 * Felia 2.5a (ADR 0029, rampa; sesiune independentă): invarianta 9 e AMENDATĂ din nou (§5): o porțiune deschisă a unui
 * drum care stă pe o buclă închisă a aceluiași drum, parcursă în același sens, nu mai e încălcare (`sens.ts`).
 * Invarianta 10 e AMENDATĂ: pe o etichetă legată de o operație cu rampă, profilul urechilor se judecă pe fundul
 * fiecărei treceri (`rampa.ts`), nu pe buclă. Invarianta 11 (rampa) e NOUĂ și rulează tot doar cu `regiune`: pe o
 * operație cu rampă, programul buclei e cel din §2 (fără coborâre pe verticală în material, intrările rotite și scoase
 * din zonele urechilor, coborârea liniară pe Lr, tura care acoperă bucla); pe una fără rampă, forma de la §4.
 * Definițiile, legarea etichetei și toleranțele sunt în `rampa.ts`.
 *
 * Felia 2.5b (ADR 0030, intrările; sesiune independentă): invarianta 12 e NOUĂ și rulează tot doar cu `regiune`: pe o
 * operație cu intrări, fiecare buclă are la fiecare trecere intrarea și ieșirea de la §2 (cu p₀ un candidat de la §3),
 * sau niciuna, și atunci niciun candidat nu încape (verificarea exactă din `intrari.ts`); pe o operație fără intrări,
 * nicio buclă n-are intrări. Invarianta 9 e AMENDATĂ (porțiunea deschisă de la începutul / sfârșitul trecerii care e o
 * intrare sau o ieșire nu e încălcare), iar 11 e AMENDATĂ (plonjarea în A, în afara buclei, același A și p₀ la toate
 * trecerile; precizarea din 10.10: intrarea aleasă încape și pe foaie, și departe de buclele cu urechi, din
 * `ctx.foaie` și `diametruScula`). Invarianta 10 nu se schimbă în cod: bucla invariantei 9 pornește deja din punctul
 * în care trecerea intră pe ea (p₀), iar intrarea și ieșirea sunt drumuri deschise la Z constant. `inainteDe0030` rulează poarta de dinainte
 * (fără 12 și fără amendamente), doar pentru proba că programele fără intrări au EXACT aceleași verdicte.
 *
 * Felia 2.5c (ADR 0031, intrările cu rampă; sesiune independentă): invariantele 9, 11 și 12 sunt AMENDATE pe operațiile
 * cu rampă și intrări (nu `pe-linie`):
 * - 12: refuzul „intrări și rampă” dispare; sub rampă, razele încercate sunt doar cele cu sfertul πρ/2 ≥ 1 mm (o rază
 *   cerută sub prag = exportul trebuia refuzat); intrarea coboară de la 0, în A, la −d_k, în p₀ (`intrari.ts`);
 * - 9: porțiunea deschisă de la începutul trecerii poate coborî; razele permise sunt cele de sub rampă (`regula0030`);
 * - 11 (și 10, pe buclă): o trecere cu intrare are forma din ADR 0031 §3 (`intrari-rampa.ts`: coborârea G1 prin aer
 *   doar până la fața de sus în A, elicea intrării liniară de la 0 la −d_k, bucla din p₀ la profilul trecerii, ieșirea
 *   la −d_k, ridicarea; trecerile unei bucle una după alta, cu fundul crescător până la adâncimea operației); o buclă
 *   fără intrare (omisă) rămâne a lui `rampa.ts` (ADR 0029 §2), prin predicatul `sare`.
 * `inainteDe0031` rulează poarta de dinainte de ADR 0031 (ADR 0030 întreg), doar pentru proba că programele fără
 * combinație (doar rampă, doar intrări, niciuna) au EXACT aceleași verdicte; `inainteDe0030` o implică.
 *
 * Felia 2.6 (ADR 0032, degajările colțurilor; sesiune independentă), definițiile în `degajari.ts`:
 * - 9, 10, 11 și 12 AMENDATE: se judecă pe evenimentele fără drumurile dus-întors (`faraDrumuri`): buclele fără ele,
 *   iar pozițiile s nu le numără;
 * - 2 AMENDATĂ: o mișcare a unui drum EXACT (§3–§4, potrivit cu un colț de degajat al tăieturii etichetei) e scutită
 *   față de inelul tăieturii și judecată exact față de celelalte inele (`verificaDrumulExact`); orice alt drum se judecă
 *   neschimbat;
 * - 13 NOUĂ: la fiecare sosire într-un colț care îndeplinește §5, drumul lui; nicăieri altundeva; niciunul fără
 *   `colturi` (`analizeazaDegajarile`).
 * `inainteDe0032` rulează poarta de dinainte de ADR 0032 (ADR 0031 întreg), doar pentru proba că programele fără
 * degajări au EXACT aceleași verdicte; `inainteDe0031` și `inainteDe0030` o implică.
 *
 * Felia 2.3c (ADR 0037 §13; sesiune independentă), definițiile în `pe-linie.ts`:
 * - 14 (i) NOUĂ, tot doar cu `regiune`: pe orice etichetă `pe-linie` validă, fiecare mișcare de tăiere (partea ei de sub
 *   fața de sus, arcele cum le execută GRBL) stă pe calea desenată a elementului, iar fiecare trecere (lanțul mișcărilor
 *   de tăiere consecutive ale etichetei) acoperă calea; ambele sensuri la `TOL_14` = 0,001 + 0,002 + marja declarată,
 *   cu supremul rafinat (nu doar capetele). Prinde cercul Ø50 de la „Ce am măsurat”, punctul 2.
 * `inainteDe0037` rulează poarta de dinainte de ADR 0037 (ADR 0032 întreg), doar pentru proba că programele fără
 * defectul de la punctul 2 au EXACT aceleași verdicte; `inainteDe0032`, `inainteDe0031` și `inainteDe0030` o implică.
 *
 * Felia 2.3c-2 (ADR 0037 §8, §9, §13, documentul v10; sesiune independentă), definițiile în `deschise.ts`:
 * - etichetele căilor deschise, `(<idLume>: cale, pe-linie, <adâncime> mm)`, devin cunoscute: poarta află că o etichetă
 *   e a unei căi deschise din document (`TaieturaDoc.inchis === false`, construit de `regiuneDinDocument` dintr-un v10);
 * - 14 (i) judecă pe conturul DESCHIS (fără coarda de închidere), construit așa de `regiune.ts`;
 * - 11 AMENDATĂ: pe eticheta unei căi deschise, o trecere = plonjarea verticală din aer într-un capăt (pe linie, vârful
 *   0), drumul până la celălalt capăt la Z constant, ridicarea; toate trecerile din același punct; fără întoarcerea în
 *   punctul plonjării (forma de la §4 din `rampa.ts` nu le mai judecă);
 * - 14 (iii): ordinea de la §8 (clasele 0–3, despărțirile la urmă și doar marcate), pe documentele cu căi deschise;
 * - refuzurile luate ca încălcări (linia 0): urechile, rampa, intrările, degajările pe o operație cu un nod deschis (10,
 *   11, 12, 13), exteriorul / interiorul pe un element deschis și stânga / dreapta pe unul închis (2), marcajul
 *   despărțirii nejustificat, calea deschisă degenerată și tăietura deschisă prin foaie, nemarcată, care ajunge la
 *   marginea foii (14, §8).
 * `inainteDe0037` (și orice mod mai vechi) oprește toate acestea și citește `regiune.inainteDe0037`: regiunea pe care o
 * construia oracolul de dinainte din același document (orice cale închisă). Documentele fără căi deschise au EXACT
 * aceleași verdicte în afară de 14 (i).
 *
 * Felia 2.3c-5 (ADR 0037 §3, §5, §6, §7, §10, §13; sesiune independentă), definițiile în `parte.ts`:
 * - eticheta `(<idLume>: cale, stanga|dreapta, <adâncime> mm)` devine cunoscută (modul `inainteDe0037` citește cu regexul
 *   de dinainte, deci acolo rămâne „stricată”); regiunea ține pereții (`Regiune.pereti`), cu partea în lume (XOR-ul
 *   determinantului);
 * - 2 AMENDATĂ: pe stânga / dreapta, partea de sub fața de sus a fiecărei mișcări stă în afara lui K, la cel puțin
 *   max(R − ε − 0,002, 1e-6) de marginile lui K și de toți pereții, pe partea etichetei față de propriul perete, fără
 *   ocolirea capătului; pe exterior / interior, pereții se adaugă la margini (`verificaPeretii`, mesaj separat, deci
 *   mesajele de dinainte rămân neschimbate);
 * - 9 AMENDATĂ: pe stânga / dreapta, τ × v din modelul așchiei, iar o buclă închisă sub o etichetă pe o parte e o
 *   încălcare (cu excepția bucății care se închide pe ea însăși, precizarea 2.3c-4); `verificaSensul` le sare;
 * - 14 (ii) NOUĂ: la fiecare trecere, reuniunea drumurilor = offsetul deschis ideal (Hausdorff în ambele sensuri, pe
 *   porțiunile valide), capetele pe normalele capetelor acolo unde sunt valide;
 * - 11 pe căile deschise (`deschise.ts`) AMENDATĂ pe stânga / dreapta: o trecere are o bucată sau mai multe, iar
 *   fiecare bucată plonjează la fiecare trecere în același punct.
 * Documentele fără tăieturi pe o parte au EXACT aceleași verdicte (nicio etichetă pe o parte, niciun perete).
 *
 * Felia 28.9↑g-7 (ADR 0133, precizarea din 27.12), tot doar cu `regiune` (`gauri.ts`):
 * - 15 NOUĂ: o piesă care stă într-o gaură tăiată prin foaie a altei piese se taie toată înaintea găurii; o etichetă a ei după
 *   eticheta găurii e o încălcare (piesa s-ar decupa dintr-o bucată deja eliberată);
 * - 14 (iii) AMENDATĂ: în ordinea de la §8, instanțele cele mai adânc cuibărite în găuri vin întâi, despărțirile tot la urmă.
 * Documentele fără piese în găuri au EXACT aceleași verdicte.
 */
import { citeste, esantioane, marginiSubSuprafata, regulaArcGrbl, type Comentariu, type Mutare, type Punct3 } from './gcode.ts';
import {
  arc, citesteEticheta, peOParte, prag, punct, pt, segment, verificaEticheta, verificaMutarea,
  type Eticheta, type IncalcareMutare, type Primitiva, type Regiune,
} from './regiune.ts';
import { liniiCuAxInvers, verificaSensul } from './sens.ts';
import { verificaUrechile, vitezaVerticala } from './urechi.ts';
import { verificaRampa } from './rampa.ts';
import { regula0030, verificaIntrari } from './intrari.ts';
import { pasCuIntrare, verificaIntrariCuRampa } from './intrari-rampa.ts';
import { analizeazaDegajarile, verificaDrumulExact, type AnalizaDegajari } from './degajari.ts';
import { invarianta14 } from './pe-linie.ts';
import { etichetaDeschisa, verificaDeschise } from './deschise.ts';
import { verificaPieseInGauriO } from './gauri.ts';
import { verificaPeOParte, verificaPeretii } from './parte.ts';

/** Colțul foii în care stă XY0, sau centrul ei (ADR 0291 §6). */
export type ColtOrigine = 'stanga-jos' | 'dreapta-jos' | 'dreapta-sus' | 'stanga-sus' | 'centru';

export type ContextPoarta = {
  readonly foaie: { readonly latime: number; readonly inaltime: number; readonly grosime: number };
  readonly origine: ColtOrigine;
  readonly z0: 'sus' | 'jos';
  /** Freză plată, în stadiul 1. */
  readonly diametruScula: number;
  /** Cât scoate cel mult o trecere, în mm (invarianta 1). */
  readonly pas: number;
  /** Cât are voie sub fața de jos (tăierea prin material); 0 dacă nu taie prin (invarianta 5). */
  readonly supracursa: number;
  /** Secundele de așteptare după pornirea axului, cerute de mașină (invarianta 7). */
  readonly asteptareAx: number;
  /** Invarianta 8: cutia centrului sculei pe mișcările de tăiere, în coordonatele DOCUMENTULUI, socotită pe hârtie. */
  readonly cadru?: { readonly minX: number; readonly maxX: number; readonly minY: number; readonly maxY: number };
  /** Invarianta 2: inelele foii 0 și tăieturile documentului (`regiuneDinDocument`). Fără ea, invarianta 2 nu rulează. */
  readonly regiune?: Regiune;
  /**
   * ADR 0028 §4 (precizarea din 09.10): avansul de plonjare, mm/min. Dacă e dat, nicio mișcare G1 / G2 / G3 care coboară
   * și se termină sub fața de sus nu are viteza pe verticală F·|ΔZ| / L₃ peste el (încălcare a invariantei 10).
   */
  readonly avansPlonjare?: number;
};

export type Incalcare = { readonly invarianta: 1 | 2 | 3 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15; readonly linia: number; readonly mesaj: string };

/** Comutatoarele porților de dinainte (doar pentru probele de echivalență). */
export type ModPoarta = {
  readonly inainteDe0030?: boolean; readonly inainteDe0031?: boolean; readonly inainteDe0032?: boolean; readonly inainteDe0037?: boolean;
};

const TOL = 1e-6;
/** Rotunjirea la 3 zecimale mută un punct cu cel mult √2/2·10⁻³ mm. */
const TOL_ROTUNJIRE = 0.002;
/**
 * Invarianta 1 MĂSOARĂ cât scoate o mișcare doar pe celulele aflate la cel mult R − TOL_DISC de eșantion; materialul se
 * TAIE cu tot discul (R). De ce (felia 2.4): cu urechile, trecerile aceleiași bucle nu mai au aceleași mișcări (o
 * trecere care traversează e tăiată în rupturi, cu I / J rotunjite din alt start), deci marginea benzii tăiate se mută
 * între treceri cu rotunjirea (centrul ±0,0007, raza ±0,0014) și cu dintele de fierăstrău al eșantionării (≤ 0,001).
 * O celulă din această fâșie, neatinsă de trecerea de dinainte, apărea scoasă de la fața de sus dintr-odată (un fals:
 * 11,32 mm „scoși” la un cerc Ø3,175 cu urechi). TOL_DISC = 2·TOL_ROTUNJIRE acoperă fâșia; o încălcare adevărată
 * (o trecere mai adâncă decât pasul) ține pe tot discul, deci se vede și pe discul mic.
 */
const TOL_DISC = 2 * TOL_ROTUNJIRE;

/**
 * Declarația drumului cel mai scurt prin piesele unui rând (ADR 0297, S1; felia 28.9↑s-1b), scrisă aici după ADR, independent de
 * aplicație: un comentariu singur pe linie, în antet (înaintea primei etichete). Cu ea, în clasă, nodurile unei operații dintr-o
 * instanță pot veni în orice ordine (invarianta 14, ordinea de la ADR 0037 §8); fără ea, ordinea de azi, nod cu nod. Programul își
 * spune singur cum a fost scris, deci poarta judecă la fel și un fișier adus din afară, fără context.
 */
const DECLARATIE_DRUM = '(drum scurt: piesele fiecarei operatii)';

/** Declarația de ieșire din foaie, scrisă aici după contract, independent de aplicație. */
const DECLARATIE_A = '(CONFIRMAT: freza iese din foaie)';
const DECLARATIE_B = /^\(iesire mm: st (\d+\.\d{3}) dr (\d+\.\d{3}) jos (\d+\.\d{3}) sus (\d+\.\d{3})\)$/;
/** Un comentariu care seamănă cu o bucată de declarație, dar nu e într-o pereche bine formată: declarație incompletă. */
const SEAMANA_DECLARATIE = /freza iese din foaie|iesire mm/i;
/**
 * Cât poate diferi o latură declarată de cea măsurată. Aplicația socotește pe geometria exactă, poarta pe cotele
 * rotunjite la 3 zecimale, cu margini exacte: capătul unei drepte ±0.0005 pe axă; vârful unui arc ±0.0017 (startul
 * ±0.0005, I/J ±0.0005, raza din I/J ±0.0007); declarația însăși ±0.0005. Pe o rampă, Z rotunjit mută trecerea prin
 * fața de sus cu panta × 0.0005. Nu se strânge: arcele ajung la 0.0022, iar rampele lungi trec de 0.003.
 */
const TOL_DECLARATIE = 0.005;

const LATURI = ['st', 'dr', 'jos', 'sus'] as const;
type Laturi = { readonly [l in (typeof LATURI)[number]]: number };

/** Cât trece discul sculei peste fiecare latură a foii, cu centrul în cutia dată (un punct: cutia lui). */
function depasire(c: { minX: number; maxX: number; minY: number; maxY: number }, R: number, W: number, H: number): Laturi {
  return { st: Math.max(0, R - c.minX), dr: Math.max(0, c.maxX + R - W), jos: Math.max(0, R - c.minY), sus: Math.max(0, c.maxY + R - H) };
}

type Cutie = { minX: number; maxX: number; minY: number; maxY: number };

function cutiaPunctelor(puncte: readonly Punct3[]): Cutie {
  const xs = puncte.map((p) => p[0]), ys = puncte.map((p) => p[1]);
  return { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) };
}

const uneste = (a: Cutie, b: Cutie): Cutie =>
  ({ minX: Math.min(a.minX, b.minX), maxX: Math.max(a.maxX, b.maxX), minY: Math.min(a.minY, b.minY), maxY: Math.max(a.maxY, b.maxY) });

/** Laturile pe care discul iese, cu cât: „st 2.000 mm, sus 1.000 mm”. */
const descrie = (d: Laturi, iese: readonly (typeof LATURI)[number][]): string => iese.map((l) => `${l} ${d[l].toFixed(3)} mm`).join(', ');

/** Ridicarea pe verticală (X și Y neschimbate, Z crește): scula trece doar prin locul pe care îl ocupa deja. */
const ridicareVerticala = (m: Mutare): boolean => m.startCunoscut && m.a[0] === m.b[0] && m.a[1] === m.b[1] && m.b[2] > m.a[2];

type PerecheDeclarata = { readonly linia: number; readonly laturi: Laturi };

/**
 * Perechile bine formate (A singură pe linie, B singură pe linia imediat următoare) și comentariile care seamănă cu o
 * declarație fără să fie într-o astfel de pereche.
 */
function citesteDeclaratia(comentarii: readonly Comentariu[]): { perechi: PerecheDeclarata[]; razlete: Comentariu[] } {
  const singure = new Map<number, string>();
  for (const c of comentarii) if (c.singur) singure.set(c.linia, c.text);
  const perechi: PerecheDeclarata[] = [];
  const folosite = new Set<number>();
  for (const [linia, text] of singure) {
    if (text !== DECLARATIE_A) continue;
    const b = DECLARATIE_B.exec(singure.get(linia + 1) ?? '');
    if (!b) continue;
    perechi.push({ linia, laturi: { st: Number(b[1]), dr: Number(b[2]), jos: Number(b[3]), sus: Number(b[4]) } });
    folosite.add(linia).add(linia + 1);
  }
  const razlete = comentarii.filter((c) => SEAMANA_DECLARATIE.test(c.text) && !folosite.has(c.linia));
  return { perechi, razlete };
}

/**
 * Mașină → document, pe hârtie: originea e o translație (în colțul ales; în centru, jumătatea foii pe fiecare axă), Z0 jos
 * ridică totul cu grosimea.
 */
export function laDocument(p: Punct3, ctx: Pick<ContextPoarta, 'foaie' | 'origine' | 'z0'>): Punct3 {
  const ox = ctx.origine === 'centru' ? ctx.foaie.latime / 2 : ctx.origine === 'dreapta-jos' || ctx.origine === 'dreapta-sus' ? ctx.foaie.latime : 0;
  const oy = ctx.origine === 'centru' ? ctx.foaie.inaltime / 2 : ctx.origine === 'dreapta-sus' || ctx.origine === 'stanga-sus' ? ctx.foaie.inaltime : 0;
  return [p[0] + ox, p[1] + oy, p[2] - (ctx.z0 === 'jos' ? ctx.foaie.grosime : 0)];
}

/**
 * Invarianta 2 (și 14 (i), `pe-linie.ts`): partea unei mișcări G1/G2/G3 aflată sub fața de sus (z < −TOL în document),
 * în XY-ul documentului. z e liniar în fracțiunea parcursă (și pe arcul elicoidal), deci capetele părții se calculează
 * exact. Arcul e cel văzut de GRBL: centrul = startul + (I, J), raza din I/J, unghiul din `regulaArcGrbl`; dacă arcul nu
 * ajunge exact în capătul scris (rotunjirea), se adaugă segmentul scurt până la el. Cu startul necunoscut, doar capătul
 * (un punct).
 */
export function parteaDeTaiere(m: Mutare, ctx: ContextPoarta): Primitiva[] {
  const a = laDocument(m.a, ctx), b = laDocument(m.b, ctx);
  const sub = -TOL;
  if (!m.startCunoscut) return b[2] < sub ? [punct(pt(b[0], b[1]))] : [];
  const za = a[2], zb = b[2];
  if (Math.min(za, zb) >= sub) return [];
  const s0 = za < sub ? 0 : (za - sub) / (za - zb);
  const s1 = zb < sub ? 1 : (za - sub) / (za - zb);
  if (m.cod === 0 || m.cod === 1) {
    const pe = (s: number) => pt(a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s);
    const p0 = pe(s0), p1 = pe(s1);
    return p0.x === p1.x && p0.y === p1.y ? [punct(p0)] : [segment(p0, p1)];
  }
  const { unghi } = regulaArcGrbl(m);
  const c = pt(a[0] + (m.i ?? 0), a[1] + (m.j ?? 0));
  const r = Math.hypot(m.i ?? 0, m.j ?? 0);
  if (r === 0) return [punct(c)];
  const u0 = Math.atan2(a[1] - c.y, a[0] - c.x);
  const rez: Primitiva[] = [arc(c, r, u0 + unghi * s0, unghi * (s1 - s0))];
  if (s1 === 1) {
    const u1 = u0 + unghi;
    const capat = pt(c.x + r * Math.cos(u1), c.y + r * Math.sin(u1));
    if (Math.hypot(capat.x - b[0], capat.y - b[1]) > 1e-9) rez.push(segment(capat, pt(b[0], b[1])));
  }
  return rez;
}

export function poarta(text: string, ctx: ContextPoarta, o: ModPoarta = {}): Incalcare[] {
  const rez: Incalcare[] = [];
  const { evenimente, probleme, comentarii } = citeste(text);
  for (const p of probleme) rez.push({ invarianta: 6, linia: p.linia, mesaj: p.mesaj });

  const { latime: W, inaltime: H, grosime: T } = ctx.foaie;
  const R = ctx.diametruScula / 2;
  const celula = Math.min(0.25, ctx.diametruScula / 24);
  const nx = Math.ceil(W / celula), ny = Math.ceil(H / celula);
  const g = new Float64Array(nx * ny); // suprafața materialului, 0 = fața de sus
  const pasEsantion = celula / 4;

  /** Pentru fiecare celulă sub discul sculei centrat în (x, y): `f(indice)`. */
  const Rm2 = Math.max(R - TOL_DISC, R / 2) ** 2;
  const subScula = (x: number, y: number, f: (k: number, d2: number) => void): void => {
    const i0 = Math.max(0, Math.floor((x - R) / celula)), i1 = Math.min(nx - 1, Math.floor((x + R) / celula));
    const j0 = Math.max(0, Math.floor((y - R) / celula)), j1 = Math.min(ny - 1, Math.floor((y + R) / celula));
    for (let j = j0; j <= j1; j++) {
      const dy = (j + 0.5) * celula - y;
      for (let i = i0; i <= i1; i++) {
        const dx = (i + 0.5) * celula - x;
        const d2 = dx * dx + dy * dy;
        if (d2 <= R * R) f(j * nx + i, d2);
      }
    }
  };

  let axPornit = false;
  let axGata = false;
  /** Cutia centrului sculei pe partea de sub fața de sus a mișcărilor G1/G2/G3, în document: invariantele 5 și 8. */
  let cutie: Cutie | null = null;
  /** Linia primei mișcări de tăiere: declarația de ieșire trebuie să vină înaintea ei. */
  let primaTaiere: number | null = null;
  /** Linia primei mișcări de tăiere al cărei disc trece de o margine a foii. */
  let primaIesire = 0;

  // Modurile (doar pentru probele de echivalență): orice poartă de dinainte o oprește pe cele noi.
  const amendat32 = !o.inainteDe0030 && !o.inainteDe0031 && !o.inainteDe0032;
  // 14 (i), 11 pe căile deschise, refuzurile și 14 (iii) (ADR 0037 §13): orice poartă de dinainte le oprește.
  const amendat37 = amendat32 && !o.inainteDe0037;
  // ADR 0037 §13: poarta de dinainte vede regiunea de dinainte (orice cale închisă), cea construită din același document.
  const reg = ctx.regiune && !amendat37 ? (ctx.regiune.inainteDe0037 ?? ctx.regiune) : ctx.regiune;
  // 2: problemele documentului și etichetele (ADR 0026 §7), în ordinea liniilor.
  const etichete: Array<{ readonly linia: number; readonly eticheta: Eticheta | null }> = [];
  if (reg) {
    for (const p of reg.probleme) rez.push({ invarianta: 2, linia: 0, mesaj: `regiunea păstrată: ${p.mesaj}` });
    for (const c of comentarii) {
      // Felia 2.3c-5: stânga / dreapta sunt etichete doar în poarta amendată (cea de dinainte le citea „stricate”).
      const et = citesteEticheta(c.text, amendat37);
      if (et === null) continue;
      if (et === 'stricata') {
        rez.push({ invarianta: 2, linia: c.linia, mesaj: `etichetă de nerecunoscut: „${c.text}”` });
        etichete.push({ linia: c.linia, eticheta: null });
        continue;
      }
      if (!c.singur) rez.push({ invarianta: 2, linia: c.linia, mesaj: `eticheta nu e singură pe linie: „${c.text}”` });
      const motiv = verificaEticheta(reg, et);
      if (motiv) rez.push({ invarianta: 2, linia: c.linia, mesaj: `eticheta nu e a unei tăieturi din document: ${motiv}` });
      etichete.push({ linia: c.linia, eticheta: motiv || !c.singur ? null : et });
    }
  }
  /** Indicele etichetei active (ultima de pe o linie de dinaintea mișcării). */
  let iEticheta = -1;
  // 13 și amendamentele ADR 0032 (2, 9–12): drumurile dus-întors, citite o dată, înaintea mișcărilor.
  const deg: AnalizaDegajari | null = reg && amendat32 ? analizeazaDegajarile(evenimente, etichete, reg, (p) => laDocument(p, ctx), R, ctx.foaie) : null;
  /** Evenimentele pe care se judecă 9–12: fără drumurile dus-întors (ADR 0032 §7), sau toate (poarta de dinainte). */
  const judecate = deg ? deg.faraDrumuri : evenimente;

  for (const e of evenimente) {
    if (e.tip === 'ax') {
      axPornit = e.pornit && e.turatie > 0;
      axGata = false;
      continue;
    }
    if (e.tip === 'pauza') {
      if (axPornit && e.secunde >= ctx.asteptareAx - TOL) axGata = true;
      continue;
    }
    const m: Mutare = e.m;
    if (m.cod === 2 || m.cod === 3) {
      const { eroare33, unghi, raza } = regulaArcGrbl(m);
      if (eroare33) rez.push({ invarianta: 6, linia: m.linia, mesaj: 'arcul dă error:33 după rotunjire' });
      // Postul scrie cercul întreg ca două semicercuri; rotunjirea capetelor și a lui I/J la 3 zecimale poate duce unul la
      // 180.00x° (cu cel mult ~0.0028 / r rad), pe care GRBL îl execută corect. Cercul fals e lângă 2π și rămâne prins:
      // toleranța 2·TOL_ROTUNJIRE / r e plafonată la π/2, ca un bloc care închide cercul să fie prins la orice rază.
      const peste180 = Math.min((2 * TOL_ROTUNJIRE) / raza, Math.PI / 2);
      if (Math.abs(unghi) > Math.PI + peste180) rez.push({ invarianta: 6, linia: m.linia, mesaj: `arc de ${(Math.abs(unghi) * 180 / Math.PI).toFixed(1)}° pe un bloc (cerc fals?)` });
    }
    // 2: regiunea păstrată (ADR 0026 §6–§7).
    if (reg && m.cod !== 0) {
      while (iEticheta + 1 < etichete.length && etichete[iEticheta + 1]!.linia < m.linia) iEticheta++;
      const parti = parteaDeTaiere(m, ctx);
      if (parti.length) {
        const activa = iEticheta >= 0 ? etichete[iEticheta] : undefined;
        if (!activa) {
          rez.push({ invarianta: 2, linia: m.linia, mesaj: 'mișcare de tăiere înaintea primei etichete' });
        } else if (activa.eticheta && activa.eticheta.latura !== 'pe-linie' && !peOParte(activa.eticheta.latura)) {
          const id = activa.eticheta.idLume;
          const i = reg.inele.findIndex((x) => x.idLume === id);
          // Fără inel (element cu ambele laturi): problema documentului e deja raportată.
          let rau: IncalcareMutare | null = null;
          if (i >= 0) {
            // ADR 0032 §7: un drum exact al unui colț de degajat al tăieturii e scutit față de inelul ei.
            const scutit = deg?.scutite.get(m.linia) === i;
            for (const p of parti) {
              const x = scutit ? verificaDrumulExact(reg, i, p, R, prag(R, TOL_ROTUNJIRE)) : verificaMutarea(reg, i, p, R, prag(R, TOL_ROTUNJIRE));
              if (x && (!rau || x.patrundere > rau.patrundere)) rau = x;
            }
          }
          if (rau) {
            rez.push({
              invarianta: 2, linia: m.linia,
              mesaj: `regiunea păstrată: tăietura lui ${id} intră în ${rau.in} (cu ${rau.patrundere.toFixed(3)} mm, lângă X ${rau.la.x.toFixed(3)}, Y ${rau.la.y.toFixed(3)})`,
            });
          }
          // ADR 0037 §10, §13 (felia 2.3c-5): pe exterior / interior, pereții tăieturilor pe o parte se adaugă la margini.
          if (amendat37 && reg.pereti?.length) {
            let rauP: ReturnType<typeof verificaPeretii> = null;
            for (const p of parti) {
              const x = verificaPeretii(reg.pereti, p, R, prag(R, TOL_ROTUNJIRE));
              if (x && (!rauP || x.patrundere > rauP.patrundere)) rauP = x;
            }
            if (rauP) {
              rez.push({
                invarianta: 2, linia: m.linia,
                mesaj: `regiunea păstrată: tăietura lui ${id} atinge peretele lui ${rauP.perete} (cu ${rauP.patrundere.toFixed(3)} mm, lângă X ${rauP.la.x.toFixed(3)}, Y ${rauP.la.y.toFixed(3)})`,
              });
            }
          }
        }
      }
    }
    // Cu startul necunoscut (prima mișcare a programului), doar capătul e o poziție sigură.
    const puncte = (m.startCunoscut ? esantioane(m, pasEsantion) : [m.b]).map((p) => laDocument(p, ctx));
    const inMaterial = puncte.some((p) => p[2] < -TOL);
    if (m.cod !== 0 && inMaterial && primaTaiere === null) primaTaiere = m.linia;

    // 7: nicio tăiere cu axul oprit sau înainte de pauza de pornire.
    if (m.cod !== 0 && inMaterial && !(axPornit && axGata)) {
      rez.push({ invarianta: 7, linia: m.linia, mesaj: axPornit ? 'tăiere înaintea pauzei de pornire a axului' : 'tăiere cu axul oprit' });
    }
    // Partea de sub fața de sus, mărginită exact (trecerea prin fața de sus, punctele cardinale ale arcelor).
    const margini = marginiSubSuprafata(m, (p) => laDocument(p, ctx), TOL);
    if (margini.length) {
      const c = cutiaPunctelor(margini);
      const d = depasire(c, R, W, H);
      const iese = LATURI.filter((l) => d[l] > TOL_ROTUNJIRE);
      if (m.cod !== 0) {
        cutie = cutie ? uneste(cutie, c) : c;
        if (iese.length && primaIesire === 0) primaIesire = m.linia;
      } else if (iese.length && !ridicareVerticala(m)) {
        // 5: o rapidă sub fața de sus cu discul în afara foii intră orbește lângă foaie (prinderi); nicio declarație n-o
        // permite. Ridicarea pe verticală din tăietură e scutită: trece doar prin locul pe care scula îl ocupa deja.
        rez.push({ invarianta: 5, linia: m.linia, mesaj: `rapidă sub fața de sus în afara foii: ${descrie(d, iese)}` });
      }
    }

    let maxScos = 0;
    let atingeRapid = false;
    for (const [x, y, z] of puncte) {
      // 5, Z: nu sub fața de jos (plus supracursa permisă). Ieșirea în XY se judecă pe tot programul, după buclă.
      if (z < -(T + ctx.supracursa) - TOL) {
        rez.push({ invarianta: 5, linia: m.linia, mesaj: `Z ${z.toFixed(3)} trece sub fața de jos (grosimea ${T}, supracursa ${ctx.supracursa})` });
        break;
      }
      if (z >= -TOL) continue;
      if (m.cod === 0) {
        subScula(x, y, (k) => { if (z < (g[k] ?? 0) - TOL_ROTUNJIRE) atingeRapid = true; });
      } else {
        subScula(x, y, (k, d2) => {
          const sus = g[k] ?? 0;
          if (d2 <= Rm2 && sus - z > maxScos) maxScos = sus - z;
          if (z < sus) g[k] = z;
        });
      }
    }
    // 1: pasul.
    if (maxScos > ctx.pas + TOL_ROTUNJIRE) rez.push({ invarianta: 1, linia: m.linia, mesaj: `o trecere scoate ${maxScos.toFixed(3)} mm (pasul ${ctx.pas})` });
    // 3: nicio rapidă prin material.
    if (atingeRapid) rez.push({ invarianta: 3, linia: m.linia, mesaj: 'G0 prin material' });
  }

  // 9: sensul de tăiere (ADR 0027 §6), pe buclele de sub etichetele exterior / interior.
  if (reg) {
    const amendat = !o.inainteDe0030;
    const amendat31 = amendat && !o.inainteDe0031;
    const regula = amendat ? regula0030(etichete, reg, amendat31) : undefined;
    for (const x of verificaSensul(judecate, etichete, reg, (p) => laDocument(p, ctx), undefined, true, regula)) rez.push({ invarianta: 9, linia: x.linia, mesaj: x.mesaj });
    for (const linia of liniiCuAxInvers(text)) {
      rez.push({ invarianta: 9, linia, mesaj: 'sensul de tăiere: axul pornit cu M4 (invers); tabelul ADR 0027 e doar pentru M3' });
    }
    // 10 și 11: rampa (ADR 0029 §5): pe etichetele cu rampă, urechile pe fundul fiecărei treceri, plus invarianta 11.
    // ADR 0037 §13: etichetele căilor deschise au forma lor (`deschise.ts`), nu pe cea a buclei.
    const deschisa = amendat37 ? (i: number): boolean => etichetaDeschisa(etichete[i]?.eticheta, reg) : undefined;
    const rampa = verificaRampa(judecate, etichete, reg, (p) => laDocument(p, ctx), reg.grosimeFoaie ?? T, amendat, amendat31 ? pasCuIntrare : undefined, deschisa);
    // 10: urechile (ADR 0028 §5), pe aceleași bucle și cu aceeași legare a etichetei de operație (fără etichetele cu rampă).
    for (const x of verificaUrechile(judecate, etichete, reg, (p) => laDocument(p, ctx), reg.grosimeFoaie ?? T, ctx.diametruScula, rampa.cuRampa)) {
      rez.push({ invarianta: 10, linia: x.linia, mesaj: x.mesaj });
    }
    for (const x of rampa.incalcari) rez.push({ invarianta: x.invarianta, linia: x.linia, mesaj: x.mesaj });
    // 12 și 11 amendată: intrările și ieșirile (ADR 0030 §7).
    if (amendat) {
      for (const x of verificaIntrari(judecate, etichete, reg, (p) => laDocument(p, ctx), R, ctx.foaie, amendat31).incalcari) rez.push({ invarianta: x.invarianta, linia: x.linia, mesaj: x.mesaj });
    }
    // 10 și 11 pe trecerile cu rampa pe intrare (ADR 0031 §3, §5).
    if (amendat31) {
      for (const x of verificaIntrariCuRampa(judecate, etichete, reg, (p) => laDocument(p, ctx), reg.grosimeFoaie ?? T)) rez.push({ invarianta: x.invarianta, linia: x.linia, mesaj: x.mesaj });
    }
    // 13: degajările (ADR 0032 §7).
    if (deg) for (const x of deg.incalcari) rez.push({ invarianta: x.invarianta, linia: x.linia, mesaj: x.mesaj });
    // 14 (i): pe linie, freza stă pe linie, iar linia e acoperită (ADR 0037 §1, §13).
    if (amendat37) {
      for (const x of invarianta14(evenimente, etichete, reg, (m) => parteaDeTaiere(m, ctx))) rez.push({ invarianta: 14, linia: x.linia, mesaj: x.mesaj });
      // 11 pe căile deschise, refuzurile de la §9 și 14 (iii), ordinea de la §8 (ADR 0037 §13, `deschise.ts`).
      // Declarația contează doar în antet, înaintea primei etichete: una scrisă mai jos nu schimbă ordinea deja tăiată.
      const antet = etichete.reduce((m, e) => Math.min(m, e.linia), Infinity);
      const drumScurt = comentarii.some((c) => c.singur && c.text === DECLARATIE_DRUM && c.linia < antet);
      for (const x of verificaDeschise(judecate, etichete, reg, (p) => laDocument(p, ctx), drumScurt)) rez.push(x);
      // 2, 9 și 14 (ii) pe stânga / dreapta (felia 2.3c-5, `parte.ts`), pe toate mișcările.
      for (const x of verificaPeOParte(evenimente, etichete, reg, (m) => parteaDeTaiere(m, ctx), (p) => laDocument(p, ctx), R)) rez.push(x);
    }
    // 15 (felia 28.9↑g-7, ADR 0133, precizarea din 27.12): o piesă dintr-o gaură prin foaie a altei piese, după gaură (`gauri.ts`).
    for (const x of verificaPieseInGauriO(etichete, reg, reg.grosimeFoaie ?? T)) rez.push(x);
  }
  // 10, avansul (ADR 0028 §4, precizarea din 09.10): viteza pe verticală a mișcărilor care coboară în material.
  if (ctx.avansPlonjare !== undefined) {
    for (const x of vitezaVerticala(evenimente, (p) => laDocument(p, ctx), ctx.avansPlonjare)) rez.push({ invarianta: 10, linia: x.linia, mesaj: x.mesaj });
  }

  // 5, XY: ieșirea din foaie, pe tot programul. Cel mult o încălcare, cu toate motivele ei.
  const iesire: Laturi = cutie ? depasire(cutie, R, W, H) : { st: 0, dr: 0, jos: 0, sus: 0 };
  const iese = LATURI.filter((l) => iesire[l] > TOL_ROTUNJIRE);
  const { perechi, razlete } = citesteDeclaratia(comentarii);
  const motive: string[] = [];
  let liniaMotivului = 0;
  const motiv = (linia: number, mesaj: string): void => {
    if (motive.length === 0) liniaMotivului = linia;
    motive.push(mesaj);
  };
  for (const c of razlete) motiv(c.linia, `declarație de ieșire incompletă: linia ${c.linia} „${c.text}”`);
  if (perechi.length > 1) motiv(perechi[1]?.linia ?? 0, `declarația de ieșire apare de ${perechi.length} ori`);
  for (const p of perechi) {
    // Linia B (p.linia + 1) e doar comentariu, deci nu poate fi chiar linia primei tăieri.
    if (primaTaiere !== null && p.linia + 1 > primaTaiere) motiv(p.linia, `declarația vine după prima tăiere (linia ${primaTaiere})`);
    // Aplicația declară doar când o latură trece de 0.0005 mm, deci măcar o cotă se rotunjește la ≥ 0.001.
    if (LATURI.every((l) => p.laturi[l] === 0)) motiv(p.linia, 'declarație de ieșire goală: toate laturile 0.000');
    const gresite = LATURI.filter((l) => Math.abs(p.laturi[l] - iesire[l]) > TOL_DECLARATIE);
    if (gresite.length) {
      const cat = gresite.map((l) => `${l} declarat ${p.laturi[l].toFixed(3)}, măsurat ${iesire[l].toFixed(3)}`).join(', ');
      motiv(p.linia, `declarația de ieșire nu corespunde: ${cat}`);
    }
  }
  if (perechi.length === 0 && iese.length) {
    motiv(primaIesire, `tăiere în afara foii, nedeclarată: ${descrie(iesire, iese)}`);
  }
  if (motive.length) rez.push({ invarianta: 5, linia: liniaMotivului, mesaj: motive.join('; ') });

  // 8: cadrul, pe hârtie.
  if (ctx.cadru) {
    const c = cutie;
    const ok = c !== null
      && Math.abs(c.minX - ctx.cadru.minX) <= TOL_ROTUNJIRE && Math.abs(c.maxX - ctx.cadru.maxX) <= TOL_ROTUNJIRE
      && Math.abs(c.minY - ctx.cadru.minY) <= TOL_ROTUNJIRE && Math.abs(c.maxY - ctx.cadru.maxY) <= TOL_ROTUNJIRE;
    if (!ok) {
      const gasit = c ? `${c.minX.toFixed(3)}…${c.maxX.toFixed(3)} × ${c.minY.toFixed(3)}…${c.maxY.toFixed(3)}` : 'nicio tăiere';
      rez.push({ invarianta: 8, linia: 0, mesaj: `cadrul tăieturilor în document e ${gasit}, nu cel de pe hârtie` });
    }
  }
  return rez;
}
