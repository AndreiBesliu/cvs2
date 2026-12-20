/**
 * Tastele unui meniu deschis al barei de meniuri (Clasicul, felia 28.2↑-18; ADR 0254 §2, punctul 4). Ascultătorul e pus la
 * pornire, pe `window`, la captură, deci înaintea oricărei unelte (ale lor vin la montare, iar bara vine leneș). Cât bara are un
 * meniu deschis, tasta merge la ea, oricare ar fi focusul în pagină; nu și dintr-un câmp sau dintr-un dialog care și-a luat
 * focusul. Bara decide ce face (`seteazaManerMeniu`); aici e doar locul de dinaintea tuturor.
 */
type Maner = (e: KeyboardEvent) => void;

let maner: Maner | null = null;

/** Bara își pune aici mânerul cât un meniu e deschis, și îl scoate (`null`) la închidere. */
export function seteazaManerMeniu(m: Maner | null): void {
  maner = m;
}

/** Pus o singură dată, la pornire. */
export function pazesteTasteleMeniului(): void {
  window.addEventListener('keydown', (e) => {
    const m = maner;
    if (m === null || e.isComposing) return;
    const f = document.activeElement;
    if (f instanceof Element && f.closest('[role="menu"], [role="menubar"]') === null
      && f.closest('input, textarea, select, [contenteditable="true"], [role="dialog"], dialog') !== null) return;
    m(e);
  }, true);
}
