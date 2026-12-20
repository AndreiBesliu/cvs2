/**
 * Scurtăturile de tastatură, scrise o singură dată: tastatura, bara (în sfat) și paleta de comenzi le citesc de aici.
 * O tastă duce la o singură acțiune; o acțiune poate avea mai multe taste, iar prima e cea arătată.
 */
export const TASTE: ReadonlyArray<readonly [tasta: string, actiune: string]> = [
  ['Ctrl+Z', 'istoric.anuleaza'],
  ['Ctrl+Y', 'istoric.reface'],
  ['Ctrl+Shift+Z', 'istoric.reface'],
  ['Ctrl+Shift+Y', 'istoric.reface'],
  ['Ctrl+D', 'document.duplica-selectia'],
  // Clipboardul (ADR 0254 §3): tastele le citesc evenimentele `cut`, `copy` și `paste` (`clipboardTaste.ts`), nu tastatura,
  // ca un câmp și un SVG venit din alt program să-și păstreze lipirea; aici stau pentru paletă și sfaturi.
  ['Ctrl+X', 'document.decupeaza'],
  ['Ctrl+C', 'document.copiaza'],
  ['Ctrl+V', 'document.lipeste'],
  ['Ctrl+Shift+V', 'document.lipeste-pe-loc'],
  ['Ctrl+G', 'document.grupeaza'],
  ['Ctrl+Shift+G', 'document.degrupeaza'],
  // Legarea căilor (ADR 0182): Ctrl+J ar deschide altfel descărcările browserului.
  ['Ctrl+J', 'document.leaga-caile'],
  ['Delete', 'document.sterge-selectia'],
  ['Ctrl+K', 'vedere.paleta'],
  // Setările (ADR 0330 §6), ca în alte programe.
  ['Ctrl+,', 'vedere.setari'],
  // Proiectele (ADR 0370 §6): „deschide”, ca în alte programe; altfel browserul ar cere un fișier de pe disc.
  ['Ctrl+O', 'vedere.proiecte'],
  // Proiectul legat de un fișier (ADR 0370 §4): „salvează”, ca în alte programe; altfel browserul ar salva pagina.
  ['Ctrl+S', 'vedere.salveaza-fisier'],
  ['Home', 'vedere.potriveste'],
  ['T', 'vedere.traseu'],
  // Foaia activă (ADR 0210 §1): fără Ctrl, fiindcă Ctrl + PgUp / PgDn schimbă filele browserului.
  ['PageUp', 'vedere.foaia-anterioara'],
  ['PageDown', 'vedere.foaia-urmatoare'],
];

/** Tastele care se citesc cu modificatorii lor, deși nu sunt un caracter: Ctrl + PgUp / PgDn sunt ale browserului (ADR 0210 §1). */
const CU_MODIFICATORI: ReadonlySet<string> = new Set(['PageUp', 'PageDown']);

/**
 * Tasta apăsată, scrisă ca în tabel. Modificatorii contează la tastele cu un caracter (litere, cifre) și la PgUp / PgDn:
 * Delete și Home rămân ele însele cu orice modificator, ca înainte (Ctrl pe Windows și ⌘ pe Mac sunt același „Ctrl”).
 * Alt contează și el: Alt + o literă deschide un meniu al Clasicului (felia 28.2↑-12), deci Alt+T nu e T („Arată traseul”).
 */
export function tastaApasata(e: { readonly key: string; readonly ctrlKey: boolean; readonly metaKey: boolean; readonly shiftKey: boolean; readonly altKey?: boolean }): string {
  if (CU_MODIFICATORI.has(e.key)) return `${e.ctrlKey || e.metaKey ? 'Ctrl+' : ''}${e.altKey ? 'Alt+' : ''}${e.shiftKey ? 'Shift+' : ''}${e.key}`;
  if (e.key.length !== 1) return e.key;
  return `${e.ctrlKey || e.metaKey ? 'Ctrl+' : ''}${e.altKey ? 'Alt+' : ''}${e.shiftKey ? 'Shift+' : ''}${e.key.toUpperCase()}`;
}

/** Tastele clipboardului: le citesc evenimentele lui, deci tastatura le lasă browserului (fără `preventDefault`). */
export const TASTE_CLIPBOARD: ReadonlySet<string> = new Set(['document.decupeaza', 'document.copiaza', 'document.lipeste', 'document.lipeste-pe-loc']);

/** Acțiunea unei taste, dacă are una. */
export const actiuneaTastei = (tasta: string): string | undefined => TASTE.find(([k]) => k === tasta)?.[1];

/** Tasta arătată pentru o acțiune (prima din tabel), dacă are una. */
export const tastaActiunii = (id: string): string | undefined => TASTE.find(([, a]) => a === id)?.[0];
