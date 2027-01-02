/**
 * Ordinea tăierii în fereastra exportului (ADR 0133 §3), pură: ordinea de la deschidere, mutările, rândurile legate și
 * riscul unei ordini de mână. Un rând e o operație a unei piese, cu cheia `<piesă>/<operație>`. Ordinea programului însuși e
 * a lucrării (`ordineTaieturi`); aici e doar lista pe care o vede și o mută omul.
 */

/**
 * Ce îi trebuie ordinii despre un rând: piesa, latura, despărțirea, valorile care unesc un V-carve sau o incrustație cu pereți
 * drepți (ADR 0171; null pe alt fel) și rândurile altor piese din interiorul formelor lui (`cuprinse`, `src/model/ordine.ts`).
 */
export type RandOrdine = {
  readonly piesa: string;
  readonly latura: 'exterior' | 'interior' | 'pe-linie' | 'stanga' | 'dreapta';
  readonly despartire: boolean;
  readonly vcarve: string | null;
  readonly inauntru?: readonly string[];
  /**
   * O gaură prin foaie (ADR 0133, precizarea din 27.12; felia 28.9↑g-7): o tăietură de profil pe interior, cel puțin cât foaia.
   * Tăiată, eliberează ce stă în ea (`inauntru`), deci un rând de acolo, tăiat după ea, e un risc.
   */
  readonly prin?: boolean;
  /**
   * Rândurile aceleiași instanțe a piesei cu toate punctele într-un contur închis al lui (felia 28.9↑g-8, `cuprinse`): într-o
   * gaură prin foaie (`prin`), exteriorul unei insule din gaura propriei piese. Tăiat, exteriorul insulei desprinde doar insula,
   * nu piesa.
   */
  readonly insule?: readonly string[];
};

/** Ordinea automată, completă: cea a lucrării (`automata`), apoi rândurile care n-au tăieturi pe foaie, în ordinea listei. */
export function ordineAutomata(automata: readonly string[], chei: readonly string[]): string[] {
  const are = new Set(chei);
  const rez = automata.filter((c) => are.has(c));
  const puse = new Set(rez);
  return [...rez, ...chei.filter((c) => !puse.has(c))];
}

/**
 * Ordinea omului scrisă în document (rangurile, ADR 0133 §1), sau null dacă niciun rând n-are rang (ordinea automată). Pe
 * ranguri egale și între rândurile fără rang (la capăt) rămâne ordinea automată. Un rând din `inFata` fără rang (finisarea
 * reliefului, ADR 0312 §7) rămâne în față, ca în lucrare (`ordinePasi`), nu la capăt.
 */
export function ordineDinRanguri(automata: readonly string[], ranguri: ReadonlyMap<string, number>, inFata: ReadonlySet<string> = new Set()): string[] | null {
  if (ranguri.size === 0) return null;
  const loc = (c: string): number => ranguri.get(c) ?? (inFata.has(c) ? Number.NEGATIVE_INFINITY : Number.POSITIVE_INFINITY);
  return automata.map((c, i) => ({ c, i })).sort((a, b) => (loc(a.c) === loc(b.c) ? a.i - b.i : loc(a.c) < loc(b.c) ? -1 : 1)).map((x) => x.c);
}

/**
 * Ordinea omului cu „Toate foile” (ADR 0291, 7a, felia 28.8↑q): rândurile fiecărei foi (`foi`, în ordinea ei automată), puse
 * după rang ca în `ordineDinRanguri`, foaie după foaie: fiecare program își taie foaia în ordinea rangurilor lui, deci o foaie
 * nu se amestecă cu alta. Null dacă niciun rând n-are rang.
 */
export function ordineDinRanguriPeFoi(
  foi: readonly (readonly string[])[], ranguri: ReadonlyMap<string, number>, inFata: ReadonlySet<string> = new Set(),
): string[] | null {
  if (!foi.some((f) => f.some((c) => ranguri.has(c)))) return null;
  return foi.flatMap((f) => ordineDinRanguri(f, ranguri, inFata) ?? [...f]);
}

/**
 * Ordinea despărțită pe foi (ADR 0291, 7a): rândurile fiecărei foi, în ordinea dată, după foaia lor (`foaieDe`, indicele ei);
 * un rând fără foaie nu intră.
 */
export function peFoi(ordine: readonly string[], foi: number, foaieDe: ReadonlyMap<string, number>): string[][] {
  const rez = Array.from({ length: foi }, (): string[] => []);
  for (const c of ordine) {
    const k = foaieDe.get(c);
    if (k !== undefined) rez[k]?.push(c);
  }
  return rez;
}

/** Lista cu rândul de pe locul `de` mutat pe locul `la` (indicii listei, de la 0). */
export function muta(ordine: readonly string[], de: number, la: number): string[] {
  if (de < 0 || de >= ordine.length || la < 0 || la >= ordine.length || de === la) return [...ordine];
  const rez = [...ordine];
  const [x] = rez.splice(de, 1);
  rez.splice(la, 0, x as string);
  return rez;
}

/**
 * Rândurile legate (ADR 0133 §2): V-carve-urile aceleiași piese, cu aceleași valori, se sapă ca o singură regiune, la primul
 * dintre ele din ordine; la fel incrustațiile cu pereți drepți (ADR 0171), cu cheia lor. Fiecare rând de după primul primește
 * locul acestuia (1 … n).
 */
export function legaturi(ordine: readonly string[], randuri: ReadonlyMap<string, RandOrdine>): Map<string, number> {
  const primul = new Map<string, number>();
  const rez = new Map<string, number>();
  ordine.forEach((c, i) => {
    const r = randuri.get(c);
    if (!r || r.vcarve === null) return;
    const k = `${r.piesa}\n${r.vcarve}`;
    const p = primul.get(k);
    if (p === undefined) primul.set(k, i + 1);
    else rez.set(c, p);
  });
  return rez;
}

/**
 * Rândurile legate ale unei liste care se taie în altă ordine (`reala`, aceleași chei; felia 28.9↑g-6, o foaie cu conflict cu
 * „Toate foile”): regiunea se sapă la primul dintre ele din ordinea reală, iar locul lui e spus în listă (1 … n).
 */
export function legaturiPeOrdine(lista: readonly string[], reala: readonly string[], randuri: ReadonlyMap<string, RandOrdine>): Map<string, number> {
  const inLista = new Map(lista.map((c, i) => [c, i + 1] as const));
  return new Map([...legaturi(reala, randuri)].map(([c, l]) => [c, inLista.get(reala[l - 1] as string) as number] as const));
}

/**
 * Un risc al ordinii omului: rândul de pe locul `a` se taie înaintea celui de pe locul `b` (locurile de la 1). Cu „Toate foile”
 * (felia 28.9↑g-5), și `conflict`: foaia nu se poate tăia în ordinea arătată (`a` și `b` sunt 0), fiindcă o piesă comună stă
 * pe altă foaie în altă ordine, iar rangul e al piesei.
 */
export type RiscOrdine = {
  readonly fel: 'exterior' | 'gaura' | 'despartire' | 'conflict'; readonly a: number; readonly b: number;
  /**
   * Celelalte rânduri puse în pericol de același exterior (sau de aceeași despărțire), după `b`, crescător (felia 28.9↑g-5): bifa
   * riscurilor e a lor, deci un al doilea rând pus în pericol cere iar omul; lipsă, doar `b`.
   */
  readonly alte?: readonly number[];
  /** La `conflict` (felia 28.9↑g-6): locurile din listă ale rândurilor foii, în ordinea în care se taie de fapt. */
  readonly reala?: readonly number[];
};

/**
 * Riscurile ordinii omului (ADR 0133 §3), câte unul pe piesa exteriorului și unul pe foaie:
 * - `exterior`: exteriorul unei piese vine înaintea altei operații (interior, linie, buzunar, V-carve, găurire) a aceleiași
 *   piese sau din interiorul ei (`inauntru`); piesa se poate desprinde înainte să fie gata;
 * - `gaura` (felia 28.9↑g-7): o gaură prin foaie a unei piese (`prin`) vine înaintea unei operații, oricare, care stă în ea
 *   (`inauntru`: a altei piese, sau a aceleiași, ca insula din gaură; felia 28.9↑g-8); acea piesă se decupează dintr-o bucată
 *   deja eliberată. Exteriorul unei insule din gaura propriei piese (`insule` al găurii) nu e exteriorul piesei: desprinde doar
 *   insula, deci e un risc doar înaintea rândurilor din interiorul insulei;
 * - `despartire`: o despărțire a foii vine înaintea unei operații care nu e despărțire.
 */
export function riscuri(ordine: readonly string[], randuri: ReadonlyMap<string, RandOrdine>): RiscOrdine[] {
  const rez: Array<{ readonly fel: 'exterior' | 'gaura' | 'despartire'; readonly a: number; readonly b: number; readonly alte: number[] }> = [];
  // Locul primului exterior tăiat al fiecărei piese și, pentru fiecare rând din interiorul unui exterior tăiat, piesa și locul lui.
  const exterior = new Map<string, number>();
  const cuprinsDe = new Map<string, Array<{ readonly piesa: string; readonly loc: number }>>();
  // Rândurile din găurile prin foaie tăiate până acum: piesa găurii și locul primei ei găuri care le cuprinde.
  const inGaura = new Map<string, Array<{ readonly piesa: string; readonly loc: number }>>();
  // Riscul spus al fiecărei piese (indicele lui): un alt rând pus în pericol de ea intră la `alte`, nu într-un risc nou.
  const spuse = new Map<string, number>();
  const gauriSpuse = new Map<string, number>();
  let despartire: number | null = null;
  let despartireSpusa: number | null = null;
  const inca = (j: number, loc: number): void => {
    const r = rez[j];
    if (r && r.b !== loc && !r.alte.includes(loc)) r.alte.push(loc);
  };
  // Insulele (felia 28.9↑g-8): exteriorul unui rând stând tot în gaura prin foaie a aceleiași instanțe a piesei.
  const insule = new Set<string>();
  for (const r of randuri.values()) {
    if (!r.prin) continue;
    for (const k of r.insule ?? []) if (randuri.get(k)?.latura === 'exterior' && randuri.get(k)?.piesa === r.piesa) insule.add(k);
  }
  ordine.forEach((c, i) => {
    const r = randuri.get(c);
    if (!r) return;
    const loc = i + 1;
    if (despartire !== null && !r.despartire) {
      if (despartireSpusa === null) {
        despartireSpusa = rez.length;
        rez.push({ fel: 'despartire', a: despartire, b: loc, alte: [] });
      } else inca(despartireSpusa, loc);
    }
    if (r.despartire) {
      despartire ??= loc;
      return;
    }
    for (const s of inGaura.get(c) ?? []) {
      const g = gauriSpuse.get(s.piesa);
      if (g !== undefined) { inca(g, loc); continue; }
      gauriSpuse.set(s.piesa, rez.length);
      rez.push({ fel: 'gaura', a: s.loc, b: loc, alte: [] });
    }
    if (r.prin) {
      for (const k of r.inauntru ?? []) {
        const l = inGaura.get(k) ?? [];
        if (!l.some((x) => x.piesa === r.piesa)) inGaura.set(k, [...l, { piesa: r.piesa, loc }]);
      }
    }
    if (r.latura === 'exterior') {
      // Insula desprinde doar ce stă în ea: riscul ei e al ei (cheia rândului), nu al piesei.
      const cine = insule.has(c) ? c : r.piesa;
      if (!insule.has(c) && !exterior.has(r.piesa)) exterior.set(r.piesa, loc);
      for (const k of r.inauntru ?? []) cuprinsDe.set(k, [...(cuprinsDe.get(k) ?? []), { piesa: cine, loc }]);
      return;
    }
    const aceeasi = exterior.get(r.piesa);
    for (const s of [...(aceeasi !== undefined ? [{ piesa: r.piesa, loc: aceeasi }] : []), ...(cuprinsDe.get(c) ?? [])]) {
      const j = spuse.get(s.piesa);
      if (j !== undefined) { inca(j, loc); continue; }
      spuse.set(s.piesa, rez.length);
      rez.push({ fel: 'exterior', a: s.loc, b: loc, alte: [] });
    }
  });
  return rez.map(({ alte, ...r }) => (alte.length > 0 ? { ...r, alte } : r));
}

/**
 * Ce diferă într-o ordine reală (`reala`: locurile din listă ale rândurilor, în ordinea în care se taie) față de listă (felia
 * 28.9↑g-7): cea mai scurtă bucată de la `de` la `pana` (locurile de la 1) în afara căreia fiecare rând e la locul lui, cu ordinea
 * ei. Textul conflictului spune doar bucata, nu toate rândurile foii. Pe o ordine identică, nicio bucată (`de` și `pana` 0).
 */
export function ceDifera(reala: readonly number[]): { readonly de: number; readonly pana: number; readonly ordine: readonly number[] } {
  let i = 0;
  while (i < reala.length && reala[i] === i + 1) i++;
  // Identică (felia 28.9↑g-8): nicio bucată, nu una de la n + 1 la n.
  if (i === reala.length) return { de: 0, pana: 0, ordine: [] };
  let j = reala.length - 1;
  while (j > i && reala[j] === j + 1) j--;
  return { de: i + 1, pana: j + 1, ordine: reala.slice(i, j + 1) };
}

/**
 * Ordinea „Toate foile” cu rândurile foii active în ordinea ei (felia 28.9↑g, constatarea R1 a auditului din 26.12): în fiecare
 * foaie (`foaieDe`), rândurile din `foaie` își iau între ele locurile pe care le ocupau în `toate`, în ordinea din `foaie`; restul
 * rândurilor nu se mișcă, iar o foaie nu se amestecă cu alta. Un rând al lui `foaie` care nu e în `toate` nu intră. Rândurile unei
 * piese puse întâi pe o foaie de dinainte (comune) stau acolo și se mută doar între ele, ca rangurile, care sunt ale piesei.
 */
export function cuOrdineaFoii(toate: readonly string[], foaie: readonly string[], foaieDe: ReadonlyMap<string, number>): string[] {
  const loc = new Map(foaie.map((c, i) => [c, i] as const));
  const rez = [...toate];
  // Locurile rândurilor foii active, pe fiecare foaie a „Toate foile”.
  const pe = new Map<number, number[]>();
  toate.forEach((c, i) => {
    if (!loc.has(c)) return;
    const k = foaieDe.get(c) ?? -1;
    const l = pe.get(k);
    if (l) l.push(i);
    else pe.set(k, [i]);
  });
  for (const locuri of pe.values()) {
    const chei = locuri.map((i) => toate[i] as string).sort((a, b) => (loc.get(a) ?? 0) - (loc.get(b) ?? 0));
    locuri.forEach((i, j) => { rez[i] = chei[j] as string; });
  }
  return rez;
}

/**
 * Ordinea cu care fereastra intră în „Toate foile” (R1): pornită din `baza` (ultima arătată acolo, altfel cea din ranguri; null =
 * automată, adică `automataToate`), cu rândurile foii active în ordinea ei (`foaie`; null = automată, `automataFoii`). Cu totul
 * automat, rămâne null: la Exportă nu se scrie niciun rang, ca înainte.
 */
export function intrareToate(
  baza: readonly string[] | null, automataToate: readonly string[], foaie: readonly string[] | null, automataFoii: readonly string[],
  foaieDe: ReadonlyMap<string, number>,
): string[] | null {
  if (baza === null && foaie === null) return null;
  return cuOrdineaFoii(baza ?? automataToate, foaie ?? automataFoii, foaieDe);
}

/**
 * Ordinea foii active la ieșirea din „Toate foile” (R1): automată (null) dacă acolo era automată; altfel rândurile ei
 * (`automataFoii`), cum stăteau acolo, iar cele lipsă la capăt (aceeași regulă ca `ordineAutomata`).
 */
export function iesireToate(toate: readonly string[] | null, automataFoii: readonly string[]): string[] | null {
  return toate === null ? null : ordineAutomata(toate, automataFoii);
}

/**
 * Cheia rândului unei piese comune pe o foaie de după cea de început (felia 28.9↑g-5): rândul piesei stă și acolo, în lista
 * foii, la locul lui în ordinea ei; fișa (valorile) rămâne una, pe foaia de început. Id-urile n-au „@” (`schemaDocument.ts`).
 */
export const cheieComuna = (cheie: string, k: number): string => `${cheie}@${String(k)}`;

/** Cheia operației unui rând al listei (a unui rând comun, fără foaie). */
export function cheieDeBaza(c: string): string {
  const i = c.indexOf('@');
  return i < 0 ? c : c.slice(0, i);
}

/**
 * Componentele tare conexe ale rândurilor nepuse (`pus`), după muchiile `dupa` (Tarjan, fără recursie): indicele componentei
 * fiecărui rând (−1 pentru cele puse) și câte componente sunt.
 */
function componente(n: number, pus: readonly boolean[], dupa: readonly (readonly number[])[]): { readonly comp: number[]; readonly comps: number } {
  const index = new Array<number>(n).fill(-1), jos = new Array<number>(n).fill(0), comp = new Array<number>(n).fill(-1);
  const pePila = new Array<boolean>(n).fill(false);
  const pila: number[] = [];
  let urm = 0, comps = 0;
  for (let s = 0; s < n; s++) {
    if (pus[s] || index[s] !== -1) continue;
    // Drumul DFS: nodul și cât din succesorii lui a parcurs.
    const drum: Array<{ v: number; i: number }> = [{ v: s, i: 0 }];
    index[s] = jos[s] = urm++;
    pila.push(s);
    pePila[s] = true;
    while (drum.length > 0) {
      const top = drum[drum.length - 1] as { v: number; i: number };
      const urmatori = dupa[top.v] as readonly number[];
      if (top.i < urmatori.length) {
        const w = urmatori[top.i++] as number;
        if (pus[w]) continue;
        if (index[w] === -1) {
          index[w] = jos[w] = urm++;
          pila.push(w);
          pePila[w] = true;
          drum.push({ v: w, i: 0 });
        } else if (pePila[w]) jos[top.v] = Math.min(jos[top.v] as number, index[w] as number);
        continue;
      }
      drum.pop();
      const parinte = drum[drum.length - 1];
      if (parinte) jos[parinte.v] = Math.min(jos[parinte.v] as number, jos[top.v] as number);
      if (jos[top.v] === index[top.v]) {
        for (;;) {
          const w = pila.pop() as number;
          pePila[w] = false;
          comp[w] = comps;
          if (w === top.v) break;
        }
        comps++;
      }
    }
  }
  return { comp, comps };
}

/**
 * Care dintre două mulțimi de foi stricate e mai bună (felia 28.9↑g-6): cea mai mică; la egalitate, cea ale cărei foi sunt mai jos
 * (foile de sus își păstrează ordinea), comparate crescător. Mulțimile vin sortate crescător.
 */
function maiBun(a: readonly number[], b: readonly number[]): boolean {
  if (a.length !== b.length) return a.length < b.length;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return (a[i] as number) > (b[i] as number);
  return false;
}

/**
 * Rândul la care se rupe un ciclu al ordinii globale (felia 28.9↑g-6), dintre cele nepuse (`pus`), toate cu cel puțin un rând
 * nepus înaintea lor, cu componenta lui (pe ea o termină ordinea, felia 28.9↑g-7): dintre componentele tare conexe fără alt rând
 * nepus înainte (sursele), rândul care strică cele mai puține foi noi (`foiMuchie` față de `stricate`) din afara celor `permise`
 * (mulțimea minimă găsită exact: toate foile ei se strică oricum, deci între ele câștigă cel apărut primul); fără ea, cel care
 * strică cele mai puține foi noi, la egalitate cel ale cărui foi stricate sunt mai jos, apoi cel apărut primul (indicele cel mai
 * mic).
 */
function rupeCiclul(
  n: number, pus: readonly boolean[], dupa: readonly (readonly number[])[], inainte: readonly (readonly number[])[],
  foiMuchie: (p: number, x: number) => readonly number[], stricate: ReadonlySet<number>, permise: ReadonlySet<number> | null,
): { readonly x: number; readonly comp: ReadonlySet<number> } {
  const { comp, comps } = componente(n, pus, dupa);
  // O componentă e sursă dacă niciun rând nepus din altă componentă nu stă înaintea ei.
  const sursa = new Array<boolean>(comps).fill(true);
  for (let x = 0; x < n; x++) {
    if (pus[x]) continue;
    for (const p of inainte[x] as readonly number[]) if (!pus[p] && comp[p] !== comp[x]) sursa[comp[x] as number] = false;
  }
  let ales = -1, afaraAles = 0, costAles: number[] = [];
  for (let x = 0; x < n; x++) {
    if (pus[x] || !sursa[comp[x] as number]) continue;
    const noi = new Set<number>();
    for (const p of inainte[x] as readonly number[]) if (!pus[p]) for (const k of foiMuchie(p, x)) if (!stricate.has(k)) noi.add(k);
    const cost = [...noi].sort((a, b) => a - b);
    // Cu mulțimea minimă știută, toate foile ei se strică oricum: între rupturile din ea, cel apărut primul.
    const afara = permise === null ? 0 : cost.filter((k) => !permise.has(k)).length;
    if (ales === -1 || afara < afaraAles || (afara === afaraAles && permise === null && maiBun(cost, costAles))) { ales = x; afaraAles = afara; costAles = cost; }
  }
  const c = comp[ales] as number;
  const rest = new Set<number>();
  for (let x = 0; x < n; x++) if (!pus[x] && comp[x] === c) rest.add(x);
  return { x: ales, comp: rest };
}

/** Câte foi implicate în cicluri caută `ordineGlobala` exact (toate submulțimile); peste, regula lacomă (felia 28.9↑g-7). */
export const FOI_CAUTARE_EXACTA = 8;

/**
 * Mulțimea minimă de foi a căror ordine trebuie stricată ca listele să încapă într-o ordine globală (felia 28.9↑g-7), dintre
 * foile `implicate` (cele cu o muchie într-un ciclu): toate submulțimile, crescător după mărime, prima fără ciclu în muchiile
 * rămase (o muchie rămâne cât o cere o foaie păstrată); la egalitate, cea cu foile mai jos (`maiBun`). Null dacă nu există.
 */
function foiMinime(
  n: number, implicate: readonly number[], muchii: ReadonlyMap<string, readonly number[]>,
): ReadonlySet<number> | null {
  const lista = [...muchii].map(([m, foi]) => { const [a, b] = m.split('>').map(Number) as [number, number]; return { a, b, foi }; });
  const faraCiclu = (stricate: ReadonlySet<number>): boolean => {
    const dupa = Array.from({ length: n }, (): number[] => []);
    const intrari = new Array<number>(n).fill(0);
    for (const e of lista) if (e.foi.some((k) => !stricate.has(k))) { (dupa[e.a] as number[]).push(e.b); intrari[e.b] = (intrari[e.b] as number) + 1; }
    const coada = intrari.flatMap((x, i) => (x === 0 ? [i] : []));
    let puse = 0;
    while (coada.length > 0) {
      const x = coada.pop() as number;
      puse++;
      for (const y of dupa[x] as number[]) { intrari[y] = (intrari[y] as number) - 1; if (intrari[y] === 0) coada.push(y); }
    }
    return puse === n;
  };
  let celMai: number[] | null = null;
  for (let masca = 1; masca < 1 << implicate.length; masca++) {
    const sub = implicate.filter((_, i) => (masca >> i) & 1).sort((a, b) => a - b);
    if (celMai !== null && sub.length > celMai.length) continue;
    if (celMai !== null && !maiBun(sub, celMai)) continue;
    if (faraCiclu(new Set(sub))) celMai = sub;
  }
  return celMai === null ? null : new Set(celMai);
}

/** Ultima ordine globală socotită (felia 28.9↑g-7): fereastra o cere la fiecare randare, pe aceleași liste. */
let ultima: { readonly cheie: string; readonly ordine: readonly string[]; readonly conflicte: ReadonlySet<number> } | null = null;

/**
 * Ordinea programelor cu „Toate foile” (felia 28.9↑g-5): rangurile sunt ale operației, deci ale piesei, iar o piesă comună are
 * același rang pe toate foile ei. Din listele foilor (cheile operațiilor, în ordinea arătată pe fiecare foaie, și ale pieselor
 * comune), o ordine globală în care fiecare foaie își păstrează ordinea listei: o sortare topologică peste toate foile, care,
 * între rândurile libere, îl ia întâi pe cel apărut primul în liste (foaie după foaie); fără piese comune, chiar listele puse cap
 * la cap, ca înainte. Când listele se bat cap în cap (o pereche de piese comune în ordini opuse pe două foi), ciclul se rupe
 * înăuntrul lui (felia 28.9↑g-6). Cu cel mult `FOI_CAUTARE_EXACTA` foi implicate în cicluri, se strică exact cele mai puține
 * foi (felia 28.9↑g-7: toate submulțimile; la egalitate, cele de mai jos); peste, rândul care strică cele mai puține foi noi, pe
 * rând (regula lacomă). După o ruptură, rândurile componentei rupte se termină înaintea altor rânduri libere (felia 28.9↑g-7),
 * ca o ordine nemutată să nu aducă un risc pe care ordinea automată nu-l are. Un rând care doar urmează după ciclu nu e tras
 * înainte. Foile care nu-și mai urmează lista ies în `conflicte`.
 */
export function ordineGlobala(
  foi: readonly (readonly string[])[], limitaExacta = FOI_CAUTARE_EXACTA,
): { readonly ordine: string[]; readonly conflicte: ReadonlySet<number> } {
  const cheie = `${String(limitaExacta)}\u0002${foi.map((f) => f.join('\u0001')).join('\u0002')}`;
  if (ultima?.cheie === cheie) return { ordine: [...ultima.ordine], conflicte: new Set(ultima.conflicte) };
  const prim = new Map<string, number>();
  for (const f of foi) for (const c of f) if (!prim.has(c)) prim.set(c, prim.size);
  const chei = [...prim.keys()];
  const dupa = chei.map((): number[] => []);
  const inainte = chei.map((): number[] => []);
  const intrari = chei.map(() => 0);
  // Foile fiecărei muchii (`a>b`): pe ele le strică un rând tras înaintea celui dinaintea lui.
  const muchii = new Map<string, number[]>();
  foi.forEach((f, k) => {
    for (let i = 1; i < f.length; i++) {
      const a = prim.get(f[i - 1] as string) as number, b = prim.get(f[i] as string) as number;
      if (a === b) continue;
      const m = `${String(a)}>${String(b)}`;
      const pe = muchii.get(m);
      if (pe) { if (!pe.includes(k)) pe.push(k); continue; }
      muchii.set(m, [k]);
      (dupa[a] as number[]).push(b);
      (inainte[b] as number[]).push(a);
      intrari[b] = (intrari[b] as number) + 1;
    }
  });
  // Foile implicate în cicluri: cu o muchie între două rânduri ale aceleiași componente tare conexe.
  const { comp } = componente(chei.length, chei.map(() => false), dupa);
  const implicate = new Set<number>();
  for (const [m, pe] of muchii) {
    const [a, b] = m.split('>').map(Number) as [number, number];
    if (comp[a] === comp[b]) for (const k of pe) implicate.add(k);
  }
  const permise = implicate.size > 0 && implicate.size <= limitaExacta
    ? foiMinime(chei.length, [...implicate].sort((x, y) => x - y), muchii) : null;
  // Rândurile libere (fără niciun rând înainte), într-o grămadă după locul primei apariții.
  const gramada: number[] = [];
  const urca = (x: number): void => {
    gramada.push(x);
    for (let i = gramada.length - 1; i > 0;) {
      const p = (i - 1) >> 1;
      if ((gramada[p] as number) <= (gramada[i] as number)) break;
      [gramada[p], gramada[i]] = [gramada[i] as number, gramada[p] as number];
      i = p;
    }
  };
  const scoate = (): number => {
    const v = gramada[0] as number, u = gramada.pop() as number;
    if (gramada.length > 0) {
      gramada[0] = u;
      for (let i = 0; ;) {
        const s = 2 * i + 1, d = s + 1;
        let m = i;
        if (s < gramada.length && (gramada[s] as number) < (gramada[m] as number)) m = s;
        if (d < gramada.length && (gramada[d] as number) < (gramada[m] as number)) m = d;
        if (m === i) break;
        [gramada[m], gramada[i]] = [gramada[i] as number, gramada[m] as number];
        i = m;
      }
    }
    return v;
  };
  intrari.forEach((n, x) => { if (n === 0) urca(x); });
  const pus = chei.map(() => false);
  const ordine: string[] = [];
  // Foile stricate de rupturile de până acum: o ruptură nouă care le strică iar nu costă nimic în plus.
  const stricate = new Set<number>();
  const foiMuchie = (p: number, y: number): readonly number[] => muchii.get(`${String(p)}>${String(y)}`) ?? [];
  const rupe = (pusAici: readonly boolean[]): { readonly x: number; readonly comp: ReadonlySet<number> } => {
    const r = rupeCiclul(chei.length, pusAici, dupa, inainte, foiMuchie, stricate, permise);
    for (const p of inainte[r.x] as number[]) if (!pus[p]) for (const k of foiMuchie(p, r.x)) stricate.add(k);
    return r;
  };
  // Componenta ruptă ultima oară: rândurile ei se termină înaintea altor rânduri libere.
  let activa: ReadonlySet<number> | null = null;
  while (ordine.length < chei.length) {
    while (gramada.length > 0 && pus[gramada[0] as number]) scoate();
    let x = -1;
    if (activa !== null) {
      for (const y of activa) if (!pus[y] && intrari[y] === 0 && (x === -1 || y < x)) x = y;
      if (x === -1 && [...activa].some((y) => !pus[y])) {
        const a: ReadonlySet<number> = activa;
        const r = rupe(pus.map((v, y) => v || !a.has(y)));
        x = r.x;
      }
      if (x === -1) activa = null;
    }
    if (x === -1) {
      if (gramada.length > 0) x = scoate();
      else {
        // Un ciclu: se rupe la un rând al unui ciclu fără alt rând nepus înaintea lui (o componentă tare conexă sursă).
        const r = rupe(pus);
        x = r.x;
        activa = r.comp;
      }
    }
    pus[x] = true;
    ordine.push(chei[x] as string);
    for (const y of dupa[x] as number[]) {
      intrari[y] = (intrari[y] as number) - 1;
      if (intrari[y] === 0 && !pus[y]) urca(y);
    }
  }
  const loc = new Map(ordine.map((c, i) => [c, i] as const));
  const conflicte = new Set<number>();
  foi.forEach((f, k) => { if (f.some((c, i) => i > 0 && (loc.get(c) as number) < (loc.get(f[i - 1] as string) as number))) conflicte.add(k); });
  ultima = { cheie, ordine: [...ordine], conflicte: new Set(conflicte) };
  return { ordine, conflicte };
}

/**
 * Riscurile ordinii omului cu „Toate foile” (felia 28.9↑g-5): pe fiecare foaie, pe ordinea ei reală de tăiere (lista ei,
 * inclusiv rândurile pieselor comune, pusă în ordinea globală, `ordineGlobala`), cu rândurile din interior socotite pe acea foaie
 * (`randuri(k)`), deci și față de piesele comune. Locurile spuse sunt cele din lista foii (și `alte`, crescător, felia 28.9↑g-6);
 * o foaie care nu-și poate urma lista primește și riscul `conflict`, cu ordinea în care se taie de fapt (`reala`). `ordine` e
 * ordinea globală: rangurile scrise la Exportă; `reale`, ordinea reală a fiecărei foi.
 */
export function riscuriToate(
  foi: readonly (readonly string[])[], randuri: (k: number) => ReadonlyMap<string, RandOrdine>,
): { readonly ordine: string[]; readonly riscuri: readonly (RiscOrdine & { readonly foaie: number })[]; readonly reale: readonly (readonly string[])[] } {
  const { ordine, conflicte } = ordineGlobala(foi);
  const loc = new Map(ordine.map((c, i) => [c, i] as const));
  const rez: (RiscOrdine & { readonly foaie: number })[] = [];
  const reale = foi.map((f, k) => {
    const reala = [...f].sort((x, y) => (loc.get(x) as number) - (loc.get(y) as number));
    const inLista = new Map(f.map((c, i) => [c, i + 1] as const));
    const inListaLoc = (l: number): number => inLista.get(reala[l - 1] as string) ?? l;
    if (conflicte.has(k)) rez.push({ fel: 'conflict', a: 0, b: 0, reala: reala.map((c) => inLista.get(c) as number), foaie: k });
    for (const r of riscuri(reala, randuri(k))) {
      rez.push({ fel: r.fel, a: inListaLoc(r.a), b: inListaLoc(r.b), ...(r.alte ? { alte: r.alte.map(inListaLoc).sort((x, y) => x - y) } : {}), foaie: k });
    }
    return reala;
  });
  return { ordine, riscuri: rez, reale };
}

/**
 * Listele foilor puse fiecare în ordinea globală (felia 28.9↑g-6), cu cheile afișate (un rând comun, cu foaia lui): ordinea în care
 * se taie de fapt fiecare foaie, cu rangurile din `ordineGlobala`. Pe liste care nu se bat cap în cap, chiar listele; altfel,
 * fiecare foaie se vede cum se taie, deci niciuna n-are conflict. De aici pornesc „A mea” și rangurile egale cu „Toate foile”.
 */
export function aliniatePeGlobal(foi: readonly (readonly string[])[]): string[][] {
  const { ordine } = ordineGlobala(foi.map((f) => f.map(cheieDeBaza)));
  const loc = new Map(ordine.map((c, i) => [c, i] as const));
  return foi.map((f) => [...f].sort((a, b) => (loc.get(cheieDeBaza(a)) as number) - (loc.get(cheieDeBaza(b)) as number)));
}
