import { useEffect, useMemo } from 'react';
import type { ImaginePeFoaie } from '../canvas/protocol.ts';
import type { Document } from '../model/document.ts';
import { useAnalizaRelief } from './analizaReliefTinuta.ts';
import { imaginiModele, modeleFoaie, useDesenModele } from './modelDesen.ts';
import { desenePeCheie, imaginiReliefuri, reliefuriFoaie, useDesenReliefuri, type DesenFacut } from './reliefDesen.ts';

type Props = {
  readonly doc: Document;
  readonly indexFoaie: number;
  /** Imaginile reliefurilor pentru pânză, de fiecare dată când se schimbă un relief ori sosește un desen. */
  readonly onImagini: (imagini: readonly ImaginePeFoaie[]) => void;
  /** Desenele, după cheie (Z-ul, pentru panou). */
  readonly onDesene: (desene: ReadonlyMap<string, DesenFacut | null>) => void;
  readonly jurnal: (e: unknown) => void;
};

/**
 * Reliefurile și modelele 3D ale foii active (ADR 0310 §7, ADR 0350 §8), adusă la cerere doar când foaia are un relief sau un
 * model: aplicația ține în pornire doar
 * verificarea (`areRelief`). Nu desenează nimic: dă pânzei imaginile umbrite (peste imaginile foii, sub vectori) și panoului
 * desenele. Lista rămâne aceeași cât nu se schimbă niciun relief, ca pânza să primească pixelii doar atunci.
 */
export default function ReliefuriFoii({ doc, indexFoaie, onImagini, onDesene, jurnal }: Props) {
  // Harta arătată (ADR 0325 §6): umbrirea, înălțimile sau pantele, din vederea ținută în browser.
  const vedere = useAnalizaRelief();
  const acum = useMemo(() => reliefuriFoaie(doc, indexFoaie, vedere), [doc, indexFoaie, vedere]);
  const semn = JSON.stringify(acum.map((r) => [r.id, r.imagine, r.x, r.y, r.latime, r.inaltime, r.rotire, r.oglindita]));
  const reliefuri = useMemo(() => acum, [semn]);
  const desene = useDesenReliefuri(reliefuri, jurnal);
  // Modelele 3D ale foii (ADR 0350 §8): umbrite, văzute de sus, după reliefuri.
  const modeleAcum = useMemo(() => modeleFoaie(doc, indexFoaie), [doc, indexFoaie]);
  const semnModele = JSON.stringify(modeleAcum.map((m) => [m.id, m.cheie, m.matrice]));
  const modele = useMemo(() => modeleAcum, [semnModele]);
  const deseneModele = useDesenModele(modele, jurnal);
  useEffect(() => {
    const m = imaginiModele(modele, deseneModele), r = imaginiReliefuri(reliefuri, desene);
    onImagini(m.length === 0 ? r : [...r, ...m]);
  }, [reliefuri, desene, modele, deseneModele]);
  useEffect(() => { onDesene(desenePeCheie(desene, reliefuri)); }, [desene, reliefuri]);
  return null;
}
