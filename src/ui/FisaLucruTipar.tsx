/**
 * Fișa de lucru, tipărită (ADR 0293, feliile 28.8↑u și 28.8↑y). Stă direct sub `body` (un portal), ca tipărirea s-o ia singură:
 * pe ecran nu se vede (`.fisa-lucru-tipar`, în `stil.css`), iar la tipar se vede doar ea. Are o pagină pe foaie (cu „Toate
 * foile”, câte una pe foaia din arhivă; altfel una, a foii exportate), apoi câte una pe dopul unei incrustații (felia 28.8↑z),
 * fiecare începută pe o foaie de hârtie nouă. La montare
 * așteaptă desenele foilor, cheamă tipărirea browserului și pleacă după ea (`afterprint`, prin `onGata`). Rândurile le dau
 * `fisaLucru` și `paginiFisa` (pure); aici doar se scriu.
 */
import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { numeFrezaAfisat } from './numeFreza.ts';
import { t } from '../i18n/t.ts';
import type { Limba } from '../i18n/tipuri.ts';
import { durata } from './durata.ts';
import type { PaginaFisa } from './fisaLucru.ts';

/** Foaia exportată, cum o dă aplicația (din document): mărimea, materialul scris de om și desenul ei (o adresă `data:`). */
export type FoaieTipar = {
  readonly latime: number; readonly inaltime: number; readonly grosime: number;
  readonly material: string | null;
  readonly desen: string | null;
};

/** O pagină de tipărit: rândurile ei și foaia ei (null: desenul n-a ieșit, fără mărime și fără desen). */
export type PaginaTipar = PaginaFisa & { readonly foaie: FoaieTipar | null };

export function FisaLucruTipar({ pagini, origine, z0, masina, zSigur, probaAer = null, limba, onGata }: {
  readonly pagini: readonly PaginaTipar[];
  /** XY0 și Z0, în cuvinte (ca în rândul „Foaia și originea” al listei). */
  readonly origine: string; readonly z0: string;
  /** Postul și unitățile, în cuvinte. */
  readonly masina: string;
  /** Z-ul sigur scris în program (mm), sau null fără unul bun. */
  readonly zSigur: number | null;
  /** Proba în aer (ADR 0297, S3): cu câți mm a fost ridicat programul exportat, pe fiecare pagină; null la unul adevărat. */
  readonly probaAer?: number | null;
  readonly limba: Limba;
  readonly onGata: () => void;
}): ReactNode {
  const radacina = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let viu = true;
    const gata = (): void => { if (viu) onGata(); };
    window.addEventListener('afterprint', gata);
    // Desenele întâi: tipărirea ia pagina așa cum e în clipa aceea.
    const imagini = [...(radacina.current?.querySelectorAll('img') ?? [])];
    void Promise.all(imagini.map((i) => i.decode().catch(() => undefined))).then(() => { if (viu) window.print(); });
    return () => { viu = false; window.removeEventListener('afterprint', gata); };
  }, []);
  const loc = limba === 'ro' ? 'ro-RO' : 'en-GB';
  const n = new Intl.NumberFormat(loc, { maximumFractionDigits: 3, useGrouping: false });
  const data = new Intl.DateTimeFormat(loc, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date());
  const timp = (s: number): string => durata(s, limba);
  const ni = new Intl.NumberFormat(loc, { maximumFractionDigits: 4, useGrouping: false });
  /** Un interval al cutiei, în unitățile fișierului: „−10…250”. */
  const interval = (c: NonNullable<PaginaFisa['cutie']>, k: 0 | 1 | 2): string => {
    const f = (v: number): string => (c.inch ? ni.format(v / 25.4) : n.format(v));
    return `${f(c.min[k])}…${f(c.max[k])}`;
  };
  const foaiaTitlului = (p: PaginaTipar): string => !p.numeFoaie ? '' : ` · ${p.identice.length > 0
    ? t('export.foi.identice', { foaie: p.numeFoaie, n: p.identice.length + 1, alte: p.identice.join(', ') })
    : p.numeFoaie}`;
  const titlu = (p: PaginaTipar): string => `${foaiaTitlului(p)}${p.dop ? ` · ${t('export.fisa-lucru.dopul', { n: p.dop.numar })}` : ''}`;
  return createPortal(
    <div className="fisa-lucru-tipar" data-fisa-lucru="" ref={radacina}>
      {pagini.map((p, k) => (
        <section key={`${p.idFoaie ?? ''}/${p.dop?.numar ?? 0}/${k}`} className="fisa-lucru-pagina" data-fisa-pagina={k}
          {...(p.dop ? { 'data-fisa-dop': p.dop.numar } : {})} aria-labelledby={`fisa-lucru-titlu-${k}`}>
          <h1 id={`fisa-lucru-titlu-${k}`}>{t('export.fisa-lucru.antet')}{titlu(p)}</h1>
          <p className="fisa-lucru-data">{t('export.fisa-lucru.data', { data })}</p>
          <div className="fisa-lucru-sus">
            <div className="fisa-lucru-date">
              {p.dop && (
                <>
                  <p data-fisa-lucru="pentru">{t('export.fisa-lucru.pentru', { nume: p.dop.pentru })}</p>
                  <p>
                    <strong>{t('export.fisa-lucru.semifabricat')}:</strong>{' '}
                    <span data-fisa-lucru="semifabricat">
                      {t(p.dop.semifabricat.exacta ? 'export.fisa-lucru.semifabricat.exact' : 'export.fisa-lucru.semifabricat.marime', {
                        latime: n.format(p.dop.semifabricat.latime), inaltime: n.format(p.dop.semifabricat.inaltime), grosime: n.format(p.dop.semifabricat.grosimeMinima),
                      })}
                    </span>
                  </p>
                </>
              )}
              {p.foaie && !p.dop && (
                <p>
                  <strong>{t('export.fisa-lucru.foaia')}:</strong>{' '}
                  <span data-fisa-lucru="foaia">
                    {t('export.fisa-lucru.foaia.marime', { latime: n.format(p.foaie.latime), inaltime: n.format(p.foaie.inaltime), grosime: n.format(p.foaie.grosime) })}
                    {p.foaie.material ? `, ${t('export.fisa-lucru.material', { material: p.foaie.material })}` : ''}
                  </span>
                </p>
              )}
              {probaAer !== null && <p className="avertisment" data-fisa-lucru="proba-aer">{t('export.fisa-lucru.proba-aer', { mm: n.format(probaAer) })}</p>}
              <p data-fisa-lucru="origine">{origine}</p>
              {/* Dopul se taie mereu cu Z0 pe fața semifabricatului lui (ADR 0170 §3), oricare ar fi Z0 al foii. */}
              <p data-fisa-lucru="z0">{p.dop ? t('export.fisa-lucru.dop.z0') : z0}</p>
              {zSigur !== null && <p data-fisa-lucru="z-sigur">{t('export.fisa-lucru.z-sigur', { mm: n.format(zSigur) })}</p>}
              {/* Unde ajunge freza (ADR 0297, S2): ca operatorul să-și verifice prinderea și clemele față de cutia programului. */}
              {p.cutie && (
                <p data-fisa-lucru="cutie">{t('export.fisa-lucru.cutie', {
                  x: interval(p.cutie, 0), y: interval(p.cutie, 1), z: interval(p.cutie, 2), u: p.cutie.inch ? 'in' : 'mm',
                })}</p>
              )}
              <p data-fisa-lucru="masina">{masina}</p>
              <h2>{t('export.fisa-lucru.fisiere')}</h2>
              <ul data-fisa-lucru="fisiere">
                {p.fisiere.map((f) => <li key={f.nume}>{f.amprenta === '' ? f.nume : `${f.nume} · ${f.amprenta}`}</li>)}
              </ul>
              {p.arhiva && <p data-fisa-lucru="arhiva">{t('export.fisa-lucru.arhiva', { arhiva: p.arhiva })}</p>}
            </div>
            {p.foaie?.desen && <img className="fisa-lucru-desen" data-fisa-lucru="desen" src={p.foaie.desen} alt={t('export.fisa-lucru.desen')} />}
          </div>
          {p.fisa ? (
            <>
              <h2>{t('export.fisa-lucru.scule')}</h2>
              <table data-fisa-lucru-tabel="scule">
                <thead><tr>
                  <th>{t('export.fisa-lucru.col.nr')}</th><th>{t('export.fisa-lucru.col.t')}</th><th>{t('export.fisa-lucru.col.freza')}</th>
                  <th>{t('export.fisa-lucru.col.diametru')}</th><th>{t('export.fisa-lucru.col.timp')}</th>
                </tr></thead>
                <tbody>
                  {p.fisa.scule.map((s) => (
                    <tr key={s.numar}>
                      <td>{s.nr}</td><td data-coloana="t">T{s.numar}</td><td data-coloana="freza">{numeFrezaAfisat(s.nume)}</td><td>{n.format(s.diametru)}</td><td data-coloana="timp">{timp(s.secunde)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {p.fisa.operatii.length > 0 && <h2>{t('export.fisa-lucru.operatii')}</h2>}
              {p.fisa.operatii.length > 0 && <table data-fisa-lucru-tabel="operatii">
                <thead><tr>
                  <th>{t('export.fisa-lucru.col.nr')}</th><th>{t('export.fisa-lucru.col.operatia')}</th><th>{t('export.fisa-lucru.col.freza')}</th>
                  <th>{t('export.fisa-lucru.col.adancime')}</th><th>{t('export.fisa-lucru.col.timp')}</th>
                </tr></thead>
                <tbody>
                  {p.fisa.operatii.map((o) => (
                    <tr key={o.cheie} data-operatie={o.cheie}>
                      <td>{o.nr}</td><td data-coloana="nume">{o.nume}</td><td data-coloana="freza">{o.freza}</td>
                      <td data-coloana="adancime">{o.adancime === null ? '—' : t('export.fisa-lucru.adancime', { mm: n.format(o.adancime) })}</td>
                      <td data-coloana="timp">{timp(o.secunde)}</td>
                    </tr>
                  ))}
                  <tr><td /><td>{t('export.fisa-lucru.restul')}</td><td /><td /><td>{timp(p.fisa.restul)}</td></tr>
                </tbody>
              </table>}
              <p data-fisa-lucru="total"><strong>{t('export.rezumat.timp', { timp: timp(p.fisa.total) })}</strong></p>
              {p.fisa.opriri > 0 && <p>{t('export.rezumat.opriri', { n: p.fisa.opriri })}</p>}
            </>
          ) : (
            // Timpul foii n-a putut fi socotit: pagina rămâne, cu foaia și fișierele (ce se încarcă în mașină).
            <p data-fisa-lucru="fara-timp">{t('export.rezumat.eroare', { motiv: p.motiv ?? '—' })}</p>
          )}
          <p className="fisa-lucru-verifica">{t('export.fisa-lucru.verifica')}</p>
        </section>
      ))}
    </div>,
    document.body,
  );
}
