/**
 * Focusul înapoi pe ce a deschis o fereastră din tastatură (felia 28.1↑v, felia 11 din auditul din 21.12): o fereastră a
 * aplicației (`aria-modal`) care pleacă lasă focusul pe `body`, deci tastatura pierde locul (după Enter pe „Exportă” și Escape,
 * Tab pornea iar de la începutul paginii).
 *
 * Doar tastatura întoarce focusul (felia 28.1↑v-3), iar decide gestul care a ales fereastra (felia 28.1↑v-6): o tastă sau un
 * clic pe un element din afara ferestrelor ține elementul; o tastă sau un clic într-un meniu (rândul ales) spune doar cu ce s-a
 * ales. Enter pe Cont și un clic pe „Setări…” lasă deci focusul pe pagină; un clic pe Cont și Enter pe „Setări…” îl întorc pe
 * Cont. La fel bara de meniuri a Clasicului (tasta ei vine printr-un eveniment, fiindcă ascultătorul de la pornire o oprește)
 * și paleta, deși e ea însăși o fereastră: Enter pe un rând alege din tastatură, un clic pe rând alege cu mausul, dar doar
 * pentru fereastra pe care o deschide rândul; plecarea paletei urmează felul în care a fost deschisă (feliile 28.1↑v-7, v-8).
 * Alegerea se pune doar pe rândurile marcate că deschid o fereastră (`data-fereastra`, felia 28.1↑v-10), deci nu rămâne
 * nimic de luat de o fereastră deschisă fără gest (un fișier lăsat pe planșă, o adresă, o lucrare primită); focusul intrat
 * într-un cadru (o extensie) e un gest în afara ferestrelor. O fereastră deschisă cu mausul lasă focusul pe pagină, unde
 * tastele desenului (R, săgețile) îl așteaptă, iar Spațiul nu o mai deschide din nou. Cât e deschisă o fereastră, nimic nu se schimbă, oriunde ar fi focusul (felia 28.1↑v-5).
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
/** Evenimentul cu care bara de meniuri spune că o tastă a ei a venit din tastatură (scris și în `BaraMeniuri.tsx`). */
const TASTA_MENIU = 'cncvs2-tasta-meniu';
/** Paleta e o fereastră (`aria-modal`), dar alege alte ferestre, ca un meniu. */
const PALETA = '.paleta[role="dialog"]';
const RAND_PALETA = '.paleta [role="option"]';
/** Rândurile paletei care deschid o fereastră (`Paleta.tsx`); doar ele aleg (felia 28.1↑v-10). */
const RAND_FEREASTRA = '[data-fereastra]:not([aria-disabled="true"])';
const MENIU_BARA = '[role="menubar"]';
const FOCUSABIL = 'button, a[href], input, select, textarea, [tabindex]';

let instalat = false;

export function instaleazaFocusInapoi(): void {
  if (instalat || typeof document === 'undefined') return;
  instalat = true;
  let ultim: HTMLElement | null = null;
  let dinTastatura = false;
  // Cu ce s-a ales un rând al paletei (recenzia lui 28.1↑v-7): se aplică doar ferestrei pe care o deschide rândul, când apare
  // (ferestrele vin leneș); plecarea paletei urmează felul în care a fost deschisă paleta. Se pune doar pentru rândurile care
  // deschid o fereastră, active (felia 28.1↑v-10, recenzia lui v-9): după „Grila” sau „Tema” nu rămâne nimic de luat de o
  // fereastră deschisă fără gest (un fișier lăsat pe planșă, o adresă, o lucrare primită). Un gest în afara ferestrelor o
  // șterge, la fel selectorul de fișiere închis fără fișier (`cancel`).
  let asteapta: 'tastatura' | 'maus' | null = null;
  // Tab e ultima tastă din pagină: dacă focusul intră acum într-un cadru, a intrat din tastatură (felia 28.1↑v-10).
  let tab = false;
  const in_ = (n: unknown, sel: string): boolean => n instanceof Element && n.closest(sel) !== null;
  document.addEventListener('cancel', () => { asteapta = null; }, true);
  // Focusul intrat într-un cadru (o extensie) e un gest în afara ferestrelor: gesturile din cadru nu ajung aici, iar fereastra
  // cerută de extensie vine după unul (felia 28.1↑v-10). Intrat cu Tab, cadrul se ține, ca un element ales din tastatură.
  // Selectorul de fișiere ia și el focusul ferestrei, dar nu e un cadru: alegerea lui „Importă” trece de el.
  const inCadru = (a: Element | null): void => {
    if (!(a instanceof HTMLIFrameElement) || document.querySelector(DESCHISA) !== null) return;
    asteapta = null;
    dinTastatura = tab;
    ultim = tab ? a : null;
  };
  // Pagina vede doar `blur` pe fereastră, cu cadrul ca element activ (și la un clic, și la Tab).
  window.addEventListener('blur', () => { inCadru(document.activeElement); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Shift' || e.key === 'Control' || e.key === 'Alt' || e.key === 'Meta') return;
    tab = e.key === 'Tab';
    const a = document.activeElement;
    // Paleta alege o fereastră ca un meniu (felia 28.1↑v-7): Enter pe un rând o alege din tastatură, dar doar pentru fereastra
    // pe care o deschide rândul (`asteapta`); elementul ținut rămâne cel de dinainte (butonul paletei, sau ce era focusat la
    // Ctrl+K). Celelalte taste (scrisul, Escape) și rândurile fără fereastră nu aleg nimic.
    if (in_(a, PALETA)) {
      const rand = document.getElementById(a?.getAttribute('aria-activedescendant') ?? '');
      if (e.key === 'Enter') asteapta = rand?.matches(RAND_FEREASTRA) === true ? 'tastatura' : null;
      return;
    }
    // Cât e deschisă o fereastră, nimic nu se schimbă, oriunde ar fi focusul (felia 28.1↑v-5): un clic pe un text din ea, sau
    // butonul apăsat care pleacă din pagină, lasă focusul pe `body`, iar Escape de acolo nu trebuie să-l uite.
    if (in_(a, MODAL) || document.querySelector(DESCHISA) !== null) return;
    asteapta = null;
    dinTastatura = true;
    if (in_(a, MENIU_TASTA)) return;
    ultim = a instanceof HTMLElement && a !== document.body ? a : null;
  }, true);
  // Cât bara de meniuri a Clasicului are un meniu deschis, ascultătorul de la pornire îi dă ei tasta și o oprește
  // (`tasteMeniu.ts`), deci aici nu ajunge: bara ne spune, iar rândul se socotește ales din tastatură (recenzia lui
  // 28.1↑v-6). Elementul ținut rămâne cel de dinainte (titlul apăsat, sau ce era focusat la Alt / F10).
  // Cu titlul apăsat cu mausul ținut, tastele barei îl mută pe titlul meniului deschis, din care s-a ales (felia 28.1↑v-7).
  document.addEventListener(TASTA_MENIU, () => {
    if (document.querySelector(DESCHISA) !== null) return;
    asteapta = null;
    dinTastatura = true;
    if (in_(ultim, MENIU_BARA)) ultim = document.querySelector<HTMLElement>(`${MENIU_BARA} [aria-expanded="true"]`) ?? ultim;
  });
  document.addEventListener('pointerdown', (e) => {
    // Un clic pe un rând al paletei îl alege cu mausul, pentru fereastra pe care o deschide rândul (felia 28.1↑v-7).
    tab = false;
    if (in_(e.target, RAND_PALETA)) {
      asteapta = in_(e.target, RAND_FEREASTRA) ? 'maus' : null;
      return;
    }
    if (in_(e.target, MODAL)) return;
    asteapta = null;
    dinTastatura = false;
    if (in_(e.target, MENIU_CLIC)) return;
    ultim = e.target instanceof Element ? e.target.closest<HTMLElement>(FOCUSABIL) : null;
  }, true);
  const poate = (el: HTMLElement): boolean => el.isConnected && el.closest('[inert]') === null && el.checkVisibility()
    && !(el as HTMLButtonElement).disabled;
  // Fereastra care apare după alegere. Paleta nu poate fi ea: alegerea se pune doar cât paleta e deschisă, iar orice gest de
  // după (Ctrl+K, un clic pe buton) o șterge înainte ca paleta să apară din nou.
  const fereastra = (n: Node): boolean => n instanceof Element && (n.matches(MODAL) || n.querySelector(MODAL) !== null);
  new MutationObserver((schimbari) => {
    if (asteapta !== null && schimbari.some((s) => [...s.addedNodes].some(fereastra))) {
      dinTastatura = asteapta === 'tastatura';
      asteapta = null;
    }
    if (ultim === null || !dinTastatura) return;
    const plecat = schimbari.some((s) => [...s.removedNodes].some((n) => n instanceof Element && (n.matches(MODAL) || n.querySelector(MODAL) !== null)));
    if (!plecat) return;
    if (document.querySelector(DESCHISA) !== null) return;
    const a = document.activeElement;
    if (a !== null && a !== document.body) return;
    if (poate(ultim)) ultim.focus({ preventScroll: true });
  }).observe(document.body, { childList: true, subtree: true });
}
