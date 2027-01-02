/**
 * Focusul înapoi pe ce a deschis o fereastră din tastatură (felia 28.1↑v, felia 11 din auditul din 21.12): o fereastră a
 * aplicației (`aria-modal`) care pleacă lasă focusul pe `body`, deci tastatura pierde locul (după Enter pe „Exportă” și Escape,
 * Tab pornea iar de la începutul paginii).
 *
 * Doar tastatura întoarce focusul (felia 28.1↑v-3), iar decide gestul care a ales fereastra (felia 28.1↑v-6): o tastă sau un
 * clic pe un element din afara ferestrelor ține elementul; o tastă sau un clic într-un meniu (rândul ales) spune doar cu ce s-a
 * ales. Enter pe Cont și un clic pe „Setări…” lasă deci focusul pe pagină; un clic pe Cont și Enter pe „Setări…” îl întorc pe
 * Cont. La fel bara de meniuri a Clasicului (tasta ei vine printr-un eveniment, fiindcă ascultătorul de la pornire o oprește)
 * și paleta, deși e ea însăși o fereastră: gestul cu care s-a ales un rând (Enter sau clic) pleacă împreună cu acțiunea
 * (`gest.acum`, pus de paletă), iar o fereastră cerută de acțiune îl ia de acolo (`gest.ceruta`, `gestActiune.ts`), și când vine
 * după o promisiune, dacă între timp n-a fost alt gest și nu s-a deschis altă fereastră (feliile 28.1↑v-11, v-12). O fereastră
 * deschisă dinăuntrul alteia (raportul din export) ia gestul care a deschis-o, nu pe al celei de dedesubt (felia 28.1↑v-12). Un rând care, în starea de acum, nu deschide nimic nu lasă nimic în urmă; plecarea
 * paletei urmează felul în care a fost deschisă (feliile 28.1↑v-7, v-8). Focusul intrat într-un cadru (o extensie) e un gest
 * în afara ferestrelor; intrat cu Tab, cadrul se ține. O fereastră deschisă cu mausul lasă focusul pe pagină, unde tastele
 * desenului (R, săgețile) îl așteaptă, iar Spațiul nu o mai deschide din nou. Cât e deschisă o fereastră, nimic nu se schimbă, oriunde ar fi focusul (felia 28.1↑v-5).
 * Fiecare fereastră a aplicației își ia focusul la deschidere (cutia ei are `tabindex="-1"`, Manualul e un `<dialog>` nativ),
 * deci butonul care a deschis-o nu-l mai ține. Nicio fereastră nu-și mai întoarce singură focusul (felia 28.1↑v-5, decizia
 * owner-ului: Setări, Aspectul, Proiectele, Frezele mele, Abonamentul și paleta, „ca celelalte”).
 * Când o fereastră pleacă (și Manualul, felia 28.1↑v-6), focusul a căzut pe pagină și nu mai e deschisă alta, elementul ținut
 * primește focusul înapoi, dacă fereastra a fost aleasă din tastatură și elementul e încă în pagină, vizibil, activ și nu e
 * inert.
 */
import { gest, type Cerere, type Gest } from './gestActiune.ts';

const MODAL = '[aria-modal="true"], dialog';
const DESCHISA = '[aria-modal="true"], dialog[open]';
/** Unde o tastă spune doar cu ce s-a ales (meniurile și bara de meniuri). Un clic pe bara de meniuri ține titlul apăsat. */
const MENIU_TASTA = '[role="menu"], [role="menubar"]';
const MENIU_CLIC = '[role="menu"]';
/** Evenimentul cu care bara de meniuri spune că o tastă a ei a venit din tastatură (scris și în `BaraMeniuri.tsx`). */
const TASTA_MENIU = 'cncvs2-tasta-meniu';
const MENIU_BARA = '[role="menubar"]';
const FOCUSABIL = 'button, a[href], input, select, textarea, [tabindex]';

let instalat = false;

export function instaleazaFocusInapoi(): void {
  if (instalat || typeof document === 'undefined') return;
  instalat = true;
  let ultim: HTMLElement | null = null;
  let dinTastatura = false;
  // Gestul unei ferestre cerute de o acțiune (felia 28.1↑v-11): se aplică ferestrei când apare (ferestrele vin leneș). Îl pune
  // doar deschizătorul ei (`gest.ceruta`); un gest în afara ferestrelor îl șterge, la fel selectorul de fișiere închis fără
  // fișier (`cancel`).
  let asteapta: Gest | null = null;
  // Gestul ultimei atingeri dintr-o fereastră deschisă (felia 28.1↑v-12): o fereastră care apare dinăuntrul alteia (raportul
  // din export) e deschisă de el. Se uită când nu mai e deschisă nicio fereastră.
  let inFereastra: Gest | null = null;
  // Un gest în afara ferestrelor uită ce aștepta și crește numărătoarea. Cine dă gestul acțiunii după o promisiune (azi doar
  // Ctrl+S) citește întâi `gest.acum`, care dă cererea: gestul cu numărătoarea din clipa citirii. O cerere se aplică doar dacă
  // de atunci n-a fost alt gest și nu e deschisă altă fereastră peste care ar veni (felia 28.1↑v-12). Fiecare cerere își ține
  // numărătoarea: cu una singură pe pagină, refăcută la fiecare citire, o a doua cerere pornită cât prima era în zbor o
  // reînarma și pe prima (felia 28.1↑v-14). Citirea nu schimbă nimic, deci oricâte cereri pot fi în zbor.
  let nr = 0, acum = gest.acum as Gest | null;
  Object.defineProperty(gest, 'acum', {
    get: (): Cerere | null => (acum === null ? null : { g: acum, n: nr }),
    set: (g: Gest | null) => { acum = g; },
  });
  const afara = (): void => { asteapta = inFereastra = null; nr++; };
  // Un gest dat ca șir e o cerere citită înaintea acestui modul (Ctrl+S ales înaintea editării): fără numărătoare, se ia ca citită
  // la numărătoarea 0, deci nu mai trece după un gest făcut de când a venit modulul (recenzia lui 28.1↑v-14). Fără argument,
  // gestul de acum.
  gest.ceruta = (...a) => {
    let c = a.length === 0 ? acum : a[0] ?? null;
    if (c === null) return;
    if (typeof c === 'string' && a.length > 0) c = { g: c, n: 0 };
    if (typeof c === 'object') { if (c.n !== nr || document.querySelector(DESCHISA) !== null) return; c = c.g; }
    asteapta = c;
  };
  // Semnul lui Tab (felia 28.1↑v-12, fără timp): pus la Tab și când aplicația duce ea focusul înapoi, ținut cât focusul intră
  // într-un cadru, șters de un focus pe alt element al paginii, de o apăsare sau de altă tastă și de intrarea în cadru care
  // l-a folosit. Cadrul izolat stă în alt proces, deci pierderea focusului ferestrei vine asincron (o ștergere în sarcina
  // următoare o pierdea în CI); un clic în cadru, mai târziu, nu mai găsește semnul.
  let tab = false;
  document.addEventListener('focusin', (e) => { if (!(e.target instanceof HTMLIFrameElement)) tab = false; }, true);
  const in_ = (n: unknown, sel: string): boolean => n instanceof Element && n.closest(sel) !== null;
  document.addEventListener('cancel', () => { asteapta = null; }, true);
  // Focusul intrat într-un cadru (o extensie) e un gest în afara ferestrelor: gesturile din cadru nu ajung aici, iar fereastra
  // cerută de extensie vine după unul (felia 28.1↑v-10). Intrat cu Tab, cadrul se ține, ca un element ales din tastatură.
  // Selectorul de fișiere ia și el focusul ferestrei, dar nu e un cadru: alegerea lui „Importă” trece de el.
  const inCadru = (a: Element | null): void => {
    if (!(a instanceof HTMLIFrameElement) || document.querySelector(DESCHISA) !== null) return;
    const t = tab;
    tab = false;
    afara();
    dinTastatura = t;
    ultim = t ? a : null;
  };
  // Pagina vede doar `blur` pe fereastră, cu cadrul ca element activ (și la un clic, și la Tab).
  window.addEventListener('blur', () => { inCadru(document.activeElement); });
  // Pe fereastră, la captură, ca apăsarea (felia 28.1↑v-13): Escape, Backspace, Delete opriți de o unealtă (un arc început)
  // rămân gesturi.
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Shift' || e.key === 'Control' || e.key === 'Alt' || e.key === 'Meta') return;
    tab = e.key === 'Tab';
    const a = document.activeElement;
    // Cât e deschisă o fereastră, nimic nu se schimbă, oriunde ar fi focusul (felia 28.1↑v-5): un clic pe un text din ea, sau
    // butonul apăsat care pleacă din pagină, lasă focusul pe `body`, iar Escape de acolo nu trebuie să-l uite.
    if (in_(a, MODAL) || document.querySelector(DESCHISA) !== null) {
      inFereastra = 'tastatura';
      return;
    }
    afara();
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
    afara();
    dinTastatura = true;
    if (in_(ultim, MENIU_BARA)) ultim = document.querySelector<HTMLElement>(`${MENIU_BARA} [aria-expanded="true"]`) ?? ultim;
  });
  // Pe fereastră, la captură, și pus înaintea uneltelor desenului (instalat când se încarcă modulul editării): o unealtă care
  // oprește apăsarea pe pânză (`stopImmediatePropagation`) nu mai ascunde gestul (felia 28.1↑v-12).
  window.addEventListener('pointerdown', (e) => {
    tab = false;
    if (in_(e.target, MODAL)) {
      inFereastra = 'maus';
      return;
    }
    afara();
    dinTastatura = false;
    if (in_(e.target, MENIU_CLIC)) return;
    ultim = e.target instanceof Element ? e.target.closest<HTMLElement>(FOCUSABIL) : null;
  }, true);
  const poate = (el: HTMLElement): boolean => el.isConnected && el.closest('[inert]') === null && el.checkVisibility()
    && !(el as HTMLButtonElement).disabled;
  // O fereastră adăugată sau scoasă (paleta nu se cere prin `gest.ceruta`, deci nu poate fi ea fereastra cerută).
  const fereastra = (n: Node): Element | null => n instanceof Element ? (n.matches(MODAL) ? n : n.querySelector(MODAL)) : null;
  // Gestul fiecărei ferestre, ținut cu ea (felia 28.1↑v-12): o fereastră deschisă dinăuntrul alteia (manualul, cu F1, din
  // „Frezele mele” deschise cu mausul) nu schimbă gestul celei de dedesubt. Focusul se întoarce cu gestul ultimei ferestre
  // închise, adică al celei după care nu mai rămâne niciuna.
  const gestul = new WeakMap<Element, boolean>();
  // Gestul ține de rădăcina DOM a ferestrei: cât rădăcina rămâne (React o refolosește: adresa → instalarea extensiei, pe
  // același `<Fereastra>`, doar cu alt `aria-labelledby`), fereastra își păstrează gestul, oricare i-ar fi titlul. Titlul
  // contează doar când rădăcina e înlocuită: o fereastră care își schimbă rădăcina (importul: DialogImport ↔ relieful ↔
  // modelul, sau la fiecare fișier din coadă) e scoasă și pusă la loc în același lot, cu același titlu: rădăcina nouă
  // moștenește gestul celei vechi și nu ia gestul clicului dat în ea (felia 28.1↑v-13). Exportul → raportul au rădăcini și
  // titluri deosebite: rămâne o fereastră nouă.
  // Regula titlului (feliile 28.1↑v-14, v-15): id-ul din `aria-labelledby` e al unei singure ferestre și același pe toate
  // rădăcinile ei. Două ferestre diferite cu același id s-ar lua drept una, iar a doua ar moșteni pe tăcute gestul primei; o
  // fereastră cu două id-uri pe rădăcini diferite ar fi socotită nouă și ar lua gestul clicului care a dus acolo. O păzește
  // `test/unit/ferestre.titluri.test.ts` (cu cazurile pe care nu le vede, scrise acolo).
  const titlu = (n: Element): string | null => n.getAttribute('aria-labelledby');
  new MutationObserver((schimbari) => {
    const g = asteapta ?? inFereastra;
    const noi = schimbari.flatMap((s) => [...s.addedNodes].map(fereastra)).filter((n): n is Element => n !== null);
    const plecate = schimbari.flatMap((s) => [...s.removedNodes].map(fereastra)).filter((n): n is Element => n !== null);
    for (const n of noi) {
      const t = titlu(n);
      const veche = t === null ? undefined : plecate.find((p) => titlu(p) === t && gestul.has(p));
      if (veche !== undefined) {
        gestul.set(n, gestul.get(veche) === true);
        inFereastra = null;
        continue;
      }
      if (g !== null) {
        dinTastatura = g === 'tastatura';
        asteapta = inFereastra = null;
      }
      gestul.set(n, dinTastatura);
    }
    if (document.querySelector(DESCHISA) === null) inFereastra = null;
    if (plecate.length === 0 || document.querySelector(DESCHISA) !== null) return;
    const ultima = plecate.at(-1);
    if (ultima !== undefined && gestul.has(ultima)) dinTastatura = gestul.get(ultima) === true;
    if (ultim === null || !dinTastatura) return;
    const a = document.activeElement;
    if (a !== null && a !== document.body) return;
    if (!poate(ultim)) return;
    // Focusul dus înapoi de aplicație nu e un gest (felia 28.1↑v-11): dus într-un cadru, se socotește intrat tot din
    // tastatură, ca prima dată, deci cadrul se ține și la ciclul următor.
    // Semnul, doar pentru un cadru (felia 28.1↑v-13): un buton pe care `focus()` nu-l ia (ascuns cu `visibility`, trecut de
    // `checkVisibility()`) nu-l mai lasă agățat. Pus înainte: în cadrul izolat, focusul intră asincron, deci după `focus()`
    // elementul activ nu e încă cadrul.
    tab = ultim instanceof HTMLIFrameElement;
    ultim.focus({ preventScroll: true });
  }).observe(document.body, { childList: true, subtree: true });
}
