/**
 * Focusul înapoi pe ce a deschis o fereastră (felia 28.1↑v, felia 11 din auditul din 21.12): o fereastră a aplicației
 * (`aria-modal`) care pleacă lasă focusul pe `body`, deci tastatura pierde locul (după „Exportă” din tastatură și Escape, Tab
 * pornea iar de la începutul paginii). Aici se ține ultimul element focusat din afara ferestrelor și a meniurilor; când o
 * fereastră pleacă, focusul a căzut pe pagină și nu mai e deschisă alta, el primește focusul înapoi.
 *
 * Un clic pe pânză (sau oriunde în afara unui element focusabil) uită elementul: o fereastră deschisă apoi dintr-o tastă
 * (Ctrl+,) lasă focusul pe pagină, unde tastele desenului îl așteaptă. Un element scos din pagină, ascuns sau inert nu-l
 * primește.
 */
const IN_FEREASTRA = '[aria-modal="true"], dialog, [role="menu"]';

let instalat = false;

export function instaleazaFocusInapoi(): void {
  if (instalat || typeof document === 'undefined') return;
  instalat = true;
  let ultim: HTMLElement | null = null;
  const inFereastra = (n: EventTarget | null): boolean => n instanceof Element && n.closest(IN_FEREASTRA) !== null;
  document.addEventListener('focusin', (e) => {
    const t = e.target;
    if (t instanceof HTMLElement && t !== document.body && !inFereastra(t)) ultim = t;
  }, true);
  document.addEventListener('focusout', (e) => {
    // Focusul pleacă din afara ferestrelor spre nimic (un clic pe pânză): elementul se uită.
    // Focusul pierdut fiindcă aplicația a devenit inertă (se deschide o fereastră, adusă poate abia după) nu se uită.
    if (e.relatedTarget === null && !inFereastra(e.target) && !(e.target instanceof Element && e.target.closest('[inert]') !== null)) {
      queueMicrotask(() => {
        const a = document.activeElement;
        if ((a === null || a === document.body) && document.querySelector('[aria-modal="true"]') === null) ultim = null;
      });
    }
  }, true);
  const poate = (el: HTMLElement): boolean => el.isConnected && el.closest('[inert]') === null && el.checkVisibility()
    && !(el as HTMLButtonElement).disabled;
  new MutationObserver((schimbari) => {
    if (ultim === null) return;
    const plecat = schimbari.some((s) => [...s.removedNodes].some((n) => n instanceof Element && (n.matches('[aria-modal="true"]') || n.querySelector('[aria-modal="true"]') !== null)));
    if (!plecat) return;
    const a = document.activeElement;
    if (a !== null && a !== document.body) return;
    if (document.querySelector('[aria-modal="true"]') !== null) return;
    if (poate(ultim)) ultim.focus({ preventScroll: true });
  }).observe(document.body, { childList: true, subtree: true });
}
