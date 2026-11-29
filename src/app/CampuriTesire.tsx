/**
 * Câmpurile teșirii în secțiunea Tăierea (ADR 0306 §3, felia 16.B↑d-3), când toate operațiile alese sunt teșiri: peretele (în V,
 * rotunjit sau scobit; linia frântă din document doar se arată), unghiul sau raza lui și pasul lateral. Valorile se scriu pe
 * toate teșirile alese; cu valori diferite, câmpul e gol, iar lista arată „—”. Potrivirea cu freza și cu desenul e a lucrării.
 */
import type { ReactNode } from 'react';
import { t } from '../i18n/t.ts';
import type { Operatie, Piesa } from '../model/document.ts';
import { cuSectiune, felPerete, sectiuneCuFel, type FelPerete } from '../model/tesireDoc.ts';
import type { RezultatActiune } from '../ui/actiuni.ts';
import { CampNumeric } from '../ui/CampNumeric.tsx';

type Props = {
  readonly piese: readonly Piesa[];
  readonly cheie: string;
  readonly doarCitire: boolean;
  readonly oprit?: string;
  readonly onOperatii: (noi: ReadonlyMap<string, readonly Operatie[]>) => RezultatActiune;
};

const rand = (eticheta: string, valoare: ReactNode): ReactNode => (
  <div className="prop-rand" key={eticheta}><dt>{eticheta}</dt><dd>{valoare}</dd></div>
);

const GRESIT: RezultatActiune = { ok: false, motiv: 'motiv.operatie-invalida' };

export function CampuriTesire({ piese, cheie, doarCitire, oprit, onOperatii }: Props): ReactNode {
  const ops = piese.flatMap((p) => p.operatii);
  if (ops.length === 0 || !ops.every((o) => o.tip === 'tesire' && o.tesire)) return null;
  const comun = <T,>(f: (o: Operatie) => T): T | null => {
    const a = f(ops[0]!);
    return ops.every((o) => f(o) === a) ? a : null;
  };
  const scrie = (f: (o: Operatie) => Operatie): RezultatActiune => onOperatii(new Map(piese.map((p) => [p.id, p.operatii.map(f)])));
  const sectiune = (o: Operatie) => o.tesire!.sectiune;
  const fel = comun((o) => felPerete(sectiune(o)));
  const titlu = oprit ? { title: oprit } : {};
  const camp = (eticheta: string, numeCamp: string, valoare: number | null, unitate: string, onAplica: (x: number) => RezultatActiune): ReactNode => (
    <CampNumeric key={`${cheie}/${numeCamp}`} eticheta={eticheta} camp={numeCamp} valoare={valoare} unitate={unitate}
      dezactivat={doarCitire} {...(oprit ? { titlu: oprit } : {})} onAplica={onAplica} />
  );
  const alegeFel = (v: string): void => {
    if (v !== 'v' && v !== 'convex' && v !== 'concav') return;
    scrie((o) => cuSectiune(o, (s, x) => sectiuneCuFel(s, v, x.adancime)));
  };
  const optiune = (f: FelPerete): ReactNode => <option key={f} value={f} disabled={f === 'puncte'}>{t(`prop.tes.perete.${f}`)}</option>;
  return (
    <>
      {rand(t('prop.tes.perete'), (
        <select key={`${cheie}/tes-perete`} value={fel ?? ''} data-camp="tes-perete" aria-label={t('prop.tes.perete')} disabled={doarCitire} {...titlu}
          onChange={(ev) => { alegeFel(ev.target.value); }}>
          {fel === null && <option value="" disabled>{t('prop.rol.diferite')}</option>}
          {optiune('v')}
          {optiune('convex')}
          {optiune('concav')}
          {fel === 'puncte' && optiune('puncte')}
        </select>
      ))}
      {fel === 'v' && rand(t('prop.tes.unghi'), camp(t('prop.tes.unghi'), 'tes-unghi', comun((o) => { const s = sectiune(o); return s.fel === 'v' ? s.unghi : Number.NaN; }), '°',
        (x) => (x > 0 && x < 180 ? scrie((o) => cuSectiune(o, () => ({ fel: 'v', unghi: x }))) : GRESIT)))}
      {(fel === 'convex' || fel === 'concav') && rand(t('prop.tes.raza'), camp(t('prop.tes.raza'), 'tes-raza',
        comun((o) => { const s = sectiune(o); return s.fel === 'rotund' ? s.raza : Number.NaN; }), 'mm',
        (x) => (x > 0 ? scrie((o) => cuSectiune(o, (s) => (s.fel === 'rotund' ? { ...s, raza: x } : s))) : GRESIT)))}
      {rand(t('prop.tes.pas-lateral'), camp(t('prop.tes.pas-lateral'), 'tes-pas-lateral', comun((o) => o.pasLateral ?? Number.NaN), 'mm',
        (x) => (x > 0 ? scrie((o) => (o.tip === 'tesire' ? { ...o, pasLateral: x } : o)) : GRESIT)))}
    </>
  );
}
