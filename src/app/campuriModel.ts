/**
 * Câmpurile modelelor 3D pentru CAM (ADR 0350 §4, felia 20.1↑d-2): pe firul principal, rețeaua fiecărui model degroșat sau
 * finisat pe foaie se citește din baza modelelor (`cncvs2-modele`), câmpul ei conservativ se face în workerul modelului, la
 * celula și așezarea din document, și se pune printre resursele CAM-ului, sub `cheieCampModel`. O rețea lipsă (un proiect adus
 * din alt browser), octeții stricați sau o grilă refuzată nu dau nimic: lucrarea refuză atunci finisarea, cu motivul ei.
 * Adus la cerere, doar pentru o foaie cu un model de tăiat.
 */
import { cheieCampModel, modeleFinisare } from '../model/finisare.ts';
import type { Document } from '../model/document.ts';
import { grilaModel } from '../model3d/camp.ts';
import { reteaDinOcteti } from '../model3d/retea.ts';
import { modelInBazin } from '../jobs/bazinModel.ts';
import type { ResurseRelief } from '../relief/resurse.ts';
import { citesteRetea } from './modelStocare.ts';

type Citeste = (amprenta: string) => Promise<Uint8Array<ArrayBuffer> | null>;

/** Câmpurile modelelor tăiate pe foaia `indexFoaie`, fiecare o dată (după cheia câmpului). `citeste`: baza, înlocuibilă în probe. */
export async function resurseModele(doc: Document, indexFoaie = 0, citeste: Citeste = citesteRetea, semnal?: AbortSignal): Promise<ResurseRelief> {
  const rez: Record<string, ResurseRelief[string]> = {};
  for (const f of modeleFinisare(doc, indexFoaie)) {
    const octeti = await citeste(f.retea).catch(() => null), retea = octeti ? reteaDinOcteti(octeti) : null;
    if (!retea) continue;
    const g = grilaModel(f.marime, f.celula);
    const r = await modelInBazin(
      { tip: 'camp', retea, asezare: f.asezare, celula: f.celula, j0: 0, j1: g.ny },
      { transfera: true, ...(semnal ? { semnal } : {}) },
    );
    if (r.tip === 'camp' && r.ok) rez[cheieCampModel(f)] = { camp: { nx: r.nx, ny: r.ny, v: r.v } };
  }
  return rez;
}
