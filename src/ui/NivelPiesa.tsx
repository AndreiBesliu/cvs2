import type { ReactElement } from 'react';
import '../i18n/carcasa.ts';
import '../i18n/export.ts';
import { t } from '../i18n/t.ts';
import { textNumar } from './numar.ts';
import { useLimba } from './useLimba.ts';
import { mesajeGata } from '../i18n/laCerere.ts';

/** Mesajele modulului, ca date (ADR 0086): cine îl încarcă le așteaptă (`cuMesaje`); un refuz îl vede tot el. */
export const mesaje = mesajeGata();
mesaje.catch(() => undefined);

/**
 * O operație, cum o arată arborele proiectului. Operația din document (ADR 0025) are aceeași formă, deci trece direct,
 * fără copie: interfața nu importă modelul (ajunge la domeniu doar prin registrul de acțiuni), primește date gata.
 */
export type OperatieArbore = {
  readonly id: string;
  /** Felul (ADR 0069, ADR 0087, ADR 0090): pe un buzunar, o găurire și un V-carve, rândul nu spune latura, ci felul. */
  readonly tip?: 'profil' | 'buzunar' | 'gaurire' | 'vcarve' | 'finisare' | 'degrosare' | 'tesire' | 'textura';
  readonly latura: 'exterior' | 'interior' | 'pe-linie' | 'stanga' | 'dreapta';
  readonly noduri: readonly string[];
  readonly adancime: number;
  readonly pas: number;
  readonly scula: { readonly numar: number; readonly diametru: number };
  /** Freza dreaptă a fundului plat al unui V-carve (ADR 0091). */
  readonly fundPlat?: { readonly scula: { readonly numar: number; readonly diametru: number } };
  /**
   * Incrustația: în V pe un V-carve (ADR 0170), cu lemnul din jurul dopului (fața coborâtă sau banda îngustă, ADR 0172), sau
   * cu pereți drepți pe un buzunar (ADR 0171); operația își are dopul, în fișierul lui.
   */
  readonly incrustatie?: { readonly fel: 'v'; readonly joc: number; readonly jurDop?: 'fata' | 'banda' } | { readonly fel: 'drept'; readonly jocLateral: number };
  /** Perna unei teșiri (ADR 0306 §4): rândul spune perna, ridicată sau adâncită, nu teșirea. */
  readonly perna?: { readonly sens: 'ridicat' | 'adancit' };
};

/**
 * Nivelul de sub o instanță în arborele proiectului (prototipul A, adus în carcasa B): piesa, cu câte forme are, și
 * operațiile ei, câte un rând. Vine la cerere, cu mesajele lui: nu intră în pachetul de pornire. Rândurile sunt din
 * `div`-uri, nu din `li`: un rând al listei rămâne o instanță.
 */
export function NivelPiesa({ elemente, operatii }: { readonly elemente: number; readonly operatii: readonly OperatieArbore[] }): ReactElement | null {
  // Valorile exacte din document (fără exponent: `textNumar`), cu zecimala limbii, ca descrierile formelor din listă după
  // felia 3.Av și ca panoul (felia 28.1↑v-4): în română „(jocul 0,5 mm)”.
  const ro = useLimba() === 'ro';
  const n = (x: number): string => textNumar(x, ro);
  return (
    <div className="copii">
      <div className="nod" data-nod="piesa" data-icona="arbore.piesa">{t('arbore.piesa', { n: elemente })}</div>
      <div className="copii copii-piesa">
        {operatii.length === 0
          ? <div className="nod" data-nod="fara-operatii">{t('arbore.fara-operatii')}</div>
          : operatii.map((o) => (
            <div key={o.id} className="nod" data-nod="operatie" data-icona="arbore.operatie">
              {t(o.tip === 'buzunar' ? 'arbore.buzunar' : o.tip === 'gaurire' ? 'arbore.gaurire' : o.tip === 'vcarve' ? 'arbore.vcarve' : o.tip === 'finisare' ? 'arbore.finisare' : o.tip === 'degrosare' ? 'arbore.degrosare' : o.tip === 'tesire' ? (o.perna ? (o.perna.sens === 'ridicat' ? 'arbore.perna.ridicat' : 'arbore.perna.adancit') : 'arbore.tesire') : o.tip === 'textura' ? 'arbore.textura' : 'arbore.operatie', {
                n: o.noduri.length, latura: t(`export.latura.${o.latura}`), adancime: n(o.adancime), pas: n(o.pas),
                t: o.scula.numar, d: n(o.scula.diametru),
              })}
              {(o.tip === 'vcarve' || o.tip === 'tesire') && o.fundPlat && t('arbore.vcarve.fund', { t: o.fundPlat.scula.numar, d: n(o.fundPlat.scula.diametru) })}
              {o.tip === 'vcarve' && o.incrustatie?.fel === 'v'
                && t(o.incrustatie.jurDop === 'banda' ? 'arbore.vcarve.incrustatie-banda' : 'arbore.vcarve.incrustatie', { joc: n(o.incrustatie.joc) })}
              {o.tip === 'buzunar' && o.incrustatie?.fel === 'drept' && t('arbore.buzunar.incrustatie', { joc: n(o.incrustatie.jocLateral) })}
            </div>
          ))}
      </div>
    </div>
  );
}
