import type { Document, Instanta, Piesa } from './document.ts';
import { copieArbore, idNou } from './copii.ts';
import { jsonCanonic } from './jsonCanonic.ts';
import type { Comanda } from './jurnal.ts';

/**
 * Clipboardul aplicației (ADR 0254 §3, felia 28.2↑-1), partea pură. Copiază pune piesele alese într-un fragment de document:
 * un document întreg, de versiunea curentă, cu o singură foaie (materialul foii de unde s-a copiat) și doar instanțele alese,
 * cu piesele lor. Lipește trece fragmentul prin ușa proiectului salvat (cine îl citește, `actiuniDocumentCalcul.ts`) și pune
 * fiecare instanță ca o piesă nouă și independentă (răspunsul 3a: legătura dintre instanțe nu se copiază), la sfârșitul
 * foii active, mutată cu un pas ca „Duplică” sau pe loc.
 *
 * Fragmentul e text JSON canonic, deci aceleași piese dau aceiași octeți, oricât de des s-ar copia.
 */

/** Plicul ținut în browser: versiunea plicului, cât s-a copiat și documentul-fragment, ca text. */
export type PlicClipboard = { readonly v: 1; readonly piese: number; readonly fragment: string };

/** Fragmentul pentru instanțele `ids` de pe foaia `idFoaie`, în ordinea foii; null dacă niciuna nu e acolo. */
export function fragmentDin(doc: Document, idFoaie: string, ids: ReadonlySet<string>): PlicClipboard | null {
  const foaie = doc.foi.find((f) => f.id === idFoaie);
  if (!foaie) return null;
  const instante = foaie.instante.filter((i) => ids.has(i.id));
  if (instante.length === 0) return null;
  const folosite = new Set(instante.map((i) => i.piesa));
  const fragment: Document = {
    schema: doc.schema,
    rev: 0,
    piese: doc.piese.filter((p) => folosite.has(p.id)),
    foi: [{ id: foaie.id, stoc: foaie.stoc, instante }],
  };
  return { v: 1, piese: instante.length, fragment: jsonCanonic(fragment) };
}

/** Plicul citit din textul ținut, sau null (lipsă, stricat, altă versiune a plicului). */
export function plicDin(text: string | null): PlicClipboard | null {
  if (text === null) return null;
  let x: unknown;
  try {
    x = JSON.parse(text);
  } catch {
    return null;
  }
  if (typeof x !== 'object' || x === null || Array.isArray(x)) return null;
  const o = x as Record<string, unknown>;
  if (!Object.hasOwn(o, 'v') || o['v'] !== 1 || typeof o['fragment'] !== 'string' || !Number.isInteger(o['piese'])) return null;
  return { v: 1, piese: o['piese'] as number, fragment: o['fragment'] };
}

/** Pasul lui „Lipește” față de locul copiat (cel al lui „Duplică”); „Lipește pe loc” nu mută. */
export type Pas = { readonly dx: number; readonly dy: number };

/**
 * Comenzile care pun fragmentul (deja trecut prin ușă) pe foaia `idFoaie` a documentului `doc`: fiecare instanță a
 * fragmentului, în ordinea ei, devine o piesă nouă (arborele copiat, formele împărțite) cu instanța ei, la sfârșitul foii și
 * al listei pieselor, mutată cu `pas`. Id-urile noi se iau ca la „Duplică” (`idNou`, după fiecare copie), deci, lipite
 * imediat după originale, piesele ies cu aceiași octeți ca prin Ctrl+D.
 */
export function comenziLipire(doc: Document, idFoaie: string, fragment: Document, pas: Pas): { readonly comenzi: Comanda[]; readonly ids: string[] } {
  const sursa = fragment.foi[0];
  const comenzi: Comanda[] = [];
  const ids: string[] = [];
  if (!sursa) return { comenzi, ids };
  const ocupate = new Set<string>();
  let nrPiese = doc.piese.length;
  let nrInstante = doc.foi.find((f) => f.id === idFoaie)?.instante.length ?? 0;
  for (const original of sursa.instante) {
    const piesaVeche = fragment.piese.find((p) => p.id === original.piesa);
    if (!piesaVeche) continue;
    // Primul id liber după cele luate deja în lot: același cu al lui „Duplică”, care îl ia după fiecare copie aplicată.
    const id = idNou(doc, ocupate);
    ocupate.add(id);
    const { radacina, ...restPiesa } = piesaVeche;
    const piesa: Piesa = { ...structuredClone(restPiesa), radacina: copieArbore(radacina), id };
    const instanta: Instanta = { ...structuredClone(original), id, piesa: id, x: original.x + pas.dx, y: original.y + pas.dy };
    comenzi.push({ tip: 'adauga', foaie: idFoaie, instanta, pozitie: nrInstante, piesa: { piesa, pozitie: nrPiese } });
    ids.push(id);
    nrPiese++;
    nrInstante++;
  }
  return { comenzi, ids };
}

