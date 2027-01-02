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
import { caBlob } from './descarcari.ts';
import type { RaspunsServiciu } from './stocare.ts';

/** O piesă primită: numele, câte bucăți și plasa în dublă precizie (mm). */
export type PiesaTrimisa = { readonly nume: string; readonly bucati: number; readonly plasa: Float64Array<ArrayBuffer> };

/**
 * Citirea plaselor, abia când e nevoie de ele (după ușă): piesele; `stricate` (o plasă cu un număr nefinit, ori care nu se mai
 * poate citi); null (extensia s-a oprit între timp, ori cererea a plecat din bandă). `intre` (felia 3.Bu-14): între citirea
 * octeților (asincronă) și verificarea lor (sincronă, ~260 ms la 64 MB), poarta se întreabă din nou; `mergi` face verificarea pe
 * loc, în pasul porții, și dă piesele, deci cine arată fereastra o face în același pas. `elibereaza`: locul extensiei (o citire în
 * curs), lăsat cât cererea așteaptă în bandă, ca o cerere nouă a ei s-o înlocuiască acolo.
 */
export type CitirePiese = (intre?: (mergi: (da: boolean) => readonly PiesaTrimisa[] | 'stricate' | null, elibereaza: () => void) => void)
  => Promise<readonly PiesaTrimisa[] | 'stricate' | null>;

/**
 * Ce face aplicația cu piesele: null dacă le-a primit (fereastra Imprimanta se deschide după citire), altfel codul refuzului
 * (`ocupat`: un dialog al imprimantei e deschis; `indisponibila`: aplicația nu e gata).
 */
export type TrimiteImprimanta = (piese: CitirePiese, de: string) => 'ocupat' | 'indisponibila' | null;

/**
 * Ce dă carcasa pentru piesele trimise (felia 3.Bu-14): doar starea ei și fereastra; ușa porții, citirea și pașii de după ele
 * sunt ale cadrului (`laImprimanta`), deci nimic din ele în pornire. null: aplicația nu e gata (`indisponibila`).
 */
export type ImprimantaCarcasa = {
  /** Un dialog e deschis (fereastra Importă, cu fișierele ei în coadă, ori un dialog modal): piesele așteaptă în bandă. */
  readonly ocupata: () => boolean;
  /** Fereastra Imprimanta, cu „Din Easy 3Draw” pe piese (o trimitere nouă îl redeschide pe ea). */
  readonly arata: (piese: readonly PiesaTrimisa[], de: string) => void;
} | null;

export const LIMITE_IMPRIMANTA = { piese: 50, bucati: 50, nume: 80, octeti: 64 * 1024 * 1024 } as const;

const refuz = (eroare: string): RaspunsServiciu => ({ ok: false, eroare: `imprimanta:${eroare}` });

/** Extensiile (după id) care își citesc acum plasele: câte o citire pe extensie (felia 3.Bu-13). */
const citesc = new Set<string>();

/**
 * Antetul unei plase (opt octeți), judecat înaintea ușii; null dacă e bun, altfel motivul. Numărul triunghiurilor nu trece de
 * plafonul rețelelor: cei 64 MB ai cererii țin cel mult 932 067 (proba o cere, față de `TRIUNGHIURI_MAXIME`).
 */
async function antet(b: Blob): Promise<'date' | null> {
  const o = new Uint8Array(await b.slice(0, 8).arrayBuffer());
  if (o.length < 8 || o[0] !== 0x43 || o[1] !== 0x56 || o[2] !== 0x44 || o[3] !== 0x31) return 'date';
  const n = new DataView(o.buffer, o.byteOffset, 8).getUint32(4, true);
  if (b.size !== 8 + 72 * n || n === 0) return 'date';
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
  // Plasele întregi, abia după ușă; o extensie oprită înaintea sau în timpul citirii nu mai deschide fereastra Imprimanta. O plasă
  // care nu se mai poate citi (un Blob închis) e `stricate`, nu o respingere netratată.
  const citeste: CitirePiese = async (intre = (mergi) => { mergi(true); }) => {
    if (oprita() || citesc.has(id)) return null;
    citesc.add(id);
    let tine = true;
    const elibereaza = (): void => { if (tine) { tine = false; citesc.delete(id); } };
    try {
      const brute: Uint8Array[] = [];
      for (const x of intrari) {
        const o = await x.date.arrayBuffer().catch(() => null);
        if (o === null) return 'stricate';
        brute.push(new Uint8Array(o));
      }
      if (oprita()) return null;
      return await new Promise<readonly PiesaTrimisa[] | 'stricate' | null>((gata) => {
        intre((da) => {
          const r = !da || oprita() ? null : verifica(brute);
          gata(r);
          return r;
        }, elibereaza);
      });
    } finally {
      elibereaza();
    }
  };
  /** Plasele citite, verificate (sincron): piesele, ori `stricate` la prima plasă cu un număr nefinit. */
  const verifica = (brute: readonly Uint8Array[]): readonly PiesaTrimisa[] | 'stricate' => {
    const piese: PiesaTrimisa[] = [];
    for (const [k, x] of intrari.entries()) {
      const c = citesteCvd(brute[k]!);
      if (!c.ok) return 'stricate';
      piese.push({ nume: x.nume, bucati: x.bucati, plasa: c.T });
    }
    return piese;
  };
  const r = trimite(citeste, numeExtensie);
  return r === null ? { ok: true, rezultat: 'deschis' } : refuz(r);
}

/**
 * Piesele trimise, de la ușă la fereastră (felia 3.Bu-14): ușa porții (cât mașina se mișcă, ori cât un dialog e deschis, piesele
 * așteaptă în bandă), citirea plaselor după ea, apoi fereastra Imprimanta. După fiecare așteptare (citirea octeților, verificarea)
 * pasul următor trece iar prin ușă (`deOm` din `PoartaUi`): deschisă pe loc ori de un clic dat cu mașina oprită (felia 3.Bu-15),
 * cu mașina pornită între timp ori cu un dialog deschis între timp, piesele se repun în bandă; deschisă de un clic dat cu mașina
 * în mișcare, merg mai departe. Plasele stricate, găsite abia după ușă, se spun omului în bandă (`stricate`): extensia primise
 * deja `deschis`.
 */
export function laImprimanta(c: ImprimantaCarcasa, usa: PoartaUi, stricate: () => void): TrimiteImprimanta {
  return (piese, de) => {
    if (c === null) return 'indisponibila';
    const arata = (citite: readonly PiesaTrimisa[]): void => {
      // Un dialog deschis între timp (ori chiar la clicul din bandă): piesele rămân în bandă, nu se pierd.
      if (c.ocupata()) { usa(() => { arata(citite); }, undefined, true); return; }
      c.arata(citite, de);
    };
    usa((deOm) => {
      let inPas = false;
      void piese((mergi, elibereaza) => {
        inPas = true;
        let peLoc = false;
        usa(() => {
          peLoc = true;
          const citite = mergi(true);
          if (citite === 'stricate') stricate();
          else if (citite !== null) arata(citite);
        }, () => { mergi(false); }, c.ocupata(), deOm);
        if (!peLoc) elibereaza();
      }).then((r) => { if (!inPas && r === 'stricate') stricate(); }, () => { stricate(); });
    }, undefined, c.ocupata());
    return null;
  };
}
