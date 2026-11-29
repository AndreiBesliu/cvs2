/**
 * Calculul workerului modelului 3D (ADR 0350 §3, ADR 0351; felia 20.1↑b): fișierul → rețeaua canonică, cu amprenta și
 * cutia ei, și o bandă de rânduri a câmpului conservativ al unei rețele așezate. Fără stare între cereri (ADR 0015): o
 * bandă cere rețeaua, așezarea, celula și rândurile ei, deci benzile unui câmp mare se pot împărți pe mai multe workere.
 * Refuzurile (formatul, plafonul, așezarea, grila, banda) sunt date, nu erori.
 */
import { cutieAsezata, motivAsezare, pregateste, type Asezare3D } from '../model3d/asezare.ts';
import { campBanda, grilaModel, motivGrilaModel } from '../model3d/camp.ts';
import { amprentaRetea, cutieRetea, type Retea } from '../model3d/retea.ts';
import { citesteStl, type MotivStl } from '../model3d/stl.ts';

export type CerereModel =
  | { readonly tip: 'citeste'; readonly format: 'stl'; readonly fisier: Uint8Array<ArrayBuffer> }
  | {
    readonly tip: 'camp'; readonly retea: Retea; readonly asezare: Asezare3D;
    /** Celula, în mm, și rândurile [j0, j1) cerute (j în sus). */
    readonly celula: number; readonly j0: number; readonly j1: number;
  };

export type RaspunsModel =
  | {
    readonly tip: 'citeste'; readonly ok: true; readonly retea: Retea; readonly amprenta: string;
    readonly triunghiuri: number; readonly scoase: number; readonly fel: 'binar' | 'ascii';
    /** Cutia rețelei, în unitățile fișierului. */
    readonly cutie: { readonly min: readonly [number, number, number]; readonly max: readonly [number, number, number] };
  }
  | { readonly tip: 'citeste'; readonly ok: false; readonly motiv: MotivStl; readonly triunghiuri?: number }
  | {
    readonly tip: 'camp'; readonly ok: true; readonly nx: number; readonly ny: number;
    readonly marime: readonly [number, number, number]; readonly j0: number; readonly j1: number;
    /** Rândurile cerute: `v[(j − j0) · nx + i]`, NaN unde rețeaua lipsește. */
    readonly v: Float32Array<ArrayBuffer>;
  }
  | { readonly tip: 'camp'; readonly ok: false; readonly motiv: 'unitate' | 'fata' | 'tura' | 'unghiuri' | 'scara' | 'celula' | 'latura' | 'banda' };

export async function raspundeModel(c: CerereModel): Promise<{ readonly raspuns: RaspunsModel; readonly transfer: ArrayBuffer[] }> {
  if (c.tip === 'citeste') {
    const r = citesteStl(c.fisier);
    if (!r.ok) return { raspuns: { tip: 'citeste', ...r }, transfer: [] };
    const raspuns: RaspunsModel = {
      tip: 'citeste', ok: true, retea: r.T, amprenta: await amprentaRetea(r.T), triunghiuri: r.T.length / 9, scoase: r.scoase, fel: r.fel,
      cutie: cutieRetea(r.T),
    };
    return { raspuns, transfer: [r.T.buffer] };
  }
  const rauA = motivAsezare(c.asezare);
  if (rauA !== null) return { raspuns: { tip: 'camp', ok: false, motiv: rauA }, transfer: [] };
  const p = pregateste(c.asezare), cutie = cutieAsezata(c.retea, p), rauG = motivGrilaModel(cutie.marime, c.celula);
  if (rauG !== null) return { raspuns: { tip: 'camp', ok: false, motiv: rauG }, transfer: [] };
  const g = grilaModel(cutie.marime, c.celula);
  if (!(Number.isInteger(c.j0) && Number.isInteger(c.j1) && c.j0 >= 0 && c.j0 < c.j1 && c.j1 <= g.ny)) {
    return { raspuns: { tip: 'camp', ok: false, motiv: 'banda' }, transfer: [] };
  }
  const v = campBanda(c.retea, p, cutie.min, c.celula, g.nx, c.j0, c.j1);
  return { raspuns: { tip: 'camp', ok: true, ...g, marime: cutie.marime, j0: c.j0, j1: c.j1, v }, transfer: [v.buffer] };
}
