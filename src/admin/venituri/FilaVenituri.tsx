import { useEffect, useMemo, useState, type ReactElement } from 'react';
import { collection, getDocs, query, where } from 'firebase/firestore/lite';
import { ziuaLocala } from '../../../shared/utilizareZi.ts';
import { COLECTIE_VENITURI_ZI } from '../../../shared/venituri.ts';
import type { Conexiune } from '../../cloud/conexiune.ts';
import { limba, t } from '../../i18n/t.ts';
import { motivDin, type Masura } from '../erori/date.ts';
import { ListePlati } from './Plati.tsx';
import { comparatie, euro, linkStripe, randuriNiveluri, sumeZiDin, ultimaZi, type SumeZi } from './date.ts';
import './venituri.css';

/**
 * Fila Venituri (ADR 0400 §E 13, felia 29.A↑f-2): sumele zilelor scrise de jobul de noapte `agregaVenituri` (felia f-1), din
 * ultimele două luni (pentru comparația cu acum 30 de zile); nimic din conturi și nicio cerere spre Stripe. Ultima zi: MRR,
 * ARPU, plătitorii, proba, plata eșuată, cele anulate la capăt și încheiate; abonamentele pe niveluri; eticheta „MOD DE TEST”;
 * linkul spre panoul Stripe. Cere „Venituri: citește”. Sub ele, plățile eșuate și ultimele plăți (felia 29.A↑f-9, `ListePlati`),
 * și când jobul n-a rulat încă.
 */

const ZILE_CITITE = 62;

function inainteDe(zi: string, n: number): string {
  const [a, l, d] = zi.split('-').map(Number);
  return new Date(Date.UTC(a ?? 0, (l ?? 1) - 1, (d ?? 1) - n)).toISOString().slice(0, 10);
}

export function FilaVenituri({ con }: { readonly con: Conexiune }): ReactElement {
  const l = limba();
  const [rev, setRev] = useState(0);
  const [zile, setZile] = useState<Masura<{ readonly bune: readonly SumeZi[]; readonly stricate: number }> | null>(null);

  useEffect(() => {
    let viu = true;
    setZile(null);
    const azi = ziuaLocala(Date.now());
    getDocs(query(collection(con.db, COLECTIE_VENITURI_ZI), where('zi', '>=', inainteDe(azi, ZILE_CITITE)))).then(
      (s) => {
        if (!viu) return;
        const toate = s.docs.map((d) => sumeZiDin(d.data()));
        const bune = toate.filter((x) => x !== null);
        setZile({ ok: true, valoare: { bune, stricate: toate.length - bune.length } });
      },
      (e: unknown) => { if (viu) setZile({ ok: false, motiv: motivDin(e) }); },
    );
    return () => { viu = false; };
  }, [con, rev]);

  const ult = useMemo(() => (zile?.ok ? ultimaZi(zile.valoare.bune) : null), [zile]);

  if (zile === null) return <div className="ven"><p className="admin-slab" aria-busy="true">…</p></div>;
  if (!zile.ok) {
    return (
      <div className="ven">
        <p className="admin-eroare" role="alert" data-ven="eroare">{t('admin.ven.citire', { motiv: zile.motiv })}</p>
        <button type="button" data-ven="reincearca" onClick={() => { setRev((r) => r + 1); }}>{t('admin.ven.reincearca')}</button>
      </div>
    );
  }
  if (ult === null) {
    return (
      <div className="ven">
        <p className="admin-slab" data-ven="gol">{t(zile.valoare.stricate > 0 ? 'admin.ven.stricate' : 'admin.ven.gol', { n: zile.valoare.stricate })}</p>
        <ListePlati con={con} limba={l} />
      </div>
    );
  }
  const dif = comparatie(ult, zile.valoare.bune);
  const calculat = ult.calculatLa === null ? ult.zi
    : new Intl.DateTimeFormat(l === 'ro' ? 'ro-RO' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Bucharest' }).format(ult.calculatLa);
  const randuri = randuriNiveluri(ult, l);
  return (
    <div className="ven" data-ven="fila">
      <div className="ven-sus">
        {ult.mod === 'test' ? <span className="ven-test" data-ven="mod-test">{t('admin.ven.mod-test')}</span> : null}
        <span className="admin-slab" data-ven="calculat">{t('admin.ven.calculat', { cand: calculat })}</span>
        <a href={linkStripe(ult.mod)} target="_blank" rel="noopener noreferrer" data-ven="stripe">{t('admin.ven.stripe')}</a>
      </div>
      <dl className="ven-cifre">
        <div data-ven-cifra="mrr">
          <dt>{t('admin.ven.cifra.mrr')}</dt>
          <dd>
            {euro(ult.mrr, l)}
            {dif ? <span className="ven-dif" data-ven="dif-mrr">{t('admin.ven.fata-de', { dif: euro(dif.mrr, l, true), zi: dif.zi })}</span> : null}
          </dd>
        </div>
        <div data-ven-cifra="arpu"><dt>{t('admin.ven.cifra.arpu')}</dt><dd>{euro(ult.arpu, l)}</dd></div>
        <div data-ven-cifra="platitori">
          <dt>{t('admin.ven.cifra.platitori')}</dt>
          <dd>
            {ult.platitori}
            {dif ? <span className="ven-dif" data-ven="dif-platitori">{t('admin.ven.fata-de', { dif: dif.platitori > 0 ? `+${dif.platitori}` : dif.platitori < 0 ? `−${-dif.platitori}` : '0', zi: dif.zi })}</span> : null}
          </dd>
        </div>
        <div data-ven-cifra="proba"><dt>{t('admin.ven.cifra.proba')}</dt><dd>{ult.inProba}</dd></div>
        <div data-ven-cifra="esuate"><dt>{t('admin.ven.cifra.esuate')}</dt><dd>{ult.esuate}</dd></div>
        <div data-ven-cifra="anulate"><dt>{t('admin.ven.cifra.anulate')}</dt><dd>{ult.anulateLaCapat}</dd></div>
        <div data-ven-cifra="incheiate"><dt>{t('admin.ven.cifra.incheiate')}</dt><dd>{ult.incheiate}</dd></div>
      </dl>
      {ult.necunoscute > 0 ? <p className="admin-slab" role="note" data-ven="necunoscute">{t('admin.ven.necunoscute', { n: ult.necunoscute })}</p> : null}

      <section className="ven-sectiune" aria-labelledby="ven-niveluri">
        <h3 id="ven-niveluri">{t('admin.ven.niveluri')}</h3>
        {randuri.length === 0 ? <p className="admin-slab" data-ven="fara-niveluri">{t('admin.ven.fara-niveluri')}</p> : (
          <div className="ven-tabel-loc">
            <table className="ven-tabel" data-ven="niveluri">
              <thead>
                <tr>
                  <th scope="col">{t('admin.ven.col.nivel')}</th>
                  <th scope="col">{t('admin.ven.col.activi')}</th>
                  <th scope="col">{t('admin.ven.col.perioade')}</th>
                  <th scope="col">{t('admin.ven.col.proba')}</th>
                  <th scope="col">{t('admin.ven.col.esuate')}</th>
                  <th scope="col">{t('admin.ven.col.anulate')}</th>
                  <th scope="col">{t('admin.ven.col.mrr')}</th>
                </tr>
              </thead>
              <tbody>
                {randuri.map((r) => (
                  <tr key={r.id} data-ven-nivel={r.id}>
                    <th scope="row">{r.nume}</th>
                    <td>{r.activi}</td>
                    <td>{t('admin.ven.perioade', { luna: r.lunar, an: r.anual })}</td>
                    <td>{r.inProba}</td>
                    <td>{r.esuate}</td>
                    <td>{r.anulateLaCapat}</td>
                    <td>{euro(r.mrr, l)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <ListePlati con={con} limba={l} />
      <p className="admin-slab" data-ven="nota">{t('admin.ven.nota')}</p>
    </div>
  );
}
