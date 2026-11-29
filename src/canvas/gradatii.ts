/** Gradațiile riglelor (ADR 0050 §4), pure. */

/** Pasul gradațiilor mari: 1, 2 sau 5 × 10ⁿ mm, cel mai mic care lasă cel puțin `minPx` între etichete. */
export function pasRigla(scara: number, minPx = 64): { readonly mare: number; readonly mic: number } {
  const brut = minPx / scara;
  const p = 10 ** Math.floor(Math.log10(brut));
  for (const m of [1, 2, 5, 10]) {
    if (m * p >= brut) {
      const mare = m * p;
      const diviziuni = m === 2 ? 4 : m === 5 ? 5 : 10;
      return { mare, mic: mare / diviziuni };
    }
  }
  return { mare: 10 * p, mic: p };
}

type Vedere = { readonly scara: number; readonly tx: number; readonly ty: number };
type Zona = { readonly x: number; readonly y: number; readonly w: number; readonly h: number };
type Cutie = { readonly minX: number; readonly minY: number; readonly maxX: number; readonly maxY: number };

/**
 * Unde stau riglele (ADR 0060), în pixelii pânzei: rigla de sus deasupra marginii de sus a foii, de la X 0 la lățimea ei,
 * rigla din stânga în stânga marginii din stânga, de la Y 0 la înălțimea ei; amândouă urmează foaia oriunde, și pe sub bare
 * și panouri (care plutesc deasupra pânzei). Întinderea se taie doar la marginile pânzei (`pana`), ca o riglă la un zoom mare
 * să nu fie un desen de kilometri. `null`: rigla e cu totul în afara pânzei.
 */
export function pozitiaRiglelor(v: Vedere, pana: Zona, foaie: { readonly latime: number; readonly inaltime: number }, grosime: number): {
  readonly sus: { readonly x0: number; readonly x1: number; readonly y: number } | null;
  readonly stanga: { readonly y0: number; readonly y1: number; readonly x: number } | null;
} {
  const sx0 = v.tx, sx1 = v.tx + foaie.latime * v.scara, sySus = v.ty - foaie.inaltime * v.scara, syJos = v.ty;
  const y = sySus - grosime, x = sx0 - grosime;
  const x0 = Math.max(sx0, pana.x), x1 = Math.min(sx1, pana.x + pana.w);
  const y0 = Math.max(sySus, pana.y), y1 = Math.min(syJos, pana.y + pana.h);
  const susVizibila = x1 > x0 && y + grosime > pana.y && y < pana.y + pana.h;
  const stangaVizibila = y1 > y0 && x + grosime > pana.x && x < pana.x + pana.w;
  return { sus: susVizibila ? { x0, x1, y } : null, stanga: stangaVizibila ? { y0, y1, x } : null };
}

/** Lățimea unei cifre a riglei, în pixeli (9 px monospațiat), și golul de lângă o gradație sau un capăt. */
export const LATIME_CIFRA_RIGLA = 5.5;
const GOL_RIGLA = 3;

/** Mărimea foii, cum se scrie la capătul riglei (felia 6.W↑): la sutimi, fără zerouri de coadă. */
export const textCapat = (marime: number): string => String(Math.round(marime * 100) / 100);

/**
 * Capătul riglei (felia 6.W↑): mărimea foii, scrisă în riglă, înaintea capătului ei, oricare ar fi pasul gradațiilor. `de` și
 * `la` sunt marginile etichetei, în pixeli de la originea riglei (0 al foii). `null`: rigla e prea scurtă pentru etichetă, sau
 * mărimea ori scara nu sunt numere pozitive.
 */
export function capatRigla(marime: number, scara: number): { readonly text: string; readonly de: number; readonly la: number } | null {
  if (!(marime > 0) || !(scara > 0) || !Number.isFinite(marime) || !Number.isFinite(scara)) return null;
  const text = textCapat(marime), lung = marime * scara, lat = text.length * LATIME_CIFRA_RIGLA;
  if (lung < lat + 2 * GOL_RIGLA) return null;
  const la = lung - GOL_RIGLA;
  return { text, de: la - lat, la };
}

/**
 * Eticheta unei gradații mari (scrisă după linia ei, la `GOL_RIGLA`) ar ajunge sub eticheta capătului, sau la mai puțin de
 * `GOL_RIGLA` de ea: se sare (linia gradației rămâne). Gradația din capătul foii e mereu așa.
 */
export function subCapat(mm: number, text: string, capat: { readonly de: number }, scara: number): boolean {
  return mm * scara + GOL_RIGLA + text.length * LATIME_CIFRA_RIGLA + GOL_RIGLA > capat.de;
}

/** Sub atât (mm), o formă nu iese din foaie (zgomotul de calcul al unei forme lipite de margine). */
export const EPS_COTA = 1e-6;

/**
 * Cotele formelor care ies din foaie (ADR 0060): cât ies peste fiecare margine, în mm, sau `null` pe partea pe care nu ies.
 * `forme`: cutia tuturor formelor foii (`null`: nicio formă).
 */
export function cotePeste(forme: Cutie | null, foaie: { readonly latime: number; readonly inaltime: number }): {
  readonly stanga: number | null; readonly dreapta: number | null; readonly jos: number | null; readonly sus: number | null;
} {
  const peste = (v: number): number | null => (v > EPS_COTA ? v : null);
  if (!forme) return { stanga: null, dreapta: null, jos: null, sus: null };
  return {
    stanga: peste(-forme.minX), dreapta: peste(forme.maxX - foaie.latime), jos: peste(-forme.minY), sus: peste(forme.maxY - foaie.inaltime),
  };
}
