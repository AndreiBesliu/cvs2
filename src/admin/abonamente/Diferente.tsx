import { useState, type ReactElement } from 'react';
import type { Catalog } from '../../../shared/abonamente.ts';
import { preluare, type Diferenta, type PretPreluat } from '../../../shared/abonamenteDiferente.ts';
import { iaDiferenta, lasaDiferenta, type Conexiune } from '../../cloud/conexiune.ts';
import { t } from '../../i18n/t.ts';
import type { Limba } from '../../i18n/tipuri.ts';
import { motivDin } from '../erori/date.ts';
import { textEuro } from './formular.ts';

/**
 * „Diferit de catalog” (ADR 0400 §G 23, felia 29.A↑f-7): ce e în Stripe și nu se potrivește cu catalogul, cu „Lasă” pe
 * fiecare rând. Catalogul rămâne sursa: un rând lăsat nu se mai arată până când obiectul se schimbă din nou în Stripe.
 * „Ia-l în catalog” (felia 29.A↑f-8), doar pe un preț făcut în Stripe pe un nivel, lunar sau anual, în euro: după o
 * confirmare care spune ce se schimbă, prețul devine prețul nivelului (o versiune nouă a catalogului). E oprit cât formularul
 * are schimbări nesalvate (catalogul citit după l-ar înlocui). Id-urile Stripe se arată, ca rândul să se găsească în Stripe.
 */
export function DiferenteStripe({ con, diferente, catalog, vazuta, blocat, limba, dupa, luat }: {
  readonly con: Conexiune; readonly diferente: readonly Diferenta[]; readonly catalog: Catalog | null; readonly vazuta: number;
  /** Formularul are schimbări nesalvate, sau o salvare e în lucru: „Ia-l în catalog” rămâne oprit. */
  readonly blocat: boolean;
  readonly limba: Limba;
  /** După „Lasă”: catalogul se citește din nou (diferențele vin cu el). */
  readonly dupa: () => void;
  /** După „Ia-l în catalog”: versiunea scrisă; fila spune mesajul salvării și citește din nou catalogul. */
  readonly luat: (versiune: number) => void;
}): ReactElement | null {
  const [lucru, setLucru] = useState<{ readonly id: string } | { readonly eroare: string } | null>(null);
  const [intrebare, setIntrebare] = useState<PretPreluat | null>(null);
  if (diferente.length === 0) return null;
  const lasa = (id: string): void => {
    setLucru({ id });
    lasaDiferenta(con, id).then(() => { setLucru(null); dupa(); }, (e: unknown) => { setLucru({ eroare: motivDin(e) }); });
  };
  const ia = (p: PretPreluat): void => {
    setLucru({ id: p.pret });
    iaDiferenta(con, p.pret, vazuta).then((r) => {
      setLucru(null);
      setIntrebare(null);
      if (r.ok) luat(r.catalog.versiune);
      else dupa();
    }, (e: unknown) => { setIntrebare(null); setLucru({ eroare: motivDin(e) }); });
  };
  const ocupat = lucru !== null && 'id' in lucru;
  return (
    <section className="ab-diferente" data-ab="diferente" aria-labelledby="ab-diferente">
      <h3 id="ab-diferente">{t('admin.ab.dif.titlu', { n: diferente.length })}</h3>
      <p className="admin-slab">{t('admin.ab.dif.nota')}</p>
      <ul>
        {diferente.map((d) => {
          const p = preluare(catalog, d);
          return (
            <li key={`${d.fel}/${d.id}`} data-diferenta={d.fel} data-id={d.id}>
              <span>{textDiferenta(d, limba)}</span>{' '}<code className="admin-slab">{d.id}</code>{' '}
              {p.fel === 'bun' ? (
                <button type="button" data-ab="ia" disabled={ocupat || blocat} title={blocat ? t('admin.ab.dif.ia-blocat') : undefined}
                  onClick={() => { setIntrebare(p); }}>{t('admin.ab.dif.ia')}</button>
              ) : null}
              <button type="button" data-ab="lasa" disabled={ocupat} onClick={() => { lasa(d.id); }}>{t('admin.ab.dif.lasa')}</button>
              {p.fel === 'refuz' && p.motiv !== 'fel' ? <p className="admin-slab" data-ab="nu-se-ia">{t('admin.ab.dif.nu-se-ia', { motiv: t(`admin.ab.dif.motiv.${p.motiv}`) })}</p> : null}
              {intrebare !== null && intrebare.pret === d.id ? (
                <div className="ab-dif-intrebare" role="group" aria-label={t('admin.ab.dif.ia')}>
                  <p data-ab="ia-confirmare">{t('admin.ab.dif.ia-confirmare', {
                    perioada: t(`admin.ab.dif.perioada.${intrebare.perioada}`), nivel: intrebare.nivel, suma: `${textEuro(intrebare.suma, limba)} EUR`,
                  })}</p>
                  <button type="button" data-ab="ia-da" disabled={ocupat || blocat} onClick={() => { ia(intrebare); }}>{t('admin.ab.dif.ia-da')}</button>{' '}
                  <button type="button" data-ab="ia-nu" disabled={ocupat} onClick={() => { setIntrebare(null); }}>{t('admin.ab.dif.ia-nu')}</button>
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
      {blocat && diferente.some((d) => preluare(catalog, d).fel === 'bun') ? <p className="admin-slab" data-ab="ia-blocat">{t('admin.ab.dif.ia-blocat')}</p> : null}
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
