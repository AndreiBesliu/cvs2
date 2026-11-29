/**
 * Fereastra „Proiectele” (ADR 0370 §1, §2, §6, felia 15.C↑a-2; tabla „Proiectele” a schițelor): proiectele din browser, cu
 * cel deschis în filă marcat. Deschide (fila se reîncarcă pe proiectul ales), „În filă nouă”, Redenumește, Proiect nou.
 * Se deschide din meniul contului („Proiectele…”), din paletă (`vedere.proiecte`) și cu Ctrl+O.
 *
 * Lista e un catalog (`proiecteBaza.ts`): versiunile fiecărui proiect stau în depozit (`proiectLocal.ts`). Nimic nu se
 * acoperă: un proiect nou cu numele altuia primește „(2)”. Vine la cerere, cu mesajele ei (`proiecte`).
 */
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from 'react';
import { useEscapeFereastra } from '../ui/escapeFereastra.ts';
import '../i18n/proiecte.ts';
import { mesajeGata } from '../i18n/laCerere.ts';
import { limba, t } from '../i18n/t.ts';
import { useLimba } from '../ui/useLimba.ts';
import { adaugaProiect, adresaProiect, citesteLista, redenumeste, titluProiect, treciPeProiect } from './proiecteBaza.ts';
import { atins, numeCurat, numeNou, ordonate, type ProiectListat } from './proiecteLista.ts';
import './proiecte.css';

/** Mesajele modulului, ca date (ADR 0086): cine îl încarcă le așteaptă (`cuMesaje`). */
export const mesaje = mesajeGata();
mesaje.catch(() => undefined);

const motiv = (e: unknown): string => (e instanceof Error ? e.message : String(e));

export function Proiectele({ idProiect, lucrare, asteaptaSalvarea, onInchide, focusInapoi }: {
  /** Proiectul deschis în fila aceasta. */
  readonly idProiect: string;
  /** O lucrare e pornită pe mașină din fila aceasta: proiectul filei nu se schimbă (reîncărcarea ar opri-o). */
  readonly lucrare: boolean;
  /** Ultima salvare pornită a proiectului filei: fila nu pleacă pe alt proiect înaintea ei. */
  readonly asteaptaSalvarea: () => Promise<unknown>;
  readonly onInchide: () => void;
  /** Unde era focusul înainte: acolo se întoarce la închidere. */
  readonly focusInapoi: Element | null;
}): ReactNode {
  useLimba();
  const prefix = t('proiecte.prefix');
  const [lista, setLista] = useState<readonly ProiectListat[] | null>(null);
  const [eroare, setEroare] = useState('');
  /** Proiectul care se redenumește acum, cu textul din câmp și greșeala lui. */
  const [redenumit, setRedenumit] = useState<{ readonly id: string; readonly text: string; readonly gresit: boolean } | null>(null);
  const [numeNouScris, setNumeNouScris] = useState('');
  const [ocupat, setOcupat] = useState(false);
  const cutie = useRef<HTMLDivElement>(null);
  /** După o redenumire, focusul se întoarce pe butonul ei. */
  const focusDupa = useRef<string | null>(null);

  useEffect(() => {
    let viu = true;
    citesteLista(prefix, idProiect).then((l) => { if (viu) setLista(ordonate(l)); }, (e: unknown) => { if (viu) setEroare(t('proiecte.necitita', { motiv: motiv(e) })); });
    return () => { viu = false; };
  }, [prefix, idProiect]);
  // La închidere (curățarea rulează după ce aplicația nu mai e inertă), focusul se întoarce unde era.
  useEffect(() => () => { if (focusInapoi instanceof HTMLElement) focusInapoi.focus(); }, [focusInapoi]);
  // Focusul pe proiectul deschis aici, de îndată ce lista a venit; după o redenumire, pe butonul ei.
  const primit = useRef(false);
  useEffect(() => {
    if (!lista) return;
    if (focusDupa.current !== null) {
      cutie.current?.querySelector<HTMLElement>(`[data-proiect="${focusDupa.current}"] [data-buton="redenumeste"]`)?.focus();
      focusDupa.current = null;
    } else if (!primit.current) {
      primit.current = true;
      (cutie.current?.querySelector<HTMLElement>('[data-deschis] ~ .proiect-butoane [data-buton="deschide"]')
        ?? cutie.current?.querySelector<HTMLElement>('[data-buton="deschide"], [data-buton="inchide"]'))?.focus();
    }
  }, [lista]);
  // Escape renunță întâi la redenumire (câmpul îl oprește), apoi închide fereastra, oriunde ar fi focusul.
  useEscapeFereastra(onInchide);

  /** Fila pleacă pe alt proiect abia după salvarea celui de acum; o salvare căzută nu o ține pe loc (e spusă în bară). */
  const pleacaPe = (id: string): void => {
    setOcupat(true);
    void asteaptaSalvarea().catch(() => undefined).then(() => { treciPeProiect(id); });
  };
  const creeaza = (ev: FormEvent): void => {
    ev.preventDefault();
    if (ocupat || lucrare) return;
    setOcupat(true);
    setEroare('');
    adaugaProiect(numeNouScris, prefix, Date.now()).then((p) => { pleacaPe(p.id); }, (e: unknown) => {
      setOcupat(false);
      setEroare(t('proiecte.nereusit', { motiv: motiv(e) }));
    });
  };
  const salveazaNumele = (ev: FormEvent): void => {
    ev.preventDefault();
    if (!redenumit) return;
    if (numeCurat(redenumit.text) === null) {
      setRedenumit({ ...redenumit, gresit: true });
      return;
    }
    const { id } = redenumit;
    redenumeste(id, redenumit.text, prefix).then(() => citesteLista(prefix, idProiect)).then((l) => {
      // Numele proiectului filei stă și în titlul ei.
      if (id === idProiect) titluProiect(l.find((p) => p.id === id)?.nume ?? null);
      focusDupa.current = id;
      setRedenumit(null);
      setLista(ordonate(l));
    }, (e: unknown) => { setEroare(t('proiecte.nereusit', { motiv: motiv(e) })); });
  };
  const tastaInNume = (ev: KeyboardEvent): void => {
    if (ev.key !== 'Escape') return;
    // Escape în câmp renunță la redenumire, nu închide fereastra.
    ev.preventDefault();
    ev.stopPropagation();
    focusDupa.current = redenumit?.id ?? null;
    setRedenumit(null);
    setLista((l) => (l ? [...l] : l));
  };
  const cand = new Intl.DateTimeFormat(limba(), { dateStyle: 'medium', timeStyle: 'short' });
  const data = (p: ProiectListat): string => {
    const x = atins(p);
    if (x === null) return '';
    return t(p.schimbat !== null ? 'proiecte.schimbat' : 'proiecte.facut', { cand: cand.format(x) });
  };

  /** De ce nu se poate schimba proiectul filei acum (în sfatul butoanelor oprite), sau nimic. */
  const oprit = lucrare ? t('proiecte.lucrare') : undefined;

  return (
    <div className="dialog" role="dialog" aria-modal="true" aria-labelledby="proiecte-titlu" data-testid="dialog-proiecte"
      onMouseDown={(ev) => { if (ev.target === ev.currentTarget) onInchide(); }}>
      <div ref={cutie} className="dialog-cutie dialog-proiecte">
        <h2 id="proiecte-titlu">{t('vedere.proiecte')}</h2>
        <p className="proiecte-intro">{t('proiecte.intro')}</p>
        {lucrare ? <p className="proiecte-lucrare" data-testid="proiecte-lucrare" role="note">{t('proiecte.lucrare')}</p> : null}
        <div className="proiecte-corp">
          <section className="proiecte-lista" aria-labelledby="proiecte-lista-titlu">
            <h3 id="proiecte-lista-titlu">{t('proiecte.lista')}</h3>
            {lista === null && eroare === '' ? <p role="status">{t('proiecte.se-citeste')}</p> : null}
            <ul data-testid="proiecte-lista">
              {(lista ?? []).map((p) => {
                const aici = p.id === idProiect;
                const seRedenumeste = redenumit?.id === p.id;
                return (
                  <li key={p.id} className="proiect" data-proiect={p.id}>
                    {seRedenumeste ? (
                      <form className="proiect-redenumire" onSubmit={salveazaNumele}>
                        <input data-camp="nume" type="text" autoFocus aria-label={t('proiecte.nume')} value={redenumit.text} maxLength={200}
                          aria-invalid={redenumit.gresit} aria-describedby={redenumit.gresit ? `proiect-gresit-${p.id}` : undefined}
                          onChange={(ev) => { setRedenumit({ id: p.id, text: ev.currentTarget.value, gresit: false }); }} onKeyDown={tastaInNume} />
                        <button type="submit" data-buton="salveaza">{t('proiecte.salveaza')}</button>
                        <button type="button" data-buton="renunta" onClick={() => { focusDupa.current = p.id; setRedenumit(null); setLista((l) => (l ? [...l] : l)); }}>{t('proiecte.renunta')}</button>
                        {redenumit.gresit ? <p id={`proiect-gresit-${p.id}`} className="proiect-gresit" role="alert">{t('proiecte.nume-gresit')}</p> : null}
                      </form>
                    ) : (
                      <>
                        <div className="proiect-cap">
                          <strong className="proiect-nume" translate="no">{p.nume}</strong>
                          {aici ? <span className="proiect-deschis" data-deschis="">{t('proiecte.deschis')}</span> : null}
                          <small className="proiect-cand">{data(p)}</small>
                        </div>
                        <div className="proiect-butoane">
                          <button type="button" data-buton="deschide" disabled={ocupat || (lucrare && !aici)} title={aici ? undefined : oprit}
                            onClick={() => { if (aici) onInchide(); else pleacaPe(p.id); }}>
                            {t(aici ? 'proiecte.inapoi' : 'proiecte.deschide')}
                          </button>
                          {aici ? null : (
                            <button type="button" data-buton="fila-noua" onClick={() => { window.open(adresaProiect(p.id), '_blank', 'noopener'); }}>{t('proiecte.fila-noua')}</button>
                          )}
                          <button type="button" data-buton="redenumeste" onClick={() => { setRedenumit({ id: p.id, text: p.nume, gresit: false }); }}>{t('proiecte.redenumeste')}</button>
                        </div>
                      </>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
          <form className="proiecte-nou" aria-labelledby="proiecte-nou-titlu" onSubmit={creeaza}>
            <h3 id="proiecte-nou-titlu">{t('proiecte.nou')}</h3>
            <label htmlFor="proiect-nou-nume">{t('proiecte.nou.nume')}</label>
            <input id="proiect-nou-nume" type="text" value={numeNouScris} maxLength={200} placeholder={lista ? numeNou(lista.map((p) => p.nume), prefix) : ''}
              onChange={(ev) => { setNumeNouScris(ev.currentTarget.value); }} />
            <button type="submit" data-buton="creeaza" disabled={ocupat || lucrare || lista === null} title={oprit}>{t('proiecte.nou.creeaza')}</button>
            <p className="proiecte-nota">{t('proiecte.nou.nota')}</p>
          </form>
        </div>
        <p className="proiecte-eroare" role="alert">{eroare}</p>
        <div className="butoane">
          <button type="button" data-buton="inchide" onClick={onInchide}>{t('proiecte.inchide')}</button>
        </div>
      </div>
    </div>
  );
}
