/**
 * Zoomul pânzei, în procente din mărimea reală: scara vederii e în pixeli CSS pe mm, iar 100 % e un ecran de 96 dpi. O singură
 * definiție, pentru cipul din bara de jos și pentru tot ce se judecă după zoom (cifrele cotelor, ADR 0330).
 */
export const PX_PE_MM = 96 / 25.4;

/** Zoomul, în procente, al unei scări (pixeli pe mm). */
export const zoomProcente = (scara: number): number => (scara / PX_PE_MM) * 100;

/** Scara (pixeli pe mm) la un zoom dat în procente. */
export const scaraLaZoom = (procente: number): number => (procente / 100) * PX_PE_MM;
