/**
 * Focusul înapoi pe ce a deschis o fereastră din tastatură (felia 28.1↑v, felia 11 din auditul din 21.12): o fereastră a
 * aplicației (`aria-modal`) care pleacă lasă focusul pe `body`, deci tastatura pierde locul (după Enter pe „Exportă” și Escape,
 * Tab pornea iar de la începutul paginii).
 *
 * Doar tastatura alege elementul (felia 28.1↑v-3): la o tastă apăsată cu focusul pe un element din afara ferestrelor, a
 * meniurilor și a barei de meniuri, elementul acela se ține. Un clic în afara unei ferestre îl uită: o fereastră deschisă cu
 * mausul lasă focusul pe pagină, unde tastele desenului (R, săgețile) îl așteaptă, iar Spațiul nu o mai deschide din nou.
 * Fiecare fereastră a aplicației își ia focusul la deschidere (cutia ei are `tabindex="-1"`), deci butonul care a deschis-o
 * nu-l mai ține; o fereastră care îl întoarce singură pe butonul ei (Setări, paleta) rămâne cum e. (28.1↑v-3 lua și focusul
 * rămas pe buton cât stătea fereastra deschisă; nicio fereastră nu-l lasă acolo, deci ramura a plecat în 28.1↑v-4.)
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
  const inFereastra = (n: EventTarget | null): boolean => n instanceof Element && n.closest(IN_FEREASTRA) !== null;
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Shift' || e.key === 'Control' || e.key === 'Alt' || e.key === 'Meta') return;
    const a = document.activeElement;
    // Cât e deschisă o fereastră, elementul ținut nu se schimbă, oriunde ar fi focusul (felia 28.1↑v-5): un clic pe un text din
    // ea, sau butonul apăsat care pleacă din pagină, lasă focusul pe `body`, iar Escape de acolo nu trebuie să-l uite.
    if (inFereastra(a) || document.querySelector('[aria-modal="true"], dialog[open]') !== null) return;
    ultim = a instanceof HTMLElement && a !== document.body ? a : null;
  }, true);
  document.addEventListener('pointerdown', (e) => {
    if (e.target instanceof Element && e.target.closest(DESCHIS) !== null) return;
    ultim = null;
  }, true);
  const poate = (el: HTMLElement): boolean => el.isConnected && el.closest('[inert]') === null && el.checkVisibility()
    && !(el as HTMLButtonElement).disabled;
  new MutationObserver((schimbari) => {
    if (ultim === null) return;
    const plecat = schimbari.some((s) => [...s.removedNodes].some((n) => n instanceof Element && (n.matches('[aria-modal="true"]') || n.querySelector('[aria-modal="true"]') !== null)));
    if (!plecat) return;
    // Restul aplicației poate fi încă inert în clipa aceea (paleta scoate `inert` după ce pleacă): încă două cadre de așteptare.
    const incearca = (ramase: number): void => {
      if (ultim === null || document.querySelector('[aria-modal="true"]') !== null) return;
      const a = document.activeElement;
      if (a !== null && a !== document.body) return;
      if (poate(ultim)) ultim.focus({ preventScroll: true });
      else if (ramase > 0 && ultim.isConnected && ultim.closest('[inert]') !== null) requestAnimationFrame(() => { incearca(ramase - 1); });
    };
    incearca(2);
  }).observe(document.body, { childList: true, subtree: true });
}
