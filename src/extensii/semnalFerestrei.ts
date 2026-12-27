/**
 * Semnalul unei ferestre (instalarea, biblioteca; felia 3.Bu-14): oprește ce a pornit fereastra (întrebarea închiderii,
 * descărcarea, scrierea extensiei) la „Renunță”, la Escape și la demontare. Pe 3.Bu-12 / 3.Bu-13 era un `AbortController` făcut
 * o dată (`useState`) și oprit la demontare; în dezvoltare, `StrictMode` montează, demontează și montează din nou fiecare
 * componentă, deci semnalul era oprit chiar de la montare, iar în `vite dev` instalarea nu mai făcea nimic. Acum fiecare montare
 * își face un controler nou, dacă cel de dinainte a fost oprit de o demontare.
 */
import { useEffect, useState } from 'react';

export type SemnalFerestrei = {
  /** Semnalul de acum (după o remontare, al controlerului nou). */
  readonly signal: AbortSignal;
  /** „Renunță”: oprește ce a pornit fereastra. */
  readonly abort: () => void;
  /** Montarea (efectul): un controler nou după o demontare; întoarce demontarea, care îl oprește. */
  readonly monteaza: () => () => void;
};

export function semnalFerestrei(): SemnalFerestrei {
  let c = new AbortController();
  return {
    get signal() { return c.signal; },
    abort: () => { c.abort(); },
    monteaza: () => {
      if (c.signal.aborted) c = new AbortController();
      const acum = c;
      return () => { acum.abort(); };
    },
  };
}

/** Semnalul ferestrei, legat de montarea ei (și sub `StrictMode`). */
export function useSemnalFerestrei(): SemnalFerestrei {
  const [s] = useState(semnalFerestrei);
  useEffect(s.monteaza, [s]);
  return s;
}
