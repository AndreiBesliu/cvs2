import { useEffect, useRef } from 'react';
import type { Capabilitate } from '../../shared/capabilitati.ts';
import type { CheieSimpla } from '../i18n/t.ts';
import type { Actiune, Registru } from '../ui/actiuni.ts';

/**
 * Acțiunile modulelor aduse la cerere (ADR 0254 §2, felia 28.2↑-7): Mașina (`PanouMasina.tsx`), „Salvează ca rol…”
 * (`PanouRoluri.tsx`), „Animează” (`CipTimpTraseu.tsx`). Cât e montat, modulul își pune acțiunile în registrul documentului
 * (modulul editării, mereu montat în Proiectare, îl dă la montare: `registruModulelor`) și le scoate la demontare; carcasa le întreabă și le rulează ca pe ale ei,
 * fără ramuri noi. Un rând al unui modul nemontat lipsește din paletă. Etichetele sunt ale butoanelor lor.
 */
let tinta: Registru<never> | null = null;
// Modulele montate înaintea editării (în aceeași randare, efectele copiilor vin întâi) își așteaptă registrul.
const asteapta = new Set<() => void>();
/** Registrul documentului, dat de modulul editării la montare; cine aștepta își pune atunci rândurile. */
export function registruModulelor(r: Registru<never> | null): void {
  tinta = r;
  if (r) for (const f of [...asteapta]) f();
}

export type DescriereModul = { readonly id: string; readonly eticheta: CheieSimpla; readonly capabilitate?: Capabilitate };
export type PurtareModul = { readonly activa: () => true | CheieSimpla; readonly ruleaza: () => void };

export function useActiuniModul(descrieri: readonly DescriereModul[], purtare: (id: string) => PurtareModul | undefined): void {
  const ref = useRef(purtare);
  ref.current = purtare;
  useEffect(() => {
    const puse = descrieri.map((d): Actiune<never> => ({
      id: d.id, eticheta: d.eticheta, capabilitate: d.capabilitate ?? 'desen',
      activa: () => ref.current(d.id)?.activa() ?? 'motiv.actiune-necunoscuta',
      ruleaza: () => { ref.current(d.id)?.ruleaza(); },
    }));
    let m: Map<string, Actiune<never>> | null = null;
    const pune = (): void => {
      asteapta.delete(pune);
      if (!tinta) return;
      m = tinta.actiuni as Map<string, Actiune<never>>;
      for (const a of puse) m.set(a.id, a);
    };
    if (tinta) pune(); else asteapta.add(pune);
    return () => {
      asteapta.delete(pune);
      const harta = m;
      if (harta) for (const a of puse) if (harta.get(a.id) === a) harta.delete(a.id);
    };
  }, [descrieri]);
}

export const ACTIUNI_MASINA: readonly DescriereModul[] = [
  { id: 'masina.conecteaza-usb', eticheta: 'masina.conecteaza' },
  { id: 'masina.conecteaza-wifi', eticheta: 'masina.conecteaza-wifi' },
  { id: 'masina.porneste', eticheta: 'masina.start', capabilitate: 'masina' },
  { id: 'masina.pauza', eticheta: 'masina.pauza' },
  { id: 'masina.opreste', eticheta: 'masina.opreste' },
  { id: 'masina.deschide-program', eticheta: 'actiune.deschide-in-masina', capabilitate: 'masina' },
];
export const ACTIUNI_ROL: readonly DescriereModul[] = [{ id: 'taiere.salveaza-rol', eticheta: 'prop.rol.salveaza' }];
export const ACTIUNI_ANIMATIE: readonly DescriereModul[] = [{ id: 'trasee.animeaza', eticheta: 'animatie.porneste' }];
export const ACTIUNI_MODULE: readonly DescriereModul[] = [...ACTIUNI_MASINA, ...ACTIUNI_ROL, ...ACTIUNI_ANIMATIE];
