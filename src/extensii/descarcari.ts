/**
 * Descărcările extensiilor (ADR 0129 §C), partea pură: serviciul `descarcari.salveaza(nume, date)` al lui `HostApi`, cu
 * permisiunea `descarcari`. Numele se curăță (ultima parte a căii, fără caracterele oprite de sistemele de fișiere, de control
 * sau de direcție) și trebuie să aibă un tip din lista albă: date și desene, nu programe sau pagini. Datele (text, octeți sau
 * `Blob`), cel mult 64 MB, ajung la `salveaza` (în browser, o descărcare din pagina lui cvs2, `cadru.ts`).
 */
import { CARACTERE_OPRITE } from './numeOprit.ts';
import type { RaspunsServiciu } from './stocare.ts';

export const LIMITE_DESCARCARE = { nume: 120, octeti: 64 * 1024 * 1024 } as const;
/** Tipurile de fișier pe care le poate salva o extensie. */
export const TIPURI_DESCARCARE: readonly string[] = [
  'zip', 'json', 'txt', 'csv', 'nc', 'gcode', 'ngc', 'tap', 'stl', '3mf', 'obj', 'svg', 'dxf', 'pdf', 'png', 'jpg',
];

/** Numele bun al fișierului, sau null. */
export function numeDescarcare(x: unknown): string | null {
  const n = numeCurat(x);
  const tip = n === null ? undefined : /\.([a-z0-9]+)$/i.exec(n)?.[1]?.toLowerCase();
  return n !== null && tip !== undefined && TIPURI_DESCARCARE.includes(tip) ? n : null;
}

/**
 * Numele curățat (ultima parte a căii; caracterele oprite în numele extensiilor, `CARACTERE_OPRITE`: de control, de direcție,
 * invizibile, ghilimelele, felia 3.Bu-13; și cele oprite de Windows, puse `_`; fără punctele și spațiile de la capete), cel
 * mult `LIMITE_DESCARCARE.nume`; fără lista tipurilor (o are cine îl cere: descărcările,
 * formele propuse, ADR 0342).
 */
/** Caracterele puse `_` într-un nume de fișier: lista comună cu numele extensiilor, plus cele oprite de Windows. */
const OPRITE_IN_FISIER = new RegExp(`[${CARACTERE_OPRITE}<>:|?*]`, 'gu');

export function numeCurat(x: unknown): string | null {
  if (typeof x !== 'string') return null;
  const n = (x.split(/[\\/]/).pop() ?? '')
    .replace(OPRITE_IN_FISIER, '_')
    .replace(/^[\s.]+|[\s.]+$/g, '');
  return n.length === 0 || n.length > LIMITE_DESCARCARE.nume ? null : n;
}

/**
 * Datele primite, ca `Blob`: textul (UTF-8), octeții (`ArrayBuffer`, `Uint8Array`, copiați) sau un `Blob`; altceva, null. Le
 * citește și senderul extensiilor (`masina.incarca`, ADR 0160 §B).
 */
export function caBlob(x: unknown): Blob | null {
  if (x instanceof Blob) return x;
  if (typeof x === 'string' || x instanceof ArrayBuffer) return new Blob([x]);
  if (x instanceof Uint8Array) return new Blob([new Uint8Array(x)]);
  return null;
}

const refuz = (eroare: string): RaspunsServiciu => ({ ok: false, eroare: `descarcari:${eroare}` });

/** O cerere `descarcari.<metoda>`, cu permisiunile extensiei; la `salveaza`, răspunsul e numele cu care s-a salvat. */
export function servesteDescarcarile(permisiuni: readonly string[], metoda: string, argumente: readonly unknown[], salveaza: (nume: string, date: Blob) => void): RaspunsServiciu {
  if (!permisiuni.includes('descarcari')) return refuz('permisiune');
  if (metoda !== 'salveaza') return refuz('necunoscut');
  const nume = numeDescarcare(argumente[0]);
  if (nume === null) return refuz('nume');
  const date = caBlob(argumente[1]);
  if (date === null) return refuz('date');
  if (date.size > LIMITE_DESCARCARE.octeti) return refuz('prea-mare');
  salveaza(nume, date);
  return { ok: true, rezultat: nume };
}
