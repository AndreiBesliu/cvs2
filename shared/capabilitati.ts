/**
 * Catalogul capabilităților (`PLAN.md` §3.2, termenul 28): dreptul de a folosi o funcție. Fiecare acțiune din registru
 * îl declară din prima zi, ca împărțirea pe niveluri să nu ceară refactorizare (`BRIEF.md` §4). Dreptul de acces al
 * contului se calculează doar pe server; nivelurile abonamentelor le aleg din catalogul acesta (ADR 0400).
 *
 * Catalogul e comun clientului și serverului, deci nu importă nimic din `src/`.
 */
export const CAPABILITATI = [
  /** Desenul și editarea vectorilor, local. */
  'desen',
  /** Operațiile CAM și previzualizarea traseului. */
  'cam',
  /** Exportul programului G-code pentru mașină. */
  'export-gcode',
  /** Exportul vectorial (DXF, SVG, PDF, EPS). */
  'export-vectori',
  /** Senderul: trimiterea programului la mașină. */
  'masina',
  /** Scrierea datelor omului în cont (biblioteca de freze, ADR 0300 §7); citirea lor rămâne oricând. */
  'cloud',
  /** Relieful și 3D din modele: straturile, finisarea și degroșarea lor (ADR 0400, nivelurile Pro și Atelier). */
  '3d',
  /** Mai multe foi pe proiect și exportul „Toate foile” (ADR 0400). */
  'planse',
  /** Posturile atelierelor: NcStudio, RichAuto, Syntec, Mach3 / Mach4 (ADR 0400). */
  'posturi-atelier',
] as const;

export type Capabilitate = (typeof CAPABILITATI)[number];

export function esteCapabilitate(x: string): x is Capabilitate {
  return (CAPABILITATI as readonly string[]).includes(x);
}
