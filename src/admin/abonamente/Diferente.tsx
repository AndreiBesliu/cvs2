import { useState, type ReactElement } from 'react';
import type { Diferenta } from '../../../shared/abonamenteDiferente.ts';
import { lasaDiferenta, type Conexiune } from '../../cloud/conexiune.ts';
import { t } from '../../i18n/t.ts';
import type { Limba } from '../../i18n/tipuri.ts';
import { motivDin } from '../erori/date.ts';
import { textEuro } from './formular.ts';

/**
 * „Diferit de catalog” (ADR 0400 §G 23, felia 29.A↑f-7): ce e în Stripe și nu se potrivește cu catalogul, cu „Lasă” pe
 * fiecare rând. Catalogul rămâne sursa: un rând lăsat nu se mai arată până când obiectul se schimbă din nou în Stripe.
 * „Ia-l în catalog” vine în felia următoare. Id-urile Stripe se arată, ca rândul să se găsească în panoul Stripe.
 */
export function DiferenteStripe({ con, diferente, limba, dupa }: {
  readonly con: Conexiune; readonly diferente: readonly Diferenta[]; readonly limba: Limba;
  /** După „Lasă”: catalogul se citește din nou (diferențele vin cu el). */
  readonly dupa: () => void;
}): ReactElement | null {
  const [lucru, setLucru] = useState<{ readonly id: string } | { readonly eroare: string } | null>(null);
  if (diferente.length === 0) return null;
  const lasa = (id: string): void => {
    setLucru({ id });
    lasaDiferenta(con, id).then(() => { setLucru(null); dupa(); }, (e: unknown) => { setLucru({ eroare: motivDin(e) }); });
  };
  const ocupat = lucru !== null && 'id' in lucru;
  return (
    <section className="ab-diferente" data-ab="diferente" aria-labelledby="ab-diferente">
      <h3 id="ab-diferente">{t('admin.ab.dif.titlu', { n: diferente.length })}</h3>
      <p className="admin-slab">{t('admin.ab.dif.nota')}</p>
      <ul>
        {diferente.map((d) => (
          <li key={`${d.fel}/${d.id}`} data-diferenta={d.fel} data-id={d.id}>
            <span>{textDiferenta(d, limba)}</span>{' '}<code className="admin-slab">{d.id}</code>{' '}
            <button type="button" data-ab="lasa" disabled={ocupat} onClick={() => { lasa(d.id); }}>{t('admin.ab.dif.lasa')}</button>
          </li>
        ))}
      </ul>
      {lucru !== null && 'eroare' in lucru ? <p className="admin-eroare" role="alert" data-ab="dif-eroare">{t('admin.ab.dif.esec', { motiv: lucru.eroare })}</p> : null}
    </section>
  );
}

function textDiferenta(d: Diferenta, limba: Limba): string {
  switch (d.fel) {
    case 'pret-strain': {
      const suma = d.suma === null ? '?' : `${textEuro(d.suma, limba)} ${(d.moneda ?? '').toUpperCase()}`.trim();
      const interval = d.interval === null ? t('admin.ab.dif.interval.unic') : t(`admin.ab.dif.interval.${d.interval}`);
      return t('admin.ab.dif.pret-strain', { nivel: d.nivel, suma, interval });
    }
    case 'pret-oprit': return t('admin.ab.dif.pret-oprit', { nivel: d.nivel, perioada: t(`admin.ab.dif.interval.${d.perioada}`) });
    case 'produs-oprit': return t('admin.ab.dif.produs-oprit', { nivel: d.nivel });
    case 'cupon-strain': return t('admin.ab.dif.cupon-strain');
    case 'cupon-oprit': return t('admin.ab.dif.cupon-oprit', { reducere: d.reducere });
  }
}
