/**
 * Rețeta unui strat din formă, redeschisă (ADR 0325 §1, răspunsul 1a, felia 19.1↑c): profilul și valorile lui, cu aceleași
 * contururi. „Refă stratul” calculează harta nouă în workerul reliefului (`reliefReteta.ts`, adus la primul clic) și o pune în
 * același strat, cu rețeta nouă (numele, modul și ochiul rămân), prin registru: un pas de anulare.
 */
import { useState, type ReactNode } from 'react';
import { t } from '../i18n/t.ts';
import type { FormaRelief, StratRelief } from '../model/document.ts';
import { parametriReteta } from '../relief/reteta.ts';
import type { RezultatActiune } from '../ui/actiuni.ts';
import { useLimba } from '../ui/useLimba.ts';
import { campuriDin, CampuriProfilForm, parametriDin, type CampuriProfil } from './campuriProfil.tsx';

const IMPLICITE: CampuriProfil = { profil: 'cupola', inaltime: '5', unghi: '45', raza: '3', start: '0', limita: '', scara: '1' };

/** Stările fără text propriu au mesajul lor (`prop.relief.reteta.*`); celelalte îl poartă. */
type Stare = 'lucru' | 'acelasi' | 'schimbat' | 'eroare';

type Props = {
  readonly forma: FormaRelief;
  readonly strat: StratRelief;
  readonly dezactivat: boolean;
  readonly titlu?: string | undefined;
  /** Forma reliefului acum: o refacere terminată după o schimbare a lui nu scrie peste ea. */
  readonly formaAcum: () => FormaRelief;
  readonly onSchimba: (f: FormaRelief) => RezultatActiune;
  readonly onInchide: () => void;
};

export function EditareReteta({ forma: f, strat: st, dezactivat, titlu, formaAcum, onSchimba, onInchide }: Props): ReactNode {
  const limba = useLimba();
  const [c, setC] = useState<CampuriProfil>(() => (st.reteta ? campuriDin(parametriReteta(st.reteta), limba === 'ro', IMPLICITE) : IMPLICITE));
  const [stare, setStare] = useState<{ readonly stare: Stare } | { readonly stare: 'ok' | 'refuz' | 'camp'; readonly text: string } | null>(null);
  const nume = st.nume ?? st.id;
  const refa = (): void => {
    const p = parametriDin(c);
    if ('camp' in p) { setStare({ stare: 'camp', text: t(p.motiv, { camp: p.camp }) }); return; }
    const vechi = formaAcum();
    setStare({ stare: 'lucru' });
    import('./reliefReteta.ts').then((m) => m.cuParametriNoi(f, st.id, p)).then((r) => {
      if (!r.ok) { setStare({ stare: 'refuz', text: t('prop.relief.reteta.refuz', { motiv: r.motiv }) }); return; }
      if (!r.forma) { setStare({ stare: 'acelasi' }); return; }
      if (formaAcum() !== vechi) { setStare({ stare: 'schimbat' }); return; }
      const a = onSchimba(r.forma);
      setStare(a.ok ? { stare: 'ok', text: t('prop.relief.reteta.ok', { nume }) } : { stare: 'refuz', text: t(a.motiv) });
    }, () => { setStare({ stare: 'eroare' }); });
  };
  return (
    <div className="prop-reteta" data-testid="prop-reteta" data-strat={st.id}>
      <p className="prop-grup">{t('prop.relief.reteta', { nume })}</p>
      <p className="prop-nota-piesa">{t('prop.relief.reteta.nota', { n: st.reteta?.contururi.length ?? 0 })}</p>
      <CampuriProfilForm c={c} schimba={(x) => { setC({ ...c, ...x }); }} prefix="strat-reteta" dezactivat={dezactivat} titlu={titlu} />
      <div className="prop-butoane">
        <button type="button" data-buton="strat-reteta-aplica" disabled={dezactivat || stare?.stare === 'lucru'} {...(titlu ? { title: titlu } : {})} onClick={refa}>
          {t('prop.relief.reteta.aplica')}
        </button>
        <button type="button" data-buton="strat-reteta-inchide" onClick={onInchide}>{t('prop.relief.reteta.inchide')}</button>
      </div>
      {stare && (
        <p className={stare.stare === 'lucru' || stare.stare === 'ok' || stare.stare === 'acelasi' ? 'prop-nota-piesa' : 'camp-motiv'} role="status"
          data-testid="strat-reteta-stare" data-stare={stare.stare}>
          {'text' in stare ? stare.text : t(`prop.relief.reteta.${stare.stare}`)}
        </p>
      )}
    </div>
  );
}
