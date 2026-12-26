/**
 * „Îmbinări și deformări” în panoul Proprietăți (ADR 0382): pe un strat al reliefului ales (implicit cel de sus), oglindirea
 * (jumătatea aleasă peste cealaltă, față de mijlocul grilei). Un strat cu rețetă devine copt, spus înainte. Calculul e adus la
 * primul clic (`reliefImbinari.ts`, workerul reliefului), iar forma nouă trece prin registru (un pas de anulare).
 */
import { useState, type ReactNode } from 'react';
import { t } from '../i18n/t.ts';
import type { Document, FormaRelief } from '../model/document.ts';
import { DIRECTII_OGLINDA, type DirectieOglinda } from '../relief/imbinari.ts';
import type { RezultatActiune } from '../ui/actiuni.ts';
import type { AlegereImbinare } from './reliefImbinari.ts';

const FELURI = ['oglinda'] as const;
type Fel = (typeof FELURI)[number];

/** Câmpurile scrise de om, ținute cât stă modulul încărcat. */
type Campuri = { readonly fel: Fel; readonly directie: DirectieOglinda };
let tinute: Campuri = { fel: 'oglinda', directie: 'stanga-dreapta' };

type Stare = 'lucru' | 'ok' | 'acelasi' | 'lipsa' | 'refuz' | 'gol' | 'eroare' | 'schimbat' | 'camp';

type Props = {
  readonly cheie: string;
  readonly doc: Document;
  readonly idFoaie: string | undefined;
  readonly alese: readonly string[];
  readonly instanta: string;
  readonly nod: string;
  readonly forma: FormaRelief;
  /** Vectorii aleși alături: cei închiși (regiunea) și cei deschiși (ghidurile). */
  readonly inchise: number;
  readonly deschise: number;
  readonly dezactivat: boolean;
  readonly titlu?: string;
  readonly formaAcum: () => FormaRelief | undefined;
  readonly onAplica: (f: FormaRelief) => RezultatActiune;
};

/** Îmbinarea aleasă, din câmpuri. */
function alegere(c: Campuri): AlegereImbinare {
  return { fel: 'oglinda', directie: c.directie };
}

export function ImbinariRelief({ cheie, doc, idFoaie, alese, instanta, nod, forma: f, dezactivat, titlu, formaAcum, onAplica }: Props): ReactNode {
  const sus = [...f.straturi].reverse();
  const [ales, setAles] = useState<string | null>(null);
  const [c, setC] = useState<Campuri>(tinute);
  const [stare, setStare] = useState<{ readonly cheie: string; readonly stare: Stare; readonly text?: string } | null>(null);
  const schimba = (x: Partial<Campuri>): void => { const n = { ...c, ...x }; tinute = n; setC(n); };
  const strat = (ales !== null ? f.straturi.find((x) => x.id === ales) : undefined) ?? sus[0];
  const nume = strat ? strat.nume ?? strat.id : '';
  const oprit = dezactivat || !strat || (stare?.cheie === cheie && stare.stare === 'lucru');
  const titluP = titlu ? { title: titlu } : {};
  const aplica = (): void => {
    if (!strat) return;
    const o = alegere(c);
    const vechi = formaAcum();
    setStare({ cheie, stare: 'lucru' });
    import('./reliefImbinari.ts').then((m) => m.imbinarePeRelief(doc, idFoaie, instanta, nod, alese, strat.id, o)).then((r) => {
      if (!r.ok) { setStare({ cheie, stare: r.fel, ...(r.fel === 'refuz' && r.motiv ? { text: t('prop.relief.imb.refuz', { motiv: r.motiv }) } : {}) }); return; }
      if (!r.forma) { setStare({ cheie, stare: 'acelasi' }); return; }
      if (formaAcum() !== vechi) { setStare({ cheie, stare: 'schimbat' }); return; }
      const a = onAplica(r.forma);
      setStare(a.ok ? { cheie, stare: 'ok', text: t('prop.relief.imb.ok', { nume }) } : { cheie, stare: 'refuz', text: t(a.motiv) });
    }, () => { setStare({ cheie, stare: 'eroare' }); });
  };
  const s = stare?.cheie === cheie ? stare : null;
  return (
    <section data-testid="prop-relief-imbinari" className="prop-relief-forma">
      <h3>{t('prop.relief.imb')}</h3>
      <label>
        {t('prop.relief.zero.strat')}
        <select data-camp="relief-imb-strat" value={strat?.id ?? ''} disabled={dezactivat} {...titluP} onChange={(e) => { setAles(e.target.value); }}>
          {sus.map((x) => <option key={x.id} value={x.id}>{x.nume ?? x.id}</option>)}
        </select>
      </label>
      <label>
        {t('prop.relief.imb.fel')}
        <select data-camp="relief-imb-fel" value={c.fel} disabled={dezactivat} {...titluP}
          onChange={(e) => { const v = e.target.value; if ((FELURI as readonly string[]).includes(v)) schimba({ fel: v as Fel }); }}>
          {FELURI.map((x) => <option key={x} value={x}>{t(`prop.relief.imb.fel.${x}`)}</option>)}
        </select>
      </label>
      {c.fel === 'oglinda' && (
        <label>
          {t('prop.relief.imb.directie')}
          <select data-camp="relief-imb-directie" value={c.directie} disabled={dezactivat} {...titluP}
            onChange={(e) => { const v = e.target.value; if ((DIRECTII_OGLINDA as readonly string[]).includes(v)) schimba({ directie: v as DirectieOglinda }); }}>
            {DIRECTII_OGLINDA.map((x) => <option key={x} value={x}>{t(`prop.relief.imb.directie.${x}`)}</option>)}
          </select>
        </label>
      )}
      {strat?.reteta && <p className="prop-nota-piesa" data-testid="relief-imb-copt">{t('prop.relief.zero.copt', { nume })}</p>}
      <div className="prop-butoane">
        <button type="button" data-buton="relief-imb-aplica" disabled={oprit} {...titluP} onClick={aplica}>{t('prop.relief.imb.aplica')}</button>
      </div>
      {s && (
        <p className={s.stare === 'lucru' || s.stare === 'ok' || s.stare === 'acelasi' ? 'prop-nota-piesa' : 'camp-motiv'} role="status"
          data-testid="relief-imb-stare" data-stare={s.stare}>
          {s.text ?? t(`prop.relief.imb.${s.stare as Exclude<Stare, 'ok' | 'refuz' | 'camp'>}`)}
        </p>
      )}
    </section>
  );
}
