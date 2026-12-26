import type { RandBiblioteca } from '../../shared/biblioteca.ts';

/**
 * Ce cere meniul extensiilor ferestrelor lui, aduse la cerere (ADR 0127 §B, ADR 0231):
 * - un fișier ales sau o adresă (scrisă sau din link): fereastra de confirmare a unui pachet din afara bibliotecii;
 * - un rând al bibliotecii: confirmarea unei versiuni care cere ceva în plus (din meniu sau din pagina extensiei);
 * - fereastra „Biblioteca extensiilor”, eventual deschisă pe o extensie anume (aleasă de linkul `#biblioteca=<id>`); `fila`:
 *   deschisă la „Instalate” (din starea unei extensii care n-a pornit, ADR 0232 §A.1).
 */
export type CerereInstalare =
  | { readonly fel: 'fisier'; readonly fisier: File }
  | { readonly fel: 'adresa'; readonly adresa: string; readonly dinLink: boolean }
  | { readonly fel: 'biblioteca'; readonly id: string; readonly rand: RandBiblioteca; readonly dinLink: boolean }
  | { readonly fel: 'fereastra'; readonly id: string | null; readonly dinLink: boolean; readonly fila?: 'instalate' }
  /** Instalarea cerută cât mașina se mișcă (felia 3.Bu-12): fereastra refuzului, „după lucrare”, cu Închide și Escape. */
  | { readonly fel: 'dupa-lucrare' };

/**
 * Răspunsul gazdei înaintea scrierii unei extensii (ADR 0232 §A.2, felia 3.Bu-12): `da` (se scrie), `nu` (omul rămâne în
 * extensie, ori fereastra s-a închis între timp) sau `dupa-lucrare` (mașina se mișcă: nicio instalare și nicio actualizare acum,
 * iar nicio fereastră nu așteaptă o cerere din bandă).
 */
export type RaspunsInainte = 'da' | 'nu' | 'dupa-lucrare';
/** Ce cheamă o fereastră a instalării înaintea scrierii; `semnal`: fereastra s-a închis (Renunță, Escape), deci răspunsul e `nu`. */
export type Inainte = (id: string, semnal?: AbortSignal) => Promise<RaspunsInainte>;
