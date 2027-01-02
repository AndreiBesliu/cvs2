/**
 * Escape pe pagină cât o fereastră e deschisă, oriunde ar fi focusul (felia 3.Aw, după „Frezele mele”, 16.A↑b-7, și
 * fereastra exportului). Butonul apăsat pleacă din pagină („Așază”, „Da, șterge”) sau se oprește sub focus, iar un clic pe
 * un text al ferestrei lasă focusul pe `body`: ascultată doar pe fereastră (`onKeyDown`), tasta se pierdea acolo.
 *
 * Ascultătorul stă pe `document`, pe urcare, și lasă tasta în pace când altcineva a oprit-o deja (`defaultPrevented`):
 * un câmp care o folosește singur (Escape întoarce valoarea din document, golește căutarea) sau un strat deschis peste
 * fereastră (manualul, F1) o ia primul. O oprește apoi și pe ea (`preventDefault`, `stopPropagation`), ca tastele
 * aplicației, ascultate pe `window`, să nu mai facă nimic cu ea: Escape închide doar ce e deschis (ADR 0132 §3).
 *
 * Felia 3.Ay:
 * - un dialog dintr-o fereastră care rămâne montată și ascunsă (Mașina, Imprimanta: `hidden` cât omul e în altă fereastră,
 *   ADR 0132 §3) își dă cutia (`cutie`): cât ea nu se vede, tasta rămâne a ferestrei de acum, neatinsă;
 * - dintre ferestrele deschise prin ascultătorul acesta, Escape îl ia doar cea de deasupra, adică ultima deschisă dintre
 *   cele care se văd (captura mărită peste bibliotecă). Pe `document`, ascultătorii pornesc în ordinea în care s-au pus,
 *   deci fără stivă l-ar lua cea de dedesubt.
 */
import { createElement, useLayoutEffect, useRef, useSyncExternalStore, type ReactNode } from 'react';
import { masinaPentruExtensii } from '../app/lucrare.ts';
import { t } from '../i18n/t.ts';

type Cutie = { readonly current: HTMLElement | null };
type Deschisa = { readonly cutie: Cutie | undefined };

/** Ferestrele deschise acum, în ordinea în care s-au deschis (ultima e deasupra). */
const deschise: Deschisa[] = [];
const seVede = (f: Deschisa): boolean => f.cutie === undefined || f.cutie.current?.checkVisibility() === true;

/**
 * `laEscape` la Escape, cât componenta e montată și `activ` (și, dacă e dată, cât `cutie` se vede), dacă nicio fereastră
 * deschisă după ea nu se vede; ultima funcție dată, fără să mute ascultătorul.
 */
export function useEscapeFereastra(laEscape: () => void, activ = true, cutie?: Cutie): void {
  const ref = useRef(laEscape);
  ref.current = laEscape;
  // Pus în același commit cu fereastra (felia 28.1↑v-12): o fereastră care se vede își ascultă deja tasta. Pus după desen
  // (un efect obișnuit), sub încărcare, Escape-ul apăsat chiar după deschidere se pierdea.
  useLayoutEffect(() => {
    if (!activ) return undefined;
    const eu: Deschisa = { cutie };
    deschise.push(eu);
    const asculta = (e: KeyboardEvent): void => {
      if (e.key !== 'Escape' || e.defaultPrevented || e.isComposing || !seVede(eu)) return;
      if (deschise.slice(deschise.indexOf(eu) + 1).some(seVede)) return;
      e.preventDefault();
      e.stopPropagation();
      ref.current();
    };
    document.addEventListener('keydown', asculta);
    return () => {
      document.removeEventListener('keydown', asculta);
      const k = deschise.indexOf(eu);
      if (k >= 0) deschise.splice(k, 1);
    };
  }, [activ, cutie]);
}

const faraAbonare = (): (() => void) => () => {};

/**
 * Oprește, în orice fereastră deschisă prin poarta extensiilor (felia 3.Bu-16, decizia owner-ului din 02.01.2027, „Oprește
 * peste tot”; ADR 0154, ADR 0132): confirmarea cerută de o extensie, lucrarea primită, întrebarea de la închiderea unei
 * extensii, fereastra Importă, ferestrele instalării și ale bibliotecii, „Din Easy 3Draw” la imprimantă. Cât mașina se mișcă
 * (o lucrare, un jog, homing-ul, o procedură, axul pornit, ori cât starea ei nu se știe), butonul stă sus, la vedere, cu aceeași
 * acțiune ca Oprește din fereastra Mașina (resetul). Nu ia focusul și nu e pe Escape: Escape rămâne „Nu” / închiderea ferestrei.
 * Stă aici, în bucata comună a ferestrelor, ca să nu facă o bucată nouă la cerere (și nimic în pornire).
 */
export function OpresteMasina(): ReactNode {
  const m = useSyncExternalStore(masinaPentruExtensii.asculta, masinaPentruExtensii.citeste);
  const misca = useSyncExternalStore(m ? m.aboneaza : faraAbonare, () => m?.seMisca() ?? false);
  if (!m || !misca) return null;
  return createElement('div', { className: 'dialog-oprire', role: 'group', 'aria-label': t('masina.oprire.dialog'), 'data-testid': 'oprire-dialog' },
    createElement('span', null, t('masina.oprire.dialog')),
    createElement('button', {
      type: 'button', className: 'masina-opreste', 'data-masina': 'opreste-dialog', title: t('masina.opreste.titlu'),
      onClick: () => { m.opreste(); },
    }, t('masina.opreste')));
}
