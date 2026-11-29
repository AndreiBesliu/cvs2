/**
 * Formatele ferestrei exportului (ADR 0294, felia 28.8↑v): G-code-ul pentru mașină și vectorii foii (ADR 0088, 0089).
 * Cartonașele lor stau sub titlul ferestrei, în ordinea de aici.
 */
export const FORMATE_EXPORT = ['gcode', 'dxf', 'svg', 'pdf', 'eps'] as const;
export type FormatExport = (typeof FORMATE_EXPORT)[number];
/** Un format de vectori: tot ce nu e G-code. */
export type FormatVectori = Exclude<FormatExport, 'gcode'>;
