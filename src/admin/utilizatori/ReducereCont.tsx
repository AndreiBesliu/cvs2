import { useEffect, useState, type ReactElement } from 'react';
import type { Abonament, Catalog, Reducere } from '../../../shared/abonamente.ts';
import { REDUCERE_ALTA, reduceriPentruNivel } from '../../../shared/reducereCont.ts';
import { citesteAbonamentele, reducereaContului, type Conexiune } from '../../cloud/conexiune.ts';
import { t } from '../../i18n/t.ts';
import type { Limba } from '../../i18n/tipuri.ts';
import { motivDin } from '../erori/date.ts';
import { stareAbonament, valoareReducere } from './vedere.ts';

/**
 * Reducerea de pe abonamentul contului ales (ADR 0400 §G 22, Q10 a; felia 29.A↑f-6): ce ține contul (din webhook) și, pentru
 * cine scrie catalogul (`abonamente.administreaza`), punerea sau scoaterea uneia din catalog. Catalogul se citește doar cu
 * permisiunea (callable-ul îl dă doar ei); fără ea, reducerea se arată cu id-ul ei. Cererea pleacă în Stripe, iar contul
 * arată reducerea nouă abia după evenimentul abonamentului: fila o spune și se citește din nou. Butoanele lipsesc pe un
 * abonament încheiat (starea de pe rând, `stareAbonament`); regula exactă, a serverului, e `abonamentExistent`, care nu se
 * importă aici: e și a panoului „Abonamentul…” din editor, iar bundlerul ar scoate-o într-o bucată comună cu `/admin`
 * (poarta determinismului o oprește).
 */

type Stare =
  | { readonly faza: 'liber' }
  | { readonly faza: 'lucreaza' }
  | { readonly faza: 'trimisa'; readonly scoasa: boolean }
  | { readonly faza: 'eroare'; readonly motiv: string };

export function ReducereCont({ con, uid, abonament, reducere, acum, limba, poate, faraAppCheck, dupa }: {
  readonly con: Conexiune; readonly uid: string; readonly abonament: Abonament; readonly reducere: string | null;
  readonly acum: number; readonly limba: Limba;
  /** `abonamente.administreaza`: catalogul și butoanele. */
  readonly poate: boolean; readonly faraAppCheck: boolean;
  /** După o cerere trimisă: lista se citește din nou. */
  readonly dupa: () => void;
}): ReactElement {
  const [catalog, setCatalog] = useState<{ readonly ok: true; readonly c: Catalog | null } | { readonly ok: false; readonly motiv: string } | null>(null);
  const [aleasa, setAleasa] = useState('');
  const [stare, setStare] = useState<Stare>({ faza: 'liber' });

  useEffect(() => {
    if (!poate) return undefined;
    let viu = true;
    citesteAbonamentele(con).then(
      (r) => { if (viu) setCatalog({ ok: true, c: r.catalog }); },
      (e: unknown) => { if (viu) setCatalog({ ok: false, motiv: motivDin(e) }); },
    );
    return () => { viu = false; };
  }, [con, poate]);

  const c = catalog?.ok ? catalog.c : null;
  const deAles = reduceriPentruNivel(c, abonament.nivel, acum);
  const alegere = deAles.some((r) => r.id === aleasa) ? aleasa : deAles[0]?.id ?? '';
  const trimite = (id: string | null): void => {
    setStare({ faza: 'lucreaza' });
    reducereaContului(con, uid, id).then(
      () => { setStare({ faza: 'trimisa', scoasa: id === null }); dupa(); },
      (e: unknown) => { setStare({ faza: 'eroare', motiv: motivDin(e) }); },
    );
  };
  const ocupat = stare.faza === 'lucreaza';

  return (
    <div className="util-reducere" data-util="ab-reducere-bloc">
      <p data-util="ab-reducere" data-reducere={reducere ?? ''}>{textReducere(reducere, c?.reduceri ?? [], limba)}</p>
      {stare.faza === 'trimisa' ? (
        <p className="admin-mesaj" role="status" data-util="ab-reducere-trimisa">{t(stare.scoasa ? 'admin.util.red.scoasa' : 'admin.util.red.trimisa')}</p>
      ) : null}
      {!poate ? null
        : stareAbonament(abonament) === 'incheiat' ? <p className="admin-slab" data-util="ab-reducere-incheiat">{t('admin.util.red.incheiat')}</p>
        : catalog === null ? <p className="admin-slab" aria-busy="true">…</p>
          : !catalog.ok ? <p className="admin-eroare" role="alert" data-util="ab-reducere-catalog">{t('admin.util.red.catalog', { motiv: catalog.motiv })}</p>
            : (
              <div className="util-reducere-alege" role="group" aria-label={t('admin.util.red.pune')}>
                {deAles.length === 0 ? <p className="admin-slab" data-util="ab-reducere-niciuna">{t('admin.util.red.niciuna', { nivel: abonament.nivel })}</p> : (
                  <>
                    <select value={alegere} aria-label={t('admin.util.red.alege')} data-util="ab-reducere-alege" disabled={ocupat}
                      onChange={(e) => { setAleasa(e.target.value); }}>
                      {deAles.map((r) => <option key={r.id} value={r.id}>{`${r.cod} · ${valoareReducere(r, limba)} · ${textDurata(r)}`}</option>)}
                    </select>
                    <button type="button" className="principal" data-util="ab-reducere-pune" disabled={ocupat || faraAppCheck || alegere === '' || alegere === reducere}
                      onClick={() => { trimite(alegere); }}>
                      {t('admin.util.red.pune')}
                    </button>
                  </>
                )}
                {reducere === null ? null : (
                  <button type="button" data-util="ab-reducere-scoate" disabled={ocupat || faraAppCheck} onClick={() => { trimite(null); }}>{t('admin.util.red.scoate')}</button>
                )}
                {faraAppCheck ? <span className="admin-slab" data-util="fara-appcheck">{t('admin.erori.fara-appcheck')}</span> : null}
              </div>
            )}
      {stare.faza === 'eroare' ? <p className="admin-eroare" role="alert" data-util="ab-reducere-eroare">{t('admin.util.red.esec', { motiv: stare.motiv })}</p> : null}
    </div>
  );
}

function textDurata(r: Reducere): string {
  return r.durata.fel === 'luni' ? t('admin.util.red.durata.luni', { n: r.durata.luni }) : t(`admin.util.red.durata.${r.durata.fel}`);
}

/** Ce ține contul: fără reducere, una din afara catalogului, una din catalog (cu codul și valoarea, dacă e citit), sau id-ul ei. */
function textReducere(reducere: string | null, reduceri: readonly Reducere[], limba: Limba): string {
  if (reducere === null) return t('admin.util.red.fara');
  if (reducere === REDUCERE_ALTA) return t('admin.util.red.alta');
  const r = reduceri.find((x) => x.id === reducere);
  return r === undefined
    ? t('admin.util.red.id', { id: reducere })
    : t('admin.util.red.din-catalog', { cod: r.cod, valoare: valoareReducere(r, limba), durata: textDurata(r) });
}
