/**
 * Formele propuse de o extensie pentru desen (ADR 0166 §C), partea pură: serviciul `forme.propune(nume, date)` al lui
 * `HostApi`, cu permisiunea `forme`. Numele se curăță ca la descărcări (ADR 0129) și trebuie să fie un SVG, un DXF ori plasa
 * dublă a unei piese 3D (`.cvd`, ADR 0342, felia 3.Ct: fereastra „Vectori din model”); datele
 * (text, octeți sau `Blob`), cel mult cât un import (`PLAFON_IMPORT`, ADR 0035 §1), ajung ca fișier la `propune`: în
 * aplicație, fereastra Importă, deschisă pe Proiectare, cu „Propus de <extensie>”. Nimic nu intră în desen fără „Importă”.
 */
import type { PoartaUi } from '../app/lucrare.ts';
import { PLAFON_IMPORT } from '../io/svgCoduri.ts';
import { caBlob, numeCurat } from './descarcari.ts';
import type { RaspunsServiciu } from './stocare.ts';

/**
 * Tipurile de fișier pe care le poate propune o extensie: ce citește importul și scrie un program de desen, plus plasa dublă
 * a unei piese 3D (`cvd`, ADR 0342: „CVD1”, numărul triunghiurilor, apoi Float64 little-endian).
 */
export const TIPURI_FORME: readonly string[] = ['svg', 'dxf', 'cvd'];

const MIME_FORME: Readonly<Record<string, string>> = { svg: 'image/svg+xml', dxf: 'application/dxf', cvd: 'application/octet-stream' };

/**
 * Ce face aplicația cu fișierul propus: null dacă a deschis fereastra Importă, altfel codul refuzului (`ocupat`: alt import
 * e deschis; `doar-citire`: fila doar citește; `indisponibila`: aplicația nu e gata).
 */
export type PropuneForme = (fisier: File, de: string) => 'ocupat' | 'doar-citire' | 'indisponibila' | null;

/**
 * Ce dă carcasa gazdei extensiilor: ca `PropuneForme`, plus ușa porții (`usa`, ADR 0154, felia 3.Bu-9). Carcasa judecă
 * refuzurile pe loc, iar fereastra Importă (pe Proiectare) o deschide prin ușă: cât mașina se mișcă, fișierul așteaptă în banda
 * extensiilor, până la „Deschide Importul”.
 */
export type PropuneFormeCarcasa = (fisier: File, de: string, usa: PoartaUi) => ReturnType<PropuneForme>;

const refuz = (eroare: string): RaspunsServiciu => ({ ok: false, eroare: `forme:${eroare}` });

/** O cerere `forme.<metoda>`, cu permisiunile extensiei și numele ei; la `propune`, răspunsul e `deschis`. */
export function servesteFormele(permisiuni: readonly string[], numeExtensie: string, metoda: string, argumente: readonly unknown[],
  propune: PropuneForme): RaspunsServiciu {
  if (!permisiuni.includes('forme')) return refuz('permisiune');
  if (metoda !== 'propune') return refuz('necunoscut');
  const nume = numeCurat(argumente[0]);
  const tip = nume === null ? undefined : /\.([a-z0-9]+)$/i.exec(nume)?.[1]?.toLowerCase();
  if (nume === null || tip === undefined || !TIPURI_FORME.includes(tip)) return refuz('nume');
  const date = caBlob(argumente[1]);
  if (date === null) return refuz('date');
  if (date.size > PLAFON_IMPORT.octeti) return refuz('prea-mare');
  const r = propune(new File([date], nume, { type: MIME_FORME[tip] ?? 'application/octet-stream' }), numeExtensie);
  return r === null ? { ok: true, rezultat: 'deschis' } : refuz(r);
}
