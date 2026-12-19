/**
 * Tastele clipboardului (ADR 0254 §3, felia 28.2↑-1): Ctrl+X, Ctrl+C, Ctrl+V și Ctrl+Shift+V se citesc din evenimentele
 * `cut`, `copy` și `paste` ale paginii, nu din tastatură. Așa, un câmp, un text ales cu mausul și orice altă lipire rămân ale
 * browserului; aplicația ia evenimentul doar pe desen (Proiectarea, fără dialog, focusul în afara unui câmp).
 *
 * - **Copiază / Decupează:** cu piese alese și niciun text ales pe pagină. Clipboardul sistemului primește marcajul (`MARCAJ`
 *   și câte piese), ca un Ctrl+V de mai târziu să știe că ultimul lucru copiat a fost din aplicație.
 * - **Lipește:** cu marcajul aplicației sau cu clipboardul sistemului gol, piesele din clipboardul aplicației; cu fișiere (un
 *   SVG, un DXF, o imagine) sau cu un text SVG venit din alt program, fereastra Importă cu ele (răspunsul 2a, fără cererea de
 *   voie a browserului); cu alt text, nimic. Ctrl+Shift+V (tasta citită la apăsare) lipește pe loc.
 *
 * Vine după prima randare, adus de carcasă (`App.tsx`), deci nu stă în pornire.
 */
import { MARCAJ } from './clipboardTinut.ts';

export type Gazda = {
  /** Rulează o acțiune a clipboardului, prin ușa acțiunilor (refuzul, în zona „mesaj”); întoarce dacă a mers. */
  readonly ruleaza: (id: string) => boolean;
  /** Pornește importul cu fișierele lipite (ca la lăsarea pe planșă). */
  readonly importa: (fisiere: readonly File[]) => void;
  /** Desenul primește tastele: Proiectarea e deschisă și nimic nu stă peste ea. */
  readonly peDesen: () => boolean;
  /** Câte piese sunt alese acum. */
  readonly alese: () => number;
  /** Cât s-a copiat, în limba de acum („2 piese copiate”): urmează după `MARCAJ`. */
  readonly piese: (n: number) => string;
};

const campEditabil = (t: EventTarget | null): boolean =>
  t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement || t instanceof HTMLSelectElement
  || (t instanceof HTMLElement && t.isContentEditable);

const textAles = (): boolean => {
  const s = globalThis.getSelection?.();
  return s !== null && s !== undefined && !s.isCollapsed && s.toString().length > 0;
};

/** Un text care e un desen SVG (de pildă copiat din Inkscape sau dintr-un editor de text). */
export function eSvg(text: string): boolean {
  return /^\s*(<\?xml[^>]*>\s*)?(<!--[\s\S]*?-->\s*)*(<!DOCTYPE[^>]*>\s*)?<svg[\s>]/i.test(text);
}

/** Ascultă evenimentele clipboardului pe pagină; întoarce oprirea. */
export function asculta(g: Gazda): () => void {
  let peLoc = false;
  const tasta = (e: KeyboardEvent): void => {
    if (e.key === 'v' || e.key === 'V') peLoc = (e.ctrlKey || e.metaKey) && e.shiftKey;
  };
  const copiaza = (id: 'document.copiaza' | 'document.decupeaza') => (e: ClipboardEvent): void => {
    if (!g.peDesen() || campEditabil(e.target) || textAles()) return;
    const n = g.alese();
    if (n === 0) return;
    // Întâi acțiunea: marcajul intră în clipboardul sistemului doar dacă plicul s-a ținut (felia 28.2↑-8). Refuzată (doar
    // citire, stocarea plină), clipboardul sistemului rămâne cum era, iar refuzul se vede în zona „mesaj”.
    if (!g.ruleaza(id)) return;
    e.preventDefault();
    e.clipboardData?.setData('text/plain', `${MARCAJ}${g.piese(n)}`);
  };
  const lipeste = (e: ClipboardEvent): void => {
    const pe = peLoc;
    peLoc = false;
    if (!g.peDesen() || campEditabil(e.target)) return;
    const d = e.clipboardData;
    const fisiere = d ? [...d.files] : [];
    const text = d?.getData('text/plain') ?? '';
    if (fisiere.length > 0) {
      e.preventDefault();
      g.importa(fisiere);
      return;
    }
    if (eSvg(text)) {
      e.preventDefault();
      g.importa([new File([text], 'lipit.svg', { type: 'image/svg+xml' })]);
      return;
    }
    if (text !== '' && !text.startsWith(MARCAJ)) return;
    e.preventDefault();
    g.ruleaza(pe ? 'document.lipeste-pe-loc' : 'document.lipeste');
  };
  const cut = copiaza('document.decupeaza');
  const copy = copiaza('document.copiaza');
  globalThis.addEventListener('keydown', tasta, true);
  globalThis.addEventListener('cut', cut);
  globalThis.addEventListener('copy', copy);
  globalThis.addEventListener('paste', lipeste);
  return () => {
    globalThis.removeEventListener('keydown', tasta, true);
    globalThis.removeEventListener('cut', cut);
    globalThis.removeEventListener('copy', copy);
    globalThis.removeEventListener('paste', lipeste);
  };
}
