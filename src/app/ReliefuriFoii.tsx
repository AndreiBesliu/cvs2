import { useEffect, useMemo, useRef, useState } from 'react';
import type { ImaginePeFoaie } from '../canvas/protocol.ts';
import type { Document } from '../model/document.ts';
import { useAnalizaRelief } from './analizaReliefTinuta.ts';
import { aduMasti, imaginiInaccesibil, locuriPlansa, semnLocuri, type LocPlansa, type MascaPlansa } from './inaccesibilPlansa.ts';
import { useInaccesibil } from './inaccesibilTinut.ts';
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
  // „Unde nu ajunge freza” (ADR 0393 §4, felia 21.B↑e): cu comutatorul pornit, masca peste imaginile lor, la cerere.
  const inaccesibil = useInaccesibil();
  const locuriAcum = useMemo(() => locuriPlansa(doc, indexFoaie), [doc, indexFoaie]);
  // Semnul e scurt (cheia câmpului, nu toată forma: felia 21.B↑e-2).
  const semnLoc = semnLocuri(locuriAcum);
  const locuri = useMemo(() => locuriAcum, [semnLoc]);
  const masti = useMastiPlansa(locuri, doc, indexFoaie, inaccesibil, jurnal);
  useEffect(() => {
    const m = imaginiModele(modele, deseneModele), r = imaginiReliefuri(reliefuri, desene), x = imaginiInaccesibil(locuri, masti);
    onImagini(m.length === 0 && x.length === 0 ? r : [...r, ...m, ...x]);
  }, [reliefuri, desene, modele, deseneModele, locuri, masti]);
  useEffect(() => { onDesene(desenePeCheie(desene, reliefuri)); }, [desene, reliefuri]);
  return null;
}

type Calcul = typeof import('./inaccesibilPlansaCalcul.ts');
const GOALA: ReadonlyMap<string, MascaPlansa> = new Map();

/**
 * Măștile locurilor foii, după loc, cât comutatorul e pornit (oprit: nimic). Judecata vine la cerere; o editare care nu atinge
 * ce se judecă (o mutare, alt nume) nu reia nimic și nu anulează un calcul în curs: cheia ține doar locurile, câmpurile, scara
 * și frezele.
 */
function useMastiPlansa(locuri: readonly LocPlansa[], doc: Document, indexFoaie: number, pornit: boolean, jurnal: (e: unknown) => void): ReadonlyMap<string, MascaPlansa> {
  const [calc, setCalc] = useState<Calcul | null>(null);
  const areLoc = locuri.length > 0;
  useEffect(() => {
    if (!pornit || !areLoc || calc) return undefined;
    let viu = true;
    import('./inaccesibilPlansaCalcul.ts').then((m) => { if (viu) setCalc(m); }, (e: unknown) => { jurnal(e); });
    return () => { viu = false; };
  }, [pornit, areLoc, calc]);
  const lista = useMemo(() => (calc && pornit && areLoc ? calc.deJudecatPlansa(doc, locuri, indexFoaie) : null), [calc, pornit, areLoc, doc, locuri, indexFoaie]);
  const cheie = calc && lista ? calc.cheiePlansa(lista) : '';
  const listaRef = useRef(lista);
  listaRef.current = lista;
  const [masti, setMasti] = useState(GOALA);
  useEffect(() => {
    const l = listaRef.current;
    if (!calc || !l || l.length === 0) {
      setMasti(GOALA);
      return undefined;
    }
    const ctl = new AbortController();
    // O judecată căzută scoate masca veche (felia 21.B↑e-2): pe planșă nu rămâne harta altor date.
    void aduMasti(calc.mastiPlansa(l, ctl.signal), ctl.signal, setMasti, jurnal, calc.anulat);
    return () => { ctl.abort(); };
  }, [calc, cheie]);
  return pornit ? masti : GOALA;
}
