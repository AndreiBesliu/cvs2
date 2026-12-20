/**
 * Unde merge focusul la deschiderea ferestrei Aspectul (felia 28.2↑-23): pe aranjamentul ales, dacă se poate alege; altfel
 * (unul ținut, dar oprit, „în curând”), pe primul oferit. Un radio oprit nu primește focusul, care ar cădea pe pagină.
 */
export function tintaFocusAspect<T extends string>(ales: T, oferite: readonly T[]): T | undefined {
  return oferite.includes(ales) ? ales : oferite[0];
}
