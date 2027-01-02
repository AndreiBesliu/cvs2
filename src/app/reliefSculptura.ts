/**
 * Sculptura pe relief (ADR 0381 §4–§5), adusă de modul pânzei: straturile reliefului citite din bază (un strat din formă lipsă,
 * refăcut din rețetă), compusul tușei văzute și tușa aplicată în workerul reliefului, cu octeții doar ai dalelor citite de tușă;
 * dalele noi și harta se păstrează în bază, iar forma nouă a reliefului îl are pe stratul ales copt (ori stratul nou de
 * sculptură, deasupra).
 */
import { reliefInBazin } from '../jobs/bazinRelief.ts';
import type { StratDeDesenat } from '../jobs/calculRelief.ts';
import type { FormaRelief, ModRelief } from '../model/document.ts';
import { cuStratCopt, cuStratNou, idStratNou } from '../model/straturiRelief.ts';
import { hartaDinText, type Harta } from '../relief/harta.ts';
import { compune } from '../relief/compunere.ts';
import { citireDale, golCaZero, type TusaDate } from '../relief/sculptura.ts';
import { citesteSauReface } from './reliefReteta.ts';
import { pastreazaStrat } from './reliefStocare.ts';
import type { Compus, StratVazut } from './sculpturaDesen.ts';

/** Un strat citit pentru sculptură: harta, octeții dalelor (după amprentă) și citirea lui dală cu dală. */
export type StratLucru = {
  readonly id: string; readonly mod: ModRelief;
  readonly text: string; readonly harta: Harta; readonly amprenta: string;
  readonly octeti: Readonly<Record<string, Uint8Array<ArrayBuffer>>>;
  readonly dala: (k: number) => Float32Array;
};

/** Stratul citit din harta și octeții lui. */
export function stratLucru(id: string, mod: ModRelief, text: string, amprenta: string, octeti: Readonly<Record<string, Uint8Array<ArrayBuffer>>>): StratLucru | null {
  const harta = hartaDinText(text);
  if (!harta) return null;
  return { id, mod, text, harta, amprenta, octeti, dala: citireDale(harta, (a) => octeti[a]).dala };
}

/**
 * Straturile reliefului de care are nevoie modul: cele vizibile și cel ales (și ascuns), după id; null dacă unul lipsește din
 * browser (și nu se poate reface din rețetă).
 */
export async function citesteStraturi(f: FormaRelief, idTinta: string | null): Promise<Map<string, StratLucru> | null> {
  const m = new Map<string, StratLucru>();
  for (const s of f.straturi) {
    if (!s.vizibil && s.id !== idTinta) continue;
    const st = await citesteSauReface(f, s);
    const l = st ? stratLucru(s.id, s.mod, st.text, s.dale, st.octeti) : null;
    if (!l) return null;
    m.set(s.id, l);
  }
  return m;
}

/** O dală goală, comună (un strat vizibil care lipsește din `straturi` se citește așa, fără o dală nouă la fiecare celulă). */
const DALA_GOALA = new Float32Array(65_536).fill(NaN);
const gol = (): Float32Array => DALA_GOALA;

/**
 * Compusul tușei văzute: straturile vizibile ale formei, în ordine, cu stratul ales (sau cel nou de sculptură, deasupra, care
 * adună) citit din `valoare`; un strat vizibil care lipsește din `straturi` se citește gol.
 */
export function compusTusa(f: FormaRelief, straturi: ReadonlyMap<string, StratLucru>, idTinta: string | null, valoare: (i: number, j: number) => number): Compus {
  const vazute: StratVazut[] = [];
  let tinta = -1;
  for (const s of f.straturi) {
    if (!s.vizibil) continue;
    if (s.id === idTinta) tinta = vazute.length;
    vazute.push({ mod: s.mod, dala: straturi.get(s.id)?.dala ?? gol });
  }
  if (idTinta === null) { tinta = vazute.length; vazute.push({ mod: 'aduna', dala: gol }); }
  return { nx: f.nx, ny: f.ny, celula: f.celula, straturi: vazute, tinta, valoare, ...(f.felie ? { felie: f.felie } : {}) };
}

/**
 * Compusul straturilor vizibile de sub stratul ales, pe dala k (ștergerea spre dedesubt pe un mod care nu adună, ADR 0381 §2),
 * ca în worker: de la planul zero, de jos în sus.
 */
export function subDala(f: FormaRelief, straturi: ReadonlyMap<string, StratLucru>, idTinta: string | null): (k: number) => Float32Array {
  const sub: StratLucru[] = [];
  for (const s of f.straturi) {
    if (s.id === idTinta) break;
    const l = s.vizibil ? straturi.get(s.id) : undefined;
    if (l) sub.push(l);
  }
  return (k) => compune(65_536, sub.map((l) => ({ mod: l.mod, vizibil: true, valori: l.dala(k) })));
}

/** Octeții unui strat doar pentru dalele date (cele citite de tușă), ca workerul să nu primească tot stratul. */
export function octetiPentru(s: StratLucru, dale: ReadonlySet<number>): Record<string, Uint8Array<ArrayBuffer>> {
  const out: Record<string, Uint8Array<ArrayBuffer>> = {};
  for (const k of dale) {
    const e = s.harta.dale[k];
    const o = typeof e === 'string' ? s.octeti[e] : undefined;
    if (typeof e === 'string' && o) out[e] = o;
  }
  return out;
}

/** Ștergerea spre dedesubt pe un strat care nu adună și nu înmulțește cere compusul de sub el (ADR 0381 §2). */
export function cereSub(d: TusaDate): boolean {
  return d.pensula.fel === 'sterge' && d.pensula.spre === 'dedesubt' && !golCaZero(d.mod) && d.mod !== 'inmulteste';
}

export type TusaAplicata =
  | { readonly ok: true; readonly strat: StratLucru | null }
  | { readonly ok: false; readonly fel: 'refuz' | 'lipsa' | 'eroare'; readonly motiv?: string };

/**
 * Tușa aplicată în workerul reliefului (ADR 0381 §5), pe stratul `idTinta` (null: unul nou, gol), cu dalele citite de tușa
 * văzută: stratul nou (harta și octeții, păstrați în bază), sau null dacă tușa n-a schimbat nicio dală.
 */
export async function aplicaTusa(
  f: FormaRelief, straturi: ReadonlyMap<string, StratLucru>, idTinta: string | null, d: TusaDate,
  citite: ReadonlySet<number>, cititeSub: ReadonlySet<number>,
): Promise<TusaAplicata> {
  const t = idTinta === null ? null : straturi.get(idTinta);
  if (t === undefined) return { ok: false, fel: 'lipsa' };
  const sub: StratDeDesenat[] = [];
  if (idTinta !== null && cereSub(d)) {
    for (const s of f.straturi) {
      if (s.id === idTinta) break;
      if (!s.vizibil) continue;
      const l = straturi.get(s.id);
      if (!l) return { ok: false, fel: 'lipsa' };
      sub.push({ mod: l.mod, vizibil: true, harta: l.text, octeti: octetiPentru(l, cititeSub) });
    }
  }
  const r = await reliefInBazin({
    tip: 'sculptura', nx: f.nx, ny: f.ny, celula: f.celula,
    strat: t ? { mod: t.mod, vizibil: true, harta: t.text, octeti: octetiPentru(t, citite) } : null, straturi: sub, tusa: d,
  });
  if (!r.ok) return { ok: false, fel: r.cod === 'sculptura' ? 'refuz' : r.cod === 'dale-lipsa' ? 'lipsa' : 'eroare', motiv: r.detaliu ?? r.cod };
  if (r.tip !== 'strat') return { ok: false, fel: 'eroare', motiv: r.tip };
  // Nicio dală schimbată (și o hartă egală cu cea de dinainte, oricum ar fi ajuns): nimic de pus, nimic de scris în bază.
  if (r.schimbate.length === 0 || (t !== null && r.amprenta === t.amprenta)) return { ok: true, strat: null };
  await pastreazaStrat({ text: r.harta, amprenta: r.amprenta }, r.octeti);
  const octeti = { ...(t?.octeti ?? {}), ...r.octeti };
  const l = stratLucru(idTinta ?? '', t?.mod ?? 'aduna', r.harta, r.amprenta, octeti);
  return l ? { ok: true, strat: l } : { ok: false, fel: 'eroare', motiv: 'harta' };
}

/**
 * Forma reliefului după tușă: stratul ales copt, cu harta nouă (fără rețetă), ori, pentru un strat nou, stratul „Sculptură”
 * deasupra, care adună; null dacă stratul ales s-a schimbat între timp (altă hartă decât `baza`) ori nu mai încape un strat.
 */
export function formaDupaTusa(f: FormaRelief, idTinta: string | null, baza: string | null, amprenta: string, nume: string): { readonly forma: FormaRelief; readonly id: string } | null {
  if (idTinta === null) {
    const forma = cuStratNou(f, { dale: amprenta, nume, mod: 'aduna' });
    return forma ? { forma, id: idStratNou(f) } : null;
  }
  const s = f.straturi.find((x) => x.id === idTinta);
  if (!s || s.dale !== baza) return null;
  const forma = cuStratCopt(f, idTinta, amprenta);
  return forma ? { forma, id: idTinta } : null;
}
