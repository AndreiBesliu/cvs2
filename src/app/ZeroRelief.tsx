/**
 * „Zero și Zero Rest” în panoul Proprietăți (ADR 0325 §2, răspunsul 3a, felia 19.1↑d): pe un strat al reliefului ales, cu
 * regiunea vectorilor aleși alături, celulele dinăuntru (Zero) sau din afară (Zero Rest) devin goale (implicit) sau 0. Un strat
 * cu rețetă devine copt (răspunsul 2a), spus înainte. Calculul e adus la primul clic (`reliefZero.ts`, workerul reliefului), iar
 * forma nouă trece prin registru (`document.forma`, un pas de anulare).
 */
import { useState, type ReactNode } from 'react';
import { t } from '../i18n/t.ts';
import type { FelZero, UndeZero } from '../jobs/calculRelief.ts';
import type { Document, FormaRelief } from '../model/document.ts';
import type { RezultatActiune } from '../ui/actiuni.ts';

type Stare = 'lucru' | 'ok' | 'acelasi' | 'fara-forme' | 'neuniform' | 'lipsa' | 'regiune' | 'gol' | 'eroare' | 'schimbat' | 'refuz';

type Props = {
  readonly cheie: string;
  readonly doc: Document;
  readonly idFoaie: string | undefined;
  readonly alese: readonly string[];
  readonly instanta: string;
  readonly nod: string;
  readonly forma: FormaRelief;
  /** Contururile închise printre cele alese (doar ele fac regiunea). */
  readonly inchise: number;
  readonly dezactivat: boolean;
  readonly titlu?: string;
  readonly formaAcum: () => FormaRelief | undefined;
  readonly onAplica: (f: FormaRelief) => RezultatActiune;
};

export function ZeroRelief({ cheie, doc, idFoaie, alese, instanta, nod, forma: f, inchise, dezactivat, titlu, formaAcum, onAplica }: Props): ReactNode {
  const sus = [...f.straturi].reverse();
  // Stratul ales de om; cât n-a ales, cel de sus (și după ce un strat nou se pune deasupra).
  const [ales, setAles] = useState<string | null>(null);
  const [unde, setUnde] = useState<UndeZero>('inauntru');
  const [fel, setFel] = useState<FelZero>('gol');
  const [stare, setStare] = useState<{ readonly cheie: string; readonly stare: Stare; readonly text?: string } | null>(null);
  const strat = (ales !== null ? f.straturi.find((x) => x.id === ales) : undefined) ?? sus[0];
  const nume = strat ? strat.nume ?? strat.id : '';
  const oprit = dezactivat || inchise === 0 || !strat || (stare?.cheie === cheie && stare.stare === 'lucru');
  const aplica = (): void => {
    if (!strat) return;
    const vechi = formaAcum();
    setStare({ cheie, stare: 'lucru' });
    import('./reliefZero.ts').then((m) => m.zeroPeRelief(doc, idFoaie, instanta, nod, alese, strat.id, unde, fel)).then((r) => {
      if (!r.ok) { setStare({ cheie, stare: r.fel }); return; }
      if (!r.forma) { setStare({ cheie, stare: 'acelasi' }); return; }
      if (formaAcum() !== vechi) { setStare({ cheie, stare: 'schimbat' }); return; }
      const a = onAplica(r.forma);
      setStare(a.ok ? { cheie, stare: 'ok', text: t('prop.relief.zero.ok', { nume }) } : { cheie, stare: 'refuz', text: t(a.motiv) });
    }, () => { setStare({ cheie, stare: 'eroare' }); });
  };
  const s = stare?.cheie === cheie ? stare : null;
  return (
    <section data-testid="prop-relief-zero" className="prop-relief-forma">
      <h3>{t('prop.relief.zero')}</h3>
      <label>
        {t('prop.relief.zero.strat')}
        <select data-camp="relief-zero-strat" value={strat?.id ?? ''} disabled={dezactivat} {...(titlu ? { title: titlu } : {})}
          onChange={(e) => { setAles(e.target.value); }}>
          {sus.map((x) => <option key={x.id} value={x.id}>{x.nume ?? x.id}</option>)}
        </select>
      </label>
      <label>
        {t('prop.relief.zero.unde')}
        <select data-camp="relief-zero-unde" value={unde} disabled={dezactivat} {...(titlu ? { title: titlu } : {})}
          onChange={(e) => { if (e.target.value === 'inauntru' || e.target.value === 'afara') setUnde(e.target.value); }}>
          <option value="inauntru">{t('prop.relief.zero.inauntru')}</option>
          <option value="afara">{t('prop.relief.zero.afara')}</option>
        </select>
      </label>
      <label>
        {t('prop.relief.zero.fel')}
        <select data-camp="relief-zero-fel" value={fel} disabled={dezactivat} {...(titlu ? { title: titlu } : {})}
          onChange={(e) => { if (e.target.value === 'gol' || e.target.value === 'zero') setFel(e.target.value); }}>
          <option value="gol">{t('prop.relief.zero.fel.gol')}</option>
          <option value="zero">{t('prop.relief.zero.fel.zero')}</option>
        </select>
      </label>
      {strat?.reteta && <p className="prop-nota-piesa" data-testid="relief-zero-copt">{t('prop.relief.zero.copt', { nume })}</p>}
      <div className="prop-butoane">
        <button type="button" data-buton="relief-zero" disabled={oprit} {...(titlu ? { title: titlu } : {})} onClick={aplica}>
          {t('prop.relief.zero.aplica')}
        </button>
      </div>
      {s && (
        <p className={s.stare === 'lucru' || s.stare === 'ok' || s.stare === 'acelasi' ? 'prop-nota-piesa' : 'camp-motiv'} role="status"
          data-testid="relief-zero-stare" data-stare={s.stare}>
          {s.text ?? t(`prop.relief.zero.${s.stare as Exclude<Stare, 'ok' | 'refuz'>}`)}
        </p>
      )}
    </section>
  );
}
