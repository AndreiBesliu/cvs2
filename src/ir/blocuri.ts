/**
 * Blocul de tăieri (ADR 0324, felia 18.1↑h-11): un șir de mișcări `taiere` ținut compact, în două tablouri. Pentru orice
 * consumator, programul cu blocuri e programul desfăcut: fiecare bloc devine, în ordine, cele n tăieri ale lui, cu `la: { X, Y,
 * Z }` și avansul fiecăreia, iar indicele unei mișcări e cel din programul desfăcut.
 *
 * Felia 18.1↑h-11 aduce doar blocul și citirea lui: niciun CAM nu-l scrie încă (îl scrie relieful, în 18.1↑h-12). Consumatorii
 * grei desfac programul la intrare (`desfa` întoarce chiar programul dat, când n-are blocuri); felia 18.1↑h-13 îi face să
 * citească blocurile fără copii mari.
 */
import type { Miscare, Program } from './ir.ts';

export type BlocTaieri = Extract<Miscare, { tip: 'taieri' }>;

/** Câte tăieri are blocul (avansurile sunt câte una pe tăiere). */
export const taieriBloc = (b: BlocTaieri): number => b.avansuri.length;

/**
 * Blocul e întreg: 3 numere pe tăiere în `puncte`, câte un avans pe tăiere. Un bloc stricat nu se desface pe tăcute: dă eroare,
 * ca un program greșit din CAM.
 */
function verificaBloc(b: BlocTaieri): void {
  if (b.puncte.length !== 3 * b.avansuri.length) throw new Error(`bloc de tăieri stricat: ${b.puncte.length} numere pentru ${b.avansuri.length} avansuri`);
}

/** Câte mișcări are lista desfăcută. */
export function numarMiscari(miscari: readonly Miscare[]): number {
  let n = 0;
  for (const m of miscari) n += m.tip === 'taieri' ? taieriBloc(m) : 1;
  return n;
}

/** Lista are cel puțin un bloc. */
export function areBlocuri(miscari: readonly Miscare[]): boolean {
  for (const m of miscari) if (m.tip === 'taieri') return true;
  return false;
}

/** Tăierile unui bloc, ca mișcări `taiere`, în ordine. */
export function taierileBlocului(b: BlocTaieri): Miscare[] {
  verificaBloc(b);
  const { puncte, avansuri } = b, rez: Miscare[] = new Array(avansuri.length);
  for (let k = 0; k < avansuri.length; k++) {
    rez[k] = { tip: 'taiere', la: { X: puncte[3 * k]!, Y: puncte[3 * k + 1]!, Z: puncte[3 * k + 2]! }, avans: avansuri[k]! };
  }
  return rez;
}

/** Lista desfăcută: blocurile în tăierile lor. Fără blocuri, chiar lista dată. */
export function desfaMiscari(miscari: readonly Miscare[]): readonly Miscare[] {
  if (!areBlocuri(miscari)) return miscari;
  const rez: Miscare[] = [];
  for (const m of miscari) {
    if (m.tip !== 'taieri') { rez.push(m); continue; }
    for (const t of taierileBlocului(m)) rez.push(t);
  }
  return rez;
}

/** Programul desfăcut. Fără blocuri, chiar programul dat (același obiect: programele de azi nu se copiază). */
export function desfa(p: Program): Program {
  const miscari = desfaMiscari(p.miscari);
  return miscari === p.miscari ? p : { ...p, miscari };
}
