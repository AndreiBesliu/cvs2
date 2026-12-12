/**
 * Grila CAM-ului unui element-relief sau model 3D al unei operații de relief (ADR 0310 §4, 0312, 0350 §4), din resursele aduse
 * de firul principal: relieful, din compusul straturilor vizibile, cu Z-ul mutat de planul zero (lipsă: vârful la fața plăcii)
 * și celula scalată cu matricea; modelul, din câmpul lui (`reliefDinModel`). Aceeași grilă o folosesc finisarea, degroșarea
 * (`job.ts`) și feliile pe Z ale laserului (ADR 0390 §5, felia 17.D↑d-2). Pur.
 */
import { cheieCampModel, type FinisareFoaie } from '../model/finisare.ts';
import { compusDinResurse, type ResurseRelief } from '../relief/resurse.ts';
import { reliefDinModel } from './modelCam.ts';
import type { ReliefCam } from './reliefFinisare.ts';

/**
 * Grila elementului; `gol` (1 = celulă goală) e silueta lui, pentru zona `contur` și nivelul din jur (ADR 0350, v43): la un
 * model, celulele fără rețea; la un relief, cele la cea mai joasă valoare a compusului (baza lui).
 */
export type ReliefElement =
  | { readonly ok: true; readonly r: ReliefCam & { readonly z: Float64Array }; readonly gol: Uint8Array }
  | { readonly ok: false; readonly motiv: string };

export function reliefElement(
  r: FinisareFoaie['reliefuri'][number], planZero: number | undefined, resurse: ResurseRelief | undefined,
): ReliefElement {
  if (r.forma.tip === 'model') {
    // Modelul 3D (ADR 0350 §4, felia 20.1↑d): câmpul lui, adus de firul principal, la celula lui.
    const x = (resurse ?? {})[cheieCampModel(r.forma)], camp = x && 'camp' in x ? x.camp : undefined;
    if (x && 'motivCamp' in x) return { ok: false, motiv: `${r.idLume}: câmpul modelului „${r.forma.fisier}” nu s-a putut face: ${x.motivCamp}` };
    if (!camp) return { ok: false, motiv: `${r.idLume}: rețeaua modelului „${r.forma.fisier}” nu e în acest browser: importă din nou fișierul sau deschide proiectul unde a fost importat` };
    const gol = new Uint8Array(camp.nx * camp.ny);
    for (let k = 0; k < gol.length; k++) { const v = camp.v[k]!; if (v !== v) gol[k] = 1; }
    return { ok: true, r: reliefDinModel(camp, r.forma.celula, r.matrice, planZero), gol };
  }
  const c = compusDinResurse(r.forma, resurse ?? {});
  if (!c.ok) {
    return { ok: false, motiv: `${r.idLume}: dalele reliefului nu sunt în acest browser (${c.lipsa.length} ${c.lipsa.length === 1 ? 'hartă sau dală lipsă' : 'hărți sau dale lipsă'}): deschide proiectul unde a fost făcut relieful` };
  }
  let max = -Infinity, min = Infinity;
  for (const v of c.valori) { if (v > max) max = v; if (v < min) min = v; }
  const dz = planZero !== undefined ? -planZero : -(Number.isFinite(max) ? max : 0);
  const m = r.matrice, s = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c));
  const z = new Float64Array(c.valori.length);
  const gol = new Uint8Array(c.valori.length);
  for (let k = 0; k < z.length; k++) { z[k] = c.valori[k]! + dz; if (!(c.valori[k]! > min)) gol[k] = 1; }
  return {
    ok: true, gol,
    r: { nx: r.forma.nx, ny: r.forma.ny, celula: r.forma.celula * s, z, m: { a: m.a / s, b: m.b / s, c: m.c / s, d: m.d / s, e: m.e, f: m.f } },
  };
}
