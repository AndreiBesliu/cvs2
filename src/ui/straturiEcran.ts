import { semnal } from './CipuriVedere.tsx';

/**
 * Straturile ascunse sau blocate doar pe ecran (ADR 0254, felia 28.2↑-14): fila Vectori a Clasicului le scrie aici, ca
 * instanțe ale foii active. Pânza nu desenează instanțele `ascunse`, iar clicul și cadrul nu aleg nici `ascunse`, nici
 * `blocate`. Documentul, traseul și exportul nu le văd: ce se taie hotărăsc rolurile.
 */
export type StraturiEcran = { readonly ascunse: ReadonlySet<string>; readonly nealegibile: ReadonlySet<string> };
export const straturiEcran = semnal<StraturiEcran | null>(null);
