/**
 * Vectorii unei piese 3D ca import (ADR 0342, felia 3.Ct): câte o piesă pe grup (pe treaptă), toate din aceeași pagină
 * (cutia plasei așezate, colțul ei de jos în 0), deci aliniate, intrate împreună (`impreuna`, ca culorile unei imagini
 * trasate, ADR 0221 §6) într-un singur pas de anulare, prin `document.importa`. Laturile vin din imbricare (exteriorul,
 * golurile); numele le dă fereastra, cu înălțimile, în limba ei (tăiat la plafonul numelor).
 */
import { laturiDinImbricare } from '../io/imbricare.ts';
import { pregateste, type ImportPregatit } from '../io/piesa.ts';
import { PLAFON_IMPORT } from '../io/svgCoduri.ts';
import { PLAFON } from '../model/document.ts';
import type { GrupVectori } from '../model3d/vectori.ts';

/**
 * Importul pregătit: prima piesă, cu celelalte în `impreuna`; null fără grupuri; `includeri` când imbricarea trece de
 * bugetul importului (`PLAFON_IMPORT.includeri`).
 */
export function pregatitVectori(grupuri: readonly GrupVectori[], pagina: { readonly latime: number; readonly inaltime: number },
  nume: (g: GrupVectori, i: number) => string): ImportPregatit | null | 'includeri' {
  const piese: ImportPregatit[] = [];
  for (const [i, g] of grupuri.entries()) {
    const cai = g.contururi.map((c) => ({ varfuri: c.varfuri, inchis: true }));
    if (cai.length === 0) continue;
    const laturi = laturiDinImbricare(cai, PLAFON_IMPORT.includeri);
    if (!laturi) return 'includeri';
    piese.push(pregateste({ nume: nume(g, i).slice(0, PLAFON.numeLungime), cai, laturi, pagina }));
  }
  const [prima, ...rest] = piese;
  if (!prima) return null;
  return rest.length > 0 ? { ...prima, impreuna: rest } : prima;
}
