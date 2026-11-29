/**
 * Fișa de lucru, tipărită (ADR 0293, felia 28.8↑u). Stă direct sub `body` (un portal), ca tipărirea s-o ia singură: pe ecran
 * nu se vede (`.fisa-lucru-tipar`, în `stil.css`), iar la tipar se vede doar ea. La montare așteaptă desenul foii, cheamă
 * tipărirea browserului și pleacă după ea (`afterprint`, prin `onGata`). Rândurile le dă `fisaLucru` (pur); aici doar se scriu.
 */
import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { t } from '../i18n/t.ts';
import type { Limba } from '../i18n/tipuri.ts';
import { durata } from './durata.ts';
import type { FisaLucru } from './fisaLucru.ts';

/** Foaia exportată, cum o dă aplicația (din document): mărimea, materialul scris de om și desenul ei (o adresă `data:`). */
export type FoaieTipar = {
  readonly latime: number; readonly inaltime: number; readonly grosime: number;
  readonly material: string | null;
  readonly desen: string | null;
};

export function FisaLucruTipar({ fisa, foaie, numeFoaie, origine, z0, masina, zSigur, limba, onGata }: {
  readonly fisa: FisaLucru;
  readonly foaie: FoaieTipar | null;
  /** Numele foii, când proiectul are mai multe (ca în titlul ferestrei). */
  readonly numeFoaie?: string | undefined;
  /** XY0 și Z0, în cuvinte (ca în rândul „Foaia și originea” al listei). */
  readonly origine: string; readonly z0: string;
  /** Postul și unitățile, în cuvinte. */
  readonly masina: string;
  /** Z-ul sigur scris în program (mm), sau null fără unul bun. */
  readonly zSigur: number | null;
  readonly limba: Limba;
  readonly onGata: () => void;
}): ReactNode {
  const desen = useRef<HTMLImageElement>(null);
  useEffect(() => {
    let viu = true;
    const gata = (): void => { if (viu) onGata(); };
    window.addEventListener('afterprint', gata);
    // Desenul întâi: tipărirea ia pagina așa cum e în clipa aceea.
    const img = desen.current;
    void (img ? img.decode().catch(() => undefined) : Promise.resolve()).then(() => { if (viu) window.print(); });
    return () => { viu = false; window.removeEventListener('afterprint', gata); };
  }, []);
  const loc = limba === 'ro' ? 'ro-RO' : 'en-GB';
  const n = new Intl.NumberFormat(loc, { maximumFractionDigits: 2, useGrouping: false });
  const data = new Intl.DateTimeFormat(loc, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date());
  const timp = (s: number): string => durata(s, limba);
  return createPortal(
    <section className="fisa-lucru-tipar" data-fisa-lucru="" aria-labelledby="fisa-lucru-titlu">
      <h1 id="fisa-lucru-titlu">{t('export.fisa-lucru.antet')}{numeFoaie ? ` · ${numeFoaie}` : ''}</h1>
      <p className="fisa-lucru-data">{t('export.fisa-lucru.data', { data })}</p>
      <div className="fisa-lucru-sus">
        <div className="fisa-lucru-date">
          {foaie && (
            <p>
              <strong>{t('export.fisa-lucru.foaia')}:</strong>{' '}
              <span data-fisa-lucru="foaia">
                {t('export.fisa-lucru.foaia.marime', { latime: n.format(foaie.latime), inaltime: n.format(foaie.inaltime), grosime: n.format(foaie.grosime) })}
                {foaie.material ? `, ${t('export.fisa-lucru.material', { material: foaie.material })}` : ''}
              </span>
            </p>
          )}
          <p data-fisa-lucru="origine">{origine}</p>
          <p data-fisa-lucru="z0">{z0}</p>
          {zSigur !== null && <p data-fisa-lucru="z-sigur">{t('export.fisa-lucru.z-sigur', { mm: n.format(zSigur) })}</p>}
          <p data-fisa-lucru="masina">{masina}</p>
          <h2>{t('export.fisa-lucru.fisiere')}</h2>
          <ul data-fisa-lucru="fisiere">
            {fisa.fisiere.map((f) => <li key={f.nume}>{f.amprenta === '' ? f.nume : `${f.nume} · ${f.amprenta}`}</li>)}
          </ul>
        </div>
        {foaie?.desen && <img ref={desen} className="fisa-lucru-desen" data-fisa-lucru="desen" src={foaie.desen} alt={t('export.fisa-lucru.desen')} />}
      </div>
      <h2>{t('export.fisa-lucru.scule')}</h2>
      <table data-fisa-lucru-tabel="scule">
        <thead><tr>
          <th>{t('export.fisa-lucru.col.nr')}</th><th>{t('export.fisa-lucru.col.t')}</th><th>{t('export.fisa-lucru.col.freza')}</th>
          <th>{t('export.fisa-lucru.col.diametru')}</th><th>{t('export.fisa-lucru.col.timp')}</th>
        </tr></thead>
        <tbody>
          {fisa.scule.map((s) => (
            <tr key={s.numar}>
              <td>{s.nr}</td><td data-coloana="t">T{s.numar}</td><td>{s.nume}</td><td>{n.format(s.diametru)}</td><td data-coloana="timp">{timp(s.secunde)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <h2>{t('export.fisa-lucru.operatii')}</h2>
      <table data-fisa-lucru-tabel="operatii">
        <thead><tr>
          <th>{t('export.fisa-lucru.col.nr')}</th><th>{t('export.fisa-lucru.col.operatia')}</th><th>{t('export.fisa-lucru.col.freza')}</th>
          <th>{t('export.fisa-lucru.col.adancime')}</th><th>{t('export.fisa-lucru.col.timp')}</th>
        </tr></thead>
        <tbody>
          {fisa.operatii.map((o) => (
            <tr key={o.cheie} data-operatie={o.cheie}>
              <td>{o.nr}</td><td data-coloana="nume">{o.nume}</td><td data-coloana="freza">{o.freza}</td>
              <td data-coloana="adancime">{o.adancime === null ? '—' : t('export.fisa-lucru.adancime', { mm: n.format(o.adancime) })}</td>
              <td data-coloana="timp">{timp(o.secunde)}</td>
            </tr>
          ))}
          <tr><td /><td>{t('export.fisa-lucru.restul')}</td><td /><td /><td>{timp(fisa.restul)}</td></tr>
        </tbody>
      </table>
      <p data-fisa-lucru="total"><strong>{t('export.rezumat.timp', { timp: timp(fisa.total) })}</strong></p>
      {fisa.opriri > 0 && <p>{t('export.rezumat.opriri', { n: fisa.opriri })}</p>}
      <p className="fisa-lucru-verifica">{t('export.fisa-lucru.verifica')}</p>
    </section>,
    document.body,
  );
}
