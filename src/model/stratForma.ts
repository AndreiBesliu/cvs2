/**
 * Ținta stratului din formă (ADR 0325 §1, felia 19.1↑b): din instanțele alese pe foaie, relieful pe care se pune stratul și
 * vectorii care îi dau regiunea. Un singur element-relief printre ele (de oricâte ori ar fi ales); vectorii sunt celelalte
 * elemente cu contur ale acelorași instanțe, numărate închise și deschise (doar cele închise fac regiunea, par-impar). Pur:
 * panoul îl întreabă la fiecare randare, fără lume (doar arborii pieselor).
 *
 * Relieful din text (ADR 0325 §3, felia 19.1↑e): printre vectori, piesele-text (blocul de text pe rădăcină, ADR 0105 §4),
 * numărate, cu cele cu un font cu o singură linie (trăsături deschise, ADR 0140), care n-au regiune. Blocul nu se judecă aici
 * (schema lui ar aduce valibot în panou): ce contează sunt contururile, scrise în piesă ca la orice import.
 */
import { faraContur, type Document, type Foaie, type FormaRelief, type Nod, type Piesa } from './document.ts';

export type TintaStratForma =
  | { readonly fel: 'fara-relief' }
  | { readonly fel: 'mai-multe-reliefuri' }
  | {
    readonly fel: 'relief';
    readonly instanta: string; readonly nod: string; readonly forma: FormaRelief;
    /** Vectorii aleși alături: contururile închise (regiunea) și cele deschise (sărite). */
    readonly inchise: number; readonly deschise: number;
    /**
     * Căile alese alături (ghidurile anvelopei, vectorul lipirii, ADR 0382): instanțele, afară de cea a reliefului, cu exact un
     * element cu contur (numărate ca `caiAlese`, felia 22.B↑-7: un model 3D nu e o cale, iar un text cu mai multe litere nici el).
     */
    readonly cai: number;
    /** Instanțele-text alese alături; dintre ele, cele cu un font cu o singură linie; textul, când e unul singur. */
    readonly texte: number; readonly linie: number; readonly numeText: string | null;
  };

/** Textul unei piese-text (conținutul blocului de pe rădăcină, rândurile într-unul), sau null dacă piesa nu e text. */
function textPiesei(p: Piesa): string | null {
  const r = p.radacina;
  if (r.tip !== 'grup') return null;
  const b = r['text'];
  if (typeof b !== 'object' || b === null) return null;
  const c = (b as Record<string, unknown>)['continut'];
  return typeof c === 'string' ? c.replace(/\s+/g, ' ').trim() : '';
}

/** Piesa are un contur deschis (o trăsătură a unui font cu o singură linie, la o piesă-text)? */
function areDeschise(n: Nod): boolean {
  return n.tip === 'grup' ? n.copii.some(areDeschise) : n.forma.tip === 'cale' && !n.forma.inchis;
}

/** Relieful și vectorii instanțelor `alese` de pe foaia `foaie`. */
export function tintaStratForma(doc: Document, foaie: Foaie | undefined, alese: readonly string[]): TintaStratForma {
  const ale = new Set(alese), piese = new Map(doc.piese.map((p) => [p.id, p]));
  const reliefuri: Array<{ readonly instanta: string; readonly nod: string; readonly forma: FormaRelief }> = [];
  const nume: string[] = [];
  let inchise = 0, deschise = 0, texte = 0, linie = 0, cuContur = 0;
  /** Instanțele alese cu exact un element cu contur (candidatele căilor, `cai`). */
  const oCale: string[] = [];
  const umbla = (instanta: string, n: Nod): void => {
    if (n.tip === 'grup') { for (const c of n.copii) umbla(instanta, c); return; }
    const f = n.forma;
    if (f.tip === 'relief') reliefuri.push({ instanta, nod: n.id, forma: f });
    else if (f.tip === 'cale' && !f.inchis) deschise++;
    else inchise++;
    if (!faraContur(f)) cuContur++;
  };
  for (const i of foaie?.instante ?? []) {
    const p = ale.has(i.id) ? piese.get(i.piesa) : undefined;
    if (!p) continue;
    cuContur = 0;
    umbla(i.id, p.radacina);
    if (cuContur === 1) oCale.push(i.id);
    const t = textPiesei(p);
    if (t !== null) { texte++; nume.push(t); if (areDeschise(p.radacina)) linie++; }
  }
  if (reliefuri.length === 0) return { fel: 'fara-relief' };
  if (reliefuri.length > 1) return { fel: 'mai-multe-reliefuri' };
  const r = reliefuri[0]!;
  const cai = oCale.filter((id) => id !== r.instanta).length;
  return { fel: 'relief', instanta: r.instanta, nod: r.nod, forma: r.forma, inchise, deschise, cai, texte, linie, numeText: texte === 1 ? nume[0]! : null };
}

export type ReliefPentruText =
  | { readonly fel: 'ok'; readonly relief: string }
  | { readonly fel: 'nu-e-text' }
  | { readonly fel: 'linie' }
  | { readonly fel: 'fara-relief' }
  | { readonly fel: 'mai-multe-reliefuri'; readonly n: number };

/** Piesa are un element-relief? */
function areRelief(n: Nod): boolean {
  return n.tip === 'grup' ? n.copii.some(areRelief) : n.forma.tip === 'relief';
}

/**
 * Relieful pe care unealta Text pune „Relief din text” (ADR 0325 §3) pentru textul instanței `instanta`: singura instanță cu
 * relief a foii. Altfel, de ce nu: instanța nu e un text, textul are un font cu o singură linie, foaia n-are relief, sau are
 * mai multe (atunci omul alege textul și relieful cu Shift, iar „Relief din text” stă în panoul Proprietăți).
 */
export function reliefPentruText(doc: Document, foaie: Foaie | undefined, instanta: string): ReliefPentruText {
  const piese = new Map(doc.piese.map((p) => [p.id, p])), inst = foaie?.instante ?? [];
  const i = inst.find((x) => x.id === instanta), p = i ? piese.get(i.piesa) : undefined;
  if (!p || textPiesei(p) === null) return { fel: 'nu-e-text' };
  if (areDeschise(p.radacina)) return { fel: 'linie' };
  const cuRelief = inst.filter((x) => { const q = piese.get(x.piesa); return q !== undefined && areRelief(q.radacina); });
  if (cuRelief.length === 0) return { fel: 'fara-relief' };
  if (cuRelief.length > 1) return { fel: 'mai-multe-reliefuri', n: cuRelief.length };
  return { fel: 'ok', relief: cuRelief[0]!.id };
}
