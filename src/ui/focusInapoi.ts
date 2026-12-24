/**
 * Focusul înapoi pe ce a deschis o fereastră din tastatură (felia 28.1↑v, felia 11 din auditul din 21.12): o fereastră a
 * aplicației (`aria-modal`) care pleacă lasă focusul pe `body`, deci tastatura pierde locul (după Enter pe „Exportă” și Escape,
 * Tab pornea iar de la începutul paginii).
 *
 * Doar tastatura întoarce focusul (felia 28.1↑v-3), iar decide gestul care a ales fereastra (felia 28.1↑v-6): o tastă sau un
 * clic pe un element din afara ferestrelor ține elementul; o tastă sau un clic într-un meniu (rândul ales) spune doar cu ce s-a
 * ales. Enter pe Cont și un clic pe „Setări…” lasă deci focusul pe pagină; un clic pe Cont și Enter pe „Setări…” îl întorc pe
 * Cont. O fereastră deschisă cu mausul lasă focusul pe pagină, unde tastele desenului (R, săgețile) îl așteaptă, iar Spațiul nu
 * o mai deschide din nou. Cât e deschisă o fereastră, nimic nu se schimbă, oriunde ar fi focusul (felia 28.1↑v-5).
 * Fiecare fereastră a aplicației își ia focusul la deschidere (cutia ei are `tabindex="-1"`, Manualul e un `<dialog>` nativ),
 * deci butonul care a deschis-o nu-l mai ține. Nicio fereastră nu-și mai întoarce singură focusul (felia 28.1↑v-5, decizia
 * owner-ului: Setări, Aspectul, Proiectele, Frezele mele, Abonamentul și paleta, „ca celelalte”).
 * Când o fereastră pleacă (și Manualul, felia 28.1↑v-6), focusul a căzut pe pagină și nu mai e deschisă alta, elementul ținut
 * primește focusul înapoi, dacă fereastra a fost aleasă din tastatură și elementul e încă în pagină, vizibil, activ și nu e
 * inert.
 */
const MODAL = '[aria-modal="true"], dialog';
const DESCHISA = '[aria-modal="true"], dialog[open]';
/** Unde o tastă spune doar cu ce s-a ales (meniurile și bara de meniuri). Un clic pe bara de meniuri ține titlul apăsat. */
const MENIU_TASTA = '[role="menu"], [role="menubar"]';
const MENIU_CLIC = '[role="menu"]';
const FOCUSABIL = 'button, a[href], input, select, textarea, [tabindex]';

let instalat = false;

export function instaleazaFocusInapoi(): void {
  if (instalat || typeof document === 'undefined') return;
  instalat = true;
  let ultim: HTMLElement | null = null;
  let dinTastatura = false;
  const in_ = (n: unknown, sel: string): boolean => n instanceof Element && n.closest(sel) !== null;
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Shift' || e.key === 'Control' || e.key === 'Alt' || e.key === 'Meta') return;
    const a = document.activeElement;
    // Cât e deschisă o fereastră, nimic nu se schimbă, oriunde ar fi focusul (felia 28.1↑v-5): un clic pe un text din ea, sau
    // butonul apăsat care pleacă din pagină, lasă focusul pe `body`, iar Escape de acolo nu trebuie să-l uite.
    if (in_(a, MODAL) || document.querySelector(DESCHISA) !== null) return;
    dinTastatura = true;
    if (in_(a, MENIU_TASTA)) return;
    ultim = a instanceof HTMLElement && a !== document.body ? a : null;
  }, true);
  document.addEventListener('pointerdown', (e) => {
    if (in_(e.target, MODAL)) return;
    dinTastatura = false;
    if (in_(e.target, MENIU_CLIC)) return;
    ultim = e.target instanceof Element ? e.target.closest<HTMLElement>(FOCUSABIL) : null;
  }, true);
  const poate = (el: HTMLElement): boolean => el.isConnected && el.closest('[inert]') === null && el.checkVisibility()
    && !(el as HTMLButtonElement).disabled;
  new MutationObserver((schimbari) => {
    if (ultim === null || !dinTastatura) return;
    const plecat = schimbari.some((s) => [...s.removedNodes].some((n) => n instanceof Element && (n.matches(MODAL) || n.querySelector(MODAL) !== null)));
    if (!plecat) return;
    if (document.querySelector(DESCHISA) !== null) return;
    const a = document.activeElement;
    if (a !== null && a !== document.body) return;
    if (poate(ultim)) ultim.focus({ preventScroll: true });
  }).observe(document.body, { childList: true, subtree: true });
}
