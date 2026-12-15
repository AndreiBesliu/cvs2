/**
 * F6 și Shift + F6 în pagină (felia 28.1↑g, ADR 0250): duc focusul la primul buton sau câmp al regiunii următoare din
 * drumul aranjamentului (`regiuni`). O regiune e un element cu `data-f6` în carcasă; `desen` e focusul pe pagină (tastele
 * editării ascultă acolo). Alegerea e pură (`regiuneaUrmatoare`), restul e ce se vede în pagină. Modulul vine la prima
 * apăsare a lui F6, nu în pornire.
 */
import type { IdRegiune } from '../ui/aranjament.ts';

/**
 * Regiunea în care duce F6 (`inapoi`: Shift + F6), dintre cele `prezente`, după `ordine`: de la locul regiunii de acum în
 * ordine (și când ea tocmai a dispărut), cu întoarcere la capăt; din afara oricărei regiuni, prima (înapoi, ultima).
 * O regiune prezentă care nu e în ordine nu se atinge; fără niciuna, nimic.
 */
export function regiuneaUrmatoare(ordine: readonly IdRegiune[], prezente: ReadonlySet<IdRegiune>, curenta: IdRegiune | null, inapoi: boolean): IdRegiune | null {
  const n = ordine.length;
  const k = curenta === null ? -1 : ordine.indexOf(curenta);
  const pas = inapoi ? -1 : 1;
  const start = k < 0 ? (inapoi ? 0 : n - 1) : k;
  for (let i = 1; i <= n; i++) {
    const r = ordine[(((start + pas * i) % n) + n) % n];
    if (r !== undefined && prezente.has(r)) return r;
  }
  return null;
}

const APASABIL = 'button:not(:disabled), input:not(:disabled):not([type="hidden"]), select:not(:disabled), textarea:not(:disabled), a[href], [tabindex]:not([tabindex="-1"])';

const vazut = (e: Element): boolean => e.getClientRects().length > 0 && e.closest('[hidden],[inert]') === null;

/**
 * Primul buton sau câmp vizibil din regiune (dintre elementele ei cu `data-f6`), sau null. O regiune ascunsă sau inertă
 * (fereastra Mașina închisă, Proiectarea acoperită) n-are niciunul: `vazut` se uită și la strămoși.
 */
function primul(r: IdRegiune): HTMLElement | null {
  for (const el of document.querySelectorAll<HTMLElement>(`[data-f6="${r}"]`)) {
    for (const x of el.querySelectorAll<HTMLElement>(APASABIL)) if (vazut(x)) return x;
  }
  return null;
}

const desenPrezent = (): boolean => {
  const lucru = document.querySelector('.lucru');
  return lucru !== null && lucru.closest('[inert]') === null;
};

/** Mută focusul cu un pas pe drumul `ordine`; întoarce false dacă n-a avut unde (nicio regiune prezentă). */
export function mutaRegiunea(ordine: readonly IdRegiune[], inapoi: boolean): boolean {
  const a = document.activeElement;
  const curenta = !a || a === document.body ? 'desen'
    : ((a.closest('[data-f6]') as HTMLElement | null)?.dataset['f6'] as IdRegiune | undefined) ?? null;
  const tinte = new Map<IdRegiune, HTMLElement | null>();
  for (const r of ordine) {
    if (r === 'desen') { if (desenPrezent()) tinte.set(r, null); }
    else {
      const x = primul(r);
      if (x) tinte.set(r, x);
    }
  }
  const r = regiuneaUrmatoare(ordine, new Set(tinte.keys()), curenta, inapoi);
  if (r === null) return false;
  const x = tinte.get(r);
  if (x) x.focus();
  else if (a instanceof HTMLElement) a.blur();
  return true;
}
