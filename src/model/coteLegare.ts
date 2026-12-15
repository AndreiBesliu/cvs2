/**
 * „Leagă din nou” (ADR 0333 §2, felia 10.4↑z-12): după un boolean, o tăiere sau o reparație, forma e înlocuită, iar capetele
 * cotelor ei rămân dezlegate în ultimul loc văzut, chiar dacă punctul pe care stăteau există și în forma nouă. Fiecare capăt
 * dezlegat se leagă de punctul numit (vârf, mijloc, centru, cadran, cutie) aflat exact acolo, la cel mult `TOLERANTA_LEGARE`
 * (răspunsul 1a: nu ghicește); un capăt fără un astfel de punct rămâne dezlegat. Un capăt legat sau liber nu se atinge. Stă în
 * bucata cotelor (doar unealta Cote o aduce), nu în pornire.
 */
import { lipestePunct, type FelPunct, type SursaPuncte } from '../geom/lipirePuncte.ts';
import type { PunctCota } from './cote.ts';
import type { Cota, LegaturaCota } from './document.ts';

/** Cât de departe poate fi punctul formei de capăt (mm): rotunjirile unei operații pe forme, nu o lipire. */
export const TOLERANTA_LEGARE = 0.001;
const FELURI: ReadonlySet<FelPunct> = new Set(['varf', 'mijloc', 'centru', 'cadran', 'cutie']);

/** Cota cu capetele dezlegate legate din nou, câte s-au legat și câte au rămas; null dacă n-are niciun capăt dezlegat. */
export function cotaLegataDinNou(
  c: Cota, puncte: readonly PunctCota[], surse: readonly SursaPuncte<LegaturaCota>[],
): { readonly cota: Cota; readonly legate: number; readonly ramase: number } | null {
  if (!Array.isArray(c.puncte) || !puncte.some((q) => q.stare === 'dezlegata')) return null;
  let legate = 0, ramase = 0;
  const noi = c.puncte.map((a, k) => {
    const q = puncte[k];
    if (q?.stare !== 'dezlegata') return structuredClone(a);
    const t = lipestePunct(surse, [], q.p, { toleranta: TOLERANTA_LEGARE, felurile: FELURI, grila: null, peContur: false });
    if (!t?.date) {
      ramase++;
      return structuredClone(a);
    }
    legate++;
    return { ...structuredClone(a), x: t.p.x, y: t.p.y, legatura: structuredClone(t.date) };
  });
  return { cota: { ...structuredClone(c), puncte: noi }, legate, ramase };
}
