/**
 * „Din Easy 3Draw…” din fereastra Imprimanta (ADR 0342, felia 3.Cu-3): cererea către gazda extensiilor, prin evenimentul
 * paletei. Un modul al lui, mic, ca bucata ferestrei să nu tragă feliatorul (`PieseEasy3Draw.tsx`) și nici gazda extensiilor.
 */
import type { CerereExtensiiPaleta } from '../ui/Paleta.tsx';

/** Id-ul lui Easy 3Draw în biblioteca extensiilor (rândul lui din `extensii/biblioteca.json`). */
export const ID_EASY3DRAW = 'trenulet';
// Evenimentul paletei, prin care și fereastra Imprimanta vorbește cu gazda extensiilor (numele stă și în
// `src/ui/Paleta.tsx` și `src/extensii/descoperire.ts`; o probă le ține egale, ca bucățile să nu se lege).
const EVENIMENT_EXTENSII = 'cncvs2-extensii';

/**
 * „Din Easy 3Draw…” (ADR 0342, felia 3.Cu-3): gazda extensiilor îi cere lui Easy 3Draw piesele din lista de printat (îl
 * pornește dacă e închis); cu ele, dialogul se deschide aici, iar cu lista goală se arată Easy 3Draw. Neinstalat, se deschide
 * pagina lui din bibliotecă.
 */
export function cereDinEasy3Draw(): void {
  window.dispatchEvent(new CustomEvent(EVENIMENT_EXTENSII, { detail: { deschide: ID_EASY3DRAW, imprimanta: true } satisfies CerereExtensiiPaleta }));
}
