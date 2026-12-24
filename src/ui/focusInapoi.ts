/**
 * Focusul înapoi pe ce a deschis o fereastră din tastatură (felia 28.1↑v, felia 11 din auditul din 21.12): o fereastră a
 * aplicației (`aria-modal`) care pleacă lasă focusul pe `body`, deci tastatura pierde locul (după Enter pe „Exportă” și Escape,
 * Tab pornea iar de la începutul paginii).
 *
 * Doar tastatura alege elementul (felia 28.1↑v-3): la o tastă apăsată cu focusul pe un element din afara ferestrelor, a
 * meniurilor și a barei de meniuri, elementul acela se ține. Un clic în afara unei ferestre îl uită: o fereastră deschisă cu
 * mausul lasă focusul pe pagină, unde tastele desenului (R, săgețile) îl așteaptă, iar Spațiul nu o mai deschide din nou: dacă
 * focusul a stat pe un buton tot timpul cât a fost fereastra deschisă (alegerea fișierului îl întoarce pe „Importă”, iar
 * dialogul importului nu-l ia), la închidere se ia de acolo; dintr-un câmp de scris nu. O fereastră care ia focusul și îl
 * întoarce singură pe butonul ei (Setări, paleta) rămâne cum e.
 * Când o fereastră pleacă, focusul a căzut pe pagină și nu mai e deschisă alta, elementul ținut primește focusul înapoi,
 * dacă e încă în pagină, vizibil, activ și nu e inert.
 */
const IN_FEREASTRA = '[aria-modal="true"], dialog, [role="menu"], [role="menubar"]';
/** Unde un clic nu uită elementul: în fereastră sau într-un meniu deschis (bara de meniuri e un clic cu mausul, ca oricare). */
const DESCHIS = '[aria-modal="true"], dialog, [role="menu"]';

let instalat = false;

export function instaleazaFocusInapoi(): void {
  if (instalat || typeof document === 'undefined') return;
  instalat = true;
  let ultim: HTMLElement | null = null;
  let dinMaus = false;
  // Elementul cu focus când s-a deschis fereastra și dacă focusul s-a mutat cât a stat deschisă.
  let laDeschidere: Element | null = null;
  let mutat = false;
  document.addEventListener('focusin', () => { mutat = true; }, true);
  const inFereastra = (n: EventTarget | null): boolean => n instanceof Element && n.closest(IN_FEREASTRA) !== null;
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Shift' || e.key === 'Control' || e.key === 'Alt' || e.key === 'Meta') return;
    const a = document.activeElement;
    if (inFereastra(a)) return;
    ultim = a instanceof HTMLElement && a !== document.body ? a : null;
    dinMaus = false;
  }, true);
  document.addEventListener('pointerdown', (e) => {
    if (e.target instanceof Element && e.target.closest(DESCHIS) !== null) return;
    ultim = null;
    dinMaus = true;
  }, true);
  const poate = (el: HTMLElement): boolean => el.isConnected && el.closest('[inert]') === null && el.checkVisibility()
    && !(el as HTMLButtonElement).disabled;
  new MutationObserver((schimbari) => {
    const venit = schimbari.some((s) => [...s.addedNodes].some((n) => n instanceof Element && (n.matches('[aria-modal="true"]') || n.querySelector('[aria-modal="true"]') !== null)));
    if (venit && laDeschidere === null) { laDeschidere = document.activeElement; mutat = false; }
    if (ultim === null && !dinMaus) { if (document.querySelector('[aria-modal="true"]') === null) laDeschidere = null; return; }
    const plecat = schimbari.some((s) => [...s.removedNodes].some((n) => n instanceof Element && (n.matches('[aria-modal="true"]') || n.querySelector('[aria-modal="true"]') !== null)));
    if (!plecat) return;
    if (document.querySelector('[aria-modal="true"]') !== null) return;
    const a = document.activeElement;
    const tinut = !mutat && a === laDeschidere;
    laDeschidere = null;
    if (ultim === null) {
      if (tinut && a instanceof HTMLElement && a !== document.body && a.closest(DESCHIS) === null && !a.matches('input, textarea, select, [contenteditable]')) a.blur();
      return;
    }
    if (a !== null && a !== document.body) return;
    if (poate(ultim)) ultim.focus({ preventScroll: true });
  }).observe(document.body, { childList: true, subtree: true });
}
