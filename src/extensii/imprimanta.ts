/**
 * Piesele trimise de o extensie la imprimantă (ADR 0342, felia 3.Cu-2), partea pură: serviciul `imprimanta.trimite(piese)` al
 * lui `HostApi`, cu permisiunea `imprimanta`. Fiecare piesă are numele de pe ecranul extensiei (cel mult 80 de caractere), câte
 * bucăți (1–50) și plasa ei `.cvd` (octeți sau `Blob`, ADR 0342: „CVD1”, numărul triunghiurilor, Float64 little-endian); cel
 * mult 50 de piese și 64 MB în total. Aplicația deschide fereastra Imprimanta, cu „Din Easy 3Draw” pe ele: extensia nu vede
 * imprimanta, iar nimic nu pleacă la imprimantă fără om. O extensie oprită între timp (`oprita`, pus de cadru) nu mai deschide
 * nimic: cererea se termină „renunțat”, înainte și după citirea plaselor (a cincea recenzie a lui 3.Bu, felia 3.Bu-6).
 */
import type { PoartaUi } from '../app/lucrare.ts';
import { citesteCvd } from '../model3d/cvd.ts';
import { caBlob } from './descarcari.ts';
import type { RaspunsServiciu } from './stocare.ts';

/** O piesă primită: numele, câte bucăți și plasa în dublă precizie (mm). */
export type PiesaTrimisa = { readonly nume: string; readonly bucati: number; readonly plasa: Float64Array<ArrayBuffer> };

/**
 * Ce face aplicația cu piesele: null dacă a deschis fereastra Imprimanta cu ele, altfel codul refuzului (`ocupat`: un dialog
 * al imprimantei e deschis; `indisponibila`: aplicația nu e gata).
 */
export type TrimiteImprimanta = (piese: readonly PiesaTrimisa[], de: string) => 'ocupat' | 'indisponibila' | null;

/**
 * Ce dă carcasa gazdei extensiilor: ca `TrimiteImprimanta`, plus ușa porții (`usa`, ADR 0154, felia 3.Bu-9). Carcasa judecă
 * refuzurile pe loc, iar schimbarea ferestrei (fereastra Imprimanta, cu „Din Easy 3Draw” pe piese) o face prin ușă: cât mașina se
 * mișcă, piesele așteaptă în banda extensiilor, până la „Deschide Imprimanta”. Extensia primește `deschis` și atunci: piesele au
 * ajuns la aplicație.
 */
export type TrimiteImprimantaCarcasa = (piese: readonly PiesaTrimisa[], de: string, usa: PoartaUi) => ReturnType<TrimiteImprimanta>;

export const LIMITE_IMPRIMANTA = { piese: 50, bucati: 50, nume: 80, octeti: 64 * 1024 * 1024 } as const;

const refuz = (eroare: string): RaspunsServiciu => ({ ok: false, eroare: `imprimanta:${eroare}` });

/**
 * O cerere `imprimanta.<metoda>`, cu permisiunile extensiei și numele ei; la `trimite`, răspunsul e `deschis`. `oprita` spune
 * dacă extensia s-a oprit (cadrul scos) cât cererea era pe drum: atunci aplicația nu mai primește piesele.
 */
export async function servesteImprimanta(permisiuni: readonly string[], numeExtensie: string, metoda: string, argumente: readonly unknown[],
  trimite: TrimiteImprimanta, oprita: () => boolean = () => false): Promise<RaspunsServiciu> {
  if (!permisiuni.includes('imprimanta')) return refuz('permisiune');
  if (metoda !== 'trimite') return refuz('necunoscut');
  const lista = argumente[0];
  if (!Array.isArray(lista) || lista.length === 0) return refuz('date');
  if (lista.length > LIMITE_IMPRIMANTA.piese) return refuz('prea-mare');
  const intrari: { nume: string; bucati: number; date: Blob }[] = [];
  let octeti = 0;
  for (const x of lista as unknown[]) {
    if (x === null || typeof x !== 'object') return refuz('date');
    const { nume, bucati, date } = x as Record<string, unknown>;
    const n = typeof nume === 'string' ? nume.trim() : '';
    if (n.length === 0 || n.length > LIMITE_IMPRIMANTA.nume) return refuz('date');
    if (typeof bucati !== 'number' || !Number.isInteger(bucati) || bucati < 1 || bucati > LIMITE_IMPRIMANTA.bucati) return refuz('date');
    const b = typeof date === 'string' ? null : caBlob(date);
    if (b === null) return refuz('date');
    octeti += b.size;
    if (octeti > LIMITE_IMPRIMANTA.octeti) return refuz('prea-mare');
    intrari.push({ nume: n, bucati, date: b });
  }
  // Extensia oprită înaintea cererii sau cât se citeau plasele (fiecare citire așteaptă): fereastra Imprimanta nu se mai
  // deschide după închiderea ei. Aplicația le primește sincron, deci după ultima verificare nu mai rămâne nicio așteptare.
  if (oprita()) return refuz('renuntat');
  const piese: PiesaTrimisa[] = [];
  for (const x of intrari) {
    const c = citesteCvd(new Uint8Array(await x.date.arrayBuffer()));
    if (!c.ok) return refuz(c.motiv === 'prea-mare' ? 'prea-mare' : 'date');
    piese.push({ nume: x.nume, bucati: x.bucati, plasa: c.T });
  }
  if (oprita()) return refuz('renuntat');
  const r = trimite(piese, numeExtensie);
  return r === null ? { ok: true, rezultat: 'deschis' } : refuz(r);
}
