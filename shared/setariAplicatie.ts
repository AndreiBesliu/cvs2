/**
 * Setările aplicației hotărâte de owner din `/admin` (ADR 0330, cererile owner-ului din 29.11.2026, felia 10.4↑l): contractul
 * comun serverului, adminului și editorului. Acum una singură: pragul de zoom al cotelor, în procente. Sub el, cifrele și
 * săgețile cotelor de pe pânză se micșorează odată cu desenul; de la el în sus au mărimea fixă pe ecran.
 *
 * Documentul `setari/aplicatie`: îl scrie doar owner-ul, prin callable-ul `preferinte` (cu audit, pe versiunea văzută).
 * Editorul nu citește Firestore: primește setările în răspunsul citirii setărilor din cont și le ține în browser.
 *
 * Nu importă nimic din `src/`.
 */

export const CALE_SETARI_APLICATIE = { colectie: 'setari', id: 'aplicatie' } as const;

export interface SetariAplicatie {
  /** Pragul de zoom al cotelor, în procente (100 % = mărimea adevărată pe un ecran de 96 dpi). */
  readonly pragZoomCote: number;
}

export const SETARI_APLICATIE_IMPLICITE: SetariAplicatie = { pragZoomCote: 6 };
/** Marginile fiecărei setări numerice (cu capetele). */
export const MARGINI_APLICATIE = { pragZoomCote: [1, 100] } as const;

/** Un prag bun: un număr între margini, cu cel mult o zecimală. */
function pragBun(x: unknown): x is number {
  if (typeof x !== 'number' || !Number.isFinite(x)) return false;
  const [min, max] = MARGINI_APLICATIE.pragZoomCote;
  return x >= min && x <= max && Math.abs(x * 10 - Math.round(x * 10)) < 1e-9;
}

const obiect = (x: unknown): Record<string, unknown> | null => (typeof x === 'object' && x !== null && !Array.isArray(x) ? (x as Record<string, unknown>) : null);

/** Setările cerute de owner, judecate strict: exact câmpurile știute, fiecare între marginile lui. Altfel `null`. */
export function setariAplicatieCerute(x: unknown): SetariAplicatie | null {
  const d = obiect(x);
  if (!d || Object.keys(d).length !== 1) return null;
  const prag = d['pragZoomCote'];
  return pragBun(prag) ? { pragZoomCote: prag } : null;
}

/**
 * Setările ținute (documentul de pe server, răspunsul unui server, ce e în browser), citite cu îngăduință: o valoare lipsă
 * sau rea ia implicitul ei; versiunea, un întreg ≥ 0 (altfel 0: n-au fost scrise niciodată).
 */
export function setariAplicatieDin(x: unknown): { readonly setari: SetariAplicatie; readonly versiune: number } {
  const d = obiect(x) ?? {};
  const prag = d['pragZoomCote'], v = d['versiune'];
  return {
    setari: { pragZoomCote: pragBun(prag) ? prag : SETARI_APLICATIE_IMPLICITE.pragZoomCote },
    versiune: typeof v === 'number' && Number.isSafeInteger(v) && v >= 0 ? v : 0,
  };
}

export const aceleasiSetariAplicatie = (a: SetariAplicatie, b: SetariAplicatie): boolean => a.pragZoomCote === b.pragZoomCote;

/** Răspunsul scrierii: dacă s-a schimbat ceva și versiunea de acum. */
export interface RaspunsSetariAplicatie {
  readonly ok: true;
  readonly schimbat: boolean;
  readonly versiune: number;
}
