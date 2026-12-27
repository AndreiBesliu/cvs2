/**
 * Piesele trimise de o extensie la imprimantă (ADR 0342, felia 3.Cu-2), partea pură: serviciul `imprimanta.trimite(piese)` al
 * lui `HostApi`, cu permisiunea `imprimanta`. Fiecare piesă are numele de pe ecranul extensiei (cel mult 80 de caractere), câte
 * bucăți (1–50) și plasa ei `.cvd` (octeți sau `Blob`, ADR 0342: „CVD1”, numărul triunghiurilor, Float64 little-endian); cel
 * mult 50 de piese și 64 MB în total. Aplicația deschide fereastra Imprimanta, cu „Din Easy 3Draw” pe ele: extensia nu vede
 * imprimanta, iar nimic nu pleacă la imprimantă fără om. O extensie oprită între timp (`oprita`, pus de cadru) nu mai deschide
 * nimic (a cincea recenzie a lui 3.Bu, felia 3.Bu-6).
 *
 * Poarta întâi, citirea după (felia 3.Bu-13): înaintea ușii se judecă doar antetul fiecărei plase (opt octeți: formatul, numărul
 * triunghiurilor față de mărime); plasele întregi (~260 ms pe firul principal la 64 MB) se citesc abia când ușa se deschide (pe
 * loc cu mașina oprită, ori la clicul omului în bandă). O singură citire în curs pe extensie (`ocupat`), ca la `masina.incarca`.
 */
import type { PoartaUi } from '../app/lucrare.ts';
import { citesteCvd } from '../model3d/cvd.ts';
import { TRIUNGHIURI_MAXIME } from '../model3d/retea.ts';
import { caBlob } from './descarcari.ts';
import type { RaspunsServiciu } from './stocare.ts';

/** O piesă primită: numele, câte bucăți și plasa în dublă precizie (mm). */
export type PiesaTrimisa = { readonly nume: string; readonly bucati: number; readonly plasa: Float64Array<ArrayBuffer> };

/**
 * Citirea plaselor, abia când e nevoie de ele (după ușă): piesele, ori null (extensia s-a oprit între timp, sau o plasă are un
 * număr nefinit).
 */
export type CitirePiese = () => Promise<readonly PiesaTrimisa[] | null>;

/**
 * Ce face aplicația cu piesele: null dacă le-a primit (fereastra Imprimanta se deschide după citire), altfel codul refuzului
 * (`ocupat`: un dialog al imprimantei e deschis; `indisponibila`: aplicația nu e gata).
 */
export type TrimiteImprimanta = (piese: CitirePiese, de: string) => 'ocupat' | 'indisponibila' | null;

/**
 * Ce dă carcasa gazdei extensiilor: ca `TrimiteImprimanta`, plus ușa porții (`usa`, ADR 0154, felia 3.Bu-9). Carcasa judecă
 * refuzurile pe loc, iar citirea plaselor și schimbarea ferestrei (fereastra Imprimanta, cu „Din Easy 3Draw” pe piese) le face
 * prin ușă: cât mașina se mișcă, piesele așteaptă în banda extensiilor, până la „Deschide Imprimanta”. Extensia primește
 * `deschis` și atunci: piesele au ajuns la aplicație.
 */
export type TrimiteImprimantaCarcasa = (piese: CitirePiese, de: string, usa: PoartaUi) => ReturnType<TrimiteImprimanta>;

export const LIMITE_IMPRIMANTA = { piese: 50, bucati: 50, nume: 80, octeti: 64 * 1024 * 1024 } as const;

const refuz = (eroare: string): RaspunsServiciu => ({ ok: false, eroare: `imprimanta:${eroare}` });

/** Extensiile (după id) care își citesc acum plasele: câte o citire pe extensie (felia 3.Bu-13). */
const citesc = new Set<string>();

/** Antetul unei plase (opt octeți), judecat înaintea ușii; null dacă e bun, altfel motivul. */
async function antet(b: Blob): Promise<'date' | 'prea-mare' | null> {
  const o = new Uint8Array(await b.slice(0, 8).arrayBuffer());
  if (o.length < 8 || o[0] !== 0x43 || o[1] !== 0x56 || o[2] !== 0x44 || o[3] !== 0x31) return 'date';
  const n = new DataView(o.buffer, o.byteOffset, 8).getUint32(4, true);
  if (b.size !== 8 + 72 * n || n === 0) return 'date';
  if (n > TRIUNGHIURI_MAXIME) return 'prea-mare';
  return null;
}

/**
 * O cerere `imprimanta.<metoda>`, cu permisiunile extensiei și numele ei; la `trimite`, răspunsul e `deschis`. `oprita` spune
 * dacă extensia s-a oprit (cadrul scos) cât cererea era pe drum: atunci aplicația nu mai primește piesele.
 */
export async function servesteImprimanta(permisiuni: readonly string[], numeExtensie: string, metoda: string, argumente: readonly unknown[],
  trimite: TrimiteImprimanta, oprita: () => boolean = () => false, id = numeExtensie): Promise<RaspunsServiciu> {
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
  if (oprita()) return refuz('renuntat');
  if (citesc.has(id)) return refuz('ocupat');
  for (const x of intrari) {
    const m = await antet(x.date);
    if (m !== null) return refuz(m);
  }
  // Extensia oprită cât se citeau antetele: aplicația nu mai primește nimic.
  if (oprita()) return refuz('renuntat');
  if (citesc.has(id)) return refuz('ocupat');
  // Plasele întregi, abia după ușă; o extensie oprită înaintea sau în timpul citirii nu mai deschide fereastra Imprimanta.
  const citeste: CitirePiese = async () => {
    if (oprita() || citesc.has(id)) return null;
    citesc.add(id);
    try {
      const piese: PiesaTrimisa[] = [];
      for (const x of intrari) {
        const c = citesteCvd(new Uint8Array(await x.date.arrayBuffer()));
        if (!c.ok) return null;
        piese.push({ nume: x.nume, bucati: x.bucati, plasa: c.T });
      }
      return oprita() ? null : piese;
    } finally {
      citesc.delete(id);
    }
  };
  const r = trimite(citeste, numeExtensie);
  return r === null ? { ok: true, rezultat: 'deschis' } : refuz(r);
}
