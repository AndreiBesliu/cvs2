/**
 * Câmpurile texturii în secțiunea Tăierea (ADR 0307, felia 17.A↑c), când toate operațiile alese sunt texturi: unghiul și distanța
 * dintre rânduri, lungimea scobiturilor (cea mai mică și cea mai mare), suprapunerea, adâncimea cea mai mică, forma scobiturii,
 * marginea și „Altă variantă” (o sămânță nouă pe fiecare textură aleasă, într-un pas de anulare). Valorile se scriu pe toate
 * texturile alese; cu valori diferite, câmpul e gol, iar lista arată „—”. Ușa judecă marginile fiecărei valori; potrivirea lor
 * între ele și cu freza e a lucrării.
 */
import type { ReactNode } from 'react';
import { t } from '../i18n/t.ts';
import { PLAFON, UNGHI_TEXTURA_MAXIM, type Operatie, type Piesa, type TexturaDoc } from '../model/document.ts';
import { cuTextura, samantaUrmatoare } from '../model/texturaDoc.ts';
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

export function CampuriTextura({ piese, cheie, doarCitire, oprit, onOperatii }: Props): ReactNode {
  const ops = piese.flatMap((p) => p.operatii);
  if (ops.length === 0 || !ops.every((o) => o.tip === 'textura' && o.textura)) return null;
  const comun = <T,>(f: (o: Operatie) => T): T | null => {
    const a = f(ops[0]!);
    return ops.every((o) => f(o) === a) ? a : null;
  };
  const scrie = (f: (o: Operatie) => Operatie): RezultatActiune => onOperatii(new Map(piese.map((p) => [p.id, p.operatii.map(f)])));
  const scrieTextura = (v: Partial<TexturaDoc>): RezultatActiune => scrie((o) => cuTextura(o, (x) => ({ ...x, ...v })));
  const tx = (o: Operatie): TexturaDoc => o.textura!;
  const titlu = oprit ? { title: oprit } : {};
  const camp = (eticheta: string, numeCamp: string, valoare: number | null, unitate: string, onAplica: (x: number) => RezultatActiune,
    semn = false): ReactNode => rand(eticheta, (
    <CampNumeric key={`${cheie}/${numeCamp}`} eticheta={eticheta} camp={numeCamp} valoare={valoare} unitate={unitate} semn={semn}
      dezactivat={doarCitire} {...(oprit ? { titlu: oprit } : {})} onAplica={onAplica} />
  ));
  const lista = (eticheta: string, numeCamp: string, valoare: string | null, optiuni: ReadonlyArray<readonly [string, string]>,
    onAlege: (v: string) => void): ReactNode => rand(eticheta, (
    <select key={`${cheie}/${numeCamp}`} value={valoare ?? ''} data-camp={numeCamp} aria-label={eticheta} disabled={doarCitire} {...titlu}
      onChange={(ev) => { onAlege(ev.target.value); }}>
      {valoare === null && <option value="" disabled>{t('prop.rol.diferite')}</option>}
      {optiuni.map(([x, text]) => <option key={x} value={x}>{text}</option>)}
    </select>
  ));
  const pozitiv = (f: (x: number) => Partial<TexturaDoc>) => (x: number): RezultatActiune => (x > 0 ? scrieTextura(f(x)) : GRESIT);
  return (
    <>
      {camp(t('prop.tx.unghi'), 'tx-unghi', comun((o) => tx(o).unghi), '°',
        (x) => (Math.abs(x) <= UNGHI_TEXTURA_MAXIM ? scrieTextura({ unghi: x }) : GRESIT), true)}
      {camp(t('prop.tx.pas-lateral'), 'tx-pas-lateral', comun((o) => o.pasLateral ?? Number.NaN), 'mm',
        // Ca ușa: peste 0, cel mult raza plafonului de freză (recenzia 47550282349).
        (x) => (x > 0 && x <= PLAFON.diametruScula / 2 ? scrie((o) => (o.tip === 'textura' ? { ...o, pasLateral: x } : o)) : GRESIT))}
      {camp(t('prop.tx.lungime-min'), 'tx-lungime-min', comun((o) => tx(o).lungimeMin), 'mm', pozitiv((x) => ({ lungimeMin: x })))}
      {camp(t('prop.tx.lungime-max'), 'tx-lungime-max', comun((o) => tx(o).lungimeMax), 'mm', pozitiv((x) => ({ lungimeMax: x })))}
      {camp(t('prop.tx.suprapunere'), 'tx-suprapunere', comun((o) => tx(o).suprapunere), 'mm',
        (x) => (x >= 0 ? scrieTextura({ suprapunere: x }) : GRESIT))}
      {camp(t('prop.tx.adancime-min'), 'tx-adancime-min', comun((o) => tx(o).adancimeMin), 'mm', pozitiv((x) => ({ adancimeMin: x })))}
      {lista(t('prop.tx.forma'), 'tx-forma', comun((o) => tx(o).forma), [['arc', t('prop.tx.forma.arc')], ['v', t('prop.tx.forma.v')]],
        (v) => { if (v === 'arc' || v === 'v') scrieTextura({ forma: v }); })}
      {lista(t('prop.tx.margine'), 'tx-margine', comun((o) => tx(o).margine),
        [['inauntru', t('prop.tx.margine.inauntru')], ['centru', t('prop.tx.margine.centru')]],
        (v) => { if (v === 'inauntru' || v === 'centru') scrieTextura({ margine: v }); })}
      {rand(t('prop.tx.varianta.eticheta'), (
        <button type="button" key={`${cheie}/tx-varianta`} data-camp="tx-varianta" disabled={doarCitire}
          title={oprit ?? t('prop.tx.varianta.titlu')}
          onClick={() => { scrie((o) => cuTextura(o, (x) => ({ ...x, samanta: samantaUrmatoare(x.samanta) }))); }}>
          {t('prop.tx.varianta')}
        </button>
      ))}
    </>
  );
}
