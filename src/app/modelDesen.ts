/**
 * Modelele 3D ale foii pe planșă (ADR 0350 §8, felia 20.1↑c-7): pentru fiecare element `model` din lume, imaginea lui umbrită
 * văzută de sus (din câmpul conservativ, cel care se taie), la locul elementului, ca la relief. Cheia desenului e rețeaua,
 * așezarea și celula: aceleași, același desen, oricâte instanțe. Adus cu `ReliefuriFoii`, la cerere, doar când foaia are un
 * relief sau un model; calculul (baza modelelor și workerul) vine la cerere, din `modelDesenCalcul.ts`.
 */
import { useEffect, useMemo, useState } from 'react';
import type { ImaginePeFoaie } from '../canvas/protocol.ts';
import type { Matrice } from '../geom/matrice.ts';
import type { Document, FormaModel } from '../model/document.ts';
import { elementeFoaie } from '../model/lume.ts';
import { asezareDreptunghi } from './reliefDesen.ts';
import type { DesenModel } from './modelDesenCalcul.ts';

export type { DesenModel } from './modelDesenCalcul.ts';

/** Un model pe foaie: id-ul lui în lume, forma, cheia desenului și matricea elementului. */
export type ModelPeFoaie = { readonly id: string; readonly forma: FormaModel; readonly cheie: string; readonly matrice: Matrice };

/** Cheia desenului unui model: rețeaua, așezarea și celula (mărimea vine din ele) și felia (umbrită pe fereastra ei, felia 21.C↑c-3). */
export function cheieModel(f: FormaModel): string {
  return JSON.stringify(f.felie ? [f.retea, f.asezare, f.celula, [f.felie.jos, f.felie.sus]] : [f.retea, f.asezare, f.celula]);
}

/** Modelele foii `indexFoaie`, în ordinea elementelor (fără niciunul: lista goală). */
export function modeleFoaie(doc: Document, indexFoaie: number): ModelPeFoaie[] {
  const r: ModelPeFoaie[] = [];
  for (const e of elementeFoaie(doc, indexFoaie)) {
    if (e.forma.tip === 'model') r.push({ id: e.idLume, forma: e.forma, cheie: cheieModel(e.forma), matrice: e.matrice });
  }
  return r;
}

const FARA: readonly ImaginePeFoaie[] = [];

/**
 * Pură: imaginile modelelor pentru pânză. Un desen făcut acoperă grila previzualizării lui (latura × celula ei, din colțul de
 * jos al rețelei așezate); unul care lipsește încă (ori rețeaua lipsă din browser) arată doar locul, cât mărimea așezată.
 */
export function imaginiModele(modele: readonly ModelPeFoaie[], desene: ReadonlyMap<string, DesenModel | null>): readonly ImaginePeFoaie[] {
  if (modele.length === 0) return FARA;
  return modele.map((m) => {
    const d = desene.get(m.cheie) ?? null, u = d?.umbrit ?? null;
    const loc = u && d ? asezareDreptunghi(u.latime * d.celula, u.inaltime * d.celula, m.matrice)
      : asezareDreptunghi(m.forma.marime[0], m.forma.marime[1], m.matrice);
    return {
      id: m.id, sursa: `model:${m.cheie}`, ...loc, opacitate: 1, octeti: null,
      ...(u ? { pixeli: { latime: u.latime, inaltime: u.inaltime, rgba: u.rgba } } : {}),
      cuSelectia: true,
    };
  });
}

const GOALA: ReadonlyMap<string, DesenModel | null> = new Map();

/**
 * Desenele modelelor date, după cheie: imaginea umbrită, ori null dacă rețeaua lipsește din browser (ori desenul a căzut);
 * ce încă se calculează nu e în hartă. Un desen făcut rămâne cât stă aplicația deschisă, cu plafonul desenelor reliefului.
 */
export function useDesenModele(modele: readonly ModelPeFoaie[], jurnal: (e: unknown) => void): ReadonlyMap<string, DesenModel | null> {
  const [harta, setHarta] = useState(GOALA);
  const lipsa = useMemo(() => {
    const m = new Map<string, FormaModel>();
    for (const x of modele) if (!harta.has(x.cheie)) m.set(x.cheie, x.forma);
    return m;
  }, [modele, harta]);
  const cheie = [...lipsa.keys()].sort().join('\n');
  const folosite = new Set(modele.map((m) => m.cheie));
  useEffect(() => {
    if (lipsa.size === 0) return undefined;
    let viu = true;
    import('./modelDesenCalcul.ts').then(async (m) => {
      const facute = await Promise.all([...lipsa].map(async ([k, f]) => [k, await m.deseneazaModel(f).catch((e: unknown) => { jurnal(e); return null; })] as const));
      if (viu) setHarta((h) => m.cuPlafon(h, facute, folosite));
    }).catch((e: unknown) => { jurnal(e); });
    return () => { viu = false; };
  }, [cheie]);
  return harta;
}
