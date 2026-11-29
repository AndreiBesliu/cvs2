import { useEffect, useState, type FormEvent, type ReactElement } from 'react';
import { doc, getDoc } from 'firebase/firestore/lite';
import {
  CALE_SETARI_APLICATIE, MARGINI_APLICATIE, SETARI_APLICATIE_IMPLICITE, setariAplicatieCerute, setariAplicatieDin, type SetariAplicatie,
} from '../../../shared/setariAplicatie.ts';
import { salveazaSetarileAplicatiei, type Conexiune } from '../../cloud/conexiune.ts';
import { t } from '../../i18n/t.ts';
import { useLimba } from '../../ui/useLimba.ts';
import { EroareCitire, SeIncarca } from '../carcasa/stari.tsx';
import { dataDin, dataScurta, motivDin, type Masura } from '../erori/date.ts';
import { useMesajDupaCitire } from './dupaCitire.ts';
import { IstoricSetari } from './IstoricSetari.tsx';
import './setari.css';

/**
 * Setările aplicației, în fila Setări (ADR 0330, cererile owner-ului din 29.11.2026, felia 10.4↑l), doar ale owner-ului. Acum
 * una singură: pragul de zoom al cotelor. Se citesc din `setari/aplicatie` (regula le dă doar owner-ului; fără document,
 * implicitele) și se schimbă prin callable-ul `preferinte`, pe versiunea văzută, cu auditul pe server; dedesubt, istoricul.
 * Editorul le primește cu citirea setărilor din cont și le ține în browser.
 */

type Citite = { readonly setari: SetariAplicatie; readonly versiune: number; readonly modificatLa: Date | null };
type Lucru = { readonly faza: 'liber' | 'lucreaza' } | { readonly faza: 'gata'; readonly mesaj: string } | { readonly faza: 'eroare'; readonly motiv: string };

export function SetariAplicatiei({ con, eu }: { readonly con: Conexiune; readonly eu: string }): ReactElement {
  const limba = useLimba();
  const [citite, setCitite] = useState<Masura<Citite> | null>(null);
  const [rev, setRev] = useState(0);
  // Formularul pornește din nou la fiecare citire sosită (după „Salvează”, din valorile salvate), ca al utilizării.
  const [citiri, setCitiri] = useState(0);
  const [lucru, setLucru] = useState<Lucru>({ faza: 'liber' });
  // Mesajul salvării apare abia cu citirea de după, când formularul e deja cel umplut din nou din ea.
  const dupa = useMesajDupaCitire((mesaj) => { setLucru({ faza: 'gata', mesaj }); });
  useEffect(() => {
    let viu = true;
    getDoc(doc(con.db, CALE_SETARI_APLICATIE.colectie, CALE_SETARI_APLICATIE.id)).then(
      (s) => {
        if (!viu) return;
        setCitite({ ok: true, valoare: { ...setariAplicatieDin(s.data()), modificatLa: dataDin(s.get('modificatLa')) } });
        setCitiri((n) => n + 1);
        dupa.citit();
      },
      (e: unknown) => {
        if (!viu) return;
        setCitite({ ok: false, motiv: motivDin(e) });
        dupa.citit();
      },
    );
    return () => { viu = false; };
  }, [con, rev]);

  const salveaza = (setari: SetariAplicatie, versiune: number): void => {
    setLucru({ faza: 'lucreaza' });
    salveazaSetarileAplicatiei(con, setari, versiune).then((r) => {
      dupa.tine(t(r.schimbat ? 'admin.set.apl.salvate' : 'admin.set.neschimbate'));
      setRev((n) => n + 1);
    }, (e: unknown) => { setLucru({ faza: 'eroare', motiv: motivDin(e) }); });
  };

  return (
    <section className="pers-sectiune set-util" aria-labelledby="set-apl" data-set="aplicatie">
      <h2 id="set-apl">{t('admin.set.apl.titlu')}</h2>
      <p className="admin-slab">{t('admin.set.apl.text')}</p>
      {lucru.faza === 'gata' ? <p className="admin-mesaj" role="status" data-set="apl-gata">{lucru.mesaj}</p> : null}
      {citite === null ? <SeIncarca text={t('admin.set.apl.se-incarca')} />
        : !citite.ok ? (
          <EroareCitire text={t('admin.set.apl.citire', { motiv: citite.motiv })} motiv={citite.motiv} reincarca={() => { setRev((n) => n + 1); }}
            atribute={{ 'data-set': 'apl-eroare-citire' }} />
        )
          : (
            <>
              <p className="admin-slab" data-set="apl-sursa">
                {citite.valoare.versiune > 0 ? t('admin.set.modificate', { data: dataScurta(citite.valoare.modificatLa, limba) }) : t('admin.set.implicite')}
              </p>
              <Formular key={citiri} initiale={citite.valoare.setari} ocupat={lucru.faza === 'lucreaza'} faraAppCheck={con.appCheck === 'oprit'}
                eroare={lucru.faza === 'eroare' ? lucru.motiv : null} salveaza={(s) => { salveaza(s, citite.valoare.versiune); }} />
            </>
          )}
      <IstoricSetari con={con} eu={eu} tinta={`${CALE_SETARI_APLICATIE.colectie}/${CALE_SETARI_APLICATIE.id}`} rev={rev} limba={limba} nume="aplicatie" />
    </section>
  );
}

function Formular({ initiale, ocupat, faraAppCheck, eroare, salveaza }: {
  readonly initiale: SetariAplicatie; readonly ocupat: boolean; readonly faraAppCheck: boolean; readonly eroare: string | null;
  readonly salveaza: (s: SetariAplicatie) => void;
}): ReactElement {
  const [prag, setPrag] = useState(String(initiale.pragZoomCote));
  // Un câmp gol nu e 0: `Number('')` ar fi un număr.
  const cerute = setariAplicatieCerute({ pragZoomCote: prag.trim() === '' ? Number.NaN : Number(prag) });
  const [min, max] = MARGINI_APLICATIE.pragZoomCote;
  const trimite = (e: FormEvent): void => {
    e.preventDefault();
    if (cerute) salveaza(cerute);
  };
  return (
    <form className="util-setari" onSubmit={trimite} data-set="apl-formular">
      <label>
        <span>{t('admin.set.apl.prag')}</span>
        <input type="number" required min={min} max={max} step={0.1} value={prag} data-set-apl="prag" onChange={(e) => { setPrag(e.target.value); }} />
        <span className="admin-slab">{t('admin.set.apl.prag-text', { min, max, implicit: SETARI_APLICATIE_IMPLICITE.pragZoomCote })}</span>
      </label>
      <div className="admin-randuri">
        <button type="submit" className="principal" disabled={ocupat || faraAppCheck || cerute === null} data-set="apl-salveaza">{t('admin.set.apl.salveaza')}</button>
        {faraAppCheck ? <span className="admin-slab" data-set="apl-fara-appcheck">{t('admin.erori.fara-appcheck')}</span> : null}
      </div>
      {eroare ? <p className="admin-eroare" role="alert" data-set="apl-eroare">{t('admin.set.esec', { motiv: eroare })}</p> : null}
    </form>
  );
}
