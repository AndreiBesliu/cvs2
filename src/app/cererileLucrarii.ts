/**
 * Cererile dialogului primirii (ADR 0126 §C, ADR 0160 §B), fără interfață: ce cerere are dialogul deschis, înlocuirea celor
 * venite din fila care a deschis aplicația, ușa porții pentru cele trimise de o extensie și răspunsul fiecăreia. Stă în bucata
 * dialogului (`DialogLucrare.tsx` o reexportă), deci nu ajunge în pornire; aici, ca probele să o judece fără React (felia
 * 3.Bu-10).
 */
import type { PoartaUi } from './lucrare.ts';
import { ascultaLucrari, citesteLucrare, primit, type FereastraPrimire, type Lucrare, type VerificareLucrare } from './primireLucrare.ts';

/**
 * O lucrare care așteaptă răspunsul omului. `origine`: adresa paginii care a trimis, „null” pentru o pagină deschisă din
 * fișier, sau `extensie:<numele ei>` pentru o extensie instalată.
 */
export type CerereLucrare = {
  readonly lucrare: Lucrare; readonly origine: string; readonly raspunde: (m: unknown) => void;
  /** Numărul cererii, unic pe pagină: cheia dialogului (două lucrări cu același id sunt două cereri; felia 3.Bu-12). */
  readonly nr: number;
};
let nrCerere = 0;

/** Originea unei lucrări trimise de o extensie, cu numele ei din manifest. */
export const ORIGINE_EXTENSIE = 'extensie:';
/** Răspunsul unei lucrări trimise de o extensie cât dialogul primirii e deschis cu alta (felia 3.Bu-10): `masina:ocupat`. */
export const OCUPAT = 'ocupat';

/** Cererea al cărei dialog e deschis (sau se deschide acum); null când dialogul e închis. */
let curenta: CerereLucrare | null = null;

/** Cererea nouă o înlocuiește pe cea care așteaptă, iar celei vechi i se răspunde „renuntat”. */
function inlocuieste(c: CerereLucrare, laCerere: (c: CerereLucrare) => void): void {
  if (curenta) curenta.raspunde(primit(curenta.lucrare.id, null));
  curenta = c;
  laCerere(c);
}

/**
 * Ascultarea lucrărilor, cu înlocuirea: `laCerere` primește fiecare lucrare nouă. Întoarce oprirea. Cu `usa` (felia 3.Bu-11),
 * o lucrare venită cu dialogul închis trece prin poarta extensiilor: cât mașina se mișcă, așteaptă în bandă, iar „Renunță” (sau
 * o lucrare nouă, care îi ia locul) îi răspunde „renuntat”. Cu dialogul deschis, o lucrare nouă îl înlocuiește, ca înainte:
 * omul care a apăsat din nou „Trimite” vrea ultima variantă, iar dialogul arată lucrarea nouă.
 */
export function ascultaPrimirea(w: FereastraPrimire, laCerere: (c: CerereLucrare) => void, usa?: (c: CerereLucrare) => PoartaUi | null): () => void {
  return ascultaLucrari(w, (lucrare, origine, raspunde) => {
    const c: CerereLucrare = { lucrare, origine, raspunde, nr: ++nrCerere };
    const u = curenta === null ? usa?.(c) ?? null : null;
    if (u === null) { inlocuieste(c, laCerere); return; }
    u(() => { inlocuieste(c, laCerere); }, () => { raspunde(primit(lucrare.id, null)); });
  });
}

/**
 * O lucrare trimisă de extensia `nume` (ADR 0160 §B): aceeași formă și aceleași limite ca prin protocol. Promisiunea dă
 * mesajul `primit` (și „renuntat”), sau `OCUPAT` cât dialogul primirii e deschis cu altă lucrare; o lucrare fără forma
 * protocolului dă null, fără dialog. Dialogul se deschide prin ușa porții extensiilor (`usa`, ADR 0154, felia 3.Bu-9): cât
 * mașina se mișcă, lucrarea așteaptă în bandă, iar „Renunță” din bandă, o lucrare nouă (care îi ia locul în bandă) sau
 * extensia oprită îi răspund „renuntat”. Poarta stă înaintea dialogului (felia 3.Bu-10): cererea devine cea al cărei dialog e
 * deschis doar când el se deschide, deci o lucrare venită cât așteaptă în bandă nu atinge dialogul altei cereri.
 */
export function cereDeLaExtensie(x: unknown, nume: string, laCerere: (c: CerereLucrare) => void, usa: PoartaUi = (fa) => { fa(false); }): Promise<unknown> {
  const r = citesteLucrare(x);
  if (!r.ok) return Promise.resolve(null);
  return new Promise((raspunde) => {
    const c: CerereLucrare = { lucrare: r.lucrare, origine: ORIGINE_EXTENSIE + nume, raspunde, nr: ++nrCerere };
    if (curenta !== null) { raspunde(OCUPAT); return; }
    usa(() => {
      // Deschisă din bandă mai târziu: alt dialog al primirii poate fi deja deschis (o lucrare venită din fila care a deschis).
      if (curenta !== null) { raspunde(OCUPAT); return; }
      curenta = c;
      laCerere(c);
    }, () => { raspunde(primit(c.lucrare.id, null)); });
  });
}

/** Răspunde cererii `c`, dacă e încă cea care așteaptă: una înlocuită și-a primit deja „renuntat”. */
export function raspundeLa(c: CerereLucrare, r: VerificareLucrare | null): boolean {
  if (curenta !== c) return false;
  curenta = null;
  c.raspunde(primit(c.lucrare.id, r));
  return true;
}
