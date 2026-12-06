/**
 * Formatele ferestrei exportului (ADR 0294, felia 28.8↑v): G-code-ul pentru mașină, vectorii foii (ADR 0088, 0089) și
 * laserul (ADR 0390, felia 17.D↑b: vectorii pe straturile laserului, SVG sau DXF). Cartonașele lor stau sub titlul ferestrei,
 * în ordinea de aici.
 */
export const FORMATE_EXPORT = ['gcode', 'dxf', 'svg', 'pdf', 'eps', 'laser'] as const;
export type FormatExport = (typeof FORMATE_EXPORT)[number];
/** Un format de vectori: tot ce nu e G-code (și laserul, care e tot un fișier de vectori). */
export type FormatVectori = Exclude<FormatExport, 'gcode'>;
