import { useEffect, useState, type ReactElement } from 'react';
import { collection, getDocs, limit, orderBy, query, where } from 'firebase/firestore/lite';
import { COLECTIE_PLATI, linkFactura, PLATI_ARATATE, plataTinuta, type FelPlata, type PlataStripe } from '../../../shared/plati.ts';
import type { Conexiune } from '../../cloud/conexiune.ts';
import { t } from '../../i18n/t.ts';
import type { Limba } from '../../i18n/tipuri.ts';
import { motivDin, type Masura } from '../erori/date.ts';
import { euro } from './date.ts';

/**
 * Plățile eșuate și ultimele plăți în fila Venituri (ADR 0400 §E 13, felia 29.A↑f-9): copiile facturilor ținute de webhook
 * (`stripePlati`), cele mai noi întâi, câte cel mult `PLATI_ARATATE`; eșuatele sunt facturile încă neplătite (una plătită la
 * reîncercare trece la plăți). Fiecare rând: clipa, suma, contul (uid-ul, dacă e al nostru) și factura în panoul Stripe. O
 * copie stricată se sare. Cere „Venituri: citește”, ca fila.
 */

const FELURI: readonly FelPlata[] = ['esuata', 'platita'];

/** Suma: în euro ca restul filei; altă monedă, cu codul ei. */
function suma(p: PlataStripe, l: Limba): string {
  if (p.moneda === 'eur') return euro(p.suma, l);
  const s = (p.suma / 100).toLocaleString(l === 'ro' ? 'ro-RO' : 'en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `${s} ${p.moneda.toUpperCase()}`;
}

export function ListePlati({ con, limba: l }: { readonly con: Conexiune; readonly limba: Limba }): ReactElement {
  const [plati, setPlati] = useState<Masura<Readonly<Record<FelPlata, readonly PlataStripe[]>>> | null>(null);
  useEffect(() => {
    let viu = true;
    const lista = (fel: FelPlata) => getDocs(query(collection(con.db, COLECTIE_PLATI), where('fel', '==', fel), orderBy('la', 'desc'), limit(PLATI_ARATATE)))
      .then((s) => s.docs.map((d) => plataTinuta(d.id, d.data())).filter((p): p is PlataStripe => p !== null && p.fel === fel));
    Promise.all(FELURI.map(lista)).then(
      ([esuata, platita]) => { if (viu) setPlati({ ok: true, valoare: { esuata: esuata ?? [], platita: platita ?? [] } }); },
      (e: unknown) => { if (viu) setPlati({ ok: false, motiv: motivDin(e) }); },
    );
    return () => { viu = false; };
  }, [con]);

  const cand = new Intl.DateTimeFormat(l === 'ro' ? 'ro-RO' : 'en-GB', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Europe/Bucharest' });
  return (
    <section className="ven-sectiune" aria-labelledby="ven-plati" data-ven="plati">
      <h3 id="ven-plati">{t('admin.ven.plati')}</h3>
      {plati === null ? <p className="admin-slab" aria-busy="true">…</p> : null}
      {plati !== null && !plati.ok ? <p className="admin-eroare" role="alert" data-ven="plati-eroare">{t('admin.ven.plati-citire', { motiv: plati.motiv })}</p> : null}
      {plati !== null && plati.ok ? FELURI.map((fel) => (
        <div key={fel} data-ven-plati={fel}>
          <h4>{t(`admin.ven.plati.${fel}`)}</h4>
          {plati.valoare[fel].length === 0 ? <p className="admin-slab" data-ven="fara-plati">{t(`admin.ven.plati.fara.${fel}`)}</p> : (
            <div className="ven-tabel-loc">
              <table className="ven-tabel">
                <thead>
                  <tr>
                    <th scope="col">{t('admin.ven.plati.col.cand')}</th>
                    <th scope="col">{t('admin.ven.plati.col.suma')}</th>
                    <th scope="col">{t('admin.ven.plati.col.cont')}</th>
                    <th scope="col">{t('admin.ven.plati.col.factura')}</th>
                  </tr>
                </thead>
                <tbody>
                  {plati.valoare[fel].map((p) => (
                    <tr key={p.id} data-factura={p.id}>
                      <td>{cand.format(p.la)}</td>
                      <td>{suma(p, l)}</td>
                      <td><code data-ven="cont" translate="no">{p.uid ?? '—'}</code></td>
                      <td><a href={linkFactura(p)} target="_blank" rel="noopener noreferrer" translate="no">{p.id}</a></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )) : null}
    </section>
  );
}
