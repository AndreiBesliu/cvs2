/**
 * Unde ține clipboardul aplicației ce s-a copiat (ADR 0254 §3, răspunsul 2a): în `localStorage`, la cheia
 * `cncvs2.clipboard`, deci se vede din toate filele aplicației din același browser, nu și din alt browser. Fără depozit
 * (navigare privată blocată, stocare plină), clipboardul rămâne gol: Copiază nu aruncă, Lipește spune că n-are ce lipi.
 *
 * Pe lângă el, clipboardul sistemului primește un marcaj scurt (`MARCAJ` și numărul pieselor): așa, la Ctrl+V, aplicația
 * știe dacă ultimul lucru copiat a fost din ea sau din alt program (un SVG, care merge atunci la Importă).
 */
export const CHEIE_CLIPBOARD = 'cncvs2.clipboard';

/** Începutul textului pus în clipboardul sistemului la Copiază; restul spune câte piese. */
export const MARCAJ = 'CNC Vector Studio: ';

export function citestePlic(): string | null {
  try {
    return globalThis.localStorage?.getItem(CHEIE_CLIPBOARD) ?? null;
  } catch {
    return null;
  }
}

/** Ține plicul; întoarce false dacă depozitul l-a refuzat. */
export function scriePlic(text: string): boolean {
  try {
    globalThis.localStorage?.setItem(CHEIE_CLIPBOARD, text);
    return globalThis.localStorage !== undefined;
  } catch {
    return false;
  }
}

/**
 * Marcajul în clipboardul sistemului, din meniu sau din paletă (din tastatură îl pune evenimentul `copy`). Doar cu voia
 * browserului: unde n-o dă, rămâne ce era, iar Ctrl+V lipește tot din clipboardul aplicației.
 */
export function marcheazaSistemul(text: string): void {
  try {
    void globalThis.navigator?.clipboard?.writeText(text).catch(() => undefined);
  } catch {
    // Fără clipboardul sistemului: nimic de făcut.
  }
}
