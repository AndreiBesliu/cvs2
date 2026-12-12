/**
 * Feliile pe Z ale foii (ADR 0390 §5, precizarea din 06.12, felia 17.D↑d-2), pentru exportul laserului: fiecare relief sau model
 * 3D cu o finisare sau o degroșare (o dată, cu valorile finisării dacă o are), pe grila CAM-ului (`reliefElement`: aceeași cu a
 * finisării), cu podeaua operației, feliat cu pasul dat (`feliiPeZ`). Rulează în workerul CAM (cererea `felii-laser`, `src/jobs/calculCam.ts`); documentul
 * e cel văzut din foaie (`doarFoaia`), cu resursele aduse de firul principal. Pur.
 */
import { MOTIV_PODEA_LA_FATA, podeaOperatiei, reliefElement } from './reliefElement.ts';
import { feliiPeZ, type FeliiLaser } from '../io/feliiZ.ts';
import type { Document } from '../model/document.ts';
import { degrosariFoaie, finisariFoaie } from '../model/finisare.ts';
import type { ResurseRelief } from '../relief/resurse.ts';

export type RezultatFeliiLaser = { readonly ok: true; readonly elemente: FeliiLaser } | { readonly ok: false; readonly motiv: string };

export function feliiLaserFoaie(doc: Document, resurse: ResurseRelief | undefined, pas: number): RezultatFeliiLaser {
  const vazute = new Set<string>();
  const elemente: { element: string; felii: ReturnType<typeof feliiPeZ> }[] = [];
  // Finisările întâi: un relief cu amândouă se feliază cu podeaua finisării (planul zero e același; lucrarea refuză altfel).
  for (const f of [...finisariFoaie(doc, 0), ...degrosariFoaie(doc, 0)]) {
    const o = f.operatie, planZero = (o.tip === 'degrosare' ? o.degrosare : o.finisare)?.planZero;
    for (const r of f.reliefuri) {
      if (vazute.has(r.idLume)) continue;
      vazute.add(r.idLume);
      const g = reliefElement(r, planZero, resurse);
      if (!g.ok) return g;
      // Podeaua (felia 19.1↑l): la planul zero al acestui relief, dacă operația o cere; altfel adâncimea ei.
      const adancime = podeaOperatiei(o, [{ z: g.r.z, dz: g.dz }]);
      if (adancime === null) return { ok: false, motiv: `${r.idLume}: ${MOTIV_PODEA_LA_FATA}` };
      const felii = feliiPeZ(g.r, adancime, pas);
      if (felii.length > 0) elemente.push({ element: r.idLume, felii });
    }
  }
  return { ok: true, elemente };
}
